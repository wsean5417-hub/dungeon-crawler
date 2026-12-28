/** Old Mother Root: a flower that has had visitors before, and still has what is left of them. And her vines. */
import { type BufferGeometry, Matrix4, type Vector3 } from 'three';
import { dice } from '../engine/random';
import { both, loft, lump, near, paint, range, type Ring, sheet, slab, step, tube } from './clay';
import type { Foe } from './foes';
import { ball, forge, glow, move, type Part, pin, type Stuff, taper, V } from './real';
import { MOTHER, STEM } from './joints';

/** What turns by itself: see the bones of `root` and `vine` in `rig.ts`. */
type Zone = 'low' | 'body' | 'neck' | 'bloom' | 'jaw' | 'heart' | 'barR' | 'barL' | 'armR' | 'armL' | 'guest' | 'stump' | 'top';
/** `about` is what the small movements of `pose.ts` know them by. */
const zone = (parts: Part[], name: Zone, about?: Vector3): Part[] => {
  if (about) pin(parts, about);
  for (const [g] of parts) g.userData.zone = name;
  return parts;
};
const put = (parts: Part[], x: number, y: number, z: number, yaw = 0, tilt = 0, roll = 0): Part[] =>
  move(parts, new Matrix4().makeRotationY(yaw).multiply(new Matrix4().makeRotationZ(tilt)).multiply(new Matrix4().makeRotationX(roll)).setPosition(x, y, z));
const along = (at: Vector3, way: Vector3, up = V(0, 1, 0)): Matrix4 => {
  const x = way.clone().normalize();
  const y = up.clone().addScaledVector(x, -up.dot(x)).normalize();
  return new Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(at);
};
/** A rounded tube through many points whose thickness is worked out along the way. */
const root = (points: Vector3[], thick: (t: number) => number, sides = 10, fine = 4, shape?: (a: number, t: number) => number) =>
  loft(points.map((p, i): Ring => [p.x, p.y, p.z, thick(i / (points.length - 1))]), { sides, fine, ...(shape && { shape }) });
const some = (seed: number) => { const roll = dice(seed); return (a: number, b: number) => a + ((b - a) * roll(1000)) / 1000; };
/** A pointed leaf or petal from `at` along `way`, facing `face`. `curl` bends its tip towards where it faces. */
function leaf(at: Vector3, way: Vector3, face: Vector3, long: number, wide: number, curl = 0.3, thick = 0.012, cup = 0.25, point = 1): ReturnType<typeof sheet> {
  const x = way.clone().normalize();
  const n = face.clone().addScaledVector(x, -face.dot(x)).normalize();
  const s = n.clone().cross(x);
  return sheet((u, v) => {
    const w = wide * Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.92) ** (0.8 * point)) ** 0.8;
    const k = (v - 0.5) * 2;
    return at.clone().addScaledVector(x, long * (u - curl * 0.3 * u * u)).addScaledVector(n, long * curl * u * u + cup * w * k * k).addScaledVector(s, w * k * 0.5);
  }, 9, 4, thick);
}

const BARK: Stuff = ['#fff', 0.88, 0, 0, 1.3];
const LEAF: Stuff = ['#fff', 0.55, 0, 0, 0.6];
const THORN: Stuff = ['#d8c79a', 0.5, 0, 0, 0.4];
const [WOOD, DEEP, MOSS] = ['#6e4d30', '#2e1d12', '#5d7a2c'];
const barky = (g: BufferGeometry, moss = 0.5, seed = 1): BufferGeometry => {
  g.computeVertexNormals();
  return paint(g, WOOD, [DEEP, (p) => 0.55 * (0.5 + 0.5 * Math.sin(Math.atan2(p.z, p.x) * 17 + p.y * 5 + seed))], ['#8d6a42', (p) => 0.4 * Math.max(0, Math.sin(p.y * 11 + p.x * 9 + seed))], [MOSS, (p) => moss * step(0.25, 0.9, Math.sin(p.x * 4.3 + seed) * Math.cos(p.z * 3.7 + seed) + 0.45 * Math.sin(p.y * 3.1))]);
};
const ridged = (deep = 1) => (a: number, t: number) => 1 + deep * (0.05 * Math.sin(a * 9 + t * 7) + 0.03 * Math.sin(a * 17 - t * 11));
const green = (g: BufferGeometry, light = '#5f9a34', dark = '#24501f'): BufferGeometry => paint(g, light, [dark, (p) => 0.5 + 0.5 * Math.sin(p.x * 21 + p.y * 17 + p.z * 19)]);

const flower = (at: Vector3, face: Vector3, r: number, light: string, dark: string): Part[] => {
  const how = along(at, face);
  return move([...range(6).map((i): Part => { const a = i * 1.0472; return [paint(leaf(V(0, Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2), V(0.25, Math.cos(a), Math.sin(a)), V(1, 0, 0), r, r * 0.75, 0.25, 0.012), light, [dark, (p) => 1 - Math.hypot(p.y, p.z) / (r * 0.6)]), LEAF]; }), [ball(r * 0.26, r * 0.12, 0, 0, [0.7, 1, 1], 12), glow('#ffd24a', 0.6)] as Part], how);
};
/** She has been knitting since before the temple. Never gets up. */
const rimOf = (seed: number, thick = 0.1) => barky(loft(range(29).map((i): Ring => { const a = (i / 28) * Math.PI * 2; const r = 0.4 + 0.025 * Math.sin(a * 3 + seed); return [0.02 + 0.015 * Math.sin(a * 5), Math.sin(a) * r * 1.08, Math.cos(a) * r, thick * (1 + 0.18 * Math.sin(a * 7 + seed))]; }), { sides: 11, fine: 3 }), 0.4, seed);

/** Roots all round, that dive into the floor before they are in anybody's way. */
const spread = (n: number, from: number, high: number, far: number, seed: number): Part[] => {
  const roll = some(seed);
  return range(n).flatMap((i): Part[] => {
    const a = (i / n) * Math.PI * 2 + roll(-0.16, 0.16);
    const long = far * roll(0.86, 1.08);
    const bend = roll(-0.4, 0.4);
    const p = (r: number, y: number, b: number) => V(Math.cos(a + b) * r, y, Math.sin(a + b) * r);
    const thick = roll(0.8, 1.15);
    return [[barky(root([p(from * 0.55, high, 0), p(from * 0.95, high * 0.6, 0), p(from * 1.25, 0.13, bend * 0.2), p((from + long) * 0.6, 0.06, bend * 0.6), p(long * 0.86, 0.02, bend), p(long, -0.07, bend * 1.2)], (t) => (0.21 - 0.17 * t ** 0.75) * thick, 8, 3, ridged(1.3)), 0.25, i), BARK]];
  });
};
/** A heart of sap, beating behind bars. Looks along x, about 0.36 wide. */
function heart(): Part[] {
  const body = lump([0.17, 0.25, 0.2], [[0, 0.24, 0, 0.09, -0.09], [0, 0.17, 0.12, 0.1, 0.05], [0, 0.17, -0.12, 0.1, 0.04], [0, -0.25, 0.03, 0.08, 0.06], [0.16, 0.03, -0.04, 0.07, 0.02]], { around: 24, up: 18, before: (p) => { if (p.y < 0) p.z *= 1 + p.y * 0.45; } });
  paint(body, '#ff4a1c', ['#ffb03a', near(0.17, 0.05, 0.02, 0.16)], ['#a80c1c', (p) => 0.9 * step(0.1, -0.24, p.y)], ['#a80c1c', (p) => 0.8 * step(0.75, 0.98, Math.sin(p.y * 26 + Math.sin(p.z * 22) * 1.4))]);
  // What it hangs from goes straight back into the dark.
  return [[body.translate(0.09, 0, 0), ['#fff', 0.35, 0, 1, 0.5]],
    ...([[0.03, 0.09], [0.03, -0.09]] as const).map(([x, z]): Part => [tube([V(x, 0.13, z), V(x - 0.07, 0.19, z * 1.1), V(x - 0.2, 0.2, z * 1.2)], 0.05, 0.045, 9, 3), ['#c81e1a', 0.35, 0, 0.35, 0.4]])];
}
const bars = (s: number): Part[] => [0.085, 0.25].map((k, i): Part => {
  const z = k * s;
  return [barky(root([V(-0.02, 0.4, z * 0.9), V(0.15, 0.22, z * 1.25), V(0.21, 0, z * 1.35), V(0.15, -0.24, z * 1.2), V(-0.02, -0.42, z * 0.8)], () => 0.036, 8, 4), 0.1, i), BARK];
});

/** `open` is with the bars flung wide, by as much as `rig.ts` does it. */
function mother(open: boolean): Part[] {
  const { heart: at, neck, bloom, armR, armL, guest } = MOTHER;
  const fat = 0.86;
  const bulb = loft(([[0, -0.05, 0, 0.62], [0, 0.18, 0, 0.98], [0, 0.55, 0, 1.12], [-0.02, 0.95, 0, 1.02], [-0.06, 1.3, 0, 0.66], [-0.1, 1.56, 0, 0.34], [-0.12, 1.8, 0, 0.24]] as Ring[]).map((r): Ring => [r[0], r[1], r[2], r[3]! * fat]), { sides: 36, fine: 4, shape: (a) => 1 + 0.022 * Math.cos(a * 10) });
  paint(bulb, '#b04a86', ['#f0c8a0', (p) => step(0.45, 0.05, p.y) * 0.8], ['#5c1c4e', (p) => 0.85 * step(0.72, 0.98, Math.cos(Math.atan2(p.z, p.x + 0.05) * 30))], ['#6f9a3a', (p) => step(1.15, 1.6, p.y)]);
  const body: Part[] = [[bulb, ['#fff', 0.42, 0, 0, 0.5]]];
  // Old skins peeling off it.
  for (const [i, a] of [1.0, 2.3, 3.5, 4.6, -1.0].entries()) {
    const skin = sheet((u, v) => { const y = 0.12 + v * (0.85 + 0.12 * (i % 2)); const b = a + (u - 0.5) * (1.1 - 0.75 * v * v); const r = ((y < 0.55 ? 0.93 + 0.23 * Math.sin((y / 0.55) * 1.57) : 1.16 - 0.35 * Math.max(0, y - 0.75) ** 1.3) + 0.03 + 0.1 * v ** 4) * fat; return V(Math.cos(b) * r, y, Math.sin(b) * r); }, 12, 9, 0.02);
    body.push([paint(skin, '#d8a878', ['#8a4a3a', (p) => 0.7 * step(0.5, 0.95, Math.cos(Math.atan2(p.z, p.x) * 36))], ['#f0d8a8', (p) => step(0.85, 1.15, p.y)]), ['#fff', 0.7, 0, 0, 0.6]]);
  }
  body.push(...put([[ball(0.4, -0.05, 0, 0, [0.35, 1.08, 1], 24), ['#120604', 1, 0, 0, 0.6]], [rimOf(4, 0.085), BARK]], at.x, at.y, 0, 0, 0.3));
  // Leaves like a ruff where the neck starts.
  for (const [i, a] of [0.75, 1.75, 2.75, 3.7, 4.6, 5.55].entries()) { const way = V(Math.cos(a), 0.75, Math.sin(a)); body.push([green(leaf(V(-0.1 + Math.cos(a) * 0.2, 1.36, Math.sin(a) * 0.2), way, V(-Math.cos(a) * 0.4, 1, -Math.sin(a) * 0.4), 0.86 + 0.1 * (i % 2), 0.5, -0.75, 0.02, 0.18), '#5f9a34', '#2c5a22'), LEAF]); }
  const stalk: Part = [paint(root([neck.clone().add(V(-0.02, -0.12, 0)), V(-0.25, neck.y + 0.35, 0.02), V(-0.28, bloom.y - 0.32, 0.0), V(-0.12, bloom.y - 0.02, 0), V(bloom.x - 0.2, bloom.y + 0.02, 0)], (t) => 0.225 - 0.05 * Math.sin(t * Math.PI), 16, 7, (a, t) => 1 + 0.03 * Math.sin(a * 7) + 0.03 * Math.sin(t * 50)), '#6f9a3a', ['#3a5c20', (p) => 0.6 * (0.5 + 0.5 * Math.sin(p.y * 24))]), ['#fff', 0.55, 0, 0, 0.8]];
  // The bloom: three rounds of petals, and a face that has put its make-up on.
  const head: Part[] = [];
  const rounds: [n: number, long: number, wide: number, back: number, lean: number, light: string, dark: string][] = [[13, 0.88, 0.47, -0.16, 0.18, '#ff7a2a', '#b81e4a'], [12, 0.72, 0.4, -0.07, 0.5, '#ffb03a', '#e0402a'], [15, 0.46, 0.22, 0.02, 0.85, '#ffe08a', '#f07a2a']];
  for (const [k, [n, long, wide, back, lean, light, dark]] of rounds.entries()) for (let i = 0; i < n; i++) {
    const a = ((i + k * 0.5) / n) * Math.PI * 2;
    const petal = leaf(V(back, Math.cos(a) * 0.3, Math.sin(a) * 0.3), V(lean, Math.cos(a), Math.sin(a)), V(1, 0, 0), long * (1 + 0.05 * Math.sin(i * 3)), wide, k ? 0.12 : -0.18, 0.02, 0.3, 0.9);
    head.push([paint(petal, light, [dark, (p) => 1.15 - (Math.hypot(p.y, p.z) - 0.25) / (long * 0.75)], [dark, (p) => 0.35 * step(0.6, 1, Math.sin(Math.atan2(p.z, p.y) * n * 5))]), ['#fff', 0.5, 0, 0, 0.35]]);
  }
  const mug = lump([0.3, 0.45, 0.46], [...[1, -1].flatMap((s): [number, number, number, number, number][] => [[0.24, 0.16, 0.18 * s, 0.13, 0.05], [0.24, -0.06, 0.28 * s, 0.12, 0.06]]), [0.28, 0.02, 0, 0.09, 0.09], [0.27, -0.22, 0, 0.17, 0.06]], { around: 36, up: 28, front: 1.2 });
  head.push([paint(mug, '#a8b84a', ['#e0607a', (p) => 0.75 * Math.max(near(0.28, -0.06, 0.29, 0.14)(p), near(0.28, -0.06, -0.29, 0.14)(p))], ['#6f8a2c', (p) => 0.45 * step(0.4, 0.95, Math.sin(p.y * 38 + p.z * 8) * Math.sin(p.z * 38))]), ['#fff', 0.6, 0, 0, 0.9]],
    ...both((s): Part[] => [
      [ball(0.115, 0.27, 0.13, 0.18 * s, [0.7, 1, 1], 20), ['#f4ecd2', 0.12, 0, 0, 0]], [ball(0.055, 0.345, 0.115, 0.165 * s, [0.4, 1.1, 1], 14), glow('#b8e02a', 0.8)], [ball(0.028, 0.365, 0.115, 0.163 * s, [0.4, 1.4, 0.8], 10), ['#0c0a08', 0.1, 0, 0, 0]],
      [sheet((u, v) => { const b = (u - 0.5) * 2.5; const t = 0.15 + v * 1.05; return V(0.265 + Math.sin(t) * Math.cos(b) * 0.1, 0.13 + Math.cos(t) * 0.132, (0.18 + Math.sin(t) * Math.sin(b) * 0.13 * s) * s); }, 14, 6, 0.024), ['#8a4aa8', 0.45, 0, 0, 0.4]],
      ...range(5).map((i): Part => { const b = (i - 1.6) * 0.42; const p = V(0.355 - Math.abs(b) * 0.045, 0.185 + 0.01 * Math.cos(b), (0.18 + Math.sin(b) * 0.115) * s); return [tube([p, p.clone().add(V(0.065, 0.02, Math.sin(b) * 0.05 * s)), p.clone().add(V(0.1, 0.09, Math.sin(b) * 0.1 * s))], 0.013, 0.003, 6, 4), ['#171018', 0.5, 0, 0, 0]]; }),
      [tube([V(0.3, 0.31, 0.06 * s), V(0.32, 0.36, 0.17 * s), V(0.25, 0.33, 0.3 * s)], 0.022, 0.01, 7, 4), ['#5a2a4a', 0.7, 0, 0, 0.6]],
    ]),
    // Lips, teeth, and a beauty spot.
    [ball(0.2, 0.25, -0.21, 0, [0.6, 0.5, 1.1], 22), ['#2a0612', 0.6, 0, 0, 0.3]],
    [root([V(0.25, -0.17, 0.24), V(0.36, -0.115, 0.13), V(0.4, -0.13, 0), V(0.36, -0.115, -0.13), V(0.25, -0.17, -0.24)], (t) => 0.024 + 0.036 * Math.sin(t * Math.PI), 13, 7), ['#e01238', 0.18, 0, 0, 0.15]],
    ...range(7).map((i): Part => { const z = (i - 3) * 0.052; const x = 0.385 - Math.abs(i - 3) * 0.016; return [taper(V(x - 0.02, -0.15, z), V(x, -0.235 + (i % 2) * 0.02, z), 0.025, 0.002, 8), ['#f2ead0', 0.3, 0, 0, 0.1]]; }), 
    [ball(0.017, 0.33, -0.06, 0.2, [0.6, 1, 1], 9), ['#1a0c10', 0.4, 0, 0, 0]]);
  const chin: Part[] = [
    [root([V(0.25, -0.19, 0.24), V(0.355, -0.3, 0.13), V(0.39, -0.325, 0), V(0.355, -0.3, -0.13), V(0.25, -0.19, -0.24)], (t) => 0.024 + 0.045 * Math.sin(t * Math.PI), 13, 7), ['#e01238', 0.18, 0, 0, 0.15]],
    ...range(6).map((i): Part => { const z = (i - 2.5) * 0.052; const x = 0.375 - Math.abs(i - 2.5) * 0.016; return [taper(V(x - 0.02, -0.295, z), V(x - 0.005, -0.215, z), 0.022, 0.002, 8), ['#f2ead0', 0.3, 0, 0, 0.1]]; }),
  ];
  const tilted = (parts: Part[]) => put(parts, bloom.x, bloom.y, 0, 0, -0.2, 0.08);
  // One tendril for the guests, wrapped round what the last one left, and one that beckons.
  const skin = (g: BufferGeometry) => paint(g, '#5f8a34', ['#2f4f1e', (p) => 0.6 * (0.5 + 0.5 * Math.sin(p.y * 22 + p.x * 17))], ['#b04a86', (p) => 0.5 * step(0.6, 1, Math.sin(p.x * 11 + p.y * 9))]);
  const coil = range(13).map((i) => { const a = 2.4 + i * 0.75; const k = i / 12; return V(guest.x + Math.cos(a) * (0.3 - 0.02 * k), guest.y - 0.23 + 0.17 * k, guest.z + Math.sin(a) * (0.3 - 0.02 * k)); });
  const [ry, ly] = [armR.y, armL.y];
  const holds: Part[] = [[skin(root([armL.clone().add(V(-0.05, -0.04, 0.12)), V(-0.12, ly + 0.26, -0.62), V(-0.16, ly + 0.2, -0.96), V(-0.02, guest.y - 0.28, guest.z - 0.02), ...coil.slice(1)], (k) => 0.115 - 0.068 * k, 10, 4)), ['#fff', 0.55, 0, 0, 0.9]],
    [green(leaf(V(-0.15, ly + 0.28, -0.8), V(-0.5, 0.6, -0.4), V(0.4, 1, 0), 0.34, 0.2, 0.3)), LEAF]];
  const beck: Part[] = [[skin(root([armR.clone().add(V(-0.05, -0.04, -0.12)), V(-0.1, ry + 0.3, 0.62), V(0.02, ry + 0.24, 0.96), V(0.2, ry + 0.52, 1.1), V(0.26, ry + 0.86, 1.08), V(0.44, ry + 1.02, 1.04), V(0.6, ry + 0.88, 1.02), V(0.54, ry + 0.74, 1.03), V(0.46, ry + 0.8, 1.03)], (k) => 0.115 - 0.078 * k, 11, 5)), ['#fff', 0.55, 0, 0, 0.9]],
    [green(leaf(V(-0.1, ry + 0.3, 0.62), V(-0.4, 0.7, 0.4), V(0.4, 1, 0), 0.34, 0.2, 0.3)), LEAF], [green(leaf(V(0.22, ry + 0.66, 1.08), V(-0.5, 0.3, 0.6), V(0.4, 1, 0), 0.3, 0.18, 0.3)), LEAF]];
  const cage = (s: number): Part[] => {
    const parts = put(bars(s), at.x, at.y, 0, 0, 0.3);
    const hinge = new Matrix4().makeTranslation(at.x, at.y, MOTHER.hinge * s);
    return open ? move(parts, hinge.clone().multiply(new Matrix4().makeRotationY(-MOTHER.wide * s)).multiply(hinge.clone().invert())) : parts;
  };
  return [
    ...zone(spread(11, 0.72, 0.22, 1.42, 11), 'low', V(0, 0, 0)), ...zone(body, 'body', V(0, 0.5, 0)), ...zone([stalk], 'neck'),
    ...zone(tilted(head), 'bloom', V(0, 3, 0)), ...zone(tilted(chin), 'jaw', V(0, 3, 0)),
    ...zone(put(heart(), at.x, at.y, 0, 0, 0.3), 'heart', V(9, 0.8, 0)), ...zone(cage(1), 'barR', V(0, 0.5, 0)), ...zone(cage(-1), 'barL', V(0, 0.5, 0)),
    ...zone(beck, 'armR', V(0, 2, 3)), ...zone(holds, 'armL', V(0, 2, -3)), ...zone(put(helmet(), guest.x, guest.y, guest.z, 0.35, -0.12, 0.1), 'guest', V(0, 2, -3)),
  ];
}
/** Somebody left it. Something has moved in. */
const helmet = (): Part[] => [[ball(0.235, 0, 0, 0, [1.06, 1.05, 1], 22), ['#c8562a', 0.4, 0.1, 0, 0.4]], [ball(0.205, 0.062, -0.01, 0, [1, 0.78, 0.95], 20), ['#0b0f12', 0.06, 0.9, 0, 0]], [slab(0.4, 0.03, 0.1, -0.02, 0.236, 0, 0.012), ['#e6e0d0', 0.5, 0.1, 0, 0.3]], ...both((s): Part[] => [[taper(V(0, 0, 0.21 * s), V(0, 0, 0.265 * s), 0.075, 0.065, 14), ['#4a4d52', 0.5, 0.6, 0, 0.3]]]),
  ...flower(V(0.0, 0.25, 0.08), V(0.3, 1, 0.3), 0.12, '#f4e8f0', '#d0307a')];

/** Slabs that something came up through, low enough to walk over. */
function rubble(r: number, n: number, seed: number): Part[] {
  const roll = some(seed);
  return [[paint(lump([r * 1.15, 0.05, r * 1.15], [], { around: 20, up: 8 }), '#3a2a1a', ['#54402a', (p) => Math.sin(p.x * 30) * Math.sin(p.z * 27)]), ['#fff', 0.98, 0, 0, 2]],
    ...range(n).map((i): Part => { const a = (i / n) * Math.PI * 2 + roll(-0.2, 0.2); const far = r * roll(0.98, 1.2); const s = roll(0.12, 0.2); return [slab(s * 0.8, 0.05, s * 1.35, 0, 0, 0, 0.014).rotateZ(roll(0.15, 0.5)).rotateY(-a).translate(Math.cos(a) * far, 0.03 + s * 0.08, Math.sin(a) * far), [['#6d6a56', '#7a7560', '#5f5d4a'][i % 3]!, 0.88, 0, 0, 1.4]]; })];
}
/** Comes up through the floor and leans over to x. In two pieces, for when it is cut. */
function vine(seed: number, bloom: string): Part[] {
  const roll = some(seed);
  const swing = roll(-0.1, 0.1);
  const high = 1.5;
  const c = STEM.cut;
  const low = [V(0, -0.75, 0), V(0, -0.35, 0), V(-0.02, -0.05, 0), V(-0.07, high * 0.2, swing * 0.6), c.clone()];
  const up = [c.clone(), V(0.01, high * 0.58, -swing), V(-0.02, high * 0.84, swing * 0.6), V(0.12, high * 1.0, swing), V(0.32, high * 0.95, swing * 0.6), V(0.41, high * 0.78, 0.02), V(0.32, high * 0.69, -0.04), V(0.22, high * 0.76, 0.0)];
  const skin = (g: BufferGeometry) => paint(g, '#4d7a2c', ['#29481b', (p) => 0.6 * (0.5 + 0.5 * Math.sin(p.y * 26 + p.x * 14))], ['#7a4a6a', (p) => 0.55 * step(0.5, 0.95, Math.sin(p.y * 9 + p.z * 12))]);
  const stuff: Stuff = ['#fff', 0.55, 0, 0, 1];
  const thorns = (points: Vector3[], n: number, r: (k: number) => number): Part[] => range(n).map((i): Part => { const k = ((i + 0.8) / (n + 1)) * (points.length - 1); const j = Math.min(points.length - 2, Math.floor(k)); const p = points[j]!.clone().lerp(points[j + 1]!, k - j); const way = points[j + 1]!.clone().sub(points[j]!).normalize(); const o = V(Math.cos(i * 2.2), 0.2, Math.sin(i * 2.2)); o.addScaledVector(way, -o.dot(way)).normalize(); const f = r(k / (points.length - 1)); return [taper(p.clone().addScaledVector(o, f * 0.6), p.clone().addScaledVector(o, f + 0.09).addScaledVector(way, 0.04), 0.028, 0.002, 6), THORN]; });
  const sap = (s: number): Part[] => [[ball(0.142, c.x, c.y + 0.012 * s, c.z, [0.92, 0.12, 0.92], 16), ['#d9e08a', 0.4, 0, 0, 0.5]]];
  const wide = (k: number) => 0.142 - 0.085 * k;
  const stump: Part[] = [[skin(root(low, (k) => 0.165 - 0.023 * k, 11, 3)), stuff], ...thorns(low.slice(2), 3, () => 0.14), ...sap(1)];
  const top: Part[] = [[skin(root(up, wide, 11, 4)), stuff], ...thorns(up, 11, wide), ...sap(-1)];
  for (const [i, h] of [0.52, 0.66, 0.82].entries()) { const s = i % 2 ? 1 : -1; top.push([green(leaf(V(-0.02 + 0.02 * i, high * h, (i === 1 ? -swing : swing) * 0.6 + 0.08 * s), V(0.25, 0.35, s), V(0.2, 1, 0.1), 0.34, 0.2, 0.4)), LEAF]); }
  top.push(...flower(V(0.2, high * 0.79, 0), V(0.4, 0.5, 0.75), 0.13, bloom, '#ffd23a'));
  return [...zone(rubble(0.25, 9, seed), 'low', V(0, 0, 0)), ...zone(stump, 'stump'), ...zone(top, 'top')];
}

const once = <T>(make: () => T) => { let made: T | undefined; return () => (made ??= make()); };
/** The helmet by itself, for when nobody holds it any more. */
export const helmetShape = once(() => forge(move(helmet(), new Matrix4().makeScale(MOTHER.size, MOTHER.size, MOTHER.size))));
/** As big as a fist, and just as hard. */
export const seedShape = once(() => forge([[paint(lump([0.13, 0.1, 0.1], [], { around: 14, up: 10 }), '#7a4a24', ['#3a2010', (p) => 0.8 * step(0.4, 0.9, Math.sin(p.y * 60 + p.z * 40))]), ['#fff', 0.6, 0, 0, 0.8]], [taper(V(0.1, 0, 0), V(0.2, 0.02, 0), 0.03, 0.002, 6), THORN]]));
/** One thorny loop of root, about as high as a knee, for what breaks out of the floor. */
export const loopShape = once(() => {
  const points = [V(-0.3, -0.12, 0.04), V(-0.2, 0.22, 0), V(0.02, 0.4, -0.03), V(0.2, 0.2, 0.02), V(0.32, -0.12, 0.05)];
  return forge([[barky(root(points, (k) => 0.05 + 0.035 * Math.sin(k * Math.PI), 8, 4, ridged(1.2)), 0.3, 2), BARK], ...range(6).map((i): Part => { const k = 0.7 + i * 0.5; const j = Math.floor(k); const p = points[j]!.clone().lerp(points[Math.min(4, j + 1)]!, k - j); const o = V(Math.cos(i * 1.9) * 0.4, 1, Math.sin(i * 2.4)).normalize(); return [taper(p.clone().addScaledVector(o, 0.03), p.clone().addScaledVector(o, 0.17), 0.03, 0.002, 5), THORN]; })]);
});

export const mothers: Record<string, Foe> = {
  root: { build: 'bloom', size: MOTHER.size, bulk: 1.8, looks: [() => mother(false), () => mother(true)], world: 'jungle' },
  vine: { build: 'creeper', size: 1, bulk: 1.1, looks: [() => vine(3, '#d8481e'), () => vine(8, '#e8a0c8')], world: 'jungle' },
};
