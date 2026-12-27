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
const seat = (low: number, more: Stance = {}): Stance => ({
  hip: [-0.3, low, 0], lean: 0.08, footR: [0.05, 0, 0.03], footL: [0.02, 0, -0.03],
  R: hand([0.27, 0.76, 0.2], [1, -0.2, 0]), L: hand([0.27, 0.76, -0.2], [1, -0.2, 0]), ...more,
});
const HELMET = hand([0.05, 1.42, 0.24], [-0.2, 1, -0.4], [1, 0, 0]);

const looks = (still: Stance = {}): Beat[][] => [
  [[0.6, still], [1.4, { ...still, look: 0.7, twist: 0.1 }], [3.2, { ...still, look: 0.75, twist: 0.12, nod: 0.1 }], [4, still], [5, still]],
  [[0.6, { ...still, side: 0.05 }], [2.2, { ...still, look: -0.6, nod: 0.12, side: 0.05 }], [3.8, { ...still, look: -0.2, nod: -0.2 }], [5.2, still]],
];
const weight: Beat[] = [[0.5, { hip: [0, -0.015, 0.05], roll: 0.05, look: 0.3 }], [2.6, { hip: [0, -0.015, 0.05], roll: 0.05, look: -0.2 }], [3.3, { hip: [0, -0.015, -0.05], roll: -0.05 }], [5.4, { hip: [0, -0.015, -0.05], roll: -0.05, look: 0.4, nod: 0.1 }]];
const stretch: Beat[] = [[0.3, {}], [1.1, { R: hand([0.02, 1.62, 0.3], [0, 1, 0.2], [1, 0, 0]), L: hand([0.02, 1.62, -0.3], [0, 1, -0.2], [1, 0, 0]), elbowR: [0, 0, 1], elbowL: [0, 0, -1], lean: -0.16, nod: -0.35 }], [2.2, { R: hand([-0.05, 1.64, 0.36], [0, 1, 0.3], [1, 0, 0]), L: hand([-0.05, 1.64, -0.36], [0, 1, -0.3], [1, 0, 0]), elbowR: [0, 0, 1], elbowL: [0, 0, -1], lean: -0.2, side: 0.12, nod: -0.4 }], [3.1, { lean: 0.12, nod: 0.25 }], [4, {}]];
const hips: Beat[] = [[0.6, { R: hand([0.08, 0.86, 0.24], [0.6, -0.3, -0.7]), L: hand([0.08, 0.86, -0.24], [0.6, -0.3, 0.7]), elbowR: [-0.4, 0, 1], elbowL: [-0.4, 0, -1], nod: -0.1 }], [2.4, { R: hand([0.08, 0.86, 0.24], [0.6, -0.3, -0.7]), L: hand([0.08, 0.86, -0.24], [0.6, -0.3, 0.7]), elbowR: [-0.4, 0, 1], elbowL: [-0.4, 0, -1], look: 0.5 }], [4.4, { R: hand([0.08, 0.86, 0.24], [0.6, -0.3, -0.7]), L: hand([0.08, 0.86, -0.24], [0.6, -0.3, 0.7]), elbowR: [-0.4, 0, 1], elbowL: [-0.4, 0, -1], look: -0.4, nod: 0.1 }], [5, {}]];
/** Has a good look at the gun, down the sights, and puts it away. */
const checkGun: Beat[] = [
  [0.4, { empty: [1, 1], R: hand([0.1, 0.72, 0.26], [0.4, -0.9, 0], [0.9, 0.4, 0]) }], [0.9, { empty: [0, 1], R: hand([0.32, 1.02, 0.14], [0.5, 0.6, -0.6]), nod: 0.3 }],
  [2.1, { empty: [0, 1], R: hand([0.32, 1.02, 0.14], [0.5, 0.5, 0.7], [0, 0.6, -0.7]), nod: 0.32, look: 0.1 }], [2.8, { empty: [0, 1], R: hand([0.42, 1.24, 0.1], [1, 0, 0]), L: hand([0.4, 1.17, -0.02]), nod: 0.05, tilt: 0.12 }],
  [4.2, { empty: [0, 1], R: hand([0.42, 1.24, 0.1], [1, 0.02, 0.25]), L: hand([0.4, 1.17, -0.02]), nod: 0.05, tilt: 0.12, twist: 0.2 }], [4.9, { empty: [0, 1], R: hand([0.1, 0.72, 0.26], [0.4, -0.9, 0], [0.9, 0.4, 0]) }], [5.2, {}],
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
    [0.5, { empty: [1, 0], L: hand([0.34, 1.12, -0.1], [0.05, -1, 0], [1, 0, 0]), nod: 0.1 }], [1.5, { empty: [1, 0], L: hand([0.36, 1.12, -0.08], [0.1, -1, 0.2], [1, 0, 0]), nod: 0.4, tilt: 0.2 }],
    [2.2, { empty: [1, 0], L: hand([0.36, 1.12, -0.08], [0.1, -1, 0.2], [0.2, 0, 1]), nod: 0.4, tilt: -0.25 }], [2.8, { empty: [1, 0], L: hand([0.34, 1.1, -0.1], [0.1, -1, 0.1], [1, 0, 0]), R: { ...HELMET, p: scratch(0) }, tilt: -0.2 }],
    [3.1, { empty: [1, 0], L: hand([0.34, 1.1, -0.1], [0.1, -1, 0.1], [1, 0, 0]), R: { ...HELMET, p: scratch(1) }, tilt: -0.2 }], [3.4, { empty: [1, 0], L: hand([0.34, 1.1, -0.1], [0.1, -1, 0.1], [1, 0, 0]), R: { ...HELMET, p: scratch(0) }, tilt: -0.2 }],
    [4.2, { empty: [1, 0], L: hand([0.34, 0.95, -0.24], [0.2, 0.95, 0]), nod: -0.1 }], [5, { empty: [1, 0], L: hand([0.34, 0.95, -0.24], [0.2, 0.95, 0]), nod: 0.15 }], [5.6, {}],
  ],
  // Flat on both palms, held well away.
  shotgun: [
    [0.5, { empty: [0, 1], R: hand([0.5, 0.96, 0.06], [0, 0, -1]), L: hand([0.5, 0.9, -0.24], [1, 0, 0]), lean: -0.14, nod: 0.05 }], [1.6, { empty: [0, 1], R: hand([0.52, 0.96, 0.06], [0, 0.05, -1]), L: hand([0.52, 0.9, -0.24], [1, 0, 0]), lean: -0.2, look: 0.5, tilt: 0.2 }],
    [2.6, { empty: [0, 1], R: hand([0.52, 0.96, 0.06], [0, -0.05, -1]), L: hand([0.52, 0.9, -0.24], [1, 0, 0]), lean: -0.16, look: -0.5, tilt: -0.2 }], [3.3, { empty: [0, 1], R: hand([0.4, 1.12, 0.05], [-0.8, 0.25, -0.5]), nod: 0.25 }],
    [4.1, { empty: [0, 1], R: hand([0.44, 1.05, 0.12], [-0.9, 0.2, -0.2]), lean: -0.18, nod: -0.15 }], [4.8, { empty: [0, 1], R: hand([0.36, 0.95, 0.2], [1, 0.1, 0]), nod: 0.1 }], [5.6, { empty: [0, 1], R: hand([0.36, 0.95, 0.2], [1, 0.1, 0]) }], [6.1, {}],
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
}
const act = (beats: Beat[]): Act => ({ beats });
/** What fits somebody with these, in no particular order. */
export function puzzles(kit: Kit): Act[] {
  return [act(PUZZLED.any), ...(kit.melee === 'axe' ? [act(PUZZLED.axe)] : []), ...(kit.gun === 'shotgun' ? [act(PUZZLED.shotgun)] : []), ...(kit.grenades ? [{ beats: PUZZLED.grenade, grenade: true }] : [])];
}
/** For something that has only just been bought. */
export const puzzleFor = (what: MeleeKind | GunKind | 'grenades'): Act => (what === 'grenades' ? { beats: PUZZLED.grenade, grenade: true } : act(what === 'axe' || what === 'shotgun' ? PUZZLED[what] : PUZZLED.any));

const LEAN: Stance = { hip: [0.1, -0.02, 0], lean: 0.32, nod: -0.1, R: hand([0.36, 0.82, 0.2], [1, -0.3, -0.4]), L: hand([0.36, 0.82, -0.2], [1, -0.3, 0.4]), elbowR: [-0.3, 0, 1], elbowL: [-0.3, 0, -1] };
const SOFA = seat(-0.3, { lean: -0.14 });
const CRATE = seat(-0.07, { footR: [0.02, 0.1, 0.03, 0.3], footL: [0.0, 0.06, -0.03, 0.3] });
const SWING: Beat[] = [[1, CRATE], [1.6, { ...CRATE, footR: [0.12, 0.12, 0.03, 0.2] }], [2.1, { ...CRATE, footL: [0.12, 0.1, -0.03, 0.2] }], [2.6, { ...CRATE, footR: [0.12, 0.12, 0.03, 0.2], look: 0.4 }], [3.1, { ...CRATE, footL: [0.12, 0.1, -0.03, 0.2], look: 0.4 }], [4, CRATE], [5.4, { ...CRATE, look: -0.5 }]];
/** For places where one does something else than stand about. The first pose is taken on arrival. */
export function idles(place: PlaceId | null, kit: Kit): Act[] {
  if (place === 'sofa') return [...looks(SOFA), [[1, SOFA], [2, { ...SOFA, R: hand([0.02, 1.0, 0.52], [0.2, 0.1, 1]), elbowR: [-1, 0.2, 0.4], look: 0.4 }], [6, { ...SOFA, R: hand([0.02, 1.0, 0.52], [0.2, 0.1, 1]), elbowR: [-1, 0.2, 0.4], look: -0.2, nod: -0.2 }]] as Beat[]].map(act);
  if (place === 'crate') return [SWING, ...looks(CRATE)].map(act);
  if (place === 'bar') return looks(LEAN).map(act);
  if (place === 'bunk') return [act(stretch)];
  if (place === 'window') return [...looks(), hips].map(act);
  if (place === 'admire') return [act(hips), ...looks({ nod: -0.05 }).map(act)];
  return [...looks().map(act), act(weight), act(hips), act(stretch), act(checkGun), act(checkBlade), ...puzzles(kit)];
}
/** On the platform, for the arms to reach. */
export const ARMS_OUT: Stance = { R: hand([0.12, 1.0, 0.56], [0.5, 0.1, 0.9]), L: hand([0.12, 1.0, -0.56], [0.5, 0.1, -0.9]), elbowR: [-0.4, -1, 0], elbowL: [-0.4, -1, 0], empty: [0, 0], nod: 0.05 };
/** With everything in hand again. */
export const ARMED: Stance = { empty: [0, 0] };
export const SEATED: Stance = { hip: [-0.05, -0.2, 0], lean: 0.18, nod: 0.25, footR: [0.16, 0, 0.02], footL: [0.12, 0, -0.02], R: hand([0.4, 0.88, 0.14]), L: hand([0.4, 0.88, -0.14]) };
const PRESS = (k: number): Stance => ({ R: hand([0.34 + 0.06 * k, 1.0 + 0.05 * k, 0.1], [1, 0.1, 0]), nod: 0.2, lean: 0.05 + 0.03 * k });
/** At the radio, the panel and the bar, for as long as that screen is open. */
export const BUSY: Partial<Record<PlaceId, Act[]>> = {
  radio: [act([[0.6, { ...PRESS(0), nod: 0.35 }], [1.2, { ...PRESS(0.5), nod: 0.35 }], [2.4, { L: hand([0.06, 1.34, -0.2], [0, 1, 0]), R: PRESS(0.5).R!, tilt: -0.2 }], [5, { L: hand([0.06, 1.34, -0.2], [0, 1, 0]), R: PRESS(0).R!, tilt: -0.25, nod: 0.2 }], [6, PRESS(0)]])],
  panel: [act([[0.6, PRESS(0)], [1, PRESS(1)], [1.4, PRESS(0)], [2.4, { ...PRESS(0), tilt: 0.2 }], [2.8, PRESS(1)], [3.2, PRESS(0)], [5, { nod: 0.1 }]])],
  bar: [act([[0.6, LEAN], [2, { ...LEAN, nod: -0.25, look: 0.25 }], [4.5, { ...LEAN, nod: -0.25, look: 0.1 }], [6, LEAN]])],
};
