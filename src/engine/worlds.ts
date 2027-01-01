import { ENEMY } from './balance';
import type { BossKind, EnemyKind, WorldId } from './types';

export type { BossKind, WorldId } from './types';

/** Each world and who lives there. The last of each list is the heavy one. `extra` more in every room make up for a world whose enemies are easier to handle. */
export const WORLDS: Record<WorldId, { name: string; kinds: EnemyKind[]; extra?: number }> = {
  station: { name: 'Space Station', kinds: ['crawler', 'trooper', 'spitter', 'brute'] },
  pirate: { name: 'Pirate Ship', kinds: ['crab', 'pirate', 'cannoneer'] },
  mine: { name: 'Frozen Mine', kinds: ['burrower', 'miner', 'yeti'], extra: 1 },
  castle: { name: 'Haunted Castle', kinds: ['ghost', 'knight', 'armour'], extra: 1 },
  jungle: { name: 'Jungle Temple', kinds: ['beetle', 'wasp', 'snapper'], extra: 1 },
  volcano: { name: 'Volcano Forge', kinds: ['cinder', 'stoker', 'hammerer'], extra: 2 },
  neon: { name: 'Neon Rooftops', kinds: ['thug', 'drone', 'bouncer'] },
  tomb: { name: 'Desert Tomb', kinds: ['scarabs', 'mummy', 'statue'] },
};
export const WORLD_IDS = Object.keys(WORLDS) as WorldId[];

/** `count` is how many of it make up the fight, and `home` the one world where it is the boss. */
export const BOSSES: { kind: BossKind; name: string; count: number; home: WorldId }[] = [
  { kind: 'queen', name: 'Hive Queen', count: 1, home: 'station' },
  { kind: 'commander', name: 'Commander', count: 1, home: 'mine' },
  { kind: 'warden', name: 'Warden', count: 1, home: 'tomb' },
  { kind: 'twin', name: 'The Twins', count: 2, home: 'castle' },
  { kind: 'foreman', name: 'The Foreman', count: 1, home: 'volcano' },
  { kind: 'captain', name: 'The Captain', count: 1, home: 'pirate' },
  { kind: 'headliner', name: 'The Headliner', count: 1, home: 'neon' },
  { kind: 'root', name: 'Old Mother Root', count: 1, home: 'jungle' },
];

/** Its name, and how many of it there are. Not everyone is on the list. */
export const bossInfo = (kind: BossKind): { name: string; count: number } => BOSSES.find((b) => b.kind === kind) ?? { name: 'Caret', count: 1 };
export const isHeavy = (kind: EnemyKind) => ENEMY[kind].heavy === true;
/** What stands in the room with a boss: how many, for that many players. */
export const PARTS: Partial<Record<EnemyKind, { kind: EnemyKind; count: (players: number) => number }>> = { headliner: { kind: 'speaker', count: (players) => players + 1 } };
export const isPart = (kind: EnemyKind) => ENEMY[kind].part === true;
export const isBoss = (kind: EnemyKind): kind is BossKind => ENEMY[kind].boss === true;

/** One line about each, for the testing area. */
export const ABOUT: Record<EnemyKind, string> = {
  crawler: 'Runs up and bites. Some come straight at you, others circle round.',
  trooper: 'Shoots from up to 6 tiles away. If you shoot him from behind cover he may come round it, and those shots deal half damage.',
  brute: 'Raises its fists, then smashes the red tiles a turn later. Also charges in a straight line.',
  spitter: 'Spits over cover, and leaves acid, which damages anyone who steps or stays in it. Backs away when you get close, and leaves acid where it dies.',
  crab: 'Scuttles sideways in straight lines, and spends a turn turning round. Its shell absorbs most damage: shove it onto its back.',
  pirate: 'Fires one pistol shot, then attacks in melee with a cutlass. Defend against the blade and he is stunned.',
  cannoneer: 'Lobs a cannonball over everything. It explodes on the red tiles a turn later, damages anyone there and breaks crates. Harmless in melee.',
  burrower: 'Digs in where only grenades reach it, then bursts out where the ground cracks. Step away, then hit it. A fire barrel forces it up early, and it throws off anyone standing on it.',
  miner: 'One throws his only pickaxe and has to fetch it, so stand on it. The other lights dynamite, and drops it if he falls or is shoved.',
  yeti: 'Leaps onto the red tiles and leaves ice that stays. Everyone who walks on ice is slowed to half. Up close it knocks you across the ice.',
  ghost: 'Drifts in and out of coffins, and it takes no damage while it hides in one. It has to come out to attack, and a fire barrel exploding beside it drives it out.',
  knight: 'His shield blocks all damage from the front, and he faces the way he last walked. Get behind him, where he cannot strike, or shove the shield aside. Keep away for long and he runs with it down.',
  armour: 'Stands still until someone comes near or damages it, then swings a huge axe. Dozes off again if you stay away.',
  beetle: 'Curls up, then rolls along the red diagonal, bouncing off crates and walls. If it bounces and hits nobody, it is stunned. Weak to fire.',
  wasp: 'Flies in, stings in melee and flies off again. Aim where it will come in, or run after it. Weak to fire.',
  snapper: 'Sits still unless it is left alone for long, but reels you in from 6 tiles away, if it can see you, and bites a turn later. Any damage makes it let go. Weak to fire.',
  cinder: 'Leaves fire when it dies. One kind explodes beside you, so shove it back to its friends. The other trails fire. Weak to water.',
  stoker: 'Breathes in, then fills the red cone with fire. Get beside him, or shove him so it goes elsewhere. Weak to water.',
  hammerer: 'Pounds the ground around it, then sends out a wave. Step out for the first and in for the second. Weak to water.',
  thug: 'Brave with a friend close by, a coward on his own. Split them up.',
  drone: 'Marks you, and marked players take more damage from every attack. Shoot it down or get out of its sight.',
  bouncer: 'Throws you straight across the room. Mind what is behind you.',
  mummy: 'Falls to pieces, and gets up again two turns later unless you damage the remains. Fire and explosions finish it for good. One kind pulls you in with its bandages. Weak to ice.',
  scarabs: 'A swarm that runs over low crates and bites everyone beside it. The fewer are left, the less damage it deals. Weak to ice.',
  statue: 'Comes one tile closer for every two you walk. Walk less than that for two turns and it comes anyway. One kind breaks through crates. Weak to ice.',
  queen: 'Dives at you, spits from afar, and lays eggs. Stand on an egg to squash it before it hatches.',
  commander: 'Calls in troops and guns, and shouts orders to whoever is left.',
  warden: 'His shield blocks all damage from the front, and turns slowly. Get round him or shove it aside. An attack that hits nobody leaves him open for a turn.',
  twin: 'One throws the other at you if they stand close together, so keep them apart. They run if you are far away, but cannot punch on the turn they do.',
  foreman: 'Throws barrels with burning fuses. Set them off early, while he stands beside them. Any still burning explode when he dies.',
  captain: 'Fires his anchor along the red line and hauls in whoever it catches. If it catches a crate instead, he is stunned until he tears loose. His ship fires along whole rows, as far as the first crate.',
  headliner: 'Lights up the dance floor in patterns. The tiles that stay dark are the next to light up. While a speaker stack stands, attacks deal half damage to him.',
  root: 'Never moves. Vines burst out of the red tiles and lash out from there. Attacks deal half damage to her until you have cut enough of them to open her heart. Weak to fire.',
  vine: 'One of Mother Root’s. Hits the red tiles a turn later, and goes back into the ground if nobody is near. Weak to fire.',
  speaker: 'Protects the Headliner for as long as it stands. It does nothing else, so smash it.',
  caret: 'Would rather help you than fight you.',
};
