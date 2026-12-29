// Plays the testing area with real clicks and taps: the showroom, every weapon, and grenades.
// Run with: npm run playtest:testing [-- screenshot-folder]. Needs Playwright with Chromium.
// ONLY=desktop,phone-upright picks screens.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';

/** Can be changed, so that two copies can run at once. */
const PORT = +(process.env.PORT ?? 4198);
const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });
const server = await preview({ build: { outDir: 'dist-e2e' }, preview: { port: PORT, strictPort: true, host: '127.0.0.1' } });
const browser = await chromium.launch();
const phone = { hasTouch: true, isMobile: true };
/** Screen, then weapons and room by their place in the panel. */
const GAMES = [
  ['desktop', { viewport: { width: 1000, height: 700 } }, { melee: 2, gun: 1, room: 0 }],
  ['phone-upright', { viewport: { width: 390, height: 844 }, ...phone }, { melee: 1, gun: 1, room: 2 }],
  ['phone-sideways', { viewport: { width: 667, height: 375 }, ...phone }, { melee: 0, gun: 0, room: 1 }],
];
let failed = false;

async function playOn([name, options, kit]) {
  const page = await browser.newPage(options);
  // Generous, because without a graphics card the first frame in the new look takes seconds.
  page.setDefaultTimeout(40_000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const press = (sel) => (options.hasTouch ? page.tap(sel) : page.click(sel));
  const shot = (label) => shots && page.screenshot({ path: `${shots}/testing-${name}-${label}.png` });
  const state = () => page.evaluate(() => window.__game.state);
  const settle = () => page.waitForFunction(() => !window.__game.busy);
  const act = async (how) => {
    await page.evaluate(() => void (window.__before = window.__game.state));
    await how();
    await page.waitForFunction(() => window.__game.state !== window.__before && !window.__game.busy);
  };
  const point = async (x, y, up = 0) => {
    const spot = await page.evaluate(([x, y, up]) => {
      const p = window.__game.at(x, y, up);
      const box = document.getElementById('stage').getBoundingClientRect();
      return [box.x + p.x, box.y + p.y];
    }, [x, y, up]);
    await (options.hasTouch ? page.touchscreen.tap(...spot) : page.mouse.click(...spot));
  };
  const fits = async (sel) => {
    const out = await page.$$eval(sel, (els) => els.filter((e) => e.offsetParent).filter((e) => {
      const b = e.getBoundingClientRect();
      return b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1;
    }).map((e) => e.id || e.textContent));
    if (out.length) errors.push(`Off the screen: ${out}`);
  };

  await page.goto(`http://127.0.0.1:${PORT}/`);
  // Few frames while nothing happens, because each one is slow here.
  await page.waitForFunction(() => window.__game);
  await page.evaluate(() => window.__game.rest(1500));
  // Not a real tap: the first picture of the showroom takes so long without a graphics card that taps give up.
  await page.evaluate(() => document.getElementById('play-testing').click());
  await page.waitForSelector('#testing:not([hidden])');
  await fits('#testing-top button, #tour');
  await shot('all');
  // Go round all of it, and end at the enemies.
  for (const area of ['floors', 'props', 'weapons', 'boss', 'enemies']) {
    await press(`#area-${area}`);
    if ((await page.getAttribute(`#area-${area}`, 'aria-pressed')) !== 'true') errors.push(`Did not go to the ${area}`);
    await page.evaluate(() => window.__game.view.step(16));
    if (!(await page.$$eval('.pin', (all) => all.filter((p) => !p.hidden).length))) errors.push(`Nothing has a name among the ${area}`);
    await shot(area);
  }
  // Press the brute for a close look, then step back.
  const brute = await page.evaluate(() => window.__game.tour().find('Brute'));
  await point(brute.x, brute.y, 0.7);
  await page.waitForSelector('#tour-back:not([hidden])');
  if ((await page.textContent('#tour-text')) !== 'Brute') errors.push('Pressing the brute did not go up to it');
  await shot('close');
  await page.evaluate(() => window.__game.rough());
  // Have it do something, then put the showroom back.
  await press('#play-act-0-0-0');
  await page.waitForSelector('#play-act-0-0-0.on');
  if ((await page.evaluate(() => window.__game.view.units.size)) !== 2) errors.push('The brute is not alone with you while it shows what it does');
  await shot('act');
  await press('#tour-back');
  if (await page.evaluate(() => window.__game.view.filming || document.querySelector('.play'))) errors.push('It did not stop showing what it does');
  for (const id of [`#melee-${kit.melee}`, `#gun-${kit.gun}`, `#room-${kit.room}`, '#floor-1', '#floor-0', '#wall-4', '#light-3']) {
    await press(id);
    if ((await page.getAttribute(id, 'aria-pressed')) !== 'true') errors.push(`${id} was not chosen`);
  }
  await press('#light-0');
  await press('#testing-fight');
  await settle();
  await fits('#actions button, #status button');

  // Phones can take the graphics card away for a while. Afterwards the room has to be as bright as before.
  const [before, after] = await page.evaluate(async () => {
    const gl = document.getElementById('view').getContext('webgl2');
    const brightness = () => {
      window.__game.rough();
      const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
      gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      return pixels.reduce((sum, n) => sum + n, 0) / pixels.length;
    };
    const was = brightness();
    const loser = gl.getExtension('WEBGL_lose_context');
    const event = (name) => new Promise((done) => document.getElementById('view').addEventListener(name, () => setTimeout(done), { once: true }));
    const lost = event('webglcontextlost');
    loser.loseContext();
    await lost;
    const back = event('webglcontextrestored');
    loser.restoreContext();
    await back;
    return [was, brightness()];
  });
  if (Math.abs(before - after) > 0.5) errors.push(`The room went from brightness ${before.toFixed(1)} to ${after.toFixed(1)} after the graphics were lost`);

  // Building shaders is slow, so starting over must not do it again. Smoke must also keep moving after one slow step.
  const [built, steps] = await page.evaluate(() => {
    const gl = document.getElementById('view').getContext('webgl2');
    let links = 0;
    const link = gl.linkProgram;
    gl.linkProgram = (p) => (links++, link.call(gl, p));
    document.getElementById('restart').click();
    window.__game.rough();
    delete gl.linkProgram;

    const { effects } = window.__game.view.set;
    effects.bang(1, 1, null);
    effects.cost = 25;
    const { air } = effects;
    let count = 0;
    air.step = () => (count++, Object.getPrototypeOf(air).step.call(air));
    for (let i = 0, now = performance.now(); i < 30; i++) effects.tick((now += 33), []);
    delete air.step;
    return [links, count];
  });
  if (built) errors.push(`Starting over built ${built} shaders again`);
  if (steps < 2) errors.push('The smoke stopped after one slow step');
  await settle();

  // Throw a grenade first, and make sure it goes off.
  const s = await state();
  const { x, y } = s.players[0];
  const spot = [[x + 3, y], [x + 3, y + 1], [x + 4, y], [x + 3, y - 1]].find(([a, b]) => !s.crates.some((c) => c.x === a && c.y === b));
  await press('#throw');
  await act(() => point(...spot));
  if ((await state()).grenades.length !== 1) errors.push('The grenade did not land');
  await shot('grenade');
  await press('#end');
  await act(() => press('#end'));
  if ((await state()).grenades.length) errors.push('The grenade did not go off');

  // Then fight on, the way the careful test player would.
  const used = new Set();
  await page.evaluate(() => window.__game.hurry(6));
  for (let turn = 0; turn < 25 && (await state()).status === 'fighting'; turn++) {
    const [next] = await page.evaluate(() => (window.__game.state.players[0].ap ? window.__game.plan : () => [])());
    if (!next) {
      const left = (await state()).players[0].ap;
      if (left) await press('#end');
      await act(() => press('#end'));
    } else if (next.type === 'move') await act(() => point(next.x, next.y));
    else if (next.type === 'attack' || next.type === 'shove') {
      const now = await state();
      const target = [...now.enemies, ...now.barrels].find((t) => t.id === next.target);
      await point(target.x, target.y, 0.3);
      const button = next.type === 'shove' ? 'shove' : next.weapon;
      await page.waitForSelector(`#use-${button}`);
      if (!used.has(button)) await shot(button);
      used.add(button);
      await act(() => press(`#use-${button}`));
    } else await act(() => press(next.type === 'reload' ? '#reload' : '#defend'));
  }
  const end = await state();
  if (end.status === 'fighting') errors.push('The fight did not end');
  await shot('end');

  // Back to the showroom, and out to an ordinary run in the usual look.
  await (end.status === 'lost' ? press('#play-testing') : press('#quit'));
  await page.waitForSelector('#testing:not([hidden])');
  await press('#testing-back');
  if (await page.isVisible('#play-quit')) errors.push('The testing area left a run behind');
  await press('#play-run');
  await settle();
  if (await page.isVisible('#throw')) errors.push('The grenade button is still there in a run');
  if ((await state()).players[0].melee !== 'sword') errors.push('A run did not start with the sword');
  await shot('run');
  console.log(`${name}: ${end.status} after ${end.round} rounds, used ${[...used].join(', ')}, ${errors.length ? errors.join('\n  - ') : 'ok'}`);
  failed ||= errors.length > 0;
  await page.close();
}

const games = GAMES.filter(([name]) => !process.env.ONLY || process.env.ONLY.split(',').includes(name));
if (!games.length) throw new Error(`No such screen: ${process.env.ONLY}`);
const results = await Promise.allSettled(games.map(playOn));
for (const r of results) if (r.status === 'rejected') {
  failed = true;
  console.error(r.reason);
}
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
