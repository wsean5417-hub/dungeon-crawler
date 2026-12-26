import { GRID_W } from '../src/engine/balance';
import { applyAction, moveField } from '../src/engine/fight';
import { cratesOnly, distanceField, tileIndex, UNREACHED } from '../src/engine/grid';
import { solution, type Step } from '../src/engine/hint';
import { closeOff, locked } from '../src/engine/puzzle';
import type { Action, FightState, Vec } from '../src/engine/types';

/**
 * The fewest pushes or turns that open the door, found only by trying the real rules, so that it checks the
 * quicker solver rather than repeating it. For crates, mirrors and lamps. Each step names the tile to stand on.
 */
export function shortest(state: FightState, id = state.players[0]!.id): { stand: Vec; action: Action }[] {
  const kind = state.puzzle!.kind;
  type Node = { s: FightState; steps: { stand: Vec; action: Action }[] };
  const name = (s: FightState) => {
    if (kind !== 'crates') return s.crates.map((c) => c.mirror ?? c.lamp ?? '').join();
    const field = distanceField(s.players[0]!, cratesOnly(s));
    return `${s.crates.filter((c) => c.loose).map((c) => tileIndex(c.x, c.y)).sort((a, b) => a - b)} ${field.findIndex((d) => d !== UNREACHED)}`;
  };
  const seen = new Set([name(state)]);
  let layer: Node[] = [{ s: state, steps: [] }];
  while (layer.length) {
    const next: Node[] = [];
    for (const { s, steps } of layer) {
      const field = distanceField(s.players[0]!, cratesOnly(s));
      for (const c of s.crates.filter((c) => c.loose || c.mirror || c.lamp !== undefined)) {
        const around = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: c.x + dx!, y: c.y + dy! }));
        for (const stand of around) {
          if (stand.x < 0 || stand.y < 0 || stand.x >= s.w || stand.y >= s.h || field[tileIndex(stand.x, stand.y)] === UNREACHED) continue;
          const there = { ...s, players: s.players.map((p, i) => (i ? p : { ...p, ...stand })) };
          const action: Action = { type: c.loose ? 'push' : 'turn', x: c.x, y: c.y };
          const r = applyAction(there, id, action);
          if (!r.ok) continue;
          const done = [...steps, { stand, action }];
          if (!locked(r.state)) return done;
          const k = name(r.state);
          if (!seen.has(k)) {
            seen.add(k);
            next.push({ s: r.state, steps: done });
          }
          if (!c.loose) break;
        }
      }
    }
    layer = next;
  }
  throw new Error('Cannot be solved');
}

/** What to press for a step of the solver. */
export const actionFor = (s: FightState, { at }: Step): Action => ({ type: s.puzzle!.kind === 'crates' ? 'push' : s.puzzle!.kind === 'ice' || s.puzzle!.kind === 'circuit' ? 'step' : 'turn', ...at });

/** The next action of a player who knows the answer: a walk towards the right tile, or the step itself. */
export function nextStep(s: FightState): Action {
  const p = s.players[0]!;
  const step = solution(s, p)?.[0];
  if (!step) throw new Error('Cannot be solved');
  if (p.x === step.stand.x && p.y === step.stand.y) return actionFor(s, step);
  const tiles = cratesOnly(s);
  closeOff(s, p, tiles);
  const from = distanceField(step.stand, tiles);
  let best = -1;
  moveField(s, p).forEach((d, i) => {
    if (d !== UNREACHED && d > 0 && from[i]! < (from[best] ?? UNREACHED)) best = i;
  });
  return { type: 'move', x: best % GRID_W, y: Math.floor(best / GRID_W) };
}
