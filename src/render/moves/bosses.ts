/** What the bosses do. */
import { Vector3 } from 'three';
import type { Vec } from '../../engine/types';
import { type Pose4, skeletonOf } from '../rig';
import type { UnitView } from '../view';
import { act, sternOf, comesRound, faceTo, facing, farTo, handOf, type Key, mouthOf, nearestTo, strike, tipOf } from './act';
import { does, dustAt, dustOn, goes, spits, stretch, waits, wounds } from './foes';
import { drops, spins } from '../disco';
import { castAnchor, tearsFree, volley } from '../haul';
import { bodyOf, shoot } from './hits';
import { goesLimp } from './hurt';
import { hurled } from './shared';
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
type Laying = 'one' | 'quick' | 'ring' | 'flick';
/** Four ways to do it, because the user has still to say which. */
const layEggs = (how: Laying): Move => async (a) => {
  const { view, u, tiles, land } = a;
  const one = async (t: Vec) => {
    const from = sternOf(u);
    from.y = Math.max(0.2, from.y);
    view.effects.spray('ichor', 6, from.x, from.y, from.z, 0, 0.8, 0, 1, 0.5);
    view.noise?.('egg');
    await view.lob(u, t, 'egg', how === 'flick' ? 1.1 : 0.4, from);
    view.effects.splash(t.x, t.y, 'acid');
  };
  // There is only one of them to be seen flying at a time.
  let queue = Promise.resolve();
  const lay = (i: number) => () => { const t = tiles[i]; if (t) queue = queue.then(() => one(t)); };
  const strain = (at: number, more: Pose4 = {}): Key[] => [
    { at: at + 1, b: { ...more, at: [0, 0.02, 0], tail: [-0.38, 0], tip: -0.08, headTip: -0.3, armR: [-0.2, 0.3], armL: [-0.2, 0.3] } },
    { at: at + 2, b: { ...more, at: [0.02, -0.14, 0], tail: [-0.08, 0], tip: 0.06, headTip: 0.25, armR: [0.1, -0.35], armL: [0.1, -0.35] }, ease: 'line' },
  ];
  const start = u.body.rotation.y;
  if (how === 'ring') {
    // Turns her back on each tile in turn.
    for (const [i, t] of tiles.slice(0, 3).entries()) {
      const { x, z } = u.body.position;
      await comesRound(view, u, { x: 2 * x - t.x - 1, y: 2 * z - t.y - 1 }, 4);
      await act(view, u, [...strain(0), { at: 4 }, { at: 5, b: { tail: [-0.2, 0], headTip: 0 } }], { keep: true, on: { 2: lay(i) } });
      await queue;
    }
    const { x, z } = u.body.position;
    await comesRound(view, u, { x: x - 0.5 + Math.cos(start), y: z - 0.5 - Math.sin(start) }, 4);
    await act(view, u, [{ at: 3, rest: true }]);
  } else if (how === 'flick') {
    // Curls the tail up over her back, and throws them out one after another like a catapult.
    await act(view, u, [
      { at: 3, b: { at: [-0.04, -0.12, 0], tail: [0.35, 0], tip: -0.05 }, ease: 'out' }, { at: 4 },
      ...[0, 1, 2].flatMap((i): Key[] => [{ at: 6 + i * 4, b: { at: [0.02, 0.02, 0], tail: [-1.15, (i - 1) * 0.3], tip: 0.14, headTip: 0.2, armR: [0.1, -0.3], armL: [0.1, -0.3] }, ease: 'in' }, { at: 8 + i * 4, b: { at: [-0.04, -0.1, 0], tail: [0.2, 0], tip: -0.04, headTip: -0.1 } }]),
      { at: 21, rest: true },
    ], { on: { 6: lay(0), 10: lay(1), 14: lay(2) } });
  } else {
    const step = how === 'quick' ? 3 : 7;
    await act(view, u, [
      { at: 2, b: { at: [0, -0.1, 0], armR: [0.1, -0.35], armL: [0.1, -0.35], tail: [-0.2, 0] }, ease: 'out' },
      ...[0, 1, 2].flatMap((i): Key[] => (how === 'quick' ? strain(2 + i * step) : [
        // Shakes with it before each one comes.
        { at: 3 + i * step, b: { roll: 0.05, tail: [-0.3, 0.1], headTip: -0.15 } }, { at: 4 + i * step, b: { roll: -0.05, tail: [-0.32, -0.1] } }, { at: 5 + i * step, b: { roll: 0.05, tail: [-0.36, 0.1] } }, ...strain(5 + i * step, { roll: 0 }),
      ])),
      { at: 8 + step * 3, rest: true },
    ], { on: Object.fromEntries([0, 1, 2].map((i) => [(how === 'quick' ? 4 : 7) + i * step, lay(i)])) });
  }
  await queue;
  for (const t of tiles.slice(3)) view.effects.splash(t.x, t.y, 'acid');
  await land();
};
const dive = {
  'windup dive': waits([{ at: 3, b: { at: [-0.05, -0.16, 0], tip: -0.12, headTip: 0.1, tail: [0.1, 0] }, ease: 'out' }, { at: 5, b: { at: [-0.05, -0.2, 0] } }]),
  dive: ((a) => goes(a, a.path[0]!, [
    { at: 2, b: { at: [-0.05, -0.2, 0], tip: -0.12, headTip: 0.1 } },
    { at: 4, up: 1.1, b: { at: [0, 0, 0], tip: -0.35, tail: [-0.3, 0], armR: [-0.3, 0.5], armL: [-0.3, 0.5] }, ease: 'out' },
    { at: 7, up: 1.7, b: { tip: 0, headTip: 0.3 } },
    // Sting first.
    ...([{ at: 9, up: 0.7, b: { tip: -0.55, tail: [-0.75, 0], armR: [-0.4, 0.5], armL: [-0.4, 0.5] }, ease: 'in' }, { at: 10, up: 0, b: { at: [0, -0.1, 0], tip: -0.4, tail: [-0.5, 0], headTip: 0.4 }, ease: 'line' }] as Key[]),
    { at: 12, b: { at: [0, -0.2, 0] } }, { at: 16, rest: true },
  ], [2, 10], 10, { on: { 2: () => dustAt(a, 0.5), 10: () => slam(a, 1.6) } })) as Move,
};

// The Commander: a small person on top of a big machine.

const cannonArm = (keys: Key[], at: number): Move => async (a) => {
  const { view, u, to, target, land } = a;
  faceTo(u, to);
  let shot: Promise<unknown> | undefined;
  await act(view, u, keys, { on: { [at]: () => { void view.shake(0.3); shot = shoot(view, u, 'L', bodyOf(target, to), { size: 1.4, smoke: 1.2, thick: 0.7, brass: false }).then(() => { wounds(a, 1.1); return land(); }); } } });
  await shot;
};
const wholeSide = cannonArm([
  // The little man stands up straight, sabre in the air, and brings it down: fire. The machine jumps to it.
  { at: 3, b: { headTip: -0.16, head: [0, 0.04, 0], armR: [-0.1, 1.15], turn: 0.12, L: [-0.05, 0.02, 0] }, ease: 'out' }, { at: 6, b: { headTip: -0.22, armR: [-0.15, 1.25] } },
  { at: 7, b: { headTip: 0.28, head: [0.03, 0, 0], armR: [0.15, -0.25], turn: -0.1, L: [0.06, 0, 0] }, ease: 'line' },
  { at: 8, go: -0.1, b: { turn: -0.28, headTurn: 0.4, headTip: -0.2, head: [-0.02, 0, 0], L: [-0.14, 0, 0], roll: 0.1, armR: [0.1, 0.3] }, ease: 'line' },
  // Nearly falls off, and pretends that he did not.
  { at: 10, b: { headTip: 0.16, headTurn: 0.1, roll: -0.03, armR: [0.5, 0.6] } }, { at: 12, b: { headTip: -0.12, headTurn: 0, armR: [0, 0.2] } }, { at: 15, go: 0, rest: true },
], 7);
const kneels: Move = (a) => does(a, stretch(a, [
  // The machine brings him down to you.
  { at: 3, b: { at: [0.04, -0.26, 0], tip: 0.1, armR: [-0.1, 0.5], headTip: 0, footR: [-0.1, 0, 0], footL: [0.2, 0, 0] }, ease: 'out' }, { at: 4, b: { armR: [-0.2, 0.6] } },
  { at: 5, b: { at: [0.16, -0.3, 0], tip: 0.2, headTip: 0.3, armR: [0.1, -0.4], R: [0.08, 0, 0] }, ease: 'line' },
  { at: 7 }, { at: 9, b: { at: [0, -0.1, 0], tip: 0, headTip: -0.1, armR: [0, 0.4], R: [0, 0, 0] } }, { at: 13, rest: true },
], 5), 5, { on: { 5: () => wounds(a, 1.1), 9: () => wounds(a, 0.4) } });
const RAISED: Pose4 = { headTip: -0.1, armR: [0, 0.9], at: [0, 0.02, 0] };
/** One wave of the sabre for each shell, and it lands as the sabre comes down. */
const conducts = {
  'windup barrage': waits([{ at: 2, b: { headTip: 0.1, armR: [0, -0.2] } }, { at: 5, b: RAISED }, { at: 7, b: { ...RAISED, armR: [0, 1.0] } }]),
  barrage: (async (a) => {
    const { view, u, tiles, land } = a;
    faceTo(u, { x: tiles.reduce((s, t) => s + t.x, 0) / tiles.length, y: tiles.reduce((s, t) => s + t.y, 0) / tiles.length });
    const [first, gap] = [5, 4];
    // All over it, one after another.
    const six = Array.from({ length: 6 }, (_, i) => tiles[Math.floor(((((i * 5) % 6) + 0.5) * tiles.length) / 6)]!);
    const falling: Promise<unknown>[] = [];
    let landing: Promise<unknown> | undefined;
    const drop = (i: number) => () => {
      const t = six[i]!;
      // It takes a pose and a half to come down.
      falling.push(view.wait(36).then(() => view.fall(t)).then(() => {
        view.effects.shell(t.x, t.y);
        view.noise?.('shell');
        void view.shake(0.5 + i * 0.12);
        if (i < 5) return;
        view.effects.char(tiles);
        wounds(a, 1.3, 0.6);
        landing = land();
      }));
    };
    const wave = (i: number): Key[] => {
      const at = first + i * gap;
      const s = i % 2 ? -1 : 1;
      const big = i === 5;
      return [
        { at: at - 2, b: { headTip: big ? -0.22 : -0.1, headTurn: -0.22 * s, armR: [-0.45 * s, big ? 1.25 : 0.95] }, ease: 'out' },
        { at, b: { headTip: big ? 0.3 : 0.16, headTurn: 0.22 * s, armR: [0.4 * s, big ? -0.7 : -0.35], at: [0, -0.03, 0] }, ease: 'in' },
        { at: at + 1, b: { at: [0, 0, 0] } },
      ];
    };
    const last = first + 5 * gap;
    await act(view, u, [{ at: 1, b: RAISED }, ...[0, 1, 2, 3, 4, 5].flatMap(wave), { at: last + 4 }, { at: last + 8, rest: true }], { on: Object.fromEntries([0, 1, 2, 3, 4, 5].flatMap((i): [number, () => void][] => [
      // Heard two poses before it is seen, and its whistle is as long as that.
      [first + i * gap - 4, () => view.noise?.('whistle')],
      [first + i * gap - 2, drop(i)],
    ])) });
    await Promise.all(falling);
    await landing;
  }) as Move,
};
/** Across several tiles in long strides. */
const strides = (from: number, long: number, pose: Pose4): Key[] => Array.from({ length: long }, (_, i): Key => {
  const left = Math.floor(i / 2) % 2 === 0;
  return { at: from + i + 1, ease: 'line', up: i % 2 ? 0 : 0.06, b: { ...pose, roll: left ? 0.08 : -0.08, footL: left ? [0.3, i % 2 ? 0 : 0.14, 0] : [-0.25, 0, 0], footR: left ? [-0.25, 0, 0] : [0.3, i % 2 ? 0 : 0.14, 0] } };
});
/** Crouched right down, and it runs like that. */
const lunge = {
  'windup lunge': waits([{ at: 4, b: { at: [-0.1, -0.24, 0], tip: 0.06, armR: [-0.1, 0.3] }, ease: 'out' }, { at: 6 }]),
  lunge: (async (a) => {
    const dest = a.path[0]!;
    const far = farTo(a.u, dest);
    const long = Math.max(4, Math.round(far * 2.2));
    const pose: Pose4 = { at: [0.05, -0.2, 0], tip: 0.16, headTip: 0.05, armR: [0.1, -0.25] };
    const end = 3 + long;
    await goes(a, dest, [
      { at: 2, b: { at: [-0.1, -0.26, 0], tip: 0.06 } }, { at: 3 }, ...strides(3, long, pose),
      { at: end + 1, up: 0, b: { at: [0.1, -0.16, 0], roll: 0, tip: 0.2, headTip: 0.3, armR: [0.2, -0.5], R: [0.06, 0, 0], footL: [0.2, 0, 0], footR: [-0.15, 0, 0] }, ease: 'line' },
      { at: end + 3, b: { at: [0, -0.06, 0], tip: -0.08, headTip: 0.12 } }, { at: end + 7, rest: true },
    ], [3, end], end + 1, { on: { [end + 1]: () => { wounds(a, 1.4); void a.view.shake(0.7); }, ...Object.fromEntries(Array.from({ length: Math.floor(long / 2) }, (_, i) => [4 + i * 2, () => dustAt(a, 0.2)])) } });
  }) as Move,
};
const tantrum: Move = ({ view, u }) => act(view, u, [{ at: 1, b: { headTip: -0.05, armR: [0, 0.7] } }, ...[2, 4, 6].flatMap((f): Key[] => [{ at: f, b: { headTip: 0.18, armR: [0.1, -0.5], head: [0, -0.02, 0] }, ease: 'line' }, { at: f + 1, b: { headTip: 0, armR: [0, 0.6], head: [0, 0.05, 0] } }]), { at: 8, b: { head: [0, 0, 0], headTip: 0.15, armR: [0, -0.3] }, ease: 'line' }, { at: 11, rest: true }]);

// The Warden: a dog made of stone, on its knuckles.

/** The shield stands upright and faces ahead. It hangs in his right hand, which is a third of the way up it. */
const SHIELD = (x: number, y: number, z: number): NonNullable<Key['R']> => ({ p: [x, y, z], way: [1, 0, 0], edge: [0, 1, 0], free: true });
/** Where the left hand takes the other edge of it. */
const EDGE: [number, number, number] = [0.04, 0.24, -0.3];
/** The empty hand goes back past his ribs, and then all of him goes after it. The feet hardly move, so nothing slides. */
const COILED: Key = { at: 3, hip: [-0.1, -0.14, 0], turn: -0.25, twist: -0.4, lean: 0.12, nod: -0.1, L: { p: [-0.28, 0.86, -0.56], free: true }, R: SHIELD(0.42, 0.42, 0.5), elbowL: [-1, 0.2, -0.5], footL: [-0.12, 0, 0], footR: [0.14, 0, 0], ease: 'out' };
const punch = {
  'windup thrust': waits([{ ...COILED, at: 5, ease: 'soft' }, { at: 7, hip: [-0.12, -0.15, 0], twist: -0.45 }]),
  thrust: ((a) => does(a, [
    { ...COILED, hip: [-0.12, -0.15, 0], twist: -0.45 }, { at: 4, twist: -0.52 },
    { at: 5, hip: [-0.17, -0.12, 0], turn: 0.1, twist: 0.2, lean: 0.06, nod: -0.05, L: { p: [0.4, 0.98, -0.24], free: true }, R: SHIELD(0.3, 0.42, 0.62), elbowL: [0, -0.2, -1], ease: 'line' },
    { at: 6, hip: [-0.15, -0.13, 0], twist: 0.26, L: { p: [0.43, 0.98, -0.22], free: true } },
    { at: 9 }, { at: 14, rest: true },
  ], 5, { on: { 5: () => { void a.view.shake(0.9); wounds(a, 1.3, 0.3); dustAt(a, 0.4, 0.8); } } })) as Move,
};
/** Up with it in both hands, and the bottom edge goes into the floor. */
const HOISTED: Key = { at: 3, hip: [-0.06, 0.03, 0], lean: -0.16, nod: 0.1, footL: [0.1, 0, 0], footR: [-0.08, 0, 0], R: SHIELD(0.42, 1.22, 0.24), both: 1, on: EDGE, elbowR: [-0.2, 0, 1], elbowL: [-0.2, 0, -1], ease: 'out' };
const quake = {
  'windup quake': waits([{ ...HOISTED, at: 5, ease: 'soft' }, { at: 7, hip: [-0.07, 0.04, 0] }]),
  quake: ((a) => does(a, [
    HOISTED, { at: 4, lean: -0.22, R: SHIELD(0.4, 1.28, 0.24) },
    { at: 6, hip: [0.02, -0.2, 0], lean: 0.3, nod: -0.3, R: SHIELD(0.56, 0.31, 0.2), ease: 'in' },
    { at: 7, hip: [0.02, -0.24, 0], lean: 0.34 },
    // It is stuck in there for a moment.
    { at: 11 }, { at: 12, lean: 0.26, R: SHIELD(0.54, 0.36, 0.2) }, { at: 16, both: 0, rest: true },
  ], 6, { on: { 6: () => {
    const { x, z } = facing(a.u);
    const p = a.u.body.position;
    a.view.effects.spray('chip', 26, p.x + x * 1.1, 0.08, p.z + z * 1.1, 0, 2.6, 0, 2.4, 0.8);
    slam(a, 2);
  } } })) as Move,
};
/** Head down behind it, both hands on it. */
const BEHIND: Key = { at: 0, lean: 0.36, nod: -0.25, R: SHIELD(0.68, 0.72, 0.18), both: 1, on: EDGE, elbowR: [-0.3, -0.4, 1], elbowL: [-0.3, -0.4, -1] };
const ram = {
  'windup lunge': waits([{ ...BEHIND, at: 4, hip: [-0.16, -0.16, 0], lean: 0.24, footL: [0.16, 0, 0], footR: [-0.2, 0, 0, 0.3], ease: 'out' }, { at: 5, footR: [-0.12, 0.08, 0, 0.3] }, { at: 6, hip: [-0.2, -0.18, 0], footR: [-0.24, 0, 0, 0.4], ease: 'in' }], { 6: (a) => dustAt(a, 0.25, -0.4) }),
  lunge: (async (a) => {
    const dest = a.path[0]!;
    const long = Math.max(6, Math.round(farTo(a.u, dest) * 2));
    const end = 2 + long;
    await goes(a, dest, [
      { ...BEHIND, at: 2, hip: [-0.18, -0.18, 0], lean: 0.3, footL: [0.16, 0, 0], footR: [-0.24, 0, 0, 0.4] },
      ...Array.from({ length: long }, (_, i): Key => {
        const left = Math.floor(i / 2) % 2 === 0;
        const mid = i % 2 === 1;
        const front: [number, number, number] = [mid ? 0.05 : 0.28, 0, 0];
        const back: [number, number, number, number] = [mid ? 0 : -0.3, mid ? 0.16 : 0.03, 0, mid ? 0.3 : 0.6];
        return { ...BEHIND, at: 3 + i, ease: 'line', up: mid ? 0.03 : 0, hip: [0.04, mid ? -0.08 : -0.14, 0], twist: left ? 0.1 : -0.1, footL: left ? front : back, footR: left ? back : front };
      }),
      // The shield goes on ahead, and he stops short enough for it not to go into you.
      { ...BEHIND, at: end + 1, up: 0, go: -0.26, twist: 0, hip: [0.12, -0.14, 0], lean: 0.44, R: SHIELD(0.8, 0.8, 0.18), footL: [0.24, 0, 0], footR: [-0.16, 0, 0, 0.4], ease: 'line' },
      { at: end + 3 }, { at: end + 5, go: -0.2, hip: [-0.06, -0.1, 0], lean: 0.1, R: SHIELD(0.56, 0.6, 0.24), footL: [0.1, 0, 0], footR: [0, 0, 0] }, { at: end + 9, go: 0, both: 0, rest: true },
    ], [2, end], end + 1, { on: { [end + 1]: () => { void a.view.shake(1.2); wounds(a, 1.4, 0.4); dustAt(a, 0.3, 0.3); }, ...Object.fromEntries(Array.from({ length: Math.ceil(long / 2) }, (_, i) => [3 + i * 2, () => { dustAt(a, 0.25); void a.view.shake(0.2); }])) } });
  }) as Move,
};
/** Out to the side and lying flat, so that it never comes near his body. */
const FLAT_OUT = (x: number, y: number, z: number, edge: [number, number, number]): NonNullable<Key['R']> => ({ p: [x, y, z], way: [0, 1, 0], edge, free: true });
/** The flying one was made 1.7 times as large as it was drawn. */
const sizeInHand = (u: UnitView) => ((skeletonOf(u.model.geometry)?.by ?? 1) * u.model.getWorldScale(new Vector3()).x) / 1.7;
const discus = {
  'windup shield': waits([
    { at: 3, hip: [0, -0.08, 0], twist: 0.15, R: FLAT_OUT(0.32, 0.7, 0.72, [0.5, 0, 1]) },
    { at: 6, hip: [-0.08, -0.16, 0], turn: 0.4, twist: 0.45, look: -0.6, lean: 0.12, footL: [0.16, 0, 0], footR: [-0.14, 0, 0.04], R: FLAT_OUT(-0.18, 0.82, 0.86, [-0.5, 0, 1]), L: { p: [0.42, 0.7, -0.4], free: true }, ease: 'soft' }, { at: 8, twist: 0.52 }]),
  shield: (async (a) => {
    const { view, u, land, tiles, hits, hurt } = a;
    const bounces = a.bounces?.length ? a.bounces : [tiles.reduce((far, t) => (farTo(u, t) > farTo(u, far) ? t : far), a.to)];
    const home = u.body.rotation.y;
    faceTo(u, bounces[0]!);
    let gone: Promise<unknown> | undefined;
    const waiting = new Set(hits);
    const shown: Promise<unknown>[] = [];
    const here = { x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 };
    const caught = new Vector3();
    const wrist = () => {
      // In front of him, on his right.
      const { x, z } = facing(u);
      return caught.set(u.body.position.x + x * 0.95 - z * 0.62, 1.15, u.body.position.z + z * 0.95 + x * 0.62);
    };
    await act(view, u, [
      { at: 3, hip: [-0.08, -0.16, 0], turn: 0.4, twist: 0.55, look: -0.6, lean: 0.12, footL: [0.16, 0, 0], footR: [-0.14, 0, 0.04], R: FLAT_OUT(-0.18, 0.82, 0.86, [-0.5, 0, 1]), L: { p: [0.42, 0.7, -0.4], free: true } }, { at: 4, twist: 0.6 },
      { at: 5, go: 0.03, hip: [0, -0.15, 0], turn: 0.2, twist: 0.2, look: -0.2, lean: 0.18, footL: [0.28, 0, 0], R: FLAT_OUT(0.4, 0.86, 0.95, [0.35, 0, 1]), ease: 'line' },
      { at: 6, go: 0.06, hip: [0.06, -0.14, 0], turn: -0.1, twist: -0.1, look: 0.1, lean: 0.24, R: FLAT_OUT(0.8, 0.9, 0.5, [1, 0, 0.4]), empty: [1, 0], ease: 'line' },
      { at: 7, turn: -0.3, twist: -0.4, R: FLAT_OUT(0.72, 0.95, 0.02, [1, 0, -0.6]), ease: 'line' }, { at: 9 },
      // Follows it with his eyes, one hand out for it.
      { at: 12, go: 0, hip: [-0.02, -0.1, 0], turn: 0.1, twist: 0.1, look: 0, lean: 0.06, footL: [0.16, 0, 0], footR: [-0.14, 0, 0], R: { p: [0.6, 1.0, 0.5], way: [1, 0, 0], edge: [0, 1, 0], free: true }, L: { p: [0.3, 0.5, -0.6], free: true }, elbowR: [-0.2, -1, 0.4] },
    ], { keep: true, on: { 6: () => {
      void view.shake(0.4);
      const out = handOf(u, 'R');
      gone = view.ricochet(here, bounces, (at) => {
        for (const h of waiting) {
          const who = view.units.get(h.target);
          if (!who || Math.hypot(who.body.position.x - at.x, who.body.position.z - at.z) > 0.6) continue;
          waiting.delete(h);
          wounds({ ...a, hits: [h], target: who }, 1.2);
          if (hurt) shown.push(hurt(h));
        }
      }, { out, back: () => { faceTo(u, bounces.at(-1)!); return wrist(); }, size: sizeInHand(u) });
    } } });
    await gone;
    // It is stone, and it is not slowing down for him.
    void view.shake(1.1);
    view.effects.spray('spark', 26, caught.x, caught.y, caught.z, 0, 1.2, 0, 3, 0.4);
    const landing = land();
    await act(view, u, [
      { at: 0, empty: [0, 0], R: SHIELD(0.6, 0.98, 0.5), L: { p: [0.3, 0.5, -0.6], free: true } },
      { at: 1, go: -0.12, hip: [-0.1, -0.12, 0], turn: 0.4, twist: 0.5, look: -0.7, lean: -0.24, R: { p: [0.1, 0.98, 0.72], way: [0.55, 0, 0.8], edge: [0, 1, 0], free: true }, L: { p: [0.35, 0.85, -0.6], free: true }, footL: [0.08, 0.06, 0], footR: [-0.2, 0, 0], ease: 'line' },
      { at: 3, go: -0.34, hip: [-0.06, -0.2, 0], twist: 0.6, lean: -0.05, R: { p: [-0.02, 0.86, 0.78], way: [0.4, 0, 0.9], edge: [0, 1, 0], free: true }, footL: [-0.14, 0, 0], footR: [-0.52, 0, 0], ease: 'out' },
      // Leans into it until it gives up.
      { at: 6, go: -0.36, hip: [0.02, -0.18, 0], turn: 0.1, twist: 0.1, look: -0.1, lean: 0.24, R: SHIELD(0.36, 0.7, 0.56) },
      { at: 8 }, { at: 11, go: -0.12, hip: [0, -0.08, 0], footL: [0, 0.05, 0], footR: [-0.2, 0, 0], lean: 0.1 }, { at: 14, rest: true },
    ], { on: { 1: () => dustAt(a, 0.4, -0.3), 3: () => dustAt(a, 0.35, -0.5) } });
    await Promise.all([landing, ...shown]);
    await comesRound(view, u, { x: here.x + Math.cos(home), y: here.y - Math.sin(home) }, 3);
  }) as Move,
};

// The Twins: eggs with arms and very short legs.

const bellyFlop = {
  'windup leap': waits([{ at: 3, tall: 0.84, b: { at: [-0.03, 0, 0], tip: 0.1, armR: [0, -0.8], armL: [0, -0.8] }, ease: 'out' }, { at: 5, tall: 0.8 }, { at: 6, tall: 0.84 }]),
  leap: ((a) => goes(a, a.path[0]!, [
    { at: 2, tall: 0.8, b: { armR: [0, -0.8], armL: [0, -0.8], tip: 0.1 } },
    { at: 4, tall: 1.08, up: 0.9, fall: [0.3, 0, 0], b: { armR: [-0.7, 0.8], armL: [-0.7, 0.8] }, ease: 'out' },
    { at: 6, up: 1.1, fall: [0.6, 0, 0] },
    // Flat on the front, and it is nearly all front.
    { at: 8, tall: 1, go: -0.75, up: 0.42, fall: [1.35, 0, 0], ease: 'in' }, { at: 9, up: 0.52, fall: [1.25, 0, 0] }, { at: 10, up: 0.42, fall: [1.35, 0, 0], ease: 'in' },
    { at: 12 }, { at: 14, go: 0, up: 0.05, fall: [0.3, 0, 0], b: { armR: [0, 0.3], armL: [0, 0.3] } }, { at: 15, up: 0, fall: [-0.1, 0, 0] }, { at: 18, rest: true },
    ], [2, 8], 8, { on: { 2: () => dustAt(a, 0.3), 8: () => { slam(a, 1.5); a.view.noise?.('twin'); } } })) as Move,
};
const partner = {
  'windup fastball': waits([{ at: 3, b: { turn: 0.2, armR: [0.3, 0.3], armL: [0.3, 0.3] } }, { at: 5, b: { turn: 0 } }]),
  throw: (async (a) => {
    const { view, u, target, path, land } = a;
    if (!target) return;
    faceTo(u, a.to);
    const dest = path[0]!;
    // Out of reach, the other one comes hopping: thrown from where it stood, it would look like a jump.
    const away = { x: target.body.position.x - u.body.position.x, z: target.body.position.z - u.body.position.z };
    const gap = Math.hypot(away.x, away.z);
    if (gap > 1.05) {
      const [was, near] = [target.body.position.clone(), 0.95 / gap];
      faceTo(u, { x: was.x - 0.5, y: was.z - 0.5 });
      faceTo(target, { x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 });
      await view.tween(340, (t) => {
        view.place(target, was.x - 0.5 + (u.body.position.x + away.x * near - was.x) * t, was.z - 0.5 + (u.body.position.z + away.z * near - was.z) * t);
        target.body.position.y = Math.sin(t * Math.PI) * 0.6;
      });
      view.effects.dust(target.body.position.x - 0.5, target.body.position.z - 0.5, 0.3);
    }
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
        view.noise?.('twin');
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

/** From where it lies behind him, right over the top. It is so heavy that it goes first and he goes after it. */
const LOW_HAMMER: NonNullable<Key['L']> = { p: [-0.26, 0.58, -0.46], way: [-0.93, -0.32, -0.1], edge: [0.32, -0.93, 0], free: true };
const roundhouse = {
  // Gets both hands on it and his feet under him, and it does not want to come.
  'windup smash': waits([
    { at: 3, hip: [-0.04, -0.16, 0], turn: -0.3, twist: -0.3, lean: 0.22, footL: [0.16, 0, 0], footR: [-0.16, 0, 0.04], L: LOW_HAMMER, elbowL: [-0.4, 0, -1], ease: 'out' },
    { at: 5, hip: [0.02, -0.12, 0], lean: 0.3 }, { at: 6, hip: [-0.04, -0.16, 0], lean: 0.2 }, { at: 8, hip: [0.03, -0.12, 0], lean: 0.32, L: { ...LOW_HAMMER, p: [-0.24, 0.62, -0.46] } }, { at: 9 },
  ], { 5: (a) => dustAt(a, 0.15, -0.8), 8: (a) => dustAt(a, 0.2, -0.8) }),
  smash: ((a) => does(a, [
    { at: 2, hip: [0.03, -0.14, 0], turn: -0.3, twist: -0.35, lean: 0.34, footL: [0.16, 0, 0], footR: [-0.16, 0, 0.04], L: LOW_HAMMER, elbowL: [-0.4, 0, -1] },
    // Round and up behind him.
    { at: 4, hip: [0.03, -0.06, 0], twist: -0.3, lean: 0.12, L: { p: [-0.28, 0.98, -0.46], way: [-0.95, 0.3, -0.05], edge: [-0.3, -0.95, 0], free: true }, ease: 'in' },
    { at: 5, hip: [0, 0, 0], turn: -0.15, twist: -0.15, lean: -0.06, L: { p: [-0.12, 1.46, -0.38], way: [-0.55, 0.83, 0], edge: [-0.83, -0.55, 0], free: true }, elbowL: [0.4, 0.1, -1], ease: 'line' },
    { at: 6, go: -0.1, hip: [0.02, 0.02, 0], turn: 0.05, twist: 0.05, lean: 0.06, footL: [0.1, 0, 0], footR: [-0.2, 0, 0.03, 0.4], L: { p: [0.2, 1.52, -0.32], way: [0.45, 0.9, 0], edge: [-0.9, 0.45, 0], free: true }, ease: 'line' },
    // And down.
    { at: 7, go: -0.3, hip: [0.04, -0.2, 0], turn: 0.15, twist: 0.25, lean: 0.4, nod: -0.1, footL: [-0.06, 0, 0], footR: [-0.4, 0, 0.03, 0.5], L: { p: [0.42, 0.64, -0.24], way: [0.94, -0.34, 0.03], edge: [0.34, 0.94, 0], free: true }, ease: 'line' },
    // It bounces, even that.
    { at: 8, L: { p: [0.42, 0.72, -0.24], way: [0.97, -0.22, 0.03], edge: [0.22, 0.97, 0], free: true } }, { at: 9, hip: [0.04, -0.22, 0], L: { p: [0.42, 0.63, -0.24], way: [0.94, -0.35, 0.03], edge: [0.35, 0.94, 0], free: true }, ease: 'in' }, { at: 13 },
    // Drags it back round past him.
    { at: 16, go: -0.15, hip: [0, -0.1, 0], turn: 0, twist: -0.1, lean: 0.16, footL: [0, 0, 0], footR: [-0.2, 0, 0.03], L: { p: [0.1, 0.62, -0.6], way: [0.4, -0.35, -0.85], edge: [0.1, 0.94, -0.3], free: true } },
    { at: 18, go: 0, twist: -0.25, L: { p: [-0.14, 0.58, -0.54], way: [-0.6, -0.36, -0.7], edge: [-0.2, 0.93, -0.3], free: true } },
    { at: 21, rest: true },
  ], 7, { trail: [{ side: 'L', from: 4, to: 7, root: 0.5 }], on: {
    2: () => dustAt(a, 0.2, -0.8),
    7: () => { const p = tipOf(a.u, 'L'); a.view.effects.spray('spark', 40, p.x, 0.15, p.z, 0, 2.4, 0, 2.8, 0.6); a.view.effects.spray('chip', 26, p.x, 0.1, p.z, 0, 2.6, 0, 2.4, 0.8); slam(a, 2.4); },
    16: () => dustAt(a, 0.15, 0.3),
  } })) as Move,
};
/** The same throw as with a grenade, only that it weighs as much as you do. */
const hurlsKeg: Move = async (a) => {
  const { view, u, to, land } = a;
  faceTo(u, to);
  let gone: Promise<unknown> | undefined;
  const still: NonNullable<Key['L']> = { p: [-0.16, 0.56, -0.5], way: [-0.92, -0.38, 0], edge: [-0.4, 0.9, 0], free: true };
  const keys = hurled(4, 0.06).map((k): Key => ({ ...k, L: still, elbowL: [-0.6, 0, -1], ...(k.R && { R: { p: k.R.p!, way: k.at < 6 ? [0.5, 0.85, 0] : [1, 0.1, 0], edge: k.at < 6 ? [-0.85, 0.5, 0] : [0, 1, 0], free: true } }), ...(k.at >= 6 && { empty: [1, 0] as [number, number] }) }));
  await act(view, u, [
    { at: 2, hip: [-0.02, -0.18, 0], lean: 0.05, side: 0.08, ease: 'out' }, ...keys,
    // Reaches down behind him for the next one.
    { at: 12, go: 0, lean: -0.05, turn: 0.2, twist: 0.4, hip: [-0.05, -0.2, 0], L: still, elbowL: [-0.6, 0, -1], footL: [0.05, 0, 0], footR: [-0.05, 0, 0.03], R: { p: [-0.3, 0.62, 0.42], way: [1, 0, 0], edge: [0, 1, 0], free: true }, elbowR: [-0.6, 0, 1], ease: 'soft' },
    { at: 13, empty: [0, 0] }, { at: 18, rest: true },
  ], { on: { 5: () => { gone = view.wait(70).then(() => { void view.shake(0.4); return land(handOf(u, 'R')); }); } } });
  await gone;
};
/** A shove, with all of him behind one hand. */
const push: Move = (a) => does(a, stretch(a, [
  { at: 3, hip: [-0.1, -0.12, 0], turn: 0.1, twist: 0.35, lean: -0.02, footL: [0.12, 0, 0], footR: [-0.14, 0, 0], L: { p: [0.12, 0.94, -0.34], way: [-0.7, -0.6, -0.4], free: true }, elbowL: [-0.9, 0, -0.6], ease: 'out' },
  { at: 4, hip: [-0.12, -0.13, 0] },
  { at: 5, go: 0.04, hip: [0.12, -0.12, 0], turn: 0.25, twist: 0.45, lean: 0.24, footL: [0.32, 0, 0], footR: [-0.08, 0, 0, 0.5], L: { p: [0.6, 1.02, -0.12], way: [0.1, -1, -0.15], free: true }, elbowL: [0, -0.3, -1], ease: 'line' },
  { at: 7 }, { at: 9, hip: [0, -0.06, 0], twist: 0, turn: 0, lean: 0.08, L: { p: [0.2, 0.8, -0.44], way: [-0.6, -0.7, -0.3], free: true } }, { at: 13, rest: true },
], 5), 5, { on: { 5: () => { void a.view.shake(0.8); wounds(a, 0.4, 0.4); dustAt(a, 0.3); } } });
// The Captain. The boom with the anchor is on the right arm, and the axe in the left hand.

/** The boom always lies level, so that the anchor can hang. */
const CRANE = (x: number, y: number, z: number, up = 0): NonNullable<Key['R']> => ({ p: [x, y, z], way: [Math.cos(up), Math.sin(up), 0], edge: [-Math.sin(up), Math.cos(up), 0], free: true });
/** The handle points along `way`, and `back` is where the blade does not. */
const AXE = (p: [number, number, number], way: [number, number, number], back: [number, number, number]): NonNullable<Key['L']> => ({ p, way, edge: back, free: true });
const LOW_AXE = AXE([0.12, 0.62, -0.54], [0.25, 0.96, -0.05], [-0.96, 0.25, 0]);
const HIGH_AXE = AXE([0.12, 1.24, -0.46], [0, 1, -0.1], [-1, 0, 0]);
/** Behind the boom, which points at you. */
const TAKES_AIM: Key = { at: 0, hip: [-0.08, -0.1, 0], turn: 0.1, twist: 0.12, lean: 0.12, nod: 0.02, footL: [0.16, 0, 0], footR: [-0.12, 0, 0.03, 0.15], R: CRANE(0.15, 0.8, 0.43), L: LOW_AXE, elbowR: [-0.7, 0.2, 1] };
const cranks = (from: number, times: number): Key[] => Array.from({ length: times * 2 }, (_, i): Key => ({ at: from + i, R: CRANE(0.14 + (i % 2 ? 0 : 0.02), 0.8 - (i % 2 ? 0 : 0.025), 0.43) }));
const readies = (keys: Key[]): Move => async (a) => {
  await comesRound(a.view, a.u, a.to, 4);
  await act(a.view, a.u, keys, { keep: true });
};
const throwsAnchor = {
  'windup anchor': readies([{ ...TAKES_AIM, at: 4, ease: 'out' }, ...cranks(5, 2), { at: 9 }]),
  'windup salvo': readies([{ ...TAKES_AIM, at: 3, ease: 'out' }, { at: 5, L: HIGH_AXE, elbowL: [0, 0, -1] }, ...cranks(6, 1), { at: 8 }]),
  anchor: (async (a) => {
    const { view, u, tiles, hits, hook, stuck } = a;
    await comesRound(view, u, stuck ?? tiles.at(-1) ?? a.to, 3);
    const gone = { empty: [1, 0] as [number, number] };
    // Draws back, and lets go with all of him behind it.
    await act(view, u, [{ ...TAKES_AIM, at: 1 }, { at: 3, hip: [-0.16, -0.14, 0], lean: 0, twist: 0.22, R: CRANE(0.04, 0.88, 0.42, 0.1) }, { at: 4, hip: [0.04, -0.12, 0], lean: 0.24, twist: -0.05, R: CRANE(0.26, 0.86, 0.38, 0.04), ease: 'line' }], { keep: true });
    let hauled: Promise<unknown> = Promise.resolve();
    let there = false;
    const flight = castAnchor(view, u, { tiles, hits, ...(hook && { hook }), ...(stuck && { stuck }) }, {
      free: () => { hauled = act(view, u, [{ at: 0, ...gone }, { at: 1, hip: [-0.02, -0.12, 0], lean: 0.14, R: CRANE(0.18, 0.88, 0.4, 0.08) }, { at: 2 }], { keep: true }); },
      back: () => { there = true; }, land: a.land,
    }).then(() => { there = true; });
    await hauled;
    // Hauls, for as long as it takes.
    while (!there) await act(view, u, [
      { at: 2, hip: [-0.14, -0.15, 0], lean: -0.1, twist: 0.25, R: CRANE(0.03, 0.84, 0.44), ease: 'out' },
      { at: 4, hip: [-0.05, -0.12, 0], lean: 0.1, twist: 0.05, R: CRANE(0.16, 0.86, 0.4) },
    ], { keep: true });
    await flight;
    if (!stuck) return act(view, u, [{ at: 0, empty: [0, 0] }, { at: 1, hip: [-0.1, -0.12, 0], lean: 0, R: CRANE(0.06, 0.84, 0.44) }, { at: 5, rest: true }]);
    await act(view, u, [{ at: 4, rest: true, ...gone }], { keep: true });
    return undefined;
  }) as Move,
  /** Two pulls, and at the second one the crate gives before his feet do. */
  yank: (async (a) => {
    const { view, u, to, broken } = a;
    await comesRound(view, u, to, 3);
    const pull = (at: number, k: number): Key => ({ at, hip: [-0.1 * k, -0.12 - 0.05 * k, 0], lean: -0.1 * k, twist: 0.28 * k, nod: 0.12, footL: [0.2, 0, 0], footR: [-0.16, 0, 0.03], R: CRANE(0.04, 0.8, 0.44), L: LOW_AXE, ease: 'out' });
    let home: Promise<unknown> | undefined;
    await act(view, u, [
      { at: 2, hip: [0.02, -0.08, 0], lean: 0.16, footL: [0.2, 0, 0], footR: [-0.16, 0, 0.03], R: CRANE(0.2, 0.82, 0.42), L: LOW_AXE },
      pull(4, 1), { at: 6, hip: [0, -0.1, 0], lean: 0.14, twist: 0, R: CRANE(0.2, 0.82, 0.42) }, { ...pull(9, 1.35), ease: 'in' },
      // Off it comes, and he nearly sits down.
      { at: 10, go: -0.08, hip: [-0.16, -0.16, 0], lean: -0.22, footL: [0.16, 0.1, 0], R: CRANE(-0.02, 0.86, 0.46, 0.15), ease: 'line' }, { at: 12, go: -0.06, hip: [-0.06, -0.14, 0], lean: 0.12, footL: [0.05, 0, 0], footR: [-0.2, 0, 0.03], R: CRANE(0.1, 0.8, 0.45) }, { at: 13 },
    ], { keep: true, on: { 4: () => dustAt(a, 0.25, -0.3), 9: () => { dustAt(a, 0.35, -0.3); }, 10: () => { void view.shake(1.2); if (broken) view.breakCrates(broken); home = tearsFree(view, u, () => {}); } } });
    await home;
    // The rest of him first, as the arm with the anchor is drawn anew.
    await act(view, u, [{ at: 4, rest: true }], { keep: false });
    view.stance(u.id, 'fetched');
    await a.land();
  }) as Move,
};
/** Up goes the axe, and out there they are waiting for it to come down. */
const signals = {
  // A look at his ship and a wave with the axe, and then he has eyes for nobody but you again.
  'windup broadside': (async (a) => {
    const { view, u } = a;
    await comesRound(view, u, a.to, 4);
    await act(view, u, [
      { at: 3, hip: [0, -0.04, 0], lean: -0.06, twist: 0, nod: -0.05, L: HIGH_AXE, elbowL: [0, 0, -1], ease: 'out' },
      { at: 5, side: 0.06, L: { ...HIGH_AXE, p: [0.12, 1.24, -0.6] } }, { at: 7, side: -0.04, L: { ...HIGH_AXE, p: [0.12, 1.3, -0.38] } }, { at: 9, side: 0, L: HIGH_AXE },
    ], { keep: true });
    await readies([{ at: 3, L: { ...HIGH_AXE, p: [0.12, 1.28, -0.46] } }, { at: 4, L: HIGH_AXE }])({ ...a, to: nearestTo(view, u) ?? a.to });
  }) as Move,
  broadside: (async (a) => {
    const { view, u, tiles, hits, broken } = a;
    let fired: Promise<unknown> | undefined;
    await act(view, u, [
      { at: 1, lean: -0.14, L: { ...HIGH_AXE, p: [0.08, 1.3, -0.46] }, elbowL: [0, 0, -1] },
      { at: 3, hip: [0.04, -0.1, 0], lean: 0.2, twist: 0.2, L: AXE([0.4, 0.92, -0.36], [0.95, 0.25, 0], [-0.25, 0.95, 0]), ease: 'in' }, { at: 6 }, { at: 10, rest: true },
    ], { on: { 3: () => { fired = volley(view, { tiles, hits, ...(broken && { broken }) }, a.hurt ?? (() => a.land())); } } });
    await fired;
    await a.land();
  }) as Move,
};
const chops: Move = (a) => does(a, stretch(a, [
  { at: 3, hip: [-0.06, -0.06, 0], turn: -0.15, twist: -0.35, lean: -0.08, footL: [0.12, 0, 0], footR: [-0.1, 0, 0.03], L: AXE([0.02, 1.2, -0.48], [-0.45, 0.88, -0.1], [-0.88, -0.45, 0]), elbowL: [0, 0, -1], R: CRANE(0.08, 0.76, 0.5), ease: 'out' },
  { at: 4 },
  { at: 6, go: 0.02, hip: [0.08, -0.14, 0], turn: 0.15, twist: 0.3, lean: 0.3, nod: -0.1, footL: [0.28, 0, 0], footR: [-0.1, 0, 0.03, 0.4], L: AXE([0.46, 0.72, -0.26], [0.95, -0.22, 0.12], [0.22, 0.95, 0]), ease: 'in' },
  { at: 7, L: AXE([0.45, 0.68, -0.25], [0.93, -0.3, 0.12], [0.3, 0.93, 0]) }, { at: 9 }, { at: 14, rest: true },
], 6), 6, { trail: [{ side: 'L', from: 4, to: 6.4, root: 0.5 }], on: { 6: () => { void a.view.shake(0.9); wounds(a, 1.4, 0.3); } } });
/** The boom out of the way, in front of his belly. */
const ACROSS: NonNullable<Key['R']> = { p: [0.36, 0.74, 0.3], way: [0.15, 0, -1], edge: [0, 1, 0], free: true };
/** The axe goes all the way round, and so does he. */
const wholeTurn = {
  'windup cleave': waits([
    { at: 4, hip: [-0.02, -0.12, 0], turn: -0.3, twist: -0.45, lean: 0.1, nod: 0, footL: [0.1, 0, -0.03], footR: [-0.1, 0, 0.03], L: AXE([-0.12, 0.84, -0.56], [-0.72, 0.12, -0.68], [-0.68, 0.1, 0.72]), elbowL: [-0.3, 0, -1], R: ACROSS, elbowR: [0, 0.2, 1], ease: 'out' },
    { at: 6, twist: -0.52 }, { at: 8, twist: -0.45 },
  ]),
  cleave: (async (a) => {
    const { view, u } = a;
    let landing: Promise<unknown> | undefined;
    const out = AXE([0.3, 0.84, -0.5], [0.82, -0.02, -0.57], [-0.57, 0, -0.82]);
    const spin = (at: number, k: number, more: Key = { at }): Key => ({ ...more, at, fall: [0, 0, k * Math.PI * 2], ease: 'line' });
    await act(view, u, [
      { at: 1, twist: -0.55, hip: [-0.03, -0.14, 0] },
      spin(3, 0.12, { at: 3, turn: 0, twist: 0.1, lean: 0.14, hip: [0, -0.14, 0], L: out, elbowL: [0, 0, -1], footL: [0.08, 0.05, 0], R: ACROSS, elbowR: [0, 0.2, 1] }),
      spin(5, 0.42, { at: 5, footL: [0, 0, 0], footR: [0, 0.05, 0] }), spin(7, 0.74, { at: 7, footL: [0.08, 0.05, 0], footR: [0, 0, 0] }), spin(9, 1, { at: 9, footL: [0.1, 0, 0] }),
      { at: 11, twist: 0.35, hip: [0.02, -0.14, 0] }, { at: 12, fall: [0, 0, Math.PI * 2] }, { at: 17, rest: true, fall: [0, 0, Math.PI * 2] },
    ], { trail: [{ side: 'L', from: 2, to: 9.5, root: 0.45 }], on: { 5: () => { void view.shake(1); wounds(a, 1.4, 0.4); landing = a.land(); }, 3: () => dustAt(a, 0.4), 7: () => dustAt(a, 0.4) } });
    await landing;
  }) as Move,
};
// How the two that nobody else is built like go down.

const legsGive: Move = async (a) => {
  const { view, u } = a;
  wounds({ ...a, hits: [], target: u }, 1.5);
  // The wings stop one last time, and hang.
  goesLimp(a, 900);
  await act(view, u, [
    { at: 0, b: { at: [-0.06, 0, 0], tip: -0.15, headTip: -0.4, armR: [-0.4, 0.5], armL: [-0.4, 0.5] } },
    { at: 3, b: { at: [0.02, -0.3, 0], roll: 0.2, headTip: 0.1, tail: [0.16, 0], armR: [0, -0.2], armL: [0, -0.2], footR: [0, 0, 0.12] }, ease: 'in' },
    { at: 5, b: { roll: -0.12, headTip: -0.5, at: [0, -0.26, 0], tail: [0.12, 0] } },
    { at: 8, b: { at: [0.05, -0.46, 0], roll: 0.12, tip: 0.12, headTip: 0.6, tail: [0.42, 0], armR: [0.2, -0.7], armL: [0.3, -0.7], footR: [0.1, 0, 0.2], footL: [0.1, 0, -0.2] }, ease: 'in' },
    { at: 9, b: { at: [0.05, -0.42, 0] } }, { at: 10, b: { at: [0.05, -0.46, 0] } }, { at: 14, b: { headTip: 0.7 } },
  ], { keep: true, on: { 3: () => dustAt(a, 0.3), 8: () => { dustAt(a, 0.8, 0.3); dustAt(a, 0.8, -0.6); void view.shake(1.6); const p = mouthOf(u); view.effects.spray('ichor', 30, p.x, 0.4, p.z, 0, 2, 0, 1.8, 0.9); } } });
};
const machineTopples: Move = async (a) => {
  const { view, u } = a;
  const { x, z } = u.body.position;
  const spark = (much: number) => () => { view.effects.spray('spark', 14 * much, x, 0.8, z, 0, 1.5, 0, 2, 0.5); view.effects.puff(x, 1, z, 0.35, 1, 0.4); };
  // All the time it tips, he is up there with his arms out, one way and then the other.
  const teeters = (at: number, roll: number, k: number): Key => ({ at, b: { roll, at: [0, -0.06 - Math.abs(roll) * 0.3, -roll * 0.3], headTip: 0.3 * k, headTurn: 0.5 * k, head: [0, 0, 0.05 * k], armR: [-0.5 * k, 0.8 + 0.4 * k] } });
  goesLimp(a, 1500);
  await act(view, u, [
    { at: 0, b: { tip: -0.1, headTip: -0.3 } }, teeters(2, 0.12, 1), teeters(4, -0.14, -1), teeters(6, 0.1, 1), teeters(8, -0.12, -1),
    { at: 9, fall: [0.05, -0.12, 0], b: { headTip: -0.35, headTurn: 0.5, armR: [-0.7, 1.3] } },
    { at: 11, fall: [0.1, -0.4, 0], b: { headTip: 0.3, headTurn: -0.5, armR: [0.5, 0.5], head: [0, 0, 0.06] } },
    { at: 14, fall: [0.1, -1.42, 0], up: 0.24, aside: 0.35, b: { roll: -0.1, headTip: -0.3, headTurn: 0.2, armR: [-0.6, 1.2] }, ease: 'in' }, { at: 15, fall: [0.1, -1.34, 0], b: { headTip: 0.25 } }, { at: 16, fall: [0.1, -1.42, 0], b: { headTip: 0.05, armR: [0, 0.4] }, ease: 'in' }, { at: 20 },
  ], { keep: true, on: { 1: spark(1), 4: spark(1), 8: spark(1), 14: () => { spark(2)(); void view.shake(1.6); dustAt(a, 0.8); } } });
};

// The Headliner, who has two arms for the music and two for himself.

/** The finger comes down from up there and points at you, or gets ready to. */
const FINGER = { up: { armL: [0, 0.15], foreL: [0, 0.1, 0], outL: 0.25 }, back: { armL: [0, 0.7], foreL: [0, 0.4, 0], outL: 0.1 }, at: { armL: [0.35, -1.35], foreL: [0, -0.15, 0], outL: 0 } } satisfies Record<string, Pose4>;
const hitsTheBeat = {
  // Counts you in: down on one leg, down on the other, and up goes the finger.
  'windup beat': readies([
    { at: 2, b: { at: [0, -0.07, 0.03], roll: 0.09, armL: [0, -0.5], foreL: [0, -0.2, 0], armR: [0.05, 0.05], footL: [0, 0.07, 0] }, ease: 'out' },
    { at: 4, b: { at: [0, -0.07, -0.03], roll: -0.09, armL: [0, 0.1], foreL: [0, 0, 0], footL: [0, 0, 0], footR: [0, 0.07, 0] } },
    { at: 6, b: { at: [-0.05, 0.02, 0], roll: 0.03, tip: -0.1, ...FINGER.up, armR: [0.1, 0.12], footR: [0, 0, 0] }, ease: 'out' },
    { at: 7, b: { at: [-0.05, -0.02, 0] } }, { at: 9 },
  ]),
  beat: (async (a) => {
    const { view, u } = a;
    let landing: Promise<unknown> | undefined;
    await act(view, u, [
      { at: 1, b: { at: [0, -0.13, 0], tip: 0.05, roll: 0, ...FINGER.back } },
      { at: 3, up: 0.3, b: { at: [0, 0.03, 0], tip: -0.12, footR: [-0.05, 0.05, 0.05], footL: [-0.05, 0.05, -0.05] }, ease: 'out' },
      // Everything lands at once.
      { at: 5, up: 0, b: { at: [0, -0.15, 0], tip: 0.14, ...FINGER.at, armR: [0, -0.1], footR: [0, 0, 0.05], footL: [0, 0, -0.05] }, ease: 'in' },
      { at: 6, b: { at: [0, -0.11, 0] } }, { at: 8, b: { at: [0, -0.06, 0], tip: 0.06 } }, { at: 13, rest: true },
    ], { on: { 5: () => { void drops(view, a.tiles); void view.shake(1); dustAt(a, 0.5); wounds(a, 0.8, 0.8); landing = a.land(); } } });
    await landing;
  }) as Move,
};
const biggestFan: Move = (a) => does(a, [
  { at: 3, b: { at: [-0.05, -0.06, 0], turn: -0.5, tip: -0.03, armL: [-0.5, 0.4], foreL: [0, 0.2, 0], outL: 0.1 }, ease: 'out' }, { at: 4 },
  { at: 6, go: 0.12, b: { at: [0.1, -0.08, 0], turn: 0.45, tip: 0.1, armL: [0.55, -1.35], foreL: [0.2, -0.2, 0], outL: 0, footL: [0.2, 0, 0] }, ease: 'in' },
  { at: 7, b: { turn: 0.6 } }, { at: 9 }, { at: 14, rest: true },
], 6, { on: { 6: () => { void a.view.shake(0.8); wounds(a, 0.6, 0.3); } } });
const spinsOne: Move = async (a) => {
  const { view, u, target } = a;
  if (!target) return;
  await comesRound(view, u, a.to, 3);
  let away: Promise<unknown> | undefined;
  let back = false;
  await act(view, u, [
    { at: 3, b: { at: [-0.04, -0.07, 0], turn: 0.4, tip: 0.02, armR: [-0.2, 0.2] }, ease: 'out' }, { at: 4 },
    { at: 5, b: { turn: -0.1, fuse: 1 }, ease: 'line' }, { at: 6, b: { turn: -0.35, at: [0.05, -0.05, 0] }, ease: 'out' },
  ], { keep: true, on: { 5: () => { away = spins(view, u, target, () => a.land(), () => { back = true; }); } } });
  while (!back) await act(view, u, [{ at: 1, b: { at: [0.02, -0.05, 0], turn: -0.15 } }], { keep: true });
  await act(view, u, [{ at: 0, b: { fuse: 0, at: [0, -0.09, 0] } }, { at: 5, rest: true }]);
  await away;
};

export const bosses = {
  hitsTheBeat, biggestFan, spinsOne,
  royalSpit, layOne: layEggs('one'), layQuick: layEggs('quick'), layRing: layEggs('ring'), layFlick: layEggs('flick'), dive, legsGive,
  wholeSide, kneels, conducts, lunge, tantrum, machineTopples, punch, quake, ram, discus, bellyFlop, heaves: partner, roundhouse, hurlsKeg, push, throwsAnchor, signals, chops, wholeTurn,
};
