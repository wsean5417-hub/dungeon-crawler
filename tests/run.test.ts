import { describe, expect, it } from 'vitest';
import { LIVES } from '../src/engine/balance';
import { ROOMS } from '../src/engine/rooms';
import { enterRoom, loseLife, nextRoom, startRun, type Run } from '../src/engine/run';

const solo = [{ id: 'p', name: '' }];
const leave = (run: Run, hp: number) => {
  const fight = enterRoom(run);
  fight.status = 'left';
  fight.players[0]!.hp = hp;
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
