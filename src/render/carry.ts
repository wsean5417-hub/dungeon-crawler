/**
 * How weapons hang on somebody, and how they get from there into a hand and back: every one in a holder of its own, long ones
 * on the back with the handle behind the shoulder, short ones on the thigh. Whoever moves the body says when. Knows
 * nothing about the ship, so that a fight can use it as well.
 */
import { Matrix4, Vector3 } from 'three';
import type { GunKind, MeleeKind } from '../engine/types';
import type { P3, Side } from './rig';

export type Kind = MeleeKind | GunKind;
/** Bones they hang on: see `rig.ts`. */
export const [HIPS, CHEST, THIGH] = [0, 1, { R: 9, L: 12 }];
export const handOf = (kind: Kind): Side => (kind === 'handgun' || kind === 'shotgun' ? 'R' : 'L');
export const isLong = (kind: Kind): boolean => kind !== 'handgun' && kind !== 'dagger';
/** Where the middle of the handle is, which way the far end points, and which way its top edge does, on a body that stands up straight. */
export interface Hang { p: P3; way: P3; edge: P3 }
export const HANGS: Record<Kind, Hang> = {
  // Across the tanks, from behind the left shoulder to the right hip.
  sword: { p: [-0.35, 1.33, -0.215], way: [0, -0.839, 0.545], edge: [0, 0.545, 0.839] },
  axe: { p: [-0.366, 1.2, -0.145], way: [0, -0.866, 0.5], edge: [0, 0.5, 0.866] },
  // Flat against the right side of the pack, muzzle down.
  shotgun: { p: [-0.262, 1.2, 0.178], way: [-0.09, -1, 0], edge: [1, -0.09, 0] },
  handgun: { p: [0.055, 0.68, 0.247], way: [0.06, -1, 0], edge: [1, 0.06, 0] },
  dagger: { p: [0.05, 0.73, -0.236], way: [-0.06, -1, 0], edge: [-1, 0.06, 0] },
};
const V = (p: P3) => new Vector3(...p);
/** As a place and a turn. */
export function gripAt({ p, way, edge }: Hang, out = new Matrix4()): Matrix4 {
  const x = V(way).normalize();
  const y = V(edge).addScaledVector(x, -V(edge).dot(x)).normalize();
  return out.makeBasis(x, y, x.clone().cross(y)).setPosition(...p);
}
export const boneOf = (kind: Kind): number => (isLong(kind) ? CHEST : THIGH[handOf(kind)]);

/** What the rest of the body does with it. */
export type Sway = Record<'twist' | 'lean' | 'side' | 'nod' | 'look' | 'tilt' | 'low', number>;
export type Body = [twist: number, lean: number, side: number, nod: number, look: number, tilt: number, low: number];
interface Key extends Partial<Hang> {
  at: number;
  p: P3;
  elbow: P3;
  /** Twist, lean and side of the chest, then the head: down, to the right, and tilted, and how far the knees give. All for the right hand. */
  body?: Body;
}
/** Where a hand is on its way there or back. */
export interface Reach {
  hand: Matrix4;
  elbow: Vector3;
  body: Sway;
  /** How much of all this counts, from 0 at either end to 1. */
  much: number;
  /** From 0 to 1, how little the hand cares about what it is going to hold or has let go of. */
  loose: number;
  /** From 0 to 1, how much it goes along with the thigh and not with the chest. */
  thigh: number;
  /** From 0 to 1, how much of the way it is in the hand, for what the arm does by itself afterwards. */
  has: number;
}
export interface Track {
  long: number;
  /** Whether it is told as seen from the body and not from the chest. */
  free?: true;
  /** When the hand closes round it, or lets go. */
  grips: number;
  /** How far it is turned over in the hand by then, about its top edge: outwards, past the arm. */
  flips?: (t: number) => number;
  at(t: number): Reach;
}

/** Through all of them in one go. It slows down only where it turns round, and never swings past one of them. */
export function smoothly(at: number[], v: number[]): (t: number) => number {
  const d = v.slice(1).map((b, i) => (b - v[i]!) / (at[i + 1]! - at[i]!));
  const m = v.map((_, i) => { const [a, b] = [d[i - 1] ?? 0, d[i] ?? 0]; return a * b > 0 ? (2 * a * b) / (a + b) : 0; });
  return (t) => {
    const after = at.findIndex((x) => x > t);
    const i = after < 0 ? v.length - 2 : Math.max(0, after - 1);
    const h = at[i + 1]! - at[i]!;
    const k = Math.max(0, Math.min(1, (t - at[i]!) / h));
    return v[i]! * (1 + 2 * k) * (1 - k) ** 2 + m[i]! * h * k * (1 - k) ** 2 + v[i + 1]! * k * k * (3 - 2 * k) + m[i + 1]! * h * k * k * (k - 1);
  };
}
export const soft = (from: number, to: number, t: number) => {
  const k = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return k * k * (3 - 2 * k);
};
/** The same, but never as fast in the middle of it. */
const evenly = (from: number, to: number, t: number) => (soft(from, to, t) + Math.max(0, Math.min(1, (t - from) / (to - from)))) / 2;
const NONE: Body = [0, 0, 0, 0, 0, 0, 0];
interface Times { free?: true; grips: number; /** Until it counts in full, and from when on it counts less again. */ full: number; ends: number; takes: boolean; thigh?: (t: number) => number; flips?: (t: number) => number; slow?: number }
/** Keys are for the right hand: the left one does the same the other way round, apart from what is said about a holder, which is where it is. */
function track(keys: Key[], side: Side, times: Times): Track {
  const m = side === 'R' ? 1 : -1;
  const slow = times.slow ?? 1;
  const at = keys.map((k) => k.at);
  let [way, edge]: [P3, P3] = [[1, 0, 0], [0, 1, 0]];
  const unit = (v: P3): P3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
  const lines = keys.map((k) => {
    way = unit(k.way ?? way);
    edge = unit(k.edge ?? edge);
    const [twist, lean, tips, nod, look, tilt, low] = k.body ?? NONE;
    return [...k.p, ...way, ...edge, k.elbow[0], k.elbow[1], k.elbow[2] * m, twist * m, lean, tips * m, nod, look * m, tilt * m, low];
  });
  const all = lines[0]!.map((_, i) => smoothly(at, lines.map((l) => l[i]!)));
  const end = at.at(-1)!;
  const out: Reach = { hand: new Matrix4(), elbow: new Vector3(), body: { twist: 0, lean: 0, side: 0, nod: 0, look: 0, tilt: 0, low: 0 }, much: 0, loose: 0, thigh: 0, has: 0 };
  return {
    long: end * slow, grips: times.grips * slow, ...(times.free && { free: true }), ...(times.flips && { flips: (t) => times.flips!(t / slow) }),
    at(real) {
      const t = Math.max(0, Math.min(end, real / slow));
      const v = all.map((f) => f(t));
      gripAt({ p: [v[0]!, v[1]!, v[2]!], way: [v[3]!, v[4]!, v[5]!], edge: [v[6]!, v[7]!, v[8]!] }, out.hand);
      out.elbow.set(v[9]!, v[10]!, v[11]!).normalize();
      [out.body.twist, out.body.lean, out.body.side, out.body.nod, out.body.look, out.body.tilt, out.body.low] = v.slice(12) as [number, number, number, number, number, number, number];
      out.much = Math.min(soft(0, times.full, t), 1 - soft(times.ends, end, t));
      const { grips, takes } = times;
      out.loose = takes ? 1 - soft(grips * 0.55, grips * 0.95, t) : soft(grips, grips + 0.3, t);
      out.has = takes ? soft(grips, end, t) : 1 - soft(0, grips, t);
      out.thigh = times.thigh?.(t) ?? 0;
      return out;
    },
  };
}

const plus = (a: P3, b: P3, k: number): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** On the side of the hand that takes it. */
const beside = (side: Side) => (x: number, y: number, z: number): P3 => [x, y, side === 'R' ? z : -z];
/** How much longer than the lightest one everything takes. */
const HEFT: Record<Kind, number> = { dagger: 0.85, handgun: 0.95, sword: 0.95, shotgun: 1.05, axe: 1.2 };

/** A long gun turns over with the stock on the inside of the arm, and ends up with it under the forearm, where the other hand gets to the barrel. */
const GUN_OVER: Partial<Key> = { p: [0.14, 1.31, 0.29], way: [-0.88, 0.44, 0.1], edge: [-0.2, -0.5, -0.84], elbow: [-0.05, -0.88, 0.48] };
const GUN_ROUND: Partial<Key> = { p: [0.26, 1.24, 0.37], way: [-0.37, 0.74, -0.56], edge: [0.25, -0.97, -0.04], elbow: [0.32, -0.49, 0.81] };
const GUN_READY: Partial<Key> = { p: [0.35, 1.08, 0.22], way: [0.31, 0.93, -0.17], edge: [0.05, 0.38, -0.92], elbow: [-0.04, -0.3, 0.95] };
const over = (v: P3): P3 => [-v[0], -v[1], -v[2]];
/**
 * A dagger on the thigh points down, and a fist only does so with the blade on the side of the little finger. So it comes out and
 * goes in like that, with the thumb up, and turns over in the hand in front of the body, where there is room for it.
 */
const FIST: Pick<Key, 'way' | 'edge'> = { way: [0.3, 0.95, 0.06], edge: [-0.95, 0.3, 0] };
/** From the holder into the hand. The arm goes on by itself from the last of it. */
export function drawing(kind: Kind): Track {
  const [h, side] = [HANGS[kind], handOf(kind)];
  const s = beside(side);
  if (kind === 'dagger') {
    const up = over(h.way);
    const held = { way: up, edge: h.edge };
    const fist = { way: s(...FIST.way!), edge: s(...FIST.edge!) };
    return track([
      { at: 0, ...held, p: s(0.07, 0.72, 0.32), elbow: [-1, 0, 0.35] },
      { at: 0.2, p: s(0.05, 0.86, 0.33), elbow: [-1, 0, 0.4], body: [0.05, 0.03, 0.06, 0.1, 0.25, 0.04, 0.01] },
      { at: 0.4, p: plus(h.p, up, 0.02), elbow: [-1, 0, 0.4], body: [0.1, 0.05, 0.1, 0.2, 0.3, 0.06, 0.02] },
      { at: 0.46, p: h.p, elbow: [-1, 0, 0.4], body: [0.1, 0.05, 0.1, 0.2, 0.3, 0.06, 0.02] },
      { at: 0.54, p: h.p, elbow: [-1, 0, 0.4], body: [0.1, 0.05, 0.1, 0.18, 0.25, 0.06, 0.02] },
      { at: 0.8, ...held, p: plus(plus(h.p, up, 0.34), s(0.1, 0, 0.07), 1), elbow: [-1, -0.3, 0.35], body: [0.05, 0.02, 0.02, 0.1, 0.12, 0, 0] },
      { at: 1.05, ...fist, p: s(0.27, 1.06, 0.3), elbow: [-0.9, -0.6, 0.4], body: [-0.03, 0.01, 0, 0.05, 0.08, 0, 0] },
      { at: 1.25, p: s(0.31, 1.0, 0.29), elbow: [-0.7, -0.8, 0.4] },
    ], side, { grips: 0.5, full: 0.18, ends: 0.98, takes: true, thigh: (t) => 1 - soft(0.55, 0.85, t), flips: (t) => Math.PI * (1 - evenly(0.72, 1.2, t)), slow: HEFT[kind] });
  }
  if (!isLong(kind)) {
    const up = over(h.way);
    const ahead = { way: s(0.75, -0.65, 0), edge: s(0.65, 0.75, 0) };
    return track([
      { at: 0, ...h, p: s(0.06, 0.68, 0.33), elbow: [-1, 0, 0.35] },
      { at: 0.2, p: s(-0.01, 0.84, 0.35), elbow: [-1, 0.15, 0.45], body: [0.05, 0.03, 0.06, 0.1, 0.25, 0.04, 0.01] },
      { at: 0.4, p: plus(h.p, up, 0.02), elbow: [-1, 0.1, 0.45], body: [0.1, 0.05, 0.1, 0.2, 0.3, 0.06, 0.02] },
      { at: 0.46, p: h.p, elbow: [-1, 0.1, 0.45], body: [0.1, 0.05, 0.1, 0.2, 0.3, 0.06, 0.02] },
      { at: 0.54, p: h.p, elbow: [-1, 0.1, 0.45], body: [0.1, 0.05, 0.1, 0.18, 0.25, 0.06, 0.02] },
      { at: 0.74, ...h, p: plus(plus(h.p, up, 0.2), s(-0.03, 0, 0.05), 1), elbow: [-1, 0.12, 0.26], body: [0.08, 0.02, 0.02, 0.05, 0.05, 0, 0] },
      { at: 0.95, ...ahead, p: s(0.18, 0.98, 0.3), elbow: [-1, -0.3, 0.45], body: [-0.05, 0.02, 0, 0, 0, 0, 0] },
      { at: 1.15, p: s(0.3, 1.0, 0.27), elbow: [-0.7, -0.8, 0.4] },
    ], side, { grips: 0.5, full: 0.18, ends: 0.78, takes: true, thigh: (t) => 1 - soft(0.55, 0.85, t), slow: HEFT[kind] });
  }
  // Up past the ear, over the shoulder, and down on to the handle from above. Then the whole chest pulls.
  const off = plus(plus(h.p, h.way, -0.12), [-0.03, 0, 0], 1);
  // The shotgun goes past what lies across the back, which reaches to the right hip, and soon points the way the forearm does: a
  // hand does not bend far sideways round the grip of a gun.
  const gun = (key: Partial<Key>) => kind === 'shotgun' && key;
  return track([
    { at: 0, ...h, p: s(0.07, 0.68, 0.33), elbow: [-0.9, -0.2, 0.5] },
    { at: 0.22, p: s(0.3, 1.0, 0.27), elbow: [-0.2, -1, 0.4], body: [0.02, 0.02, 0, 0.04, 0.05, 0, 0.01] },
    { at: 0.42, p: s(0.25, 1.38, 0.31), elbow: [0.5, -0.7, 0.5], body: [0.14, -0.03, -0.06, 0.08, 0.25, -0.08, 0.01] },
    { at: 0.6, p: s(-0.06, 1.55, 0.31), elbow: [0.8, 0.45, 0.4], body: [0.28, -0.07, -0.12, 0.14, 0.34, -0.12, 0] },
    { at: 0.78, p: plus(plus(h.p, h.way, -0.03), [-0.012, 0, 0], 1), elbow: [0.35, 1, 0.3], body: [0.32, -0.05, -0.13, 0.16, 0.3, -0.12, 0.01] },
    { at: 0.86, p: h.p, elbow: [0.35, 1, 0.3], body: [0.32, -0.04, -0.13, 0.16, 0.28, -0.12, 0.02] },
    { at: 0.96, ...h, elbow: [0.2, 1, 0.35], body: [0.3, 0, -0.1, 0.14, 0.22, -0.1, 0.035], ...gun({ elbow: [0.06, 0.85, 0.57] }) },
    { at: 1.14, p: off, way: plus(h.way, [-0.3, 0, 0], 1), edge: plus(h.edge, [0.8, -0.8, -0.2], 1), elbow: [0.3, 1, 0.4], body: [0.16, 0.02, -0.05, 0.1, 0.12, -0.05, 0.03], ...gun({ p: [-0.3, 1.27, 0.25], way: [-0.34, -0.73, 0.51], edge: [0.88, -0.04, -0.18], elbow: [0.4, 1, 0.17] }) },
    { at: 1.32, p: s(-0.12, 1.56, 0.32), way: s(-0.9, -0.2, -0.2), edge: s(0.3, -0.95, 0), elbow: [0.8, 0.4, 0.45], body: [-0.04, 0.07, 0, 0.06, 0.04, 0, 0.015], ...gun({ p: [-0.13, 1.54, 0.29], way: [-0.97, 0.01, -0.19], edge: [0.3, -0.99, -0.12] }) },
    { at: 1.48, p: s(0.16, 1.52, 0.33), way: s(-0.85, 0.55, 0.06), edge: s(-0.5, -0.85, 0), elbow: [0.7, -0.35, 0.6], body: [-0.18, 0.12, 0.03, 0.04, 0.06, 0, 0.02], ...gun(GUN_OVER) },
    { at: 1.66, p: s(0.28, 1.3, 0.34), way: s(-0.1, 1, 0.18), edge: s(-1, -0.15, 0), elbow: [0.1, -1, 0.5], body: [-0.16, 0.09, 0.02, 0.02, -0.04, 0, 0.025], ...gun(GUN_ROUND) },
    { at: 2, p: s(0.33, 1.02, 0.28), way: s(0.35, 0.93, 0.03), edge: s(-0.93, 0.35, 0), elbow: [-0.6, -0.8, 0.4], ...gun(GUN_READY) },
  ], side, { grips: 0.91, full: 0.2, ends: 1.5, takes: true, slow: HEFT[kind] });
}
/** From the hand into the holder. Starts from wherever the hand has it. */
export function stowing(kind: Kind): Track {
  const [h, side] = [HANGS[kind], handOf(kind)];
  const s = beside(side);
  if (kind === 'dagger') {
    const up = over(h.way);
    const held = { way: up, edge: h.edge };
    return track([
      { at: 0, way: s(...FIST.way!), edge: s(...FIST.edge!), p: s(0.29, 1.02, 0.3), elbow: [-0.8, -0.7, 0.4] },
      { at: 0.3, p: s(0.25, 1.07, 0.3), elbow: [-0.9, -0.6, 0.4], body: [0.02, 0.01, 0.01, 0.12, 0.15, 0.03, 0] },
      { at: 0.56, ...held, p: plus(plus(h.p, up, 0.34), s(0.1, 0, 0.07), 1), elbow: [-1, -0.3, 0.35], body: [0.06, 0.04, 0.06, 0.26, 0.33, 0.06, 0.01] },
      { at: 0.72, p: plus(plus(h.p, up, 0.16), s(0.03, 0, 0.025), 1), elbow: [-1, -0.1, 0.4], body: [0.1, 0.06, 0.1, 0.28, 0.35, 0.06, 0.02] },
      { at: 0.9, p: h.p, elbow: [-1, 0, 0.4], body: [0.1, 0.06, 0.1, 0.22, 0.28, 0.06, 0.02] },
      { at: 1, p: h.p, elbow: [-1, 0, 0.4], body: [0.09, 0.05, 0.09, 0.15, 0.2, 0.05, 0.02] },
      { at: 1.16, p: s(0.07, 0.82, 0.34), elbow: [-1, 0, 0.4], body: [0.03, 0.02, 0.03, 0.05, 0.05, 0, 0] },
      { at: 1.36, p: s(0.08, 0.7, 0.32), elbow: [-1, 0, 0.35] },
    ], side, { grips: 0.95, full: 0.3, ends: 1.08, takes: false, thigh: (t) => soft(0.4, 0.62, t), flips: (t) => Math.PI * evenly(0.04, 0.54, t), slow: HEFT[kind] });
  }
  if (!isLong(kind)) {
    const up = over(h.way);
    const ahead = { way: s(0.75, -0.65, 0), edge: s(0.65, 0.75, 0) };
    return track([
      { at: 0, ...ahead, p: s(0.24, 1.0, 0.3), elbow: [-0.8, -0.6, 0.45] },
      { at: 0.24, p: s(0.14, 0.99, 0.31), elbow: [-1, -0.2, 0.45], body: [0.04, 0.02, 0.03, 0.15, 0.2, 0.04, 0] },
      { at: 0.48, ...h, p: plus(plus(h.p, up, 0.2), s(-0.02, 0, 0.05), 1), elbow: [-1, 0.12, 0.26], body: [0.08, 0.05, 0.08, 0.28, 0.35, 0.06, 0.01] },
      { at: 0.62, p: plus(plus(h.p, up, 0.1), [0.02, 0, 0.012], 1), elbow: [-1, 0.12, 0.28], body: [0.1, 0.06, 0.1, 0.28, 0.35, 0.06, 0.02] },
      { at: 0.8, p: h.p, elbow: [-1, 0.1, 0.45], body: [0.1, 0.06, 0.1, 0.22, 0.28, 0.06, 0.02] },
      { at: 0.9, p: h.p, elbow: [-1, 0.1, 0.45], body: [0.09, 0.05, 0.09, 0.15, 0.2, 0.05, 0.02] },
      { at: 1.05, p: s(0.03, 0.75, 0.34), elbow: [-1, 0.1, 0.45], body: [0.03, 0.02, 0.03, 0.05, 0.05, 0, 0] },
      { at: 1.25, p: s(0.07, 0.66, 0.32), elbow: [-1, 0, 0.35] },
    ], side, { grips: 0.85, full: 0.36, ends: 0.98, takes: false, thigh: (t) => soft(0.3, 0.5, t), slow: HEFT[kind] });
  }
  const gun = (key: Partial<Key>) => kind === 'shotgun' && key;
  return track([
    { at: 0, p: s(0.33, 1.1, 0.3), ...(kind === 'axe' ? { way: s(-0.2, 0.98, 0.05), edge: s(-0.98, -0.2, 0) } : { way: s(0.2, 0.97, 0.05), edge: s(-0.97, 0.2, 0) }), elbow: [-0.4, -0.8, 0.5], ...gun(GUN_READY) },
    { at: 0.26, p: s(0.27, 1.32, 0.36), way: s(-0.15, 1, 0.08), edge: s(-1, -0.15, 0), elbow: [0.2, -1, 0.5], body: [-0.1, 0.05, 0.02, 0.04, 0.05, 0, 0.02], ...gun(GUN_ROUND) },
    { at: 0.46, p: s(0.15, 1.53, 0.33), way: s(-0.85, 0.5, 0.05), edge: s(-0.5, -0.85, 0), elbow: [0.7, -0.3, 0.6], body: [0.04, 0, -0.03, 0.06, 0.18, -0.04, 0], ...gun(GUN_OVER) },
    { at: 0.66, p: s(-0.14, 1.56, 0.32), way: s(-0.9, -0.3, -0.15), edge: s(0.3, -0.95, 0), elbow: [0.75, 0.5, 0.42], body: [0.18, -0.06, -0.09, 0.12, 0.32, -0.1, 0], ...gun({ p: [-0.13, 1.54, 0.36], way: [-0.84, 0.05, 0.3], edge: [0.26, -0.95, -0.04] }) },
    { at: 0.88, p: plus(plus(h.p, h.way, -0.15), [-0.035, 0, 0], 1), way: plus(h.way, [-0.2, 0, 0], 1), edge: plus(h.edge, [0.8, -0.8, -0.2], 1), elbow: [0.3, 1, 0.4], body: [0.29, -0.06, -0.12, 0.16, 0.34, -0.12, 0], ...gun({ p: [-0.29, 1.3, 0.26], way: [-0.59, -0.67, 0.39], edge: [0.97, -0.12, -0.11] }) },
    { at: 1.02, p: plus(plus(h.p, h.way, -0.1), [-0.004, 0, 0], 1), way: h.way, edge: h.edge, elbow: [0.25, 1, 0.38], body: [0.32, -0.05, -0.13, 0.17, 0.32, -0.12, 0.01], ...gun({ p: [-0.262, 1.22, 0.18], way: [-0.05, -1, 0], edge: [0.95, -0.05, -0.12], elbow: [0.27, 0.9, 0.41] }) },
    { at: 1.24, ...h, elbow: kind === 'shotgun' ? [0.03, 0.75, 0.65] : [0.2, 1, 0.35], body: [0.32, -0.02, -0.12, 0.16, 0.26, -0.12, 0.03] },
    { at: 1.34, p: h.p, elbow: kind === 'shotgun' ? [0.03, 0.75, 0.65] : [0.2, 1, 0.35], body: [0.29, -0.02, -0.11, 0.13, 0.2, -0.11, 0.025] },
    { at: 1.52, p: s(-0.14, 1.48, 0.31), elbow: [0.7, 0.6, 0.4], body: [0.17, -0.03, -0.06, 0.07, 0.1, -0.06, 0] },
    { at: 1.7, p: s(0.22, 1.35, 0.31), elbow: [0.6, -0.6, 0.5], body: [0.03, 0, -0.02, 0, 0, 0, 0] },
    { at: 1.9, p: s(0.28, 0.98, 0.28), elbow: [-0.2, -1, 0.4], body: [0, 0.01, 0, 0, 0, 0, 0] },
    { at: 2.15, p: s(0.08, 0.68, 0.32), elbow: [-0.9, -0.2, 0.45] },
  ], side, { grips: 1.29, full: kind === 'axe' ? 0.6 : 0.4, ends: 1.75, takes: false, slow: HEFT[kind] });
}
/** Down on to something else than the holder, at `to`, as seen from the body. `down` is how far they bend for it. */
export function laying(kind: Kind, to: Hang, elbow: P3, body: Body, over: P3 = [-0.06, 0.09, 0]): Track {
  const side = handOf(kind);
  const half = body.map((v) => v * 0.6) as Body;
  const m = side === 'R' ? 1 : -1;
  return track([
    { at: 0, ...to, p: plus(to.p, over, 1.6), elbow, body: NONE },
    { at: 0.35, p: plus(to.p, over, 1), elbow, body: half },
    { at: 0.65, p: to.p, elbow, body },
    { at: 0.8, p: to.p, elbow, body },
    { at: 1, p: plus(to.p, [-0.1, 0.02, 0.03 * m], 1), elbow, body: half },
    { at: 1.3, p: plus(to.p, [-0.16, 0.0, 0.03 * m], 1), elbow },
  ], side, { free: true, grips: 0.73, full: 0.42, ends: 0.85, takes: false, slow: HEFT[kind] });
}
/** And up again from there. */
export function lifting(kind: Kind, to: Hang, elbow: P3, body: Body, over: P3 = [-0.06, 0.09, 0]): Track {
  const side = handOf(kind);
  const half = body.map((v) => v * 0.6) as Body;
  const m = side === 'R' ? 1 : -1;
  return track([
    { at: 0, ...to, p: plus(to.p, [-0.16, 0.02, 0.03 * m], 1), elbow },
    { at: 0.3, p: plus(to.p, [-0.08, 0.02, 0.02 * m], 1), elbow, body: half },
    { at: 0.5, p: to.p, elbow, body },
    { at: 0.62, p: to.p, elbow, body },
    { at: 0.9, p: plus(to.p, over, 1), elbow, body: half },
    { at: 1.25, p: plus(to.p, over, 1.6), elbow },
  ], side, { free: true, grips: 0.56, full: 0.36, ends: 0.8, takes: true, slow: HEFT[kind] });
}
/** One hand of the two that take the belt off and hang it up on a hook at `hook`. Backwards it is how it goes on again. */
export const BELT = { long: 2.3, opens: 0.72, hung: 1.58 };
export function unbuckling(side: Side, hook: P3): Track {
  const s = beside(side);
  const m = side === 'R' ? 1 : -1;
  const elbow: P3 = [-0.6, -0.6, 0.8];
  // Both hands add their half of it.
  const body = (lean: number, nod: number, low: number): Body => [0, lean / 2, 0, nod / 2, 0, 0, low / 2];
  return track([
    { at: 0, ...HANGS.handgun, p: s(0.07, 0.68, 0.33), elbow: [-1, 0, 0.4] },
    { at: 0.28, p: s(0.2, 0.84, 0.2), elbow, body: body(0.08, 0.3, 0) },
    { at: 0.45, p: s(0.2, 0.74, 0.055), elbow, body: body(0.12, 0.45, 0.01) },
    { at: 0.6, p: s(0.205, 0.745, 0.045), elbow, body: body(0.12, 0.45, 0.01) },
    { at: 0.72, p: s(0.2, 0.735, 0.06), elbow, body: body(0.12, 0.42, 0.01) },
    { at: 1.08, p: s(0.36, 0.86, 0.07), elbow, body: body(0.02, 0.3, 0.01) },
    { at: 1.4, p: [hook[0] - 0.02, hook[1] + 0.05, hook[2] + 0.05 * m], elbow: [-0.4, -0.8, 0.7], body: body(0.12, 0.1, 0) },
    { at: 1.54, p: [hook[0] - 0.02, hook[1] + 0.015, hook[2] + 0.05 * m], elbow: [-0.4, -0.8, 0.7], body: body(0.14, 0.12, 0) },
    { at: 1.64, p: [hook[0] - 0.02, hook[1] + 0.015, hook[2] + 0.05 * m], elbow: [-0.4, -0.8, 0.7], body: body(0.13, 0.1, 0) },
    { at: 1.9, p: s(0.28, 0.98, 0.26), elbow: [-0.7, -0.6, 0.6], body: body(0.04, 0, 0) },
    { at: BELT.long, p: s(0.08, 0.68, 0.33), elbow: [-1, 0, 0.4] },
  ], side, { free: true, grips: BELT.hung, full: 0.3, ends: 1.85, takes: false });
}
