import { expect, it } from 'vitest';
import { ENEMY } from '../src/engine/balance';
import { applyAction } from '../src/engine/fight';
import { threatened } from '../src/engine/ai';
import { makeTest, MOST } from '../src/engine/rooms';
import { dice } from '../src/engine/random';
import type { EnemyKind, Recruit } from '../src/engine/types';
import { fuzz } from './fuzz';

const KITS: Partial<Recruit>[] = [{ grenades: 2 }, { melee: 'dagger', gun: 'shotgun' }, { melee: 'axe', grenades: 2 }, { gun: 'shotgun' }];
const KINDS = (Object.keys(ENEMY) as EnemyKind[]).filter((k) => !ENEMY[k].boss);
const ROOMS = ['plain', 'quiet', 'store', 'medbay'] as const;
const team = (n: number, seed: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: '', ...KITS[(seed + i) % KITS.length] }));

it.each(KINDS)('random play never breaks anything: %s', (kind) => {
  for (let seed = 1; seed <= 40; seed++) {
    const s = makeTest(ROOMS[seed % 4]!, Array<EnemyKind>(1 + (seed % 5)).fill(kind), seed, team(1 + (seed % 4), seed));
    fuzz(s, seed, 60);
  }
});

it('random play never breaks anything: every mix', () => {
  for (let seed = 1; seed <= 250; seed++) {
    const roll = dice(seed);
    const s = makeTest(ROOMS[seed % 4]!, Array.from({ length: 1 + roll(MOST) }, () => KINDS[roll(KINDS.length)]!), seed, team(1 + (seed % 4), seed));
    const end = fuzz(s, seed, 60);
    for (const e of end.enemies) expect(threatened(end, e)).toHaveLength(120);
  }
});
void applyAction;
