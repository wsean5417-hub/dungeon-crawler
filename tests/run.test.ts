import { describe, expect, it } from 'vitest';
import { GOAL_HEALTH, LIVES } from '../src/engine/balance';
import { isPuzzle, PUZZLES } from '../src/engine/puzzle';
import { ROOMS } from '../src/engine/rooms';
import type { WorldId } from '../src/engine/types';
import { WORLD_IDS } from '../src/engine/worlds';
import { bossOf, enterRoom, behind, isHarder, loseLife, meanings, nextRoom, nextWorld, offer, startCampaign, startRun, type Run } from '../src/engine/run';

const solo = [{ id: 'p', name: '' }];
const leave = (run: Run, hp: number, door = 0) => {
  const fight = enterRoom(run);
  fight.status = 'left';
  Object.assign(fight.players[0]!, { hp, leaving: fight.exits[Math.min(door, fight.exits.length - 1)]!.id });
  return nextRoom(run, fight);
};

describe('a run', () => {
  it('heals a third of missing health between rooms and ends after the last', () => {
    let run = startRun(9, solo);
    run = leave(run, 2);
    expect(run).toMatchObject({ room: 1, players: [{ hp: 8 }] });
    expect(enterRoom(run).players[0]!.hp).toBe(8);
    while (run.status === 'playing') run = leave(run, 20);
    expect(run).toMatchObject({ status: 'cleared', room: ROOMS, lives: LIVES });
    expect(leave(run, 20)).toBe(run);
  });

  it('keeps a room won if the last enemy takes the player along, for one life', () => {
    let run = startRun(9, solo);
    while (run.room < ROOMS) run = leave(run, 20);
    const fight = { ...enterRoom(run), status: 'lost' as const };
    expect(loseLife(run, fight).beaten).toBeUndefined();
    const after = loseLife(run, { ...fight, enemies: [], pickups: [{ x: 5, y: 5 }] });
    expect(after).toMatchObject({ lives: LIVES - 1, status: 'playing', room: ROOMS, beaten: true });
    expect(enterRoom(after)).toMatchObject({ status: 'exploring', enemies: [], pickups: [], goal: null });
    expect(leave(after, 20)).toMatchObject({ status: 'cleared' });
    expect(leave(after, 20).beaten).toBeUndefined();
    // Never the last life, unless somebody was still standing.
    expect(loseLife({ ...run, lives: 1 }, { ...fight, enemies: [] })).toMatchObject({ lives: 1, status: 'playing', beaten: true });
    expect(loseLife({ ...run, lives: 1 }, fight)).toMatchObject({ lives: 0, status: 'over' });
  });

  it('never brings a boss back until all five have been beaten, nor twice in a row', () => {
    for (let seed = 0; seed < 200; seed++) {
      let run = startCampaign(seed, solo);
      const met: string[] = [];
      for (let world = 0; world < WORLD_IDS.length; world++) {
        met.push(bossOf(run));
        run = nextWorld({ ...run, status: 'cleared' }, solo);
      }
      expect(new Set(met.slice(0, 5)).size).toBe(5);
      expect(met.some((b, i) => b === met[i - 1])).toBe(false);
    }
  });

  it('goes nowhere until the room has been left', () => {
    const run = startRun(9, solo);
    expect(nextRoom(run, enterRoom(run))).toBe(run);
  });

  it('two passages part ways, so that the next room lies clear of the one not taken', () => {
    let forks = 0;
    const seen = { entry: new Set<number>(), exit: new Set<number>() };
    for (let seed = 1; seed <= 40; seed++) {
      const run = startRun(seed, [{ id: 'p0', name: '' }]);
      const fight = enterRoom(run);
      fight.exits.forEach((exit, i) => {
        const next = nextRoom(run, { ...fight, status: 'left', players: fight.players.map((p) => ({ ...p, leaving: exit.id })) });
        const room = enterRoom(next);
        expect(enterRoom(loseLife(next)).entry).toBe(room.entry);
        if (fight.exits.length < 2) {
          seen.entry.add(room.entry);
          seen.exit.add(exit.tiles[0]!.y);
          return;
        }
        forks++;
        const top = exit.tiles[0]!.y + 1 - room.entry;
        const other = fight.exits[1 - i]!.tiles[0]!.y + 1;
        expect(other + 2 <= top || other - 2 >= top + room.h).toBe(true);
      });
    }
    expect(forks).toBeGreaterThan(20);
    expect(seen.entry.size).toBeGreaterThan(3);
    expect(seen.exit.size).toBeGreaterThan(3);
  });

  it('a lost life restarts the same room with the health you came in with, but at least half', () => {
    let run = leave(startRun(9, solo), 2);
    const before = enterRoom(run);
    run = loseLife(run);
    expect(run).toMatchObject({ lives: 2, room: 1, players: [{ hp: 10 }] });
    expect(enterRoom(run).crates).toEqual(before.crates);
    run = loseLife(run);
    run = loseLife(run);
    expect(run).toMatchObject({ lives: 0, status: 'over' });
    expect(loseLife(run)).toBe(run);
  });
});

describe('the boss', () => {
  const reach = (seed: number, world?: WorldId) => {
    let run = startRun(seed, solo, undefined, world);
    while (run.room < ROOMS) run = leave(run, 11);
    return run;
  };

  it('waits after the last ordinary room, and beating it clears the world', () => {
    const run = reach(4);
    expect(run).toMatchObject({ status: 'playing', path: { [ROOMS]: 'boss' } });
    const fight = enterRoom(run);
    expect(fight.enemies.map((e) => e.kind)).toEqual([bossOf(run)]);
    // Damage taken on the way still counts.
    expect(fight.players[0]!.hp).toBe(run.players[0]!.hp);
    expect(fight.players[0]!.hp).toBeLessThan(20);
    expect(leave(run, 5)).toMatchObject({ status: 'cleared', room: ROOMS });
    // Another try is against the same one, in the same room.
    const again = enterRoom(loseLife(run));
    expect([again.enemies, again.crates]).toEqual([fight.enemies, fight.crates]);
  });

  it('is one of two on the space station, about as often, and anyone elsewhere', () => {
    const count: Record<string, number> = {};
    for (let seed = 1; seed <= 400; seed++) count[bossOf({ seed })] = (count[bossOf({ seed })] ?? 0) + 1;
    expect(Object.keys(count).sort()).toEqual(['commander', 'queen']);
    expect(count.queen).toBeGreaterThan(160);
    expect(count.queen).toBeLessThan(240);
    expect(new Set(Array.from({ length: 100 }, (_, seed) => bossOf({ seed, world: 'castle' }))).size).toBe(5);
    const { kind } = enterRoom(reach(7, 'castle')).enemies[0]!;
    expect(kind).toBe(bossOf({ seed: 7, world: 'castle' }));
  });
});

describe('choosing a door', () => {
  const reach = (seed: number, room: number) => {
    let run = startRun(seed, solo);
    while (run.room < room) run = leave(run, 20);
    return run;
  };
  const rooms = Array.from({ length: ROOMS - 1 }, (_, room) => room);

  it('always has an ordinary door, and two or three times a run a special one', () => {
    const count = { two: 0, first: 0, all: 0, harder: 0 };
    for (let seed = 1; seed <= 400; seed++) {
      const special = rooms.flatMap((room) => offer(seed, room).special ?? []);
      expect([2, 3]).toContain(special.length);
      if (special.length === 2) count.two++;
      // The first sign comes back, and the one in between is of the other sort.
      expect(special.at(-1)).toBe(special[0]);
      if (special.length === 3) expect(isHarder(special[1]!)).toBe(!isHarder(special[0]!));
      if (isHarder(special[0]!)) count.harder++;
      expect(rooms.filter((room) => offer(seed, room).usual === 'quiet')).toHaveLength(1);
      const puzzles = rooms.map((room) => offer(seed, room).usual).filter(isPuzzle);
      expect(new Set(puzzles).size).toBe(2);
      expect(puzzles).toHaveLength(2);
      for (const room of rooms) {
        const o = offer(seed, room);
        expect(['plain', 'quiet', ...PUZZLES]).toContain(o.usual);
        // Puzzles are never beside a special door, or that would be a way round them.
        if (isPuzzle(o.usual)) expect(o.special).toBeNull();
        expect(behind(seed, room)).toHaveLength(o.special ? 2 : 1);
        if (o.special) count.all++;
        if (o.special && o.first) count.first++;
      }
    }
    for (const share of [count.two / 400, count.harder / 400, count.first / count.all]) {
      expect(share).toBeGreaterThan(0.42);
      expect(share).toBeLessThan(0.58);
    }
  });

  it('leads to the room behind the door that was picked, and to the same one if a life is lost', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const room = rooms.find((r) => offer(seed, r).special)!;
      for (const door of [0, 1]) {
        const next = leave(reach(seed, room), 20, door);
        expect(next.path.at(-1)).toBe(behind(seed, room)[door]);
        expect(enterRoom(loseLife(next)).enemies).toEqual(enterRoom(next).enemies);
      }
    }
  });

  it('only special doors have a sign, which keeps its meaning for a run and changes between runs', () => {
    for (let seed = 1; seed <= 50; seed++) {
      for (const room of rooms) {
        const { special } = offer(seed, room);
        const fight = enterRoom(reach(seed, room));
        const signs = fight.exits.flatMap((e) => e.sign ?? []);
        expect(signs.map((n) => meanings(seed)[n])).toEqual(special ? [special] : []);
        // Nothing in the fight itself gives the answer away.
        expect(JSON.stringify(fight)).not.toMatch(/quiet|medbay|store|nest|guards|lair/);
      }
    }
    expect(new Set(Array.from({ length: 30 }, (_, seed) => meanings(seed).join())).size).toBeGreaterThan(25);
  });

  it('the last room has a single door without a sign', () => {
    let run = startRun(3, solo);
    while (run.room < ROOMS - 1) run = leave(run, 20);
    expect(enterRoom(run).exits).toEqual([{ id: 'door', tiles: expect.any(Array) }]);
  });

  it('a goal gives extra health for the next room only', () => {
    const run = startRun(9, solo);
    const fight = enterRoom(run);
    fight.status = 'left';
    fight.goal = { ...fight.goal!, status: 'won' };
    const next = nextRoom(run, fight);
    expect(next.players[0]!.hp).toBe(20 + GOAL_HEALTH);
    expect(enterRoom(next).players[0]).toMatchObject({ hp: 24, maxHp: 24 });
    expect(leave(next, 24).players[0]!.hp).toBe(20);
    expect(leave(next, 17).players[0]!.hp).toBe(18);
  });
});
