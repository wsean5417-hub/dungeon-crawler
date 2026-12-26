import { GRID_H, GRID_W } from './balance';
import { distanceField, tileIndex, UNREACHED } from './grid';
import { trace } from './puzzle';
import type { Crate, Exit, Vec } from './types';

/** A puzzle ready to be put in a room, with the fewest pushes or turns that solve it. */
export type Board = { crates: Crate[]; best: number } & (
  | { kind: 'crates'; plates: Vec[] }
  | { kind: 'mirrors'; from: Vec; dir: Vec; to: Vec }
);

interface Space {
  w: number;
  h: number;
  starts: Vec[];
  doors: Exit[];
  entry: number;
  roll: (n: number) => number;
}

const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Fewest pushes to solve, easiest and hardest, in early and late rooms. */
const PUSHES = { early: [4, 6], late: [7, 10] } as const;
/** Mirrors on the way and to spare, bounces needed, and fewest turns to solve. */
const TURNS = { early: { path: 3, spare: 2, turns: 2 }, late: { path: 5, spare: 2, turns: 3 } } as const;

/** Scatters low crates, which hide nothing behind them, and returns a way to pick other tiles that are still free. */
function scatter({ w, h, starts, doors, roll }: Space, blocks: number) {
  const taken = new Set([...starts, ...doors.flatMap((d) => d.tiles)].map((t) => tileIndex(t.x, t.y)));
  const crates: Crate[] = [];
  const pick = (margin: number): Vec => {
    for (;;) {
      const t = { x: margin + roll(w - 2 * margin), y: margin + roll(h - 2 * margin) };
      if (taken.has(tileIndex(t.x, t.y))) continue;
      taken.add(tileIndex(t.x, t.y));
      return t;
    }
  };
  while (crates.length < blocks) crates.push(pick(0));
  return { crates, pick, taken };
}

/** Whether every free tile can be walked to. */
function connected({ w, h, starts }: Space, crates: Vec[]): boolean {
  const blocked = walls(w, h, crates);
  const steps = distanceField(starts[0]!, blocked);
  return blocked.every((wall, i) => wall || steps[i] !== UNREACHED);
}

function walls(w: number, h: number, crates: Vec[]): Uint8Array {
  const blocked = new Uint8Array(GRID_W * GRID_H).fill(1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) blocked[tileIndex(x, y)] = 0;
  for (const c of crates) blocked[tileIndex(c.x, c.y)] = 1;
  return blocked;
}

/**
 * Two crates and two plates. Works backwards from the solved room, pulling crates instead of pushing them, which finds
 * every position that can be solved and the fewest pushes it takes.
 */
export function crateBoard(space: Space, late: boolean): Board {
  const { w, h, starts, doors, roll } = space;
  const [least, most] = PUSHES[late ? 'late' : 'early'];
  for (;;) {
    const { crates: blocks, pick } = scatter(space, 9);
    const plates = [pick(1), pick(1)];
    // With the crates in place, nobody may be cut off from the doors.
    if (!connected(space, blocks) || !connected(space, [...blocks, ...plates])) continue;
    const solid = new Uint8Array(w * h);
    for (const b of blocks) solid[b.y * w + b.x] = 1;
    // Crates may be pushed there, but do not start there. By the time a door opens they are all on plates.
    const doorway = new Uint8Array(w * h);
    for (const t of doors.flatMap((d) => d.tiles)) doorway[t.y * w + t.x] = 1;
    const [p, q] = plates.map((t) => t.y * w + t.x) as [number, number];

    const area = new Uint8Array(w * h);
    const queue = new Int16Array(w * h);
    /** Marks where a player can walk with the crates at `a` and `b`, and returns the first tile, which names the area. */
    const walk = (from: number, a: number, b: number): number => {
      area.fill(0);
      area[from] = 1;
      let first = from;
      let tail = 1;
      queue[0] = from;
      for (let head = 0; head < tail; head++) {
        const at = queue[head]!;
        if (at < first) first = at;
        const x = at % w;
        const y = (at - x) / w;
        for (const [dx, dy] of WAYS) {
          const [nx, ny] = [x + dx, y + dy];
          const n = ny * w + nx;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h || area[n] || solid[n] || n === a || n === b) continue;
          area[n] = 1;
          queue[tail++] = n;
        }
      }
      return first;
    };
    const size = w * h;
    const key = (a: number, b: number, first: number) => (Math.min(a, b) * size + Math.max(a, b)) * size + first;
    const home = starts.map((t) => t.y * w + t.x);
    const seen = new Set<number>();
    let layer: [a: number, b: number, from: number][] = [[p, q, walk(home[0]!, p, q)]];
    seen.add(key(...layer[0]!));
    const found: { at: [number, number]; best: number }[] = [];
    for (let best = 0; layer.length && best <= most; best++) {
      const next: typeof layer = [];
      for (const [a, b, from] of layer) {
        walk(from, a, b);
        if (best >= least && home.every((t) => area[t]) && ![a, b].some((c) => c === p || c === q || doorway[c])) found.push({ at: [a, b], best });
        const pulls: typeof layer = [];
        for (const [crate, other] of [[a, b], [b, a]] as const) {
          const x = crate % w;
          const y = (crate - x) / w;
          for (const [dx, dy] of WAYS) {
            const [ex, ey] = [x + 2 * dx, y + 2 * dy];
            const near = (y + dy) * w + x + dx;
            const end = ey * w + ex;
            if (ex < 0 || ey < 0 || ex >= w || ey >= h || !area[near] || solid[end] || end === other) continue;
            pulls.push([near, other, end]);
          }
        }
        for (const [c, d, end] of pulls) {
          const first = walk(end, c, d);
          const k = key(c, d, first);
          if (seen.has(k)) continue;
          seen.add(k);
          next.push([c, d, first]);
        }
      }
      layer = next;
    }
    if (!found.length) continue;
    const { at, best } = found[roll(found.length)]!;
    return { kind: 'crates', best, plates, crates: [...blocks, ...at.map((i): Crate => ({ x: i % w, y: Math.floor(i / w), loose: true }))] };
  }
}

/** A beam, a lamp, and mirrors with two settings each. Tries every setting, so the fewest turns are known for certain. */
export function mirrorBoard(space: Space, late: boolean): Board {
  const { w, h, roll } = space;
  const want = TURNS[late ? 'late' : 'early'];
  // Everyone came in by a door in the left wall. Neither end of the beam can be in it or against its frame, nor does the beam start out pointing at any door.
  const inEntry = (t: Vec) => t.x < 0 && Math.abs(t.y + 0.5 - space.entry) < 2;
  const inDoor = (t: Vec) => inEntry(t) || (t.x === w && space.doors.some((d) => d.tiles.some((o) => o.y === t.y)));
  const outside = (t: Vec) => t.x < 0 || t.y < 0 || t.x >= w || t.y >= h;
  for (;;) {
    const { crates: blocks, pick, taken } = scatter(space, 5);
    // The beam comes in anywhere but the right, where the doors are.
    const side = roll(3);
    const from = side === 0 ? { x: -1, y: 1 + roll(h - 2) } : { x: 2 + roll(w - 4), y: side === 1 ? -1 : h };
    if (inEntry(from)) continue;
    const dir = side === 0 ? { x: 1, y: 0 } : { x: 0, y: side === 1 ? 1 : -1 };
    // Follow the beam, putting a mirror in its way every few tiles.
    const mirrors: Crate[] = [];
    let at = from;
    let way = dir;
    while (mirrors.length < want.path) {
      const far = 2 + roll(4);
      const t = { x: at.x + way.x * far, y: at.y + way.y * far };
      if (outside(t) || taken.has(tileIndex(t.x, t.y))) break;
      taken.add(tileIndex(t.x, t.y));
      const mirror = roll(2) ? '/' : '\\';
      mirrors.push({ ...t, mirror });
      way = mirror === '/' ? { x: -way.y, y: -way.x } : { x: way.y, y: way.x };
      at = t;
    }
    if (mirrors.length < want.path) continue;
    for (let i = 0; i < want.spare; i++) mirrors.push({ ...pick(1), mirror: '/' });
    if (!connected(space, [...blocks, ...mirrors])) continue;

    const settings = 1 << mirrors.length;
    const set = (bits: number) => mirrors.map((m, i): Crate => ({ ...m, mirror: (bits >> i) & 1 ? '\\' : '/' }));
    const ends = new Map<string, { to: Vec; bits: number[]; bounces: number }>();
    for (let bits = 0; bits < settings; bits++) {
      const crates = [...blocks, ...set(bits)];
      const path = trace(crates, w, h, from, dir);
      const to = path.at(-1)!;
      if (!outside(to) || to.x === w || inEntry(to) || (to.x === from.x && to.y === from.y)) continue;
      const bounces = path.filter((t) => mirrors.some((m) => m.x === t.x && m.y === t.y)).length;
      const k = `${to.x},${to.y}`;
      const end = ends.get(k);
      if (end) {
        end.bits.push(bits);
        end.bounces = Math.min(end.bounces, bounces);
      } else ends.set(k, { to, bits: [bits], bounces });
    }
    // Only lamps that take a few bounces to reach, and that few settings light up.
    const good = [...ends.values()].filter((e) => e.bounces >= want.path && e.bits.length <= settings / 16);
    if (!good.length) continue;
    const { to, bits } = good[roll(good.length)]!;
    const ones = (n: number) => { let c = 0; for (; n; n &= n - 1) c++; return c; };
    const starts = Array.from({ length: settings }, (_, b) => b).filter((b) => Math.min(...bits.map((s) => ones(s ^ b))) === want.turns && !inDoor(trace([...blocks, ...set(b)], w, h, from, dir).at(-1)!));
    if (!starts.length) continue;
    return { kind: 'mirrors', from, dir, to, best: want.turns, crates: [...blocks, ...set(starts[roll(starts.length)]!)] };
  }
}
