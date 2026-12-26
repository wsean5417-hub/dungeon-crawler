/** The space trooper with the rifle: the aimed shot, the shot from the hip while he goes round your cover, and how he carries the gun. */
import type { Stance } from '../rig';
import { act, faceTo, type Key } from './act';
import { bodyOf, shoot } from './hits';
import { stride } from './stride';
import type { Move } from './types';

/** Butt in the shoulder, cheek on the stock, left foot ahead. */
const SHOULDERED: Stance = {
  hip: [-0.02, -0.07, 0], lean: 0.13, twist: 0.24, footL: [0.17, 0, 0.02], footR: [-0.16, 0, 0.05],
  R: { p: [0.2, 1.155, 0.115], way: [1, 0, 0], edge: [0, 1, 0], free: true }, nod: 0.1, tilt: 0.16, look: 0.05, elbowR: [-0.2, -0.55, 0.8], elbowL: [0.1, -1, -0.25],
};
/** Fires whatever stance he is in, and knocks him back by it. */
const kick = (at: number, s: Stance, by = 1): Key[] => {
  const [x, y, z] = s.R!.p!;
  const [hx, hy, hz] = s.hip ?? [0, 0, 0];
  return [
    { at, ...s, ease: 'line' },
    { at: at + 1, hip: [hx - 0.035 * by, hy, hz], lean: (s.lean ?? 0) - 0.15 * by, twist: (s.twist ?? 0) + 0.12 * by, nod: -0.05, R: { p: [x - 0.075 * by, y + 0.035 * by, z], way: [1, 0.13 * by, 0.03], free: true }, ease: 'line' },
  ];
};

const shouldered: Move = async ({ view, u, target, to, land }) => {
  faceTo(u, to);
  let shot: Promise<unknown> | undefined;
  await act(view, u, [
    { at: 2, ...SHOULDERED, ease: 'out' },
    // Holds his breath.
    { at: 3, ...SHOULDERED, hip: [-0.02, -0.085, 0] },
    ...kick(4, { ...SHOULDERED, hip: [-0.02, -0.085, 0] }),
    { at: 6, ...SHOULDERED },
    { at: 7, ...SHOULDERED },
    { at: 9, rest: true },
  ], { on: { 4: () => (shot = shoot(view, u, 'R', bodyOf(target, to)).then(() => land())) } });
  await shot;
};

const kneeling: Move = async ({ view, u, target, to, land }) => {
  faceTo(u, to);
  const down: Stance = {
    hip: [-0.1, -0.31, 0.02], tip: 0.04, lean: 0.16, twist: 0.3, footL: [0.2, 0, 0], footR: [-0.3, 0.02, 0.05, 1.1],
    R: { p: [0.16, 0.875, 0.12], way: [1, 0.05, 0], edge: [0, 1, 0], free: true }, nod: 0.12, tilt: 0.18, elbowR: [-0.2, -0.6, 0.75], elbowL: [0.1, -1, -0.1],
  };
  let shot: Promise<unknown> | undefined;
  await act(view, u, [
    { at: 1, hip: [0.03, -0.1, 0], lean: 0.2, footL: [0.2, 0.06, 0], footR: [-0.1, 0, 0.03, 0.5], ease: 'line' },
    { at: 3, ...down, ease: 'in' },
    { at: 4, ...down },
    ...kick(5, down, 0.8),
    { at: 7, ...down },
    { at: 8, ...down, hip: [-0.02, -0.2, 0.01], R: { p: [0.2, 0.96, 0.12], way: [1, 0, 0], free: true } },
    { at: 10, rest: true },
  ], { on: { 5: () => (shot = shoot(view, u, 'R', bodyOf(target, to)).then(() => land())) } });
  await shot;
};

const heavy: Move = async ({ view, u, target, to, land }) => {
  faceTo(u, to);
  // Side on, feet wide, and a shot that shoves him back a step.
  const wide: Stance = {
    hip: [0, -0.1, 0], turn: 0.55, twist: 0.2, lean: 0.07, footL: [0.24, 0, 0.1], footR: [-0.24, 0, -0.02],
    R: { p: [0.17, 1.15, 0.09], way: [1, 0, 0], edge: [0, 1, 0], free: true }, nod: 0.08, tilt: 0.2, look: -0.1, elbowR: [-0.3, 0.1, 0.9], elbowL: [0.1, -1, -0.2],
  };
  let shot: Promise<unknown> | undefined;
  await act(view, u, [
    { at: 1, hip: [0, -0.05, 0], turn: 0.3, footL: [0.14, 0.07, 0.05], R: { p: [0.22, 1.0, 0.13], way: [1, -0.18, 0], free: true } },
    { at: 2, ...wide, ease: 'out' },
    { at: 4, ...wide, hip: [0.02, -0.115, 0] },
    { at: 5, ...wide, hip: [-0.1, -0.09, 0], go: -0.03, lean: -0.2, twist: 0.42, nod: -0.1, R: { p: [0.05, 1.17, 0.16], way: [1, 0.4, 0.05], free: true }, footR: [-0.24, 0.05, -0.02, 0.3], ease: 'line' },
    { at: 6, ...wide, hip: [-0.1, -0.12, 0], go: -0.1, lean: -0.06, nod: -0.05, tilt: 0.05, footR: [-0.4, 0, -0.02], footL: [0.16, 0, 0.1, 0.25], R: { p: [0.13, 1.09, 0.17], way: [1, 0.17, 0.02], free: true } },
    { at: 8, ...wide, go: -0.06, footR: [-0.36, 0, -0.02], footL: [0.1, 0, 0.06] },
    { at: 10, rest: true },
  ], { on: { 4: () => (shot = shoot(view, u, 'R', bodyOf(target, to), { size: 1.45, long: 1.6, thick: 0.6, smoke: 1.1 }).then(() => land())), 5: () => view.effects.dust(u.body.position.x - 0.5, u.body.position.z - 0.5, 0.25) } });
  await shot;
};

/** Rifle at the waist, elbow tucked in, muzzle a little up. */
const LOW: Stance = {
  hip: [0, -0.08, 0], tip: 0.05, lean: 0.2, twist: 0.1,
  R: { p: [0.1, 0.83, 0.23], way: [1, 0.1, -0.13], edge: [0, 1, 0], free: true }, elbowR: [-0.9, 0.1, 0.45], elbowL: [0.1, -0.8, -0.6],
};
const kicked = (s: Stance, by: number): Stance => {
  const [x, y, z] = s.R!.p!;
  const [wx, wy, wz] = s.R!.way!;
  return { ...s, lean: (s.lean ?? 0) - 0.12 * by, twist: (s.twist ?? 0) + 0.16 * by, R: { ...s.R, p: [x - 0.08 * by, y + 0.025 * by, z], way: [wx, wy + 0.2 * by, wz + 0.05 * by] } };
};
/** Brings the gun back up to the shoulder once he stands. */
const UP: Key[] = [
  { at: 0, ...LOW, footL: [0.12, 0, 0], footR: [-0.1, 0, 0.02] },
  { at: 2, hip: [0, -0.03, 0], lean: 0.05, twist: 0.08, R: { p: [0.22, 0.98, 0.15], way: [1, 0.04, 0], free: true } },
  { at: 4, rest: true, ease: 'out' },
];

const onTheRun: Move = async ({ view, u, target, to, path, land }) => {
  const far = path.length;
  const at = Math.max(0.3, far - 0.42);
  let shot: Promise<unknown> | undefined;
  let fired = -9;
  const pace = 185;
  await stride(view, u, path, {
    pace, watch: far > 2 ? undefined : to, out: 0.01, long: 1.25,
    stance: (k, f) => {
      // Watches where he is going at first, and you from the last tile on.
      if (k * far > far - 1.1) faceTo(u, to);
      return f - fired < 1 ? kicked(LOW, 1) : f - fired < 2 ? kicked(LOW, 0.4) : LOW;
    },
    on: [[at, () => {
      faceTo(u, to);
      fired = Math.floor(((at * pace) / 1000) * 12);
      shot = shoot(view, u, 'R', bodyOf(target, to), { size: 1.15, smoke: 0.8 }).then(() => land());
    }]],
  });
  faceTo(u, to);
  await act(view, u, UP);
  await shot;
};

const spray: Move = async ({ view, u, target, to, path, land }) => {
  const far = path.length;
  const pace = 215;
  const shots = [0.95, 0.6, 0.25].map((k) => Math.max(0.1, far - k));
  const fired: number[] = [];
  let shot: Promise<unknown> | undefined;
  await stride(view, u, path, {
    pace, watch: far > 2 ? undefined : to, out: 0.01, long: 1.05, lift: 0.1,
    stance: (k, f) => {
      if (k * far > far - 1.1) faceTo(u, to);
      const since = f - (fired.at(-1) ?? -9);
      // Held low and shaking: only the last one is any good.
      const wild: Stance = { ...LOW, hip: [0, -0.12, 0], lean: 0.1, R: { p: [0.08, 0.8, 0.24], way: [1, 0.05, -0.12 + (fired.length % 2 ? 0.05 : -0.05)], edge: [0, 1, 0.1], free: true } };
      return since < 1 ? kicked(wild, 1.1) : wild;
    },
    on: shots.map((far_, i) => [far_, () => {
      faceTo(u, to);
      fired.push(Math.floor(((far_ * pace) / 1000) * 12));
      const at = bodyOf(target, to);
      const last = i === shots.length - 1;
      if (!last) at.add({ x: (i ? -0.5 : 0.45) * Math.sin(u.body.rotation.y), y: i ? -0.3 : 0.45, z: (i ? -0.5 : 0.45) * Math.cos(u.body.rotation.y) } as typeof at);
      const flying = shoot(view, u, 'R', at, { size: 0.95, long: 0.7, smoke: 0.45, ms: 60 });
      if (last) shot = flying.then(() => land());
    }]),
  });
  faceTo(u, to);
  await act(view, u, UP);
  await shot;
};

const sidestep: Move = async ({ view, u, target, to, path, land }) => {
  const far = path.length;
  const pace = 200;
  const at = Math.max(0.3, far - 0.5);
  let fired = -9;
  let shot: Promise<unknown> | undefined;
  // Never takes his eyes, or the gun, off you.
  const side: Stance = { ...LOW, hip: [-0.02, -0.15, 0], lean: 0.24, R: { p: [0.14, 0.9, 0.2], way: [1, 0.04, -0.08], edge: [0, 1, 0], free: true } };
  await stride(view, u, path, {
    pace, watch: to, out: 0.01, long: 0.85, lift: 0.08, apart: 0.05,
    stance: (_, f) => (f - fired < 1 ? kicked(side, 0.9) : side),
    on: [[at, () => {
      fired = Math.floor(((at * pace) / 1000) * 12);
      shot = shoot(view, u, 'R', bodyOf(target, to), { size: 1.05, smoke: 0.7 }).then(() => land());
    }]],
  });
  faceTo(u, to);
  await act(view, u, [{ ...UP[0]!, ...side }, ...UP.slice(1)]);
  await shot;
};

const DOWN: Stance = { hip: [0, -0.02, 0], lean: 0.1, twist: -0.12, R: { p: [0.16, 0.95, 0.17], way: [0.78, -0.6, -0.32], edge: [0.5, 0.8, 0], free: true }, elbowR: [-0.7, -0.4, 0.5], elbowL: [0, -0.7, -0.7] };
const lowReady: Move = async ({ view, u, path }) => {
  await stride(view, u, path, { pace: 170, long: 1.2, out: 0.01, stance: () => DOWN });
  await act(view, u, [
    { at: 0, ...DOWN, footL: [0.12, 0, 0], footR: [-0.1, 0, 0.02] },
    { at: 2, R: { p: [0.21, 1.02, 0.14], way: [1, -0.16, -0.06], free: true }, lean: 0.1 },
    { at: 3, R: { p: [0.23, 1.1, 0.115], way: [1, 0.03, 0], free: true }, lean: 0.08, ease: 'out' },
    { at: 5, rest: true },
  ]);
};
const ACROSS: Stance = { lean: 0.06, twist: 0.05, R: { p: [0.23, 0.9, 0.2], way: [0.34, 0.72, -0.68], edge: [0.75, -0.1, 0.35], free: true }, elbowR: [-0.5, -0.6, 0.7], elbowL: [0.1, -0.6, -0.8] };
const acrossChest: Move = async ({ view, u, path }) => {
  await stride(view, u, path, { pace: 170, long: 1.3, lift: 0.16, out: 0.01, stance: () => ACROSS });
  await act(view, u, [
    { at: 0, ...ACROSS, footL: [0.12, 0, 0], footR: [-0.1, 0, 0.02] },
    { at: 2, R: { p: [0.25, 1.02, 0.16], way: [0.9, 0.36, -0.2], edge: [-0.2, 1, 0], free: true }, hip: [0, -0.05, 0] },
    { at: 3, R: { p: [0.24, 1.09, 0.115], way: [1, -0.03, 0], edge: [0, 1, 0], free: true }, hip: [0, -0.05, 0], lean: 0.1 },
    { at: 5, rest: true },
  ]);
};

// The other one has a short gun and stoops.

/** Shoves the gun out at you, and squares up behind it. */
const punched: Move = async ({ view, u, target, to, land }) => {
  faceTo(u, to);
  const out: Stance = { hip: [0.02, -0.09, 0], lean: 0.02, twist: -0.05, footL: [0.12, 0, -0.03], footR: [-0.12, 0, 0.05], R: { p: [0.42, 1.1, 0.06], way: [1, 0.02, 0], edge: [0, 1, 0], free: true }, elbowR: [-0.1, -0.7, 0.7], elbowL: [-0.1, -0.7, -0.7], nod: 0.05 };
  let shot: Promise<unknown> | undefined;
  await act(view, u, [
    { at: 1, hip: [-0.03, -0.06, 0], R: { p: [0.26, 0.98, 0.12], way: [1, 0.2, -0.1], free: true }, ease: 'line' },
    { at: 2, ...out, ease: 'out' },
    { at: 3, ...out },
    { at: 4, ...out, hip: [-0.02, -0.07, 0], lean: -0.1, R: { p: [0.33, 1.14, 0.07], way: [1, 0.2, 0.04], free: true }, ease: 'line' },
    { at: 5, ...out },
    { at: 7, rest: true },
  ], { on: { 3: () => (shot = shoot(view, u, 'R', bodyOf(target, to)).then(() => land())) } });
  await shot;
};
/** Two quick ones while he leans into it. The second is the one that hurts. */
const twice: Move = async ({ view, u, target, to, land }) => {
  faceTo(u, to);
  const s: Stance = { hip: [0.06, -0.13, 0], lean: 0.06, twist: 0.25, turn: 0.1, footL: [0.24, 0, 0], footR: [-0.2, 0, 0.05, 0.4], R: { p: [0.33, 1.06, 0.11], way: [1, 0, 0], edge: [0, 1, 0], free: true }, elbowR: [-0.2, -0.5, 0.8], elbowL: [0, -1, -0.2], tilt: 0.12, nod: 0.05 };
  let shot: Promise<unknown> | undefined;
  const jolt = (at: number, by: number): Key => ({ at, ...s, hip: [0.06 - 0.03 * by, -0.13, 0], lean: 0.06 - 0.12 * by, R: { p: [0.33 - 0.06 * by, 1.06 + 0.03 * by, 0.11], way: [1, 0.12 * by, 0.03], free: true }, ease: 'line' });
  await act(view, u, [
    { at: 2, ...s, ease: 'out' },
    jolt(3, 0.9),
    { at: 4, ...s },
    jolt(5, 1.3),
    { at: 6, ...s },
    { at: 8, rest: true },
  ], { on: {
    2: () => void shoot(view, u, 'R', bodyOf(target, to, 0.75), { size: 0.85, smoke: 0.4 }),
    4: () => (shot = shoot(view, u, 'R', bodyOf(target, to)).then(() => land())),
  } });
  await shot;
};

export const trooper = { punched, twice, shouldered, kneeling, heavy, onTheRun, spray, sidestep, lowReady, acrossChest };
