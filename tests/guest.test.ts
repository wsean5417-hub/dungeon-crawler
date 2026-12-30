import { expect, it } from 'vitest';
import { applyAction } from '../src/engine/fight';
import { newProfile } from '../src/engine/profile';
import { parse } from '../src/ui/save';
import { LINES, ODDS } from '../src/engine/guest';
import { makeTest } from '../src/engine/rooms';
import { bossOf, enterRoom, nextRoom, startRun, type Run } from '../src/engine/run';
import { WORLD_IDS } from '../src/engine/worlds';

const me = { id: 'a', name: 'A' };
it('drops by about once in ten thousand, only in the extras, and spoils nobody’s turn', () => {
  const extra = { mode: 'rush' as const, round: 1, done: 0 };
  const seeds: number[] = [];
  for (let seed = 1; seed <= 300_000; seed++) if (bossOf({ seed, extra }) === 'claude') seeds.push(seed);
  expect(seeds.length).toBeGreaterThan((0.5 * 300_000) / ODDS);
  expect(seeds.length).toBeLessThan((1.7 * 300_000) / ODDS);
  for (const seed of seeds) for (const world of WORLD_IDS) expect(bossOf({ seed, world })).not.toBe('claude');
  expect(bossOf({ seed: 5, extra, bosses: ['queen', 'claude', 'root'] })).toBe(bossOf({ seed: 5, extra, bosses: ['queen', 'root'] }));
});
it.each(WORLD_IDS)('hurts nobody, and leaves after four turns: %s', (world) => {
  for (let seed = 1; seed <= 40; seed++) {
    let s = makeTest('plain', [], seed, me, { boss: 'claude', level: 9, world });
    expect(s.enemies.map((e) => [e.kind, e.maxHp])).toEqual([['claude', 1]]);
    const said: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = applyAction(s, 'a', { type: 'end' });
      if (!r.ok) throw new Error(JSON.stringify(r));
      s = r.state;
      for (const e of r.events) if (e.type === 'say') said.push(e.text);
    }
    expect(said).toEqual(LINES);
    expect(s.players[0]!.hp).toBe(s.players[0]!.maxHp);
    expect(s).toMatchObject({ status: 'exploring', enemies: [] });
    expect(s.pickups).toHaveLength(3);
  }
});
it('takes the place of one boss in a rush, which then goes on as usual', () => {
  const run: Run = { ...startRun(9194, [me], 8, 'station'), path: ['boss'], extra: { mode: 'rush', round: 1, done: 0 }, bosses: [], past: [], earned: 0 };
  const s = enterRoom(run);
  expect(s.enemies.map((e) => e.kind)).toEqual(['claude']);
  const on = nextRoom(run, { ...s, status: 'left', enemies: [], players: s.players.map((p) => ({ ...p, leaving: s.exits[0]!.id })) });
  expect(on).toMatchObject({ status: 'playing', room: 1, bosses: ['claude'], extra: { done: 1 } });
  expect(enterRoom(on).enemies[0]!.kind).not.toBe('claude');
  expect(parse(JSON.stringify({ build: 'a', profile: newProfile(), run: on, fight: null }), 'a')?.run).toEqual(on);
});
