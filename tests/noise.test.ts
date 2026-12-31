import { beforeAll, expect, test } from 'vitest';
import { SCENES, type Scene } from '../animations/scenes';
import type { GameEvent } from '../src/engine/types';
import { ENTRIES, picked } from '../src/render/moves/catalog';
import { rig } from '../src/render/rig';
import type { Moves } from '../src/render/moves/types';
import { Score } from '../src/ui/cues';
import { SOUNDS } from '../src/ui/soundlist';
import { FRAME, type Heard, played } from './played';

const times = (list: Heard[], what: string) => list.filter((h) => h.what === what).map((h) => h.at);
const near = (a: number[], b: number[]) => { expect(a).toHaveLength(b.length); a.forEach((t, i) => expect(Math.abs(t - b[i]!)).toBeLessThan(FRAME / 2)); };
const old: Moves = {};
const MOVES = picked();

beforeAll(() => { rig.on = true; });

test('each egg is heard as it comes out', async () => {
  const { noises, shown } = await played(SCENES['queen-eggs']!(), MOVES);
  expect(times(noises, 'egg')).toHaveLength(3);
  near(times(noises, 'egg'), times(shown, 'spray ichor').slice(0, 3));
  const gaps = times(noises, 'egg').map((t, i, all) => t - (all[i - 1] ?? 0));
  expect(Math.min(...gaps.slice(1))).toBeGreaterThan(FRAME * 2);
});
test('each shell whistles first, for as long as the whistle is, and is heard as it lands', async () => {
  const { noises, shown } = await played(SCENES['commander-barrage']!(), MOVES);
  expect(times(noises, 'shell')).toHaveLength(6);
  expect(times(noises, 'shell')).toEqual(times(shown, 'shell'));
  const lead = times(noises, 'shell').map((t, i) => t - times(noises, 'whistle')[i]!);
  expect(times(noises, 'whistle')).toHaveLength(6);
  for (const ms of lead) expect(Math.abs(ms - 340)).toBeLessThan(FRAME / 2);
  const before = await played(SCENES['commander-barrage']!(), old);
  expect(times(before.noises, 'shell')).toEqual(times(before.shown, 'shell'));
});
test("the Warden's shield rings at every wall it meets", async () => {
  const scene = SCENES['warden-shield']!();
  const strike = scene.events.find((e) => e.type === 'strike') as GameEvent & { type: 'strike' };
  for (const bounces of [[{ x: 1, y: 4 }], [{ x: 1, y: 4 }, { x: 4, y: 1 }, { x: 7, y: 2 }]]) {
    strike.bounces = bounces;
    const { noises, shown } = await played(scene, MOVES);
    expect(times(noises, 'ricochet')).toHaveLength(bounces.length);
    expect(times(noises, 'ricochet')).toEqual(times(shown, 'clang'));
  }
});
test('it comes down on its edge when he dies, and then flat', async () => {
  const scene = SCENES['die-armour']!();
  const warden = SCENES['warden-thrust']!().state.enemies[0]!;
  const was = scene.state.enemies[0]!;
  scene.state.enemies = [{ ...warden, id: was.id, x: was.x, y: was.y, armed: true }];
  const { noises, shown } = await played(scene, MOVES);
  expect(noises.map((n) => n.what)).toEqual(['edge', 'flat']);
  const [edge, flat] = noises.map((n) => n.at);
  // Two clangs, 420 ms apart: the time it takes to tip over.
  expect(Math.abs(flat! - edge! - 420)).toBeLessThan(FRAME / 2);
  const sparks = times(shown, 'spray spark');
  expect(sparks).toContain(edge!);
  expect(sparks).toContain(flat!);
});
test('a grenade is heard as it reaches the floor, whatever that is made of', async () => {
  const scene = SCENES.grenade!();
  const { noises, shown } = await played(scene, MOVES);
  expect(times(noises, 'grenade')).toHaveLength(1);
  expect(times(shown, 'grenades')).toContain(times(noises, 'grenade')[0]);
  const on = (world: string) => new Score({ ...scene, look: { ...scene.look, world } as Scene['look'] }).noise('grenade');
  expect(['station', 'mine', 'pirate', 'jungle'].map((w) => on(w)[0])).toEqual(['frag-bounce', 'frag-bounce-stone', 'frag-bounce-wood', 'frag-bounce-earth']);
});
test('a Twin that was thrown is heard once, as it comes down', async () => {
  for (const moves of [MOVES, old]) {
    const { noises, shown } = await played(SCENES['twin-throw']!(), moves);
    const [at] = times(noises, 'twin');
    expect(at).toBeGreaterThan(0);
    // The one who threw it slams nothing here, so there is one landing.
    expect(times(noises, 'twin')).toHaveLength(1);
    if (moves === MOVES) expect(times(shown, 'shake 1.40')).toContain(at);
  }
});
test('a cannonball and a yeti are heard as they come down, and the fuse the turn before', async () => {
  for (const moves of [MOVES, old]) for (const [id, what] of [['cannoneer', 'ball'], ['yeti', 'leap']] as const) {
    const { noises, shown } = await played(SCENES[id]!(), moves);
    expect(times(noises, what)).toHaveLength(1);
    // The ground shakes at that very moment.
    expect(shown.filter((s) => s.what.startsWith('shake') && Math.abs(s.at - times(noises, what)[0]!) < FRAME / 2)).not.toHaveLength(0);
  }
  const scene = SCENES.cannoneer!();
  const score = new Score(scene);
  expect(scene.events.filter((e) => e.type === 'windup' || e.type === 'strike').flatMap((e) => score.begins(e))).toEqual(['cannoneer-fuse', 'cannoneer-attack']);
});
test('shots that hit nobody are heard in the floor', async () => {
  const { noises, shown } = await played(SCENES['trooper-hip']!(), MOVES);
  expect(times(noises, 'stray').length).toBeGreaterThan(0);
  for (const at of times(noises, 'stray')) expect(times(shown, 'spray spark')).toContain(at);
});
test('whatever can come is fetched beforehand', () => {
  const all: [string, string[]][] = [
    ['queen-eggs', ['queen-egg']], ['commander-barrage', ['commander-whistle', 'commander-barrage']], ['warden-shield', ['warden-throw', 'warden-bounce']], ['twin-throw', ['twins-land']], ['grenade', ['frag-bounce']], ['cannoneer', ['cannoneer-fuse', 'cannoneer-attack', 'cannoneer-land']], ['yeti', ['yeti-ready', 'yeti-attack', 'yeti-land']],
  ];
  for (const [id, ids] of all) {
    const score = new Score(SCENES[id]!()).all();
    for (const s of ids) { expect(score).toContain(s); expect(s in SOUNDS).toBe(true); }
  }
});
test('every animation on the list has a scene to show it in', () => {
  expect(ENTRIES.map((e) => e.id).filter((id) => !SCENES[id])).toEqual([]);
});
