// Solves a puzzle room of every kind in a real browser, with real clicks and taps, on several screen shapes.
// Run with: node scripts/puzzles.mjs [screenshot-folder]. ONLY=desktop,phone-upright picks screens.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';

const PORT = +(process.env.PORT ?? 4197);
const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });
const server = await preview({ build: { outDir: 'dist-e2e' }, preview: { port: PORT, strictPort: true, host: '127.0.0.1' } });
const browser = await chromium.launch();
const phone = { hasTouch: true, isMobile: true };
const DEVICES = {
  desktop: { viewport: { width: 1280, height: 800 } },
  'phone-sideways': { viewport: { width: 844, height: 390 }, ...phone },
  'phone-small-sideways': { viewport: { width: 667, height: 375 }, ...phone },
  'phone-upright': { viewport: { width: 390, height: 844 }, ...phone },
};
const only = process.env.ONLY?.split(',') ?? Object.keys(DEVICES);
let failed = false;

async function solveOn(name) {
  const options = DEVICES[name];
  const page = await browser.newPage(options);
  page.setDefaultTimeout(30000);
  await page.addInitScript(() => (window.rough = true));
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const press = (sel) => (options.hasTouch ? page.tap(sel) : page.click(sel));
  const shot = (label) => shots && page.screenshot({ path: `${shots}/${name}-${label}.png` });
  const game = () => page.evaluate(() => ({ s: window.__game.state }));
  const mark = () => page.evaluate(() => void (window.__before = window.__game.state));
  const landed = () => page.waitForFunction(() => window.__game.state !== window.__before && !window.__game.busy);
  const point = async (x, y, up) => {
    const spot = await page.evaluate(([x, y, up]) => {
      const p = window.__game.at(x, y, up);
      const box = document.getElementById('stage').getBoundingClientRect();
      return [box.x + p.x, box.y + p.y];
    }, [x, y, up]);
    await (options.hasTouch ? page.touchscreen.tap(...spot) : page.mouse.click(...spot));
  };
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await page.waitForFunction(() => window.__game, null, { timeout: 40000 });
  await press('#play-run');
  // A hint marks the tile to stand on.
  await page.evaluate(() => {
    window.__game.visit(3, 2, 'crates');
    const p = window.__game.state.players[0];
    Object.assign(p, { hints: 1, stats: { ...p.stats, hints: 1 } });
    window.__game.redraw();
  });
  await mark();
  await press('#hint-ask');
  await landed();
  await shot('hint');
  if (!(await page.textContent('#hint')).startsWith('Stand on the gold tile') || (await page.isEnabled('#hint-ask'))) errors.push('The hint does not work');
  // Solve one puzzle of each kind, with real presses, and find the door open.
  await page.evaluate(() => window.__game.hurry(40));
  for (const kind of ['crates', 'mirrors', 'ice', 'circuit', 'lamps']) {
    await page.evaluate((kind) => window.__game.visit(3, 2, kind), kind);
    await page.waitForTimeout(shots ? 1500 : 100);
    await shot(kind);
    const fits = await page.evaluate(() => ['hint', 'status'].every((id) => {
      const el = document.getElementById(id);
      return el.getBoundingClientRect().top >= 0 && el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1;
    }));
    if (!fits) errors.push(`The text in the ${kind} room is cut off`);
    if (await page.isEnabled('#end')) errors.push(`The ${kind} room can be left at once`);
    let undone = false;
    for (let i = 0; i < 160 && !(await game()).s.puzzle.solved; i++) {
      const a = await page.evaluate(() => window.__game.nextStep());
      await mark();
      await point(a.x, a.y, a.type === 'move' || a.type === 'step' ? 0 : 0.3);
      await landed();
      if (a.type === 'move' || undone || (await game()).s.puzzle.solved) continue;
      // Take the first step back, and do it again.
      undone = true;
      await shot(`${kind}-step`);
      await mark();
      await press('#undo');
      await landed();
      if ((await game()).s.puzzle.log.length) errors.push(`Undo did not work in the ${kind} room`);
      // Starting over asks first, and costs 2 health.
      const redo = await page.evaluate(() => window.__game.nextStep());
      await mark();
      await point(redo.x, redo.y, redo.type === 'step' ? 0 : 0.3);
      await landed();
      await press('#reload');
      await shot(`${kind}-sure`);
      if ((await game()).s.players[0].hp !== 20) errors.push('Starting over did not ask first');
      await mark();
      await press('#reload');
      await landed();
      const reset = (await game()).s;
      if (reset.puzzle.log.length || reset.players[0].hp !== 18) errors.push(`Starting over did not work in the ${kind} room`);
    }
    const { puzzle, goal } = (await game()).s;
    if (!puzzle.solved || (goal && goal.status !== 'won')) errors.push(`The ${kind} puzzle was not solved the short way`);
    await shot(`${kind}-done`);
    if (kind === 'ice') {
      // Still slippery: stand beside it, and slide.
      const way = await page.evaluate(() => window.__game.slide());
      await mark();
      await point(way.x, way.y, 0);
      await landed();
      const [p] = (await game()).s.players;
      if (p.x !== way.x || p.y !== way.y) errors.push('The ice is not slippery once solved');
      await shot('ice-after');
    }
  }
  console.log(`${name}: ${errors.length ? errors.join('\n  - ') : 'all puzzles solved, ok'}`);
  failed ||= errors.length > 0;
  await page.close();
}

try {
  await Promise.all(only.map(solveOn));
} finally {
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
