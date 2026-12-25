// Uses the built listening page like a person would, on a computer and on a phone.
// Run with: node sounds/check-page.mjs [folder for screenshots]   (after: npx vite build -c sounds/vite.config.ts)
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
const html = readFileSync(new URL('dist/index.html', import.meta.url));
const server = createServer((_req, res) => res.writeHead(200, { 'content-type': 'text/html' }).end(html)).listen(4231, '127.0.0.1');
const browser = await chromium.launch();
let failed = false;

const DEVICES = {
  desktop: { viewport: { width: 1280, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  'no-storage': { viewport: { width: 1280, height: 800 } },
};

for (const [name, options] of Object.entries(DEVICES)) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  const requests = [];
  const expect = (ok, what) => {
    if (!ok) errors.push(what);
  };
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('request', (r) => !r.url().startsWith('data:') && requests.push(r.url()));
  if (name === 'no-storage') {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get: () => { throw new Error('not allowed'); } });
      Object.defineProperty(navigator, 'clipboard', { value: undefined });
      document.execCommand = () => false;
    });
  }
  // Listens in on what reaches the speakers.
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (to, ...rest) {
      if (to instanceof AudioDestinationNode && this.context instanceof AudioContext) {
        window.ear ??= this.context.createAnalyser();
        connect.call(this, window.ear);
      }
      return connect.call(this, to, ...rest);
    };
    window.level = () => {
      const data = new Float32Array(2048);
      window.ear?.getFloatTimeDomainData(data);
      return Math.max(...data.map(Math.abs));
    };
  });
  await page.goto('http://127.0.0.1:4231/');
  const press = (sel) => (options.hasTouch ? page.tap(sel) : page.click(sel));
  const heard = () => page.waitForFunction(() => window.level() > 0.002).then(() => true, () => false);
  const quiet = () => page.waitForFunction(() => window.level() < 0.0005).then(() => true, () => false);
  const shot = (label) => shots && page.screenshot({ path: `${shots}/${name}-${label}.png` });

  const unfold = async () => {
    const folded = page.locator('details:not([open]) summary');
    while (await folded.count()) await folded.first().click();
  };
  await shot('top');
  expect(!(await page.evaluate(() => 'ear' in window)), 'sound was set up before any press');
  await press('[data-key="gun-shot/cracking-pistol"]');
  expect(await heard(), 'the shot was silent');
  await press('[data-key="step/boot-on-metal"]');
  await quiet();

  // Ideas are folded away until asked for, and chosen separately.
  expect(!(await page.locator('[data-key="dagger-hit/needle-points"]').count()), 'ideas are not folded away');
  await press('#weapons summary');
  await press('[data-key="dagger-hit/needle-points"]');
  await press('[aria-label="Dagger hit"] [aria-label="Pick Needle points"]');
  await shot('ideas');

  // Picks, none of these, notes.
  await press('[aria-label="Pick Boot on metal"]');
  await press('[aria-label="Footsteps"] .add');
  await page.fill('[aria-label="Note about Footsteps"]', 'a bit "softer"');
  await press('[aria-label="Sword swing"] .none');
  await press('[aria-label="Pick Meaty chop"]');
  await press('[aria-label="Pick Meaty chop"]');
  await page.locator('[aria-label="Footsteps"]').scrollIntoViewIfNeeded();
  await shot('picked');
  await press('#copy');
  const text = await page.inputValue('#picks-text');
  expect(text.includes('Footsteps: Boot on metal (note: a bit "softer")'), `pick missing from: ${text}`);
  expect(text.includes('Sword swing: none of these'), 'none of these missing');
  const [now, ideas] = text.split('--- Ideas for later ---');
  expect(ideas?.includes('Dagger hit: Needle points') && !now.includes('Dagger'), 'ideas are not listed apart');
  expect(/current game: 2 of 63/.test(text) && /ideas: 1 of/.test(text), `counts are wrong: ${text}`);
  expect(!text.includes('Meaty chop'), 'a pick that was taken back is still there');
  expect(text === await page.evaluate(() => getSelection().toString() || document.activeElement.value), 'text to copy is not selected');
  if (name === 'desktop') expect(text === await page.evaluate(() => navigator.clipboard.readText()), 'clipboard differs');
  if (name === 'no-storage') expect((await page.textContent('#picks-status')).startsWith('Select'), 'says copied when it was not');
  await shot('copy');
  await press('#picks-close');

  // Music: one at a time, and stop.
  await press('[data-key="music-sneak/held-breath"]');
  await page.waitForSelector('[data-key="music-sneak/held-breath"].on');
  expect(await heard(), 'music was silent');
  await press('[data-key="music-fight/slow-burn"]');
  await page.waitForSelector('[data-key="music-fight/slow-burn"].on');
  await page.waitForTimeout(700);
  expect((await page.locator('.play.on').count()) === 1, 'two pieces of music at once');
  await shot('music');
  await press('[data-key="fire/campfire-crackle"]');
  await page.waitForSelector('[data-key="fire/campfire-crackle"].on');
  await press('#stop');
  expect(await quiet(), 'still sounding after Stop all');
  expect((await page.locator('.play.on').count()) === 0, 'still marked as playing after Stop all');

  if (name === 'desktop') {
    // Music from another world, which has its own echoes.
    await unfold();
    for (const song of ['castle-sneak/behind-the-tapestry', 'castle-fight/full-organ', 'neon-fight/rooftop-chase']) {
      await press(`[data-key="${song}"]`);
      await page.waitForSelector(`[data-key="${song}"].on`);
      expect(await heard(), `${song} was silent`);
      expect((await page.locator('.play.on').count()) === 1, `${song} did not replace the last one`);
    }
    await press('#stop');
    await press('#noticed');
    await page.waitForSelector('[data-key="music-sneak/held-breath"].on');
    await page.waitForSelector('[data-key="music-fight/full-drive"].on');
    await press('#stop');
    // Every version, through the real page.
    const buttons = page.locator('.play:not(.loops)');
    for (let i = 0; i < await buttons.count(); i++) await buttons.nth(i).evaluate((b) => b.click());
    await press('#stop');
    // By keyboard alone.
    await page.locator('[data-key="hurt/grunt"]').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    expect((await page.getAttribute('[aria-label="Pick Grunt"]', 'aria-pressed')) === 'true', 'cannot pick with the keyboard');
  }

  await page.reload();
  const kept = (await page.getAttribute('[aria-label="Pick Boot on metal"]', 'aria-pressed')) === 'true';
  expect(kept === (name !== 'no-storage'), 'picks were not remembered');
  await page.locator('#ideas, #weapons').first().scrollIntoViewIfNeeded();
  await shot('folds');
  await unfold();
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(wide <= 0, `page is ${wide} px too wide`);
  const small = await page.evaluate(() => [...document.querySelectorAll('button, nav a')].filter((b) => b.offsetHeight && b.offsetHeight < 44).length);
  expect(!small, `${small} buttons are under 44 px high`);
  expect(new Set(requests).size === 1, `outside requests: ${requests}`);
  console.log(`${name}: ${errors.length ? errors.join('\n  ') : 'fine'}`);
  failed ||= errors.length > 0;
  await context.close();
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
