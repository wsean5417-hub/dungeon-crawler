/** You: a blade in the left hand and a gun in the right. */
import type { Stance } from '../rig';
import type { UnitView } from '../view';
import { act, carries, comesRound, faceTo, farTo, handOf, type Key, mirror, onTarget, tipOf } from './act';
import { hurled } from './shared';
import { beam, bodyOf, gash, shoot, type Shot, wayTo } from './hits';
import type { Act, Move } from './types';

/** Keeps the gun out of the way of the blade. */
const GUN_BACK: Stance = { R: { p: [-0.02, 0.86, 0.42], way: [0.85, -0.45, 0.25], free: true }, elbowR: [-0.8, -0.2, 0.5] };
/** Further to go to somebody on a corner. */
const extra = ({ u, to }: Act) => Math.max(0, farTo(u, to) - 1);

type Foot = [number, number, number, number?];
/** The same blow for somebody on a corner, who is further off, and for somebody low, who has to be stooped to. */
function aimed(a: Act, keys: Key[], at: number): Key[] {
  const far = extra(a);
  const low = Math.max(0, Math.min(1, (1.15 - (a.target?.height ?? 1.5)) / 0.4));
  if (!far && !low) return keys;
  // Two tiles off it is a spring, there and back: both feet go along, and they are off the floor on the way.
  const leaps = far > 0.6;
  let [left, right, go]: [Foot, Foot, number] = [[0, 0, 0], [0, 0, 0], 0];
  const made = keys.map((k) => {
    if (k.rest) return leaps ? { ...k, at: k.at + 2 } : k;
    const part = Math.min(1, k.at / at);
    const much = far * part;
    [left, right, go] = [(k.footL as Foot | undefined) ?? left, (k.footR as Foot | undefined) ?? right, k.go ?? go];
    const out: Key = { ...k, go: (k.go ?? 0) + much };
    if (k.footL || leaps) out.footL = [left[0] + much, left[1], left[2], left[3] ?? 0];
    if (leaps) Object.assign(out, { go: go + much, footR: [right[0] + much - 0.12 * part, right[1], right[2], right[3] ?? 0], up: 0.16 * Math.sin(Math.PI * part) });
    const { p, way } = k.L ?? {};
    if (low && p && way && k.at >= at - 1 && way[0] > 0.3) {
      out.L = { ...k.L, p: [p[0], p[1] - 0.12 * low, p[2]], way: [way[0], way[1] - 0.38 * low, way[2]] };
      if (k.hip) out.hip = [k.hip[0], k.hip[1] - 0.05 * low, k.hip[2]];
      if (k.lean !== undefined) out.lean = k.lean + 0.14 * low;
    }
    return out;
  });
  if (leaps) {
    const last = made.length - 1;
    const half = (made[last - 1]!.at + made[last]!.at) / 2;
    made.splice(last, 0, { at: half, go: far / 2, up: 0.1, hip: [0, -0.06, 0], lean: 0.08, footL: [far / 2 + 0.12, 0.03, 0], footR: [far / 2 - 0.12, 0.03, 0], ease: 'line' });
  }
  return made;
}

/** Everyone else has their blade in the left hand. */
const RIGHT_HANDED = new Set(['pirate 0']);
/** A blow with the blade that lands on frame `at`. Blood flies the way the blade goes: forwards, up and to the right. */
async function blow(a: Act, keys: Key[], at: number, fly: [ahead: number, up: number, right: number], more: { trail?: [from: number, to: number]; much?: number; root?: number; shake?: number; color?: [number, number, number]; on?: Record<number, () => unknown> } = {}): Promise<void> {
  const { view, u, to, target, land } = a;
  faceTo(u, to);
  let landing: Promise<unknown> | undefined;
  const right = RIGHT_HANDED.has(u.shape);
  const side = right ? 'R' : 'L';
  const over = right ? -1 : 1;
  await act(view, u, right ? aimed(a, keys, at).map(mirror) : aimed(a, keys, at), {
    ...(more.trail && { trail: [{ side, from: more.trail[0], to: more.trail[1], root: more.root ?? 0.45, ...(more.color && { color: more.color }) }] }),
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

type More = NonNullable<Parameters<typeof blow>[4]>;
const cut = (a: Act, more: More = {}) => blow(a, [
  { at: 2, ...GUN_BACK, hip: [-0.05, -0.05, 0], turn: -0.2, twist: -0.5, lean: -0.08, footL: [0.12, 0.07, 0], footR: [0, 0, 0.02], L: { p: [-0.16, 1.32, -0.36], way: [-0.4, 0.88, -0.2], free: true }, elbowL: [-0.3, -0.4, -0.9], ease: 'out' },
  { at: 3, hip: [-0.05, -0.07, 0], L: { p: [-0.18, 1.3, -0.36], way: [-0.55, 0.8, -0.2], free: true } },
  { at: 4, ...GUN_BACK, go: 0.08, hip: [0.03, -0.1, 0], turn: 0.05, twist: 0.1, lean: 0.12, footL: [0.32, 0, 0], footR: [-0.04, 0, 0.02, 0.3], L: { p: [0.3, 1.2, -0.16], way: [0.8, 0.55, -0.12], free: true }, ease: 'line' },
  { at: 5, go: 0.1, hip: [0.05, -0.13, 0], turn: 0.15, twist: 0.4, lean: 0.24, L: { p: [0.33, 0.92, 0.0], way: [0.95, -0.2, 0.22], free: true }, ease: 'line' },
  { at: 6, twist: 0.5, lean: 0.28, L: { p: [0.28, 0.82, 0.08], way: [0.78, -0.42, 0.45], free: true } },
  { at: 7, twist: 0.52, lean: 0.24, L: { p: [0.3, 0.8, 0.1], way: [0.7, -0.4, 0.58], free: true } },
  { at: 10, rest: true },
], 5, [0.5, -0.1, 1], { trail: [3, 6], much: 1.2, ...more });
/** Everyone who has a sword uses it like this. */
const shoulderCut: Move = (a) => cut(a);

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

// The battle axe hits everyone next to you. One hand only, so all the weight has to come from the hips.
// `edge` is the spike at the back: the big blade is opposite, and goes first.
const hew: Move = (a) => blow(a, [
  { at: 1, ...GUN_BACK, hip: [-0.02, -0.06, 0], turn: -0.25, twist: -0.4, footL: [-0.02, 0, -0.03], footR: [0.02, 0, 0.03], L: { p: [0.02, 0.92, -0.46], way: [-0.1, 0.55, -0.85], edge: [-0.9, 0, 0.1], free: true }, elbowL: [-0.4, -0.5, -0.8] },
  { at: 3, hip: [-0.06, -0.14, 0], turn: -0.5, twist: -0.75, lean: 0.12, footL: [-0.1, 0, -0.05], footR: [0.12, 0, 0.05], L: { p: [-0.32, 0.96, -0.32], way: [-0.9, 0.12, -0.4], edge: [-0.4, 0, 0.9], free: true }, ease: 'out' },
  { at: 4, turn: -0.3, twist: -0.3, L: { p: [-0.02, 0.94, -0.5], way: [-0.15, 0.05, -1], edge: [-1, 0, 0.1], free: true }, ease: 'in' },
  { at: 5, go: 0.05, hip: [0.03, -0.16, 0], turn: 0.05, twist: 0.25, lean: 0.2, footL: [0.16, 0, -0.05], L: { p: [0.4, 0.92, -0.16], way: [0.98, -0.05, 0], edge: [0, 0, -1], free: true }, ease: 'line' },
  { at: 6, go: 0.05, turn: 0.4, twist: 0.7, lean: 0.22, footR: [0.05, 0, 0.05, 0.4], L: { p: [0.34, 0.9, 0.2], way: [0.4, 0, 0.92], edge: [0.9, 0, -0.4], free: true }, ease: 'line' },
  // It pulls the arm along before it stops.
  { at: 7, turn: 0.5, twist: 0.85, lean: 0.24, footL: [0.22, 0, 0.02], L: { p: [0.28, 0.86, 0.26], way: [0.05, -0.12, 0.98], edge: [1, 0, -0.1], free: true } },
  { at: 8, L: { p: [0.28, 0.84, 0.26], way: [0.1, -0.22, 0.96], edge: [1, 0, -0.1], free: true } },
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

// The forearm runs straight on into the gun, so the wrist is never bent.
const POINTED: Stance = { ...BLADE_DOWN, hip: [0.01, -0.07, 0], turn: -0.12, twist: -0.1, lean: 0.06, nod: 0.04, tilt: 0.08, footL: [-0.08, 0, -0.02], footR: [0.14, 0, 0.02], R: { p: [0.5, 1.17, 0.16], way: [1, 0, 0], edge: [0, 1, 0], free: true }, elbowR: [0, -1, 0.35] };
/** Faces them, and brings the gun to bear on them: whatever is fired leaves along the barrel. */
const bears = ({ u, target, to }: Act, s: Stance, at = bodyOf(target, to)): Stance => {
  faceTo(u, to);
  return onTarget(u, s, at);
};
/** From there: the muzzle jumps, and the hand goes back with it. */
const jumps = (s: Stance, back: number, up: number, tilt: number): Hand3 => ({ ...s.R, p: [s.R!.p![0] - back, s.R!.p![1] + up, s.R!.p![2]], way: [s.R!.way![0], s.R!.way![1] + tilt, s.R!.way![2]] });
type Hand3 = NonNullable<Stance['R']>;
const handgun: Move = (a) => {
  const on = bears(a, POINTED);
  return bang(a, [
  { at: 1, ...BLADE_DOWN, hip: [0, -0.04, 0], footR: [0.08, 0.04, 0.02], R: { p: [0.4, 1.06, 0.2], way: [1, -0.12, 0], free: true } },
  { at: 2, ...on, ease: 'out' },
  { at: 4, ...on },
  { at: 5, ...on, hip: [-0.01, -0.07, 0], lean: 0, R: jumps(on, 0.06, 0.09, 0.34), ease: 'line' },
  { at: 6, ...on, R: jumps(on, 0.02, 0.03, 0.12) },
  { at: 7, ...on },
  { at: 10, rest: true },
], 4, { size: 1.05 });
};

// The hand that helps goes on with its forearm, and the blade in it hangs across that: any other way round breaks the wrist.
/** At the shoulder. The left arm goes under the barrel and carries it, with the blade crossing beneath. */
const RAISED: Stance = {
  hip: [0.01, -0.1, 0], turn: 0.3, twist: 0.35, lean: 0.12, nod: 0.12, tilt: 0.16, look: -0.02, footL: [0.2, 0, -0.02], footR: [-0.18, 0, 0.05],
  R: { p: [0.34, 0.99, 0.13], way: [1, 0.02, 0], edge: [0, 1, 0], free: true }, elbowR: [-0.3, -0.7, 0.7], L: { p: [0.58, 0.9, 0.07], way: [0.4, -0.9, 0.1], edge: [0, 1, 0], free: true }, elbowL: [0, -0.6, -0.9],
};
/** What the gun does, the arm under it does as well. */
const lifted = (s: Stance, back: number, up: number, tilt: number): Stance => ({ ...s, R: { ...s.R, p: [s.R!.p![0] - back, s.R!.p![1] + up, s.R!.p![2]], way: [s.R!.way![0], s.R!.way![1] + tilt, s.R!.way![2]], free: true }, L: { ...s.L, p: [s.L!.p![0] - back, s.L!.p![1] + up + tilt * 0.29, s.L!.p![2]], free: true } });
const FLASH: Shot = { size: 1.6, thick: 0, smoke: 1.4, brass: false, ms: 60, pellets: 26 };
const shotgun: Move = (a) => {
  const on = bears(a, RAISED);
  return bang(a, [
  { at: 2, ...on, ease: 'out' },
  { at: 4, ...on },
  { at: 5, ...lifted(on, 0.08, 0.04, 0.28), hip: [-0.05, -0.08, 0], twist: 0.5, lean: -0.06, nod: 0.05, ease: 'line' },
  { at: 6, ...lifted(on, 0.05, 0.02, 0.18), hip: [-0.04, -0.09, 0], lean: 0.02 },
  // The blade goes back to the side. Throws the barrel up and jerks it down again, which is enough to load the next one.
  { at: 8, ...RAISED, ...BLADE_DOWN, turn: 0.1, twist: 0.2, lean: 0, R: { p: [0.26, 1.06, 0.33], way: [0.3, 0.95, 0.12], free: true } },
  { at: 9, ...RAISED, ...BLADE_DOWN, turn: 0.1, twist: 0.15, hip: [0, -0.13, 0], lean: 0.12, R: { p: [0.28, 0.9, 0.32], way: [0.45, 0.88, 0.1], free: true }, ease: 'line' },
  { at: 12, rest: true },
], 4, FLASH, { 9: () => {
  const at = tipOf(a.u, 'R', 0.15);
  a.view.effects.spray('brass', 1, at.x, at.y, at.z, 0.4, 2, 1.2, 0.3);
} });
};

// Ready to fire: both hands together, looking down the middle of the cone until somebody walks into it.
const BRACED: Stance = {
  hip: [0.02, -0.12, 0], lean: 0.1, twist: 0, nod: 0.06, footL: [0.16, 0, -0.02], footR: [-0.14, 0, 0.04],
  R: { p: [0.53, 1.17, 0.07], way: [1, 0, 0], edge: [0, 1, 0], free: true }, L: { p: [0.42, 1.06, 0], way: [0.5, -0.6, 0.6], edge: [0, -1, 0], free: true }, elbowR: [0, -1, 0.2], elbowL: [0.1, -0.9, -0.6],
};
const long = (u: UnitView) => !!u.kit && u.kit.gun !== 'handgun';
const readied = (u: UnitView): Stance => (long(u) ? RAISED : BRACED);
/** Stays like that until something happens. */
const aims: Move = async (a) => {
  const { view, u } = a;
  const hold = async (frames: number) => act(view, u, [{ at: frames, ...readied(u), ease: 'out' }], { keep: true });
  view.resume.set(u.id, () => void hold(2));
  await hold(3);
};
const ready: Move = async (a) => {
  const { view, u, to } = a;
  view.resume.delete(u.id);
  const s = readied(u);
  if (!u.pose.held) await act(view, u, [{ at: 2, ...s, ease: 'out' }], { keep: true });
  await comesRound(view, u, to, 2);
  const on = bears(a, s);
  await bang(a, [
    { at: 1, ...on },
    { at: 2, ...lifted(on, 0.05, 0.04, 0.28), lean: 0.02, ease: 'line' },
    // Then keeps it on them, in case.
    { at: 3, ...lifted(on, 0.01, 0.01, 0.08) }, { at: 4, ...on }, { at: 8, ...on },
    { at: 11, rest: true },
  ], 1, long(u) ? FLASH : { size: 1.05 });
};

const HIP: Stance = { ...BLADE_DOWN, hip: [0.02, -0.14, 0], turn: -0.1, twist: 0, lean: 0.24, footL: [0.2, 0, -0.03], footR: [-0.16, 0, 0.05], R: { p: [0.2, 0.86, 0.27], way: [1, 0.07, -0.1], edge: [0, 1, 0], free: true }, elbowR: [-0.9, 0, 0.5] };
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
const boot: Move = (a) => push(a, [
  { at: 2, hip: [0, -0.02, 0], lean: -0.1, twist: -0.1, footR: [0.16, 0.34, -0.03, -0.2], footL: [0.02, 0, 0.03], R: { p: [0.16, 1.0, 0.42], way: [0.6, 0.6, 0.4], free: true }, L: { p: [-0.02, 0.92, -0.48], way: [0.4, 0.3, -0.8], free: true }, ease: 'out' },
  { at: 3, go: 0.02, hip: [-0.02, -0.02, 0], lean: -0.2, footR: [0.24, 0.42, -0.05, -0.5] },
  { at: 4, go: 0.18, hip: [0.1, -0.03, 0], tip: -0.2, lean: -0.2, footR: [0.74, 0.44, -0.08, -1.1], footL: [0.02, 0, 0.03, 0.3], ease: 'line' },
  { at: 5, go: 0.2 },
  { at: 6, go: 0.14, tip: 0, lean: 0.04, hip: [0.02, -0.08, 0], footR: [0.36, 0.2, -0.03, -0.2] },
  { at: 7, go: 0.14, lean: 0.12, hip: [0.02, -0.1, 0], footR: [0.32, 0, 0, 0] },
  { at: 10, rest: true },
], 4);

/** Puts the gun away, takes a grenade from the belt, and throws it with the whole body. */
const HOLSTER: NonNullable<Stance['R']> = { p: [-0.03, 0.72, 0.27], way: [0.25, -1, 0], edge: [1, 0.2, 0], free: true };
const grenade: Move = async ({ view, u, to, land }) => {
  if (farTo(u, to) > 0.2) faceTo(u, to);
  let flying: Promise<unknown> | undefined;
  const it = carries(view, u, 'R', view.grenadeShape);
  await act(view, u, [
    { at: 3, ...BLADE_DOWN, hip: [0, -0.03, 0], twist: 0.12, side: 0.06, nod: 0.15, look: 0.2, R: HOLSTER, elbowR: [-1, 0.1, 0.5], ease: 'out' },
    { at: 4, empty: [1, 0], R: { p: [0.06, 0.76, 0.26], way: [0.8, -0.5, 0], free: true } },
    { at: 5, nod: 0, look: 0, side: 0, R: { p: [0.18, 0.98, 0.3], way: [0.8, 0.5, 0], free: true } },
    ...hurled(8),
    // And the gun is back in the hand.
    { at: 15, lean: 0.06, turn: 0, twist: 0.12, hip: [0, -0.04, 0], footL: [0.1, 0, 0], footR: [0, 0, 0], go: 0.02, R: HOLSTER, elbowR: [-1, 0.1, 0.5] },
    { at: 16, empty: [0, 0] },
    { at: 19, rest: true },
  ], { each: (f) => (f >= 4 && f < 10 ? it.follow() : it.hide()), on: { 10: () => { it.hide(); flying = land(handOf(u, 'R')); } } });
  it.hide();
  await flying;
};

// Weapons that are not in the game yet.

const LIT: [number, number, number] = [0.45, 0.95, 1.5];
const sizzle = (a: Act, at = bodyOf(a.target, a.to, 0.55)) => {
  const { effects } = a.view;
  effects.spray('spark', 14, at.x, at.y, at.z, 0, 1.2, 0, 2.4, 0.4);
  effects.puff(at.x, at.y, at.z, 0.35, 0.5, 0.8);
};
/**
 * Several shots, twelve a second. Each one pushes the gun straight back into the shoulder, and it is back on them for the next:
 * every bullet leaves along the barrel. It climbs a little from shot to shot, and so do the bullets. The last one is what counts.
 */
async function burst(a: Act, s: Stance, n: number): Promise<void> {
  const { view, u, target, to, land } = a;
  // Two poses for every shot: on them, and pushed back.
  const into = 4;
  const at = Array.from({ length: n }, (_, i) => bodyOf(target, to, 0.52 + 0.035 * i));
  const on = at.map((p) => bears(a, s, p));
  const keys: Key[] = [{ at: into, ...on[0]!, ease: 'out' }];
  const cues: Record<number, () => unknown> = {};
  let shot: Promise<unknown> | undefined;
  on.forEach((o, i) => {
    const f = into + 2 * i;
    if (i) keys.push({ at: f, ...o, lean: (s.lean ?? 0) - 0.008 * i, ease: 'line' });
    keys.push({ at: f + 1, ...lifted(o, 0.035, 0, 0.01), hip: [s.hip![0] - 0.012, s.hip![1], s.hip![2]], lean: (s.lean ?? 0) - 0.02 - 0.008 * i, twist: (s.twist ?? 0) + 0.025, ease: 'line' });
    cues[f] = () => {
      const flying = shoot(view, u, 'R', at[i]!, { size: 0.9, long: 0.8, thick: 0.4, smoke: 0.3, ms: 60 });
      if (i === n - 1) shot = flying.then(() => land());
      else void flying.then(() => gash(view, target, at[i]!, wayTo(u, to), 0.25));
    };
  });
  const last = into + 2 * n;
  keys.push({ at: last + 2, ...on[n - 1]! }, { at: last + 8, rest: true });
  await act(view, u, keys, { on: cues, fps: 24 });
  await shot;
}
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

/** The usual cut, with a glowing blade. */
const energysword: Move = (a) => cut(a, { color: LIT, on: { 5: () => sizzle(a), 6: () => sizzle(a, bodyOf(a.target, a.to, 0.45)) } });
const machinegun: Move = (a) => burst(a, RAISED, 6);
/** Light pushes nothing back. He holds it still for as long as it burns, and then the gun lets off its heat. */
const laserrifle: Move = async (a) => {
  const { view, u, target, to, land } = a;
  const at = bodyOf(target, to);
  const on = bears(a, RAISED, at);
  let shot: Promise<unknown> | undefined;
  await act(view, u, [
    { at: 2, ...on, ease: 'out' },
    { at: 9, ...on },
    { at: 11, ...lifted(on, 0, -0.05, -0.12), lean: 0.08, nod: 0.02 },
    { at: 14, rest: true },
  ], { on: {
    // A thin line to aim, then the real one.
    3: () => void beam(view, u, at, { ms: 230, thick: 0.012 }),
    5: () => {
      sizzle(a, at);
      shot = Promise.all([beam(view, u, at, { ms: 300, thick: 0.06 }), land()]);
    },
    10: () => {
      const vent = tipOf(u, 'R', 0.3);
      for (const s of [-1, 1]) view.effects.spray('dust', 3, vent.x, vent.y + 0.03, vent.z, 0, 0.5, s * 0.7, 0.35, 0.4);
      view.effects.puff(vent.x, vent.y + 0.08, vent.z, 0.16, 0.6, 0.2);
    },
  } });
  await shot;
};

export const player = { shoulderCut, gutStab, hew, handgun, shotgun, aims, ready, boot, grenade, energysword, machinegun, laserrifle, glob };
