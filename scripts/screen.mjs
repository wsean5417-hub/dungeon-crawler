// Points at every kind of enemy and every boss on many screen shapes, and checks that the fight screen stays put:
// text never changes the size of the room, nothing is cut off, and nothing lies over a tile that can be pressed.
// Run with: node scripts/screen.mjs [screenshot-folder], after building as for the playtest. ONLY=390x844 picks shapes.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { preview } from 'vite';

const PORT = +(process.env.PORT ?? 4196);
const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });
const about = readFileSync(new URL('../src/engine/worlds.ts', import.meta.url), 'utf8').match(/ABOUT[^{]*\{([\s\S]*?)\n\};/)[1];
const kinds = [...about.matchAll(/^ {2}(\w+): '/gm)].map((m) => m[1]);
const BOSSES = ['queen', 'commander', 'warden', 'twin', 'foreman', 'captain', 'headliner', 'root'];
const plain = kinds.filter((k) => !BOSSES.includes(k));
if (kinds.length < 26 || !BOSSES.every((b) => kinds.includes(b))) throw new Error('Could not read the list of enemies');
/** Every kind, three at a time, then every boss. The world only changes what it looks like. */
const FIGHTS = [...Array.from({ length: Math.ceil(plain.length / 3) }, (_, i) => [plain.slice(i * 3, i * 3 + 3), null]), ...BOSSES.map((b) => [['crawler', 'trooper'], b])];
const SHAPES = ['1920x1080', '1280x800', '1024x768', '768x1024', '844x390', '667x375', '753x322', '390x844', '360x640'].filter((s) => !process.env.ONLY || process.env.ONLY.split(',').includes(s));

const server = await preview({ build: { outDir: 'dist-e2e' }, preview: { port: PORT, strictPort: true, host: '127.0.0.1' } });
const browser = await chromium.launch();
let failed = false;

for (const shape of SHAPES) {
  const [width, height] = shape.split('x').map(Number);
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 1000, isMobile: width < 1000 });
  page.setDefaultTimeout(60_000);
  const errors = new Set();
  page.on('pageerror', (e) => errors.add(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.add(m.text()));
  await page.addInitScript(() => (window.rough = true));
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await page.waitForFunction(() => window.__game);
  await page.evaluate(() => {
    const $ = (id) => document.getElementById(id);
    const frame = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
    const box = (el) => el.getBoundingClientRect();
    const cross = (a, b) => a.width && b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    const seen = (el) => el.checkVisibility({ visibilityProperty: true }) && box(el).width > 1;
    const said = (sel) => [...document.querySelectorAll(sel)].filter(seen);
    window.__check = {
      frame,
      /** Things that are cut off, too small or on top of each other, whatever is going on. */
      layout: (what) => {
        const out = [];
        for (const b of said('#app button')) {
          const r = box(b);
          if (r.height < 43.5 || r.width < 27) out.push(`${what}: ${b.id} is too small`);
        }
        const all = said('#app button, .face, #turn, #goal, .stat:not(:has(#hp-text, #ammo)), #hint, #moves, .gauge, .boss-bar, .info');
        for (const el of all) {
          const r = box(el);
          if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) out.push(`${what}: ${el.id || el.className} is off the screen`);
          for (const b of all) if (el !== b && !b.closest('.info') && !el.closest('.info') && all.indexOf(el) < all.indexOf(b) && !$('target').contains(el) && !$('target').contains(b) && cross(r, box(b))) out.push(`${what}: ${el.id || el.className} lies over ${b.id || b.className}`);
        }
        return out;
      },
      /** Tiles of the room, and the first of each passage if the door is open, that something else would take the press of. */
      floor: (what) => {
        const { state: s, at } = window.__game;
        const from = box($('stage'));
        const tiles = [];
        for (let x = 0; x < s.w; x++) for (let y = 0; y < s.h; y++) tiles.push([x, y]);
        if (s.status === 'exploring') for (const e of s.exits) for (const t of e.tiles) tiles.push([s.w - 0.1, t.y]);
        const bad = tiles.filter(([x, y]) => {
          const p = at(x, y, 0);
          return document.elementFromPoint(from.x + p.x, from.y + p.y) !== $('view');
        });
        return bad.length ? [`${what}: ${bad.length} tiles cannot be pressed, such as ${bad[0]}`] : [];
      },
      point: async (e) => {
        const from = box($('stage'));
        const p = window.__game.at(e.x, e.y, 0.4);
        $('view').dispatchEvent(new PointerEvent('pointermove', { clientX: from.x + p.x, clientY: from.y + p.y, pointerId: 1, isPrimary: true, pointerType: 'mouse', bubbles: true }));
        await frame();
      },
    };
  });
  let checked = 0;
  for (const [some, boss] of FIGHTS) {
    const found = await page.evaluate(async ([some, boss]) => {
      const g = window.__game;
      const c = window.__check;
      const $ = (id) => document.getElementById(id);
      const size = () => { const r = $('stage').getBoundingClientRect(); return [r.x, r.y, r.width, r.height].join(); };
      const before = size();
      g.foes('station', some, boss ?? undefined);
      await c.frame();
      await c.frame();
      const out = [...c.floor(some.join()), ...c.layout(boss ?? some.join())];
      let n = 0;
      for (const e of g.state.enemies) {
        await c.point(e);
        const who = `${e.name}`;
        if (size() !== before) out.push(`${who}: the room changed size, from ${before} to ${size()}`);
        if (!$('hint').textContent.includes(e.name)) {
          // Something else can stand in front of it.
          if (e.kind === boss) out.push(`${who}: nothing is said about it`);
          continue;
        }
        n++;
        if (document.querySelector('.face.lit')?.dataset.id !== e.id) out.push(`${who}: its face is not lit up`);
        if (!document.querySelector('.info b').textContent.startsWith(`${e.number}. `)) out.push(`${who}: its number is missing`);
        out.push(...c.layout(who));
        // The hint keeps clear of the floor, except on the smallest phones, where it may lie over the far wall.
        const from = $('stage').getBoundingClientRect();
        const r = $('hint').getBoundingClientRect();
        for (const [x, y] of [[0, 0], [g.state.w - 1, 0], [0, g.state.h - 1], [g.state.w - 1, g.state.h - 1]]) {
          const p = g.at(x, y, 0);
          if (r.left < from.x + p.x && r.right > from.x + p.x && r.top < from.y + p.y && r.bottom > from.y + p.y) out.push(`${who}: the hint lies over the floor`);
        }
      }
      return { out, n };
    }, [some, boss]);
    checked += found.n;
    for (const e of found.out) errors.add(e);
    if (shots && boss === 'warden') await page.screenshot({ path: `${shots}/${shape}-warden.png` });
  }
  // The room clear, and a puzzle.
  const rooms = await page.evaluate(async () => {
    const g = window.__game;
    const c = window.__check;
    g.visit(3, 5);
    Object.assign(g.state, { enemies: [], status: 'exploring' });
    g.redraw();
    await c.frame();
    await c.frame();
    const out = [...c.floor('The room clear'), ...c.layout('The room clear')];
    for (const kind of ['crates', 'mirrors', 'ice', 'circuit', 'lamps']) {
      g.visit(3, 2, kind);
      await c.frame();
      await c.frame();
      out.push(...c.floor(kind), ...c.layout(kind));
    }
    // Every bonus goal, with a crowd in the turn order.
    const goals = new Set();
    for (let seed = 1; seed < 40; seed++) {
      g.visit(5, seed, ['nest', 'guards', 'lair'][seed % 3]);
      const { goal } = g.state;
      if (goals.has(goal.kind)) continue;
      goals.add(goal.kind);
      await c.frame();
      out.push(...c.layout(`${goal.kind}, ${g.state.enemies.length} enemies`));
    }
    return out;
  });
  for (const e of rooms) errors.add(e);
  if (checked < kinds.length) errors.add(`Only ${checked} enemies were pointed at`);
  console.log(`${shape}: ${checked} enemies pointed at, ${errors.size ? `FAILED\n  - ${[...errors].slice(0, 25).join('\n  - ')}` : 'ok'}`);
  failed ||= errors.size > 0;
  await page.close();
}
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
