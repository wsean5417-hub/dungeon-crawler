// Measures what the game costs: in every world, in its boss fight, and aboard the ship. Run it alone, as it is about time.
//   node scripts/measure.mjs <name> [world,world]     writes lab/real10/measured/<name>.json
//   node scripts/measure.mjs --compare <before> <after>
// There is no graphics card here. What one would have to do is counted (draw calls, triangles, memory), and the time a
// whole picture takes on the processor says how heavy it is next to another one, not how long it takes on a phone.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { preview } from 'vite';

const DIR = new URL('../lab/real10/measured/', import.meta.url);
const COLUMNS = [
  ['enter', 'first ms', 0], ['stall', 'stall ms', 0], ['idle', 'idle ms', 1], ['busy', 'busy ms', 1], ['busyMost', 'slowest 5% ms', 1], ['picture', 'picture ms', 0],
  ['calls', 'calls', 0], ['triangles', 'triangles', 0], ['trianglesMost', 'most triangles', 0], ['textures', 'textures MB', 1], ['buffers', 'shapes MB', 1], ['targets', 'targets MB', 1], ['programs', 'shaders', 0], ['heap', 'memory MB', 0],
];
const read = (name) => JSON.parse(readFileSync(new URL(`${name}.json`, DIR), 'utf8'));
const table = (rows, show) => {
  const lines = [['', ...COLUMNS.map((c) => c[1])], ...Object.entries(rows).map(([name, r]) => [name, ...COLUMNS.map(([key, , digits]) => show(r, name, key, digits))])];
  const wide = lines[0].map((_, i) => Math.max(...lines.map((l) => l[i].length)));
  return lines.map((l) => l.map((c, i) => (i ? c.padStart(wide[i]) : c.padEnd(wide[i]))).join('  ')).join('\n');
};
if (process.argv[2] === '--compare') {
  const [a, b] = [read(process.argv[3]), read(process.argv[4])];
  console.log(table(b.scenes, (r, name, key, digits) => {
    const was = a.scenes[name]?.[key];
    return was ? `${r[key].toFixed(digits)} (${r[key] >= was ? '+' : ''}${Math.round((r[key] / was - 1) * 100)}%)` : r[key].toFixed(digits);
  }));
  console.log('\nbefore', a.load, '\nafter ', b.load);
  process.exit();
}

const name = process.argv[2] ?? 'now';
const PORT = +(process.env.PORT ?? 4197);
const SLOW = 4;
const WORLDS = { station: 'queen', pirate: 'captain', mine: 'commander', castle: 'twin', jungle: 'root', volcano: 'foreman', neon: 'headliner', tomb: 'warden' };
const KINDS = {
  station: ['crawler', 'trooper', 'spitter', 'brute'], pirate: ['crab', 'pirate', 'cannoneer'], mine: ['burrower', 'miner', 'yeti'], castle: ['ghost', 'knight', 'armour'],
  jungle: ['beetle', 'wasp', 'snapper'], volcano: ['cinder', 'stoker', 'hammerer'], neon: ['thug', 'drone', 'bouncer'], tomb: ['scarabs', 'mummy', 'statue'],
};
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await preview({ build: { outDir: 'dist-e2e' }, preview: { port: PORT, strictPort: true, host: '127.0.0.1' } });
const browser = await chromium.launch({ args: ['--js-flags=--expose-gc', '--enable-precise-memory-info'] });

/** Keeps count of what is sent to the graphics card, and what is kept there. */
const watchCard = () => {
  const gl = WebGL2RenderingContext.prototype;
  const card = (window.__card = { calls: 0, triangles: 0, kept: { textures: new Map(), buffers: new Map(), targets: new Map() }, programs: 0 });
  const wrap = (key, f) => {
    const was = gl[key];
    gl[key] = function (...a) {
      f.call(this, ...a);
      return was.apply(this, a);
    };
  };
  const shapes = (mode, n) => (mode === 4 ? n / 3 : mode === 5 || mode === 6 ? n - 2 : 0);
  const drew = (mode, n, times = 1) => { card.calls++; card.triangles += shapes(mode, n) * times; };
  wrap('drawElements', (mode, n) => drew(mode, n));
  wrap('drawArrays', (mode, _, n) => drew(mode, n));
  wrap('drawElementsInstanced', (mode, n, _t, _o, times) => drew(mode, n, times));
  wrap('drawArraysInstanced', (mode, _, n, times) => drew(mode, n, times));
  const wide = { 0x8229: 1, 0x822b: 2, 0x8058: 4, 0x8c43: 4, 0x881a: 8, 0x8814: 16, 0x822d: 2, 0x822f: 4, 0x822e: 4, 0x8230: 8, 0x8c3a: 4, 0x81a5: 2, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x8cad: 8, 0x1908: 4, 0x1907: 3, 0x8051: 3, 0x8c41: 3, 0x1903: 1 };
  const bytes = (format) => wide[format] ?? 4;
  let unit = 0;
  const bound = new Map();
  wrap('activeTexture', (u) => (unit = u));
  wrap('bindTexture', (to, t) => bound.set(`${unit} ${to}`, t));
  const face = (to) => (to >= 0x8515 && to <= 0x851a ? 0x8513 : to);
  const keep = (to, size, level = 0) => {
    const t = bound.get(`${unit} ${face(to)}`);
    if (!t) return;
    const parts = card.kept.textures.get(t) ?? new Map();
    parts.set(`${to} ${level}`, size);
    card.kept.textures.set(t, parts);
  };
  const levels = (n, w, h, d, b) => { let sum = 0; for (let i = 0; i < n; i++) sum += Math.max(1, w >> i) * Math.max(1, h >> i) * d * b; return sum; };
  wrap('texStorage2D', (to, n, f, w, h) => keep(to, levels(n, w, h, to === 0x8513 ? 6 : 1, bytes(f))));
  wrap('texStorage3D', (to, n, f, w, h, d) => keep(to, levels(n, w, h, d, bytes(f))));
  wrap('texImage2D', (to, level, f, ...r) => keep(to, r.length >= 5 ? r[0] * r[1] * bytes(f) : (r[2]?.width ?? 0) * (r[2]?.height ?? 0) * bytes(f), level));
  wrap('texImage3D', (to, level, f, w, h, d) => keep(to, w * h * d * bytes(f), level));
  wrap('compressedTexSubImage2D', (to, level, _x, _y, _w, _h, _f, data) => keep(to, data?.byteLength ?? 0, level));
  wrap('deleteTexture', (t) => card.kept.textures.delete(t));
  const buffers = new Map();
  wrap('bindBuffer', (to, b) => buffers.set(to, b));
  wrap('bufferData', (to, data) => buffers.get(to) && card.kept.buffers.set(buffers.get(to), typeof data === 'number' ? data : (data?.byteLength ?? 0)));
  wrap('deleteBuffer', (b) => card.kept.buffers.delete(b));
  let rb = null;
  wrap('bindRenderbuffer', (_, r) => (rb = r));
  wrap('renderbufferStorage', (_, f, w, h) => rb && card.kept.targets.set(rb, w * h * bytes(f)));
  wrap('renderbufferStorageMultisample', (_, n, f, w, h) => rb && card.kept.targets.set(rb, w * h * bytes(f) * Math.max(1, n)));
  wrap('deleteRenderbuffer', (r) => card.kept.targets.delete(r));
  wrap('linkProgram', () => card.programs++);
  wrap('deleteProgram', () => card.programs--);
  card.sizes = () => {
    const sum = (m) => [...m.values()].reduce((s, v) => s + (typeof v === 'number' ? v : [...v.values()].reduce((a, b) => a + b, 0)), 0) / 2 ** 20;
    return { textures: sum(card.kept.textures), buffers: sum(card.kept.buffers), targets: sum(card.kept.targets), programs: card.programs };
  };
  // Runs the game by hand: each frame by itself, with nothing else in between.
  window.__frames = async (n, { each, until } = {}) => {
    const { view } = window.__game;
    const out = [];
    for (let i = 0; i < n && !until?.(); i++) {
      [card.calls, card.triangles] = [0, 0];
      const from = performance.now();
      view.step(1000 / 60);
      out.push({ ms: performance.now() - from, calls: card.calls, triangles: card.triangles });
      each?.(i);
      await new Promise((r) => setTimeout(r));
    }
    return out;
  };
};
const PROFILE = JSON.stringify({ profile: { earned: 900, owned: ['axe', 'shotgun', 'grenades', 'dagger'], melee: 'axe', gun: 'shotgun', grenades: true, upgrades: {}, best: 2 }, run: null, fight: null });
const open = async () => {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => console.log('ERROR', String(e).slice(0, 300)));
  await page.addInitScript(watchCard);
  // Small pictures, as they are slow to draw here, except for the few that are about just that.
  await page.addInitScript(() => Object.defineProperty(window, 'devicePixelRatio', { get: () => 0.25 }));
  await page.addInitScript((p) => { localStorage.setItem('dungeon-crawler-menu', 'new'); localStorage.setItem('dungeon-crawler', p); }, PROFILE);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  let loaded = 0;
  cdp.on('Network.loadingFinished', (e) => (loaded += e.encodedDataLength));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
  const from = Date.now();
  await page.goto(`http://127.0.0.1:${PORT}`);
  await page.waitForFunction(() => window.__game?.ship);
  const ready = Date.now() - from;
  // By hand from here on, and never at a lower quality because it is slow here.
  await page.evaluate(() => { const { view } = window.__game; view.rate = 0; view.slowFrames = -1e9; });
  return { page, ready, loaded: () => loaded / 2 ** 20 };
};
const middle = (list, at = 0.5) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * at))] ?? 0;
/** What is there now: standing still, and then while something goes on. */
const look = async (page, busy) => {
  const idle = await page.evaluate(async () => { await window.__frames(25); return window.__frames(40); });
  const loud = busy ? await busy() : idle;
  const heavy = await page.evaluate(async () => {
    const gl = document.querySelector('canvas').getContext('webgl2');
    const one = new Uint8Array(4);
    const times = [];
    const { view } = window.__game;
    const size = (ratio) => { view.maxRatio = view.deck.ratio = ratio; view.resize(); };
    size(2);
    for (let i = 0; i < 4; i++) {
      const from = performance.now();
      window.__game.view.step(1000 / 60);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
      times.push(performance.now() - from);
      await new Promise((r) => setTimeout(r));
    }
    window.gc?.();
    const out = { times, ...window.__card.sizes(), heap: performance.memory.usedJSHeapSize / 2 ** 20 };
    size(0.25);
    view.step(0);
    return out;
  });
  const all = [...idle, ...loud];
  return {
    idle: middle(idle.map((f) => f.ms)), busy: middle(loud.map((f) => f.ms)), busyMost: middle(loud.map((f) => f.ms), 0.95), picture: middle(heavy.times.slice(1)),
    calls: middle(idle.map((f) => f.calls)), triangles: middle(idle.map((f) => f.triangles)), trianglesMost: Math.max(...all.map((f) => f.triangles)),
    textures: heavy.textures, buffers: heavy.buffers, targets: heavy.targets, programs: heavy.programs, heap: heavy.heap,
  };
};
/** Goes in, and gives how long it was until the first picture and the longest time nothing could move. */
const enter = (page, world, kinds, boss) => page.evaluate(async ([world, kinds, boss]) => {
  let [stall, last, on] = [0, performance.now(), true];
  const beat = () => { const now = performance.now(); stall = Math.max(stall, now - last); last = now; if (on) setTimeout(beat); };
  beat();
  const from = performance.now();
  window.__game.foes(world, kinds, boss);
  window.__game.view.rate = 0;
  await window.__frames(1);
  const first = performance.now() - from;
  await window.__frames(20);
  on = false;
  return { enter: first, stall };
}, [world, kinds, boss]);
/** The enemies' turn, twice, and everybody going down at the end. */
const battle = (page) => () => page.evaluate(async () => {
  const g = window.__game;
  const out = [];
  for (let turn = 0; turn < 2 && g.state.status === 'fighting'; turn++) {
    document.getElementById('end').click();
    out.push(...(await window.__frames(200, { until: () => !g.busy && out.length > 0 })));
    for (const p of g.state.players) p.hp = p.maxHp;
  }
  void g.play(g.state.enemies.map((e) => ({ type: 'attack', id: g.state.players[0].id, style: 'gun', hit: { target: e.id, damage: 99, hp: 0, cover: false, defended: false } })));
  out.push(...(await window.__frames(90)));
  return out;
});

const only = process.argv[3]?.split(',');
const scenes = {};
const result = { slowed: SLOW, load: {}, scenes, tour: [] };
const began = Date.now();
const show = (label, r) => { scenes[label] = r; console.log(`${((Date.now() - began) / 1000).toFixed(0)} s: ${label}`); };
for (const [world, boss] of Object.entries(WORLDS)) {
  if (only && !only.includes(world)) continue;
  const { page, ready, loaded } = await open();
  if (!result.load.ready) {
    result.load = { ready, megabytes: +loaded().toFixed(2) };
    show('ship', { enter: ready, stall: 0, ...(await look(page)) });
  }
  const kinds = KINDS[world];
  const went = await enter(page, world, kinds);
  show(world, { ...went, ...(await look(page, battle(page))) });
  const on = await enter(page, world, [kinds[0], kinds[1]], boss);
  show(`${world}, ${boss}`, { ...on, ...(await look(page, battle(page))) });
  await page.close();
}
// Everything one after the other, to see whether what is left behind is thrown away.
if (!only) {
  const { page } = await open();
  for (const world of [...Object.keys(WORLDS), ...Object.keys(WORLDS).slice(0, 2)]) {
    await enter(page, world, KINDS[world]);
    result.tour.push(await page.evaluate((world) => { window.gc?.(); return { world, ...window.__card.sizes(), heap: performance.memory.usedJSHeapSize / 2 ** 20 }; }, world));
  }
}
const round = (_, v) => (typeof v === 'number' ? +v.toFixed(2) : v);
mkdirSync(DIR, { recursive: true });
writeFileSync(new URL(`${name}.json`, DIR), `${JSON.stringify(result, round, 1)}\n`);
console.log(`\n${table(scenes, (r, _, key, digits) => r[key].toFixed(digits))}\n`);
console.log(result.load);
for (const t of result.tour) console.log(`${t.world.padEnd(9)} textures ${t.textures.toFixed(0)} MB, shapes ${t.buffers.toFixed(0)} MB, shaders ${t.programs}, memory ${t.heap.toFixed(0)} MB`);
await browser.close();
await server.close();
process.exit();
