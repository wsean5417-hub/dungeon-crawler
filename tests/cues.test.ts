import { expect, test } from 'vitest';
import { SCENES, type Scene } from '../animations/scenes';
import type { EnemyKind, GameEvent, Hit, WorldId } from '../src/engine/types';
import { WORLDS } from '../src/engine/worlds';
import { FOE_KINDS } from '../src/render/foes';
import { BARRELS, BREAKS, CRATES, HITS, MADE_OF, NAMED, Score, soundsOf, THEMES, vary, voiced, WALLS, WORLD_SOUNDS } from '../src/ui/cues';
import { SOUNDS } from '../src/ui/soundlist';

test('every sound that is asked for by name is there, with its versions', () => {
  expect(NAMED.filter((id) => !(id in SOUNDS))).toEqual([]);
  for (const id of ['trooper-step', 'dagger-swing', 'dagger-hit', 'dagger-finish', 'axe-swing', 'axe-hit', 'axe-finish', 'frag-throw', 'frag-blast', 'shotgun-fire', 'shotgun-impact', 'shotgun-reload', 'acid-land', 'warden-shield']) expect(SOUNDS[id]?.versions.length, id).toBeGreaterThan(0);
  const files = Object.values(SOUNDS).flatMap((s) => s.versions.map(([, file]) => file));
  expect(new Set(files).size).toBe(files.length);
});
test('enemies keep their own sounds apart from those of the worlds', () => {
  expect(soundsOf('pirate')).toContain('pirate-shot');
  expect(soundsOf('pirate')).not.toContain('pirate-floor');
  expect(soundsOf('mine')).not.toContain('miner-hurt');
  expect(WORLD_SOUNDS).toContain('mine-air');
  expect(THEMES).toHaveLength(8);
  expect(voiced('twin') && voiced('warden') && voiced('wasp')).toBe(true);
});
test('on metal you walk in the same boots as a trooper', () => {
  const scene = SCENES['trooper-walk']!();
  const steps = (id: string, world: string) => new Score({ ...scene, look: { ...scene.look, world } as typeof scene.look }).begins({ type: 'move', id, path: [] });
  const you = scene.state.players[0]!.id;
  const trooper = scene.state.enemies[0]!.id;
  expect(steps(you, 'station')).toEqual(['trooper-step']);
  expect(steps(trooper, 'station')).toEqual(['trooper-step']);
  expect(steps(you, 'mine')).toEqual(['mine-floor']);
  expect(steps(you, 'tomb')).toEqual(['tomb-floor']);
});

test('everybody is made of something, and it has a sound', () => {
  expect(FOE_KINDS.filter((kind) => !(kind in MADE_OF))).toEqual([]);
  for (const stuff of Object.values(MADE_OF)) expect(`on-${stuff}` in SOUNDS).toBe(true);
  for (const world of Object.keys(WORLDS) as WorldId[]) {
    expect(`on-${CRATES[world]}` in SOUNDS && `on-${WALLS[world]}` in SOUNDS && BARRELS[world] in SOUNDS).toBe(true);
  }
  for (const id of HITS) expect(SOUNDS[id]!.versions.length).toBeGreaterThanOrEqual(3);
  // Every one of them is used for something.
  const used = new Set([...Object.values(MADE_OF), ...Object.values(CRATES), ...Object.values(WALLS), 'suit', 'plates', 'parry', 'finish'].map((s) => `on-${s}`).concat(Object.values(BARRELS), 'bullet-hit', 'blade-dry'));
  expect(HITS.filter((id) => !used.has(id))).toEqual([]);
});
test('a crate breaks with the same sound whatever breaks it, and is only knocked on when it is hit', () => {
  expect(BREAKS.filter((id) => !(id in SOUNDS))).toEqual([]);
  expect(new Score(SCENES['statue-smash']!()).all()).toEqual(['statue-smash', 'break-stone']);
  const scene = SCENES['captain-anchor']!();
  expect(scene.events.some((e) => 'broken' in e && e.broken)).toBe(true);
  expect(new Score(scene).all()).toEqual(expect.arrayContaining(['captain-yank', 'break-wood']));
  expect(new Score({ ...scene, look: { ...scene.look, world: 'station' } } as Scene).noise('crate')).toEqual(['break-steel']);
});
/** Somebody of this kind is hit like that. */
const hitting = (kind: EnemyKind, how: 'sword' | 'gun', more: Partial<Hit> = {}, melee: 'sword' | 'dagger' | 'axe' = 'sword') => {
  const scene = SCENES.sword!();
  scene.state.enemies[0]!.kind = kind;
  scene.state.players[0]!.melee = melee;
  const hit: Hit = { target: scene.state.enemies[0]!.id, damage: 4, hp: 5, cover: false, defended: false, ...more };
  scene.events = [{ type: 'attack', id: 'me', style: how, hit }];
  return new Score(scene as Scene).lands(hit);
};
test('a blow is heard twice over: the weapon, and what it lands on', () => {
  expect(hitting('crawler', 'sword')).toEqual(['sword-hit', 'on-shell', 'crawler-hurt']);
  expect(hitting('trooper', 'sword')).toEqual(['sword-hit-trooper', 'on-armour', 'trooper-hurt']);
  expect(hitting('trooper', 'gun')).toEqual(['bullet-hit', 'on-armour', 'trooper-hurt']);
  expect(hitting('trooper', 'gun', { cover: true })).toEqual(['gun-cover', 'on-steel', 'on-armour', 'trooper-hurt']);
  expect(hitting('pirate', 'sword', {}, 'axe')).toContain('axe-hit');
  expect(hitting('statue', 'sword', {}, 'dagger').slice(0, 2)).toEqual(['blade-dry', 'on-stone']);
  expect(hitting('ghost', 'sword')[0]).toBe('on-ghost');
  expect(hitting('warden', 'sword', { damage: 0 })).toEqual(['blade-dry', 'warden-shield', 'warden-hurt']);
  // The last blow is the same, with more weight.
  expect(hitting('crawler', 'sword', { hp: 0 })).toEqual(['sword-hit', 'on-shell', 'on-finish', 'crawler-death']);
  // Nobody is left without.
  for (const kind of Object.keys(MADE_OF) as EnemyKind[]) expect(hitting(kind, 'gun').some((id) => id.startsWith('on-'))).toBe(true);
});
test('your plates are heard for as long as there are any, and a parry is only a parry', () => {
  const scene = SCENES['hurt-you']!();
  const e = scene.events.find((o): o is GameEvent & { type: 'attack' } => o.type === 'attack')!;
  const you = scene.state.players[0]!;
  you.plates = 0;
  expect(new Score(scene).lands(e.hit)).toContain('on-suit');
  you.plates = 2;
  expect(new Score(scene).lands(e.hit)).toContain('on-plates');
  e.hit.parried = true;
  expect(new Score(scene).lands(e.hit)).toEqual(['on-parry']);
});
test('no two hits are quite the same, and voices stay as they are', () => {
  const [low, high] = [vary('on-shell', () => 0), vary('on-shell', () => 1)];
  expect(high.rate / low.rate).toBeCloseTo(2 ** (2 / 12));
  expect(low.gain).toBe(1);
  expect(high.gain).toBeCloseTo(0.794, 2);
  expect(vary('hurt', () => 0)).toEqual({ rate: 1, gain: 1 });
});
