import { describe, expect, it } from 'vitest';
import { GRID_W } from '../src/engine/balance';
import { applyAction, moveField } from '../src/engine/fight';
import { cratesOnly, distanceField, tileIndex, UNREACHED } from '../src/engine/grid';
import { INNER, type Board, readLayout } from '../src/engine/boards';
import { solution } from '../src/engine/hint';
import { LAYOUTS } from '../src/engine/layouts';
import { closeOff, locked, PUZZLES, trace, ways } from '../src/engine/puzzle';
import { dice } from '../src/engine/random';
import { makeRoom } from '../src/engine/rooms';
import type { Action, FightState, Puzzle, PuzzleKind } from '../src/engine/types';
import { actionFor, nextStep, shortest } from './solver';

const team = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
const DOORS = [{ id: 'door:0' }, { id: 'door:1', sign: 1 }];
const ok = (s: FightState, a: unknown, id = 'p0') => {
  const before = JSON.stringify(s);
  const r = applyAction(s, id, a);
  expect(JSON.stringify(s)).toBe(before);
  if (!r.ok) throw new Error(r.reason);
  return r;
};
const reason = (s: FightState, a: unknown, id = 'p0') => {
  const r = applyAction(s, id, a);
  return r.ok ? 'ok' : r.reason;
};
/** A bare crate room: one plate at 6,4 and one crate at 4,4, with the player at 3,4. */
function bare(n = 1): FightState {
  const s = makeRoom(1, 'crates', 1, team(n));
  s.crates = [{ x: 4, y: 4, loose: true }, { x: 8, y: 0, tall: true }];
  s.puzzle = { kind: 'crates', plates: [{ x: 6, y: 4 }], solved: false, log: [], dropped: 0, start: { crates: s.crates, players: s.players.map(({ x, y }) => ({ x, y })) } };
  s.goal = { kind: 'pushes', done: 0, need: 2, status: 'open' };
  Object.assign(s.players[0]!, { x: 3, y: 4 });
  return s;
}
/** A room with this board in it. */
function roomOf(kind: PuzzleKind, { crates, floor, puzzle, goal }: Board, n = 1): FightState {
  const s = makeRoom(1, kind, 1, team(n));
  const players = s.players.map(({ x, y }) => ({ x, y }));
  return { ...s, crates, floor, puzzle: { ...puzzle, solved: false, log: [], dropped: 0, start: { crates, players } } as Puzzle, goal: { ...goal, done: 0, status: 'open' } };
}
/** Steps to everywhere, as far as the puzzle lets them walk. */
function walk(s: FightState) {
  const tiles = cratesOnly(s);
  closeOff(s, s.players[0]!, tiles);
  return distanceField(s.players[0]!, tiles);
}
it('lets whoever is walled in by a solved puzzle climb out, and nobody else', () => {
  const s = roomOf('crates', readLayout('crates', LAYOUTS.crates.early[0]!));
  const { x, y } = s.players[0]!;
  const round = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: x + dx!, y: y + dy! })).filter((t) => t.x >= 0 && t.y >= 0 && t.x < s.w && t.y < s.h);
  s.crates = round;
  const can = (solved: boolean, crates = round) => [...moveField({ ...s, crates, puzzle: { ...s.puzzle!, solved } }, s.players[0]!)].filter((n) => n && n !== UNREACHED).length;
  expect(can(false)).toBe(0);
  expect(can(true)).toBeGreaterThan(0);
  // With a gap there is a way round, so the crates are in the way as always.
  const after = moveField({ ...s, crates: round.slice(1), puzzle: { ...s.puzzle!, solved: true } }, s.players[0]!);
  for (const c of round.slice(1)) expect(after[tileIndex(c.x, c.y)]).toBe(UNREACHED);
});

const SIDES = [undefined, { near: 'top', most: 2 }, { near: 'bottom', most: 2 }] as const;
const push = { type: 'push', x: 4, y: 4 };

describe('puzzle rooms', () => {
  it('have layouts that can all be solved, in exactly as few steps as promised, whichever way round', () => {
    for (const kind of PUZZLES) for (const when of ['early', 'late'] as const) {
      const list = LAYOUTS[kind][when];
      expect(new Set(list).size).toBe(list.length);
      expect(list.length).toBeGreaterThanOrEqual(20);
      list.forEach((layout, n) => {
        let s = roomOf(kind, readLayout(kind, layout, n % 2 === 1, n % 4 > 1));
        const steps = solution(s, s.players[0]!)!;
        expect(steps).toHaveLength(Number(layout.split(' ')[INNER.h]));
        for (const step of steps) {
          expect(locked(s)).toBe(true);
          // The way there has to be open too.
          expect(walk(s)[tileIndex(step.stand.x, step.stand.y)]).not.toBe(UNREACHED);
          Object.assign(s.players[0]!, step.stand);
          s = ok(s, actionFor(s, step)).state;
        }
        expect(locked(s)).toBe(false);
        expect(s.goal!.status).toBe('won');
      });
    }
  }, 60_000);

  it('are solved in no fewer steps by trying everything the rules allow', () => {
    const roll = dice(5);
    let checked = 0;
    while (checked < 25) {
      const cells = [...Array(64).keys()].filter(() => roll(2));
      const tiles: string[] = Array.from({ length: 64 }, (_, i) => (i % 8 < 5 && i < 40 ? '.' : '#'));
      const free = cells.filter((i) => tiles[i] === '.');
      if (free.length < 8) continue;
      'oox##x'.split('').forEach((c) => (tiles[free.splice(roll(free.length), 1)[0]!] = c));
      const layout = `${Array.from({ length: 8 }, (_, y) => tiles.slice(y * 8, y * 8 + 8).join('')).join(' ')} 0`;
      const s = roomOf('crates', readLayout('crates', layout));
      if (!locked(s)) continue;
      const quick = solution(s, s.players[0]!);
      if (!quick?.length || quick.length > 7) continue;
      expect(shortest(s)).toHaveLength(quick.length);
      checked++;
    }
    for (const kind of ['mirrors', 'lamps'] as const) for (const layout of LAYOUTS[kind].early.slice(0, 4)) {
      const s = roomOf(kind, readLayout(kind, layout));
      expect(shortest(s)).toHaveLength(solution(s, s.players[0]!)!.length);
    }
  }, 60_000);

  it('are repeatable, and fit teams of up to four', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const kind = PUZZLES[seed % 5]!;
      const make = () => makeRoom(1 + (seed % 4), kind, seed, team(1 + (seed % 4)), DOORS, undefined, { side: SIDES[seed % 3] });
      const s = make();
      expect(make()).toEqual(s);
      expect(locked(s)).toBe(true);
      expect(s).toMatchObject({ status: 'exploring', enemies: [] });
      seen.add(JSON.stringify([s.crates, s.puzzle]));
      const spots = [...s.crates, ...s.players, ...s.exits.flatMap((e) => e.tiles)].map((t) => tileIndex(t.x, t.y));
      expect(new Set(spots).size).toBe(spots.length);
      const walks = distanceField(s.players[0]!, cratesOnly(s));
      for (const p of s.players) expect(walks[tileIndex(p.x, p.y)]).not.toBe(UNREACHED);
      // Every mirror and lamp can be reached.
      for (const c of s.crates.filter((c) => c.mirror || c.lamp !== undefined)) {
        expect([-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => walks[tileIndex(c.x + dx, c.y + dy)])).some((d) => d !== undefined && d !== UNREACHED)).toBe(true);
      }
      // No beam starts, ends or points at a doorway.
      if (s.puzzle?.kind === 'mirrors') for (const b of s.puzzle.beams) {
        for (const t of [b.from, b.to, trace(s.crates, s.w, s.h, b.from, b.dir).at(-1)!]) expect(t.x >= 0 && t.x < s.w).toBe(true);
      }
    }
    expect(seen.size).toBeGreaterThan(150);
  });

  it('slide whoever steps on the ice until something stops them, and light only the plates they stop on', () => {
    const rows = ['--------', '-#------', '--+---+-', '------#-', '--------', '--------', '--------', '--------'];
    let s = roomOf('ice', readLayout('ice', `${rows.join(' ')} 0`));
    // Plates at 4,3 and 8,3. A crate at 3,2 and one at 8,4.
    Object.assign(s.players[0]!, { x: 8, y: 0 });
    expect(reason(s, { type: 'move', x: 8, y: 1 })).not.toBe('ok');
    expect(reason(s, { type: 'step', x: 8, y: 2 })).toBe('You would not stop there');
    let r = ok(s, { type: 'step', x: 8, y: 3 });
    expect(r.events).toEqual([{ type: 'step', id: 'p0', path: [{ x: 8, y: 1 }, { x: 8, y: 2 }, { x: 8, y: 3 }], lit: [1] }]);
    // Straight over the other plate, and off the ice on the far side.
    r = ok(r.state, { type: 'step', x: 1, y: 3 });
    expect(r.state).toMatchObject({ players: [{ x: 1, y: 3 }], puzzle: { lit: [1], solved: false } });
    expect(ok(r.state, { type: 'undo' }).state).toMatchObject({ players: [{ x: 8, y: 3 }], puzzle: { lit: [1] } });
    s = ok(r.state, { type: 'reset' }).state;
    expect(s).toMatchObject({ puzzle: { lit: [] }, players: [{ hp: 18 }] });
  });

  it('stay slippery once solved, and still let everyone slide back off and out of the door', () => {
    for (const when of ['early', 'late'] as const) for (const layout of LAYOUTS.ice[when]) {
      let s = roomOf('ice', readLayout('ice', layout));
      for (const step of solution(s, s.players[0]!)!) {
        Object.assign(s.players[0]!, step.stand);
        s = ok(s, actionFor(s, step)).state;
      }
      expect(locked(s)).toBe(false);
      const icy = new Set(s.floor.map((f) => tileIndex(f.x, f.y)));
      // Everywhere they can stop, and from where: walking and sliding, for as long as they like.
      const from = new Map<number, number[]>();
      const list = [s.players[0]!];
      const seen = new Set([tileIndex(list[0]!.x, list[0]!.y)]);
      for (const at of list) {
        const here = { ...s, players: [{ ...s.players[0]!, ...at, leaving: 'door' }] };
        moveField(here, here.players[0]!).forEach((d, i) => d !== UNREACHED && expect(d === 0 || !icy.has(i)).toBe(true));
        const next = ways(here, at).map((path) => {
          const r = ok(here, { type: 'step', ...path.at(-1)! });
          expect(r.state).toMatchObject({ puzzle: s.puzzle!, goal: s.goal!, players: [{ ...path.at(-1)!, leaving: null }] });
          return path.at(-1)!;
        });
        walk(here).forEach((d, i) => d !== UNREACHED && next.push({ x: i % GRID_W, y: Math.floor(i / GRID_W) }));
        for (const t of next) {
          const i = tileIndex(t.x, t.y);
          from.set(i, [...(from.get(i) ?? []), tileIndex(at.x, at.y)]);
          if (!seen.has(i)) seen.add(i) && list.push({ ...s.players[0]!, ...t });
        }
      }
      const door = s.exits[0]!.tiles[0]!;
      const out = new Set([tileIndex(door.x, door.y)]);
      for (const i of out) for (const before of from.get(i) ?? []) out.add(before);
      expect([...seen].filter((i) => !out.has(i)), layout).toEqual([]);
    }
  });

  it('light a circuit only in one unbroken line', () => {
    let s = roomOf('circuit', readLayout('circuit', '........ .xx..... .xx..... ........ ........ ........ ........ ........ 4'), 2);
    Object.assign(s.players[0]!, { x: 2, y: 2 });
    expect(reason(s, { type: 'move', x: 3, y: 2 })).not.toBe('ok');
    s = ok(s, { type: 'step', x: 3, y: 2 }).state;
    // They cannot walk off, and nobody else can carry on for them.
    expect(reason(s, { type: 'move', x: 2, y: 2 })).not.toBe('ok');
    Object.assign(s.players[1]!, { x: 5, y: 2 });
    expect(reason(s, { type: 'step', x: 4, y: 2 }, 'p1')).toBe('The line has to go on from where it ends');
    for (const [x, y] of [[4, 2], [4, 3]]) s = ok(s, { type: 'step', x, y }).state;
    expect(reason(s, { type: 'step', x: 4, y: 2 })).toBe('The line has to go on from where it ends');
    const done = ok(s, { type: 'step', x: 3, y: 3 }).state;
    expect(done).toMatchObject({ puzzle: { solved: true }, goal: { status: 'won' } });
    expect(reason(done, { type: 'move', x: 2, y: 3 })).toBe('ok');
    // A step back is allowed, but costs the bonus.
    s = ok(ok(s, { type: 'undo' }).state, { type: 'step', x: 4, y: 3 }).state;
    expect(ok(s, { type: 'step', x: 3, y: 3 }).state.goal!.status).toBe('failed');
  });

  it('switch a lamp together with those two tiles away', () => {
    const s = roomOf('lamps', readLayout('lamps', '0.1.0... ........ 0....... ........ ........ ........ ........ ........ 0'));
    Object.assign(s.players[0]!, { x: 3, y: 1 });
    const r = ok(s, { type: 'turn', x: 2, y: 1 }).state;
    expect(r.crates.map((c) => c.lamp)).toEqual([true, false, false, true]);
    expect(ok(r, { type: 'undo' }).state.crates).toEqual(s.crates);
    expect(reason(s, { type: 'turn', x: 6, y: 1 })).toBe('Stand beside it to press it');
  });

  it('end with an open door that everyone can reach, and the bonus for the shortest way', () => {
    for (const [n, kind] of PUZZLES.entries()) {
      const seed = 3 + n;
      let s = makeRoom(3, kind, seed, team(1));
      expect(reason(s, { type: 'exit', exit: 'door' })).toBe('The door is locked');
      for (let i = 0; locked(s) && i < 200; i++) s = ok(s, nextStep(s)).state;
      expect(s.goal!.status).toBe('won');
      const door = s.exits[0]!.tiles[0]!;
      expect(distanceField(s.players[0]!, cratesOnly(s))[tileIndex(door.x, door.y)]).not.toBe(UNREACHED);
      Object.assign(s.players[0]!, door);
      expect(ok(s, { type: 'exit', exit: 'door' }).state.status).toBe('left');
    }
  });

  it('push a crate away from the player, who steps after it', () => {
    let r = ok(bare(), push);
    expect(r.state).toMatchObject({ players: [{ x: 4, y: 4 }], goal: { done: 1 } });
    expect(r.state.crates[0]).toMatchObject({ x: 5, y: 4 });
    r = ok(r.state, { type: 'push', x: 5, y: 4 });
    expect(r.events.map((e) => e.type)).toEqual(['push', 'cleared', 'goal']);
    expect(r.state).toMatchObject({ puzzle: { solved: true }, goal: { done: 2, status: 'won' } });
    for (const a of [{ type: 'push', x: 6, y: 4 }, { type: 'undo' }, { type: 'reset' }]) expect(reason(r.state, a)).toBe('The door is already open');
  });

  it('refuse pushes that make no sense', () => {
    const s = bare(2);
    const at = (x: number, y: number, state = s) => ({ ...state, players: [{ ...state.players[0]!, x, y }, state.players[1]!] });
    expect(reason(at(3, 3), push)).toBe('Stand right beside it to push it away from you');
    expect(reason(at(2, 4), push)).toBe('Stand right beside it to push it away from you');
    expect(reason(at(7, 0), { type: 'push', x: 8, y: 0 })).toBe('That does not move');
    expect(reason(s, { type: 'turn', x: 4, y: 4 })).toBe('That does not turn');
    const with_ = (x: number, y: number) => ({ ...s, crates: [{ x, y, loose: true }, s.crates[1]!] });
    expect(reason(at(8, 2, with_(8, 1)), { type: 'push', x: 8, y: 1 })).toBe('It will not go that way');
    expect(reason(at(0, 8, with_(0, 9)), { type: 'push', x: 0, y: 9 })).toBe('It will not go that way');
    expect(reason(at(7, 3, with_(8, 3)), { type: 'push', x: 8, y: 3 })).toBe('ok');
    Object.assign(s.players[1]!, { x: 5, y: 4 });
    expect(reason(s, push)).toBe('Someone is in the way');
    for (const a of [{ type: 'push' }, { type: 'push', x: 'a', y: null }, { type: 'turn', x: 1e9, y: 0 }]) expect(reason(s, a)).not.toBe('ok');
  });

  it('can take back the last step, or be started over', () => {
    const s = bare(2);
    const start = s.puzzle!.start.players;
    const one = ok(s, push).state;
    const back = ok(one, { type: 'undo' }).state;
    expect(back.crates).toEqual(s.crates);
    expect(back.players[0]).toMatchObject({ x: 3, y: 4 });
    // It still counts, and putting back what is already back is free but does not change that.
    expect(back.goal!.done).toBe(1);
    expect(reason(back, { type: 'undo' })).toBe('Only the last step can be undone');
    expect(ok(back, { type: 'reset' }).state).toMatchObject({ goal: { done: 1 }, players: [{ hp: 20 }, { hp: 20 }] });
    // Another player stands where the crate has to go back to.
    const blocked = { ...one, players: [{ ...one.players[0]!, x: 0, y: 0 }, { ...one.players[1]!, x: 4, y: 4 }] };
    expect(reason(blocked, { type: 'undo' })).toBe('Someone is in the way');
    const again = ok(one, { type: 'reset' }, 'p1').state;
    expect(again.crates).toEqual(s.crates);
    expect(again.players.map(({ x, y }) => ({ x, y }))).toEqual(start);
  });

  it('nobody stays walled in when a teammate undoes the push that let them through', () => {
    const s = bare(2);
    const start = s.puzzle!.start.players;
    s.players[1]!.x = 9;
    s.players[1]!.y = 0;
    expect(reason(s, { type: 'undo' })).toBe('Nothing to undo');
    expect(ok(s, { type: 'reset' }, 'p1').state.players.map(({ x, y }) => ({ x, y }))).toEqual(start);
    expect(reason(ok(s, { type: 'reset' }).state, { type: 'reset' })).toBe('Nothing has moved yet');
  });

  it('endless turning does not make the room grow, and still counts', () => {
    let s = makeRoom(2, 'mirrors', 4, team(1));
    // One turn of any mirror is never enough to solve it.
    const m = s.crates.filter((c) => c.mirror).at(-1)!;
    Object.assign(s.players[0]!, { x: m.x - 1, y: m.y });
    const turn = { type: 'turn', x: m.x, y: m.y };
    for (let i = 0; i < 250; i++) s = ok(s, turn).state;
    expect(s.puzzle).toMatchObject({ dropped: 249, solved: false });
    expect(s.puzzle!.log).toHaveLength(1);
    expect(s.goal!.done).toBe(250);
    s = ok(s, { type: 'undo' }).state;
    expect(s.goal!.done).toBe(250);
    // What can no longer be undone can still be started over, also alone.
    expect(ok(s, { type: 'reset' }).state).toMatchObject({ crates: s.puzzle!.start.crates, puzzle: { dropped: 0 }, goal: { done: 0 } });
  });

  it('cost 2 health to start over, never the last one, and only the last step can be undone', () => {
    let s = makeRoom(2, 'mirrors', 4, team(2));
    const m = s.crates.find((c) => c.mirror)!;
    Object.assign(s.players[0]!, { x: m.x - 1, y: m.y - 1 });
    for (let i = 0; i < 5; i++) s = ok(s, { type: 'turn', x: m.x, y: m.y }).state;
    expect(s.goal!.done).toBe(5);
    const r = ok(s, { type: 'reset' }, 'p1');
    expect(r.state.players.map((p) => p.hp)).toEqual([20, 18]);
    expect(r.events[0]).toMatchObject({ type: 'burn', hit: { target: 'p1', damage: 2, hp: 18 } });
    for (const [hp, left] of [[3, 1], [2, 1], [1, 1]]) {
      const low = { ...s, players: s.players.map((p) => ({ ...p, hp: hp! })) };
      expect(ok(low, { type: 'reset' }).state.players[0]!.hp).toBe(left);
    }
    s = ok(ok(s, { type: 'turn', x: m.x, y: m.y }).state, { type: 'turn', x: m.x, y: m.y }).state;
    s = ok(s, { type: 'undo' }).state;
    expect(s.goal!.done).toBe(7);
    expect(reason(s, { type: 'undo' })).toBe('Only the last step can be undone');
    // Everything happens to be where it began.
    expect(ok(s, { type: 'reset' }).state.players[0]!.hp).toBe(20);
  });

  it('miss the bonus, but still open, when it takes too long', () => {
    let s = bare();
    s.goal!.need = 1;
    s = ok(ok(s, push).state, { type: 'push', x: 5, y: 4 }).state;
    expect(s).toMatchObject({ puzzle: { solved: true }, goal: { status: 'failed' } });
  });

  it('bend the beam at mirrors and stop it at crates', () => {
    const from = { x: -1, y: 1 };
    const right = { x: 1, y: 0 };
    expect(trace([], 4, 4, from, right).at(-1)).toEqual({ x: 4, y: 1 });
    expect(trace([{ x: 2, y: 1, mirror: '/' }], 4, 4, from, right).at(-1)).toEqual({ x: 2, y: -1 });
    expect(trace([{ x: 2, y: 1, mirror: '\\' }], 4, 4, from, right).at(-1)).toEqual({ x: 2, y: 4 });
    expect(trace([{ x: 2, y: 1 }], 4, 4, from, right).at(-1)).toEqual({ x: 2, y: 1 });
  });

  it('turn mirrors from any side, also diagonally, and turning twice changes nothing', () => {
    const s = makeRoom(2, 'mirrors', 4, team(1));
    const m = s.crates.find((c) => c.mirror)!;
    Object.assign(s.players[0]!, { x: m.x - 1, y: m.y - 1 });
    const turn: Action = { type: 'turn', x: m.x, y: m.y };
    const twice = ok(ok(s, turn).state, turn).state;
    expect(twice.crates).toEqual(s.crates);
    expect(ok(ok(s, turn).state, { type: 'undo' }).state.crates).toEqual(s.crates);
    Object.assign(s.players[0]!, { x: m.x - 2, y: m.y });
    expect(reason(s, turn)).toBe('Stand beside it to turn it');
  });
});
