import { ENEMY } from './balance';
import type { BossKind, EnemyKind, WorldId } from './types';

export type { BossKind, WorldId } from './types';

/** Each world and who lives there. The last of each list is the heavy one. `extra` more in every room make up for a world whose enemies are easier to handle. */
export const WORLDS: Record<WorldId, { name: string; kinds: EnemyKind[]; extra?: number }> = {
  station: { name: 'Space station', kinds: ['crawler', 'trooper', 'spitter', 'brute'] },
  pirate: { name: 'Pirate ship', kinds: ['crab', 'pirate', 'cannoneer'] },
  mine: { name: 'Frozen mine', kinds: ['burrower', 'miner', 'yeti'], extra: 1 },
  castle: { name: 'Haunted castle', kinds: ['ghost', 'knight', 'armour'], extra: 1 },
  jungle: { name: 'Jungle temple', kinds: ['beetle', 'wasp', 'snapper'], extra: 1 },
  volcano: { name: 'Volcano forge', kinds: ['cinder', 'stoker', 'hammerer'], extra: 2 },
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

/** One line about each, for the testing area. */
export const ABOUT: Record<EnemyKind, string> = {
  crawler: 'Runs up and bites. Some come straight at you, others circle round.',
  trooper: 'Shoots from up to 6 tiles away. Stays put or moves, unless you hit him in the open from behind cover: then he may come round it, firing at half damage.',
  brute: 'Raises its fists, then smashes the red tiles a turn later. Also charges in a straight line.',
  spitter: 'Spits over cover, and leaves acid that hurts if you stay in it. Backs away when you get close.',
  crab: 'Scuttles sideways in straight lines, and spends a turn turning round. Its shell soaks up most of a hit: shove it onto its back.',
  pirate: 'One pistol shot, then he comes running with a cutlass. Defend against the blade and he loses his balance.',
  cannoneer: 'Lobs a cannonball over everything. It lands on the red tiles a turn later, whoever is there. Useless up close.',
  burrower: 'Digs in where only grenades reach it, then bursts out where the ground cracks. Step away, then hit it. A fire barrel forces it up early, and it throws off anyone standing on it.',
  miner: 'One throws his only pickaxe and has to fetch it, so stand on it. The other lights dynamite, and drops it if he falls or is shoved.',
  yeti: 'Leaps onto the red tiles and leaves ice that stays. Everyone who walks on ice is slowed to half. Up close it knocks you across the ice.',
  ghost: 'Drifts through anything, and nothing can hurt it while it hides in low cover, such as a coffin. It has to come out to touch you, and a fire barrel going off beside it drives it out.',
  knight: 'His shield stops everything from the front, and he faces the way he last walked. Get behind him, where he cannot strike, or shove the shield aside. Keep away for long and he runs with it down.',
  armour: 'Stands still until someone comes near or hurts it, then swings a huge axe. Dozes off again if you stay away.',
  beetle: 'Curls up, then rolls along the red diagonal, bouncing off crates and walls. A bounce that misses leaves it dizzy.',
  wasp: 'Darts in, stings and is gone again. Aim where it will come in, or run after it.',
  snapper: 'Sits still unless it is left alone for long, but reels you in from 6 tiles away, if it can see you, and bites a turn later. Any hit makes it let go.',
  cinder: 'Bursts into flames when it falls. One kind blows itself up beside you, so shove it back to its friends. The other trails fire.',
  stoker: 'Breathes in, then fills the red cone with fire. Get beside him, or shove him so it goes elsewhere.',
  hammerer: 'Pounds the ground around it, then sends out a wave. Step out for the first and in for the second.',
  thug: 'Brave with a friend close by, a coward on his own. Split them up.',
  drone: 'Marks you, and then everyone else hits harder. Shoot it down or get out of its sight.',
  bouncer: 'Throws you straight across the room. Mind what is behind you.',
  queen: 'Dives at you, spits acid, and lays eggs. Stand on an egg to squash it before it hatches.',
  commander: 'Calls in troops and guns, and shouts orders to whoever is left. Without troops he has to fight you himself.',
  warden: 'His shield stops everything from the front, and turns slowly. Get round him or shove it aside. Later he throws it: it bounces off walls and crates and comes back, but while he gets ready you can hit him from anywhere.',
  twin: 'One throws the other at you if they stand close together. When one falls, the other gets very angry.',
  foreman: 'Throws barrels with burning fuses. Set them off early, while he stands beside them. Any still burning go off when he falls.',
};
