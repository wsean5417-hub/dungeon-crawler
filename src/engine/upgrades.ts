import { GRENADE, GUNS, MED_CELL, MELEE, NOTICE, PLAYER, READY, SHOVE } from './balance';
import type { GunKind, MeleeKind, Player, Recruit } from './types';

/** What a player can do, once their upgrades are counted in. Worked out when a room is set up, and never changed after that. */
export interface Stats {
  hp: number;
  move: number;
  /** Damage of each weapon, whichever one they hold. */
  damage: Record<MeleeKind | GunKind | 'grenade', number>;
  /** Damage of the shot for being ready to fire, with each gun. */
  ready: Record<GunKind, number>;
  /** How many of those shots they get a turn. */
  readyShots: number;
  /** Added to any gun's. */
  range: number;
  clip: number;
  /** Extra grenades in every room. */
  grenades: number;
  shove: number;
  /** How many tiles a shove sends someone. */
  throws: number;
  notice: number;
  medCell: number;
  /** How far away med cells can be picked up from. */
  magnet: number;
  /** Damage armour takes off. */
  armour: Armour;
  /** 1 stops the first close attack while defending, 2 strikes back as well. */
  parry: number;
  vault: boolean;
  /** Neither fire, acid nor ice on the floor bothers them. */
  boots: boolean;
  /** Finishing an enemy puts a shot back in the gun. */
  reload: boolean;
  secondWind: boolean;
  salvage: boolean;
  padding: boolean;
  flash: boolean;
  napalm: boolean;
  pierce: boolean;
  lunge: boolean;
  rest: boolean;
  dodge: boolean;
}

export interface Armour {
  /** Off every hit. */
  flat: number;
  /** Off the first hit of each round. */
  first: number;
  /** Damage soaked up in each room before health goes. */
  plates: number;
}

export interface Upgrade {
  name: string;
  /** One line, for what each level does. */
  about: string;
  max: number;
  /** What the player has to carry for it to do anything. */
  needs?: MeleeKind[] | GunKind[] | 'grenades';
  apply: (stats: Stats, level: number) => void;
}

/** How far one grenade upgrade, or being ready for one more, goes. Everything else about upgrades is in the list below. */
const list = {
  sword: { name: 'Sharper sword', about: '+2 sword damage', max: 3, needs: ['sword'], apply: (s, n) => (s.damage.sword += 2 * n) },
  dagger: { name: 'Sharper dagger', about: '+1 dagger damage', max: 3, needs: ['dagger'], apply: (s, n) => (s.damage.dagger += n) },
  axe: { name: 'Heavier axe', about: '+2 axe damage', max: 3, needs: ['axe'], apply: (s, n) => (s.damage.axe += 2 * n) },
  handgun: { name: 'Better bullets', about: '+1 handgun damage, and +2 when ready to fire', max: 3, needs: ['handgun'], apply: (s, n) => ((s.damage.handgun += n), (s.ready.handgun += 2 * n)) },
  shotgun: { name: 'Bigger shells', about: '+2 shotgun damage', max: 3, needs: ['shotgun'], apply: (s, n) => ((s.damage.shotgun += 2 * n), (s.ready.shotgun += 2 * n)) },
  grenade: { name: 'Bigger bang', about: '+3 grenade damage', max: 3, needs: 'grenades', apply: (s, n) => (s.damage.grenade += 3 * n) },
  health: { name: 'Tougher', about: '+4 health', max: 3, apply: (s, n) => (s.hp += 4 * n) },
  armour: { name: 'Armour', about: 'Every hit does 1 less damage', max: 2, apply: (s, n) => (s.armour.flat += n) },
  move: { name: 'Light feet', about: 'Move 1 tile further', max: 2, apply: (s, n) => (s.move += n) },
  range: { name: 'Long barrel', about: 'Your gun reaches 1 tile further', max: 2, apply: (s, n) => (s.range += n) },
  clip: { name: 'Bigger clip', about: '+1 shot before reloading', max: 2, apply: (s, n) => (s.clip += n) },
  parry: { name: 'Parry', about: 'While you defend, the first close attack does nothing and stuns the attacker. At level 2 you also strike back', max: 2, apply: (s, n) => (s.parry = n) },
  vault: { name: 'Vault', about: 'Climb over low crates. Each one takes 2 steps', max: 1, apply: (s) => (s.vault = true) },
  boots: { name: 'Good boots', about: 'Fire and acid on the floor do not hurt you, and ice does not slow you', max: 1, apply: (s) => (s.boots = true) },
  shove: { name: 'Strong arm', about: 'Shoves send enemies 1 tile further and hurt 2 more', max: 2, apply: (s, n) => ((s.throws += n), (s.shove += 2 * n)) },
  double: { name: 'Double tap', about: 'Being ready to fire gives you two shots a turn instead of one', max: 1, apply: (s) => (s.readyShots = 2) },
  reload: { name: 'Quick hands', about: 'Finishing an enemy puts a shot back in your gun', max: 1, apply: (s) => (s.reload = true) },
  secondwind: { name: 'Second wind', about: 'Once a room, a hit that would put you down leaves you on 1 health', max: 1, apply: (s) => (s.secondWind = true) },
  quiet: { name: 'Soft shoes', about: 'Enemies notice you from 1 tile less, and hits on those who have not do double', max: 2, apply: (s, n) => (s.notice -= n) },
  salvage: { name: 'Scavenger', about: 'Every enemy leaves a med cell, not just some', max: 1, apply: (s) => (s.salvage = true) },
  cells: { name: 'Good medicine', about: 'Med cells heal 2 more', max: 2, apply: (s, n) => (s.medCell += 2 * n) },
  magnet: { name: 'Med magnet', about: 'Med cells come to you from 2 tiles away', max: 1, apply: (s) => (s.magnet = 2) },
  padding: { name: 'Blast padding', about: 'Barrels and grenades do half damage to you', max: 1, apply: (s) => (s.padding = true) },
  pouch: { name: 'Grenade pouch', about: '1 more grenade in every room', max: 2, apply: (s, n) => (s.grenades += n) },
  flash: { name: 'Flash grenades', about: 'Your grenades also stun whoever they hurt', max: 1, needs: 'grenades', apply: (s) => (s.flash = true) },
  napalm: { name: 'Fire grenades', about: 'Your grenades leave fire where they land', max: 1, needs: 'grenades', apply: (s) => (s.napalm = true) },
  pierce: { name: 'Piercing rounds', about: 'Low crates do not protect enemies from your gun', max: 1, apply: (s) => (s.pierce = true) },
  lunge: { name: 'Lunge', about: 'Your sword or dagger reaches 2 tiles in a straight line', max: 1, needs: ['sword', 'dagger'], apply: (s) => (s.lunge = true) },
  rest: { name: 'Good sleeper', about: 'Heal half of your missing health between rooms instead of a third', max: 1, apply: (s) => (s.rest = true) },
  dodge: { name: 'Moving target', about: 'End your turn 4 or more tiles from where it started, and shots do half damage', max: 1, apply: (s) => (s.dodge = true) },
} satisfies Record<string, Upgrade>;

export type UpgradeId = keyof typeof list;
export type Levels = Partial<Record<UpgradeId, number>>;
export const UPGRADES: Record<UpgradeId, Upgrade> = list;
export const UPGRADE_IDS = Object.keys(list) as UpgradeId[];

/** Why a set of upgrades is not valid, or null if it is. It may come from someone else's browser, so nothing about it is trusted. */
export function wrongUpgrades(levels: unknown): string | null {
  if (typeof levels !== 'object' || levels === null || Array.isArray(levels)) return 'Not a set of upgrades';
  for (const [id, level] of Object.entries(levels)) {
    if (!Object.hasOwn(UPGRADES, id)) return 'Unknown upgrade';
    if (!Number.isInteger(level) || level < 0 || level > UPGRADES[id as UpgradeId].max) return `Not a level of ${UPGRADES[id as UpgradeId].name}`;
  }
  return null;
}

/** Whether an upgrade would do anything for this player. */
export function suits(id: UpgradeId, { melee = 'sword', gun = 'handgun', grenades = 0, upgrades = {} }: Omit<Recruit, 'id' | 'name'>): boolean {
  const { needs } = UPGRADES[id];
  if (needs === 'grenades') return grenades + (upgrades.pouch ?? 0) > 0;
  return !needs || (needs as string[]).some((w) => w === melee || w === gun);
}

export function statsFor(levels: Levels = {}): Stats {
  const wrong = wrongUpgrades(levels);
  if (wrong) throw new Error(wrong);
  const stats: Stats = {
    hp: PLAYER.hp,
    move: PLAYER.move,
    damage: { sword: MELEE.sword.damage, dagger: MELEE.dagger.damage, axe: MELEE.axe.damage, handgun: GUNS.handgun.damage, shotgun: GUNS.shotgun.damage, grenade: GRENADE.damage },
    ready: { handgun: READY.damage, shotgun: READY.damage },
    readyShots: 1,
    range: 0,
    clip: 0,
    grenades: 0,
    shove: SHOVE.damage,
    throws: 1,
    notice: NOTICE,
    medCell: MED_CELL,
    magnet: 0,
    armour: { flat: 0, first: 0, plates: 0 },
    parry: 0,
    vault: false,
    boots: false,
    reload: false,
    secondWind: false,
    salvage: false,
    padding: false,
    flash: false,
    napalm: false,
    pierce: false,
    lunge: false,
    rest: false,
    dodge: false,
  };
  for (const id of UPGRADE_IDS) if (levels[id]) UPGRADES[id].apply(stats, levels[id]);
  return stats;
}

/** The gun a player holds, upgrades included. */
export const gunOf = ({ gun, stats }: Player) => ({ range: GUNS[gun].range + stats.range, clip: GUNS[gun].clip + stats.clip, damage: stats.damage[gun], ready: stats.ready[gun] });

/** Quick hands: a shot goes back in the gun for every enemy this player finishes. */
export function topUp(player: Player): void {
  if (player.stats.reload && player.ammo < gunOf(player).clip) player.ammo++;
}
