import { GRID_H, GRID_W, RESET_COST, STUCK } from './balance';
import { cratesOnly, distance, tileIndex, touching } from './grid';
import type { Beam, Crate, FightState, GameEvent, Player, Puzzle, PuzzleKind, RoomKind, Vec } from './types';

export const PUZZLES: PuzzleKind[] = ['crates', 'mirrors', 'ice', 'circuit', 'lamps'];
export const isPuzzle = (kind: RoomKind): kind is PuzzleKind => PUZZLES.includes(kind as PuzzleKind);

/** Whether the way out is still shut. */
export const locked = (state: FightState) => state.puzzle !== null && !state.puzzle.solved;

/** Whether there is anything to put back. With teammates that includes the players, as an undo can wall somebody in. */
export const canReset = ({ puzzle, players }: FightState) =>
  puzzle !== null && !puzzle.solved && (taken(puzzle) > 0 || (players.length > 1 && players.some((p, i) => !same(p, puzzle.start.players[i]!))));

/** Whether anything is somewhere else than it began. */
const moved = ({ puzzle, crates }: FightState) => litOf(puzzle).length > 0 || crates.some((c, i) => !same(c, puzzle!.start.crates[i]!) || c.mirror !== puzzle!.start.crates[i]!.mirror || c.lamp !== puzzle!.start.crates[i]!.lamp);
/** Which plates are lit. Always none in rooms without any to light. */
export const litOf = (puzzle: Puzzle | null): number[] => (puzzle && 'lit' in puzzle ? puzzle.lit : []);

/** What starting over would cost this player. Helping a teammate out while everything is where it began is free. */
export const resetCost = (state: FightState, player: Player) => (state.puzzle && moved(state) ? Math.min(RESET_COST, player.hp - 1) : 0);

const taken = (puzzle: Puzzle) => puzzle.dropped + puzzle.log.length;

/** Adds a step. Only the last one can be taken back, so that undoing is no way round the price of starting over. */
const remember = (puzzle: Puzzle, crate: number, { id, x, y }: Player): Puzzle => ({ ...puzzle, dropped: taken(puzzle), log: [{ crate, by: id, x, y, ...('lit' in puzzle && { lit: puzzle.lit }) }] });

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

/** Whether every beam ends at its lamp. */
export const allArrive = (beams: Beam[], crates: Crate[], w: number, h: number) => beams.every((b) => same(trace(crates, w, h, b.from, b.dir).at(-1)!, b.to));

export const flipped = (crate: Crate): Crate => ({ ...crate, mirror: crate.mirror === '/' ? '\\' : '/' });
/** Whether pressing one lamp switches the other: itself, and the closest up, down, left and right. */
export const wired = (a: Vec, b: Vec) => same(a, b) || (distance(a, b) === 2 && (a.x === b.x || a.y === b.y));
/** The crates after turning this mirror or pressing this lamp. Doing it twice changes nothing. */
const turned = (crates: Crate[], index: number) => {
  const at = crates[index]!;
  return crates.map((c, i) => (at.mirror ? (i === index ? flipped(c) : c) : c.lamp !== undefined && wired(at, c) ? { ...c, lamp: !c.lamp } : c));
};

/** Where someone slides to from a tile, and every tile on the way, or nothing if they cannot go that way over the ice. */
export function slide(solid: Uint8Array, icy: Uint8Array, w: number, h: number, from: Vec, dx: number, dy: number): Vec[] {
  const path: Vec[] = [];
  for (let { x, y } = from; ; ) {
    x += dx;
    y += dy;
    if (x < 0 || y < 0 || x >= w || y >= h || solid[tileIndex(x, y)] === 1) return path;
    path.push({ x, y });
    if (!icy[tileIndex(x, y)]) return path;
  }
}
const icyTiles = (state: FightState) => {
  const icy = new Uint8Array(GRID_W * GRID_H);
  for (const f of state.floor) if (f.kind === 'ice') icy[tileIndex(f.x, f.y)] = 1;
  return icy;
};

/** Every way to go on over ice or plates from where the player is: the tiles passed, up to where they stop. */
export function ways(state: FightState, player: Vec): Vec[][] {
  const { puzzle } = state;
  // Ice stays slippery once the door is open.
  if (!puzzle || (puzzle.solved && puzzle.kind !== 'ice')) return [];
  const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
  if (puzzle.kind === 'ice') {
    const [solid, icy] = [cratesOnly(state), icyTiles(state)];
    // Between two tiles that are not icy they simply walk.
    return sides.map(([dx, dy]) => slide(solid, icy, state.w, state.h, player, dx, dy)).filter((path) => path.length && (icy[tileIndex(path[0]!.x, path[0]!.y)] || icy[tileIndex(player.x, player.y)]));
  }
  if (puzzle.kind !== 'circuit') return [];
  const last = puzzle.lit.at(-1);
  if (last !== undefined && !same(puzzle.plates[last]!, player)) return [];
  return puzzle.plates.filter((p, i) => distance(p, player) === 1 && !puzzle.lit.includes(i)).map((p) => [p]);
}

/** Closes tiles to walking that can only be crossed by solving the puzzle. */
export function closeOff(state: FightState, player: Vec, tiles: Uint8Array): void {
  const { puzzle } = state;
  if (puzzle?.kind === 'ice') icyTiles(state).forEach((ice, i) => ice && (tiles[i] = 1));
  if (puzzle?.kind !== 'circuit' || puzzle.solved) return;
  for (const p of puzzle.plates) tiles[tileIndex(p.x, p.y)] = 1;
  // Nobody steps off half way.
  if (puzzle.plates.some((p) => same(p, player))) tiles.fill(1);
}

/**
 * Whether a solved room leaves somebody with no way to any door, now that nothing can be pushed any more. They may then
 * climb over the crates and walk on the ice, or their run would end there.
 */
export function boxedIn(state: FightState, player: Vec): boolean {
  if (!state.puzzle?.solved || state.status !== 'exploring') return false;
  const solid = cratesOnly(state);
  const icy = state.puzzle.kind === 'ice' ? icyTiles(state) : null;
  const seen = new Set([tileIndex(player.x, player.y)]);
  // The list grows as it is walked, until every tile that can be stopped on is in it.
  const todo: Vec[] = [player];
  for (const at of todo) {
    if (state.exits.some((e) => e.tiles.some((t) => same(t, at)))) return false;
    const next = ways(state, at).map((path) => path.at(-1)!);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const [x, y] = [at.x + dx, at.y + dy];
      if (x >= 0 && y >= 0 && x < state.w && y < state.h && !solid[tileIndex(x, y)] && !icy?.[tileIndex(x, y)] && !icy?.[tileIndex(at.x, at.y)]) next.push({ x, y });
    }
    for (const t of next) {
      const i = tileIndex(t.x, t.y);
      if (seen.has(i)) continue;
      seen.add(i);
      todo.push(t);
    }
  }
  return true;
}

function isSolved(state: FightState, puzzle: Puzzle): boolean {
  if (puzzle.kind === 'crates') return puzzle.plates.every((p) => state.crates.some((c) => c.loose && same(c, p)));
  if (puzzle.kind === 'mirrors') return allArrive(puzzle.beams, state.crates, state.w, state.h);
  if (puzzle.kind === 'lamps') return state.crates.every((c) => c.lamp !== false);
  return puzzle.lit.length === puzzle.plates.length;
}

/** Why a crate cannot be pushed away from the player, or null if it can. */
export function cannotPush(state: FightState, player: Vec, crate: Crate): string | null {
  if (distance(player, crate) !== 1) return 'Stand right beside it to push it away from you';
  const to = { x: 2 * crate.x - player.x, y: 2 * crate.y - player.y };
  if (to.x < 0 || to.y < 0 || to.x >= state.w || to.y >= state.h || cratesOnly(state)[tileIndex(to.x, to.y)]) return 'It will not go that way';
  if (state.players.some((p) => p.hp > 0 && same(p, to))) return 'Someone is in the way';
  return null;
}

/** Why a mirror cannot be turned, or a lamp pressed, or null if it can. */
export const cannotTurn = (player: Vec, crate: Crate) => (touching(player, crate) ? null : crate.mirror ? 'Stand beside it to turn it' : 'Stand beside it to press it');

/** Steps still to take before hints are free in this room. */
export const untilFree = ({ kind, tried = 0 }: Puzzle) => Math.max(0, (kind === 'circuit' ? STUCK.circuit : STUCK.steps) - tried);

/**
 * Carries out an action on the puzzle. `state` is a copy that may be changed, but the lists in it may not.
 * Returns the reason if it is not possible.
 */
export function solve(state: FightState, player: Player, a: Record<string, unknown>, events: GameEvent[]): string | null {
  if (state.puzzle!.solved) return step(state, player, a, events);
  const reason = step(state, player, a, events);
  if (reason === null && a.type !== 'undo' && a.type !== 'reset') state.puzzle = { ...state.puzzle!, tried: (state.puzzle!.tried ?? 0) + 1 };
  if (state.goal?.status === 'open') state.goal = { ...state.goal, done: taken(state.puzzle!) };
  return reason;
}

function step(state: FightState, player: Player, a: Record<string, unknown>, events: GameEvent[]): string | null {
  const puzzle = state.puzzle!;
  if (puzzle.solved && (a.type !== 'step' || puzzle.kind !== 'ice')) return 'The door is already open';
  if (a.type === 'step') {
    if (!('lit' in puzzle)) return 'There is nothing to step on';
    const path = ways(state, player).find((p) => p.at(-1)!.x === a.x && p.at(-1)!.y === a.y);
    if (!path) return puzzle.kind === 'ice' ? 'You would not stop there' : puzzle.lit.length ? 'The line has to go on from where it ends' : 'Stand beside it to step on it';
    const end = path.at(-1)!;
    if (puzzle.solved) {
      // Only sliding about: it counts for nothing, and whoever does it is no longer waiting to leave.
      Object.assign(player, { x: end.x, y: end.y, leaving: null });
      events.push({ type: 'step', id: player.id, path, lit: puzzle.lit });
      return null;
    }
    const plate = puzzle.plates.findIndex((p) => same(p, end));
    const next = remember(puzzle, -1, player) as typeof puzzle;
    if (plate >= 0 && !puzzle.lit.includes(plate)) next.lit = [...puzzle.lit, plate];
    state.puzzle = next;
    player.x = end.x;
    player.y = end.y;
    events.push({ type: 'step', id: player.id, path, lit: next.lit });
    if (isSolved(state, next)) finish(state, next, events);
    return null;
  }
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
      if (!crate || (!crate.mirror && crate.lamp === undefined)) return 'That does not turn';
      const reason = cannotTurn(player, crate);
      if (reason) return reason;
      state.puzzle = remember(puzzle, index, player);
      state.crates = turned(state.crates, index);
      events.push({ type: 'turn', id: player.id, crate: index, crates: state.crates });
    }
    if (isSolved(state, state.puzzle)) finish(state, state.puzzle, events);
    return null;
  }
  if (a.type === 'undo') {
    const last = puzzle.log.at(-1);
    if (!last) return puzzle.dropped ? 'Only the last step can be undone' : 'Nothing to undo';
    const crate = state.crates[last.crate];
    if (!crate) {
      const walker = state.players.find((p) => p.id === last.by);
      if (walker) Object.assign(walker, { x: last.x, y: last.y });
    } else if (crate.loose) {
      // The crate goes back to where its pusher stepped, so that player has to step back too.
      const pusher = state.players.find((p) => p.id === last.by);
      const back = { x: last.x + Math.sign(crate.x - last.x), y: last.y + Math.sign(crate.y - last.y) };
      if (state.players.some((p) => p !== pusher && p.hp > 0 && same(p, back))) return 'Someone is in the way';
      if (pusher) Object.assign(pusher, { x: last.x, y: last.y });
      state.crates = state.crates.map((c, i) => (i === last.crate ? { ...c, ...back } : c));
    } else state.crates = turned(state.crates, last.crate);
    // It still counts as a step.
    state.puzzle = { ...puzzle, log: [], dropped: taken(puzzle), ...(last.lit && { lit: last.lit }) };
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
    state.puzzle = { ...puzzle, log: [], dropped, ...('lit' in puzzle && { lit: [] }) };
  }
  events.push({ type: 'rewind', id: player.id, crates: state.crates, lit: litOf(state.puzzle), players: state.players.map(({ id, x, y }) => ({ id, x, y })) });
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
