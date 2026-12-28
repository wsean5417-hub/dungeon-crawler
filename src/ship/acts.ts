/** What people do aboard while nobody needs them: twelve poses a second, like everything else that moves here. */
import type { GunKind, MeleeKind } from '../engine/types';
import type { P3, Stance } from '../render/rig';
import type { PlaceId } from './plan';

/** A pose and the second it is reached at. Whatever it leaves out is as in `EASY`. */
export type Beat = [at: number, stance: Stance];
/** Weapons away, arms hanging. */
export const EASY: Stance = {
  R: { p: [0.07, 0.66, 0.31], way: [0.45, -0.9, 0], edge: [0.9, 0.45, 0] },
  L: { p: [0.07, 0.66, -0.31], way: [0.45, -0.9, 0], edge: [0.9, 0.45, 0] },
  elbowR: [-1, 0, 0.35], elbowL: [-1, 0, -0.35], empty: [1, 1], both: 0,
};
const hand = (p: P3, way: P3 = [1, 0.1, 0], edge: P3 = [0, 1, 0]) => ({ p, way, edge });
/** Sitting on something that high. From the middle of the seat, not from where they stood. */
const sit = (high: number, more: Stance = {}): Stance => ({
  hip: [0, high - 0.68, 0], lean: 0.08, footR: [0.27, Math.max(0, high - 0.5), 0.03, 0.1], footL: [0.23, Math.max(0, high - 0.5), -0.03, 0.1],
  R: hand([0.27, 0.76, 0.2], [1, -0.2, 0]), L: hand([0.27, 0.76, -0.2], [1, -0.2, 0]), ...more,
});
const HELMET = hand([0.05, 1.42, 0.24], [-0.2, 1, -0.4], [1, 0, 0]);

const looks = (still: Stance = {}): Beat[][] => [
  [[0.6, still], [1.4, { ...still, look: 0.7, twist: 0.1 }], [3.2, { ...still, look: 0.75, twist: 0.12, nod: 0.1 }], [4, still], [5, still]],
  [[0.6, { ...still, side: 0.05 }], [2.2, { ...still, look: -0.6, nod: 0.12, side: 0.05 }], [3.8, { ...still, look: -0.2, nod: -0.2 }], [5.2, still]],
];
const weight: Beat[] = [[0.5, { hip: [0, -0.015, 0.05], roll: 0.05, look: 0.3 }], [2.6, { hip: [0, -0.015, 0.05], roll: 0.05, look: -0.2 }], [3.3, { hip: [0, -0.015, -0.05], roll: -0.05 }], [5.4, { hip: [0, -0.015, -0.05], roll: -0.05, look: 0.4, nod: 0.1 }]];
/** Both arms up past the chest, right up on tiptoe almost, and out and down again at the sides. */
const both = (p: P3, elbow: P3): Stance => ({ R: hand(p), L: hand([p[0], p[1], -p[2]]), elbowR: elbow, elbowL: [elbow[0], elbow[1], -elbow[2]] });
const stretch: Beat[] = [
  [0.5, { ...both([0.24, 0.9, 0.2], [-0.5, -0.4, 0.8]), nod: 0.1 }], [1.1, { ...both([0.26, 1.28, 0.16], [0.1, -0.5, 1]), nod: -0.05 }], [1.8, { ...both([0.1, 1.62, 0.17], [0.5, 0, 1]), lean: -0.08, nod: -0.25 }],
  [2.5, { ...both([0.02, 1.66, 0.2], [0.5, 0, 1]), lean: -0.14, nod: -0.3, up: 0.0 }], [3.2, { ...both([0.02, 1.66, 0.2], [0.5, 0, 1]), lean: -0.14, side: 0.1, nod: -0.3 }], [3.9, { ...both([0.02, 1.36, 0.5], [-0.3, -0.8, 0.6]), lean: -0.04, nod: -0.1 }],
  [4.6, { ...both([0.05, 0.88, 0.42], [-0.8, -0.2, 0.5]), nod: 0.1 }], [5.2, {}],
];
const hips: Beat[] = [[0.6, { R: hand([0.08, 0.86, 0.24], [0.6, -0.3, -0.7]), L: hand([0.08, 0.86, -0.24], [0.6, -0.3, 0.7]), elbowR: [-0.4, 0, 1], elbowL: [-0.4, 0, -1], nod: -0.1 }], [2.4, { R: hand([0.08, 0.86, 0.24], [0.6, -0.3, -0.7]), L: hand([0.08, 0.86, -0.24], [0.6, -0.3, 0.7]), elbowR: [-0.4, 0, 1], elbowL: [-0.4, 0, -1], look: 0.5 }], [4.4, { R: hand([0.08, 0.86, 0.24], [0.6, -0.3, -0.7]), L: hand([0.08, 0.86, -0.24], [0.6, -0.3, 0.7]), elbowR: [-0.4, 0, 1], elbowL: [-0.4, 0, -1], look: -0.4, nod: 0.1 }], [5, {}]];
/** Has a good look at the gun, down the sights, and puts it away. */
const checkGun: Beat[] = [
  [0.4, { empty: [1, 1], R: hand([0.1, 0.72, 0.26], [0.4, -0.9, 0], [0.9, 0.4, 0]) }], [1, { empty: [0, 1], R: hand([0.32, 0.98, 0.12], [0.85, 0.3, -0.4], [-0.3, 0.95, 0]), nod: 0.3 }],
  // One side of it and then the other, as far as a wrist goes.
  [1.9, { empty: [0, 1], R: hand([0.33, 1.02, 0.1], [0.8, 0.35, -0.5], [-0.25, 0.75, -0.55]), nod: 0.32, look: -0.05 }], [2.8, { empty: [0, 1], R: hand([0.34, 1.02, 0.12], [0.85, 0.3, -0.4], [-0.2, 0.8, 0.5]), nod: 0.3, look: 0.1 }], [3.5, { empty: [0, 1], R: hand([0.42, 1.2, 0.08], [1, 0, 0]), nod: 0.08, tilt: 0.1 }],
  [4.8, { empty: [0, 1], R: hand([0.42, 1.2, 0.08], [1, 0.02, 0.15]), nod: 0.08, tilt: 0.1, twist: 0.2 }], [5.5, { empty: [0, 1], R: hand([0.12, 0.74, 0.27], [0.45, -0.9, 0], [0.9, 0.45, 0]) }], [5.8, {}],
];
/** Turns the blade over in the light. */
const checkBlade: Beat[] = [
  [0.4, { L: hand([0.12, 0.8, -0.26], [0.3, 0.9, 0]) }], [0.9, { empty: [1, 0], L: hand([0.34, 0.98, -0.18], [0.1, 1, 0.25]), nod: 0.2 }], [2, { empty: [1, 0], L: hand([0.34, 0.98, -0.18], [0.1, 1, 0.3], [0, 0.3, 1]), nod: 0, look: -0.1 }],
  [3, { empty: [1, 0], L: hand([0.4, 0.98, -0.2], [0.5, 0.5, -0.7]), R: hand([0.36, 1.04, 0.0]), nod: 0.25 }], [4.2, { empty: [1, 0], L: hand([0.4, 0.98, -0.2], [0.5, 0.5, -0.7]), R: hand([0.44, 1.1, -0.12]), nod: 0.25 }], [5, { empty: [1, 0], L: hand([0.12, 0.8, -0.26], [0.3, 0.9, 0]) }], [5.3, {}],
];
const shrug: Stance = { R: hand([0.18, 0.98, 0.5], [0.4, 0.5, 0.8]), L: hand([0.18, 0.98, -0.5], [0.4, 0.5, -0.8]), tilt: 0.25, nod: 0.05, up: 0.01 };

const scratch = (k: number): P3 => [0.05 + 0.03 * k, 1.44, 0.23];
/**
 * What is this, and how did it get here? The first time something new is in their hands, and now and then while they
 * wait. They have no idea, hold it wrong, and then hold it right.
 */
export const PUZZLED: Record<'axe' | 'shotgun' | 'grenade' | 'any', Beat[]> = {
  // Upside down, staring at the wrong end.
  axe: [
    [0.5, { empty: [1, 0], L: hand([0.34, 1.12, -0.1], [0.55, -0.8, 0.2], [0.8, 0.55, 0]), nod: 0.1 }], [1.5, { empty: [1, 0], L: hand([0.36, 1.12, -0.08], [0.55, -0.8, 0.2], [0.8, 0.55, 0]), nod: 0.4, tilt: 0.2 }],
    [2.2, { empty: [1, 0], L: hand([0.36, 1.12, -0.08], [0.55, -0.8, 0.2], [0.5, 0.3, 0.8]), nod: 0.4, tilt: -0.25 }], [2.8, { empty: [1, 0], L: hand([0.34, 1.1, -0.1], [0.55, -0.8, 0.2], [0.8, 0.55, 0]), R: { ...HELMET, p: scratch(0) }, tilt: -0.2 }],
    [3.1, { empty: [1, 0], L: hand([0.34, 1.1, -0.1], [0.55, -0.8, 0.2], [0.8, 0.55, 0]), R: { ...HELMET, p: scratch(1) }, tilt: -0.2 }], [3.4, { empty: [1, 0], L: hand([0.34, 1.1, -0.1], [0.55, -0.8, 0.2], [0.8, 0.55, 0]), R: { ...HELMET, p: scratch(0) }, tilt: -0.2 }],
    [4.2, { empty: [1, 0], L: hand([0.34, 0.95, -0.24], [0.2, 0.95, 0]), nod: -0.1 }], [5, { empty: [1, 0], L: hand([0.34, 0.95, -0.24], [0.2, 0.95, 0]), nod: 0.15 }], [5.6, {}],
  ],
  // Flat on both palms, held well away.
  shotgun: [
    [0.5, { empty: [0, 1], R: hand([0.5, 0.96, 0.06], [0, 0, -1]), L: hand([0.5, 0.9, -0.24], [1, 0, 0]), lean: -0.14, nod: 0.05 }], [1.6, { empty: [0, 1], R: hand([0.52, 0.96, 0.06], [0, 0.05, -1]), L: hand([0.52, 0.9, -0.24], [1, 0, 0]), lean: -0.2, look: 0.5, tilt: 0.2 }],
    [2.6, { empty: [0, 1], R: hand([0.52, 0.96, 0.06], [0, -0.05, -1]), L: hand([0.52, 0.9, -0.24], [1, 0, 0]), lean: -0.16, look: -0.5, tilt: -0.2 }], [3.3, { empty: [0, 1], R: hand([0.4, 1.12, 0.05], [-0.35, 0.3, -0.9]), nod: 0.25 }],
    [4.1, { empty: [0, 1], R: hand([0.44, 1.05, 0.12], [-0.4, 0.25, -0.88]), lean: -0.18, nod: -0.15 }], [4.8, { empty: [0, 1], R: hand([0.36, 0.95, 0.2], [1, 0.1, 0]), nod: 0.1 }], [5.6, { empty: [0, 1], R: hand([0.36, 0.95, 0.2], [1, 0.1, 0]) }], [6.1, {}],
  ],
  // Shakes it next to an ear. The grenade itself is put in the hand by whoever plays this.
  grenade: [
    [0.5, { R: hand([0.36, 1.08, 0.16], [0.2, 1, 0]), nod: 0.2 }], [1.4, { R: hand([0.36, 1.1, 0.16], [0.2, 1, 0]), nod: 0.25, tilt: 0.25 }], [1.9, { R: hand([0.1, 1.33, 0.25], [0.2, 1, 0]), tilt: 0.2, look: -0.1 }],
    [2.05, { R: hand([0.1, 1.27, 0.25], [0.2, 1, 0]), tilt: 0.2 }], [2.2, { R: hand([0.1, 1.35, 0.25], [0.2, 1, 0]), tilt: 0.2 }], [2.35, { R: hand([0.1, 1.27, 0.25], [0.2, 1, 0]), tilt: 0.2 }], [2.5, { R: hand([0.1, 1.33, 0.25], [0.2, 1, 0]), tilt: 0.2 }],
    [3.3, { R: hand([0.52, 1.0, 0.3], [0.2, 1, 0]), lean: -0.22, look: -0.7 }], [4.3, { R: hand([0.52, 1.0, 0.3], [0.2, 1, 0]), lean: -0.22, look: -0.7, nod: 0.1 }], [5, { R: hand([0.12, 0.76, 0.24], [0.4, -0.9, 0]) }], [5.3, {}],
  ],
  // Turns up in the hand, a look about, and quickly behind the back.
  any: [
    [0.3, { empty: [1, 0], L: hand([0.38, 0.98, -0.3], [0.35, 0.95, 0]) }], [1.2, { empty: [1, 0], L: hand([0.38, 0.98, -0.3], [0.35, 0.95, 0]), nod: 0.3, look: -0.25 }], [1.9, { ...shrug, empty: [1, 0], L: hand([0.3, 1, -0.45], [0.3, 0.95, -0.2]) }],
    [2.5, { empty: [1, 0], L: hand([0.38, 0.98, -0.3], [0.35, 0.95, 0]), R: { ...HELMET, p: scratch(0) }, look: 0.8 }], [3.1, { empty: [1, 0], L: hand([0.38, 0.98, -0.3], [0.35, 0.95, 0]), R: { ...HELMET, p: scratch(1) }, look: -0.8 }],
    [3.6, { empty: [1, 0], L: hand([-0.24, 0.86, -0.2], [0.1, 0.5, 0.85]), elbowL: [-0.3, 0, -1], nod: -0.15 }], [5, { empty: [1, 0], L: hand([-0.24, 0.86, -0.2], [0.1, 0.5, 0.85]), elbowL: [-0.3, 0, -1], look: 0.5, nod: -0.15, side: 0.06 }], [5.5, {}],
  ],
};

export interface Kit {
  melee: MeleeKind;
  gun: GunKind;
  grenades: boolean;
}
export interface Act {
  beats: Beat[];
  /** Something in the right hand that is not part of the model. */
  grenade?: boolean;
  /** After this they go somewhere else. */
  enough?: boolean;
  /** Something else joins in. */
  name?: 'muddle';
}
const act = (beats: Beat[]): Act => ({ beats });
/** What fits somebody with these, in no particular order. */
export function puzzles(kit: Kit): Act[] {
  return [act(PUZZLED.any), ...(kit.melee === 'axe' ? [act(PUZZLED.axe)] : []), ...(kit.gun === 'shotgun' ? [act(PUZZLED.shotgun)] : []), ...(kit.grenades ? [{ beats: PUZZLED.grenade, grenade: true }] : [])];
}
/** For something that has only just been bought. */
export const puzzleFor = (what: MeleeKind | GunKind | 'grenades'): Act => (what === 'grenades' ? { beats: PUZZLED.grenade, grenade: true } : act(what === 'axe' || what === 'shotgun' ? PUZZLED[what] : PUZZLED.any));

const SOFA = sit(0.38, { lean: -0.14 });
const CRATE = sit(0.73, { footR: [0.33, 0.2, 0.03, 0.1], footL: [0.31, 0.2, -0.03, 0.1] });
const BED = sit(0.42);
const [HANG, KICK]: Stance['footR'][] = [[0.31, 0.2, 0.03, 0.1], [0.42, 0.26, 0.03, 0]];
const SWING: Beat[] = [[1, CRATE], [1.6, { ...CRATE, footR: KICK! }], [2.1, { ...CRATE, footR: HANG!, footL: KICK! }], [2.6, { ...CRATE, footR: KICK!, footL: HANG!, look: 0.4 }], [3.1, { ...CRATE, footR: HANG!, footL: KICK!, look: 0.4 }], [4, CRATE], [5.4, { ...CRATE, look: -0.5 }]];
/** Forearms on the edge of the bar, feet on its rail. */
const LEAN = sit(0.62, { lean: 0.2, nod: -0.04, footR: [0.2, 0.2, 0.03, 0.1], footL: [0.18, 0.2, -0.03, 0.1], ...both([0.35, 1.02, 0.1], [-0.5, -0.7, 0.6]) });

/** One big yawn, and then it is no use: down they go, on their side because of the tanks. The pillow is on their right. */
const DOWN = (more: Stance = {}): Stance => ({
  fall: [0, 1.5], up: 0.62, aside: -0.62, go: -0.06, footR: [0.06, 0.1, -0.62], footL: [0.16, 0.14, -0.5], lean: 0.06, tilt: 0.06,
  R: hand([0.2, 1.12, 0.12], [0.3, 1, 0]), L: hand([0.24, 0.86, -0.04], [0.6, -0.5, 0.6]), ...more,
});
const nap: Beat[] = [
  [0.5, BED], [1.5, { ...BED, lean: -0.12, nod: -0.4, R: hand([0.02, 1.58, 0.36], [0, 1, 0.3], [1, 0, 0]), L: hand([0.2, 1.24, -0.06], [0.1, 0.8, 0.6]), elbowR: [0, 0, 1] }],
  [2.7, { ...BED, lean: -0.16, nod: -0.48, side: 0.08, R: hand([-0.04, 1.6, 0.42], [0, 1, 0.4], [1, 0, 0]), L: hand([0.19, 1.25, -0.05], [0.1, 0.8, 0.6]), elbowR: [0, 0, 1] }], [3.5, { ...BED, lean: 0.2, nod: 0.3 }], [4.3, { ...BED, lean: 0.24, nod: 0.38 }],
  // Over to one side, with the legs following.
  [5.6, DOWN()], ...[7.4, 9.2, 11, 12.8, 14.6].map((t, i): Beat => [t, DOWN(i % 2 ? {} : { lean: 0.09, L: hand([0.25, 0.88, -0.05], [0.6, -0.5, 0.6]), ...(i === 2 && { footL: [0.24, 0.18, -0.5], nod: 0.12 }) })]),
  [15.1, DOWN({ nod: -0.2, look: -0.3 })], [16.3, { ...BED, lean: 0.2, nod: 0.2 }], [17.4, { ...BED, look: 0.4 }], [18, BED],
];
/** Sat down to work on something. It was here a moment ago. */
const BENCH = sit(0.56, { lean: 0.14, nod: 0.25, footR: [0.24, 0.02, 0.03], footL: [0.2, 0.02, -0.03], ...both([0.36, 1.0, 0.13], [-0.5, -0.7, 0.6]) });
const lost: Beat[] = [
  [0.7, BENCH], [1.5, { ...BENCH, nod: 0.45 }], [2.2, { ...BENCH, look: -0.7, twist: -0.2, nod: 0.35 }], [3, { ...BENCH, look: 0.75, twist: 0.2, nod: 0.35 }],
  // Lifts both hands to see whether it is under them.
  [3.7, { ...BENCH, nod: 0.45, ...both([0.3, 1.14, 0.24], [-0.4, -0.7, 0.8]) }], [4.6, { ...BENCH, nod: 0.45, ...both([0.3, 1.14, 0.24], [-0.4, -0.7, 0.8]) }],
  // On the floor, then? On either side.
  [5.5, { ...BENCH, side: 0.38, lean: 0.1, look: 0.6, nod: 0.6, R: hand([0.2, 0.8, 0.42], [0.3, -1, 0.1]) }], [6.3, { ...BENCH, side: 0.38, lean: 0.1, look: 0.4, nod: 0.6, R: hand([0.24, 0.8, 0.42], [0.3, -1, 0.1]) }], [7.2, { ...BENCH, side: -0.38, lean: 0.1, look: -0.6, nod: 0.6, L: hand([0.2, 0.8, -0.42], [0.3, -1, -0.1]) }], [8, { ...BENCH, side: -0.34, lean: 0.1, look: -0.4, nod: 0.6, L: hand([0.24, 0.8, -0.42], [0.3, -1, -0.1]) }],
  [8.8, { ...BENCH, lean: 0.04, nod: 0, R: { ...HELMET, p: [0.05, 1.44, 0.23] } }], [9.1, { ...BENCH, lean: 0.04, nod: 0, look: 0.2, R: { ...HELMET, p: [0.08, 1.44, 0.23] } }], [9.4, { ...BENCH, lean: 0.04, look: -0.2, R: { ...HELMET, p: [0.05, 1.44, 0.23] } }], [9.7, { ...BENCH, lean: 0.04, look: 0.2, R: { ...HELMET, p: [0.08, 1.44, 0.23] } }],
  [10.5, { ...BENCH, lean: 0, ...shrug }], [11.6, { ...BENCH, lean: 0, ...shrug, look: 0.4 }], [12.4, BENCH],
];
/** On the platform, although nobody asked for anything. The arms do their half in `arms.ts`, to the same seconds. */
const muddle: Beat[] = [
  [0.6, {}], [1.6, { nod: -0.15 }], [2.4, { look: 0.75, twist: 0.12 }], [3.1, { look: 0.75, twist: 0.12, tilt: 0.15 }], [3.8, { look: -0.75, twist: -0.12 }], [4.5, { look: -0.75, twist: -0.12, tilt: -0.15 }],
  [5.2, shrug], [6.1, { ...shrug, tilt: -0.2, look: 0.2 }], [6.6, { nod: -0.1 }],
  // Tapped on the helmet.
  [7.25, { nod: -0.1 }], [7.45, { nod: 0.3, lean: 0.1 }], [7.9, { nod: -0.25, lean: -0.08, R: { ...HELMET } }], [8.8, { nod: -0.2, R: { ...HELMET } }], [9.5, { ...shrug, look: -0.3 }], [10.4, { ...shrug, look: 0.3 }], [11.2, {}], [12.4, { look: 0.5, nod: -0.15 }], [13, {}],
];
/** Nobody has told them what to do for a while: a look at the screen on the arm, a tap on it, and a look at you. `base` is how they sit or stand. */
export const watch = (base: Stance): Act => {
  const arm = hand([0.27, 1.06, 0.02], [0.3, 0.1, 1], [0.6, 0.8, 0]);
  const read: Stance = { ...base, L: arm, elbowL: [0.1, -0.5, -1], nod: 0.42, look: -0.1 };
  const tap = (k: number): Stance => ({ ...read, R: hand([0.3 - 0.03 * k, 1.2 - 0.06 * k, 0.0], [0.2, -0.6, -0.8]), elbowR: [-0.2, -0.6, 1] });
  return act([
    [0.7, read], [1.9, { ...read, nod: 0.45 }], [2.3, tap(0)], [2.5, tap(1)], [2.7, tap(0)], [2.9, tap(1)], [3.2, tap(0)], [3.7, { ...read, tilt: 0.12 }],
    // Well?
    [4.3, { ...read, nod: -0.12, look: 0.25 }], [5.6, { ...read, nod: -0.12, look: 0.25, tilt: 0.15 }], [6.2, { ...base, look: 0.2 }], [6.8, base],
  ]);
};
/** For places where one does something else than stand about. The first pose is taken on arrival. */
export function idles(place: PlaceId | null, kit: Kit): Act[] {
  if (place === 'sofa') return [...looks(SOFA), [[1, SOFA], [2, { ...SOFA, R: hand([0.02, 1.0, 0.52], [0.2, 0.1, 1]), elbowR: [-1, 0.2, 0.4], look: 0.4 }], [6, { ...SOFA, R: hand([0.02, 1.0, 0.52], [0.2, 0.1, 1]), elbowR: [-1, 0.2, 0.4], look: -0.2, nod: -0.2 }]] as Beat[]].map(act);
  if (place === 'crate') return [SWING, ...looks(CRATE)].map(act);
  if (place === 'bar') return looks(LEAN).map(act);
  if (place === 'bunk') return [{ beats: nap, enough: true }];
  if (place === 'bench') return [{ beats: lost, enough: true }];
  if (place === 'weapons') return [{ beats: muddle, enough: true, name: 'muddle' }];
  if (place === 'window') return [...looks(), hips].map(act);
  if (place === 'admire') return [act(hips), ...looks({ nod: -0.05 }).map(act)];
  return [...looks().map(act), act(weight), act(hips), act(stretch), act(checkGun), act(checkBlade), ...puzzles(kit)];
}
/** On the platform, for the arms to reach. */
export const ARMS_OUT: Stance = { R: hand([0.12, 1.0, 0.56], [0.5, 0.1, 0.9]), L: hand([0.12, 1.0, -0.56], [0.5, 0.1, -0.9]), elbowR: [-0.4, -1, 0], elbowL: [-0.4, -1, 0], empty: [0, 0], nod: 0.05 };
/** With everything in hand again. */
export const ARMED: Stance = { empty: [0, 0] };
/** How they sit there while nothing else is going on. */
export const SEATS: Partial<Record<PlaceId, Stance>> = { sofa: SOFA, crate: CRATE, bunk: BED, bench: BENCH, bench2: BENCH, bar: LEAN, bar2: LEAN, bar3: LEAN };
const PRESS = (k: number): Stance => ({ R: hand([0.34 + 0.06 * k, 1.0 + 0.05 * k, 0.1], [1, 0.1, 0]), nod: 0.2, lean: 0.05 + 0.03 * k });
const ORDER: Act[] = [act([[0.6, LEAN], [2, { ...LEAN, nod: -0.25, look: 0.25 }], [4.5, { ...LEAN, nod: -0.25, look: 0.1 }], [6, LEAN]])];
/** At the radio, the panel and the bar, for as long as that screen is open. */
export const BUSY: Partial<Record<PlaceId, Act[]>> = {
  radio: [act([[0.6, { ...PRESS(0), nod: 0.35 }], [1.2, { ...PRESS(0.5), nod: 0.35 }], [2.4, { L: hand([0.06, 1.34, -0.2], [0, 1, 0]), R: PRESS(0.5).R!, tilt: -0.2 }], [5, { L: hand([0.06, 1.34, -0.2], [0, 1, 0]), R: PRESS(0).R!, tilt: -0.25, nod: 0.2 }], [6, PRESS(0)]])],
  panel: [act([[0.6, PRESS(0)], [1, PRESS(1)], [1.4, PRESS(0)], [2.4, { ...PRESS(0), tilt: 0.2 }], [2.8, PRESS(1)], [3.2, PRESS(0)], [5, { nod: 0.1 }]])],
  bar: ORDER, bar2: ORDER, bar3: ORDER,
};
/** For looking at them one by one, and for the tests. */
export const MOVES: Record<string, Act> = { gun: { beats: checkGun }, blade: { beats: checkBlade }, stretch: { beats: stretch }, hips: { beats: hips }, watch: watch({}), watchSat: watch(CRATE), any: { beats: PUZZLED.any }, axe: { beats: PUZZLED.axe }, shotgun: { beats: PUZZLED.shotgun } };
