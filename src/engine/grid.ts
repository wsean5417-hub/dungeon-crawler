import { GRID_H, GRID_W, WEAPONS } from './balance';
import type { Dir, FightState, Unit, Vec } from './types';

const SIZE = GRID_W * GRID_H;
export const UNREACHED = 255;

export const tileIndex = (x: number, y: number) => y * GRID_W + x;
export const inBounds = (x: number, y: number) => x >= 0 && y >= 0 && x < GRID_W && y < GRID_H;
/** True for the 8 squares around a unit, which is as far as any melee weapon reaches. */
export const touching = (a: Vec, b: Vec) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) === 1;
/** Steps between two tiles, which is also how gun range is counted. */
export const distance = (a: Vec, b: Vec) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** Tiles that stop movement. Once a room is clear, players can pass each other, so nobody can block the way out. */
export function blockedTiles(state: FightState, ignore?: Unit): Uint8Array {
  const blocked = cratesOnly(state);
  for (const p of state.players) if (p !== ignore && state.status !== 'exploring') blocked[tileIndex(p.x, p.y)] = 1;
  for (const e of state.enemies) if (e !== ignore) blocked[tileIndex(e.x, e.y)] = 1;
  return blocked;
}

export function cratesOnly(state: FightState): Uint8Array {
  const blocked = new Uint8Array(SIZE);
  for (const c of state.crates) blocked[tileIndex(c.x, c.y)] = 1;
  return blocked;
}

/** Steps from `from` to every tile, up to `limit`. Unreached tiles hold UNREACHED. */
export function distanceField(from: Vec, blocked: Uint8Array, limit = UNREACHED - 1): Uint8Array {
  const dist = new Uint8Array(SIZE).fill(UNREACHED);
  const queue = [tileIndex(from.x, from.y)];
  dist[queue[0]!] = 0;
  for (let head = 0; head < queue.length; head++) {
    const at = queue[head]!;
    const next = dist[at]! + 1;
    if (next > limit) break;
    const x = at % GRID_W;
    const y = (at - x) / GRID_W;
    for (const [dx, dy] of DIRS) {
      if (!inBounds(x + dx, y + dy)) continue;
      const to = tileIndex(x + dx, y + dy);
      if (blocked[to] || dist[to] !== UNREACHED) continue;
      dist[to] = next;
      queue.push(to);
    }
  }
  return dist;
}

/** Walks a distance field back from `to`. Returns the tiles stepped on, excluding the start. */
export function pathTo(dist: Uint8Array, to: Vec): Vec[] {
  const path: Vec[] = [];
  let { x, y } = to;
  let steps = dist[tileIndex(x, y)]!;
  if (steps === UNREACHED) return path;
  while (steps > 0) {
    path.push({ x, y });
    steps--;
    for (const [dx, dy] of DIRS) {
      if (inBounds(x + dx, y + dy) && dist[tileIndex(x + dx, y + dy)] === steps) {
        x += dx;
        y += dy;
        break;
      }
    }
  }
  return path.reverse();
}

export const FACING: Record<Dir, readonly [dx: number, dy: number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** The tiles covered by someone ready to fire: one tile wide in front of them, then widening, as far as the handgun reaches. */
export function cone(from: Vec, dir: Dir): Vec[] {
  const [dx, dy] = FACING[dir];
  const tiles: Vec[] = [];
  for (let ahead = 1; ahead <= WEAPONS.gun.range; ahead++) {
    const wide = Math.min(ahead - 1, WEAPONS.gun.range - ahead);
    for (let side = -wide; side <= wide; side++) {
      const t = { x: from.x + dx * ahead + dy * side, y: from.y + dy * ahead + dx * side };
      if (inBounds(t.x, t.y)) tiles.push(t);
    }
  }
  return tiles;
}

/** True when a crate touching the target stands between it and the shooter. */
export function inCover(crates: Uint8Array, shooter: Vec, target: Vec): boolean {
  const dx = shooter.x - target.x;
  const dy = shooter.y - target.y;
  const crateAt = (x: number, y: number) => inBounds(x, y) && crates[tileIndex(x, y)] === 1;
  // At point-blank range nothing fits between the two.
  if (Math.abs(dx) + Math.abs(dy) < 2) return false;
  if (dx !== 0 && Math.abs(dx) >= Math.abs(dy) && crateAt(target.x + Math.sign(dx), target.y)) return true;
  return dy !== 0 && Math.abs(dy) >= Math.abs(dx) && crateAt(target.x, target.y + Math.sign(dy));
}
