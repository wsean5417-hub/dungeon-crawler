import type { FightState, GameEvent, Hit, Player, Unit } from './types';

/** Cover and defending each halve damage. Halves round up, so every hit does at least 1. */
export function finalDamage(base: number, cover: boolean, defended: boolean): number {
  return Math.ceil(base / ((cover ? 2 : 1) * (defended ? 2 : 1)));
}

/** What did the damage, as upgrades help against some things and not others. */
export type Harm = 'close' | 'shot' | 'blast' | 'burn';

/** How far a player has to get in a turn to be hard to shoot, with the upgrade for it. */
export const DODGE = 4;
export const dodging = ({ stats, x, y, from }: Player) => stats.dodge && Math.abs(x - from.x) + Math.abs(y - from.y) >= DODGE;

/** What is left of a hit on a player after their upgrades. Uses up plates, so it is only called when the hit lands. */
function soften(player: Player, damage: number, harm: Harm): number {
  const { armour, padding } = player.stats;
  if ((padding && harm === 'blast') || (harm === 'shot' && dodging(player))) damage = Math.ceil(damage / 2);
  // Armour does nothing about being on fire.
  if (harm === 'burn') return damage;
  damage = Math.max(1, damage - armour.flat - (player.hit ? 0 : armour.first));
  player.hit = true;
  const soaked = Math.min(player.plates, damage);
  player.plates -= soaked;
  return damage - soaked;
}

export function hurt(target: Unit, base: number, cover: boolean, harm: Harm = 'close'): Hit {
  const player = 'stats' in target ? (target as Player) : null;
  const defended = player?.defending === true;
  let damage = finalDamage(base, cover, defended);
  if (player) damage = soften(player, damage, harm);
  const saved = player !== null && player.stats.secondWind && !player.saved && player.hp > 0 && damage >= player.hp;
  if (saved) {
    player.saved = true;
    damage = player.hp - 1;
  }
  target.hp = Math.max(0, target.hp - damage);
  return { target: target.id, damage, hp: target.hp, cover, defended, ...(saved && { saved }) };
}

/**
 * Removes fallen enemies. Aliens leave a med cell where they stood; troopers do not,
 * so going for them first removes a gun but wins no health.
 */
export function clearFallen(state: FightState, events: GameEvent[]): void {
  const all = state.players.some((p) => p.stats.salvage);
  for (const { kind, hp, x, y } of state.enemies) {
    if (hp > 0 || (kind === 'trooper' && !all) || state.pickups.some((p) => p.x === x && p.y === y)) continue;
    state.pickups.push({ x, y });
    events.push({ type: 'drop', x, y });
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0);
}
