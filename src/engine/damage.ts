import { ENEMY } from './balance';
import { fallen } from './foes';
import type { FightState, GameEvent, Hit, Unit } from './types';

/** Cover and defending each halve damage. Halves round up, so every hit does at least 1. */
export function finalDamage(base: number, cover: boolean, defended: boolean): number {
  return Math.ceil(base / ((cover ? 2 : 1) * (defended ? 2 : 1)));
}

export function hurt(target: Unit, base: number, cover: boolean): Hit {
  const defended = 'defending' in target && target.defending === true;
  // Nothing hurts a ghost inside a crate.
  const damage = 'inside' in target && target.inside ? 0 : finalDamage(base, cover, defended);
  target.hp = Math.max(0, target.hp - damage);
  return { target: target.id, damage, hp: target.hp, cover, defended };
}

/**
 * Removes fallen enemies. Aliens leave a med cell where they stood; troopers do not (see `loot`),
 * so going for them first removes a gun but wins no health.
 */
export function clearFallen(state: FightState, events: GameEvent[]): void {
  const gone = state.enemies.filter((e) => e.hp <= 0);
  for (const { kind, x, y } of gone) {
    if (!ENEMY[kind].loot || state.pickups.some((p) => p.x === x && p.y === y)) continue;
    state.pickups.push({ x, y });
    events.push({ type: 'drop', x, y });
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0);
  // Some go out with a bang, which can finish others.
  for (const e of gone) fallen(state, e, events);
  if (state.enemies.some((e) => e.hp <= 0)) clearFallen(state, events);
}
