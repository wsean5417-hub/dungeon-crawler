import type { FightState, GameEvent, Hit, Unit } from './types';

/** Cover and defending each halve damage. Halves round up, so every hit does at least 1. */
export function finalDamage(base: number, cover: boolean, defended: boolean): number {
  return Math.ceil(base / ((cover ? 2 : 1) * (defended ? 2 : 1)));
}

export function hurt(target: Unit, base: number, cover: boolean): Hit {
  const defended = 'defending' in target && target.defending === true;
  const damage = finalDamage(base, cover, defended);
  target.hp = Math.max(0, target.hp - damage);
  return { target: target.id, damage, hp: target.hp, cover, defended };
}

/**
 * Removes fallen enemies. Aliens leave a med cell where they stood; troopers do not,
 * so going for them first removes a gun but wins no health.
 */
export function clearFallen(state: FightState, events: GameEvent[]): void {
  for (const { kind, hp, x, y } of state.enemies) {
    if (hp > 0 || kind === 'trooper' || state.pickups.some((p) => p.x === x && p.y === y)) continue;
    state.pickups.push({ x, y });
    events.push({ type: 'drop', x, y });
  }
  state.enemies = state.enemies.filter((e) => e.hp > 0);
}
