/** What the five bosses do. */
import type { Vector3 } from 'three';
import type { Vec } from '../../engine/types';
import type { Pose4 } from '../rig';
import { act, faceTo, facing, farTo, type Key, mouthOf, strike, tipOf } from './act';
import { CROUCHED, does, dustAt, dustOn, goes, spits, stretch, waits, wounds } from './foes';
import { bodyOf, shoot } from './hits';
import { dissolve } from './hurt';
import type { Act, Move } from './types';

const slam = (a: Act, much = 1.4) => { dustOn(a, a.tiles.length > 9 ? 0.2 : 0.35); void a.view.shake(much); wounds(a, 1.4, 0.5); };

// The Hive Queen.

const queenSpits = (keys: Key[], at: number, high: number): Move => async (a) => {
  faceTo(a.u, a.to);
  let gone: Promise<void> | undefined;
  await act(a.view, a.u, keys, { on: { [at]: () => (gone = spits(a, high)) } });
  await gone;
};
const royalSpit = queenSpits([
  // Up on her back legs, scythes wide.
  { at: 3, b: { at: [-0.12, 0.06, 0], tip: -0.24, headTip: -0.35, armR: [-0.6, 0.4], armL: [-0.6, 0.4], tail: [-0.12, 0] }, ease: 'out' }, { at: 5, b: { headTip: -0.42 } },
  { at: 6, b: { at: [0.1, -0.06, 0], tip: 0.16, headTip: 0.25, armR: [0.1, -0.2], armL: [0.1, -0.2], tail: [0.12, 0] }, ease: 'line' },
  { at: 8 }, { at: 12, rest: true },
], 6, 0.9);
const pumpedSpit = queenSpits([
  // It comes all the way from the back.
  { at: 2, b: { tail: [0.16, 0], at: [-0.03, -0.03, 0] } }, { at: 4, b: { tail: [-0.2, 0], at: [-0.05, 0.02, 0], headTip: 0.12 } }, { at: 5, b: { tail: [0.16, 0], headTip: -0.12 } },
  { at: 7, b: { tail: [-0.24, 0], at: [0.08, -0.04, 0], tip: 0.06, headTip: 0.1 }, ease: 'line' }, { at: 9, b: { headTurn: 0.25 } }, { at: 10, b: { headTurn: -0.25 } }, { at: 13, rest: true },
], 7, 0.35);
const layEggs = (hurried: boolean): Move => async (a) => {
  const { view, u, tiles, land } = a;
  const one = async (t: Vec, i: number) => {
    // Out from underneath.
    const { x, z } = facing(u);
    const from = u.body.position.clone().add({ x: -x * 0.5 + z * 0.15 * (i - 1), y: 0.3, z: -z * 0.5 - x * 0.15 * (i - 1) } as Vector3);
    view.effects.spray('ichor', 5, from.x, from.y, from.z, 0, 0.8, 0, 1, 0.5);
    await view.lob(u, t, 'egg', 0.5, from);
    view.effects.splash(t.x, t.y, 'acid');
  };
  // There is only one of them to be seen flying at a time.
  let queue = Promise.resolve();
  const push = (i: number) => () => { const t = tiles[i]; if (t) queue = queue.then(() => one(t, i)); };
  const strain = (at: number): Key[] => [{ at: at + 1, b: { at: [0, -0.02, 0], tail: [-0.38, 0], tip: -0.08, headTip: -0.25 } }, { at: at + 2, b: { at: [0.02, -0.14, 0], tail: [-0.12, 0], tip: 0.04, headTip: 0.2 }, ease: 'line' }];
  const step = hurried ? 3 : 5;
  const keys: Key[] = [{ at: 2, b: { at: [0, -0.1, 0], armR: [0.1, -0.35], armL: [0.1, -0.35], tail: [-0.2, 0] }, ease: 'out' }, ...[0, 1, 2].flatMap((i) => strain(2 + i * step)), { at: 8 + step * 2, rest: true }];
  await act(view, u, keys, { on: Object.fromEntries([0, 1, 2].map((i) => [4 + i * step, push(i)])) });
  await queue;
  for (const t of tiles.slice(3)) view.effects.splash(t.x, t.y, 'acid');
  await land();
};
const dive = (scythes: boolean) => ({
  'windup dive': waits([{ at: 3, b: { at: [-0.05, -0.16, 0], tip: -0.12, headTip: 0.1, tail: [0.1, 0] }, ease: 'out' }, { at: 5, b: { at: [-0.05, -0.2, 0] } }]),
  dive: ((a) => goes(a, a.path[0]!, [
    { at: 2, b: { at: [-0.05, -0.2, 0], tip: -0.12, headTip: 0.1 } },
    { at: 4, up: 1.1, b: { at: [0, 0, 0], tip: -0.35, tail: [-0.3, 0], armR: [-0.3, 0.5], armL: [-0.3, 0.5] }, ease: 'out' },
    { at: 7, up: 1.7, b: { tip: 0, headTip: 0.3 } },
    ...(scythes
      ? [{ at: 9, up: 0.5, b: { tip: 0.5, armR: [-0.1, 0.7], armL: [-0.1, 0.7], tail: [0.2, 0] }, ease: 'in' }, { at: 10, up: 0, b: { at: [0.08, -0.16, 0], tip: 0.22, headTip: 0.1, armR: [0.1, -0.7], armL: [0.1, -0.7], tail: [0.1, 0] }, ease: 'line' }] as Key[]
      // Sting first.
      : [{ at: 9, up: 0.7, b: { tip: -0.55, tail: [-0.75, 0], armR: [-0.4, 0.5], armL: [-0.4, 0.5] }, ease: 'in' }, { at: 10, up: 0, b: { at: [0, -0.1, 0], tip: -0.4, tail: [-0.5, 0], headTip: 0.4 }, ease: 'line' }] as Key[]),
    { at: 12, b: { at: [0, -0.2, 0] } }, { at: 16, rest: true },
  ], [2, 10], 10, { on: { 2: () => dustAt(a, 0.5), 10: () => slam(a, 1.6) } })) as Move,
});

// The Commander: a small person on top of a big machine.

const cannonArm = (keys: Key[], at: number): Move => async (a) => {
  const { view, u, to, target, land } = a;
  faceTo(u, to);
  let shot: Promise<unknown> | undefined;
  await act(view, u, keys, { on: { [at]: () => { void view.shake(0.3); shot = shoot(view, u, 'L', bodyOf(target, to), { size: 1.4, smoke: 1.2, thick: 0.7, brass: false }).then(() => { wounds(a, 1.1); return land(); }); } } });
  await shot;
};
const takeAim = cannonArm([
  // He points, and it does as it is told.
  { at: 3, b: { armR: [0.1, -0.35], turn: 0, headTip: 0.08, at: [0, -0.04, 0] }, ease: 'out' }, { at: 6 },
  { at: 7, go: -0.06, b: { armR: [0.1, -0.7], L: [-0.16, 0, 0], tip: -0.12, headTip: -0.2 }, ease: 'line' },
  { at: 9, b: { tip: 0.04, headTip: 0.16, L: [-0.06, 0, 0] } }, { at: 13, go: 0, rest: true },
], 7);
const wholeSide = cannonArm([
  { at: 3, b: { turn: 0.3, headTurn: -0.3, L: [-0.05, 0.02, 0], roll: -0.05 }, ease: 'out' }, { at: 4 },
  { at: 6, b: { turn: -0.1, headTurn: 0.05, L: [0.06, 0, 0] }, ease: 'in' },
  { at: 7, go: -0.1, b: { turn: -0.28, headTurn: 0.4, headTip: -0.12, L: [-0.14, 0, 0], roll: 0.1 }, ease: 'line' },
  // Holds on to his hat.
  { at: 9, b: { headTip: 0.12, headTurn: 0.1, roll: -0.03, armR: [0.5, 0.6] } }, { at: 13, go: 0, rest: true },
], 6);
const fromTheSaddle: Move = (a) => does(a, stretch(a, [
  { at: 3, b: { at: [-0.03, 0, 0], tip: -0.05, headTip: -0.18, headTurn: -0.35, armR: [-0.7, 0.9] }, ease: 'out' }, { at: 4 },
  { at: 6, go: 0.14, b: { at: [0.06, -0.1, 0], tip: 0.16, headTip: 0.42, headTurn: 0.2, armR: [0.5, -0.75], footL: [0.26, 0, 0] }, ease: 'in' },
  { at: 7, b: { armR: [0.8, -0.85], headTurn: 0.35 } }, { at: 11, rest: true },
], 6), 6, { trail: [{ side: 'R', from: 4, to: 7, root: 0.3 }], on: { 6: () => wounds(a, 1, 0.1, 1) } });
const kneels: Move = (a) => does(a, stretch(a, [
  // The machine brings him down to you.
  { at: 3, b: { at: [0.04, -0.26, 0], tip: 0.1, armR: [-0.1, 0.5], headTip: 0, footR: [-0.1, 0, 0], footL: [0.2, 0, 0] }, ease: 'out' }, { at: 4, b: { armR: [-0.2, 0.6] } },
  { at: 5, b: { at: [0.16, -0.3, 0], tip: 0.2, headTip: 0.3, armR: [0.1, -0.4], R: [0.08, 0, 0] }, ease: 'line' },
  { at: 7 }, { at: 9, b: { at: [0, -0.1, 0], tip: 0, headTip: -0.1, armR: [0, 0.4], R: [0, 0, 0] } }, { at: 13, rest: true },
], 5), 5, { on: { 5: () => wounds(a, 1.1), 9: () => wounds(a, 0.4) } });
const RAISED: Pose4 = { headTip: -0.1, armR: [0, 0.9], at: [0, 0.02, 0] };
/** Six shells all over it, one after another. */
async function shells({ view, tiles }: Act): Promise<void> {
  const six = Array.from({ length: 6 }, (_, i) => tiles[Math.floor(((((i * 5) % 6) + 0.5) * tiles.length) / 6)]!);
  for (const [i, t] of six.entries()) {
    await view.fall(t);
    view.effects.shell(t.x, t.y);
    void view.shake(0.5 + i * 0.12);
  }
  view.effects.char(tiles);
}
const barrage = (stamps: boolean) => ({
  'windup barrage': waits([{ at: 2, b: { headTip: 0.1, armR: [0, -0.2] } }, { at: 5, b: RAISED }, { at: 7, b: { ...RAISED, armR: [0, 1.0] } }]),
  barrage: (async (a) => {
    const { view, u, tiles, land } = a;
    faceTo(u, { x: tiles.reduce((s, t) => s + t.x, 0) / tiles.length, y: tiles.reduce((s, t) => s + t.y, 0) / tiles.length });
    let falling: Promise<unknown> | undefined;
    await act(view, u, stamps ? [
      { at: 2, b: { ...RAISED, footR: [0.05, 0.22, 0], at: [-0.04, 0.02, -0.05], roll: -0.08 } }, { at: 3 },
      { at: 4, b: { footR: [0.08, 0, 0], at: [0.04, -0.08, 0], roll: 0.03, armR: [0.1, -0.7], headTip: 0.25 }, ease: 'in' }, { at: 6 }, { at: 20, b: { headTip: 0, armR: [0, -0.1], at: [0, 0, 0] } }, { at: 23, rest: true },
    ] : [
      { at: 2, b: RAISED }, { at: 3, b: { armR: [0, 1.1] } }, { at: 4, b: { armR: [0.1, -0.6], headTip: 0.22 }, ease: 'line' }, { at: 6 },
      // Conducts it.
      { at: 8, b: { armR: [-0.4, 0.4], headTip: 0 } }, { at: 10, b: { armR: [0.4, -0.3], headTip: 0.12 } }, { at: 12, b: { armR: [-0.4, 0.5], headTip: -0.05 } }, { at: 14, b: { armR: [0.4, -0.3], headTip: 0.12 } }, { at: 17, b: { armR: [0, 1], headTip: -0.12 } }, { at: 19, b: { armR: [0, -0.6], headTip: 0.2 } }, { at: 23, rest: true },
    ], { on: { 4: () => { if (stamps) { dustAt(a, 0.35, 0.2); void view.shake(0.6); } falling = shells(a).then(() => { wounds(a, 1.3, 0.6); return land(); }); } } });
    await falling;
  }) as Move,
});
/** Across several tiles in long strides. */
const strides = (from: number, long: number, pose: Pose4): Key[] => Array.from({ length: long }, (_, i): Key => {
  const left = Math.floor(i / 2) % 2 === 0;
  return { at: from + i + 1, ease: 'line', up: i % 2 ? 0 : 0.06, b: { ...pose, roll: left ? 0.08 : -0.08, footL: left ? [0.3, i % 2 ? 0 : 0.14, 0] : [-0.25, 0, 0], footR: left ? [-0.25, 0, 0] : [0.3, i % 2 ? 0 : 0.14, 0] } };
});
const lunge = (low: boolean) => ({
  'windup lunge': waits([{ at: 4, b: low ? { at: [-0.1, -0.24, 0], tip: 0.06, armR: [-0.1, 0.3] } : { at: [-0.12, 0, 0], tip: -0.12, headTip: -0.05, armR: [0, 0.8] }, ease: 'out' }, { at: 6 }]),
  lunge: (async (a) => {
    const dest = a.path[0]!;
    const far = farTo(a.u, dest);
    const long = Math.max(4, Math.round(far * 2.2));
    const pose: Pose4 = low ? { at: [0.05, -0.2, 0], tip: 0.16, headTip: 0.05, armR: [0.1, -0.25] } : { at: [0.06, 0, 0], tip: 0.2, headTip: -0.12, armR: [0, 0.6] };
    const end = 3 + long;
    await goes(a, dest, [
      { at: 2, b: low ? { at: [-0.1, -0.26, 0], tip: 0.06 } : { at: [-0.12, 0, 0], tip: -0.14, armR: [0, 0.8] } }, { at: 3 }, ...strides(3, long, pose),
      { at: end + 1, up: 0, b: { at: [0.1, -0.16, 0], roll: 0, tip: 0.2, headTip: 0.3, armR: [0.2, low ? -0.5 : -0.8], R: [0.06, 0, 0], footL: [0.2, 0, 0], footR: [-0.15, 0, 0] }, ease: 'line' },
      { at: end + 3, b: { at: [0, -0.06, 0], tip: -0.08, headTip: 0.12 } }, { at: end + 7, rest: true },
    ], [3, end], end + 1, { on: { [end + 1]: () => { wounds(a, 1.4); void a.view.shake(0.7); }, ...Object.fromEntries(Array.from({ length: Math.floor(long / 2) }, (_, i) => [4 + i * 2, () => dustAt(a, 0.2)])) } });
  }) as Move,
});
const points: Move = ({ view, u }) => act(view, u, [{ at: 2, b: { headTip: -0.12, armR: [0, 0.8] }, ease: 'out' }, { at: 3 }, { at: 4, b: { headTip: 0.16, armR: [0, -0.2], R: [0.08, 0, 0] }, ease: 'line' }, { at: 7 }, { at: 10, rest: true }]);
const tantrum: Move = ({ view, u }) => act(view, u, [{ at: 1, b: { headTip: -0.05, armR: [0, 0.7] } }, ...[2, 4, 6].flatMap((f): Key[] => [{ at: f, b: { headTip: 0.18, armR: [0.1, -0.5], head: [0, -0.02, 0] }, ease: 'line' }, { at: f + 1, b: { headTip: 0, armR: [0, 0.6], head: [0, 0.05, 0] } }]), { at: 8, b: { head: [0, 0, 0], headTip: 0.15, armR: [0, -0.3] }, ease: 'line' }, { at: 11, rest: true }]);

// The Warden: a dog made of stone, on its knuckles.

const KNUCKLE = (x: number, s: number, y = 0.2): NonNullable<Key['R']> => ({ p: [x, y, 0.56 * s], way: [0.3, -1, 0], free: true });
const COILED: Key = { at: 3, go: -0.16, hip: [-0.16, -0.14, 0], turn: -0.25, twist: -0.4, lean: 0.2, nod: -0.1, L: { p: [-0.3, 0.9, -0.55], way: [1, 0, 0], free: true }, R: KNUCKLE(0.42, 1), footL: [-0.12, 0, 0], footR: [0.12, 0, 0], ease: 'out' };
const punch = {
  'windup thrust': waits([{ ...COILED, at: 5, ease: 'soft' }, { at: 7 }]),
  thrust: ((a) => does(a, [
    COILED, { at: 4, twist: -0.5 },
    { at: 5, go: -0.12, hip: [0.1, -0.12, 0], turn: 0.2, twist: 0.4, lean: 0.34, nod: -0.3, L: { p: [0.86, 0.95, -0.2], way: [1, 0, 0.1], free: true }, footL: [0.08, 0, 0], footR: [-0.2, 0, 0, 0.4], ease: 'line' },
    { at: 7, go: -0.1 }, { at: 11, go: 0, rest: true },
  ], 5, { on: { 5: () => { void a.view.shake(0.9); wounds(a, 1.3, 0.3); dustAt(a, 0.4, 0.6); } } })) as Move,
};
const HIGH: Key = { at: 3, hip: [-0.1, 0.02, 0], lean: -0.3, nod: 0.15, R: { p: [0.05, 1.7, 0.36], way: [0, 1, 0], free: true }, L: { p: [0.05, 1.7, -0.36], way: [0, 1, 0], free: true }, footL: [0.1, 0, 0], footR: [-0.08, 0, 0], ease: 'out' };
const FLAT: Key = { at: 6, hip: [0.02, -0.18, 0], lean: 0.5, nod: -0.4, R: KNUCKLE(0.62, 0.8), L: KNUCKLE(0.62, -0.8), ease: 'in' };
const poundLine = {
  'windup thrust': waits([{ ...HIGH, at: 5, ease: 'soft' }, { at: 7 }]),
  thrust: ((a) => does(a, [HIGH, { at: 4, lean: -0.36 }, { ...FLAT, go: -0.28, footL: [-0.1, 0, 0], footR: [-0.3, 0, 0] }, { at: 8 }, { at: 12, rest: true }], 6, { on: { 6: () => slam(a) } })) as Move,
};
const fist = (a: Act, down: boolean) => { if (down) { dustAt(a, 0.3, 0.6); void a.view.shake(0.5); } };
const quake = (jump: boolean) => ({
  'windup quake': waits([{ ...HIGH, at: 5, ease: 'soft' }, { at: 7, lean: -0.34 }]),
  quake: ((a) => does(a, jump ? [
    { ...CROUCHED, at: 3, R: KNUCKLE(0.4, 1), L: KNUCKLE(0.4, -1) },
    { at: 5, up: 0.55, hip: [0, 0, 0], lean: 0, nod: 0.1, R: HIGH.R!, L: HIGH.L!, footL: [-0.05, 0.05, 0], footR: [-0.1, 0.05, 0], ease: 'out' }, { at: 6, up: 0.62 },
    { ...FLAT, at: 8, up: 0, footL: [0, 0, -0.04], footR: [0, 0, 0.04] }, { at: 9, hip: [0.02, -0.24, 0] }, { at: 11 }, { at: 15, rest: true },
  ] : [
    HIGH, { at: 4 }, { ...FLAT, twist: 0.3, L: HIGH.L!, at: 5 }, { ...FLAT, twist: -0.3, R: HIGH.R!, at: 6, ease: 'line' }, { ...FLAT, twist: 0, at: 7, ease: 'line', R: HIGH.R!, L: HIGH.L!, lean: -0.2 }, { ...FLAT, at: 8 }, { at: 11 }, { at: 15, rest: true },
  ], 8, { on: { 5: () => fist(a, !jump), 6: () => fist(a, !jump), 8: () => slam(a, 1.8) } })) as Move,
});
const bound = (bite: boolean) => ({
  'windup lunge': waits([{ at: 4, hip: [-0.18, -0.18, 0], lean: 0.5, nod: -0.35, R: KNUCKLE(0.45, 1), L: KNUCKLE(0.45, -1), ease: 'out' }, { at: 6, hip: [-0.22, -0.2, 0] }]),
  lunge: (async (a) => {
    const dest = a.path[0]!;
    const long = Math.max(4, Math.round(farTo(a.u, dest) * 1.6));
    const run = Array.from({ length: long }, (_, i): Key => ({ at: 3 + i, ease: 'line', up: i % 4 < 2 ? 0.12 : 0, ...(i % 4 < 2
      ? { lean: 0.6, nod: -0.5, hip: [0.02, 0, 0], R: KNUCKLE(0.8, 0.8, 0.3), L: KNUCKLE(0.8, -0.8, 0.3), footL: [-0.3, 0.06, 0, 0.6], footR: [-0.3, 0.06, 0, 0.6] }
      : { lean: 0.42, nod: -0.35, hip: [0, -0.1, 0], R: KNUCKLE(-0.1, 1), L: KNUCKLE(-0.1, -1), footL: [0.22, 0, 0], footR: [0.22, 0, 0] }) } as Key));
    const end = 2 + long;
    await goes(a, dest, [
      { at: 2, hip: [-0.2, -0.2, 0], lean: 0.5, nod: -0.35, R: KNUCKLE(0.45, 1), L: KNUCKLE(0.45, -1) }, ...run,
      bite ? { at: end + 1, up: 0, hip: [0.1, -0.1, 0], lean: 0.6, nod: 0.1, R: KNUCKLE(0.6, 1), L: KNUCKLE(0.6, -1), footL: [0, 0, 0], footR: [-0.1, 0, 0], ease: 'line' } as Key : { at: end + 1, up: 0, hip: [0.12, -0.12, 0], turn: 0.45, twist: 0.3, lean: 0.4, side: -0.15, nod: -0.2, R: KNUCKLE(-0.2, 1, 0.5), L: { p: [0.5, 0.8, -0.35], way: [1, 0, 0], free: true }, footL: [0.25, 0, 0], footR: [-0.1, 0, 0], ease: 'line' } as Key,
      ...(bite ? [{ at: end + 2, look: 0.35 }, { at: end + 3, look: -0.35 }] as Key[] : []), { at: end + 4, look: 0 }, { at: end + 8, rest: true },
    ], [2, end], end + 1, { on: { [end + 1]: () => { void a.view.shake(1); wounds(a, 1.4, 0.4); dustAt(a, 0.3, 0.3); }, ...Object.fromEntries(Array.from({ length: Math.ceil(long / 4) }, (_, i) => [3 + i * 4, () => dustAt(a, 0.3)])) } });
  }) as Move,
});
const farthest = ({ u, tiles, to }: Act) => tiles.reduce((far, t) => (farTo(u, t) > farTo(u, far) ? t : far), to);
/** The shield is on its right arm. */
const discus = (over: boolean) => ({
  'windup shield': waits([over
    ? { at: 5, hip: [-0.1, -0.02, 0], lean: -0.22, twist: 0.3, R: { p: [-0.05, 1.6, 0.5], way: [0, 1, 0], free: true }, footL: [0.12, 0, 0] }
    : { at: 5, hip: [-0.06, -0.14, 0], turn: 0.4, twist: 0.7, lean: 0.14, R: { p: [-0.35, 0.85, 0.75], way: [-0.6, 0, 0.8], free: true }, footL: [0.14, 0, 0], footR: [-0.12, 0, 0] }, { at: 7 }]),
  shield: (async (a) => {
    const { view, u, land } = a;
    const end = farthest(a);
    faceTo(u, end);
    let gone: Promise<unknown> | undefined;
    await act(view, u, over ? [
      { at: 3, hip: [-0.1, -0.02, 0], lean: -0.26, twist: 0.35, R: { p: [-0.05, 1.6, 0.5], way: [0, 1, 0], free: true }, footL: [0.12, 0, 0] }, { at: 4 },
      { at: 6, go: 0.06, hip: [0.06, -0.14, 0], lean: 0.42, nod: -0.2, twist: -0.3, R: { p: [0.75, 0.9, 0.3], way: [1, -0.3, 0], free: true }, footL: [0.28, 0, 0], ease: 'in' }, { at: 8 }, { at: 12, rest: true },
    ] : [
      { at: 3, hip: [-0.06, -0.14, 0], turn: 0.45, twist: 0.8, lean: 0.14, R: { p: [-0.35, 0.85, 0.75], way: [-0.6, 0, 0.8], free: true }, footL: [0.14, 0, 0], footR: [-0.12, 0, 0] }, { at: 4 },
      { at: 6, go: 0.06, hip: [0.06, -0.14, 0], turn: -0.1, twist: -0.1, lean: 0.24, R: { p: [0.7, 0.95, 0.35], way: [1, 0, 0], free: true }, footL: [0.28, 0, 0], ease: 'in' },
      { at: 7, turn: -0.35, twist: -0.6, R: { p: [0.5, 1.0, -0.2], way: [0.6, 0, -0.8], free: true }, ease: 'line' }, { at: 9 }, { at: 13, rest: true },
    ], { on: { 6: () => {
      // It leaves the arm as it sets off.
      view.stance(u.id, 'dropped');
      void view.shake(0.4);
      gone = view.glide({ x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 }, end, 'shield').then(() => { wounds(a, 1.2); return land(); });
    } } });
    await gone;
  }) as Move,
  return: (async (a) => {
    const { view, u, land } = a;
    const from = farthest(a);
    faceTo(u, from);
    let back: Promise<unknown> | undefined;
    await act(view, u, [
      // Calls it with an open hand.
      { at: 3, hip: [-0.02, -0.06, 0], lean: 0.05, twist: -0.3, R: { p: [0.62, 1.05, 0.35], way: [1, 0, 0], free: true }, ease: 'out' }, { at: 4 },
    ], { keep: true, on: { 3: () => { view.setDropped([]); back = view.glide(from, { x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 }, 'shield').then(() => { wounds(a, 1); }); } } });
    await back;
    void view.shake(0.4);
    const landing = land();
    await act(view, u, [{ at: 1, hip: [-0.14, -0.12, 0], lean: -0.1, twist: 0.3, R: { p: [0.3, 1.0, 0.6], way: [1, 0, 0], free: true }, footR: [-0.12, 0, 0], ease: 'line' }, { at: 2 }, { at: 6, rest: true }]);
    await landing;
  }) as Move,
});

// The Twins: eggs with arms and very short legs.

/** Turns over and over as it flies, about its middle, and lands the right way up. */
const tumbling = (frames: number, turns: number, high: number, from: number): Key[] => Array.from({ length: frames }, (_, i): Key => {
  const k = (i + 1) / frames;
  const a = k * turns * Math.PI * 2;
  return { at: from + i + 1, ease: 'line', go: -Math.sin(a) * 0.85, up: 0.85 * (1 - Math.cos(a)) + Math.sin(k * Math.PI) * high, fall: [a, 0, 0], b: { armR: [-0.5, 0.4], armL: [-0.5, 0.4], splay: 0.1 } };
});
const eggLeap = (belly: boolean) => ({
  'windup leap': waits([{ at: 3, tall: 0.84, b: { at: [-0.03, 0, 0], tip: 0.1, armR: [0, -0.8], armL: [0, -0.8] }, ease: 'out' }, { at: 5, tall: 0.8 }, { at: 6, tall: 0.84 }]),
  leap: ((a) => goes(a, a.path[0]!, belly ? [
    { at: 2, tall: 0.8, b: { armR: [0, -0.8], armL: [0, -0.8], tip: 0.1 } },
    { at: 4, tall: 1.08, up: 0.9, fall: [0.3, 0, 0], b: { armR: [-0.7, 0.8], armL: [-0.7, 0.8] }, ease: 'out' },
    { at: 6, up: 1.1, fall: [0.6, 0, 0] },
    // Flat on the front, and it is nearly all front.
    { at: 8, tall: 1, go: -0.75, up: 0.42, fall: [1.35, 0, 0], ease: 'in' }, { at: 9, up: 0.52, fall: [1.25, 0, 0] }, { at: 10, up: 0.42, fall: [1.35, 0, 0], ease: 'in' },
    { at: 12 }, { at: 14, go: 0, up: 0.05, fall: [0.3, 0, 0], b: { armR: [0, 0.3], armL: [0, 0.3] } }, { at: 15, up: 0, fall: [-0.1, 0, 0] }, { at: 18, rest: true },
  ] : [
    { at: 2, tall: 0.8, b: { armR: [0, -0.8], armL: [0, -0.8], tip: 0.1 } }, ...tumbling(6, 1, 0.9, 2),
    { at: 8.01, go: 0, up: 0, fall: [0, 0, 0], ease: 'line' }, { at: 9, tall: 0.78, b: { armR: [-0.6, -0.4], armL: [-0.6, -0.4], splay: 0 }, ease: 'out' }, { at: 11, tall: 1.06 }, { at: 13, rest: true },
  ], [2, 8], 8, { on: { 2: () => dustAt(a, 0.3), 8: () => slam(a, 1.5) } })) as Move,
});
const partner = {
  'windup fastball': waits([{ at: 3, b: { turn: 0.2, armR: [0.3, 0.3], armL: [0.3, 0.3] } }, { at: 5, b: { turn: 0 } }]),
  throw: (async (a) => {
    const { view, u, target, path, land } = a;
    if (!target) return;
    faceTo(u, a.to);
    const dest = path[0]!;
    const start = { x: target.body.position.x, z: target.body.position.z };
    // Picks the other one up.
    await act(view, u, [{ at: 3, tall: 0.86, b: { tip: 0.2, armR: [0.4, -0.3], armL: [0.4, -0.3] }, ease: 'out' }, { at: 4 }, { at: 6, tall: 1.04, b: { tip: -0.2, armR: [0.4, 0.7], armL: [0.4, 0.7] }, ease: 'out' }], { keep: true, each: (f) => { if (f > 4) target.body.position.y = 0.35 * (f - 4); } });
    // Round to face where it is going.
    const [from, to] = [u.body.rotation.y, -Math.atan2(dest.y + 0.5 - u.body.position.z, dest.x + 0.5 - u.body.position.x)];
    const by = Math.atan2(Math.sin(to - from), Math.cos(to - from));
    const reach = Math.hypot(start.x - u.body.position.x, start.z - u.body.position.z);
    const round = by;
    const at0 = Math.atan2(start.z - u.body.position.z, start.x - u.body.position.x);
    await view.tween(120 + Math.abs(round) * 110, (t) => {
      const k = Math.floor(t * 8) / 8;
      u.body.rotation.y = from + round * k;
      target.body.position.set(u.body.position.x + Math.cos(at0 - round * k) * reach * 0.8, 0.7, u.body.position.z + Math.sin(at0 - round * k) * reach * 0.8);
      target.shadow.position.set(target.body.position.x, 0.012, target.body.position.z);
    });
    u.body.rotation.y = to;
    let landing: Promise<unknown> | undefined;
    await act(view, u, [{ at: 1, go: 0.1, b: { tip: 0.25, armR: [0.1, 0], armL: [0.1, 0], footL: [0.2, 0, 0] }, ease: 'line' }, { at: 4 }, { at: 7, go: 0, rest: true }], { on: { 1: () => {
      const far = { x: target.body.position.x, z: target.body.position.z };
      target.body.rotation.y = to;
      landing = (async () => {
        await view.tween(420, (t) => {
          view.place(target, far.x - 0.5 + (dest.x + 0.5 - far.x) * t, far.z - 0.5 + (dest.y + 0.5 - far.z) * t);
          const turn = Math.floor(t * 5) / 5 * Math.PI * 2;
          strike(target, { fall: [turn, 0, 0], b: { armR: [-0.5, 0.4], armL: [-0.5, 0.4] } }, true);
          target.pose.held = true;
          const f = facing(target);
          target.body.position.x -= f.x * Math.sin(turn) * 0.85;
          target.body.position.z -= f.z * Math.sin(turn) * 0.85;
          target.body.position.y = 0.7 * (1 - t) + Math.sin(t * Math.PI) * 0.6 + 0.85 * (1 - Math.cos(turn));
        });
        view.place(target, dest.x, dest.y);
        view.effects.dust(dest.x, dest.y, 0.6);
        void view.shake(1.4);
        await act(view, target, [{ at: 0, fall: [0, 0, 0], tall: 0.78 }, { at: 2, tall: 1.06 }, { at: 4, rest: true }]);
      })();
    } } });
    await landing;
    // It is there already, so this only says whom it hurt.
    await land();
  }) as Move,
  fastball: (async (a) => { wounds(a, 1.2, 0.5); await Promise.all([a.land(), act(a.view, a.u, [{ at: 2, b: { armR: [0, 0.7], armL: [0, 0.7], tip: -0.1 }, up: 0.12 }, { at: 3, up: 0 }, { at: 7, rest: true }])]); }) as Move,
};

// The Foreman. The hammer is in the left hand and the keg on the right shoulder.

const HAMMER_UP: Key = { at: 3, hip: [-0.06, 0, 0], turn: -0.2, twist: -0.35, lean: -0.2, footL: [0.12, 0, -0.03], footR: [-0.1, 0, 0.04], L: { p: [-0.1, 1.5, -0.34], way: [-0.6, 0.8, 0], free: true }, elbowL: [0.2, 0.1, -1], ease: 'out' };
const overhead = {
  'windup smash': waits([{ at: 2, lean: 0.16, L: { p: [0.32, 0.8, -0.38], way: [0.8, -0.3, 0], free: true } }, { ...HAMMER_UP, at: 6, ease: 'soft' }, { at: 8, lean: -0.24 }]),
  smash: ((a) => does(a, [
    HAMMER_UP, { at: 4, lean: -0.28 },
    { at: 6, go: -0.4, hip: [0.04, -0.2, 0], turn: 0.1, twist: 0.3, lean: 0.46, nod: 0.05, footL: [-0.1, 0, -0.03], footR: [-0.42, 0, 0.04, 0.4], L: { p: [0.56, 0.5, -0.16], way: [0.94, -0.34, 0.05], free: true }, ease: 'in' },
    { at: 7, hip: [0.04, -0.24, 0], lean: 0.5 },
    // It rings, all the way up the arm.
    { at: 8, L: { p: [0.54, 0.56, -0.17], way: [0.95, -0.24, 0.05], free: true } }, { at: 10 }, { at: 14, rest: true },
  ], 6, { trail: [{ side: 'L', from: 4, to: 6, root: 0.55 }], on: { 6: () => { const p = tipOf(a.u, 'L'); a.view.effects.spray('spark', 24, p.x, 0.15, p.z, 0, 2, 0, 2.2, 0.5); slam(a, 1.8); } } })) as Move,
};
const WOUND: Key = { at: 3, hip: [-0.06, -0.12, 0], turn: -0.45, twist: -0.6, lean: 0.1, footL: [0.12, 0, 0], footR: [-0.14, 0, 0.03], L: { p: [-0.4, 0.8, -0.42], way: [-0.8, -0.35, -0.4], free: true }, ease: 'out' };
const roundhouse = {
  'windup smash': waits([{ ...WOUND, at: 6, ease: 'soft' }, { at: 8, twist: -0.66 }]),
  smash: ((a) => does(a, [
    WOUND, { at: 4, twist: -0.7 },
    // Right over the top, like driving a stake.
    { at: 5, turn: -0.2, twist: -0.3, lean: -0.1, hip: [-0.02, 0, 0], L: { p: [-0.1, 1.5, -0.42], way: [-0.2, 1, 0], free: true }, ease: 'line' },
    { at: 7, go: -0.38, hip: [0.02, -0.26, 0], turn: 0.25, twist: 0.45, lean: 0.48, nod: 0, footL: [-0.1, 0, 0], footR: [-0.44, 0, 0.03, 0.6], L: { p: [0.5, 0.46, -0.05], way: [0.93, -0.33, 0.15], free: true }, ease: 'in' },
    { at: 10 }, { at: 14, rest: true },
  ], 7, { trail: [{ side: 'L', from: 4, to: 7, root: 0.55 }], on: { 7: () => { const p = tipOf(a.u, 'L'); a.view.effects.spray('spark', 24, p.x, 0.15, p.z, 0, 2, 0, 2.2, 0.5); slam(a, 1.8); } } })) as Move,
};
const shrugsKeg = (over: boolean): Move => async (a) => {
  const { view, u, to, land } = a;
  faceTo(u, to);
  let gone: Promise<unknown> | undefined;
  const from = () => u.body.position.clone().add({ x: facing(u).x * 0.35 - facing(u).z * 0.4, y: u.height * 0.85, z: facing(u).z * 0.35 + facing(u).x * 0.4 } as Vector3);
  await act(view, u, over ? [
    { at: 3, hip: [-0.06, -0.14, 0], lean: -0.14, side: 0.1, twist: 0.3, footL: [0.12, 0, 0], ease: 'out' }, { at: 4 },
    { at: 5, hip: [0.05, -0.04, 0], lean: 0.3, side: -0.05, twist: -0.35, footL: [0.24, 0, 0], footR: [0, 0, 0.03, 0.4], R: { p: [0.5, 1.4, 0.2], free: true }, ease: 'line' }, { at: 7 }, { at: 11, rest: true },
  ] : [
    // Up off the shoulder with the knees, and the fist does the rest.
    { at: 2, hip: [0, -0.18, 0], lean: 0.1, ease: 'out' }, { at: 4, hip: [0, 0.02, 0], lean: -0.08, side: -0.1, ease: 'line' },
    { at: 6, twist: -0.4, lean: 0.24, hip: [0.05, -0.08, 0], R: { p: [0.58, 1.18, 0.1], free: true }, footL: [0.18, 0, 0], ease: 'line' }, { at: 8 }, { at: 12, rest: true },
  ], { on: { [over ? 5 : 6]: () => { void view.shake(0.3); gone = land(from()); } } });
  await gone;
};
const elbow: Move = (a) => does(a, stretch(a, [
  { at: 2, hip: [-0.06, -0.08, 0], turn: 0.3, twist: 0.3, lean: 0, footL: [0.1, 0, 0], L: { p: [-0.1, 1.02, -0.46], way: [-0.25, 0.95, -0.15], free: true }, ease: 'out' }, { at: 3 },
  { at: 5, go: -0.12, hip: [0.12, -0.12, 0], turn: 0.7, twist: 0.3, lean: 0.12, side: -0.3, footL: [0.1, 0, 0], footR: [-0.2, 0, 0, 0.4], ease: 'in' }, { at: 7 }, { at: 11, rest: true },
], 5), 5, { on: { 5: () => { void a.view.shake(0.7); wounds(a, 0.6, 0.4); } } });

// How the two that nobody else is built like go down.

const legsGive: Move = async (a) => {
  const { view, u } = a;
  wounds({ ...a, hits: [], target: u }, 1.5);
  await act(view, u, [
    { at: 0, b: { at: [-0.06, 0, 0], tip: -0.15, headTip: -0.4, armR: [-0.4, 0.5], armL: [-0.4, 0.5] } },
    { at: 3, b: { at: [0.02, -0.3, 0], roll: 0.2, headTip: 0.1, armR: [0, -0.2], armL: [0, -0.2], footR: [0, 0, 0.12] }, ease: 'in' },
    { at: 5, b: { roll: -0.12, headTip: -0.5, at: [0, -0.26, 0] } },
    { at: 8, b: { at: [0.05, -0.62, 0], roll: 0.24, tip: 0.12, headTip: 0.6, tail: [0.35, 0], armR: [0.2, -0.7], armL: [0.3, -0.7], footR: [0.1, 0, 0.2], footL: [0.1, 0, -0.2] }, ease: 'in' },
    { at: 9, b: { at: [0.05, -0.58, 0] } }, { at: 10, b: { at: [0.05, -0.63, 0] } }, { at: 14, b: { headTip: 0.7 } },
  ], { keep: true, on: { 3: () => dustAt(a, 0.3), 8: () => { dustAt(a, 0.8, 0.3); dustAt(a, 0.8, -0.6); void view.shake(1.6); const p = mouthOf(u); view.effects.spray('ichor', 30, p.x, 0.4, p.z, 0, 2, 0, 1.8, 0.9); } } });
  await dissolve(view, u, 700);
};
const machineTopples: Move = async (a) => {
  const { view, u } = a;
  const { x, z } = u.body.position;
  const spark = (much: number) => () => { view.effects.spray('spark', 14 * much, x, 0.8, z, 0, 1.5, 0, 2, 0.5); view.effects.puff(x, 1, z, 0.35, 1, 0.4); };
  await act(view, u, [
    { at: 0, b: { tip: -0.1, headTip: -0.25 } }, { at: 2, b: { roll: 0.12, at: [0, -0.06, 0.04], headTip: 0.1, armR: [0, 0.8] } }, { at: 4, b: { roll: -0.14, at: [0, -0.1, -0.04], armR: [-0.5, 0.4] } },
    { at: 6, fall: [0.12, -0.2, 0], b: { roll: -0.1, headTip: -0.2 } },
    { at: 9, fall: [0.1, -1.42, 0], up: 0.24, aside: 0.35, b: { armR: [-0.6, 0.8] }, ease: 'in' }, { at: 10, fall: [0.1, -1.34, 0] }, { at: 11, fall: [0.1, -1.42, 0] }, { at: 15 },
  ], { keep: true, on: { 1: spark(1), 4: spark(1), 9: () => { spark(2)(); void view.shake(1.6); dustAt(a, 0.8); } } });
  await dissolve(view, u, 700);
};

export const bosses = {
  royalSpit, pumpedSpit, layOne: layEggs(false), layQuick: layEggs(true), diveScythes: dive(true), diveSting: dive(false),
  takeAim, wholeSide, fromTheSaddle, kneels, conducts: barrage(false), stamps: barrage(true), lungeLow: lunge(true), lungeHigh: lunge(false), points, tantrum,
  punch, poundLine, quakeJump: quake(true), drumroll: quake(false), ram: bound(false), savage: bound(true), discusSide: discus(false), discusOver: discus(true),
  bellyFlop: eggLeap(true), somersault: eggLeap(false), heaves: partner, overhead, roundhouse, kegOver: shrugsKeg(true), kegPunched: shrugsKeg(false), elbow, legsGive, machineTopples,
};
