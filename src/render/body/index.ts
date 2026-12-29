/** The player's new model. Importing this puts it in place of the old one everywhere, unless the old one is chosen: see `chosen.ts`. */
import { BufferAttribute, BufferGeometry, Color, type Matrix4 } from 'three';
import type { GunKind, MeleeKind } from '../../engine/types';
import type { Build } from '../pose';
import { armsOf, newer } from '../real';
import type { Steps } from '../steps';
import { body } from './chosen';
import { build, building, type Piece, RUST } from './kit';
import { HAND, knucklesOf, lettingGo, openHand, palmOf, suit, underBarrel } from './suit';
import { DRESSES, type Duty, jointsOf as jointsOfTrooper, trooper } from './trooper';
import { WEAPONS } from './weapons';
import { grain, V } from './mesh';
import { bind, rig, type Side, type Skeleton } from '../rig';

/** `close` is for a picture that the player fills: about three times as many points. */
export type Detail = 'room' | 'close';
const FINE: Record<Detail, number> = { room: 0.45, close: 1.3 };
const cache = new Map<string, BufferGeometry>();
const kept = (key: string, make: () => BufferGeometry) => {
  let g = cache.get(key);
  if (!g) cache.set(key, (g = make()));
  return g;
};

/** The joints are taken from the old model, so that both do exactly the same with every animation. */
function jointsOf(melee: MeleeKind, gun: GunKind): Skeleton | undefined {
  if (!rig.on) return undefined;
  const parts = armsOf(melee, gun);
  bind(parts, 'person', 1);
  const old = parts.find(([g]) => g.userData.skeleton)?.[0].userData.skeleton as Skeleton | undefined;
  for (const [g] of parts) g.dispose();
  const arm = old?.arms.L;
  if (arm?.grip) {
    const fore = arm.to.clone().sub(arm.elbow).normalize();
    // A handle is round, so this hand may slide about it to where its arm comes from.
    arm.knuckles = knucklesOf(V(1, 0, 0).transformDirection(arm.grip), fore, V(0, -1, 0));
  }
  return old;
}
export const playerParts = (melee: MeleeKind, gun: GunKind, detail: Detail = 'room'): Piece[] => suit(melee, gun, FINE[detail]);
export const playerModel = (melee: MeleeKind, gun: GunKind, detail: Detail = 'room') => kept(`${melee} ${gun} ${detail}`, () => {
  const g = build(playerParts(melee, gun, detail));
  const joints = jointsOf(melee, gun);
  if (joints) g.userData.skeleton = joints;
  return g;
});
export const playerWeapon = (kind: MeleeKind | GunKind | 'grenade', detail: Detail = 'room') => kept(`${kind} ${detail}`, () => {
  grain.fine = FINE[detail];
  return build(WEAPONS[kind](FINE[detail]));
});

/** The same without its left hand, and that hand by itself, further and further open. Both use what the whole one is made of. */
const OPEN = 2;
/** Fingers that far apart need smaller pieces than a fist does. */
const FINGERS = 0.8;
export interface Handed { whole: BufferGeometry; body: BufferGeometry; hands: BufferGeometry[]; /** Where that hand goes on a shotgun, as seen from the gun. */ at: Matrix4 }
const handed = new Map<string, Handed>();
export function openHanded(melee: MeleeKind, gun: GunKind): Handed | null {
  if (body() !== 'new') return null;
  const key = `${melee} ${gun}`;
  let made = handed.get(key);
  if (!made) {
    handed.set(key, (made = { whole: playerModel(melee, gun), body: handless(melee, gun, 'L'), hands: Array.from({ length: OPEN }, (_, i) => build(openHand(melee, (i + 1) / OPEN, FINGERS))), at: underBarrel(melee) }));
  }
  return made;
}

/** Somebody without that hand, or without both. It uses what the whole one is made of. */
export const handless = (melee: MeleeKind, gun: GunKind, without: 'R' | 'L' | 'RL') => kept(`${melee} ${gun} without ${without}`, () => {
  const whole = playerModel(melee, gun);
  const [bone, order] = [whole.getAttribute('bone'), whole.index!];
  const rest = new BufferGeometry();
  for (const [name, a] of Object.entries(whole.attributes)) rest.setAttribute(name, a);
  const gone = ([...without] as Side[]).map((s) => HAND[s][0]);
  const mine = (i: number) => bone.getZ(i) === 0 && gone.includes(bone.getX(i));
  const left: number[] = [];
  for (let i = 0; i < order.count; i += 3) if (![0, 1, 2].every((k) => mine(order.getX(i + k)))) left.push(order.getX(i), order.getX(i + 1), order.getX(i + 2));
  rest.setIndex(left);
  rest.userData = whole.userData;
  return rest;
});
/** A hand that lets go: closed, and then further and further open, `SPREAD` times. Null for the old model. */
const SPREAD = 4;
const spreads = new Map<string, BufferGeometry[]>();
const nameOf = (s: Side, melee: MeleeKind, gun: GunKind) => `${s} ${s === 'L' ? melee : gun}`;
/** As far as it has been made. */
export const spread = (s: Side, melee: MeleeKind, gun: GunKind): BufferGeometry[] | null => spreads.get(nameOf(s, melee, gun)) ?? null;
/** Makes it, a little at a time. */
export function* spreading(s: Side, melee: MeleeKind, gun: GunKind): Steps {
  const name = nameOf(s, melee, gun);
  if (body() !== 'new' || spreads.has(name)) return;
  const all: BufferGeometry[] = [];
  for (let i = 1; i <= SPREAD; i++) all.push(yield* building(yield* lettingGo(s, melee, gun, i / SPREAD, FINGERS)));
  spreads.set(name, all);
}
const palms = new Map<string, Matrix4>();
/** Where the palm of that hand is in the model: see `hand`. */
export function palmIn(s: Side, melee: MeleeKind, gun: GunKind): Matrix4 {
  const key = `${s} ${melee} ${gun}`;
  let m = palms.get(key);
  if (!m) palms.set(key, (m = palmOf(s, melee, gun)));
  return m;
}

/** A trooper, one of `DRESSES` for each nature. A little at a time, so that it can be made while somebody plays. */
export function* trooperSteps(duty: Duty, which = 0, detail: Detail = 'room'): Steps<BufferGeometry> {
  const key = `${duty} ${which % DRESSES} ${detail}`;
  const known = cache.get(key);
  if (known) return known;
  const parts = yield* trooper(duty, which, FINE[detail]);
  yield;
  const g = yield* building(parts);
  if (rig.on) {
    const nobody = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(9), 3));
    bind([[nobody, null]], 'person', 1);
    g.userData.skeleton = jointsOfTrooper(duty, g, nobody.userData.skeleton as Skeleton);
  }
  cache.set(key, g);
  return g;
}

/** How the player moves and what their surface is made of. Goes with whichever model is chosen. */
export const PLAYER_BUILD: Build = body() === 'new' ? 'hero' : 'person';
if (body() === 'new') Object.assign(newer, { unit: playerModel, weapon: playerWeapon });
/** The same for troopers. */
export const TROOPER_BUILD: Build = body('trooper') === 'new' ? 'hero' : 'person';
// Two of a kind are never one after the other in a room, so that two next to each other in the list count as one.
if (body('trooper') === 'new') newer.trooper = (duty, number) => trooperSteps(duty, number >> 1);

/** What `Pose.team` has to be for a suit of this colour. */
export const paintOf = (color: string | number): Color => {
  const [want, rust] = [new Color(color), new Color(RUST.color)];
  return want.setRGB(want.r / rust.r, want.g / rust.g, want.b / rust.b);
};
