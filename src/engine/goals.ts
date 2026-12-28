import { dice } from './random';
import { isHeavy } from './worlds';
import type { FightState, GameEvent, Goal, GoalKind, Hit } from './types';

/** What each goal needs, and how many times. */
const NEEDED: Record<Exclude<GoalKind, 'pushes' | 'turns' | 'slides' | 'presses' | 'steps'>, number> = { unhurt: 1, barrel: 1, turncoat: 1, stun: 1, sword: 2, ready: 1 };

/** Whether a room has what a goal takes. */
function possible(kind: GoalKind, state: FightState): boolean {
  if (kind === 'barrel') return state.barrels.some((b) => b.leaves === 'fire');
  if (kind === 'turncoat') return state.enemies.length > 1 && state.enemies.some((e) => e.kind === 'brute');
  if (kind === 'stun') return state.enemies.filter((e) => !isHeavy(e.kind)).length > 1;
  return true;
}

/** Whether what is left of the room is still enough. */
function stillPossible(goal: Goal, state: FightState): boolean {
  const { enemies } = state;
  const missing = goal.need - goal.done;
  if (goal.kind === 'barrel') return state.barrels.length > 0;
  if (goal.kind === 'turncoat') return enemies.length > 1 && enemies.some((e) => e.kind === 'brute');
  if (goal.kind === 'stun') return enemies.filter((e) => !isHeavy(e.kind) && !goal.counted?.includes(e.id)).length >= missing;
  return goal.kind !== 'sword' || enemies.filter((e) => !goal.counted?.includes(e.id)).length >= missing;
}

/** Picks a goal this room can offer. Nobody is asked to go unhurt before they know the ropes. */
export function pickGoal(state: FightState, room: number, seed: number): Goal {
  const kinds = (Object.keys(NEEDED) as (keyof typeof NEEDED)[]).filter((k) => possible(k, state) && (k !== 'unhurt' || room > 1));
  const kind = kinds[dice(seed ^ 0x51ab)(kinds.length)]!;
  return { kind, done: 0, need: NEEDED[kind], status: 'open' };
}

/** Works out what an action, and everything that followed from it, did for the goal. */
export function trackGoal(state: FightState, events: GameEvent[]): void {
  const goal = state.goal;
  if (goal?.status !== 'open') return;
  const isPlayer = (id: string) => state.players.some((p) => p.id === id);
  const counted = [...(goal.counted ?? [])];
  let done = 0;
  let hurt = false;
  for (const e of events) {
    const hits: Hit[] = 'hits' in e ? e.hits : 'hit' in e ? [e.hit] : [];
    hurt ||= hits.some((h) => isPlayer(h.target) && h.damage > 0);
    const enemies = hits.filter((h) => !isPlayer(h.target));
    // A mummy counts when it first falls to pieces, and never again.
    const fallen = enemies.filter((h) => h.hp <= 0 && !counted.includes(h.target)).map((h) => h.target);
    const kills = fallen.length;
    if (goal.kind !== 'stun') counted.push(...fallen.filter((id) => state.enemies.some((o) => o.id === id && o.fell)));
    if (goal.kind === 'barrel' && e.type === 'blast') done += kills;
    if (goal.kind === 'turncoat' && (e.type === 'smash' || e.type === 'charge')) done += enemies.length;
    if (goal.kind === 'stun' && e.type === 'shove' && e.solid && !counted.includes(e.target)) {
      counted.push(e.target);
      done++;
    }
    if (goal.kind === 'sword' && (e.type === 'sweep' || (e.type === 'attack' && e.style === 'sword'))) done += kills;
    if (goal.kind === 'ready' && e.type === 'snap') done += kills;
  }
  if (goal.kind === 'unhurt') done = !hurt && state.status === 'exploring' ? 1 : 0;
  const next: Goal = { ...goal, done: Math.min(goal.need, goal.done + done) };
  if (counted.length) next.counted = counted;
  if (next.done >= next.need) next.status = 'won';
  else if (state.status !== 'fighting' || (goal.kind === 'unhurt' && hurt) || !stillPossible(next, state)) next.status = 'failed';
  if (next.done === goal.done && next.status === goal.status) return;
  state.goal = next;
  events.push({ type: 'goal', goal: next });
}
