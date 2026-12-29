/**
 * What the puzzle rooms belong to: a machine in the back wall that starts up when the puzzle is solved, things lying
 * along the walls, a landing outside with more of them, and the lines between lamps that switch each other. Nothing
 * here changes the room: what is solid stays in the walls, close against them or outside, and the rest lies flat.
 */
import { BoxGeometry, type BufferGeometry, CylinderGeometry, Matrix4, TorusGeometry } from 'three';
import { dice } from '../engine/random';
import { allArrive, wired } from '../engine/puzzle';
import type { Crate, Puzzle, Vec } from '../engine/types';
import type { WorldId } from '../engine/worlds';
import type { Plan } from './ground';
import type { Roll } from './pens';
import { at, ball, forge, glow, GUNMETAL, kept, LEATHER, move, type Part, plain, RUBBER, slab, STEEL, type Stuff, taper, V } from './real';

/** Where the puzzle's own parts are, as far as they matter for what is built round them. */
export interface Job {
  kind: Puzzle['kind'];
  lamps: Vec[];
  /** Tiles with anything of the puzzle on them. */
  busy: Vec[];
}
export const jobOf = (puzzle: Puzzle | null, crates: Crate[], floor: Vec[]): Job | null =>
  puzzle && { kind: puzzle.kind, lamps: crates.filter((c) => c.lamp !== undefined).map(({ x, y }) => ({ x, y })), busy: [...crates, ...floor, ...('plates' in puzzle ? puzzle.plates : [])].map(({ x, y }) => ({ x, y })) };

/** Whether everything in the room is as it has to be. */
export function complete(puzzle: Puzzle, crates: Crate[], lit: number[], w: number, h: number): boolean {
  if (puzzle.solved) return true;
  switch (puzzle.kind) {
    case 'lamps': return crates.every((c) => c.lamp !== false);
    case 'mirrors': return allArrive(puzzle.beams, crates, w, h);
    case 'crates': return puzzle.plates.every((p) => crates.some((c) => c.loose && c.x === p.x && c.y === p.y));
    default: return lit.length === puzzle.plates.length;
  }
}

/** The lamps that switch each other: every such pair once, and nothing else. */
export const links = (lamps: Vec[]): [Vec, Vec][] => lamps.flatMap((a, i) => lamps.slice(i + 1).filter((b) => wired(a, b)).map((b): [Vec, Vec] => [a, b]));
/** From each group of lamps that hang together, the one that a line from the machine goes to, straight down from the back wall without passing another. */
export function feeds(lamps: Vec[], middle: number): Vec[] {
  const [left, out] = [new Set(lamps), [] as Vec[]];
  for (const first of lamps) {
    if (!left.has(first)) continue;
    const group = [first];
    for (const one of group) for (const o of [...left]) if (o !== one && !group.includes(o) && wired(one, o)) group.push(o);
    for (const one of group) left.delete(one);
    const open = group.filter((l) => !lamps.some((o) => o.x === l.x && o.y < l.y));
    const far = (l: Vec) => Math.abs(l.x + 0.5 - middle) + l.y * 0.5;
    const best = open.sort((a, b) => far(a) - far(b))[0];
    if (best) out.push(best);
  }
  return out;
}

/** How high the flat things are, and how far out from a wall the solid ones stand at most. */
export const [FLAT, OUT] = [0.035, 0.2];

interface Works {
  /** A line on the floor from x = 0 to x = `long`, along z = 0. */
  wire: (long: number) => Part[];
  /** The same for the part of it that lights up. */
  core: (long: number) => Part[];
  /** Thinner and plain: what feeds a group of lamps. */
  feed: Stuff;
  /** The machine, with x = 0 in its middle and the wall behind z = 0. */
  body: () => Part[];
  /** What lights up on it. */
  lights: () => Part[];
  /** What turns, round z, about half a tile in radius. */
  wheel: () => Part[];
  /** Small things against the back wall, half a tile wide or so. */
  bits: (() => Part[])[];
  /** Flat ones, left lying about, that are walked over. */
  loose: (() => Part[])[];
  /** A plate under each lamp, on its own tile. */
  foot: () => Part[];
  /** Bigger ones, on the landing outside, each on about a tile. */
  stock: (() => Part[])[];
}

const TURN = Math.PI / 2;
const ring = (r: number, thick: number, x: number, y: number, z: number, stuff: Stuff, sides = 32): Part => [at(new TorusGeometry(r, thick, 7, sides), x, y, z), stuff];
/** A round slice, seen from the front. */
const disc = (r: number, deep: number, x: number, y: number, z: number, stuff: Stuff, sides = 32): Part => [at(new CylinderGeometry(r, r, deep, sides).rotateX(TURN), x, y, z), stuff];
/** `many` of something, all the way round. Each is made at the top. */
const spread = (many: number, part: () => Part[]): Part[] => Array.from({ length: many }, (_, i) => move(part(), new Matrix4().makeRotationZ((i / many) * Math.PI * 2))).flat();
const put = (x: number, y: number, z: number, parts: Part[], turn = 0, size = 1) => move(parts, new Matrix4().makeTranslation(x, y, z).multiply(new Matrix4().makeRotationY(turn)).multiply(new Matrix4().makeScale(size, size, size)));
const teeth = (r: number, many: number, deep: number, stuff: Stuff): Part[] => spread(many, () => [[slab((r * 3.2) / many, r * 0.16, deep, 0, r * 1.03, 0, 0.008), stuff]]);
/** Rope or cable wound on a drum that stands on its edge, or lies against a wall. */
const coil = (r: number, stuff: Stuff, y = 0): Part[] => [0, 1, 2].map((i): Part => [at(new TorusGeometry(r - i * 0.045, 0.026, 6, 26).rotateX(TURN), 0, y + 0.026 + (i % 2) * 0.03, 0), stuff]);
const reel = (r: number, long: number, side: Stuff, wound: Stuff): Part[] => [
  ...[-1, 1].map((s): Part => [at(new CylinderGeometry(r, r, 0.05, 28).rotateX(TURN), 0, r, (s * long) / 2), side]),
  [at(new CylinderGeometry(r * 0.76, r * 0.76, long, 24).rotateX(TURN), 0, r, 0), wound],
  ...[-0.3, -0.1, 0.1, 0.3].map((z): Part => [at(new TorusGeometry(r * 0.76, 0.02, 5, 28), 0, r, z * long), wound]),
  ...[-1, 1].map((s): Part => [at(new CylinderGeometry(r * 0.16, r * 0.16, 0.02, 14).rotateX(TURN), 0, r, s * (long / 2 + 0.03)), STEEL]),
];
const flat = (wide: number, high: number, long: number, stuff: Stuff): Part => [plain(long, high, wide, long / 2, high / 2, 0), stuff];
/** Things that hold a line down, every so far. */
const clamps = (long: number, stuff: Stuff, wide: number, high: number, every = 0.5): Part[] => Array.from({ length: Math.round(long / every) - 1 }, (_, i): Part => [plain(0.06, high, wide, (i + 1) * every, high / 2, 0), stuff]);
const pipe = (from: [number, number, number], to: [number, number, number], r: number, stuff: Stuff): Part => [taper(V(...from), V(...to), r, r, 12), stuff];

const TIMBER: Stuff = ['#5b4430', 0.8, 0, 0, 1.4];
const DARK_OAK: Stuff = ['#38241a', 0.7, 0, 0, 1.1];
const OAK: Stuff = ['#5d3d22', 0.72, 0, 0, 1.2];
const BRASS: Stuff = ['#a87c36', 0.36, 0.9, 0, 0.5];
const IRON: Stuff = ['#2c2a2a', 0.52, 0.8, 0, 1];
const ROPE: Stuff = ['#94794c', 0.9, 0, 0, 1.6];
const STONE: Stuff = ['#55535a', 0.85, 0, 0, 1.4];
const PALE: Stuff = ['#77747a', 0.8, 0, 0, 1.2];
const WAX: Stuff = ['#cfc3a2', 0.5, 0, 0, 0.5];
const MOSSY: Stuff = ['#66634f', 0.88, 0, 0, 1.6];
const DARK_STONE: Stuff = ['#46453a', 0.88, 0, 0, 1.5];
const SANDSTONE: Stuff = ['#8d744f', 0.9, 0, 0, 1.5];
const DARK_SAND: Stuff = ['#5f4a30', 0.9, 0, 0, 1.4];
const CAT: Stuff = ['#1f1c1a', 0.4, 0.1, 0, 0.6];
const LEAF: Stuff = ['#41592a', 0.85, 0, 0, 1.6];
const CLAY: Stuff = ['#7a4a2c', 0.75, 0, 0, 0.8];
const COPPER: Stuff = ['#8a4a26', 0.42, 0.85, 0, 0.8];
const ROCK: Stuff = ['#332c29', 0.85, 0.05, 0, 1.8];
const BRICK: Stuff = ['#5b2c20', 0.88, 0, 0, 1.4];
const BLACK: Stuff = ['#15131b', 0.4, 0.15, 0, 0.4];
const CHROME: Stuff = ['#b9bec8', 0.18, 1, 0, 0.1];
const PANEL: Stuff = ['#59666b', 0.5, 0.55, 0, 0.7];
const YELLOW: Stuff = ['#9c7526', 0.55, 0.3, 0, 0.9];

const toolbox = (color: Stuff): Part[] => [
  [slab(0.36, 0.15, 0.16, 0, 0.085, 0, 0.02), color], [slab(0.37, 0.05, 0.17, 0, 0.18, 0, 0.015), color],
  [slab(0.2, 0.02, 0.025, 0, 0.245, 0, 0.008), STEEL], ...[-0.09, 0.09].map((x): Part => [slab(0.02, 0.05, 0.02, x, 0.22, 0, 0.005), STEEL]), [plain(0.05, 0.035, 0.01, 0, 0.155, 0.085), STEEL],
];
const ladder = (stuff: Stuff, high: number): Part[] => move([...[-0.15, 0.15].map((x): Part => [slab(0.045, high, 0.045, x, high / 2, 0, 0.01), stuff]), ...Array.from({ length: Math.floor(high / 0.2) - 1 }, (_, i): Part => pipe([-0.15, 0.2 + i * 0.2, 0], [0.15, 0.2 + i * 0.2, 0], 0.014, stuff))], new Matrix4().makeRotationX(-0.1));
const planksUp = (stuff: Stuff[], highs: number[]): Part[] => highs.map((high, i): Part => [at(slab(0.13, high, 0.035, 0, high / 2, 0, 0.008).rotateX(-0.09).rotateZ(((i % 3) - 1) * 0.05), i * 0.12 - (highs.length - 1) * 0.06, 0, 0.02 + (i % 2) * 0.035), stuff[i % stuff.length]!]);
const bottles = (color: string, cap: Stuff): Part[] => [-0.12, 0.1].flatMap((x, i): Part[] => [
  [taper(V(x, 0.01, 0), V(x, 0.62 - i * 0.1, 0), 0.082, 0.082, 18), [color, 0.5, 0.4, 0, 0.7]], [ball(0.082, x, 0.62 - i * 0.1, 0, [1, 0.7, 1], 14), [color, 0.5, 0.4, 0, 0.7]], [taper(V(x, 0.66 - i * 0.1, 0), V(x, 0.74 - i * 0.1, 0), 0.025, 0.025, 8), cap], [plain(0.15, 0.03, 0.17, x, 0.4, 0), IRON],
]);
const candles = (color: Stuff): Part[] => [[-0.13, 0.2], [-0.04, 0.3], [0.05, 0.16], [0.13, 0.24]].flatMap(([x, high]): Part[] => [[taper(V(x!, 0, 0), V(x!, high!, 0), 0.036, 0.03, 12), WAX], [ball(0.05, x!, 0.012, 0, [1, 0.35, 1], 10), WAX], [taper(V(x!, high!, 0), V(x!, high! + 0.03, 0), 0.004, 0.004, 5), color]]);
const heap = (seed: number, stuff: Stuff[], many: number, wide: number, size: number): Part[] => {
  const roll = dice(seed);
  return Array.from({ length: many }, (_, i): Part => { const r = size * (0.6 + roll(70) / 100); return [at(new BoxGeometry(r * 1.6, r * 1.2, Math.min(r * 1.4, 0.15)).rotateY(roll(60) / 100 - 0.3).rotateZ(roll(300) / 100), (roll(200) / 100 - 1) * wide * (1 - (i / many) * 0.6), r * 0.5 + (i / many) * size * 1.5, 0), stuff[i % stuff.length]!]; });
};
const box = (side: Stuff, edge: Stuff, w = 0.7, h = 0.5, d = 0.6): Part[] => [
  [slab(w, h, d, 0, h / 2, 0, 0.02), side],
  ...[-1, 1].flatMap((s): Part[] => [...[0.05, h - 0.05].map((y): Part => [slab(w + 0.03, 0.07, 0.04, 0, y, (s * d) / 2, 0.01), edge]), ...[-1, 1].map((x): Part => [slab(0.07, h, 0.05, (x * w) / 2 - x * 0.03, h / 2, (s * d) / 2, 0.01), edge])]),
];
const drum = (r: number, h: number, stuff: Stuff, hoop: Stuff): Part[] => [[taper(V(0, 0.02, 0), V(0, h, 0), r, r, 22), stuff], ...[0.04, 0.5, 0.97].map((y): Part => [at(new TorusGeometry(r + 0.005, 0.018, 6, 26).rotateX(TURN), 0, y * h, 0), hoop])];
const barrel = (r: number, h: number): Part[] => [...[0, 1, 2, 3].map((i): Part => [taper(V(0, 0.01 + (i * h) / 4, 0), V(0, 0.01 + ((i + 1) * h) / 4, 0), r * [0.82, 0.96, 1, 0.96][i]!, r * [0.96, 1, 0.96, 0.82][i]!, 18), OAK]), ...[0.14, 0.82].map((y): Part => [at(new TorusGeometry(r * 0.92, 0.016, 6, 24).rotateX(TURN), 0, y * h, 0), IRON])];
const jar = (s: number): Part[] => [...[[0, 0.1, 0.14, 0.24], [0.1, 0.26, 0.24, 0.27], [0.26, 0.42, 0.27, 0.2], [0.42, 0.5, 0.2, 0.12], [0.5, 0.56, 0.12, 0.15]].map(([a, b, r0, r1]): Part => [taper(V(0, a! * s, 0), V(0, b! * s, 0), r0! * s, r1! * s, 18), CLAY])];
/** A round window or dial that a wheel turns in. */
const housing = (rim: Stuff, dark: Stuff, r = 0.54, y = 0.86): Part[] => [disc(r, 0.06, 0, y, -0.02, dark, 40), ring(r, 0.05, 0, y, 0.03, rim, 44)];
const bulbs = (points: [number, number][], color: string, z = 0.12, s = 0.035): Part[] => points.map(([x, y]): Part => [plain(s, s, 0.02, x, y, z), glow(color, 3)]);
const small = (x: number, rim: Stuff, dark: Stuff): Part[] => [disc(0.27, 0.05, x, 0.5, -0.01, dark, 28), ring(0.27, 0.032, x, 0.5, 0.03, rim, 30)];

/** Sheets of paper with something drawn on them. */
const papers = (color: string, ink: string): Part[] => [[-0.12, 0.05, 0.3], [0.1, -0.06, -0.4]].flatMap(([x, z, a], i): Part[] => [[at(plain(0.24, 0.004, 0.17, 0, 0, 0).rotateY(a!), x!, 0.008 + i * 0.005, z!), [color, 0.9, 0, 0, 0.2]], ...[-0.04, 0, 0.04].map((dz): Part => [at(plain(0.16, 0.004, 0.012, 0, 0, dz).rotateY(a!), x!, 0.0105 + i * 0.005, z!), [ink, 0.9, 0, 0, 0]])]);
const spanner = (stuff: Stuff): Part[] => [[plain(0.26, 0.02, 0.035, 0, 0.012, 0), stuff], ...[-1, 1].map((s): Part => [at(new TorusGeometry(0.038, 0.014, 6, 14, 4.6).rotateZ(s > 0 ? -2.3 : 0.84).rotateX(TURN), s * 0.16, 0.014, 0), stuff]), [at(plain(0.03, 0.018, 0.2, 0, 0, 0).rotateY(0.5), 0.05, 0.011, 0.16), stuff]];
const shards = (seed: number, stuffs: Stuff[], many = 9): Part[] => { const roll = dice(seed); return Array.from({ length: many }, (_, i): Part => [at(new BoxGeometry(0.03 + roll(6) / 100, 0.016, 0.02 + roll(5) / 100).rotateY(roll(300) / 100), (roll(70) - 35) / 100, 0.009, (roll(60) - 30) / 100), stuffs[i % stuffs.length]!]); };
/** A loop of rope or cable that somebody dropped. */
const loop = (stuff: Stuff, r = 0.16): Part[] => [[at(new TorusGeometry(r, 0.016, 6, 26).scale(1, 0.8, 1).rotateX(TURN), 0, 0.016, 0), stuff], [at(new TorusGeometry(r * 0.75, 0.016, 6, 22, 4.4).rotateX(TURN), 0.05, 0.017, 0.03), stuff]];
const boards = (stuff: Stuff): Part[] => [[at(plain(0.62, 0.025, 0.1, 0, 0, 0).rotateY(0.12), 0, 0.013, -0.08), stuff], [at(plain(0.44, 0.025, 0.09, 0, 0, 0).rotateY(-0.35), 0.06, 0.013, 0.1), stuff]];
const footing = (stuff: Stuff, rim: Stuff, sides: number): Part[] => [[at(new CylinderGeometry(0.47, 0.49, 0.014, sides).rotateY(Math.PI / sides), 0, 0.007, 0), stuff], [at(new TorusGeometry(0.44, 0.012, 5, sides).rotateX(TURN).rotateY(sides === 4 ? 0 : TURN - Math.PI / sides), 0, 0.012, 0), rim]];

export const WORKS: Record<WorldId, Works> = {
  // A generator behind a turbine, with a desk on either side.
  station: {
    wire: (long) => [flat(0.15, 0.016, long, ['#24282a', 0.7, 0.2, 0, 0.5]), flat(0.05, 0.022, long, ['#0e1011', 0.6, 0, 0, 0]), ...clamps(long, YELLOW, 0.19, 0.024)],
    core: (long) => [[plain(long - 0.7, 0.026, 0.035, long / 2, 0.013, 0), glow('#159fdc', 2.8)]],
    feed: ['#17191b', 0.8, 0, 0, 0.4],
    body: () => [
      ...housing(STEEL, ['#0a0d0e', 0.9, 0.2, 0, 0.3]), [slab(1.5, 0.3, 0.2, 0, 0.15, 0.03, 0.03), PANEL], ...[-0.6, 0.6].map((x): Part => [slab(0.16, 0.9, 0.16, x, 0.55, 0.02, 0.03), GUNMETAL]),
      ...[-1, 1].flatMap((s): Part[] => [[slab(0.82, 0.62, 0.17, s * 1.16, 0.31, 0.04, 0.03), PANEL], [slab(0.7, 0.24, 0.03, s * 1.16, 0.44, 0.13, 0.01), BLACK], [slab(0.74, 0.05, 0.08, s * 1.16, 0.26, 0.13, 0.015), GUNMETAL], ...[0, 1, 2, 3].map((i): Part => [slab(0.05, 0.05, 0.03, s * 1.16 - 0.24 + i * 0.16, 0.16, 0.13, 0.01), i % 2 ? YELLOW : STEEL]), pipe([s * 0.9, 0.66, 0.02], [s * 0.9, 1.02, 0.02], 0.035, YELLOW), pipe([s * 1.4, 0.62, 0.02], [s * 1.4, 1.02, 0.02], 0.05, STEEL)]),
      ...[-2, 2].flatMap((x) => small(x, STEEL, ['#0a0d0e', 0.9, 0.2, 0, 0.3])),
    ],
    lights: () => [ring(0.6, 0.014, 0, 0.86, 0.075, glow('#159fdc', 3), 48), ...[-1, 1].flatMap((s): Part[] => [[plain(0.3, 0.16, 0.01, s * 1.16 - 0.15, 0.44, 0.15), glow('#2f8fb0', 1)], ...bulbs([[s * 1.16 + 0.1, 0.5], [s * 1.16 + 0.18, 0.5], [s * 1.16 + 0.26, 0.5]], '#7dff9a', 0.15), ...bulbs([[s * 1.16 + 0.1, 0.39], [s * 1.16 + 0.18, 0.39]], '#ffb040', 0.15)]), ...[-0.4, 0, 0.4].map((x): Part => [plain(0.24, 0.03, 0.01, x, 0.2, 0.135), glow('#159fdc', 2)])],
    wheel: () => [disc(0.13, 0.09, 0, 0, 0, GUNMETAL, 20), [ball(0.07, 0, 0, 0.04, [1, 1, 0.5], 14), STEEL], ...spread(9, () => [[slab(0.13, 0.36, 0.02, 0, 0, 0, 0.008).rotateY(0.45).translate(0, 0.3, 0), STEEL]])],
    bits: [() => toolbox(['#7a2a1c', 0.5, 0.4, 0, 0.7]), () => bottles('#3f5a66', STEEL), () => put(0, 0, 0, move(reel(0.2, 0.12, PANEL, RUBBER), new Matrix4())), () => heap(4, [STEEL, GUNMETAL, YELLOW], 7, 0.2, 0.07), () => ladder(YELLOW, 1)],
    loose: [() => papers('#8d9794', '#2c4a5a'), () => spanner(STEEL), () => loop(RUBBER), () => shards(3, [GUNMETAL, STEEL])],
    foot: () => footing(['#3a4044', 0.5, 0.7, 0, 0.6], YELLOW, 8),
    stock: [() => box(['#6a5a38', 0.7, 0.25, 0, 0.8], GUNMETAL), () => reel(0.36, 0.42, PANEL, RUBBER), () => [...put(-0.18, 0, 0, drum(0.2, 0.52, ['#3f5560', 0.5, 0.45, 0, 0.7], GUNMETAL)), ...put(0.24, 0, 0.12, drum(0.2, 0.52, ['#6b3a22', 0.6, 0.4, 0, 0.9], GUNMETAL))], () => [...box(PANEL, GUNMETAL, 0.66, 0.4, 0.5), ...put(0.05, 0.4, 0, toolbox(YELLOW), 0.3)]],
  },
  // The ship's wheel, geared to brass that keeps the lanterns.
  pirate: {
    wire: (long) => [[at(new CylinderGeometry(0.03, 0.03, long, 8).rotateZ(TURN).scale(1, 0.55, 1), long / 2, 0.012, -0.03), ROPE], [at(new CylinderGeometry(0.03, 0.03, long, 8).rotateZ(TURN).scale(1, 0.55, 1), long / 2, 0.012, 0.03), ROPE], ...clamps(long, IRON, 0.16, 0.032)],
    core: (long) => [[plain(long - 0.7, 0.03, 0.030, long / 2, 0.015, 0), glow('#ff8a1c', 2.8)]],
    feed: ['#5f4c2e', 0.9, 0, 0, 1.2],
    body: () => [
      ...housing(BRASS, DARK_OAK, 0.56), [slab(1.5, 0.24, 0.18, 0, 0.12, 0.02, 0.03), DARK_OAK], ...[-0.64, 0.64].map((x): Part => [slab(0.13, 1.0, 0.14, x, 0.5, 0.02, 0.03), OAK]),
      ...[-1, 1].flatMap((s): Part[] => [[slab(0.8, 0.56, 0.16, s * 1.16, 0.28, 0.03, 0.02), OAK], ...[0.17, 0.4].map((y): Part => [slab(0.7, 0.18, 0.04, s * 1.16, y, 0.11, 0.015), DARK_OAK]), ...[0.17, 0.4].flatMap((y) => [-0.16, 0.16].map((x): Part => [ball(0.022, s * 1.16 + x, y, 0.135, [1, 1, 1], 8), BRASS])), [taper(V(s * 1.0, 0.56, 0.03), V(s * 1.0, 0.72, 0.03), 0.09, 0.07, 14), BRASS], [slab(0.24, 0.03, 0.14, s * 1.32, 0.58, 0.04, 0.01), ['#b8a985', 0.85, 0, 0, 0.3]]]),
      ...[-2, 2].flatMap((x) => small(x, BRASS, DARK_OAK)),
    ],
    lights: () => [ring(0.5, 0.012, 0, 0.86, 0.05, glow('#ff8a1c', 2), 48), ...[-1, 1].flatMap((s): Part[] => [[plain(0.1, 0.09, 0.01, s * 1.0, 0.64, 0.115), glow('#ff8a1c', 3)], ...bulbs([[s * 0.64, 0.95], [s * 0.64, 0.75], [s * 0.64, 0.55]], '#ff8a1c', 0.095)])],
    wheel: () => [ring(0.33, 0.035, 0, 0, 0, OAK), ring(0.33, 0.012, 0, 0, 0.035, BRASS), disc(0.1, 0.1, 0, 0, 0, BRASS, 20), ...spread(8, () => [[taper(V(0, 0.05, 0), V(0, 0.36, 0), 0.02, 0.016, 8), OAK], [taper(V(0, 0.36, 0), V(0, 0.5, 0), 0.02, 0.028, 8), DARK_OAK]])],
    bits: [() => put(0, 0, 0, coil(0.17, ROPE), 0, 0.95).map(([g, s]): Part => [g.rotateX(TURN - 0.12).translate(0, 0.19, 0), s]), () => planksUp([OAK, DARK_OAK, TIMBER], [0.9, 1.1, 0.7]), () => toolbox(DARK_OAK), () => [-0.12, 0, 0.12].flatMap((x, i) => put(x, 0, 0, [[taper(V(0, 0, 0), V(0, 0.2, 0), 0.05, 0.045, 12), ['#1f4a30', 0.12, 0.1, 0, 0]], [taper(V(0, 0.2, 0), V(0, 0.31, 0), 0.022, 0.018, 8), ['#1f4a30', 0.12, 0.1, 0, 0]]], i))],
    loose: [() => papers('#a8946a', '#5a3a22'), () => loop(ROPE), () => boards(DARK_OAK), () => shards(5, [['#1f4a30', 0.2, 0.1, 0, 0], ['#7d5a35', 0.8, 0, 0, 1]])],
    foot: () => footing(DARK_OAK, IRON, 24),
    stock: [() => barrel(0.3, 0.66), () => box(OAK, DARK_OAK), () => [...coil(0.34, ROPE), ...coil(0.31, ROPE, 0.08), ...coil(0.33, ROPE, 0.16)], () => [...put(-0.2, 0, 0, barrel(0.22, 0.5)), ...put(0.24, 0, 0.1, barrel(0.22, 0.5))]],
  },
  // The winding gear of a lift.
  mine: {
    wire: (long) => [[at(new CylinderGeometry(0.04, 0.04, long, 10).rotateZ(TURN).scale(1, 0.5, 1), long / 2, 0.012, 0), IRON], ...clamps(long, TIMBER, 0.24, 0.02), ...clamps(long, IRON, 0.11, 0.034)],
    core: (long) => [[plain(long - 0.7, 0.012, 0.030, long / 2, 0.028, 0), glow('#35b4e8', 2.8)]],
    feed: ['#2a2624', 0.7, 0.4, 0, 0.8],
    body: () => [
      ...[-0.68, 0.68].map((x): Part => [slab(0.16, 1.42, 0.18, x, 0.71, 0.01, 0.03), TIMBER]), [slab(1.6, 0.16, 0.2, 0, 1.4, 0.01, 0.03), TIMBER], ...housing(IRON, ['#17191d', 0.9, 0, 0, 1]), [slab(1.5, 0.2, 0.2, 0, 0.1, 0.02, 0.03), TIMBER],
      // Carts pushed up against the wall.
      ...[-1, 1].flatMap((s): Part[] => [[slab(0.74, 0.34, 0.16, s * 1.18, 0.33, 0.04, 0.03), IRON], [slab(0.8, 0.05, 0.19, s * 1.18, 0.51, 0.04, 0.015), ['#5d5148', 0.55, 0.7, 0, 1]], ...[-0.22, 0.22].flatMap((x): Part[] => [disc(0.1, 0.05, s * 1.18 + x, 0.1, 0.11, ['#4a423c', 0.5, 0.8, 0, 0.8], 18), disc(0.03, 0.07, s * 1.18 + x, 0.1, 0.11, STEEL, 10)]), ...put(s * 1.18, 0.48, 0.03, heap(s + 9, [['#3e4650', 0.85, 0, 0, 1.6], ['#2e343c', 0.85, 0, 0, 1.6]], 9, 0.28, 0.08))]),
      ...[-2, 2].flatMap((x) => small(x, IRON, ['#17191d', 0.9, 0, 0, 1])),
    ],
    lights: () => [ring(0.6, 0.012, 0, 0.86, 0.075, glow('#35b4e8', 1.8), 48), ...[-1, 1].flatMap((s): Part[] => [[ball(0.035, s * 0.68, 0.98, 0.12, [1, 1.3, 0.6], 10), glow('#ffc060', 3)], ...[-0.12, 0.08].map((dx): Part => [at(new BoxGeometry(0.04, 0.12, 0.04).rotateZ(dx * 4), s * 1.18 + dx, 0.62, 0.06), glow('#59d6f5', 1.8)])])],
    wheel: () => [ring(0.42, 0.04, 0, 0, 0, IRON), ring(0.42, 0.022, 0, 0, 0.045, ROPE), disc(0.09, 0.12, 0, 0, 0, IRON, 18), ...spread(6, () => [[slab(0.045, 0.36, 0.035, 0, 0.22, 0, 0.01), ['#5d5148', 0.55, 0.7, 0, 1]]])],
    bits: [() => heap(3, [['#25282d', 0.85, 0, 0, 1.6], ['#33373d', 0.85, 0, 0, 1.6]], 14, 0.24, 0.09), () => planksUp([TIMBER, DARK_OAK], [1.2, 1.0, 1.15]), () => [...put(-0.06, 0, 0, move([pipe([0, 0, 0], [0, 0.85, 0], 0.02, TIMBER), [at(new BoxGeometry(0.4, 0.045, 0.045), 0, 0.82, 0), IRON]], new Matrix4().makeRotationZ(0.12))), ...put(0.12, 0, 0.03, move([pipe([0, 0.18, 0], [0, 0.9, 0], 0.018, TIMBER), [slab(0.18, 0.24, 0.02, 0, 0.12, 0, 0.02), IRON]], new Matrix4().makeRotationZ(-0.1)))], () => ladder(TIMBER, 1.1), () => put(0, 0, 0, coil(0.16, ROPE)).map(([g, s]): Part => [g.rotateX(TURN - 0.12).translate(0, 0.18, 0), s])],
    loose: [() => boards(TIMBER), () => shards(6, [['#2e343c', 0.85, 0, 0, 1.6], ['#48515c', 0.85, 0, 0, 1.6]], 14), () => loop(ROPE), () => spanner(IRON)],
    foot: () => footing(TIMBER, IRON, 8),
    stock: [() => box(['#7c5f3c', 0.8, 0, 0, 1.3], TIMBER), () => [...heap(12, [['#3e4650', 0.85, 0, 0, 1.6], ['#2e343c', 0.85, 0, 0, 1.6]], 16, 0.36, 0.15).map(([g, s], i): Part => [g.translate(0, 0, ((i % 5) - 2) * 0.11), s])], () => reel(0.36, 0.42, TIMBER, ROPE), () => [0, 1, 2, 3].map((i): Part => [at(slab(0.16, 0.14, 1, 0, 0, 0, 0.03).rotateY(0.06 * (i - 1)), (i % 3) * 0.2 - 0.2, 0.08 + Math.floor(i / 3) * 0.15, 0), TIMBER])],
  },
  // An altar under the great clock.
  castle: {
    wire: (long) => [flat(0.13, 0.012, long, ['#29272d', 0.85, 0, 0, 1]), flat(0.055, 0.018, long, BRASS), ...clamps(long, BRASS, 0.13, 0.02, 1)],
    core: (long) => [[plain(long - 0.7, 0.022, 0.030, long / 2, 0.011, 0), glow('#ff9c2a', 2.8)]],
    feed: ['#1d1b20', 0.8, 0.2, 0, 0.6],
    body: () => [
      ...housing(STONE, ['#1c1a20', 0.8, 0.1, 0, 0.5], 0.56), ...spread(12, () => [[slab(0.03, 0.09, 0.02, 0, 0.5, 0.02, 0.005), BRASS]]).map(([g, s]): Part => [g.translate(0, 0.86, 0), s]),
      [slab(1.5, 0.12, 0.2, 0, 0.06, 0.03, 0.02), STONE], [slab(1.3, 0.16, 0.14, 0, 0.2, 0.02, 0.02), PALE], ...[-0.68, 0.68].map((x): Part => [taper(V(x, 0.1, 0.02), V(x, 1.4, 0.02), 0.08, 0.07, 14), PALE]),
      ...[-1, 1].flatMap((s): Part[] => [[slab(0.82, 0.44, 0.15, s * 1.16, 0.22, 0.03, 0.02), STONE], [slab(0.9, 0.06, 0.19, s * 1.16, 0.47, 0.04, 0.02), PALE], [slab(0.44, 0.3, 0.02, s * 1.16, 0.24, 0.115, 0.01), ['#5d1119', 0.9, 0, 0, 0.8]], ...put(s * 1.16, 0.5, 0.05, candles(IRON), 0, 1.2)]),
      ...[-2, 2].flatMap((x) => small(x, STONE, ['#1c1a20', 0.8, 0.1, 0, 0.5])),
    ],
    lights: () => [ring(0.41, 0.01, 0, 0.86, 0.03, glow('#ff9c2a', 1.6), 48), ...[-1, 1].flatMap((s) => [[-0.13, 0.2], [-0.04, 0.3], [0.05, 0.16], [0.13, 0.24]].map(([x, high]): Part => [ball(0.024, s * 1.16 + x! * 1.2, 0.5 + (high! + 0.055) * 1.2, 0.05, [0.8, 1.7, 0.8], 10), glow('#ff8a1c', 4)]))],
    wheel: () => [ring(0.38, 0.028, 0, 0, 0, BRASS), ...teeth(0.4, 20, 0.04, BRASS), disc(0.1, 0.07, 0, 0, 0, BRASS, 20), ...spread(5, () => [[slab(0.04, 0.3, 0.025, 0, 0.23, 0, 0.008), BRASS]]), [ball(0.06, 0.22, 0.12, 0.03, [1, 1, 0.5], 14), ['#8a8da0', 0.3, 0.8, 0, 0.4]]],
    bits: [() => candles(IRON), () => [0, 1, 2].map((i): Part => [slab(0.3 - i * 0.03, 0.06, 0.18, (i % 2) * 0.03, 0.03 + i * 0.06, 0, 0.01), [['#4a1a1e', 0.7, 0, 0, 0.6], ['#23324a', 0.7, 0, 0, 0.6], ['#3a4426', 0.7, 0, 0, 0.6]][i] as Stuff]), () => [[at(new CylinderGeometry(0.2, 0.2, 0.05, 28).rotateX(TURN - 0.14), 0, 0.2, 0), OAK], ...[0.2, 0.1].map((r): Part => [at(new TorusGeometry(r, 0.016, 6, 28).rotateX(-0.14), 0, 0.2, 0.025), IRON]), [at(new CylinderGeometry(0.04, 0.05, 0.05, 14).rotateX(TURN - 0.14), 0, 0.2, 0.05), IRON]], () => [...put(0, 0, 0, [[slab(0.3, 0.2, 0.17, 0, 0.1, 0, 0.02), OAK], [at(new CylinderGeometry(0.085, 0.085, 0.3, 16, 1, false, 0, Math.PI).rotateZ(TURN), 0, 0.2, 0), OAK], ...[-0.1, 0.1].map((x): Part => [slab(0.03, 0.22, 0.18, x, 0.11, 0, 0.005), IRON]), [slab(0.04, 0.06, 0.02, 0, 0.18, 0.09, 0.005), BRASS]])]],
    loose: [() => papers('#a89a78', '#3a2a22'), () => shards(7, [STONE, PALE], 12), () => shards(8, [WAX, ['#5e2a26', 0.8, 0, 0, 0.4]], 7), () => boards(OAK)],
    foot: () => footing(STONE, BRASS, 28),
    stock: [() => box(OAK, IRON), () => barrel(0.3, 0.66), () => heap(21, [STONE, PALE, ['#48454e', 0.85, 0, 0, 1.4]], 12, 0.34, 0.16).map(([g, s], i): Part => [g.translate(0, 0, ((i % 5) - 2) * 0.11), s]), () => [[taper(V(0, 0, 0), V(0, 0.05, 0), 0.2, 0.16, 18), IRON], pipe([0, 0.05, 0], [0, 0.7, 0], 0.025, IRON), [at(new TorusGeometry(0.2, 0.016, 6, 24).rotateX(TURN), 0, 0.7, 0), IRON], ...[0, 1, 2, 3, 4].map((i): Part => [taper(V(Math.cos(i * 1.257) * 0.2, 0.7, Math.sin(i * 1.257) * 0.2), V(Math.cos(i * 1.257) * 0.2, 0.84, Math.sin(i * 1.257) * 0.2), 0.025, 0.022, 10), WAX])]],
  },
  // A sun of stone that has not turned for ages.
  jungle: {
    wire: (long) => [flat(0.17, 0.01, long, DARK_STONE), flat(0.06, 0.016, long, ['#1c1d14', 0.9, 0, 0, 0.6]), ...Array.from({ length: 4 }, (_, i): Part => [ball(0.05, 0.4 + i * 0.41, 0.006, i % 2 ? 0.08 : -0.08, [1.5, 0.3, 0.8], 8), LEAF])],
    core: (long) => [[plain(long - 0.7, 0.02, 0.054, long / 2, 0.01, 0), glow('#14b85a', 2.8)]],
    feed: ['#34301f', 0.9, 0, 0, 1.4],
    body: () => [
      ...housing(MOSSY, ['#23241a', 0.9, 0, 0, 1.2], 0.57), [slab(1.6, 0.26, 0.2, 0, 0.13, 0.02, 0.04), MOSSY], ...[-0.7, 0.7].map((x): Part => [slab(0.18, 1.3, 0.16, x, 0.65, 0.01, 0.04), DARK_STONE]),
      ...[-1, 1].flatMap((s): Part[] => [[slab(0.76, 0.66, 0.16, s * 1.18, 0.33, 0.02, 0.05), MOSSY], [slab(0.84, 0.1, 0.2, s * 1.18, 0.68, 0.03, 0.03), DARK_STONE], ring(0.17, 0.03, s * 1.18, 0.36, 0.1, DARK_STONE, 22), [ball(0.07, s * 1.18 + 0.2, 0.74, 0.05, [1.7, 0.4, 1], 10), LEAF], [ball(0.06, s * 1.18 - 0.28, 0.02, 0.1, [1.6, 0.5, 1], 10), LEAF]]),
      ...[-2, 2].flatMap((x) => small(x, MOSSY, ['#23241a', 0.9, 0, 0, 1.2])),
    ],
    lights: () => [ring(0.49, 0.014, 0, 0.86, 0.03, glow('#14b85a', 2), 48), ...[-1, 1].flatMap((s): Part[] => [ring(0.1, 0.014, s * 1.18, 0.36, 0.11, glow('#14b85a', 2), 20), ...[0.55, 0.8, 1.05].map((y): Part => [plain(0.07, 0.05, 0.01, s * 0.7, y, 0.095), glow('#14b85a', 1.8)])])],
    wheel: () => [disc(0.42, 0.06, 0, 0, 0, MOSSY, 36), ring(0.42, 0.026, 0, 0, 0.02, BRASS), ring(0.24, 0.016, 0, 0, 0.035, DARK_STONE), [ball(0.12, 0, 0, 0.025, [1, 1, 0.4], 18), BRASS], ...spread(8, () => [[at(new CylinderGeometry(0.001, 0.06, 0.14, 4).rotateY(0.785).scale(1, 1, 0.35), 0, 0.33, 0.035), BRASS]])],
    bits: [() => put(-0.02, 0, 0, jar(0.62)).map(([g, s]): Part => [g.scale(1, 1, 0.55), s]), () => heap(6, [MOSSY, DARK_STONE], 8, 0.22, 0.1), () => [...heap(8, [DARK_STONE], 4, 0.2, 0.07), ...[-0.12, -0.02, 0.1, 0.17].map((x, i): Part => [at(new CylinderGeometry(0.002, 0.03, 0.4 + (i % 2) * 0.16, 5).rotateZ((i - 1.5) * -0.24).scale(1, 1, 0.4), x, 0.24, 0), LEAF])], () => [-0.12, 0.08].flatMap((x, i) => put(x, 0, 0, jar(0.42 - i * 0.08), 0, 1).map(([g, s]): Part => [g.scale(1, 1, 0.8), s]))],
    loose: [() => shards(9, [LEAF, ['#6a5a2c', 0.9, 0, 0, 1], ['#5a3a1e', 0.9, 0, 0, 1]], 16), () => shards(10, [CLAY], 9), () => loop(LEAF, 0.2), () => shards(11, [MOSSY, DARK_STONE], 12)],
    foot: () => footing(DARK_STONE, BRASS, 8),
    stock: [() => jar(1.15), () => box(MOSSY, DARK_STONE, 0.74, 0.44, 0.66), () => heap(14, [MOSSY, DARK_STONE], 13, 0.36, 0.17).map(([g, s], i): Part => [g.translate(0, 0, ((i % 5) - 2) * 0.12), s]), () => [...put(-0.2, 0, 0, jar(0.8)), ...put(0.24, 0, 0.1, jar(0.66))]],
  },
  // A furnace that drives the gears.
  volcano: {
    wire: (long) => [[at(new CylinderGeometry(0.045, 0.045, long, 10).rotateZ(TURN).scale(1, 0.4, 1), long / 2, 0.012, 0), COPPER], ...clamps(long, IRON, 0.18, 0.032)],
    core: (long) => [[plain(long - 0.7, 0.012, 0.030, long / 2, 0.026, 0), glow('#ff6a10', 2.8)]],
    feed: ['#221d1b', 0.7, 0.4, 0, 0.8],
    body: () => [
      ...housing(IRON, ['#120d0b', 0.9, 0, 0, 1], 0.56), [slab(1.5, 0.22, 0.2, 0, 0.11, 0.02, 0.03), IRON], ...[-0.66, 0.66].map((x): Part => pipe([x, 0.2, 0.01], [x, 1.42, 0.01], 0.07, COPPER)), ...[-0.66, 0.66].flatMap((x) => [0.4, 0.9, 1.3].map((y): Part => [at(new TorusGeometry(0.075, 0.018, 6, 20).rotateX(TURN), x, y, 0.01), IRON])),
      ...[-1, 1].flatMap((s): Part[] => [...[0, 1, 2].flatMap((row) => [-1, 0, 1].map((i): Part => [slab(0.27, 0.2, 0.16, s * 1.18 + i * 0.28 + (row % 2) * 0.04 - 0.02, 0.1 + row * 0.21, 0.02, 0.015), row + i === 1 ? ['#4a2018', 0.88, 0, 0, 1.4] : BRICK])), [slab(0.42, 0.34, 0.04, s * 1.18, 0.28, 0.105, 0.03), IRON], [plain(0.3, 0.22, 0.045, s * 1.18, 0.28, 0.108), ['#0d0807', 0.9, 0, 0, 0]]]),
      ...[-2, 2].flatMap((x) => small(x, IRON, ['#120d0b', 0.9, 0, 0, 1])),
    ],
    lights: () => [ring(0.6, 0.012, 0, 0.86, 0.08, glow('#ff8a2a', 2), 48), ...[-1, 1].flatMap((s): Part[] => [[plain(0.28, 0.2, 0.01, s * 1.18, 0.28, 0.133), glow('#ff6a14', 1.6)], ...bulbs([[s * 1.18 - 0.2, 0.6], [s * 1.18, 0.6], [s * 1.18 + 0.2, 0.6]], '#ffb040', 0.11)])],
    wheel: () => [disc(0.32, 0.05, 0, 0, 0, COPPER, 32), ring(0.36, 0.04, 0, 0, 0, IRON), ...teeth(0.4, 14, 0.07, IRON), disc(0.09, 0.12, 0, 0, 0, STEEL, 16), ...spread(5, () => [disc(0.055, 0.06, 0, 0.2, 0, ['#120d0b', 0.9, 0, 0, 0.4], 14)])],
    bits: [() => heap(5, [ROCK, ['#241e1c', 0.85, 0, 0, 1.8]], 12, 0.24, 0.09), () => [...put(-0.08, 0, 0, move([pipe([0, 0, 0], [0, 0.8, 0], 0.018, IRON), [slab(0.2, 0.12, 0.1, 0, 0.8, 0, 0.02), STEEL]], new Matrix4().makeRotationZ(0.1))), ...put(0.1, 0, 0.02, [pipe([0, 0, 0], [-0.03, 0.95, 0], 0.014, IRON)])], () => bottles('#6b3a22', COPPER), () => [0, 1, 2].map((i): Part => [slab(0.32, 0.07, 0.13, (i % 2) * 0.04, 0.035 + i * 0.075, 0, 0.012), ['#6f5a48', 0.4, 0.85, 0, 0.6]])],
    loose: [() => shards(12, [ROCK, ['#241e1c', 0.85, 0, 0, 1.8]], 16), () => spanner(['#5a5552', 0.4, 0.9, 0, 0.7]), () => shards(13, [COPPER, IRON], 8), () => loop(IRON, 0.13)],
    foot: () => footing(IRON, COPPER, 6),
    stock: [() => [[slab(0.5, 0.26, 0.4, 0, 0.13, 0, 0.04), ROCK], [slab(0.26, 0.2, 0.2, 0, 0.36, 0, 0.03), IRON], [slab(0.66, 0.14, 0.26, 0, 0.52, 0, 0.03), ['#4a4643', 0.38, 0.9, 0, 0.6]], [at(new CylinderGeometry(0.01, 0.075, 0.24, 14).rotateZ(TURN), -0.44, 0.53, 0), ['#4a4643', 0.38, 0.9, 0, 0.6]]], () => box(IRON, COPPER), () => heap(18, [ROCK, ['#241e1c', 0.85, 0, 0, 1.8]], 16, 0.36, 0.15).map(([g, s], i): Part => [g.translate(0, 0, ((i % 5) - 2) * 0.11), s]), () => [...put(-0.2, 0, 0, drum(0.2, 0.52, COPPER, IRON)), ...put(0.24, 0, 0.1, drum(0.2, 0.52, ['#4a4643', 0.45, 0.7, 0, 0.9], IRON))]],
  },
  // What runs the lights of the club: a sound system that lost its power.
  neon: {
    wire: (long) => [flat(0.17, 0.01, long, ['#1b1922', 0.8, 0, 0, 0.6]), flat(0.09, 0.018, long, ['#25222e', 0.7, 0, 0, 0.4]), ...clamps(long, ['#4a4656', 0.6, 0.3, 0, 0.4], 0.17, 0.02)],
    core: (long) => [[plain(long - 0.7, 0.024, 0.038, long / 2, 0.012, 0), glow('#f0208c', 2.8)]],
    feed: ['#0f0e13', 0.6, 0, 0, 0.3],
    body: () => [
      ...housing(CHROME, BLACK, 0.56), [slab(1.5, 0.26, 0.18, 0, 0.13, 0.03, 0.02), BLACK], ...Array.from({ length: 7 }, (_, i): Part => [plain(0.03, 0.12, 0.01, -0.42 + i * 0.14, 0.14, 0.125), GUNMETAL]), ...Array.from({ length: 7 }, (_, i): Part => [slab(0.07, 0.03, 0.02, -0.42 + i * 0.14, 0.1 + ((i * 3) % 5) * 0.02, 0.135, 0.005), CHROME]),
      ...[-1, 1].flatMap((s): Part[] => [[slab(0.78, 0.92, 0.16, s * 1.17, 0.46, 0.02, 0.02), ['#1d1a26', 0.75, 0.05, 0, 0.9]], ...[[0.26, 0.2], [0.68, 0.14]].flatMap(([y, r]): Part[] => [ring(r!, 0.018, s * 1.17, y!, 0.105, CHROME, 28), disc(r! * 0.92, 0.02, s * 1.17, y!, 0.1, RUBBER, 28), [ball(r! * 0.35, s * 1.17, y!, 0.11, [1, 1, 0.4], 14), GUNMETAL]])]),
      ...[-2, 2].flatMap((x) => small(x, CHROME, BLACK)),
    ],
    lights: () => [ring(0.61, 0.014, 0, 0.86, 0.05, glow('#f0208c', 3), 48), ...[-1, 1].flatMap((s): Part[] => [ring(0.225, 0.008, s * 1.17, 0.26, 0.11, glow('#129ad8', 2.4), 30), ring(0.165, 0.008, s * 1.17, 0.68, 0.11, glow('#f0208c', 2.4), 28)]), ...Array.from({ length: 9 }, (_, i): Part => [plain(0.08, 0.02, 0.01, -0.44 + i * 0.11, 0.23, 0.125), glow(['#129ad8', '#a07bff', '#f0208c'][i % 3]!, 2.4)])],
    wheel: () => [disc(0.46, 0.03, 0, 0, 0, ['#0c0b10', 0.3, 0.2, 0, 0], 40), ...[0.42, 0.36, 0.3, 0.24].map((r): Part => ring(r, 0.005, 0, 0, 0.016, ['#2b2834', 0.3, 0.3, 0, 0], 40)), disc(0.17, 0.036, 0, 0, 0, ['#8a2a62', 0.5, 0, 0, 0.3], 28), [plain(0.1, 0.035, 0.04, 0.09, 0, 0), ['#e0d8c8', 0.6, 0, 0, 0.2]], [plain(0.02, 0.24, 0.034, 0, 0.32, 0), ['#4a4658', 0.25, 0.4, 0, 0]], disc(0.02, 0.07, 0, 0, 0, CHROME, 10)],
    bits: [() => [[slab(0.4, 0.3, 0.17, 0, 0.15, 0, 0.02), ['#1d1a26', 0.75, 0.05, 0, 0.9]], ring(0.1, 0.012, 0, 0.15, 0.09, CHROME, 22), disc(0.095, 0.02, 0, 0.15, 0.082, RUBBER, 22)], () => put(0, 0, 0, coil(0.17, RUBBER)).map(([g, s]): Part => [g.rotateX(TURN - 0.12).translate(0, 0.19, 0), s]), () => toolbox(['#3a2f58', 0.5, 0.4, 0, 0.7]), () => [0, 1, 2, 3].map((i): Part => [slab(0.3, 0.3, 0.02, i * 0.012 - 0.02, 0.15, -0.05 + i * 0.03, 0.004), [['#8a2a62', 0.6, 0, 0, 0.3], ['#23708a', 0.6, 0, 0, 0.3], ['#8a7a2a', 0.6, 0, 0, 0.3], ['#39334a', 0.6, 0, 0, 0.3]][i] as Stuff])],
    loose: [() => papers('#8a7f95', '#8a2a62'), () => loop(['#0f0e13', 0.5, 0, 0, 0.3], 0.19), () => shards(14, [['#8a2a62', 0.5, 0, 0, 0], ['#23708a', 0.5, 0, 0, 0], ['#8a7a2a', 0.5, 0, 0, 0]], 16), () => loop(['#33283f', 0.5, 0, 0, 0.3], 0.14)],
    foot: () => footing(BLACK, CHROME, 28),
    stock: [() => box(['#1d1a26', 0.75, 0.05, 0, 0.9], GUNMETAL), () => [...box(BLACK, CHROME, 0.62, 0.72, 0.5), ring(0.22, 0.02, 0, 0.34, 0.27, CHROME, 26), disc(0.2, 0.02, 0, 0.34, 0.26, RUBBER, 26)], () => reel(0.34, 0.34, GUNMETAL, RUBBER), () => [...put(-0.12, 0, 0, box(['#4a3a2a', 0.8, 0, 0, 1], ['#33281e', 0.8, 0, 0, 1], 0.5, 0.36, 0.44)), ...put(0.24, 0, 0.2, box(LEATHER, GUNMETAL, 0.3, 0.26, 0.3))]],
  },
  // The disc of the sun in its boat, with writing that starts to glow, and bronze that raises the slabs.
  tomb: {
    wire: (long) => [flat(0.17, 0.01, long, SANDSTONE), flat(0.07, 0.016, long, ['#2c2014', 0.9, 0, 0, 0.6]), ...clamps(long, BRASS, 0.13, 0.02, 0.8)],
    core: (long) => [[plain(long - 0.7, 0.02, 0.054, long / 2, 0.01, 0), glow('#f0a030', 2.8)]],
    feed: ['#4a3822', 0.92, 0, 0, 1.2],
    body: () => [
      ...housing(BRASS, ['#2a1e13', 0.9, 0, 0, 1], 0.57), [slab(1.7, 0.22, 0.2, 0, 0.11, 0.02, 0.04), DARK_SAND], [slab(1.5, 0.12, 0.18, 0, 0.27, 0.02, 0.03), SANDSTONE],
      // Two pillars, a beam with a cornice, and steps either side.
      ...[-0.72, 0.72].flatMap((x): Part[] => [[taper(V(x, 0.2, 0.03), V(x, 1.2, 0.03), 0.095, 0.08, 18), SANDSTONE], [taper(V(x, 1.14, 0.03), V(x, 1.28, 0.03), 0.08, 0.125, 18), ['#2b5a6c', 0.7, 0, 0, 1]], ...[1.02, 1.08].map((y): Part => [at(new TorusGeometry(0.084, 0.012, 6, 20).rotateX(TURN), x, y, 0.03), BRASS])]),
      ...[-1, 1].flatMap((s): Part[] => [[slab(0.78, 0.5, 0.17, s * 1.24, 0.25, 0.02, 0.04), SANDSTONE], [slab(0.86, 0.09, 0.2, s * 1.24, 0.53, 0.03, 0.03), DARK_SAND], ...[-0.26, 0, 0.26].map((x): Part => [slab(0.17, 0.3, 0.03, s * 1.24 + x, 0.25, 0.105, 0.01), x ? ['#7f3b22', 0.85, 0, 0, 1] : ['#2b5a6c', 0.8, 0, 0, 1]]), ...put(s * 1.24, 0.57, 0.06, jar(0.4), 0, 1).map(([g, st]): Part => [g, st])]),
      ...[-2, 2].flatMap((x) => small(x, BRASS, ['#2a1e13', 0.9, 0, 0, 1])),
    ],
    lights: () => [ring(0.49, 0.014, 0, 0.86, 0.03, glow('#f0a030', 2), 48), ...[-1, 1].flatMap((s): Part[] => [...[-0.26, 0, 0.26].flatMap((x, i): Part[] => [[plain(0.018, 0.17, 0.01, s * 1.24 + x, 0.25, 0.123), glow('#f0a030', 2)], [plain(0.09, 0.018, 0.01, s * 1.24 + x, 0.2 + i * 0.05, 0.123), glow('#f0a030', 2)]]), ...[0.5, 0.72, 0.94].map((y): Part => [plain(0.05, 0.07, 0.01, s * 0.72, y, 0.12), glow('#f0a030', 1.8)])])],
    wheel: () => [disc(0.3, 0.06, 0, 0, 0, ['#a8702c', 0.34, 0.9, 0, 0.5], 36), ring(0.3, 0.026, 0, 0, 0.02, BRASS), [ball(0.12, 0, 0, 0.025, [1, 1, 0.4], 18), ['#9a3a22', 0.4, 0.2, 0, 0.5]], ...spread(12, () => [[taper(V(0, 0.3, 0), V(0, 0.46, 0), 0.016, 0.012, 7), BRASS], [ball(0.028, 0, 0.47, 0.005, [1, 0.7, 0.6], 9), BRASS]])],
    bits: [
      () => put(-0.02, 0, 0, jar(0.66)).map(([g, s]): Part => [g.scale(1, 1, 0.55), s]), () => heap(6, [SANDSTONE, DARK_SAND], 8, 0.22, 0.1), () => [-0.13, 0.08].flatMap((x, i) => put(x, 0, 0, jar(0.44 - i * 0.1), 0, 1).map(([g, s]): Part => [g.scale(1, 1, 0.8), s])),
      // A small cat of black stone.
      () => [[slab(0.26, 0.07, 0.17, 0, 0.035, 0, 0.012), SANDSTONE], [ball(0.075, -0.02, 0.16, 0, [1, 1.35, 0.85], 14), CAT], [ball(0.05, 0.035, 0.23, 0, [1, 1.5, 0.9], 12), CAT], [ball(0.05, 0.05, 0.33, 0, [1.05, 0.95, 0.95], 12), CAT], [ball(0.024, 0.095, 0.32, 0, [1.2, 0.8, 1], 8), CAT], ...[-1, 1].flatMap((s): Part[] => [[taper(V(0.04, 0.35, s * 0.03), V(0.035, 0.42, s * 0.038), 0.02, 0.002, 6), CAT], [taper(V(0.06, 0.24, s * 0.03), V(0.08, 0.075, s * 0.03), 0.018, 0.016, 7), CAT]]), [at(new TorusGeometry(0.046, 0.009, 5, 16).rotateX(TURN), 0.04, 0.275, 0), BRASS]],
    ],
    loose: [() => shards(9, [SANDSTONE, DARK_SAND], 14), () => shards(10, [CLAY], 9), () => papers('#a8915e', '#4a2c1c'), () => loop(ROPE, 0.18)],
    foot: () => footing(DARK_SAND, BRASS, 8),
    stock: [() => jar(1.15), () => box(SANDSTONE, ['#8a6430', 0.45, 0.6, 0, 0.8], 0.74, 0.44, 0.62), () => heap(14, [SANDSTONE, DARK_SAND], 13, 0.36, 0.17).map(([g, s], i): Part => [g.translate(0, 0, ((i % 5) - 2) * 0.12), s]), () => [...put(-0.2, 0, 0, jar(0.86)), ...put(0.24, 0, 0.1, jar(0.62))]],
  },
};

/** Where the wheels are, from the middle of the machine: how far along, how high and how large, and how fast each turns. */
export const WHEELS = [{ x: 0, y: 0.86, size: 1, way: 1 }, { x: -2, y: 0.5, size: 0.5, way: -2.1 }, { x: 2, y: 0.5, size: 0.5, way: -2.1 }] as const;
/** The middle of the machine. Whole tiles, so that it stands between two lamps of the wall. */
export const middleOf = (w: number) => 2 * Math.round(w / 4);

/** The stretch of a side beyond the last door, where nothing stands between the room and the landing outside. */
const beyond = (gaps: number[], h: number): [number, number] | null => {
  const from = Math.max(0.4, ...gaps.map((g) => g + 1.75));
  return h + 0.1 - from >= 1.3 ? [Math.max(from, h - 3.4), h + 0.1] : null;
};
/** A landing against the side of the room, with things on it. */
function landing(works: Works, x: number, side: number, [from, to]: [number, number], lip: Stuff, posts: Stuff, roll: Roll): Part[] {
  const [wide, long] = [1.3, to - from];
  const middle = x + (side * wide) / 2;
  const parts: Part[] = [[slab(wide, 0.12, long, middle, -0.08, (from + to) / 2, 0.02), posts], [slab(0.12, 0.2, long + 0.1, x + side * wide, -0.02, (from + to) / 2, 0.03), lip], ...[from, to].map((z): Part => [slab(wide, 0.2, 0.12, middle, -0.02, z, 0.03), lip])];
  for (const z of [from + 0.2, to - 0.2]) parts.push([taper(V(middle, -0.1, z), V(x, -0.75, z), 0.05, 0.05, 8), posts]);
  const many = Math.max(1, Math.floor(long / 1.02));
  const first = roll(works.stock.length);
  for (let i = 0; i < many; i++) parts.push(...put(middle + (roll(20) - 10) / 100, -0.02, from + ((i + 0.5) * long) / many, works.stock[(first + i) % works.stock.length]!(), (roll(100) - 50) / 160 + (side > 0 ? 0 : 0.2)));
  return parts;
}

/** Turns something made along x so that it goes from one tile to another. */
const along = (parts: Part[], a: Vec, b: Vec): Part[] => move(parts, new Matrix4().makeRotationY(-Math.atan2(b.y - a.y, b.x - a.x)).setPosition(a.x + 0.5, 0, a.y + 0.5));

/** Everything about the machine that stays still, for one model with the room's walls. */
export function furnish(world: WorldId, job: Job, { w, h, doors, entry }: Plan, lip: Stuff, posts: Stuff, seed: number): Part[] {
  const works = WORKS[world];
  const roll = dice(seed + 17);
  const middle = middleOf(w);
  const parts = put(middle, 0, 0, works.body());
  // Along the back wall, wherever the machine is not.
  const free = [0.45, 1.25, 2.1, 3.0].filter((x) => x < middle - 2.5).concat([0.6, 1.4, 2.3, 3.1].map((x) => w - x).filter((x) => x > middle + 2.5));
  const first = roll(works.bits.length);
  free.forEach((x, i) => roll(6) && parts.push(...put(x + (roll(24) - 12) / 100, 0, 0.09, works.bits[(first + i) % works.bits.length]!())));
  const [left, right] = [beyond(entry === null ? [] : [entry], h), beyond(doors, h)];
  if (left) parts.push(...landing(works, -0.4, -1, left, lip, posts, roll));
  if (right) parts.push(...landing(works, w + 0.42, 1, right, lip, posts, roll));
  for (const [a, b] of links(job.lamps)) parts.push(...along(works.wire(2), a, b));
  for (const l of job.lamps) parts.push(...put(l.x + 0.5, 0, l.y + 0.5, works.foot()));
  // What somebody left lying about, clear of everything that belongs to the puzzle.
  const busy = new Set([...job.busy, ...links(job.lamps).map(([a, b]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }))].map((t) => `${t.x},${t.y}`));
  const inner = job.kind === 'lamps' || job.kind === 'crates';
  const open = Array.from({ length: w * h }, (_, i) => ({ x: i % w, y: Math.floor(i / w) })).filter((t) => !busy.has(`${t.x},${t.y}`) && (inner || t.x < 2 || t.x > w - 3 || t.y < 1 || t.y > h - 2));
  for (let i = 0; i < (inner ? 8 : 6) && open.length; i++) {
    const [t] = open.splice(roll(open.length), 1);
    for (let n = open.length - 1; n >= 0; n--) if (Math.abs(open[n]!.x - t!.x) + Math.abs(open[n]!.y - t!.y) < 3) open.splice(n, 1);
    parts.push(...put(t!.x + 0.35 + roll(30) / 100, 0, t!.y + 0.35 + roll(30) / 100, works.loose[i % works.loose.length]!(), roll(628) / 100));
  }
  const fed = job.kind === 'lamps' ? feeds(job.lamps, middle) : [];
  for (const l of fed) parts.push([plain(0.045, 0.014, l.y + 0.5, l.x + 0.5, 0.007, (l.y + 0.5) / 2), works.feed]);
  return parts;
}
/** What lights up once it runs. */
export function shining(world: WorldId, job: Job, { w }: Plan): BufferGeometry {
  const works = WORKS[world];
  return forge([...put(middleOf(w), 0, 0, works.lights()), ...links(job.lamps).flatMap(([a, b]) => along(works.core(2), a, b))]);
}
/** The whole machine as it looks while it runs, by itself. */
export const machineOf = (world: WorldId): BufferGeometry => kept(`${world} machine`, () => {
  const { body, lights, wheel } = WORKS[world];
  return [...body(), ...lights(), ...WHEELS.flatMap(({ x, y, size }) => move(wheel(), new Matrix4().makeTranslation(x, y, 0.06).multiply(new Matrix4().makeScale(size, size, size))))];
});
/** Whatever else lies about in the puzzle rooms: small things along the walls, flat ones on the floor, and larger ones outside. */
export const litterOf = (world: WorldId): { small: BufferGeometry[]; large: BufferGeometry[] } => {
  const { bits, loose, stock } = WORKS[world];
  const all = (what: string, made: (() => Part[])[]) => made.map((make, i) => kept(`${world} ${what} ${i}`, make));
  return { small: [...all('bit', bits), ...all('loose', loose)], large: all('stock', stock) };
};
export const wheelOf = (world: WorldId): BufferGeometry => kept(`${world} wheel`, WORKS[world].wheel);
