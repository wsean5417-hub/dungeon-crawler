/** Being hit, dazed, and going down, for every shape of body. */
import type { Pose4, Stance } from '../rig';
import type { UnitView, View } from '../view';
import { act, facing, FPS, type Key } from './act';
import { bodyOf, gash, wayTo } from './hits';
import type { Act, Move } from './types';

/** Which way the blow pushes somebody, as they see it: forwards, and to the right. */
function pushed({ u, to }: Act): [ahead: number, right: number] {
  const { x, z } = wayTo(u, to);
  if (!x && !z) return [-1, 0];
  const f = facing(u);
  return [-(x * f.x + z * f.z), -(z * f.x - x * f.z)];
}
/** Lights up for a moment, as whatever is hit always has, and bleeds. */
function wince(a: Act, much = 0.5): void {
  const { view, u, to } = a;
  void view.tween(170, (t) => u.material.emissive.setScalar((1 - t) * 0.55));
  const { x, z } = wayTo(u, to);
  gash(view, u, bodyOf(u, to, 0.6), { x: -x, y: 0.2, z: -z }, much);
}
/** Smoulders away, and is gone. */
export async function dissolve(view: View, u: UnitView, ms = 420): Promise<void> {
  const { rig } = u.pose;
  rig?.ember.value.set(u.kind === 'ghost' ? 0x9fd8d0 : 0xff7a22);
  const wide = u.shadow.scale.x;
  const { x, z } = u.body.position;
  view.effects.puff(x, 0.3, z, 0.35, 0.6, 0.4);
  await view.tween(ms, (t) => {
    if (view.units.get(u.id) !== u) return;
    if (rig) rig.fade.value = t;
    u.shadow.scale.setScalar(Math.max(0.001, wide * (1 - t)));
  });
}
const thud = ({ view, u }: Act, much = 0.6, shake = 0.4) => {
  view.effects.dust(u.body.position.x - 0.5, u.body.position.z - 0.5, much * 0.45);
  if (shake) void view.shake(shake);
};

// People, and everyone built like them.

const flinch: Move = async (a) => {
  const [f, r] = pushed(a);
  wince(a);
  const s: Stance = { hip: [f * 0.05, -0.07, r * 0.05], turn: 0.12, twist: 0.3, lean: f * 0.26 + 0.08, side: r * 0.25, nod: 0.25, tilt: 0.15, footL: [f * 0.05, 0, r * 0.05] };
  await act(a.view, a.u, [{ at: 0, ...s }, { at: 1, ...s, lean: f * 0.34 + 0.1, twist: 0.38 }, { at: 2, ...s, lean: f * 0.16 + 0.1, twist: 0.2 }, { at: 5, rest: true }]);
};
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
const shrugged: Move = async (a) => {
  const [f] = pushed(a);
  // Side on, chin down, and it glances off the shoulder.
  const s: Stance = { hip: [0, -0.12, 0], turn: 0.75, twist: 0.35, lean: 0.12, side: -0.18, nod: 0.3, look: -0.1, footL: [0.12, 0, 0.05], footR: [-0.14, 0, -0.02] };
  const at = bodyOf(a.u, a.to, 0.75);
  a.view.effects.spray('spark', 8, at.x + facing(a.u).x * 0.2, at.y, at.z + facing(a.u).z * 0.2, 0, 1.5, 0, 1.6, 0.3);
  await act(a.view, a.u, [{ at: 0, ...s }, { at: 1, ...s, go: f * 0.06, side: -0.3, twist: 0.5 }, { at: 3, ...s, go: f * 0.04 }, { at: 6, rest: true }]);
};

const sway: Move = async (a) => {
  const lost = (at: number, k: number, step: number): Key => ({ at, hip: [0.03 * step, -0.09, 0.07 * k], roll: 0.1 * k, lean: 0.2, side: 0.22 * k, twist: 0.15 * k, nod: 0.45, tilt: 0.35 * k, look: 0.3 * k, footL: [0.06, 0, -0.06], footR: [-0.04, 0, 0.07], R: { way: [0.5, -0.75, 0.2] }, L: { way: [0.5, -0.75, -0.2] } });
  await act(a.view, a.u, [{ ...lost(2, 1, 1), ease: 'out' }, lost(4, -0.9, -1), lost(6, 0.7, 1), { ...lost(8, -0.3, 0), nod: 0.1 }, { at: 10, rest: true }]);
};
const oneKnee: Move = async (a) => {
  const s: Stance = { hip: [-0.06, -0.33, 0.02], lean: 0.34, twist: 0.15, nod: 0.5, footL: [0.18, 0, 0], footR: [-0.3, 0.02, 0.05, 1.1], R: { p: [0.2, 0.52, 0.24], way: [0.7, -0.6, 0.2], free: true }, L: { p: [0.3, 0.72, -0.2], way: [0.55, -0.75, -0.1], free: true } };
  await act(a.view, a.u, [
    { at: 2, ...s, ease: 'in' }, { at: 4, ...s, side: 0.1, tilt: 0.25 }, { at: 6, ...s, side: -0.05, tilt: -0.2 },
    // Shakes it off.
    { at: 7, ...s, look: 0.35, nod: 0.3 }, { at: 8, ...s, look: -0.35, nod: 0.2 }, { at: 11, rest: true, ease: 'out' },
  ], { on: { 2: () => thud(a, 0.2, 0) } });
};

const LIMP: Stance = { nod: 0.5, tilt: 0.3, R: { way: [0.5, -0.8, 0.3] }, L: { way: [0.5, -0.8, -0.3] } };
/** To his knees, and over on his side. */
const kneesFirst: Move = async (a) => {
  const [f, r] = pushed(a);
  wince(a, 1.2);
  const over = r > 0.3 || (Math.abs(r) <= 0.3 && Math.random() < 0.5) ? 1 : -1;
  /** What the hands held ends up flat, along the legs. */
  const dropped: Stance = { R: { p: [0.26, 0.66, 0.1 * over + 0.06], way: [0.45, -0.88, 0.05], free: true }, L: { p: [0.3, 0.74, 0.1 * over - 0.06], way: [0.4, -0.9, -0.05], free: true } };
  const down: Stance = { hip: [-0.05, -0.39, 0], lean: 0.18, footL: [-0.3, 0.02, 0, 1.2], footR: [-0.27, 0.02, 0, 1.2] };
  await act(a.view, a.u, [
    { at: 0, hip: [f * 0.05, -0.04, 0], lean: f * 0.35, twist: 0.25, nod: 0.3 },
    { at: 1, hip: [f * 0.05, -0.1, 0], lean: f * 0.25 },
    { at: 3, ...LIMP, ...down, ease: 'in' },
    { at: 5, ...LIMP, ...down, lean: 0.32, side: 0.12 * over, nod: 0.65 },
    { at: 6, ...LIMP, ...down, ...dropped, lean: 0.36, side: 0.2 * over, fall: [0.15, 0.55 * over, 0], up: 0.03 },
    { at: 7, ...LIMP, ...down, ...dropped, lean: 0.34, side: 0.05 * over, fall: [0.2, 1.42 * over, 0], up: 0.16, aside: -0.22 * over, ease: 'in' },
    { at: 8, fall: [0.2, 1.36 * over, 0] },
    { at: 9, fall: [0.2, 1.44 * over, 0] },
    { at: 11 },
  ], { keep: true, on: { 3: () => thud(a, 0.3, 0.2), 7: () => thud(a, 0.7, 0.5) } });
  await dissolve(a.view, a.u);
};
/** Knocked clean off the feet. */
const offFeet: Move = async (a) => {
  const [f, r] = pushed(a);
  wince(a, 1.6);
  const flat = 1.42;
  const lie = (k: number): [number, number, number] => [f * flat * k, r * flat * k, 0];
  const loose: Stance = { R: { p: [0.12, 1.12, 0.46], way: [0.1, 0.5, 0.85], free: true }, L: { p: [0.12, 1.1, -0.46], way: [0.1, 0.5, -0.85], free: true }, elbowR: [0, -0.5, 0.9], elbowL: [0, -0.5, -0.9] };
  await act(a.view, a.u, [
    { at: 0, hip: [f * 0.08, -0.02, r * 0.08], lean: f * 0.4, side: r * 0.4, nod: 0.4 },
    { at: 2, ...loose, go: -f * 0.06, aside: -r * 0.06, up: 0.12, hip: [0, -0.02, 0], lean: f * -0.15, side: 0, fall: lie(0.45), footL: [0.16 - f * 0.05, 0.05, 0], footR: [0.05, 0.02, 0.05], ease: 'out' },
    { at: 4, go: -f * 0.38, aside: -r * 0.38, up: 0.2, fall: lie(1), lean: 0, footL: [0.05 - f * 0.1, 0, -0.03], footR: [-f * 0.1, 0, 0.06], ease: 'in' },
    { at: 5, up: 0.26, fall: lie(0.94) },
    { at: 6, go: -f * 0.33, aside: -r * 0.33, up: 0.19, fall: lie(1.02), ease: 'in' },
    { at: 9 },
  ], { keep: true, on: { 4: () => thud(a, 0.9, 0.7), 6: () => thud(a, 0.3, 0) } });
  await dissolve(a.view, a.u);
};
/** Nobody inside: the plates come apart. */
const toPieces: Move = async (a) => {
  const [f] = pushed(a);
  wince(a, 1);
  await act(a.view, a.u, [
    { at: 0, hip: [f * 0.05, -0.03, 0], lean: f * 0.25, twist: 0.2 },
    { at: 1, lean: f * 0.15 },
    { at: 11, apart: 10 / FPS, ease: 'line' },
    { at: 13 },
  ], { keep: true, on: { 1: () => spill(a), 5: () => thud(a, 0.4, 0.3), 7: () => thud(a, 0.3, 0.2) } });
  await dissolve(a.view, a.u);
};
const spill = ({ view, u }: Act) => {
  const p = u.body.position;
  view.effects.spray('chip', 10, p.x, u.height * 0.65, p.z, 0, 1, 0, 1.6, 0.8);
};
/** The strings are cut: helmet first, and the rest sinks into a heap. */
const heap: Move = async (a) => {
  wince(a, 1);
  await act(a.view, a.u, [
    { at: 1, nod: 0.5, lean: 0.15, hip: [0, -0.04, 0] },
    { at: 4, ...LIMP, L: { way: [1, 0.05, -0.15] }, nod: 0.9, lean: 0.5, hip: [-0.05, -0.42, 0], footL: [-0.28, 0.02, 0, 1.2], footR: [-0.25, 0.02, 0, 1.2], ease: 'in' },
    { at: 5, lean: 0.6 },
    { at: 13, apart: 8 / FPS, ease: 'line' },
    { at: 14 },
  ], { keep: true, on: { 4: () => { thud(a, 0.4, 0.3); spill(a); }, 8: () => thud(a, 0.3, 0.2) } });
  await dissolve(a.view, a.u);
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
const rocked: Move = async (a) => {
  const [f, r] = pushed(a);
  wince(a, 0.9);
  await act(a.view, a.u, [
    { at: 0, hip: [f * 0.06, -0.03, r * 0.06], lean: f * 0.24, side: r * 0.2, nod: -0.2 },
    { at: 1, go: f * 0.06, aside: r * 0.06, hip: [f * 0.08, -0.03, r * 0.08], lean: f * 0.32, footL: [f * 0.12, 0.06, 0] },
    { at: 3, go: f * 0.12, aside: r * 0.12, hip: [0, -0.1, 0], lean: 0.18, side: 0, nod: 0.2, footL: [f * 0.24, 0, r * 0.2], footR: [f * 0.04, 0, r * 0.04], ease: 'in' },
    { at: 4, hip: [0, -0.12, 0] },
    { at: 7, rest: true },
  ], { on: { 3: () => thud(a, 0.4, 0.25) } });
};
/** Like a tree: nothing, then all of it. */
const tree: Move = async (a) => {
  const [f, r] = pushed(a);
  wince(a, 1.4);
  // Falls the way it was pushed.
  const way = (k: number): [number, number, number] => [f * k, r * k, 0];
  await act(a.view, a.u, [
    { at: 0, hip: [f * 0.05, -0.03, r * 0.05], lean: f * 0.2, nod: -0.2 },
    { at: 2, hip: [-f * 0.05, -0.05, 0], lean: -f * 0.12, side: 0.08, nod: 0.3 },
    { at: 4, ...LIMP, hip: [f * 0.04, -0.06, 0], lean: f * 0.08, side: -0.06, fall: way(0.08) },
    { at: 6, fall: way(0.35), go: -f * 0.06, aside: -r * 0.06, ease: 'in' },
    { at: 8, fall: way(1.35), up: 0.24, go: -f * 0.42, aside: -r * 0.42, hip: [0, 0, 0], lean: 0, side: 0, ease: 'in' },
    { at: 9, fall: way(1.28), up: 0.27 },
    { at: 10, fall: way(1.36), up: 0.24 },
    { at: 13 },
  ], { keep: true, on: { 8: () => { thud(a, 1.4, 1.5); along(a, f, r); } } });
  await dissolve(a.view, a.u, 520);
};
/** Dust all along where it lies. */
const along = ({ view, u }: Act, f: number, r: number) => {
  const way = facing(u);
  for (const k of [0.5, 1]) view.effects.dust(u.body.position.x - 0.5 + (way.x * f - way.z * r) * k, u.body.position.z - 0.5 + (way.z * f + way.x * r) * k, 0.35);
};
/** Knees, a last look, and flat on its face. */
const heavyKnees: Move = async (a) => {
  const [f] = pushed(a);
  wince(a, 1.4);
  const down: Stance = { hip: [-0.02, -0.26, 0], footL: [-0.26, 0.02, 0, 1.1], footR: [-0.24, 0.02, 0, 1.1] };
  await act(a.view, a.u, [
    { at: 0, hip: [f * 0.04, -0.04, 0], lean: f * 0.2 },
    { at: 1, lean: f * 0.12, hip: [0, -0.06, 0] },
    { at: 3, ...LIMP, ...down, lean: 0.15, nod: 0.1, ease: 'in' },
    { at: 5, lean: 0.05, nod: -0.25 },
    { at: 7, lean: 0.3, nod: 0.3, fall: [0.3, 0, 0], up: 0.02 },
    { at: 8, lean: 0.25, fall: [1.25, 0.12, 0], up: 0.24, go: -0.3, ease: 'in' },
    { at: 9, fall: [1.2, 0.12, 0] },
    { at: 10, fall: [1.28, 0.12, 0] },
    { at: 13 },
  ], { keep: true, on: { 3: () => thud(a, 0.8, 0.8), 8: () => { thud(a, 1.2, 1.2); along(a, 1, 0); } } });
  await dissolve(a.view, a.u, 520);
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
const buckle: Move = async (a) => {
  const [f, r] = pushed(a);
  const side = r > 0 ? 1 : -1;
  wince(a, 0.9);
  await act(a.view, a.u, [
    { at: 0, b: { at: [f * 0.04, -0.1, 0], roll: 0.2 * side, tip: 0.1, headTip: 0.25, headTurn: 0.35 * side, jaw: 0.3, armR: [0.2, -0.2], armL: [0.2, -0.2] } },
    { at: 1, b: { at: [f * 0.06, -0.2, 0.03 * side], roll: 0.32 * side, tip: 0.16, tail: [-0.15, 0.4] } },
    { at: 3, b: { at: [f * 0.05, -0.18, 0], roll: 0.24 * side, headTip: 0.1 } },
    // Shakes itself.
    { at: 4, b: { at: [0, -0.06, 0], roll: -0.16 * side, headTurn: -0.3 * side, tail: [0, -0.4] } },
    { at: 5, b: { roll: 0.1 * side, headTurn: 0.2 * side, tail: [0, 0.2] } },
    { at: 7, rest: true },
  ]);
};
const wobble: Move = async (a) => {
  const lost = (at: number, k: number): Key => ({ at, go: 0.02 * k, b: { at: [0.03 * k, -0.08, 0.05 * k], roll: 0.2 * k, tip: 0.08 * k, turn: 0.15 * k, headTip: 0.3, headTurn: 0.35 * k, jaw: 0.25, tail: [0.1, -0.4 * k], armR: [0, -0.35 - 0.15 * k], armL: [0, -0.35 + 0.15 * k] } });
  await act(a.view, a.u, [{ ...lost(2, 1), ease: 'out' }, lost(4, -0.9), lost(6, 0.7), lost(8, -0.35), { at: 10, rest: true }]);
};
/** Over on its back, and the legs fold up. */
const onItsBack: Move = async (a) => {
  const { u } = a;
  const [f, r] = pushed(a);
  const side = r > 0.2 ? 1 : -1;
  const tall = Math.min(0.62, u.height * 0.72);
  wince(a, 1.4);
  await act(a.view, a.u, [
    { at: 0, b: { at: [f * 0.05, -0.05, 0], roll: 0.2 * side, headTip: -0.4, jaw: 0.5 } },
    { at: 2, go: f * 0.12, aside: 0.05 * side, up: 0.35, fall: [0, 1.4 * side, 0], b: { splay: 0.35 }, ease: 'out' },
    { at: 4, go: f * 0.2, up: tall, aside: 0, fall: [0, Math.PI * side, 0], b: { at: [0, 0, 0], roll: 0, headTip: 0.2, splay: 0.45 }, ease: 'in' },
    { at: 5, up: tall + 0.06, fall: [0, (Math.PI + 0.12) * side, 0] },
    { at: 6, up: tall, fall: [0, Math.PI * side, 0], b: { splay: 0.1 } },
    // One last kick.
    { at: 8, b: { splay: -0.5, headTip: 0.4, tail: [0.6, 0], armR: [0.5, 0], armL: [0.5, 0] } },
    { at: 9, b: { splay: -0.3 } },
    { at: 11, b: { splay: -0.75 } },
    { at: 12 },
  ], { keep: true, on: { 4: () => thud(a, 0.6, 0.35) } });
  await dissolve(a.view, u);
};
/** Squashed flat, and it bursts. */
const splat: Move = async (a) => {
  const { view, u, to } = a;
  wince(a, 1);
  const flat: Pose4 = { at: [0, -0.12, 0], splay: 0.12, tip: 0.05, headTip: 0.2, jaw: 0.6, armR: [-0.5, -0.1], armL: [-0.5, -0.1], tail: [-0.3, 0.3], footR: [0, 0, 0.12], footL: [0, 0, -0.12] };
  await act(view, u, [
    { at: 0, tall: 0.92, b: { at: [0, 0.04, 0], headTip: -0.4, jaw: 0.5 } },
    { at: 2, tall: 0.42, b: flat, ease: 'in' },
    { at: 3, tall: 0.52, b: flat },
    { at: 4, tall: 0.44, b: flat },
    // The legs go on twitching for a bit.
    { at: 6, b: { ...flat, splay: 0.24, footR: [0.05, 0, 0.12] } },
    { at: 7, b: { ...flat, splay: 0.1 } },
    { at: 10, tall: 0.38 },
  ], { keep: true, on: { 2: () => {
    const p = bodyOf(u, to, 0.4);
    gash(view, u, p, { x: 0, y: 0.8, z: 0 }, 1.6);
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) gash(view, u, p, { x, y: 0.1, z }, 0.7);
    thud(a, 0.4, 0.45);
  } } });
  await dissolve(view, u);
};

// Those who fly.

const spinDown: Move = async (a) => {
  const { u } = a;
  const [f, r] = pushed(a);
  const drop = u.kind === 'drone' ? 0.56 : 0.36;
  wince(a, 1);
  const turns = [0, 1.6, 3.6, 5.8, 7.6, 8.4];
  await act(a.view, u, [
    { at: 0, up: 0.05, b: { roll: 0.2, headTip: -0.3 } },
    ...turns.map((spin, i): Key => ({ at: 1 + i, fall: [0.1 * i * 0.6, 0.1 * i * 0.7, spin], up: 0.08 - (drop * i * i) / 25, go: f * 0.06 * i, aside: r * 0.06 * i, b: { tail: [-0.4, 0.4] }, ease: 'line' })),
    { at: 7, up: -drop + 0.1, fall: [0.3, 0.35, 8.8] },
    { at: 8, up: -drop, fall: [0.24, 0.3, 9], ease: 'in' },
    { at: 11 },
  ], { keep: true, on: { 2: () => trail(a), 3: () => trail(a), 4: () => trail(a), 6: () => { thud(a, 0.6, 0.35); trail(a, 2); } } });
  await dissolve(a.view, u);
};
const trail = ({ view, u }: Act, much = 1) => {
  const p = u.body.position;
  const up = Math.max(0.15, u.height * 0.7 + p.y);
  view.effects.puff(p.x, up, p.z, 0.3, 0.9, 0.5);
  if (u.kind === 'drone') view.effects.spray('spark', 7 * much, p.x, up, p.z, 0, 0.8, 0, 2, 0.5);
};
const likeAStone: Move = async (a) => {
  const { u } = a;
  const drop = u.kind === 'drone' ? 0.56 : 0.36;
  wince(a, 1.3);
  await act(a.view, u, [
    { at: 0, up: 0.1, b: { headTip: -0.4, at: [0, 0, 0] } },
    { at: 1, up: 0.12, fall: [0.15, 0.15, 0] },
    { at: 3, up: -drop, fall: [0.45, 0.2, 0], b: { tail: [-0.5, 0], headTip: 0.4 }, ease: 'in' },
    { at: 4, up: -drop + 0.16, fall: [0.1, 0.35, 0.3], ease: 'out' },
    { at: 6, up: -drop, fall: [0.05, 0.32, 0.4], ease: 'in' },
    { at: 7, b: { tail: [-0.2, 0.2] } },
    { at: 8, b: { tail: [-0.5, 0] } },
    { at: 10 },
  ], { keep: true, on: { 3: () => { thud(a, 0.8, 0.5); trail(a, 3); }, 6: () => trail(a) } });
  await dissolve(a.view, u);
};

// A ghost has nothing to fall down.

const blownThin: Move = async (a) => {
  const { view, u } = a;
  const [f, r] = pushed(a);
  u.pose.rig?.ember.value.set(0x9fd8d0);
  void view.tween(700, (t) => { if (u.pose.rig && view.units.get(u.id) === u) u.pose.rig.fade.value = Math.max(0, t - 0.25) / 0.75; });
  await act(view, u, [
    { at: 0, b: { headTip: -0.5, tip: -0.15, armR: [-0.4, 0.8], armL: [-0.4, 0.8] } },
    { at: 2, tall: 1.15, up: 0.05, b: { headTip: -0.8, armR: [-0.5, 1.2], armL: [-0.5, 1.2] } },
    { at: 8, tall: 1.75, up: 0.35, go: f * 0.35, aside: r * 0.35, fall: [f * 0.35, r * 0.35, 0.8], ease: 'in' },
  ], { keep: true, on: { 3: () => view.effects.puff(u.body.position.x, 0.8, u.body.position.z, 0.3, 1, 0), 6: () => view.effects.puff(u.body.position.x, 1.3, u.body.position.z, 0.3, 1, 0) } });
};
const pulledUnder: Move = async (a) => {
  const { view, u } = a;
  u.pose.rig?.ember.value.set(0x9fd8d0);
  void view.tween(860, (t) => { if (u.pose.rig && view.units.get(u.id) === u) u.pose.rig.fade.value = Math.max(0, t - 0.45) / 0.55; });
  await act(view, u, [
    { at: 0, b: { headTip: -0.4, armR: [0, 0.6], armL: [0, 0.6] } },
    { at: 2, up: 0.1, b: { headTip: -0.6, armR: [0.1, 1.5], armL: [0.1, 1.3] } },
    { at: 4, tall: 0.85, up: 0, b: { headTip: -0.7, armR: [0.1, 1.9], armL: [0.1, 1.7] } },
    { at: 10, tall: 0.12, fall: [0, 0, 1.6], b: { armR: [0.1, 1.9], armL: [0.1, 1.9] }, ease: 'in' },
  ], { keep: true, on: { 3: () => view.effects.puff(u.body.position.x, 0.1, u.body.position.z, 0.4, 0.8, 0), 7: () => view.effects.puff(u.body.position.x, 0.1, u.body.position.z, 0.4, 0.8, 0) } });
};

// A plant.

const withers: Move = async (a) => {
  wince(a, 1);
  await act(a.view, a.u, [
    { at: 0, b: { tip: -0.2, headTip: -0.4, jaw: 0.4 } },
    { at: 2, b: { tip: 0.05, headTip: 0.1, jaw: 0.6, turn: 0.2 } },
    { at: 5, tall: 0.8, b: { tip: 0.35, headTip: 0.7, jaw: 0.35, turn: 0.35 }, ease: 'in' },
    { at: 7, tall: 0.62, b: { tip: 0.62, headTip: 0.9, jaw: 0.5 }, ease: 'in' },
    { at: 8, b: { tip: 0.58, jaw: 0.2 } },
    { at: 11, tall: 0.52 },
  ], { keep: true, on: { 7: () => thud(a, 0.5, 0.3) } });
  await dissolve(a.view, a.u, 520);
};
const cutDown: Move = async (a) => {
  const [f, r] = pushed(a);
  const side = r > 0 ? 1 : -1;
  wince(a, 1.8);
  await act(a.view, a.u, [
    { at: 0, b: { tip: f * 0.12, roll: 0.15 * side, headTip: -0.5, jaw: 0.8 } },
    { at: 2, b: { roll: 0.3 * side, jaw: 0.9, headTip: -0.6 } },
    { at: 4, b: { roll: 1.25 * side, tip: 0.2, jaw: 0.3, headTip: 0.1 }, ease: 'in' },
    { at: 5, b: { roll: 1.15 * side, jaw: 0.6 } },
    { at: 6, b: { roll: 1.27 * side, jaw: 0.2 } },
    { at: 8, b: { jaw: 0.4 } }, { at: 9, b: { jaw: 0.1 } },
    { at: 11 },
  ], { keep: true, on: { 4: () => thud(a, 0.8, 0.6) } });
  await dissolve(a.view, a.u, 520);
};

export const hurt = {
  flinch, stagger, forearms, shrugged, sway, oneKnee, kneesFirst, offFeet, toPieces, heap, hardlyNoticed, rocked, tree, heavyKnees,
  recoil, buckle, wobble, onItsBack, splat, spinDown, likeAStone, blownThin, pulledUnder, withers, cutDown,
};
