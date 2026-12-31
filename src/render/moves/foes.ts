/** The enemies' attacks, everyone but troopers and bosses. */
import { BoxGeometry, type BufferGeometry, CircleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import type { Vec } from '../../engine/types';
import type { Pose4, Side } from '../rig';
import { act, faceTo, facing, farTo, flash, handOf, type Key, letGo, mirror, mouthOf, neckOf, thrown, tipOf } from './act';
import { along, rollWay } from '../stunts';
import { hurledLeft } from './shared';
import { CURLED } from '../rig';
import { bodyOf, gash, shoot, wayTo } from './hits';
import type { UnitView } from '../view';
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
  { at: 5, go: 0.02, up: 0.26, b: { at: [0, 0, 0], tip: -0.42, headTip: -0.15, tail: [-0.3, 0], splay: 0.2, footR: [0.08, 0, 0], footL: [0.08, 0, 0] }, ease: 'line' },
  // On your chest, and it bites.
  { at: 6, go: 0.06, up: 0.27, b: { tip: -0.24, headTip: 0.2, armR: [0.75, 0], armL: [0.75, 0], footR: [0.2, 0, 0], footL: [0.2, 0, 0] }, ease: 'line' },
  { at: 7, b: { headTurn: 0.3 } }, { at: 8, b: { headTurn: -0.3 } },
  { at: 10, go: 0, up: 0, b: { at: [0, -0.1, 0], tip: 0, headTip: 0, headTurn: 0, armR: [0, 0], armL: [0, 0], tail: [0, 0], splay: 0, footR: [0, 0, 0], footL: [0, 0, 0] }, ease: 'in' },
  { at: 12, rest: true },
], 6), 6, { on: { 6: () => wounds(a, 1), 8: () => wounds(a, 0.5), 10: () => dustAt(a, 0.12) } });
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
// Pirates.

const pistol = (side: Side, keys: Key[], at: number): Move => async (a) => {
  const { view, u, to, target, land } = a;
  faceTo(u, to);
  let shot: Promise<unknown> | undefined;
  await act(view, u, side === 'R' ? keys : keys.map(mirror), { on: { [at]: () => (shot = shoot(view, u, side, bodyOf(target, to), { size: 1.15, smoke: 1.6, brass: false, thick: 0.6 }).then(() => { wounds(a, 1); return land(); })) } });
  await shot;
};
const DUEL: Key[] = [
  // By the book: side on, the free hand behind the back, muzzle at the ceiling. Then the whole arm comes down in one line.
  { at: 1.5, hip: [-0.01, -0.01, 0], turn: -0.3, twist: -0.2, R: { p: [0.48, 1.06, 0.2], way: [0.7, 0.7, 0], edge: [-0.7, 0.7, 0], free: true } },
  { at: 3, hip: [-0.02, -0.01, 0], turn: -0.75, twist: -0.45, look: 0.95, footR: [0.14, 0, -0.08], footL: [-0.12, 0, 0.06], R: { p: [0.36, 1.32, 0.12], way: [0.08, 1, 0], edge: [-1, 0.08, 0], free: true }, L: { p: [-0.2, 0.86, -0.1], way: [-0.3, -1, 0.3], free: true }, elbowR: [0.1, -1, 0.1], elbowL: [-0.6, 0, -1], ease: 'soft' },
  { at: 5 },
  { at: 8, R: { p: [0.72, 1.17, 0.06], way: [1, 0, 0], edge: [0, 1, 0], free: true }, elbowR: [0, -1, 0.2], ease: 'soft' },
  { at: 11, R: { p: [0.72, 1.165, 0.06], way: [1, 0, 0], edge: [0, 1, 0], free: true } },
  // Only the arm goes up. The rest of him does not move.
  { at: 12, lean: -0.05, R: { p: [0.62, 1.38, 0.08], way: [0.86, 0.5, 0], edge: [-0.5, 0.86, 0], free: true }, ease: 'line' },
  { at: 14, lean: 0, R: { p: [0.7, 1.24, 0.07], way: [0.99, 0.12, 0], edge: [0, 1, 0], free: true } },
  { at: 16 },
  { at: 20, rest: true },
];
const SNAP: Key[] = [
  // Crouched, elbow tucked back so that the forearm runs straight on into the gun, and it nearly takes the arm off.
  { at: 2, hip: [0, -0.16, 0], lean: 0.18, turn: 0.1, footL: [0.2, 0, -0.03], footR: [-0.14, 0, 0.04], R: { p: [0.3, 0.79, 0.25], way: [1, 0.05, 0], edge: [0, 1, 0], free: true }, elbowR: [-1, -0.7, 0.15], ease: 'out' },
  { at: 4 },
  { at: 5, hip: [-0.07, -0.14, 0], lean: 0.02, twist: 0.3, R: { p: [0.2, 0.95, 0.32], way: [0.86, 0.5, 0.08], edge: [-0.5, 0.86, 0], free: true }, ease: 'line' },
  { at: 7, lean: 0.08, twist: 0.15, R: { p: [0.26, 0.86, 0.28], way: [0.97, 0.22, 0.04], edge: [0, 1, 0], free: true } },
  { at: 11, rest: true },
];
/** The barrel points the way the ball sets off, so how high it goes and how the barrel is tilted belong together. */
const arc = (a: Act) => {
  const far = Math.max(1, farTo(a.u, a.to));
  const high = 0.35 + far * 0.2;
  return { high, tilt: Math.min(1, Math.atan2(Math.PI * high - 0.7, far)) };
};
const aimedUp = (a: Act): Key => {
  const { tilt } = arc(a);
  return { at: 3, hip: [-0.02, -0.14, 0], lean: -0.04, footL: [0.2, 0, -0.06], footR: [-0.2, 0, 0.06], nod: 0.1, R: { p: [0.18, 0.88 + tilt * 0.05, 0.3], way: [Math.cos(tilt), Math.sin(tilt), 0], edge: [-Math.sin(tilt), Math.cos(tilt), 0], free: true } };
};
const pushedBack = (a: Act, back: number): NonNullable<Key['R']> => {
  const { tilt } = arc(a);
  return { p: [0.18 - Math.cos(tilt) * back, 0.88 + tilt * 0.05 - Math.sin(tilt) * back * 0.6, 0.3], way: [Math.cos(tilt + back), Math.sin(tilt + back), 0], edge: [-Math.sin(tilt + back), Math.cos(tilt + back), 0], free: true };
};
const braced = {
  'windup cannonball': (async (a) => {
    faceTo(a.u, a.to);
    await act(a.view, a.u, [{ at: 2, hip: [-0.04, 0.02, 0], lean: -0.1 }, { ...aimedUp(a), at: 5 }, { at: 6 }], { keep: true });
  }) as Move,
  cannonball: (async (a) => {
    const { view, u, to } = a;
    faceTo(u, to);
    let gone: Promise<void> | undefined;
    const fires = async () => {
      if (farTo(u, to) > 0.2) {
        const from = tipOf(u, 'R', 0.96);
        const way = from.clone().sub(tipOf(u, 'R', 0.5)).normalize();
        flash(view, from, way, 2);
        view.effects.puff(from.x + way.x * 0.2, from.y + way.y * 0.2, from.z + way.z * 0.2, 0.45, 1.6, 0.8);
        view.effects.spray('spark', 22, from.x, from.y, from.z, way.x * 6, way.y * 6, way.z * 6, 1.6, 0.35);
        await view.lob(u, to, 'cannonball', arc(a).high, from);
      }
      view.noise?.('ball');
      void view.shake(0.8);
      await view.bang(to.x, to.y);
      await a.land();
    };
    await act(view, u, [
      aimedUp(a), { at: 4 },
      { at: 5, go: -0.16, hip: [-0.1, -0.08, 0], lean: -0.26, nod: -0.2, footL: [0.06, 0.05, -0.06], R: pushedBack(a, 0.14), ease: 'line' },
      { at: 7, go: -0.22, hip: [-0.04, -0.14, 0], lean: 0.02, nod: 0.1, footL: [0, 0, -0.06], footR: [-0.34, 0, 0.06], R: pushedBack(a, 0.04) },
      { at: 9 },
      { at: 13, rest: true },
    ], { on: { 4: () => { void view.shake(0.4); dustAt(a, 0.4, -0.3); gone = fires(); } } });
    await gone;
  }) as Move,
};

// Sending somebody flying, whoever does it.

/** For those with a pair of hands. */
const barge: Move = (a) => does(a, stretch(a, [
  { at: 2, hip: [-0.08, -0.16, 0], turn: 0.3, twist: 0.35, lean: 0.12, footL: [0.12, 0, 0], footR: [-0.14, 0, 0], ease: 'out' },
  { at: 3 },
  { at: 5, go: 0.02, hip: [0.1, -0.14, 0], turn: 0.6, twist: 0.35, lean: 0.24, side: -0.25, footL: [0.24, 0, 0], footR: [-0.1, 0, 0, 0.5], ease: 'in' },
  { at: 6, go: 0.1, hip: [0.12, -0.1, 0], turn: 0.4, twist: 0.1, lean: 0.25 },
  { at: 10, rest: true },
], 5), 5, { on: { 5: () => { void a.view.shake(0.6); wounds(a, 0.5); dustAt(a, 0.25); } } });
const homeRun: Move = (a) => does(a, stretch(a, [
  // Steps up to it side on, both hands on the bat and the bat behind his ear, and waggles it.
  { at: 3, hip: [-0.05, -0.1, 0], turn: -0.95, twist: -0.25, look: 0.9, lean: 0.06, footL: [0.1, 0, 0.1], footR: [-0.12, 0, -0.1], L: { p: [-0.1, 1.2, -0.14], way: [-0.45, 0.88, -0.1], free: true }, both: 1, on: [-0.1, 0, 0], elbowL: [0.3, -0.4, -1], elbowR: [0.2, -0.7, 0.5], ease: 'out' },
  { at: 4, L: { p: [-0.1, 1.2, -0.14], way: [-0.2, 0.96, -0.18], free: true } }, { at: 5, L: { p: [-0.1, 1.2, -0.14], way: [-0.55, 0.82, 0], free: true } }, { at: 6, L: { p: [-0.1, 1.2, -0.14], way: [-0.3, 0.94, -0.14], free: true } },
  // The front leg comes up, and he loads everything onto the other.
  { at: 8, hip: [-0.1, -0.1, 0], turn: -1.05, twist: -0.4, footL: [0.12, 0.24, 0.05, 0.3], L: { p: [-0.18, 1.22, -0.16], way: [-0.6, 0.78, 0.05], free: true }, ease: 'soft' },
  { at: 9, go: 0.08, hip: [0, -0.13, 0], turn: -0.5, twist: -0.4, look: 0.6, footL: [0.32, 0, 0.02], L: { p: [0.02, 1.08, -0.34], way: [-0.1, 0.35, -0.95], free: true }, ease: 'in' },
  { at: 10, go: 0.1, hip: [0.03, -0.14, 0], turn: 0.1, twist: 0.1, look: 0, lean: 0.1, footR: [-0.1, 0, 0, 0.5], L: { p: [0.42, 1.0, -0.02], way: [1, 0.02, 0.05], free: true }, ease: 'line' },
  { at: 11, turn: 0.5, twist: 0.4, look: -0.5, L: { p: [0.26, 1.12, 0.22], way: [0.1, 0.3, 0.95], free: true }, ease: 'line' },
  { at: 12, turn: 0.65, twist: 0.6, L: { p: [0.12, 1.24, 0.2], way: [-0.75, 0.55, 0.35], free: true }, both: 1, ease: 'out' },
  { at: 14 },
  // Then he watches it go, with a hand over his eyes against the sun.
  { at: 17, go: 0.1, hip: [0, -0.01, 0], turn: 0.2, twist: 0, lean: -0.08, look: 0, nod: -0.12, footR: [-0.02, 0, 0], footL: [0.18, 0, 0], both: 0, L: { p: [0.16, 0.72, -0.36], way: [0.35, -0.9, -0.1], free: true }, R: { p: [0.2, 1.4, 0.08], way: [0.1, 0.2, -1], free: true }, elbowR: [0.2, 0.1, 1], elbowL: [-0.3, 0, -1], ease: 'out' },
  { at: 20, look: 0.22 }, { at: 24, look: -0.18 }, { at: 26, look: 0 },
  { at: 30, rest: true },
], 10), 10, { trail: [{ side: 'L', from: 8, to: 11, root: 0.5 }], on: { 10: () => { void a.view.shake(0.8); wounds(a, 1, 0.4, 1); } } });
// The mine.

/** What is left of a floor that something comes up through: broken tiles that lift and tip outwards round a dark hole. */
class Hole {
  readonly all = new Group();
  private readonly dark = new Mesh(new CircleGeometry(0.4, 22).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0x050403 }));
  private readonly bits: Mesh[];
  constructor() {
    const stone = new MeshStandardMaterial({ color: 0x8299ad, roughness: 0.6 });
    this.bits = Array.from({ length: 9 }, (_, i) => new Mesh(new BoxGeometry(0.2 + (i % 3) * 0.05, 0.07, 0.24 - (i % 2) * 0.06), stone));
    this.bits.forEach((b) => (b.castShadow = true));
    this.all.add(this.dark, ...this.bits);
  }
  /** `k` is how far it is open. */
  open(x: number, z: number, k: number): void {
    this.all.visible = k > 0;
    this.all.position.set(x, 0, z);
    this.dark.position.y = 0.014;
    this.dark.scale.setScalar(Math.max(0.001, k));
    this.bits.forEach((b, i) => {
      const a = (i / this.bits.length) * Math.PI * 2 + (i % 2) * 0.2;
      const out = 0.24 + 0.2 * k + (i % 3) * 0.03;
      b.position.set(Math.cos(a) * out, 0.05 * k + 0.03 * (i % 3) * k - 0.03 * (1 - k), Math.sin(a) * out);
      b.rotation.set(0, -a, k * (0.45 + (i % 3) * 0.16));
    });
  }
}
const holes = new WeakMap<Act['view'], Hole>();
const holeOf = (view: Act['view']): Hole => {
  let h = holes.get(view);
  if (!h) {
    holes.set(view, (h = new Hole()));
    view.stageProp(h.all);
  }
  return h;
};
const comesUp: Move = async (a) => {
  const { view, u, path } = a;
  const dest = path[0]!;
  view.place(u, dest.x, dest.y);
  const { x, z } = u.body.position;
  const hole = holeOf(view);
  const dirt = (much: number, high: number) => () => { view.effects.spray('dirt', much, x, 0.08, z, 0, high, 0, 1.3, 0.8); view.effects.spray('chip', Math.round(much / 3), x, 0.08, z, 0, high * 0.8, 0, 1.4, 0.7); };
  // Something is digging down there: the tiles jump, crack, and lift.
  await view.tween(620, (t) => {
    const f = Math.floor(t * 7.5);
    if (f !== hole.all.userData.f) {
      hole.all.userData.f = f;
      hole.open(x, z, [0, 0.12, 0.08, 0.2, 0.16, 0.3, 0.26, 0.36][f] ?? 0.36);
      if (f % 2) { dirt(7, 1.8)(); void view.shake(0.15 + f * 0.04); }
    }
  });
  let landing: Promise<unknown> | undefined;
  view.stance(u.id, 'surface');
  await act(view, u, [
    // One claw through the floor, and then the other.
    { at: 0, up: -1.02, fall: [-0.9, 0, 0], b: { armR: [-0.1, 1.2], armL: [-0.1, 0.5], headTip: 0.4 } },
    { at: 1, up: -0.74, b: { armR: [-0.1, 1.35], armL: [-0.1, 0.5] }, ease: 'line' },
    { at: 3, up: -0.7, b: { armR: [-0.5, 0.5], armL: [-0.1, 0.8] }, ease: 'in' },
    { at: 4, up: -0.6, b: { armL: [-0.1, 1.35] }, ease: 'line' },
    { at: 6, up: -0.55, b: { armL: [-0.5, 0.5] }, ease: 'in' },
    // Gets a grip on the edge, and heaves. It does not work the first time.
    { at: 8, up: -0.36, fall: [-0.8, 0, 0], b: { armR: [-0.4, 0.05], armL: [-0.4, 0.05], headTip: 0.1 } },
    { at: 9, up: -0.44 },
    { at: 11, up: 0.06, fall: [-0.6, 0, 0], b: { headTip: -0.4, armR: [-0.4, -0.4], armL: [-0.4, -0.4], jaw: 0.5 }, ease: 'in' },
    { at: 12, up: 0.2, fall: [-0.35, 0, 0], b: { armR: [-0.3, 0.6], armL: [-0.3, 0.6] }, ease: 'line' },
    { at: 14, up: 0, fall: [0, 0, 0], b: { at: [0.02, -0.09, 0], headTip: 0.2, armR: [0, 0], armL: [0, 0] }, ease: 'in' },
    // The dirt comes off.
    { at: 16, b: { at: [0, -0.02, 0], roll: 0.2, headTurn: 0.3 } }, { at: 17, b: { roll: -0.2, headTurn: -0.3 } }, { at: 18, b: { roll: 0.15, headTurn: 0.2 } }, { at: 19, b: { roll: -0.08, headTurn: 0 } },
    { at: 22, rest: true },
  ], {
    each: (f) => hole.open(x, z, f < 1 ? 0.6 : f < 4 ? 0.7 : f < 11 ? 0.85 : f < 16 ? 1 : Math.max(0, 1 - (f - 15) / 6)),
    on: {
      0: () => { dirt(16, 3.4)(); void view.shake(0.4); }, 3: dirt(8, 1.2), 4: () => { dirt(14, 3)(); void view.shake(0.35); }, 6: dirt(8, 1.2), 9: dirt(8, 1.6),
      11: () => { dirt(26, 4.2)(); dustOn(a, 0.16); void view.shake(0.8); wounds(a, 1.2, 0.6); landing = a.land(); },
      14: () => { dustAt(a, 0.4); void view.shake(0.3); }, 16: () => view.effects.spray('dirt', 12, x, 0.4, z, 0, 1, 0, 2, 0.5),
    },
  });
  hole.open(x, z, 0);
  await landing;
};
/** It is right under you: the ground trembles over it, harder and harder, and nothing comes up yet. */
const clawsFirst = {
  'windup burst': (async ({ view, u }) => {
    const { x, z } = u.body.position;
    let last = -1;
    await view.tween(1100, (t) => {
      const f = Math.floor(t * 9.99);
      if (f === last) return;
      last = f;
      u.body.position.set(x + (f % 2 ? 1 : -1) * 0.006 * f, 0, z);
      if (f % 2 === 0) return;
      view.effects.spray('dirt', 5 + f * 2, x, 0.12, z, 0, 0.9 + f * 0.12, 0, 1.0, 0.7);
      view.effects.puff(x, 0.1, z, 0.35, 0.5, 0);
      void view.shake(0.06 + f * 0.03);
    });
    u.body.position.set(x, 0, z);
  }) as Move,
  burst: comesUp,
};
/** Three rakes with each claw, one over the other, so fast that it leans on you. */
const diggingClaws: Move = (a) => {
  const up: [number, number] = [-0.25, 0.95];
  const down: [number, number] = [0.35, -0.35];
  const rake = (i: number): Key => ({ at: 4 + i * 2, go: 0.1 + i * 0.02, b: { at: [0.02 + i * 0.012, 0.03, 0], tip: -0.2 + i * 0.02, armR: i % 2 ? up : down, armL: i % 2 ? down : up, turn: i % 2 ? 0.2 : -0.2, headTurn: i % 2 ? -0.15 : 0.15, roll: i % 2 ? -0.08 : 0.08 }, ease: 'line' });
  return does(a, stretch(a, [
    { at: 2, go: 0.06, b: { at: [-0.05, 0.07, 0], tip: -0.36, headTip: 0.15, armR: up, armL: [-0.2, 0.6] }, ease: 'out' },
    { at: 3 },
    ...Array.from({ length: 6 }, (_, i) => rake(i)),
    { at: 16, go: 0.04, b: { at: [0, -0.05, 0], tip: 0.02, armR: [0, 0], armL: [0, 0], turn: 0, roll: 0, headTurn: 0, headTip: 0 }, ease: 'in' },
    { at: 19, rest: true },
  ], 4), 14, { on: {
    ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [4 + i * 2, () => { wounds(a, 0.35, 0.3, i % 2 ? 1 : -1); if (i < 5) void a.sting?.(); }])),
    16: () => dustAt(a, 0.15),
  } });
};

type What = Parameters<Act['view']['lob']>[2];
/** Throws what is in a hand, which lets go on frame `at`. It is that very thing that flies, and it is gone from the hand. */
async function throws(a: Act, what: What, high: number, keys: Key[], at: number, side: Side = 'L', then?: () => Promise<unknown>, each?: (f: number) => void): Promise<void> {
  const { view, u, to, land } = a;
  faceTo(u, to);
  let gone: Promise<unknown> | undefined;
  const none: [number, number] = side === 'L' ? [0, 1] : [1, 0];
  await act(view, u, keys.map((k) => (k.at >= at && !k.empty && !k.rest ? { ...k, empty: none } : k)), { ...(each && { each }), on: { [at - 1]: () => {
    // Lets go between this pose and the next.
    const own = thrown(u, side);
    const from = handOf(u, side);
    gone = view.wait(70).then(() => view.lob(u, to, what, high, from, own)).then(async () => { await then?.(); if (what !== 'dynamite') wounds(a, 0.9); return land(); });
  } } });
  await gone;
}
/** Takes another one from the belt. */
const refill = (at: number): Key[] => [
  { at, go: 0, lean: 0.12, turn: 0, twist: 0.1, hip: [0, -0.04, 0], footL: [0.04, 0, 0], footR: [0, 0, 0], L: { p: [-0.08, 0.76, -0.27], way: [0.2, -1, 0], free: true }, elbowL: [-1, 0.1, -0.5], ease: 'soft' },
  { at: at + 1, empty: [0, 0] }, { at: at + 5, rest: true },
];
const overarm = (high = 0): Key[] => [{ at: 1, hip: [0, -0.05, 0], lean: 0.08 }, ...hurledLeft(4, high)];
const underarm: Key[] = [
  { at: 3, hip: [-0.04, -0.14, 0], turn: -0.25, twist: -0.4, lean: 0.22, footL: [0.14, 0, 0], footR: [-0.1, 0, 0.03], L: { p: [-0.52, 0.7, -0.32], way: [-0.6, 0.6, -0.1], free: true }, elbowL: [-0.5, -0.6, -0.4], ease: 'out' },
  { at: 4, twist: -0.46 },
  { at: 5, go: 0.05, hip: [0.02, -0.12, 0], turn: -0.05, twist: -0.05, lean: 0.18, footL: [0.24, 0, 0], L: { p: [0.12, 0.62, -0.34], way: [0.3, 1, 0], free: true }, elbowL: [-1, 0, -0.3], ease: 'in' },
  { at: 6, go: 0.08, hip: [0.05, -0.05, 0], turn: 0.1, twist: 0.15, lean: 0.04, footR: [0, 0, 0.03, 0.3], L: { p: [0.46, 0.98, -0.28], way: [-0.3, 1, 0], free: true }, ease: 'line' },
  { at: 7, twist: 0.25, lean: -0.04, L: { p: [0.36, 1.32, -0.28], way: [-0.6, 0.8, 0], free: true }, ease: 'line' },
  { at: 9, L: { p: [0.28, 1.4, -0.3], way: [-0.6, 0.8, 0], free: true } },
];
/** His only one: he has to go and fetch it. */
const pickaxeOver: Move = (a) => throws(a, 'pickaxe', 0.8, [...overarm(), { at: 14, rest: true, empty: [0, 1] }], 6);
/** Its fuse, in whichever hand it is. */
const lit = (a: Act) => { const p = tipOf(a.u, 'L'); a.view.effects.spray('spark', 5, p.x, p.y, p.z, 0, 1, 0, 0.8, 0.3); };
const dynamiteUnder = {
  // Held up to look at it while he lights it, and then low behind him.
  'windup dynamite': (async (a) => {
    faceTo(a.u, a.to);
    await act(a.view, a.u, [
      { at: 2, nod: 0.3, lean: 0.1, L: { p: [0.32, 1.02, -0.06], way: [0.1, 1, 0], free: true }, R: { p: [0.3, 1.12, 0.1], free: true } }, { at: 5 }, { ...underarm[0]!, at: 9, nod: 0, R: { p: [0.25, 0.9, 0.3], free: true } }, { at: 10 },
    ], { keep: true, each: (f) => { if (f >= 3) lit(a); } });
  }) as Move,
  dynamite: ((a) => throws(a, 'dynamite', 1.6, [...underarm, ...refill(12)], 6, 'L', async () => { void a.view.shake(0.8); await a.view.bang(a.to.x, a.to.y, null, a.tiles); }, (f) => { if (f < 6) lit(a); })) as Move,
};

const CROUCHED: Key = { at: 2, hip: [-0.1, -0.26, 0], lean: 0.5, nod: -0.4, footL: [0.05, 0, -0.03], footR: [-0.05, 0, 0.03], R: { p: [0.42, 0.24, 0.4], way: [0.3, -1, 0], free: true }, L: { p: [0.42, 0.24, -0.4], way: [0.3, -1, 0], free: true }, ease: 'out' };
const leap = (keys: Key[], high: number, over: number) => ({
  'windup leap': waits([{ ...CROUCHED, at: 4, ease: 'soft' }, { at: 5, hip: [-0.12, -0.3, 0] }, { at: 6, hip: [-0.1, -0.26, 0] }]),
  leap: ((a) => goes(a, a.path[0]!, [
    CROUCHED, { at: 3, hip: [-0.12, -0.3, 0] },
    ...[1, 2, 3, 4, 5, 6].filter((i) => i < over).map((i): Key => ({ ...(i === 1 ? keys[0]! : i === over - 1 ? keys[1]! : { at: 0 }), at: 3 + i, up: high * Math.sin((i / over) * Math.PI), ease: 'line' })),
    { ...keys[2]!, at: 3 + over, up: 0, ease: 'in' }, { ...keys[3]!, at: 4 + over }, { at: 6 + over }, { at: 10 + over, rest: true },
  ], [3, 3 + over], 3 + over, { on: { 3: () => dustAt(a, 0.3), [3 + over]: () => { a.view.noise?.('leap'); dustOn(a, 0.4); void a.view.shake(1.3); wounds(a, 1.4, 0.6); } } })) as Move,
});
const fistsDown = leap([
  { at: 0, hip: [0.05, 0, 0], lean: 0.1, nod: 0, footL: [-0.25, 0, 0, 0.6], footR: [-0.3, 0, 0, 0.6], R: { p: [0.2, 1.7, 0.3], way: [0, 1, 0], free: true }, L: { p: [0.2, 1.7, -0.3], way: [0, 1, 0], free: true } },
  { at: 0, lean: -0.1, footL: [0.1, 0.05, 0], footR: [0.05, 0.05, 0] },
  { at: 0, hip: [0, -0.2, 0], lean: 0.6, nod: -0.4, footL: [0, 0, -0.04], footR: [-0.05, 0, 0.04], R: { p: [0.66, 0.24, 0.24], way: [0.3, -1, 0], free: true }, L: { p: [0.66, 0.24, -0.24], way: [0.3, -1, 0], free: true } },
  { at: 0, hip: [0, -0.26, 0], lean: 0.66 },
], 1.15, 6);
// The castle.

const reachesIn: Move = (a) => does(a, stretch(a, [
  // Draws itself up and far back, arms wide.
  { at: 3, go: -0.2, up: 0.16, tall: 1.12, b: { tip: -0.3, headTip: -0.4, armR: [-0.9, 1.15], armL: [-0.9, 1.15] }, ease: 'out' },
  { at: 5, go: -0.24, up: 0.2 },
  { at: 7, go: 0.38, up: 0.02, tall: 0.98, b: { tip: 0.2, headTip: -0.45, head: [-0.06, 0.02, 0], armR: [0.3, 0.05], armL: [0.3, 0.05], R: [0.1, 0, 0], L: [0.1, 0, 0] }, ease: 'in' },
  // In up to the elbows, and it feels about for something.
  { at: 8, go: 0.42, b: { at: [0.02, 0, 0], armR: [0.2, -0.2], armL: [0.35, 0.2], headTurn: 0.3 } },
  { at: 10, go: 0.44, b: { armR: [0.4, 0.2], armL: [0.15, -0.2], headTurn: -0.3 } },
  { at: 11, go: 0.42, b: { armR: [0.45, 0], armL: [0.45, 0], headTurn: 0 } },
  // And tears it out.
  { at: 13, go: -0.16, up: 0.3, tall: 1.14, b: { at: [0, 0, 0], tip: -0.5, headTip: -0.7, head: [0, 0, 0], R: [0, 0, 0], L: [0, 0, 0], armR: [0.3, 1.0], armL: [0.3, 1.0] }, ease: 'in' },
  { at: 15, go: -0.2, up: 0.32 },
  { at: 20, go: 0, up: 0, rest: true },
], 7), 13, { on: { 7: () => { const p = bodyOf(a.target, a.to, 0.7); a.view.effects.puff(p.x, p.y, p.z, 0.3, 0.8, 0); void a.sting?.(); }, 10: () => void a.sting?.(), 13: () => { wounds(a, 1.2, 0.6); void a.view.shake(0.4); } } });
const lanceCharge: Move = (a) => does(a, [
  { at: 2, hip: [-0.14, -0.14, 0], turn: -0.3, twist: -0.35, lean: 0.1, nod: 0.12, footL: [0.12, 0, 0], footR: [-0.2, 0, 0.03], L: { p: [-0.22, 0.98, -0.34], way: [1, 0.02, 0.1], free: true }, elbowL: [-1, 0, -0.3], ease: 'out' },
  { at: 3 },
  { at: 4, go: 0.12, hip: [0.04, -0.18, 0], turn: 0, twist: 0, lean: 0.24, footL: [0.4, 0, 0], ease: 'in' },
  { at: 5, go: 0.2, hip: [0.1, -0.2, 0], turn: 0.15, twist: 0.4, lean: 0.36, footR: [-0.1, 0, 0.03, 0.5], L: { p: [0.4, 1.0, -0.14], way: [1, 0, 0.03], free: true }, ease: 'line' },
  { at: 7, go: 0.22, lean: 0.4 },
  { at: 9, go: 0.08, hip: [-0.05, -0.12, 0], turn: -0.1, twist: -0.2, lean: 0.08, L: { p: [0.05, 0.98, -0.34], way: [1, 0.08, 0.05], free: true } },
  { at: 12, rest: true },
], 5, { on: { 5: () => { wounds(a, 1.1); void a.view.shake(0.3); }, 9: () => wounds({ ...a, u: a.u }, 0.6, 0.1) } });
/** The sword that is taller than you, in both hands. */
const SHOULDERED: Key = { at: 3, hip: [-0.04, -0.12, 0], turn: 0.35, twist: 0.5, lean: 0.08, footL: [0.12, 0, -0.06], footR: [-0.12, 0, 0.06], R: { p: [0.02, 1.0, 0.28], way: [-0.5, 0.75, 0.45], free: true }, both: 1, on: [-0.12, 0, 0], ease: 'out' };
const greatSweep = {
  'windup cleave': waits([{ at: 2, lean: 0.15, hip: [0, -0.06, 0] }, { ...SHOULDERED, at: 6, ease: 'soft' }, { at: 7 }]),
  cleave: ((a) => does(a, [
    SHOULDERED, { at: 4, twist: 0.6 },
    { at: 6, go: -0.24, hip: [0, -0.16, 0], turn: 0, twist: 0, lean: 0.22, footL: [0, 0, -0.06], footR: [-0.26, 0, 0.06], R: { p: [0.42, 0.95, 0.08], way: [0.95, 0.02, 0.2], free: true }, ease: 'in' },
    { at: 7, turn: -0.35, twist: -0.55, footR: [-0.26, 0, 0.06, 0.4], R: { p: [0.3, 0.92, -0.2], way: [0.3, 0, -0.95], free: true }, ease: 'line' },
    { at: 8, twist: -0.7 }, { at: 10 }, { at: 14, both: 0, rest: true },
  ], 6, { trail: [{ side: 'R', from: 4, to: 7, root: 0.4 }], on: { 6: () => { void a.view.shake(0.8); wounds(a, 1.5, 0.2, -1); } } })) as Move,
};
// The jungle.

/** Turns over and over about its middle, `h` above the floor. */
export function rolls(frames: number, turns: number, h: number, from: number, extra: (i: number) => Partial<Key> = () => ({})): Key[] {
  return Array.from({ length: frames }, (_, i) => {
    const angle = ((i + 1) / frames) * turns * Math.PI * 2;
    return { ease: 'line' as const, ...extra(i + 1), at: from + i + 1, go: -Math.sin(angle) * h, up: (extra(i + 1).up ?? 0) + h * (1 - Math.cos(angle)), fall: [angle, 0, 0] as [number, number, number] };
  });
}
/** Plates shut over legs and head, so that nothing sticks out of the ball. */
const BALL: Pose4 = { at: [0, 0, 0], tip: 0, turn: 0, roll: 0, head: [0, 0, 0], headTip: 0, headTurn: 0, armR: [0, 0], armL: [0, 0], footR: [0, 0, 0], footL: [0, 0, 0], splay: 0, curl: 1 };
/** Like an armadillo: the nose goes down and in, the legs are gone, and the plates close over them. */
const CURLS: Key[] = [{ at: 2, b: { at: [-0.05, 0.03, 0], headTip: 0.6, tip: 0.12, splay: -0.3 } }, { at: 3, b: { curl: 0.45, headTip: 0.9 }, ease: 'in' }, { at: 4, b: BALL, ease: 'in' }];
const rollsOff: Move = async (a) => {
  const dest = a.path[0]!;
  const start = { x: a.u.body.position.x - 0.5, y: a.u.body.position.z - 0.5 };
  // Every tile that was red, bounces and all.
  const way = rollWay(start, a.tiles, dest);
  const far = (way.length - 1) * Math.SQRT2;
  const long = Math.max(4, Math.round(far * 1.7));
  const wait = 6;
  const keys: Key[] = [
    // It is a ball already, if it said so the turn before.
    ...(a.u.pose.held ? [{ at: 4, b: BALL }] : CURLS),
    // Rocks back once, and off it goes.
    { at: 5, go: 0.13, fall: [-0.4, 0, 0], up: 0.025 }, { at: wait, go: 0, up: 0, fall: [0, 0, 0], ease: 'in' },
    ...rolls(long, Math.max(1, Math.round(far / (CURLED * 6.28))), CURLED, wait),
  ];
  const end = wait + long;
  // A whole number of turns, so it can go on from none.
  keys.push({ at: end + 0.01, fall: [0, 0, 0], go: 0, up: 0, ease: 'line' }, { at: end + 1, b: { curl: 1 } }, { at: end + 2, b: { curl: 0.45 } }, { at: end + 3, b: { at: [0.04, -0.06, 0], curl: 0, tip: 0.08, splay: 0.2, headTip: -0.2 }, ease: 'out' }, { at: end + 4, b: { headTurn: 0.3 } }, { at: end + 5, b: { headTurn: -0.3 } }, { at: end + 8, rest: true });
  // On the tile where whoever is hit stands, or at the end.
  const on1 = a.target ? way.findIndex((t) => Math.hypot(t.x + 0.5 - a.target!.body.position.x, t.y + 0.5 - a.target!.body.position.z) < 0.5) : -1;
  const met = wait + Math.max(1, Math.round((long * (on1 > 0 ? on1 - 0.4 : way.length - 1)) / Math.max(1, way.length - 1)));
  const on: Record<number, () => void> = {};
  for (let i = wait; i < end; i++) on[i] = () => dustAt(a, 0.12, -0.3);
  const was = on[met];
  let landing: Promise<unknown> | undefined;
  on[met] = () => { was?.(); wounds(a, 1, 0.5); void a.view.shake(0.7); landing = a.land(); };
  await act(a.view, a.u, keys, { keep: true, on, route: (f) => along(way, (f - wait) / long) });
  a.view.place(a.u, dest.x, dest.y);
  letGo(a.u);
  await landing;
};
/** Rolls itself up, and rocks on the spot, ready to go. */
const bowl = {
  'windup roll': waits([...CURLS.map((k, i) => ({ ...k, at: [3, 5, 6][i]! })), { at: 7, go: 0.09, fall: [-0.3, 0, 0], up: 0.015 }, { at: 9, go: -0.05, fall: [0.18, 0, 0], up: 0.005 }, { at: 11, go: 0, up: 0, fall: [0, 0, 0] }], { 6: (a) => dustAt(a, 0.15) }),
  roll: rollsOff,
};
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
/** A tongue, from a mouth to whoever it has hold of, and twice round their neck. */
class Tongue {
  readonly all = new Group();
  private readonly rope: Mesh<BufferGeometry, MeshStandardMaterial>;
  private readonly loops: Mesh;
  constructor() {
    const wet = new MeshStandardMaterial({ color: 0xb8324a, roughness: 0.25, metalness: 0 });
    // Round, and straight until it is told where to go.
    this.rope = new Mesh(new CylinderGeometry(1, 1, 1, 9, 14, true), wet);
    this.rope.frustumCulled = false;
    // Twice round, one above the other.
    const coil = Array.from({ length: 41 }, (_, i) => new Vector3(Math.cos((i / 40) * Math.PI * 4) * 0.15, (i / 40 - 0.5) * 0.09, Math.sin((i / 40) * Math.PI * 4) * 0.15));
    this.loops = new Mesh(new TubeGeometry(new CatmullRomCurve3(coil), 56, 0.028, 7), wet);
    this.rope.castShadow = this.loops.castShadow = true;
    this.all.add(this.rope, this.loops);
  }
  /** `slack` is how far the middle of it hangs down. */
  between(a: Vector3, b: Vector3, slack: number, holds: boolean, t: number): void {
    this.all.visible = true;
    this.loops.visible = holds;
    this.loops.position.copy(b);
    const p = this.rope.geometry.getAttribute('position');
    const way = b.clone().sub(a);
    const side = new Vector3(-way.z, 0, way.x).normalize();
    const up = new Vector3().crossVectors(side, way).normalize();
    const [rings, round] = [14, 9];
    for (let i = 0; i <= rings; i++) {
      const k = i / rings;
      const wave = Math.sin(k * Math.PI);
      const thick = 0.03 + 0.03 * (1 - k) + (k > 0.92 && !holds ? 0.03 : 0);
      for (let j = 0; j <= round; j++) {
        const r = (j / round) * Math.PI * 2;
        const [c, s] = [Math.cos(r) * thick, Math.sin(r) * thick];
        p.setXYZ(i * (round + 1) + j,
          a.x + way.x * k + side.x * (c + wave * Math.sin(k * 9 - t * 0.9) * slack * 0.35) + up.x * s,
          a.y + way.y * k + up.y * s - wave * slack,
          a.z + way.z * k + side.z * (c + wave * Math.sin(k * 9 - t * 0.9) * slack * 0.35) + up.z * s);
      }
    }
    p.needsUpdate = true;
    this.rope.geometry.computeVertexNormals();
  }
}
const tongues = new WeakMap<Act['view'], Tongue>();
/** Tight round the neck, both hands at it, and the heels do not hold. */
const CAUGHT = (k: number): Key => ({ at: 0, hip: [0.12, -0.12 - 0.03 * k, 0], lean: 0.2 + 0.1 * k, twist: 0.12 * k, nod: -0.25, tilt: 0.2 * k, footL: [0.24, 0, -0.02, -0.25], footR: [0.12, 0, 0.05, -0.2], R: { p: [0.2, 1.2, 0.1], way: [0.3, 0.8, -0.5], free: true }, L: { p: [0.22, 1.14, -0.1], way: [0.3, 0.75, 0.6], free: true }, elbowR: [0.3, -0.5, 1], elbowL: [0.3, -0.5, -1] });
const tongue: Move = async (a) => {
  const { view, u, target } = a;
  if (!target) return;
  let t = tongues.get(view);
  if (!t) {
    tongues.set(view, (t = new Tongue()));
    view.stageProp(t.all);
  }
  const lick = t;
  faceTo(u, a.to);
  const neck = () => neckOf(target);
  const [out, caught, haul] = [4, 6, 11];
  let [frame, pulled, done] = [0, false, false];
  let landing: Promise<unknown> | undefined;
  /** Follows both ends all the time, because you do not slide in twelve steps a second. */
  const follow = (after: boolean) => view.tween(2600, () => {
    if (done || frame < out || after !== pulled) return;
    const from = mouthOf(u);
    if (frame > 16) {
      const k = Math.max(0, 1 - (frame - 16) / 3);
      if (!k) { lick.all.visible = false; return; }
      lick.between(from, from.clone().lerp(neck(), k * 0.9), 0.1 * k, false, frame);
      return;
    }
    const k = Math.min(1, (frame - out + 1) / (caught - out + 1));
    lick.between(from, from.clone().lerp(neck(), k), frame < caught ? 0.22 : pulled ? 0.05 : 0.02, frame >= caught, frame);
  });
  void follow(false);
  await act(view, u, [
    { at: 3, b: { tip: -0.3, headTip: -0.25, jaw: 0.7 }, ease: 'out' },
    { at: 5, b: { tip: 0.3, headTip: 0, jaw: 0.95 }, ease: 'in' },
    { at: 6, b: { tip: 0.24, jaw: 0.7 } },
    // Takes up the slack, and leans back with all its weight.
    { at: 8, b: { tip: 0.05, headTip: -0.05, turn: 0.08 } }, { at: 10, b: { tip: 0.12, turn: -0.08 } },
    { at: 13, tall: 0.95, b: { tip: -0.42, headTip: 0.1, turn: 0 }, ease: 'in' },
    { at: 16, b: { tip: -0.25, jaw: 0.6 } }, { at: 19, b: { jaw: -0.05, tip: 0 } }, { at: 23, rest: true },
  ], { each: (f) => { frame = f; }, on: {
    [caught]: () => {
      const p = neck();
      view.effects.spray('ichor', 10, p.x, p.y, p.z, 0, 0.6, 0, 1, 0.5);
      void view.shake(0.3);
      faceTo(target, { x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 });
      void act(view, target, [{ ...CAUGHT(1), at: 1, ease: 'line' }, { ...CAUGHT(-1), at: 3 }, { ...CAUGHT(0.8), at: 5 }, { ...CAUGHT(-0.6), at: haul - caught - 1 }], { keep: true });
    },
    [haul]: () => {
      pulled = true;
      wounds(a, 0.4, 0.2);
      landing = a.land();
      // Told after the slide, so that it is never a step behind it.
      void follow(true);
    },
  } });
  done = true;
  lick.all.visible = false;
  await landing;
};

// The volcano.

/** Sits down, and there is nothing more to be done about it. */
const SITS: Pose4 = { at: [0, -0.24, 0], splay: -1.1, footR: [0, 0.1, -0.2], footL: [0, 0.1, 0.2] };
/** Where the fuse of the one with a bomb begins, or the chimney of the other. */
const wick = (u: UnitView): Vector3 => {
  const { x: ax, z: az } = facing(u);
  const [ahead, high] = u.shape.endsWith('0') ? [-0.18, 0.8] : [-0.26, 0.62];
  return new Vector3(u.body.position.x + ax * ahead * 0.9, high * 0.95, u.body.position.z + az * ahead * 0.9);
};
/** Sits down, and it catches. */
const lights: Move = (a) => act(a.view, a.u, [
  { at: 2, b: { at: [0, 0.05, 0], splay: 0.15, tip: -0.05 }, ease: 'out' }, { at: 4, b: SITS, ease: 'in' }, { at: 5, tall: 0.94 }, { at: 6, tall: 1 },
  { at: 9, tall: 1.03 }, { at: 11, tall: 0.98 }, { at: 13, tall: 1.03 }, { at: 15, tall: 1 },
], { keep: true, on: { 4: () => dustAt(a, 0.25) }, each: (f) => {
  if (f < 6) return;
  const p = wick(a.u);
  a.view.effects.spray('spark', 6, p.x, p.y, p.z, 0, 1.2, 0, 1.1, 0.35);
  if (f % 3 === 0) a.view.effects.puff(p.x, p.y + 0.06, p.z, 0.16, 0.5, 0.4);
} });
const blowsUp: Move = async (a) => {
  const { view, u, tiles } = a;
  const { x, z } = u.body.position;
  const bomb = u.shape.endsWith('0');
  /** From where it burns: along the fuse, or the chimney of the one that has none. */
  const end = (f: number) => {
    const k = Math.max(0, Math.min(1, (f - 5) / 13));
    const { x: ax, z: az } = facing(u);
    const [ahead, high] = bomb ? [0.02 - 0.2 * (1 - k), 0.53 + 0.27 * (1 - k)] : [-0.26, 0.62];
    return new Vector3(x + ax * ahead * 0.9, high * 0.95, z + az * ahead * 0.9);
  };
  await act(view, u, [
    // It sits already, if it said so the turn before.
    ...(u.pose.held ? [] : [{ at: 2, b: { at: [0, 0.05, 0], splay: 0.15, tip: -0.05 }, ease: 'out' } as Key]),
    { at: 4, b: SITS, ease: 'in' }, { at: 5, tall: 0.94 }, { at: 6, tall: 1 },
    // Burns down, and it shakes more and more.
    { at: 18, b: { ...SITS, fuse: 1 }, ease: 'line' }, { at: 19 },
    { at: 20, tall: 1.08, ease: 'line' },
  ], { keep: true, on: { 4: () => { dustAt(a, 0.25); void view.shake(0.2); } }, each: (f) => {
    if (f < 5) return;
    const p = end(f);
    view.effects.spray('spark', f < 18 ? 6 : 14, p.x, p.y, p.z, 0, 1.2, 0, 1.1, 0.35);
    if (!bomb || f % 3 === 0) view.effects.puff(p.x, p.y + 0.06, p.z, 0.16, 0.5, 0.4);
    const hot = Math.max(0, (f - 11) / 9) ** 2;
    u.material.emissive.setRGB(hot, hot * 0.28, hot * 0.06);
    u.body.position.x = x + (f % 2 ? 1 : -1) * 0.012 * Math.max(0, (f - 9) / 9);
  } });
  u.material.emissive.setScalar(0);
  void view.shake(0.9);
  // Nothing is left of it, and no hit says so.
  view.remove(u.id);
  await view.bang(tiles[0]!.x, tiles[0]!.y);
  await a.land();
};
const fuse = { 'windup selfdestruct': lights, selfdestruct: blowsUp };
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
    // One stream, narrow at the nozzle and wider and lower the further it gets.
    const far = Math.min(1, (f - from + 1) / 2) * 1.7;
    for (let k = 0.12; k < far; k += 0.24) view.effects.puff(p.x + w.x * k, p.y - k * k * 0.12, p.z + w.z * k, 0.26 + k * 0.14, 0.3, 2.6);
    // Whatever is nearest to where it points.
    const way = (t: Vec) => { const [x, z] = [t.x + 0.5 - p.x, t.y + 0.5 - p.z]; const l = Math.hypot(x, z) || 1; return (x * w.x + z * w.z) / l; };
    if (fresh) for (const t of [...tiles].sort((q, r) => way(r) - way(q)).slice(0, Math.ceil(tiles.length / 2))) view.effects.lick(t.x, t.y);
    if (f === from + 2) landing = a.land();
  } });
  await landing;
};
/** The hose is part of that arm, so it sprays where the forearm points. */
const NOZZLE = (z: number, wx: number, wz: number, y = 0.72): { L: NonNullable<Key['L']>; elbowL: [number, number, number] } => ({ L: { p: [0.14 + 0.27 * wx, y, z + 0.27 * wz], free: true }, elbowL: [-0.15, -1, -0.1] });
const sprays = hose([
  { at: 2, hip: [-0.02, -0.12, 0], turn: -0.2, twist: -0.35, lean: 0.12, footL: [0.14, 0, -0.04], footR: [-0.14, 0, 0.04], ...NOZZLE(-0.26, 0.85, -0.5), ease: 'out' },
  { at: 3 },
  { at: 7, turn: 0.2, twist: 0.4, ...NOZZLE(-0.2, 0.9, 0.42) }, { at: 11, turn: -0.05, twist: -0.2, ...NOZZLE(-0.24, 0.95, -0.28) },
  { at: 14, rest: true },
], 3, 11);
/** Fills his lungs, leaning back with the hose held in, while the end of it starts to smoke. */
const sideToSide = {
  'windup flames': waits([
    { at: 3, hip: [0.02, -0.08, 0], lean: 0.16, turn: -0.1, twist: -0.1, footL: [0.12, 0, -0.04], footR: [-0.12, 0, 0.04], ...NOZZLE(-0.28, 0.8, 0.1, 0.8), ease: 'out' },
    { at: 8, hip: [-0.05, 0.01, 0], lean: -0.2, nod: -0.12, turn: -0.2, twist: -0.3, ...NOZZLE(-0.3, 0.7, -0.2, 0.9), ease: 'soft' }, { at: 11, lean: -0.22 },
  ], Object.fromEntries([4, 6, 8, 10].map((f) => [f, (a: Act) => { const p = tipOf(a.u, 'L'); a.view.effects.spray('spark', 3, p.x, p.y, p.z, 0, 0.8, 0, 0.8, 0.3); a.view.effects.puff(p.x, p.y + 0.05, p.z, 0.12, 0.5, 0.5); }]))),
  flames: sprays,
};
/** Only the hammer on the right does the work. The other one holds him steady, and he stays square on to you. */
const STEADY: NonNullable<Key['L']> = { p: [0.3, 0.42, -0.62], way: [0.3, -1, 0], free: true };
const pistonUp: Key = { at: 3, hip: [-0.05, 0, 0.02], turn: 0, twist: 0, lean: -0.2, side: -0.12, nod: -0.05, footL: [0.12, 0, -0.06], footR: [-0.06, 0, 0.05], R: { p: [0.02, 1.58, 0.5], way: [-0.2, 1, 0], free: true }, L: STEADY, elbowR: [-0.3, 0, 1], ease: 'out' };
const DOWN = (s: number, y = 0.24): NonNullable<Key['R']> => ({ p: [0.55, y, 0.42 * s], way: [0.2, -1, 0], free: true });
const ring = (keys: Key[], blows: number[]) => {
  const hit: Move = (a) => does(a, keys, blows.at(-1)!, { on: Object.fromEntries(blows.map((f, i) => [f, () => { void a.view.shake(i === blows.length - 1 ? 1.3 : 0.7); if (i === blows.length - 1) { dustOn(a, 0.35); wounds(a, 1.3, 0.6); } else dustAt(a, 0.4, 0.5); }])) });
  const ready = waits([{ at: 2, lean: 0.2, hip: [0, -0.08, 0] }, { ...pistonUp, at: 6, ease: 'soft' }, { at: 7 }]);
  return { 'windup inner': ready, inner: hit, 'windup outer': ready, outer: hit };
};
const rightHammer = ring([
  pistonUp, { at: 4, lean: -0.28, up: 0 },
  { at: 6, up: 0, hip: [0.03, -0.2, 0.02], twist: 0, lean: 0.46, side: 0.14, nod: -0.3, R: DOWN(1), L: STEADY, ease: 'in' }, { at: 7, hip: [0.03, -0.24, 0.02] },
  // It bounces.
  { at: 8, R: DOWN(1, 0.36) }, { at: 9, R: DOWN(1), ease: 'in' }, { at: 11 }, { at: 15, rest: true },
], [6]);
// Neon.

const bottleOver: Move = (a) => throws(a, 'bottle', 0.8, [...overarm(), ...refill(12)], 6);
/** Three shots, and it is pushed back by each. */
const stream: Move = (a) => droneFires(a, [
  { at: 2, up: 0.06, b: { tip: -0.1, headTip: 0.05 } }, { at: 3, up: 0, b: { tip: 0.16, headTip: -0.02 } },
  { at: 4, go: -0.05, b: { tip: 0.02, headTip: -0.18 }, ease: 'line' }, { at: 5, go: -0.04, b: { tip: 0.14, headTip: 0 } },
  { at: 6, go: -0.1, b: { tip: 0, headTip: -0.18 }, ease: 'line' }, { at: 7, go: -0.08, b: { tip: 0.14, headTip: 0 } },
  { at: 8, go: -0.16, b: { tip: -0.04, headTip: -0.22 }, ease: 'line' }, { at: 12, rest: true },
], [4, 6, 8]);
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
const showsYouOut: Move = (a) => does(a, stretch(a, [
  // Hands come up to the chest, open, fingers up.
  { at: 3, hip: [-0.1, -0.12, 0], lean: -0.05, footL: [0.12, 0, 0], footR: [-0.12, 0, 0], R: { p: [0.2, 1.02, 0.2], way: [0.35, 1, 0], edge: [1, -0.35, 0], free: true }, L: { p: [0.2, 1.02, -0.2], way: [0.35, 1, 0], edge: [1, -0.35, 0], free: true }, elbowR: [-0.8, -0.8, 0.8], elbowL: [-0.8, -0.8, -0.8], palms: [1, 1], ease: 'out' }, { at: 5, hip: [-0.13, -0.14, 0] },
  // Both palms, with all of him behind them.
  { at: 6, go: 0.16, hip: [0.12, -0.12, 0], lean: 0.3, footL: [0.34, 0, 0], footR: [-0.04, 0, 0, 0.5], R: { p: [0.6, 1.08, 0.13], way: [0.1, 1, 0], edge: [1, -0.1, 0], free: true }, L: { p: [0.6, 1.08, -0.13], way: [0.1, 1, 0], edge: [1, -0.1, 0], free: true }, ease: 'line' },
  { at: 9 }, { at: 11, go: 0.06, hip: [0, -0.06, 0], lean: 0.1, palms: [0.4, 0.4], R: { p: [0.42, 0.98, 0.24], way: [0.8, 0.6, 0], edge: [0.6, -0.8, 0], free: true }, L: { p: [0.42, 0.98, -0.24], way: [0.8, 0.6, 0], edge: [0.6, -0.8, 0], free: true } }, { at: 14, palms: [0, 0], rest: true },
], 6), 6, { on: { 6: () => { void a.view.shake(0.8); wounds(a, 0.3); dustAt(a, 0.25); } } });
const bigClaw: Move = (a) => does(a, stretch(a, [
  { at: 3, go: 0.02, b: { at: [-0.06, 0.03, 0], tip: -0.22, armR: [-0.2, 1.1], armL: [0.1, 0], turn: 0.15 }, ease: 'out' }, { at: 4, b: { armR: [-0.2, 1.2] } },
  { at: 5, go: 0.14, b: { at: [0.06, -0.06, 0], tip: 0.1, turn: -0.15, armR: [0.35, -0.1] }, ease: 'line' },
  { at: 7, go: 0.15 }, { at: 11, rest: true },
], 5), 5, { on: { 5: () => { wounds(a, 1, 0.1); void a.view.shake(0.3); } } });
export const foes = {
  pounce, bothFists, shoulderDown, heave, bigClaw, duel: pistol('R', DUEL, 11), snap: pistol('L', SNAP, 4), braced, barge, clawsFirst, diggingClaws, pickaxeOver, dynamiteUnder, fistsDown,
  reachesIn, lanceCharge, greatSweep, bowl, swoop, snapUp, tongue, fuse, sideToSide, rightHammer, homeRun, bottleOver, stream, showsYouOut,
};
export { CROUCHED, refill, spits };
