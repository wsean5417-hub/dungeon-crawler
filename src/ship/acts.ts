/** What people do aboard while nobody needs them: twelve poses a second, like everything else that moves here. */
import type { GunKind, MeleeKind } from '../engine/types';
import { handOf, isLong, smoothly } from '../render/carry';
import type { P3, Stance } from '../render/rig';
import type { PlaceId } from './plan';

/** A pose and the second it is reached at. Whatever it leaves out is as in `EASY`. */
export type Beat = [at: number, stance: Stance, /** Straight through, without coming to rest there. */ flows?: true];
/** Weapons away, arms hanging. */
export const EASY: Stance = {
  R: { p: [0.07, 0.66, 0.31], way: [0.45, -0.9, 0], edge: [0.9, 0.45, 0] },
  L: { p: [0.07, 0.66, -0.31], way: [0.45, -0.9, 0], edge: [0.9, 0.45, 0] },
  elbowR: [-1, 0, 0.35], elbowL: [-1, 0, -0.35], both: 0,
};
const hand = (p: P3, way: P3 = [1, 0.1, 0], edge: P3 = [0, 1, 0]) => ({ p, way, edge });
/** Sitting on something that high. From the middle of the seat, not from where they stood. */
const sit = (high: number, more: Stance = {}): Stance => ({
  hip: [0, high - 0.68, 0], lean: 0.08, footR: [0.27, Math.max(0, high - 0.44), 0.03, 0.1], footL: [0.23, Math.max(0, high - 0.44), -0.03, 0.1],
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
/** The elbow well out, so that the forearm goes along with a gun that lies across. */
const ASIDE: P3 = [-0.25, -0.35, 1];
/** Has a good look at the gun, down the sights, and puts it away. */
const checkGun: Beat[] = [
  [1.5, { R: hand([0.32, 0.98, 0.12], [0.85, 0.3, -0.4], [-0.3, 0.95, 0]), nod: 0.3 }],
  // One side of it and then the other, as far as a wrist goes.
  [2.4, { R: hand([0.33, 1.02, 0.1], [0.8, 0.35, -0.5], [-0.25, 0.75, -0.55]), nod: 0.32, look: -0.05 }], [3.3, { R: hand([0.34, 1.02, 0.12], [0.85, 0.3, -0.4], [-0.2, 0.8, 0.5]), nod: 0.3, look: 0.1 }], [4, { R: hand([0.42, 1.2, 0.08], [1, 0, 0]), elbowR: ASIDE, nod: 0.08, tilt: 0.1 }],
  [5.3, { R: hand([0.42, 1.2, 0.08], [1, 0.02, 0.15]), elbowR: ASIDE, nod: 0.08, tilt: 0.1, twist: 0.2 }], [6, { R: hand([0.32, 0.98, 0.12], [0.85, 0.3, -0.4], [-0.3, 0.95, 0]), nod: 0.2 }],
];
/** A long gun in both hands: it lies across the body with the stock under the right forearm, so that the left hand gets to the barrel. That one goes there by itself: see `help` in `mate.ts`. */
const inBoth = (p: P3, way: P3, edge: P3, elbow: P3, more: Stance = {}): Stance => ({ R: hand(p, way, edge), elbowR: elbow, elbowL: [0.1, -0.5, -0.65], ...more });
const READY = inBoth([0.21, 0.98, 0.17], [0.86, 0.19, -0.47], [-0.17, 0.98, -0.07], [-0.18, -0.14, 0.89]);
/** The same with a long gun. The chest turns to the right, and the gun with it, until it points straight ahead. */
const checkLong: Beat[] = [
  [1.5, { ...READY, nod: 0.3 }], [2.4, inBoth([0.21, 0.99, 0.19], [0.77, 0.35, -0.52], [-0.29, 0.76, -0.59], [-0.2, 0.11, 0.76], { nod: 0.34, look: -0.1 })],
  [3.3, inBoth([0.26, 0.97, 0.14], [0.87, 0.23, -0.43], [-0.19, 0.93, 0.3], [-0.05, 0.08, 0.75], { nod: 0.34, look: -0.1 })],
  [4.1, inBoth([0.18, 1, 0.24], [0.81, 0.11, -0.57], [-0.02, 1, -0.1], [-0.14, 0.14, 0.61], { twist: 0.45, lean: 0.03, nod: 0.12, tilt: 0.12 })],
  [5.3, inBoth([0.18, 1.01, 0.24], [0.82, 0.15, -0.56], [0.01, 1, -0.09], [-0.18, 0.17, 0.51], { twist: 0.58, lean: 0.1, nod: 0.1, tilt: 0.12, look: 0.1 })],
  [5.8, inBoth([0.23, 1.01, 0.2], [0.83, 0.15, -0.53], [-0.05, 1, -0.09], [-0.16, 0.25, 0.82], { twist: 0.33, lean: 0.12, nod: 0.15 })],
  [6.4, { ...READY, nod: 0.2 }],
];
/** Turns the blade over in the light. */
const checkBlade: Beat[] = [
  [1.4, { L: hand([0.34, 0.98, -0.18], [0.1, 1, 0.25]), nod: 0.2 }], [2.4, { L: hand([0.34, 0.98, -0.18], [0.1, 1, 0.3], [0, 0.3, 1]), nod: 0, look: -0.1 }],
  [3.4, { L: hand([0.4, 0.98, -0.2], [0.5, 0.5, -0.7]), R: hand([0.36, 1.04, 0.0]), nod: 0.25 }], [4.6, { L: hand([0.4, 0.98, -0.2], [0.5, 0.5, -0.7]), R: hand([0.44, 1.1, -0.12]), nod: 0.25 }],
];
const shrug: Stance = { R: hand([0.18, 0.98, 0.5], [0.4, 0.5, 0.8]), L: hand([0.18, 0.98, -0.5], [0.4, 0.5, -0.8]), tilt: 0.25, nod: 0.05, up: 0.01 };

/** The back of the belt, where grenades hang. */
const BELT: Stance = { R: hand([-0.1, 0.72, 0.24], [0.2, -1, 0], [0.9, 0.2, 0]), elbowR: [-1, 0.1, 0.5] };
const UPRIGHT: P3 = [-0.3, 1, 0];
/** Halfway over, out to the side: straight ahead is more than a wrist does. */
const SIDEWAYS = hand([0.37, 1.08, -0.24], [0.62, -0.05, -0.78], [-0.78, 0, -0.63]);
/** Held up in front, on its way past the side of the body, and behind it. */
const [SEEN, PASSING, HIDDEN] = [hand([0.38, 0.98, -0.3], [0.35, 0.95, 0], [-0.95, 0.35, 0]), hand([0.1, 0.86, -0.44], [0.1, 1, -0.1], [-0.4, 0.1, 0.9]), hand([-0.26, 0.76, -0.42], [-1, 0, 0.1], [0.1, 0, 1])];
/** The other hand on its way up there. */
const RISING = hand([0.26, 1.12, 0.42], [0, 1, -0.2], [1, 0, 0]);
const scratch = (k: number): P3 => [0.05 + 0.03 * k, 1.44, 0.16];
/**
 * What is this, and how did it get here? The first time something new is in their hands, and now and then while they
 * wait. They have no idea, hold it wrong, and then hold it right.
 */
export const PUZZLED: Record<'axe' | 'shotgun' | 'grenade' | 'any', Beat[]> = {
  // Upside down, staring at the wrong end.
  axe: [
    [1.1, { L: SEEN }], [1.5, { L: SIDEWAYS, nod: 0.1 }], [1.9, { L: hand([0.38, 1.1, -0.14], [0.55, -0.8, 0.2], [-0.8, -0.55, 0]), nod: 0.15 }], [2.4, { L: hand([0.36, 1.12, -0.08], [0.55, -0.8, 0.2], [-0.8, -0.55, 0]), nod: 0.4, tilt: 0.2 }],
    [3, { L: hand([0.36, 1.12, -0.08], [0.55, -0.8, 0.2], [-0.75, -0.4, 0.5]), R: RISING, nod: 0.4, tilt: -0.25 }], [3.6, { L: hand([0.34, 1.1, -0.1], [0.55, -0.8, 0.2], [-0.8, -0.55, 0]), R: { ...HELMET, p: scratch(0) }, tilt: -0.2 }],
    [3.9, { L: hand([0.34, 1.1, -0.1], [0.55, -0.8, 0.2], [-0.8, -0.55, 0]), R: { ...HELMET, p: scratch(1) }, tilt: -0.2 }], [4.2, { L: hand([0.34, 1.1, -0.1], [0.55, -0.8, 0.2], [-0.8, -0.55, 0]), R: { ...HELMET, p: scratch(0) }, tilt: -0.2 }],
    [4.7, { L: SIDEWAYS, R: RISING }], [5.1, { L: hand([0.34, 0.95, -0.24], [0.2, 0.95, 0], [-0.95, 0.2, 0]), nod: -0.1 }], [5.8, { L: hand([0.34, 0.95, -0.24], [0.2, 0.95, 0], [-0.95, 0.2, 0]), nod: 0.15 }],
  ],
  // In both hands, held well away, and then a look into the wrong end.
  shotgun: [
    [0.5, READY], [1.3, inBoth([0.24, 0.92, 0.1], [0.6, 0.14, -0.79], [-0.04, 1, -0.03], [0.04, 0.2, 0.65], { lean: -0.14, nod: 0.05 })], [2.4, inBoth([0.23, 0.93, 0.11], [0.65, 0.2, -0.73], [0, 1, 0.02], [0.16, -0.04, 0.66], { lean: -0.17, look: 0.5, tilt: 0.2 })],
    [3.4, inBoth([0.25, 0.92, 0.08], [0.62, 0.13, -0.78], [-0.03, 1, 0], [0.09, 0.15, 0.87], { lean: -0.17, look: -0.5, tilt: -0.2 })], [4.1, inBoth([0.27, 0.98, 0.1], [0.49, 0.67, -0.56], [-0.8, 0.6, -0.01], [-0.03, -0.09, 0.84], { nod: 0.05, look: -0.5, tilt: -0.1 })],
    [4.6, inBoth([0.26, 0.99, 0.1], [0.46, 0.69, -0.56], [-0.8, 0.6, -0.01], [-0.03, -0.09, 0.84], { nod: 0.1, look: -0.6, tilt: -0.25, lean: 0.03 })], [5.1, inBoth([0.28, 0.94, 0.09], [0.44, 0.68, -0.59], [-0.78, 0.63, -0.01], [-0.15, -0.23, 0.7], { lean: -0.16, nod: -0.1, look: -0.4 })],
    [5.9, { ...READY, nod: 0.1 }], [6.6, READY],
  ],
  // Takes one off the belt, weighs it, finds that the pin is loose, and very gently puts it back. `mate.ts` shows the grenade itself.
  grenade: [
    [0.6, { ...BELT, look: 0.3, nod: 0.15 }], [0.85, { ...BELT, look: 0.3, nod: 0.15 }], [1.6, { R: hand([0.36, 1.0, 0.16], [0.6, 0.3, 0], UPRIGHT), nod: 0.28 }],
    // Up and down in the palm.
    ...[2.1, 2.7, 3.3].flatMap((t): Beat[] => [[t, { R: hand([0.36, 0.95, 0.16], [0.6, 0.3, 0], UPRIGHT), nod: 0.3 }], [t + 0.3, { R: hand([0.36, 1.03, 0.16], [0.6, 0.3, 0], UPRIGHT), nod: 0.24 }]]),
    [4, { R: hand([0.36, 0.98, 0.16], [0.6, 0.3, 0], UPRIGHT), nod: 0.36, tilt: 0.2 }], [4.5, { R: hand([0.36, 0.98, 0.16], [0.6, 0.3, 0], UPRIGHT), nod: 0.38, tilt: 0.2 }],
    // Oh.
    [4.8, { R: hand([0.52, 1.0, 0.3], [0.8, 0.1, 0.1], UPRIGHT), lean: -0.2, look: -0.6, nod: 0.05 }], [6, { R: hand([0.52, 1.0, 0.3], [0.8, 0.1, 0.1], UPRIGHT), lean: -0.2, look: -0.65, nod: 0.05 }],
    [7.2, { ...BELT, look: 0.3, nod: 0.2 }], [7.5, { ...BELT, look: 0.3, nod: 0.2 }], [8.2, {}],
  ],
  // What was that behind the back? A look at it, a look about, and quickly behind the back again: past the hip, pointing away from them.
  any: [
    [1.2, { L: SEEN }], [2.1, { L: SEEN, nod: 0.3, look: -0.25 }], [2.8, { ...shrug, L: hand([0.3, 1, -0.45], [0.3, 0.95, -0.2], [-0.95, 0.3, 0]) }],
    [3.4, { L: SEEN, R: { ...HELMET, p: scratch(0) }, look: 0.8 }], [4, { L: SEEN, R: { ...HELMET, p: scratch(1) }, look: -0.8 }],
    [4.45, { L: PASSING, elbowL: [-0.9, -0.3, -0.5], look: -0.3 }], [4.9, { L: HIDDEN, elbowL: [-0.8, -0.2, -0.5], nod: -0.15 }], [6, { L: HIDDEN, elbowL: [-0.8, -0.2, -0.5], look: 0.5, nod: -0.15, side: 0.06 }],
    // It has to come out the same way.
    [6.55, { L: PASSING, elbowL: [-0.9, -0.3, -0.5], look: -0.2 }], [7.1, { L: SEEN, nod: 0.1 }],
  ],
};

export interface Kit {
  melee: MeleeKind;
  gun: GunKind;
  grenades: boolean;
}
/** Which hands have something in them, the right one first. */
export type Hands = [R: boolean, L: boolean];
const only = ([r, l]: Hands, s: Stance): Stance => ({ ...(r && { R: s.R, ...(s.elbowR && { elbowR: s.elbowR }) }), ...(l && { L: s.L, ...(s.elbowL && { elbowL: s.elbowL }) }) });
/** What is too long to sit down with on the back. */
export const longOnes = (kit: Kit): Hands => [isLong(kit.gun), isLong(kit.melee)];
/** How things are carried from one place to another: upright, in front of them. */
export const CARRIED: Stance = { R: hand([0.27, 1.02, 0.25], [0.5, 0.85, -0.14], [-0.86, 0.49, -0.14]), L: hand([0.28, 0.95, -0.26], [0.08, 1, -0.04], [-1, 0.08, 0]) };
/** Leaning against the front of what they sit on, head down, one on either side: how far the edge of it is, how high, and how much it leans. */
const LEANS: Partial<Record<PlaceId, [edge: number, high: number, slant: number]>> = { sofa: [0.13, 0.38, 0.26], crate: [0.23, 0.6, 0.1] };
export const leansAt = (place: PlaceId): boolean => place in LEANS;
export function leant(place: PlaceId, kind: MeleeKind | GunKind): { p: P3; way: P3; edge: P3 } {
  const [edge, high, slant] = LEANS[place]!;
  const [s, c] = [Math.sin(slant), Math.cos(slant)];
  const side = handOf(kind) === 'R' ? 1 : -1;
  const long = kind === 'sword' ? 0.83 : kind === 'axe' ? 0.7 : 0.68;
  // A blade stands on its end a little further out, so that the head of an axe is clear of the seat, and turned the way the arm
  // comes down with it: turned any other way, the wrist has to do it.
  const out = kind === 'shotgun' ? 0 : place === 'sofa' ? 0.1 : 0.05;
  const turned = kind === 'shotgun' ? 0 : 1.45;
  const [across, along] = [Math.cos(turned), -Math.sin(turned)];
  return { p: [out + edge + (high - 0.02) * (s / c) - long * s, 0.02 + long * c, 0.37 * side], way: [s, -c, 0], edge: [along * c, along * s, -side * across] };
}
export interface Act {
  beats: Beat[];
  /** Something in the right hand that is not part of the model. */
  grenade?: [from: number, to: number];
  /** Which hands need their weapon for it. Taking it out comes before the first beat, and putting it away after the last. */
  uses?: Hands;
  /** After this they go somewhere else. */
  enough?: boolean;
  /** Something else joins in. */
  name?: 'muddle';
  /** Which of the things the arms get up to with whoever is on the platform. */
  prank?: number;
  /** How far away everybody else has to be for it, in tiles. */
  wide?: number;
  /** What sometimes happens instead. */
  slips?: Act;
  /** A dagger stands on a finger of the right hand for this long, and at the end of it is taken again or falls. */
  balance?: { from: number; to: number; falls?: true };
}
const act = (beats: Beat[], uses?: Hands): Act => ({ beats, ...(uses && { uses }) });
const [RIGHT, LEFT, BOTH]: Hands[] = [[true, false], [false, true], [true, true]] as const;
/** When it is off the belt. */
const GRENADE: [number, number] = [0.78, 7.4];
/** Something new that has just been handed over, so it is in the hand already, and the other hand is full as well. */
export function puzzledBy(what: MeleeKind | GunKind): Act {
  const right = what === 'handgun' || what === 'shotgun';
  const beats = PUZZLED[what === 'axe' || what === 'shotgun' ? what : 'any'];
  // The handgun has no story of its own to tell.
  if (what === 'handgun') return SHOWS[0]!;
  const two: Hands = [right, !right];
  return act([...beats.map(([at, s]): Beat => [at - 0.6, { ...ARMS_OUT, ...s, ...only([!right, right], ARMS_OUT), ...only(two, s) }]), [beats.at(-1)![0] + 0.2, ARMS_OUT]], BOTH);
}
/** What fits somebody with these, in no particular order. */
export function puzzles(kit: Kit): Act[] {
  return [act(PUZZLED.any, LEFT), ...(kit.melee === 'axe' ? [act(PUZZLED.axe, LEFT)] : []), ...(kit.gun === 'shotgun' ? [act(PUZZLED.shotgun, RIGHT)] : []), ...(kit.grenades ? [{ beats: PUZZLED.grenade, grenade: GRENADE }] : [])];
}

const SOFA = sit(0.38, { lean: -0.14, ...both([0.27, 0.7, 0.17], [-0.7, -0.5, 0.6]) });
/** Forward, with the forearms on the knees. */
const SLUMP: Stance = { ...SOFA, lean: 0.34, nod: -0.12, ...both([0.36, 0.84, 0.1], [-0.4, -0.6, 0.8]) };
const CRATE = sit(0.73, { footR: [0.33, 0.2, 0.03, 0.1], footL: [0.31, 0.2, -0.03, 0.1] });
const BED = sit(0.42);
const [HANG, KICK]: Stance['footR'][] = [[0.31, 0.2, 0.03, 0.1], [0.42, 0.26, 0.03, 0]];
const SWING: Beat[] = [[1, CRATE], [1.6, { ...CRATE, footR: KICK! }], [2.1, { ...CRATE, footR: HANG!, footL: KICK! }], [2.6, { ...CRATE, footR: KICK!, footL: HANG!, look: 0.4 }], [3.1, { ...CRATE, footR: HANG!, footL: KICK!, look: 0.4 }], [4, CRATE], [5.4, { ...CRATE, look: -0.5 }]];
/** Forearms on the edge of the bar, feet on its rail. */
const LEAN = sit(0.695, { lean: 0.2, nod: -0.04, footR: [0.2, 0.2, 0.03, 0.1], footL: [0.18, 0.2, -0.03, 0.1], ...both([0.35, 0.95, 0.1], [-0.5, -0.7, 0.6]) });
/** Standing at a railing with both hands on it, looking down over the ship. */
const PERCH: Stance = { hip: [-0.06, -0.03, 0], lean: 0.6, nod: 0.02, footR: [-0.16, 0, 0.02], footL: [0.02, 0, -0.02, 0], R: { p: [0.36, 0.665, 0.25], way: [0.25, 0, 0.97], edge: [0.95, -0.2, -0.25], free: true }, L: { p: [0.36, 0.665, -0.25], way: [0.25, 0, -0.97], edge: [0.95, -0.2, 0.25], free: true }, elbowR: [-0.5, 0.1, 0.85], elbowL: [-0.5, 0.1, -0.85] };
const PERCHED: Beat[][] = [
  [[1, PERCH], [2.6, { ...PERCH, look: 0.45, nod: 0.2 }], [4.6, { ...PERCH, look: 0.5, nod: 0.25 }], [6.4, { ...PERCH, look: -0.35, nod: 0.22 }], [8.4, { ...PERCH, look: -0.4, nod: 0.16 }], [9.6, PERCH]],
  // The other foot, and a long look at nothing much.
  [[1.2, { ...PERCH, hip: [-0.1, -0.03, 0.05], roll: 0.05, footL: [-0.12, 0.03, -0.02, 0.5], tilt: 0.12 }], [4, { ...PERCH, hip: [-0.1, -0.03, 0.05], roll: 0.05, footL: [-0.12, 0.03, -0.02, 0.5], tilt: 0.12, nod: 0.24, look: -0.15 }], [5.4, PERCH], [6.6, { ...PERCH, lean: 0.5, nod: -0.2 }], [8, PERCH]],
];

/**
 * Over on to their side, from sitting (0) to lying (1): first the shoulder goes down on the arm, and only then the legs
 * come up. The bottom stays on the mattress all the way. On their side because of the tanks; the pillow is on their right.
 */
function over(k: number, more: Stance = {}): Stance {
  const part = (a: number, b: number) => { const t = Math.max(0, Math.min(1, (k - a) / (b - a))); return t * t * (3 - 2 * t); };
  const [falls, legs] = [part(0, 0.8), part(0.3, 1)];
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  // The chest goes first and the hips follow.
  const roll = 1.5 * mix(part(0.05, 0.95), falls, 0.4);
  const [c, s] = [Math.cos(roll), Math.sin(roll)];
  // Where the hips are, and from that how far everything is moved, as they topple about where they stand.
  const [low, y, z] = [mix(-0.26, 0, legs), mix(0.42, 0.67, falls), mix(0, 0.06, falls)];
  const [up, aside] = [y - (0.68 + low) * c, z - (0.68 + low) * s];
  const foot = (at: P3, side: number): Stance['footR'] => {
    const [dy, dz] = [at[1] - up, at[2] - aside];
    return [at[0], dy * c + dz * s - 0.1, dz * c - dy * s - 0.135 * side + aside, 0.1 * (1 - legs)];
  };
  const lift = Math.sin(legs * Math.PI) * 0.06;
  return {
    fall: [0, roll], up, aside, go: -0.06 * falls, hip: [0, low, 0], lean: mix(0.16, 0.06, falls), side: 0.4 * Math.sin(Math.min(1, k * 1.15) * Math.PI), tilt: mix(0, 0.06, falls), nod: mix(0.2, 0, falls),
    footR: foot([mix(0.27, 0.06, legs), mix(0.1, 0.53, legs) + lift, mix(0.165, -0.42, legs)], 1), footL: foot([mix(0.23, 0.16, legs), mix(0.1, 0.69, legs) + lift, mix(-0.165, -0.36, legs)], -1),
    // The hand on that side goes down on the bed first, and ends up under the head.
    R: hand([mix(0.27, 0.2, k), mix(0.76, 1.12, part(0.5, 1)), mix(0.2, 0.12, k) + 0.2 * Math.sin(part(0, 0.9) * Math.PI)], [mix(1, 0.3, k), mix(-0.2, 1, part(0.5, 1)), 0]),
    L: hand([mix(0.27, 0.24, k), mix(0.76, 0.86, k), mix(-0.2, -0.04, k)], [mix(1, 0.6, k), mix(-0.2, -0.5, k), mix(0, 0.6, k)]), ...more,
  };
}
const DOWN = (more: Stance = {}): Stance => over(1, more);
const LIES = Array.from({ length: 17 }, (_, i) => i / 16);
const calm = (k: number) => k * k * (3 - 2 * k);
const nap: Beat[] = [
  [0.5, BED], [1.5, { ...BED, lean: -0.12, nod: -0.4, R: hand([0.02, 1.58, 0.36], [0, 1, 0.3], [1, 0, 0]), L: hand([0.2, 1.24, -0.06], [0.1, 0.8, 0.6]), elbowR: [0, 0, 1] }],
  [2.7, { ...BED, lean: -0.16, nod: -0.48, side: 0.08, R: hand([-0.04, 1.6, 0.42], [0, 1, 0.4], [1, 0, 0]), L: hand([0.19, 1.25, -0.05], [0.1, 0.8, 0.6]), elbowR: [0, 0, 1] }], [3.7, over(0)],
  ...LIES.map((k): Beat => [3.9 + k * 2.6, over(calm(k)), true]), ...[8.2, 10, 11.8, 13.6, 15.4].map((t, i): Beat => [t, DOWN(i % 2 ? {} : { lean: 0.09, L: hand([0.25, 0.88, -0.05], [0.6, -0.5, 0.6]), ...(i === 2 && { nod: 0.12 }) })]),
  [16, DOWN({ nod: -0.2, look: -0.3 })], ...LIES.map((k): Beat => [16.3 + k * 2.3, over(calm(1 - k)), true]), [19.4, { ...BED, look: 0.4 }], [20, BED],
];
/** Sat down to work on something. It was here a moment ago. */
const BENCH = sit(0.64, { lean: 0.14, nod: 0.25, footR: [0.24, 0.02, 0.03], footL: [0.2, 0.02, -0.03], ...both([0.36, 0.94, 0.13], [-0.5, -0.7, 0.6]) });
const lost: Beat[] = [
  [0.7, BENCH], [1.5, { ...BENCH, nod: 0.45 }], [2.2, { ...BENCH, look: -0.7, twist: -0.2, nod: 0.35 }], [3, { ...BENCH, look: 0.75, twist: 0.2, nod: 0.35 }],
  // Lifts both hands to see whether it is under them.
  [3.7, { ...BENCH, nod: 0.45, ...both([0.3, 1.14, 0.24], [-0.4, -0.7, 0.8]) }], [4.6, { ...BENCH, nod: 0.45, ...both([0.3, 1.14, 0.24], [-0.4, -0.7, 0.8]) }],
  // On the floor, then? On either side.
  [5.5, { ...BENCH, side: 0.38, lean: 0.1, look: 0.6, nod: 0.6, R: hand([0.2, 0.8, 0.42], [0.3, -1, 0.1]) }], [6.3, { ...BENCH, side: 0.38, lean: 0.1, look: 0.4, nod: 0.6, R: hand([0.24, 0.8, 0.42], [0.3, -1, 0.1]) }], [7.2, { ...BENCH, side: -0.38, lean: 0.1, look: -0.6, nod: 0.6, L: hand([0.2, 0.8, -0.42], [0.3, -1, -0.1]) }], [8, { ...BENCH, side: -0.34, lean: 0.1, look: -0.4, nod: 0.6, L: hand([0.24, 0.8, -0.42], [0.3, -1, -0.1]) }],
  [8.8, { ...BENCH, lean: 0.04, nod: 0, R: { ...HELMET, p: [0.05, 1.44, 0.23] } }], [9.1, { ...BENCH, lean: 0.04, nod: 0, look: 0.2, R: { ...HELMET, p: [0.08, 1.44, 0.23] } }], [9.4, { ...BENCH, lean: 0.04, look: -0.2, R: { ...HELMET, p: [0.05, 1.44, 0.23] } }], [9.7, { ...BENCH, lean: 0.04, look: 0.2, R: { ...HELMET, p: [0.08, 1.44, 0.23] } }],
  [10.5, { ...BENCH, lean: 0, ...shrug }], [11.6, { ...BENCH, lean: 0, ...shrug, look: 0.4 }], [12.4, BENCH],
];
/** The left hand up beside the helmet, where the left arm taps it. */
const SWAT = hand([0.1, 1.42, -0.27], [-0.2, 1, 0.3], [1, 0, 0]);
/** On the platform, although nobody asked for anything. The arms do their half in `arms.ts`, to the same seconds. */
const muddle: Beat[] = [
  [0.6, {}], [1.6, { nod: -0.15 }], [2.4, { look: 0.75, twist: 0.12 }], [3.1, { look: 0.75, twist: 0.12, tilt: 0.15 }], [3.8, { look: -0.75, twist: -0.12 }], [4.5, { look: -0.75, twist: -0.12, tilt: -0.15 }],
  [5.2, shrug], [6.1, { ...shrug, tilt: -0.2, look: 0.2 }], [6.6, { nod: -0.1 }],
  // Tapped on the helmet.
  [7.25, { nod: -0.1 }], [7.45, { nod: 0.3, lean: 0.1 }], [7.9, { nod: -0.15, lean: -0.05, look: -0.35, L: SWAT }], [8.15, { nod: -0.15, look: -0.45, L: { ...SWAT, p: [0.16, 1.5, -0.36] } }], [8.4, { nod: -0.15, look: -0.35, L: SWAT }], [8.8, { nod: -0.1, look: -0.4 }], [9.5, { ...shrug, look: -0.3 }], [10.4, { ...shrug, look: 0.3 }], [11.2, {}], [12.4, { look: 0.5, nod: -0.15 }], [13, {}],
];
/** Pulled at the left ankle, and when they look there is nobody. Then at the other one. */
const wobble = (s: 1 | -1, k: number): Stance => ({
  side: -0.1 * s * k, lean: 0.08, nod: 0.1, hip: [0, -0.03, 0.05 * s],
  ...(s < 0 ? { footR: [0.06, 0, -0.02], footL: [-0.13, 0.05 * k, -0.02, 0.4] } : { footL: [0.06, 0, 0.02], footR: [-0.13, 0.05 * k, 0.02, 0.4] }),
  R: hand([0.16, 1.02, 0.46], [0.5, 0.1, 0.9]), L: hand([0.16, 1.02, -0.46], [0.5, 0.1, -0.9]), elbowR: [-0.3, -0.6, 0.8], elbowL: [-0.3, -0.6, -0.8],
});
const ankles: Beat[] = [
  [1, {}], [2.1, { look: 0.3, nod: -0.05 }], [2.35, wobble(-1, 1)], [2.6, wobble(-1, 0.6)], [2.9, wobble(-1, 1)], [3.3, { hip: [0, -0.02, 0] }],
  // Who was that?
  [3.8, { look: -0.8, twist: -0.2, nod: 0.45 }], [4.7, { look: -0.8, twist: -0.2, nod: 0.45 }], [5.4, { look: 0.6, twist: 0.12 }], [6.2, { look: 0.5 }],
  [6.5, wobble(1, 1)], [6.75, wobble(1, 0.6)], [7, wobble(1, 1)],
  // Stamps on it, and is too late.
  [7.35, { hip: [0, -0.02, -0.03], footR: [0.05, 0.16, 0], nod: 0.4, look: 0.4 }], [7.5, { hip: [0, -0.05, 0], footR: [0.05, 0, 0], nod: 0.45, look: 0.4 }], [8.1, { nod: 0.4, look: 0.5 }],
  [8.8, { ...shrug, look: 0.3 }], [9.7, { ...shrug, look: -0.3, tilt: 0.1 }], [10.5, {}],
];
/** The right hand held out to be shaken, `up` higher. */
const shakes = (up = 0): Stance => ({ R: hand([0.36, 0.98 + up, 0.17], [0.95, 0, -0.1], [0, 0.2, -1]), elbowR: [-0.5, -0.8, 0.3], look: 0.15, nod: 0.12, lean: 0.06 });
const handshake: Beat[] = [
  [0.8, {}], [1.5, { look: 0.3, nod: 0.15 }], [2.2, shakes()], [2.9, shakes()],
  // Gone again.
  [3.3, { ...shakes(), look: 0.4, nod: -0.25 }], [4, { ...shakes(), look: 0.4, nod: -0.25 }], [4.5, { look: 0.3, nod: 0.1 }], [5.6, { look: 0.3, nod: 0.12, tilt: 0.14 }],
  // All right, once more.
  [6.2, shakes()], [6.5, shakes(0.07)], [6.75, shakes(-0.03)], [7, shakes(0.07)], [7.25, shakes(-0.03)], [7.5, shakes(0.05)], [7.8, shakes()], [8.5, { nod: 0.25 }], [8.9, { nod: -0.05 }], [9.6, {}],
];
/** Rock, paper, scissors. An arm with a claw has only the scissors, and still wins. */
const fist = (up: number): Stance => ({ R: hand([0.3, 0.98 + up, 0.16], [0.75, 0.4, -0.3], [-0.3, 0.8, -0.4]), L: hand([0.24, 0.86, -0.06], [0.5, -0.2, 0.8], [0.3, 0.9, 0]), elbowL: [-0.4, -0.7, -0.7], look: 0.12, nod: 0.24 });
const paper: Stance = { ...fist(0), R: hand([0.38, 0.98, 0.16], [1, -0.05, -0.1], [0, 1, 0]) };
const ROUND: Beat[] = [[0.3, fist(0.12)], [0.5, fist(-0.03)], [0.8, fist(0.12)], [1, fist(-0.03)], [1.3, fist(0.12)], [1.5, fist(-0.02)], [1.65, paper], [2.5, paper]];
const game: Beat[] = [
  [0.8, { look: 0.3 }], ...ROUND.map(([t, s]): Beat => [t + 1.2, s]), [4.2, { ...paper, nod: 0.5 }], [4.9, { nod: 0.45, side: 0.06 }],
  // Best of three?
  ...ROUND.map(([t, s]): Beat => [t + 5.2, s]), [8.2, { nod: 0.4, lean: 0.12, R: hand([0.1, 0.8, 0.28], [0.6, -0.8, 0]) }], [9.2, { ...shrug, look: 0.3 }], [10.1, { ...shrug, look: 0.4, tilt: 0.12 }], [10.8, {}],
];
const PRANKS = [muddle, ankles, handshake, game];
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
  if (place === 'sofa') return [...looks(SOFA), [[1, SOFA], [2.1, SLUMP], [4, { ...SLUMP, look: 0.35 }], [6, { ...SLUMP, look: -0.3, nod: 0 }], [7.2, SOFA]] as Beat[]].map((b) => act(b));
  if (place === 'rail') return PERCHED.map((b) => act(b));
  if (place === 'crate') return [SWING, ...looks(CRATE)].map((b) => act(b));
  if (place === 'bar') return looks(LEAN).map((b) => act(b));
  if (place === 'bunk') return [{ beats: nap, enough: true }];
  if (place === 'bench') return [{ beats: lost, enough: true }];
  if (place === 'weapons') return PRANKS.map((beats, prank) => ({ beats, prank, enough: true, name: 'muddle' }));
  if (place === 'spar' && kit.melee !== 'axe') return practice(kit);
  if (place === 'window') return [...looks(), hips].map((b) => act(b));
  if (place === 'admire') return [act(hips), ...looks({ nod: -0.05 }).map((b) => act(b))];
  return [...looks().map((b) => act(b)), act(weight), act(hips), act(stretch), act(kit.gun === 'shotgun' ? checkLong : checkGun, RIGHT), act(checkBlade, LEFT), ...(kit.melee === 'dagger' ? practice(kit) : []), ...puzzles(kit)];
}
/** The blade points out to the side, so that whoever looks at him sees the flat of it. */
const FACES: P3 = [-0.05, 0.3, 0.95];
/** On the platform, for the arms to reach. */
export const ARMS_OUT: Stance = {
  R: hand([0.27, 0.98, 0.4], [0.61, 0.61, 0.51], [-0.54, 0.79, -0.29]), L: hand([0.27, 0.93, -0.4], [0.12, 0.95, -0.3], FACES), elbowR: [-0.8, -0.8, 0.4], elbowL: [-0.8, -0.8, -0.4],
  footR: [-0.04, 0, 0.05], footL: [0.06, 0, -0.05], hip: [0, -0.015, 0.02], nod: 0.05,
};
const SHOWN = hand([0.29, 1.02, 0.39], [0.65, 0.54, 0.51], [-0.5, 0.82, -0.28]);
/** And has a look at one and then the other, weighing them. */
export const SHOWS: Act[] = [act([
  [1, { ...ARMS_OUT, look: 0.55, nod: 0.18, twist: 0.08 }], [1.6, { ...ARMS_OUT, look: 0.55, nod: 0.2, twist: 0.08, R: SHOWN }], [2.4, { ...ARMS_OUT, look: 0.5, nod: 0.18, twist: 0.08 }],
  [3.4, { ...ARMS_OUT, look: -0.55, nod: 0.18, twist: -0.08 }], [4, { ...ARMS_OUT, look: -0.55, nod: 0.2, twist: -0.08, L: hand([0.29, 0.98, -0.39], [0.16, 0.95, -0.25], FACES) }], [4.8, { ...ARMS_OUT, look: -0.5, nod: 0.18, twist: -0.08 }], [5.8, ARMS_OUT], [8, ARMS_OUT],
], BOTH)];
/** With everything in hand again. */
export const ARMED: Stance = { both: 0 };
const [HELD_BLADE, HELD_UP] = [hand([0.32, 0.88, -0.33], [0.93, 0.33, -0.17], [-0.34, 0.94, 0]), hand([0.32, 0.88, -0.33], [0.36, 0.93, -0.05], [-0.93, 0.36, 0])];
/** A pistol points the way the forearm does, a little down, where a long gun stands upright. */
const PISTOL = new Map<Stance['R'], Stance['R']>([[CARRIED.R, hand([0.3, 0.93, 0.23], [0.95, -0.3, 0], [0.3, 0.95, 0])], [ARMS_OUT.R, hand([0.27, 1, 0.38], [0.92, -0.24, 0.3], [0.23, 0.97, 0.07])], [SHOWN, hand([0.29, 1.05, 0.37], [0.93, -0.16, 0.32], [0.15, 0.99, 0.05])]]);
/** The same pose with the hands the way they are round what they have: a wrist hardly bends while it carries something. */
export function fits(s: Stance, kit: Kit): Stance {
  if (s === ARMED) return { ...s, L: kit.melee === 'sword' ? HELD_BLADE : HELD_UP };
  const R = kit.gun === 'handgun' && PISTOL.get(s.R);
  return R ? { ...s, R } : s;
}
/** How they sit there while nothing else is going on. */
export const SEATS: Partial<Record<PlaceId, Stance>> = { sofa: SOFA, crate: CRATE, bunk: BED, bench: BENCH, bench2: BENCH, rail: PERCH, bar: LEAN, bar2: LEAN, bar3: LEAN };
const PRESS = (k: number): Stance => ({ R: hand([0.34 + 0.06 * k, 1.0 + 0.05 * k, 0.1], [1, 0.1, 0]), nod: 0.2, lean: 0.05 + 0.03 * k });
const ORDER: Act[] = [act([[0.6, LEAN], [2, { ...LEAN, nod: -0.25, look: 0.25 }], [4.5, { ...LEAN, nod: -0.25, look: 0.1 }], [6, LEAN]])];
/** At the radio, the panel and the bar, for as long as that screen is open. */
export const BUSY: Partial<Record<PlaceId, Act[]>> = {
  radio: [act([[0.6, { ...PRESS(0), nod: 0.35 }], [1.2, { ...PRESS(0.5), nod: 0.35 }], [2.4, { L: hand([0.06, 1.34, -0.2], [0, 1, 0]), R: PRESS(0.5).R!, tilt: -0.2 }], [5, { L: hand([0.06, 1.34, -0.2], [0, 1, 0]), R: PRESS(0).R!, tilt: -0.25, nod: 0.2 }], [6, PRESS(0)]])],
  panel: [act([[0.6, PRESS(0)], [1, PRESS(1)], [1.4, PRESS(0)], [2.4, { ...PRESS(0), tilt: 0.2 }], [2.8, PRESS(1)], [3.2, PRESS(0)], [5, { nod: 0.1 }]])],
  bar: ORDER, bar2: ORDER, bar3: ORDER,
};
/** For looking at them one by one, and for the tests. */
/**
 * An arm by its joints: which way the upper arm points from the shoulder, which way the forearm points from the elbow, and,
 * for the left one, the blade. A swing has to be said like this. If only the hand is told where to go it goes there in a
 * straight line, and the arm folds up and unfolds to follow it.
 */
interface Swing {
  at: number;
  upper: P3;
  fore: P3;
  blade: P3;
  /** The right arm, which only keeps the balance. */
  off?: [upper: P3, fore: P3];
  /** Twist, lean and nod, then how far the hips go forwards and down. */
  trunk?: [twist: number, lean: number, nod: number, ahead: number, low: number];
  /** The left foot, forwards and up. The right one stays behind. */
  step?: [x: number, y: number];
}
const REST_OFF: [P3, P3] = [[-0.15, -0.95, 0.28], [0.5, -0.8, 0.05]];
const unit = ([x, y, z]: P3): P3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
function swings(keys: Swing[]): Beat[] {
  const at = keys.map((k) => k.at);
  const lines = keys.map(({ upper, fore, blade, off = REST_OFF, trunk = [0, 0, 0.05, 0, 0.03], step = [0.1, 0] }) => [...unit(upper), ...unit(fore), ...unit(blade), ...unit(off[0]), ...unit(off[1]), ...trunk, ...step]);
  const all = lines[0]!.map((_, i) => smoothly(at, lines.map((l) => l[i]!)));
  const beats: Beat[] = [];
  for (let n = 0; ; n++) {
    const t = Math.min(at.at(-1)!, at[0]! + n * 0.04);
    const v = all.map((f) => f(t));
    const way = (i: number) => unit([v[i]!, v[i + 1]!, v[i + 2]!]);
    const [twist, lean, nod, ahead, low, x, y] = v.slice(15) as [number, number, number, number, number, number, number];
    // The joints of the body in `person.ts`.
    const wrist = (u: P3, f: P3, side: number) => [0, 1, 2].map((i) => [0, 1.12, 0.25 * side][i]! + u[i]! * 0.281 + f[i]! * 0.262) as P3;
    // Elbows are not told in the chest's own directions, so they turn with it here.
    const turned = ([a, b, c]: P3): P3 => [a * Math.cos(twist) - c * Math.sin(twist) + b * lean, b - a * lean, a * Math.sin(twist) + c * Math.cos(twist)];
    const [u, f, b, ru, rf] = [way(0), way(3), way(6), way(9), way(12)];
    beats.push([t, {
      twist, lean, nod, hip: [ahead, -low, 0], footR: [-0.14, 0, 0.05], footL: [x, y, -0.04],
      // The fingers go across the handle, so the forearm comes from where the back of the hand is.
      L: hand(wrist(u, f, -1), b, [-f[0], -f[1], -f[2]]), elbowL: turned(u),
      R: hand(wrist(ru, rf, 1), rf, [rf[1], -rf[0], 0]), elbowR: turned(ru),
    }, true]);
    if (t >= at.at(-1)!) return beats;
  }
}
/** A few cuts at nobody, as if in a fight. Only where there is room: see `wide`. */
const GUARD: Omit<Swing, 'at'> = { upper: [0.25, -0.9, -0.3], fore: [0.86, 0.32, 0.16], blade: [0.32, 0.94, 0.1] };
/** Over the shoulder, elbow in front and the blade behind. */
const RAISED: Omit<Swing, 'at'> = { upper: [0.5, 0.2, -0.8], fore: [-0.25, 0.95, 0.12], blade: [-0.78, 0.55, 0.1], off: [[0.2, -0.92, 0.3], [0.8, -0.3, 0.1]], trunk: [-0.4, -0.05, 0, -0.03, 0.03] };
const AWAY: [P3, P3] = [[-0.5, -0.8, 0.32], [0.15, -0.95, 0.2]];
const spar: Beat[] = [
  ...swings([
    { ...GUARD, at: 1.25, trunk: [0, 0, 0, 0, 0.01], step: [0, 0] }, { ...GUARD, at: 1.9 }, { ...GUARD, at: 2.3 },
    // Down across.
    { ...RAISED, at: 2.85 }, { ...RAISED, at: 2.95 },
    { at: 3.13, upper: [0.85, -0.05, -0.5], fore: [0.78, 0.4, 0.3], blade: [0.35, 0.9, 0.2], trunk: [0, 0.08, 0.05, 0.03, 0.05], step: [0.17, 0.03] },
    { at: 3.28, upper: [0.8, -0.58, 0.0], fore: [0.78, -0.4, 0.45], blade: [0.62, 0.2, 0.75], off: AWAY, trunk: [0.32, 0.16, 0.08, 0.06, 0.08], step: [0.22, 0] },
    { at: 3.5, upper: [0.6, -0.78, 0.06], fore: [0.55, -0.5, 0.66], blade: [0.12, -0.3, 0.95], off: AWAY, trunk: [0.42, 0.15, 0.08, 0.05, 0.08], step: [0.22, 0] },
    { at: 3.8, upper: [0.58, -0.78, 0.04], fore: [0.55, -0.45, 0.7], blade: [0.1, -0.2, 0.97], off: AWAY, trunk: [0.42, 0.14, 0.08, 0.05, 0.08], step: [0.22, 0] },
    // And back out the same way.
    { at: 4.02, upper: [0.72, -0.5, -0.4], fore: [0.88, -0.05, 0.0], blade: [0.72, 0.55, 0.4], trunk: [0.05, 0.08, 0.05, 0.04, 0.07], step: [0.22, 0] },
    { at: 4.2, upper: [0.48, -0.36, -0.8], fore: [0.68, 0.2, -0.7], blade: [0.42, 0.75, -0.5], trunk: [-0.3, 0.03, 0.02, 0.02, 0.06], step: [0.22, 0] },
    { at: 4.5, upper: [0.3, -0.5, -0.8], fore: [0.5, 0.35, -0.78], blade: [0, 0.8, -0.6], trunk: [-0.38, 0, 0, 0, 0.05], step: [0.22, 0] },
    { ...GUARD, at: 5.2, step: [0.16, 0] }, { ...GUARD, at: 5.6, step: [0.16, 0] },
    // Holds something off above the head, and answers it.
    { at: 6, upper: [0.82, 0.12, -0.5], fore: [0.4, 0.78, 0.42], blade: [0.35, 0.05, 0.93], trunk: [-0.1, -0.04, -0.12, -0.04, 0.1], step: [0.16, 0] },
    { at: 6.12, upper: [0.8, 0.02, -0.52], fore: [0.36, 0.76, 0.42], blade: [0.35, 0.0, 0.93], trunk: [-0.1, -0.06, -0.12, -0.06, 0.12], step: [0.16, 0] },
    { at: 6.4, upper: [0.8, 0.12, -0.5], fore: [0.4, 0.78, 0.42], blade: [0.35, 0.05, 0.93], trunk: [-0.1, -0.04, -0.1, -0.04, 0.1], step: [0.16, 0] },
    { ...RAISED, at: 6.85, step: [0.16, 0] },
    { at: 7.03, upper: [0.88, -0.05, -0.45], fore: [0.8, 0.4, 0.2], blade: [0.35, 0.92, 0.1], trunk: [0, 0.1, 0.05, 0.06, 0.07], step: [0.26, 0.04] },
    { at: 7.18, upper: [0.85, -0.5, -0.1], fore: [0.86, -0.38, 0.28], blade: [0.76, 0.35, 0.5], off: AWAY, trunk: [0.25, 0.22, 0.1, 0.12, 0.12], step: [0.34, 0] },
    { at: 7.4, upper: [0.68, -0.72, 0], fore: [0.68, -0.58, 0.42], blade: [0.6, -0.1, 0.75], off: AWAY, trunk: [0.32, 0.22, 0.1, 0.12, 0.13], step: [0.34, 0] },
    { at: 7.95, upper: [0.66, -0.74, 0], fore: [0.68, -0.56, 0.42], blade: [0.6, -0.06, 0.75], off: AWAY, trunk: [0.32, 0.2, 0.1, 0.12, 0.13], step: [0.34, 0] },
    // Nobody left.
    { ...GUARD, at: 8.8, step: [0.12, 0] }, { ...GUARD, at: 9.3 }, { ...GUARD, at: 9.9, trunk: [0, 0, 0, 0, 0.01], step: [0, 0] },
  ]),
];
/** The right hand held out with something standing on it. */
const under = (x = 0, z = 0, more: Stance = {}): Stance => ({ L: hand([0.2, 0.92, -0.38], [0.5, 0.2, -0.8]), nod: 0.02, ...more, R: hand([0.36 + x, 1.0, 0.1 + z], [0.95, 0.25, 0], [-0.25, 0.95, 0]) });
/** Which way the back of the blade is, so that the forearm runs straight on into the fist. */
const ALONG: P3 = [-0.5, 0, -0.85];
/** The left hand puts it there, or takes it off again. */
const setting = (): Stance => ({ ...under(), L: hand([0.36, 1.18, 0.1], [0, 1, 0], ALONG), elbowL: [-0.2, -0.3, -1] });
const standing = (from: number, n: number): Beat[] => Array.from({ length: n }, (_, i): Beat => [from + i * 0.55, under([0.02, -0.03, 0.04, 0, -0.02, 0.05][i % 6], [0.03, -0.04, 0.05, -0.05, 0.02, -0.02][i % 6], { side: [0.04, -0.05, 0.06, -0.06, 0.02, 0][i % 6], hip: [0, 0, [0.02, -0.02, 0.03, -0.03, 0, 0][i % 6]!] })]);
const steady: Beat[] = [
  [1.3, { L: hand([0.36, 1.05, -0.12], [0, 1, 0], ALONG), nod: 0.2 }], [1.9, setting()], [2.35, setting()], ...standing(2.9, 11),
  // Look at that!
  [9, under(0, 0, { look: -0.5, nod: -0.1 })], [9.8, under(0, 0, { look: -0.5, nod: -0.05, tilt: 0.12 })], [10.3, setting()], [10.85, setting()], [11.5, { L: hand([0.36, 1.05, -0.12], [0, 1, 0], ALONG), nod: 0.15 }],
];
const HOP: Stance = { footL: [0.16, 0.3, 0.02, -0.4], hip: [0, -0.03, 0.05], lean: 0.32, nod: 0.3, R: hand([0.36, 0.78, 0.08], [0.6, -0.7, -0.3]), L: hand([0.34, 0.76, -0.12], [0.6, -0.7, 0.3]) };
const PICKS: Stance = { hip: [-0.1, -0.24, 0], lean: 0.85, nod: 0.1, footR: [-0.12, 0, 0.03], footL: [0.12, 0, -0.03], L: { p: [0.42, 0.12, -0.3], way: [0.5, -0.35, -0.8], edge: [0.8, 0.2, 0.5], free: true }, elbowL: [-0.3, 0.3, -0.9] };
const oops: Beat[] = [
  ...steady.filter(([t]) => t < 6), [6, under(0.08, 0.1, { side: 0.12, lean: 0.12 })], [6.3, under(0.12, -0.06, { side: -0.1, lean: 0.16 })], [6.6, under(0.02, -0.02, { nod: 0.4, lean: -0.05 })], [6.95, { nod: 0.5, L: hand([0.2, 0.9, -0.4], [0.5, 0.2, -0.8]), R: hand([0.3, 0.9, 0.3], [0.7, 0.2, 0.5]) }],
  // On the toe.
  [7.2, HOP], [7.4, { ...HOP, up: 0.09 }], [7.6, HOP], [7.8, { ...HOP, up: 0.08 }], [8, HOP], [8.2, { ...HOP, up: 0.06 }], [8.4, HOP], [9, { nod: 0.35, look: -0.3 }], [9.6, { nod: 0.35, look: -0.3 }],
  // Nobody saw that.
  [10.1, { look: 0.7 }], [10.7, { look: -0.7 }], [11.5, PICKS], [12, { ...PICKS }], [12.85, { L: hand([0.34, 0.98, -0.2], [0.2, 0.97, 0]), nod: 0.2 }],
];
export const DROPPED = { at: 6.3, picked: 11.95 };
const BALANCE: Act = { beats: steady, uses: LEFT, balance: { from: 2.05, to: 10.8 }, slips: { beats: oops, uses: LEFT, balance: { from: 2.05, to: DROPPED.at, falls: true } } };
const practice = (kit: Kit): Act[] => (kit.melee === 'sword' ? [{ beats: spar, wide: 1.7, uses: LEFT }] : kit.melee === 'dagger' ? [BALANCE] : []);
export const MOVES: Record<string, Act> = { spar: { beats: spar, uses: LEFT }, balance: BALANCE, oops: BALANCE.slips!, gun: act(checkGun, RIGHT), long: act(checkLong, RIGHT), nap: act(nap), blade: act(checkBlade, LEFT), stretch: act(stretch), hips: act(hips), watch: watch({}), watchSat: watch(CRATE), any: act(PUZZLED.any, LEFT), axe: act(PUZZLED.axe, LEFT), shotgun: act(PUZZLED.shotgun, RIGHT), grenade: { beats: PUZZLED.grenade, grenade: GRENADE } };
