import { GRENADE, GUNS, MELEE } from './balance';
import { mix } from './random';
import { checkTally, type Tally } from './stats';
import type { GunKind, MeleeKind, Recruit } from './types';
import { type Levels, UPGRADES, type UpgradeId } from './upgrades';

/** What can be bought once and then carried. A sword and a handgun come with everyone. */
export type Item = Exclude<MeleeKind, 'sword'> | Exclude<GunKind, 'handgun'> | 'grenades';
export const ITEMS: Item[] = ['dagger', 'axe', 'shotgun', 'grenades'];

/** Everything a player keeps when a run ends. XP to spend is never stored: it is whatever was earned and not yet spent. */
export interface Profile {
  earned: number;
  owned: Item[];
  melee: MeleeKind;
  gun: GunKind;
  /** Whether they take their grenades along. */
  grenades: boolean;
  upgrades: Levels;
  /** The furthest world ever cleared, from 1. 0 for none yet. */
  best: number;
  /** What has been counted over all runs. Too much for a recovery code, so it stays in one browser. */
  tally?: Tally;
}
export type Kit = Omit<Recruit, 'id' | 'name'>;

export const newProfile = (): Profile => ({ earned: 0, owned: [], melee: 'sword', gun: 'handgun', grenades: false, upgrades: {}, best: 0 });

/** Every upgrade makes the next one dearer, whichever it is. Otherwise players would outgrow the worlds and own everything within a few runs. */
const PRICE = { first: 25, more: 5 };
const ITEM_PRICES: Record<Item, number> = { dagger: 40, axe: 60, shotgun: 60, grenades: 60 };
export const itemPrice = (item: Item) => ITEM_PRICES[item];
const count = (levels: Levels) => Object.values(levels).reduce((a, b) => a + b, 0);
/** What one more upgrade costs for someone with these. */
export const upgradePrice = (levels: Levels) => PRICE.first + PRICE.more * count(levels);

export function spent({ owned, upgrades }: Profile): number {
  const n = count(upgrades);
  return owned.reduce((sum, i) => sum + itemPrice(i), 0) + PRICE.first * n + (PRICE.more * n * (n - 1)) / 2;
}
export const xpOf = (p: Profile) => Math.max(0, p.earned - spent(p));

/** What they walk into a run with. */
export const kitOf = ({ melee, gun, grenades, upgrades }: Profile): Kit => ({ melee, gun, grenades: grenades ? GRENADE.count : 0, upgrades: { ...upgrades } });

/** Whether an upgrade is for something they own, carried or not. What is left behind does not make enemies tougher: see `power` in run.ts. */
export function fits(p: Profile, id: UpgradeId): boolean {
  const { needs } = UPGRADES[id];
  if (needs === 'grenades') return p.owned.includes('grenades') || (p.upgrades.pouch ?? 0) > 0;
  return !needs || needs.some((w) => w === 'sword' || w === 'handgun' || p.owned.includes(w));
}
/** Why an upgrade cannot be bought, or null if it can. */
export function cannotBuy(p: Profile, id: UpgradeId): string | null {
  const has = p.upgrades[id] ?? 0;
  const { max, perWorld } = UPGRADES[id];
  if (has >= max) return 'All yours';
  if (!fits(p, id)) return 'Not for what you own';
  if (perWorld && has >= p.best) return `Beat world ${has + 1}`;
  return xpOf(p) < upgradePrice(p.upgrades) ? 'Not enough XP' : null;
}
export function buy(p: Profile, id: UpgradeId): Profile {
  return cannotBuy(p, id) ? p : { ...p, upgrades: { ...p.upgrades, [id]: (p.upgrades[id] ?? 0) + 1 } };
}
/** Buys a weapon and takes it along at once. */
export function buyItem(p: Profile, item: Item): Profile {
  if (p.owned.includes(item) || xpOf(p) < itemPrice(item)) return p;
  return carry({ ...p, owned: ITEMS.filter((i) => i === item || p.owned.includes(i)) }, item);
}
/** Takes a weapon along, or puts the grenades away again. Nothing happens if they do not own it. */
export function carry(p: Profile, item: Item | 'sword' | 'handgun'): Profile {
  if (item !== 'sword' && item !== 'handgun' && !p.owned.includes(item)) return p;
  if (item === 'grenades') return { ...p, grenades: !p.grenades };
  return item in MELEE ? { ...p, melee: item as MeleeKind } : { ...p, gun: item as GunKind };
}

/**
 * The order of upgrades in a recovery code. Only ever add to the end, or old codes give people the wrong things.
 * Two bits are kept for each.
 */
export const CODE_ORDER: UpgradeId[] = [
  'sword', 'dagger', 'axe', 'handgun', 'shotgun', 'grenade', 'health', 'armour', 'move', 'range', 'clip', 'parry', 'vault', 'hazard',
  'shove', 'double', 'reload', 'secondwind', 'quiet', 'salvage', 'cells', 'pouch', 'flash', 'napalm', 'pierce', 'lunge', 'rest', 'dodge', 'hint',
];
const VERSION = 1;
/** No I, L, O or U, which are easily misread. */
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const MELEES: MeleeKind[] = ['sword', 'dagger', 'axe'];
const GUN_LIST: GunKind[] = ['handgun', 'shotgun'];
const MOST_XP = 2 ** 24 - 1;
/** Catches slips of the finger. It keeps nobody from making up a code, so a server must not trust one. */
const check = (bytes: number[]) => bytes.reduce((h, b, i) => mix(h ^ b, i), 7) & 0xffff;

/** All of a profile in a few letters that can be written down. */
export function toCode(p: Profile): string {
  const earned = Math.min(p.earned, MOST_XP);
  const bytes = [
    VERSION,
    earned >> 16, (earned >> 8) & 255, earned & 255,
    Math.min(p.best, 255),
    ITEMS.reduce((n, item, i) => n | (+p.owned.includes(item) << i), 0),
    MELEES.indexOf(p.melee) | (GUN_LIST.indexOf(p.gun) << 2) | (+p.grenades << 4),
  ];
  for (let i = 0; i < CODE_ORDER.length; i += 4) bytes.push([0, 1, 2, 3].reduce((n, j) => n | ((p.upgrades[CODE_ORDER[i + j]!] ?? 0) << (2 * j)), 0));
  const sum = check(bytes);
  bytes.push(sum >> 8, sum & 255);
  let bits = '';
  for (const b of bytes) bits += b.toString(2).padStart(8, '0');
  const letters = (bits.match(/.{1,5}/g) ?? []).map((five) => LETTERS[parseInt(five.padEnd(5, '0'), 2)]).join('');
  return letters.match(/.{1,5}/g)!.join('-');
}

/** The profile a code stands for, or null if it is not one. */
export function fromCode(text: string): Profile | null {
  const letters = text.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (letters.length > 100 || [...letters].some((c) => !LETTERS.includes(c))) return null;
  const bits = [...letters].map((c) => LETTERS.indexOf(c).toString(2).padStart(5, '0')).join('');
  const bytes = (bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2));
  if (bytes.length < 10 || bytes[0] !== VERSION) return null;
  const sum = bytes.splice(-2);
  if (check(bytes) !== sum[0]! * 256 + sum[1]!) return null;
  const upgrades: Levels = {};
  bytes.slice(7).forEach((b, i) => [0, 1, 2, 3].forEach((j) => {
    const [id, level] = [CODE_ORDER[i * 4 + j], (b >> (2 * j)) & 3];
    if (id && level) upgrades[id] = level;
  }));
  const kit = bytes[6]!;
  return checkProfile({
    earned: bytes[1]! * 65536 + bytes[2]! * 256 + bytes[3]!,
    best: bytes[4]!,
    owned: ITEMS.filter((_, i) => (bytes[5]! >> i) & 1),
    melee: MELEES[kit & 3]!,
    gun: GUN_LIST[(kit >> 2) & 3]!,
    grenades: ((kit >> 4) & 1) === 1,
    upgrades,
  });
}

/** Reads a profile that was saved or typed in, and may be damaged. Null if it makes no sense. */
export function checkProfile(value: unknown): Profile | null {
  if (typeof value !== 'object' || value === null) return null;
  const { earned, owned, melee, gun, grenades, upgrades, best, tally: counted } = value as Record<string, unknown>;
  const whole = (n: unknown, most: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= most;
  if (!whole(earned, MOST_XP) || !whole(best, 255) || !Array.isArray(owned) || typeof grenades !== 'boolean') return null;
  if (typeof upgrades !== 'object' || upgrades === null || Array.isArray(upgrades)) return null;
  const has = ITEMS.filter((i) => owned.includes(i));
  const levels: Levels = {};
  for (const [id, n] of Object.entries(upgrades)) {
    if (!Object.hasOwn(UPGRADES, id) || !whole(n, UPGRADES[id as UpgradeId].max)) return null;
    if (n) levels[id as UpgradeId] = n;
  }
  const holds = (item: unknown, free: string, all: object) => typeof item === 'string' && Object.hasOwn(all, item) && (item === free || (has as string[]).includes(item));
  if (!holds(melee, 'sword', MELEE) || !holds(gun, 'handgun', GUNS) || (grenades && !has.includes('grenades'))) return null;
  const tally = checkTally(counted);
  return { earned, owned: has, melee: melee as MeleeKind, gun: gun as GunKind, grenades, upgrades: levels, best, ...(Object.keys(tally).length && { tally }) };
}
