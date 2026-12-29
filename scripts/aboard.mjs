// Goes through the menu aboard the ship with real clicks, taps and keys.
// Run with: npm run playtest:aboard [-- screenshot-folder]. Needs Playwright with Chromium.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { preview } from 'vite';

/** Can be changed, so that two copies can run at once. */
const PORT = +(process.env.PORT ?? 4199);
const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });
const server = await preview({ build: { outDir: process.env.DIR ?? 'dist-e2e' }, preview: { port: PORT, strictPort: true, host: '127.0.0.1' } });
const browser = await chromium.launch();
const phone = { hasTouch: true, isMobile: true };
const GAMES = [
  ['desktop', { viewport: { width: 800, height: 450 } }],
  ['phone-upright', { viewport: { width: 390, height: 844 }, ...phone }],
  ['phone-sideways', { viewport: { width: 667, height: 375 }, ...phone }],
  ['less-motion', { viewport: { width: 640, height: 360 }, reducedMotion: 'reduce' }],
].filter(([name]) => !process.env.ONLY || process.env.ONLY.split(',').includes(name));
let failed = false;

async function go([name, options]) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(() => {
    window.rough = true;
    localStorage.setItem('dungeon-crawler-menu', 'new');
    if (!localStorage.getItem('dungeon-crawler')) localStorage.setItem('dungeon-crawler', JSON.stringify({ profile: { earned: 900, owned: ['dagger'], melee: 'sword', gun: 'handgun', grenades: false, upgrades: {}, best: 1 }, run: null, fight: null }));
  });
  const press = (sel) => (options.hasTouch ? page.tap(sel) : page.click(sel));
  const need = (ok, what) => ok || errors.push(what);
  // What is on its way out is still drawn for a moment.
  const sees = (sel) => page.locator(sel).evaluate((e) => !e.closest('[hidden]') && e.checkVisibility());
  const at = (p) => page.waitForFunction((p) => document.getElementById('aboard').dataset.page === p, p);
  // Time only goes by when the script says so: drawing is slow here.
  const steps = (n) => page.evaluate((n) => {
    for (let i = 0; i < n; i++) window.__game.view.step(90, i < n - 1);
  }, n);
  const until = async (p) => {
    for (let i = 0; i < 40; i++) {
      await steps(6);
      if ((await page.getAttribute('#aboard', 'data-page')) === p) return;
    }
    errors.push(`Never got to ${p}`);
  };
  const profile = () => page.evaluate(() => JSON.parse(localStorage.getItem('dungeon-crawler')).profile);
  const fits = async (sel) => {
    const out = await page.$$eval(sel, (els) => els.filter((e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden').filter((e) => {
      const b = e.getBoundingClientRect();
      return b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1;
    }).map((e) => e.id || e.textContent));
    if (out.length) errors.push(`Off the screen: ${out}`);
  };
  const shot = (label) => shots && page.screenshot({ path: `${shots}/aboard-${name}-${label}.png` });

  await page.goto(`http://127.0.0.1:${PORT}/`);
  await page.waitForFunction(() => window.__game?.ship);
  await page.evaluate(() => void (window.__game.view.rate = 0));
  await steps(3);
  need(await sees('#aboard'), 'No menu');
  need(!(await sees('#panel')), 'The old panel as well');
  await fits('#aboard button, #ab-title h1');
  await shot('home');

  await press('#ab-armoury');
  await until('armoury');
  need(await sees('#shop'), 'The armoury did not open');
  await press('#buy-dagger');
  await steps(14);
  need((await profile()).melee === 'dagger', 'Did not take the dagger');
  await press('#buy-shotgun');
  await steps(20);
  need((await profile()).gun === 'shotgun', 'Did not buy the shotgun');
  await shot('armoury');
  await press('#shop-upgrades');
  await until('bench');
  // One thing at a time lies there, with only what can be fitted to it.
  await press('#bench-sword');
  need(!(await page.$('#buy-clip')) && !!(await page.$('#buy-lunge')), 'The wrong upgrades for a sword');
  need((await page.textContent('#buy-sword')) === 'Equip', 'Cannot equip at the bench');
  await steps(20);
  await press('#bench-suit');
  await press('#buy-health');
  await steps(4);
  need((await profile()).upgrades.health === 1, 'Did not buy an upgrade');
  await press('#shop-undo');
  need(!(await profile()).upgrades.health, 'Did not take it back');
  await fits('#shop header button, .tabs button, .rack button[aria-pressed=true]');
  await shot('bench');
  await page.keyboard.press('Escape');
  await at('home');
  need((await page.evaluate(() => document.activeElement.id)) === 'ab-armoury', 'The keyboard is lost');

  // Twice is at once.
  await press('#ab-settings');
  await press('#ab-settings');
  await until('settings');
  need(await sees('#progress'), 'No settings');
  need(!(await sees('#ab-friends-page')), 'Friends in the settings');
  need((await page.evaluate(() => document.getElementById('overlay').scrollLeft)) === 0, 'What slides in moves the whole screen');
  await press('#ab-back');
  await at('home');
  await press('#ab-friends');
  await until('friends');
  await shot('friends');
  await press('#ab-back');

  // The ship itself can be pressed, wherever the menu does not lie over it.
  await steps(40);
  const find = () => page.evaluate(() => {
    for (let y = 2; y < innerHeight; y += 6) for (let x = 2; x < innerWidth; x += 6)
      if (document.elementFromPoint(x, y)?.id === 'aboard' && ['armoury', 'bench'].includes(window.__game.ship.under(x, y))) return [x, y, window.__game.ship.under(x, y)];
    return null;
  });
  const place = await find();
  if (place) {
    await (options.hasTouch ? page.touchscreen.tap(place[0], place[1]) : page.mouse.click(place[0], place[1]));
    await until(place[2]);
    need(!(await page.evaluate(() => window.__game.ship.marks.on)), 'Lines behind the armoury');
    await page.keyboard.press('Escape');
    await at('home');
    // Twice in the same spot is at once, although the view moves on in between.
    await steps(40);
    const [x, y, where] = await find();
    const hit = () => (options.hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
    await hit();
    await steps(2);
    need(name === 'less-motion' || (await page.evaluate(() => window.__game.ship.marks.over)) === where, 'No line round where you are going');
    await hit();
    await steps(2);
    need((await page.evaluate(() => document.getElementById('aboard').dataset.page)) === where, `Twice on a place aboard is not at once: ${await page.evaluate(() => document.getElementById('aboard').dataset.page)} instead of ${where}`);
    need(!(await page.evaluate(() => window.__game.ship.marks.over)), 'The line is still there');
    await page.keyboard.press('Escape');
    await at('home');
  } else if (!options.hasTouch) errors.push('Nothing aboard can be pressed');

  // Another choice on the way there.
  if (!options.hasTouch) {
    await page.focus('#ab-run');
    await page.keyboard.press('ArrowRight');
    need((await page.evaluate(() => document.activeElement.id)) === 'ab-armoury', 'Arrow keys do nothing');
    await page.keyboard.press('Enter');
    await steps(2);
    await press('#ab-friends');
    await until('friends');
    need(!(await sees('#shop')), 'Two things open');
    await page.keyboard.press('Escape');
  }

  await press('#ab-run');
  for (let i = 0; i < 40 && (await sees('#aboard')); i++) await steps(5);
  need(!(await sees('#aboard')), 'Never left');
  await page.waitForFunction(() => !window.__game.busy);
  const kit = await page.evaluate(() => window.__game.state.players[0]);
  need(kit.melee === 'dagger' && kit.gun === 'shotgun', 'Something else in hand');
  need(await sees('#status'), 'No fight screen');
  await steps(2);
  await shot('room');
  await press('#quit');
  need(await sees('#aboard'), 'No way back');
  need((await page.textContent('#ab-run')) === 'Continue', 'Cannot go on');
  await press('#ab-armoury');
  await until('armoury');
  need(await page.isDisabled('#buy-sword'), 'Can change weapons during a world');
  await press('#shop-done');
  await steps(3);
  await shot('back');
  await press('#ab-end');
  need((await page.textContent('#ab-end')) === 'Lose this run?', 'Does not ask first');
  await press('#ab-end');
  need((await page.textContent('#ab-run')) === 'New run', 'The run goes on');
  const calls = await page.evaluate(() => (window.__game.view.step(16), window.__game.view.renderer.info.render));
  console.log(`${name}: ${calls.calls} draw calls, ${calls.triangles} triangles, ${errors.length ? errors.join(' | ') : 'ok'}`);
  failed ||= !!errors.length;
  await context.close();
}
// Two at a time.
const queue = [...GAMES];
await Promise.all([0, 1].map(async () => {
  for (let g; (g = queue.shift()); ) await go(g).catch((e) => ((failed = true), console.log(`${g[0]}: ${String(e).slice(0, 300)}`)));
}));
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
