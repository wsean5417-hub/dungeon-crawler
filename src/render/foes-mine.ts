/** Frozen mine: a burrowing beast, a frozen miner and a yeti. */
import { Matrix4, Quaternion, type Vector3 } from 'three';
import { dice } from '../engine/random';
import { both, type Bump, fur, loft, loose, lump, near, paint, range, type Ring, step, tube } from './clay';
import type { Foe } from './foes';
import { figure, fist, hand, head, HEAD, hood, neck, skinAt, skirts, skull, sleeve, strap } from './folk';
import { ball, blade, flesh, glow, LEATHER, held, pin, move, type Part, posed, STEEL, type Stuff, taper, V } from './real';

/** Where something is digging: the floor pushed up, and broken slabs of it leaning outwards. */
export function mound(): Part[] {
  const roll = dice(11);
  const bit = (from: number, to: number) => from + ((to - from) * roll(100)) / 100;
  const heap = lump([0.33, 0.27, 0.31], range(18).map((i): Bump => [Math.cos(i * 2.4) * 0.2, 0.1 + 0.08 * Math.sin(i * 1.7), Math.sin(i * 2.4) * 0.2, 0.08, i % 3 ? 0.045 : -0.05]), { around: 32, up: 18 });
  /** A broken piece of floor, tipped up at its inner edge. */
  const slabs = (n: number, r: number, tilt: number, size: number, up: number) => range(n).map((i): Part => {
    const a = ((i + bit(-0.3, 0.3)) / n) * Math.PI * 2;
    const w = size * bit(0.7, 1.35);
    const h = size * bit(0.7, 1.2);
    const g = blade([[-w / 2, -h * 0.3], [-w * 0.2, -h / 2], [w * 0.45, -h * 0.42], [w / 2, h * 0.2], [w * 0.05, h / 2], [-w * 0.42, h * 0.35]], 0.022, 0.012).rotateX(Math.PI / 2);
    g.rotateY(bit(0, 6)).applyMatrix4(posed(0, 0, 0, tilt * bit(0.6, 1.3), bit(-0.25, 0.25))).rotateY(-a).translate(Math.cos(a) * r * bit(0.85, 1.12), up * bit(0.6, 1.3), Math.sin(a) * r * bit(0.85, 1.12));
    return [g, [['#7f98a8', '#a9bfcc', '#66788a'][i % 3]!, 0.4, 0, 0, 1.2]];
  });
  return [
    [paint(heap, '#4a3629', ['#7a604c', (p) => (p.y - 0.14) * 7]), ['#fff', 0.95, 0, 0, 2.6]],
    ...slabs(9, 0.38, -0.32, 0.2, 0.05), ...slabs(6, 0.24, -0.85, 0.17, 0.17), ...slabs(3, 0.1, -0.6, 0.13, 0.27),
    ...range(14).map((i): Part => [ball(bit(0.018, 0.045), Math.cos(i * 2.1) * bit(0.2, 0.48), 0.02, Math.sin(i * 2.1) * bit(0.2, 0.48), [1, 0.8, 1.1], 7), i % 3 ? ['#5e4838', 0.9, 0, 0, 1.6] : ['#a9bfcc', 0.4, 0, 0, 1.2]]),
  ];
}

const ICE: Stuff = ['#9fd0e6', 0.08, 0.1, 0.07, 0.7];
const PELT: Stuff = ['#fff', 0.85, 0, 0, 1.2];
/** A six-sided splinter growing from `from`. */
const shard = (from: Vector3, way: Vector3, long: number, r: number, stuff = ICE): Part[] => {
  const o = way.clone().normalize();
  const mid = from.clone().addScaledVector(o, long * 0.72);
  return [[taper(from, mid, r, r * 0.8, 6), stuff], [taper(mid, from.clone().addScaledVector(o, long), r * 0.8, 0.002, 6), stuff]];
};

/** Half mole, half drill. It feels its way with its nose, which is mostly fingers. */
function burrower(crystal: boolean): Part[] {
  const [coat, tip, under] = crystal ? ['#2a2338', '#6a5a86', '#120e1a'] : ['#3a2013', '#93603a', '#170b06'];
  const claw: Stuff = crystal ? ['#d8a23a', 0.25, 0.1, 0, 0.9] : ['#c2a878', 0.4, 0, 0, 1];
  const bare: Stuff = [crystal ? '#7d5a8a' : '#c46a68', 0.35, 0, 0, 1.4];
  const line: Ring[] = [[-0.56, 0.2, 0, 0.06], [-0.42, 0.28, 0, 0.21, 0.2], [-0.2, 0.34, 0, 0.29, 0.27], [0.06, 0.34, 0, 0.28, 0.26], [0.27, 0.31, 0, 0.21, 0.2], [0.44, 0.28, 0, 0.12, 0.12], [0.55, 0.27, 0, 0.075, 0.075]];
  const body = loft(line, { sides: 30, fine: 6, shape: (a, t) => 1 + 0.03 * Math.sin(a * 6 + t * 14) });
  const coated = (g: ReturnType<typeof loft>) => paint(g, coat, [tip, (p) => 0.8 * step(0.4, 0.66, p.y)], [under, (p) => 1 - p.y * 4]);
  const pelt = fur(body, 460, 0.13, 0.02, 0.25, (p) => p.x < 0.42);
  // Combed backwards.
  const spots = pelt.getAttribute('position');
  for (let i = 0; i < spots.count; i += 7) for (const [k, far] of [[3, 0.05], [4, 0.05], [5, 0.05], [6, 0.12]] as const) spots.setX(i + k, spots.getX(i + k) - far);
  pelt.computeVertexNormals();
  const parts: Part[] = [
    [coated(body), PELT], [coated(pelt), PELT],
    [tube([V(-0.54, 0.2, 0), V(-0.68, 0.14, 0.03), V(-0.8, 0.12, -0.02), V(-0.9, 0.16, 0.02)], 0.04, 0.008, 9), bare],
    [loft([[0.5, 0.275, 0, 0.08, 0.08], [0.58, 0.27, 0, 0.066, 0.064], [0.62, 0.27, 0, 0.07, 0.066]], { sides: 16, fine: 2 }), bare],
    // The mouth, slung under.
    [loft([[0.36, 0.17, 0, 0.09, 0.04], [0.47, 0.17, 0, 0.07, 0.035], [0.56, 0.185, 0, 0.03, 0.02]], { sides: 14 }), bare],
    ...both((s) => range(4).map((i): Part => [taper(V(0.45 + i * 0.03, 0.195, (0.066 - i * 0.01) * s), V(0.46 + i * 0.03, 0.245, (0.068 - i * 0.01) * s), 0.0095, 0.002, 5), ['#d8cda8', 0.35, 0, 0, 0.4]])),
    // A star of feelers.
    ...range(crystal ? 8 : 14).map((i): Part => { const n = crystal ? 8 : 14; const a = ((i + 0.5) / n) * Math.PI * 2; const [y, z] = [Math.cos(a), Math.sin(a)]; const r = crystal ? 0.075 : 0.13; return [tube([V(0.615, 0.27 + y * 0.045, z * 0.045), V(0.645, 0.27 + y * r * 0.75, z * r * 0.75), V(crystal ? 0.72 : 0.665, 0.27 + y * r, z * r)], 0.0165, 0.007, 7), crystal ? claw : ['#e08a86', 0.3, 0, 0, 1]]; }),
    [ball(0.035, 0.62, 0.27, 0, [0.6, 1, 1], 11), ['#5a1a22', 0.3, 0, 0, 1]],
  ];
  if (crystal) {
    const roll = dice(9);
    for (let i = 0; i < 12; i++) { const x = -0.42 + i * 0.055; const z = ((i % 3) - 1) * 0.1 + (roll(5) - 2) / 100; const y = 0.34 + 0.25 * Math.sqrt(Math.max(0.1, 1 - ((x + 0.12) / 0.5) ** 2)) - z * z * 2; parts.push(...shard(V(x, y - 0.03, z), V(-0.45, 1, z * 3.2), 0.17 + roll(14) / 100, 0.034 + roll(16) / 1000, ['#e89a1e', 0.08, 0.05, 0.22, 0.3])); }
  } else for (const [i, x] of [-0.4, -0.27, -0.13, 0.01, 0.14].entries()) {
    // Plates along the spine, rimmed with frost.
    const y = [0.45, 0.555, 0.595, 0.585, 0.53][i]!;
    parts.push([paint(lump([0.115, 0.05, 0.17 - Math.abs(i - 2) * 0.02], [], { around: 18, up: 12, before: (p) => { if (p.y < 0) p.y *= 0.3; } }), '#5d5148', ['#dcebf2', (p) => (Math.hypot(p.x / 0.115, p.z / 0.16) - 0.62) * 2.2]).rotateZ(0.32 - i * 0.07).translate(x, y, 0), ['#fff', 0.5, 0, 0, 1.2]]);
  }
  parts.push(...both((s) => {
    const own: Part[] = [[ball(0.021, 0.45, 0.375, 0.066 * s, [1, 1, 1], 9), glow(crystal ? '#ff4a7a' : '#ffb02e', 2)]];
    // Digging hands, each as big as its head.
    const wrist = V(0.33, 0.17, 0.35 * s);
    own.push([paint(loft([[0.12, 0.3, 0.2 * s, 0.1], [0.22, 0.27, 0.3 * s, 0.095], [wrist.x, wrist.y, wrist.z, 0.075]], { sides: 13 }), coat, [tip, (p) => (p.y - 0.28) * 7]), loose(PELT)],
      [loft([[wrist.x - 0.03, wrist.y, wrist.z, 0.075, 0.06], [wrist.x + 0.06, 0.12, wrist.z + 0.01 * s, 0.12, 0.05], [wrist.x + 0.12, 0.09, wrist.z + 0.01 * s, 0.11, 0.035]], { sides: 14 }), loose(bare)]);
    for (const i of range(5)) { const z = wrist.z + (i - 2) * 0.05 + 0.01 * s; const long = 0.2 - Math.abs(i - 2) * 0.022; own.push([loft([[wrist.x + 0.09, 0.105, z, 0.026], [wrist.x + 0.1 + long * 0.55, 0.12, z + (i - 2) * 0.012, 0.024, 0.02], [wrist.x + 0.1 + long, 0.02, z + (i - 2) * 0.02, 0.003]], { sides: 7 }), loose(claw)]); }
    // Small feet behind.
    own.push([paint(loft([[-0.3, 0.26, 0.2 * s, 0.1], [-0.3, 0.17, 0.3 * s, 0.085], [-0.24, 0.07, 0.33 * s, 0.05]], { sides: 11 }), coat), loose(PELT)], [loft([[-0.28, 0.05, 0.33 * s, 0.045, 0.035], [-0.18, 0.035, 0.345 * s, 0.05, 0.026]], { sides: 10 }), loose(bare)],
      ...range(3).map((i): Part => [loft([[-0.16, 0.04, (0.345 + (i - 1) * 0.032) * s, 0.015], [-0.08, 0.008, (0.35 + (i - 1) * 0.045) * s, 0.002]], { sides: 6, fine: 2 }), loose(claw)]));
    if (!crystal) own.push(...range(3).map((i): Part => [tube([V(0.52, 0.29, 0.06 * s), V(0.56, 0.33 + i * 0.03, 0.15 * s), V(0.52, 0.34 + i * 0.05, 0.24 * s)], 0.004, 0.002, 4), ['#c9b79a', 0.5, 0, 0, 0]]));
    return own;
  }));
  return parts;
}

const pick = (): Part[] => [
  [taper(V(-0.24, 0, 0), V(0.42, 0, 0), 0.017, 0.02, 9), ['#5a4028', 0.7, 0, 0, 1]],
  [loft([[0.36, -0.27, 0, 0.006], [0.395, -0.15, 0, 0.018, 0.02], [0.41, 0, 0, 0.026, 0.03], [0.395, 0.15, 0, 0.018, 0.022], [0.365, 0.25, 0, 0.026, 0.008]], { sides: 9, fine: 4 }), STEEL],
  [taper(V(0.37, 0, 0), V(0.45, 0, 0), 0.034, 0.034, 8), STEEL],
];
/** Still at work, long after the last shift. */
function miner(bones: boolean, armed = true): Part[] {
  const body = skinAt(1.12, 1.1);
  const roll = dice(bones ? 21 : 4);
  const snow: Stuff = ['#e4edf2', 0.8, 0, 0, 1.2];
  const parts: Part[] = [];
  if (!bones) {
    const skin = '#7fa3b8';
    const cold: Stuff = [skin, 0.35, 0, 0, 1];
    const wool: Stuff = ['#fff', 0.9, 0, 0, 1];
    // A checked shirt, in squares of red and black.
    const check = (g: ReturnType<typeof loft>) => paint(g, '#a32418', ['#2a0d0a', (p) => 0.55 * (Math.sin(p.y * 62) > 0 ? 1 : 0) + 0.45 * (Math.sin((Math.abs(p.z) + p.x * 0.6) * 62) > 0 ? 1 : 0)]);
    const torso = figure({ trousers: ['#3a4048', 0.9, 0, 0, 1.2], boots: ['#2a1a10', 0.6, 0, 0, 1.2], shirt: wool, belly: 1.12, chest: 1.1, shaft: 0.32 });
    for (const [g, m] of torso) if (m === wool) check(g);
    const [elbow, other] = [V(0.0, 0.87, -0.32), V(0.04, 0.88, 0.32)];
    const sleeves = [...sleeve(V(-0.01, 1.085, -0.2), elbow, V(0.23, 0.95, -0.28), wool, { size: 1.12, bare: 0.5, skin: cold }), ...sleeve(V(-0.01, 1.085, 0.2), other, V(0.27, 0.9, 0.25), wool, { size: 1.12, bare: 0.5, skin: cold })];
    for (const [g, m] of sleeves) if (m === wool) check(g);
    parts.push(...torso, ...sleeves, neck(skin, 1.1), ...head({ skin, hair: '#c4d4dc', nose: 1.3, jaw: 1.2, gaunt: 0.9, angry: 1.1, eyes: '#8fe4ff', lids: '#2a4456', moustache: 'walrus', beard: 0.13, wild: 1.2 }),
      // Braces.
      ...both((s): Part[] => [strap(body, [[0.75, 0.55 * s], [0.95, 0.5 * s], [1.12, 0.75 * s]], 0.035, LEATHER, 0.014), strap(body, [[0.75, 2.7 * s], [0.95, 2.6 * s], [1.12, 2.3 * s]], 0.035, LEATHER, 0.014)]),
      // Icicles where the beard drips.
      ...range(7).map((i): Part => [taper(V(HEAD.x + 0.09 - Math.abs(i - 3) * 0.012, 1.115 + Math.abs(i - 3) * 0.02, (i - 3) * 0.02), V(HEAD.x + 0.095 - Math.abs(i - 3) * 0.012, 1.02 + Math.abs(i - 3) * 0.035 + (i % 2) * 0.03, (i - 3) * 0.021), 0.0115, 0.001, 6), ICE]),
      // Helmet with a lamp that has not gone out.
      [loft([[0.02, 1.4, 0, 0.12, 0.137], [0.016, 1.45, 0, 0.114, 0.13], [0.008, 1.5, 0, 0.082, 0.092], [0.005, 1.52, 0, 0.02]], { sides: 22, shape: (a) => 1 + 0.02 * Math.cos(a * 2) }), ['#c9961e', 0.4, 0.25, 0, 0.8]],
      [loft([[0.03, 1.398, 0, 0.152, 0.178], [0.03, 1.41, 0, 0.142, 0.166]], { sides: 24, fine: 1, ends: 'flat' }), ['#c9961e', 0.4, 0.25, 0, 0.8]], [loft([[0.08, 1.49, 0, 0.02, 0.02], [-0.02, 1.525, 0, 0.02, 0.014], [-0.1, 1.48, 0, 0.02, 0.014]], { sides: 7 }), ['#a87a14', 0.4, 0.3, 0, 0.6]],
      [taper(V(0.12, 1.455, 0), V(0.185, 1.455, 0), 0.036, 0.045, 14), STEEL], [ball(0.038, 0.18, 1.455, 0, [0.5, 1, 1], 11), glow('#ffe08a', 4)],
      ...fist(V(0.28, 0.975, -0.27), V(0.4, 1, 0), elbow, cold), ...(armed ? held(pick(), posed(0.28, 0.975, -0.27, 1.2, 0.15), 'Pickaxe') : []),
      ...hand(V(0.29, 0.9, 0.245), V(1, 0.15, -0.1), V(0, 0.4, -1), cold, { size: 1.15, curl: 0.6 }));
  } else {
    // Only bones, in a good coat.
    const coat: Stuff = ['#b5651a', 0.9, 0, 0, 1.3];
    const hide: Stuff = ['#4a2c16', 0.85, 0, 0, 1.2];
    const bone: Stuff = ['#b9ad8c', 0.55, 0, 0, 1];
    const [elbow, other] = [V(0.02, 0.88, -0.33), V(0.02, 0.86, 0.33)];
    parts.push(...figure({ trousers: ['#4a3526', 0.9, 0, 0, 1.4], boots: ['#6b5a44', 0.85, 0, 0, 1.4], shirt: coat, belly: 1.15, chest: 1.14, shaft: 0.3, belt: LEATHER }), ...skirts(0.74, 0.5, coat, { wide: 0.165, deep: 0.125, flare: 1.3, gap: 0.3, ragged: 0.2 }),
      ...skull('#cfc6a8', '#8fe4ff', { open: 0.03 }), hood(coat, { r: 0.155, peak: 0.02, open: 0.95 }),
      ...both((s): Part[] => [[taper(V(0.02, 0.98, 0.0), V(0.02, 0.98, 0.001), 0.001, 0.001, 3), hide], [loft([[0.13, 1.0, 0.03 * s, 0.03, 0.016], [0.135, 0.9, 0.032 * s, 0.03, 0.016], [0.13, 0.8, 0.034 * s, 0.03, 0.016]], { sides: 7 }), hide]]),
      ...sleeve(V(-0.01, 1.085, -0.205), elbow, V(0.24, 0.92, -0.28), coat, { size: 1.2 }), ...sleeve(V(-0.01, 1.085, 0.205), other, V(0.24, 0.95, 0.26), coat, { size: 1.2 }));
    // Fur round the hood, cuffs and hem.
    const trimmed = (line: Vector3[], n: number, long: number) => {
      const g = tube(line, 0.028, 0.028, 8);
      parts.push([paint(g, '#cbbfa8'), PELT], [paint(fur(g, n, long, 0.013, 0.2), '#e0d6c2', ['#8a7a66', (p) => Math.sin(p.x * 90 + p.z * 70)]), PELT]);
    };
    trimmed(range(13).map((i) => { const a = -2.45 + (i / 12) * 4.9; return V(HEAD.x + 0.085 + 0.02 * Math.cos(a), HEAD.y - 0.01 + Math.cos(a) * 0.165, Math.sin(a) * 0.128); }), 100, 0.07);
    for (const [a, b] of [[elbow, V(0.24, 0.92, -0.28)], [other, V(0.24, 0.95, 0.26)]] as const) {
      const [c, o] = [a.clone().lerp(b, 0.98), b.clone().sub(a).normalize()];
      const u = o.clone().cross(V(0, 1, 0)).normalize();
      const w = o.clone().cross(u);
      trimmed(range(9).map((i) => c.clone().addScaledVector(u, Math.cos(i * 0.785) * 0.034).addScaledVector(w, Math.sin(i * 0.785) * 0.034)), 26, 0.05);
    }
    // A lantern in one hand, and in the other, something it should not be carrying near one.
    const [x, y, z] = [0.36, 0.66, 0.24];
    parts.push(...fist(V(0.31, 0.96, 0.245), V(0, 0.1, 1), other, bone), ...pin([[tube(range(9).map((i) => { const a = -0.3 + i * 0.47; return V(x - 0.045, y + 0.19 + Math.sin(a) * 0.115, z + Math.cos(a) * 0.075); }), 0.006, 0.006, 5, 2), STEEL],
      [ball(0.05, x - 0.045, y + 0.03, z, [0.9, 1.35, 0.9], 12), glow('#ffb84a', 3)], ...[[-0.075, 0.075, 0.07], [0.1, 0.075, 0.035]].map(([h, r0, r1]): Part => [taper(V(x - 0.045, y + h!, z), V(x - 0.045, y + h! + 0.045, z), r0!, r1!, 12), ['#8a2a1c', 0.45, 0.5, 0, 0.8]]),
      ...range(4).map((i): Part => { const a = i * 1.571 + 0.785; return [taper(V(x - 0.045 + Math.cos(a) * 0.062, y - 0.04, z + Math.sin(a) * 0.062), V(x - 0.045 + Math.cos(a) * 0.062, y + 0.11, z + Math.sin(a) * 0.062), 0.006, 0.006, 5), STEEL]; })], V(0.31, 0.96, 0.245)),
      ...fist(V(0.31, 0.94, -0.275), V(0.15, 1, 0.1), elbow, bone));
    // Three sticks and a fuse, held where the middle of them is.
    const sticks: Part[] = [];
    for (const i of range(3)) { const a = i * 2.09; const [dx, dz] = [Math.cos(a) * 0.024, Math.sin(a) * 0.024]; sticks.push([taper(V(0.295 + dx, 0.85, -0.285 + dz), V(0.335 + dx, 1.09, -0.26 + dz), 0.022, 0.022, 9), ['#b02a1e', 0.7, 0, 0, 0.7]]); }
    sticks.push([taper(V(0.318, 0.99, -0.27), V(0.324, 1.02, -0.267), 0.05, 0.05, 12), LEATHER], [tube([V(0.335, 1.09, -0.26), V(0.35, 1.15, -0.25), V(0.33, 1.2, -0.24), V(0.36, 1.24, -0.25)], 0.006, 0.005, 5), ['#cfc6a8', 0.9, 0, 0, 0.5]], [ball(0.018, 0.362, 1.245, -0.25, [1, 1, 1], 8), glow('#ffb02e', 5)]);
    const bundle = new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(V(1, 0, 0), V(0.04, 0.24, 0.025).normalize())).setPosition(0.31, 0.94, -0.275);
    parts.push(...held(move(sticks, bundle.clone().invert()), bundle, 'Dynamite'));
  }
  // Frozen where it settled: snow on the shoulders, ice on the back.
  parts.push(...both((s): Part[] => [[flesh(0.07, -0.02, 1.145, 0.19 * s, [1.1, 0.4, 0.9], 0, 12), snow], ...range(3).map((i): Part => [taper(V(-0.05 + i * 0.035, 1.02 - i * 0.02, 0.265 * s), V(-0.05 + i * 0.035, 0.9 - (i % 2) * 0.04, 0.275 * s), 0.013, 0.001, 6), ICE])]));
  for (let i = 0; i < 8; i++) parts.push(...shard(body(0.98 + roll(14) / 100, 2.5 + roll(130) / 100, 0.0), V(-1, 0.5 + roll(60) / 100, (roll(100) - 50) / 70), 0.13 + roll(12) / 100, 0.028 + roll(18) / 1000));
  return parts;
}

/** The brute's build, under a great deal of hair. */
function yeti(old: boolean): Part[] {
  const [coat, tip, deep] = old ? ['#5a3420', '#a8764a', '#1f0f08'] : ['#31506f', '#6d8fab', '#0c1624'];
  const hide: Stuff = [old ? '#8a6450' : '#445367', 0.6, 0, 0, 1.7];
  const horn: Stuff = old ? ['#8a7a5a', 0.5, 0, 0, 1.2] : ['#2a2420', 0.45, 0, 0, 1.2];
  const nail: Stuff = ['#1a1614', 0.35, 0, 0, 0.5];
  const shaded = (g: ReturnType<typeof loft>) => paint(g, coat, [tip, (p) => 0.6 * step(0.6, 1.35, p.y) + 0.2 * Math.sin(p.x * 40 + p.z * 31 + p.y * 23)], [deep, (p) => 0.85 - p.y * 1.5]);
  const hairy = (g: ReturnType<typeof loft>, n: number, long: number, thick = 0.028, where?: (p: Vector3) => boolean): Part[] => { const tufts = fur(g, n, long, thick, 0.75, where); return [[shaded(tufts), PELT], [shaded(g), PELT]]; };
  const parts: Part[] = [
    ...hairy(loft([[0.02, 0.45, 0, 0.24, 0.2], [0.03, 0.62, 0, 0.33, 0.29], [0.02, 0.85, 0, 0.36, 0.31], [-0.03, 1.08, 0, 0.42, 0.3], [-0.02, 1.22, 0, 0.27, 0.22]], { sides: 26, fine: 4 }), 235, 0.21, 0.036, (p) => p.y > 0.55 && !(p.x > 0.14 && Math.abs(p.z) < 0.17 && p.y > 0.62 && p.y < 1.12)),
    // Bare chest and belly.
    [flesh(0.26, 0.155, 0.78, 0, [0.9, 0.95, 0.85], 0, 20), hide], ...both((s): Part[] => [[flesh(0.145, 0.235, 0.98, 0.1 * s, [0.75, 0.8, 1], 0, 14), hide]]),
    ...hairy(lump([0.17, 0.18, 0.165], [], { around: 22, up: 16 }).translate(0.17, 1.29, 0), 90, 0.13, 0.022, (p) => p.x < 0.22 || p.y > 1.42),
    // A face like a gorilla's: brow, sunk eyes, wide jaw.
    [paint(lump([0.115, 0.15, 0.135], [
      [0.09, 0.055, 0, 0.05, 0.03], [0.1, -0.055, 0, 0.06, 0.05], [0.1, 0.0, 0, 0.028, 0.02], ...[1, -1].flatMap((s): Bump[] => [[0.09, 0.055, 0.06 * s, 0.04, 0.03], [0.1, 0.012, 0.05 * s, 0.028, -0.03], [0.09, -0.06, 0.06 * s, 0.05, 0.025], [0.125, -0.022, 0.016 * s, 0.012, -0.012]])],
      { around: 34, up: 26, front: 1.25 }), hide[0], ['#0c0a0c', (p) => 1.3 * Math.max(near(0.09, 0.01, 0.05, 0.04)(p), near(0.09, 0.01, -0.05, 0.04)(p))], [old ? '#c09a80' : '#6d8096', (p) => (p.x - 0.12) * 12]).translate(0.265, 1.265, 0), ['#fff', 0.6, 0, 0, 1.4]],
    [loft([[0.345, 1.185, -0.095, 0.012, 0.014], [0.405, 1.165, -0.045, 0.015, 0.02], [0.418, 1.16, 0, 0.015, 0.021], [0.405, 1.165, 0.045, 0.015, 0.02], [0.345, 1.185, 0.095, 0.012, 0.014]], { sides: 8 }), ['#3a1014', 0.3, 0, 0, 0.4]],
  ];
  parts.push(...both((s) => {
    const own: Part[] = [
      [ball(0.019, 0.352, 1.283, 0.05 * s, [1, 1, 1], 10), glow(old ? '#ff8a1e' : '#7fe0ff', 2)],
      [taper(V(0.405, 1.16, 0.052 * s), V(0.42, 1.24, 0.062 * s), 0.0165, 0.002, 7), ['#d8cda8', 0.35, 0, 0, 0.5]], [taper(V(0.413, 1.17, 0.022 * s), V(0.42, 1.135, 0.022 * s), 0.01, 0.002, 6), ['#d8cda8', 0.35, 0, 0, 0.5]],
      // Horns: a ram's, or one long and one snapped.
      ...(old && s < 0 ? [[loft([[0.16, 1.4, 0.13 * s, 0.055], [0.14, 1.45, 0.21 * s, 0.05], [0.14, 1.5, 0.25 * s, 0.045]], { sides: 11, ends: 'flat', shape: (_, t) => 1 + 0.07 * Math.sin(t * 25) }), horn] as Part]
        : [[loft(old ? [[0.16, 1.4, 0.13 * s, 0.055], [0.14, 1.46, 0.23 * s, 0.05], [0.17, 1.57, 0.31 * s, 0.038], [0.27, 1.66, 0.31 * s, 0.022], [0.36, 1.68, 0.27 * s, 0.003]] : [[0.16, 1.4, 0.12 * s, 0.06], [0.08, 1.47, 0.22 * s, 0.056], [-0.02, 1.4, 0.3 * s, 0.05], [0.02, 1.26, 0.33 * s, 0.038], [0.15, 1.21, 0.33 * s, 0.024], [0.25, 1.27, 0.33 * s, 0.003]], { sides: 12, fine: 5, shape: (_, t) => 1 + 0.07 * Math.sin(t * 60) }), horn] as Part]),
      // Arms to the knees.
      ...hairy(loft([[0, 1.13, 0.36 * s, 0.17], [0.03, 0.97, 0.47 * s, 0.155], [0.1, 0.77, 0.53 * s, 0.125], [0.19, 0.58, 0.52 * s, 0.135], [0.25, 0.44, 0.49 * s, 0.1]], { sides: 16 }), 88, 0.2, 0.034, (p) => p.y > 0.56),
      ...hand(V(0.25, 0.47, 0.49 * s), V(0.45, -1, -0.05 * s), V(0.35, 0.1, -1 * s), hide, { size: 1.95, claw: 0.03, curl: 0.8, nails: nail }),
      // Legs, and feet that leave the famous prints.
      ...hairy(loft([[0, 0.55, 0.17 * s, 0.17, 0.18], [0.04, 0.34, 0.2 * s, 0.15, 0.16], [0, 0.12, 0.22 * s, 0.12, 0.13]], { sides: 15 }), 50, 0.15, 0.034, (p) => p.y > 0.24),
      [loft([[-0.1, 0.05, 0.22 * s, 0.085, 0.05], [0.07, 0.085, 0.23 * s, 0.115, 0.085], [0.25, 0.05, 0.24 * s, 0.13, 0.048]], { sides: 13 }), hide],
      ...range(4).flatMap((i): Part[] => { const z = (0.24 + (i - 1.5) * 0.058) * s; return [[ball(0.036, 0.3 - Math.abs(i - 1) * 0.012, 0.035, z, [1.5, 0.85, 0.9], 9), hide], [taper(V(0.335, 0.045, z), V(0.395, 0.012, z), 0.018, 0.002, 6), nail]]; }),
    ];
    return own;
  }));
  if (old) {
    // What is left of an expedition: a rope, an ice axe and a boot.
    parts.push([tube([V(0.1, 1.24, -0.32), V(0.27, 1.02, -0.14), V(0.32, 0.8, 0.08), V(0.24, 0.62, 0.3), V(-0.05, 0.6, 0.4), V(-0.3, 0.8, 0.2), V(-0.34, 1.08, -0.08), V(-0.16, 1.27, -0.3), V(0.08, 1.25, -0.33)], 0.02, 0.02, 7, 4), ['#c8662a', 0.85, 0, 0, 1.6]],
      ...move(pick().map(([g, m]): Part => [g.scale(0.8, 0.8, 0.8), m]), new Matrix4().makeRotationY(Math.PI / 2).multiply(new Matrix4().makeRotationZ(0.9)).setPosition(-0.42, 1.0, 0.02)));
  } else {
    // Ice that has never melted.
    for (const [x, y, z, a, long] of [[-0.22, 1.22, 0.16, 0.4, 0.27], [-0.27, 1.16, 0.04, 0.1, 0.33], [-0.24, 1.2, -0.1, -0.25, 0.3], [-0.16, 1.27, -0.2, -0.6, 0.22], [-0.33, 1.0, 0.1, 0.35, 0.24], [-0.34, 0.95, -0.08, -0.3, 0.26], [-0.31, 1.04, -0.2, -0.7, 0.18], [-0.12, 1.28, 0.26, 0.8, 0.2]] as const) parts.push(...shard(V(x, y, z), V(-0.8, 1, a), long, 0.047));
  }
  return parts;
}

export const mine: Record<string, Foe> = {
  burrower: { build: 'bug', bulk: 1.05, looks: [() => burrower(false), () => burrower(true)] },
  miner: { build: 'person', looks: [() => miner(false), () => miner(true), () => miner(false, false)] },
  yeti: { build: 'brute', bulk: 1.35, looks: [() => yeti(false), () => yeti(true)] },
};
