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
  /** Hits on those who have not noticed them do double. */
  ambush: boolean;
  medCell: number;
  /** How far away med cells can be picked up from. */
  magnet: number;
  /** Damage their armour soaks up in every room before their health goes. */
  armour: number;
  parry: boolean;
  vault: boolean;
  /** Neither fire, acid nor ice on the floor bothers them, and blasts do half. */
  hazard: boolean;
  /** Finishing an enemy reloads the gun. */
  reload: boolean;
  secondWind: boolean;
  /** Rooms begin with nobody having noticed them. */
  sneak: boolean;
  salvage: boolean;
  flash: boolean;
  napalm: boolean;
  pierce: boolean;
  lunge: boolean;
  rest: boolean;
  dodge: boolean;
  /** Times they can ask what to do next in every puzzle room. */
  hints: number;
}

export interface Upgrade {
  name: string;
  /** One line, for what each level does. */
  about: string;
  max: number;
  /** Only one level for each world cleared, or enemies would fall too fast. */
  perWorld?: true;
  /** What the player has to carry for it to do anything. */
  needs?: MeleeKind[] | GunKind[] | 'grenades';
  apply: (stats: Stats, level: number) => void;
}

const list = {
  sword: { name: 'Sharper sword', about: 'Your sword deals 2 more damage', max: 3, perWorld: true, needs: ['sword'], apply: (s, n) => (s.damage.sword += 2 * n) },
  dagger: { name: 'Sharper dagger', about: 'Your dagger deals 1 more damage', max: 3, perWorld: true, needs: ['dagger'], apply: (s, n) => (s.damage.dagger += n) },
  axe: { name: 'Heavier axe', about: 'Your axe deals 2 more damage', max: 3, perWorld: true, needs: ['axe'], apply: (s, n) => (s.damage.axe += 2 * n) },
  handgun: { name: 'Better bullets', about: 'Your handgun deals 1 more damage', max: 3, perWorld: true, needs: ['handgun'], apply: (s, n) => ((s.damage.handgun += n), (s.ready.handgun += n)) },
  shotgun: { name: 'Bigger shells', about: 'Your shotgun deals 2 more damage', max: 3, perWorld: true, needs: ['shotgun'], apply: (s, n) => ((s.damage.shotgun += 2 * n), (s.ready.shotgun += 2 * n)) },
  grenade: { name: 'Bigger bang', about: 'Your grenades deal 3 more damage', max: 3, perWorld: true, needs: 'grenades', apply: (s, n) => (s.damage.grenade += 3 * n) },
  health: { name: 'Tougher', about: 'You have 6 more health', max: 3, apply: (s, n) => (s.hp += 6 * n) },
  armour: { name: 'Armour', about: 'Absorbs the first 6 damage you take in every room, except from fire and acid', max: 3, apply: (s, n) => (s.armour += 6 * n) },
  move: { name: 'Light feet', about: 'You can move 1 tile further', max: 2, apply: (s, n) => (s.move += n) },
  range: { name: 'Long barrel', about: 'Your gun reaches 1 tile further', max: 2, apply: (s, n) => (s.range += n) },
  clip: { name: 'Bigger clip', about: '1 more shot before you have to reload', max: 2, apply: (s, n) => (s.clip += n) },
  parry: { name: 'Parry', about: 'While you defend, you take no damage from the first melee attack each turn, and hit back for full damage', max: 1, apply: (s) => (s.parry = true) },
  vault: { name: 'Vault', about: 'You can move over low crates', max: 1, apply: (s) => (s.vault = true) },
  hazard: { name: 'Hazard suit', about: 'You take no damage from fire and acid on the floor, ice does not slow you, and you take half damage from explosions', max: 1, apply: (s) => (s.hazard = true) },
  shove: { name: 'Strong arm', about: 'Your shoves send enemies 1 tile further, and deal 2 more damage if they hit something', max: 2, apply: (s, n) => ((s.throws += n), (s.shove += 2 * n)) },
  double: { name: 'Double tap', about: 'Aiming gives you two aimed shots a turn instead of one', max: 1, apply: (s) => (s.readyShots = 2) },
  reload: { name: 'Quick hands', about: 'Killing an enemy reloads your gun', max: 1, apply: (s) => (s.reload = true) },
  secondwind: { name: 'Second wind', about: 'Once per room, damage that would put you down leaves you on 1 health, and you take no more until your next turn', max: 1, apply: (s) => (s.secondWind = true) },
  quiet: { name: 'Soft shoes', about: 'Enemies are unaware of you when you enter a room. At level 2 you can get 1 tile closer, and deal double damage to unaware enemies instead of half as much again', max: 2, apply: (s, n) => ((s.sneak = true), n > 1 && ((s.notice -= 1), (s.ambush = true))) },
  salvage: { name: 'Scavenger', about: 'Every enemy drops a med cell, and you pick them up from 2 tiles away', max: 1, apply: (s) => ((s.salvage = true), (s.magnet = 2)) },
  cells: { name: 'Good medicine', about: 'Med cells heal 2 more health', max: 2, apply: (s, n) => (s.medCell += 2 * n) },
  pouch: { name: 'Grenade pouch', about: '1 more grenade in every room', max: 2, apply: (s, n) => (s.grenades += n) },
  flash: { name: 'Flash grenades', about: 'Your grenades also stun everyone they damage', max: 1, needs: 'grenades', apply: (s) => (s.flash = true) },
  napalm: { name: 'Fire grenades', about: 'Your grenades leave burning tiles where they land', max: 1, needs: 'grenades', apply: (s) => (s.napalm = true) },
  pierce: { name: 'Piercing rounds', about: 'Enemies behind low crates take full damage from your gun', max: 1, apply: (s) => (s.pierce = true) },
  lunge: { name: 'Lunge', about: 'Your sword or dagger hits from 2 tiles away in a straight line', max: 1, needs: ['sword', 'dagger'], apply: (s) => (s.lunge = true) },
  rest: { name: 'Good sleeper', about: 'Between rooms you heal two thirds of your missing health, instead of one third', max: 1, apply: (s) => (s.rest = true) },
  dodge: { name: 'Moving target', about: 'You take half damage from projectiles if you end your turn 4 or more tiles from where you started it', max: 1, apply: (s) => (s.dodge = true) },
  hint: { name: 'Puzzle sense', about: '1 more hint in every puzzle room, showing the next step', max: 2, apply: (s, n) => (s.hints += n) },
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

/** Upgrades a player could take next, on their way into a world, which count from 1. */
export function open(recruit: Omit<Recruit, 'id' | 'name'>, level: number): UpgradeId[] {
  const has = recruit.upgrades ?? {};
  return UPGRADE_IDS.filter((id) => (has[id] ?? 0) < (UPGRADES[id].perWorld ? Math.min(level - 1, UPGRADES[id].max) : UPGRADES[id].max) && suits(id, recruit));
}

/** What a player with these upgrades can do. */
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
    ambush: false,
    medCell: MED_CELL,
    magnet: 0,
    armour: 0,
    parry: false,
    vault: false,
    hazard: false,
    reload: false,
    secondWind: false,
    sneak: false,
    salvage: false,
    flash: false,
    napalm: false,
    pierce: false,
    lunge: false,
    rest: false,
    dodge: false,
    hints: 0,
  };
  for (const id of UPGRADE_IDS) if (levels[id]) UPGRADES[id].apply(stats, levels[id]);
  return stats;
}

/** The gun a player holds, upgrades included. */
export const gunOf = ({ gun, stats }: Player) => ({ range: GUNS[gun].range + stats.range, clip: GUNS[gun].clip + stats.clip, damage: stats.damage[gun], ready: stats.ready[gun] });

/** Quick hands: the gun is reloaded whenever this player finishes an enemy. */
export function topUp(player: Player): void {
  if (player.stats.reload) player.ammo = gunOf(player).clip;
}
