/** What people do aboard while nobody needs them: twelve poses a second, like everything else that moves here. */
import type { GunKind, MeleeKind } from '../engine/types';
import type { P3, Stance } from '../render/rig';
import type { PlaceId } from './plan';

/** A pose and the second it is reached at. Whatever it leaves out is as in `EASY`. */
export type Beat = [at: number, stance: Stance, /** Straight through, without coming to rest there. */ flows?: true];
/** Weapons away, arms hanging. */
export const EASY: Stance = {
  R: { p: [0.07, 0.66, 0.31], way: [0.45, -0.9, 0], edge: [0.9, 0.45, 0] },
  L: { p: [0.07, 0.66, -0.31], way: [0.45, -0.9, 0], edge: [0.9, 0.45, 0] },
  elbowR: [-1, 0, 0.35], elbowL: [-1, 0, -0.35], empty: [1, 1], both: 0,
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
/**
 * Nothing turns up in a hand from nowhere. A handgun hangs at the right thigh, where `mate.ts` shows it, and the hand
 * goes there for it. Whatever is too long for that is slung on the back, for a hand over the shoulder, and a grenade from the back of the belt.
 */
export const HOLSTER: Stance = { R: hand([0.055, 0.64, 0.27], [0.12, -1, 0], [1, 0.12, 0]), elbowR: [-1, 0.1, 0.5] };
/** Slung beside the tanks, with the handle at the shoulder. */
export const BACK_R: Stance = { R: hand([-0.24, 1.22, 0.21], [-0.05, -1, 0], [0, 0, 1]), elbowR: [0.5, 0.35, 0.8] };
export const BACK_L: Stance = { L: hand([-0.24, 1.22, -0.21], [-0.05, -1, 0], [-1, 0.05, 0]), elbowL: [0.5, 0.35, -0.8] };
const from = (gun: GunKind): Stance => (gun === 'handgun' ? HOLSTER : BACK_R);
/** Takes it: the hand goes there, closes round it, and has it. The next beat is where it goes with it. */
const take = (at: number, there: Stance, empty: [R: number, L: number], more: Stance = {}): Beat[] => [[at, { ...more, ...there }], [at + 0.22, { ...more, ...there, empty }]];
/** And puts it back. It is there from the first of these beats, and gone after the last. */
const stow = (at: number, there: Stance, empty: [R: number, L: number], more: Stance = {}): Beat[] => [[at, { ...more, ...there, empty }], [at + 0.2, { ...more, ...there }], [at + 0.8, {}]];
/** Has a good look at the gun, down the sights, and puts it away. */
const checkGun = (gun: GunKind): Beat[] => {
  const has = { empty: [0, 1] as [number, number] };
  return [
    ...take(0.6, from(gun), [0, 1], { nod: 0.15, look: 0.15 }), [1.5, { ...has, R: hand([0.32, 0.98, 0.12], [0.85, 0.3, -0.4], [-0.3, 0.95, 0]), nod: 0.3 }],
    // One side of it and then the other, as far as a wrist goes.
    [2.4, { ...has, R: hand([0.33, 1.02, 0.1], [0.8, 0.35, -0.5], [-0.25, 0.75, -0.55]), nod: 0.32, look: -0.05 }], [3.3, { ...has, R: hand([0.34, 1.02, 0.12], [0.85, 0.3, -0.4], [-0.2, 0.8, 0.5]), nod: 0.3, look: 0.1 }], [4, { ...has, R: hand([0.42, 1.2, 0.08], [1, 0, 0]), nod: 0.08, tilt: 0.1 }],
    [5.3, { ...has, R: hand([0.42, 1.2, 0.08], [1, 0.02, 0.15]), nod: 0.08, tilt: 0.1, twist: 0.2 }], [6, { ...has, R: hand([0.32, 0.98, 0.12], [0.85, 0.3, -0.4], [-0.3, 0.95, 0]), nod: 0.2 }], ...stow(6.9, from(gun), [0, 1], { nod: 0.15, look: 0.15 }),
  ];
};
/** Turns the blade over in the light. */
const checkBlade: Beat[] = [
  ...take(0.6, BACK_L, [1, 0]), [1.4, { empty: [1, 0], L: hand([0.34, 0.98, -0.18], [0.1, 1, 0.25]), nod: 0.2 }], [2.4, { empty: [1, 0], L: hand([0.34, 0.98, -0.18], [0.1, 1, 0.3], [0, 0.3, 1]), nod: 0, look: -0.1 }],
  [3.4, { empty: [1, 0], L: hand([0.4, 0.98, -0.2], [0.5, 0.5, -0.7]), R: hand([0.36, 1.04, 0.0]), nod: 0.25 }], [4.6, { empty: [1, 0], L: hand([0.4, 0.98, -0.2], [0.5, 0.5, -0.7]), R: hand([0.44, 1.1, -0.12]), nod: 0.25 }], ...stow(5.6, BACK_L, [1, 0]),
];
const shrug: Stance = { R: hand([0.18, 0.98, 0.5], [0.4, 0.5, 0.8]), L: hand([0.18, 0.98, -0.5], [0.4, 0.5, -0.8]), tilt: 0.25, nod: 0.05, up: 0.01 };

/** The back of the belt, where grenades hang. */
const BELT: Stance = { R: hand([-0.1, 0.72, 0.24], [0.2, -1, 0], [0.9, 0.2, 0]), elbowR: [-1, 0.1, 0.5] };
const UPRIGHT: P3 = [-0.3, 1, 0];
const scratch = (k: number): P3 => [0.05 + 0.03 * k, 1.44, 0.23];
/**
 * What is this, and how did it get here? The first time something new is in their hands, and now and then while they
 * wait. They have no idea, hold it wrong, and then hold it right.
 */
export const PUZZLED: Record<'axe' | 'shotgun' | 'grenade' | 'any', Beat[]> = {
  // Upside down, staring at the wrong end.
  axe: [
    ...take(0.6, BACK_L, [1, 0]),
    [1.3, { empty: [1, 0], L: hand([0.34, 1.12, -0.1], [0.55, -0.8, 0.2], [0.8, 0.55, 0]), nod: 0.1 }], [2.3, { empty: [1, 0], L: hand([0.36, 1.12, -0.08], [0.55, -0.8, 0.2], [0.8, 0.55, 0]), nod: 0.4, tilt: 0.2 }],
    [3, { empty: [1, 0], L: hand([0.36, 1.12, -0.08], [0.55, -0.8, 0.2], [0.5, 0.3, 0.8]), nod: 0.4, tilt: -0.25 }], [3.6, { empty: [1, 0], L: hand([0.34, 1.1, -0.1], [0.55, -0.8, 0.2], [0.8, 0.55, 0]), R: { ...HELMET, p: scratch(0) }, tilt: -0.2 }],
    [3.9, { empty: [1, 0], L: hand([0.34, 1.1, -0.1], [0.55, -0.8, 0.2], [0.8, 0.55, 0]), R: { ...HELMET, p: scratch(1) }, tilt: -0.2 }], [4.2, { empty: [1, 0], L: hand([0.34, 1.1, -0.1], [0.55, -0.8, 0.2], [0.8, 0.55, 0]), R: { ...HELMET, p: scratch(0) }, tilt: -0.2 }],
    [5, { empty: [1, 0], L: hand([0.34, 0.95, -0.24], [0.2, 0.95, 0]), nod: -0.1 }], [5.8, { empty: [1, 0], L: hand([0.34, 0.95, -0.24], [0.2, 0.95, 0]), nod: 0.15 }], ...stow(6.7, BACK_L, [1, 0]),
  ],
  // Flat on both palms, held well away.
  shotgun: [
    ...take(0.6, BACK_R, [0, 1]),
    [1.3, { empty: [0, 1], R: hand([0.5, 0.96, 0.06], [0, 0, -1]), L: hand([0.5, 0.9, -0.24], [1, 0, 0]), lean: -0.14, nod: 0.05 }], [2.4, { empty: [0, 1], R: hand([0.52, 0.96, 0.06], [0, 0.05, -1]), L: hand([0.52, 0.9, -0.24], [1, 0, 0]), lean: -0.2, look: 0.5, tilt: 0.2 }],
    [3.4, { empty: [0, 1], R: hand([0.52, 0.96, 0.06], [0, -0.05, -1]), L: hand([0.52, 0.9, -0.24], [1, 0, 0]), lean: -0.16, look: -0.5, tilt: -0.2 }], [4.1, { empty: [0, 1], R: hand([0.4, 1.12, 0.05], [-0.35, 0.3, -0.9]), nod: 0.25 }],
    [4.9, { empty: [0, 1], R: hand([0.44, 1.05, 0.12], [-0.4, 0.25, -0.88]), lean: -0.18, nod: -0.15 }], [5.6, { empty: [0, 1], R: hand([0.36, 0.95, 0.2], [1, 0.1, 0]), nod: 0.1 }], [6.4, { empty: [0, 1], R: hand([0.36, 0.95, 0.2], [1, 0.1, 0]) }], ...stow(7.1, BACK_R, [0, 1]),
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
  // What was that behind the back? A look at it, a look about, and quickly behind the back again.
  any: [
    ...take(0.6, BACK_L, [1, 0]),
    [1.2, { empty: [1, 0], L: hand([0.38, 0.98, -0.3], [0.35, 0.95, 0]) }], [2.1, { empty: [1, 0], L: hand([0.38, 0.98, -0.3], [0.35, 0.95, 0]), nod: 0.3, look: -0.25 }], [2.8, { ...shrug, empty: [1, 0], L: hand([0.3, 1, -0.45], [0.3, 0.95, -0.2]) }],
    [3.4, { empty: [1, 0], L: hand([0.38, 0.98, -0.3], [0.35, 0.95, 0]), R: { ...HELMET, p: scratch(0) }, look: 0.8 }], [4, { empty: [1, 0], L: hand([0.38, 0.98, -0.3], [0.35, 0.95, 0]), R: { ...HELMET, p: scratch(1) }, look: -0.8 }],
    [4.5, { empty: [1, 0], L: hand([-0.24, 0.86, -0.2], [0.1, 0.5, 0.85]), elbowL: [-0.3, 0, -1], nod: -0.15 }], [5.9, { empty: [1, 0], L: hand([-0.24, 0.86, -0.2], [0.1, 0.5, 0.85]), elbowL: [-0.3, 0, -1], look: 0.5, nod: -0.15, side: 0.06 }], ...stow(6.7, BACK_L, [1, 0]),
  ],
};

export interface Kit {
  melee: MeleeKind;
  gun: GunKind;
  grenades: boolean;
}
/** Which hands have something in them, the right one first. */
export type Hands = [R: boolean, L: boolean];
const none = ([r, l]: Hands): [number, number] => [r ? 0 : 1, l ? 0 : 1];
const only = ([r, l]: Hands, s: Stance): Stance => ({ ...(r && { R: s.R, ...(s.elbowR && { elbowR: s.elbowR }) }), ...(l && { L: s.L, ...(s.elbowL && { elbowL: s.elbowL }) }) });
/** What is too long to sit down with on the back. */
export const longOnes = (kit: Kit): Hands => [kit.gun === 'shotgun', kit.melee !== 'dagger'];
/** Upright in front of them, on the way from the back to somewhere else. */
export const carried = (hands: Hands): Stance => ({ ...only(hands, { R: hand([0.34, 0.98, 0.24], [0.45, 0.9, 0.1], [-0.9, 0.45, 0]), L: hand([0.32, 0.96, -0.26], [0.2, 0.97, -0.1]) }), empty: none(hands) });
const slung = (kit: Kit, hands: Hands): Stance => only(hands, { ...BACK_L, ...from(kit.gun) });
/** Off the back or the hip, and where it goes from there. The hands change over at `FLIP`. */
export const pull = (kit: Kit, hands: Hands, end: Stance): Beat[] => [[0.35, slung(kit, hands)], [FLIP, { ...slung(kit, hands), empty: none(hands) }], [1, { ...only(hands, end), empty: none(hands) }]];
export const putBack = (kit: Kit, hands: Hands): Beat[] => [[0.4, { ...slung(kit, hands), empty: none(hands) }], [FLIP, slung(kit, hands)], [1.05, {}]];
export const FLIP = 0.6;
/** Leaning against the front of what they sit on, head down, one on either side: how far the edge of it is, how high, and how much it leans. */
const LEANS: Partial<Record<PlaceId, [edge: number, high: number, slant: number]>> = { sofa: [0.13, 0.38, 0.26], crate: [0.23, 0.6, 0.1] };
export const leansAt = (place: PlaceId): boolean => place in LEANS;
export function leant(place: PlaceId, kit: Kit, hands: Hands): Stance {
  const [edge, high, slant] = LEANS[place]!;
  const [s, c] = [Math.sin(slant), Math.cos(slant)];
  const one = (long: number, side: 1 | -1): Stance['R'] => ({ p: [edge + (high - 0.02) * (s / c) - long * s, 0.02 + long * c, 0.37 * side], way: [s, -c, 0], edge: [0, 0, -side], free: true });
  const seat = SEATS[place]!;
  return { ...seat, ...only(hands, { R: one(0.68, 1), L: one(kit.melee === 'sword' ? 0.83 : 0.7, -1), elbowR: [-0.4, 0.7, 0.6], elbowL: [-0.4, 0.7, -0.6] }), lean: (seat.lean ?? 0) + 0.2, nod: 0.25, look: hands[1] ? -0.35 : 0.35 };
}
export const layDown = (place: PlaceId, kit: Kit, hands: Hands): Beat[] => [[0.55, { ...leant(place, kit, hands), empty: none(hands) }], [FLIP + 0.1, leant(place, kit, hands)], [1.4, SEATS[place]!]];
export const pickUp = (place: PlaceId, kit: Kit, hands: Hands): Beat[] => [[0.5, leant(place, kit, hands)], [FLIP + 0.1, { ...leant(place, kit, hands), empty: none(hands) }], [1.1, { ...SEATS[place]!, ...carried(hands) }]];
export interface Act {
  beats: Beat[];
  /** Something in the right hand that is not part of the model. */
  grenade?: [from: number, to: number];
  /** Starts with empty hands, whatever comes after it. */
  fresh?: true;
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
const act = (beats: Beat[]): Act => ({ beats });
/** When it is off the belt. */
const GRENADE: [number, number] = [0.78, 7.4];
/** Both weapons out, ready to go. */
export const draw = (kit: Kit): Act => ({ fresh: true, beats: [[0.4, { ...BACK_L, ...from(kit.gun) }], [0.6, { ...BACK_L, ...from(kit.gun), empty: [0, 0] }], [1.2, ARMED]] });
/** The same with something that has just been handed over, so it is in the hand already, and the other hand is full as well. */
export function puzzledBy(what: MeleeKind | GunKind): Act {
  const right = what === 'handgun' || what === 'shotgun';
  const beats = PUZZLED[what === 'axe' || what === 'shotgun' ? what : 'any'];
  // The handgun has no story of its own to tell.
  if (what === 'handgun') return SHOWS[0]!;
  const two: Hands = [right, !right];
  return act([...beats.slice(2, -3).map(([at, s]): Beat => [at - 0.6, { ...ARMS_OUT, ...s, ...only([!right, right], ARMS_OUT), ...only(two, s), empty: [0, 0] }]), [beats.at(-3)![0], ARMS_OUT]]);
}
/** What fits somebody with these, in no particular order. */
export function puzzles(kit: Kit): Act[] {
  return [act(PUZZLED.any), ...(kit.melee === 'axe' ? [act(PUZZLED.axe)] : []), ...(kit.gun === 'shotgun' ? [act(PUZZLED.shotgun)] : []), ...(kit.grenades ? [{ beats: PUZZLED.grenade, grenade: GRENADE }] : [])];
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
  if (place === 'sofa') return [...looks(SOFA), [[1, SOFA], [2.1, SLUMP], [4, { ...SLUMP, look: 0.35 }], [6, { ...SLUMP, look: -0.3, nod: 0 }], [7.2, SOFA]] as Beat[]].map(act);
  if (place === 'rail') return PERCHED.map(act);
  if (place === 'crate') return [SWING, ...looks(CRATE)].map(act);
  if (place === 'bar') return looks(LEAN).map(act);
  if (place === 'bunk') return [{ beats: nap, enough: true }];
  if (place === 'bench') return [{ beats: lost, enough: true }];
  if (place === 'weapons') return PRANKS.map((beats, prank) => ({ beats, prank, enough: true, name: 'muddle' }));
  if (place === 'spar' && kit.melee !== 'axe') return practice(kit);
  if (place === 'window') return [...looks(), hips].map(act);
  if (place === 'admire') return [act(hips), ...looks({ nod: -0.05 }).map(act)];
  return [...looks().map(act), act(weight), act(hips), act(stretch), act(checkGun(kit.gun)), act(checkBlade), ...(kit.melee === 'dagger' ? practice(kit) : []), ...puzzles(kit)];
}
/** The blade points out to the side, so that whoever looks at him sees the flat of it. */
const FACES: P3 = [-0.05, 0.3, 0.95];
/** On the platform, for the arms to reach. */
export const ARMS_OUT: Stance = {
  R: hand([0.27, 0.98, 0.4], [0.35, 0.62, 0.7], [-0.6, 0.7, -0.3]), L: hand([0.27, 0.93, -0.4], [0.12, 0.95, -0.3], FACES), elbowR: [-0.8, -0.8, 0.4], elbowL: [-0.8, -0.8, -0.4],
  footR: [-0.04, 0, 0.05], footL: [0.06, 0, -0.05], hip: [0, -0.015, 0.02], empty: [0, 0], nod: 0.05,
};
/** And has a look at one and then the other, weighing them. */
export const SHOWS: Act[] = [act([
  [1, { ...ARMS_OUT, look: 0.55, nod: 0.18, twist: 0.08 }], [1.6, { ...ARMS_OUT, look: 0.55, nod: 0.2, twist: 0.08, R: hand([0.29, 1.02, 0.39], [0.4, 0.55, 0.7], [-0.55, 0.75, -0.3]) }], [2.4, { ...ARMS_OUT, look: 0.5, nod: 0.18, twist: 0.08 }],
  [3.4, { ...ARMS_OUT, look: -0.55, nod: 0.18, twist: -0.08 }], [4, { ...ARMS_OUT, look: -0.55, nod: 0.2, twist: -0.08, L: hand([0.29, 0.98, -0.39], [0.16, 0.95, -0.25], FACES) }], [4.8, { ...ARMS_OUT, look: -0.5, nod: 0.18, twist: -0.08 }], [5.8, ARMS_OUT], [8, ARMS_OUT],
])];
/** With everything in hand again. */
export const ARMED: Stance = { empty: [0, 0] };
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
/** Through all of them in one go. It slows down only where it turns round, and never swings past one of them. */
function smoothly(at: number[], v: number[]): (t: number) => number {
  const d = v.slice(1).map((b, i) => (b - v[i]!) / (at[i + 1]! - at[i]!));
  const m = v.map((_, i) => { const [a, b] = [d[i - 1] ?? 0, d[i] ?? 0]; return a * b > 0 ? (2 * a * b) / (a + b) : 0; });
  return (t) => {
    const i = Math.max(0, Math.min(v.length - 2, at.findIndex((x) => x > t) - 1));
    const h = at[i + 1]! - at[i]!;
    const k = Math.max(0, Math.min(1, (t - at[i]!) / h));
    return v[i]! * (1 + 2 * k) * (1 - k) ** 2 + m[i]! * h * k * (1 - k) ** 2 + v[i + 1]! * k * k * (3 - 2 * k) + m[i + 1]! * h * k * k * (k - 1);
  };
}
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
      twist, lean, nod, hip: [ahead, -low, 0], footR: [-0.14, 0, 0.05], footL: [x, y, -0.04], empty: [1, 0],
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
  ...take(0.5, BACK_L, [1, 0]),
  ...swings([
    { ...RAISED, at: 1.25, trunk: [0, 0, 0, 0, 0.01] }, { ...GUARD, at: 1.9 }, { ...GUARD, at: 2.3 },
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
    { ...GUARD, at: 8.8, step: [0.12, 0] }, { ...GUARD, at: 9.3 }, { ...RAISED, at: 10, trunk: [0, 0, 0, 0, 0.01] },
  ]),
  ...stow(10.6, BACK_L, [1, 0]),
];
/** The right hand held out with something standing on it. */
const under = (x = 0, z = 0, more: Stance = {}): Stance => ({ L: hand([0.2, 0.92, -0.38], [0.5, 0.2, -0.8]), nod: 0.02, ...more, R: hand([0.36 + x, 1.0, 0.1 + z], [0.95, 0.25, 0], [-0.25, 0.95, 0]) });
/** The left hand puts it there, or takes it off again. */
const setting = (empty: [number, number] = [1, 0]): Stance => ({ ...under(), L: hand([0.36, 1.18, 0.1], [0, 1, 0], [1, 0, 0]), elbowL: [-0.2, -0.3, -1], empty });
const standing = (from: number, n: number): Beat[] => Array.from({ length: n }, (_, i): Beat => [from + i * 0.55, under([0.02, -0.03, 0.04, 0, -0.02, 0.05][i % 6], [0.03, -0.04, 0.05, -0.05, 0.02, -0.02][i % 6], { side: [0.04, -0.05, 0.06, -0.06, 0.02, 0][i % 6], hip: [0, 0, [0.02, -0.02, 0.03, -0.03, 0, 0][i % 6]!] })]);
const steady: Beat[] = [
  ...take(0.5, BACK_L, [1, 0]), [1.3, { empty: [1, 0], L: hand([0.36, 1.05, -0.12], [0, 1, 0], [1, 0, 0]), nod: 0.2 }], [2, setting()], [2.4, setting()], ...standing(2.9, 11),
  // Look at that!
  [9, under(0, 0, { look: -0.5, nod: -0.1 })], [9.8, under(0, 0, { look: -0.5, nod: -0.05, tilt: 0.12 })], [10.4, setting([1, 1])], [10.6, setting()], [11.3, { empty: [1, 0], L: hand([0.36, 1.05, -0.12], [0, 1, 0], [1, 0, 0]), nod: 0.15 }], ...stow(12.1, BACK_L, [1, 0]),
];
const HOP: Stance = { footL: [0.16, 0.3, 0.02, -0.4], hip: [0, -0.03, 0.05], lean: 0.32, nod: 0.3, R: hand([0.36, 0.78, 0.08], [0.6, -0.7, -0.3]), L: hand([0.34, 0.76, -0.12], [0.6, -0.7, 0.3]) };
const PICKS: Stance = { hip: [-0.1, -0.24, 0], lean: 0.85, nod: 0.1, footR: [-0.12, 0, 0.03], footL: [0.12, 0, -0.03], L: { p: [0.42, 0.12, -0.3], way: [0.5, -0.35, -0.8], edge: [0.8, 0.2, 0.5], free: true }, elbowL: [-0.3, 0.3, -0.9] };
const oops: Beat[] = [
  ...steady.filter(([t]) => t < 6), [6, under(0.08, 0.1, { side: 0.12, lean: 0.12 })], [6.3, under(0.12, -0.06, { side: -0.1, lean: 0.16 })], [6.6, under(0.02, -0.02, { nod: 0.4, lean: -0.05 })], [6.95, { nod: 0.5, L: hand([0.2, 0.9, -0.4], [0.5, 0.2, -0.8]), R: hand([0.3, 0.9, 0.3], [0.7, 0.2, 0.5]) }],
  // On the toe.
  [7.2, HOP], [7.4, { ...HOP, up: 0.09 }], [7.6, HOP], [7.8, { ...HOP, up: 0.08 }], [8, HOP], [8.2, { ...HOP, up: 0.06 }], [8.4, HOP], [9, { nod: 0.35, look: -0.3 }], [9.6, { nod: 0.35, look: -0.3 }],
  // Nobody saw that.
  [10.1, { look: 0.7 }], [10.7, { look: -0.7 }], [11.5, PICKS], [11.75, { ...PICKS, empty: [1, 0] }], [12.6, { empty: [1, 0], L: hand([0.34, 0.98, -0.2], [0.2, 0.97, 0]), nod: 0.2 }], ...stow(13.3, BACK_L, [1, 0]),
];
export const DROPPED = { at: 6.3, picked: 11.75 };
const BALANCE: Act = { beats: steady, balance: { from: 2.4, to: 10.6 }, slips: { beats: oops, balance: { from: 2.4, to: DROPPED.at, falls: true } } };
const practice = (kit: Kit): Act[] => (kit.melee === 'sword' ? [{ beats: spar, wide: 1.7 }] : kit.melee === 'dagger' ? [BALANCE] : []);
export const MOVES: Record<string, Act> = { spar: { beats: spar }, balance: BALANCE, oops: BALANCE.slips!, gun: { beats: checkGun('handgun') }, longGun: { beats: checkGun('shotgun') }, draw: draw({ melee: 'sword', gun: 'handgun', grenades: false }), nap: { beats: nap }, blade: { beats: checkBlade }, stretch: { beats: stretch }, hips: { beats: hips }, watch: watch({}), watchSat: watch(CRATE), any: { beats: PUZZLED.any }, axe: { beats: PUZZLED.axe }, shotgun: { beats: PUZZLED.shotgun }, grenade: { beats: PUZZLED.grenade, grenade: GRENADE } };
