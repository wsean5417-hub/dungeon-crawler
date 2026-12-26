import type { Enemy, EnemyKind } from './types';

/** What each kind starts out with, on top of what every enemy has. */
export function newcomer(kind: EnemyKind, nth: number): Partial<Enemy> {
  const facing = { x: -1, y: 0 };
  if (kind === 'crab') return { facing: nth % 2 ? facing : { x: 0, y: 1 } };
  if (kind === 'knight' || kind === 'stoker') return { facing };
  if (kind === 'warden') return { facing, armed: true };
  if (kind === 'armour') return { asleep: true };
  if (kind === 'pirate' || kind === 'miner') return { armed: true };
  return {};
}
