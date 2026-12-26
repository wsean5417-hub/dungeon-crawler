import { expect, it } from 'vitest';
import { ENEMY } from '../src/engine/balance';
import { threatened } from '../src/engine/ai';
import { makeTest, MOST } from '../src/engine/rooms';
import { dice } from '../src/engine/random';
import type { EnemyKind, Recruit } from '../src/engine/types';
import { BOSSES, WORLD_IDS, WORLDS } from '../src/engine/worlds';
import { fuzz } from './fuzz';

const KITS: Partial<Recruit>[] = [{ grenades: 2 }, { melee: 'dagger', gun: 'shotgun' }, { melee: 'axe', grenades: 2 }, { gun: 'shotgun' }];
const KINDS = (Object.keys(ENEMY) as EnemyKind[]).filter((k) => !ENEMY[k].boss);
const ROOMS = ['plain', 'quiet', 'store', 'medbay'] as const;
const team = (n: number, seed: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: '', ...KITS[(seed + i) % KITS.length] }));

it.each(KINDS)('random play never breaks anything: %s', (kind) => {
  for (let seed = 1; seed <= 12; seed++) {
    const s = makeTest(ROOMS[seed % 4]!, Array<EnemyKind>(1 + (seed % 5)).fill(kind), seed, team(1 + (seed % 4), seed));
    fuzz(s, seed, 60);
  }
}, 30_000);

it('random play never breaks anything: every mix', () => {
  for (let seed = 1; seed <= 80; seed++) {
    const roll = dice(seed);
    const s = makeTest(ROOMS[seed % 4]!, Array.from({ length: 1 + roll(MOST) }, () => KINDS[roll(KINDS.length)]!), seed, team(1 + (seed % 4), seed));
    const end = fuzz(s, seed, 60);
    for (const e of end.enemies) expect(threatened(end, e)).toHaveLength(120);
  }
}, 30_000);


it.each(BOSSES)('random play never breaks anything: $kind', ({ kind }) => {
  for (let seed = 1; seed <= 42; seed++) {
    const world = WORLD_IDS[seed % 7]!;
    const escort = seed % 3 ? [] : [WORLDS[world].kinds[seed % 2]!];
    const s = makeTest(ROOMS[seed % 4]!, escort, seed, team(1 + (seed % 4), seed), { boss: kind, world, level: 1 + (seed % 3) });
    const end = fuzz(s, seed, 60);
    for (const e of end.enemies) expect(threatened(end, e)).toHaveLength(120);
  }
}, 30_000);
