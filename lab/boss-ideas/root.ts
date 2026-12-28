/** Old Mother Root, twice: a grandmother grown out of a stump, and a flower that has had visitors before. */
import { type BufferGeometry, TorusGeometry, type Vector3 } from 'three';
import { both, loft, lump, near, paint, push, range, type Ring, sheet, step, tube } from '../../src/render/clay';
import { ball, glow, move, type Part, slab, type Stuff, taper, V } from '../../src/render/real';
import { along, BRASS, leaf, put, root, some } from './tools';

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

/** Roots all round, that dive into the floor at the end. */
const spread = (n: number, from: number, high: number, far: number, seed: number, moss = 0.45): Part[] => {
  const roll = some(seed);
  return range(n).flatMap((i): Part[] => {
    const a = (i / n) * Math.PI * 2 + roll(-0.16, 0.16);
    const long = far * roll(0.82, 1.1);
    const bend = roll(-0.4, 0.4);
    const p = (r: number, y: number, b: number) => V(Math.cos(a + b) * r, y, Math.sin(a + b) * r);
    const thick = roll(0.8, 1.15);
    const parts: Part[] = [[barky(root([p(from * 0.55, high, 0), p(from * 0.95, high * 0.6, 0), p(from * 1.3, 0.2, bend * 0.2), p((from + long) * 0.62, 0.1, bend * 0.6), p(long * 0.86, 0.07, bend), p(long, -0.05, bend * 1.2)], (t) => (0.24 - 0.2 * t ** 0.75) * thick, 12, 5, ridged(1.3)), moss, i), BARK]];
    if (i % 2) parts.push([barky(root([p((from + long) * 0.56, 0.1, bend * 0.5), p((from + long) * 0.66, 0.07, bend * 0.6 + 0.16), p(long * 0.84, -0.04, bend + 0.34)], (t) => 0.08 - 0.05 * t, 8, 4), moss, i), BARK]);
    return parts;
  });
};
/** A heart of sap, beating behind some ribs, or with those torn open. Looks along x, about 0.36 wide. */
function heart(open: boolean, rim: (a: number) => Part[0], rib: Stuff): Part[] {
  const body = lump([0.17, 0.25, 0.2], [[0, 0.24, 0, 0.09, -0.09], [0, 0.17, 0.12, 0.1, 0.05], [0, 0.17, -0.12, 0.1, 0.04], [0, -0.25, 0.03, 0.08, 0.06], [0.16, 0.03, -0.04, 0.07, 0.02]], { around: 30, up: 24, before: (p) => { if (p.y < 0) p.z *= 1 + p.y * 0.45; } });
  paint(body, '#ff4a1c', ['#ffb03a', near(0.17, 0.05, 0.02, 0.16)], ['#a80c1c', (p) => 0.9 * step(0.1, -0.24, p.y)], ['#a80c1c', (p) => 0.8 * step(0.75, 0.98, Math.sin(p.y * 26 + Math.sin(p.z * 22) * 1.4))]);
  const cage = (z: number, bow: number): Part => {
    // Torn ones curl back to their own side.
    const s = Math.sign(z) || 1;
    return open
      ? [barky(root([V(0.0, 0.36, z * 1.5), V(0.16, 0.3, z * 1.6 + 0.07 * s), V(0.3, 0.27, z * 1.7 + 0.2 * s), V(0.3, 0.38, z * 1.7 + 0.3 * s)], (t) => 0.045 - 0.034 * t, 8, 5), 0.1), rib]
      : [barky(root([V(-0.02, 0.4, z * 0.9), V(0.15, 0.22, z * 1.25), V(0.2 + bow, 0, z * 1.35), V(0.15, -0.24, z * 1.2), V(-0.02, -0.42, z * 0.8)], () => 0.034, 8, 5), 0.1), rib];
  };
  return [
    [ball(0.4, -0.05, 0, 0, [0.35, 1.08, 1], 28), ['#120604', 1, 0, 0, 0.6]], [rim(0), BARK],
    [body.translate(0.09, 0, 0), ['#fff', 0.35, 0, open ? 1.1 : 0.85, 0.5]],
    ...([[0.1, 0.07], [0.1, -0.1], [0.06, 0.16]] as const).map(([x, z]): Part => [tube([V(x, 0.15, z), V(x + 0.01, 0.24, z * 1.2), V(x - 0.06, 0.32, z * 1.4), V(x - 0.18, 0.37, z * 1.5)], 0.04, 0.03, 9, 4), ['#c81e1a', 0.35, 0, 0.35, 0.4]]),
    ...[-0.24, -0.08, 0.09, 0.25].map((z, i) => cage(z, i % 2 ? 0.02 : 0)),
    ...(open ? [-0.24, 0.02, 0.24].map((z): Part => [barky(root([V(0.0, -0.4, z), V(0.12, -0.32, z * 1.2), V(0.2, -0.26, z * 1.3 + 0.02)], (t) => 0.045 - 0.03 * t, 8, 4), 0.1), rib]) : []),
  ];
}
const rimOf = (seed: number, thick = 0.1) => () => barky(loft(range(29).map((i): Ring => { const a = (i / 28) * Math.PI * 2; const r = 0.4 + 0.025 * Math.sin(a * 3 + seed); return [0.02 + 0.015 * Math.sin(a * 5), Math.sin(a) * r * 1.08, Math.cos(a) * r, thick * (1 + 0.18 * Math.sin(a * 7 + seed))]; }), { sides: 11, fine: 3 }), 0.4, seed);

/** Long fingers of root, spread a little, from the wrist at the origin along x. The palm looks down. */
const claw = (size: number, curl: number, seed = 1): Part[] => put([
  [barky(loft([[-0.08, 0, 0, 0.1, 0.09], [0.08, 0, 0, 0.13, 0.08], [0.2, 0, 0, 0.14, 0.065]], { sides: 13, fine: 3, shape: ridged() }), 0.3, seed), BARK],
  ...[-1.5, -0.5, 0.5, 1.5].map((k): Part => { const z = k * 0.075; const f = k * 0.09; const long = 1 - Math.abs(k) * 0.12; return [barky(root([V(0.16, 0, z), V(0.16 + 0.2 * long, 0.045, z + f), V(0.16 + 0.37 * long, -0.1 * curl, z + f * 1.6), V(0.16 + 0.48 * long, -0.27 * curl, z + f * 1.7)], (t) => 0.05 - 0.036 * t, 9, 5, (_, t) => 1 + 0.16 * Math.sin(t * 19)), 0.2, seed + k), BARK]; }),
  [barky(root([V(0.0, 0, 0.1), V(0.1, -0.02, 0.2), V(0.22, -0.08 * curl, 0.24)], (t) => 0.05 - 0.03 * t, 9, 4), 0.2, seed), BARK],
].map(([g, m]): Part => [(g as BufferGeometry).scale(size, size, size), m as Stuff]), 0, 0, 0);

const flower = (at: Vector3, face: Vector3, r: number, light: string, dark: string): Part[] => {
  const how = along(at, face);
  return move([...range(6).map((i): Part => { const a = i * 1.0472; return [paint(leaf(V(0, Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2), V(0.25, Math.cos(a), Math.sin(a)), V(1, 0, 0), r, r * 0.75, 0.25, 0.012), light, [dark, (p) => 1 - Math.hypot(p.y, p.z) / (r * 0.6)]), LEAF]; }), [ball(r * 0.26, r * 0.12, 0, 0, [0.7, 1, 1], 12), glow('#ffd24a', 0.6)] as Part], how);
};

/** She has been knitting since before the temple. Never gets up. */
export function rootA(open: boolean): Part[] {
  const trunk = loft([[-0.05, -0.05, 0, 1.0, 0.92], [-0.05, 0.25, 0, 0.82, 0.76], [-0.03, 0.7, 0, 0.66, 0.6], [0.0, 1.2, 0, 0.62, 0.56], [-0.02, 1.7, 0, 0.7, 0.56], [-0.04, 2.0, 0, 0.62, 0.5], [0.0, 2.2, 0, 0.42, 0.4]], { sides: 72, fine: 7, shape: ridged(1.1) });
  const parts: Part[] = [[barky(trunk, 0.35), BARK], ...spread(13, 0.95, 0.5, 2.35, 4)];
  // What she lives on.
  parts.push(...put(heart(open, rimOf(1, 0.11), BARK), 0.53, 1.22, 0, 0, 0.06));
  // The head: a burl with a face, older than the rest.
  const [hx, hy] = [0.12, 2.52];
  const skull = lump([0.5, 0.5, 0.52], [
    ...both((s) => [[0.42, 0.2, 0.2 * s, 0.17, 0.09], [0.47, 0.03, 0.2 * s, 0.1, -0.12], [0.4, -0.14, 0.27 * s, 0.13, 0.1], [0.3, -0.3, 0.2 * s, 0.13, -0.05]] as unknown as Part[]) as unknown as [number, number, number, number, number][],
    [0.44, 0.16, 0, 0.09, 0.05], [0.46, -0.24, 0, 0.16, 0.05], [0.4, -0.42, 0, 0.15, 0.12],
  ], { around: 60, up: 46, front: 1.25 });
  barky(skull, 0.2, 2);
  paint(skull, '#a9a888', ['#5f6248', (p) => 0.75 * step(0.35, 0.95, Math.sin(p.z * 34 + Math.sin(p.y * 13) * 1.8))], ['#7f9a58', (p) => 0.6 * step(0.1, 0.8, Math.sin(p.y * 9 + p.z * 5))], [DEEP, (p) => 0.9 * Math.max(near(0.42, 0.03, 0.2, 0.15)(p), near(0.42, 0.03, -0.2, 0.15)(p))], [MOSS, (p) => step(0.05, -0.25, p.x) * 0.8]);
  const face: Part[] = [[skull, BARK],
    // A nose like a parsnip.
    [paint(root([V(0.4, 0.16, 0), V(0.58, 0.05, 0), V(0.76, -0.03, 0.02), V(0.93, -0.07, 0.0), V(1.08, -0.03, -0.03)], (t) => 0.085 - 0.062 * t, 14, 7, (_, t) => 1 + 0.09 * Math.sin(t * 34)), '#a9a888', ['#5f6248', (p) => 0.6 * (0.5 + 0.5 * Math.sin(p.x * 60))]), BARK],
    // It still sprouts, in spring.
    [green(leaf(V(0.9, -0.05, 0.0), V(0.5, 1, 0.35), V(-0.3, 0.3, 1), 0.2, 0.12, 0.2, 0.012)), LEAF], [green(leaf(V(0.98, -0.04, -0.01), V(0.8, 0.7, -0.5), V(-0.3, 0.6, 0.6), 0.15, 0.09, 0.2, 0.012), '#8ab848', '#4a7a28'), LEAF],
    ...both((s): Part[] => [
      [ball(0.098, 0.4, 0.035, 0.2 * s, [0.8, 1, 1], 20), glow('#ffc23a', 1.5)], [ball(0.04, 0.476, 0.02, 0.19 * s, [0.5, 1.25, 0.8], 12), ['#1c0a04', 0.2, 0, 0, 0]],
      [barky(root([V(0.53, 0.165, 0.045 * s), V(0.56, 0.215, 0.17 * s), V(0.5, 0.2, 0.31 * s), V(0.37, 0.13, 0.41 * s)], (t) => 0.062 - 0.03 * t, 10, 5, ridged(2)), 0.9, 3), BARK],
      // Glasses, bent from a twig, with drops of resin for lenses.
      [new TorusGeometry(0.152, 0.019, 9, 32).rotateY(Math.PI / 2).rotateY(-0.12 * s).translate(0.62, 0.025, 0.205 * s), ['#c39a5a', 0.6, 0, 0, 0.8]], [tube([V(0.6, 0.05, 0.35 * s), V(0.42, 0.08, 0.5 * s), V(0.08, 0.06, 0.55 * s)], 0.017, 0.015, 7, 4), ['#c39a5a', 0.6, 0, 0, 0.8]],
      [barky(root([V(0.47, -0.2, 0.2 * s), V(0.49, -0.27, 0.27 * s), V(0.42, -0.38, 0.29 * s)], () => 0.022, 7, 4), 0), BARK],
    ]),
    [tube([V(0.62, 0.05, 0.06), V(0.655, 0.085, 0), V(0.62, 0.05, -0.06)], 0.017, 0.017, 7, 4), ['#c39a5a', 0.6, 0, 0, 0.8]],
    // Not pleased: a split in the bark, with splinters along it.
    [ball(0.2, 0.36, -0.29, 0, [0.62, 0.26, 1.15], 20), ['#120a06', 0.95, 0, 0, 0]],
    ...[1, -1].map((k): Part => [paint(root([V(0.35, -0.36, 0.27), V(0.45, -0.3 + 0.012 * k, 0.15), V(0.49, -0.275 + 0.03 * k, 0), V(0.45, -0.3 + 0.012 * k, -0.15), V(0.35, -0.36, -0.27)], (t) => 0.02 + 0.012 * Math.sin(t * Math.PI), 9, 5, (_, t) => 1 + 0.25 * Math.sin(t * 45 + k)), '#7d7c60', [DEEP, (p) => 0.4 * (0.5 + 0.5 * Math.sin(p.z * 70))]), BARK]),
    ...[-0.13, -0.05, 0.04, 0.12].map((z, i): Part => [taper(V(0.475 - Math.abs(z) * 0.2, -0.255 - Math.abs(z) * 0.12, z), V(0.475 - Math.abs(z) * 0.2, -0.315 - (i % 2) * 0.012 - Math.abs(z) * 0.12, z + 0.006), 0.022, 0.003, 6), ['#cbb888', 0.7, 0, 0, 0.8]]),
  ];
  // Moss parted in the middle, a bun of wound roots, and her needles through it.
  const hair = push(lump([0.56, 0.42, 0.6], range(26).map((i) => { const a = i * 2.4; const y = 0.4 - (i % 5) * 0.09; return [Math.cos(a) * 0.45, y, Math.sin(a) * 0.5, 0.1, 0.035] as [number, number, number, number, number]; }), { around: 46, up: 30 }), []);
  face.push([green(hair.translate(-0.13, 0.17, 0), '#6d8a30', '#3a5520'), ['#fff', 0.95, 0, 0, 1.8]],
    ...both((s): Part[] => range(4).map((i): Part => [green(root([V(0.18 - i * 0.12, 0.2, 0.5 * s), V(0.17 - i * 0.13, -0.05, 0.585 * s), V(0.14 - i * 0.14, -0.3 - 0.05 * (i % 2), 0.56 * s), V(0.17 - i * 0.15, -0.46 - 0.07 * (i % 2), 0.6 * s)], (t) => 0.062 - 0.035 * t, 8, 6, (a, t) => 1 + 0.16 * Math.sin(t * 30 + a)), '#7d9838', '#41601f'), ['#fff', 0.95, 0, 0, 1.6]])));
  const bun = V(-0.2, 0.72, 0);
  face.push([ball(0.27, bun.x, bun.y, bun.z, [1, 0.9, 1], 22), ['#3a2616', 0.95, 0, 0, 1]],
    [barky(root(range(60).map((i) => { const t = i / 59; const up = 1.35 - 2.7 * t; const a = i * 0.75; return V(bun.x + Math.cos(up) * Math.cos(a) * 0.275, bun.y + Math.sin(up) * 0.25, bun.z + Math.cos(up) * Math.sin(a) * 0.275); }), () => 0.045, 8, 3), 0.7, 5), BARK],
    ...both((s): Part[] => { const a = V(bun.x + 0.16, bun.y - 0.32, bun.z + 0.5 * s); const b = V(bun.x - 0.12, bun.y + 0.4, bun.z - 0.56 * s); return [[taper(a, b, 0.012, 0.026, 9), ['#e6d9b4', 0.35, 0, 0, 0.3]], [ball(0.06, b.x, b.y, b.z, [1, 1, 1], 14), BRASS]]; }),
    ...flower(V(0.18, 0.5, 0.42), V(0.6, 0.6, 0.6), 0.19, '#f4e8f0', '#d0307a'), ...flower(V(0.02, 0.42, 0.57), V(0.15, 0.4, 1), 0.15, '#ffb43a', '#d8481e'), ...flower(V(0.27, 0.56, 0.2), V(0.8, 0.7, 0.2), 0.13, '#ffb43a', '#d8481e'));
  parts.push(...put(face, hx, hy, 0, 0, -0.1));
  // A shawl, moss, all her own work, held by a drop of amber.
  const wrap = (u: number, v: number) => {
    const gap = 0.36 + 0.55 * v;
    const a = gap + (Math.PI * 2 - 2 * gap) * u;
    const w = 1 + 0.035 * Math.sin(u * 34) * v;
    const [rx, rz] = [0.5 + 0.35 * Math.sin(v * 1.9), 0.56 + 0.46 * Math.sin(v * 1.75)];
    return V(-0.04 + Math.cos(a) * rx * w, 2.16 - v * (0.78 + 0.16 * Math.sin(u * Math.PI)) + 0.1 * Math.cos(a) * (1 - v), Math.sin(a) * rz * w);
  };
  const shawl = sheet(wrap, 84, 24, 0.045);
  parts.push([paint(shawl, '#7a9a3a', ['#c8662a', (p) => (Math.sin(p.y * 27) > 0.55 ? 0.85 : 0)], ['#38521e', (p) => 0.55 * (0.5 + 0.5 * Math.sin(Math.atan2(p.z, p.x) * 60) * Math.sin(p.y * 80))]), ['#fff', 0.95, 0, 0, 1.4]],
    ...range(44).map((i): Part => { const p = wrap((i + 0.5) / 44, 1); return [taper(p, p.clone().add(V(0, -0.15, 0)), 0.025, 0.012, 6), i % 2 ? ['#c8662a', 0.95, 0, 0, 1] : ['#7a9a3a', 0.95, 0, 0, 1]]; }),
    [ball(0.09, 0.47, 2.03, 0, [0.6, 1.15, 1], 16), glow('#ff9a1e', 0.9)], [new TorusGeometry(0.1, 0.022, 8, 22).rotateY(Math.PI / 2).translate(0.465, 2.03, 0), BRASS]);
  // One hand gives the orders, and the other has its fingers in the floor.
  const limb = (points: Vector3[], seed: number): Part => [barky(root(points, (t) => 0.2 - 0.085 * t, 16, 7, ridged(1.6)), 0.5, seed), BARK];
  const [ha, hb] = [V(0.55, 2.3, -1.42), V(1.32, 0.42, 0.98)];
  parts.push(limb([V(-0.05, 1.8, -0.55), V(0.02, 1.62, -0.95), V(0.22, 1.72, -1.28), ha], 2), ...move(claw(1.15, 0.55, 2), along(ha, V(0.3, 1, 0.02), V(-1, 0.3, 0))));
  parts.push(limb([V(-0.05, 1.8, 0.55), V(0.15, 1.42, 1.0), V(0.7, 0.98, 1.15), hb], 3), ...move(claw(1.05, 0.75, 3), along(hb, V(0.55, -0.75, -0.05), V(0.8, 0.55, 0))), ...rubble(1.62, 0.95, 0.3, 9, 7));
  return parts;
}

/** Slabs that something came up through. */
export function rubble(x: number, z: number, r: number, n: number, seed: number): Part[] {
  const roll = some(seed);
  return [[paint(lump([r * 1.15, 0.09, r * 1.15], range(7).map((i) => [Math.cos(i) * r * 0.8, 0.05, Math.sin(i) * r * 0.8, r * 0.4, 0.04] as [number, number, number, number, number]), { around: 24, up: 10 }), '#3a2a1a', ['#54402a', (p) => Math.sin(p.x * 30) * Math.sin(p.z * 27)]).translate(x, 0.0, z), ['#fff', 0.98, 0, 0, 2]],
    ...range(n).map((i): Part => { const a = (i / n) * Math.PI * 2 + roll(-0.2, 0.2); const far = r * roll(0.95, 1.25); const s = roll(0.13, 0.24); return [slab(s * 0.8, 0.07, s * 1.35, 0, 0, 0, 0.018).rotateZ(roll(0.3, 0.85)).rotateY(-a).translate(x + Math.cos(a) * far, 0.05 + s * 0.16, z + Math.sin(a) * far), [['#6d6a56', '#7a7560', '#5f5d4a'][i % 3]!, 0.88, 0, 0, 1.4]]; })];
}
/** Comes up through the floor and leans over to x, or has been cut down to a stump, with the rest of it beside. */
export function vine(seed: number, high: number, cut: boolean, bloom = '#d8481e'): Part[] {
  const roll = some(seed);
  const swing = roll(-0.16, 0.16);
  const whole = [V(-0.02, -0.12, 0), V(-0.1, high * 0.28, swing), V(0.02, high * 0.58, -swing), V(-0.02, high * 0.86, swing * 0.6), V(0.22, high * 1.03, swing), V(0.5, high * 0.97, swing * 0.6), V(0.6, high * 0.78, 0.02), V(0.48, high * 0.68, -0.04), V(0.36, high * 0.76, 0.0)];
  const skin = (g: BufferGeometry) => paint(g, '#4d7a2c', ['#29481b', (p) => 0.6 * (0.5 + 0.5 * Math.sin(p.y * 26 + p.x * 14))], ['#7a4a6a', (p) => 0.55 * step(0.5, 0.95, Math.sin(p.y * 9 + p.z * 12))]);
  const stuff: Stuff = ['#fff', 0.55, 0, 0, 1];
  const parts: Part[] = rubble(0, 0, 0.27, 10, seed);
  const thorns = (points: Vector3[], n: number, r: number): Part[] => range(n).map((i): Part => { const k = (i + 0.8) / (n + 1) * (points.length - 1); const j = Math.min(points.length - 2, Math.floor(k)); const p = points[j]!.clone().lerp(points[j + 1]!, k - j); const way = points[j + 1]!.clone().sub(points[j]!).normalize(); const o = V(Math.cos(i * 2.2), 0.2, Math.sin(i * 2.2)); o.addScaledVector(way, -o.dot(way)).normalize(); return [taper(p.clone().addScaledVector(o, r * 0.6), p.clone().addScaledVector(o, r + 0.1).addScaledVector(way, 0.04), 0.03, 0.002, 7), THORN]; });
  if (cut) {
    const stump = whole.slice(0, 2).concat(V(-0.05, high * 0.38, 0));
    const top = stump.at(-1)!;
    parts.push([skin(root(stump, () => 0.15, 14, 6)), stuff], ...thorns(stump, 3, 0.13), [taper(top.clone(), top.clone().add(V(0.012, 0.055, -0.004)), 0.152, 0.146, 20), ['#d9e08a', 0.4, 0, 0, 0.5]], [taper(top.clone(), top.clone().add(V(0.013, 0.063, -0.004)), 0.08, 0.075, 16), ['#a8c24a', 0.3, 0, 0, 0.4]],
      ...range(3).map((i): Part => { const a = i * 2.1; return [root([top.clone().add(V(Math.cos(a) * 0.14, 0.03, Math.sin(a) * 0.14)), top.clone().add(V(Math.cos(a) * 0.165, -0.08, Math.sin(a) * 0.165)), top.clone().add(V(Math.cos(a) * 0.16, -0.17 - i * 0.05, Math.sin(a) * 0.16))], (t) => 0.018 + 0.014 * t, 7, 4), ['#c8dc5a', 0.12, 0, 0.1, 0]]; }));
    const lies = [V(0.42, 0.13, 0.36), V(0.7, 0.115, 0.5), V(1.0, 0.1, 0.42), V(1.2, 0.08, 0.2), V(1.12, 0.06, 0.02), V(0.96, 0.05, 0.08)];
    parts.push([skin(root(lies, (t) => 0.125 - 0.075 * t, 13, 6)), stuff], [taper(lies[0]!.clone().add(V(0.02, 0, 0.01)), lies[0]!.clone().add(V(-0.045, 0, -0.024)), 0.128, 0.124, 18), ['#d9e08a', 0.4, 0, 0, 0.5]], ...thorns(lies, 5, 0.09).filter(([g]) => { g.computeBoundingBox(); return g.boundingBox!.min.y > 0; }));
    return parts;
  }
  parts.push([skin(root(whole, (t) => 0.17 - 0.115 * t, 15, 7)), stuff], ...thorns(whole, 13, 0.11));
  for (const [i, h] of [0.36, 0.55, 0.78].entries()) { const s = i % 2 ? 1 : -1; const p = V(-0.05 + 0.03 * i, high * h, (i === 1 ? -swing : swing) * 0.6 + 0.09 * s); parts.push([green(leaf(p, V(0.25, 0.35, s), V(0.2, 1, 0.1), 0.42, 0.24, 0.4)), LEAF]); }
  parts.push(...flower(V(0.36, high * 0.78, 0), V(0.4, 0.5, 0.75), 0.13, bloom, '#ffd23a'));
  return parts;
}

/** Everybody who came for the perfume is still here. */
export function rootB(open: boolean): Part[] {
  const bulb = loft([[0, -0.05, 0, 0.62], [0, 0.18, 0, 0.98], [0, 0.55, 0, 1.12], [-0.02, 0.95, 0, 1.02], [-0.06, 1.3, 0, 0.66], [-0.12, 1.58, 0, 0.34], [-0.18, 1.85, 0, 0.23]], { sides: 64, fine: 7, shape: (a) => 1 + 0.022 * Math.cos(a * 10) });
  paint(bulb, '#b04a86', ['#f0c8a0', (p) => step(0.45, 0.05, p.y) * 0.8], ['#5c1c4e', (p) => 0.85 * step(0.72, 0.98, Math.cos(Math.atan2(p.z, p.x + 0.05) * 30))], ['#6f9a3a', (p) => step(1.15, 1.6, p.y)]);
  const parts: Part[] = [[bulb, ['#fff', 0.42, 0, 0, 0.5]], ...spread(12, 0.85, 0.24, 2.1, 11, 0.25)];
  // Old skins peeling off it.
  for (const [i, a] of [0.95, 2.3, 3.5, 4.6, -0.95].entries()) {
    const skin = sheet((u, v) => { const y = 0.12 + v * (0.95 + 0.12 * (i % 2)); const b = a + (u - 0.5) * (1.15 - 0.75 * v * v); const r = (y < 0.55 ? 0.93 + 0.23 * Math.sin((y / 0.55) * 1.57) : 1.16 - 0.35 * Math.max(0, y - 0.75) ** 1.3) + 0.03 + 0.26 * v ** 4; return V(Math.cos(b) * r, y, Math.sin(b) * r); }, 14, 12, 0.02);
    parts.push([paint(skin, '#d8a878', ['#8a4a3a', (p) => 0.7 * step(0.5, 0.95, Math.cos(Math.atan2(p.z, p.x) * 36))], ['#f0d8a8', (p) => step(0.85, 1.15, p.y)]), ['#fff', 0.7, 0, 0, 0.6]]);
  }
  parts.push(...put(heart(open, rimOf(4, 0.085), BARK), 1.04, 0.83, 0, 0, 0.3).map(([g, m]): Part => [g, m]));
  // The neck, and leaves like a ruff where it starts.
  const [hx, hy] = [0.5, 2.62];
  parts.push([paint(root([V(-0.13, 1.6, 0), V(-0.3, 2.0, 0.02), V(-0.32, 2.4, 0.0), V(-0.05, 2.7, 0), V(0.22, 2.67, 0)], (t) => 0.235 - 0.05 * Math.sin(t * Math.PI), 20, 9, (a, t) => 1 + 0.03 * Math.sin(a * 7) + 0.03 * Math.sin(t * 50)), '#6f9a3a', ['#3a5c20', (p) => 0.6 * (0.5 + 0.5 * Math.sin(p.y * 24))]), ['#fff', 0.55, 0, 0, 0.8]]);
  for (const [i, a] of [0.75, 1.75, 2.75, 3.7, 4.6, 5.55].entries()) { const way = V(Math.cos(a), 0.55, Math.sin(a)); parts.push([green(leaf(V(-0.1 + Math.cos(a) * 0.24, 1.42, Math.sin(a) * 0.24), way, V(-Math.cos(a) * 0.4, 1, -Math.sin(a) * 0.4), 1.25 + 0.12 * (i % 2), 0.62, -0.75, 0.02, 0.18), '#5f9a34', '#2c5a22'), LEAF]); }
  // The bloom: three rounds of petals, and a face that has put its make-up on.
  const head: Part[] = [];
  const rings: [n: number, long: number, wide: number, back: number, lean: number, light: string, dark: string][] = [[13, 1.0, 0.5, -0.16, 0.18, '#ff7a2a', '#b81e4a'], [12, 0.82, 0.42, -0.07, 0.5, '#ffb03a', '#e0402a'], [15, 0.52, 0.24, 0.02, 0.85, '#ffe08a', '#f07a2a']];
  for (const [k, [n, long, wide, back, lean, light, dark]] of rings.entries()) for (let i = 0; i < n; i++) {
    const a = ((i + k * 0.5) / n) * Math.PI * 2;
    const petal = leaf(V(back, Math.cos(a) * 0.3, Math.sin(a) * 0.3), V(lean, Math.cos(a), Math.sin(a)), V(1, 0, 0), long * (1 + 0.05 * Math.sin(i * 3)), wide, k ? 0.12 : -0.18, 0.02, 0.3, 0.9);
    head.push([paint(petal, light, [dark, (p) => 1.15 - (Math.hypot(p.y, p.z) - 0.25) / (long * 0.75)], [dark, (p) => 0.35 * step(0.6, 1, Math.sin(Math.atan2(p.z, p.y) * n * 5))]), ['#fff', 0.5, 0, 0, 0.35]]);
  }
  const mug = lump([0.3, 0.45, 0.46], [...[1, -1].flatMap((s): [number, number, number, number, number][] => [[0.24, 0.16, 0.18 * s, 0.13, 0.05], [0.24, -0.06, 0.28 * s, 0.12, 0.06]]), [0.28, 0.02, 0, 0.09, 0.09], [0.27, -0.22, 0, 0.17, 0.06]], { around: 48, up: 36, front: 1.2 });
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
    [root([V(0.25, -0.19, 0.24), V(0.355, -0.3, 0.13), V(0.39, -0.325, 0), V(0.355, -0.3, -0.13), V(0.25, -0.19, -0.24)], (t) => 0.024 + 0.045 * Math.sin(t * Math.PI), 13, 7), ['#e01238', 0.18, 0, 0, 0.15]],
    ...range(7).map((i): Part => { const z = (i - 3) * 0.052; const x = 0.385 - Math.abs(i - 3) * 0.016; return [taper(V(x - 0.02, -0.15, z), V(x, -0.235 + (i % 2) * 0.02, z), 0.025, 0.002, 8), ['#f2ead0', 0.3, 0, 0, 0.1]]; }), ...range(6).map((i): Part => { const z = (i - 2.5) * 0.052; const x = 0.375 - Math.abs(i - 2.5) * 0.016; return [taper(V(x - 0.02, -0.295, z), V(x - 0.005, -0.215, z), 0.022, 0.002, 8), ['#f2ead0', 0.3, 0, 0, 0.1]]; }),
    [ball(0.017, 0.33, -0.06, 0.2, [0.6, 1, 1], 9), ['#1a0c10', 0.4, 0, 0, 0]]);
  parts.push(...put(head, hx, hy, 0, 0, -0.2, 0.08));
  // One vine for the guests, wrapped round what the last one left, and one that beckons.
  const skin = (g: BufferGeometry) => paint(g, '#5f8a34', ['#2f4f1e', (p) => 0.6 * (0.5 + 0.5 * Math.sin(p.y * 22 + p.x * 17))], ['#b04a86', (p) => 0.5 * step(0.6, 1, Math.sin(p.x * 11 + p.y * 9))]);
  const hc = V(0.86, 1.62, -1.32);
  const coil = range(17).map((i) => { const a = 2.4 + i * 0.6; const t = i / 16; return V(hc.x + Math.cos(a) * (0.3 - 0.02 * t), hc.y - 0.23 + 0.17 * t, hc.z + Math.sin(a) * (0.3 - 0.02 * t)); });
  parts.push([skin(root([V(-0.1, 1.38, -0.32), V(0.0, 1.62, -0.8), V(0.12, 1.42, -1.3), V(0.36, 1.25, -1.36), ...coil.slice(1)], (t) => 0.125 - 0.075 * t, 13, 5)), ['#fff', 0.55, 0, 0, 0.9]],
    ...put([[ball(0.235, 0, 0, 0, [1.06, 1.05, 1], 26), ['#c8562a', 0.4, 0.1, 0, 0.4]], [ball(0.205, 0.062, -0.01, 0, [1, 0.78, 0.95], 24), ['#0b0f12', 0.06, 0.9, 0, 0]], [slab(0.4, 0.03, 0.1, -0.02, 0.236, 0, 0.012), ['#e6e0d0', 0.5, 0.1, 0, 0.3]], ...both((s): Part[] => [[taper(V(0, 0, 0.21 * s), V(0, 0, 0.265 * s), 0.075, 0.065, 16), ['#4a4d52', 0.5, 0.6, 0, 0.3]]]),
      // Something has moved in.
      ...flower(V(0.0, 0.25, 0.08), V(0.3, 1, 0.3), 0.12, '#f4e8f0', '#d0307a')], hc.x, hc.y, hc.z, 0.35, -0.12, 0.1));
  const beck = [V(-0.1, 1.38, 0.32), V(0.05, 1.7, 0.85), V(0.3, 1.6, 1.32), V(0.52, 1.92, 1.52), V(0.55, 2.3, 1.42), V(0.76, 2.46, 1.32), V(0.93, 2.32, 1.3), V(0.86, 2.18, 1.31), V(0.77, 2.24, 1.31)];
  parts.push([skin(root(beck, (t) => 0.125 - 0.085 * t, 13, 7)), ['#fff', 0.55, 0, 0, 0.9]]);
  for (const [p, way] of [[V(0.02, 1.68, 0.8), V(-0.4, 0.7, 0.4)], [V(0.53, 2.1, 1.5), V(-0.5, 0.3, 0.6)], [V(0.06, 1.55, -1.05), V(-0.5, 0.6, -0.4)]] as const) parts.push([green(leaf(p, way, V(0.4, 1, 0), 0.38, 0.22, 0.3)), LEAF]);
  return parts;
}

/** Trunks, leaves and hanging vines for behind the back wall. Middle at x 0. */
export function foliage(): Part[] {
  const roll = some(31);
  const parts: Part[] = [];
  for (const [x, z, r] of [[-6.2, -3.4, 0.7], [-3.4, -4.6, 0.55], [-1.2, -3.0, 0.45], [2.2, -4.4, 0.75], [4.6, -3.1, 0.5], [7.4, -3.8, 0.8]] as const) parts.push([barky(loft([[x, -3, z, r * 1.6], [x + 0.1, 0, z, r * 1.15], [x - 0.1, 3, z, r], [x + 0.15, 6.5, z, r * 0.95]], { sides: 30, fine: 6, shape: ridged(1.4) }), 0.8, x), BARK]);
  const tones: [string, string][] = [['#4f8a30', '#1d4418'], ['#6f9a34', '#2c5320'], ['#3a7234', '#16361a'], ['#86a83a', '#3c5c20']];
  for (let i = 0; i < 95; i++) {
    const at = V(roll(-8, 8.4), roll(0.4, 1.9), roll(-3.0, -1.3));
    const [light, dark] = tones[Math.floor(roll(0, 3.99))]!;
    const side = roll(-1, 1);
    parts.push([green(leaf(at, V(side, roll(0.4, 1.3), 0.45), V(0, 0.35, 1), roll(0.7, 1.35), roll(0.26, 0.5), -0.55, 0.014, 0.2), light, dark), LEAF]);
  }
  // A hedge behind the rest, so that there is no end to it.
  for (let i = 0; i < 80; i++) { const [light, dark] = tones[i % 4]!; parts.push([green(leaf(V(-8 + i * 0.205, roll(-0.3, 0.5), roll(-4.2, -3.2)), V(roll(-0.7, 0.7), 1, 0.25), V(0, 0.2, 1), roll(1.5, 2.3), roll(0.55, 0.8), -0.4, 0.014, 0.2), dark, light === '#86a83a' ? '#1c3418' : '#10260f'), LEAF]); }
  for (let i = 0; i < 12; i++) { const x = roll(-7.5, 8); const z = roll(-3, -1.8); const y = roll(1.9, 3.1); parts.push([green(tube([V(x, 6, z), V(x + 0.1, y + 1.5, z), V(x - 0.06, y + 0.6, z), V(x, y, z)], 0.035, 0.018, 6, 4), '#4d6a2a', '#26401a'), LEAF], ...range(5).map((k): Part => [green(leaf(V(x, y + k * 0.33, z), V(k % 2 ? 1 : -1, -0.35, 0.3), V(0, 0.4, 1), 0.3, 0.16, 0.2)), LEAF])); }
  return parts;
}
