/** What the ship is made of: every piece of it as parts, which `ship.ts` makes into a few large shapes. Sizes are in tiles. */
import { type BufferGeometry, CylinderGeometry, ExtrudeGeometry, Matrix4, Shape, TorusGeometry, Vector2 } from 'three';
import { at, ball, EDGE, glow, GUNMETAL, LEATHER, limb, move, type Part, plain, PROPS, RUBBER, slab, STEEL, type Stuff, taper, V } from '../render/real';
import { THEMES } from '../render/theme';
import { DECKS, RACK, RAILS, type Stairs, STAIRS } from './plan';

const PANEL: Stuff = ['#59646a', 0.5, 0.65, 0, 0.7];
const DARK: Stuff = ['#1d2326', 0.6, 0.6, 0, 0.5];
const ORANGE: Stuff = ['#8c4524', 0.48, 0.35, 0, 0.55];
const FOAM: Stuff = ['#141618', 1, 0, 0, 0.8];
const HULL: Stuff = ['#6d777c', 0.5, 0.6, 0, 0.8];
const PLATE: Stuff = ['#77807f', 0.55, 0.6, 0, 1];
const OLD: Stuff = ['#4d3a2c', 0.7, 0.3, 0, 1];
const WOOD: Stuff = ['#6b5036', 0.6, 0.05, 0, 1];
const WORN: Stuff = ['#4a3524', 0.5, 0.05, 0, 1.2];
const CLOTH: Stuff = ['#5a2f22', 0.8, 0, 0, 0.8];

const put = (parts: Part[], x: number, y: number, z: number, turn = 0): Part[] => move(parts, new Matrix4().makeRotationY(turn).setPosition(x, y, z));
const torus = (r: number, thick: number, axis: 'x' | 'y' | 'z', sides = 40): BufferGeometry => {
  const g = new TorusGeometry(r, thick, 8, sides);
  return axis === 'x' ? g.rotateY(Math.PI / 2) : axis === 'y' ? g.rotateX(Math.PI / 2) : g;
};
const drum = (r1: number, r2: number, long: number, sides = 32) => new CylinderGeometry(r1, r2, long, sides).rotateZ(Math.PI / 2);
const along = (x1: number, z1: number, x2: number, z2: number): [number, number] => [Math.hypot(x2 - x1, z2 - z1), -Math.atan2(z2 - z1, x2 - x1)];

/** The outside under the floors: a solid piece in the shape of the outline, and a belly below it. */
function body(pts: [number, number][], top: number, h: number, thin = false): Part[] {
  const [mx, mz] = pts.reduce(([a, b], [x, z]) => [a + x / pts.length, b + z / pts.length], [0, 0]);
  const g = (grow: number, depth: number, y: number) =>
    new ExtrudeGeometry(new Shape(pts.map(([x, z]) => new Vector2(x + Math.sign(x - mx) * grow, z + Math.sign(z - mz) * grow))), { depth, bevelEnabled: true, bevelThickness: thin ? 0.05 : 0.14, bevelSize: 0.16, bevelSegments: 2 })
      .rotateX(Math.PI / 2).translate(0, y, 0);
  // Only a plate, as there is a room right under it.
  if (thin) return [[g(0.12, h, top - 0.09), PLATE]];
  // A little lower than what lies on it, or the two would flicker through each other.
  return [[g(0.12, h, top - 0.18), PLATE], [g(0.17, 0.05, top - h * 0.45), DARK], [g(-0.5, 0.5, top - h - 0.2), DARK]];
}
/** Panels, ribs that bend over, pipes and a strip of light. Two tiles to a panel. */
function wall(x1: number, z1: number, x2: number, z2: number, y: number, { kinds = [0], pipes = true, lit = '#ffdcae', bend = 0.8 } = {}): Part[] {
  const [w, turn] = along(x1, z1, x2, z2);
  const n = Math.round(w / 2);
  const k = w / n / 2;
  const [high, { walls }] = [1.5, THEMES.station];
  const parts: Part[] = [[slab(w, 0.12, 0.36, w / 2, high, 0, 0.03), DARK]];
  for (let i = 0; i < n; i++) parts.push(...move(walls[kinds[i % kinds.length]! % walls.length]!.parts(0, 2), new Matrix4().makeScale(k, 1, 1).setPosition(i * 2 * k, 0, 0)));
  for (let i = 0; i <= n; i++) {
    parts.push([slab(0.2, high, 0.32, i * 2 * k, high / 2, 0, 0.04), PANEL]);
    if (bend) parts.push([at(new TorusGeometry(bend, 0.09, 8, 12, Math.PI / 2).rotateY(Math.PI / 2), i * 2 * k, high, bend), PANEL]);
  }
  if (pipes) parts.push([taper(V(0, high - 0.18, 0.2), V(w, high - 0.18, 0.2), 0.045, 0.045), OLD], [taper(V(0, high - 0.3, 0.19), V(w, high - 0.3, 0.19), 0.028, 0.028, 8), STEEL]);
  if (lit) parts.push([plain(w - 0.2, 0.035, 0.04, w / 2, high - 0.42, 0.18), glow(lit, 3)]);
  return put(parts, x1, y, z1, turn);
}
/** Low, so that one can look in over it. */
function ledge(x1: number, z1: number, x2: number, z2: number, y: number, h: number): Part[] {
  const [w, turn] = along(x1, z1, x2, z2);
  return put([[slab(w, h, 0.2, w / 2, h / 2, 0, 0.03), HULL], [slab(w + 0.1, 0.1, 0.28, w / 2, h, 0, 0.03), DARK]], x1, y, z1, turn);
}
/** A row of windows in a frame. The glass is by itself. */
function windows(x1: number, z1: number, x2: number, z2: number, y: number, h = 1.5): Part[] {
  const [w, turn] = along(x1, z1, x2, z2);
  const n = Math.max(1, Math.round(w / 1.3));
  return put([
    [slab(w, 0.42, 0.26, w / 2, 0.21, 0, 0.04), PANEL], [slab(w, 0.16, 0.3, w / 2, h, 0, 0.04), PANEL],
    ...Array.from({ length: n + 1 }, (_, i): Part => [slab(0.12, h, 0.24, (i * w) / n, h / 2, 0, 0.03), PANEL]),
    [plain(w, 0.02, 0.06, w / 2, 0.44, 0.14), glow('#9fdcff', 1.6)],
  ], x1, y, z1, turn);
}
function rail(x1: number, z1: number, x2: number, z2: number, y: number): Part[] {
  const [w, turn] = along(x1, z1, x2, z2);
  const n = Math.max(1, Math.round(w));
  return put([
    [taper(V(0, 0.62, 0), V(w, 0.62, 0), 0.03, 0.03, 8), ORANGE], [taper(V(0, 0.34, 0), V(w, 0.34, 0), 0.018, 0.018, 6), STEEL],
    ...Array.from({ length: n + 1 }, (_, i): Part => [taper(V((i * w) / n, 0, 0), V((i * w) / n, 0.62, 0), 0.028, 0.028, 8), EDGE]),
  ], x1, y, z1, turn);
}
/** Open steps between two rails. The top one is the edge of the deck, so nothing lies inside the floor up there. */
function stairs({ x0, x1, z0, z1, from, to, ups }: Stairs): Part[] {
  const [long, w, h] = [Math.abs(x1 - x0), z1 - z0, to - from];
  const [up, deep] = [h / ups, long / (ups - 1)];
  const side = w / 2;
  return put([
    ...Array.from({ length: ups - 1 }, (_, i): Part[] => [
      [slab(w - 0.06, 0.06, deep + 0.03, 0, up * (i + 1) - 0.03, -(i + 0.5) * deep, 0.012), PLATE],
      [plain(w - 0.2, 0.012, 0.02, 0, up * (i + 1) + 0.002, -i * deep - 0.02), glow('#ffb36a', 2)],
    ]).flat(),
    ...[-side, side].flatMap((x): Part[] => [
      [taper(V(x, up - 0.1, 0.02), V(x, h - 0.1, -long), 0.05, 0.05, 8), EDGE], [taper(V(x, 0, 0), V(x, up, 0), 0.05, 0.05, 8), EDGE],
      [taper(V(x, up + 0.62, 0), V(x, h + 0.62, -long), 0.03, 0.03, 8), ORANGE], [taper(V(x, up + 0.34, 0), V(x, h + 0.34, -long), 0.018, 0.018, 6), STEEL],
      // A post at either end and halfway, and round ends to the rail.
      ...[0, 0.5, 1].map((k): Part => [taper(V(x, up + (h - up) * k - 0.1, -long * k), V(x, up + (h - up) * k + 0.62, -long * k), 0.028, 0.028, 8), EDGE]),
      ...[0, 1].map((k): Part => [ball(0.034, x, up + (h - up) * k + 0.62, -long * k), ORANGE]),
    ]),
  ], x0, from, (z0 + z1) / 2, x1 > x0 ? -Math.PI / 2 : Math.PI / 2);
}
function thruster(x: number, y: number, z: number, r: number): Part[] {
  return put([
    [drum(r * 0.8, r, 1.5, 36), PLATE], [at(torus(r * 0.92, 0.1, 'x'), -0.8, 0, 0), DARK],
    ...[0.2, -0.2].map((a): Part => [at(torus(r * 0.94, 0.04, 'x'), a, 0, 0), OLD]),
    [at(drum(r * 0.72, r * 0.72, 0.05, 36), -0.76, 0, 0), glow('#7fd4ff', 5)],
  ], x, y, z);
}
function wing(x: number, y: number, z: number): Part[] {
  const sh = new Shape([new Vector2(-3.2, 0), new Vector2(2.6, 0), new Vector2(-1.2, 1.7), new Vector2(-3.4, 1.7)]);
  return put([[new ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }).rotateX(Math.PI / 2), PLATE], [plain(1.6, 0.02, 0.05, -2.3, 0.075, 1.5), glow('#ff5a3c', 3)]], x, y, z);
}
/** What a floor lies on. */
const under = (x: number, z: number, w: number, d: number, y: number): Part => [slab(w + 0.5, 0.5, d + 0.5, x + w / 2, y - 0.26, z + d / 2, 0.1), DARK];

const airlock = (): Part[] => [
  [at(torus(0.72, 0.13, 'x'), 0, 0.74, 0), PANEL], [at(drum(0.64, 0.64, 0.1, 40), 0, 0.74, 0), GUNMETAL], [at(torus(0.5, 0.025, 'x'), 0.07, 0.74, 0), glow('#6fd0ff', 4)],
  [at(torus(0.2, 0.03, 'x', 24), 0.12, 0.74, 0), STEEL], [taper(V(0.12, 0.54, 0), V(0.12, 0.94, 0), 0.02, 0.02, 8), STEEL], [taper(V(0.12, 0.74, -0.2), V(0.12, 0.74, 0.2), 0.02, 0.02, 8), STEEL],
];
const sofa = (w: number): Part[] => [[slab(w, 0.28, 0.6, 0, 0.24, 0, 0.08), CLOTH], [slab(w, 0.4, 0.18, 0, 0.5, -0.26, 0.07), CLOTH], ...[-1, 1].map((s): Part => [slab(0.16, 0.4, 0.6, s * (w / 2 - 0.06), 0.34, 0, 0.06), CLOTH]), [slab(w, 0.08, 0.6, 0, 0.06, 0, 0.02), DARK]];
const table = (): Part[] => [
  [taper(V(0, 0, 0), V(0, 0.36, 0), 0.1, 0.08), EDGE], [taper(V(0, 0.36, 0), V(0, 0.42, 0), 0.4, 0.4, 32), WOOD],
  ...([[0.15, 0.1], [-0.17, -0.05]] as const).map(([a, b]): Part => [taper(V(a, 0.42, b), V(a, 0.54, b), 0.05, 0.06, 14), ORANGE]),
  ...[0, 1, 2].map((i): Part => [slab(0.1, 0.008, 0.15, 0.02 + i * 0.06, 0.427 + i * 0.004, -0.2, 0.003), ['#d8d2c0', 0.8, 0, 0, 0.1]]),
];
/** One for whoever is tired. The pillow is at the end towards the lockers. */
const bed = (): Part[] => [
  [slab(1.7, 0.12, 0.72, 0, 0.24, 0, 0.03), EDGE], [slab(1.6, 0.14, 0.64, 0, 0.35, 0, 0.06), ['#2f4a52', 0.9, 0, 0, 0.9]], [slab(0.62, 0.03, 0.67, 0.44, 0.415, 0, 0.012), CLOTH],
  [slab(0.32, 0.11, 0.48, -0.6, 0.45, 0, 0.05), ['#b9b4a4', 0.9, 0, 0, 0.5]], ...[-0.8, 0.8].flatMap((a) => [-0.3, 0.3].map((b): Part => [slab(0.07, 0.24, 0.07, a, 0.12, b, 0.01), EDGE])),
  [slab(0.06, 0.5, 0.7, -0.86, 0.42, 0, 0.02), PANEL], [slab(0.06, 0.34, 0.7, 0.86, 0.34, 0, 0.02), PANEL], [plain(0.02, 0.03, 0.4, -0.825, 0.62, 0), glow('#ffd9a0', 3)],
];
/** For everything that whoever goes to bed takes off: a shelf with a stop in front, a bar with a notch on either side, and a hook. Seen from -z. */
const rack = (): Part[] => [
  ...[-1, 1].flatMap((s): Part[] => [[slab(0.05, 1.3, 0.05, s * 0.28, 0.65, 0.05, 0.01), EDGE], [slab(0.06, 0.05, 0.22, s * 0.28, 0.025, 0.03, 0.01), DARK]]),
  [slab(0.56, 0.03, 0.15, 0, RACK.shelf - 0.015, 0, 0.008), WOOD], [slab(0.56, 0.035, 0.015, 0, RACK.shelf + 0.012, -0.07, 0.005), EDGE], [slab(0.56, 0.05, 0.03, 0, 1.24, 0.06, 0.01), EDGE],
  // Two fingers for each, round whatever stands there.
  ...[-1, 1].flatMap((s) => [-1, 1].map((k): Part => [slab(0.014, 0.03, 0.1, s * RACK.aside + k * 0.05, 1.24, 0.005, 0.005), LEATHER])),
  [taper(V(0, 1.235, 0.05), V(0, 1.2, -0.085), 0.011, 0.011, 8), STEEL], [taper(V(0, 1.2, -0.085), V(0, 1.235, -0.1), 0.011, 0.009, 8), STEEL],
];
const lockers = (n: number): Part[] => Array.from({ length: n }, (_, i): Part[] => {
  const x = (i - (n - 1) / 2) * 0.6;
  return [[slab(0.56, 1.35, 0.42, x, 0.7, 0, 0.03), i % 2 ? PANEL : ['#5c6a55', 0.6, 0.4, 0, 1]], [plain(0.3, 0.1, 0.02, x, 1.12, 0.215), DARK], [slab(0.03, 0.16, 0.03, x + 0.19, 0.72, 0.22, 0.01), STEEL]];
}).flat();
/** Two arms run along the rail in front of it: see `arms.ts`. */
const weaponWall = (w: number): Part[] => [
  [slab(w, 1.05, 0.1, 0, 0.86, 0, 0.03), DARK], ...[1.1, 0.62].map((y): Part => [slab(w - 0.12, 0.44, 0.03, 0, y, 0.06, 0.02), FOAM]), [plain(w - 0.2, 0.025, 0.05, 0, 1.36, 0.1), glow('#bff6ff', 4)],
  [slab(w + 0.3, 0.1, 0.12, 0, 1.95, 0.75, 0.03), EDGE], ...[-1, 1].map((s): Part => [taper(V(s * (w / 2 + 0.05), 1.95, 0.75), V(s * (w / 2 + 0.05), 1.4, 0), 0.05, 0.05, 8), EDGE]),
];
const platform = (): Part[] => [[taper(V(0, 0, 0), V(0, 0.05, 0), 0.68, 0.64, 48), GUNMETAL], [at(torus(0.56, 0.018, 'y', 56), 0, 0.052, 0), glow('#8fefff', 4)]];
/** A long bench with a seat for each. */
const bench = (w: number, seats: number[]): Part[] => [
  [slab(w, 0.1, 0.78, 0, 0.72, 0, 0.02), WOOD], ...[-1, 1].map((s): Part => [slab(0.1, 0.7, 0.4, s * (w / 2 - 0.1), 0.35, -0.16, 0.02), EDGE]), [slab(w - 0.2, 0.05, 0.3, 0, 0.2, -0.16, 0.02), DARK],
  // Tools on a board behind it.
  [slab(w, 0.62, 0.05, 0, 1.22, -0.36, 0.02), ['#33403d', 0.8, 0.2, 0, 0.8]],
  ...Array.from({ length: Math.round(w * 3.4) }, (_, i): Part => {
    const x = -w / 2 + 0.2 + i * 0.29;
    return i % 3 === 0 ? [taper(V(x, 1.05, -0.31), V(x, 1.4, -0.31), 0.018, 0.012, 8), STEEL] : i % 3 === 1 ? [at(torus(0.06, 0.016, 'z', 16), x, 1.3, -0.31), ORANGE] : [slab(0.09, 0.26, 0.03, x, 1.24, -0.31, 0.01), EDGE];
  }),
  [plain(w - 0.2, 0.025, 0.05, 0, 1.55, -0.3), glow('#ffd49a', 4)],
  ...seats.map((x): Part => [slab(0.72, 0.012, 0.42, x, 0.775, 0.12, 0.004), ['#24423f', 0.95, 0, 0, 0.9]]),
  // A vice, a tool box, and cartridges in a row.
  [slab(0.15, 0.13, 0.12, -w / 2 + 0.52, 0.835, -0.27, 0.03), EDGE], [taper(V(-w / 2 + 0.44, 0.86, -0.27), V(-w / 2 + 0.66, 0.86, -0.27), 0.014, 0.014, 8), STEEL], [slab(0.3, 0.16, 0.18, w / 2 - 0.2, 0.85, -0.22, 0.03), ORANGE],
  ...[0, 1, 2, 3].map((i): Part => [taper(V(-w / 2 + 0.14 + i * 0.07, 0.77, -0.22), V(-w / 2 + 0.14 + i * 0.07, 0.86, -0.22), 0.02, 0.02, 10), ['#a03a22', 0.5, 0.1, 0, 0.3]]),
  ...seats.flatMap((x): Part[] => [[taper(V(x, 0, 0.72), V(x, 0.48, 0.72), 0.034, 0.034), EDGE], [taper(V(x, 0.46, 0.72), V(x, 0.535, 0.72), 0.17, 0.17, 24), LEATHER], [taper(V(x, 0, 0.72), V(x, 0.04, 0.72), 0.16, 0.12, 20), EDGE]]),
];
/** Two glass bottles on a shelf can look the same, but not three. */
const BOTTLES = ['#3f7a4a', '#8a4a1c', '#7fb0c0', '#a03a2a', '#c9a23a', '#5a4a8a'];
const bar = (): Part[] => {
  const w = 1.9;
  return [
    // The counter, worn pale where elbows go.
    [slab(w, 0.75, 0.42, 0, 0.38, 0, 0.04), PANEL], ...[-0.62, 0, 0.62].map((x): Part => [slab(0.52, 0.46, 0.05, x, 0.4, 0.21, 0.03), ORANGE]), [slab(w + 0.12, 0.08, 0.6, 0, 0.78, 0.02, 0.03), WORN],
    ...[-0.6, 0.1].map((x): Part => [slab(0.4, 0.006, 0.2, x, 0.822, 0.16, 0.002), ['#8a6a48', 0.4, 0.05, 0, 0.8]]), [taper(V(-w / 2, 0.2, 0.3), V(w / 2, 0.2, 0.3), 0.022, 0.022, 8), ['#b58a3a', 0.35, 0.9, 0, 0.3]],
    // The tap, which pours on his side, and glasses standing about.
    [taper(V(0.68, 0.8, 0), V(0.68, 1.12, 0), 0.035, 0.03), ['#b58a3a', 0.3, 0.9, 0, 0.3]], [taper(V(0.68, 1.08, 0), V(0.68, 1.04, -0.13), 0.022, 0.018), STEEL], [taper(V(0.68, 1.12, 0), V(0.68, 1.26, -0.03), 0.016, 0.026), ['#a03a22', 0.4, 0.1, 0, 0.3]],
    ...([[-0.5, 0.1], [0.2, 0.17], [0.9, 0.12]] as const).map(([x, z]): Part => [taper(V(x, 0.82, z), V(x, 0.93, z), 0.034, 0.042, 14), ['#9fb8bc', 0.1, 0.3, 0, 0]]),
    // Stools.
    ...[-0.85, -0.15, 0.55].flatMap((x): Part[] => [[taper(V(x, 0, 0.62), V(x, 0.54, 0.62), 0.035, 0.035, 8), EDGE], [taper(V(x, 0.53, 0.62), V(x, 0.602, 0.62), 0.16, 0.16, 20), CLOTH], [taper(V(x, 0, 0.62), V(x, 0.03, 0.62), 0.15, 0.12, 20), EDGE]]),
  ];
};
/** On the wall behind the bar: lit shelves, his own old gear, and the ledger where everything is chalked up. */
const behindBar = (): Part[] => [
  ...[0.72, 1.02].flatMap((y, row): Part[] => [
    [slab(1.15, 0.035, 0.2, -0.32, y, 0.2, 0.01), WOOD], [plain(1.05, 0.015, 0.02, -0.32, y - 0.025, 0.29), glow('#ffb45a', 4)],
    ...Array.from({ length: 9 }, (_, i): Part[] => {
      const [x, h] = [-0.8 + i * 0.12, 0.11 + ((i * 7 + row * 3) % 4) * 0.018];
      const c: Stuff = [BOTTLES[(i * 5 + row * 2) % 6]!, 0.15, 0.2, 0.12, 0];
      return [[taper(V(x, y + 0.02, 0.2), V(x, y + 0.02 + h, 0.2), 0.034, 0.034, 12), c], [taper(V(x, y + 0.02 + h, 0.2), V(x, y + 0.08 + h, 0.2), 0.03, 0.012, 10), c]];
    }).flat(),
  ]),
  // The ledger: a dark board with rows of marks, a lamp over it.
  [slab(0.72, 0.62, 0.05, 0.72, 1.06, 0.12, 0.02), WOOD], [slab(0.64, 0.54, 0.02, 0.72, 1.06, 0.15, 0.005), ['#18211e', 0.95, 0, 0, 0.4]],
  ...[0, 1, 2, 3, 4].flatMap((row): Part[] => Array.from({ length: 3 + ((row * 5) % 4) }, (_, i): Part[] => [
    ...[0, 1, 2, 3].map((k): Part => [plain(0.006, 0.05, 0.004, 0.47 + i * 0.085 + k * 0.013, 1.26 - row * 0.095, 0.162), ['#e8e2cc', 0.9, 0, 0.5, 0]]),
  ]).flat()),
  [slab(0.5, 0.05, 0.08, 0.72, 1.42, 0.2, 0.02), ['#b58a3a', 0.3, 0.9, 0, 0.3]], [plain(0.44, 0.012, 0.05, 0.72, 1.392, 0.2), glow('#ffd9a0', 5)],
  // His helmet from back then, with a dent in it, and a picture of somebody in front of a castle.
  [ball(0.1, -0.86, 1.33, 0.18, [1, 0.95, 0.9]), ['#7b5a3a', 0.75, 0.4, 0, 1.4]], [ball(0.085, -0.86, 1.325, 0.21, [0.95, 0.6, 0.9]), ['#0b0f12', 0.3, 0.6, 0, 0]], [slab(0.26, 0.025, 0.2, -0.86, 1.235, 0.18, 0.008), WOOD],
  [slab(0.24, 0.18, 0.02, -0.46, 1.35, 0.13, 0.008), WORN], [plain(0.2, 0.14, 0.01, -0.46, 1.35, 0.142), ['#9c8a68', 0.9, 0, 0, 0.2]], [slab(0.05, 0.07, 0.005, -0.49, 1.33, 0.148, 0.002), ['#4a3f33', 0.9, 0, 0, 0]], [slab(0.06, 0.1, 0.005, -0.42, 1.345, 0.148, 0.002), ['#5f5648', 0.9, 0, 0, 0]],
];
const radio = (): Part[] => [
  [taper(V(0, 0, 0), V(0, 0.6, 0), 0.12, 0.09), EDGE], [taper(V(0, 0.6, 0), V(0, 0.68, 0), 0.48, 0.5, 36), PANEL], [at(torus(0.4, 0.018, 'y', 48), 0, 0.69, 0), glow('#7dffb0', 4)],
  [slab(0.24, 0.3, 0.42, 0.1, 0.84, 0, 0.03), ['#3f4a34', 0.6, 0.3, 0, 0.7]], ...[-0.1, 0.02, 0.12].map((a): Part => [ball(0.03, -0.03, 0.88, a), glow('#7dffb0', 4)]), [taper(V(0.13, 0.98, 0.17), V(0.18, 1.55, 0.26), 0.012, 0.006, 6), STEEL],
  [slab(0.06, 0.05, 0.16, -0.22, 0.72, 0.1, 0.02), RUBBER],
];
const panel = (): Part[] => [
  [slab(0.9, 0.95, 0.16, 0, 0.55, 0, 0.03), PANEL], [plain(0.6, 0.32, 0.02, 0, 0.78, 0.085), glow('#4aa8ff', 1.2)],
  ...[0, 1, 2, 3, 4].map((i): Part => [ball(0.03, -0.24 + i * 0.12, 0.45, 0.09), glow(['#ff5a3c', '#ffb03a', '#7dffb0', '#7fe9ff', '#ffb03a'][i]!, 4)]), ...[-0.2, 0, 0.2].map((x): Part => [slab(0.03, 0.1, 0.05, x, 0.3, 0.1, 0.01), STEEL]),
];
const console_ = (): Part[] => [
  [slab(2.0, 0.6, 0.45, 0, 0.3, 0, 0.05), PANEL], [slab(1.9, 0.06, 0.5, 0, 0.64, 0.02, 0.02), DARK], ...[-0.6, 0, 0.6].map((a): Part => [plain(0.45, 0.02, 0.26, a, 0.68, 0.04), glow('#4fd8ff', 1.6)]),
  ...[-0.5, 0.5].flatMap((a): Part[] => [[slab(0.46, 0.14, 0.44, a, 0.36, 0.85, 0.05), LEATHER], [slab(0.46, 0.62, 0.12, a, 0.7, 1.08, 0.05), LEATHER], [taper(V(a, 0, 0.85), V(a, 0.3, 0.85), 0.12, 0.06), EDGE]]),
];
const WHITE: Stuff = ['#e9edee', 0.55, 0.05, 0.3, 0.12];
const PALE: Stuff = ['#c3cbce', 0.5, 0.15, 0.2, 0.2];
/** A suit on its hook, empty: arms hanging, boots under it, the helmet on top. Faces +z. */
const spareSuit = (cloth: string, trim: string): Part[] => {
  const [suit, band]: [Stuff, Stuff] = [[cloth, 0.95, 0, 0.03, 1.6], [trim, 0.6, 0.15, 0.03, 0.8]];
  const visor: Stuff = ['#6b4a1c', 0.08, 0.95, 0.02, 0];
  return [
    // Hung up by the shoulders, so it sags: chest, waist, belt and a pack on the chest with two hoses.
    [ball(0.19, 0, 0.96, 0.14, [0.92, 0.95, 0.62]), suit], [ball(0.17, 0, 0.8, 0.14, [0.9, 0.8, 0.62]), suit], [at(torus(0.135, 0.022, 'y', 28).scale(1, 1, 0.72), 0, 0.72, 0.14), band], [slab(0.17, 0.13, 0.05, 0, 0.94, 0.255, 0.015), GUNMETAL], [ball(0.012, -0.05, 0.97, 0.283), glow('#7dffb0', 3)], [plain(0.06, 0.03, 0.006, 0.03, 0.965, 0.282), glow('#7fe9ff', 1.5)],
    ...[-1, 1].flatMap((s): Part[] => [
      [ball(0.078, 0.165 * s, 1.05, 0.14, [1.05, 0.8, 1]), band], [limb(V(0.17 * s, 1.03, 0.14), V(0.225 * s, 0.82, 0.15), 0.054), suit], [at(torus(0.05, 0.012, 'y', 18), 0.225 * s, 0.81, 0.15), band], [limb(V(0.225 * s, 0.8, 0.15), V(0.215 * s, 0.62, 0.19), 0.047), suit],
      [at(torus(0.047, 0.016, 'y', 18), 0.213 * s, 0.59, 0.195), STEEL], [limb(V(0.212 * s, 0.56, 0.2), V(0.205 * s, 0.5, 0.215), 0.036), RUBBER],
      [limb(V(0.08 * s, 0.7, 0.14), V(0.088 * s, 0.46, 0.15), 0.07), suit], [ball(0.062, 0.088 * s, 0.44, 0.175, [1, 1.1, 0.7]), band], [limb(V(0.088 * s, 0.42, 0.15), V(0.085 * s, 0.2, 0.14), 0.058), suit],
      [taper(V(0.085 * s, 0.1, 0.145), V(0.085 * s, 0.2, 0.14), 0.066, 0.062, 18), RUBBER], [slab(0.115, 0.08, 0.23, 0.085 * s, 0.075, 0.185, 0.035), RUBBER],
      [limb(V(0.06 * s, 0.9, 0.27), V(0.1 * s, 1.08, 0.22), 0.011), RUBBER], [limb(V(0.1 * s, 1.08, 0.22), V(0.09 * s, 1.14, 0.12), 0.011), RUBBER],
    ]),
    // The helmet, with a collar, a gold visor in a frame, and a lamp on one side.
    [at(torus(0.1, 0.022, 'y', 28), 0, 1.11, 0.14), STEEL], [ball(0.142, 0, 1.24, 0.14, [1, 1.02, 1]), [cloth, 0.35, 0.05, 0.03, 0.3]], [ball(0.118, 0, 1.235, 0.187, [1.02, 0.82, 0.9]), RUBBER], [ball(0.112, 0, 1.235, 0.2, [1.0, 0.76, 0.86]), visor], [slab(0.04, 0.045, 0.08, 0.142, 1.3, 0.16, 0.012), GUNMETAL], [ball(0.016, 0.142, 1.3, 0.2), glow('#fff2cf', 1.5)],
    [slab(0.3, 0.02, 0.02, 0, 1.12, 0.03, 0.006), STEEL], [taper(V(0, 1.36, 0), V(0, 1.36, 0.12), 0.012, 0.012, 8), STEEL], [taper(V(0, 1.12, 0.03), V(0, 1.36, 0.03), 0.008, 0.008, 6), STEEL],
  ];
};
const oxygen = (x: number, z: number, h: number, colour: string): Part[] => [
  [taper(V(x, 0.05, z), V(x, h, z), 0.085, 0.085, 20), [colour, 0.35, 0.3, 0.12, 0.25]], [ball(0.085, x, h, z, [1, 0.7, 1]), [colour, 0.35, 0.3, 0.12, 0.25]], [taper(V(x, h, z), V(x, h + 0.11, z), 0.025, 0.025, 10), STEEL],
  [at(torus(0.035, 0.01, 'y', 14), x, h + 0.12, z), ['#b3261e', 0.5, 0.2, 0.1, 0]], [taper(V(x, h * 0.62, z), V(x, h * 0.72, z), 0.087, 0.087, 20), WHITE],
];
/** The round way out of it, with its wheel, seen from the inside. */
const hatch = (): Part[] => [[at(torus(0.62, 0.09, 'x'), 0, 0, 0), PALE], [at(drum(0.56, 0.56, 0.07, 40), 0, 0, 0), ['#d5dadb', 0.45, 0.3, 0.15, 0.2]], [at(torus(0.47, 0.015, 'x'), -0.05, 0, 0), ORANGE], [at(torus(0.17, 0.022, 'x', 24), -0.13, -0.14, 0), STEEL],
  ...[0, 1, 2].map((i): Part => [taper(V(-0.13, -0.14 - 0.17 * Math.cos((i * Math.PI) / 3), -0.17 * Math.sin((i * Math.PI) / 3)), V(-0.13, -0.14 + 0.17 * Math.cos((i * Math.PI) / 3), 0.17 * Math.sin((i * Math.PI) / 3)), 0.014, 0.014, 8), STEEL]),
  [at(torus(0.13, 0.025, 'x', 24), -0.05, 0.26, 0), STEEL], [at(drum(0.12, 0.12, 0.05, 24), -0.02, 0.26, 0), ['#101a24', 0.1, 0.5, 0.05, 0]],
  ...Array.from({ length: 8 }, (_, i): Part => [ball(0.022, -0.07, 0.62 * Math.sin((i * Math.PI) / 4 + 0.39), 0.62 * Math.cos((i * Math.PI) / 4 + 0.39)), STEEL])];
/** Behind the door: all white, with the way out at the far end. From the door, so x goes in, and z = 0 is its middle. */
export const lockRoom = (): Part[] => {
  const [long, half, high] = [2.36, 1.07, 1.58];
  const mid = long / 2;
  return [
    [slab(long, 0.04, half * 2, mid, 0.0, 0, 0.005), PALE], [slab(long, 0.06, half * 2 + 0.1, mid, high + 0.03, 0, 0.01), WHITE], ...[-1, 1].map((s): Part => [slab(long, high, 0.08, mid, high / 2, s * (half + 0.03), 0.01), WHITE]), [slab(0.08, high, half * 2 + 0.1, long, high / 2, 0, 0.01), WHITE],
    // Seams, a grating to walk on, and light along the top on both sides.
    ...[0.02, 0.8, 1.58].flatMap((x): Part[] => [...[-1, 1].map((s): Part => [slab(0.07, high, 0.05, x + 0.03, high / 2, s * (half - 0.02), 0.012), PALE]), [slab(0.07, 0.05, half * 2, x + 0.03, high - 0.01, 0, 0.012), PALE]]),
    ...Array.from({ length: 11 }, (_, i): Part => [slab(0.03, 0.02, 0.8, 0.15 + i * 0.2, 0.03, 0, 0.006), EDGE]), ...[-0.42, 0.42].map((z): Part => [plain(long - 0.1, 0.012, 0.03, mid, 0.03, z), glow('#7fe9ff', 2)]),
    ...[-1, 1].map((s): Part => [plain(long - 0.15, 0.03, 0.1, mid, high - 0.03, s * (half - 0.2)), glow('#f4fbff', 5)]),
    // The hatch outside: a ring, a wheel, a window, and lamps that say it is shut.
    ...put(hatch(), long - 0.06, 0.8, 0),
    ...[-1, 1].flatMap((s): Part[] => [[slab(0.05, 0.3, 0.16, long - 0.06, 0.95, s * 0.88, 0.015), GUNMETAL], [ball(0.03, long - 0.1, 1.03, s * 0.88), glow(s < 0 ? '#ff5a3c' : '#7dffb0', 4)], [plain(0.02, 0.05, 0.1, long - 0.09, 0.9, s * 0.88), glow('#4aa8ff', 1.5)]]),
    // Suits along one side, tanks and a hose along the other.
    [taper(V(0.15, 1.36, -half + 0.03), V(2.2, 1.36, -half + 0.03), 0.016, 0.016, 8), STEEL], ...put(spareSuit('#d9dad4', '#8c4524'), 0.42, 0, -half + 0.01), ...put(spareSuit('#8c4524', '#d9dad4'), 1.2, 0, -half + 0.01), ...put(spareSuit('#d9dad4', '#2f5f7a'), 1.93, 0, -half + 0.01),
    ...[['#dfe4e4', 0.72], ['#3f7fa0', 0.72], ['#dfe4e4', 0.66], ['#3f7fa0', 0.74]].flatMap(([c, h], i) => oxygen(0.3 + i * 0.21, half - 0.13, h as number, c as string)), ...[0.3, 0.58].map((y): Part => [slab(0.86, 0.035, 0.03, 0.61, y, half - 0.24, 0.01), ORANGE]),
    [slab(0.85, 0.08, 0.3, 1.72, 0.36, half - 0.17, 0.03), PALE], ...[1.36, 2.08].map((x): Part => [slab(0.06, 0.34, 0.24, x, 0.17, half - 0.17, 0.01), PALE]), [ball(0.13, 1.55, 0.52, half - 0.18), ['#d9dad4', 0.5, 0.1, 0.12, 0.3]], [ball(0.1, 1.55, 0.52, half - 0.23, [1, 0.8, 0.9]), ['#0b0f12', 0.12, 0.6, 0, 0]],
    [at(torus(0.17, 0.022, 'z', 28), 1.25, 1.05, half - 0.05), RUBBER], [at(torus(0.13, 0.022, 'z', 28), 1.25, 1.03, half - 0.08), RUBBER], [slab(0.5, 0.28, 0.03, 1.85, 1.08, half - 0.02, 0.01), GUNMETAL], ...[0, 1, 2].map((i): Part => [plain(0.36 - i * 0.07, 0.025, 0.01, 1.85, 1.16 - i * 0.07, half - 0.04), glow('#7fe9ff', 2)]),
  ];
};
/** White like aboard, but it does not shine by itself, or it would be the brightest thing on the screen. */
const [LINING, FRAME]: [Stuff, Stuff] = [['#d3d9da', 0.55, 0.05, 0.05, 0.12], ['#a9b2b5', 0.5, 0.15, 0.03, 0.2]];
/** The same place as a way in or out of a room, along x from 0 to `long`, cut open towards the camera. The ship is at the far end, or at the near one. */
export const lockHall = (long: number, far: boolean): Part[] => {
  const [back, front, high, mid] = [-1.12, 1.22, 1.5, long / 2];
  const [end, turn] = far ? [long - 0.02, 0] : [0.02, Math.PI];
  const x = (n: number) => (far ? n : long - n);
  return [
    [plain(long, 0.4, 2.7, mid, -0.26, 0), DARK], [slab(long, 0.08, 2.3, mid, -0.044, 0, 0.01), FRAME], [slab(long, high, 0.1, mid, high / 2, back - 0.04, 0.01), LINING],
    [slab(long, 0.14, 0.5, mid, high + 0.04, back - 0.2, 0.04), FRAME], [slab(long, 0.34, 0.24, mid, 0.05, front, 0.05), FRAME], [plain(long - 0.2, 0.05, 0.03, mid, high - 0.09, back + 0.03), glow('#f4fbff', 2.2)],
    // A grating with a line of light along both sides of it.
    ...Array.from({ length: Math.round(long / 0.2) - 1 }, (_, i): Part => [slab(0.03, 0.02, 0.84, 0.2 + i * 0.2, 0.004, 0, 0.006), EDGE]), ...[-0.45, 0.45].map((z): Part => [plain(long - 0.1, 0.012, 0.03, mid, 0.004, z), glow('#7fe9ff', 2)]),
    // Frames all the way round, so that it is a tube.
    ...[0.12, long / 2, long - 0.12].flatMap((n): Part[] => [[slab(0.14, high, 0.12, n, high / 2, back + 0.05, 0.02), FRAME], [slab(0.14, high - 0.08, 0.14, n, 0.7, front, 0.03), FRAME], [slab(0.16, 0.12, 2.5, n, high - 0.06, 0.05, 0.03), FRAME], [plain(0.06, 0.02, 1.7, n, high - 0.13, 0), glow('#f4fbff', 2.2)]]),
    // The way aboard, with a lamp on either side.
    [slab(0.12, high, 2.44, far ? long + 0.04 : -0.04, high / 2, 0.04, 0.02), LINING], ...put(hatch(), end, 0.74, 0, turn),
    ...put([[slab(0.05, 0.26, 0.15, 0, 0.95, 0.86, 0.015), GUNMETAL], [ball(0.03, -0.05, 1.02, 0.86), glow('#7dffb0', 4)], [plain(0.02, 0.05, 0.1, -0.03, 0.9, 0.86), glow('#4aa8ff', 1.5)]], end, 0, 0, turn),
    // Suits on the wall on this side of the middle, tanks and a screen beyond it.
    [taper(V(x(0.3), 1.3, back + 0.08), V(x(1.75), 1.3, back + 0.08), 0.014, 0.014, 8), STEEL], ...put(spareSuit('#d9dad4', '#8c4524'), x(0.65), -0.06, back + 0.06), ...put(spareSuit('#8c4524', '#d9dad4'), x(1.35), -0.06, back + 0.06),
    ...[['#dfe4e4', 0.7], ['#3f7fa0', 0.7], ['#dfe4e4', 0.64]].flatMap(([c, h], i) => oxygen(x(2.35 + i * 0.2), back + 0.16, h as number, c as string)),
    [slab(0.5, 0.28, 0.03, x(3.25), 1.05, back + 0.03, 0.01), GUNMETAL], ...[0, 1, 2].map((i): Part => [plain(0.36 - i * 0.07, 0.025, 0.01, x(3.25), 1.13 - i * 0.07, back + 0.05), glow('#7fe9ff', 2)]),
  ];
};
/** Where the run starts: a floor of its own, striped round the edge, with a place for each of four. */
const readyFloor = (w: number, d: number): Part[] => {
  const parts: Part[] = [[slab(w, 0.05, d, 0, 0.005, 0, 0.01), ['#2a2c2c', 0.85, 0.4, 0, 1.2]]];
  const band = 0.17;
  // Stripes along all four sides, black and yellow.
  for (const [long, turn, off] of [[w, 0, d / 2 - band / 2], [w, Math.PI, d / 2 - band / 2], [d - band * 2, Math.PI / 2, w / 2 - band / 2], [d - band * 2, -Math.PI / 2, w / 2 - band / 2]] as const) {
    const n = Math.round(long / 0.2);
    parts.push(...put(Array.from({ length: n }, (_, i): Part => [plain(long / n - 0.004, 0.012, band, -long / 2 + ((i + 0.5) * long) / n, 0.034, off), i % 2 ? ['#c08a1e', 0.75, 0.1, 0, 1.2] : ['#17181a', 0.85, 0.1, 0, 1]]), 0, 0, 0, turn));
  }
  // A grating in the middle.
  for (let i = 0; i < 9; i++) parts.push([slab(w - 0.42, 0.022, 0.03, 0, 0.038, (i - 4) * ((d - 0.5) / 8.6), 0.006), EDGE]);
  return parts;
};
/** Shows where somebody ready to go stands. Lit when somebody does. */
export const PADS: [x: number, z: number][] = [[2.75, 0.95], [2.35, 0.3], [2.35, 1.6], [3.0, 1.65]];
export const padShape = (): Part[] => [[at(torus(0.2, 0.014, 'y', 28), 0, 0.055, 0), ['#ffffff', 0.4, 0, 1.3, 0]]];

const doorFrame = (): Part[] => [
  ...[-1.2, 1.2].flatMap((s): Part[] => [[slab(0.4, 1.7, 0.26, 0, 0.85, s, 0.03), EDGE], [plain(0.42, 1.3, 0.06, 0, 0.86, s), glow('#ff9a2e', 5)]]),
  [slab(0.42, 0.18, 2.66, 0, 1.71, 0, 0.04), EDGE], [plain(0.44, 0.05, 2.0, 0, 1.71, 0), glow('#ffb35a', 4)],
];
export const DOOR = { x: 3.66, z: 0.95 };
export const doorShape = (): Part[] => PROPS.door();

/** Everything that never moves. */
export function shipShape(): Part[] {
  const [L, A, C] = [DECKS.lounge, DECKS.armoury, DECKS.cockpit];
  return [
    // The hull. A way through is left open behind the door.
    ...body([[-9, -2.6], [4, -2.6], [8.6, -1.5], [9.6, 0], [8.6, 1.5], [4, 2.6], [-9, 2.6]], A, 0.9),
    ...body([[-9, -2.5], [-3.95, -2.5], [-3.95, 2.5], [-9, 2.5]], L, 0.8),
    ...put([...body([[4.1, -2.5], [8.6, -1.5], [9.6, 0], [8.6, 1.5], [4.1, 2.5]], 0, 0.04, true)], 0, C, 0),
    // The face of the cockpit deck, on both sides of the door.
    ...[[-1.47, 2.06], [2.38, 0.36]].map(([z, w]): Part => [slab(0.16, C - A - 0.1, w!, 4.0, (A + C) / 2 - 0.05, z!, 0.02), PANEL]), [slab(0.24, 0.12, 5, 4.0, C - 0.12, 0, 0.03), ORANGE],
    [slab(0.12, C - A, 5, 6.2, (A + C) / 2 - 0.05, 0, 0.02), DARK], ...[-0.35, 2.25].map((z): Part => [slab(2.1, C - A, 0.12, 5.15, (A + C) / 2 - 0.05, z, 0.02), PANEL]),
    under(-9, -2.5, 5, 5, L), under(-4, -2.5, 8, 5, A),
    ...wall(-9, -2.5, -4, -2.5, L, { kinds: [1, 0] }), ...wall(-9, 2.5, -9, -2.5, L, { lit: '', pipes: false, bend: 0 }), ...ledge(-9, 2.5, -4, 2.5, L, 0.25),
    ...wall(-4, -2.5, 4, -2.5, A, { kinds: [0, 1, 2, 0], bend: 0, lit: '' }), ...wall(-4, -2.5, 4, -2.5, A + 1.5, { kinds: [0, 2, 1, 0], bend: 0.9 }),
    ...windows(4, -2.5, 8.6, -1.5, C), ...windows(8.6, -1.5, 9.6, 0, C), ...windows(9.6, 0, 8.6, 1.5, C), ...ledge(4, 2.5, 8.6, 1.5, C, 0.2),
    ...STAIRS.flatMap(stairs), ...RAILS.flatMap((r) => rail(...r)),
    // The lounge.
    ...put(airlock(), -8.95, L, 0.4), ...put(sofa(1.7), -7.75, L, -2.0), ...put(table(), -8.2, L, -0.95), ...put(bed(), -7.75, L, 2.02, Math.PI), ...put(lockers(2), -5.5, L, 2.1, Math.PI), ...put(rack(), -6.55, L, 1.94),
    ...put([[slab(2.6, 0.02, 1.7, 0, 0.018, 0, 0.005), ['#4b2f2a', 0.98, 0, 0, 1]], [slab(2.3, 0.02, 1.4, 0, 0.022, 0, 0.005), ['#6b4a35', 0.98, 0, 0, 1]]], -7.4, L, -0.85),
    ...put(bar(), -5.25, L, -1.35), ...put(behindBar(), -5.25, L, -2.5),
    // The armoury.
    ...put(weaponWall(3), -2.1, A, -2.3), ...put(platform(), -2.1, A, -1.05), ...put(bench(1.8, [-0.3, 0.4]), 0.3, A, -2.02),
    ...put(PROPS.crate(), 1.45, A, 2.02, 0.1), ...put(PROPS.crate(), -3.2, A, -0.55, 0.25),
    ...put(readyFloor(1.7, 2.3), 2.7, A, 0.95), ...put(doorFrame(), DOOR.x + 0.02, A, DOOR.z),
    // The cockpit.
    ...put(radio(), 6.35, C, 0.8), ...put(panel(), 6.05, C, -1.88, -0.2), ...put(console_(), 8.1, C, 0, -Math.PI / 2),
    ...thruster(-9.8, 0.9, -1.4, 0.95), ...thruster(-9.8, -0.1, 1.6, 0.95), ...wing(-4, -1.1, 2.8),
  ];
}
/** Which floor lies where: x, z, how wide, how deep, which kind, and how high. */
export const FLOORS: [x: number, z: number, w: number, d: number, kind: number, y: number][] = [
  [-9, -2.5, 5, 5, 3, DECKS.lounge], [-4, -2.5, 8, 5, 0, DECKS.armoury], [4, -2, 4, 4, 0, DECKS.cockpit], [8, -1, 1, 2, 0, DECKS.cockpit], [4, 0, 2, 2, 0, DECKS.armoury],
];
/** Where the glass goes: from, to and how high. */
export const GLASS: [x1: number, z1: number, x2: number, z2: number][] = [[4, -2.5, 8.6, -1.5], [8.6, -1.5, 9.6, 0], [9.6, 0, 8.6, 1.5]];

/**
 * The one who runs the bar. He used to go down there himself: faded paint, a patched plate, an arm that came off something
 * else, a scorch, a bite and three claw marks. In pieces, so that he can move. Faces +z.
 */
export const robot = (() => {
  const paint: Stuff = ['#6f7a5e', 0.75, 0.35, 0, 1.6];
  const faded: Stuff = ['#8a8f74', 0.85, 0.25, 0, 1.6];
  const patch: Stuff = ['#8a4a2a', 0.7, 0.5, 0, 1.2];
  const soot: Stuff = ['#191512', 1, 0, 0, 1];
  return {
    body: (): Part[] => [
      [taper(V(0, 0, 0), V(0, 0.1, 0), 0.2, 0.17, 20), RUBBER], [taper(V(0, 0.1, 0), V(0, 0.62, 0), 0.075, 0.06), EDGE], [slab(0.44, 0.52, 0.32, 0, 0.88, 0, 0.09), paint], [slab(0.38, 0.1, 0.27, 0, 1.13, 0, 0.04), faded],
      [slab(0.17, 0.15, 0.02, 0.11, 0.97, 0.16, 0.005), patch], ...([[0.045, 1.02], [0.175, 1.02], [0.045, 0.915], [0.175, 0.915]] as const).map(([x, y]): Part => [ball(0.009, x, y, 0.172), STEEL]),
      // Claw marks across the chest, a burn on one side, and a bite out of the corner.
      ...[0, 1, 2].map((i): Part => [taper(V(-0.17 + i * 0.045, 1.05, 0.163), V(-0.1 + i * 0.045, 0.83, 0.163), 0.006, 0.009, 5), soot]),
      [ball(0.09, 0.2, 0.74, 0.08, [0.4, 1, 1]), soot], ...[0, 1, 2].map((i): Part => [ball(0.028, -0.215, 0.7 + i * 0.05, 0.1 - i * 0.02), soot]),
      [slab(0.2, 0.05, 0.02, -0.06, 0.74, 0.163, 0.005), DARK], ...['#ff5a3c', '#ffb03a'].map((c, i): Part => [ball(0.012, -0.11 + i * 0.05, 0.74, 0.175), glow(c, 4)]), [taper(V(0, 1.15, 0), V(0.01, 1.26, 0.01), 0.045, 0.045), RUBBER],
      // An apron, stained.
      [slab(0.32, 0.3, 0.012, 0, 0.68, 0.172, 0.005), ['#7a6a52', 0.95, 0, 0, 1]],
    ],
    /** About its neck. */
    head: (): Part[] => [
      [slab(0.3, 0.24, 0.27, 0, 0.1, 0.02, 0.07), paint], [slab(0.12, 0.1, 0.01, -0.1, 0.14, 0.157, 0.004), faded], [taper(V(0.02, 0.11, 0.13), V(0.02, 0.11, 0.2), 0.085, 0.092, 24), GUNMETAL], [ball(0.07, 0.02, 0.11, 0.19, [1, 1, 0.45]), glow('#ffb03a', 3.2)],
      // An eyelid that never quite opens, a dent, and where the other eye was.
      [slab(0.17, 0.045, 0.06, 0.02, 0.185, 0.19, 0.015), faded], [slab(0.055, 0.05, 0.01, -0.105, 0.06, 0.158, 0.004), patch], [at(new CylinderGeometry(0.15, 0.165, 0.09, 24), 0, 0.26, 0), ['#39424a', 0.95, 0, 0, 1.4]], [slab(0.27, 0.02, 0.15, 0, 0.225, 0.14, 0.01), ['#22292e', 0.8, 0, 0, 0.8]],
      [taper(V(-0.15, 0.17, 0), V(-0.19, 0.36, -0.02), 0.008, 0.005, 6), STEEL], [taper(V(-0.19, 0.36, -0.02), V(-0.13, 0.41, -0.02), 0.005, 0.004, 6), STEEL],
    ],
    /** The arm he came with, and one off something else: orange, thicker, with three fingers. Both from the shoulder. */
    left: (): Part[] => [[ball(0.055, 0, 0, 0), GUNMETAL], [limb(V(0, 0, 0), V(0.09, -0.17, 0.1), 0.036), paint], [ball(0.042, 0.09, -0.17, 0.1), GUNMETAL], [limb(V(0.09, -0.17, 0.1), V(-0.02, -0.17, 0.33), 0.03), faded], [slab(0.07, 0.045, 0.09, -0.03, -0.17, 0.37, 0.015), RUBBER],
      // Two fingers round the lower part of the glass.
      ...[-1, 1].flatMap((s): Part[] => [[limb(V(-0.03 + s * 0.025, -0.172, 0.405), V(-0.03 + s * 0.05, -0.172, 0.45), 0.009), RUBBER], [limb(V(-0.03 + s * 0.05, -0.172, 0.45), V(-0.03 + s * 0.028, -0.172, 0.494), 0.009), RUBBER]])],
    right: (): Part[] => [[ball(0.075, 0, 0, 0), EDGE], [limb(V(0, 0, 0), V(-0.11, -0.16, 0.08), 0.052), ORANGE], [ball(0.06, -0.11, -0.16, 0.08), GUNMETAL], [limb(V(-0.11, -0.16, 0.08), V(0.0, -0.14, 0.34), 0.046), ORANGE], ...[-0.035, 0, 0.035].map((x): Part => [limb(V(x, -0.14, 0.36), V(x * 0.8, -0.16, 0.43), 0.013), STEEL])],
    /** Wrapped halfway round the glass, whose middle is at 0, on the side that faces -z. */
    rag: (): Part[] => [-2, -1, 0, 1, 2].map((i): Part => [slab(0.034, 0.078 + (i % 2) * 0.008, 0.012, 0, 0.011 + (i % 3) * 0.003, -0.05, 0.005).rotateY(i * 0.5), ['#b9b4a4', 0.95, 0, 0, 0.8]]),
    glass: (): Part[] => [[taper(V(0, 0, 0), V(0, 0.12, 0), 0.034, 0.044, 14), ['#a8c4c8', 0.08, 0.3, 0.05, 0]]],
  };
})();
/** One arm of the two that run along the rail, in three pieces: what hangs from the rail, the upper part and the lower one, each along x. */
export const robotArm = {
  long: [0.52, 0.5] as const,
  base: (): Part[] => [[slab(0.26, 0.14, 0.24, 0, 0, 0, 0.04), ORANGE], [ball(0.085, 0, -0.08, 0), GUNMETAL]],
  finger: (): Part[] => [[slab(0.13, 0.03, 0.035, 0.06, 0, 0, 0.01), EDGE]],
  /** One tile long, for when it has to come down further than it can reach. */
  pole: (): Part[] => [[taper(V(0, 0, 0), V(0, -1, 0), 0.045, 0.045, 12), STEEL]],
  upper: (): Part[] => [[taper(V(0, 0, 0), V(0.52, 0, 0), 0.055, 0.045, 14), PANEL], [taper(V(0.05, 0.065, 0), V(0.42, 0.055, 0), 0.016, 0.016, 8), STEEL], [ball(0.07, 0.52, 0, 0), GUNMETAL]],
  lower: (): Part[] => [[taper(V(0, 0, 0), V(0.4, 0, 0), 0.042, 0.032, 12), PANEL], [slab(0.08, 0.1, 0.14, 0.42, 0, 0, 0.02), DARK], [ball(0.018, 0.4, 0.06, 0), glow('#ffb03a', 5)]],
};
/** Your own gloves on the bench, seen from inside the helmet. `s` is 1 for the right one. */
/** The arm over the bench, from the magnet it holds things with, which is at 0, up and away. */
export const benchArm = (): Part[] => [
  [taper(V(0, 0, 0), V(0, 0.035, 0), 0.062, 0.062, 24), GUNMETAL], [at(torus(0.05, 0.007, 'y', 28), 0, 0.037, 0), glow('#7fe8ff', 3)], [taper(V(0, 0.035, 0), V(0, 0.09, 0), 0.04, 0.026, 16), STEEL], [ball(0.036, 0, 0.11, 0), GUNMETAL],
  [taper(V(0, 0.11, 0), V(0, 0.62, -0.2), 0.03, 0.04, 14), PANEL], [taper(V(0.035, 0.17, -0.02), V(0.035, 0.56, -0.17), 0.009, 0.009, 8), STEEL], [ball(0.055, 0, 0.62, -0.2), ORANGE], [taper(V(0, 0.62, -0.2), V(0, 1.7, -0.3), 0.045, 0.05, 14), PANEL],
];
export const glove = (s: number): Part[] => [
  [limb(V(0.1 * s, -0.14, 0.52), V(0, 0, 0.08), 0.045), ['#2f2e2c', 0.9, 0, 0, 0.9]], [limb(V(0.08 * s, -0.11, 0.42), V(0.03 * s, -0.02, 0.18), 0.057), ORANGE], [slab(0.09, 0.045, 0.11, 0, 0, 0.02, 0.02), RUBBER],
  ...[-0.033, -0.011, 0.011, 0.033].map((x): Part => [limb(V(x, 0.004, -0.03), V(x * 1.1 - 0.006 * s, -0.016, -0.11), 0.0115), RUBBER]), [limb(V(-0.04 * s, -0.004, 0.02), V(-0.075 * s, -0.02, -0.045), 0.013), RUBBER],
];
/** What lies on the bench for upgrades that are not on a weapon. */
export const KIT_PARTS: Record<'plate' | 'boot' | 'injector' | 'book', () => Part[]> = {
  plate: () => [[slab(0.34, 0.06, 0.26, 0, 0.04, 0, 0.03), ORANGE], [slab(0.24, 0.03, 0.05, 0, 0.075, 0.06, 0.01), STEEL], [slab(0.24, 0.03, 0.05, 0, 0.075, -0.06, 0.01), STEEL], ...[-0.14, 0.14].flatMap((x) => [-0.1, 0.1].map((z): Part => [ball(0.012, x, 0.07, z), STEEL]))],
  boot: () => [[slab(0.28, 0.07, 0.12, 0, 0.035, 0, 0.03), RUBBER], [slab(0.24, 0.07, 0.11, 0.01, 0.09, 0, 0.03), ORANGE], [limb(V(-0.08, 0.1, 0), V(-0.09, 0.26, 0), 0.058), ['#2f2e2c', 0.9, 0, 0, 0.9]], [slab(0.05, 0.12, 0.12, -0.03, 0.2, 0, 0.02), ORANGE], [plain(0.16, 0.012, 0.125, 0.02, 0.075, 0), glow('#7fe9ff', 3)]],
  injector: () => [[slab(0.34, 0.05, 0.2, 0, 0.025, 0, 0.02), ['#d9dcd6', 0.45, 0.1, 0, 0.4]], ...[-0.09, 0, 0.09].flatMap((x): Part[] => [[taper(V(x, 0.075, -0.06), V(x, 0.075, 0.05), 0.022, 0.022, 14), ['#4fd07a', 0.15, 0.1, 0.35, 0]], [taper(V(x, 0.075, 0.05), V(x, 0.075, 0.085), 0.014, 0.003, 8), STEEL]])],
  book: () => [[slab(0.3, 0.03, 0.22, 0, 0.02, 0, 0.01), LEATHER], [slab(0.28, 0.02, 0.2, 0, 0.04, 0, 0.004), ['#d8d2c0', 0.85, 0, 0, 0.2]], ...[0, 1, 2, 3].map((i): Part => [plain(0.1, 0.002, 0.006, i % 2 ? 0.07 : -0.07, 0.051, -0.05 + Math.floor(i / 2) * 0.05), DARK])],
};
