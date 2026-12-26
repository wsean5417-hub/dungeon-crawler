/** The enemies' attacks, everyone but troopers and bosses. */
import type { Vector3 } from 'three';
import type { Vec } from '../../engine/types';
import type { Pose4, Side } from '../rig';
import { act, faceTo, facing, farTo, type Key, letGo, mirror, mouthOf, tipOf } from './act';
import { bodyOf, gash, shoot, wayTo } from './hits';
import type { Act, Move } from './types';

type Extra = NonNullable<Parameters<typeof act>[3]>;

/** Somebody on a corner is further off. */
export function stretch(a: Act, keys: Key[], at: number): Key[] {
  const far = Math.min(0.5, Math.max(0, farTo(a.u, a.to) - 1));
  if (far < 0.05) return keys;
  return keys.map((k) => (k.rest || !k.at ? k : { ...k, go: (k.go ?? 0) + far * Math.min(1, k.at / at), ...(k.footL && { footL: [k.footL[0] + far * Math.min(1, k.at / at), k.footL[1], k.footL[2], k.footL[3] ?? 0] as [number, number, number, number] }) }));
}
/** Acts it out, and the blow lands on frame `at`. */
export async function does(a: Act, keys: Key[], at: number, { on = {}, ...more }: Extra = {}): Promise<void> {
  faceTo(a.u, a.to);
  let landing: Promise<unknown> | undefined;
  await act(a.view, a.u, keys, { ...more, on: { ...on, [at]: () => { on[at]?.(); landing = a.land(); } } });
  await landing;
}
/** Gets ready, and stays like that until its next turn. */
export const waits = (keys: Key[], on?: Record<number, (a: Act) => unknown>): Move => async (a) => {
  faceTo(a.u, a.to);
  await act(a.view, a.u, keys, { keep: true, on: Object.fromEntries(Object.entries(on ?? {}).map(([f, run]) => [f, () => run(a)])) });
};
/**
 * Crosses to `dest` between the frames `off` and `on`, feet and all, and stays there. `keys` are as if it did not:
 * whatever they say about places counts from where it is by then.
 */
export function across(a: Act, dest: Vec, keys: Key[], off: number, on: number): { keys: Key[]; done: () => void } {
  const far = farTo(a.u, dest);
  type Foot = readonly (number | undefined)[];
  let [go, footL, footR, bL, bR]: [number, Foot, Foot, Foot, Foot] = [0, [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const out = keys.map((k): Key => {
    if (k.rest) [go, footL, footR, bL, bR] = [0, [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
    go = k.go ?? go;
    footL = k.footL ?? footL;
    footR = k.footR ?? footR;
    bL = k.b?.footL ?? bL;
    bR = k.b?.footR ?? bR;
    const by = far * Math.max(0, Math.min(1, (k.at - off) / (on - off)));
    const plus = (f: Foot) => [f[0]! + by, ...f.slice(1)] as [number, number, number];
    return { ...k, go: go + by, footL: plus(footL), footR: plus(footR), b: { ...k.b, footL: plus(bL), footR: plus(bR) } };
  });
  return { keys: out, done: () => { a.view.place(a.u, dest.x, dest.y); letGo(a.u); } };
}
/** The same as `does`, for those who end up somewhere else. */
export async function goes(a: Act, dest: Vec, keys: Key[], [off, on]: [number, number], at: number, { on: cues = {}, ...more }: Extra = {}): Promise<void> {
  faceTo(a.u, dest);
  const trip = across(a, dest, keys, off, on);
  let landing: Promise<unknown> | undefined;
  await act(a.view, a.u, trip.keys, { ...more, keep: true, on: { ...cues, [at]: () => { cues[at]?.(); landing = a.land(); } } });
  trip.done();
  await landing;
}
/** Every tile it hits throws up dust. */
export const dustOn = (a: Act, much = 0.6) => a.tiles.forEach((t) => a.view.effects.dust(t.x, t.y, much));
export const dustAt = ({ view, u }: Act, much = 0.4, ahead = 0) => view.effects.dust(u.body.position.x - 0.5 + facing(u).x * ahead, u.body.position.z - 0.5 + facing(u).z * ahead, much);
/** Blood, away from whoever hits, on each of those who are hit. */
export function wounds(a: Act, much = 1, up = 0.2, aside = 0): void {
  const { x, z } = wayTo(a.u, a.to);
  const all = a.hits.length ? a.hits.flatMap((h) => a.view.units.get(h.target) ?? []) : a.target ? [a.target] : [];
  for (const t of all) if (t !== a.u) gash(a.view, t, bodyOf(t, a.to, 0.55), { x: x - z * aside, y: up, z: z + x * aside }, much);
}

// Crawler.

const pounce: Move = (a) => does(a, stretch(a, [
  { at: 2, b: { at: [-0.12, -0.13, 0], tip: -0.1, headTip: 0.12, armR: [-0.7, 0.1], armL: [-0.7, 0.1], tail: [0.25, 0], jaw: 0.3 }, ease: 'out' },
  { at: 3, b: { at: [-0.14, -0.15, 0] } },
  { at: 5, go: 0.1, up: 0.26, b: { at: [0, 0, 0], tip: -0.42, headTip: -0.15, tail: [-0.3, 0], splay: 0.2, footR: [0.08, 0, 0], footL: [0.08, 0, 0] }, ease: 'line' },
  // On your chest, and it bites.
  { at: 6, go: 0.2, up: 0.27, b: { tip: -0.24, headTip: 0.2, armR: [0.75, 0], armL: [0.75, 0], footR: [0.2, 0, 0], footL: [0.2, 0, 0] }, ease: 'line' },
  { at: 7, b: { headTurn: 0.3 } }, { at: 8, b: { headTurn: -0.3 } },
  { at: 10, go: 0, up: 0, b: { at: [0, -0.1, 0], tip: 0, headTip: 0, headTurn: 0, armR: [0, 0], armL: [0, 0], tail: [0, 0], splay: 0, footR: [0, 0, 0], footL: [0, 0, 0] }, ease: 'in' },
  { at: 12, rest: true },
], 6), 6, { on: { 6: () => wounds(a, 1), 8: () => wounds(a, 0.5), 10: () => dustAt(a, 0.12) } });
const legBite: Move = (a) => does(a, stretch(a, [
  // Low, and in between the feet.
  { at: 1, b: { at: [-0.05, -0.08, 0], armR: [-0.8, 0], armL: [-0.8, 0], headTip: -0.12 } },
  { at: 2, go: 0.08, b: { at: [0, -0.12, 0], roll: 0.2, footR: [0.12, 0, 0], footL: [0.03, 0, 0] }, ease: 'line' },
  { at: 3, go: 0.2, b: { roll: 0.3, headTip: 0.05, footR: [0.16, 0, 0], footL: [0.18, 0, 0] }, ease: 'line' },
  { at: 4, b: { armR: [0.8, 0], armL: [0.8, 0] }, ease: 'line' },
  // And tears.
  { at: 6, go: 0.12, b: { roll: -0.35, headTurn: -0.45, turn: -0.2, at: [-0.03, -0.12, 0] } },
  { at: 7, go: 0.16, b: { roll: 0.3, headTurn: 0.45, turn: 0.2 }, ease: 'line' },
  { at: 8, go: 0.04, b: { roll: -0.1, headTurn: -0.2, turn: 0, headTip: -0.25, footR: [0.1, 0, 0], footL: [0.1, 0, 0] } },
  { at: 11, rest: true },
], 4), 4, { on: { 4: () => wounds(a, 0.7, 0), 6: () => wounds(a, 0.4, 0.2, -1), 7: () => wounds(a, 0.5, 0.2, 1) } });

// Brute. Its arms are as long as its legs, and heavier.

const raised: Key = { at: 3, go: -0.08, hip: [-0.06, -0.02, 0], lean: -0.26, nod: -0.15, footL: [0.12, 0, -0.04], footR: [-0.08, 0, 0.04], R: { p: [-0.12, 1.74, 0.2], way: [0, 1, 0], free: true }, L: { p: [-0.12, 1.74, -0.2], way: [0, 1, 0], free: true }, elbowR: [-0.2, 0, 1], elbowL: [-0.2, 0, -1], ease: 'out' };
const bothFists = {
  'windup smash': waits([
    // It takes some effort.
    { at: 2, hip: [0, -0.1, 0], lean: 0.25, R: { p: [0.35, 0.6, 0.35], way: [0.5, -0.8, 0], free: true }, L: { p: [0.35, 0.6, -0.35], way: [0.5, -0.8, 0], free: true } },
    { ...raised, at: 6, ease: 'soft' }, { at: 7, lean: -0.3, hip: [-0.07, -0.05, 0] }, { at: 8, lean: -0.26, hip: [-0.06, -0.02, 0] },
  ]),
  smash: ((a) => does(a, [
    raised,
    { at: 4, hip: [-0.06, 0.02, 0], lean: -0.36 },
    { at: 6, go: -0.2, hip: [0.02, -0.16, 0], lean: 0.48, nod: 0.15, footL: [0.02, 0, -0.04], footR: [-0.2, 0, 0.04], R: { p: [0.72, 0.3, 0.17], way: [0.4, -0.9, 0], free: true }, L: { p: [0.72, 0.3, -0.17], way: [0.4, -0.9, 0], free: true }, ease: 'in' },
    { at: 7, hip: [0.02, -0.21, 0], lean: 0.54, R: { p: [0.72, 0.26, 0.17], way: [0.4, -0.9, 0], free: true }, L: { p: [0.72, 0.26, -0.17], way: [0.4, -0.9, 0], free: true } },
    { at: 9 }, { at: 13, rest: true },
  ], 6, { on: { 6: () => { void a.view.shake(1.3); a.view.effects.dust(a.to.x, a.to.y, 0.9); wounds(a, 1.4, 0.5); } } })) as Move,
};
const drawnBack: Key = { at: 3, hip: [-0.1, -0.1, 0.02], turn: 0.35, twist: 0.6, lean: 0.08, side: 0.12, footL: [0.16, 0, -0.03], footR: [-0.16, 0, 0.04], R: { p: [-0.5, 1.2, 0.5], way: [-0.6, 0.5, 0.2], free: true }, L: { p: [0.42, 0.78, -0.28], way: [0.6, 0.2, 0], free: true }, elbowR: [-0.6, -0.4, 1], ease: 'out' };
const oneFist = {
  'windup smash': waits([{ at: 2, twist: -0.2, lean: 0.2, hip: [0, -0.08, 0] }, { ...drawnBack, at: 6, ease: 'soft' }, { at: 8, twist: 0.66 }]),
  smash: ((a) => does(a, [
    drawnBack,
    { at: 5, go: -0.1, hip: [0, -0.06, 0], turn: 0, twist: 0.1, lean: 0.1, side: 0, footL: [0.06, 0, -0.03], R: { p: [0.2, 1.72, 0.3], way: [0.3, 1, 0], free: true }, ease: 'in' },
    { at: 6, go: -0.18, hip: [0.04, -0.16, 0], turn: -0.3, twist: -0.45, lean: 0.46, nod: 0.15, footR: [0, 0, 0.04, 0.3], R: { p: [0.74, 0.34, 0.05], way: [0.4, -0.9, -0.1], free: true }, L: { p: [-0.1, 0.62, -0.5], way: [-0.4, -0.9, 0], free: true }, ease: 'line' },
    { at: 7, lean: 0.52, hip: [0.04, -0.2, 0] },
    { at: 9 }, { at: 13, rest: true },
  ], 6, { on: { 6: () => { void a.view.shake(1.1); a.view.effects.dust(a.to.x, a.to.y, 0.8); wounds(a, 1.4, 0.3, -0.5); } } })) as Move,
};

/** Runs along `path`, `each` frames a tile, two poses that take turns, and everyone in the way is hit as it gets to them. */
async function charge(a: Act, poses: [Key, Key], each: number, end: Key[], ready: Key): Promise<void> {
  const { view, u, path, target } = a;
  const dest = path.at(-1)!;
  faceTo(u, dest);
  const far = farTo(u, dest);
  const long = Math.max(2, Math.round(far * each));
  const keys: Key[] = [{ ...ready, at: 2 }, { at: 3 }];
  for (let i = 1; i <= long; i++) keys.push({ ...poses[Math.floor((i - 1) / 2) % 2]!, at: 3 + i, up: i % 2 ? 0.07 : 0, ease: 'line' });
  keys.push(...end.map((k) => ({ ...k, at: 3 + long + k.at })));
  const met = target ? Math.min(far, Math.max(0.4, farTo(u, { x: target.body.position.x - 0.5, y: target.body.position.z - 0.5 }) - 0.55)) : far;
  const at = 3 + Math.max(1, Math.min(long, Math.round((met / far) * long)));
  const cues: Record<number, () => void> = {};
  for (let i = 0; i < long; i += 2) cues[3 + i] = () => { dustAt(a, 0.3); void view.shake(0.25); };
  const before = cues[at];
  cues[at] = () => { before?.(); void view.shake(0.8); wounds(a, 1.2, 0.5); };
  await goes(a, dest, keys, [3, 3 + long], at, { on: cues });
}
const arms = (r: [number, number, number], l: [number, number, number]): Key => ({ at: 0, R: { p: r, way: [0.3, -1, 0], free: true }, L: { p: l, way: [0.3, -1, 0], free: true } });
const shoulderDown: Move = (a) => charge(a, [
  { ...arms([-0.3, 0.6, 0.5], [0.45, 0.72, -0.4]), turn: -0.3, twist: -0.3, lean: 0.6, side: -0.1, nod: -0.4, hip: [0.05, -0.12, 0], footL: [0.3, 0, 0], footR: [-0.3, 0.12, 0, 0.7] },
  { ...arms([-0.1, 0.55, 0.5], [0.3, 0.72, -0.45]), turn: -0.4, footL: [-0.3, 0.12, 0, 0.7], footR: [0.3, 0, 0] },
], 1.6, [
  // Digs its heels in.
  { at: 2, lean: 0.1, turn: 0, twist: 0, nod: 0, hip: [-0.14, -0.16, 0], footL: [0.26, 0, 0], footR: [0.02, 0, 0], ...{ R: arms([0.3, 0.5, 0.5], [0, 0, 0]).R!, L: arms([0, 0, 0], [0.3, 0.5, -0.5]).L! } },
  { at: 6, rest: true },
], { at: 2, lean: 0.3, hip: [-0.12, -0.14, 0], nod: -0.3, turn: -0.2, footL: [0.14, 0, 0], footR: [-0.2, 0, 0, 0.3], ...{ R: arms([-0.25, 0.6, 0.5], [0, 0, 0]).R!, L: arms([0, 0, 0], [0.4, 0.8, -0.4]).L! } });
const onAllFours: Move = (a) => charge(a, [
  { ...arms([0.75, 0.2, 0.36], [0.75, 0.2, -0.36]), lean: 0.85, nod: -0.75, hip: [0, -0.05, 0], footL: [-0.28, 0.1, 0, 0.6], footR: [-0.32, 0.12, 0, 0.6] },
  { ...arms([-0.05, 0.3, 0.46], [-0.05, 0.3, -0.46]), lean: 0.7, nod: -0.6, hip: [0.02, -0.08, 0], footL: [0.22, 0, -0.08], footR: [0.18, 0, 0.08] },
], 1.6, [
  // Rears up out of it.
  { at: 2, ...{ R: { p: [0.2, 1.5, 0.6], way: [0, 1, 0], free: true }, L: { p: [0.2, 1.5, -0.6], way: [0, 1, 0], free: true } }, lean: -0.1, nod: 0, hip: [-0.05, -0.06, 0], footL: [0.05, 0, 0], footR: [0, 0, 0] } as Key,
  { at: 6, rest: true },
], { ...arms([0.6, 0.22, 0.4], [0.6, 0.22, -0.4]), at: 2, lean: 0.8, nod: -0.7, hip: [-0.12, -0.12, 0] });

// Spitter.

/** It leaves its mouth, and burns where it lands. */
async function spits(a: Act, high = 0.8): Promise<void> {
  const { view, u, to, land } = a;
  const m = mouthOf(u);
  const { x, z } = facing(u);
  view.effects.spray('acid', 9, m.x, m.y, m.z, x * 2.6, 1, z * 2.6, 0.8, 0.5);
  await view.lob(u, to, 'acid', high, m);
  view.effects.splash(to.x, to.y, 'acid');
  await land();
}
async function spitting(a: Act, keys: Key[], at: number, high: number, on: Record<number, () => unknown> = {}): Promise<void> {
  faceTo(a.u, a.to);
  let gone: Promise<void> | undefined;
  await act(a.view, a.u, keys, { on: { ...on, [at]: () => (gone = spits(a, high)) } });
  await gone;
}
const drool = (a: Act) => () => {
  const m = mouthOf(a.u);
  a.view.effects.spray('acid', 3, m.x, m.y - 0.04, m.z, 0, -0.2, 0, 0.3, 0.5);
};
const heave: Move = (a) => spitting(a, [
  // Fills up, right down to the tail.
  { at: 2, tall: 0.95, b: { at: [-0.06, -0.07, 0], tip: 0.06, headTip: 0.2, head: [-0.04, -0.03, 0] } },
  { at: 5, tall: 1.06, b: { at: [-0.12, -0.02, 0], tip: -0.24, head: [-0.12, 0.05, 0], headTip: -0.55, jaw: 0.1 }, ease: 'out' },
  { at: 6, b: { headTip: -0.62 } },
  { at: 7, tall: 0.94, b: { at: [0.1, -0.05, 0], tip: 0.12, head: [0.1, -0.05, 0], headTip: 0.3, jaw: 0.75 }, ease: 'in' },
  { at: 9, tall: 0.96, b: { headTip: 0.38, jaw: 0.6 } },
  { at: 13, rest: true },
], 7, 0.8, { 9: drool(a), 10: drool(a) });
const retch: Move = (a) => spitting(a, [
  // Twice nothing, then there it is.
  { at: 1, b: { at: [-0.05, 0.02, 0], tip: -0.1, headTip: -0.12, jaw: 0.1 } },
  { at: 2, tall: 0.94, b: { at: [0.02, -0.07, 0], tip: 0.1, headTip: 0.3, jaw: 0.4 }, ease: 'line' },
  { at: 4, tall: 1.03, b: { at: [-0.07, 0.03, 0], tip: -0.14, headTip: -0.12, jaw: 0.1 } },
  { at: 5, tall: 0.92, b: { at: [0.03, -0.08, 0], tip: 0.12, headTip: 0.35, jaw: 0.5 }, ease: 'line' },
  { at: 7, tall: 1.06, b: { at: [-0.1, 0.04, 0], tip: -0.2, headTip: -0.3, jaw: 0.2 } },
  { at: 8, tall: 0.9, b: { at: [0.12, -0.05, 0], tip: 0.05, headTip: 0.05, head: [0.1, -0.08, 0], jaw: 0.85 }, ease: 'line' },
  { at: 10, b: { headTip: 0.3, jaw: 0.7 } },
  // Shakes off what is left.
  { at: 11, b: { headTurn: 0.35 } }, { at: 12, b: { headTurn: -0.35, jaw: 0.3 } },
  { at: 14, rest: true },
], 8, 0.3, { 2: drool(a), 5: drool(a), 11: drool(a) });

// Pirates.

const pistol = (side: Side, keys: Key[], at: number): Move => async (a) => {
  const { view, u, to, target, land } = a;
  faceTo(u, to);
  let shot: Promise<unknown> | undefined;
  await act(view, u, side === 'R' ? keys : keys.map(mirror), { on: { [at]: () => (shot = shoot(view, u, side, bodyOf(target, to), { size: 1.15, smoke: 1.6, brass: false, thick: 0.6 }).then(() => { wounds(a, 1); return land(); })) } });
  await shot;
};
const DUEL: Key[] = [
  // Side on like a gentleman, muzzle at the ceiling, then down onto you.
  { at: 3, hip: [-0.02, -0.02, 0], turn: -0.7, twist: -0.4, look: 0.8, footR: [0.12, 0, -0.04], footL: [-0.1, 0, 0], R: { p: [0.16, 1.2, 0.2], way: [0.1, 1, 0], free: true }, L: { p: [-0.2, 0.86, -0.22], free: true }, elbowR: [0, -1, 0.3] },
  { at: 6, R: { p: [0.5, 1.22, 0.12], way: [1, 0, 0], free: true }, ease: 'soft' },
  { at: 8 },
  { at: 9, hip: [-0.06, -0.02, 0], lean: -0.1, R: { p: [0.4, 1.36, 0.14], way: [0.55, 0.8, 0], free: true }, ease: 'line' },
  { at: 11, R: { p: [0.44, 1.26, 0.14], way: [0.85, 0.4, 0], free: true } },
  { at: 14, rest: true },
];
const SNAP: Key[] = [
  // Crouched, from the hip, and it nearly takes the arm off.
  { at: 2, hip: [0, -0.16, 0], lean: 0.24, turn: 0.15, footL: [0.2, 0, -0.03], footR: [-0.14, 0, 0.04], R: { p: [0.26, 0.9, 0.24], way: [1, 0.06, -0.08], free: true }, elbowR: [-0.8, -0.3, 0.6], ease: 'out' },
  { at: 3 },
  { at: 4, hip: [-0.08, -0.14, 0], lean: 0.02, twist: 0.4, R: { p: [0.02, 1.08, 0.42], way: [0.5, 0.8, 0.2], free: true }, ease: 'line' },
  { at: 6, lean: 0.08, twist: 0.3 },
  { at: 10, rest: true },
];
/** The gun is part of him, so he aims with the whole body, and it throws him back. */
const AIMED: Key = { at: 3, hip: [0.02, -0.14, 0], lean: 0.12, footL: [0.2, 0, -0.06], footR: [-0.2, 0, 0.06], nod: 0.1 };
const boom = (a: Act, high: number) => async () => {
  const { view, u, to } = a;
  const { x, z } = u.body.position;
  const way = facing(u);
  const there = Math.hypot(to.x + 0.5 - x, to.y + 0.5 - z) > 0.2;
  if (there) {
    view.effects.muzzle(x, 0.9, z, way.x, way.z);
    await view.lob(u, to, 'cannonball', high, bodyOf(u, to, 0.52).add({ x: way.x * 0.6, y: 0, z: way.z * 0.6 } as Vector3));
  }
  void view.shake(0.8);
  await view.bang(to.x, to.y);
  await a.land();
};
const cannon = (ready: Key, keys: Key[], at: number, high: number) => ({
  'windup cannonball': waits([{ at: 2, hip: [-0.04, 0.02, 0], lean: -0.1 }, { ...ready, at: 5 }, { at: 6 }]),
  cannonball: (async (a) => {
    faceTo(a.u, a.to);
    let gone: Promise<void> | undefined;
    await act(a.view, a.u, [ready, ...keys], { on: { [at]: () => { void a.view.shake(0.4); dustAt(a, 0.4, -0.3); gone = boom(a, high)(); } } });
    await gone;
  }) as Move,
});
const braced = cannon(AIMED, [
  { at: 4 },
  { at: 5, go: -0.16, hip: [-0.1, -0.06, 0], lean: -0.32, nod: -0.2, footL: [0.06, 0.05, -0.06], ease: 'line' },
  { at: 7, go: -0.22, hip: [-0.04, -0.12, 0], lean: 0.12, nod: 0.1, footL: [0, 0, -0.06], footR: [-0.34, 0, 0.06] },
  { at: 12, rest: true },
], 5, 2.4);
const fromTheKnee = cannon({ at: 3, hip: [-0.04, -0.3, 0], lean: -0.28, nod: 0.1, footL: [0.2, 0, -0.04], footR: [-0.26, 0.02, 0.05, 1.1] }, [
  { at: 4 },
  { at: 5, hip: [-0.1, -0.35, 0], lean: -0.5, ease: 'line' },
  { at: 6, lean: -0.42 }, { at: 8, lean: -0.2 },
  { at: 12, rest: true },
], 5, 3);

// Sending somebody flying, whoever does it.

/** For those with a pair of hands. */
const barge: Move = (a) => does(a, stretch(a, [
  { at: 2, hip: [-0.08, -0.16, 0], turn: 0.3, twist: 0.35, lean: 0.12, footL: [0.12, 0, 0], footR: [-0.14, 0, 0], ease: 'out' },
  { at: 3 },
  { at: 5, go: 0.02, hip: [0.1, -0.14, 0], turn: 0.6, twist: 0.35, lean: 0.24, side: -0.25, footL: [0.24, 0, 0], footR: [-0.1, 0, 0, 0.5], ease: 'in' },
  { at: 6, go: 0.1, hip: [0.12, -0.1, 0], turn: 0.4, twist: 0.1, lean: 0.25 },
  { at: 10, rest: true },
], 5), 5, { on: { 5: () => { void a.view.shake(0.6); wounds(a, 0.5); dustAt(a, 0.25); } } });
const kick: Move = (a) => does(a, stretch(a, [
  { at: 2, hip: [-0.06, -0.06, -0.06], turn: 0.1, lean: -0.05, footR: [0.18, 0.36, -0.02, 0.4], footL: [0.02, 0, 0.02], ease: 'out' },
  { at: 3, footR: [0.14, 0.42, -0.04, 0.4] },
  { at: 4, go: 0.06, hip: [0.02, -0.03, -0.06], lean: -0.28, footR: [0.62, 0.5, -0.06, -0.7], ease: 'line' },
  { at: 6, lean: -0.24 },
  { at: 8, go: 0.08, hip: [0.08, -0.14, 0], lean: 0.18, footR: [0.32, 0, 0], ease: 'in' },
  { at: 12, rest: true },
], 4), 4, { on: { 4: () => { void a.view.shake(0.6); wounds(a, 0.5); }, 8: () => dustAt(a, 0.25) } });
/** Long arms, open hand. */
const backhand: Move = (a) => does(a, stretch(a, [
  { at: 3, hip: [-0.04, -0.1, 0], turn: -0.4, twist: -0.7, lean: 0.12, footR: [0.14, 0, 0.04], footL: [-0.1, 0, -0.03], R: { p: [0.4, 0.95, -0.3], way: [0.2, 0, -1], free: true }, elbowR: [0.6, 0.2, 0.6], ease: 'out' },
  { at: 4 },
  { at: 5, go: 0.12, hip: [0.04, -0.12, 0], turn: 0, twist: 0, lean: 0.24, R: { p: [0.78, 0.92, 0.2], way: [1, 0, 0], free: true }, ease: 'line' },
  { at: 6, go: 0.12, turn: 0.4, twist: 0.6, R: { p: [0.35, 1.1, 0.95], way: [0.3, 0.2, 1], free: true }, ease: 'line' },
  { at: 7, twist: 0.7 },
  { at: 11, rest: true },
], 5), 5, { on: { 5: () => { void a.view.shake(0.7); wounds(a, 0.8, 0.4, 1); } } });
/** The bat, in the left hand. */
const homeRun: Move = (a) => does(a, stretch(a, [
  { at: 3, hip: [-0.06, -0.1, 0], turn: -0.4, twist: -0.65, lean: 0, look: 0.3, footL: [0.04, 0, 0], footR: [-0.04, 0, 0.06], L: { p: [-0.2, 1.22, -0.38], way: [-0.35, 0.9, -0.1], free: true }, R: { p: [0.18, 1.0, 0.1], free: true }, ease: 'out' },
  { at: 4, footL: [0.12, 0.08, 0] },
  { at: 5, go: 0.1, hip: [0, -0.12, 0], turn: -0.05, twist: -0.1, lean: 0.1, look: 0, footL: [0.26, 0, 0], L: { p: [0.2, 1.05, -0.46], way: [0.5, 0.05, -0.85], free: true }, R: { p: [-0.05, 1.0, 0.4], free: true }, ease: 'in' },
  { at: 6, go: 0.12, turn: 0.25, twist: 0.35, L: { p: [0.42, 1.04, -0.1], way: [1, 0, 0.12], free: true }, footR: [0, 0, 0.06, 0.4], ease: 'line' },
  { at: 7, turn: 0.45, twist: 0.7, L: { p: [0.3, 1.12, 0.22], way: [0.3, 0.25, 0.95], free: true }, ease: 'line' },
  { at: 9, L: { p: [0.22, 1.22, 0.24], way: [-0.1, 0.5, 0.9], free: true } },
  { at: 13, rest: true },
], 6), 6, { trail: [{ side: 'L', from: 4, to: 7, root: 0.5 }], on: { 6: () => { void a.view.shake(0.7); wounds(a, 1, 0.4, 1); } } });
const kneecaps: Move = (a) => does(a, stretch(a, [
  { at: 2, hip: [-0.02, -0.14, 0], turn: 0.3, twist: 0.45, lean: 0.2, footL: [0.12, 0, 0], footR: [-0.1, 0, 0.04, 0.2], L: { p: [0.28, 0.82, 0.12], way: [0, 0.35, 0.95], free: true }, R: { p: [-0.1, 0.95, 0.42], free: true }, ease: 'out' },
  { at: 3, twist: 0.5 },
  { at: 4, go: 0.1, hip: [0.02, -0.24, 0], turn: 0, twist: 0.05, lean: 0.42, footL: [0.28, 0, 0], L: { p: [0.44, 0.62, -0.12], way: [0.95, -0.28, 0.1], free: true }, ease: 'in' },
  { at: 5, turn: -0.25, twist: -0.4, L: { p: [0.2, 0.72, -0.5], way: [0.35, 0, -0.95], free: true }, ease: 'line' },
  { at: 6, twist: -0.5 },
  { at: 10, rest: true },
], 4), 4, { trail: [{ side: 'L', from: 3, to: 5, root: 0.5 }], on: { 4: () => { void a.view.shake(0.5); wounds(a, 1, 0.5, -1); } } });

// The mine.

const erupt = (a: Act) => {
  a.view.stance(a.u.id, 'surface');
  dustOn(a, 0.16);
  const { x, z } = a.u.body.position;
  a.view.effects.spray('dirt', 26, x, 0.15, z, 0, 4.4, 0, 1.6, 0.9);
  void a.view.shake(0.7);
};
/** Under the floor until `at`, then it is where it comes out. */
async function comesUp(a: Act, keys: Key[], at: number): Promise<void> {
  const { view, u, path } = a;
  const dest = path[0]!;
  view.place(u, dest.x, dest.y);
  // The floor swells first.
  const { x, z } = u.body.position;
  for (let i = 0; i < 2; i++) {
    view.effects.spray('dirt', 6, x, 0.05, z, 0, 1.6, 0, 1.2, 0.5);
    await view.wait(90);
  }
  let landing: Promise<unknown> | undefined;
  erupt(a);
  await act(view, u, keys, { on: { [at]: () => { wounds(a, 1.2, 0.6); landing = a.land(); }, 5: () => { dustAt(a, 0.4); void view.shake(0.3); } } });
  await landing;
}
const breach: Move = (a) => comesUp(a, [
  { at: 0, up: -0.6, fall: [-1.35, 0, 0], b: { headTip: 0.1, armR: [-0.2, 0.9], armL: [-0.2, 0.9], splay: -0.4 } },
  { at: 2, up: 0.42, fall: [-1.2, 0, 0.5], b: { headTip: -0.2, armR: [-0.6, 0.3], armL: [-0.6, 0.3], splay: 0.2 }, ease: 'out' },
  { at: 3, up: 0.5, fall: [-0.75, 0, 0.6], b: { splay: 0.35 } },
  { at: 5, up: 0, fall: [0, 0, 0], b: { at: [0, -0.1, 0], headTip: 0.1, splay: 0.1 }, ease: 'in' },
  { at: 7, b: { at: [0, -0.04, 0], headTurn: 0.3 } }, { at: 8, b: { headTurn: -0.2 } },
  { at: 10, rest: true },
], 1);
const clawsFirst: Move = (a) => comesUp(a, [
  // Two hands on the edge, and it hauls itself out.
  { at: 0, up: -0.42, fall: [-0.55, 0, 0], b: { armR: [-0.3, 1.1], armL: [-0.3, 1.1], headTip: 0.3 } },
  { at: 1, up: -0.3, b: { armR: [-0.3, 0.9], armL: [-0.3, 0.9] }, ease: 'line' },
  { at: 2, up: -0.26, b: { armR: [-0.2, 0.1], armL: [-0.2, 0.1] }, ease: 'in' },
  { at: 4, up: 0.12, fall: [-0.3, 0, 0], b: { headTip: -0.35, armR: [-0.4, -0.3], armL: [-0.4, -0.3] }, ease: 'line' },
  { at: 5, up: 0, fall: [0, 0, 0], b: { at: [0.02, -0.09, 0], headTip: 0.2, armR: [0, 0], armL: [0, 0] }, ease: 'in' },
  // The dirt comes off.
  { at: 7, b: { roll: 0.2, headTurn: 0.3 } }, { at: 8, b: { roll: -0.2, headTurn: -0.3 } }, { at: 9, b: { roll: 0.1, headTurn: 0 } },
  { at: 11, rest: true },
], 2);
const diggingClaws: Move = (a) => does(a, stretch(a, [
  { at: 2, go: 0.08, b: { at: [-0.05, 0.06, 0], tip: -0.35, headTip: 0.1, armR: [-0.2, 0.9], armL: [-0.2, 0.7] }, ease: 'out' },
  { at: 3, go: 0.14, b: { at: [0.04, 0.02, 0], tip: -0.12, armR: [0.3, -0.2] }, ease: 'line' },
  { at: 5, go: 0.17, b: { tip: -0.08, armR: [-0.2, 0.7], armL: [0.3, -0.2], turn: 0.15 }, ease: 'line' },
  { at: 7, go: 0.18, b: { armR: [0.3, -0.2], armL: [-0.2, 0.7], turn: -0.15 }, ease: 'line' },
  { at: 10, rest: true },
], 3), 3, { on: { 3: () => wounds(a, 0.7, 0.3, -1), 5: () => wounds(a, 0.4, 0.3, 1), 7: () => wounds(a, 0.4, 0.3, -1) } });

type What = Parameters<Act['view']['lob']>[2];
/** Throws what is in the left hand, which lets go on frame `at`. */
async function throws(a: Act, what: What, high: number, keys: Key[], at: number, side: Side = 'L', then?: () => Promise<unknown>): Promise<void> {
  const { view, u, to, land } = a;
  faceTo(u, to);
  let gone: Promise<unknown> | undefined;
  await act(view, u, keys, { on: { [at]: () => {
    const from = tipOf(u, side, 0.3);
    gone = view.lob(u, to, what, high, from).then(async () => { await then?.(); if (what !== 'dynamite') wounds(a, 0.9); return land(); });
  } } });
  await gone;
}
const overarm = (low = 0): Key[] => [
  { at: 2, hip: [-0.08, -0.06, 0], turn: -0.35, twist: -0.5, lean: -0.14, footL: [0.1, 0.08, 0], L: { p: [-0.26, 1.32, -0.36], way: [-0.6, 0.75, -0.2], free: true }, R: { p: [0.34, 1.12, 0.16], free: true }, elbowL: [-0.3, -0.3, -1], ease: 'out' },
  { at: 3, twist: -0.6 },
  { at: 4, go: 0.06, hip: [0.02, -0.08, 0], turn: 0, twist: 0, lean: 0.1, footL: [0.26, 0, 0], L: { p: [0.1, 1.52 - low, -0.34], way: [0.2, 1, -0.1], free: true }, ease: 'in' },
  { at: 5, go: 0.1, hip: [0.06, -0.12, 0], turn: 0.2, twist: 0.4, lean: 0.32, footR: [0, 0, 0.03, 0.5], L: { p: [0.5, 1.2 - low, -0.2], way: [1, -0.05, 0], free: true }, R: { p: [-0.05, 0.92, 0.38], free: true }, ease: 'line' },
  { at: 7, twist: 0.5, lean: 0.4, L: { p: [0.38, 0.78, 0.02], way: [0.7, -0.6, 0.3], free: true } },
  { at: 11, rest: true },
];
const underarm: Key[] = [
  { at: 2, hip: [-0.02, -0.14, 0], turn: -0.25, twist: -0.35, lean: 0.2, footL: [0.14, 0, 0], footR: [-0.1, 0, 0.03], L: { p: [-0.32, 0.72, -0.4], way: [-0.5, -0.5, -0.1], free: true }, elbowL: [-0.6, 0, -0.6], ease: 'out' },
  { at: 3, twist: -0.42 },
  { at: 4, go: 0.06, hip: [0.04, -0.1, 0], turn: 0, twist: 0.05, lean: 0.14, footL: [0.24, 0, 0], L: { p: [0.28, 0.72, -0.34], way: [1, 0, 0], free: true }, ease: 'in' },
  { at: 5, hip: [0.05, -0.02, 0], turn: 0.1, twist: 0.2, lean: 0, footR: [0, 0, 0.03, 0.3], L: { p: [0.42, 1.18, -0.28], way: [0.6, 0.8, 0], free: true }, ease: 'line' },
  { at: 7, L: { p: [0.26, 1.42, -0.3], way: [0.1, 1, 0], free: true } },
  { at: 11, rest: true },
];
const pickaxeOver: Move = (a) => throws(a, 'pickaxe', 0.8, overarm(), 5);
const pickaxeSide: Move = (a) => throws(a, 'pickaxe', 0.35, [
  // Flat and hard, round the side.
  { at: 3, hip: [-0.06, -0.12, 0], turn: -0.45, twist: -0.7, lean: 0.12, footL: [0.12, 0, 0], footR: [-0.12, 0, 0.04], L: { p: [-0.34, 1.0, -0.36], way: [-0.8, 0.2, -0.5], free: true }, R: { p: [0.3, 1.0, 0.16], free: true }, ease: 'out' },
  { at: 4, L: { p: [-0.05, 0.98, -0.56], way: [-0.1, 0.1, -1], free: true }, turn: -0.2, twist: -0.3, ease: 'in' },
  { at: 5, go: 0.08, hip: [0.04, -0.16, 0], turn: 0.1, twist: 0.2, lean: 0.2, footL: [0.28, 0, 0], L: { p: [0.44, 0.98, -0.3], way: [0.9, 0.05, -0.3], free: true }, R: { p: [-0.08, 0.95, 0.4], free: true }, ease: 'line' },
  { at: 6, turn: 0.35, twist: 0.6, L: { p: [0.34, 0.98, 0.12], way: [0.4, 0, 0.9], free: true }, footR: [0, 0, 0.04, 0.5], ease: 'line' },
  { at: 8 }, { at: 12, rest: true },
], 5);
const lit = (a: Act) => { const p = tipOf(a.u, 'L'); a.view.effects.spray('spark', 5, p.x, p.y + 0.1, p.z, 0, 1, 0, 0.8, 0.3); };
const dynamite = (ready: Key, keys: Key[], at: number, high: number) => ({
  'windup dynamite': waits([{ at: 2, nod: 0.3, lean: 0.12, L: { p: [0.3, 1.02, -0.06], free: true }, R: { p: [0.28, 1.0, 0.08], free: true } }, { at: 4 }, { ...ready, at: 7, nod: 0 }], { 3: lit, 4: lit, 7: lit }),
  dynamite: ((a) => throws(a, 'dynamite', high, keys, at, 'L', async () => { void a.view.shake(0.8); await a.view.bang(a.to.x, a.to.y); })) as Move,
});
const dynamiteOver = dynamite({ ...overarm()[0]!, footL: [0.1, 0, 0] }, overarm(), 5, 1.4);
const dynamiteUnder = dynamite(underarm[0]!, underarm, 5, 1.9);

const CROUCHED: Key = { at: 2, hip: [-0.1, -0.26, 0], lean: 0.5, nod: -0.4, footL: [0.05, 0, -0.03], footR: [-0.05, 0, 0.03], R: { p: [0.42, 0.24, 0.4], way: [0.3, -1, 0], free: true }, L: { p: [0.42, 0.24, -0.4], way: [0.3, -1, 0], free: true }, ease: 'out' };
const leap = (keys: Key[], high: number, over: number) => ({
  'windup leap': waits([{ ...CROUCHED, at: 4, ease: 'soft' }, { at: 5, hip: [-0.12, -0.3, 0] }, { at: 6, hip: [-0.1, -0.26, 0] }]),
  leap: ((a) => goes(a, a.path[0]!, [
    CROUCHED, { at: 3, hip: [-0.12, -0.3, 0] },
    ...[1, 2, 3, 4, 5, 6].filter((i) => i < over).map((i): Key => ({ ...(i === 1 ? keys[0]! : i === over - 1 ? keys[1]! : { at: 0 }), at: 3 + i, up: high * Math.sin((i / over) * Math.PI), ease: 'line' })),
    { ...keys[2]!, at: 3 + over, up: 0, ease: 'in' }, { ...keys[3]!, at: 4 + over }, { at: 6 + over }, { at: 10 + over, rest: true },
  ], [3, 3 + over], 3 + over, { on: { 3: () => dustAt(a, 0.3), [3 + over]: () => { dustOn(a, 0.4); void a.view.shake(1.3); wounds(a, 1.4, 0.6); } } })) as Move,
});
const fistsDown = leap([
  { at: 0, hip: [0.05, 0, 0], lean: 0.1, nod: 0, footL: [-0.25, 0, 0, 0.6], footR: [-0.3, 0, 0, 0.6], R: { p: [0.2, 1.7, 0.3], way: [0, 1, 0], free: true }, L: { p: [0.2, 1.7, -0.3], way: [0, 1, 0], free: true } },
  { at: 0, lean: -0.1, footL: [0.1, 0.05, 0], footR: [0.05, 0.05, 0] },
  { at: 0, hip: [0, -0.2, 0], lean: 0.6, nod: -0.4, footL: [0, 0, -0.04], footR: [-0.05, 0, 0.04], R: { p: [0.66, 0.24, 0.24], way: [0.3, -1, 0], free: true }, L: { p: [0.66, 0.24, -0.24], way: [0.3, -1, 0], free: true } },
  { at: 0, hip: [0, -0.26, 0], lean: 0.66 },
], 1.15, 6);
const feetFirst = leap([
  { at: 0, hip: [0, 0.02, 0], lean: 0.3, nod: 0.1, footL: [-0.1, 0.2, 0], footR: [-0.15, 0.2, 0], R: { p: [-0.1, 1.2, 0.95], way: [0, 0.2, 1], free: true }, L: { p: [-0.1, 1.2, -0.95], way: [0, 0.2, -1], free: true } },
  { at: 0, lean: -0.2, footL: [0.2, 0.12, 0], footR: [0.2, 0.12, 0] },
  { at: 0, hip: [-0.02, -0.28, 0], lean: 0.35, footL: [0.06, 0, -0.06], footR: [0.02, 0, 0.06], R: { p: [0.1, 0.6, 0.8], way: [0, -0.4, 1], free: true }, L: { p: [0.1, 0.6, -0.8], way: [0, -0.4, -1], free: true } },
  { at: 0, hip: [-0.02, -0.33, 0], lean: 0.42 },
], 1.45, 6);

// The castle.

const reachesIn: Move = (a) => does(a, stretch(a, [
  { at: 3, up: 0.1, tall: 1.06, b: { tip: -0.12, headTip: -0.2, armR: [-0.7, 0.9], armL: [-0.7, 0.9] }, ease: 'out' },
  { at: 5, go: 0.36, up: 0.04, tall: 1, b: { tip: 0.24, headTip: 0.1, armR: [0.25, 0.05], armL: [0.25, 0.05] }, ease: 'in' },
  // Both hands in, and out comes something.
  { at: 7, go: 0.4, b: { armR: [0.4, -0.05], armL: [0.4, -0.05], headTurn: 0.25 } },
  { at: 9, go: 0.05, up: 0.1, b: { tip: -0.2, headTip: -0.35, headTurn: 0, armR: [0.3, 0.5], armL: [0.3, 0.5] }, ease: 'line' },
  { at: 13, rest: true },
], 5), 5, { on: { 5: () => a.view.effects.puff(a.to.x + 0.5, 0.9, a.to.y + 0.5, 0.25, 0.6, 0), 9: () => wounds(a, 0.8) } });
const rakes: Move = (a) => does(a, stretch(a, [
  { at: 2, go: -0.06, b: { turn: 0.35, tip: -0.05, armR: [-0.8, 0.9], armL: [0.1, 0] }, ease: 'out' },
  { at: 4, go: 0.3, b: { turn: -0.3, tip: 0.18, armR: [0.7, -0.25], armL: [-0.7, 0.9] }, ease: 'in' },
  { at: 6, go: 0.34, b: { turn: 0.3, armR: [-0.4, 0.2], armL: [0.7, -0.25] }, ease: 'in' },
  { at: 7, b: { turn: 0.38 } },
  { at: 11, rest: true },
], 4), 4, { on: { 4: () => wounds(a, 0.8, 0.1, -1), 6: () => wounds(a, 0.6, 0.1, 1) } });

const lanceCharge: Move = (a) => does(a, [
  { at: 2, hip: [-0.14, -0.14, 0], turn: -0.3, twist: -0.35, lean: 0.1, nod: 0.12, footL: [0.12, 0, 0], footR: [-0.2, 0, 0.03], L: { p: [-0.22, 0.98, -0.34], way: [1, 0.02, 0.1], free: true }, elbowL: [-1, 0, -0.3], ease: 'out' },
  { at: 3 },
  { at: 4, go: 0.12, hip: [0.04, -0.18, 0], turn: 0, twist: 0, lean: 0.24, footL: [0.4, 0, 0], ease: 'in' },
  { at: 5, go: 0.2, hip: [0.1, -0.2, 0], turn: 0.15, twist: 0.4, lean: 0.36, footR: [-0.1, 0, 0.03, 0.5], L: { p: [0.4, 1.0, -0.14], way: [1, 0, 0.03], free: true }, ease: 'line' },
  { at: 7, go: 0.22, lean: 0.4 },
  { at: 9, go: 0.08, hip: [-0.05, -0.12, 0], turn: -0.1, twist: -0.2, lean: 0.08, L: { p: [0.05, 0.98, -0.34], way: [1, 0.08, 0.05], free: true } },
  { at: 12, rest: true },
], 5, { on: { 5: () => { wounds(a, 1.1); void a.view.shake(0.3); }, 9: () => wounds({ ...a, u: a.u }, 0.6, 0.1) } });
const lanceDown: Move = (a) => does(a, [
  // Up on the toes, point down over your guard.
  { at: 3, hip: [-0.04, 0.02, 0], turn: -0.25, twist: -0.4, lean: -0.12, footL: [0.12, 0.06, 0], L: { p: [-0.12, 1.42, -0.34], way: [1, -0.12, 0.08], free: true }, elbowL: [-0.4, 0.2, -1], ease: 'out' },
  { at: 4 },
  { at: 5, go: 0.14, hip: [0.08, -0.12, 0], turn: 0.1, twist: 0.3, lean: 0.36, footL: [0.34, 0, 0], footR: [0, 0, 0.03, 0.4], L: { p: [0.42, 1.24, -0.18], way: [0.94, -0.34, 0.03], free: true }, ease: 'in' },
  { at: 7, L: { p: [0.42, 1.18, -0.18], way: [0.95, -0.3, 0.03], free: true } },
  { at: 11, rest: true },
], 5, { on: { 5: () => { wounds(a, 1.1, 0.4); void a.view.shake(0.3); } } });

/** The sword that is taller than you, in both hands. */
const SHOULDERED: Key = { at: 3, hip: [-0.04, -0.12, 0], turn: 0.35, twist: 0.5, lean: 0.08, footL: [0.12, 0, -0.06], footR: [-0.12, 0, 0.06], R: { p: [-0.02, 1.12, 0.36], way: [-0.5, 0.75, 0.45], free: true }, both: 1, ease: 'out' };
const greatSweep = {
  'windup cleave': waits([{ at: 2, lean: 0.15, hip: [0, -0.06, 0] }, { ...SHOULDERED, at: 6, ease: 'soft' }, { at: 7 }]),
  cleave: ((a) => does(a, [
    SHOULDERED, { at: 4, twist: 0.6 },
    { at: 6, go: -0.24, hip: [0, -0.16, 0], turn: 0, twist: 0, lean: 0.22, footL: [0, 0, -0.06], footR: [-0.26, 0, 0.06], R: { p: [0.42, 0.95, 0.08], way: [0.95, 0.02, 0.2], free: true }, ease: 'in' },
    { at: 7, turn: -0.35, twist: -0.55, footR: [-0.26, 0, 0.06, 0.4], R: { p: [0.3, 0.92, -0.2], way: [0.3, 0, -0.95], free: true }, ease: 'line' },
    { at: 8, twist: -0.7 }, { at: 10 }, { at: 14, rest: true },
  ], 6, { trail: [{ side: 'R', from: 4, to: 7, root: 0.4 }], on: { 6: () => { void a.view.shake(0.8); wounds(a, 1.5, 0.2, -1); } } })) as Move,
};
const OVERHEAD: Key = { at: 3, hip: [-0.05, 0, 0], lean: -0.2, footL: [0.12, 0, -0.05], footR: [-0.1, 0, 0.05], R: { p: [-0.02, 1.52, 0.1], way: [-0.45, 0.9, 0], free: true }, both: 1, ease: 'out' };
const greatDrop = {
  'windup cleave': waits([{ at: 2, lean: 0.15, hip: [0, -0.06, 0] }, { ...OVERHEAD, at: 6, ease: 'soft' }, { at: 7 }]),
  cleave: ((a) => does(a, [
    OVERHEAD, { at: 4, lean: -0.28 },
    { at: 6, go: -0.36, hip: [0.04, -0.2, 0], lean: 0.42, footL: [-0.12, 0, -0.05], footR: [-0.46, 0, 0.05], R: { p: [0.46, 0.86, 0.06], way: [0.62, -0.78, 0], free: true }, ease: 'in' },
    { at: 7, hip: [0.04, -0.23, 0], lean: 0.46 },
    { at: 10 }, { at: 14, rest: true },
  ], 6, { trail: [{ side: 'R', from: 4, to: 6, root: 0.4 }], on: { 6: () => { void a.view.shake(1.1); dustOn(a, 0.35); wounds(a, 1.5, 0.5); } } })) as Move,
};

// The jungle.

/** Turns over and over about its middle, `h` above the floor. */
export function rolls(frames: number, turns: number, h: number, from: number, extra: (i: number) => Partial<Key> = () => ({})): Key[] {
  return Array.from({ length: frames }, (_, i) => {
    const angle = ((i + 1) / frames) * turns * Math.PI * 2;
    return { ease: 'line' as const, ...extra(i + 1), at: from + i + 1, go: -Math.sin(angle) * h, up: (extra(i + 1).up ?? 0) + h * (1 - Math.cos(angle)), fall: [angle, 0, 0] as [number, number, number] };
  });
}
const BALL: Pose4 = { at: [0, 0, 0], splay: -0.9, headTip: 0.7, footR: [0, 0.12, -0.08], footL: [0, 0.12, 0.08] };
const bowl = (spin: boolean): Move => async (a) => {
  const dest = a.path[0]!;
  const far = farTo(a.u, dest);
  const long = Math.max(3, Math.round(far * 1.25));
  const wait = spin ? 9 : 3;
  const keys: Key[] = [
    { at: 2, b: { at: [-0.08, -0.05, 0], headTip: 0.3, tip: -0.1 } }, { at: 3, tall: 0.95, b: { ...BALL, tip: 0 } },
    // On the spot first, like a wheel in mud.
    ...(spin ? rolls(6, 2, 0.32, 3) : []),
    ...(spin ? [{ at: wait, go: 0, up: 0, fall: [0, 0, 0] } as Key] : []),
    ...rolls(long, Math.max(1, Math.round(far / 2)), 0.32, wait, (i) => ({ up: spin ? 0 : i % 2 ? 0.05 : 0 })),
  ];
  // A whole number of turns, so it can go on from none.
  keys.push({ at: wait + long + 0.01, fall: [0, 0, 0], go: 0, up: 0, ease: 'line' }, { at: wait + long + 2, tall: 1, b: { at: [0.06, -0.08, 0], tip: 0.1, splay: 0.2, headTip: -0.2, footR: [0, 0, 0.05], footL: [0, 0, -0.05] }, ease: 'out' }, { at: wait + long + 5, rest: true });
  const met = wait + Math.max(1, Math.round(long * (a.target ? Math.min(1, Math.max(0.3, (farTo(a.u, { x: a.target.body.position.x - 0.5, y: a.target.body.position.z - 0.5 }) - 0.5) / Math.max(1, far))) : 1)));
  const on: Record<number, () => void> = {};
  for (let i = 3; i < wait + long; i++) on[i] = () => dustAt(a, spin && i < wait ? 0.18 : 0.12, -0.3);
  const was = on[met];
  on[met] = () => { was?.(); wounds(a, 1, 0.5); void a.view.shake(0.7); };
  await goes(a, dest, keys, [wait, wait + long], met, { on });
};
const stingUnder: Move = (a) => does(a, stretch(a, [
  { at: 2, go: -0.08, up: 0.12, b: { tip: 0.18, tail: [-0.3, 0] }, ease: 'out' },
  { at: 4, go: 0.1, up: 0.06, b: { tip: -0.75, headTip: 0.5, tail: [-0.5, 0] }, ease: 'in' },
  { at: 5, go: 0.2, up: 0, b: { tip: -1.0, tail: [-1.1, 0] }, ease: 'line' },
  { at: 6, b: { tail: [-0.8, 0] } }, { at: 7, go: 0.22, b: { tail: [-1.15, 0] }, ease: 'line' },
  { at: 9, go: 0, up: 0.14, b: { tip: -0.1, headTip: 0, tail: [0.2, 0] } },
  { at: 12, rest: true },
], 5), 5, { on: { 5: () => wounds(a, 0.8), 7: () => wounds(a, 0.4) } });
const swoop: Move = (a) => does(a, stretch(a, [
  { at: 3, go: -0.2, up: 0.42, b: { tip: 0.3, tail: [0.3, 0] }, ease: 'out' },
  { at: 4, up: 0.45 },
  { at: 6, go: 0.18, up: -0.05, b: { tip: -0.55, tail: [-1.2, 0], headTip: 0.4 }, ease: 'in' },
  // On past your ear.
  { at: 8, go: 0, up: 0.4, aside: 0.35, b: { tip: -0.2, roll: 0.5, tail: [0, 0], headTip: 0 }, ease: 'out' },
  { at: 12, go: 0, up: 0, aside: 0, rest: true },
], 6), 6, { on: { 6: () => wounds(a, 0.9) } });
const snapUp: Move = (a) => does(a, stretch(a, [
  { at: 3, b: { tip: -0.28, headTip: -0.35, jaw: 0.75 }, ease: 'out' }, { at: 4, b: { jaw: 0.85 } },
  { at: 6, b: { tip: 0.2, headTip: -0.1, jaw: 0.7 }, ease: 'in' },
  { at: 7, b: { tip: 0.24, jaw: -0.12, headTip: 0.05 }, ease: 'line' },
  { at: 8, b: { turn: 0.2 } }, { at: 9, b: { turn: -0.2 } },
  { at: 13, rest: true },
], 7), 7, { on: { 7: () => wounds(a, 1) } });
const bitesDown: Move = (a) => does(a, stretch(a, [
  { at: 3, tall: 1.12, b: { tip: -0.08, headTip: 0.25, jaw: 0.6 }, ease: 'out' }, { at: 4 },
  { at: 6, tall: 0.94, b: { tip: 0.18, headTip: 0.4, jaw: 0.75 }, ease: 'in' },
  { at: 7, b: { jaw: -0.1 }, ease: 'line' },
  // And works it down.
  { at: 9, tall: 1.03, b: { tip: 0.05, headTip: -0.5 } }, { at: 10, b: { jaw: 0.2 } }, { at: 11, b: { jaw: -0.05 } },
  { at: 14, rest: true },
], 7), 7, { on: { 7: () => wounds(a, 1.1, 0.4) } });
const lash = (whip: boolean): Move => (a) => does(a, whip ? [
  { at: 3, b: { tip: -0.35, headTip: -0.3, turn: 0.4, jaw: 0.6 }, ease: 'out' },
  { at: 5, b: { tip: 0.5, headTip: 0, turn: 0, jaw: 0.85 }, ease: 'in' },
  { at: 6, b: { jaw: 0.2 } },
  { at: 8, b: { tip: -0.4, headTip: -0.3, turn: -0.2 }, ease: 'line' },
  { at: 12, rest: true },
] : [
  { at: 3, tall: 0.94, b: { tip: 0.1, headTip: 0.2, jaw: 0.2 } },
  { at: 5, tall: 1.05, b: { tip: 0.45, headTip: -0.2, jaw: 0.9 }, ease: 'line' },
  // Leans back with all its weight.
  { at: 6, b: { jaw: 0.4 } }, { at: 9, tall: 0.95, b: { tip: -0.35, headTip: 0.1 } }, { at: 13, rest: true },
], 6, { on: { 6: () => wounds(a, 0.5, 0.2) } });

// The volcano.

const blowsUp = (keys: Key[], hot: (f: number) => number): Move => async (a) => {
  const { view, u, tiles } = a;
  const { x, z } = u.body.position;
  await act(view, u, keys, { keep: true, each: (f) => {
    u.body.scale.setScalar(1 + Math.min(0.42, hot(f) * 0.38));
    u.material.emissive.setRGB(hot(f), hot(f) * 0.28, hot(f) * 0.06);
    if (f > 1) view.effects.spray('spark', Math.round(1 + hot(f) * 4), x, 0.4, z, 0, 1.6, 0, 1.3, 0.4);
  } });
  u.body.scale.setScalar(1);
  u.material.emissive.setScalar(0);
  void view.shake(0.9);
  // Nothing is left of it, and no hit says so.
  view.remove(u.id);
  await view.bang(tiles[0]!.x, tiles[0]!.y);
  await a.land();
};
const swells = blowsUp([
  { at: 2, tall: 0.9, b: { at: [0, -0.06, 0], splay: 0.1 } }, { at: 4, tall: 1.05, b: { at: [0, 0.03, 0], splay: 0.15 } }, { at: 5, tall: 0.95, b: { roll: 0.1 } }, { at: 6, tall: 1.06, b: { at: [0, 0.05, 0], roll: -0.1, splay: 0.25 } }, { at: 7, tall: 0.97, b: { roll: 0.08 } }, { at: 8, tall: 1.08, b: { roll: 0 }, ease: 'in' },
], (f) => (f / 8) ** 2);
const goesQuiet = blowsUp([
  { at: 3, tall: 0.75, b: { at: [0, -0.16, 0], splay: 0.35, tip: 0.05 } },
  // Dark, and nothing moves. Then it is too late.
  { at: 7, tall: 0.7 }, { at: 8, tall: 1.05, b: { at: [0, 0.08, 0], splay: 0.3 }, ease: 'line' },
], (f) => (f < 4 ? 0.35 - f * 0.09 : f < 8 ? 0 : 1.2));
/** Fire out of the hose, along every tile it reaches. `sweep` says how far to the side it points. */
const hose = (keys: Key[], from: number, to: number): Move => async (a) => {
  const { view, u, tiles } = a;
  const mid = tiles.reduce((s, t) => ({ x: s.x + t.x / tiles.length, y: s.y + t.y / tiles.length }), { x: 0, y: 0 });
  faceTo(u, mid);
  let landing: Promise<unknown> | undefined;
  await act(view, u, keys, { each: (f) => {
    if (f < from || f > to) return;
    const fresh = (f - from) % 2 === 0;
    const p = tipOf(u, 'L');
    const root = tipOf(u, 'L', 0.2);
    const w = p.clone().sub(root).setY(0).normalize();
    view.effects.spray('spark', 9, p.x, p.y, p.z, w.x * 5.5, 0.5, w.z * 5.5, 1.1, 0.4);
    view.effects.puff(p.x + w.x * 0.25, p.y, p.z + w.z * 0.25, 0.3, 0.35, 1);
    // Whatever is nearest to where it points.
    const way = (t: Vec) => { const [x, z] = [t.x + 0.5 - p.x, t.y + 0.5 - p.z]; const l = Math.hypot(x, z) || 1; return (x * w.x + z * w.z) / l; };
    if (fresh) for (const t of [...tiles].sort((q, r) => way(r) - way(q)).slice(0, Math.ceil(tiles.length / 2))) view.effects.lick(t.x, t.y);
    if (f === from + 2) landing = a.land();
  } });
  await landing;
};
const NOZZLE = (z: number, wx: number, wz: number, y = 0.94): NonNullable<Key['L']> => ({ p: [0.3, y, z], way: [wx, 0, wz], free: true });
const sideToSide = hose([
  { at: 2, hip: [-0.02, -0.12, 0], turn: -0.2, twist: -0.4, lean: 0.12, footL: [0.14, 0, -0.04], footR: [-0.14, 0, 0.04], L: NOZZLE(-0.28, 0.85, -0.4), ease: 'out' },
  { at: 3 },
  { at: 7, turn: 0.2, twist: 0.5, L: NOZZLE(-0.16, 0.85, 0.4) }, { at: 10, turn: 0, twist: -0.1, L: NOZZLE(-0.24, 1, -0.1) },
  { at: 13, rest: true },
], 3, 10);
const leansIn = hose([
  { at: 2, hip: [-0.06, -0.06, 0], lean: -0.14, L: NOZZLE(-0.24, 1, 0), ease: 'out' },
  // The pressure pushes back.
  { at: 4, hip: [0.08, -0.2, 0], lean: 0.34, turn: -0.1, footL: [0.26, 0, -0.04], footR: [-0.22, 0, 0.04, 0.3], L: { p: [0.44, 0.92, -0.22], way: [1, -0.08, 0.02], free: true }, ease: 'in' },
  { at: 5, go: -0.02, lean: 0.3 }, { at: 6, go: 0.01, lean: 0.35 }, { at: 7, go: -0.03, lean: 0.29 }, { at: 8, go: 0, lean: 0.35 }, { at: 9, go: -0.02 },
  { at: 13, go: 0, rest: true },
], 4, 9);

const pistonUp: Key = { at: 3, hip: [-0.04, -0.02, 0], lean: -0.22, nod: -0.1, footL: [0.08, 0, -0.05], footR: [-0.06, 0, 0.05], R: { p: [0.06, 1.55, 0.5], way: [0, 1, 0], free: true }, L: { p: [0.06, 1.55, -0.5], way: [0, 1, 0], free: true }, elbowR: [-0.3, 0, 1], elbowL: [-0.3, 0, -1], ease: 'out' };
const DOWN = (s: number, y = 0.24): NonNullable<Key['R']> => ({ p: [0.55, y, 0.42 * s], way: [0.2, -1, 0], free: true });
const ring = (keys: Key[], blows: number[]) => {
  const hit: Move = (a) => does(a, keys, blows.at(-1)!, { on: Object.fromEntries(blows.map((f, i) => [f, () => { void a.view.shake(i === blows.length - 1 ? 1.3 : 0.7); if (i === blows.length - 1) { dustOn(a, 0.35); wounds(a, 1.3, 0.6); } else dustAt(a, 0.4, 0.5); }])) });
  const ready = waits([{ at: 2, lean: 0.2, hip: [0, -0.08, 0] }, { ...pistonUp, at: 6, ease: 'soft' }, { at: 7 }]);
  return { 'windup inner': ready, inner: hit, 'windup outer': ready, outer: hit };
};
const bothHammers = ring([
  pistonUp, { at: 4, lean: -0.3, up: 0 }, { at: 5, up: 0.16, lean: -0.1 },
  { at: 6, up: 0, hip: [0.02, -0.2, 0], lean: 0.5, nod: -0.3, R: DOWN(1), L: DOWN(-1), ease: 'in' }, { at: 7, hip: [0.02, -0.25, 0] },
  // They bounce.
  { at: 8, R: DOWN(1, 0.34), L: DOWN(-1, 0.34) }, { at: 9, R: DOWN(1), L: DOWN(-1), ease: 'in' }, { at: 13, rest: true },
], [6]);
const drumming = ring([
  pistonUp,
  { at: 5, hip: [0.02, -0.14, 0], twist: -0.3, lean: 0.4, R: DOWN(1), ease: 'in' },
  { at: 7, twist: 0.3, L: DOWN(-1), R: { p: [0.1, 1.4, 0.52], way: [0, 1, 0], free: true }, ease: 'in' },
  { at: 9, twist: 0, hip: [0.02, -0.02, 0], lean: -0.1, L: { p: [0.06, 1.55, -0.5], way: [0, 1, 0], free: true }, R: { p: [0.06, 1.55, 0.5], way: [0, 1, 0], free: true } },
  { at: 10, hip: [0.02, -0.24, 0], lean: 0.55, nod: -0.3, R: DOWN(1), L: DOWN(-1), ease: 'line' }, { at: 12 }, { at: 16, rest: true },
], [5, 7, 10]);

// Neon.

const bottleOver: Move = (a) => throws(a, 'bottle', 0.8, overarm(), 5);
const bottleUnder: Move = (a) => throws(a, 'bottle', 1.3, underarm, 5);
/** Three shots, and it is pushed back by each. */
const stream: Move = (a) => droneFires(a, [
  { at: 2, up: 0.06, b: { tip: -0.1, headTip: 0.05 } }, { at: 3, up: 0, b: { tip: 0.16, headTip: -0.02 } },
  { at: 4, go: -0.05, b: { tip: 0.02, headTip: -0.18 }, ease: 'line' }, { at: 5, go: -0.04, b: { tip: 0.14, headTip: 0 } },
  { at: 6, go: -0.1, b: { tip: 0, headTip: -0.18 }, ease: 'line' }, { at: 7, go: -0.08, b: { tip: 0.14, headTip: 0 } },
  { at: 8, go: -0.16, b: { tip: -0.04, headTip: -0.22 }, ease: 'line' }, { at: 12, rest: true },
], [4, 6, 8]);
const banks: Move = (a) => droneFires(a, [
  // Sideways out of the line, and shoots on the way back.
  { at: 3, aside: 0.32, up: 0.1, b: { roll: 0.5, turn: -0.2 }, ease: 'out' },
  { at: 5, aside: 0.1, up: -0.12, b: { roll: -0.35, turn: -0.06, tip: 0.1 }, ease: 'in' },
  { at: 6, aside: 0, up: -0.12, b: { headTip: -0.15, turn: 0 } }, { at: 7, aside: -0.1, up: -0.06, b: { headTip: 0, roll: -0.4 } }, { at: 11, rest: true },
], [6]);
async function droneFires(a: Act, keys: Key[], at: number[]): Promise<void> {
  const { view, u, to, target, land } = a;
  faceTo(u, to);
  let last: Promise<unknown> | undefined;
  await act(view, u, keys, { on: Object.fromEntries(at.map((f, i) => [f, () => {
    const spot = bodyOf(target, to);
    const end = i === at.length - 1;
    if (!end) spot.add({ x: (i - 0.5) * 0.3, y: 0.25 - i * 0.4, z: 0.25 } as Vector3);
    const shot = shoot(view, u, 'R', spot, { size: 0.8, smoke: 0.3, thick: 0.35, long: 0.8 });
    if (end) last = shot.then(() => { wounds(a, 0.8); return land(); });
  }])) });
  await last;
}
/** By the collar, and away. */
const overTheRope: Move = (a) => does(a, stretch(a, [
  { at: 2, go: 0.1, hip: [0.04, -0.1, 0], lean: 0.25, footL: [0.2, 0, 0], R: { p: [0.42, 1.02, 0.14], free: true }, L: { p: [0.42, 0.98, -0.14], free: true }, ease: 'out' },
  // Swings them back first.
  { at: 5, go: 0, hip: [-0.06, -0.14, 0], turn: 0.4, twist: 0.45, lean: 0.05, footR: [-0.1, 0, 0.04], R: { p: [0.3, 1.05, 0.38], free: true }, L: { p: [0.4, 1.0, 0.12], free: true } },
  { at: 7, go: 0.1, hip: [0.08, -0.08, 0], turn: -0.2, twist: -0.4, lean: 0.24, footL: [0.26, 0, 0], footR: [0, 0, 0.04, 0.5], R: { p: [0.55, 1.2, 0.05], free: true }, L: { p: [0.42, 1.2, -0.3], free: true }, ease: 'in' },
  { at: 9 }, { at: 13, rest: true },
], 2), 7, { on: { 2: () => wounds(a, 0.2), 7: () => { void a.view.shake(0.6); dustAt(a, 0.2); } } });
const showsYouOut: Move = (a) => does(a, stretch(a, [
  { at: 3, hip: [-0.1, -0.12, 0], lean: -0.05, footL: [0.12, 0, 0], footR: [-0.12, 0, 0], R: { p: [0.14, 1.08, 0.24], free: true }, L: { p: [0.14, 1.04, -0.24], free: true }, ease: 'out' }, { at: 4 },
  // Both palms.
  { at: 5, go: 0.16, hip: [0.12, -0.12, 0], lean: 0.32, footL: [0.34, 0, 0], footR: [-0.04, 0, 0, 0.5], R: { p: [0.62, 1.12, 0.14], free: true }, L: { p: [0.62, 1.1, -0.14], free: true }, ease: 'line' },
  { at: 7 }, { at: 11, rest: true },
], 5), 5, { on: { 5: () => { void a.view.shake(0.6); wounds(a, 0.3); } } });
const bigClaw: Move = (a) => does(a, stretch(a, [
  { at: 3, go: 0.02, b: { at: [-0.06, 0.03, 0], tip: -0.22, armR: [-0.2, 1.1], armL: [0.1, 0], turn: 0.15 }, ease: 'out' }, { at: 4, b: { armR: [-0.2, 1.2] } },
  { at: 5, go: 0.14, b: { at: [0.06, -0.06, 0], tip: 0.1, turn: -0.15, armR: [0.35, -0.1] }, ease: 'line' },
  { at: 7, go: 0.15 }, { at: 11, rest: true },
], 5), 5, { on: { 5: () => { wounds(a, 1, 0.1); void a.view.shake(0.3); } } });
const clap: Move = (a) => does(a, stretch(a, [
  { at: 2, go: 0.1, b: { at: [0, -0.06, 0], armR: [-0.75, 0.3], armL: [-0.75, 0.3], footR: [0.1, 0, 0], footL: [0.1, 0, 0] }, ease: 'out' }, { at: 3, b: { armR: [-0.85, 0.3], armL: [-0.85, 0.3] } },
  { at: 4, go: 0.2, b: { at: [0.02, -0.02, 0], tip: -0.1, armR: [0.3, 0.12], armL: [0.3, 0.12], footR: [0.2, 0, 0], footL: [0.2, 0, 0] }, ease: 'line' },
  // Holds on, and pulls.
  { at: 6, go: 0.14, b: { roll: 0.15, turn: 0.15 } }, { at: 7, go: 0.1, b: { roll: -0.15, turn: -0.15 } },
  { at: 10, rest: true },
], 4), 4, { on: { 4: () => wounds(a, 0.9, 0.1), 6: () => wounds(a, 0.4, 0.1, 1) } });

export const foes = {
  pounce, legBite, bothFists, oneFist, shoulderDown, onAllFours, heave, retch,
  duel: (s: Side) => pistol(s, DUEL, 9), snap: (s: Side) => pistol(s, SNAP, 4), braced, fromTheKnee, barge, kick, backhand, homeRun, kneecaps, bigClaw, clap,
  breach, clawsFirst, diggingClaws, pickaxeOver, pickaxeSide, dynamiteOver, dynamiteUnder, fistsDown, feetFirst,
  reachesIn, rakes, lanceCharge, lanceDown, greatSweep, greatDrop,
  bowl: bowl(false), wheelspin: bowl(true), stingUnder, swoop, snapUp, bitesDown, whip: lash(true), haul: lash(false),
  swells, goesQuiet, sideToSide, leansIn, bothHammers, drumming, bottleOver, bottleUnder, stream, banks, overTheRope, showsYouOut,
};
export { CROUCHED, DOWN, droneFires, OVERHEAD, spits };
