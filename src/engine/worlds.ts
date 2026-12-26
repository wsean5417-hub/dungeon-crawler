import { ENEMY } from './balance';
import type { BossKind, EnemyKind, WorldId } from './types';

export type { BossKind, WorldId } from './types';

/** Each world and who lives there. The last of each list is the heavy one. */
export const WORLDS: Record<WorldId, { name: string; kinds: EnemyKind[] }> = {
  station: { name: 'Space station', kinds: ['crawler', 'trooper', 'spitter', 'brute'] },
  pirate: { name: 'Pirate ship', kinds: ['crab', 'pirate', 'cannoneer'] },
  mine: { name: 'Frozen mine', kinds: ['burrower', 'miner', 'yeti'] },
  castle: { name: 'Haunted castle', kinds: ['ghost', 'knight', 'armour'] },
  jungle: { name: 'Jungle temple', kinds: ['beetle', 'wasp', 'snapper'] },
  volcano: { name: 'Volcano forge', kinds: ['cinder', 'stoker', 'hammerer'] },
  neon: { name: 'Neon rooftops', kinds: ['thug', 'drone', 'bouncer'] },
};
export const WORLD_IDS = Object.keys(WORLDS) as WorldId[];

/** `count` is how many of it make up the fight. */
export const BOSSES: { kind: BossKind; name: string; count: number }[] = [
  { kind: 'queen', name: 'Hive Queen', count: 1 },
  { kind: 'commander', name: 'Commander', count: 1 },
  { kind: 'warden', name: 'Warden', count: 1 },
  { kind: 'twin', name: 'The Twins', count: 2 },
  { kind: 'foreman', name: 'The Foreman', count: 1 },
];

export const isHeavy = (kind: EnemyKind) => ENEMY[kind].heavy === true;
export const isBoss = (kind: EnemyKind): kind is BossKind => ENEMY[kind].boss === true;
