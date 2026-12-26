/**
 * Puts together a puzzle room. The layouts were searched for beforehand with lab/boards.ts, which tries far more than
 * there is time for while playing, and keeps those that take the most working out.
 */
import { LAYOUTS } from './layouts';
import type { Beam, Crate, FloorTile, Goal, Puzzle, PuzzleKind, Vec } from './types';

/** Layouts fill the middle of the room. The edge stays clear, so that any door will do, and everyone can walk round. */
export const INNER = { x: 2, y: 1, w: 8, h: 8 } as const;
const ROOM_H = INNER.h + 2;

/** Leaves out what is the same for every puzzle. */
type Kinds<T> = T extends unknown ? Omit<T, 'solved' | 'log' | 'dropped' | 'start'> : never;
export interface Board {
  crates: Crate[];
  floor: FloorTile[];
  puzzle: Kinds<Puzzle>;
  goal: Pick<Goal, 'kind' | 'need'>;
}

/**
 * A layout is its rows, joined by spaces, then the fewest steps that solve it, then any beams.
 * `#` crate, `o` crate to push, `x` plate, `/` and `\` mirrors, `-` ice, `+` plate on ice, `0` and `1` lamp off and on.
 * A beam is where it comes in and goes out: `t3b5` is from the top above column 3 to the bottom below column 5.
 */
export function readLayout(kind: PuzzleKind, layout: string, flipX = false, flipY = false): Board {
  const words = layout.split(' ');
  const rows = words.slice(0, INNER.h);
  const best = Number(words[INNER.h]);
  const crates: Crate[] = [];
  const floor: FloorTile[] = [];
  const plates: Vec[] = [];
  const column = (i: number) => INNER.x + (flipX ? INNER.w - 1 - i : i);
  rows.forEach((row, j) => [...row].forEach((c, i) => {
    const t = { x: column(i), y: INNER.y + (flipY ? INNER.h - 1 - j : j) };
    if (c === '#') crates.push(t);
    if (c === 'o') crates.push({ ...t, loose: true });
    if (c === '0' || c === '1') crates.push({ ...t, lamp: c === '1' });
    if (c === '/' || c === '\\') crates.push({ ...t, mirror: (c === '/') === (flipX === flipY) ? '/' : '\\' });
    if (c === '-' || c === '+') floor.push({ ...t, kind: 'ice', left: null });
    if (c === 'x' || c === '+') plates.push(t);
  }));
  const beams = words.slice(INNER.h + 1).map((b): Beam => {
    const spot = (side: string, i: string): Vec => ({ x: column(Number(i)), y: (side === 't') === flipY ? ROOM_H : -1 });
    const from = spot(b[0]!, b[1]!);
    return { from, dir: { x: 0, y: from.y < 0 ? 1 : -1 }, to: spot(b[2]!, b[3]!) };
  });
  const whole = (puzzle: Kinds<Puzzle>, goal: Board['goal']): Board => ({ crates, floor, puzzle, goal });
  // Finding the very shortest way is hard with some, so those leave a little room.
  switch (kind) {
    case 'crates': return whole({ kind, plates }, { kind: 'pushes', need: best + 2 });
    case 'mirrors': return whole({ kind, beams }, { kind: 'turns', need: best });
    case 'ice': return whole({ kind, plates, lit: [] }, { kind: 'slides', need: best + 2 });
    case 'circuit': return whole({ kind, plates, lit: [] }, { kind: 'steps', need: plates.length });
    case 'lamps': return whole({ kind }, { kind: 'presses', need: best });
  }
}

/** One of the layouts for early or late rooms, in one of its four mirror images. */
export function boardFor(kind: PuzzleKind, late: boolean, roll: (n: number) => number): Board {
  const list = LAYOUTS[kind][late ? 'late' : 'early'];
  return readLayout(kind, list[roll(list.length)]!, roll(2) === 1, roll(2) === 1);
}
