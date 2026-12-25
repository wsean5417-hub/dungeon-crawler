import { ENEMY_COUNT, MAX_PLAYERS, NOTICE } from './balance';
import { distance, distanceField, ground, tileIndex, touching, UNREACHED } from './grid';
import { dice } from './random';
import { setUp } from './scenarios';
import type { Barrel, Crate, EnemyKind, FightState, Vec } from './types';

interface RoomPlan {
  /** Solo line-ups to pick from. Bigger teams repeat them until the count is reached. */
  lineups: EnemyKind[][];
  tall: number;
  /** The most barrels there can be. Often there are fewer, or none. */
  barrels: number;
}

/** Every fight room in a world, easiest first. */
const PLANS: RoomPlan[] = [
  { lineups: [['crawler', 'crawler', 'trooper']], tall: 0, barrels: 0 },
  { lineups: [['crawler', 'trooper', 'crawler'], ['trooper', 'crawler', 'trooper']], tall: 0, barrels: 1 },
  { lineups: [['crawler', 'trooper', 'crawler', 'crawler'], ['brute', 'crawler']], tall: 1, barrels: 1 },
  { lineups: [['brute', 'crawler', 'trooper'], ['crawler', 'trooper', 'crawler', 'trooper']], tall: 1, barrels: 1 },
  { lineups: [['brute', 'crawler', 'trooper', 'crawler'], ['trooper', 'crawler', 'trooper', 'crawler', 'crawler']], tall: 2, barrels: 2 },
  { lineups: [['brute', 'crawler', 'trooper', 'crawler', 'trooper']], tall: 2, barrels: 2 },
];
export const ROOMS = PLANS.length;

const SPILLS = ['fire', 'ice', 'water'] as const;

/** Heights are even, because the door is two tiles tall and sits in the middle. */
const SMALL = [{ w: 10, h: 8 }, { w: 11, h: 8 }, { w: 12, h: 8 }];
/** Big enough to creep around in. */
const LARGE = { w: 12, h: 10 };

/** The room, from 2 to the last, in which nobody has noticed the players yet. One or two in every run. */
function isQuiet(runSeed: number, room: number): boolean {
  const roll = dice(runSeed);
  const first = 1 + roll(ROOMS - 1);
  const second = 1 + roll(ROOMS - 1);
  return room === first || room === second;
}

/**
 * Lays out a room at random. The same seed always gives the same room. Layouts are thrown away until one
 * is fair: everything can be reached, there is space around the players, and danger is spread evenly.
 */
export function makeRoom(runSeed: number, room: number, seed: number, players: { id: string; name: string }[]): FightState {
  if (players.length < 1 || players.length > MAX_PLAYERS) throw new Error('A fight needs 1 to 4 players');
  const plan = PLANS[room]!;
  const roll = dice(seed);
  const quiet = isQuiet(runSeed, room);
  const { w, h } = quiet ? LARGE : SMALL[roll(SMALL.length)]!;
  const lineup = plan.lineups[roll(plan.lineups.length)]!;
  const count = Math.round(lineup.length * ENEMY_COUNT[players.length - 1]!);
  const kinds = Array.from({ length: count }, (_, i) => lineup[i % lineup.length]!);

  for (;;) {
    const middle = Math.floor(h / 2) - roll(2);
    const starts = [0, -2, 2, -3].map((dy, i): Vec => ({ x: i % 2, y: middle + dy })).slice(0, players.length);
    const taken = new Set<number>(starts.map((t) => tileIndex(t.x, t.y)));
    const place = (x: number, y: number): Vec | null => {
      const i = tileIndex(x, y);
      if (x < 0 || y < 0 || x >= w || y >= h || taken.has(i)) return null;
      taken.add(i);
      return { x, y };
    };
    // The tiles by the door stay clear.
    const door = [Math.floor(h / 2) - 1, Math.floor(h / 2)].map((y) => ({ x: w - 1, y }));
    for (const t of door) taken.add(tileIndex(t.x, t.y));

    // One crate for every 11 tiles, scattered from the third column on, half above the middle and half below.
    const crates: Crate[] = [];
    const wanted = Math.round((w * h) / 11);
    for (let tries = 0; crates.length < wanted && tries < 200; tries++) {
      const y = crates.length % 2 ? Math.floor(h / 2) + roll(Math.ceil(h / 2)) : roll(Math.floor(h / 2));
      const at = place(2 + roll(w - 3), y);
      if (at) crates.push(crates.length < plan.tall ? { ...at, tall: true } : at);
    }
    for (const t of door) taken.delete(tileIndex(t.x, t.y));

    // Enemies take turns between the upper half, the lower half and the middle, so neither side is the safe one.
    const spots: Vec[] = [];
    const flip = roll(2);
    for (let tries = 0; spots.length < count && tries < 300; tries++) {
      const third = kinds[spots.length] === 'brute' ? 2 : (spots.length + flip) % 3;
      const band = Math.floor(h / 3);
      const y = third === 0 ? roll(band + 1) : third === 1 ? h - 1 - roll(band + 1) : band + roll(h - 2 * band);
      const x = quiet ? Math.floor(w / 2) - 1 + roll(Math.ceil(w / 2) + 1) : w - 4 + roll(4);
      if (starts.some((s) => distance(s, { x, y }) < (quiet ? NOTICE + 2 : 7))) continue;
      const at = place(x, y);
      if (at) spots.push(at);
    }
    if (spots.length < count) continue;

    // Barrels stand well away from the players and from each other.
    const barrels: Barrel[] = [];
    const most = Math.min(roll(plan.barrels + 2), plan.barrels);
    for (let tries = 0; barrels.length < most && tries < 50; tries++) {
      const t = { x: 3 + roll(w - 4), y: roll(h) };
      if (door.some((d) => d.x === t.x && d.y === t.y) || starts.some((s) => distance(s, t) < 4) || barrels.some((b) => touching(b, t))) continue;
      const at = place(t.x, t.y);
      if (at) barrels.push({ ...at, id: `barrel:${barrels.length}`, leaves: SPILLS[roll(SPILLS.length)]! });
    }

    const state = setUp({ w, h, crates, barrels, starts, enemies: spots.map((t, i) => ({ ...t, kind: kinds[i]! })), door, quiet }, players, seed);
    if (isFair(state)) return state;
  }
}

/** Nothing walled off, and never two tall crates in a row to hide behind for good. */
function isFair(state: FightState): boolean {
  const blocked = ground(state);
  const walks = distanceField(state.players[0]!, blocked);
  if (blocked.some((wall, i) => !wall && walks[i] === UNREACHED)) return false;
  const tall = state.crates.filter((c) => c.tall);
  return tall.every((a) => tall.every((b) => a === b || distance(a, b) > 2));
}
