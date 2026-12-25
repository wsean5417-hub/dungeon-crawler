import type { EnemyKind } from './types';

/** Every tuning number in one place. */
export const GRID_W = 10;
export const GRID_H = 8;
export const MAX_PLAYERS = 4;

/**
 * Reach and gun damage belong to the weapon, so whoever holds it, player or enemy, gets the same.
 * Melee weapons reach the 8 squares around whoever holds them.
 */
export const WEAPONS = {
  sword: { melee: true },
  gun: { melee: false, range: 6, clip: 3, damage: 4 },
  claws: { melee: true },
  fists: { melee: true },
} as const;

export const PLAYER = {
  hp: 20,
  ap: 2,
  move: 4,
  swordDamage: 6,
} as const;

/** Every enemy is slower than the player, so keeping your distance and picking your ground pays off. */
export const ENEMY: Record<EnemyKind, { hp: number; move: number; damage: number; weapon: keyof typeof WEAPONS }> = {
  crawler: { hp: 8, move: 3, damage: 4, weapon: 'claws' },
  trooper: { hp: 12, move: 2, damage: WEAPONS.gun.damage, weapon: 'gun' },
  brute: { hp: 24, move: 2, damage: 7, weapon: 'fists' },
};

/** Damage of a shot fired when ready. More than a normal shot, as the reward for guessing right: it kills a healthy crawler. */
export const READY = { damage: 8 };

/** Health a med cell restores. */
export const MED_CELL = 3;

/** How far a brute can charge in a straight line. */
export const CHARGE = 5;

/** Enemy count multiplier, indexed by number of players minus one. */
export const ENEMY_COUNT = [1, 1.5, 2, 2.5] as const;
