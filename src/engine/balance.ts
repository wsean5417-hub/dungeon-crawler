import type { EnemyKind } from './types';

/** Every tuning number in one place. */
export const GRID_W = 10;
export const GRID_H = 8;
export const MAX_PLAYERS = 4;

export const PLAYER = {
  hp: 20,
  ap: 2,
  move: 4,
  swordDamage: 6,
  gunDamage: 4,
  gunRange: 6,
  clip: 3,
} as const;

export const ENEMY: Record<EnemyKind, { hp: number; move: number; damage: number; range: number }> = {
  crawler: { hp: 8, move: 4, damage: 3, range: 1 },
  trooper: { hp: 10, move: 3, damage: 3, range: 6 },
  brute: { hp: 18, move: 2, damage: 7, range: 1 },
};

/** Enemy count multiplier, indexed by number of players minus one. */
export const ENEMY_COUNT = [1, 1.5, 2, 2.5] as const;
