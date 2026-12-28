/** The player's new model. Importing this puts it in place of the old one everywhere, unless the old one is chosen: see `chosen.ts`. */
import { type BufferGeometry, Color } from 'three';
import type { GunKind, MeleeKind } from '../../engine/types';
import type { Build } from '../pose';
import { armsOf, newer } from '../real';
import { body } from './chosen';
import { build, type Piece, RUST } from './kit';
import { knucklesOf, suit } from './suit';
import { WEAPONS } from './weapons';
import { grain, V } from './mesh';
import { bind, rig, type Skeleton } from '../rig';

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

/** How the player moves and what their surface is made of. Goes with whichever model is chosen. */
export const PLAYER_BUILD: Build = body() === 'new' ? 'hero' : 'person';
if (body() === 'new') Object.assign(newer, { unit: playerModel, weapon: playerWeapon });

/** What `Pose.team` has to be for a suit of this colour. */
export const paintOf = (color: string | number): Color => {
  const [want, rust] = [new Color(color), new Color(RUST.color)];
  return want.setRGB(want.r / rust.r, want.g / rust.g, want.b / rust.b);
};
