/** Volcano forge: machines that were left running. */
import { Matrix4, type Vector3 } from 'three';
import { both, loft, loose, lump, paint, range, type Ring, sheet, slab, tube } from './clay';
import type { Foe } from './foes';
import { ball, blade, glow, GUNMETAL, held, limbs, type Part, plain, posed, RUBBER, STEEL, type Stuff, taper, V } from './real';

const BRASS: Stuff = ['#b0803a', 0.35, 0.95, 0, 0.4];
const COPPER: Stuff = ['#a5532c', 0.38, 0.9, 0, 0.5];
const IRON: Stuff = ['#4a4d50', 0.5, 0.85, 0, 0.8];
const FIRE = glow('#ff6a1a', 4);
const EMBER = glow('#ff4a10', 1.6);
const enamel = (color: string): Stuff => [color, 0.36, 0.3, 0, 0.45];

/** Anything turned on a lathe: heights and widths, standing at a spot. */
const turned = (x: number, y: number, z: number, line: [number, number][], stuff: Stuff, sides = 20): Part => [loft(line.map(([h, r]): Ring => [x, y + h, z, r]), { sides, fine: 1, ends: 'flat' }), stuff];
/** A ring of rivets round an upright drum. */
const rivets = (x: number, y: number, z: number, r: number, n: number, stuff: Stuff = STEEL): Part[] => range(n).map((i): Part => { const a = (i / n) * Math.PI * 2; return [ball(0.011, x + Math.cos(a) * r, y, z + Math.sin(a) * r, [1, 1, 1], 6), stuff]; });
/** A rod sliding in a sleeve. */
const piston = (a: Vector3, b: Vector3, r: number, move = false): Part[] => {
  const m = (s: Stuff) => (move ? loose(s) : s);
  return [[taper(a, a.clone().lerp(b, 0.6), r, r, 10), m(IRON)], [taper(a.clone().lerp(b, 0.52), a.clone().lerp(b, 0.62), r * 1.25, r * 1.25, 10), m(BRASS)], [taper(a.clone().lerp(b, 0.5), b, r * 0.55, r * 0.55, 8), m(STEEL)]];
};
/** A toothed wheel facing z. */
const cog = (x: number, y: number, z: number, r: number, stuff: Stuff, thick = 0.035): Part[] => [
  [blade(range(40).map((i): [number, number] => { const a = (i / 40) * Math.PI * 2; const far = i % 4 < 2 ? r : r * 0.82; return [Math.cos(a) * far, Math.sin(a) * far]; }), thick / 4, 0.006).translate(x, y, z), stuff],
  [ball(r * 0.3, x, y, z, [1, 1, (thick / r) * 2.2], 10), STEEL],
];
/** A bar with slanting warning stripes, facing x. */
const hazard = (x: number, y: number, z: number, w: number, h: number, d: number, color: string): Part[] => {
  const n = Math.round(d / 0.045);
  return [[plain(w, h, d, x, y, z), ['#14120f', 0.5, 0.1, 0, 0.4]], ...range(n).map((i): Part => [plain(w + 0.014, h + 0.01, (d / n) * 0.5, 0, 0, 0).applyMatrix4(new Matrix4().makeShear(0, 0, 0, 0.35, 0, 0)).translate(x, y, z + ((i + 0.5) / n - 0.5) * d), [color, 0.5, 0.1, 0, 0.6]])];
};
/** A dial facing `out`. */
const gauge = (at: Vector3, out: Vector3, r: number): Part[] => {
  const o = out.clone().normalize();
  const p = (k: number) => at.clone().addScaledVector(o, k);
  return [[taper(p(-0.02), p(0.018), r, r, 16), BRASS], [taper(p(0.01), p(0.021), r * 0.8, r * 0.8, 16), ['#d9d2bd', 0.3, 0, 0, 0]], [taper(p(0.022), p(0.022).add(V(0, r * 0.62, r * 0.3)), 0.005, 0.002, 4), ['#a01c14', 0.4, 0, 0, 0]]];
};
/** Bars in front of a fire. `w` across, `h` up, bulging by `r`. */
const grate = (x: number, y: number, w: number, h: number, n: number): Part[] => [
  [slab(0.05, h, w, x - 0.007, y, 0, 0.02), FIRE],
  ...range(n).map((i): Part => [taper(V(x + 0.018, y - h / 2, (i / (n - 1) - 0.5) * w * 0.86), V(x + 0.018, y + h / 2, (i / (n - 1) - 0.5) * w * 0.86), 0.0095, 0.0095, 6), GUNMETAL]),
  ...[1, -1].map((s): Part => [slab(0.05, 0.03, w + 0.05, x + 0.012, y + (s * h) / 2, 0, 0.01), GUNMETAL]),
  ...[1, -1].map((s): Part => [slab(0.05, h, 0.03, x + 0.012, y, (s * (w + 0.02)) / 2, 0.01), GUNMETAL]),
];

/** A stove on legs. The other look is a caged lamp with a fuse. */
function cinder(bomb: boolean): Part[] {
  const coat = bomb ? enamel('#2f7f86') : COPPER;
  const parts: Part[] = [];
  if (!bomb) {
    parts.push(turned(0, 0.24, 0, [[0, 0.13], [0.03, 0.2], [0.12, 0.262], [0.22, 0.27], [0.32, 0.225], [0.37, 0.15], [0.39, 0.15]], coat, 26),
      ...[0.045, 0.3].flatMap((h, i): Part[] => [turned(0, 0.24 + h, 0, [[-0.014, [0.222, 0.246][i]!], [0.014, [0.232, 0.24][i]!]], IRON, 26), ...rivets(0, 0.24 + h, 0, [0.232, 0.247][i]!, 14)]),
      ...grate(0.255, 0.42, 0.21, 0.13, 6),
      // Lid, chimney, and coals showing through.
      turned(0, 0.63, 0, [[0, 0.155], [0.02, 0.16], [0.05, 0.11], [0.06, 0.05]], IRON), [ball(0.026, 0.0, 0.71, 0, [1, 1, 1], 9), BRASS],
      [tube([V(-0.15, 0.52, 0), V(-0.25, 0.58, 0), V(-0.27, 0.7, 0), V(-0.265, 0.84, 0.01)], 0.058, 0.05, 12), IRON], turned(-0.265, 0.82, 0.01, [[0, 0.06], [0.03, 0.074], [0.06, 0.07]], BRASS, 14), [taper(V(-0.265, 0.875, 0.01), V(-0.265, 0.884, 0.01), 0.052, 0.052, 12), EMBER],
      ...gauge(V(0.12, 0.555, 0.19), V(0.55, 0.45, 0.85), 0.045));
  } else {
    parts.push(turned(0, 0.27, 0, [[0, 0.12], [0.02, 0.23], [0.07, 0.24], [0.085, 0.2]], coat, 24), turned(0, 0.57, 0, [[0, 0.2], [0.02, 0.24], [0.07, 0.22], [0.13, 0.12], [0.17, 0.06], [0.2, 0.06]], coat, 24),
      // The fire inside, under glass and bars.
      [paint(lump([0.15, 0.17, 0.15], [[0, 0.15, 0, 0.08, 0.05], [0.1, -0.05, 0.08, 0.07, 0.03]], { around: 20, up: 14 }), '#ff7a1c', ['#ffd24a', (p) => 0.5 - p.y * 4]).translate(0, 0.45, 0), ['#fff', 0.3, 0, 1.3, 0]],
      ...range(8).map((i): Part => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [tube([V(Math.cos(a) * 0.215, 0.33, Math.sin(a) * 0.215), V(Math.cos(a) * 0.25, 0.46, Math.sin(a) * 0.25), V(Math.cos(a) * 0.215, 0.59, Math.sin(a) * 0.215)], 0.013, 0.013, 6, 3), GUNMETAL]; }),
      ...rivets(0, 0.305, 0, 0.24, 12, BRASS), [tube(range(13).map((i) => V(0, 0.8 + Math.sin(i * 0.5236) * 0.05, Math.cos(i * 0.5236) * 0.05)), 0.011, 0.011, 6, 1), BRASS],
      // A fuse, already burning, and a dial well into the red.
      [tube([V(0.02, 0.76, 0.02), V(-0.07, 0.87, 0.05), V(-0.17, 0.86, 0.02), V(-0.22, 0.95, 0), V(-0.18, 1.02, 0.02)], 0.017, 0.014, 7, 4), ['#c8b088', 0.95, 0, 0, 1.8]], [ball(0.034, -0.178, 1.035, 0.02, [1, 1, 1], 9), glow('#ffd24a', 4)],
      ...range(6).map((i): Part => { const a = i * 1.05; return [taper(V(-0.178, 1.035, 0.02), V(-0.178 + Math.cos(a) * 0.08, 1.05 + Math.sin(a * 2 + 0.7) * 0.06, 0.02 + Math.sin(a) * 0.08), 0.009, 0.001, 4), glow('#ffb02e', 3)]; }),
      ...gauge(V(0.235, 0.33, 0), V(1, 0.4, 0), 0.055));
  }
  parts.push(...both((s) => {
    const own: Part[] = bomb ? [] : [
      // Lamps for eyes, one brow-plate over each.
      [taper(V(0.2, 0.555, 0.085 * s), V(0.275, 0.575, 0.1 * s), 0.036, 0.046, 12), BRASS], [ball(0.034, 0.275, 0.575, 0.1 * s, [0.6, 1, 1], 10), glow('#ffd24a', 3)],
      [slab(0.08, 0.014, 0.1, 0.262, 0.622, 0.1 * s, 0.005), IRON],
    ];
    for (const [x, reach] of [[0.13, 0.2], [-0.13, -0.2]] as const) {
      const [hip, knee, foot] = [V(x, 0.33, 0.19 * s), V(x + reach * 0.75, 0.42, 0.42 * s), V(x + reach * 1.1, 0.05, 0.47 * s)];
      own.push([ball(0.05, hip.x, hip.y, hip.z, [1, 1, 1], 10), loose(IRON)], ...piston(hip, knee, 0.034, true), [ball(0.045, knee.x, knee.y, knee.z, [1, 1, 1], 10), loose(BRASS)],
        [taper(knee, foot, 0.036, 0.024, 8), loose(coat)], [tube([hip.clone().add(V(0, 0.04, 0)), V(knee.x, knee.y + 0.07, knee.z), foot.clone().add(V(reach * 0.12, 0.13, 0.02 * s))], 0.01, 0.01, 5), loose(RUBBER)],
        [loft([[foot.x, 0.07, foot.z, 0.03], [foot.x, 0.03, foot.z, 0.055], [foot.x, 0.004, foot.z, 0.062]], { sides: 9, fine: 1, ends: 'flat' }), loose(IRON)]);
    }
    return own;
  }));
  return parts;
}

/** Rubber, fixed to the body at one end and to an arm at the other. */
function hose(line: Vector3[]): Part {
  const g = tube(line, 0.024, 0.022, 8, 8);
  g.userData.hose = { from: line[0]!.clone(), to: line.at(-1)!.clone() };
  return [g, RUBBER];
}
/** A walking boiler with a hose, and a pilot light it is fond of. */
function stoker(coat: Stuff, trim: Stuff, shovel: boolean): Part[] {
  const parts: Part[] = [
    // Boiler chest, wider at the top.
    turned(0, 0.66, 0, [[0, 0.12], [0.03, 0.17], [0.12, 0.2], [0.3, 0.225], [0.42, 0.215], [0.48, 0.15], [0.5, 0.09]], coat, 26),
    ...[0.12, 0.42].flatMap((h, i): Part[] => [turned(0, 0.66 + h, 0, [[-0.013, [0.204, 0.219][i]!], [0.013, [0.208, 0.219][i]!]], trim, 26), ...rivets(0, 0.66 + h, 0, [0.212, 0.224][i]!, 13)]),
    ...grate(0.2, 0.93, 0.19, 0.15, 5),
    ...gauge(V(0.185, 1.075, -0.075), V(1, 0.35, -0.35), 0.036),
    turned(0, 0.6, 0, [[0, 0.1], [0.03, 0.13], [0.07, 0.13]], IRON, 16),
    // Fuel on its back, lashed on.
    ...both((s): Part[] => [[loft([[-0.27, 0.74, 0.1 * s, 0.085], [-0.27, 1.14, 0.1 * s, 0.085]], { sides: 16, fine: 1 }), shovel ? COPPER : enamel('#a8781c')], turned(-0.27, 1.2, 0.1 * s, [[0, 0.03], [0.03, 0.03], [0.035, 0.018], [0.055, 0.018]], BRASS, 10), ...[0.82, 1.05].map((y): Part => turned(-0.27, y, 0.1 * s, [[-0.012, 0.09], [0.012, 0.09]], IRON, 16))]),
    [slab(0.14, 0.34, 0.24, -0.21, 0.93, 0, 0.02), IRON],
    [taper(V(-0.17, 1.14, 0), V(-0.18, 1.4, 0), 0.04, 0.036, 12), IRON], turned(-0.18, 1.38, 0, [[0, 0.045], [0.03, 0.056], [0.05, 0.054]], trim, 12), [taper(V(-0.18, 1.43, 0), V(-0.18, 1.436, 0), 0.042, 0.042, 10), EMBER],
  ];
  // Head: a welder's mask with a letterbox to look through.
  const mask = lump([0.13, 0.155, 0.125], [], { around: 24, up: 18, before: (p) => { if (p.x > 0) p.x = Math.min(p.x, 0.82 + p.y * 0.1); if (p.y < 0) p.z *= 1 + p.y * 0.3; } });
  parts.push(
    [taper(V(0, 1.14, 0), V(0.01, 1.24, 0), 0.075, 0.065, 12), RUBBER],
    [mask.translate(0.02, 1.33, 0), shovel ? trim : IRON],
    [slab(0.05, 0.075, 0.17, 0.115, 1.355, 0, 0.015), shovel ? IRON : trim], [plain(0.02, 0.034, 0.135, 0.137, 1.358, 0), glow('#ffb52e', 4)],
    ...range(4).map((i): Part => [plain(0.012, 0.009, 0.075 - i * 0.01, 0.128 - i * 0.002, 1.283 - i * 0.02, 0), ['#0c0a09', 0.9, 0, 0, 0]]),
    ...both((s): Part[] => [[taper(V(0.01, 1.35, 0.11 * s), V(0.01, 1.35, 0.145 * s), 0.036, 0.03, 12), BRASS]]),
    [sheet((u, v) => { const a = (u - 0.5) * 2.7; return V(0.02 + Math.cos(a) * (0.13 + 0.05 * v), 1.43 - v * 0.012, Math.sin(a) * (0.125 + v * 0.03)); }, 12, 2, 0.014), coat],
  );
  parts.push(...both((s): Part[] => {
    const [hip, knee, ankle] = [V(0, 0.63, 0.1 * s), V(0.06, 0.37, 0.125 * s), V(-0.02, 0.1, 0.13 * s)];
    return [
      [ball(0.062, hip.x, hip.y, hip.z, [1, 1, 1], 11), trim], [taper(hip, knee, 0.055, 0.045, 12), coat], [ball(0.056, knee.x, knee.y, knee.z, [1, 1, 1.1], 11), BRASS],
      ...piston(knee.clone().add(V(-0.045, 0.02, 0)), V(-0.06, 0.09, 0.13 * s), 0.022), [loft([[knee.x, knee.y - 0.03, knee.z, 0.044], [0.03, 0.24, 0.128 * s, 0.058], [ankle.x, ankle.y, ankle.z, 0.045]], { sides: 12 }), coat],
      [loft([[-0.075, 0.045, 0.135 * s, 0.05, 0.042], [0.03, 0.06, 0.138 * s, 0.062, 0.058], [0.13, 0.04, 0.142 * s, 0.062, 0.036], [0.16, 0.035, 0.142 * s, 0.05, 0.026]], { sides: 12, ends: 'flat' }), IRON],
      // Shoulders.
      [ball(0.09, 0, 1.08, 0.255 * s, [1, 0.95, 0.9], 14), trim], ...rivets(0, 1.05, 0.255 * s, 0.088, 8),
    ];
  }));
  const arm = (s: number, elbow: Vector3, wrist: Vector3): Part[] => limbs([[taper(V(0, 1.07, 0.26 * s), elbow, 0.045, 0.04, 11), IRON], [ball(0.053, elbow.x, elbow.y, elbow.z, [1, 1, 1], 11), BRASS], [loft([[elbow.x, elbow.y, elbow.z, 0.042], [(elbow.x + wrist.x) / 2, (elbow.y + wrist.y) / 2, (elbow.z + wrist.z) / 2, 0.064], [wrist.x, wrist.y, wrist.z, 0.05]], { sides: 12 }), coat]], V(0, 1.07, 0.26 * s), elbow, wrist);
  /** Whatever is at the end of an arm. */
  const end = (s: number, elbow: Vector3, wrist: Vector3, parts: Part[]) => limbs(parts, V(0, 1.07, 0.26 * s), elbow, wrist, true);
  // The flame thrower: its forearm is the barrel.
  parts.push(...arm(-1, V(0.06, 0.83, -0.33), V(0.24, 0.87, -0.29)), ...end(-1, V(0.06, 0.83, -0.33), V(0.24, 0.87, -0.29), [
    [taper(V(0.2, 0.865, -0.3), V(0.5, 0.915, -0.24), 0.036, 0.036, 12), GUNMETAL], [loft([[0.46, 0.908, -0.248, 0.04], [0.56, 0.925, -0.228, 0.062], [0.62, 0.935, -0.216, 0.066]], { sides: 16, fine: 2, hollow: 0.014 }), BRASS], [ball(0.045, 0.56, 0.925, -0.228, [0.5, 1, 1], 12), FIRE],
    ...range(3).map((i): Part => [taper(V(0.3 + i * 0.05, 0.882 + i * 0.008, -0.28 + i * 0.01), V(0.32 + i * 0.05, 0.885 + i * 0.008, -0.276 + i * 0.01), 0.05, 0.05, 12), IRON]),
    [tube([V(0.44, 0.96, -0.25), V(0.58, 1.01, -0.225), V(0.63, 0.99, -0.215)], 0.009, 0.007, 6), STEEL], [loft([[0.63, 0.985, -0.215, 0.014], [0.66, 1.02, -0.21, 0.02], [0.655, 1.075, -0.21, 0.002]], { sides: 7 }), glow('#7fc8ff', 3)]]),
    hose([V(-0.27, 0.78, -0.17), V(-0.2, 0.62, -0.33), V(0.05, 0.66, -0.42), V(0.2, 0.78, -0.37), V(0.3, 0.85, -0.3)]));
  if (shovel) {
    parts.push(...arm(1, V(0.02, 0.83, 0.34), V(0.22, 0.88, 0.32)), [ball(0.05, 0.25, 0.89, 0.315, [1, 1, 1], 10), IRON],
      ...held([[taper(V(-0.36, 0, 0), V(0.42, 0, 0), 0.017, 0.017, 8), ['#4a3524', 0.7, 0, 0, 1]], [tube([V(-0.36, 0, -0.05), V(-0.4, 0, 0), V(-0.36, 0, 0.05)], 0.014, 0.014, 6), IRON], [taper(V(0.36, 0, 0), V(0.46, 0, 0), 0.026, 0.022, 9), IRON],
        [sheet((u, v) => V(0.44 + u * 0.27, -0.035 * (1 - ((v - 0.5) * 2) ** 2) - 0.02, (v - 0.5) * 0.22 * Math.min(1, (1.25 - u * 0.75))), 6, 6, 0.012), STEEL], ...range(5).map((i): Part => [ball(0.026 + (i % 3) * 0.006, 0.53 + (i % 3) * 0.055, 0.0 + (i % 2) * 0.02, (i - 2) * 0.03, [1, 0.8, 1], 7), i % 2 ? EMBER : ['#1a1412', 0.9, 0, 0, 2]])] as Part[], posed(0.25, 0.89, 0.315, 0.62), 'Shovel'));
  } else {
    parts.push(...arm(1, V(0.02, 0.82, 0.34), V(0.24, 0.86, 0.27)), ...end(1, V(0.02, 0.82, 0.34), V(0.24, 0.86, 0.27), [...[1, -1].map((k): Part => [loft([[0.25, 0.86 + k * 0.02, 0.27, 0.026], [0.32, 0.87 + k * 0.075, 0.25, 0.024], [0.4, 0.88 + k * 0.06, 0.235, 0.02], [0.43, 0.88 + k * 0.012, 0.23, 0.006]], { sides: 8 }), STEEL]), [taper(V(0.22, 0.86, 0.275), V(0.27, 0.865, 0.265), 0.055, 0.055, 12), trim],
      [ball(0.055, 0.4, 0.88, 0.235, [1.1, 0.9, 1], 9), ['#1a1412', 0.9, 0, 0, 2.4]], [ball(0.05, 0.414, 0.9, 0.241, [1, 0.9, 1], 9), EMBER]]));
  }
  return parts;
}

/** As broad as a brute and made for one thing. The hammers move as the brute's arms do. */
function hammerer(coat: Stuff, stripe: string, pick: boolean): Part[] {
  const parts: Part[] = [
    // Hips, belly of fire, and a chest like a locomotive.
    [loft([[0, 0.5, 0, 0.21, 0.17], [0, 0.6, 0, 0.23, 0.19]], { sides: 18, fine: 1, ends: 'flat' }), IRON],
    turned(0, 0.58, 0, [[0, 0.17], [0.04, 0.24], [0.16, 0.27], [0.28, 0.27]], GUNMETAL, 24),
    ...grate(0.262, 0.72, 0.26, 0.15, 7),
    [loft([[-0.2, 1.08, -0.31, 0.2, 0.17], [0, 1.08, 0, 0.29, 0.26], [-0.2, 1.08, 0.31, 0.2, 0.17]].map(([, y, z, a, b]): Ring => [0, y!, z!, a!, b!]), { sides: 24, fine: 4 }), coat],
    ...both((s): Part[] => [[loft([[0, 1.08, 0.2 * s, 0.285, 0.25], [0, 1.08, 0.235 * s, 0.28, 0.245]], { sides: 24, fine: 1, ends: 'flat' }), IRON], ...range(10).map((i): Part => { const a = (i / 10) * Math.PI * 2; return [ball(0.016, Math.cos(a) * 0.288, 1.08 + Math.sin(a) * 0.252, 0.218 * s, [1, 1, 1], 6), STEEL]; })]),
    [slab(0.06, 0.12, 0.34, 0.262, 1.0, 0, 0.02), IRON], ...hazard(0.305, 0.99, 0, 0.04, 0.085, 0.38, stripe),
    // Head sunk between the shoulders: a lamp behind a slit.
    [loft([[0.2, 1.2, 0, 0.13, 0.1], [0.21, 1.3, 0, 0.125, 0.11], [0.19, 1.385, 0, 0.095, 0.085], [0.18, 1.41, 0, 0.04]], { sides: 18, fine: 3 }), coat],
    [slab(0.06, 0.075, 0.2, 0.3, 1.295, 0, 0.015), IRON], [plain(0.02, 0.026, 0.165, 0.326, 1.3, 0), glow('#ff8a1e', 5)],
    [loft([[0.27, 1.23, 0, 0.09, 0.03], [0.34, 1.2, 0, 0.085, 0.045], [0.35, 1.13, 0, 0.07, 0.03]], { sides: 12 }), STEEL],
    ...range(3).map((i): Part => [plain(0.012, 0.07, 0.012, 0.386, 1.18, (i - 1) * 0.04), ['#0c0a09', 0.9, 0, 0, 0]]),
    ...cog(-0.24, 0.98, 0.0, 0.16, BRASS, 0.05).map(([g, m]): Part => [g.applyMatrix4(new Matrix4().makeTranslation(-0.27, 1.06, 0).multiply(new Matrix4().makeRotationY(Math.PI / 2)).multiply(new Matrix4().makeTranslation(0.24, -0.98, 0))), m]),
  ];
  parts.push(...both((s) => {
    const own: Part[] = [
      // Exhausts.
      [tube([V(-0.13, 1.2, 0.15 * s), V(-0.22, 1.35, 0.17 * s), V(-0.24, 1.58, 0.18 * s)], 0.058, 0.05, 12), IRON], turned(-0.24, 1.56, 0.18 * s, [[0, 0.058], [0.04, 0.074], [0.07, 0.07]], COPPER, 14), [taper(V(-0.24, 1.625, 0.18 * s), V(-0.24, 1.632, 0.18 * s), 0.054, 0.054, 10), EMBER],
      // Shoulder guards.
      [loft([[-0.02, 1.2, 0.4 * s, 0.2, 0.2], [0, 1.27, 0.38 * s, 0.17, 0.17], [0, 1.3, 0.36 * s, 0.09, 0.09]], { sides: 16, fine: 3, ends: 'flat' }), coat], ...rivets(-0.02, 1.205, 0.4 * s, 0.197, 10),
      [ball(0.135, 0, 1.1, 0.44 * s, [1, 1, 0.9], 14), IRON],
      // Legs like bridge piers.
      [ball(0.12, 0, 0.5, 0.2 * s, [1, 1, 1], 12), BRASS], [loft([[0.01, 0.46, 0.21 * s, 0.1], [0.04, 0.34, 0.22 * s, 0.12], [-0.01, 0.12, 0.23 * s, 0.13, 0.14]], { sides: 14, fine: 2, ends: 'flat' }), coat], [slab(0.06, 0.13, 0.16, 0.135, 0.32, 0.22 * s, 0.03), IRON],
      ...piston(V(-0.1, 0.44, 0.26 * s), V(-0.13, 0.1, 0.27 * s), 0.028),
      [slab(0.36, 0.09, 0.24, 0.05, 0.05, 0.23 * s, 0.03), IRON], ...[-1, 0, 1].map((k): Part => [slab(0.08, 0.06, 0.066, 0.235, 0.04, (0.23 + k * 0.075) * s, 0.015), STEEL]),
    ];
    const [sh, elbow] = [V(0, 1.06, 0.48 * s), V(0.07, 0.76, 0.56 * s)];
    own.push([taper(sh, elbow, 0.085, 0.075, 14), GUNMETAL], ...piston(V(-0.09, 1.06, 0.5 * s), V(0.0, 0.72, 0.58 * s), 0.028), ...cog(elbow.x, elbow.y, elbow.z + 0.05 * s, 0.115, BRASS, 0.05), [ball(0.095, elbow.x, elbow.y, elbow.z, [1, 1, 0.8], 12), IRON]);
    const fist = V(0.26, 0.42, 0.54 * s);
    own.push([loft([[elbow.x, elbow.y, elbow.z, 0.085], [0.15, 0.62, 0.555 * s, 0.115], [0.21, 0.5, 0.545 * s, 0.1]], { sides: 14, fine: 3 }), coat], ...[1, -1].flatMap((k) => piston(V(0.06 + k * 0.06, 0.72, 0.555 * s), V(fist.x + k * 0.07, 0.42, fist.z), 0.02)));
    if (pick && s < 0) {
      // A claw for holding what the other arm hits.
      for (const k of [0, 1, 2]) { const a = k * 2.09 + 0.5; own.push([loft([[fist.x + Math.cos(a) * 0.05, 0.46, fist.z + Math.sin(a) * 0.05, 0.036], [fist.x + Math.cos(a) * 0.17, 0.36, fist.z + Math.sin(a) * 0.15, 0.036], [fist.x + Math.cos(a) * 0.15, 0.22, fist.z + Math.sin(a) * 0.13, 0.03], [fist.x + Math.cos(a) * 0.05, 0.11, fist.z + Math.sin(a) * 0.045, 0.004]], { sides: 9 }), STEEL]); }
      own.push([taper(V(fist.x, 0.5, fist.z), V(fist.x, 0.42, fist.z), 0.12, 0.1, 14), IRON]);
    } else {
      // The hammer: a block worn bright at the face, still hot.
      own.push([slab(0.31, 0.2, 0.25, fist.x + 0.01, 0.35, fist.z, 0.03), IRON], ...hazard(fist.x + 0.01, 0.4, fist.z, 0.322, 0.07, 0.26, stripe), [slab(0.35, 0.09, 0.29, fist.x + 0.01, 0.215, fist.z, 0.025), STEEL], [slab(0.3, 0.02, 0.24, fist.x + 0.01, 0.168, fist.z, 0.008), EMBER]);
    }
    return own;
  }));
  return parts;
}

export const volcano: Record<string, Foe> = {
  cinder: { build: 'bug', bulk: 0.9, looks: [() => cinder(true), () => cinder(false)] },
  stoker: { build: 'person', looks: [() => stoker(enamel('#a32a1c'), BRASS, false), () => stoker(enamel('#c9b98a'), enamel('#2a6a70'), true)] },
  hammerer: { build: 'brute', bulk: 1.35, looks: [() => hammerer(enamel('#c98a1a'), '#d8c9a0', false), () => hammerer(enamel('#7fa0a8'), '#d89a1a', true)] },
};
