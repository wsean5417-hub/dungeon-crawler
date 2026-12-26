import { GRID_H, GRID_W } from './balance';
import { beam, flipped } from './puzzle';
import type { FightState, Player, Vec } from './types';

/** What to do next: stand on one tile, and push or turn what is on the other. */
export interface Step {
  stand: Vec;
  at: Vec;
}

const SIZE = GRID_W * GRID_H;
const index = (x: number, y: number) => y * GRID_W + x;
const vec = (i: number): Vec => ({ x: i % GRID_W, y: Math.floor(i / GRID_W) });
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Every tile that can be walked to, and the lowest of them, which stands for the whole area. */
function area(from: number, solid: Uint8Array): { reach: Uint8Array; name: number } {
  const reach = new Uint8Array(SIZE);
  reach[from] = 1;
  const queue = [from];
  let name = from;
  for (const i of queue) {
    if (i < name) name = i;
    const x = i % GRID_W;
    for (const next of [x ? i - 1 : -1, x < GRID_W - 1 ? i + 1 : -1, i - GRID_W, i + GRID_W]) {
      if (next < 0 || next >= SIZE || solid[next] || reach[next]) continue;
      reach[next] = 1;
      queue.push(next);
    }
  }
  return { reach, name };
}

/** The first step of a shortest way to solve the room from here, or null if there is none any more. */
export function nextStep(state: FightState, player: Player): Step | null {
  return state.puzzle?.kind === 'mirrors' ? nextTurn(state, player) : nextPush(state, player);
}

function solidTiles({ w, h, crates }: FightState, loose: boolean): Uint8Array {
  const solid = new Uint8Array(SIZE);
  for (let i = 0; i < SIZE; i++) if (i % GRID_W >= w || i >= h * GRID_W) solid[i] = 1;
  for (const c of crates) if (loose || !c.loose) solid[index(c.x, c.y)] = 1;
  return solid;
}

function nextPush(state: FightState, player: Player): Step | null {
  if (state.puzzle?.kind !== 'crates') return null;
  const walls = solidTiles(state, false);
  const plates = state.puzzle.plates.map((p) => index(p.x, p.y));
  interface Node {
    loose: number[];
    at: number;
    first: Step | null;
  }
  const seen = new Set<string>();
  const queue: Node[] = [{ loose: state.crates.filter((c) => c.loose).map((c) => index(c.x, c.y)), at: index(player.x, player.y), first: null }];
  for (const { loose, at, first } of queue) {
    if (first && plates.every((p) => loose.includes(p))) return first;
    const solid = walls.slice();
    for (const i of loose) solid[i] = 1;
    const { reach, name } = area(at, solid);
    const key = `${loose.slice().sort((a, b) => a - b)}|${name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    loose.forEach((crate, n) => {
      const { x, y } = vec(crate);
      for (const [dx, dy] of SIDES) {
        const [sx, sy, tx, ty] = [x - dx, y - dy, x + dx, y + dy];
        if (sx < 0 || sy < 0 || sx >= state.w || sy >= state.h || tx < 0 || ty < 0 || tx >= state.w || ty >= state.h) continue;
        if (!reach[index(sx, sy)] || solid[index(tx, ty)]) continue;
        const next = loose.slice();
        next[n] = index(tx, ty);
        queue.push({ loose: next, at: crate, first: first ?? { stand: { x: sx, y: sy }, at: { x, y } } });
      }
    });
  }
  return null;
}

function nextTurn(state: FightState, player: Player): Step | null {
  if (state.puzzle?.kind !== 'mirrors') return null;
  const { to } = state.puzzle;
  const { reach } = area(index(player.x, player.y), solidTiles(state, true));
  /** A tile beside each mirror to turn it from. Those that cannot be reached are left alone. */
  const mirrors: Step[] = [];
  for (const c of state.crates) {
    if (!c.mirror) continue;
    let stand: Vec | null = null;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const [x, y] = [c.x + dx, c.y + dy];
      if (x < 0 || y < 0 || x >= state.w || y >= state.h || !reach[index(x, y)]) continue;
      // Where they already stand is best of all, and straight beside it looks better than a corner.
      if (!stand || (x === player.x && y === player.y) || (!dx !== !dy && !(stand.x === player.x && stand.y === player.y))) stand = { x, y };
    }
    if (stand) mirrors.push({ stand, at: { x: c.x, y: c.y } });
  }
  let best: { turns: number; step: Step } | null = null;
  for (let set = 1; set < 1 << mirrors.length; set++) {
    const chosen = mirrors.filter((_, i) => (set >> i) & 1);
    if (best && chosen.length >= best.turns) continue;
    const crates = state.crates.map((c) => (chosen.some(({ at }) => at.x === c.x && at.y === c.y) ? flipped(c) : c));
    const end = beam({ ...state, crates }).at(-1)!;
    if (end.x !== to.x || end.y !== to.y) continue;
    const far = ({ stand }: Step) => Math.abs(stand.x - player.x) + Math.abs(stand.y - player.y);
    best = { turns: chosen.length, step: chosen.reduce((a, b) => (far(b) < far(a) ? b : a)) };
  }
  return best && best.step;
}
