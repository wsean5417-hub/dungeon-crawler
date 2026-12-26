import { LEVELS } from '../src/engine/scaling';
import { dice, mix } from '../src/engine/random';
import type { Recruit } from '../src/engine/types';
import { type Levels, open, UPGRADE_IDS, UPGRADES, type Upgrade, type UpgradeId } from '../src/engine/upgrades';

/** What someone with a plan would buy, in order. For example tank@8 is the first 8 of these. */
const PLANS: Record<string, UpgradeId[]> = {
  balanced: ['sword', 'health', 'handgun', 'armour', 'move', 'sword', 'handgun', 'health', 'secondwind', 'clip', 'range', 'sword', 'health', 'handgun', 'armour', 'reload', 'parry', 'move', 'cells', 'double'],
  damage: ['sword', 'handgun', 'sword', 'handgun', 'sword', 'handgun', 'reload', 'clip', 'double', 'clip', 'pierce', 'lunge', 'shove', 'shove', 'pouch', 'pouch', 'grenade', 'grenade', 'grenade', 'flash'],
  tank: ['health', 'armour', 'health', 'secondwind', 'armour', 'health', 'cells', 'parry', 'rest', 'cells', 'salvage', 'hazard', 'dodge'],
  shooter: ['handgun', 'move', 'range', 'handgun', 'clip', 'move', 'handgun', 'range', 'reload', 'clip', 'double', 'pierce', 'dodge', 'vault', 'quiet', 'quiet'],
  bomber: ['pouch', 'grenade', 'pouch', 'flash', 'grenade', 'hazard', 'grenade', 'napalm', 'health', 'health', 'move', 'armour', 'secondwind', 'health', 'armour', 'move'],
};
/** Roughly how much each is worth, for someone who picks the best of three. Taken from the first measurements. */
const WORTH: Partial<Record<UpgradeId, number>> = { sword: 3, pouch: 2.2, handgun: 2, armour: 2, health: 2, cells: 1.9, secondwind: 1.4, range: 1.3, clip: 1.2, move: 1.1, dodge: 1.1, salvage: 1.1, double: 0.9, reload: 0.8, pierce: 0.8, hazard: 0.5, vault: 0.5 };
export const value = (id: UpgradeId) => WORTH[id] ?? 1;

/** Other ways an upgrade could work, only to compare them. */
const IDEAS: Record<string, Omit<Upgrade, 'name' | 'about'>> = {
  plates: { max: 20, apply: (s, n) => (s.armour += n) },
  sword1: { max: 9, apply: (s, n) => (s.damage.sword += n) },
};
const REAL = UPGRADE_IDS.slice();
for (const [id, idea] of Object.entries(IDEAS)) {
  (UPGRADES as Record<string, Upgrade>)[id] = { name: id, about: '', ...idea };
  UPGRADE_IDS.push(id as UpgradeId);
}

/** Other numbers for the real ones, for TWEAK=health6,ready1 and so on. */
/** Lets a player improve only one weapon a world, rather than each of them once. */
let shared = false;
const onOffer = (kit: Kit, level: number) => {
  const has = UPGRADE_IDS.reduce((n, id) => n + (UPGRADES[id].perWorld ? kit.upgrades?.[id] ?? 0 : 0), 0);
  return open(kit, level).filter((id) => !shared || !UPGRADES[id].perWorld || has < level - 1);
};
const TWEAKS: Record<string, (n: number) => void> = {
  health: (k) => (UPGRADES.health.apply = (s, n) => (s.hp += k * n)),
  armour: (k) => (UPGRADES.armour.apply = (s, n) => (s.armour += k * n)),
  most: (n) => (UPGRADES.health.max = UPGRADES.armour.max = n),
  extra: (n) => LEVELS.forEach((l) => (l.extra += n)),
  shared: () => (shared = true),
  ready: (k) => (UPGRADES.handgun.apply = (s, n) => ((s.damage.handgun += n), (s.ready.handgun += k * n))),
};
for (const t of process.env.TWEAK?.split(',') ?? []) {
  const [, name, n] = /^([a-z]+)(\d+)$/.exec(t)!;
  TWEAKS[name!]!(+n!);
}

export type Kit = Omit<Recruit, 'id' | 'name'>;

/** `any@8` is 8 levels at random, and `pick@8` is the best of three on offer, 8 times. Both differ from seed to seed. */
export function parse(build: string, seed: number, level = 9): Kit {
  const kit: Kit = {};
  const levels: Levels = {};
  const add = (id: UpgradeId, n = 1) => (levels[id] = (levels[id] ?? 0) + n);
  const roll = dice(mix(seed, 77));
  for (const part of build.split('+')) {
    const [id, amount] = part.split(':') as [string, string?];
    const [plan, count] = part.split('@') as [string, string?];
    if (amount) add(id as UpgradeId, +amount);
    else if (count && PLANS[plan]) {
      // Skips what is not on offer yet, and comes back to it.
      for (let i = 0; i < +count; i++) {
        const now = onOffer({ ...kit, upgrades: levels }, level);
        const wanted = PLANS[plan].slice();
        for (const [u, n] of Object.entries(levels)) for (let j = 0; j < n; j++) wanted.splice(wanted.indexOf(u as UpgradeId), 1);
        const next = wanted.find((u) => now.includes(u));
        if (next) add(next);
      }
    }
    else if (count) {
      for (let i = 0; i < +count; i++) {
        const left = onOffer({ ...kit, upgrades: levels }, level).filter((u) => REAL.includes(u));
        const offer = Array.from({ length: plan === 'pick' ? 3 : 1 }, () => left.splice(roll(left.length), 1)[0]!);
        add(offer.reduce((a, b) => (value(b) > value(a) ? b : a)));
      }
    } else if (id === 'grenades') kit.grenades = 2;
    else if (id === 'dagger' || id === 'axe') kit.melee = id;
    else if (id === 'shotgun') kit.gun = id;
    else if (id !== 'none') throw new Error(`Unknown: ${id}`);
  }
  return { ...kit, upgrades: levels };
}
