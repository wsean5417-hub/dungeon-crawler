/**
 * Searches for puzzle layouts: node boards.js <kind> <early|late> <seconds> <seed>. Prints the best ones found, one a
 * line, with a score first. lab/pick.py then writes src/engine/layouts.ts from all of them.
 */
import { INNER, readLayout } from '../src/engine/boards';
import { GRID_W } from '../src/engine/balance';
import { solution, type Step } from '../src/engine/hint';
import { trace } from '../src/engine/puzzle';
import type { Crate, FightState, Player, PuzzleKind, Vec } from '../src/engine/types';

const [kind, when, seconds, seed] = process.argv.slice(2) as [PuzzleKind, 'early' | 'late', string, string];
const late = when === 'late';
const { w: W, h: H } = INNER;
let s = Number(seed) * 2654435761;
const rnd = () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const roll = (n: number) => Math.floor(rnd() * n);
const between = (a: number, b: number) => a + roll(b - a + 1);
const blank = (c: string) => Array.from({ length: H }, () => Array<string>(W).fill(c));
const join = (rows: string[][]) => rows.map((r) => r.join('')).join(' ');
/** Puts a mark on so many tiles that still hold another. */
const strew = (rows: string[][], on: string, mark: string, count: number) => {
  const put: Vec[] = [];
  for (let tries = 0; put.length < count && tries < 500; tries++) {
    const [x, y] = [roll(W), roll(H)];
    if (rows[y]![x] !== on) continue;
    rows[y]![x] = mark;
    put.push({ x, y });
  }
  return put;
};
const me = { x: 0, y: 0 } as Player;
const solve = (layout: string) => {
  const b = readLayout(kind, layout);
  return solution({ w: 12, h: 10, ...b, puzzle: { ...b.puzzle, solved: false } } as unknown as FightState, me);
};
/** Times the solver has to leave one crate for another. */
const switches = (steps: Step[]) => steps.filter((s, i) => i && !(s.stand.x === steps[i - 1]!.at.x && s.stand.y === steps[i - 1]!.at.y)).length;

const SIZE = 120;
const at = (x: number, y: number) => y * GRID_W + x;
const DIRS = [1, -1, GRID_W, -GRID_W];
const ok = (from: number, d: number) => {
  const to = from + d;
  return to >= 0 && to < SIZE && (Math.abs(d) > 1 || Math.floor(to / GRID_W) === Math.floor(from / GRID_W)) ? to : -1;
};

/** Pulls three crates back from their plates, as far as it goes. */
function crates(): [number, string] | null {
  const rows = blank('.');
  strew(rows, '.', '#', between(15, 23));
  const plates = strew(rows, '.', 'x', 3).map((p) => at(p.x + INNER.x, p.y + INNER.y));
  if (plates.length < 3) return null;
  const walls = new Uint8Array(SIZE);
  rows.forEach((r, y) => r.forEach((c, x) => c === '#' && (walls[at(x + INNER.x, y + INNER.y)] = 1)));
  const [least, most] = late ? [12, 18] : [8, 11];
  const solid = new Uint8Array(SIZE);
  const reach = new Uint8Array(SIZE);
  const q = new Int16Array(SIZE);
  const flood = (from: number, loose: number[]) => {
    solid.set(walls);
    for (const i of loose) solid[i] = 1;
    reach.fill(0);
    reach[from] = 1;
    let [name, tail] = [from, 1];
    q[0] = from;
    for (let head = 0; head < tail; head++) {
      const i = q[head]!;
      if (i < name) name = i;
      for (const d of DIRS) {
        const n = ok(i, d);
        if (n < 0 || solid[n] || reach[n]) continue;
        reach[n] = 1;
        q[tail++] = n;
      }
    }
    return name;
  };
  type Node = { loose: number[]; from: number; depth: number; last: number; turns: number };
  const seen = new Set<number>();
  const list: Node[] = [{ loose: plates, from: 0, depth: 0, last: -1, turns: 0 }];
  let best: Node | null = null;
  let score = -1;
  for (const n of list) {
    let key = flood(n.from, n.loose);
    for (const i of n.loose.slice().sort((a, b) => a - b)) key = key * SIZE + i;
    if (seen.has(key)) continue;
    seen.add(key);
    if (seen.size > 60_000) break;
    if (n.depth >= least && reach[0] && !n.loose.some((i) => plates.includes(i) || i % GRID_W < INNER.x || i % GRID_W >= INNER.x + W)) {
      const value = n.turns * 2 + n.depth;
      if (value > score) [best, score] = [n, value];
    }
    if (n.depth === most) continue;
    n.loose.forEach((crate, c) => {
      for (const d of DIRS) {
        const near = ok(crate, d);
        const far = near < 0 ? -1 : ok(near, d);
        if (far < 0 || !reach[near] || solid[far]) continue;
        const loose = n.loose.slice();
        loose[c] = near;
        list.push({ loose, from: far, depth: n.depth + 1, last: c, turns: n.turns + (c === n.last ? 0 : 1) });
      }
    });
  }
  if (!best) return null;
  for (const i of best.loose) rows[Math.floor(i / GRID_W) - INNER.y]![(i % GRID_W) - INNER.x] = 'o';
  const layout = join(rows);
  const steps = solve(`${layout} 0`);
  if (!steps || steps.length < least) return null;
  return [switches(steps) * 2 + steps.length * 0.5, `${layout} ${steps.length}`];
}

/** One beam, or two that share some of their mirrors. */
function mirrors(): [number, string] | null {
  const rows = blank('.');
  strew(rows, '.', '#', between(4, 8));
  const count = late ? 11 : 8;
  const spots = strew(rows, '.', '/', count);
  const w = 12;
  const h = 10;
  const blocks: Crate[] = [];
  rows.forEach((r, y) => r.forEach((c, x) => c === '#' && blocks.push({ x: x + INNER.x, y: y + INNER.y })));
  const set = (bits: number): Crate[] => [...blocks, ...spots.map((t, i): Crate => ({ x: t.x + INNER.x, y: t.y + INNER.y, mirror: (bits >> i) & 1 ? '\\' : '/' }))];
  const froms: Vec[] = [];
  while (froms.length < (late ? 2 : 1)) {
    const f = { x: INNER.x + roll(W), y: roll(2) ? -1 : h };
    if (!froms.some((o) => o.x === f.x)) froms.push(f);
  }
  const through = (t: Vec) => t.y < 0 || t.y >= h;
  const all = Array.from({ length: 1 << count }, (_, bits) => {
    const crates = set(bits);
    return froms.map((from) => {
      const path = trace(crates, w, h, from, { x: 0, y: from.y < 0 ? 1 : -1 });
      const used = spots.reduce((n, t, i) => (path.some((p) => p.x === t.x + INNER.x && p.y === t.y + INNER.y) ? n | (1 << i) : n), 0);
      return { end: path.at(-1)!, used };
    });
  });
  const ones = (n: number) => { let c = 0; for (; n; n &= n - 1) c++; return c; };
  // Where everything can end at once, inside the columns a layout covers, and by which settings.
  const ends = new Map<string, number[]>();
  all.forEach((beams, bits) => {
    if (!beams.every(({ end }) => through(end) && end.x >= INNER.x && end.x < INNER.x + W)) return;
    const spotsUsed = [...froms, ...beams.map((b) => b.end)].map((t) => `${t.x},${t.y}`);
    if (new Set(spotsUsed).size < spotsUsed.length) return;
    const key = beams.map(({ end }) => `${end.x},${end.y}`).join();
    ends.set(key, [...(ends.get(key) ?? []), bits]);
  });
  let found: [number, string] | null = null;
  const least = late ? 5 : 4;
  for (const bits of ends.values()) {
    // Few ways to do it, and all of them over many mirrors.
    const used = Math.min(...bits.map((b) => ones(all[b]!.reduce((n, beam) => n | beam.used, 0))));
    if (used < (late ? 8 : 6)) continue;
    // Beams that cross and share make the best ones.
    const shared = late ? Math.min(...bits.map((b) => ones(all[b]![0]!.used & all[b]![1]!.used))) : 0;
    for (let tries = 0; tries < 60; tries++) {
      const start = roll(1 << count);
      const turns = Math.min(...bits.map((b) => ones(b ^ start)));
      if (turns < least || turns > least + 2) continue;
      // Where beams begin and end is never a doorway: those are in the walls left and right.
      if (all[start]!.some(({ end }) => end.x < 0 || end.x >= w)) continue;
      const score = used * 2 + shared * 3 + turns - bits.length / 8;
      if (found && found[0] >= score) continue;
      const lay = rows.map((r) => r.slice());
      spots.forEach((t, i) => (lay[t.y]![t.x] = (start >> i) & 1 ? '\\' : '/'));
      const name = (t: Vec) => `${t.y < 0 ? 't' : 'b'}${t.x - INNER.x}`;
      found = [score, `${join(lay)} ${turns} ${froms.map((f, i) => name(f) + name(all[bits[0]!]![i]!.end)).join(' ')}`];
    }
  }
  if (!found) return null;
  // Everything can be walked to, and it is as many turns as promised.
  return solve(found[1])?.length === Number(found[1].split(' ')[H]) ? found : null;
}

function ice(): [number, string] | null {
  const rows = blank('-');
  strew(rows, '-', '#', late ? between(14, 24) : between(10, 20));
  strew(rows, '-', '+', late ? 3 : 2);
  const steps = solve(`${join(rows)} 0`);
  if (!steps || steps.length < (late ? 9 : 6) || steps.length > (late ? 15 : 8)) return null;
  // Time spent on the ice, rather than walking round it.
  const onIce = steps.filter((s) => rows[s.at.y - INNER.y]?.[s.at.x - INNER.x]).length;
  // Nobody may be trapped for good, going round in circles on the ice.
  const layout = `${join(rows)} ${steps.length}`;
  const b = readLayout('ice', layout);
  const state = { w: 12, h: 10, ...b, puzzle: { ...b.puzzle, solved: false } } as unknown as FightState;
  const free = b.floor.every((f) => solution(state, { x: f.x, y: f.y } as Player));
  return free ? [onIce * 2 + steps.length, layout] : null;
}

/** A long line that keeps to itself, over as few tiles as possible, with little choice of where to begin. */
/** How often, in a hundred, someone sensible gets it in one go: from a corner, on in the same direction, and never into a dead end they can see. */
function lucky(rows: string[][], tries = 600): number {
  const all: number[] = [];
  rows.forEach((r, y) => r.forEach((c, x) => c === 'x' && all.push(y * 20 + x)));
  const sides = [1, -1, 20, -20];
  let wins = 0;
  for (let n = 0; n < tries; n++) {
    const left = new Set(all);
    const free = (i: number) => sides.filter((d) => left.has(i + d)).length;
    const least = (of: [number, number][]) => of.reduce((a, b) => (b[0] < a[0] ? b : a))[1];
    let here = least(all.map((i) => [free(i) + rnd() * 1.5, i]));
    let way = 0;
    for (left.delete(here); left.size; left.delete(here)) {
      const next = sides.filter((d) => left.has(here + d));
      if (!next.length) break;
      way = least(next.map((d) => [free(here + d) + rnd() * 1.2 - (d === way ? 0.6 : 0), d]));
      here += way;
    }
    if (!left.size) wins++;
  }
  return (100 * wins) / tries;
}

/** Early rooms have one gap in the middle of the plates and late ones two, so that going up and down in rows does not work. */
function circuit(): [number, string] | null {
  const rows = blank('.');
  const length = late ? between(28, 36) : between(18, 25);
  const AROUND = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [dx, dy] as const)).filter(([dx, dy]) => dx || dy);
  const gaps: Vec[] = [];
  while (gaps.length < (late ? 2 : 1)) {
    const g = { x: between(1, W - 2), y: between(1, H - 2) };
    // Never side by side, where they would look like the edge.
    if (gaps.some((o) => Math.max(Math.abs(o.x - g.x), Math.abs(o.y - g.y)) < 2)) continue;
    gaps.push(g);
    rows[g.y]![g.x] = 'g';
  }
  const first = gaps[0]!;
  let [x, y] = [first.x + 1, first.y];
  const path: Vec[] = [];
  while (path.length < length) {
    rows[y]![x] = 'x';
    path.push({ x, y });
    // Towards tiles with little room left, which packs the line together, and round the gaps.
    const next = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: x + dx!, y: y + dy! })).filter((t) => rows[t.y]?.[t.x] === '.');
    if (!next.length) break;
    const room = (t: Vec) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => rows[t.y + dy!]?.[t.x + dx!] === '.').length + rnd() * 1.6
      + 0.5 * Math.min(...gaps.map((g) => Math.max(Math.abs(g.x - t.x), Math.abs(g.y - t.y))));
    ({ x, y } = next.reduce((a, b) => (room(b) < room(a) ? b : a)));
  }
  if (path.length < length) return null;
  // All the way round, so that it is seen as a gap.
  if (!gaps.every((g) => AROUND.every(([dx, dy]) => rows[g.y + dy]![g.x + dx] === 'x'))) return null;
  strew(rows, '.', '#', between(3, 6));
  for (const g of gaps) rows[g.y]![g.x] = '.';
  const layout = `${join(rows)} ${length}`;
  if (solve(layout)?.length !== length) return null;
  const wins = lucky(rows);
  // Long corridors leave nothing to think about.
  const wide = path.filter((t) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => rows[t.y + dy!]?.[t.x + dx!] === 'x').length > 2).length / path.length;
  // Harder than the solid blocks there were before, which came to about 50 and 45, but no brick wall.
  if (late ? wins < 20 || wins > 42 : wins < 27 || wins > 55) return null;
  // Partly by chance, or they would all be the same few shapes.
  return [100 * Math.min(wide, 0.55) + rnd() * 40, layout];
}

/** Lamps two tiles apart, of which some are missing. */
function lamps(): [number, string] | null {
  const rows = blank('.');
  const count = late ? between(9, 10) : between(7, 8);
  const spots: Vec[] = [];
  while (spots.length < count) {
    const t = { x: 2 * roll(4), y: 2 * roll(4) };
    if (!spots.some((o) => o.x === t.x && o.y === t.y)) spots.push(t);
  }
  for (const { x, y } of spots) rows[y]![x] = roll(3) ? '0' : '1';
  // Every lamp is wired to another.
  if (spots.some((a) => !spots.some((b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 2))) return null;
  // Crates between lamps, where they cannot shut anything in.
  const free = spots.filter(({ x, y }) => x < 6 && rows[y]![x + 2] !== '.' && !roll(5));
  for (const { x, y } of free.slice(0, 3)) rows[y]![x + 1] = '#';
  const steps = solve(`${join(rows)} 0`);
  if (!steps || steps.length !== (late ? 5 : 4)) return null;
  const off = rows.flat().filter((c) => c === '0').length;
  // Pressing lamps that are off is what everyone tries first, so that has to be right: the answer
  // never needs one that is on. But it is never simply every lamp that is off either.
  const pressedOn = steps.filter(({ at }) => rows[at.y - INNER.y]![at.x - INNER.x] === '1').length;
  if (pressedOn || off <= steps.length) return null;
  // Neither over in a moment nor a slog for somebody who just tries things.
  const [least, most] = late ? [28, 50] : [12, 24];
  const typical = stumble(rows);
  if (typical < least || typical > most) return null;
  return [rnd(), `${join(rows)} ${steps.length}`];
}

/** How many presses it typically takes somebody who does not think ahead: they press what lights the most, and now and then anything. */
function stumble(rows: string[][]): number {
  const spots = rows.flatMap((r, y) => r.flatMap((c, x) => (c === '0' || c === '1' ? [{ x, y }] : [])));
  const wired = spots.map((a) => spots.flatMap((b, i) => ([0, 2].includes(Math.abs(a.x - b.x) + Math.abs(a.y - b.y)) && (a.x === b.x || a.y === b.y) ? [i] : [])));
  const all = Array.from({ length: 41 }, () => {
    const on = spots.map(({ x, y }) => rows[y]![x] === '1');
    let last = -1;
    for (let n = 1; n <= 200; n++) {
      const able = spots.map((_, i) => i).filter((i) => i !== last);
      const gain = (i: number) => wired[i]!.reduce((g, j) => g + (on[j] ? -1 : 1), 0) + rnd() / 2;
      last = rnd() < 0.25 ? able[roll(able.length)]! : able.map((i) => [gain(i), i] as const).reduce((a, b) => (b[0] > a[0] ? b : a))[1];
      for (const j of wired[last]!) on[j] = !on[j];
      if (on.every(Boolean)) return n;
    }
    return 200;
  });
  return all.sort((a, b) => a - b)[20]!;
}

if (kind === ("measure" as PuzzleKind)) {
  const { LAYOUTS } = await import("../src/engine/layouts");
  for (const k of ["early", "late"] as const) console.log(k, LAYOUTS.circuit[k].map((l) => Math.round(lucky(l.split(" ").slice(0, 8).map((r) => [...r])))).sort((a, b) => a - b).join(" "));
  process.exit(0);
}
const make = { crates, mirrors, ice, circuit, lamps }[kind];
const best: [number, string][] = [];
const until = Date.now() + Number(seconds) * 1000;
let tried = 0;
while (Date.now() < until) {
  tried++;
  const found = make();
  if (!found) continue;
  best.push(found);
  if (best.length > 900) best.sort((a, b) => b[0] - a[0]).splice(600);
}
best.sort((a, b) => b[0] - a[0]);
console.error(`${kind} ${when}: ${tried} tried, ${best.length} kept`);
for (const [score, layout] of best.slice(0, 600)) console.log(`${score.toFixed(1)}\t${layout}`);
