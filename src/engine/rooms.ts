import { ENEMY_COUNT, GRID_H, GRID_W, MAX_PLAYERS, NOTICE, SAND, STEALTH } from './balance';
import { cratesOnly, distance, distanceField, ground, inCover, noticed, tileIndex, touching, UNREACHED } from './grid';
import { boardFor } from './boards';
import { isPuzzle } from './puzzle';
import { pickGoal } from './goals';
import { dice, mix } from './random';
import { scaleFor } from './scaling';
import { setUp } from './scenarios';
import type { Barrel, BossKind, Crate, EnemyKind, Exit, FightState, FloorTile, Recruit, PuzzleKind, RoomKind, Vec, WorldId } from './types';
import { BOSSES, isBoss, isHeavy, PARTS, WORLD_IDS, WORLDS } from './worlds';

/** Solo line-ups to pick from, easiest room first. Bigger teams repeat them until the count is reached. */
const LINEUPS: EnemyKind[][][] = [
  [['crawler', 'crawler', 'trooper']],
  [['crawler', 'trooper', 'crawler'], ['trooper', 'crawler', 'trooper']],
  [['crawler', 'trooper', 'crawler', 'crawler'], ['brute', 'crawler']],
  [['brute', 'crawler', 'trooper'], ['crawler', 'trooper', 'crawler', 'trooper']],
  [['brute', 'crawler', 'trooper', 'crawler'], ['trooper', 'crawler', 'trooper', 'crawler', 'crawler']],
  [['brute', 'crawler', 'trooper', 'crawler', 'trooper']],
];
/** The harder rooms, from the second on. */
const HARD: Record<'nest' | 'guards' | 'lair', EnemyKind[][]> = {
  nest: [
    ['crawler', 'crawler', 'crawler', 'crawler'],
    ['crawler', 'crawler', 'crawler', 'crawler', 'crawler'],
    ['crawler', 'crawler', 'trooper', 'crawler', 'crawler'],
    ['crawler', 'crawler', 'crawler', 'trooper', 'crawler', 'crawler'],
    ['crawler', 'crawler', 'trooper', 'crawler', 'crawler', 'trooper'],
  ],
  guards: [
    ['trooper', 'crawler', 'trooper'],
    ['trooper', 'crawler', 'trooper', 'crawler'],
    ['trooper', 'crawler', 'trooper', 'crawler'],
    ['trooper', 'crawler', 'trooper', 'trooper'],
    ['trooper', 'crawler', 'trooper', 'crawler', 'trooper'],
  ],
  lair: [
    ['brute', 'crawler', 'crawler'],
    ['brute', 'crawler', 'trooper'],
    ['brute', 'trooper', 'crawler', 'crawler'],
    ['brute', 'crawler', 'trooper', 'crawler', 'trooper'],
    ['brute', 'crawler', 'brute', 'trooper', 'crawler'],
  ],
};
/** Tall crates, and the most barrels there can be, in each room. Often there are fewer barrels, or none. */
const TALL = [0, 0, 1, 1, 2, 2];
const BARRELS = [0, 1, 1, 1, 2, 2];
/** Barrels always found in a barrel store, and med cells lying about in a med bay. */
const STORED = 3;
/** Which share of the low crates are coffins: where ghosts are, and otherwise. Never fewer than `least` for ghosts, if there are as many. */
const COFFINS = { haunted: 0.7, usual: 0.35, least: 3 };
const SUPPLIES = 2;
/** The rooms before the boss, who has the one after them. */
export const ROOMS = LINEUPS.length;

const SPILLS = ['fire', 'ice', 'water'] as const;

/** Heights are even, because the door is two tiles tall and sits in the middle. */
const SMALL = [{ w: 10, h: 8 }, { w: 11, h: 8 }, { w: 12, h: 8 }];
/** Big enough to creep around in. */
const LARGE = { w: 12, h: 10 };

/** Which end of the left wall a room is entered near, and how far from that end the middle of the door can be. */
export interface Side {
  near: 'top' | 'bottom';
  most: number;
}

/** Which world it is: its theme, and how many worlds in, which makes everyone tougher. */
export interface Place {
  /** Anywhere if left out. */
  side?: Side | undefined;
  world?: WorldId;
  level?: number;
  /** Enemies from every world, whichever world it looks like. */
  mixed?: boolean;
}

export interface Door {
  id: string;
  sign?: number;
}

/**
 * Lays out a room at random. The same seed always gives the same room. Layouts are thrown away until one
 * is fair: everything can be reached, there is space around the players, and danger is spread evenly.
 * `lineup` replaces the usual enemies. `level` makes them tougher the further the run has got.
 */
export function makeRoom(room: number, kind: RoomKind, seed: number, players: Recruit[], doors: Door[] = [{ id: 'door' }], lineup?: EnemyKind[], { level = 1, world, side, mixed }: Place = {}): FightState {
  if (players.length < 1 || players.length > MAX_PLAYERS) throw new Error('A fight needs 1 to 4 players');
  if (isPuzzle(kind)) return makePuzzle(room, kind, seed, players, doors, side);
  const roll = dice(seed);
  const quiet = kind === 'quiet';
  const hard = kind === 'nest' || kind === 'guards' || kind === 'lair';
  const { w, h } = quiet ? LARGE : SMALL[roll(SMALL.length)]!;
  const scale = scaleFor(level);
  const like = Math.min(room + scale.ahead, ROOMS - 1);
  const usual = hard && like > 0 ? HARD[kind][like - 1]! : LINEUPS[like]![roll(LINEUPS[like]!.length)]!;
  const count = lineup?.length ?? Math.round((usual.length + (quiet ? STEALTH.more : 0) + scale.extra + (WORLDS[world ?? 'station'].extra ?? 0)) * ENEMY_COUNT[players.length - 1]!);
  const { entry, exits } = placeDoors(doors, w, h, seed, side);
  const kinds = lineup ?? Array.from({ length: count }, (_, i) => native(usual[i % usual.length]!, mixed ? WORLD_IDS[dice(mix(seed, 311 + i))(WORLD_IDS.length)] : world));

  // Dice of its own, so that nothing else about the room depends on it.
  const free = dice(mix(seed, 307))(100) < STEALTH.open * 100;
  // With a crowd in it a room cannot always have two groups, or a way past them.
  for (let attempt = 0; ; attempt++) {
    const [grouped, passable] = [quiet && attempt < 60, attempt < 120];
    const starts = startTiles(entry - roll(2), h, players.length);
    const taken = new Set<number>(starts.map((t) => tileIndex(t.x, t.y)));
    const place = (x: number, y: number): Vec | null => {
      const i = tileIndex(x, y);
      if (x < 0 || y < 0 || x >= w || y >= h || taken.has(i)) return null;
      taken.add(i);
      return { x, y };
    };
    // The tiles by the doors stay clear.
    const door = exits.flatMap((e) => e.tiles);
    for (const t of door) taken.add(tileIndex(t.x, t.y));

    // One crate for every 11 tiles, scattered from the third column on, half above the middle and half below.
    const crates: Crate[] = [];
    const wanted = Math.round((w * h) / 11);
    for (let tries = 0; crates.length < wanted && tries < 200; tries++) {
      const y = crates.length % 2 ? Math.floor(h / 2) + roll(Math.ceil(h / 2)) : roll(Math.floor(h / 2));
      const at = place(2 + roll(w - 3), y);
      if (at) crates.push(crates.length < TALL[room]! ? { ...at, tall: true } : at);
    }
    for (const t of door) taken.delete(tileIndex(t.x, t.y));

    // Enemies take turns between the upper half, the lower half and the middle, so neither side is the safe one.
    const spots: Vec[] = [];
    const flip = roll(2);
    const low = roll(4) ? door[0]!.y >= h / 2 : !flip;
    for (let tries = 0; spots.length < count && tries < 300; tries++) {
      const third = isHeavy(kinds[spots.length]!) ? 2 : (spots.length + flip) % 3;
      const band = Math.floor(h / 3);
      // One side is left free, most often the one the door is on.
      const y = grouped && free ? roll(h - FREE) + (low ? 0 : FREE) : grouped ? roll(h) : third === 0 ? roll(band + 1) : third === 1 ? h - 1 - roll(band + 1) : band + roll(h - 2 * band);
      const x = quiet ? Math.floor(w / 2) - 1 + roll(Math.ceil(w / 2) + 1) : w - 4 + roll(kinds.some((k) => PARTS[k] || k === 'root') ? 3 : 4);
      if (starts.some((s) => distance(s, { x, y }) < (quiet ? NOTICE + 2 : 7))) continue;
      // They stand about in two groups, with a way past them and out.
      if (grouped && door.some((d) => distance(d, { x, y }) < STEALTH.door)) continue;
      if (grouped) {
        const mates = spots.filter((_, n) => n % 2 === spots.length % 2);
        const others = spots.filter((_, n) => n % 2 !== spots.length % 2);
        if (mates.length && distance(mates[0]!, { x, y }) > 2) continue;
        if (others.some((s) => distance(s, { x, y }) < STEALTH.packs)) continue;
      }
      const at = place(x, y);
      if (at) spots.push(at);
    }
    if (spots.length < count) continue;
    // Mother Root never moves, so there has to be room all round her.
    const mother = spots[kinds.indexOf('root')];
    if (mother && (mother.y < 1 || mother.y > h - 2 || crates.some((c) => Math.max(Math.abs(c.x - mother.x), Math.abs(c.y - mother.y)) < 2))) continue;

    // Barrels stand well away from the players and from each other.
    const barrels: Barrel[] = [];
    const most = kind === 'store' ? STORED : Math.min(roll(BARRELS[room]! + 2), BARRELS[room]!);
    for (let tries = 0; barrels.length < most && tries < 50; tries++) {
      const t = { x: 3 + roll(w - 4), y: roll(h) };
      if (door.some((d) => d.x === t.x && d.y === t.y) || starts.some((s) => distance(s, t) < 4) || barrels.some((b) => touching(b, t))) continue;
      const at = place(t.x, t.y);
      if (at) barrels.push({ ...at, id: `barrel:${barrels.length}`, leaves: SPILLS[roll(SPILLS.length)]! });
    }

    if (kind === 'store' && barrels.length < STORED) continue;

    // Somewhere in the middle, so they have to be fetched.
    const pickups: Vec[] = [];
    while (kind === 'medbay' && pickups.length < SUPPLIES) {
      const at = place(3 + roll(w - 6), roll(h));
      if (at) pickups.push(at);
    }

    // What belongs to the boss stands well apart, and never in a gap that somebody needs.
    const parts: (Vec & { kind: EnemyKind })[] = [];
    for (const { kind: part, count: many } of kinds.flatMap((k) => PARTS[k] ?? [])) {
      const walls = () => new Uint8Array(GRID_W * GRID_H).map((_, i) => Number(i % GRID_W >= w || i >= GRID_W * h || [...crates, ...parts].some((c) => tileIndex(c.x, c.y) === i)));
      for (let tries = 0; parts.length < many(players.length) && tries < 200; tries++) {
        const t = { x: 2 + roll(w - 3), y: roll(h) };
        const others = [...parts, ...spots];
        if (door.some((d) => distance(d, t) < 2) || starts.some((s) => distance(s, t) < 4) || others.some((o) => distance(o, t) < (tries < 100 ? 5 : 3)) || barrels.some((b) => touching(b, t))) continue;
        const at = place(t.x, t.y);
        if (!at) continue;
        parts.push({ ...at, kind: part });
        const steps = distanceField(starts[0]!, walls());
        if (walls().some((wall, i) => !wall && steps[i] === UNREACHED)) parts.pop();
      }
      if (parts.length < many(players.length)) parts.length = 0;
    }
    if (!parts.length && kinds.some((k) => PARTS[k])) continue;

    // Quicksand, away from both ends of the room.
    const floor = world === 'tomb' ? dunes(w, h, crates, [...starts, ...spots], door, dice(mix(seed, 313 + attempt))) : [];
    const state = setUp({ w, h, crates, barrels, pickups, starts, enemies: [...spots.map((t, i) => ({ ...t, kind: kinds[i]! })), ...parts], doors: exits, entry, quiet, ...(world && { world }) }, players, seed, scale);
    state.floor = floor;
    lay(state, world, seed);
    if (!isFair(state) || (passable && quiet && !canSneak(state, free))) continue;
    // Most runs drop the goal of a plain room again, see `enterRoom`.
    if (hard || kind === 'plain') state.goal = pickGoal(state, room, seed);
    return state;
  }
}

/** Which of the low crates are coffins: most of them where a ghost has to hide, and some in every other room of the castle. */
function lay(state: FightState, world: WorldId | undefined, seed: number): void {
  const haunted = state.enemies.some((e) => e.kind === 'ghost');
  if (!haunted && world !== 'castle') return;
  // Dice of its own, so that nothing else about the room depends on it.
  const roll = dice(mix(seed, 331));
  const low = state.crates.map((c, i) => ({ c, i, at: roll(1000) })).filter(({ c }) => !c.tall).sort((a, b) => a.at - b.at);
  const count = haunted ? Math.max(Math.min(low.length, COFFINS.least), Math.round(low.length * COFFINS.haunted)) : Math.round(low.length * COFFINS.usual);
  const chosen = new Set(low.slice(0, count).map(({ i }) => i));
  state.crates = state.crates.map((c, i) => (chosen.has(i) ? { ...c, coffin: true } : c));
}

/** Pools of quicksand of 9 tiles, none of them under somebody or where people come in and out. */
function dunes(w: number, h: number, crates: Crate[], units: Vec[], door: Vec[], roll: ReturnType<typeof dice>): FloorTile[] {
  const pools: Vec[] = [];
  for (let tries = 0; pools.length < SAND.pools && tries < 40; tries++) {
    const mid = { x: 3 + roll(w - 5), y: 1 + roll(h - 2) };
    if (crates.some((c) => c.x === mid.x && c.y === mid.y) || units.some((u) => distance(u, mid) < 4) || door.some((d) => distance(d, mid) < 4) || pools.some((p) => distance(p, mid) < 5)) continue;
    pools.push(mid);
  }
  return pools.flatMap((mid) => Array.from({ length: 9 }, (_, i): FloorTile => ({ x: mid.x - 1 + (i % 3), y: mid.y - 1 + Math.floor(i / 3), kind: 'sand', left: null, mid }))).filter((t) => !crates.some((c) => c.x === t.x && c.y === t.y));
}

/** Who takes the place of a crawler, trooper or brute in another world: its small one, its middle one and its heavy one. */
function native(kind: EnemyKind, world: WorldId = 'station'): EnemyKind {
  const { kinds } = WORLDS[world];
  return world === 'station' ? kind : kind === 'crawler' ? kinds[0]! : kind === 'trooper' ? kinds[1]! : kinds.at(-1)!;
}

/** An empty room, with nothing to do but pick a door. */
export function makeLobby(seed: number, players: Recruit[], doors: Door[]): FightState {
  return { ...makeRoom(0, 'plain', seed, players, doors, []), status: 'exploring', barrels: [], goal: null };
}

/** The most enemies a room in the testing area can hold. */
export const MOST = 6;

/**
 * A room for trying things out, with whichever enemies are asked for and no goal. A boss comes on top of them, or
 * alone, and calls the enemies of `world`.
 */
export function makeTest(kind: 'plain' | 'quiet' | 'store' | 'medbay', enemies: EnemyKind[], seed: number, players: Recruit | Recruit[], { boss, ...place }: Place & { boss?: BossKind } = {}): FightState {
  if ((enemies.length < 1 && !boss) || enemies.length > MOST) throw new Error(`A test needs 1 to ${MOST} enemies`);
  const team = Array<EnemyKind>(BOSSES.find((b) => b.kind === boss)?.count ?? 0).fill(boss!);
  for (let s = seed; ; s = mix(s, 7)) {
    const state = { ...makeRoom(3, kind, s, Array.isArray(players) ? players : [players], undefined, [...team, ...enemies], place), goal: null };
    if (!boss || isEven(state)) return state;
  }
}

const startTiles = (first: number, h: number, count: number) =>
  [0, -2, 2, -3, 3, -4, 4].map((dy) => first + dy).filter((y) => y >= 0 && y < h).slice(0, count).map((y, i): Vec => ({ x: i % 2, y }));

/** The least distance from the middle of a door to a corner, and between the middles of two doors. */
const CORNER = 2;
const APART = 4;

/** Puts the way in somewhere along the left wall, and one or two doors somewhere along the right one. */
function placeDoors(doors: Door[], w: number, h: number, seed: number, side?: Side): { entry: number; exits: Exit[] } {
  // Dice of its own, so that a room looks the same however it is entered.
  const roll = dice(mix(seed, 301));
  const from = (least: number, most: number) => least + roll(Math.max(0, most - least) + 1);
  const along = from(CORNER, side ? Math.min(side.most, h - CORNER) : h - CORNER);
  const entry = side?.near === 'bottom' ? h - along : along;
  const first = from(CORNER, doors.length > 1 ? h - CORNER - APART : h - CORNER);
  const middles = [first, from(first + APART, h - CORNER)];
  return { entry, exits: doors.map((d, i) => ({ ...d, tiles: [-1, 0].map((dy) => ({ x: w - 1, y: middles[i]! + dy })) })) };
}

/** A room without enemies, whose door opens once the puzzle is solved. Solving it in few steps is the bonus goal. */
function makePuzzle(room: number, kind: PuzzleKind, seed: number, players: Recruit[], doors: Door[], side?: Side): FightState {
  const { w, h } = LARGE;
  const { entry, exits } = placeDoors(doors, w, h, seed, side);
  const starts = startTiles(entry, h, players.length);
  const { crates, floor, puzzle, goal } = boardFor(kind, room > 2, dice(seed));
  const state = setUp({ w, h, crates, starts, enemies: [], doors: exits, entry, quiet: false }, players, seed);
  state.status = 'exploring';
  state.floor = floor;
  state.puzzle = { ...puzzle, solved: false, log: [], dropped: 0, start: { crates, players: starts } };
  state.goal = { ...goal, done: 0, status: 'open' };
  return state;
}

/** A boss fight starts even: everyone can get behind something with one move, and the boss starts in the open. */
function isEven(state: FightState): boolean {
  const crates = cratesOnly(state);
  const bosses = state.enemies.filter((e) => isBoss(e.kind));
  return state.players.every((p) => {
    const steps = distanceField(p, ground(state));
    return bosses.every((b) => !inCover(crates, p, b)) && steps.some((n, i) => n <= p.stats.move && bosses.every((b) => inCover(crates, b, { x: i % GRID_W, y: Math.floor(i / GRID_W) })));
  });
}

/** Nothing walled off, and never two tall crates in a row to hide behind for good. */
/** Rows that nobody stands in along one side of a quiet room. */
const FREE = 4;
/** Whether there is a way to a door that nobody is looking at. */
function hiddenWay(state: FightState, blocked: Uint8Array): boolean {
  const seen = noticed(state);
  const way = distanceField(state.players[0]!, blocked.map((b, i) => (seen[i] ? 1 : b)));
  return state.exits.some((e) => e.tiles.some((t) => way[tileIndex(t.x, t.y)] !== UNREACHED));
}

/** Either straight away, or only once one of them is out of the way, along with whoever they would warn. */
function canSneak(state: FightState, free: boolean): boolean {
  const blocked = ground(state);
  if (free || hiddenWay(state, blocked)) return free && hiddenWay(state, blocked);
  return state.enemies.some((e) => hiddenWay({ ...state, enemies: state.enemies.filter((o) => distance(o, e) > STEALTH.call) }, blocked));
}

function isFair(state: FightState): boolean {
  const blocked = ground(state);
  const walks = distanceField(state.players[0]!, blocked);
  if (blocked.some((wall, i) => !wall && walks[i] === UNREACHED)) return false;
  const tall = state.crates.filter((c) => c.tall);
  return tall.every((a) => tall.every((b) => a === b || distance(a, b) > 2));
}
