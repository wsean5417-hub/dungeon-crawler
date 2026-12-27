import { PUZZLES } from './puzzle';
import { GOAL_HEALTH, LIVES, XP } from './balance';
import { dice, mix } from './random';
import { makeRoom, makeTest, ROOMS, type Door, type Side } from './rooms';
import { threatOf } from './scaling';
import type { Tally } from './stats';
import { statsFor, suits, UPGRADE_IDS } from './upgrades';
import type { BossKind, FightState, Recruit, RoomKind, WorldId } from './types';
import { BOSSES, WORLD_IDS } from './worlds';

/** One attempt at a world. Plain JSON, so it can be saved or sent as is. */
export interface Run {
  seed: number;
  /** Counts from 0. After the ordinary rooms comes the boss. */
  room: number;
  /** What the room is like, and those before it, in order. */
  path: RoomKind[];
  lives: number;
  players: (Recruit & { hp: number })[];
  /** Counts from 1, which is also what it is when left out. */
  level?: number;
  /** How tough enemies are, which is more than `level` for players with many upgrades. The same as `level` if left out. */
  threat?: number;
  /** Worlds already cleared, oldest first. */
  past?: WorldId[];
  /** Bosses already beaten, oldest first. */
  bosses?: BossKind[];
  /** XP earned so far. */
  earned?: number;
  /** What has been counted so far. */
  tally?: Tally;
  /** Where this room can be entered, if the one before it had two doors. */
  side?: Side | undefined;
  /** Whose enemies live here. The space station if left out. */
  world?: WorldId;
  /** The team won this room, but went down with the last enemy. It stays won. */
  beaten?: boolean;
  status: 'playing' | 'cleared' | 'over';
}

const SAFER = ['quiet', 'medbay', 'store'] as const;
const HARDER = ['nest', 'guards', 'lair'] as const;
export const isHarder = (kind: RoomKind) => (HARDER as readonly RoomKind[]).includes(kind);

/** Upgrades that make a player stronger in a fight, with what they carry now. */
const power = (p: Recruit) => UPGRADE_IDS.reduce((n, id) => n + (id !== 'hint' && suits(id, p) ? (p.upgrades?.[id] ?? 0) : 0), 0);
const threat = (world: number, players: Recruit[]) => threatOf(world, players.reduce((n, p) => n + power(p), 0) / players.length);

/** Starts a player's run in earnest: in the space station, against enemies to match their upgrades. */
export const startCampaign = (seed: number, players: Recruit[]): Run => ({ ...startRun(seed, players, 1), threat: threat(1, players), past: [], earned: 0 });

/** On to the next world, with whatever the players carry by now: three new lives, full health, and a theme they have not seen this run. */
export function nextWorld(run: Run, players: Recruit[]): Run {
  if (run.status !== 'cleared') return run;
  const past = [...(run.past ?? []), run.world ?? 'station'];
  const level = (run.level ?? 1) + 1;
  // Once all have been seen they come round again, but never twice in a row.
  const fresh = WORLD_IDS.filter((w) => !past.includes(w));
  const pool = fresh.length ? fresh : WORLD_IDS.filter((w) => w !== past.at(-1));
  const world = pool[dice(mix(run.seed, 104))(pool.length)]!;
  return { ...startRun(mix(run.seed, 105), players, level, world), threat: threat(level, players), past, bosses: [...(run.bosses ?? []), bossOf(run)], earned: run.earned ?? 0, ...(run.tally && { tally: run.tally }) };
}

/** What leaving a cleared room is worth to each player. */
export function xpFor(run: Run, fight: FightState): number {
  const more = 1 + ((run.level ?? 1) - 1) * XP.more;
  // Whoever they slipped past is worth nothing.
  const beaten = fight.foes ? Math.max(0, 1 - fight.enemies.length / fight.foes) : 1;
  return Math.round(((run.room === ROOMS ? XP.boss : XP.room) * beaten + (fight.goal?.status === 'won' ? XP.goal : 0)) * more);
}

export const startRun = (seed: number, players: Recruit[], level?: number, world?: WorldId): Run => ({
  seed,
  room: 0,
  path: ['plain'],
  lives: LIVES,
  players: players.map((p) => ({ ...p, hp: statsFor(p.upgrades).hp })),
  status: 'playing',
  ...(level && { level }),
  ...(world && { world }),
});

function shuffled<T>(items: readonly T[], roll: (n: number) => number): T[] {
  const left = items.slice();
  return items.map(() => left.splice(roll(left.length), 1)[0]!);
}

/** What each sign means this run, by number. Players have to find out for themselves, so a server must never send this. */
export const meanings = (seed: number): RoomKind[] => shuffled([...SAFER, ...HARDER], dice(mix(seed, 101)));

/** Who waits at the end. The space station always has one of its own two, and any other world can have anybody. Nobody comes twice until all have been beaten, and never twice in a row if that can be helped. */
export function bossOf({ seed, world = 'station', bosses = [] }: Pick<Run, 'seed' | 'world' | 'bosses'>): BossKind {
  const all: BossKind[] = world === 'station' ? ['queen', 'commander'] : BOSSES.map((b) => b.kind);
  const fresh = all.filter((b) => !bosses.includes(b));
  const pool = fresh.length ? fresh : all.filter((b) => b !== bosses.at(-1));
  return pool[dice(mix(seed, 103))(pool.length)]!;
}

/** What is behind the doors of a room. `special` is the one with a sign, if there is one. */
export interface Offer {
  usual: RoomKind;
  special: RoomKind | null;
  /** Whether the special door is the first of the two. */
  first: boolean;
}

/**
 * There is always an ordinary door. Two or three times a run there is a special one beside it, with a sign.
 * The last special door always has the same sign as the first, so it pays to remember what was behind it. When there
 * is a third in between, it has a sign of the other sort: harder if the first was safer, and safer if it was harder.
 */
export function offer(seed: number, room: number): Offer {
  const roll = dice(mix(seed, 102));
  const [a, b] = shuffled([shuffled(SAFER, roll)[0]!, shuffled(HARDER, roll)[0]!], roll);
  const start = roll(2);
  const end = 3 + roll(2);
  const between = roll(2) === 1;
  const specialIn = (r: number) => (r === start || r === end ? a! : r === 2 && between ? b! : null);
  const special = specialIn(room);
  // One early and one late puzzle, behind doors with nothing beside them, so that no run goes without.
  // Dice of their own, so that more kinds do not change the rest of the run.
  const puzzles = shuffled<RoomKind>(PUZZLES, dice(mix(seed, 107)));
  const puzzleIn = [1 - start, 7 - end];
  // Once a run, an ordinary door leads to enemies who have not noticed anyone, but never beside a special door that does too.
  const calm = [1, 2, 3, 4].filter((r) => specialIn(r) !== 'quiet' && !puzzleIn.includes(r));
  const quiet = calm[roll(calm.length)];
  const usual = puzzles[puzzleIn.indexOf(room)] ?? (room === quiet ? 'quiet' : 'plain');
  return { usual, special, first: dice(mix(seed, 200 + room))(2) === 1 };
}

/** The same, in the order of the doors. */
export function behind(seed: number, room: number): RoomKind[] {
  if (room >= ROOMS - 1) return room === ROOMS - 1 ? ['boss'] : [];
  const { usual, special, first } = offer(seed, room);
  return special === null ? [usual] : first ? [special, usual] : [usual, special];
}

/** Bonus goals are rare: every harder room has one, as its reward, and besides those only this room, unless it is a safer one. */
export const goalRoom = (seed: number): number => dice(mix(seed, 106))(ROOMS);

/** Sets up the room the run has reached. Trying a room again gives the same layout. */
export function enterRoom(run: Run): FightState {
  const state = run.path[run.room] === 'boss' ? makeTest('plain', [], mix(run.seed, run.room), run.players, { boss: bossOf(run), level: run.threat ?? run.level, world: run.world }) : ordinary(run);
  if (run.beaten) {
    // Only the way out is left. What was dropped here is gone.
    Object.assign(state, { enemies: [], status: 'exploring', goal: null });
  }
  if (!isHarder(run.path[run.room]!) && run.room !== goalRoom(run.seed)) state.goal = null;
  state.players.forEach((p, i) => {
    p.hp = run.players[i]!.hp;
    p.maxHp = Math.max(p.maxHp, p.hp);
  });
  return state;
}

function ordinary(run: Run): FightState {
  const { special } = offer(run.seed, run.room);
  const doors: Door[] | undefined =
    run.room < ROOMS - 1
      ? behind(run.seed, run.room).map((kind, i) => (kind === special ? { id: `door:${i}`, sign: meanings(run.seed).indexOf(kind) } : { id: `door:${i}` }))
      : undefined;
  return makeRoom(run.room, run.path[run.room]!, mix(run.seed, run.room), run.players, doors, undefined, { level: run.threat ?? run.level, world: run.world, side: run.side });
}

/**
 * Moves on after leaving a cleared room, through the door the team picked. Heals a third of whatever health is
 * missing, and adds a bit extra for reaching the room's goal.
 */
export function nextRoom(run: Run, fight: FightState): Run {
  if (run.status !== 'playing' || fight.status !== 'left') return run;
  const bonus = fight.goal?.status === 'won' ? GOAL_HEALTH : 0;
  const players = run.players.map((p) => {
    const hp = fight.players.find((q) => q.id === p.id)?.hp ?? p.hp;
    // Extra health lasts for one room.
    const full = statsFor(p.upgrades);
    const rested = Math.min(full.hp, hp + Math.ceil(Math.max(0, full.hp - hp) / (full.rest ? 1.5 : 3)));
    return { ...p, hp: rested + bonus };
  });
  const earned = (run.earned ?? 0) + xpFor(run, fight);
  const { beaten: _, ...on } = run;
  if (run.room === ROOMS) return { ...on, players, earned, status: 'cleared' };
  const chosen = fight.players.find((p) => p.leaving)?.leaving;
  const door = Math.max(0, fight.exits.findIndex((e) => e.id === chosen));
  // Two passages part ways: the room behind the upper one lies further up, so it is entered near its lower end, and the other way round.
  // A tile stays free between it and the other passage.
  const [upper, lower] = fight.exits;
  const side: Side | undefined = upper && lower && { near: door ? 'top' : 'bottom', most: lower.tiles[0]!.y - upper.tiles[0]!.y - 2 };
  return { ...on, players, earned, side, room: run.room + 1, path: [...run.path, behind(run.seed, run.room)[door]!] };
}

/** Costs a life. The room starts again at the health it was entered with, or half if that is more, so that losing never pays. `fight` is how it ended: with nobody left to fight, the room stays won, and the last life is not taken. */
export function loseLife(run: Run, fight?: FightState): Run {
  if (run.status !== 'playing') return run;
  const beaten = fight && !fight.puzzle && !fight.enemies.length;
  const lives = Math.max(beaten ? 1 : 0, run.lives - 1);
  return { ...run, lives, ...(beaten && { beaten }), players: run.players.map((p) => ({ ...p, hp: Math.max(p.hp, Math.ceil(statsFor(p.upgrades).hp / 2)) })), status: lives > 0 ? 'playing' : 'over' };
}
