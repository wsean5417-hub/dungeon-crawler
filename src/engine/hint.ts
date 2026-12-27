/** Works out the shortest way to solve a puzzle room, for hints and for checking layouts. */
import { GRID_H, GRID_W } from './balance';
import { cratesOnly, tileIndex } from './grid';
import { allArrive, flipped, slide, wired } from './puzzle';
import type { FightState, Player, Vec } from './types';

/** What to do next: stand on one tile, and push, turn, press or go to the other. */
export interface Step {
  stand: Vec;
  at: Vec;
}

const SIZE = GRID_W * GRID_H;
/** For tiles that a crate can never get to a plate from. */
const NEVER = 255;
const vec = (i: number): Vec => ({ x: i % GRID_W, y: Math.floor(i / GRID_W) });
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** The tile next to one, or -1 outside the grid. */
const beside = (i: number, dx: number, dy: number) => {
  const x = (i % GRID_W) + dx;
  const y = Math.floor(i / GRID_W) + dy;
  return x < 0 || y < 0 || x >= GRID_W || y >= GRID_H ? -1 : y * GRID_W + x;
};
const NEXT = Array.from({ length: SIZE }, (_, i) => SIDES.map(([dx, dy]) => beside(i, dx, dy)));

const queue = new Int16Array(SIZE);
/** Marks every tile that can be walked to, and returns the lowest of them, which stands for the whole area. */
function flood(from: number, solid: Uint8Array, reach: Uint8Array): number {
  reach.fill(0);
  reach[from] = 1;
  let name = from;
  let tail = 1;
  queue[0] = from;
  for (let head = 0; head < tail; head++) {
    const i = queue[head]!;
    if (i < name) name = i;
    for (const n of NEXT[i]!) {
      if (n < 0 || solid[n] || reach[n]) continue;
      reach[n] = 1;
      queue[tail++] = n;
    }
  }
  return name;
}

/** Every step of a shortest way to solve the room from here, or null if there is none any more. */
export function solution(state: FightState, player: Player): Step[] | null {
  switch (state.puzzle?.kind) {
    case 'crates': return pushes(state, player);
    case 'mirrors':
    case 'lamps': return turns(state, player);
    case 'ice': return slides(state, player);
    case 'circuit': return line(state, player);
    default: return null;
  }
}
export const nextStep = (state: FightState, player: Player): Step | null => solution(state, player)?.[0] ?? null;

/** Follows the way back from the last step found to the first. */
function wayBack<T extends { from: T | null; step: Step | null }>(last: T): Step[] {
  const steps: Step[] = [];
  for (let n: T | null = last; n?.step; n = n.from) steps.unshift(n.step);
  return steps;
}

function pushes(state: FightState, player: Player): Step[] | null {
  if (state.puzzle?.kind !== 'crates') return null;
  const walls = cratesOnly({ ...state, crates: state.crates.filter((c) => !c.loose) });
  const plates = state.puzzle.plates.map((p) => tileIndex(p.x, p.y));
  // How many pushes a crate needs at least from each tile to each plate, found by pulling one back from there.
  const away = plates.map((plate) => {
    const far = new Uint8Array(SIZE).fill(NEVER);
    far[plate] = 0;
    const line = [plate];
    for (const i of line) for (const [dx, dy] of SIDES) {
      const near = beside(i, dx, dy);
      const hand = near < 0 ? -1 : beside(near, dx, dy);
      if (hand < 0 || walls[near] || walls[hand] || far[near] !== NEVER) continue;
      far[near] = far[i]! + 1;
      line.push(near);
    }
    return far;
  });
  /** The least it can still take: a crate of its own for every plate, as if none were in the way of another. */
  const least = (loose: number[], plate = 0, used = 0): number => {
    if (plate === plates.length) return 0;
    let best = Infinity;
    for (let n = 0; n < loose.length; n++) {
      const d = away[plate]![loose[n]!]!;
      if ((used >> n) & 1 || d >= best || d === NEVER) continue;
      best = Math.min(best, d + least(loose, plate + 1, used | (1 << n)));
    }
    return best;
  };
  interface Node { loose: number[]; at: number; done: number; from: Node | null; step: Step | null }
  const seen = new Set<number>();
  const solid = new Uint8Array(SIZE);
  const reach = new Uint8Array(SIZE);
  const start: Node = { loose: state.crates.filter((c) => c.loose).map((c) => tileIndex(c.x, c.y)), at: tileIndex(player.x, player.y), done: 0, from: null, step: null };
  // By how many pushes the whole way would take at least, so that the likeliest ones come first and the first answer is the shortest.
  const lists: Node[][] = [];
  const add = (node: Node) => {
    const whole = node.done + least(node.loose);
    if (whole < Infinity) (lists[whole] ??= []).push(node);
  };
  add(start);
  for (let whole = 0; whole < lists.length; whole++) while (lists[whole]?.length) {
    const node = lists[whole]!.pop()!;
    const { loose, at } = node;
    if (plates.every((p) => loose.includes(p))) return wayBack(node);
    solid.set(walls);
    for (const i of loose) solid[i] = 1;
    let key = flood(at, solid, reach);
    for (const i of loose.slice().sort((a, b) => a - b)) key = key * SIZE + i;
    if (seen.has(key)) continue;
    seen.add(key);
    for (let n = 0; n < loose.length; n++) for (const [dx, dy] of SIDES) {
      const crate = loose[n]!;
      const stand = beside(crate, -dx, -dy);
      const to = beside(crate, dx, dy);
      if (stand < 0 || to < 0 || !reach[stand] || solid[to]) continue;
      const next = loose.slice();
      next[n] = to;
      add({ loose: next, at: crate, done: node.done + 1, from: node, step: { stand: vec(stand), at: vec(crate) } });
    }
  }
  return null;
}

/** Mirrors and lamps: doing one twice changes nothing and the order does not matter, so only which ones counts. */
function turns(state: FightState, player: Player): Step[] | null {
  const { puzzle, crates, w, h } = state;
  const reach = new Uint8Array(SIZE);
  flood(tileIndex(player.x, player.y), cratesOnly(state), reach);
  /** A tile beside each to do it from. Those that cannot be reached are left alone. */
  const spots: Step[] = [];
  for (const c of crates) {
    if (!c.mirror && c.lamp === undefined) continue;
    let stand: Vec | null = null;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const [x, y] = [c.x + dx, c.y + dy];
      if (x < 0 || y < 0 || x >= w || y >= h || !reach[tileIndex(x, y)]) continue;
      // Where they already stand is best of all, and straight beside it looks better than a corner.
      if (!stand || (x === player.x && y === player.y) || (!dx !== !dy && !(stand.x === player.x && stand.y === player.y))) stand = { x, y };
    }
    if (stand) spots.push({ stand, at: { x: c.x, y: c.y } });
  }
  const lamps = crates.filter((c) => c.lamp !== undefined);
  const switches = spots.map(({ at }) => lamps.reduce((bits, l, i) => (wired(at, l) ? bits | (1 << i) : bits), 0));
  const off = lamps.reduce((bits, l, i) => (l.lamp ? bits : bits | (1 << i)), 0);
  const solves = (set: number) => {
    if (puzzle?.kind === 'mirrors') return allArrive(puzzle.beams, crates.map((c) => (spots.some(({ at }, i) => (set >> i) & 1 && at.x === c.x && at.y === c.y) ? flipped(c) : c)), w, h);
    let bits = off;
    for (let i = 0; set >> i; i++) if ((set >> i) & 1) bits ^= switches[i]!;
    return bits === 0;
  };
  let best: Step[] | null = null;
  for (let set = 0; set < 1 << spots.length; set++) {
    const chosen = spots.filter((_, i) => (set >> i) & 1);
    if ((!best || chosen.length < best.length) && solves(set)) best = chosen;
  }
  // The nearest first.
  const far = ({ stand }: Step) => Math.abs(stand.x - player.x) + Math.abs(stand.y - player.y);
  return best && best.sort((a, b) => far(a) - far(b));
}

function slides(state: FightState, player: Player): Step[] | null {
  const { puzzle, w, h } = state;
  if (puzzle?.kind !== 'ice') return null;
  const solid = cratesOnly(state);
  const icy = new Uint8Array(SIZE);
  for (const f of state.floor) if (f.kind === 'ice') icy[tileIndex(f.x, f.y)] = 1;
  const off = solid.map((s, i) => (s || icy[i] ? 1 : 0));
  const plates = puzzle.plates.map((p) => tileIndex(p.x, p.y));
  const all = (1 << plates.length) - 1;
  interface Node { at: number; lit: number; from: Node | null; step: Step | null }
  const list: Node[] = [{ at: tileIndex(player.x, player.y), lit: puzzle.lit.reduce((n, i) => n | (1 << i), 0), from: null, step: null }];
  const seen = new Set<number>();
  const reach = new Uint8Array(SIZE);
  for (const node of list) {
    if (node.lit === all) return wayBack(node);
    // Off the ice they walk wherever they like first.
    let name = node.at;
    if (icy[node.at]) reach.fill(0)[node.at] = 1;
    else name = flood(node.at, off, reach);
    const key = name * (all + 1) + node.lit;
    if (seen.has(key)) continue;
    seen.add(key);
    for (let i = 0; i < SIZE; i++) if (reach[i]) for (const [dx, dy] of SIDES) {
      const path = slide(solid, icy, w, h, vec(i), dx, dy);
      if (!path.length || (!icy[i] && !icy[tileIndex(path[0]!.x, path[0]!.y)])) continue;
      const end = tileIndex(path.at(-1)!.x, path.at(-1)!.y);
      const plate = plates.indexOf(end);
      list.push({ at: end, lit: plate < 0 ? node.lit : node.lit | (1 << plate), from: node, step: { stand: vec(i), at: vec(end) } });
    }
  }
  return null;
}

/** Gives up after trying this much, which none of the layouts comes near. */
const TRIES = 300_000;

/** One line over every plate that is not lit yet. */
function line(state: FightState, player: Player): Step[] | null {
  const { puzzle } = state;
  if (puzzle?.kind !== 'circuit') return null;
  const left = new Uint8Array(SIZE);
  puzzle.plates.forEach((p, i) => (left[tileIndex(p.x, p.y)] = puzzle.lit.includes(i) ? 0 : 1));
  const count = left.reduce((a, b) => a + b, 0);
  const path: number[] = [];
  const reach = new Uint8Array(SIZE);
  const shut = new Uint8Array(SIZE);
  let tries = 0;
  /** Whether what is left still hangs together, with at most one dead end, not counting the tile that comes next. */
  const hopeful = (at: number, remaining: number) => {
    let ends = 0;
    let some = -1;
    for (let i = 0; i < SIZE; i++) {
      shut[i] = left[i] ? 0 : 1;
      if (!left[i]) continue;
      some = i;
      let open = 0;
      let next = false;
      for (const n of NEXT[i]!) {
        if (n === at) next = true;
        else if (n >= 0 && left[n]) open++;
      }
      if (open + (next ? 1 : 0) < 2 && remaining > 1) ends++;
      if (ends > 1) return false;
    }
    flood(some, shut, reach);
    return reach.reduce((a, b) => a + b, 0) === remaining;
  };
  const go = (at: number, remaining: number): boolean => {
    path.push(at);
    left[at] = 0;
    if (!remaining) return true;
    if (++tries < TRIES && hopeful(at, remaining)) for (const n of NEXT[at]!) if (n >= 0 && left[n] && go(n, remaining - 1)) return true;
    path.pop();
    left[at] = 1;
    return false;
  };
  const steps = (stand: Vec): Step[] => path.map((i, n) => ({ stand: n ? vec(path[n - 1]!) : stand, at: vec(i) }));
  if (puzzle.lit.length) {
    const from = vec(tileIndex(player.x, player.y));
    const last = puzzle.plates[puzzle.lit.at(-1)!]!;
    if (last.x !== from.x || last.y !== from.y) return null;
    for (const n of NEXT[tileIndex(from.x, from.y)]!) if (n >= 0 && left[n] && go(n, count - 1)) return steps(from);
    return null;
  }
  const walls = cratesOnly(state);
  for (const p of puzzle.plates) walls[tileIndex(p.x, p.y)] = 1;
  const around = new Uint8Array(SIZE);
  flood(tileIndex(player.x, player.y), walls, around);
  for (const p of puzzle.plates) {
    const i = tileIndex(p.x, p.y);
    const stand = NEXT[i]!.find((n) => n >= 0 && around[n]);
    if (stand !== undefined && go(i, count - 1)) return steps(vec(stand));
  }
  return null;
}
