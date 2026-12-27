import { ENEMY, GRID_H, GRID_W, NOTICE, PATROL, WEAPONS } from './balance';
import type { Crate, Enemy, FightState, Player, Unit, Vec } from './types';

const SIZE = GRID_W * GRID_H;
export const UNREACHED = 255;

export const tileIndex = (x: number, y: number) => y * GRID_W + x;
export const inBounds = (x: number, y: number) => x >= 0 && y >= 0 && x < GRID_W && y < GRID_H;
/** True for the 8 squares around a tile. */
export const touching = (a: Vec, b: Vec) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) === 1;
/** True if both ways round the corner between two diagonal neighbours are blocked. `tiles` comes from `ground`. */
export const pinched = (tiles: Uint8Array, a: Vec, b: Vec) =>
  a.x !== b.x && a.y !== b.y && tiles[tileIndex(a.x, b.y)] === 1 && tiles[tileIndex(b.x, a.y)] === 1;
/** Whether a melee weapon reaches from one tile to another: any of the 8 around, but not through a gap nobody could walk through. */
export const strikes = (tiles: Uint8Array, a: Vec, b: Vec) => touching(a, b) && !pinched(tiles, a, b);
/** Steps between two tiles, which is also how gun range is counted. */
export const distance = (a: Vec, b: Vec) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** True inside this room. */
export const inRoom = (state: FightState, x: number, y: number) => x >= 0 && y >= 0 && x < state.w && y < state.h;

/** Tiles that stop movement. Once a room is clear, players can pass each other, so nobody can block the way out. Players also walk over whatever is under the ground. */
export function blockedTiles(state: FightState, ignore?: Unit): Uint8Array {
  const blocked = ground(state);
  for (const p of state.players) if (p !== ignore && state.status !== 'exploring') blocked[tileIndex(p.x, p.y)] = 1;
  for (const e of state.enemies) if (e !== ignore && !(e.burrowed && ignore?.kind === 'player')) blocked[tileIndex(e.x, e.y)] = 1;
  return blocked;
}

/** Crates, and everything outside the room. */
export function cratesOnly(state: FightState): Uint8Array {
  const blocked = new Uint8Array(SIZE);
  for (let i = 0; i < SIZE; i++) if (!inRoom(state, i % GRID_W, Math.floor(i / GRID_W))) blocked[i] = 1;
  for (const c of state.crates) blocked[tileIndex(c.x, c.y)] = 1;
  return blocked;
}

/** Marks a tile that takes two steps to enter, where 1 marks one that cannot be entered at all. */
export const SLOW = 2;

/** Everything in the room that affects walking, apart from units: crates, barrels, ice and quicksand. */
export function ground(state: FightState): Uint8Array {
  const tiles = cratesOnly(state);
  for (const f of state.floor) if (f.kind === 'ice' || f.kind === 'sand') tiles[tileIndex(f.x, f.y)] = SLOW;
  for (const b of state.barrels) tiles[tileIndex(b.x, b.y)] = 1;
  return tiles;
}

/** Steps from `from` to every tile, up to `limit`. Unreached tiles hold UNREACHED. */
export function distanceField(from: Vec, blocked: Uint8Array, limit = UNREACHED - 1): Uint8Array {
  const dist = new Uint8Array(SIZE).fill(UNREACHED);
  const start = tileIndex(from.x, from.y);
  dist[start] = 0;
  /** Tiles to look at now, one step later, and two. */
  let [now, soon, later]: number[][] = [[start], [], []];
  for (let steps = 0; now!.length || soon!.length; steps++) {
    for (const at of now!) {
      if (dist[at] !== steps) continue;
      const x = at % GRID_W;
      for (let i = 0; i < 4; i++) {
        const to = i === 0 ? at + 1 : i === 1 ? at - 1 : i === 2 ? at + GRID_W : at - GRID_W;
        if (to < 0 || to >= SIZE || (i === 0 && x === GRID_W - 1) || (i === 1 && x === 0) || blocked[to] === 1) continue;
        const slow = blocked[to] === SLOW;
        const next = steps + (slow ? 2 : 1);
        if (next > limit || next >= dist[to]!) continue;
        dist[to] = next;
        (slow ? later : soon)!.push(to);
      }
    }
    [now, soon, later] = [soon, later, []];
  }
  return dist;
}

/** Walks a distance field back from `to`, given the same tiles it was made with. Returns the tiles stepped on, excluding the start. */
export function pathTo(dist: Uint8Array, to: Vec, blocked: Uint8Array): Vec[] {
  const path: Vec[] = [];
  let { x, y } = to;
  let steps = dist[tileIndex(x, y)]!;
  if (steps === UNREACHED) return path;
  while (steps > 0) {
    path.push({ x, y });
    steps -= blocked[tileIndex(x, y)] === SLOW ? 2 : 1;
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

/** True unless a tall crate stands on the straight line between two tiles. The same in both directions. */
export function sees(state: FightState, a: Vec, b: Vec): boolean {
  // Always measured from the same end, so rounding cannot make one side see and not the other.
  const [p, q] = tileIndex(a.x, a.y) < tileIndex(b.x, b.y) ? [a, b] : [b, a];
  const { tall, gaps } = walls(state.crates);
  return !tall.some((c) => crosses(p, q, c)) && !gaps.some(([c, d]) => cuts(p, q, c, d));
}

const known = new WeakMap<Crate[], { tall: Crate[]; gaps: [Crate, Crate][] }>();
/** What stops shots: tall crates, and the gap between two that touch corner to corner. The list is replaced whenever a crate changes, so it is worked out once for each. */
function walls(crates: Crate[]) {
  let found = known.get(crates);
  if (!found) {
    const tall = crates.filter((c) => c.tall);
    const gaps = tall.flatMap((c, i) => tall.slice(i + 1).filter((d) => c.x !== d.x && c.y !== d.y && touching(c, d)).map((d): [Crate, Crate] => [c, d]));
    known.set(crates, (found = { tall, gaps }));
  }
  return found;
}

/** Whether the line from `a` to `b` crosses the one from `c` to `d`. */
function cuts(a: Vec, b: Vec, c: Vec, d: Vec): boolean {
  const side = (p: Vec, q: Vec, t: Vec) => Math.sign((q.x - p.x) * (t.y - p.y) - (q.y - p.y) * (t.x - p.x));
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

/** Whether the line between two tile centres passes through a crate, with its corners shaved off a little. */
function crosses(a: Vec, b: Vec, crate: Vec): boolean {
  let enter = 0;
  let leave = 1;
  for (const axis of ['x', 'y'] as const) {
    const step = b[axis] - a[axis];
    const near = crate[axis] - 0.4 - a[axis];
    const far = crate[axis] + 0.4 - a[axis];
    if (step === 0) {
      if (near > 0 || far < 0) return false;
      continue;
    }
    enter = Math.max(enter, Math.min(near / step, far / step));
    leave = Math.min(leave, Math.max(near / step, far / step));
  }
  return enter < leave;
}

/** Has not noticed anyone yet. */
export const unaware = (state: FightState, enemy: Enemy): boolean => state.alertedAt === null || enemy.unaware === true;

/** Tiles where a player would be noticed by someone who has not done so yet. */
export function noticed(state: FightState, player?: Player): Uint8Array {
  const zone = new Uint8Array(SIZE);
  const eyes = state.enemies.filter((e) => unaware(state, e));
  if (!eyes.length) return zone;
  for (let y = 0; y < state.h; y++) {
    for (let x = 0; x < state.w; x++) {
      if (eyes.some((e) => spots(state, e, { x, y }, player))) zone[tileIndex(x, y)] = 1;
    }
  }
  return zone;
}

/** Those who would notice a player on one of those tiles. */
export const spotters = (state: FightState, player: Player, tiles: Vec[]): Enemy[] => state.enemies.filter((e) => unaware(state, e) && tiles.some((t) => spots(state, e, t, player)));

const spots = (state: FightState, eye: Vec, tile: Vec, player?: Player) => distance(eye, tile) <= (player?.stats.notice ?? NOTICE) && sees(state, eye, tile) && !inCover(cratesOnly(state), eye, tile);

/** Tiles that are safe now, but where an enemy's next step could notice a player. */
export function risky(state: FightState, player?: Player): Uint8Array {
  const zone = new Uint8Array(SIZE);
  const eyes = state.enemies.filter((e) => unaware(state, e)).flatMap((e) => patrolSteps(state, e));
  if (!eyes.length) return zone;
  const now = noticed(state, player);
  for (let y = 0; y < state.h; y++) {
    for (let x = 0; x < state.w; x++) {
      const i = tileIndex(x, y);
      if (!now[i] && eyes.some((eye) => spots(state, eye, { x, y }, player))) zone[i] = 1;
    }
  }
  return zone;
}

/** The tiles an enemy who has noticed nobody could wander to next. */
export function patrolSteps(state: FightState, enemy: Enemy): Vec[] {
  if (enemy.asleep || !ENEMY[enemy.kind].move) return [];
  const blocked = blockedTiles(state, enemy);
  return DIRS.map(([dx, dy]) => ({ x: enemy.x + dx, y: enemy.y + dy })).filter(
    (t) => inRoom(state, t.x, t.y) && blocked[tileIndex(t.x, t.y)] !== 1 && distance(t, enemy.post) <= PATROL,
  );
}

/** The direction from one tile to another in lowest terms, so that the same angle always looks the same. */
export function heading(from: Vec, to: Vec): Vec {
  const [x, y] = [to.x - from.x, to.y - from.y];
  let [a, b] = [Math.abs(x), Math.abs(y)];
  while (b) [a, b] = [b, a % b];
  return { x: x / (a || 1), y: y / (a || 1) };
}

/** Whether someone ready to fire covers a tile: within 45 degrees of where they aim, as far as the handgun reaches. */
export function covers(state: FightState, from: Vec, dir: Vec, tile: Vec, range: number = WEAPONS.gun.range): boolean {
  const [x, y] = [tile.x - from.x, tile.y - from.y];
  const along = x * dir.x + y * dir.y;
  return (
    along > 0 &&
    distance(from, tile) <= range &&
    2 * along * along > (x * x + y * y) * (dir.x * dir.x + dir.y * dir.y) &&
    inRoom(state, tile.x, tile.y) &&
    sees(state, from, tile)
  );
}

/** Every tile covered by someone ready to fire. */
export function cone(state: FightState, from: Vec, dir: Vec, range: number = WEAPONS.gun.range): Vec[] {
  const tiles: Vec[] = [];
  for (let y = from.y - range; y <= from.y + range; y++) {
    for (let x = from.x - range; x <= from.x + range; x++) if (covers(state, from, dir, { x, y }, range)) tiles.push({ x, y });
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
  if (dy !== 0 && Math.abs(dy) >= Math.abs(dx) && crateAt(target.x, target.y + Math.sign(dy))) return true;
  // One at the corner, as long as the shot goes over the middle of it and does not just clip it.
  const past = Math.abs(Math.abs(dx) - Math.abs(dy)) / Math.hypot(dx, dy);
  return dx !== 0 && dy !== 0 && past < 0.4 && crateAt(target.x + Math.sign(dx), target.y + Math.sign(dy));
}
