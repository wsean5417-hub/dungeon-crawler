/** The desert tomb: bandages, beetles and stone fists. */
import { bandageOf, chestOf, through } from '../restless';
import { act, facing, faceTo, handOf, type Key } from './act';
import { does, dustAt, stretch, wounds } from './foes';
import type { Act, Move } from './types';

type P = [number, number, number];
const open = (p: P, way: P): NonNullable<Key['R']> => ({ p, way, free: true });

/** Both hands come down one after the other, from as high as those shoulders still go. */
const clawsDown: Move = (a) => does(a, stretch(a, [
  { at: 4, go: -0.06, hip: [-0.06, -0.02, 0], lean: -0.14, twist: -0.18, tilt: 0.2, footL: [0.14, 0, 0], footR: [-0.1, 0, 0], R: open([0.2, 1.62, 0.2], [0.3, 1, 0]), L: open([0.36, 1.24, -0.22], [0.9, 0.5, 0]), ease: 'out' },
  { at: 5, tilt: 0.24 },
  { at: 7, go: 0.14, hip: [0.08, -0.08, 0], lean: 0.32, twist: 0.3, nod: -0.2, tilt: 0, R: open([0.62, 0.98, -0.04], [0.8, -0.6, -0.4]), L: open([0.2, 1.5, -0.24], [0.3, 1, 0]), ease: 'in' },
  { at: 9, go: 0.18, lean: 0.4, twist: -0.3, R: open([0.36, 0.72, 0.14], [0.6, -0.8, 0]), L: open([0.62, 0.92, 0.04], [0.8, -0.6, 0.4]), ease: 'in' },
  { at: 11, go: 0.14, lean: 0.24, twist: -0.12, tilt: -0.16 },
  { at: 16, rest: true },
], 7), 9, { on: { 7: () => { wounds(a, 0.6, 0.1, 0.5); void a.sting?.(); }, 9: () => { wounds(a, 1, 0.1, -0.5); a.view.effects.spray('dust', 8, a.to.x + 0.5, 1, a.to.y + 0.5, 0, 0.3, 0, 0.8, 0.6); } } });

/** Arms bound to the sides, dragging the heels. */
const BOUND = (k: number): Key => ({ at: 0, hip: [0.12, -0.1 - 0.03 * k, 0], lean: 0.18 + 0.1 * k, twist: 0.2 * k, nod: -0.2, tilt: 0.18 * k, footL: [0.24, 0, -0.02, -0.25], footR: [0.12, 0, 0.05, -0.2] });
/** Throws them out from under its hand, and hauls whoever they catch in hand over hand. */
const bandages: Move = async (a: Act) => {
  const { view, u, target } = a;
  if (!target) return;
  const strips = bandageOf(view);
  faceTo(u, a.to);
  const [out, caught, haul, there] = [5, 8, 14, 17];
  let [frame, pulled, done] = [0, false, false];
  let landing: Promise<unknown> | undefined;
  const follow = (after: boolean) => view.tween(2800, () => {
    if (done || frame < out || after !== pulled) return;
    const from = handOf(u, 'R');
    const to = chestOf(target);
    if (frame > there) {
      const k = Math.max(0, 1 - (frame - there) / 4);
      if (!k) return void (strips.all.visible = false);
      return strips.between(from, from.clone().lerp(to, k), 0.16 * (1 - k), 0, frame);
    }
    const k = Math.min(1, (frame - out + 1) / (caught - out + 1));
    strips.between(from, from.clone().lerp(to, k), frame < caught ? 0.2 * (1 - k) + 0.04 : 0.02, Math.min(1, Math.max(0, (frame - caught + 1) / 4)), frame);
  });
  void follow(false);
  await act(view, u, [
    // Winds up, with the arm right back.
    { at: 3, go: -0.06, hip: [-0.1, -0.06, 0], turn: -0.3, twist: -0.45, lean: -0.05, footL: [0.16, 0, 0], footR: [-0.16, 0, 0], R: open([-0.3, 1.2, 0.36], [-0.6, 0.6, 0.3]), L: open([0.4, 1.08, -0.12], [1, 0, 0]), ease: 'out' },
    { at: 4 },
    { at: 6, go: 0.04, hip: [0.08, -0.06, 0], turn: 0.1, twist: 0.35, lean: 0.18, R: open([0.6, 1.12, 0.04], [1, 0, 0]), L: open([0.1, 0.9, -0.3], [0.7, -0.3, 0]), ease: 'in' },
    { at: 8 },
    // Takes hold with the other hand as well, and leans back.
    { at: 11, hip: [-0.02, -0.1, 0], turn: 0, twist: 0.1, lean: 0.12, R: open([0.52, 1.06, 0.06], [1, 0, 0]), L: open([0.62, 1.02, -0.06], [1, 0, 0]) },
    { at: 14, hip: [-0.12, -0.15, 0], lean: -0.18, footL: [0.26, 0, 0], R: open([0.46, 1.04, 0.07], [1, 0, 0]) },
    { at: 16, go: -0.06, hip: [-0.18, -0.17, 0], twist: -0.3, lean: -0.34, nod: 0.1, R: open([0.12, 1.02, 0.26], [1, 0.1, 0]), L: open([0.24, 1, -0.12], [1, 0.1, 0]), ease: 'in' },
    { at: 19 }, { at: 25, go: 0, rest: true },
  ], { each: (f) => { frame = f; }, on: {
    [caught]: () => {
      const p = chestOf(target);
      view.effects.spray('dust', 12, p.x, p.y, p.z, 0, 0.5, 0, 1, 0.6);
      void view.shake(0.25);
      faceTo(target, { x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 });
      void act(view, target, [{ ...BOUND(1), at: 1, ease: 'line' }, { ...BOUND(-1), at: 3 }, { ...BOUND(0.8), at: haul - caught - 1 }], { keep: true });
    },
    [haul]: () => {
      pulled = true;
      landing = a.land();
      void follow(true);
    },
  } });
  done = true;
  strips.all.visible = false;
  await landing;
};

/** It has no arms to strike with: all of it runs up you, and back down. */
const allOver: Move = async (a) => {
  const { view, u, to, target } = a;
  faceTo(u, to);
  const { x, z } = u.body.position;
  const { x: dx, z: dz } = facing(u);
  const far = Math.hypot(to.x + 0.5 - x, to.y + 0.5 - z);
  const soft = (t: number) => t * t * (3 - 2 * t);
  const go = (k: number, up: number) => {
    u.body.position.set(x + dx * far * k, up, z + dz * far * k);
    u.shadow.position.set(u.body.position.x, 0.012, u.body.position.z);
  };
  await view.tween(210, (t) => go(0.62 * soft(t), 0));
  await view.tween(230, (t) => {
    go(0.62 + 0.2 * soft(t), 0.5 * soft(t));
    u.model.rotation.z = 1.05 * soft(t);
  });
  wounds(a, 0.8, 0.2);
  if (target) view.effects.spray('chip', 5, target.body.position.x, 0.7, target.body.position.z, 0, 0.6, 0, 1, 0.5);
  const landing = a.land();
  await view.tween(260, (t) => { u.model.rotation.z = 1.05 + 0.08 * Math.sin(t * 40); });
  await view.tween(280, (t) => {
    go(0.82 * (1 - soft(t)), 0.5 * (1 - soft(t)) ** 2);
    u.model.rotation.z = 1.05 * (1 - soft(Math.min(1, t * 1.4)));
  });
  u.model.rotation.z = 0;
  view.place(u, x - 0.5, z - 0.5);
  await landing;
};

/** Slow to start and impossible to stop. Between two poses nothing about it moves. */
const stoneFist: Move = (a) => does(a, stretch(a, [
  { at: 4, go: -0.05, hip: [-0.08, -0.05, 0], turn: -0.35, twist: -0.3, footL: [0.18, 0, 0], footR: [-0.16, 0, 0.02], R: open([-0.18, 1.02, 0.34], [1, 0, 0]), L: open([0.34, 0.9, -0.2], [0.8, 0.6, 0]), ease: 'line' },
  { at: 6 },
  { at: 8, go: 0.12, hip: [0.12, -0.08, 0], turn: 0.25, twist: 0.35, lean: 0.16, footR: [-0.22, 0, 0.02, 0.3], R: open([0.68, 0.98, 0.0], [1, 0, 0]), L: open([0.0, 0.84, -0.34], [0.8, 0.4, 0]), ease: 'in' },
  { at: 11 }, { at: 17, rest: true },
], 8), 8, { on: { 4: () => dustAt(a, 0.2), 8: () => { void a.view.shake(0.8); wounds(a, 1.2, 0.4); dustAt(a, 0.4, 0.3); } } });
/** The same fist, and there was a crate in the way. */
const breaksThrough: Move = async (a) => {
  await through(a.view, a.u, a.to, () => void a.land());
};

export const tomb = { clawsDown, bandages, allOver, stoneFist, breaksThrough };
