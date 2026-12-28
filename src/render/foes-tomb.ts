/** Desert tomb: the dead in their bandages, what lives between the stones, and the stones. */
import { Matrix4, type Vector3 } from 'three';
import { dice } from '../engine/random';
import { type Bump, both, loft, lump, near, paint, range, type Ring, sheet, slab, step, tube } from './clay';
import type { Foe } from './foes';
import { fist, girdle, hand, HEAD, skinAt, skull, strap } from './folk';
import { ball, glow, limbs, move, type Part, pin, posed, type Stuff, taper, V } from './real';

/** Numbers from 0 to 1, the same every time. */
const luck = (seed: number) => { const roll = dice(seed); return () => roll(4096) / 4096; };
const CLOTH: Stuff = ['#fff', 0.92, 0, 0, 1.2];
/** Linen as it was, linen between the windings, and what three thousand years leave on it. */
interface Linen { pale: string; seam: string; stain: string }
const OLD: Linen = { pale: '#bdb6a6', seam: '#2a1f18', stain: '#6f5c44' };
const DYED: Linen = { pale: '#a78c66', seam: '#22140f', stain: '#66301f' };
const HIDE = '#4a3324';

const blotch = (p: Vector3) => Math.max(0, Math.sin(p.x * 23 + p.y * 9) * Math.sin(p.y * 17 - p.z * 21 + 1.3) * 1.2 - 0.25);
/**
 * A limb with bandages wound round it, `turns` times. Every turn lies over the one before, a little askew and a little
 * cleaner or dirtier, and it is dark in between.
 */
function wound(rings: Ring[], turns: number, linen: Linen, { sides = 11, askew = 0.35, k = 0, thick = 0.17 }: { sides?: number; askew?: number; k?: number; thick?: number } = {}): Part[] {
  const { pale, seam, stain } = linen;
  const full = rings.map(([x, y, z, a, b]) => [x, y, z, a, b ?? a] as const);
  const path = full.slice(1).reduce<number[]>((n, q, i) => [...n, n[i]! + Math.hypot(q[0] - full[i]![0], q[1] - full[i]![1], q[2] - full[i]![2])], [0]);
  const long = path.at(-1)!;
  const at = (t: number) => {
    const d = Math.min(1, Math.max(0, t)) * long;
    const i = Math.min(full.length - 2, Math.max(0, path.findIndex((n) => n > d) - 1 + (d >= long ? full.length : 0)));
    const f = step(0, 1, (d - path[i]!) / (path[i + 1]! - path[i]!)) * 0.5 + ((d - path[i]!) / (path[i + 1]! - path[i]!)) * 0.5;
    return full[i]!.map((n, j) => n + (full[i + 1]![j]! - n) * f) as [number, number, number, number, number];
  };
  const roll = luck(Math.round(k * 97) + turns * 13 + 5);
  const bands = range(turns).map((i): Part => {
    const [tilt, turn, wide, dirt, fat] = [askew * (roll() - 0.35), roll() * 6.28, 1.2 + roll() * 0.25, roll() * 0.55, roll() * 0.03];
    const g = sheet((u, v) => {
      const a = -u * Math.PI * 2;
      const t = (i + v * wide - 0.2 + tilt * Math.sin(a + turn) * 1.6) / turns;
      const [x, y, z, rz, rx] = at(t);
      const [q, w] = [at(t - 0.02), at(t + 0.02)];
      const way = V(w[0] - q[0], w[1] - q[1], w[2] - q[2]).normalize();
      const side = V(0, 0, 1).addScaledVector(way, -way.z).normalize();
      const front = way.clone().cross(side);
      // Tucked in where the next one covers it, or rather where the last one did.
      const r = 0.98 + fat + thick * v;
      return V(x, y, z).addScaledVector(side, Math.cos(a) * rz * r).addScaledVector(front, Math.sin(a) * rx * r);
    }, sides, 1, 0.006);
    // Dark where it goes in under the last one. Points come in pairs, one for each side, first the lower edge.
    let n = 0;
    return [paint(g, pale, [stain, (p) => dirt + 0.7 * blotch(p)], [seam, () => (Math.floor(n++ / 2) % 2 ? 0 : 1)]), CLOTH];
  });
  return [[loft(rings.map(([x, y, z, a, b]): Ring => [x, y, z, a * 0.94, (b ?? a) * 0.94]), { sides: 8, fine: 2 }), [seam, 0.95, 0, 0, 0.8]], ...bands];
}
/** An end that has come loose, hanging down from `from`. */
const tail = (from: Vector3, to: Vector3, wide: number, linen: Linen, k = 0, face = V(1, 0, 0)): Part => {
  const side = to.clone().sub(from).cross(face).normalize();
  const g = sheet((u, v) => {
    const p = from.clone().lerp(to, v);
    const w = (u - 0.5) * wide * (1 - 0.25 * v) * (v > 0.9 ? 1 - 0.5 * Math.abs(Math.sin(u * 9 + k)) : 1);
    return p.addScaledVector(side, w + 0.022 * Math.sin(v * 8 + k) * v).addScaledVector(face, 0.025 * Math.sin(v * 6.5 + k * 2) * Math.sin(v * 3) + 0.012 * Math.sin(u * 3 + v * 9));
  }, 2, 11, 0.007);
  return [paint(g, linen.pale, [linen.stain, (p) => 0.75 * blotch(p) + 0.3], [linen.seam, (p) => 0.7 * step(0.55, 1, p.distanceTo(from) / from.distanceTo(to))]), CLOTH];
};

/** A dried head with bandages round it, and a gap for whatever still looks out. */
function wrapped(linen: Linen, light: string, open: number, k: number): Part[] {
  const parts = skull('#54402c', light, { open, dark: '#0b0705' });
  const [cx, cy] = [HEAD.x - 0.004, HEAD.y];
  const band = (y0: number, y1: number, tilt: number, out: number, wide = 1, from = 0, to = 1, n = 26): Part => {
    const g = sheet((u, v) => {
      const a = (from + (to - from) * u) * Math.PI * 2;
      const y = y0 + (y1 - y0) * v + tilt * Math.cos(a) + 0.006 * Math.sin(a * 3 + k);
      const t = Math.min(0.985, Math.abs(y) / (y > 0 ? 0.166 : 0.24));
      const r = Math.sqrt(1 - t * t) + 0.01;
      return V(cx + Math.cos(a) * (0.13 * r + out + 0.005 * v), cy + y, Math.sin(a) * (0.111 * r * wide + out + 0.005 * v));
    }, n, 3, 0.012);
    return [paint(g, linen.pale, [linen.stain, (p) => 0.8 * blotch(p)], [linen.seam, (p) => { const a = Math.atan2(p.z, p.x - cx); const y = p.y - cy - tilt * Math.cos(a); return 0.8 * Math.max(0, 1 - (y - y0) / (y1 - y0) * 2.6); }]), CLOTH];
  };
  const own: Part[] = [
    band(0.115, 0.16, 0.004, 0.006), band(0.078, 0.128, -0.02, 0.009), band(0.044, 0.092, 0.012, 0.012), band(0.03, 0.068, -0.004, 0.015, 1, 0.09, 1.02),
    // Under the eyes, across the nose, and round the jaw, which it does not hold shut any more.
    band(-0.078, -0.034, 0.012, 0.008), band(-0.02, 0.034, 0, 0.004, 1, 0.16, 0.84), band(-0.118, -0.07, -0.012, 0.004, 0.98, open > 0.03 ? 0.13 : 0, open > 0.03 ? 0.87 : 1), band(-0.16, -0.108, -0.02, -0.002, 0.95, 0.15, 0.85),
    // One right over the head, holding the rest.
    [paint(sheet((u, v) => { const a = -2.0 + u * 4.0; return V(cx - 0.045 + (v - 0.5) * 0.045 + 0.02 * Math.sin(a), cy + 0.01 + Math.cos(a) * 0.17, Math.sin(a) * 0.129); }, 18, 1, 0.012), linen.pale, [linen.stain, (p) => 0.4 + blotch(p)]), CLOTH],
  ];
  return [...parts, ...pin(own, HEAD)];
}
const NECK = (linen: Linen) => wound([[-0.02, 1.11, 0, 0.062, 0.058], [0.0, 1.18, 0, 0.05, 0.052], [0.014, 1.25, 0, 0.054, 0.056]], 3, linen);

function arm(from: Vector3, elbow: Vector3, wrist: Vector3, linen: Linen, k: number): Part[] {
  const mid = from.clone().lerp(elbow, 0.45);
  const rings: Ring[] = [[from.x, from.y - 0.004, from.z, 0.057], [mid.x, mid.y, mid.z, 0.054], [elbow.x, elbow.y, elbow.z, 0.041], ...[0.35, 0.75, 1].map((t, i): Ring => { const p = elbow.clone().lerp(wrist, t); return [p.x, p.y, p.z, [0.045, 0.034, 0.029][i]!]; })];
  const cap = paint(ball(0.064, from.x, from.y, from.z, [1, 1, 1], 12), linen.pale, [linen.stain, (p) => 0.25 + 0.7 * blotch(p)], [linen.seam, (p) => 0.6 * Math.max(0, Math.sin(p.y * 170 + p.x * 40) - 0.55)]);
  return limbs([...wound(rings, 11, linen, { sides: 9, k, thick: 0.22 }), [cap, CLOTH]], from, elbow, wrist);
}
/** Legs, hips and body, all of it dry and narrow. */
function body(linen: Linen, hollow: boolean): Part[] {
  const parts: Part[] = both((s): Part[] => [
    ...wound([[-0.005, 0.72, 0.07 * s, 0.075, 0.08], [0.012, 0.6, 0.095 * s, 0.073, 0.077], [0.042, 0.42, 0.108 * s, 0.05, 0.056], [0.012, 0.28, 0.116 * s, 0.052, 0.058], [-0.01, 0.08, 0.122 * s, 0.036, 0.04]], 12, linen, { sides: 11, k: s * 2 }),
    ...wound([[-0.055, 0.045, 0.124 * s, 0.036, 0.034], [0.01, 0.052, 0.127 * s, 0.043, 0.045], [0.085, 0.034, 0.138 * s, 0.047, 0.03], [0.142, 0.026, 0.145 * s, 0.032, 0.02]], 5, linen, { sides: 10, k: s }),
  ]);
  parts.push(...wound([[-0.006, 0.64, 0, 0.11, 0.078], [0, 0.72, 0, 0.125, 0.088], [0.004, 0.82, 0, 0.108, 0.076], [0.002, 0.95, 0, 0.138, 0.092], [-0.01, 1.06, 0, 0.17, 0.096], [-0.016, 1.12, 0, 0.13, 0.075], [-0.008, 1.165, 0, 0.055, 0.052]], 11, linen, { sides: 17, k: 1, thick: 0.1 }), ...NECK(linen));
  const skin = skinAt(0.84, 0.92);
  const over = (line: [number, number][], wide: number, out = 0.012): Part => { const [g] = strap(skin, line, wide, CLOTH, out); return [paint(g, linen.pale, [linen.stain, (p) => 0.3 + 0.8 * blotch(p)]), CLOTH]; };
  parts.push(over([[1.12, -0.9], [1.0, -0.2], [0.86, 0.7], [0.76, 1.9], [0.8, 3.2]], 0.052), over([[1.12, 0.95], [1.03, 0.35], [0.9, -0.5], [0.8, -1.6], [0.86, -2.9]], 0.05, 0.017), over([[1.13, 2.2], [1.0, 2.9], [0.88, 3.7], [0.76, 4.6]], 0.052));
  if (hollow) {
    // Something has been at its side: ribs, and nothing behind them.
    const at = (y: number, a: number, out: number) => skin(y, a, out);
    parts.push([sheet((u, v) => { const a = 0.35 + u * 1.0; const e = Math.sin(u * Math.PI) ** 0.4; return at(0.955 + (v - 0.5) * 0.17 * e + 0.01 * Math.sin(u * 13), a, 0.012); }, 9, 4, 0.006), ['#0d0806', 0.95, 0, 0, 0.6]],
      ...range(3).map((i): Part => [tube(range(5).map((n) => at(1.012 - i * 0.05 - n * 0.006, 0.36 + n * 0.24, 0.02)), 0.0125, 0.009, 7, 2), ['#8d7750', 0.6, 0, 0, 1]]),
      ...range(10).map((i): Part => { const a = (i / 10) * 6.28; return [taper(at(0.955 + Math.sin(a) * 0.082, 0.85 + Math.cos(a) * 0.5, 0.016), at(0.955 + Math.sin(a) * 0.055, 0.85 + Math.cos(a) * 0.38, 0.026), 0.012, 0.003, 4), [linen.stain, 0.9, 0, 0, 1]]; }));
  }
  return parts;
}

/** Arms out in front of it, as everybody knows they do. */
function shambler(): Part[] {
  const linen = OLD;
  const parts = [...body(linen, true), ...wrapped(linen, '#ffb84a', 0.045, 0)];
  const flesh: Stuff = [HIDE, 0.75, 0, 0, 1.3];
  const R = [V(-0.01, 1.075, 0.165), V(0.17, 0.93, 0.225), V(0.4, 1.02, 0.17)] as const;
  const L = [V(-0.01, 1.075, -0.165), V(0.12, 0.87, -0.24), V(0.34, 0.88, -0.19)] as const;
  parts.push(...arm(...R, linen, 1), ...arm(...L, linen, 4));
  parts.push(...hand(R[2], V(1, -0.02, -0.12), V(0, -1, 0), flesh, { size: 0.98, claw: 0.018, curl: 0.45, nails: ['#8a7650', 0.5, 0, 0, 0.4] }), ...hand(L[2], V(1, -0.25, 0.1), V(0.1, -1, 0), flesh, { size: 0.98, claw: 0.018, curl: 0.6, nails: ['#8a7650', 0.5, 0, 0, 0.4] }));
  parts.push(...limbs([tail(V(0.3, 0.96, 0.2), V(0.28, 0.66, 0.215), 0.045, linen, 1)], ...R), ...limbs([tail(V(0.25, 0.86, -0.215), V(0.22, 0.6, -0.235), 0.042, linen, 3)], ...L));
  parts.push(...pin([tail(V(-0.09, 1.33, 0.05), V(-0.17, 1.08, 0.08), 0.042, linen, 2, V(-1, 0, 0))], HEAD), tail(V(-0.09, 0.8, -0.06), V(-0.16, 0.42, -0.09), 0.05, linen, 5, V(-1, 0, 0)));
  return parts;
}
/** Somebody of rank once: a collar, and far more bandage than it needs. */
function binder(): Part[] {
  const linen = DYED;
  const parts = [...body(linen, false), ...wrapped(linen, '#7dffc8', 0.012, 2)];
  const flesh: Stuff = ['#3b2a20', 0.75, 0, 0, 1.3];
  const GOLD: Stuff = ['#b5893a', 0.38, 0.9, 0, 0.7];
  // The one it throws from.
  const R = [V(-0.01, 1.075, 0.165), V(0.06, 0.86, 0.29), V(0.28, 0.94, 0.27)] as const;
  const L = [V(-0.01, 1.075, -0.165), V(0.03, 0.83, -0.27), V(0.22, 0.74, -0.26)] as const;
  parts.push(...arm(...R, linen, 2), ...arm(...L, linen, 5));
  parts.push(...hand(R[2], V(1, 0.15, -0.05), V(0, -0.6, -1), flesh, { size: 0.98, claw: 0.012, curl: 0.75 }), ...hand(L[2], V(1, -0.5, 0), V(0.3, -0.5, 1), flesh, { size: 0.98, claw: 0.012, curl: 0.7 }));
  const loop = (at: Vector3, elbow: Vector3, k: number): Part[] => range(3).map((i): Part => { const p = at.clone().lerp(elbow, 0.08 + i * 0.13); return tail(p, V(p.x - 0.05 - i * 0.05, [0.06, 0.24, 0.42][i]!, p.z + (i - 1) * 0.035 * Math.sign(at.z)), 0.05, linen, k + i * 2.1); });
  parts.push(...limbs(loop(R[2], R[1], 1), ...R), ...limbs(loop(L[2], L[1], 4), ...L));
  // Trails lying off the hips and the head.
  parts.push(...range(4).map((i): Part => { const a = 2.1 + i * 0.7; return tail(V(Math.cos(a) * 0.09, 0.78 - (i % 2) * 0.03, Math.sin(a) * 0.12), V(Math.cos(a) * 0.2 - 0.04, 0.16 + (i % 3) * 0.12, Math.sin(a) * 0.2), 0.055, linen, i * 1.7, V(Math.cos(a), 0, Math.sin(a))); }));
  parts.push(...pin(range(3).map((i): Part => tail(V(-0.09, 1.38 - i * 0.03, (i - 1) * 0.05), V(-0.2 - i * 0.02, 0.98 + i * 0.07, (i - 1) * 0.11), 0.042, linen, i * 2.3, V(-1, 0, 0))), HEAD));
  // Beads in rows, with bits missing.
  const skin = skinAt(0.84, 0.92);
  for (const r of range(4)) parts.push([paint(sheet((u, v) => { const a = (u - 0.5) * 3.5; const y = 1.135 - (r + v) * 0.026 - 0.03 * Math.cos(a) * (r + v) * 0.35; return skin(y, a, 0.018 + r * 0.004); }, 22, 1, 0.012), ['#b5893a', '#23687f', '#9c3b28', '#b5893a'][r]!, ['#1a120c', (p) => (Math.sin(Math.atan2(p.z, p.x) * (22 + r * 5)) > 0.75 ? 0.8 : 0)], ['#6d5233', (p) => 0.7 * blotch(p)]), ['#fff', 0.45, r % 3 ? 0.1 : 0.7, 0, 0.8]]);
  parts.push([ball(0.03, 0.125, 0.985, 0, [0.4, 1.2, 1.5], 10), ['#1c6f73', 0.25, 0.1, 0, 0.4]], ...girdle(0.735, 0.13, 0.095, GOLD, null, 0.028));
  return parts;
}

/** Where it came apart. Every piece is by itself, so that it can start to rattle. */
function remains(linen: Linen, light: string, k: number): Part[] {
  const r = luck(7 + k);
  const parts: Part[] = [];
  const piece = (own: Part[], x: number, y: number, z: number, turn: number, tilt = 0, roll = 0) => {
    const how = new Matrix4().makeRotationY(turn).multiply(posed(0, 0, 0, tilt, roll)).setPosition(x, y, z);
    parts.push(...pin(move(own, how), V(x, y, z)));
  };
  const bone = (long: number, a: number, b: number, turns: number, n: number): Part[] => [...wound([[-long / 2, 0, 0, a], [-long * 0.1, 0.008, 0, (a + b) / 2 + 0.003], [long * 0.25, 0, 0, b], [long / 2, 0, 0, b * 0.92]], turns, linen, { sides: 9, k: n, thick: 0.22 }), ...[-1, 1].map((s): Part => [ball(b * 0.78, s * (long / 2 + 0.012), 0, 0, [1, 1, 1], 8), ['#7d6848', 0.7, 0, 0, 1]])];
  // Dust it has already lost.
  parts.push([paint(loft([[0, 0.001, 0, 0.42, 0.4], [0, 0.012, 0, 0.34, 0.32], [0, 0.026, 0, 0.2, 0.19], [0, 0.031, 0, 0.06]], { sides: 26, fine: 3, ends: 'flat', shape: (a, t) => 1 + 0.12 * Math.sin(a * 3 + k + t * 3) + 0.05 * Math.sin(a * 7 + 2) }), '#8d7450', ['#5a4329', (p) => 0.6 * blotch(p.clone().multiplyScalar(1.4))]), ['#fff', 1, 0, 0, 1.6]]);
  // Its chest, open at the bottom and lying on its back.
  piece([
    ...wound([[-0.17, 0, 0, 0.1, 0.07], [-0.05, 0.012, 0, 0.13, 0.085], [0.09, 0.012, 0, 0.145, 0.085], [0.15, 0, 0, 0.09, 0.062]], 6, linen, { sides: 15, k, thick: 0.12 }),
    [ball(0.075, -0.19, 0.002, 0, [0.3, 0.75, 1.15], 12), ['#0d0806', 0.95, 0, 0, 0.5]],
    ...range(3).flatMap((i): Part[] => [1, -1].map((s): Part => [tube(range(5).map((n) => { const a = 0.35 + n * 0.5; return V(-0.2 - i * 0.05 + n * 0.006, 0.012 + Math.sin(a) * (0.09 - i * 0.012), Math.cos(a) * (0.12 - i * 0.016) * s); }), 0.011, 0.007, 6, 2), ['#8d7750', 0.6, 0, 0, 1]])),
  ], 0.05, 0.13, -0.05, 0.5 + k, 0.12, 0.1);
  piece(bone(0.27, 0.058, 0.046, 6, 1), 0.2, 0.1, 0.2, -0.5, 0.18);
  piece(bone(0.25, 0.05, 0.035, 6, 2), -0.22, 0.085, 0.22, 0.9, -0.12);
  piece(bone(0.22, 0.042, 0.032, 5, 3), -0.05, 0.19, 0.13, 2.2, 0.35);
  piece(bone(0.21, 0.04, 0.03, 5, 4), 0.27, 0.07, -0.2, 1.3, 0.1);
  piece(bone(0.26, 0.055, 0.04, 6, 5), -0.27, 0.09, -0.16, -0.7, 0.15);
  piece(hand(V(0, 0, 0), V(1, 0.2, 0), V(0, -1, 0), [HIDE, 0.75, 0, 0, 1.3], { claw: 0.015, curl: 0.8 }), 0.29, 0.075, 0.03, -0.2 + k, 0.25);
  // The head on top, still looking.
  const top = move(wrapped(linen, light, 0.02, k), new Matrix4().makeTranslation(-HEAD.x, -HEAD.y, 0));
  piece(top, -0.12, 0.255, -0.06, -0.55 + k * 1.3, 0.3, -0.32 + k * 0.5);
  // And everything it was wound in.
  for (const i of range(5)) {
    const a = (i / 5) * 6.28 + k + r() * 0.6;
    const [w, l] = [0.045 + r() * 0.012, 0.3 + r() * 0.16];
    const from = V(Math.cos(a) * 0.1, 0.1, Math.sin(a) * 0.1);
    const n = r() * 6;
    parts.push(...pin([[paint(sheet((u, v) => { const b = a + v * 1.25 + 0.18 * Math.sin(v * 7 + n); const d = 0.1 + v * l; return V(Math.cos(b) * d + (u - 0.5) * w * -Math.sin(b + 1), 0.022 + 0.08 * (1 - v) ** 2 + 0.012 * Math.abs(Math.sin(v * 9 + n)) + (u - 0.5) * 0.015, Math.sin(b) * d + (u - 0.5) * w * Math.cos(b + 1)); }, 2, 13, 0.007), linen.pale, [linen.stain, (p) => 0.35 + blotch(p)]), CLOTH] as Part], from));
  }
  return parts;
}

/** How many there are when nobody has trodden on any yet. */
const SWARM = 52;
/** One of them, along x. Few points: there are many, and they are small. */
function scarab(size: number, tint: number): Part[] {
  const shell = ['#1f4a4c', '#17333f', '#3d3a1c', '#2a1f3a'][tint % 4]!;
  const s = size;
  const back = lump([0.062 * s, 0.04 * s, 0.045 * s], [], { around: 8, up: 5, before: (p) => { if (p.y < 0) p.y *= 0.35; } });
  back.translate(-0.008 * s, 0.026 * s, 0);
  return [
    [paint(back, shell, ['#0a0d10', (p) => Math.max(0, 1 - Math.abs(p.z) / (0.007 * s)) + (p.y < 0.024 * s ? 1 : 0)], ['#7ba06a', (p) => 0.35 * step(0.045 * s, 0.066 * s, p.y)]), ['#fff', 0.22, 0.55, 0, 0.25]],
    [loft([[0.034 * s, 0.026 * s, 0, 0.036 * s, 0.022 * s], [0.062 * s, 0.024 * s, 0, 0.028 * s, 0.017 * s], [0.082 * s, 0.018 * s, 0, 0.016 * s, 0.008 * s]], { sides: 5, fine: 1 }), [shell, 0.25, 0.5, 0, 0.2]],
    // Three legs a side, each one a bent sliver.
    ...both((k) => [-0.03, 0.005, 0.04].map((x, i): Part => [sheet((u, v) => V((x + (i - 1) * 0.02 * v + (u - 0.5) * 0.008) * s, (0.02 + 0.022 * Math.sin(v * 2.6) - v * 0.018) * s, (0.03 + v * 0.052) * k * s), 1, 2, 0.005 * s), ['#0d0f10', 0.45, 0.2, 0, 0]])),
  ];
}
/** A floor full of beetles. Which way each one runs is for the shader: see `swarm` in `pose.ts`. */
function swarm(): Part[] {
  const r = luck(31);
  return range(SWARM).flatMap((i) => {
    const size = 0.8 + r() * (i % 6 === 0 ? 0.85 : 0.5);
    // Pinned to how many have to be left for this one to be there, and two numbers of its own.
    return pin(scarab(size, Math.floor(r() * 4)), V(r(), (i + 0.5) / SWARM, r()));
  });
}

const GRANITE: Stuff = ['#fff', 0.72, 0.02, 0, 0.9];
/** Cut from one block, a long time ago. */
const hewn = (g: ReturnType<typeof loft>, dark: boolean): Part => [paint(g, dark ? '#4b4644' : '#7b6b5d', ['#2b2725', (p) => 0.75 * Math.max(0, Math.sin(p.x * 13 + p.y * 7 + 2) * Math.sin(p.y * 11 - p.z * 9) - 0.25)], ['#a4875f', (p) => 0.55 * step(0.32, 0.0, p.y) + 0.4 * Math.max(0, Math.sin(p.y * 5 + p.z * 8 + p.x * 3) - 0.7)]), GRANITE];
const WORN_GOLD: Stuff = ['#96753a', 0.5, 0.75, 0, 1.2];
const WORN_BLUE: Stuff = ['#2f5a70', 0.75, 0.05, 0, 1.4];
/** A crack, with what moves it behind. */
const crack = (line: Vector3[], light: string | null): Part => [tube(line, 0.0085, 0.003, 5, 2), light ? glow(light, 1.8) : ['#171311', 0.95, 0, 0, 0]];

function colossus(heavy: boolean, light: string | null): Part[] {
  const w = heavy ? 1.2 : 1;
  const stone = (g: ReturnType<typeof loft>) => hewn(g, heavy);
  const parts: Part[] = [];
  parts.push(...both((s): Part[] => [
    stone(loft([[0, 0.72, 0.09 * s, 0.1 * w, 0.105], [0.02, 0.56, 0.115 * s, 0.092 * w, 0.1], [0.038, 0.42, 0.122 * s, 0.075 * w, 0.082], [0.008, 0.29, 0.126 * s, 0.08 * w, 0.086], [0, 0.09, 0.13 * s, 0.06 * w, 0.062]], { sides: 16, fine: 4, shape: (a, t) => 1 + 0.035 * Math.sin(a * 5 + t * 12) + 0.05 * Math.exp(-(((a - 1.57) / 0.3) ** 2)) })),
    stone(slab(0.27, 0.075, 0.14 * w, 0.045, 0.04, 0.135 * s, 0.028)),
    ...range(4).map((i): Part => stone(slab(0.05, 0.03, 0.028 * w, 0.185, 0.034, (0.09 + i * 0.03) * s, 0.012))),
    [loft([[0.004, 0.13, 0.13 * s, 0.07 * w, 0.072], [0.005, 0.175, 0.13 * s, 0.076 * w, 0.078]], { sides: 18, fine: 1, ends: 'flat' }), WORN_GOLD],
  ]));
  // A pleated kilt with a stiff apron.
  parts.push(stone(loft([[0, 0.76, 0, 0.158 * w, 0.122], [0, 0.66, 0, 0.19 * w, 0.15], [0.01, 0.47, 0, 0.225 * w, 0.18]], { sides: 44, fine: 4, hollow: 0.03, shape: (a, t) => 1 + 0.022 * Math.sin(a * 22) * (0.4 + t) })),
    [paint(sheet((u, v) => V(0.158 + v * 0.052, 0.735 - v * 0.33, (u - 0.5) * (0.1 + v * 0.13)), 8, 12, 0.03), '#2f5a70', ['#a3823f', (p) => (Math.sin(p.y * 92) > 0.25 ? 1 : 0)], ['#75675c', (p) => 0.4 + 1.2 * blotch(p)]), ['#fff', 0.7, 0.15, 0, 1.3]],
    ...girdle(0.755, 0.163 * w, 0.13, WORN_GOLD, WORN_GOLD, 0.05));
  // A chest like a wall.
  const chest = heavy ? 1.24 : 1.06;
  parts.push(stone(loft([[-0.004, 0.72, 0, 0.142 * w, 0.112], [0.002, 0.84, 0, 0.14 * w, 0.112], [0.008, 0.98, 0, 0.185 * chest, 0.135 * w], [-0.006, 1.09, 0, 0.215 * chest, 0.135 * w], [-0.012, 1.155, 0, 0.16 * chest, 0.1], [0, 1.2, 0, 0.075, 0.07]], { sides: 30, fine: 4, shape: (a, t) => 1 + 0.03 * Math.cos(2 * a) - 0.035 * Math.exp(-(((a - 1.57) / 0.12) ** 2)) * step(0.1, 0.5, t) + 0.05 * Math.exp(-(((Math.abs(a - 1.57) - 0.5) / 0.3) ** 2)) * Math.exp(-(((t - 0.62) / 0.13) ** 2)) })),
    stone(loft([[-0.01, 1.14, 0, 0.085, 0.082], [0.01, 1.26, 0, 0.075, 0.074]], { sides: 14, fine: 2 })));
  // The broad collar everyone of importance is shown in.
  for (const r of range(3)) parts.push([paint(loft([[0.002, 1.172 - r * 0.036, 0, (0.118 + r * 0.047) * (heavy ? 1.1 : 1), 0.104 + r * 0.021], [0.004, 1.142 - r * 0.037, 0, (0.152 + r * 0.045) * (heavy ? 1.1 : 1), 0.12 + r * 0.022]], { sides: 40, fine: 1, ends: 'flat' }), ['#96753a', '#2f5a70', '#96753a'][r]!, ['#75675c', (p) => 0.2 + 1.4 * blotch(p)], ['#2b2725', (p) => (Math.sin(Math.atan2(p.z, p.x) * 34) > 0.7 ? 0.7 : 0)]), ['#fff', 0.62, r === 1 ? 0.05 : 0.5, 0, 1]]);
  parts.push(crack([V(0.128 * w, 0.99, 0.05), V(0.138 * w, 0.94, 0.02), V(0.128 * w, 0.9, 0.055), V(0.115, 0.83, 0.03)], light), crack([V(-0.12 * w, 1.05, -0.08), V(-0.128 * w, 0.97, -0.03), V(-0.115, 0.89, -0.06)], light));

  const [thick, big] = heavy ? [1.38, 2.15] : [1.06, 1.32];
  parts.push(...both((s): Part[] => {
    const wide = heavy ? 0.265 : 0.235;
    const [from, elbow, wrist] = heavy ? [V(-0.01, 1.08, wide * s), V(0.02, 0.81, 0.37 * s), V(0.19, 0.62, 0.345 * s)] : [V(-0.01, 1.08, wide * s), V(0.0, 0.82, 0.295 * s), V(0.13, 0.63, 0.275 * s)];
    const m = from.clone().lerp(elbow, 0.45);
    const f = elbow.clone().lerp(wrist, 0.35);
    const cut = (g: ReturnType<typeof loft>) => stone(g);
    const own: Part[] = [
      cut(loft([[from.x, from.y + 0.015, from.z, 0.078 * thick], [m.x, m.y, m.z, 0.077 * thick], [elbow.x, elbow.y, elbow.z, 0.058 * thick], [f.x, f.y, f.z, 0.068 * thick], [wrist.x, wrist.y, wrist.z, 0.048 * thick]], { sides: 15, fine: 4, shape: (a, t) => 1 + 0.03 * Math.sin(a * 4 + t * 9) })),
      [loft([m, from.clone().lerp(elbow, 0.62)].map((p): Ring => [p.x, p.y, p.z, 0.083 * thick]), { sides: 18, fine: 1, ends: 'flat' }), WORN_GOLD],
      [loft([elbow.clone().lerp(wrist, 0.68), elbow.clone().lerp(wrist, 0.95)].map((p): Ring => [p.x, p.y, p.z, 0.062 * thick]), { sides: 18, fine: 1, ends: 'flat' }), heavy ? WORN_GOLD : WORN_BLUE],
    ];
    const grip = wrist.clone().add(wrist.clone().sub(elbow).normalize().multiplyScalar(0.062 * big));
    const knuckles = fist(grip, V(0.25, -0.15, -s), elbow, [heavy ? '#4b4644' : '#6b5e54', 0.75, 0.02, 0, 1.4], big);
    // Blunt from use: corners gone, and paler where they broke.
    if (heavy) knuckles.push(...pin(range(4).map((i): Part => { const r = luck(i * 7 + (s > 0 ? 1 : 40)); return [slab(0.03 + r() * 0.02, 0.02 + r() * 0.02, 0.03 + r() * 0.02, 0, 0, 0, 0.004).rotateX(r() * 3).rotateY(r() * 3).translate(grip.x + 0.035 + r() * 0.025, grip.y - 0.045 + r() * 0.06, grip.z + (r() - 0.5) * 0.1), ['#a08e78', 0.9, 0, 0, 1.8]]; }), grip));
    return [...limbs(own, from, elbow, wrist), ...knuckles];
  }));
  parts.push(...pin(heavy ? ram(light) : king(light), HEAD));
  return parts;
}
const eyes = (light: string | null, x: number, y: number, z: number, r: number): Part[] => both((s): Part[] => [[ball(r, x, y, z * s, [0.75, 0.7, 1.35], 10), light ? glow(light, 5) : ['#1b1715', 0.5, 0, 0, 0.3]]]);
/** A king in a striped headcloth, with half his nose gone. */
function king(light: string | null): Part[] {
  const bumps: Bump[] = [
    ...[1, -1].flatMap((s): Bump[] => [[0.105, 0.012, 0.04 * s, 0.024, -0.016], [0.108, 0.04, 0.036 * s, 0.03, 0.01], [0.092, -0.03, 0.06 * s, 0.034, 0.012]]),
    [0.116, 0.0, 0, 0.018, 0.02, V(1, 0, 0)], [0.12, -0.022, -0.006, 0.02, 0.022, V(1, 0, 0)], [0.112, -0.068, 0, 0.024, 0.016], [0.1, -0.125, 0, 0.035, 0.018],
  ];
  const face = hewn(lump([0.125, 0.155, 0.112], bumps, { around: 34, up: 26, front: 1.3 }).translate(HEAD.x, HEAD.y, 0), false);
  const cloth = paint(sheet((u, v) => {
    const a = Math.PI + (0.5 - u) * 4.3;
    const top = Math.sin(Math.min(1, v / 0.42) * 1.52);
    const low = v < 0.42 ? 0 : (v - 0.42) / 0.58;
    const front = Math.abs(u - 0.5) * 2;
    return V(0.02 + Math.cos(a) * top * (0.148 + low * 0.01) + low * 0.055 * front ** 4, HEAD.y + 0.172 - (1 - Math.cos(Math.min(1, v / 0.42) * 1.52)) * 0.13 - low * (0.19 + 0.13 * front ** 5), Math.sin(a) * top * (0.14 + 0.075 * Math.sin(low * 2.2)));
  }, 34, 24, 0.024), '#8a7050', ['#2f5a70', (p) => (Math.sin(p.y * 118 + Math.abs(p.z) * 34) > 0.15 ? 0.9 : 0)], ['#75675c', (p) => 0.25 + 1.3 * blotch(p)], ['#2b2725', (p) => 0.6 * near(-0.06, 1.42, -0.12, 0.08)(p)]);
  return [face, ...eyes(light, HEAD.x + 0.107, HEAD.y + 0.012, 0.042, 0.0195), [cloth, ['#fff', 0.68, 0.12, 0, 1.2]],
    [tube(range(9).map((i) => { const a = (i / 8 - 0.5) * 2.5; return V(0.022 + Math.cos(a) * 0.146, HEAD.y + 0.082, Math.sin(a) * 0.137); }), 0.0145, 0.0145, 7, 1), WORN_GOLD],
    // A cobra on the brow, and the beard that is tied on.
    [tube([V(0.166, 1.415, 0), V(0.19, 1.45, 0), V(0.172, 1.49, 0), V(0.202, 1.505, 0)], 0.016, 0.011, 7), WORN_GOLD],
    [loft([[0.13, 1.2, 0, 0.024, 0.022], [0.142, 1.13, 0, 0.027, 0.024], [0.152, 1.075, 0, 0.034, 0.028]], { sides: 11, fine: 4, shape: (_, t) => 1 + 0.07 * Math.sin(t * 40) }), WORN_BLUE],
    ...both((s): Part[] => [[tube([V(0.128, HEAD.y + 0.052, 0.018 * s), V(0.13, HEAD.y + 0.053, 0.045 * s), V(0.092, HEAD.y + 0.038, 0.092 * s)], 0.007, 0.004, 5), WORN_BLUE]])];
}
/** A ram's head, with horns that have been through walls. */
function ram(light: string | null): Part[] {
  const y = HEAD.y;
  const stone = (g: ReturnType<typeof loft>) => hewn(g, true);
  const parts: Part[] = [
    stone(lump([0.13, 0.135, 0.118], [[0.07, 0.03, 0.05, 0.045, 0.02], [0.07, 0.03, -0.05, 0.045, 0.02], [0.05, 0.1, 0, 0.06, 0.02]], { around: 28, up: 20 }).translate(0.02, y + 0.015, 0)),
    stone(loft([[0.05, y + 0.022, 0, 0.1, 0.1], [0.125, y + 0.0, 0, 0.082, 0.09], [0.18, y - 0.05, 0, 0.076, 0.078], [0.205, y - 0.085, 0, 0.07, 0.066]], { sides: 18, fine: 4, shape: (a) => 1 + 0.05 * Math.cos(a * 2) })),
    ...eyes(light, 0.118, y + 0.052, 0.083, 0.023),
    ...both((s): Part[] => [
      [ball(0.011, 0.25, y - 0.066, 0.03 * s, [0.6, 0.8, 1.2], 7), ['#171311', 0.9, 0, 0, 0]],
      [tube([V(0.13, y - 0.09, 0.078 * s), V(0.185, y - 0.122, 0.068 * s), V(0.232, y - 0.137, 0.014 * s)], 0.005, 0.004, 5), ['#171311', 0.9, 0, 0, 0]],
      stone(loft([[0.02, y + 0.03, 0.105 * s, 0.02, 0.03], [-0.02, y + 0.01, 0.165 * s, 0.014, 0.034], [-0.05, y - 0.02, 0.205 * s, 0.004]], { sides: 9 })),
      // Once round and a bit, thinner all the way.
      [paint(tube(range(17).map((i) => { const t = i / 16; const a = 1.75 + t * 5.0; const r = 0.128 * (1 - 0.45 * t); return V(-0.005 + Math.cos(a) * r * 1.02 + 0.02 * t, y + 0.02 + Math.sin(a) * r, (0.082 + 0.1 * Math.min(1, t * 1.7) + 0.035 * t) * s); }), 0.05, 0.009, 13, 4), '#8b7a5f', ['#332c27', (p) => 0.85 * Math.max(0, Math.sin(Math.atan2(p.y - y - 0.02, p.x + 0.005) * 21))]), ['#fff', 0.7, 0.03, 0, 1.4]],
    ]),
    // A headcloth with nothing left of its colours but the blue.
    [paint(sheet((u, v) => { const a = Math.PI + (0.5 - u) * 3.4; const t = Math.min(1, v * 2.2); const low = Math.max(0, v - 0.45) / 0.55; return V(-0.0 + Math.cos(a) * Math.sin(t * 1.5) * (0.142 + 0.02 * low), y + 0.16 - (1 - Math.cos(t * 1.5)) * 0.14 - low * 0.2, Math.sin(a) * Math.sin(t * 1.5) * (0.13 + 0.06 * low)); }, 22, 18, 0.02), '#6f6154', ['#2f5a70', (p) => (Math.sin(p.y * 100) > 0.2 ? 0.75 : 0)], ['#75675c', (p) => 0.35 + 1.3 * blotch(p)]), ['#fff', 0.7, 0.05, 0, 1.3]],
    crack([V(0.1, y + 0.11, 0.03), V(0.145, y + 0.06, 0.012), V(0.15, y + 0.03, 0.03)], light),
  ];
  return parts;
}

const [AWAKE, STRONG] = ['#ffb13d', '#ff7a2e'];
export const tomb: Record<string, Foe> = {
  // As it stands, and as it lies: see `lookOf`.
  mummy: { build: ['person', 'person', 'heap', 'heap'], looks: [shambler, binder, () => remains(OLD, '#ffb84a', 0), () => remains(DYED, '#7dffc8', 1)] },
  scarabs: { build: 'swarm', size: 1, bulk: 1.15, looks: [swarm] },
  // Each with its eyes dark, and lit.
  statue: { build: 'stone', bulk: 1.35, looks: [() => colossus(false, null), () => colossus(false, AWAKE), () => colossus(true, null), () => colossus(true, STRONG)] },
};
