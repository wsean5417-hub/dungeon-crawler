/** Being hit, dazed, and going down, for every shape of body. */
import { Vector3 } from 'three';
import { losesMic } from '../disco';
import { heldShape, type P3, type Pose4, type Side, skeletonOf, type Stance } from '../rig';
import { act, comesRound, drops, dropsShield, facing, FPS, type Key, landsIn, turnOf } from './act';
import { bodyOf, gash, wayTo } from './hits';
import type { Act, Move } from './types';

/** Which way the blow pushes somebody, as they see it: forwards, and to the right. */
export function pushed({ u, to }: Act): [ahead: number, right: number] {
  const { x, z } = wayTo(u, to);
  if (!x && !z) return [-1, 0];
  const f = facing(u);
  return [-(x * f.x + z * f.z), -(z * f.x - x * f.z)];
}
/** Lights up for a moment, as whatever is hit always has, and bleeds. */
export function wince(a: Act, much = 0.5): void {
  const { view, u, to } = a;
  void view.tween(170, (t) => u.material.emissive.setScalar((1 - t) * 0.55));
  const { x, z } = wayTo(u, to);
  gash(view, u, bodyOf(u, to, 0.6), { x: -x, y: 0.2, z: -z }, much);
}
/** Nothing about it moves by itself any more: no breath, no wings, no rotors. */
export function goesLimp({ view, u }: Act, ms = 350): void {
  void view.tween(ms, (t) => { if (u.pose.rig) u.pose.rig.limp.value = t; });
}
/**
 * Stunned, and stays like that until something else happens or the game says that it is over: see `resume` in `view.ts`.
 * `into` leads up to it, and `round` goes on and on from the last of those.
 */
export const dazed = (into: Key[], round: Key[], out: Key[], on?: (a: Act) => void): Move => async (a) => {
  const { view, u } = a;
  const again = async (first: Key[]) => {
    await act(view, u, first, { keep: true, ...(on && first === into && { on: { 2: () => on(a) } }) });
    const mine = turnOf(u);
    // The rest of the fight does not wait for this.
    void (async () => {
      let turn = mine;
      while (view.resume.get(u.id) === start && turnOf(u) === turn && view.units.get(u.id) === u) {
        turn++;
        await act(view, u, round, { keep: true });
      }
      if (turnOf(u) === turn && u.pose.held && view.units.get(u.id) === u) await act(view, u, out);
    })();
  };
  const start = () => void again([{ ...into.at(-1)!, at: 2 }]);
  view.resume.set(u.id, start);
  await again(into);
};
export const thud = ({ view, u }: Act, much = 0.6, shake = 0.4) => {
  view.effects.dust(u.body.position.x - 0.5, u.body.position.z - 0.5, much * 0.45);
  if (shake) void view.shake(shake);
};

// People, and everyone built like them.

const stagger: Move = async (a) => {
  const [f, r] = pushed(a);
  wince(a, 0.8);
  const go = (k: number): Key => ({ at: 0, go: f * k, aside: r * k });
  await act(a.view, a.u, [
    { ...go(0.05), hip: [f * 0.1, -0.05, r * 0.1], lean: f * 0.42, side: r * 0.35, twist: -0.25, nod: 0.35, footR: [f * 0.1, 0.1, r * 0.1] },
    // One foot catches it.
    { ...go(0.2), at: 2, hip: [f * 0.06, -0.14, r * 0.06], lean: f * 0.2 + 0.15, side: r * 0.15, twist: 0.1, footR: [f * 0.38, 0, r * 0.38], footL: [f * 0.08, 0, r * 0.08, 0.3], ease: 'line' },
    { ...go(0.22), at: 3, hip: [f * 0.04, -0.18, r * 0.04], lean: 0.26, side: 0, nod: 0.2 },
    { ...go(0.12), at: 5, hip: [0, -0.08, 0], lean: 0.1, nod: 0, footR: [f * 0.14, 0.03, r * 0.14], footL: [f * 0.04, 0, r * 0.04] },
    { at: 7, rest: true },
  ], { on: { 2: () => thud(a, 0.18, 0) } });
};

const forearms: Move = async (a) => {
  const [f] = pushed(a);
  const s: Stance = { hip: [-0.03, -0.17, 0], turn: 0.1, lean: 0.24, nod: 0.3, footL: [0.12, 0, -0.03], footR: [-0.16, 0, 0.05], R: { p: [0.27, 1.12, 0.07], way: [0.15, 0.7, -0.7], free: true }, L: { p: [0.33, 1.06, -0.08], way: [0.1, 0.75, 0.65], free: true }, elbowR: [0.2, -0.8, 0.6], elbowL: [0.2, -0.8, -0.6] };
  const at = bodyOf(a.u, a.to, 0.72);
  a.view.effects.spray('spark', 10, at.x + facing(a.u).x * 0.3, at.y, at.z + facing(a.u).z * 0.3, 0, 1, 0, 2, 0.3);
  await act(a.view, a.u, [{ at: 0, ...s }, { at: 1, ...s, go: f * 0.08, hip: [-0.07, -0.2, 0], lean: 0.14 }, { at: 3, ...s, go: f * 0.06 }, { at: 6, rest: true }]);
};
const KNEELS: Stance = { hip: [-0.06, -0.33, 0.02], lean: 0.34, twist: 0.15, nod: 0.5, footL: [0.18, 0, 0], footR: [-0.3, 0.02, 0.05, 1.1], R: { p: [0.2, 0.52, 0.24], way: [0.7, -0.6, 0.2], free: true }, L: { p: [0.3, 0.72, -0.2], way: [0.55, -0.75, -0.1], free: true } };
const kneel = (KNEELS: Stance) => dazed(
  [{ at: 2, ...KNEELS, ease: 'in' }, { at: 4, ...KNEELS, side: 0.08, tilt: 0.2 }],
  [
    { at: 5, side: -0.05, tilt: -0.18, lean: 0.38, nod: 0.55, ease: 'soft' },
    // Now and then he tries to shake it off.
    { at: 8, look: 0.3, nod: 0.35, tilt: 0 }, { at: 10, look: -0.3 }, { at: 12, look: 0.18 }, { at: 14, look: 0, nod: 0.55 },
    { at: 19, side: 0.08, tilt: 0.2, lean: 0.34, nod: 0.5, ease: 'soft' },
  ],
  [{ at: 2, ...KNEELS, look: 0, nod: 0.1, lean: 0.2 }, { at: 6, rest: true }],
  (a) => thud(a, 0.2, 0),
);
const [anyone, rifleman] = [kneel(KNEELS), kneel({ ...KNEELS, R: { p: [0.3, 0.56, 0.27], way: [0.8, -0.5, -0.25], free: true } })];
/** Whoever holds a long gun keeps the end of it out of his belly. */
const oneKnee: Move = (a) => (a.u.kind === 'trooper' ? rifleman : anyone)(a);
const LIMP: Stance = { nod: 0.5, tilt: 0.3, R: { way: [0.5, -0.8, 0.3] }, L: { way: [0.5, -0.8, -0.3] } };
/** To his knees, and over on his side. What he held drops out of his hands before he lands on it. */
const kneesFirst: Move = async (a) => {
  const { view, u } = a;
  const [f, r] = pushed(a);
  wince(a, 1.2);
  goesLimp(a, 600);
  const likes = r > 0.3 || (Math.abs(r) <= 0.3 && Math.random() < 0.5) ? 1 : -1;
  // To the other side if something stands there.
  const [way, at] = [facing(u), u.body.position];
  const free = (s: number) => [0.6, 1.1, 1.5].every((k) => view.roomFor(at.x - way.z * s * k, at.z + way.x * s * k, 0.2, u));
  const over = free(likes) || !free(-likes) ? likes : -likes as 1 | -1;
  const down: Stance = { hip: [-0.05, -0.39, 0], lean: 0.18, footL: [-0.3, 0.02, 0, 1.2], footR: [-0.27, 0.02, 0, 1.2] };
  // The arm he lies on is stretched out in front of him, and the other one comes down across it.
  const [low, high]: [NonNullable<Stance['R']>, NonNullable<Stance['R']>] = [{ p: [0.42, 0.82, 0.24 * over], way: [0.6, 0.5, 0.6 * over], free: true }, { p: [0.4, 0.56, 0.1 * over], way: [0.6, -0.3, 0.7 * over], free: true }];
  const arms: Stance = over > 0 ? { R: low, L: high } : { R: high, L: low };
  let fallen: Promise<unknown> | undefined;
  const lets = () => {
    const [way, at] = [facing(u), u.body.position];
    fallen = Promise.all((['R', 'L'] as const).map((s) => {
      // In front of his knees, one on each side.
      const [ahead, aside] = s === 'R' ? [0.72, 0.55] : [0.8, -0.6];
      return drops(view, u, s, { x: at.x + way.x * ahead - way.z * aside, z: at.z + way.z * ahead + way.x * aside }, (p) => {
        view.effects.dust(p.x - 0.5, p.z - 0.5, 0.15);
        view.effects.spray('spark', 3, p.x, 0.05, p.z, 0, 0.6, 0, 1, 0.25);
      });
    }));
  };
  await act(view, u, [
    { at: 0, hip: [f * 0.05, -0.04, 0], lean: f * 0.35, twist: 0.25, nod: 0.3 },
    { at: 1, hip: [f * 0.05, -0.1, 0], lean: f * 0.25 },
    { at: 3, ...LIMP, ...down, ease: 'in' },
    { at: 4, ...LIMP, ...down, empty: [1, 1], lean: 0.3, side: 0.06 * over, nod: 0.6 },
    { at: 5, ...down, lean: 0.32, side: 0.12 * over, nod: 0.6, ...arms },
    { at: 6, ...down, ...arms, lean: 0.3, side: 0.2 * over, nod: 0.45, fall: [0.1, 0.55 * over, 0] },
    { at: 7, ...down, ...arms, lean: 0.24, side: 0.05 * over, nod: 0.3, fall: [0.12, 1.42 * over, 0], aside: -0.22 * over, ease: 'in' },
    { at: 8, fall: [0.12, 1.36 * over, 0] },
    { at: 9, fall: [0.12, 1.46 * over, 0], nod: 0.35, tilt: 0.1 * over },
    { at: 11 },
  ], { keep: true, lies: true, on: { 3: () => thud(a, 0.3, 0.2), 4: lets, 7: () => thud(a, 0.7, 0.5) } });
  await fallen;
};
/**
 * Going down towards `f` and `r`, nobody stays on their side: they come round on the way, onto their back, or onto their
 * face if they are pushed from behind. Gives which, and how a fall of `tip`, turned `k` of the way round, looks.
 */
function rollsOver(f: number, r: number, face: 1 | -1): { face: 1 | -1; fall: (tip: number, k: number) => [number, number, number] } {
  const turn = Math.atan2(r * face, f * face);
  return { face, fall: (tip, k) => [face * tip, 0, turn * k] };
}
/** A foot that goes with the body instead of staying where it was. */
const moved = ([x, y, z, toes]: NonNullable<Stance['footR']>, go: number, aside: number): NonNullable<Stance['footR']> => [x + go, y, z + aside, toes];
/** Knocked clean off the feet, and comes down flat with everything flung out. */
const offFeet: Move = async (a) => {
  const [f, r] = pushed(a);
  wince(a, 1.6);
  goesLimp(a);
  const flat = 1.5;
  // Straight out from the shoulders and hips, as they are drawn before he tips over. Whatever they held lies along the floor.
  const star = (k: number, face: number, n = 0): Stance => ({
    both: 0,
    R: { p: [-0.03 * face, 1.05 + 0.1 * k, 0.25 + 0.44 * k], way: [0.1, 0.75, 0.6], edge: [1, 0, 0], free: true }, L: { p: [-0.03 * face, 1.05 + 0.14 * k, -0.25 - 0.43 * k], way: [0.1, 0.8, -0.55], edge: [1, 0, 0], free: true },
    elbowR: [0, -1, 0], elbowL: [0, -1, 0], footR: [0, 0.05 * k, 0.2 * k, 0.3 * k], footL: [0, 0.05 * k, -0.2 * k, 0.3 * k],
    // With less room, arms and legs closer in.
    ...(n && {
      R: { p: [0.1 * -face, 0.9, 0.34], way: [0.05, -0.95, 0.2], edge: [1, 0, 0], free: true }, L: { p: [0.1 * -face, 0.9, -0.34], way: [0.05, -0.95, -0.2], edge: [1, 0, 0], free: true },
      footR: [0, 0.03 * k, 0.05 * k, 0.3 * k], footL: [0, 0.03 * k, -0.05 * k, 0.3 * k],
    } satisfies Stance),
  });
  const land = landsIn(a.view, a.u, (face) => [0, 1].map((n) => ({ ...star(1, face, n), fall: [face * flat, 0, 0] })), f, r, 0.1);
  const { face, fall } = rollsOver(land.f, land.r, land.face);
  const lie = (k: number) => fall(flat * k, Math.min(1, k * 1.4));
  const { go, aside, up } = land;
  // The feet come along, `m` of the way.
  const limbs = (k: number, m = 1): Stance => {
    const s = star(k, face, land.n);
    return { ...s, footR: moved(s.footR!, go * m, aside * m), footL: moved(s.footL!, go * m, aside * m) };
  };
  await act(a.view, a.u, [
    { at: 0, hip: [f * 0.08, -0.02, r * 0.08], lean: f * 0.4, side: r * 0.4, nod: 0.4 },
    { at: 2, ...limbs(0.6, 0.7), go: go * 0.7, aside: aside * 0.7, up: 0.3, hip: [0, 0, 0], lean: 0, side: 0, twist: 0, nod: 0.3, fall: lie(0.5), ease: 'out' },
    { at: 4, ...limbs(1), go, aside, up: up + 0.01, fall: lie(1), nod: -0.1, ease: 'in' },
    // All of him bounces once, arms and legs last.
    { at: 5, ...limbs(0.92), up: up + 0.13, fall: lie(0.97) },
    { at: 6, ...limbs(1), up, fall: lie(1), tilt: 0.25, ease: 'in' },
    { at: 7, up: up + 0.02 }, { at: 8, up },
    { at: 10 },
  ], { keep: true, lies: true, on: { 4: () => thud(a, 0.9, 0.7), 6: () => thud(a, 0.3, 0) } });
};
const spill = ({ view, u }: Act) => {
  const p = u.body.position;
  view.effects.spray('chip', 10, p.x, u.height * 0.65, p.z, 0, 1, 0, 1.6, 0.8);
};
/** The strings are cut where he stands: the helmet drops first, and then every plate goes its own way. */
const heap: Move = async (a) => {
  wince(a, 1);
  goesLimp(a);
  await act(a.view, a.u, [
    { at: 0, hip: [0, -0.01, 0], lean: 0.03 },
    { at: 2, ...LIMP, nod: 0.35, hip: [0, -0.03, 0] },
    { at: 3 },
    { at: 15, apart: 12 / FPS, ease: 'line' },
    { at: 16 },
  ], { keep: true, on: { 3: () => spill(a), 7: () => thud(a, 0.4, 0.3), 9: () => { thud(a, 0.3, 0.2); spill(a); }, 11: () => thud(a, 0.2, 0.1) } });
};

// The broad ones.

const hardlyNoticed: Move = async (a) => {
  const [f, r] = pushed(a);
  wince(a);
  await act(a.view, a.u, [
    { at: 0, hip: [f * 0.02, -0.03, 0], twist: 0.16 * (r > 0 ? 1 : -1), side: r * 0.08, nod: 0.1 },
    { at: 1, twist: 0.2 * (r > 0 ? 1 : -1), nod: 0.2 },
    // Looks round at whoever dared.
    { at: 3, twist: -0.1, nod: -0.1, lean: 0.12, hip: [0.02, -0.04, 0], look: -0.15 },
    { at: 6, rest: true },
  ]);
};
/** Like a tree: nothing, then all of it. */
const tree: Move = async (a) => {
  const [f0, r0] = pushed(a);
  // What they held is out of their hands by then.
  const empty = a.u.kind === 'warden' ? [1, 0] as [number, number] : a.u.kind === 'captain' ? [1, 1] as [number, number] : undefined;
  const land = landsIn(a.view, a.u, (face) => [{ ...LIMP, fall: [face * 1.42, 0, 0], ...(empty && { empty }), hip: [0, 0, 0], lean: 0, side: 0, footL: [0, 0, 0, 0.5], footR: [0, 0, 0, 0.5] }], f0, r0, -0.2);
  const { f, r } = land;
  wince(a, 1.4);
  goesLimp(a, 700);
  const broad = land.up;
  // Falls the way it was pushed.
  const { fall } = rollsOver(f, r, land.face);
  // Staggers round first, and then goes over.
  const way = (k: number) => fall(k, 1);
  let shield: Promise<unknown> | undefined;
  const loses = () => {
    if (a.u.kind === 'warden') shield = besideHim(a, f, r);
    if (a.u.kind === 'captain') shield = Promise.all([
      besideHim(a, f, r, 'L', new Vector3(1, 0.1, 0), new Vector3(-0.1, 1, 0)),
      ...(heldShape(a.u.model.geometry, 'R')!.getAttribute('position').count > 200 ? [besideHim(a, f, r, 'R', new Vector3(1, 0, 0))] : []),
    ]);
  };
  await act(a.view, a.u, [
    { at: 0, hip: [f * 0.05, -0.03, r * 0.05], lean: f * 0.2, nod: -0.2 },
    { at: 2, hip: [-f * 0.05, -0.05, 0], lean: -f * 0.12, side: 0.08, nod: 0.3, fall: fall(0, 0.45) },
    { at: 4, ...LIMP, hip: [f * 0.04, -0.06, 0], lean: f * 0.08, side: -0.06, fall: way(0.08), ...(empty && { empty }) },
    // Over the heels or the toes, which stay on the floor.
    { at: 6, fall: way(0.35), up: 0.07, ease: 'in' },
    { at: 8, fall: way(1.42), up: broad, go: land.go, aside: land.aside, hip: [0, 0, 0], lean: 0, side: 0, footL: moved([0, 0, 0, 0.5], land.go, land.aside), footR: moved([0, 0, 0, 0.5], land.go, land.aside), ease: 'in' },
    { at: 9, fall: way(1.36), up: broad + 0.06 },
    { at: 10, fall: way(1.42), up: broad },
    { at: 13 },
  ], { keep: true, lies: true, on: { 4: loses, 8: () => { thud(a, 1.4, 1.5); along(a, f, r); } } });
  await shield;
};
/** The Warden's shield, out of his hand and flat on the floor next to where he lies. The Captain has an axe and an anchor to lose. */
const besideHim = ({ view, u }: Act, f: number, r: number, side: Side = 'R', front?: Vector3, top?: Vector3) => {
  const [way, at] = [facing(u), u.body.position];
  const over = { x: way.x * f - way.z * r, z: way.z * f + way.x * r };
  // On the side he carried it, if there is room.
  const hand = (-over.z * -way.z + over.x * way.x >= 0 ? 1 : -1) * (side === 'R' ? 1 : -1);
  const spots = [hand, -hand].flatMap((s) => [0.7, 0.3, 1.1].map((k) => ({ x: at.x + over.x * k - over.z * s * 1.3, z: at.z + over.z * k + over.x * s * 1.3 })));
  return dropsShield(view, u, over, spots, (p, much) => {
    view.effects.dust(p.x - 0.5, p.z - 0.5, 0.3 * much);
    view.effects.spray('spark', 6, p.x, 0.08, p.z, 0, 0.8, 0, 1.4, 0.3);
    void view.shake(0.5 * much);
    // The Captain's axe and anchor are no shield, and have no sound of their own yet.
    if (side === 'R' && !front) view.noise?.(much < 1 ? 'edge' : 'flat');
  }, side, front, top);
};
/** Dust all along where it lies. */
const along = ({ view, u }: Act, f: number, r: number) => {
  const way = facing(u);
  for (const k of [0.5, 1]) view.effects.dust(u.body.position.x - 0.5 + (way.x * f - way.z * r) * k, u.body.position.z - 0.5 + (way.z * f + way.x * r) * k, 0.35);
};
// Everything on more legs, or none.

const recoil: Move = async (a) => {
  const [f, r] = pushed(a);
  wince(a, 0.7);
  await act(a.view, a.u, [
    { at: 0, b: { at: [f * 0.06, -0.05, r * 0.06], tip: f * 0.12, roll: r * 0.2, headTip: -0.3, headTurn: r * 0.3, jaw: 0.35, tail: [0.2, 0], armR: [-0.3, 0.25], armL: [-0.3, 0.25] } },
    // All the legs at once, backwards.
    { at: 2, go: f * 0.2, aside: r * 0.2, up: 0.05, b: { at: [0, 0.04, 0], tip: f * 0.2, footR: [f * 0.12, 0.02, 0], footL: [f * 0.12, 0.02, 0] }, ease: 'out' },
    { at: 3, go: f * 0.22, up: 0, b: { at: [0, -0.09, 0], tip: 0.05, roll: 0, headTip: 0.15, footR: [f * 0.2, 0, r * 0.2], footL: [f * 0.2, 0, r * 0.2] }, ease: 'in' },
    { at: 5, go: f * 0.1, aside: r * 0.1, b: { at: [0, -0.04, 0], headTurn: 0, footR: [f * 0.1, 0, r * 0.1], footL: [f * 0.1, 0, r * 0.1] } },
    { at: 7, rest: true },
  ]);
};
const lost = (at: number, k: number, look: number): Key => ({ at, go: 0.02 * k, b: { at: [0.03 * k, -0.08, 0.05 * k], roll: 0.18 * k, tip: 0.07 * k, turn: 0.13 * k, headTip: 0.25, headTurn: look, jaw: 0.25, tail: [0.1, -0.4 * k], armR: [0, -0.35 - 0.15 * k], armL: [0, -0.35 + 0.15 * k] }, ease: 'soft' });
/** Keeps shaking its head, and its legs do not agree with each other. */
const wobble = dazed(
  [{ ...lost(2, 0.9, 0.3), ease: 'out' }],
  [lost(3, 0.3, -0.4), lost(6, -0.6, 0.4), lost(8, -0.9, -0.4), lost(11, -0.2, 0.4), lost(13, 0.4, -0.35), lost(16, 0.9, 0.3)],
  [{ at: 4, rest: true }],
);
/** Squashed flat, and it bursts. */
const splat: Move = async (a) => {
  const { view, u, to } = a;
  wince(a, 1);
  goesLimp(a, 700);
  const flat: Pose4 = { at: [0, -0.2, 0], splay: 0.32, tip: 0.03, headTip: 0.18, jaw: 0.6, armR: [-0.5, -0.1], armL: [-0.5, -0.1], tail: [-0.3, 0.3], footR: [0, 0, 0.12], footL: [0, 0, -0.12] };
  await act(view, u, [
    { at: 0, b: { at: [0, 0.04, 0], headTip: -0.4, jaw: 0.5 } },
    // Straight down on its belly, legs out all round. It stays the size it was.
    { at: 2, b: flat, ease: 'in' },
    { at: 3, b: { ...flat, at: [0, -0.16, 0], headTip: 0 } },
    { at: 4, b: flat },
    // The legs go on twitching for a bit.
    { at: 6, b: { ...flat, splay: 0.42, footR: [0.05, 0.02, 0.16] } },
    { at: 7, b: { ...flat, splay: 0.3 } },
    { at: 9, b: { ...flat, splay: 0.36 } },
    { at: 11, b: flat },
  ], { keep: true, on: { 2: () => {
    const p = bodyOf(u, to, 0.4);
    gash(view, u, p, { x: 0, y: 0.8, z: 0 }, 1.6);
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) gash(view, u, p, { x, y: 0.1, z }, 0.7);
    thud(a, 0.4, 0.45);
  } } });
};

// Those who fly.

const trail = ({ view, u }: Act, much = 1) => {
  const p = u.body.position;
  const up = Math.max(0.15, u.height * 0.7 + p.y);
  view.effects.puff(p.x, up, p.z, 0.3, 0.9, 0.5);
  if (u.kind === 'drone') view.effects.spray('spark', 7 * much, p.x, up, p.z, 0, 0.8, 0, 2, 0.5);
};
const likeAStone: Move = async (a) => {
  const { view, u } = a;
  const drone = u.kind === 'drone';
  const drop = drone ? 0.56 : 0.44;
  wince(a, 1.3);
  goesLimp(a, 260);
  await act(view, u, [
    { at: 0, up: 0.1, b: { headTip: -0.4, at: [0, 0, 0] } },
    { at: 1, up: 0.12, fall: [0.15, 0.15, 0] },
    { at: 3, up: -drop, fall: [0.35, 0.16, 0], b: { tail: [-0.5, 0], headTip: 0.4, ...(drone && { apart: 2 / FPS }) }, ease: 'in' },
    { at: 4, up: -drop + 0.14, fall: [0.1, 0.25, 0.3], b: { ...(drone && { apart: 3 / FPS }) }, ease: 'out' },
    { at: 6, up: -drop, fall: [0.05, 0.2, 0.4], b: { ...(drone && { apart: 5 / FPS }) }, ease: 'in' },
    { at: 7, b: { tail: [-0.2, 0.2] } },
    { at: 8, b: { tail: [-0.5, 0] } },
    { at: 14, b: { ...(drone && { apart: 13 / FPS }) }, ease: 'line' },
  ], { keep: true, on: { 1: () => trail(a), 3: () => { thud(a, 0.8, 0.5); trail(a, 3); }, 6: () => trail(a) } });
};

// A ghost has nothing to fall down.

/** Down through the floor, slowly, in one piece. The floor hides whatever is below it. */
const sinks: Move = async (a) => {
  const { view, u } = a;
  const p = u.body.position;
  const mist = () => view.effects.puff(p.x, 0.08, p.z, 0.4, 0.7, 0);
  void view.tween(1500, (t) => u.shadow.scale.setScalar(Math.max(0.001, 1 - t)));
  await act(view, u, [
    { at: 0, b: { headTip: -0.35, tip: -0.1, armR: [0, 0.5], armL: [0, 0.5] } },
    { at: 3, up: 0.05, b: { headTip: 0.2, tip: 0.05, armR: [0.1, 0.2], armL: [0.1, 0.2] }, ease: 'soft' },
    { at: 12, up: -0.75, b: { headTip: -0.2, armR: [0, 0.7], armL: [0, 0.6] }, ease: 'in' },
    // The hands go last.
    { at: 22, up: -2.1, b: { headTip: -0.5, armR: [0.05, 1.4], armL: [0.05, 1.2] }, ease: 'line' },
  ], { keep: true, on: { 4: mist, 9: mist, 14: mist, 19: mist } });
  view.remove(u.id);
};

// A plant.

const withers: Move = async (a) => {
  wince(a, 1);
  goesLimp(a, 900);
  await act(a.view, a.u, [
    { at: 0, b: { tip: -0.2, headTip: -0.4, jaw: 0.4 } },
    { at: 2, b: { tip: 0.05, headTip: 0.1, jaw: 0.6, turn: 0.2 } },
    // The stem folds, and the head hangs from it. Nothing shrinks and nothing gets wider.
    { at: 6, b: { tip: 0.5, headTip: 0.6, jaw: 0.35, turn: 0.3 }, ease: 'in' },
    { at: 9, b: { tip: 0.95, headTip: 0.55, jaw: 0.5 }, ease: 'in' },
    { at: 10, b: { tip: 0.9, jaw: 0.2 } },
    { at: 14, b: { tip: 0.97, jaw: 0.35 }, ease: 'soft' },
  ], { keep: true, on: { 9: () => thud(a, 0.5, 0.3) } });
};
/** The plug is out: he winds down, and goes over backwards, decks and all. The microphone was the first to leave. */
const unplugged: Move = async (a) => {
  const { view, u } = a;
  wince(a, 0);
  // Backwards, so whichever way there is room for that.
  const lies = 1.44;
  const flat: Stance = { fall: [-lies, 0, 0], b: { at: [0, 0, 0], tip: -0.12, armL: [0, 0.15], outL: 0.3, armR: [-0.3, 0.35], outR: 0.35, foreR: [-0.3, 0.2, 1.1], footR: [0, 0, 0.06], footL: [0, 0, -0.06], bare: 1 } };
  const land = landsIn(view, u, () => [flat], -1, 0, -0.45, true);
  const { f, r } = land;
  // As he sees it once he has turned his back that way.
  const [go, aside] = [-land.go * f - land.aside * r, land.go * r - land.aside * f];
  const w = facing(u);
  const back = { x: w.x * f - w.z * r, z: w.z * f + w.x * r };
  if (f > -0.98) await comesRound(view, u, { x: u.body.position.x - 0.5 - back.x, y: u.body.position.z - 0.5 - back.z }, 3);
  const spark = (much: number) => () => { const p = u.body.position; view.effects.spray('spark', 14 * much, p.x, u.height * 0.6, p.z, 0, 1.5, 0, 2, 0.5); view.effects.puff(p.x, u.height * 0.6, p.z, 0.35, 1, 0.3); };
  goesLimp(a, 700);
  let mic: Promise<void> | undefined;
  await act(view, u, [
    { at: 0, b: { at: [-0.05, -0.04, 0], tip: -0.1, armR: [-0.2, 0.2], armL: [0, 0.3] } },
    { at: 2, b: { at: [0.02, -0.06, 0], tip: 0.1, roll: 0.06, armL: [0, -0.5], foreR: [-0.2, -0.3, 0] } },
    { at: 4, b: { tip: -0.03, roll: -0.05, armL: [0, -0.3] } },
    { at: 5, b: { bare: 1, foreR: [-0.3, -0.7, 0], armR: [-0.3, -0.3], tip: 0.08, roll: 0 } },
    { at: 7, b: { at: [0, -0.1, 0], tip: 0.05 } },
    // Slower and slower, and then the weight of it wins.
    { at: 9, fall: [-0.2, 0, 0], b: { at: [0, -0.08, 0], tip: -0.06, armL: [0, 0.5], armR: [-0.2, 0.4] }, ease: 'in' },
    { at: 13, ...flat, up: land.up, go, aside, b: { ...flat.b, footR: [go, 0, aside + 0.06], footL: [go, 0, aside - 0.06] }, ease: 'in' },
    { at: 14, fall: [-lies + 0.08, 0, 0], up: land.up + 0.05 }, { at: 15, fall: [-lies, 0, 0], up: land.up },
    { at: 18 },
  ], { keep: true, on: {
    1: spark(1), 4: spark(1),
    5: () => {
      const sk = skeletonOf(u.model.geometry);
      if (!sk || !u.pose.rig) return;
      u.body.updateMatrixWorld(true);
      const { at, way } = u.pose.rig.mic(sk);
      const d = facing(u);
      mic = losesMic(view, u, { at: at.applyMatrix4(u.model.matrixWorld), way: way.transformDirection(u.model.matrixWorld) }, { x: at.x + d.x * 0.12, z: at.z + d.z * 0.12 });
    },
    13: () => { thud(a, 1.4, 1.6); along(a, -1, 0); spark(2)(); },
  } });
  await mic;
};
/** The upper box jumps, and settles. */
const rattles: Move = async (a) => {
  const [f, r] = pushed(a);
  void a.view.tween(170, (t) => a.u.material.emissive.setScalar((1 - t) * 0.55));
  const { x, z } = a.u.body.position;
  a.view.effects.spray('spark', 10, x, a.u.height * 0.7, z, -f, 0.8, 0, 1.6, 0.4);
  await act(a.view, a.u, [
    { at: 0, b: { tip: f * 0.07, roll: r * 0.07, head: [f * 0.05, 0.05, r * 0.05], headTip: 0.05 } },
    { at: 1, b: { tip: f * 0.09, roll: r * 0.09, head: [f * 0.07, 0.02, r * 0.07], headTurn: 0.08 } },
    { at: 3, b: { tip: -f * 0.03, roll: 0, head: [f * 0.03, 0, r * 0.03], headTip: 0 } },
    { at: 5, rest: true },
  ]);
};
/** The upper box goes over the edge, on whichever side there is room for it. If there is none it only comes loose. */
const dropsBox: Move = async (a) => {
  const { view, u } = a;
  goesLimp(a, 300);
  const { x, z } = u.body.position;
  const f = [1, -1].find((k) => view.roomFor(x + facing(u).x * 0.6 * k, z + facing(u).z * 0.6 * k, 0.28, u)) ?? 0;
  const spark = () => { view.effects.spray('spark', 18, x, u.height * 0.6, z, 0, 1.4, 0, 1.8, 0.5); view.effects.puff(x, u.height * 0.6, z, 0.4, 1, 0.3); };
  void view.tween(170, (t) => u.material.emissive.setScalar((1 - t) * 0.55));
  await act(view, u, [
    { at: 0, b: { headTip: 0.1 * f, head: [0, 0.03, 0] } },
    ...(f > 0 ? [
      { at: 3, b: { headTip: 0.55, head: [0.04, 0, 0] as P3 }, ease: 'in' as const },
      { at: 6, b: { headTip: 1.57, head: [0.16, -0.97, 0] as P3 }, ease: 'in' as const },
      { at: 7, b: { headTip: 1.48, head: [0.16, -0.92, 0] as P3 } }, { at: 8, b: { headTip: 1.57, head: [0.17, -0.98, 0] as P3 } },
    ] : f ? [
      { at: 3, b: { headTip: -0.55, head: [-0.14, 0.38, 0] as P3 }, ease: 'in' as const },
      { at: 6, b: { headTip: -1.57, head: [-0.82, -0.25, 0] as P3 }, ease: 'in' as const },
      { at: 7, b: { headTip: -1.48, head: [-0.82, -0.2, 0] as P3 } }, { at: 8, b: { headTip: -1.57, head: [-0.83, -0.26, 0] as P3 } },
    ] : [
      { at: 3, b: { headTurn: 0.35, headTip: 0.12, head: [0.05, 0, 0.05] as P3 } }, { at: 6, b: { headTurn: 0.5, headTip: 0.1, head: [0.07, -0.02, 0.06] as P3 } },
    ]),
    { at: 11 },
  ], { keep: true, on: { 0: spark, 6: () => { thud(a, 0.7, 0.5); view.effects.spray('chip', 12, x + facing(u).x * 0.5 * f, 0.2, z + facing(u).z * 0.5 * f, 0, 1.4, 0, 1.6, 0.7); }, 8: spark } });
};
export const hurt = { unplugged, rattles, dropsBox, stagger, forearms, oneKnee, kneesFirst, offFeet, heap, hardlyNoticed, tree, recoil, wobble, splat, likeAStone, sinks, withers };
