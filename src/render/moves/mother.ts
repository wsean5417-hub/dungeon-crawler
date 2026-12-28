/** What Old Mother Root and her vines do. She is rooted to the spot, so nothing here ever takes a step. */
import type { UnitView, View } from '../view';
import { bursts, helmetOf, losesHelmet, seedOf } from '../roots';
import { act, comesRound, facing, type Key, mouthOf, nearestTo } from './act';
import { dustAt, wounds } from './foes';
import { dazed, goesLimp, pushed, thud, wince } from './hurt';
import type { Move } from './types';

/** `along` is for a line, which it faces. Everything else is meant for whoever is closest. */
const readies = (keys: Key[], stirs = false, along = false): Move => async (a) => {
  const { view, u } = a;
  await comesRound(view, u, along ? a.to : nearestTo(view, u) ?? a.to, 4);
  // The ground is moving already where it will come up.
  const heave = () => a.tiles.forEach((t) => view.effects.spray('dirt', 2, t.x + 0.5, 0.05, t.y + 0.5, 0, 0.9, 0, 0.7, 0.4));
  await act(view, u, keys, { keep: true, ...(stirs && { on: { 5: heave, 7: heave, 9: heave } }) });
};
/** Everything that was red bursts open on frame `at`. `along` is for one tile after the other. */
const erupts = (keys: Key[], at: number, shake: number, along = false): Move => async (a) => {
  const { view, u } = a;
  const { x, z } = u.body.position;
  await comesRound(view, u, along ? a.to : nearestTo(view, u) ?? a.to, 2);
  const all: Promise<unknown>[] = [];
  await act(view, u, keys, { on: { [at]: () => {
    void view.shake(shake);
    all.push(bursts(view, a.tiles, along ? (t) => (Math.hypot(t.x + 0.5 - x, t.y + 0.5 - z) - 1) * 55 : undefined));
    wounds(a, 0.9, 0.7);
    all.push(a.land());
  } } });
  await Promise.all(all);
};

const callsThemUp = {
  // She draws breath, and then all of her leans on the floor.
  'windup sprout': readies([
    { at: 3, b: { tip: -0.05, headTip: -0.28, jaw: 0.35, armR: [0, 0.35], armL: [0, 0.3] }, ease: 'out' },
    { at: 5, b: { at: [0, -0.04, 0], tip: 0.05, headTip: 0.2, jaw: 0.1, armR: [0, -0.22], armL: [0, -0.16] }, ease: 'in' },
    { at: 6, b: { roll: 0.02, headTip: 0.16 } }, { at: 7, b: { roll: -0.02, headTip: 0.2 } }, { at: 8, b: { roll: 0.015 } }, { at: 10, b: { roll: 0 } },
  ], true),
  sprout: erupts([
    { at: 2, b: { at: [0, 0.03, 0], tip: -0.07, headTip: -0.36, jaw: 0.5, armR: [0, 0.5], armL: [0, 0.42] }, ease: 'out' }, { at: 3 },
    { at: 5, b: { at: [0, -0.05, 0], tip: 0.08, headTip: 0.26, jaw: 0.75, armR: [0, -0.28], armL: [0, -0.2] }, ease: 'in' },
    { at: 6, b: { headTip: 0.18 } }, { at: 8 }, { at: 13, rest: true },
  ], 5, 1.2),
};
const sweepsRound = {
  'windup lash': readies([
    { at: 3, b: { turn: -0.1, tip: -0.04, headTip: -0.2, headTurn: 0.12, jaw: 0.2, armR: [-0.2, 0.42], armL: [-0.2, 0.36] }, ease: 'out' },
    { at: 5, b: { turn: -0.13, headTip: -0.24 } }, { at: 7 },
  ]),
  lash: erupts([
    { at: 1, b: { turn: -0.16, armR: [-0.25, 0.5], armL: [-0.25, 0.45] } },
    { at: 3, b: { turn: 0.12, tip: 0.02, headTip: 0.12, headTurn: -0.12, jaw: 0.7, armR: [0.05, -0.28], armL: [-0.1, -0.22] }, ease: 'in' },
    { at: 5, b: { turn: 0.15, armR: [0.05, -0.2] }, ease: 'out' }, { at: 7 }, { at: 13, rest: true },
  ], 3, 0.9),
};
const spitsSeed: Move = async (a) => {
  const { view, u, to } = a;
  await comesRound(view, u, to, 3);
  let gone: Promise<unknown> | undefined;
  await act(view, u, [
    { at: 3, b: { tip: -0.05, headTip: -0.34, jaw: -0.05, armR: [-0.1, 0.2], armL: [-0.1, 0.15] }, ease: 'out' }, { at: 5, b: { headTip: -0.4 } },
    { at: 6, b: { tip: 0.05, headTip: 0.22, jaw: 0.8 }, ease: 'line' }, { at: 8, b: { headTip: 0.16 } }, { at: 13, rest: true },
  ], { on: { 6: () => { gone = (async () => {
    const m = mouthOf(u);
    const { x, z } = facing(u);
    view.effects.spray('acid', 5, m.x, m.y, m.z, x * 2, 0.6, z * 2, 0.6, 0.4);
    await view.lob(u, to, 'egg', 0.45, m, seedOf());
    wounds(a, 0.6);
    await a.land();
  })(); } } });
  await gone;
};
/** The bars were shut, and then they are not. It is not her idea. */
const flungOpen: Move = async (a) => {
  const { view, u } = a;
  const { x, z } = u.body.position;
  const f = facing(u);
  await act(view, u, [
    { at: 0, b: { open: -1 } }, { at: 2, b: { open: -0.92, headTip: 0.2, tip: 0.04, jaw: 0.1 } },
    { at: 4, b: { open: 0.12, headTip: -0.5, tip: -0.1, jaw: 0.8, armR: [-0.3, 0.45], armL: [-0.3, 0.35] }, ease: 'out' },
    { at: 5, b: { open: -0.06 } }, { at: 6, b: { open: 0 } }, { at: 9, b: { headTip: -0.4 } }, { at: 14, rest: true },
  ], { on: { 4: () => { void view.shake(0.7); view.effects.spray('chip', 10, x + f.x * 0.55, 0.55, z + f.z * 0.55, f.x, 0.8, f.z, 1.2, 0.5); } } });
};
const pulledShut: Move = async (a) => act(a.view, a.u, [
  { at: 0, b: { open: 1 } }, { at: 3, b: { open: 0.85, tip: -0.03, headTip: 0.25, armR: [0.2, 0], armL: [0.2, 0] } },
  { at: 6, b: { open: -0.04, tip: 0.04, headTip: 0.3 }, ease: 'in' }, { at: 7, b: { open: 0 } }, { at: 11, rest: true },
]);
const swells: Move = async (a) => {
  const { view, u } = a;
  await act(view, u, [
    { at: 3, b: { tip: 0.06, headTip: 0.3, jaw: 0, armR: [0.1, -0.2], armL: [0.1, -0.15] } }, { at: 4 },
    { at: 7, b: { tip: -0.08, headTip: -0.45, jaw: 0.85, armR: [-0.3, 0.55], armL: [-0.3, 0.45] }, ease: 'out' },
    ...[8, 9, 10, 11, 12].map((at): Key => ({ at, b: { roll: at % 2 ? 0.035 : -0.035, headTurn: at % 2 ? 0.12 : -0.12 } })),
    { at: 17, rest: true },
  ], { on: { 7: () => { view.rage(u); void view.shake(1.4); dustAt(a, 0.7); } } });
};

/** Bends away from the blow, and the roots hold. */
const flinches: Move = async (a) => {
  const [f, r] = pushed(a);
  wince(a, 0.7);
  await act(a.view, a.u, [
    { at: 0, b: { tip: f * 0.07, roll: r * 0.07, headTip: f * 0.2 - 0.08, headTurn: r * 0.25, jaw: 0.45, armR: [-0.15, 0.2], armL: [-0.15, 0.2] } },
    { at: 2, b: { tip: f * 0.09, roll: r * 0.09, headTip: f * 0.28 - 0.08 }, ease: 'out' },
    { at: 4, b: { tip: -f * 0.03, roll: 0, headTip: -f * 0.06, headTurn: 0, jaw: 0.1 } }, { at: 7, rest: true },
  ]);
};
const dizzy = (at: number, k: number, look: number): Key => ({ at, b: { tip: 0.05 * k, roll: 0.05 * k, headTip: 0.22 + 0.08 * k, headTurn: look, jaw: 0.3, armR: [0, -0.15 - 0.08 * k], armL: [0, -0.15 + 0.08 * k] }, ease: 'soft' });
const reels: Move = dazed([{ ...dizzy(2, 0.9, 0.3), ease: 'out' }], [dizzy(4, 0.2, -0.35), dizzy(8, -0.8, -0.3), dizzy(11, -0.3, 0.35), dizzy(16, 0.9, 0.3)], [{ at: 4, rest: true }]);

/** The flower hangs, petals first, and what she held rolls away. */
const wilts: Move = async (a) => {
  const { view, u } = a;
  wince(a, 1);
  goesLimp(a, 900);
  const { x, z } = u.body.position;
  // She writhes round to where nobody stands under the flower.
  const yaw = -u.body.rotation.y;
  const [turn, hangs] = [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI].map((by) => [by, view.roomFor(x + Math.cos(yaw + by) * 0.75, z + Math.sin(yaw + by) * 0.75, 0.45, u)] as const).find(([, free]) => free) ?? [0, false];
  if (turn) void comesRound(view, u, { x: x - 0.5 + Math.cos(yaw + turn), y: z - 0.5 + Math.sin(yaw + turn) }, 8);
  const [low, f] = [hangs ? 0 : -0.45, { x: Math.cos(yaw + turn), z: Math.sin(yaw + turn) }];
  const spots = [[0.35, 0.95], [-0.1, 1.0], [0.8, 0.75], [0.6, 1.1]].map(([go, left]) => ({ x: x + f.x * go! + f.z * left!, z: z + f.z * go! - f.x * left! }));
  const spot = spots.find((s) => view.roomFor(s.x, s.z, 0.2, u));
  let cap: Promise<void> | undefined;
  await act(view, u, [
    { at: 0, b: { tip: -0.05, headTip: -0.35, jaw: 0.6, armR: [-0.2, 0.3], armL: [-0.2, 0.25] } },
    { at: 3, b: { tip: -0.07, headTip: -0.5, jaw: 0.9, roll: 0.03, armR: [-0.3, 0.55], armL: [-0.3, 0.3] }, ease: 'out' },
    { at: 5, b: { roll: -0.03, headTurn: 0.15 } }, { at: 7, b: { roll: 0.02, headTurn: -0.1 } },
    { at: 9, b: { headTip: 0.1, roll: 0, jaw: 0.5, armR: [0, 0.1], armL: [0, 0] }, ease: 'in' },
    { at: 10, b: { ...(spot && { bare: 1 }) } },
    { at: 13, b: { tip: 0.05, at: [0, -0.1, 0], headTip: 1.05 + low, headTurn: 0, jaw: 0.35, armR: [0.1, -0.3], armL: [0.1, -0.28] }, ease: 'in' },
    { at: 15, b: { headTip: 0.92 + low } }, { at: 17, b: { headTip: 1.04 + low } }, { at: 19, b: { headTip: 0.98 + low, at: [0, -0.16, 0] } }, { at: 22, b: { headTip: 1.0 + low } },
  ], { keep: true, on: {
    10: () => { const from = helmetOf(u); if (from && spot) { cap = losesHelmet(view, u, from, spot); } },
    13: () => { thud(a, 0.8, 1); },
  } });
  await cap;
};

const slamsDown = {
  'windup slam': readies([
    { at: 3, b: { tip: -0.22, headTip: -0.32 }, ease: 'out' }, { at: 5, b: { tip: -0.27, headTip: -0.4 } }, { at: 6, b: { headTip: -0.36 } }, { at: 7, b: { headTip: -0.4 } },
  ], false, true),
  slam: erupts([
    { at: 1, b: { tip: -0.32, headTip: -0.5 } }, { at: 3, b: { tip: 0.62, headTip: 0.6 }, ease: 'in' }, { at: 4, b: { tip: 0.56, headTip: 0.5 } }, { at: 5, b: { tip: 0.6, headTip: 0.58 } }, { at: 7 }, { at: 13, rest: true },
  ], 3, 0.6, true),
};
/** Leaning over to one side of it, the flower first. */
const over = (at: number, way: number, much = 1): Key => ({ at, b: { tip: Math.cos(way) * 0.4 * much, roll: Math.sin(way) * 0.4 * much, headTurn: way, headTip: 0.55 * much }, ease: 'line' });
const whirls = {
  'windup lash': readies([{ at: 3, b: { at: [0, -0.1, 0], tip: -0.2, headTip: -0.1, headTurn: -0.9 }, ease: 'out' }, { at: 5, b: { tip: -0.24, headTurn: -1.3 } }, { at: 7 }]),
  lash: (async (a) => {
    const { view, u } = a;
    const all: Promise<unknown>[] = [];
    await act(view, u, [{ ...over(1, 0), ease: 'in' }, ...[1, 2, 3, 4, 5, 6].map((i) => over(1 + i, (i / 6) * Math.PI * 2, 1.15))], { keep: true, on: { 3: () => {
      void view.shake(0.5);
      const start = u.body.rotation.y;
      const { x, z } = u.body.position;
      all.push(bursts(view, a.tiles, (t) => ((Math.atan2(t.y + 0.5 - z, t.x + 0.5 - x) + start + Math.PI * 4) % (Math.PI * 2)) * 45));
      wounds(a, 0.8, 0.4, 0.5);
      all.push(a.land());
    } } });
    await act(view, u, [over(0, 0, 1.15), { at: 6, rest: true }]);
    await Promise.all(all);
  }) as Move,
};
const DOWN: Key = { at: 0, b: { at: [0, -1.75, 0] } };
const breaksOut: Move = async (a) => {
  const { view, u } = a;
  const at = { x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 };
  view.effects.dust(at.x, at.y, 0.8);
  view.effects.spray('dirt', 14, at.x + 0.5, 0.1, at.y + 0.5, 0, 2.6, 0, 1.5, 0.7);
  await act(view, u, [DOWN, { at: 3, b: { at: [0, 0.12, 0], headTip: -0.5 }, ease: 'out' }, { at: 5, b: { at: [0, -0.04, 0], headTip: 0.15 } }, { at: 8, rest: true }]);
};
const slipsBack: Move = async (a) => {
  const dirt = () => dustAt(a, 0.3);
  void a.view.tween(1100, (t) => a.u.shadow.scale.setScalar(Math.max(0.001, 1 - t)));
  await act(a.view, a.u, [{ at: 2, b: { headTip: 0.25, at: [0, 0.05, 0] } }, { at: 12, b: { at: [0, -1.75, 0], headTip: -0.3 }, ease: 'in' }], { keep: true, on: { 4: dirt, 8: dirt, 11: dirt } });
};
/** Whether something this long can lie down that way. */
const clear = (view: View, u: UnitView, way: number) => [0.55, 1.05, 1.45].every((far) => view.roomFor(u.body.position.x + Math.cos(way) * far, u.body.position.z + Math.sin(way) * far, 0.22, u));
/** Through the middle. The upper half jumps, and then all of it lies down beside its hole. */
const cutThrough: Move = async (a) => {
  const { view, u } = a;
  wince(a, 1.2);
  goesLimp(a, 500);
  const yaw = -u.body.rotation.y;
  // It leans over sideways, so that the hook of it lies flat.
  const ways = [[0, 1], [0, -1], [Math.PI / 2, 1], [Math.PI / 2, -1], [0.8, 1], [0.8, -1], [-0.8, 1], [-0.8, -1]] as const;
  const way = ways.find(([turn, s]) => clear(view, u, yaw + turn + (s * Math.PI) / 2));
  const jumps: Key[] = [{ at: 0, b: { headTip: -0.25, tip: -0.05 } }, { at: 2, b: { head: [0.03, 0.2, 0], headTip: 0.2 }, ease: 'out' }];
  if (!way) {
    await act(view, u, [...jumps, { at: 4, b: { head: [0, 0, 0], headTip: 0.4 } }, { at: 10, b: { at: [0, -1.75, 0] }, ease: 'in' }], { keep: true, on: { 4: () => dustAt(a, 0.4) } });
    return;
  }
  const [turn, s] = way;
  await act(view, u, [...jumps,
    { at: 7, b: { turn, roll: s * 1.4, at: [0, 0.1, 0], tip: 0, headTip: 0, head: [0, 0.16, 0] }, ease: 'in' },
    { at: 8, b: { roll: s * 1.34, headTip: 0.05 } }, { at: 9, b: { roll: s * 1.45, headTip: 0.08 } }, { at: 13 },
  ], { keep: true, on: { 7: () => { thud(a, 0.6, 0.5); } } });
};

export const mother = { callsThemUp, sweepsRound, spitsSeed, flungOpen, pulledShut, swells, flinches, reels, wilts, slamsDown, whirls, breaksOut, slipsBack, cutThrough };
