import { expect, test } from 'vitest';
import { SCENES } from '../animations/scenes';
import { NAMED, Score, soundsOf, THEMES, voiced, WORLD_SOUNDS } from '../src/ui/cues';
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
  expect(THEMES).toHaveLength(4);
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
  expect(steps(you, 'tomb')).toEqual(['castle-floor']);
});
