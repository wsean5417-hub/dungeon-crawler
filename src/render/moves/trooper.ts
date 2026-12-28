/** The space trooper with the rifle: the aimed shot, the shot from the hip while he goes round your cover, and how he carries the gun. */
import type { Stance } from '../rig';
import { act, faceTo, type Key, onTarget } from './act';
import { bodyOf, gash, shoot, wayTo } from './hits';
import { stride } from './stride';
import type { Move } from './types';


const heavy: Move = async ({ view, u, target, to, land }) => {
  faceTo(u, to);
  // Side on, feet wide, and a shot that shoves him back a step.
  const wide: Stance = {
    hip: [0, -0.1, 0], turn: 0.55, twist: 0.2, lean: 0.07, footL: [0.24, 0, 0.1], footR: [-0.24, 0, -0.02],
    R: { p: [0.23, 1.1, 0.175], way: [1, 0, -0.03], edge: [0, 1, 0], free: true }, nod: 0.08, tilt: 0.14, look: -0.1, elbowR: [-0.3, 0.1, 0.9], elbowL: [0.1, -1, -0.2],
  };
  let shot: Promise<unknown> | undefined;
  await act(view, u, [
    { at: 1, hip: [0, -0.05, 0], turn: 0.3, footL: [0.14, 0.07, 0.05], R: { p: [0.3, 1.0, 0.155], way: [1, -0.18, 0], free: true } },
    { at: 2, ...wide, ease: 'out' },
    { at: 4, ...wide, hip: [0.02, -0.115, 0] },
    { at: 5, ...wide, hip: [-0.1, -0.09, 0], go: -0.03, lean: -0.15, twist: 0.3, nod: -0.1, R: { p: [0.165, 1.11, 0.19], way: [1, 0.2, 0.15], free: true }, elbowR: [-0.6, -0.8, 0.3], footR: [-0.24, 0.05, -0.02, 0.3], ease: 'line' },
    { at: 6, ...wide, hip: [-0.1, -0.12, 0], go: -0.1, lean: -0.06, nod: -0.05, tilt: 0.05, footR: [-0.4, 0, -0.02], footL: [0.16, 0, 0.1, 0.25], R: { p: [0.19, 1.07, 0.185], way: [1, 0.17, 0.02], free: true } },
    { at: 8, ...wide, go: -0.06, footR: [-0.36, 0, -0.02], footL: [0.1, 0, 0.06] },
    { at: 10, rest: true },
  ], { on: { 4: () => (shot = shoot(view, u, 'R', bodyOf(target, to), { size: 1.45, long: 1.6, thick: 0.6, smoke: 1.1 }).then(() => land())), 5: () => view.effects.dust(u.body.position.x - 0.5, u.body.position.z - 0.5, 0.25) } });
  await shot;
};

/** Rifle at the waist, elbow tucked in, muzzle a little up. */
const LOW: Stance = {
  hip: [0, -0.08, 0], tip: 0.05, lean: 0.2, twist: 0.1,
  R: { p: [0.2, 0.86, 0.25], way: [1, 0.1, -0.06], edge: [0, 1, 0], free: true }, elbowR: [-0.9, 0.1, 0.45], elbowL: [0.1, -0.8, -0.6],
};
const kicked = (s: Stance, by: number): Stance => {
  const [x, y, z] = s.R!.p!;
  const [wx, wy, wz] = s.R!.way!;
  return { ...s, lean: (s.lean ?? 0) - 0.12 * by, twist: (s.twist ?? 0) + 0.16 * by, R: { ...s.R, p: [x - 0.08 * by, y + 0.025 * by, z], way: [wx, wy + 0.2 * by, wz + 0.05 * by] } };
};
/** Brings the gun back up to the shoulder once he stands. */
const UP: Key[] = [
  { at: 0, ...LOW, footL: [0.12, 0, 0], footR: [-0.1, 0, 0.02] },
  { at: 2, hip: [0, -0.03, 0], lean: 0.05, twist: 0.08, R: { p: [0.35, 0.99, 0.18], way: [1, 0.04, -0.03], free: true } },
  { at: 4, rest: true, ease: 'out' },
];

const spray: Move = async ({ view, u, target, to, path, land }) => {
  const far = path.length;
  const pace = 215;
  const shots = [0.95, 0.6, 0.25].map((k) => Math.max(0.1, far - k));
  const fired: number[] = [];
  let shot: Promise<unknown> | undefined;
  // The first two go into the floor by your feet and never past you: somebody else may be standing there.
  const mark = (i: number) => {
    const at = bodyOf(target, to);
    if (i >= shots.length - 1) return at;
    const back = wayTo(u, to);
    const side = i ? -0.3 : 0.3;
    return at.set(to.x + 0.5 - back.x * 0.55 - back.z * side, 0.02, to.y + 0.5 - back.z * 0.55 + back.x * side);
  };
  await stride(view, u, path, {
    pace, watch: far > 2 ? undefined : to, out: 0.01, long: 1.05, lift: 0.1,
    stance: (k, f) => {
      const near = k * far > far - 1.1;
      if (near) faceTo(u, to);
      const since = f - (fired.at(-1) ?? -9);
      // Held low and shaking: only the last one is any good.
      const wild: Stance = { ...LOW, hip: [0, -0.12, 0], lean: 0.1, R: { p: [0.18, 0.83, 0.265], way: [1, 0.05, -0.12], edge: [0, 1, 0.1], free: true } };
      if (since < 1) return kicked(onTarget(u, wild, mark(fired.length - 1)), 0.7);
      return near ? onTarget(u, wild, mark(fired.length)) : wild;
    },
    on: shots.map((far_, i) => [far_, () => {
      faceTo(u, to);
      fired.push(Math.floor(((far_ * pace) / 1000) * 12));
      const at = mark(i);
      const last = i === shots.length - 1;
      const flying = shoot(view, u, 'R', at, { size: 0.95, long: 0.7, smoke: 0.45, ms: 60 });
      if (last) shot = flying.then(() => land());
      else void flying.then(() => { view.noise?.('stray'); view.effects.spray('spark', 12, at.x, 0.05, at.z, 0, 1.6, 0, 1.2, 0.3); view.effects.puff(at.x, 0.08, at.z, 0.16, 0.5, 0); });
    }]),
  });
  faceTo(u, to);
  await act(view, u, UP);
  await shot;
};

const DOWN: Stance = { hip: [0, -0.02, 0], lean: 0.1, twist: -0.12, R: { p: [0.305, 0.93, 0.17], way: [0.78, -0.6, -0.32], edge: [0.5, 0.8, 0], free: true }, elbowR: [-0.7, -0.4, 0.5], elbowL: [0, -0.7, -0.7] };
const lowReady: Move = async ({ view, u, path }) => {
  await stride(view, u, path, { pace: 170, long: 1.2, out: 0.01, stance: () => DOWN });
  await act(view, u, [
    { at: 0, ...DOWN, footL: [0.12, 0, 0], footR: [-0.1, 0, 0.02] },
    { at: 2, R: { p: [0.35, 1.0, 0.18], way: [1, -0.16, -0.08], free: true }, lean: 0.1 },
    { at: 3, R: { p: [0.36, 1.07, 0.165], way: [1, 0.03, -0.03], free: true }, lean: 0.08, ease: 'out' },
    { at: 5, rest: true },
  ]);
};
// The other one has a short gun and stoops.

/** Two quick ones while he leans into it. You jerk back at both, and only then does it say what they did. */
const twice: Move = async ({ view, u, target, to, land, sting }) => {
  faceTo(u, to);
  const s: Stance = { hip: [0.06, -0.13, 0], lean: 0.06, twist: 0.25, turn: 0.1, footL: [0.24, 0, 0], footR: [-0.2, 0, 0.05, 0.4], R: { p: [0.37, 1.03, 0.16], way: [1, 0, -0.02], edge: [0, 1, 0], free: true }, elbowR: [-0.2, -0.5, 0.8], elbowL: [0, -1, -0.2], tilt: 0.12, nod: 0.05 };
  let shot: Promise<unknown> | undefined;
  const jolt = (at: number, by: number): Key => ({ at, ...s, hip: [0.06 - 0.03 * by, -0.13, 0], lean: 0.06 - 0.12 * by, R: { p: [0.37 - 0.035 * by, 1.03 + 0.03 * by, 0.16], way: [1, 0.12 * by, 0.03], free: true }, ease: 'line' });
  await act(view, u, [
    { at: 2, ...s, ease: 'out' },
    jolt(3, 0.9),
    { at: 4, ...s },
    jolt(5, 1.3),
    { at: 6, ...s },
    { at: 8, rest: true },
  ], { on: {
    2: () => void shoot(view, u, 'R', bodyOf(target, to, 0.75), { size: 0.85, smoke: 0.4 }).then(() => { gash(view, target, bodyOf(target, to, 0.75), wayTo(u, to), 0.5); return sting?.(); }),
    4: () => (shot = shoot(view, u, 'R', bodyOf(target, to)).then(() => land())),
  } });
  await shot;
};

export const trooper = { twice, heavy, spray, lowReady };
