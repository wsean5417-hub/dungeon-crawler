/** The Headliner, twice: a mirror ball in a fur coat behind the decks, and a boombox with four arms that brings its own. */
import { type BufferGeometry, Matrix4, TorusGeometry, Vector3 } from 'three';
import { both, fur, loft, paint, range, type Ring, sheet, tube } from '../../src/render/clay';
import { fist, hand } from '../../src/render/folk';
import { at, ball, glow, GUNMETAL, move, type Part, plain, RUBBER, slab, type Stuff, taper, V } from '../../src/render/real';
import { along, CHROME, put, root, some } from './tools';

const BLACK: Stuff = ['#15131b', 0.32, 0.25, 0, 0.2];
const CASE: Stuff = ['#24212e', 0.6, 0.1, 0, 0.5];
const VINYL: Stuff = ['#0c0b0f', 0.22, 0.1, 0, 0];
const PINK = '#ff2f92';
const CYAN = '#22d8ff';
const VIOLET = '#8a3dff';
const GOLD: Stuff = ['#e0ab3c', 0.22, 1, 0, 0.1];

/** A turntable with a record on it, its middle at the origin, top of the record at 0.075. */
const deck = (label: string, armed = 1): Part[] => [
  [taper(V(0, 0, 0), V(0, 0.045, 0), 0.3, 0.3, 40), CHROME],
  ...range(28).map((i): Part => { const a = (i / 28) * Math.PI * 2; return [ball(0.0085, Math.cos(a) * 0.3, 0.024, Math.sin(a) * 0.3, [1, 1, 1], 6), i % 2 ? glow('#ff5a3a', 2) : BLACK]; }),
  [taper(V(0, 0.045, 0), V(0, 0.068, 0), 0.285, 0.285, 44), VINYL],
  ...[0.15, 0.185, 0.22, 0.255].map((r): Part => [at(new TorusGeometry(r, 0.0035, 5, 44).rotateX(Math.PI / 2), 0, 0.0685, 0), ['#2c2a36', 0.12, 0.4, 0, 0]]),
  [taper(V(0, 0.066, 0), V(0, 0.073, 0), 0.1, 0.1, 28), glow(label, 1.2)], [taper(V(0, 0.07, 0), V(0, 0.095, 0), 0.012, 0.009, 8), CHROME],
  // The arm with the needle.
  [taper(V(-0.2, 0, 0.33 * armed), V(-0.2, 0.1, 0.33 * armed), 0.045, 0.04, 14), CHROME], [tube([V(-0.24, 0.1, 0.36 * armed), V(-0.2, 0.105, 0.33 * armed), V(0.02, 0.1, 0.3 * armed), V(0.11, 0.09, 0.2 * armed)], 0.011, 0.009, 7), CHROME],
  [slab(0.055, 0.025, 0.03, 0.125, 0.084, 0.185 * armed, 0.005), GOLD],
];
/** Knobs, faders and two dancing needles, on something lying at y 0. */
const mixer = (wide: number, deep: number): Part[] => [
  [slab(deep, 0.075, wide, 0, 0.0375, 0, 0.012), ['#2a2733', 0.4, 0.5, 0, 0.2]],
  ...range(3).flatMap((i): Part[] => { const z = (i - 1) * wide * 0.3; return [[plain(deep * 0.42, 0.006, 0.014, deep * 0.2, 0.077, z), ['#050507', 0.9, 0, 0, 0]], [slab(0.035, 0.035, 0.05, deep * (0.1 + 0.09 * i), 0.09, z, 0.006), CHROME],
    ...[-0.1, -0.26].map((x, k): Part => [taper(V(deep * x, 0.075, z), V(deep * x, 0.108, z), 0.021, 0.017, 12), [glow(PINK, 1), glow(CYAN, 1), CHROME][(i + k) % 3]!])]; }),
  ...range(10).map((i): Part => [plain(0.02, 0.006, 0.02, -deep * 0.41, 0.077, (i - 4.5) * wide * 0.075), glow(i < 6 ? '#4dff7a' : i < 8 ? '#ffd23a' : '#ff3b3b', 2.4)]),
];
/** Bars of light, as high as the music is loud. In the plane x = 0, facing x. */
const bars = (wide: number, high: number, count: number, seed: number): Part[] => {
  const roll = some(seed);
  const steps = 8;
  return range(count).flatMap((i): Part[] => {
    const level = Math.round(steps * (0.35 + 0.6 * Math.abs(Math.sin(i * 1.1 + seed)) * roll(0.7, 1)));
    return range(steps).map((j): Part => [plain(0.014, (high / steps) * 0.66, (wide / count) * 0.72, 0, (j + 0.5) * (high / steps), ((i + 0.5) / count - 0.5) * wide), j < level ? glow([CYAN, '#4a7dff', VIOLET, '#d03aff', PINK][Math.floor((j / steps) * 5)]!, 1.7) : ['#17141f', 0.3, 0.2, 0, 0]]);
  });
};
const cone = (r: number, light: string, dead = false): Part[] => [
  [new TorusGeometry(r, r * 0.12, 10, 36).rotateY(Math.PI / 2), CHROME],
  [loft([[0.02, 0, 0, r * 0.96], [0.045, 0, 0, r * 0.86], [0.012, 0, 0, r * 0.76]], { sides: 32, fine: 3, ends: 'flat' }), RUBBER],
  [ball(r * 0.78, 0.0, 0, 0, [0.16, 1, 1], 28), dead ? ['#0a090c', 0.9, 0, 0, 1] : ['#2b2835', 0.5, 0.2, 0, 0.3]],
  ...(dead ? [] : [[ball(r * 0.27, r * 0.12, 0, 0, [0.55, 1, 1], 18), CHROME] as Part]),
  [new TorusGeometry(r * 1.15, r * 0.035, 6, 40).rotateY(Math.PI / 2), dead ? BLACK : glow(light, 2.4)],
];

/** Two cabinets, one on the other, facing x. */
export function speaker(dead = false): Part[] {
  const box = (h: number, y: number): Part[] => [[slab(0.8, h, 0.86, 0, y, 0, 0.04), CASE],
    ...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c): Part => [ball(0.075, a * 0.365, y + b * (h / 2 - 0.035), c * 0.395, [1, 1, 1], 12), GUNMETAL])))];
  const top: Part[] = [...box(0.78, 1.42), ...put(cone(0.24, CYAN, dead), 0.4, 1.32, 0), ...both((s): Part[] => put(cone(0.085, PINK, dead), 0.4, 1.68, 0.2 * s)), [taper(V(0, 1.8, -0.2), V(0, 1.8, 0.2), 0.02, 0.02, 8), CHROME]];
  return [...box(0.98, 0.52), ...put(cone(0.33, PINK, dead), 0.4, 0.55, 0), ...(dead ? put(top, 0.06, 0.1, 0.05, 0.3, 0.0, 0.13) : top),
    ...(dead ? [
      // Its insides hang out.
      ...range(5).map((i): Part => [tube([V(0.34, 0.55 + i * 0.03, -0.1 + i * 0.05), V(0.55, 0.5 - i * 0.04, -0.2 + i * 0.1), V(0.62 + i * 0.03, 0.2, -0.24 + i * 0.12), V(0.75, 0.03, -0.3 + i * 0.16)], 0.012, 0.01, 6), [['#c8322a', 0.5, 0, 0, 0], ['#2a6fc8', 0.5, 0, 0, 0], ['#d8b02a', 0.5, 0, 0, 0]][i % 3] as Stuff]),
      [sheet((u, v) => { const a = u * 5; const r = 0.05 + v * 0.22; return V(0.5 + 0.1 * Math.sin(a * 2) * v, 0.5 + Math.cos(a) * r, Math.sin(a) * r); }, 20, 3, 0.01), RUBBER] as Part,
    ] : [])];
}

/** The booth: three desks in a bow, lit from inside. The robot stands behind it, at x 0. */
function booth(): Part[] {
  const top = 1.02;
  const segment = (wide: number, seed: number, on: Part[]): Part[] => [
    [slab(0.72, top - 0.1, wide, -0.36, (top - 0.1) / 2 + 0.06, 0, 0.03), BLACK], [slab(0.86, 0.07, wide + 0.06, -0.36, top - 0.035, 0, 0.02), ['#3a3546', 0.3, 0.6, 0, 0.2]], [slab(0.8, 0.1, wide + 0.03, -0.36, 0.05, 0, 0.02), GUNMETAL],
    [plain(0.02, 0.022, wide, 0.072, top - 0.035, 0), glow(PINK, 3)], [plain(0.02, 0.022, wide - 0.02, 0.042, 0.075, 0), glow(CYAN, 3)],
    ...move(bars(wide - 0.12, top - 0.26, Math.round(wide * 9), seed), new Matrix4().setPosition(0.004, 0.13, 0)),
    ...put(on, -0.38, top, 0),
  ];
  const wing = (s: number) => put(segment(0.86, s > 0 ? 3 : 8, deck(s > 0 ? PINK : CYAN, -s)), 0.99, 0, 0.83 * s, 0.42 * s);
  return [...put(segment(0.86, 5, mixer(0.5, 0.5)), 1.08, 0, 0), ...wing(1), ...wing(-1),
    ...both((s): Part[] => [[taper(V(0.99, 0.04, 0.42 * s), V(0.99, top + 0.02, 0.42 * s), 0.05, 0.05, 12), CHROME]])];
}

/** All mirrors, with a pair of eyes made of light. Its middle is the origin. */
function mirrorBall(r: number): Part[] {
  const roll = some(77);
  const parts: Part[] = [[ball(r * 0.965, 0, 0, 0, [1, 1, 1], 30), ['#1a1722', 0.4, 0.5, 0, 0]]];
  const size = r * 0.185;
  for (let i = 1; i < 17; i++) {
    const up = Math.PI * (i / 17 - 0.5);
    const n = Math.max(3, Math.round((Math.cos(up) * Math.PI * 2 * r) / size));
    for (let k = 0; k < n; k++) {
      const a = ((k + (i % 2) * 0.5) / n) * Math.PI * 2;
      const out = V(Math.cos(up) * Math.cos(a), Math.sin(up), Math.cos(up) * Math.sin(a));
      const front = Math.abs(Math.atan2(out.z, out.x));
      if (out.y > -0.12 && out.y < 0.4 && front < 1.05) continue;
      const tint = roll(0, 1);
      const stuff: Stuff = tint > 0.93 ? glow(PINK, 1.2) : tint > 0.87 ? glow(CYAN, 1.2) : [['#f2f4ff', '#cfd6ea', '#b8c0d8', '#ffd9ee', '#d2f2ff'][Math.floor(tint * 5.7)] ?? '#f2f4ff', 0.05, 1, 0, 0];
      const tile = plain(size * 0.2, size * 0.9, size * 0.9, 0, 0, 0);
      // Each hangs a little differently, which is what makes them glitter.
      tile.rotateY(roll(-0.09, 0.09)).rotateZ(roll(-0.09, 0.09));
      parts.push([tile.applyMatrix4(along(out.clone().multiplyScalar(r * 0.975), out)), stuff]);
    }
  }
  // Glasses as wide as the face, and behind them it is happy, or pretends to be.
  const band = (y: number, a: number, off: number) => V(Math.cos(a) * Math.sqrt(1 - y * y) * (r + off), y * (r + off), Math.sin(a) * Math.sqrt(1 - y * y) * (r + off));
  const flip = (f: (u: number, v: number) => Vector3) => f;
  parts.push([sheet(flip((u, v) => band(-0.14 + 0.56 * v, 1.1 * (1 - 2 * u), 0.03 + 0.012 * Math.sin(v * Math.PI))), 30, 8, 0.025), ['#08070d', 0.06, 0.5, 0, 0]]);
  for (const v of [-0.15, 0.43]) parts.push([tube(range(17).map((i) => band(v, 1.1 * (1 - i / 8), 0.036)), 0.02, 0.02, 7, 2), GOLD]);
  for (const s of [-1, 1]) for (const [col, y0] of [[0, 0], [1, 1], [2, 2], [3, 2], [4, 1], [5, 0]] as const) for (const more of [0, 1]) {
    const a = (0.24 + col * 0.095) * s;
    parts.push([plain(0.012, 0.034, 0.03, 0, 0, 0).applyMatrix4(along(band(0.03 + (y0 + more) * 0.085, a, 0.052), V(Math.cos(a), 0.1, Math.sin(a)))), glow(CYAN, 4)]);
  }
  return parts;
}

const METAL: Stuff = ['#aeb4c4', 0.22, 0.95, 0, 0.15];
/** A metal arm: two tubes, a ball at the elbow, and rings. */
const limbOf = (a: Vector3, b: Vector3, c: Vector3, r: number, stuff: Stuff, ring: Stuff): Part[] => [
  [taper(a, b, r, r * 0.86, 16), stuff], [ball(r * 1.35, b.x, b.y, b.z, [1, 1, 1], 18), CHROME], [taper(b, c, r * 0.95, r * 0.72, 16), stuff],
  ...[0.3, 0.7].flatMap((t): Part[] => [[a, b], [b, c]].map(([p, q]): Part => { const m = p!.clone().lerp(q!, t); const d = q!.clone().sub(p!).normalize().multiplyScalar(r * 0.18); return [taper(m.clone().sub(d), m.add(d), r * 1.12, r * 1.12, 16), ring]; })),
  [ball(r * 0.95, c.x, c.y, c.z, [1, 1, 1], 14), CHROME],
];
const furry = (g: BufferGeometry, count: number, long: number, seed: number, light = '#ff8ac4', deep = '#c01868'): Part[] => {
  const spots = (p: Vector3) => (Math.sin(p.x * 13 + seed) * Math.sin(p.y * 12 + 1) * Math.sin(p.z * 13 + seed * 2) > 0.18 ? 0.9 : 0);
  const locks = fur(g, count, long, 0.026, 0.55);
  return [[paint(g, deep), ['#fff', 0.95, 0, 0, 1]], [paint(locks, light, [deep, (p) => 0.45 * (0.5 + 0.5 * Math.sin(p.y * 40 + p.x * 23))], ['#3a1450', spots]), ['#fff', 0.85, 0, 0, 0.3]]];
};

/** One hand on the record and one in the air, in a coat that cost more than the building. */
export function headlinerA(): Part[] {
  const parts: Part[] = [...booth()];
  const [hip, chest] = [0.98, 1.55];
  // Legs nobody ever sees: flares, and boots with soles like bricks.
  parts.push(...both((s): Part[] => [
    [loft([[0, hip, 0.14 * s, 0.15], [0.02, 0.62, 0.19 * s, 0.13], [0, 0.34, 0.22 * s, 0.17], [0, 0.2, 0.23 * s, 0.24]], { sides: 16, fine: 4 }), ['#3a2466', 0.35, 0.4, 0, 0.6]],
    [slab(0.46, 0.18, 0.24, 0.06, 0.09, 0.23 * s, 0.05), GOLD],
  ]));
  parts.push([loft([[0, 0.92, 0, 0.27, 0.2], [0, 1.12, 0, 0.22, 0.18], [0, 1.4, 0, 0.34, 0.25], [0, 1.68, 0, 0.44, 0.27], [0, 1.84, 0, 0.3, 0.2]], { sides: 24, fine: 4 }), BLACK],
    // What he has for a heart.
    ...put([[slab(0.05, 0.44, 0.5, 0, 0, 0, 0.03), CHROME] as Part, [slab(0.055, 0.38, 0.44, 0.004, 0, 0, 0.02), BLACK] as Part, ...put(bars(0.4, 0.34, 8, 2), 0.034, -0.17, 0)], 0.275, chest - 0.03, 0, 0, 0.08),
    ...range(3).map((i): Part => { const w = 0.19 + i * 0.045; return [loft(range(19).map((k): Ring => { const a = -1.7 + (k / 18) * 3.4; return [0.13 + Math.cos(a) * (0.2 + i * 0.022), 1.86 - (0.1 + i * 0.085) * Math.cos(a) ** 2, Math.sin(a) * w, 0.02, 0.02]; }), { sides: 8, fine: 2, shape: (_, t) => 1 + 0.25 * Math.sin(t * 90) }), GOLD]; }));
  // The coat: a back and two fronts, and a collar he could sleep in.
  const coat = (s: number) => loft([[-0.06, 0.62, 0.32 * s, 0.13, 0.3], [-0.05, 0.95, 0.33 * s, 0.13, 0.28], [-0.05, 1.3, 0.39 * s, 0.15, 0.29], [-0.04, 1.65, 0.45 * s, 0.17, 0.29], [-0.04, 1.86, 0.36 * s, 0.17, 0.22]], { sides: 18, fine: 5 });
  const back = loft([[-0.2, 0.56, 0, 0.38, 0.14], [-0.2, 0.95, 0, 0.37, 0.14], [-0.2, 1.4, 0, 0.44, 0.15], [-0.18, 1.86, 0, 0.42, 0.14]], { sides: 22, fine: 5 });
  parts.push(...furry(coat(1), 420, 0.17, 1), ...furry(coat(-1), 420, 0.17, 1.3), ...furry(back, 420, 0.17, 2));
  const collar = loft(range(17).map((i): Ring => { const a = -2.75 + (i / 16) * 5.5 + Math.PI; return [-0.02 + Math.cos(a) * 0.3 * 1.05, 1.96 + 0.05 * Math.cos(a + Math.PI) - (Math.abs(a - Math.PI) > 1.9 ? (Math.abs(a - Math.PI) - 1.9) * 0.28 : 0), Math.sin(a) * 0.36, 0.14]; }), { sides: 12, fine: 2 });
  parts.push(...furry(collar, 460, 0.15, 3, '#fff0f8', '#d8a0c8'));
  // Neck, head, and headphones like dustbin lids.
  parts.push([taper(V(0, 1.8, 0), V(0.02, 2.16, 0), 0.085, 0.08, 14), CHROME], ...both((s): Part[] => [[taper(V(-0.03, 1.8, 0.12 * s), V(0.0, 2.15, 0.09 * s), 0.022, 0.022, 8), GUNMETAL]]));
  const r = 0.4;
  const head = [...mirrorBall(r),
    [tube(range(17).map((i) => { const a = (i / 16) * Math.PI; return V(-0.04, Math.sin(a) * (r + 0.075), Math.cos(a) * (r + 0.07)); }), 0.045, 0.045, 10, 2), BLACK] as Part,
    [tube(range(17).map((i) => { const a = 0.35 + (i / 16) * (Math.PI - 0.7); return V(-0.04, Math.sin(a) * (r + 0.125), Math.cos(a) * (r + 0.12)); }), 0.018, 0.018, 8, 2), glow(PINK, 3)] as Part,
    ...both((s): Part[] => [[taper(V(-0.03, -0.02, (r - 0.02) * s), V(-0.03, -0.02, (r + 0.07) * s), 0.21, 0.19, 28), RUBBER], [taper(V(-0.03, -0.02, (r + 0.06) * s), V(-0.03, -0.02, (r + 0.15) * s), 0.185, 0.165, 28), BLACK], [at(new TorusGeometry(0.135, 0.02, 8, 32), -0.03, -0.02, (r + 0.15) * s), glow(CYAN, 3)], [ball(0.06, -0.03, -0.02, (r + 0.15) * s, [1, 1, 0.4], 14), GOLD]])];
  parts.push(...put(head, 0.05, 2.5, 0, 0, -0.12, 0.1));
  // Fur to the elbows and metal from there.
  const sleeveOf = (a: Vector3, b: Vector3, seed: number) => furry(root([a, a.clone().lerp(b, 0.4), a.clone().lerp(b, 0.8), b], (t) => 0.2 - 0.03 * t, 16, 5), 300, 0.15, seed);
  const [upA, upB, upC] = [V(0, 1.72, -0.52), V(0.12, 1.98, -0.98), V(0.2, 2.62, -0.98)];
  parts.push(...sleeveOf(upA, upA.clone().lerp(upB, 1.02), 4), ...limbOf(upA, upB, upC, 0.085, METAL, BLACK), ...hand(upC.clone().add(V(0, 0.05, 0)), V(0.12, 1, 0.1), V(1, 0, 0.25), METAL, { size: 2.5, curl: 0.15, rings: GOLD }));
  const [loA, loB, loC] = [V(0, 1.72, 0.52), V(0.18, 1.32, 0.98), V(0.5, 1.235, 0.92)];
  parts.push(...sleeveOf(loA, loA.clone().lerp(loB, 1.02), 5), ...limbOf(loA, loB, loC, 0.085, METAL, BLACK), ...hand(loC.clone().add(V(0.03, -0.02, 0)), V(1, -0.13, -0.1), V(0, -1, 0), METAL, { size: 2.3, curl: 0.12, rings: GOLD }));
  return parts;
}

/** The loudest one in the room is the room. */
export function headlinerB(): Part[] {
  const shell: Stuff = ['#12a3a0', 0.28, 0.15, 0, 0.25];
  const trim: Stuff = ['#ff5a2e', 0.32, 0.1, 0, 0.2];
  const cy = 1.92;
  const [deep, high, wide] = [0.62, 1.18, 2.2];
  const f = deep / 2;
  const box: Part[] = [
    [slab(deep, high, wide, 0, 0, 0, 0.1), shell], [slab(deep + 0.02, high - 0.14, wide - 0.16, 0.008, 0, 0, 0.05), ['#2a2835', 0.4, 0.4, 0, 0.2]],
    ...both((s): Part[] => [[slab(deep + 0.06, high + 0.05, 0.13, 0, 0, (wide / 2 - 0.02) * s, 0.05), CHROME], [slab(deep + 0.08, 0.1, 0.17, 0, 0.36, (wide / 2 - 0.02) * s, 0.03), trim]]),
    // Two woofers to look at you with, and heavy lids.
    ...both((s): Part[] => [
      ...put(cone(0.36, CYAN), f + 0.02, 0.1, 0.66 * s), [ball(0.21, f + 0.05, 0.1, 0.645 * s, [0.42, 1, 1], 22), glow('#eafcff', 0.9)], [ball(0.105, f + 0.12, 0.085, 0.61 * s, [0.4, 1, 1], 16), ['#07060a', 0.05, 0.2, 0, 0]], [ball(0.03, f + 0.158, 0.13, 0.58 * s, [0.5, 1, 1], 9), glow('#ffffff', 2)],
      [loft(range(9).map((i): Ring => { const a = -0.25 + (i / 8) * (Math.PI + 0.5); return [f + 0.1, 0.17 + Math.sin(a) * 0.26 + (s * Math.cos(a) * s) * -0.05, (0.66 + Math.cos(a) * 0.36) * s, 0.055, 0.075]; }), { sides: 10, fine: 3 }), trim],
      [sheet((u, v) => { const k = (u - 0.5) * 2; const top = 0.17 + Math.sqrt(Math.max(0, 1 - k * k)) * 0.27; const low = 0.19 + k * 0.05; return V(f + 0.115 + 0.05 * Math.sin(v * 3) * (1 - k * k), top + (low - top) * v, (0.66 - k * 0.33) * s); }, 14, 6, 0.03), trim],
    ]),
    // Tuner, buttons, and a volume knob for a nose.
    [slab(0.05, 0.12, 1.1, f + 0.01, 0.46, 0, 0.015), BLACK], [plain(0.052, 0.07, 1.02, f + 0.013, 0.46, 0), glow('#ff9a2e', 0.7)], ...range(15).map((i): Part => [plain(0.054, i % 3 ? 0.025 : 0.045, 0.008, f + 0.015, 0.46, (i - 7) * 0.066), ['#120c06', 0.8, 0, 0, 0]]), [plain(0.056, 0.085, 0.014, f + 0.017, 0.46, 0.21), glow('#ff2a2a', 3)],
    [taper(V(f, 0.13, 0), V(f + 0.15, 0.13, 0), 0.115, 0.1, 24), CHROME], ...range(16).map((i): Part => { const a = i * 0.3927; return [taper(V(f + 0.03, 0.13 + Math.cos(a) * 0.112, Math.sin(a) * 0.112), V(f + 0.145, 0.13 + Math.cos(a) * 0.1, Math.sin(a) * 0.1), 0.009, 0.009, 5), GUNMETAL]; }), [plain(0.012, 0.075, 0.018, f + 0.153, 0.17, 0), glow(PINK, 3)],
    // The mouth is where the tape goes, and its keys are the teeth.
    [slab(0.09, 0.4, 0.92, f + 0.02, -0.33, 0, 0.05), CHROME], [slab(0.1, 0.32, 0.82, f + 0.024, -0.33, 0, 0.04), ['#0a0810', 0.2, 0.3, 0, 0]],
    ...both((s): Part[] => [[taper(V(f + 0.06, -0.26, 0.17 * s), V(f + 0.085, -0.26, 0.17 * s), 0.058, 0.058, 18), ['#e8e2d0', 0.4, 0, 0, 0.1]], ...range(3).map((i): Part => [slab(0.03, 0.02, 0.05, f + 0.076, -0.26 + Math.cos(i * 2.09) * 0.045, 0.17 * s + Math.sin(i * 2.09) * 0.045, 0.004), BLACK])]),
    [plain(0.012, 0.05, 0.3, f + 0.074, -0.26, 0), ['#5a2f1a', 0.3, 0.2, 0, 0]],
    ...range(8).map((i): Part => [slab(0.13, 0.13, 0.088, f + 0.05, -0.43 - (i === 5 ? 0.02 : 0), (i - 3.5) * 0.098, 0.016), i === 2 ? GOLD : ['#efe9da', 0.25, 0, 0, 0.1]]),
    ...both((s): Part[] => range(3).map((i): Part => [taper(V(f, -0.42, (0.62 + i * 0.13) * s), V(f + 0.06, -0.42, (0.62 + i * 0.13) * s), 0.042, 0.036, 14), [glow(PINK, 1.5), glow('#ffd23a', 1.5), glow(CYAN, 1.5)][i]!])),
    // Handle and aerial.
    [tube([V(0, 0.55, -0.88), V(0, 0.8, -0.86), V(0, 0.88, -0.72), V(0, 0.88, 0), V(0, 0.88, 0.72), V(0, 0.8, 0.86), V(0, 0.55, 0.88)], 0.055, 0.055, 12, 6), CHROME], [taper(V(0, 0.88, -0.34), V(0, 0.88, 0.34), 0.078, 0.078, 18), RUBBER], ...both((s): Part[] => [[ball(0.1, 0, 0.6, 0.88 * s, [1, 0.8, 1], 16), trim]]),
    [taper(V(-0.2, 0.55, -0.95), V(-0.32, 1.1, -1.2), 0.022, 0.018, 8), CHROME], [taper(V(-0.32, 1.1, -1.2), V(-0.44, 1.62, -1.44), 0.013, 0.01, 7), CHROME], [ball(0.035, -0.445, 1.64, -1.45, [1, 1, 1], 12), glow('#ff2a2a', 4)],
  ];
  const parts: Part[] = put(box, 0, cy, 0, 0, 0.06, 0.05);
  // Hoses for legs, in very large trainers.
  parts.push([loft([[-0.02, 1.0, 0, 0.42, 0.22], [0, 1.16, 0, 0.5, 0.26], [0, 1.38, 0, 0.55, 0.26]], { sides: 22, fine: 3, ends: 'flat' }), GUNMETAL], [loft([[-0.02, 1.1, 0, 0.485, 0.262], [-0.02, 1.16, 0, 0.51, 0.275]], { sides: 24, fine: 1, ends: 'flat' }), trim]);
  parts.push(...both((s): Part[] => {
    const z = 0.42 * s;
    return [
      [root([V(-0.02, 1.04, 0.25 * s), V(0.08, 0.78, 0.36 * s), V(0.07, 0.56, z), V(-0.02, 0.34, z)], () => 0.125, 14, 12, (_, t) => 1 + 0.09 * Math.sin(t * 95)), ['#2d2b36', 0.55, 0.3, 0, 0.2]],
      [loft([[-0.03, 0.2, z, 0.165, 0.17], [-0.03, 0.34, z, 0.16, 0.165], [-0.04, 0.44, z, 0.18, 0.185]], { sides: 18, fine: 3, ends: 'flat' }), ['#f1ede4', 0.5, 0, 0, 0.3]],
      [loft([[-0.16, 0.17, z, 0.12, 0.1], [0.0, 0.2, z, 0.17, 0.14], [0.2, 0.18, z, 0.185, 0.13], [0.4, 0.15, z, 0.175, 0.1], [0.5, 0.13, z, 0.1, 0.07]], { sides: 18, fine: 4 }), ['#f1ede4', 0.5, 0, 0, 0.3]],
      [loft([[-0.2, 0.055, z, 0.13, 0.05], [-0.05, 0.055, z, 0.18, 0.055], [0.22, 0.055, z, 0.2, 0.055], [0.44, 0.055, z, 0.17, 0.055], [0.53, 0.06, z, 0.1, 0.045]], { sides: 16, fine: 4 }), ['#e4e0d6', 0.7, 0, 0, 0.3]],
      [loft([[-0.19, 0.075, z, 0.136, 0.012], [-0.05, 0.075, z, 0.186, 0.012], [0.22, 0.075, z, 0.206, 0.012], [0.44, 0.075, z, 0.176, 0.012], [0.53, 0.075, z, 0.1, 0.01]], { sides: 16, fine: 4 }), glow(PINK, 3)],
      ...range(4).map((i): Part => [taper(V(0.1 + i * 0.065, 0.335 - i * 0.028, z - 0.07), V(0.1 + i * 0.065, 0.335 - i * 0.028, z + 0.07), 0.015, 0.015, 7), trim]),
      ...both((k): Part[] => [[tube([V(-0.12, 0.16, z + 0.165 * k), V(0.03, 0.25, z + 0.178 * k), V(0.2, 0.28, z + 0.15 * k)], 0.022, 0.012, 7), shell]]),
    ];
  }));
  // The decks hang in front of him like a tray of ice creams, on straps from the handle.
  const [tx, ty] = [0.78, 1.16];
  const tray: Part[] = [
    [slab(0.74, 0.12, 1.86, 0, -0.06, 0, 0.03), BLACK], [slab(0.78, 0.035, 1.9, 0, -0.012, 0, 0.012), ['#3a3546', 0.3, 0.6, 0, 0.2]], [plain(0.02, 0.03, 1.84, 0.375, -0.075, 0), glow(PINK, 3)],
    ...put(deck(CYAN, 1), 0.0, 0.0, 0.56), ...put(deck(PINK, -1), 0.0, 0.0, -0.56), ...put(mixer(0.38, 0.5), 0.02, 0, 0),
  ];
  parts.push(...put(tray, tx, ty, 0));
  parts.push(...both((s): Part[] => [[taper(V(0.12, 1.1, 0.36 * s), V(0.46, 1.09, 0.36 * s), 0.05, 0.05, 12), CHROME], [taper(V(0.1, 1.02, 0.36 * s), V(0.52, 1.08, 0.36 * s), 0.03, 0.03, 10), GUNMETAL]]));
  // Four arms. The lower two play.
  const low = (s: number): Part[] => {
    const [a, b, c] = [V(0.08, 1.52, 1.12 * s), V(0.26, 1.1, 1.5 * s), V(0.66, 1.31, 1.0 * s)];
    return [[ball(0.14, a.x, a.y, a.z, [1, 1, 1], 18), CHROME], ...limbOf(a, b, c, 0.08, trim, BLACK), ...hand(c.clone().add(V(0.02, -0.02, -0.03 * s)), V(0.35, -0.32, -1 * s), V(0, -1, 0.32 * s), METAL, { size: 2.1, curl: 0.1 })];
  };
  parts.push(...low(1), ...low(-1));
  // One has the microphone.
  const [ma, mb, mc] = [V(0.06, 2.2, 1.14), V(0.5, 1.86, 1.68), V(0.98, 1.6, 1.2)];
  const way = V(-0.12, 0.2, -1).normalize();
  const grip = mc.clone().add(V(0.09, 0.04, -0.09));
  parts.push([ball(0.15, ma.x, ma.y, ma.z, [1, 1, 1], 18), CHROME], ...limbOf(ma, mb, mc, 0.085, shell, BLACK), ...fist(grip, way, mb, METAL, 2.1),
    [taper(grip.clone().addScaledVector(way, -0.24), grip.clone().addScaledVector(way, 0.3), 0.034, 0.05, 14), BLACK], [ball(0.095, ...(grip.clone().addScaledVector(way, 0.36).toArray() as [number, number, number]), [1, 1, 1], 20), ['#b8bcc8', 0.35, 0.9, 0, 1.4]], [taper(grip.clone().addScaledVector(way, 0.29), grip.clone().addScaledVector(way, 0.32), 0.075, 0.09, 18), GOLD]);
  // And one is its own biggest fan.
  const [fa, fb, fc] = [V(0.02, 2.2, -1.14), V(0.12, 2.12, -1.66), V(0.2, 2.62, -1.7)];
  const foam: Stuff = ['#ff3d8f', 0.95, 0, 0, 0.7];
  const palm: Part[] = [
    [loft([[0, -0.08, 0, 0.17, 0.09], [0, 0.05, 0, 0.2, 0.105], [0, 0.28, 0, 0.25, 0.115], [0, 0.44, 0, 0.24, 0.11]], { sides: 20, fine: 4, ends: 'flat' }), foam],
    [loft([[0, 0.36, 0.12, 0.092, 0.095], [0, 0.6, 0.115, 0.092, 0.095], [0, 0.88, 0.11, 0.085, 0.085]], { sides: 16, fine: 4 }), foam],
    ...[-0.13, -0.02].map((z, i): Part => [loft([[0.02, 0.4, z - 0.02, 0.075, 0.09], [0.035, 0.5, z - 0.02, 0.07, 0.085], [0.06, 0.45, z - 0.02, 0.06, 0.085 + i * 0.002]], { sides: 14, fine: 3 }), foam]),
    [loft([[0.06, 0.12, 0.2, 0.07, 0.075], [0.11, 0.25, 0.1, 0.07, 0.07], [0.12, 0.3, -0.06, 0.055, 0.055]], { sides: 14, fine: 4 }), foam],
    [taper(V(0, -0.1, 0), V(0, -0.04, 0), 0.18, 0.185, 22), ['#fff2f8', 0.9, 0, 0, 0.4]],
  ];
  parts.push([ball(0.15, fa.x, fa.y, fa.z, [1, 1, 1], 18), CHROME], ...limbOf(fa, fb, fc, 0.085, shell, BLACK), ...put(palm, fc.x, fc.y + 0.06, fc.z, 0.1, 0, 0.12));

  return parts;
}

/** Towers with lit windows and signs without words, for behind the back wall. Middle at x 0, further off the deeper into -z. */
export function city(): Part[] {
  const roll = some(23);
  const parts: Part[] = [];
  const tower = (x: number, z: number, w: number, top: number, tone: string, light: string[]) => {
    const h = top + 4;
    parts.push([slab(w, h, 1.4, x, top - h / 2, z, 0.03), [tone, 0.8, 0.1, 0, 0.6]], [slab(w + 0.12, 0.12, 1.5, x, top, z, 0.03), ['#3a3450', 0.7, 0.2, 0, 0.5]]);
    const [nx, ny] = [Math.floor(w / 0.3), 11];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (roll(0, 1) > 0.42) parts.push([plain(0.16, 0.2, 0.02, x + (i - (nx - 1) / 2) * 0.3, top - 0.34 - j * 0.34, z + 0.705), glow(light[Math.floor(roll(0, light.length - 0.01))]!, roll(0, 1.4))]);
  };
  const warm = ['#ffb35c', '#ffcf8a', '#ff7fb0', '#7fc8ff'];
  const cool = ['#4ac0ff', '#8a6bff', '#ff5fa0', '#ffd08a'];
  tower(-6.4, -3.4, 2.4, 2.5, '#2a2040', warm); tower(-3.7, -4.2, 2.1, 3.7, '#231a3a', cool); tower(-1.4, -3.2, 1.8, 2.2, '#30244a', warm); tower(0.9, -4.6, 2.3, 4.4, '#261c40', cool); tower(3.1, -3.2, 1.8, 2.5, '#2c2246', warm); tower(5.4, -4.2, 2.2, 3.5, '#241a3c', cool); tower(7.8, -3.3, 2.2, 2.2, '#30244a', warm);
  const ring = (x: number, y: number, z: number, r: number, color: string): Part => [at(new TorusGeometry(r, 0.035, 8, 40), x, y, z), glow(color, 3)];
  const bent = (points: [number, number][], z: number, color: string): Part => [tube(points.map(([x, y]) => V(x, y, z)), 0.035, 0.035, 8, 4), glow(color, 3)];
  // A cocktail, a bolt, and an arrow that points at the door.
  parts.push(ring(-3.7, 2.75, -3.45, 0.62, PINK), bent([[-4.1, 3.05], [-3.7, 2.62], [-3.3, 3.05]], -3.42, CYAN), bent([[-4.08, 3.05], [-3.32, 3.05]], -3.42, CYAN), bent([[-3.7, 2.62], [-3.7, 2.3]], -3.42, CYAN), bent([[-3.95, 2.28], [-3.45, 2.28]], -3.42, CYAN),
    ...([[[5.6, 3.1], [5.2, 2.6]], [[5.2, 2.6], [5.55, 2.6]], [[5.55, 2.6], [5.15, 2.05]]] as [number, number][][]).map((l) => bent(l, -3.45, '#ffd23a')), ring(5.38, 2.58, -3.46, 0.72, VIOLET));
  return parts;
}

/** Glass with light under it. One for every tile that has a colour. */
export function danceFloor(tiles: { x: number; y: number; color: string; much: number }[]): Part[] {
  return tiles.flatMap(({ x, y, color, much }): Part[] => [[slab(0.98, 0.03, 0.98, x + 0.5, -0.0085, y + 0.5, 0.004), ['#0d0b14', 0.3, 0.5, 0, 0]], ...[-1, 1].flatMap((a) => [-1, 1].map((b): Part => [slab(0.44, 0.03, 0.44, x + 0.5 + a * 0.232, -0.006, y + 0.5 + b * 0.232, 0.006), [color, 0.12, 0, much, 0]]))]);
}
/** From one point on the floor to another, with a bend or two. */
export const cable = (points: [number, number][]): Part => [tube(points.map(([x, z]) => V(x, 0.022, z)), 0.022, 0.022, 7, 6), ['#0c0b10', 0.6, 0, 0, 0.2]];
