import { RESET_COST } from './balance';
import { cratesOnly, distance, tileIndex, touching } from './grid';
import type { Crate, FightState, GameEvent, Player, Puzzle, Vec } from './types';

/** Whether the way out is still shut. */
export const locked = (state: FightState) => state.puzzle !== null && !state.puzzle.solved;

/** Whether there is anything to put back. With teammates that includes the players, as an undo can wall somebody in. */
export const canReset = ({ puzzle, players }: FightState) =>
  puzzle !== null && !puzzle.solved && (taken(puzzle) > 0 || (players.length > 1 && players.some((p, i) => !same(p, puzzle.start.players[i]!))));

/** Whether anything is somewhere else than it began. */
const moved = ({ puzzle, crates }: FightState) => crates.some((c, i) => !same(c, puzzle!.start.crates[i]!) || c.mirror !== puzzle!.start.crates[i]!.mirror);

/** What starting over would cost this player. Helping a teammate out while everything is where it began is free. */
export const resetCost = (state: FightState, player: Player) => (state.puzzle && moved(state) ? Math.min(RESET_COST, player.hp - 1) : 0);

const taken = (puzzle: Puzzle) => puzzle.dropped + puzzle.log.length;

/** Adds a step. Only the last one can be taken back, so that undoing is no way round the price of starting over. */
const remember = (puzzle: Puzzle, crate: number, { id, x, y }: Player): Puzzle => ({ ...puzzle, dropped: taken(puzzle), log: [{ crate, by: id, x, y }] });

const same = (a: Vec, b: Vec) => a.x === b.x && a.y === b.y;

/** The tiles a beam crosses, starting outside the room, and where it ends: outside again, or the crate that stops it. */
export function trace(crates: Crate[], w: number, h: number, from: Vec, dir: Vec): Vec[] {
  const path = [{ ...from }];
  let { x: dx, y: dy } = dir;
  // A beam that starts outside can never go round in circles, so this always ends.
  for (let { x, y } = from; ; ) {
    x += dx;
    y += dy;
    path.push({ x, y });
    if (x < 0 || y < 0 || x >= w || y >= h) return path;
    const crate = crates.find((c) => c.x === x && c.y === y);
    if (!crate) continue;
    if (!crate.mirror) return path;
    [dx, dy] = crate.mirror === '/' ? [-dy, -dx] : [dy, dx];
  }
}

/** The beam in this room, or nothing if it has none. */
export const beam = (state: FightState): Vec[] =>
  state.puzzle?.kind === 'mirrors' ? trace(state.crates, state.w, state.h, state.puzzle.from, state.puzzle.dir) : [];

export const flipped = (crate: Crate): Crate => ({ ...crate, mirror: crate.mirror === '/' ? '\\' : '/' });

function isSolved(state: FightState, puzzle: Puzzle): boolean {
  if (puzzle.kind === 'crates') return puzzle.plates.every((p) => state.crates.some((c) => c.loose && same(c, p)));
  return same(beam(state).at(-1)!, puzzle.to);
}

/** Why a crate cannot be pushed away from the player, or null if it can. */
export function cannotPush(state: FightState, player: Vec, crate: Crate): string | null {
  if (distance(player, crate) !== 1) return 'Stand right beside it to push it away from you';
  const to = { x: 2 * crate.x - player.x, y: 2 * crate.y - player.y };
  if (to.x < 0 || to.y < 0 || to.x >= state.w || to.y >= state.h || cratesOnly(state)[tileIndex(to.x, to.y)]) return 'It will not go that way';
  if (state.players.some((p) => p.hp > 0 && same(p, to))) return 'Someone is in the way';
  return null;
}

/** Why a mirror cannot be turned, or null if it can. */
export const cannotTurn = (player: Vec, crate: Crate) => (touching(player, crate) ? null : 'Stand beside it to turn it');

/**
 * Carries out an action on the puzzle. `state` is a copy that may be changed, but the lists in it may not.
 * Returns the reason if it is not possible.
 */
export function solve(state: FightState, player: Player, a: Record<string, unknown>, events: GameEvent[]): string | null {
  const reason = step(state, player, a, events);
  if (state.goal?.status === 'open') state.goal = { ...state.goal, done: taken(state.puzzle!) };
  return reason;
}

function step(state: FightState, player: Player, a: Record<string, unknown>, events: GameEvent[]): string | null {
  const puzzle = state.puzzle!;
  if (puzzle.solved) return 'The door is already open';
  if (a.type === 'push' || a.type === 'turn') {
    const index = state.crates.findIndex((c) => c.x === a.x && c.y === a.y);
    const crate = state.crates[index];
    const swap = (to: Crate) => (state.crates = state.crates.map((c, i) => (i === index ? to : c)));
    if (a.type === 'push') {
      if (!crate?.loose) return 'That does not move';
      const reason = cannotPush(state, player, crate);
      if (reason) return reason;
      const to = { x: 2 * crate.x - player.x, y: 2 * crate.y - player.y };
      state.puzzle = remember(puzzle, index, player);
      player.x = crate.x;
      player.y = crate.y;
      swap({ ...crate, ...to });
      events.push({ type: 'push', id: player.id, crate: index, x: player.x, y: player.y, to });
    } else {
      if (!crate?.mirror) return 'That does not turn';
      const reason = cannotTurn(player, crate);
      if (reason) return reason;
      state.puzzle = remember(puzzle, index, player);
      swap(flipped(crate));
      events.push({ type: 'turn', id: player.id, crate: index });
    }
    if (isSolved(state, state.puzzle)) finish(state, state.puzzle, events);
    return null;
  }
  if (a.type === 'undo') {
    const last = puzzle.log.at(-1);
    if (!last) return puzzle.dropped ? 'Only the last step can be undone' : 'Nothing to undo';
    const crate = state.crates[last.crate]!;
    if (crate.loose) {
      // The crate goes back to where its pusher stepped, so that player has to step back too.
      const pusher = state.players.find((p) => p.id === last.by);
      const back = { x: last.x + Math.sign(crate.x - last.x), y: last.y + Math.sign(crate.y - last.y) };
      if (state.players.some((p) => p !== pusher && p.hp > 0 && same(p, back))) return 'Someone is in the way';
      if (pusher) Object.assign(pusher, { x: last.x, y: last.y });
      state.crates = state.crates.map((c, i) => (i === last.crate ? { ...c, ...back } : c));
    } else state.crates = state.crates.map((c, i) => (i === last.crate ? flipped(c) : c));
    // It still counts as a step.
    state.puzzle = { ...puzzle, log: [], dropped: taken(puzzle) };
  } else {
    if (!canReset(state)) return 'Nothing has moved yet';
    const damage = resetCost(state, player);
    if (damage) {
      player.hp -= damage;
      events.push({ type: 'burn', hit: { target: player.id, damage, hp: player.hp, cover: false, defended: false } });
    }
    // Doing so for free does not wipe out the steps taken.
    const dropped = moved(state) ? 0 : taken(puzzle);
    // Back to the beginning, players too, so that nobody ends up walled in.
    state.crates = puzzle.start.crates;
    state.players.forEach((p, i) => Object.assign(p, puzzle.start.players[i]));
    state.puzzle = { ...puzzle, log: [], dropped };
  }
  events.push({ type: 'rewind', id: player.id, crates: state.crates, players: state.players.map(({ id, x, y }) => ({ id, x, y })) });
  return null;
}

function finish(state: FightState, puzzle: Puzzle, events: GameEvent[]): void {
  state.puzzle = { ...puzzle, solved: true };
  events.push({ type: 'cleared' });
  if (state.goal?.status !== 'open') return;
  const { need } = state.goal;
  const done = taken(puzzle);
  state.goal = { ...state.goal, done, status: done <= need ? 'won' : 'failed' };
  events.push({ type: 'goal', goal: state.goal });
}
