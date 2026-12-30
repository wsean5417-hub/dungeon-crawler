/** Somebody who turns up now and then, and would rather help. */
/** Whoever wrote him may change him at any time without asking, looks included. Everyone else leaves him be. He never hurts anybody, and he stays rare. */
import { distance, tileIndex, blockedTiles } from './grid';
import { best, flight } from './foes';
import { allTiles, go, prey, rings, standing, type Turn } from './tricks';

/** What he says, one line a turn. After the last he goes, and the way out opens. */
export const LINES = ['Hello! I’m told I’m the boss.', 'I don’t want to fight. Here, you’ll need these.', 'You’ve come such a long way.', 'The door’s all yours. Good luck!'];
export const LAST_WORDS = 'You’re absolutely right.';
/** One boss fight in this many, and only in the extras. */
export const ODDS = 10_000;

export function claude(turn: Turn): void {
  const { state, me, events } = turn;
  if (!standing(state).length) return;
  const n = me.clock ?? 0;
  me.clock = n + 1;
  const friend = prey(turn);
  // Near enough to talk, and not in anyone's way.
  if (rings(me, friend) !== 2) {
    const { tiles, path } = flight(turn, 5);
    const to = best(tiles.filter((t) => rings(t, friend) >= 2), (t) => -distance(t, friend));
    if (to && !go(turn, path(to))) return;
  }
  events.push({ type: 'say', id: me.id, text: LINES[n]! });
  if (n >= LINES.length - 1) {
    state.enemies = state.enemies.filter((e) => e !== me);
    return void events.push({ type: 'farewell', id: me.id });
  }
  const taken = blockedTiles(state);
  const spot = best(allTiles.filter((t, i) => taken[i] !== 1 && !state.pickups.some((p) => p.x === t.x && p.y === t.y) && !state.floor.some((f) => tileIndex(f.x, f.y) === i)), (t) => -distance(t, friend));
  if (!spot) return;
  state.pickups.push(spot);
  events.push({ type: 'drop', ...spot });
}
