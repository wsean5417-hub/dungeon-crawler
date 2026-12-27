/** Where the Warden's shield goes when he throws it: off walls and crates, and home to his arm. */
import { cratesOnly, inRoom, tileIndex } from './grid';
import { has, same, standing } from './tricks';
import type { Enemy, FightState, Player, Vec } from './types';

export interface Flight {
  /** Every tile it passes over, there and back. */
  tiles: Vec[];
  /** Where it bounces, in fractions of tiles. */
  bounces: Vec[];
}

/** The most bounces, and how many tiles it covers before it turns for home. */
const MOST = 3;
const REACH = 15;
/** Only whole numbers, so that every computer works out the same flight. */
const WAYS: Vec[] = [];
for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) if (Math.max(Math.abs(x), Math.abs(y)) === 7) WAYS.push({ x, y });
/** A tile counts once the shield crosses at least this much of it, not when it only clips a corner. */
const CROSSED = 0.35;

/** The flight that hits `target`, with as many others and as many bounces as it can. It can go round cover. Null if there is none. */
export function ricochet(state: FightState, me: Enemy, target: Player): Flight | null {
  const crates = cratesOnly(state);
  const solid = (x: number, y: number) => !inRoom(state, x, y) || crates[tileIndex(x, y)] === 1;
  const team = standing(state);
  let found: Flight | null = null;
  let most = 0;
  // Never over his shoulder: he throws the way he faces, and the walls do the rest.
  const { x: fx, y: fy } = me.facing!;
  const forward = ({ x, y }: Vec) => Math.abs(x * fy - y * fx) <= 2 * (x * fx + y * fy);
  for (const way of [...team.map((p) => ({ x: p.x - me.x, y: p.y - me.y })), ...WAYS].filter(forward)) {
    for (const flight of flights(me, way, solid)) {
      if (!has(flight.tiles, target)) continue;
      const score = team.filter((p) => has(flight.tiles, p)).length * 100 + clear(flight.bounces) * 5 - flight.tiles.length;
      if (found && score <= most) continue;
      found = flight;
      most = score;
    }
  }
  return found;
}

/** How many bounces are far enough apart to see. Two in the same corner look like one. */
const clear = (bounces: Vec[]) => bounces.filter((b, i) => !i || Math.hypot(b.x - bounces[i - 1]!.x, b.y - bounces[i - 1]!.y) > 1.5).length;

/** Throws it one way, and turns for home after the first bounce, the second, or the third. */
function flights(me: Vec, way: Vec, solid: (x: number, y: number) => boolean): Flight[] {
  const list: Flight[] = [];
  const long = Math.hypot(way.x, way.y);
  let [dx, dy] = [way.x / long, way.y / long];
  let tile: Vec = { x: me.x, y: me.y };
  // Tiles have their middle at a whole number.
  let [x, y] = [me.x, me.y];
  let gone = 0;
  const tiles: Vec[] = [];
  const bounces: Vec[] = [];
  while (gone < REACH && bounces.length < MOST) {
    const toX = dx ? (tile.x + Math.sign(dx) / 2 - x) / dx : Infinity;
    const toY = dy ? (tile.y + Math.sign(dy) / 2 - y) / dy : Infinity;
    const step = Math.min(toX, toY);
    if (step >= CROSSED && !same(tile, me) && !has(tiles, tile)) tiles.push(tile);
    x += dx * step;
    y += dy * step;
    gone += step;
    const [sx, sy] = [toX - step < 1e-9 ? Math.sign(dx) : 0, toY - step < 1e-9 ? Math.sign(dy) : 0];
    let [flipX, flipY] = [sx !== 0 && solid(tile.x + sx, tile.y), sy !== 0 && solid(tile.x, tile.y + sy)];
    // Right into a corner that sticks out.
    if (sx && sy && !flipX && !flipY && solid(tile.x + sx, tile.y + sy)) flipX = flipY = true;
    if (flipX || flipY) {
      bounces.push({ x, y });
      if (flipX) dx = -dx;
      if (flipY) dy = -dy;
      list.push({ tiles: [...tiles, ...home(tile, me).filter((t) => !solid(t.x, t.y) && !has(tiles, t))], bounces: [...bounces] });
    }
    tile = { x: tile.x + (flipX ? 0 : sx), y: tile.y + (flipY ? 0 : sy) };
    // Back in his own hands.
    if (same(tile, me)) break;
  }
  return list;
}

/** Straight back to him, over everything. */
function home(from: Vec, me: Vec): Vec[] {
  const far = Math.max(Math.abs(me.x - from.x), Math.abs(me.y - from.y));
  return Array.from({ length: Math.max(0, far - 1) }, (_, i) => ({ x: from.x + Math.round(((me.x - from.x) * (i + 1)) / far), y: from.y + Math.round(((me.y - from.y) * (i + 1)) / far) }));
}
