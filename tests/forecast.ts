import { runEnemies } from '../src/engine/ai';
import { cloneState } from '../src/engine/fight';
import type { FightState, GameEvent } from '../src/engine/types';

/** Damage each player takes if everyone ends their turn now. For tests only: the game never tells the player. */
export function forecast(state: FightState): Map<string, number> {
  const copy = cloneState(state);
  const events: GameEvent[] = [];
  if (copy.alertedAt !== null) runEnemies(copy, events);
  const damage = new Map<string, number>();
  for (const ev of events) {
    const hits = ev.type === 'attack' ? [ev.hit] : ev.type === 'smash' || ev.type === 'charge' || ev.type === 'blast' ? ev.hits : [];
    for (const h of hits) damage.set(h.target, (damage.get(h.target) ?? 0) + h.damage);
  }
  return damage;
}
