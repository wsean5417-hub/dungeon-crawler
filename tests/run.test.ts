import { describe, expect, it } from 'vitest';
import { GOAL_HEALTH, LIVES } from '../src/engine/balance';
import { ROOMS } from '../src/engine/rooms';
import { enterRoom, behind, isHarder, loseLife, meanings, nextRoom, offer, startRun, type Run } from '../src/engine/run';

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
    expect(run).toMatchObject({ status: 'cleared', room: ROOMS - 1, lives: LIVES });
    expect(leave(run, 20)).toBe(run);
  });

  it('goes nowhere until the room has been left', () => {
    const run = startRun(9, solo);
    expect(nextRoom(run, enterRoom(run))).toBe(run);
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
      for (const kind of ['quiet', 'crates', 'mirrors']) expect(rooms.filter((room) => offer(seed, room).usual === kind)).toHaveLength(1);
      for (const room of rooms) {
        const o = offer(seed, room);
        expect(['plain', 'quiet', 'crates', 'mirrors']).toContain(o.usual);
        // Puzzles are never beside a special door, or that would be a way round them.
        if (o.usual === 'crates' || o.usual === 'mirrors') expect(o.special).toBeNull();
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
