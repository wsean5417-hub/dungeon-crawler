/** You: a blade in the left hand and a gun in the right. */
import type { Stance } from '../rig';
import { act, faceTo, farTo, type Key, mirror, tipOf } from './act';
import { beam, bodyOf, gash, shoot, type Shot, wayTo } from './hits';
import type { Act, Move } from './types';

/** Keeps the gun out of the way of the blade. */
const GUN_BACK: Stance = { R: { p: [-0.02, 0.86, 0.42], way: [0.85, -0.45, 0.25], free: true }, elbowR: [-0.8, -0.2, 0.5] };
/** Further to go to somebody on a corner. */
const extra = ({ u, to }: Act) => Math.max(0, farTo(u, to) - 1);

/** The same blow for somebody on a corner, who is further off, and for somebody low, who has to be stooped to. */
function aimed(a: Act, keys: Key[], at: number): Key[] {
  const far = extra(a);
  const low = Math.max(0, Math.min(1, (1.15 - (a.target?.height ?? 1.5)) / 0.4));
  if (!far && !low) return keys;
  return keys.map((k) => {
    if (k.rest) return k;
    const much = far * Math.min(1, k.at / at);
    const out: Key = { ...k, go: (k.go ?? 0) + much };
    if (k.footL) out.footL = [k.footL[0] + much, k.footL[1], k.footL[2], k.footL[3] ?? 0];
    const { p, way } = k.L ?? {};
    if (low && p && way && k.at >= at - 1 && way[0] > 0.3) {
      out.L = { ...k.L, p: [p[0], p[1] - 0.12 * low, p[2]], way: [way[0], way[1] - 0.38 * low, way[2]] };
      if (k.hip) out.hip = [k.hip[0], k.hip[1] - 0.05 * low, k.hip[2]];
      if (k.lean !== undefined) out.lean = k.lean + 0.14 * low;
    }
    return out;
  });
}

/** Everyone else has their blade in the left hand. */
const RIGHT_HANDED = new Set(['pirate 0']);
/** A blow with the blade that lands on frame `at`. Blood flies the way the blade goes: forwards, up and to the right. */
async function blow(a: Act, keys: Key[], at: number, fly: [ahead: number, up: number, right: number], more: { trail?: [from: number, to: number]; much?: number; root?: number; shake?: number; on?: Record<number, () => unknown> } = {}): Promise<void> {
  const { view, u, to, target, land } = a;
  faceTo(u, to);
  let landing: Promise<unknown> | undefined;
  const right = RIGHT_HANDED.has(u.shape);
  const side = right ? 'R' : 'L';
  const over = right ? -1 : 1;
  await act(view, u, right ? aimed(a, keys, at).map(mirror) : aimed(a, keys, at), {
    ...(more.trail && { trail: [{ side, from: more.trail[0], to: more.trail[1], root: more.root ?? 0.45 }] }),
    on: { ...more.on, [at]: () => {
      const { x, z } = wayTo(u, to);
      const body = bodyOf(target, to, 0.55);
      const tip = tipOf(u, side);
      body.y = Math.max(0.2, (body.y + tip.y) / 2);
      gash(view, target, body, { x: x * fly[0] - z * fly[2] * over, y: fly[1], z: z * fly[0] + x * fly[2] * over }, more.much);
      if (more.shake) void view.shake(more.shake);
      landing = land();
    } },
  });
  await landing;
}

const shoulderCut: Move = (a) => blow(a, [
  { at: 2, ...GUN_BACK, hip: [-0.05, -0.05, 0], turn: -0.2, twist: -0.5, lean: -0.08, footL: [0.12, 0.07, 0], footR: [0, 0, 0.02], L: { p: [-0.16, 1.32, -0.36], way: [-0.4, 0.88, -0.2], free: true }, elbowL: [-0.3, -0.4, -0.9], ease: 'out' },
  { at: 3, hip: [-0.05, -0.07, 0], L: { p: [-0.18, 1.3, -0.36], way: [-0.55, 0.8, -0.2], free: true } },
  { at: 4, ...GUN_BACK, go: 0.08, hip: [0.03, -0.1, 0], turn: 0.05, twist: 0.1, lean: 0.12, footL: [0.32, 0, 0], footR: [-0.04, 0, 0.02, 0.3], L: { p: [0.3, 1.2, -0.16], way: [0.8, 0.55, -0.12], free: true }, ease: 'line' },
  { at: 5, go: 0.1, hip: [0.05, -0.13, 0], turn: 0.15, twist: 0.4, lean: 0.24, L: { p: [0.33, 0.92, 0.0], way: [0.95, -0.2, 0.22], free: true }, ease: 'line' },
  { at: 6, twist: 0.5, lean: 0.28, L: { p: [0.28, 0.82, 0.08], way: [0.78, -0.42, 0.45], free: true } },
  { at: 7, twist: 0.52, lean: 0.24, L: { p: [0.3, 0.8, 0.1], way: [0.7, -0.4, 0.58], free: true } },
  { at: 10, rest: true },
], 5, [0.5, -0.1, 1], { trail: [3, 6], much: 1.2 });

const runThrough: Move = (a) => blow(a, [
  { at: 2, ...GUN_BACK, hip: [-0.1, -0.12, 0], turn: -0.3, twist: -0.35, lean: 0.05, footL: [0.05, 0.05, 0], footR: [-0.12, 0, 0.04], L: { p: [-0.12, 0.95, -0.4], way: [1, 0.05, 0.12], free: true }, elbowL: [-1, 0, -0.4], ease: 'out' },
  { at: 3, hip: [-0.12, -0.14, 0] },
  { at: 4, ...GUN_BACK, go: 0.16, hip: [0.08, -0.2, 0], turn: 0.1, twist: 0.3, lean: 0.24, footL: [0.42, 0, 0], footR: [-0.16, 0, 0.04, 0.5], L: { p: [0.34, 0.98, -0.14], way: [1, 0.02, 0.05], free: true }, ease: 'line' },
  // It stays in for a moment, and turns.
  { at: 6, go: 0.18, lean: 0.27, L: { p: [0.35, 0.97, -0.13], way: [1, 0.05, 0.05], edge: [0, 0.4, 0.9], free: true } },
  { at: 7, go: 0.08, hip: [-0.04, -0.14, 0], turn: -0.1, twist: -0.1, lean: 0.08, L: { p: [0.05, 0.94, -0.36], way: [0.98, 0.14, 0], free: true }, ease: 'line' },
  { at: 10, rest: true },
], 4, [1, 0.15, 0], { much: 0.9, on: { 7: () => gash(a.view, a.target, bodyOf(a.target, a.to, 0.6), { x: -wayTo(a.u, a.to).x, y: 0.1, z: -wayTo(a.u, a.to).z }, 0.8) } });

const risingCut: Move = (a) => blow(a, [
  // Coiled low, blade behind the right hip.
  { at: 2, ...GUN_BACK, hip: [-0.02, -0.18, 0], turn: 0.25, twist: 0.45, lean: 0.24, footL: [0.16, 0, -0.02], footR: [-0.12, 0, 0.04, 0.2], L: { p: [0.27, 0.72, 0.05], way: [0.15, -0.35, 0.9], edge: [1, 0, 0], free: true }, R: { p: [-0.12, 0.98, 0.38], way: [0.3, 0.85, 0.3], free: true }, ease: 'out' },
  { at: 3, hip: [-0.02, -0.2, 0], twist: 0.5 },
  { at: 4, go: 0.08, hip: [0.04, -0.12, 0], turn: 0.05, twist: 0.1, lean: 0.12, footL: [0.32, 0, -0.02], L: { p: [0.36, 0.84, -0.06], way: [0.93, -0.1, 0.35], free: true }, ease: 'line' },
  { at: 5, go: 0.1, hip: [0.03, -0.04, 0], turn: -0.15, twist: -0.3, lean: -0.02, L: { p: [0.3, 1.18, -0.28], way: [0.78, 0.6, -0.2], free: true }, ease: 'line' },
  { at: 6, hip: [0.02, 0, 0], turn: -0.2, twist: -0.45, lean: -0.1, L: { p: [0.05, 1.36, -0.42], way: [0.1, 0.95, -0.35], free: true } },
  { at: 7, lean: -0.08, L: { p: [0.02, 1.34, -0.43], way: [-0.05, 0.95, -0.4], free: true } },
  { at: 10, rest: true },
], 4, [0.4, 1, -0.7], { trail: [3, 6], much: 1.2 });

// Dagger: 0.4 long, so all of it is closer in.
const gutStab: Move = (a) => blow(a, [
  { at: 1, ...GUN_BACK, hip: [-0.03, -0.12, 0], turn: -0.25, twist: -0.3, lean: 0.12, footL: [0.12, 0.06, 0], L: { p: [-0.1, 0.8, -0.38], way: [1, 0.05, 0.15], free: true }, elbowL: [-1, 0.1, -0.3], ease: 'line' },
  { at: 2, go: 0.12, hip: [0.05, -0.18, 0], turn: 0.05, twist: 0, footL: [0.32, 0, 0], footR: [0, 0, 0.02, 0.4], lean: 0.2 },
  { at: 3, go: 0.2, hip: [0.06, -0.17, 0], turn: 0.2, twist: 0.3, lean: 0.2, footR: [0.02, 0, 0.02, 0.5], L: { p: [0.35, 0.84, -0.12], way: [0.95, 0.32, 0.05], free: true }, ease: 'line' },
  // Drives it up.
  { at: 5, go: 0.22, hip: [0.07, -0.1, 0], lean: 0.14, L: { p: [0.36, 0.98, -0.11], way: [0.85, 0.55, 0.05], free: true } },
  { at: 6, go: 0.1, hip: [-0.02, -0.12, 0], turn: -0.1, twist: -0.2, lean: 0.1, footR: [0, 0.03, 0.02], L: { p: [0.05, 0.9, -0.36], way: [0.95, 0.2, 0], free: true }, ease: 'line' },
  { at: 9, rest: true },
], 3, [0.7, 0.8, 0], { much: 0.8, on: { 6: () => gash(a.view, a.target, bodyOf(a.target, a.to, 0.6), { x: -wayTo(a.u, a.to).x, y: 0.1, z: -wayTo(a.u, a.to).z }, 0.7) } });

const fromAbove: Move = (a) => blow(a, [
  { at: 2, ...GUN_BACK, go: 0.1, hip: [0.02, 0.0, 0], turn: -0.15, twist: -0.35, lean: -0.12, footL: [0.25, 0.08, 0], footR: [0, 0, 0.02, 0.5], L: { p: [0.02, 1.52, -0.34], way: [0.35, 0.3, 0.1], edge: [0, 1, 0], free: true }, elbowL: [0.2, 0, -1], ease: 'out' },
  { at: 3, go: 0.14, L: { p: [0.0, 1.55, -0.33], way: [0.6, -0.05, 0.1], free: true } },
  { at: 4, go: 0.18, hip: [0.08, -0.14, 0], turn: 0.1, twist: 0.32, lean: 0.36, footL: [0.32, 0, 0], footR: [0, 0, 0.02, 0.5], L: { p: [0.4, 1.12, -0.08], way: [0.72, -0.7, 0], free: true }, ease: 'in' },
  { at: 6, go: 0.19, hip: [0.08, -0.2, 0], lean: 0.42, L: { p: [0.42, 0.94, -0.08], way: [0.74, -0.68, 0], free: true } },
  { at: 7, go: 0.18, hip: [-0.02, -0.08, 0], lean: 0.05, twist: -0.1, footR: [0, 0.03, 0.02], L: { p: [0.15, 1.1, -0.34], way: [0.9, 0.3, -0.1], free: true }, ease: 'line' },
  { at: 10, rest: true },
], 4, [0.2, -0.5, 0.3], { much: 1.1 });

const twoSlashes: Move = (a) => {
  const { view, u, to, target } = a;
  return blow(a, [
    { at: 1, ...GUN_BACK, hip: [-0.02, -0.1, 0], turn: -0.2, twist: -0.35, lean: 0.1, footL: [0.14, 0.05, 0], L: { p: [0.02, 1.16, -0.45], way: [0.35, 0.5, -0.8], free: true }, ease: 'line' },
    { at: 3, go: 0.16, hip: [0.04, -0.15, 0], turn: 0.15, twist: 0.35, lean: 0.18, footL: [0.32, 0, 0], footR: [0.05, 0, 0.02, 0.3], L: { p: [0.4, 1.0, 0.02], way: [0.75, -0.1, 0.65], free: true }, ease: 'line' },
    { at: 4, L: { p: [0.3, 0.9, 0.12], way: [0.3, 0.05, 0.95], free: true }, twist: 0.45 },
    { at: 5, go: 0.18, turn: 0.05, twist: 0, L: { p: [0.44, 1.05, -0.12], way: [0.95, 0.15, 0.1], free: true }, ease: 'line' },
    { at: 6, turn: -0.15, twist: -0.3, lean: 0.05, L: { p: [0.2, 1.2, -0.45], way: [0.4, 0.45, -0.8], free: true } },
    { at: 7, L: { p: [0.17, 1.2, -0.46], way: [0.25, 0.5, -0.8], free: true } },
    { at: 9, rest: true },
  ], 5, [0.3, 0.5, -1], { trail: [1, 6], root: 0.35, on: { 2: () => {
    const { x, z } = wayTo(u, to);
    gash(view, target, bodyOf(target, to, 0.6), { x: -z, y: 0.1, z: x }, 0.6);
  } } });
};

// The battle axe hits everyone next to you. One hand only, so all the weight has to come from the hips.
const hew: Move = (a) => blow(a, [
  { at: 1, ...GUN_BACK, hip: [-0.02, -0.06, 0], turn: -0.25, twist: -0.4, footL: [-0.02, 0, -0.03], footR: [0.02, 0, 0.03], L: { p: [0.02, 0.92, -0.46], way: [-0.1, 0.55, -0.85], edge: [0.9, 0, -0.1], free: true }, elbowL: [-0.4, -0.5, -0.8] },
  { at: 3, hip: [-0.06, -0.14, 0], turn: -0.5, twist: -0.75, lean: 0.12, footL: [-0.1, 0, -0.05], footR: [0.12, 0, 0.05], L: { p: [-0.32, 0.96, -0.32], way: [-0.9, 0.12, -0.4], edge: [0.4, 0, -0.9], free: true }, ease: 'out' },
  { at: 4, turn: -0.3, twist: -0.3, L: { p: [-0.02, 0.94, -0.5], way: [-0.15, 0.05, -1], edge: [1, 0, -0.1], free: true }, ease: 'in' },
  { at: 5, go: 0.05, hip: [0.03, -0.16, 0], turn: 0.05, twist: 0.25, lean: 0.2, footL: [0.16, 0, -0.05], L: { p: [0.4, 0.92, -0.16], way: [0.98, -0.05, 0], edge: [0, 0, 1], free: true }, ease: 'line' },
  { at: 6, go: 0.05, turn: 0.4, twist: 0.7, lean: 0.22, footR: [0.05, 0, 0.05, 0.4], L: { p: [0.34, 0.9, 0.2], way: [0.4, 0, 0.92], edge: [-0.9, 0, 0.4], free: true }, ease: 'line' },
  // It pulls the arm along before it stops.
  { at: 7, turn: 0.5, twist: 0.85, lean: 0.24, footL: [0.22, 0, 0.02], L: { p: [0.28, 0.86, 0.26], way: [0.05, -0.12, 0.98], edge: [-1, 0, 0.1], free: true } },
  { at: 8, L: { p: [0.28, 0.84, 0.26], way: [0.1, -0.22, 0.96], edge: [-1, 0, 0.1], free: true } },
  { at: 12, rest: true },
], 5, [0.4, 0.1, 1], { trail: [3, 7], root: 0.55, much: 1.4, shake: 0.35, on: { 6: () => others(a) } });
/** Everyone else it goes through. */
const others = ({ view, u, target, hits }: Act) => {
  for (const h of hits) {
    const one = view.units.get(h.target);
    if (!one || one === target) continue;
    const at = bodyOf(one, { x: 0, y: 0 }, 0.55);
    gash(view, one, at, { x: at.x - u.body.position.x, y: 0.2, z: at.z - u.body.position.z });
  }
};

const splitting: Move = (a) => blow(a, [
  { at: 1, ...GUN_BACK, hip: [-0.02, -0.1, 0], twist: -0.2, lean: 0.12, L: { p: [0.2, 0.8, -0.42], way: [0.5, -0.3, -0.5], edge: [0.5, 0.8, 0], free: true } },
  { at: 3, hip: [-0.02, 0.0, 0], turn: -0.2, twist: -0.35, lean: -0.24, footL: [0.12, 0.09, 0], footR: [0, 0, 0.03], L: { p: [-0.12, 1.5, -0.32], way: [-0.55, 0.8, -0.1], edge: [0.8, 0.55, 0], free: true }, elbowL: [0.3, 0.1, -1], ease: 'out' },
  { at: 4, L: { p: [-0.12, 1.52, -0.32], way: [-0.75, 0.6, -0.1], edge: [0.6, 0.75, 0], free: true } },
  { at: 5, go: 0.1, hip: [0.04, -0.08, 0], turn: 0.05, twist: 0.1, lean: 0.2, footL: [0.36, 0, 0], footR: [-0.02, 0, 0.03, 0.4], L: { p: [0.36, 1.24, -0.18], way: [0.86, 0.5, 0], edge: [0.5, -0.86, 0], free: true }, ease: 'in' },
  { at: 6, go: 0.14, hip: [0.06, -0.24, 0], turn: 0.15, twist: 0.32, lean: 0.62, L: { p: [0.42, 0.56, -0.08], way: [0.9, -0.42, 0.05], edge: [-0.42, -0.9, 0], free: true }, ease: 'line' },
  { at: 8, hip: [0.06, -0.26, 0], lean: 0.66 },
  // Wrenches it out.
  { at: 9, go: 0.08, hip: [-0.06, -0.16, 0], lean: 0.3, twist: 0, L: { p: [0.28, 0.72, -0.3], way: [0.85, 0.15, -0.2], free: true }, ease: 'line' },
  { at: 12, rest: true },
], 5, [0.6, -0.4, 0.3], { trail: [4, 6], root: 0.55, much: 1.6, on: { 6: () => {
  const at = tipOf(a.u, 'L');
  a.view.effects.dust(at.x - 0.5, at.z - 0.5, 0.6);
  a.view.effects.spray('spark', 14, at.x, 0.06, at.z, 0, 2, 0, 2.2, 0.35);
  void a.view.shake(0.8);
  others(a);
} } });

const thereAndBack: Move = (a) => blow(a, [
  { at: 2, ...GUN_BACK, hip: [-0.04, -0.12, 0], turn: -0.35, twist: -0.6, lean: 0.1, footL: [-0.04, 0, -0.05], footR: [0.1, 0, 0.04], L: { p: [-0.2, 0.98, -0.45], way: [-0.7, 0.3, -0.65], edge: [0.7, 0, -0.7], free: true }, ease: 'out' },
  { at: 4, go: 0.04, hip: [0.02, -0.15, 0], turn: 0.1, twist: 0.35, lean: 0.16, footL: [0.14, 0, -0.05], L: { p: [0.4, 0.96, -0.05], way: [0.95, 0, 0.3], edge: [-0.3, 0, 1], free: true }, ease: 'line' },
  { at: 5, turn: 0.35, twist: 0.65, L: { p: [0.33, 0.98, 0.2], way: [0.35, 0.12, 0.93], edge: [-0.9, 0, 0.35], free: true } },
  // Turns the axe over, and back it comes on the spike.
  { at: 6, turn: 0.38, twist: 0.7, hip: [0.02, -0.17, 0], L: { p: [0.37, 1.0, 0.15], way: [0.42, 0.3, 0.85], edge: [-0.9, 0.2, 0.35], free: true } },
  { at: 8, turn: -0.05, twist: -0.1, lean: 0.12, hip: [0.03, -0.12, 0], L: { p: [0.42, 1.06, -0.2], way: [0.94, 0.05, -0.15], edge: [0.1, 0.1, 0.9], free: true }, ease: 'in' },
  { at: 9, turn: -0.3, twist: -0.55, lean: 0.04, L: { p: [0.1, 1.1, -0.52], way: [0.1, 0.2, -0.95], edge: [0.95, 0, 0.1], free: true }, ease: 'line' },
  { at: 12, rest: true },
], 4, [0.4, 0.1, 1], { trail: [2, 9], root: 0.55, shake: 0.25, on: { 5: () => others(a), 8: () => {
  const { x, z } = wayTo(a.u, a.to);
  gash(a.view, a.target, bodyOf(a.target, a.to, 0.65), { x: z, y: 0.3, z: -x }, 1);
} } });

// Guns, in the right hand only: the left has the blade.
async function bang(a: Act, keys: Key[], at: number, how: Shot = {}, on: Record<number, () => unknown> = {}): Promise<void> {
  const { view, u, target, to, land } = a;
  faceTo(u, to);
  let shot: Promise<unknown> | undefined;
  await act(view, u, keys, { on: { ...on, [at]: () => (shot = shoot(view, u, 'R', bodyOf(target, to), how).then(() => land())) } });
  await shot;
}
/** The blade hangs by the hip. */
const BLADE_DOWN: Stance = { L: { p: [-0.04, 0.8, -0.42], way: [0.75, -0.55, -0.3], free: true }, elbowL: [-0.7, -0.3, -0.6] };

const OUTSTRETCHED: Stance = { ...BLADE_DOWN, hip: [0, -0.05, 0], turn: -0.75, twist: -0.4, lean: 0, look: 0.1, tilt: 0.1, footL: [-0.16, 0, 0], footR: [0.16, 0, -0.02], R: { p: [0.44, 1.27, 0.06], way: [1, 0, 0], edge: [0, 1, 0], free: true }, elbowR: [0, -1, 0.3] };
const duel: Move = (a) => bang(a, [
  { at: 1, ...BLADE_DOWN, turn: -0.35, twist: -0.2, footR: [0.08, 0.05, 0], R: { p: [0.36, 0.92, 0.26], way: [0.85, -0.3, 0], free: true } },
  { at: 3, ...OUTSTRETCHED, ease: 'out' },
  { at: 4, ...OUTSTRETCHED },
  { at: 5, ...OUTSTRETCHED, lean: -0.04, R: { p: [0.4, 1.35, 0.07], way: [0.85, 0.5, 0], free: true }, ease: 'line' },
  { at: 6, ...OUTSTRETCHED, R: { p: [0.43, 1.29, 0.06], way: [1, 0.12, 0], free: true } },
  { at: 7, ...OUTSTRETCHED },
  { at: 9, rest: true },
], 4, { size: 1.05 });

const BRACED: Stance = {
  hip: [0.02, -0.12, 0], lean: 0.12, twist: 0, nod: 0.06, footL: [0.16, 0, -0.02], footR: [-0.14, 0, 0.04],
  R: { p: [0.4, 1.17, 0.05], way: [1, 0, 0], edge: [0, 1, 0], free: true }, L: { p: [0.31, 1.045, -0.02], way: [0.25, -0.2, -0.9], edge: [0.9, 0, 0.2], free: true }, elbowR: [0, -0.8, 0.6], elbowL: [0, -0.8, -0.7],
};
const crossed: Move = (a) => bang(a, [
  { at: 2, ...BRACED, ease: 'out' },
  { at: 3, ...BRACED, hip: [0.02, -0.13, 0] },
  { at: 4, ...BRACED, lean: 0.04, R: { p: [0.35, 1.22, 0.05], way: [1, 0.3, 0], free: true }, L: { p: [0.26, 1.09, -0.02], way: [0.25, -0.2, -0.9], free: true }, ease: 'line' },
  { at: 5, ...BRACED },
  { at: 6, ...BRACED },
  { at: 9, rest: true },
], 3, { size: 0.95 });

const LOW: Stance = { ...BLADE_DOWN, hip: [0, -0.16, 0], turn: -0.15, twist: -0.1, lean: 0.08, footL: [-0.12, 0, -0.04], footR: [0.16, 0, 0.04], R: { p: [0.16, 0.86, 0.32], way: [1, 0.1, -0.12], edge: [0, 1, 0], free: true }, elbowR: [-1, 0, 0.35] };
const quickDraw: Move = (a) => bang(a, [
  { at: 1, ...LOW, ease: 'line' },
  { at: 2, ...LOW },
  { at: 3, ...LOW, twist: 0.12, lean: 0, R: { p: [0.08, 0.9, 0.34], way: [1, 0.4, -0.1], free: true }, ease: 'line' },
  { at: 4, ...LOW },
  { at: 6, ...LOW, hip: [0, -0.1, 0] },
  { at: 8, rest: true },
], 2, { size: 1.05, smoke: 0.9 });

const HIP: Stance = { ...BLADE_DOWN, hip: [0.02, -0.14, 0], turn: -0.1, twist: 0, lean: 0.24, footL: [0.2, 0, -0.03], footR: [-0.16, 0, 0.05], R: { p: [0.2, 0.86, 0.27], way: [1, 0.07, -0.1], edge: [0, 1, 0], free: true }, elbowR: [-0.9, 0, 0.5] };
const FLASH: Shot = { size: 1.6, thick: 0, smoke: 1.4, brass: false, ms: 60, pellets: 26 };
const kicksBack: Move = (a) => bang(a, [
  { at: 2, ...HIP, ease: 'out' },
  { at: 3, ...HIP, hip: [0.04, -0.16, 0] },
  { at: 4, ...HIP, go: -0.05, hip: [-0.08, -0.12, 0], twist: 0.4, lean: -0.12, R: { p: [0.0, 0.98, 0.36], way: [0.9, 0.55, 0.05], free: true }, footL: [0.2, 0.05, -0.03, -0.2], ease: 'line' },
  { at: 5, ...HIP, go: -0.14, hip: [-0.06, -0.14, 0], twist: 0.3, lean: 0.02, R: { p: [0.06, 0.93, 0.34], way: [0.95, 0.3, 0], free: true }, footL: [0.12, 0, -0.03], footR: [-0.34, 0, 0.05] },
  { at: 7, ...HIP, go: -0.1, footR: [-0.3, 0, 0.05], footL: [0.06, 0, -0.03] },
  { at: 10, rest: true },
], 3, FLASH, { 4: () => a.view.effects.dust(a.u.body.position.x - 0.5, a.u.body.position.z - 0.5, 0.3) });

const RAISED: Stance = { ...BLADE_DOWN, hip: [0.01, -0.09, 0], turn: 0.15, twist: 0.12, lean: 0.16, nod: 0.1, tilt: 0.16, footL: [0.2, 0, 0], footR: [-0.18, 0, 0.05], R: { p: [0.3, 1.15, 0.17], way: [1, 0, 0], edge: [0, 1, 0], free: true }, elbowR: [-0.2, -0.3, 0.9] };
const oneHandPump: Move = (a) => bang(a, [
  { at: 2, ...RAISED, ease: 'out' },
  { at: 4, ...RAISED },
  { at: 5, ...RAISED, hip: [-0.05, -0.07, 0], twist: 0.35, lean: -0.08, nod: -0.05, R: { p: [0.2, 1.2, 0.24], way: [0.92, 0.45, 0.05], free: true }, ease: 'line' },
  // Throws the barrel up and jerks it down again, which is enough to load the next one.
  { at: 7, ...RAISED, lean: 0, twist: 0.2, R: { p: [0.26, 1.06, 0.33], way: [0.3, 0.95, 0.12], free: true } },
  { at: 8, ...RAISED, hip: [0, -0.13, 0], lean: 0.12, R: { p: [0.28, 0.9, 0.32], way: [0.45, 0.88, 0.1], free: true }, ease: 'line' },
  { at: 11, rest: true },
], 4, FLASH, { 8: () => {
  const at = tipOf(a.u, 'R', 0.15);
  a.view.effects.spray('brass', 1, at.x, at.y, at.z, 0.4, 2, 1.2, 0.3);
} });

// Ready: somebody walks into your sights.
const waited: Move = (a) => bang(a, [
  { at: 1, ...BRACED, ease: 'line' },
  { at: 2, ...BRACED, lean: 0.04, R: { p: [0.35, 1.22, 0.05], way: [1, 0.3, 0], free: true }, L: { p: [0.26, 1.09, -0.02], way: [0.25, -0.2, -0.9], free: true }, ease: 'line' },
  // Then keeps it on them, in case.
  { at: 3, ...BRACED },
  { at: 7, ...BRACED, hip: [0.03, -0.14, 0] },
  { at: 9, rest: true },
], 1, { size: 1.05 });
const spin: Move = (a) => bang(a, [
  { at: 1, ...LOW, hip: [0, -0.24, 0], turn: -0.5, twist: -0.3, lean: 0.12, footR: [0.26, 0, 0.03], footL: [-0.18, 0, -0.04, 0.3], R: { p: [0.34, 0.98, 0.16], way: [1, 0.05, -0.05], free: true }, ease: 'line' },
  { at: 2, ...LOW, hip: [0, -0.24, 0], turn: -0.5, twist: -0.12, lean: 0, footR: [0.26, 0, 0.03], footL: [-0.18, 0, -0.04, 0.3], R: { p: [0.28, 1.06, 0.18], way: [1, 0.4, 0], free: true }, ease: 'line' },
  { at: 3, twist: -0.3, lean: 0.12, R: { p: [0.34, 0.98, 0.16], way: [1, 0.05, -0.05], free: true } },
  { at: 6, hip: [0, -0.2, 0] },
  { at: 9, rest: true },
], 1, { size: 1.05, smoke: 0.9 });

/** Something that pushes, and lands on frame `at`. */
async function push(a: Act, keys: Key[], at: number): Promise<void> {
  const { view, u, to, target, land } = a;
  faceTo(u, to);
  const far = extra(a);
  let landing: Promise<unknown> | undefined;
  await act(view, u, far ? keys.map((k) => ({ ...k, go: (k.go ?? 0) + (k.rest ? 0 : far * Math.min(1, k.at / at)) })) : keys, { on: { [at]: () => {
    const p = bodyOf(target, to, 0.6);
    const { x, z } = wayTo(u, to);
    view.effects.puff(p.x - x * 0.25, p.y, p.z - z * 0.25, 0.35, 0.5);
    void view.shake(0.3);
    landing = land();
  } } });
  await landing;
}
const TUCKED: Stance = { R: { p: [0.06, 0.92, 0.36], way: [0.6, 0.75, 0.1], free: true }, L: { p: [0.12, 0.9, -0.38], way: [-0.25, 0.9, -0.35], free: true }, elbowR: [-0.7, -0.6, 0.4], elbowL: [0.6, -0.4, -0.6] };
const shoulder: Move = (a) => push(a, [
  { at: 2, ...TUCKED, go: -0.05, hip: [-0.06, -0.2, 0], turn: 0.4, twist: 0.3, lean: 0.24, footL: [0.05, 0, 0], footR: [-0.16, 0, 0.04, 0.3], ease: 'out' },
  { at: 3, go: 0.18, hip: [0, -0.16, 0], turn: 0.7, twist: 0.3, lean: 0.3, footL: [0.34, 0.05, 0] },
  { at: 4, go: 0.52, hip: [0.08, -0.17, 0], turn: 0.85, twist: 0.3, lean: 0.2, side: -0.2, footL: [0.62, 0, 0], footR: [0.16, 0, 0.04, 0.7], ease: 'line' },
  { at: 5, go: 0.55, hip: [0.08, -0.15, 0] },
  { at: 7, go: 0.28, hip: [0, -0.1, 0], turn: 0.3, twist: 0.1, lean: 0.12, side: 0, footL: [0.4, 0, 0], footR: [0.14, 0.04, 0.02] },
  { at: 10, rest: true },
], 4);
const boot: Move = (a) => push(a, [
  { at: 2, hip: [0, -0.02, 0], lean: -0.1, twist: -0.1, footR: [0.16, 0.34, -0.03, -0.2], footL: [0.02, 0, 0.03], R: { p: [0.16, 1.0, 0.42], way: [0.6, 0.6, 0.4], free: true }, L: { p: [-0.02, 0.92, -0.48], way: [0.4, 0.3, -0.8], free: true }, ease: 'out' },
  { at: 3, go: 0.02, hip: [-0.02, -0.02, 0], lean: -0.2, footR: [0.24, 0.42, -0.05, -0.5] },
  { at: 4, go: 0.18, hip: [0.1, -0.03, 0], tip: -0.2, lean: -0.2, footR: [0.74, 0.44, -0.08, -1.1], footL: [0.02, 0, 0.03, 0.3], ease: 'line' },
  { at: 5, go: 0.2 },
  { at: 6, go: 0.14, tip: 0, lean: 0.04, hip: [0.02, -0.08, 0], footR: [0.36, 0.2, -0.03, -0.2] },
  { at: 7, go: 0.14, lean: 0.12, hip: [0.02, -0.1, 0], footR: [0.32, 0, 0, 0] },
  { at: 10, rest: true },
], 4);

/** The grenade leaves the hand on frame `at`. */
async function hurl({ view, u, to, land }: Act, keys: Key[], at: number, side: 'R' | 'L'): Promise<void> {
  if (farTo(u, to) > 0.2) faceTo(u, to);
  let flying: Promise<unknown> | undefined;
  await act(view, u, keys, { on: { [at]: () => (flying = land(tipOf(u, side, 0.05))) } });
  await flying;
}
const overarm: Move = (a) => hurl(a, [
  { at: 2, ...BLADE_DOWN, hip: [-0.08, -0.08, 0], turn: 0.5, twist: 0.45, lean: -0.15, footL: [0.16, 0.08, 0], footR: [-0.1, 0, 0.03], R: { p: [-0.32, 1.32, 0.3], way: [-0.3, 0.9, 0.2], free: true }, L: { p: [0.36, 1.1, -0.26], way: [0.75, 0.6, -0.4], free: true }, elbowR: [-0.5, 0.1, 0.9], ease: 'out' },
  { at: 3, hip: [-0.08, -0.1, 0], lean: -0.2 },
  { at: 4, go: 0.06, hip: [0.04, -0.08, 0], turn: 0, twist: -0.2, lean: 0.1, footL: [0.28, 0, 0], footR: [-0.1, 0, 0.03, 0.5], R: { p: [0.2, 1.54, 0.2], way: [0.4, 0.9, 0], free: true }, L: { p: [0.08, 0.86, -0.42], way: [0.7, -0.3, -0.5], free: true }, ease: 'in' },
  { at: 5, go: 0.08, hip: [0.05, -0.12, 0], turn: -0.15, twist: -0.4, lean: 0.34, R: { p: [0.42, 0.98, 0.0], way: [0.8, -0.5, -0.2], free: true }, ease: 'line' },
  { at: 6, lean: 0.36 },
  { at: 9, rest: true },
], 4, 'R');
const underarm: Move = (a) => hurl(a, [
  { at: 2, ...BLADE_DOWN, hip: [-0.04, -0.16, 0], turn: 0.3, twist: 0.3, lean: 0.3, footL: [0.16, 0, 0], R: { p: [-0.32, 0.78, 0.36], way: [-0.2, -0.9, 0.1], free: true }, elbowR: [-1, 0, 0.4], ease: 'out' },
  { at: 3, hip: [-0.04, -0.18, 0] },
  { at: 4, go: 0.05, hip: [0.04, -0.08, 0], turn: -0.05, twist: -0.12, lean: 0.12, footL: [0.24, 0, 0], footR: [-0.04, 0, 0.02, 0.4], R: { p: [0.4, 0.94, 0.24], way: [0.9, 0.3, 0], free: true }, ease: 'in' },
  { at: 5, lean: 0, hip: [0.04, -0.02, 0], R: { p: [0.36, 1.28, 0.24], way: [0.5, 0.85, 0], free: true }, ease: 'line' },
  { at: 6 },
  { at: 9, rest: true },
], 4, 'R');

// Weapons that are not in the game yet.

const LIT: [number, number, number] = [0.45, 0.95, 1.5];
const sizzle = (a: Act, at = bodyOf(a.target, a.to, 0.55)) => {
  const { effects } = a.view;
  effects.spray('spark', 14, at.x, at.y, at.z, 0, 1.2, 0, 2.4, 0.4);
  effects.puff(at.x, at.y, at.z, 0.35, 0.5, 0.8);
};
/** It weighs nothing, so the wrist is enough. */
const flick: Move = async (a) => {
  const { view, u, to, land } = a;
  faceTo(u, to);
  const far = extra(a);
  let landing: Promise<unknown> | undefined;
  await act(view, u, [
    { at: 1, ...GUN_BACK, go: far * 0.5, hip: [0, -0.05, 0], turn: 0.2, twist: 0.1, footL: [0.14 + far, 0.05, 0], L: { p: [0.26, 1.1, -0.2], way: [0.1, 0.95, 0.3], free: true }, ease: 'line' },
    { at: 3, go: 0.12 + far, hip: [0.03, -0.08, 0], twist: 0.2, lean: 0.08, footL: [0.28 + far, 0, 0], L: { p: [0.42, 1.06, -0.16], way: [0.9, -0.15, 0.4], free: true }, ease: 'line' },
    { at: 4, L: { p: [0.38, 0.98, -0.1], way: [0.45, -0.35, 0.8], free: true } },
    { at: 5, twist: 0.05, L: { p: [0.4, 1.08, -0.2], way: [0.95, 0.15, -0.1], free: true }, ease: 'line' },
    { at: 6, twist: -0.1, L: { p: [0.34, 1.18, -0.34], way: [0.4, 0.55, -0.75], free: true } },
    { at: 8, rest: true },
  ], {
    trail: [{ side: 'L', from: 1, to: 6, root: 0.15, color: LIT }],
    on: { 3: () => { sizzle(a); landing = land(); }, 5: () => sizzle(a, bodyOf(a.target, a.to, 0.7)) },
  });
  await landing;
};
const burnThrough: Move = async (a) => {
  const { view, u, to, land } = a;
  faceTo(u, to);
  const far = extra(a);
  let landing: Promise<unknown> | undefined;
  await act(view, u, [
    { at: 2, ...GUN_BACK, hip: [-0.04, -0.12, 0], turn: -0.3, twist: -0.5, lean: 0.05, footL: [0.12, 0.05, 0], L: { p: [0.05, 1.05, -0.5], way: [0.1, 0.15, -1], free: true }, ease: 'out' },
    { at: 3, hip: [-0.04, -0.14, 0] },
    { at: 4, go: 0.12 + far, hip: [0.04, -0.15, 0], turn: 0, twist: -0.1, lean: 0.12, footL: [0.34 + far, 0, 0], footR: [0, 0, 0.03, 0.3], L: { p: [0.38, 1.0, -0.26], way: [0.95, 0, -0.35], free: true }, ease: 'line' },
    // It meets no resistance, but he takes his time over it.
    { at: 7, turn: 0.15, twist: 0.35, lean: 0.16, L: { p: [0.4, 0.96, 0.0], way: [0.93, -0.04, 0.38], free: true }, ease: 'line' },
    { at: 8, turn: 0.25, twist: 0.6, L: { p: [0.3, 0.94, 0.14], way: [0.35, 0, 0.93], free: true } },
    { at: 11, rest: true },
  ], {
    trail: [{ side: 'L', from: 3, to: 8, root: 0.15, color: LIT }],
    on: { 4: () => sizzle(a), 5: () => sizzle(a), 6: () => { sizzle(a); landing = land(); } },
  });
  await landing;
};

/** Several shots while a stance shakes. The last one is what counts. */
async function burst(a: Act, s: Stance, n: number, climb: number, into: number): Promise<void> {
  const { view, u, target, to, land } = a;
  faceTo(u, to);
  const [x, y, z] = s.R!.p!;
  const keys: Key[] = [{ at: into, ...s, ease: 'out' }];
  const on: Record<number, () => unknown> = {};
  let shot: Promise<unknown> | undefined;
  for (let i = 0; i < n; i++) {
    const [f, up] = [into + i, (climb * (i + 1)) / n];
    const jolt = i % 2 ? 0.02 : 0.045;
    keys.push({ at: f + 1, ...s, lean: (s.lean ?? 0) - 0.05 - up * 0.3, twist: (s.twist ?? 0) + jolt, R: { p: [x - jolt, y + up * 0.25, z], way: [1, (s.R!.way![1] ?? 0) + up * (i % 2 ? 0.7 : 1), s.R!.way![2] + (i % 2 ? 0.04 : -0.03)], edge: [0, 1, 0], free: true }, ease: 'line' });
    on[f] = () => {
      const last = i === n - 1;
      const at = bodyOf(target, to, 0.5 + 0.12 * (i % 3));
      const flying = shoot(view, u, 'R', at, { size: 0.9, long: 0.8, thick: 0.4, smoke: 0.3, ms: 60 });
      if (last) shot = flying.then(() => land());
      else void flying.then(() => gash(view, target, at, wayTo(u, to), 0.25));
    };
  }
  keys.push({ at: into + n + 1, ...s }, { at: into + n + 4, rest: true });
  await act(view, u, keys, { on });
  await shot;
}
const hipBurst: Move = (a) => burst(a, HIP, 5, 0.12, 2);
const climbing: Move = (a) => burst(a, { ...RAISED, hip: [0.04, -0.14, 0], lean: 0.26 }, 4, 0.45, 2);

const heldBeam: Move = async (a) => {
  const { view, u, target, to, land } = a;
  faceTo(u, to);
  let shot: Promise<unknown> | undefined;
  await act(view, u, [
    { at: 2, ...RAISED, ease: 'out' },
    { at: 6, ...RAISED, hip: [0.02, -0.12, 0] },
    // Hardly any kick: it is light.
    { at: 7, ...RAISED, hip: [-0.01, -0.1, 0], lean: 0.12, R: { p: [0.28, 1.16, 0.17], way: [1, 0.05, 0], free: true } },
    { at: 10, rest: true },
  ], { on: {
    3: () => void beam(view, u, bodyOf(target, to), { ms: 260, thick: 0.012 }),
    5: () => {
      const at = bodyOf(target, to);
      sizzle(a, at);
      shot = Promise.all([beam(view, u, at, { ms: 300, thick: 0.06 }), land()]);
    },
  } });
  await shot;
};
const sweepBeam: Move = async (a) => {
  const { view, u, target, to, land } = a;
  faceTo(u, to);
  const at = bodyOf(target, to, 0.2);
  let shot: Promise<unknown> | undefined;
  await act(view, u, [
    { at: 2, ...HIP, R: { ...HIP.R, way: [1, -0.12, -0.1] }, ease: 'out' },
    { at: 6, ...HIP, lean: 0.12, R: { p: [0.22, 0.92, 0.27], way: [1, 0.08, -0.1], free: true }, ease: 'line' },
    { at: 7, ...HIP },
    { at: 10, rest: true },
  ], { on: {
    // Drawn up the body from the feet.
    2: () => (shot = Promise.all([beam(view, u, at, { ms: 420, thick: 0.05 }), view.tween(330, (t) => (at.y = (target?.height ?? 1) * (0.1 + 0.75 * t)))])),
    3: () => sizzle(a, at), 4: () => sizzle(a, at), 5: () => { sizzle(a, at); shot = Promise.all([shot, land()]); },
  } });
  await shot;
};

const squirt = async (a: Act, keys: Key[], at: number[], high: number): Promise<void> => {
  const { view, u, target, to, land } = a;
  faceTo(u, to);
  const spot = { x: (target?.body.position.x ?? to.x + 0.5) - 0.5, y: (target?.body.position.z ?? to.y + 0.5) - 0.5 };
  let shot: Promise<unknown> | undefined;
  const fire = async (last: boolean) => {
    const from = tipOf(u, 'R');
    const { x, z } = wayTo(u, to);
    view.effects.spray('acid', 10, from.x, from.y, from.z, x * 3.4, 1.2, z * 3.4, 0.7, 0.5);
    if (!last) return;
    await view.lob(u, spot, 'acid', high, from);
    view.effects.splash(spot.x, spot.y, 'acid');
    await land();
  };
  await act(view, u, keys, { on: Object.fromEntries(at.map((f, i) => [f, () => (shot = fire(i === at.length - 1))])) });
  await shot;
};
const glob: Move = (a) => squirt(a, [
  { at: 2, ...HIP, R: { ...HIP.R, way: [1, 0.25, -0.1] }, ease: 'out' },
  { at: 3, ...HIP, hip: [0.02, -0.18, 0], R: { ...HIP.R, way: [1, 0.3, -0.1] } },
  { at: 4, ...HIP, hip: [-0.03, -0.1, 0], lean: 0.02, twist: 0.2, R: { p: [0.08, 0.94, 0.32], way: [1, 0.6, -0.05], free: true }, ease: 'line' },
  { at: 6, ...HIP },
  { at: 9, rest: true },
], [3], 0.7);
const pumped: Move = (a) => squirt(a, [
  { at: 1, ...HIP, ease: 'line' },
  { at: 2, ...HIP, R: { p: [0.14, 0.88, 0.29], way: [1, 0.18, -0.1], free: true } },
  { at: 3, ...HIP, twist: -0.1 },
  { at: 4, ...HIP, R: { p: [0.14, 0.88, 0.29], way: [1, 0.18, -0.1], free: true }, twist: 0 },
  { at: 5, ...HIP, twist: -0.1, hip: [0.05, -0.18, 0] },
  { at: 6, ...HIP, R: { p: [0.1, 0.92, 0.3], way: [1, 0.3, -0.1], free: true }, twist: 0.1 },
  { at: 9, rest: true },
], [1, 3, 5], 0.35);

export const drafts = { flick, burnThrough, hipBurst, climbing, heldBeam, sweepBeam, glob, pumped };

export const player = {
  shoulderCut, runThrough, risingCut, gutStab, fromAbove, twoSlashes, hew, splitting, thereAndBack,
  duel, crossed, quickDraw, kicksBack, oneHandPump, waited, spin, shoulder, boot, overarm, underarm,
};
