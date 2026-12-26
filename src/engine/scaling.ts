import { ENEMY } from './balance';
import type { EnemyKind } from './types';

/** How much tougher enemies are than in the first world. */
export interface Scale {
  hp: Record<EnemyKind, number>;
  /** Added to the damage of every enemy attack. */
  might: number;
}

/** How enemies grow from world to world, which count from 1. The first is the game as it always was. */
export function scaleFor(level: number): Scale {
  if (!Number.isInteger(level) || level < 1) throw new Error('Worlds count from 1');
  const more = level - 1;
  const hp = Object.fromEntries(Object.entries(ENEMY).map(([kind, e]) => [kind, Math.round(e.hp * (1 + more / 4))])) as Record<EnemyKind, number>;
  return { hp, might: more };
}
