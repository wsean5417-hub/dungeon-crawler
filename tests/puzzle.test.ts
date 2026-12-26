import { describe, expect, it } from 'vitest';
import { applyAction } from '../src/engine/fight';
import { cratesOnly, distanceField, tileIndex, UNREACHED } from '../src/engine/grid';
import { beam, locked, trace } from '../src/engine/puzzle';
import { makeRoom } from '../src/engine/rooms';
import type { Action, FightState } from '../src/engine/types';
import { nextStep, shortest } from './solver';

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
const SIDES = [undefined, { near: 'top', most: 2 }, { near: 'bottom', most: 2 }] as const;
const push = { type: 'push', x: 4, y: 4 };

describe('puzzle rooms', () => {
  it('can always be solved, in exactly as few steps as promised', () => {
    for (const kind of ['crates', 'mirrors'] as const) {
      for (let seed = 1; seed <= 40; seed++) {
        const room = 1 + (seed % 5);
        const s = makeRoom(room, kind, seed * 7919, team(1), seed % 2 ? DOORS : undefined, undefined, { side: SIDES[seed % 3] });
        expect(locked(s)).toBe(true);
        expect(s).toMatchObject({ status: 'exploring', enemies: [] });
        expect(shortest(s)).toHaveLength(s.goal!.need - (kind === 'crates' ? 2 : 0));
      }
    }
  });

  it('are repeatable, and fit teams of up to four', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const kind = seed % 2 ? 'crates' : 'mirrors';
      const make = () => makeRoom(1 + (seed % 5), kind, seed, team(1 + (seed % 4)), DOORS, undefined, { side: SIDES[seed % 3] });
      const s = make();
      expect(make()).toEqual(s);
      seen.add(JSON.stringify(s.crates));
      const spots = [...s.crates, ...s.players, ...s.exits.flatMap((e) => e.tiles)].map((t) => tileIndex(t.x, t.y));
      expect(new Set(spots).size).toBe(spots.length);
      const walks = distanceField(s.players[0]!, cratesOnly(s));
      for (const p of s.players) expect(walks[tileIndex(p.x, p.y)]).not.toBe(UNREACHED);
      // Every mirror can be reached.
      for (const c of s.crates.filter((c) => c.mirror)) {
        expect([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => (walks[tileIndex(c.x + dx!, c.y + dy!)] ?? UNREACHED) !== UNREACHED)).toBe(true);
      }
    }
    expect(seen.size).toBe(200);
  });

  it('keep the beam and its lamp out of every doorway', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const s = makeRoom(1 + (seed % 5), 'mirrors', seed, team(1), seed % 3 ? undefined : DOORS, undefined, { side: SIDES[seed % 4] });
      if (s.puzzle?.kind !== 'mirrors') throw new Error('No beam');
      const { from, to } = s.puzzle;
      const doors = [-2, -1, 0, 1].map((dy) => `-1,${s.entry + dy}`).concat(s.exits.flatMap((e) => e.tiles.map((t) => `${s.w},${t.y}`)));
      for (const t of [from, to, beam(s).at(-1)!]) expect(doors).not.toContain(`${t.x},${t.y}`);
    }
  });

  it('end with an open door that everyone can reach, and the bonus for the shortest way', () => {
    for (const [kind, seed] of [['crates', 3], ['crates', 8], ['mirrors', 3], ['mirrors', 8]] as const) {
      let s = makeRoom(3, kind, seed, team(1));
      expect(reason(s, { type: 'exit', exit: 'door' })).toBe('The door is locked');
      for (let i = 0; locked(s) && i < 100; i++) s = ok(s, nextStep(s)).state;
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
    expect(reason(at(0, 6, with_(0, 7)), { type: 'push', x: 0, y: 7 })).toBe('It will not go that way');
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
    // The two spare mirrors can be turned for ever, as long as the beam misses the lamp.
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
    expect(beam(twice)).toEqual(beam(s));
    expect(ok(ok(s, turn).state, { type: 'undo' }).state.crates).toEqual(s.crates);
    Object.assign(s.players[0]!, { x: m.x - 2, y: m.y });
    expect(reason(s, turn)).toBe('Stand beside it to turn it');
  });
});
