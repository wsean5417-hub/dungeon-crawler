/** People made of clay: faces, hands, clothes. They stand 1.5 tiles tall with their hips at .68 and their head at 1.34, as `person` in `pose.ts` expects. */
import { Matrix4, TorusGeometry, Vector3 } from 'three';
import { both, type Bump, loft, lump, near, paint, range, type Ring, sheet, slab, step, tube } from './clay';
import { ball, glow, LEATHER, move, type Part, STEEL, type Stuff, V } from './real';

export const HEAD = V(0.03, 1.335, 0);
export interface Face {
  skin: string;
  hair?: string;
  /** Width of the jaw, size of the nose, how thin the cheeks are, how angry. All about 1. */
  jaw?: number;
  nose?: number;
  gaunt?: number;
  angry?: number;
  /** A colour, for eyes that shine. */
  eyes?: string;
  lids?: string;
  stubble?: number;
  moustache?: 'waxed' | 'walrus' | 'thin';
  /** How far down the beard hangs. */
  beard?: number;
  wild?: number;
  /** Teeth showing. */
  snarl?: boolean;
}
export function head({ skin, hair = '#2a1d14', jaw = 1, nose = 1, gaunt = 0, angry = 1, eyes, lids, stubble = 0, moustache, beard = 0, wild = 1, snarl }: Face): Part[] {
  const hide: Stuff = [skin, 0.62, 0, 0, 0.9];
  const locks: Stuff = [hair, 0.8, 0, 0, 1.4];
  const bumps: Bump[] = [
    [0.108, 0.036, 0, 0.03, 0.007],
    ...[1, -1].flatMap((s): Bump[] => [
      [0.105, 0.04, 0.036 * s, 0.03, 0.013],
      [0.112, 0.008, 0.04 * s, 0.023, -0.022],
      [0.095, -0.026, 0.066 * s, 0.032, 0.012],
      [0.075, -0.068, 0.07 * s, 0.035, 0.004 - gaunt * 0.02],
      [0.108, -0.042, 0.019 * s, 0.013, 0.013 * nose],
      [0, -0.085, 0.075 * s, 0.045, 0.012 * jaw],
      [0.01, 0.05, 0.1 * s, 0.05, -0.006],
    ]),
    [0.115, 0.012, 0, 0.016, 0.016 * nose, V(1, 0, 0)],
    [0.118, -0.012, 0, 0.018, 0.024 * nose, V(1, 0, 0)],
    [0.118, -0.034, 0, 0.018, 0.038 * nose, V(1, -0.15, 0)],
    [0.11, -0.071, 0, 0.022, 0.011],
    [0.108, -0.082, 0, 0.012, -0.012],
    [0.104, -0.093, 0, 0.02, 0.011],
    [0.09, -0.128, 0, 0.036, 0.02 * jaw],
  ];
  const skull = lump([0.122, 0.15, 0.104], bumps, {
    around: 36, up: 30, front: 1.35,
    before: (p) => {
      if (p.y < 0) p.z *= 1 + p.y * (0.42 - 0.2 * jaw);
      if (p.y < -0.15 && p.x < 0) p.x *= 1 + (p.y + 0.15) * 0.45;
      if (p.y > 0) p.z *= 1 - p.y * 0.08;
    },
  });
  paint(skull, skin,
    ['#8a3524', (p) => 0.4 * Math.max(near(0.14, -0.035, 0, 0.045)(p), near(0.09, -0.04, 0.07, 0.05)(p), near(0.09, -0.04, -0.07, 0.05)(p))],
    ['#6d2a22', (p) => (p.x > 0.09 && p.y < -0.06 && p.y > -0.105 ? 1.1 * (1 - Math.abs(p.z) / 0.05) : 0)],
    [lids ?? '#3a1c16', (p) => 0.75 * Math.max(near(0.105, 0.008, 0.04, 0.036)(p), near(0.105, 0.008, -0.04, 0.036)(p))],
    [hair, (p) => stubble * 0.62 * step(-0.03, -0.075, p.y) * step(0, 0.05, p.x) * (Math.abs(p.z) < 0.03 && p.y > -0.1 && p.y < -0.06 ? 0.3 : 1)],
  );
  const parts: Part[] = [[skull, hide]];
  parts.push(...both((s) => {
    const own: Part[] = [
      [ball(0.0185, 0.097, 0.01, 0.04 * s, [1, 1, 1], 14), eyes ? glow(eyes, 5) : ['#d8cfc0', 0.12, 0, 0, 0]],
      // A heavy upper lid, tilted by the mood.
      [ball(0.0215, 0.094, 0.0165 - 0.002 * angry, 0.041 * s, [1, 0.62, 1.12], 12), [lids ?? skin, 0.6, 0, 0, 0.6]],
      [loft([[0.128, 0.034 - 0.008 * angry, 0.012 * s, 0.006, 0.006], [0.125, 0.046, 0.04 * s, 0.011, 0.01], [0.092, 0.044 + 0.004 * angry, 0.077 * s, 0.004]], { sides: 7 }), locks],
      // Ears.
      [loft([[0, 0.035, 0.1 * s, 0.006, 0.012], [-0.008, 0.02, 0.112 * s, 0.01, 0.024], [0, -0.015, 0.107 * s, 0.009, 0.016], [0.008, -0.04, 0.098 * s, 0.006, 0.009]], { sides: 9 }), hide],
    ];
    if (!eyes) own.push([ball(0.0095, 0.1105, 0.008, 0.0385 * s, [0.7, 1, 1], 10), ['#120c0a', 0.05, 0, 0, 0]]);
    if (moustache === 'waxed') own.push([loft([[0.143, -0.058, 0.002 * s, 0.007, 0.009], [0.137, -0.064, 0.026 * s, 0.013, 0.011], [0.116, -0.07, 0.058 * s, 0.009], [0.108, -0.058, 0.086 * s, 0.005], [0.112, -0.034, 0.1 * s, 0.0015]], { sides: 9, fine: 4 }), locks]);
    if (moustache === 'walrus') own.push([loft([[0.143, -0.052, 0.001 * s, 0.01, 0.012], [0.138, -0.066, 0.026 * s, 0.02, 0.019], [0.115, -0.088, 0.054 * s, 0.017, 0.015], [0.1, -0.12, 0.066 * s, 0.005]], { sides: 10, fine: 4, shape: (a) => 1 + 0.09 * Math.sin(a * 5) }), locks]);
    if (moustache === 'thin') own.push([loft([[0.141, -0.06, 0.003 * s, 0.003], [0.13, -0.066, 0.03 * s, 0.005], [0.114, -0.082, 0.048 * s, 0.002]], { sides: 6 }), locks]);
    return own;
  }));
  if (beard) {
    const drop = -0.13 - beard;
    parts.push([loft([[0.045, -0.02, 0, 0.1, 0.03], [0.06, -0.07, 0, 0.101, 0.05], [0.066, -0.115, 0, 0.09, 0.062], [0.075, (drop - 0.115) / 2, 0, 0.07 * wild, 0.05], [0.09, drop, 0, 0.018, 0.014]],
      { sides: 26, fine: 3, shape: (a, t) => 1 + (0.03 + 0.09 * t) * Math.sin(a * 9 + t * 5) * wild + 0.05 * Math.sin(a * 4 + 1) }), locks]);
  }
  if (snarl) parts.push(...range(5).map((i): Part => [slab(0.008, 0.011, 0.01, 0.119 - Math.abs(i - 2) * 0.003, -0.081, (i - 2) * 0.011, 0.003), ['#c9bb94', 0.35, 0, 0, 0.2]]));
  return move(parts, new Matrix4().setPosition(HEAD));
}
/** Hair over the back and top of the skull. */
export const mop = (color: string, long = 0, rough = 1): Part => [loft([[0.012, 1.505, 0, 0.012], [-0.002, 1.488, 0, 0.066, 0.075], [-0.01, 1.43, 0, 0.106, 0.112], [-0.032, 1.36, 0, 0.113, 0.1], [-0.052, 1.29, 0, 0.1, 0.082], [-0.06, 1.24 - long, 0, 0.085 + long * 0.12, 0.05]],
  { sides: 30, shape: (a, t) => 1 + rough * 0.035 * Math.sin(a * 11 + t * 6) }), [color, 0.75, 0, 0, 1.4]];

/** A closed hand round a bar through `grip`, which runs along `way`. The arm comes from `elbow`. */
export function fist(grip: Vector3, way: Vector3, elbow: Vector3, stuff: Stuff, size = 1): Part[] {
  const x = way.clone().normalize();
  const y = grip.clone().sub(elbow);
  y.addScaledVector(x, -y.dot(x)).normalize();
  const how = new Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(grip).multiply(new Matrix4().makeScale(size, size, size));
  return move([
    [slab(0.09, 0.05, 0.062, 0, -0.026, 0.004, 0.02), stuff],
    ...range(4).map((i): Part => [new TorusGeometry(0.03, 0.0135, 5, 9, 4.6).rotateY(Math.PI / 2).rotateX(i * 0.06 - 0.3).translate(-0.034 + i * 0.0225, 0, 0), stuff]),
    [tube([V(0.045, -0.03, 0.022), V(0.05, 0.002, 0.038), V(0.036, 0.026, 0.034)], 0.016, 0.012, 7), stuff],
  ], how);
}
/** An open hand. The palm faces `palm`. */
export function hand(wrist: Vector3, way: Vector3, palm: Vector3, stuff: Stuff, { size = 1, claw = 0, curl = 0.35, nails }: { size?: number; claw?: number; curl?: number; nails?: Stuff } = {}): Part[] {
  const x = way.clone().normalize();
  const z = palm.clone().addScaledVector(x, -palm.dot(x)).normalize();
  const how = new Matrix4().makeBasis(x, z.clone().cross(x), z).setPosition(wrist).multiply(new Matrix4().makeScale(size, size, size));
  const parts: Part[] = [[loft([[-0.01, 0, 0, 0.024, 0.02], [0.03, 0, 0, 0.019, 0.04], [0.075, 0, 0, 0.017, 0.044]], { sides: 12 }), stuff]];
  for (const [y0, spread, long] of [[-0.032, -0.35, 0.8], [-0.011, -0.1, 1], [0.011, 0.12, 1.05], [0.032, 0.35, 0.9]] as const) {
    const dir = V(Math.cos(spread), Math.sin(spread), 0);
    const base = V(0.078, y0, 0);
    const mid = base.clone().addScaledVector(dir, 0.045 * long).add(V(0, 0, 0.045 * curl * 0.5));
    const tip = mid.clone().addScaledVector(dir, 0.042 * long * (1 - curl * 0.5)).add(V(0, 0, 0.05 * curl));
    parts.push([tube([base, mid, tip], 0.0145, 0.01, 7), stuff]);
    if (claw) parts.push([tube([tip, tip.clone().addScaledVector(dir, claw * 0.6).add(V(0, 0, claw * 0.35)), tip.clone().addScaledVector(dir, claw * 0.8).add(V(0, 0, claw))], 0.011, 0.001, 6), nails ?? stuff]);
  }
  parts.push([tube([V(0.02, 0.035, 0.005), V(0.05, 0.062, 0.02), V(0.082, 0.066, 0.035)], 0.017, 0.011, 7), stuff]);
  return move(parts, how);
}

/** An arm in a sleeve that creases at the elbow. `bare` is how much of it, from the hand up, has no sleeve. */
export function sleeve(from: Vector3, elbow: Vector3, wrist: Vector3, stuff: Stuff, { size = 1, bare = 0, skin }: { size?: number; bare?: number; skin?: Stuff } = {}): Part[] {
  const s = elbow.z < 0 ? -1 : 1;
  const inner = from.clone().add(V(0, 0.012, -0.05 * s));
  const line: [Vector3, number][] = [[inner, 0.05], [from.clone().add(V(0, 0, 0.012 * s)), 0.07], [from.clone().lerp(elbow, 0.45).add(V(0.006, 0, 0.004 * s)), 0.06], [elbow, 0.047], [elbow.clone().lerp(wrist, 0.3), 0.05], [wrist, 0.032]];
  const rings = (grow: number, upTo: number) => line.slice(0, upTo).map(([p, r]): Ring => [p.x, p.y, p.z, r * size * grow]);
  const folds = (a: number, t: number) => 1 + 0.045 * Math.sin(t * 40 + Math.sin(a) * 2);
  if (!bare) return [[loft(rings(1, 6), { sides: 14, fine: 4, shape: folds }), stuff]];
  const cut = bare > 0.6 ? 3 : 4;
  return [[loft(rings(0.93, 6), { sides: 12 }), skin!], [loft(rings(1.09, cut), { sides: 14, fine: 4, ends: 'flat', shape: folds }), stuff]];
}

export interface Outfit {
  trousers: Stuff;
  boots: Stuff;
  shirt: Stuff;
  /** How stout and how broad. 1 is ordinary. */
  belly?: number;
  chest?: number;
  legs?: number;
  /** Top of the boots, from the floor. */
  shaft?: number;
  belt?: Stuff | null;
  buckle?: Stuff;
  baggy?: number;
}
/** Everything but arms and head. */
export function figure({ trousers, boots, shirt, belly = 1, chest = 1, legs = 1, shaft = 0.27, belt = LEATHER, buckle = STEEL, baggy = 1 }: Outfit): Part[] {
  const crease = (a: number, t: number) => 1 + baggy * (0.035 * Math.sin(t * 34 + Math.sin(a * 2) * 1.6) + 0.02 * Math.sin(a * 5));
  return [
    ...both((s): Part[] => {
      const z = (n: number) => n * s;
      const r = legs * (0.85 + baggy * 0.15);
      return [
        [loft([[-0.01, 0.72, z(0.07), 0.09 * r, 0.098 * r], [0.01, 0.6, z(0.098), 0.088 * r, 0.092 * r], [0.045, 0.41, z(0.112), 0.062 * r, 0.068 * r], [0.012, 0.28, z(0.12), 0.06 * r, 0.068 * r], [-0.012, 0.12, z(0.125), 0.045 * r]], { sides: 14, fine: 4, shape: crease }), trousers],
        [loft([[-0.012, 0.05, z(0.13), 0.05, 0.055], [-0.01, 0.13, z(0.128), 0.052, 0.058], [0.008, shaft * 0.75, z(0.122), 0.064 * legs, 0.07 * legs], [0.012, shaft, z(0.12), 0.07 * legs, 0.078 * legs]], { sides: 16, ends: 'flat', shape: (a, t) => 1 + 0.03 * Math.sin(t * 24 + Math.sin(a)) }), boots],
        [loft([[-0.062, 0.045, z(0.13), 0.04, 0.036], [0, 0.058, z(0.132), 0.05, 0.05], [0.07, 0.05, z(0.142), 0.056, 0.042], [0.135, 0.038, z(0.15), 0.046, 0.03], [0.168, 0.034, z(0.152), 0.026, 0.022]], { sides: 14 }), boots],
        [slab(0.27, 0.022, 0.11, 0.052, 0.012, z(0.14), 0.01), ['#0f0d0c', 0.9, 0, 0, 0.5]],
        [slab(0.07, 0.035, 0.09, -0.055, 0.022, z(0.13), 0.01), ['#0f0d0c', 0.9, 0, 0, 0.5]],
      ];
    }),
    [loft([[-0.01, 0.66, 0, 0.13 * legs, 0.09], [0, 0.72, 0, 0.142 * Math.max(legs, belly * 0.95), 0.102 * belly], [0.012 * belly, 0.82, 0, 0.135 * belly, 0.1 * belly], [0.005, 0.95, 0, 0.158 * chest * (0.6 + 0.4 * belly), 0.108 * chest], [-0.008, 1.06, 0, 0.18 * chest, 0.108 * chest], [-0.012, 1.13, 0, 0.13 * chest, 0.078], [0, 1.175, 0, 0.06, 0.058]],
      { sides: 24, fine: 3, shape: (a, t) => 1 + 0.018 * baggy * Math.sin(a * 6 + t * 22) + 0.02 * Math.cos(2 * a) }), shirt],
    ...(belt ? girdle(0.725, 0.147 * Math.max(legs, belly * 0.95), 0.108 * belly, belt, buckle) : []),
  ];
}
/** A belt round the hips or anywhere else. */
export const girdle = (y: number, wide: number, deep: number, stuff: Stuff, buckle: Stuff | null, tall = 0.05, x = 0): Part[] => [
  [loft([[x, y - tall / 2, 0, wide, deep], [x, y + tall / 2, 0, wide, deep]], { sides: 28, fine: 1, ends: 'flat' }), stuff],
  ...(buckle ? [
    [slab(0.02, tall * 1.25, tall * 1.5, x + deep + 0.004, y, 0, 0.008), buckle],
    [slab(0.022, tall * 0.7, tall * 0.9, x + deep + 0.005, y, 0, 0.006), stuff],
  ] as Part[] : []),
];
export const neck = (skin: string, thick = 1): Part => [loft([[-0.012, 1.1, 0, 0.066 * thick, 0.06 * thick], [0, 1.17, 0, 0.054 * thick, 0.054 * thick], [0.012, 1.26, 0, 0.056 * thick, 0.058 * thick]], { sides: 14 }), [skin, 0.62, 0, 0, 0.9]];

/** The skirts of a coat: down from the waist, open at the front and slit at the back so the legs can swing. */
export function skirts(from: number, to: number, stuff: Stuff, { wide = 0.15, deep = 0.11, flare = 1.45, gap = 0.5, ragged = 0, folds = 1 }: { wide?: number; deep?: number; flare?: number; gap?: number; ragged?: number; folds?: number } = {}): Part[] {
  return both((s): Part[] => [[
    clothPanel((u, v) => {
      // From the front edge round to the slit at the back.
      const a = gap + (Math.PI - gap - 0.05) * u;
      const grow = 1 + (flare - 1) * v;
      const wave = 1 + folds * 0.05 * v * Math.sin(u * 15 + 0.6 * s);
      const hem = to + ragged * (0.5 + 0.5 * Math.sin(u * 23 + s * 2) * Math.cos(u * 41)) * (from - to);
      return V(Math.cos(a) * deep * grow * wave, from + (hem - from) * v, Math.sin(a) * wide * grow * wave * s);
    }, s), stuff]]);
}
const clothPanel = (f: (u: number, v: number) => Vector3, s: number) => sheet(s > 0 ? (u, v) => f(1 - u, v) : f, 14, 6, 0.012);

/** Bends everything above the hips forward. */
export const lean = (parts: Part[], angle: number, about = 0.75): Part[] => {
  const how = new Matrix4().makeTranslation(0, about, 0).multiply(new Matrix4().makeRotationZ(-angle)).multiply(new Matrix4().makeTranslation(0, -about, 0));
  return move(parts, how);
};
