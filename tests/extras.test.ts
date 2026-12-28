import { describe, expect, it } from 'vitest';
import { LIVES } from '../src/engine/balance';
import { ROOMS } from '../src/engine/rooms';
import { bossHere, bossOf, enterRoom, isWon, lastRoom, loseLife, nextRoom, nextWorld, type Run, startCampaign, xpFor } from '../src/engine/run';
import { newProfile } from '../src/engine/profile';
import type { BossKind, EnemyKind } from '../src/engine/types';
import { BOSSES, isBoss, isPart, WORLD_IDS, WORLDS } from '../src/engine/worlds';
import { parse } from '../src/ui/save';

const me = [{ id: 'me', name: 'You' }];
const leave = (run: Run, door = 0) => {
  const s = enterRoom(run);
  return nextRoom(run, { ...s, status: 'left', enemies: [], players: s.players.map((p) => ({ ...p, leaving: s.exits[Math.min(door, s.exits.length - 1)]!.id })) });
};
/** Every world beaten, one after the other. */
function win(seed: number): Run {
  let run = startCampaign(seed, me);
  for (let i = 0; i < 100; i++) {
    if (run.status === 'cleared' && run.level === WORLD_IDS.length) return run;
    expect(isWon(run)).toBe(false);
    run = run.status === 'cleared' ? nextWorld(run, me) : leave(run);
  }
  throw new Error('never ends');
}
const same = (run: Run) => expect(parse(JSON.stringify({ build: 'a', profile: newProfile(), run, fight: null }), 'a')?.run).toEqual(JSON.parse(JSON.stringify(run)));

describe('winning', () => {
  it('comes with the boss of the last world, with every world seen once', () => {
    for (let seed = 1; seed < 6; seed++) {
      const run = win(seed);
      expect(isWon(run)).toBe(true);
      expect(new Set([...run.past!, run.world]).size).toBe(WORLD_IDS.length);
      same(run);
    }
  });
  it('leads to an empty room with a door to each extra', () => {
    const won = win(3);
    const run = nextWorld(won, me);
    expect(run).toMatchObject({ status: 'playing', lives: LIVES, extra: { mode: 'pick', done: 0 } });
    expect(isWon(run)).toBe(false);
    same(run);
    const s = enterRoom(run);
    expect(s).toMatchObject({ status: 'exploring', enemies: [], barrels: [], goal: null, puzzle: null });
    expect(s.exits.map((e) => e.sign)).toEqual([6, 7]);
    expect(xpFor(run, { ...s, status: 'left' })).toBe(0);
    expect(leave(run, 0).extra).toEqual({ mode: 'endless', round: 1, done: 0 });
    expect(leave(run, 1).extra).toEqual({ mode: 'rush', round: 1, done: 0 });
  });
});

describe('boss rush', () => {
  it('has every boss in each round, in another order, and nobody twice running', () => {
    const orders = new Set<string>();
    for (let seed = 1; seed < 8; seed++) {
      let run = leave(nextWorld(win(seed), me), 1);
      const met: BossKind[] = [];
      for (let n = 0; n < BOSSES.length * 4; n++) {
        if (run.status === 'cleared') {
          expect(n % BOSSES.length).toBe(0);
          run = { ...nextWorld({ ...run, lives: 2 }, me) };
          expect(run).toMatchObject({ lives: 2, room: 0, extra: { round: n / BOSSES.length + 1 } });
        }
        same(run);
        const s = enterRoom(run);
        expect(bossHere(run)).toBe(true);
        expect(s.enemies.every((e) => e.kind === bossOf(run) || isPart(e.kind))).toBe(true);
        met.push(bossOf(run));
        const { world } = run;
        run = leave(run);
        if (run.status === 'playing') expect(run.world).not.toBe(world);
        expect(run.extra!.done).toBe(n + 1);
      }
      for (let i = 0; i < met.length; i += BOSSES.length) {
        expect(new Set(met.slice(i, i + BOSSES.length)).size).toBe(BOSSES.length);
        orders.add(met.slice(i, i + BOSSES.length).join());
      }
      expect(met.some((b, i) => b === met[i + 1])).toBe(false);
    }
    expect(orders.size).toBeGreaterThan(20);
  });
});

describe('endless', () => {
  it('goes on with enemies and looks from everywhere, a boss after every six rooms, and gets tougher', () => {
    let run = leave(nextWorld(win(2), me), 0);
    const seen = new Set<EnemyKind>();
    const looks = new Set<string>();
    let mixed = 0;
    let threat = 0;
    for (let n = 0; n < (ROOMS + 1) * 8; n++) {
      if (run.status === 'cleared') {
        expect(isWon(run)).toBe(false);
        run = nextWorld(run, me);
        expect(run.threat).toBeGreaterThan(threat);
      }
      threat = run.threat!;
      same(run);
      expect(bossHere(run)).toBe(n % (ROOMS + 1) === ROOMS);
      const s = enterRoom(run);
      looks.add(run.world!);
      for (const e of s.enemies) seen.add(e.kind);
      if (s.enemies.some((e) => !isBoss(e.kind) && !WORLDS[run.world!].kinds.includes(e.kind))) mixed++;
      run = leave(run, n % 2);
      expect(run.extra!.done).toBe(n + 1);
    }
    expect(looks.size).toBe(WORLD_IDS.length);
    expect(seen.size).toBeGreaterThan(20);
    expect(mixed).toBeGreaterThan(20);
  });
  it('ends when the lives do, and not before', () => {
    let run = leave(nextWorld(win(2), me), 0);
    for (let i = 1; i < LIVES; i++) expect((run = loseLife(run))).toMatchObject({ status: 'playing', lives: LIVES - i });
    expect(loseLife(run)).toMatchObject({ status: 'over', extra: { mode: 'endless' } });
  });
});

it('drops an extra that makes no sense', () => {
  const run = leave(nextWorld(win(2), me), 1);
  expect(lastRoom(run)).toBe(BOSSES.length - 1);
  for (const extra of [{ mode: 'moon', round: 1, done: 0 }, { ...run.extra, round: 0 }, { ...run.extra, done: -1 }, 5, null]) expect(parse(JSON.stringify({ build: 'a', profile: newProfile(), run: { ...run, extra }, fight: null }), 'a')?.run).toBeNull();
});
