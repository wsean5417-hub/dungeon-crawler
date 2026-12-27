import { describe, expect, it } from 'vitest';
import { ENEMY, GRID_H, GRID_W, PLAYER, READY, STEALTH, WEAPONS, XP } from '../src/engine/balance';
import { threatened } from '../src/engine/ai';
import { applyAction, intoPassage, previewAttack } from '../src/engine/fight';
import { blockedTiles, cone, cratesOnly, distanceField, ground, inCover, noticed, risky, sees, tileIndex, touching, UNREACHED } from '../src/engine/grid';
import { createFight, isScenarioId, SCENARIOS } from '../src/engine/scenarios';
import { startCampaign, xpFor } from '../src/engine/run';
import { dice } from '../src/engine/random';
import { makeRoom, ROOMS } from '../src/engine/rooms';
import type { Enemy, EnemyKind, FightState, FloorKind, GoalKind, Nature, RoomKind, ScenarioId, Vec } from '../src/engine/types';
import { forecast } from './forecast';
import { botTurn, carelessTurn, play } from './bot';

const team = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));

/** Every kind of room in turn. The first room of a run is always plain. */
const ROOM_KINDS: RoomKind[] = ['plain', 'quiet', 'medbay', 'store', 'nest', 'guards', 'lair'];
const kindFor = (seed: number) => (seed % ROOMS ? ROOM_KINDS[seed % 7]! : 'plain');
const DOORS = [{ id: 'door:0', sign: 0 }, { id: 'door:1', sign: 1 }];
const PLAIN: Partial<Record<EnemyKind, Nature>> = { crawler: 'charger', trooper: 'marksman', brute: 'smasher' };

function arena(player: [number, number], enemies: [EnemyKind, number, number, Nature?][], crates: [number, number][] = []): FightState {
  const s = createFight('standard', team(1), 1);
  Object.assign(s.players[0]!, { x: player[0], y: player[1] });
  s.crates = crates.map(([x, y]) => ({ x, y }));
  s.enemies = enemies.map(([kind, x, y, nature], i): Enemy => ({ id: `e${i}`, number: i + 1, name: `Enemy ${i + 1}`, kind, nature: nature ?? PLAIN[kind]!, x, y, hp: ENEMY[kind].hp, maxHp: ENEMY[kind].hp, burning: 0, windup: null, charging: false, stunned: false, post: { x, y }, waited: false }));
  return s;
}
function ok(s: FightState, action: unknown, id = 'p0') {
  const r = applyAction(s, id, action);
  if (!r.ok) throw new Error(r.reason);
  return r;
}
const reason = (s: FightState, action: unknown, id = 'p0') => {
  const r = applyAction(s, id, action);
  return r.ok ? 'ok' : r.reason;
};

describe('player actions', () => {
  it('moves up to 4 tiles for one action and never through crates or units', () => {
    const s = arena([0, 0], [['brute', 9, 7]], [[1, 0]]);
    expect(ok(s, { type: 'move', x: 0, y: 4 }).state.players[0]).toMatchObject({ x: 0, y: 4, ap: 1 });
    expect(reason(s, { type: 'move', x: 0, y: 5 })).toBe('Cannot reach that tile');
    expect(reason(s, { type: 'move', x: 1, y: 0 })).toBe('Cannot reach that tile');
    // Two tiles away in a line, but four steps around the crate.
    const ev = ok(s, { type: 'move', x: 2, y: 0 }).events[0]!;
    expect(ev.type === 'move' && ev.path).toHaveLength(4);
  });

  it('sword needs an adjacent target, gun needs range and ammo', () => {
    let s = arena([0, 0], [['brute', 1, 0], ['brute', 6, 0], ['brute', 7, 0]]);
    expect(ok(s, { type: 'attack', weapon: 'sword', target: 'e0' }).state.enemies[0]!.hp).toBe(18);
    expect(reason(s, { type: 'attack', weapon: 'sword', target: 'e1' })).toBe('Too far');
    expect(ok(s, { type: 'attack', weapon: 'gun', target: 'e1' }).state.enemies[1]!.hp).toBe(20);
    expect(reason(s, { type: 'attack', weapon: 'gun', target: 'e2' })).toBe('7 tiles away, reaches 6');
    s.players[0]!.ammo = 0;
    expect(reason(s, { type: 'attack', weapon: 'gun', target: 'e1' })).toBe('Reload first');
    s = ok(s, { type: 'reload' }).state;
    expect(s.players[0]).toMatchObject({ ammo: WEAPONS.gun.clip, ap: 1 });
  });

  it('melee reaches all 8 squares around you, for both sides', () => {
    for (let x = 3; x <= 5; x++) {
      for (let y = 3; y <= 5; y++) {
        if (x === 4 && y === 4) continue;
        // Crates everywhere else, apart from the way round a corner.
        const crates: [number, number][] = [];
        for (let cx = 2; cx <= 6; cx++) for (let cy = 2; cy <= 6; cy++) if ((cx !== 4 || cy !== 4) && (cx !== x || cy !== y) && (cx !== x || cy !== 4)) crates.push([cx, cy]);
        const s = arena([4, 4], [['crawler', x, y]], crates);
        s.enemies[0]!.maxHp = s.enemies[0]!.hp = 20;
        expect(ok(s, { type: 'attack', weapon: 'sword', target: 'e0' }).state.enemies[0]!.hp).toBe(14);
        expect(ok(s, { type: 'end' }).state.players[0]!.hp).toBe(16);
      }
    }
    expect(reason(arena([4, 4], [['crawler', 6, 5]]), { type: 'attack', weapon: 'sword', target: 'e0' })).toBe('Too far');
  });

  it('allows two actions, then only ending the turn', () => {
    let s = arena([0, 0], [['brute', 9, 7]]);
    s = ok(s, { type: 'move', x: 1, y: 0 }).state;
    s = ok(s, { type: 'defend' }).state;
    expect(reason(s, { type: 'move', x: 2, y: 0 })).toBe('No actions left');
    expect(ok(s, { type: 'end' }).state).toMatchObject({ round: 2, players: [{ ap: 2, defending: false }] });
  });

  it('undoes moves until something else happens', () => {
    const start = arena([0, 0], [['brute', 5, 0]]);
    let s = ok(start, { type: 'move', x: 1, y: 0 }).state;
    s = ok(s, { type: 'move', x: 2, y: 0 }).state;
    s = ok(ok(s, { type: 'undo' }).state, { type: 'undo' }).state;
    expect(s).toEqual(start);
    s = ok(s, { type: 'move', x: 1, y: 0 }).state;
    s = ok(s, { type: 'attack', weapon: 'gun', target: 'e0' }).state;
    expect(reason(s, { type: 'undo' })).toBe('Nothing to undo');
  });

  it('finishing an enemy gives the action back', () => {
    const s = arena([0, 0], [['crawler', 1, 0], ['trooper', 0, 1], ['brute', 9, 7]]);
    s.enemies[0]!.hp = s.enemies[1]!.hp = 6;
    let r = ok(s, { type: 'attack', weapon: 'sword', target: 'e0' });
    r = ok(r.state, { type: 'attack', weapon: 'sword', target: 'e1' });
    expect(r.state.players[0]!.ap).toBe(2);
    expect(r.events).toContainEqual({ type: 'momentum', id: 'p0' });
    // Aliens leave a med cell, troopers do not.
    expect(r.state.pickups).toEqual([{ x: 1, y: 0 }]);
  });

  it('a med cell on top of another makes one that heals for both', () => {
    const s = arena([4, 4], [['crawler', 5, 4], ['brute', 9, 7]]);
    s.enemies[0]!.hp = 1;
    s.pickups = [{ x: 5, y: 4 }];
    s.players[0]!.hp = 5;
    const r = ok(s, { type: 'attack', weapon: 'sword', target: 'e0' }).state;
    expect(r.pickups).toEqual([{ x: 5, y: 4, count: 2 }]);
    expect(ok(r, { type: 'move', x: 5, y: 4 }).state).toMatchObject({ pickups: [], players: [{ hp: 11 }] });
  });

  it('med cells heal up to full, cannot be undone, and wait for someone who needs them', () => {
    const s = arena([0, 0], [['brute', 9, 7]]);
    s.pickups = [{ x: 1, y: 0 }];
    expect(ok(s, { type: 'move', x: 2, y: 0 }).state.pickups).toHaveLength(1);
    s.players[0]!.hp = 18;
    const r = ok(s, { type: 'move', x: 2, y: 0 });
    expect(r.state).toMatchObject({ pickups: [], players: [{ hp: 20 }] });
    expect(reason(r.state, { type: 'undo' })).toBe('Nothing to undo');
  });

  it('a med cell under your feet heals you when your next turn starts', () => {
    const s = arena([0, 0], [['crawler', 1, 0]]);
    s.pickups = [{ x: 0, y: 0 }];
    expect(ok(s, { type: 'end' }).state).toMatchObject({ pickups: [], players: [{ hp: 19 }] });
  });

  it('never changes the state it was given', () => {
    const s = arena([4, 0], [['crawler', 5, 0]]);
    const before = JSON.stringify(s);
    ok(s, { type: 'attack', weapon: 'sword', target: 'e0' });
    ok(s, { type: 'end' });
    ok(ok(s, { type: 'end' }).state, { type: 'end' });
    forecast(s);
    expect(JSON.stringify(s)).toBe(before);
  });

  it('clears the room when the last enemy falls', () => {
    const s = arena([0, 0], [['crawler', 1, 0]]);
    s.enemies[0]!.hp = 6;
    const r = ok(s, { type: 'attack', weapon: 'sword', target: 'e0' });
    expect(r.state.status).toBe('exploring');
    expect(r.events).toContainEqual({ type: 'cleared' });
    expect(reason(r.state, { type: 'end' })).toBe('The fight is over');
  });
});

describe('ready to fire', () => {
  const aim = (way: 'right' | 'up') => ({ type: 'aim', ...(way === 'up' ? { x: 0, y: 0 } : { x: 9, y: 4 }) });

  it('shoots and stops the first enemy to move into the cone, and only that one', () => {
    const s = ok(arena([0, 4], [['crawler', 7, 4], ['crawler', 7, 5]]), aim('right')).state;
    s.enemies[0]!.hp = s.enemies[0]!.maxHp = 20;
    const r = ok(s, { type: 'end' });
    // Stopped on the edge of the cone instead of walking its full 3 tiles.
    expect(r.state.enemies[0]).toMatchObject({ x: 6, y: 4, hp: 20 - READY.damage });
    expect(r.state.enemies[1]).toMatchObject({ hp: 8 });
    expect(r.state.enemies[1]!.x).toBeLessThan(6);
    expect(r.events.filter((e) => e.type === 'snap')).toHaveLength(1);
    expect(r.state.players[0]).toMatchObject({ ammo: 2, aiming: null, ap: 2 });
  });

  it('does nothing about enemies outside it, or inside it but standing still', () => {
    const behind = ok(ok(arena([5, 4], [['crawler', 1, 4]]), aim('right')).state, { type: 'end' });
    expect(behind.state.players[0]!.hp).toBe(16);
    const still = ok(ok(arena([0, 4], [['trooper', 5, 4]]), aim('right')).state, { type: 'end' });
    expect(still.state.players[0]).toMatchObject({ hp: 16, ammo: 3, aiming: null });
  });

  it('a brute takes the hit and keeps coming, even mid-charge, unless it dies', () => {
    const s = arena([0, 4], [['brute', 5, 4]]);
    Object.assign(s.enemies[0]!, { windup: [4, 3, 2, 1, 0].map((x) => ({ x, y: 4 })), charging: true });
    const hit = ok(ok(s, aim('right')).state, { type: 'end' }).state;
    expect(hit.enemies[0]!.hp).toBe(24 - READY.damage);
    expect(hit.players[0]!.hp).toBe(13);
    s.enemies[0]!.hp = READY.damage;
    const dead = ok(ok(s, aim('right')).state, { type: 'end' }).state;
    expect(dead).toMatchObject({ status: 'exploring', enemies: [], players: [{ hp: 20 }] });
  });

  it('shoots a charging brute on the tile where it enters the cone', () => {
    const s = arena([0, 4], [['brute', 9, 4], ['crawler', 8, 4]]);
    s.enemies[0]!.hp = READY.damage;
    Object.assign(s.enemies[0]!, { windup: [8, 7, 6, 5, 4].map((x) => ({ x, y: 4 })), charging: true });
    s.enemies[1]!.hp = 7;
    const r = ok(ok(s, aim('right')).state, { type: 'end' });
    // It flattens the crawler on its way, then drops 6 tiles from the player, short of the end of its lane.
    expect(r.events.find((e) => e.type === 'charge')).toMatchObject({ path: [{ x: 8 }, { x: 7 }, { x: 6 }], hits: [{ target: 'e1' }], done: false });
    expect(r.state).toMatchObject({ status: 'exploring', pickups: [{ x: 6, y: 4 }, { x: 8, y: 4 }], players: [{ hp: 20 }] });
  });

  it('does not shoot a brute whose charge is blocked before it reaches the cone', () => {
    const s = arena([0, 4], [['brute', 8, 4], ['trooper', 7, 4]]);
    Object.assign(s.enemies[0]!, { windup: [7, 6, 5, 4, 3].map((x) => ({ x, y: 4 })), charging: true });
    const { events } = ok(ok(s, aim('right')).state, { type: 'end' });
    expect(events.find((e) => e.type === 'charge')).toMatchObject({ path: [] });
    expect(events.some((e) => e.type === 'snap' && e.hit.target === 'e0')).toBe(false);
  });

  it('follows you when you move, turning is free, and it needs a bullet', () => {
    let s = ok(arena([0, 4], [['crawler', 9, 0]]), aim('right')).state;
    expect(s.players[0]!.ap).toBe(1);
    s = ok(s, { type: 'move', x: 0, y: 3 }).state;
    expect(s.players[0]).toMatchObject({ aiming: { x: 1, y: 0 }, ap: 0 });
    s = ok(s, aim('up')).state;
    expect(s.players[0]).toMatchObject({ aiming: { x: 0, y: -1 }, ap: 0 });
    expect(reason(s, aim('up'))).toBe('Already aiming there');
    s.players[0]!.aiming = null;
    expect(reason(s, aim('up'))).toBe('No actions left');
    Object.assign(s.players[0]!, { ap: 1, ammo: 0 });
    expect(reason(s, aim('up'))).toBe('Reload first');
  });

  it('a charger runs straight into it, a flanker goes round', () => {
    const turn = (nature: Nature) => ok(ok(arena([0, 4], [['crawler', 7, 4, nature], ['trooper', 9, 0]]), aim('right')).state, { type: 'end' }).events;
    expect(turn('charger').some((e) => e.type === 'snap')).toBe(true);
    expect(turn('flanker').some((e) => e.type === 'snap')).toBe(false);
  });
});

describe('aiming at any angle', () => {
  const s = arena([4, 4], [['brute', 0, 0]]);
  const has = (tiles: Vec[], x: number, y: number) => tiles.some((t) => t.x === x && t.y === y);

  it('covers the tiles within 45 degrees, straight or not', () => {
    const right = cone(s, { x: 0, y: 4 }, { x: 1, y: 0 });
    expect(right).toHaveLength(18);
    expect([has(right, 1, 4), has(right, 1, 5), has(right, 3, 6), has(right, 6, 4), has(right, 7, 4)]).toEqual([true, false, true, true, false]);
    const diagonal = cone(s, { x: 0, y: 0 }, { x: 1, y: 1 });
    expect(diagonal).toHaveLength(15);
    expect([has(diagonal, 1, 1), has(diagonal, 3, 3), has(diagonal, 1, 0), has(diagonal, 5, 1)]).toEqual([true, true, false, true]);
  });

  it('always covers the tile it was pointed at, in range, and never wraps behind', () => {
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      if (x === 4 && y === 4) continue;
      const next = ok(s, { type: 'aim', x, y }).state;
      const gold = cone(next, next.players[0]!, next.players[0]!.aiming!);
      expect(has(gold, x, y)).toBe(Math.abs(x - 4) + Math.abs(y - 4) <= WEAPONS.gun.range);
      expect(has(gold, 8 - x, 8 - y)).toBe(false);
    }
  });

  it('two tiles the same way are the same aim', () => {
    const once = ok(s, { type: 'aim', x: 5, y: 6 }).state;
    expect(once.players[0]!.aiming).toEqual({ x: 1, y: 2 });
    expect(reason(once, { type: 'aim', x: 4, y: 4 })).toBe('Pick another tile');
    const far = arena([0, 0], [['brute', 9, 7]]);
    expect(reason(ok(far, { type: 'aim', x: 1, y: 1 }).state, { type: 'aim', x: 6, y: 6 })).toBe('Already aiming there');
  });
});

describe('the gap between two crates that touch at a corner', () => {
  const gap: [number, number][] = [[4, 3], [3, 4]];

  it('stops melee and shoves, both ways, but one crate does not', () => {
    const s = arena([3, 3], [['crawler', 4, 4]], gap);
    expect(reason(s, { type: 'attack', weapon: 'sword', target: 'e0' })).toBe('Crates in the way');
    expect(reason(s, { type: 'shove', target: 'e0' })).toBe('Crates in the way');
    expect(reason(arena([3, 3], [['crawler', 4, 4]], [[4, 3]]), { type: 'attack', weapon: 'sword', target: 'e0' })).toBe('ok');
    const { events } = ok(s, { type: 'end' });
    // It has to walk round first, so if it bites it is from somewhere else.
    const move = events.find((e) => e.type === 'move');
    expect(move?.type === 'move' && move.path.length).toBeTruthy();
  });

  it('a barrel can close it too, and an enemy cannot be shoved through it', () => {
    const s = arena([3, 3], [['crawler', 4, 4]], [[4, 3]]);
    s.barrels = [{ id: 'b', x: 3, y: 4, leaves: 'ice' }];
    expect(reason(s, { type: 'attack', weapon: 'sword', target: 'e0' })).toBe('Crates in the way');
    const pushed = ok(arena([3, 3], [['crawler', 4, 4]], [[5, 4], [4, 5]]), { type: 'shove', target: 'e0' }).state;
    expect(pushed.enemies[0]).toMatchObject({ x: 4, y: 4, hp: 4, stunned: true });
  });

  it('stops shots when both crates are tall', () => {
    const s = arena([2, 2], [['trooper', 5, 5]], gap);
    expect(reason(s, { type: 'attack', weapon: 'gun', target: 'e0' })).toBe('ok');
    s.crates = s.crates.map((c) => ({ ...c, tall: true }));
    expect(reason(s, { type: 'attack', weapon: 'gun', target: 'e0' })).toBe('No clear shot');
  });
});

describe('enemies cut off by fire', () => {
  const burning = (s: FightState, tiles: [number, number][]) => {
    s.floor = tiles.map(([x, y]) => ({ x, y, kind: 'fire' as const, left: 9 }));
    return s;
  };
  const wall = (x: number, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i): [number, number] => [x, from + i]);
  const run = (s: FightState, turns: number) => {
    const seen = [s.enemies[0]!];
    for (let i = 0; i < turns && s.status === 'fighting'; i++) {
      s = ok(s, { type: 'end' }).state;
      if (s.enemies[0]) seen.push(s.enemies[0]);
    }
    return { s, seen };
  };

  it('go round straight away if there is a way, even a longer one', () => {
    const { s, seen } = run(burning(arena([1, 4], [['brute', 7, 4]]), wall(6, 1, 7)), 3);
    expect(seen[1]).toMatchObject({ y: 2 });
    expect(seen.every((e) => e.burning === 0)).toBe(true);
    expect(s.enemies[0]!.hp).toBe(24);
  });

  it('with no way round, wait one turn at most and then go through', () => {
    for (const [kind, nature] of [['brute', 'smasher'], ['crawler', 'charger'], ['crawler', 'flanker']] as const) {
      const { seen } = run(burning(arena([1, 4], [[kind, 7, 4, nature], ['trooper', 9, 7]]), wall(6, 0, 7)), 2);
      expect(seen[1]!.x, nature).toBeGreaterThan(6);
      expect(seen[2]!.x, nature).toBeLessThan(7);
    }
  });

  it('go round their own side when it blocks the way', () => {
    // A trooper that is happy where it is fills the short way in.
    const crates = Array.from({ length: 7 }, (_, y): [number, number] => [5, y]).filter(([, y]) => y !== 4);
    const s = arena([1, 4], [['crawler', 6, 4], ['trooper', 5, 4]], crates);
    s.enemies[0]!.waited = true;
    expect(ok(s, { type: 'end' }).state.enemies[0]!.y).toBeGreaterThan(4);
    // Clever ones too, once the time for circling is over: one turn stuck, then round.
    const late = { ...s, round: 9, enemies: s.enemies.map((e, i) => (i ? e : { ...e, nature: 'flanker' as const, waited: false })) };
    const { seen } = run(late, 2);
    expect(seen[1]).toMatchObject({ x: 6, y: 4 });
    expect(seen[2]!.y).toBeGreaterThan(4);
  });

  it('a barrel in the way counts as something that may be gone', () => {
    // The trooper sets it off, which lets the crawler through in the same turn.
    const crates = Array.from({ length: 8 }, (_, y): [number, number] => [3, y]).filter(([, y]) => y !== 4);
    const s = arena([2, 4], [['trooper', 9, 4], ['crawler', 6, 4]], crates);
    s.barrels = [{ id: 'b', x: 3, y: 4, leaves: 'water' }];
    const { events } = ok(s, { type: 'end' });
    expect(events).toContainEqual(expect.objectContaining({ type: 'attack', id: 'e1' }));
    expect(threatened(s, s.enemies[1]!)[tileIndex(2, 4)]).toBe(1);
  });
});

describe('shove', () => {
  const shove = { type: 'shove', target: 'e0' };

  it('pushes an enemy straight back, diagonals included', () => {
    expect(ok(arena([4, 4], [['trooper', 5, 4]]), shove).state).toMatchObject({ enemies: [{ x: 6, y: 4, hp: 12, stunned: false }], players: [{ ap: 1 }] });
    expect(ok(arena([4, 4], [['crawler', 3, 3]]), shove).state.enemies[0]).toMatchObject({ x: 2, y: 2 });
    expect(reason(arena([4, 4], [['crawler', 6, 4]]), shove)).toBe('Too far');
    expect(reason(arena([4, 4], [['brute', 5, 4]]), shove)).toBe('Too heavy');
  });

  it('into a crate or wall it hurts and stuns, into another enemy it does so to both', () => {
    expect(ok(arena([4, 4], [['crawler', 5, 4]], [[6, 4]]), shove).state.enemies[0]).toMatchObject({ x: 5, hp: 4, stunned: true });
    expect(ok(arena([8, 4], [['crawler', 9, 4]]), shove).state.enemies[0]).toMatchObject({ x: 9, hp: 4, stunned: true });
    const both = ok(arena([4, 4], [['crawler', 5, 4], ['trooper', 6, 4]]), shove).state.enemies;
    expect(both).toMatchObject([{ hp: 4, stunned: true }, { hp: 8, stunned: true }]);
    const heavy = ok(arena([4, 4], [['crawler', 5, 4], ['brute', 6, 4]]), shove).state.enemies;
    expect(heavy).toMatchObject([{ hp: 4, stunned: true }, { hp: 20, stunned: false }]);
  });

  it('a stunned enemy loses its next turn', () => {
    const turn = (s: FightState) => ok(s, { type: 'end' }).state;
    const next = turn(ok(arena([4, 4], [['trooper', 5, 4]], [[6, 4]]), shove).state);
    expect(next).toMatchObject({ players: [{ hp: 20 }], enemies: [{ stunned: false }] });
    expect(turn(next).players[0]!.hp).toBe(16);
    const hit = ok(arena([4, 4], [['crawler', 5, 4]], [[6, 4]]), shove).state;
    expect(turn(hit).players[0]!.hp).toBe(20);
    expect(turn(turn(hit)).players[0]!.hp).toBe(16);
    const away = turn(ok(hit, { type: 'move', x: 2, y: 4 }).state);
    expect(away.enemies[0]).toMatchObject({ x: 5, y: 4 });
    expect(away.players[0]!.hp).toBe(20);
  });

  it('whoever hits a defending player up close is hit back and loses a turn, but nobody from afar is', () => {
    const after = (s: FightState) => ok(ok(s, { type: 'defend' }).state, { type: 'end' }).state;
    const s = after(arena([4, 4], [['crawler', 5, 4], ['crawler', 3, 4], ['trooper', 8, 4]]));
    expect(s.players[0]!.hp).toBe(20 - 2 - 2 - 2);
    expect(s.enemies.map((e) => [e.hp, e.stunned, 'answered' in e])).toEqual([[5, true, false], [5, true, false], [12, false, false]]);
    expect(ok(arena([4, 4], [['crawler', 5, 4]]), { type: 'end' }).state.enemies[0]).toMatchObject({ hp: 8, stunned: false });
  });

  it('can finish an enemy, which gives the action back once', () => {
    const s = arena([4, 4], [['crawler', 5, 4], ['crawler', 6, 4], ['trooper', 9, 0]]);
    s.enemies[0]!.hp = s.enemies[1]!.hp = 2;
    expect(ok(s, shove).state).toMatchObject({ enemies: [{ id: 'e2' }], players: [{ ap: 2 }] });
  });

  it('can put an enemy in the way of a charge', () => {
    const s = arena([4, 5], [['crawler', 4, 4], ['brute', 9, 3]]);
    Object.assign(s.enemies[1]!, { windup: [8, 7, 6, 5, 4].map((x) => ({ x, y: 3 })), charging: true });
    s.enemies[0]!.hp = 7;
    const r = ok(ok(s, shove).state, { type: 'end' });
    expect(r.events.some((e) => e.type === 'charge')).toBe(true);
  });
});

describe('tall crates', () => {
  const walled = (...enemies: Parameters<typeof arena>[1]) => {
    const s = arena([2, 4], enemies);
    s.crates = [{ x: 4, y: 4, tall: true }];
    return s;
  };

  it('stop every shot, both ways, and ready to fire too', () => {
    const s = walled(['trooper', 6, 4]);
    expect(reason(s, { type: 'attack', weapon: 'gun', target: 'e0' })).toBe('No clear shot');
    expect(forecast(s).size).toBe(0);
    expect(threatened(s, s.enemies[0]!)[tileIndex(2, 4)]).toBe(0);
    const gold = cone(s, { x: 2, y: 4 }, { x: 1, y: 0 });
    expect(gold).toContainEqual({ x: 3, y: 4 });
    expect(gold).not.toContainEqual({ x: 6, y: 4 });
  });

  it('sight is the same from both ends', () => {
    const s = makeRoom(5, 'plain', 5, team(1));
    for (let a = 0; a < 120; a += 7) for (let b = 0; b < 120; b++) {
      const [p, q] = [a, b].map((i) => ({ x: i % GRID_W, y: Math.floor(i / GRID_W) })) as [Vec, Vec];
      expect(sees(s, p, q)).toBe(sees(s, q, p));
    }
  });

  it('a trooper walks round one instead of waiting for good', () => {
    for (const nature of ['marksman', 'hunter'] as const) {
      let s = walled(['trooper', 6, 4, nature]);
      for (let i = 0; i < 8 && s.players[0]!.hp === 20; i++) s = ok(s, { type: 'end' }).state;
      expect(s.players[0]!.hp, nature).toBeLessThan(20);
    }
  });
});

describe('dodging a player who is aiming', () => {
  // Boxed into a corridor, so the only way in is through the cone.
  const corridor = (number: number) => {
    const crates: [number, number][] = [];
    for (let x = 0; x < 10; x++) crates.push([x, 3], [x, 5]);
    const s = arena([1, 4], [['crawler', 8, 4, 'flanker'], ['brute', 0, 0]], crates);
    s.enemies[0]!.number = number;
    return s;
  };
  const turn = (s: FightState) => ok(s.players[0]!.aiming ? s : ok(s, { type: 'aim', x: 9, y: 4 }).state, { type: 'end' }).state;

  it('clever crawlers sometimes hang back, but never two turns running', () => {
    const waits: number[] = [];
    for (const number of [1, 2]) {
      let s = corridor(number);
      let still = 0;
      for (let i = 0; i < 4 && s.enemies.some((e) => e.id === 'e0'); i++) {
        const x = s.enemies[0]!.x;
        s = turn(s);
        const same = s.enemies[0]!.id === 'e0' && s.enemies[0]!.x >= x;
        if (same) waits.push(number);
        still = same ? still + 1 : 0;
        expect(still).toBeLessThan(2);
      }
    }
    expect(waits.length).toBeGreaterThan(0);
  });

  it('ice in the cone does not break their path', () => {
    const s = arena([1, 4], [['crawler', 8, 4, 'flanker'], ['brute', 0, 0]]);
    s.round = 9;
    s.floor = Array.from({ length: 80 }, (_, i) => ({ x: i % 10, y: Math.floor(i / 10), kind: 'ice' as const, left: null }));
    for (const e of ok(ok(s, { type: 'aim', x: 9, y: 4 }).state, { type: 'end' }).events) {
      if (e.type !== 'move') continue;
      let at: Vec = s.enemies.find((u) => u.id === e.id)!;
      for (const t of e.path) {
        expect(Math.abs(t.x - at.x) + Math.abs(t.y - at.y)).toBe(1);
        at = t;
      }
    }
  });
});

describe('barrels', () => {
  const withBarrel = (leaves: FloorKind, at: [number, number], player: [number, number], ...enemies: Parameters<typeof arena>[1]) => {
    const s = arena(player, enemies);
    s.barrels = [{ id: 'b', x: at[0], y: at[1], leaves }];
    return s;
  };
  const shoot = { type: 'attack', weapon: 'gun', target: 'b' };

  it('hurt everyone within a tile, either side, and block the way until then', () => {
    const s = withBarrel('fire', [5, 4], [1, 4], ['brute', 6, 5], ['trooper', 5, 3], ['trooper', 7, 4]);
    expect(reason(s, { type: 'move', x: 5, y: 4 })).toBe('Cannot reach that tile');
    const r = ok(s, shoot).state;
    expect(r.enemies.map((e) => e.hp)).toEqual([18, 6, 12]);
    expect(r).toMatchObject({ barrels: [], players: [{ hp: 20, ammo: 2, ap: 1 }] });
    expect(r.floor.map((f) => f.kind)).toEqual(Array(9).fill('fire'));
    // The state it was given is untouched.
    expect(s).toMatchObject({ floor: [], barrels: [{ id: 'b' }] });
    expect(ok({ ...s, players: [{ ...s.players[0]!, x: 4 }] }, shoot).state.players[0]!.hp).toBe(14);
    // Only fuel explodes. The rest burst, which stings.
    for (const leaves of ['ice', 'water'] as const) expect(ok({ ...s, barrels: [{ ...s.barrels[0]!, leaves }] }, shoot).state.enemies.map((e) => e.hp)).toEqual([22, 10, 12]);
  });

  it('of fuel break the crates beside them, and leave fire in every direction', () => {
    const s = withBarrel('fire', [5, 4], [1, 4], ['brute', 9, 0]);
    s.crates = [{ x: 6, y: 3, tall: true }, { x: 4, y: 5 }, { x: 7, y: 4, tall: true }, { x: 5, y: 6 }];
    const { state: r, events } = ok(s, shoot);
    expect(r.crates).toEqual([{ x: 6, y: 3, broken: true }, { x: 7, y: 4, tall: true }, { x: 5, y: 6 }]);
    expect(r.wrecks).toEqual([{ x: 4, y: 5 }]);
    expect(events.find((e) => e.type === 'blast')).toMatchObject({ broken: { crates: r.crates, wrecks: r.wrecks } });
    // Everywhere but where a crate still stands, and the wreckage burns too.
    expect(r.floor).toHaveLength(8);
    expect(r.floor.some((f) => f.x === 4 && f.y === 5)).toBe(true);
    expect(ground(r)[tileIndex(4, 5)]).toBe(0);
    expect([sees(s, { x: 5, y: 2 }, { x: 8, y: 5 }), sees(r, { x: 6, y: 2 }, { x: 6, y: 5 })]).toEqual([false, true]);
    // Two in a row bring a tall one all the way down.
    const twice = ok({ ...s, barrels: [...s.barrels, { id: 'b2', x: 6, y: 4, leaves: 'fire' }] }, shoot).state;
    expect(twice.wrecks).toContainEqual({ x: 6, y: 3 });
    // The rest only burst.
    for (const leaves of ['ice', 'water'] as const) expect(ok({ ...s, barrels: [{ ...s.barrels[0]!, leaves }] }, shoot).state).toMatchObject({ crates: s.crates, wrecks: [] });
    // Nowhere left to hide.
    const spooky = withBarrel('fire', [5, 4], [1, 4], ['ghost', 6, 5], ['brute', 9, 0]);
    spooky.crates = [{ x: 6, y: 5 }];
    spooky.enemies[0]!.inside = true;
    const seen = ok(spooky, shoot).state.enemies[0]!;
    expect([seen.inside, seen.hp === spooky.enemies[0]!.hp]).toEqual([undefined, true]);
  });

  it('set each other off', () => {
    const s = withBarrel('ice', [5, 4], [1, 4], ['trooper', 7, 5]);
    s.barrels = [...s.barrels, { id: 'b2', x: 6, y: 4, leaves: 'water' }];
    const r = ok(s, shoot);
    expect(r.events.filter((e) => e.type === 'blast')).toHaveLength(2);
    expect(r.state.enemies[0]!.hp).toBe(10);
  });

  it('an enemy shoved into one takes both, and you are out of reach', () => {
    const s = withBarrel('fire', [6, 4], [4, 4], ['crawler', 5, 4], ['brute', 0, 0]);
    expect(ok(s, { type: 'shove', target: 'e0' }).state).toMatchObject({ enemies: [{ id: 'e1' }], players: [{ hp: 20, ap: 2 }] });
  });

  it('one kill or three, an action never earns more than itself back', () => {
    const s = withBarrel('fire', [5, 4], [1, 4], ['crawler', 5, 5], ['crawler', 5, 3], ['brute', 9, 0]);
    s.enemies[0]!.hp = s.enemies[1]!.hp = 6;
    expect(ok(s, shoot).state.players[0]!.ap).toBe(2);
  });

  it('fire burns twice, then goes out', () => {
    let s = ok(withBarrel('fire', [5, 4], [1, 4], ['trooper', 5, 3], ['brute', 9, 0]), shoot).state;
    expect(s.enemies[0]).toMatchObject({ hp: 6, burning: 2 });
    s.enemies[1]!.hp = 24;
    s = ok(s, { type: 'end' }).state;
    expect(s.enemies[0]!.hp).toBe(4);
    expect(s.floor).toHaveLength(9);
    for (let i = 0; i < 2; i++) s = ok(s, { type: 'end' }).state;
    expect(s.floor).toEqual([]);
  });

  it('players burn too, water puts it out, and stepping in cannot be undone', () => {
    const s = arena([2, 4], [['trooper', 9, 0]]);
    s.floor = [{ x: 3, y: 4, kind: 'fire', left: 3 }, { x: 5, y: 4, kind: 'water', left: null }];
    const lit = ok(s, { type: 'move', x: 3, y: 4 }).state;
    expect(lit.players[0]!.burning).toBe(2);
    expect(reason(lit, { type: 'undo' })).toBe('Nothing to undo');
    expect(ok(lit, { type: 'move', x: 5, y: 4 }).state.players[0]!.burning).toBe(0);
    const out = ok(ok(lit, { type: 'move', x: 3, y: 7 }).state, { type: 'end' });
    expect(out.events.filter((e) => e.type === 'burn')).toHaveLength(1);
    // Running through it is enough.
    const wet = { ...lit, floor: [3, 4, 5].map((y) => ({ x: 4, y, kind: 'water' as const, left: null })) };
    expect(ok(wet, { type: 'move', x: 6, y: 4 }).state.players[0]!.burning).toBe(0);
    // Going past goes round.
    expect(ok(s, { type: 'move', x: 4, y: 4 }).state.players[0]!.burning).toBe(0);
  });

  it('can still be set off once the room is clear, without putting anyone down', () => {
    const s = withBarrel('fire', [5, 4], [4, 4]);
    s.status = 'exploring';
    Object.assign(s.players[0]!, { hp: 3, ap: 0 });
    const { state: r, events } = ok(s, shoot);
    // The damage shown is the health really lost.
    expect(events).toContainEqual(expect.objectContaining({ type: 'blast', hits: [expect.objectContaining({ damage: 2, hp: 1 })] }));
    expect(r).toMatchObject({ status: 'exploring', barrels: [], floor: [], players: [{ hp: 1, burning: 0, ammo: 3 }] });
    expect(reason(s, { type: 'attack', weapon: 'laser', target: 'b' })).toBe('Unknown target');
    expect(reason({ ...s, players: [{ ...s.players[0]!, x: 0, y: 0 }] }, shoot)).toBe('9 tiles away, reaches 6');
    expect(ok({ ...s, barrels: [{ ...s.barrels[0]!, leaves: 'ice' }] }, shoot).state.floor).toHaveLength(9);
  });

  it('ice takes two steps a tile', () => {
    const s = arena([2, 4], [['trooper', 9, 0]]);
    s.floor = Array.from({ length: 8 }, (_, y) => ({ x: 3, y, kind: 'ice' as const, left: null }));
    expect(reason(s, { type: 'move', x: 6, y: 4 })).toBe('Cannot reach that tile');
    const r = ok(s, { type: 'move', x: 5, y: 4 });
    expect(r.events[0]).toMatchObject({ path: [{ x: 3, y: 4 }, { x: 4, y: 4 }, { x: 5, y: 4 }] });
  });

  it('a trooper shoots one beside you, unless its friends are there too', () => {
    const s = withBarrel('fire', [5, 4], [4, 4], ['trooper', 9, 4]);
    expect(ok(s, { type: 'end' }).state.barrels).toEqual([]);
    // One that would only sting is not worth it while there is a clear shot at you.
    const shot = ok(withBarrel('ice', [3, 3], [4, 4], ['trooper', 9, 4]), { type: 'end' }).state;
    expect(shot.barrels).toHaveLength(1);
    expect(shot.players[0]!.hp).toBeLessThan(20);
    const friend = withBarrel('fire', [5, 4], [4, 4], ['trooper', 9, 4], ['brute', 6, 5]);
    expect(ok(friend, { type: 'end' }).state.barrels).toHaveLength(1);
  });

  it('a brute that charges into one sets it off', () => {
    const s = withBarrel('fire', [4, 4], [0, 0], ['brute', 8, 4]);
    Object.assign(s.enemies[0]!, { windup: [7, 6, 5].map((x) => ({ x, y: 4 })), charging: true });
    const r = ok(s, { type: 'end' });
    expect(r.events.some((e) => e.type === 'blast')).toBe(true);
    expect(r.state.enemies[0]!.hp).toBe(18);
  });

  it('a charge that stops short of one leaves it alone', () => {
    const s = withBarrel('ice', [2, 4], [0, 0], ['brute', 8, 4]);
    Object.assign(s.enemies[0]!, { windup: [7, 6, 5, 4, 3].map((x) => ({ x, y: 4 })), charging: true });
    const r = ok(s, { type: 'end' });
    expect(r.events.some((e) => e.type === 'charge')).toBe(true);
    expect(r.state.barrels).toHaveLength(1);
  });

  it('enemies walk round fire', () => {
    const s = arena([0, 4], [['crawler', 4, 4]]);
    s.floor = [{ x: 3, y: 4, kind: 'fire', left: 3 }];
    expect(ok(s, { type: 'end' }).state.enemies[0]!.burning).toBe(0);
  });

  it('can end the fight either way, and a draw is a loss', () => {
    const won = withBarrel('fire', [5, 4], [1, 4], ['crawler', 5, 5]);
    won.enemies[0]!.hp = 6;
    expect(ok(won, shoot).state).toMatchObject({ status: 'exploring', floor: [], players: [{ burning: 0 }] });
    const both = withBarrel('fire', [5, 4], [4, 4], ['crawler', 5, 5]);
    both.enemies[0]!.hp = both.players[0]!.hp = 6;
    expect(ok(both, shoot).state.status).toBe('lost');
    const burnt = arena([4, 4], [['brute', 9, 0]]);
    Object.assign(burnt.players[0]!, { hp: 2, burning: 1 });
    expect(ok(burnt, { type: 'end' }).state.status).toBe('lost');
  });

  it('going down after everyone else has finished starts the enemy turn', () => {
    const s = makeRoom(0, 'plain', 1, team(2));
    s.players[1]!.ended = true;
    Object.assign(s.players[0]!, { x: 4, y: 4, hp: 1 });
    s.crates = [];
    s.barrels = [{ id: 'b', x: 5, y: 4, leaves: 'ice' }];
    expect(ok(s, shoot).state).toMatchObject({ round: 2, status: 'fighting' });
  });
});

describe('unaware enemies', () => {
  const quiet = (x: number) => {
    const s = arena([x, 4], [['crawler', 8, 4], ['trooper', 9, 0]]);
    s.alertedAt = null;
    return s;
  };

  it('wander one tile a turn, never far from their post', () => {
    let s = quiet(0);
    const places = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const next = ok(s, { type: 'end' }).state;
      next.enemies.forEach((e, n) => {
        expect(Math.abs(e.x - s.enemies[n]!.x) + Math.abs(e.y - s.enemies[n]!.y)).toBe(1);
        expect(Math.abs(e.x - e.post.x) + Math.abs(e.y - e.post.y)).toBeLessThanOrEqual(2);
      });
      places.add(`${next.enemies[0]!.x},${next.enemies[0]!.y}`);
      s = next;
    }
    expect(places.size).toBeGreaterThan(3);
    expect(s).toMatchObject({ alertedAt: null, players: [{ hp: 20 }] });
  });

  it('can walk into you, but only where you were warned, and you get a turn before they act', () => {
    let caught = 0;
    for (let seed = 1; seed < 200; seed++) {
      let s = makeRoom(1 + (seed % 5), 'quiet', seed, team(1));
      const pick = dice(seed);
      for (let i = 0; i < 6 && s.alertedAt === null; i++) {
        const maybe = risky(s);
        const spots = [...maybe.keys()].filter((t) => maybe[t] && blockedTiles(s)[t] !== 1);
        if (spots.length) {
          const t = spots[pick(spots.length)]!;
          s = { ...s, players: [{ ...s.players[0]!, x: t % GRID_W, y: Math.floor(t / GRID_W) }] };
        }
        const safe = noticed(s)[tileIndex(s.players[0]!.x, s.players[0]!.y)] === 0;
        const warned = maybe[tileIndex(s.players[0]!.x, s.players[0]!.y)] === 1;
        const next = ok(s, { type: 'end' }).state;
        if (safe && next.alertedAt !== null) {
          expect(warned).toBe(true);
          expect(next).toMatchObject({ round: s.round + 1, players: [{ hp: 20, ap: 2 }] });
          caught++;
        }
        s = next;
      }
    }
    expect(caught).toBeGreaterThan(10);
  });

  it('wake when a player comes close to them, which cannot be undone', () => {
    const s = ok(ok(quiet(0), { type: 'move', x: 2, y: 4 }).state, { type: 'move', x: 3, y: 4 }).state;
    expect(s.alertedAt).toBeNull();
    s.players[0]!.ap = 1;
    const r = ok(s, { type: 'move', x: 5, y: 4 });
    expect(r.events.at(-1)).toEqual({ type: 'alert', ids: ['e0'] });
    expect(r.state.enemies.map((e) => e.unaware)).toEqual([undefined, true]);
    expect(reason(r.state, { type: 'undo' })).toBe('Nothing to undo');
    expect(ok(r.state, { type: 'end' }).state.players[0]!.hp).toBe(16);
  });

  it('are never close enough at the start to notice you with their first step', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const s = makeRoom(1 + (seed % 5), 'quiet', seed, team(1 + (seed % 4)));
      if (s.alertedAt !== null) continue;
      const near = [noticed(s), risky(s)];
      for (const p of s.players) expect(near.some((zone) => zone[tileIndex(p.x, p.y)])).toBe(false);
    }
  });

  it('walks round the tiles where you would be noticed, if a move can', () => {
    const s = arena([0, 0], [['crawler', 0, 4]]);
    s.alertedAt = null;
    // The other route of the same length passes (0, 1), which is too close.
    const { state, events } = ok(s, { type: 'move', x: 2, y: 1 });
    expect(events).toHaveLength(1);
    expect(state).toMatchObject({ alertedAt: null, players: [{ x: 2, y: 1 }] });
    s.crates = [{ x: 1, y: 0 }];
    expect(ok(s, { type: 'move', x: 2, y: 1 }).state.alertedAt).toBe(1);
  });

  /** One in the middle, one close to it, one further off, and one at the far end. */
  const crowd = () => {
    const s = arena([1, 4], [['trooper', 6, 4], ['crawler', 8, 5], ['crawler', 10, 5], ['trooper', 9, 0]]);
    s.alertedAt = null;
    s.foes = 4;
    return s;
  };
  const awake = (s: FightState) => s.enemies.filter((e) => s.alertedAt !== null && !e.unaware).map((e) => e.id);

  it('wake when hit, along with whoever stands close to them, and take half as much again until then', () => {
    const r = ok(crowd(), { type: 'attack', weapon: 'gun', target: 'e0' });
    expect(awake(r.state)).toEqual(['e0', 'e1']);
    expect(r.state.enemies[0]!.hp).toBe(ENEMY.trooper.hp - WEAPONS.gun.damage * 1.5);
    expect(ok(r.state, { type: 'attack', weapon: 'gun', target: 'e0' }).events.some((e) => e.type === 'alert')).toBe(false);
    // The others go on as before.
    const later = ok(r.state, { type: 'end' }).state;
    expect(awake(later)).toEqual(['e0', 'e1']);
  });

  it('hear shots and explosions close by', () => {
    const s = crowd();
    s.players[0]!.x = 5;
    s.players[0]!.y = 1;
    expect(awake(ok(s, { type: 'attack', weapon: 'gun', target: 'e0' }).state)).toEqual(['e0', 'e1', 'e3']);
  });

  it('do not see over a crate that you are behind', () => {
    const s = arena([0, 4], [['trooper', 6, 4]], [[4, 4]]);
    s.alertedAt = null;
    expect([noticed(s)[tileIndex(3, 4)], noticed(s)[tileIndex(3, 3)]]).toEqual([0, 1]);
  });

  it('settle once everyone who noticed you is dead', () => {
    const s = crowd();
    s.enemies[0]!.hp = 4;
    s.enemies.splice(1, 1);
    const { state } = ok(s, { type: 'attack', weapon: 'gun', target: 'e0' });
    expect([state.alertedAt, state.enemies.length, state.status]).toEqual([null, 2, 'fighting']);
  });

  it('can be slipped past, but not while anyone has noticed you, and only the dead pay', () => {
    const s = crowd();
    s.players[0]!.x = 8;
    s.players[0]!.y = 7;
    s.exits = [{ id: 'door', tiles: [{ x: 9, y: 6 }, { x: 9, y: 7 }] }];
    s.enemies = s.enemies.filter((e) => e.id === 'e3' || e.id === 'e0').map((e) => ({ ...e, x: e.id === 'e0' ? 1 : 9, y: 0 }));
    const out = ok(s, { type: 'exit', exit: 'door' }).state;
    expect([out.status, out.enemies.length]).toEqual(['left', 2]);
    const run = startCampaign(5, team(1));
    expect([xpFor(run, out), xpFor(run, { ...out, enemies: [] })]).toEqual([XP.room / 2, XP.room]);
    s.alertedAt = 1;
    expect(reason(s, { type: 'exit', exit: 'door' })).not.toBe('ok');
    s.alertedAt = null;
    s.enemies[0]!.kind = 'queen';
    expect(reason(s, { type: 'exit', exit: 'door' })).not.toBe('ok');
  });

  it('now and then leave a hidden way to the door, and otherwise do once one of them and their friends are dead', () => {
    let [open, later] = [0, 0];
    for (let seed = 1; seed <= 200; seed++) {
      const s = makeRoom(1 + (seed % 5), 'quiet', seed, team(1));
      const passable = (left: Enemy[]) => {
        const seen = noticed({ ...s, enemies: left });
        const way = distanceField(s.players[0]!, ground(s).map((b, i) => (seen[i] ? 1 : b)));
        return s.exits.some((e) => e.tiles.some((t) => way[tileIndex(t.x, t.y)] !== UNREACHED));
      };
      if (passable(s.enemies)) open++;
      else if (s.enemies.some((e) => passable(s.enemies.filter((o) => Math.abs(o.x - e.x) + Math.abs(o.y - e.y) > STEALTH.call)))) later++;
    }
    expect(open).toBeGreaterThan(25);
    expect(open).toBeLessThan(65);
    expect(open + later).toBeGreaterThan(195);
  });
});

describe('random rooms', () => {
  it('are fair, repeatable and different every time', () => {
    const seen = new Set<string>();
    let quiet = 0;
    let barrels = 0;
    for (let seed = 0; seed < 300; seed++) {
      const n = (seed % 4) + 1;
      const side = ([undefined, { near: 'top', most: 2 }, { near: 'bottom', most: 3 }] as const)[Math.floor(seed / 7) % 3];
      const s = makeRoom(seed % ROOMS, kindFor(seed), seed, team(n), DOORS, undefined, { side });
      expect(makeRoom(seed % ROOMS, kindFor(seed), seed, team(n), DOORS, undefined, { side })).toEqual(s);
      expect(s.entry).toBeGreaterThanOrEqual(side?.near === 'bottom' ? s.h - 3 : 2);
      expect(s.entry).toBeLessThanOrEqual(side?.near === 'top' ? 2 : s.h - 2);
      expect(Math.abs(s.players[0]!.y + 0.5 - s.entry)).toBeLessThan(1);
      seen.add(JSON.stringify(s.crates));
      if (s.alertedAt === null) quiet++;
      const units = [...s.players, ...s.enemies, ...s.crates, ...s.barrels].map((u) => tileIndex(u.x, u.y));
      expect(new Set(units).size).toBe(units.length);
      const walks = distanceField(s.players[0]!, ground(s));
      if (s.barrels.length) barrels++;
      expect(s.barrels.length).toBeLessThanOrEqual(kindFor(seed) === 'store' ? 3 : seed % ROOMS ? 2 : 0);
      const kind = kindFor(seed);
      if (kind === 'store') expect(s.barrels).toHaveLength(3);
      expect(s.pickups).toHaveLength(kind === 'medbay' ? 2 : 0);
      expect(s.alertedAt === null).toBe(kind === 'quiet');
      if (['plain', 'nest', 'guards', 'lair'].includes(kind)) expect(s.goal).not.toBeNull();
      else expect(s.goal).toBeNull();
      for (const e of [...s.players, ...s.enemies, ...s.exits.flatMap((e) => e.tiles)]) {
        expect(e.x >= 0 && e.y >= 0 && e.x < s.w && e.y < s.h).toBe(true);
        expect(walks[tileIndex(e.x, e.y)]).toBeLessThan(UNREACHED);
      }
      // Nobody starts in reach of an enemy, or already noticed.
      const watched = noticed(s);
      for (const p of s.players) {
        expect(watched[tileIndex(p.x, p.y)]).toBe(0);
        if (s.alertedAt !== null) for (const e of s.enemies) expect(threatened(s, e)[tileIndex(p.x, p.y)]).toBe(0);
      }
      if (seed % ROOMS === 0) expect(s).toMatchObject({ alertedAt: 1 });
    }
    expect(seen.size).toBe(300);
    expect(quiet).toBeGreaterThan(30);
    expect(barrels).toBeGreaterThan(100);
    expect(barrels).toBeLessThan(230);
  });
});

describe('bonus goals', () => {
  const aimed = (kind: GoalKind, need: number, s: FightState): FightState => ({ ...s, goal: { kind, need, done: 0, status: 'open' } });
  const weak = (s: FightState, hp = 1) => {
    s.enemies.forEach((e) => (e.hp = hp));
    return s;
  };
  const sword = { type: 'attack', weapon: 'sword', target: 'e0' };

  it('count sword kills, and only those', () => {
    let s = aimed('sword', 2, weak(arena([4, 4], [['crawler', 5, 4], ['crawler', 4, 5], ['crawler', 9, 0]])));
    const first = ok(s, sword);
    expect(first.events.at(-1)).toEqual({ type: 'goal', goal: { kind: 'sword', need: 2, done: 1, status: 'open' } });
    s = ok(first.state, { ...sword, weapon: 'gun', target: 'e1' }).state;
    expect(s.goal).toMatchObject({ done: 1, status: 'open' });
    const won = ok(first.state, { ...sword, target: 'e1' });
    expect(won.state.goal).toMatchObject({ done: 2, status: 'won' });
  });

  it('fail when the room ends without them, and never stop you leaving', () => {
    const s = ok(aimed('sword', 2, weak(arena([4, 3], [['crawler', 5, 3]]))), sword).state;
    expect(s).toMatchObject({ status: 'exploring', goal: { done: 1, status: 'failed' } });
    s.players[0]!.x = 8;
    expect(ok(s, { type: 'exit', exit: 'door' }).state.status).toBe('left');
  });

  it('unhurt is lost with the first hit and won when the room is clear', () => {
    const s = aimed('unhurt', 1, weak(arena([4, 4], [['crawler', 5, 4]])));
    expect(ok(s, sword).state.goal!.status).toBe('won');
    expect(ok(s, { type: 'end' }).state.goal!.status).toBe('failed');
  });

  it('barrel, ready shot, stun and turncoat each count what they say', () => {
    const boom = aimed('barrel', 1, weak(arena([0, 4], [['crawler', 6, 4], ['brute', 9, 0]])));
    boom.barrels = [{ id: 'b', x: 5, y: 4, leaves: 'ice' }];
    boom.enemies[1]!.hp = 24;
    expect(ok(boom, { type: 'attack', weapon: 'gun', target: 'b' }).state.goal!.status).toBe('won');

    const ready = aimed('ready', 1, arena([0, 4], [['crawler', 7, 4], ['trooper', 9, 0]]));
    expect(ok(ok(ready, { type: 'aim', x: 9, y: 4 }).state, { type: 'end' }).state.goal!.status).toBe('won');

    const wall = aimed('stun', 1, arena([8, 4], [['crawler', 9, 4]]));
    expect(ok(wall, { type: 'shove', target: 'e0' }).state.goal!.status).toBe('won');
    expect(ok(aimed('stun', 1, arena([4, 4], [['crawler', 5, 4]])), { type: 'shove', target: 'e0' }).state.goal!.status).toBe('open');

    const brute = aimed('turncoat', 1, arena([0, 0], [['brute', 5, 5], ['trooper', 5, 4]]));
    brute.enemies[0]!.windup = [{ x: 5, y: 4 }];
    expect(ok(brute, { type: 'end' }).state.goal!.status).toBe('won');
  });

  it('stuns count each enemy once, also one the crate finishes off', () => {
    const shove = (target: string) => ({ type: 'shove', target });
    const s = aimed('stun', 2, arena([8, 4], [['crawler', 9, 4], ['crawler', 9, 3], ['trooper', 0, 0]]));
    const once = ok(s, shove('e0')).state;
    expect(ok(once, shove('e0')).state.goal).toMatchObject({ done: 1, status: 'open' });
    expect(once.goal).toMatchObject({ done: 1 });
    once.enemies[1]!.hp = 2;
    expect(ok(once, shove('e1')).state.goal).toMatchObject({ done: 2, status: 'won' });
  });

  it('are missed as soon as nothing left in the room could reach them', () => {
    const far: [EnemyKind, number, number] = ['trooper', 9, 0];
    const kill = (kind: GoalKind, need: number, enemies: [EnemyKind, number, number][]) => ok(aimed(kind, need, weak(arena([4, 4], enemies))), { ...sword, weapon: 'gun' }).state.goal!.status;
    expect(kill('sword', 2, [['crawler', 5, 4], far])).toBe('failed');
    expect(kill('stun', 2, [['crawler', 5, 4], far])).toBe('failed');
    expect(kill('turncoat', 1, [['brute', 5, 4], far])).toBe('failed');
    expect(kill('sword', 2, [['crawler', 5, 4], far, ['crawler', 9, 7]])).toBe('open');
    const used = aimed('barrel', 1, arena([0, 4], [far]));
    used.barrels = [{ id: 'b', x: 5, y: 4, leaves: 'ice' }];
    expect(ok(used, { type: 'attack', weapon: 'gun', target: 'b' }).state.goal!.status).toBe('failed');
  });

  it('own barrels, fires and a last kill that hurts all break unhurt, and nothing after the fight does', () => {
    const own = aimed('unhurt', 1, weak(arena([4, 4], [['crawler', 6, 4]])));
    own.barrels = [{ id: 'b', x: 5, y: 4, leaves: 'ice' }];
    expect(ok(own, { type: 'attack', weapon: 'sword', target: 'b' }).state).toMatchObject({ status: 'exploring', goal: { status: 'failed' } });
    const fire = aimed('unhurt', 1, arena([4, 4], [['brute', 9, 0]]));
    fire.players[0]!.burning = 2;
    expect(ok(fire, { type: 'end' }).state.goal!.status).toBe('failed');
    const clear = aimed('unhurt', 1, weak(arena([4, 4], [['crawler', 5, 4]])));
    clear.barrels = [{ id: 'b', x: 3, y: 4, leaves: 'ice' }];
    const after = ok(ok(clear, sword).state, { type: 'attack', weapon: 'sword', target: 'b' }).state;
    expect(after.players[0]!.hp).toBeLessThan(20);
    expect(after.goal!.status).toBe('won');
  });

  it('are always possible in the room that offers them', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 400; seed++) {
      const s = makeRoom(seed % ROOMS, kindFor(seed), seed, team(1));
      if (!s.goal) continue;
      seen.add(s.goal.kind);
      if (s.goal.kind === 'barrel') expect(s.barrels.length).toBeGreaterThan(0);
      if (s.goal.kind === 'turncoat') expect(s.enemies.some((e) => e.kind === 'brute')).toBe(true);
      if (s.goal.kind === 'sword') expect(s.enemies.length).toBeGreaterThanOrEqual(s.goal.need);
      if (s.goal.kind === 'stun') expect(s.enemies.filter((e) => e.kind !== 'brute').length).toBeGreaterThanOrEqual(s.goal.need);
    }
    expect(seen.size).toBe(6);
  });
});

describe('exploring a cleared room', () => {
  const cleared = (x: number, y: number, hp = 10) => {
    const s = arena([x, y], [['crawler', x + 1, y]]);
    Object.assign(s.players[0]!, { hp, ammo: 0, ap: 1 });
    s.enemies[0]!.hp = 6;
    return ok(s, { type: 'attack', weapon: 'sword', target: 'e0' }).state;
  };

  it('walks 4 tiles at a time without using actions or turns, picking up med cells', () => {
    let s = cleared(0, 0);
    expect(s.players[0]!.ammo).toBe(WEAPONS.gun.clip);
    s = ok(s, { type: 'move', x: 1, y: 0 }).state;
    expect(s).toMatchObject({ pickups: [], players: [{ hp: 13 }] });
    for (const [x, y] of [[1, 4], [1, 0], [5, 0], [5, 4]]) s = ok(s, { type: 'move', x, y }).state;
    expect(s).toMatchObject({ round: 1, status: 'exploring', players: [{ x: 5, y: 4 }] });
    expect(reason(s, { type: 'move', x: 0, y: 4 })).toBe('Cannot reach that tile');
    for (const type of ['end', 'undo', 'defend', 'reload']) expect(reason(s, { type })).toBe('The fight is over');
  });

  it('leaves only through a door within one move, and only once the room is clear', () => {
    const exit = { type: 'exit', exit: 'door' };
    expect(reason(arena([9, 3], [['brute', 0, 0]]), exit)).not.toBe('ok');
    // The doorway itself can be reached from here, but not the passage behind it.
    expect(reason(cleared(5, 4), exit)).toBe('Move closer to the door');
    expect(reason(cleared(6, 4), { type: 'exit', exit: 'secret' })).toBe('Unknown exit');
    const r = ok(cleared(6, 4), exit);
    expect(r.state.status).toBe('left');
    expect(reason(r.state, { type: 'move', x: 5, y: 4 })).toBe('The fight is over');
    // Already standing in the doorway.
    const s = cleared(5, 4);
    Object.assign(s.players[0]!, { x: 9, y: 3 });
    expect(ok(s, exit).events[0]).toMatchObject({ type: 'exit', path: [] });
    // Through the row that was picked, and only one that is there.
    expect(ok(s, { ...exit, row: 1 }).events[0]).toMatchObject({ path: [{ x: 9, y: 4 }] });
    for (const row of [2, -1, 0.5, 'a', null, {}]) expect(reason(s, { ...exit, row })).toBe('Not a tile');
  });

  it('counts the passage behind a door as more of the floor', () => {
    const into = (x: number, y: number) => {
      const s = cleared(5, 4);
      Object.assign(s.players[0]!, { x, y });
      return intoPassage(s, s.players[0]!, s.exits[0]!);
    };
    expect(into(9, 3)).toEqual([4, 3]);
    expect(into(8, 4)).toEqual([2, 3]);
    expect(into(6, 4)).toEqual([0, 1]);
    expect(into(5, 4)).toEqual([0, 0]);
  });

  it('downed teammates cannot block the way out', () => {
    const s = createFight('standard', team(3), 1);
    Object.assign(s.players[0]!, { x: 8, y: 1 });
    Object.assign(s.players[1]!, { x: 9, y: 3, hp: 0 });
    Object.assign(s.players[2]!, { x: 9, y: 4, hp: 0 });
    s.enemies = [{ ...s.enemies[0]!, x: 9, y: 1, hp: 1 }];
    const r = ok(s, { type: 'attack', weapon: 'sword', target: s.enemies[0]!.id });
    expect(ok(r.state, { type: 'exit', exit: 'door' }).state.status).toBe('left');
  });

  it('a team leaves only when everyone standing has picked the same exit, and anyone can change their mind', () => {
    const exit = { type: 'exit', exit: 'door' };
    let s = createFight('standard', team(4), 1);
    s.enemies = [];
    s.status = 'exploring';
    s.exits = [...s.exits, { id: 'secret', tiles: [{ x: 9, y: 4 }] }];
    // More players than door tiles, so they have to be able to share.
    s.players.forEach((p) => Object.assign(p, { x: 9, y: 3 }));
    s.players[3]!.hp = 0;
    s = ok(s, exit, 'p0').state;
    s = ok(s, exit, 'p1').state;
    expect(s.status).toBe('exploring');
    expect(ok(s, { type: 'exit', exit: 'secret' }, 'p2').state.status).toBe('exploring');
    s = ok(s, { type: 'stay' }, 'p0').state;
    expect(reason(s, { type: 'stay' }, 'p0')).toBe('You are not leaving');
    s = ok(s, { type: 'move', x: 9, y: 2 }, 'p1').state;
    expect(s.players.every((p) => p.leaving === null)).toBe(true);
    for (const id of ['p0', 'p1']) s = ok(s, exit, id).state;
    const last = ok(s, exit, 'p2');
    expect(last.state.status).toBe('left');
    expect(last.events.at(-1)).toEqual({ type: 'left', ids: ['p0', 'p1', 'p2'], exit: 'door' });
  });

  it('every room has a way from each start to the door', () => {
    for (const id of Object.keys(SCENARIOS) as ScenarioId[]) {
      const s = createFight(id, team(4), 1);
      const walks = distanceField(s.exits[0]!.tiles[0]!, cratesOnly(s));
      for (const p of s.players) expect(walks[tileIndex(p.x, p.y)]).toBeLessThan(UNREACHED);
    }
  });
});

describe('cover', () => {
  it('halves gun damage only from the side the crate is on', () => {
    const s = arena([0, 0], [['trooper', 5, 0]], [[4, 0]]);
    expect(previewAttack(s, s.players[0]!, s.enemies[0]!, 'gun')).toMatchObject({ damage: 2, cover: true });
    const crates = cratesOnly(s);
    expect(inCover(crates, { x: 9, y: 0 }, { x: 5, y: 0 })).toBe(false);
    expect(inCover(crates, { x: 5, y: 5 }, { x: 5, y: 0 })).toBe(false);
    expect(inCover(crates, { x: 2, y: 1 }, { x: 5, y: 0 })).toBe(true);
  });

  it('counts a crate at the corner for both sides, if the shot goes over it', () => {
    const s = arena([3, 3], [['trooper', 1, 1]], [[2, 2]]);
    expect(previewAttack(s, s.players[0]!, s.enemies[0]!, 'gun')).toMatchObject({ damage: 2, cover: true });
    const crates = cratesOnly(s);
    const from = (x: number, y: number) => inCover(crates, { x, y }, { x: 3, y: 3 });
    expect([from(1, 1), from(0, 0), from(0, 1)]).toEqual([true, true, true]);
    // Past the side of it, from behind, and right beside.
    expect([from(3, 0), from(0, 3), from(0, 2), from(5, 5), from(2, 3)]).toEqual([false, false, false, false, false]);
  });

  it('stacks with defending', () => {
    const s = arena([1, 0], [['trooper', 7, 0]], [[2, 0]]);
    const hp = (a: FightState) => ok(a, { type: 'end' }).state.players[0]!.hp;
    expect(hp({ ...s, crates: [] })).toBe(16);
    expect(hp(ok({ ...s, crates: [] }, { type: 'defend' }).state)).toBe(18);
    expect(hp(s)).toBe(18);
    expect(hp(ok(s, { type: 'defend' }).state)).toBe(19);
  });
});

describe('enemies', () => {
  it('crawlers rush in and bite', () => {
    const s = ok(arena([0, 0], [['crawler', 4, 0]]), { type: 'end' }).state;
    expect(s.enemies[0]).toMatchObject({ x: 1, y: 0 });
    expect(s.players[0]!.hp).toBe(16);
  });

  it('a trooper reaches exactly as far as the player with the same handgun', () => {
    for (const gap of [WEAPONS.gun.range, WEAPONS.gun.range + 1]) {
      // Boxed in, so neither side can close the distance first.
      const s = arena([0, 0], [['trooper', gap, 0]], [[gap - 1, 0], [gap + 1, 0], [gap, 1]]);
      const inRange = gap === WEAPONS.gun.range;
      expect(previewAttack(s, s.players[0]!, s.enemies[0]!, 'gun').ok).toBe(inRange);
      expect(forecast(s).has('p0')).toBe(inRange);
    }
  });

  it('a trooper either shoots or moves, never both', () => {
    const near = ok(arena([4, 4], [['trooper', 5, 4]]), { type: 'end' }).state;
    expect(near.enemies[0]).toMatchObject({ x: 5, y: 4 });
    expect(near.players[0]!.hp).toBe(16);
    const far = ok(arena([0, 0], [['trooper', 8, 0]]), { type: 'end' }).state;
    expect(far.enemies[0]!.x + far.enemies[0]!.y).toBeLessThanOrEqual(6);
    expect(far.players[0]!.hp).toBe(20);
  });

  it('a flanker bites from the far side of the pack, a charger from the near side', () => {
    const bite = (nature: Nature) => {
      const s = ok(arena([4, 4], [['crawler', 6, 4, nature], ['brute', 9, 4]]), { type: 'end' }).state;
      expect(s.players[0]!.hp).toBe(16);
      return s.enemies[0]!.x;
    };
    expect(bite('charger')).toBe(5);
    expect(bite('flanker')).toBeLessThan(5);
  });

  it('a flanker closes in sooner or later, even while its allies stand still', () => {
    // It used to settle behind the crate at 7,3 and stay there for good.
    let s = arena([7, 0], [['crawler', 8, 0], ['crawler', 7, 4, 'flanker']], [[6, 0], [4, 1], [3, 3], [7, 3], [6, 4], [3, 5], [5, 6]]);
    s.players[0]!.hp = 1000;
    for (let i = 0; i < 8; i++) s = ok(s, { type: 'end' }).state;
    expect(touching(s.enemies[1]!, s.players[0]!)).toBe(true);
  });

  it('a hunter moves round your cover, a marksman shoots into it', () => {
    const turn = (nature: Nature) => ok(arena([1, 4], [['trooper', 3, 4, nature]], [[2, 4]]), { type: 'end' }).state;
    expect(turn('marksman').players[0]!.hp).toBe(18);
    let s = turn('hunter');
    expect(s.players[0]!.hp).toBe(20);
    for (let i = 0; i < 2 && s.players[0]!.hp === 20; i++) s = ok(s, { type: 'end' }).state;
    expect(s.players[0]!.hp).toBe(16);
  });

  describe('a marksman hit in the open by someone behind cover', () => {
    const shoot = { type: 'attack', weapon: 'gun', target: 'e0' };
    const duel = (crates: [number, number][] = [[2, 4]]) => ok(arena([1, 4], [['trooper', 5, 4]], crates), shoot).state;

    it('goes round it, firing from the hip at half damage, and then has a clear shot', () => {
      let s = duel();
      expect(threatened(s, s.enemies[0]!)[tileIndex(1, 4)]).toBe(1);
      const r = ok(s, { type: 'end' });
      expect(r.events.filter((e) => 'id' in e && e.id === 'e0').map((e) => e.type)).toEqual(['move', 'attack']);
      expect(r.state.players[0]!.hp).toBe(18);
      s = r.state;
      const spots = new Set([`${s.enemies[0]!.x},${s.enemies[0]!.y}`]);
      for (let i = 0; i < 3 && s.players[0]!.hp > 14; i++) {
        s = ok(s, { type: 'end' }).state;
        spots.add(`${s.enemies[0]!.x},${s.enemies[0]!.y}`);
      }
      expect(s.players[0]!.hp).toBeLessThanOrEqual(14);
      // Once he has his shot he stays for it, and is an ordinary marksman again.
      const at = s.enemies[0]!;
      expect(ok(s, { type: 'end' }).state.enemies[0]).toMatchObject({ x: at.x, y: at.y });
      expect(at.pushing).toBeUndefined();
    });

    it('stands his ground if he has cover too, or nobody hit him', () => {
      for (const s of [duel([[2, 4], [4, 4]]), arena([1, 4], [['trooper', 5, 4]], [[2, 4]])]) {
        const { state } = ok(s, { type: 'end' });
        expect(state.enemies[0]).toMatchObject({ x: 5, y: 4 });
        expect(state.players[0]!.hp).toBe(18);
      }
    });
  });

  it('a hunter does not pace back and forth out of range for good', () => {
    let s = arena([2, 3], [['trooper', 9, 3, 'hunter']], [[6, 0], [4, 1], [3, 3], [7, 3], [6, 4], [3, 5], [5, 6]]);
    for (let i = 0; i < 8 && s.players[0]!.hp === 20; i++) s = ok(s, { type: 'end' }).state;
    expect(s.players[0]!.hp).toBeLessThan(20);
  });

  it('a hunter keeps working round cover from long range until it has a clear shot', () => {
    let s = arena([1, 4], [['trooper', 7, 4, 'hunter']], [[2, 4]]);
    for (let i = 0; i < 6 && s.players[0]!.hp === 20; i++) s = ok(s, { type: 'end' }).state;
    expect(s.players[0]!.hp).toBe(16);
  });

  it('never hits a player outside the reach it shows', () => {
    for (let seed = 0; seed < 40; seed++) {
      let s = createFight(seed % 2 ? 'hard' : 'standard', team((seed % 4) + 1), seed);
      for (let round = 0; round < 12 && s.status === 'fighting'; round++) {
        // Checked one enemy at a time, because others moving first can open or close a path.
        for (const enemy of s.enemies.filter((e) => e.kind !== 'brute')) {
          const alone = { ...s, enemies: [enemy] };
          const zone = threatened(alone, enemy);
          const hits = forecast(alone);
          for (const p of s.players) if (hits.has(p.id)) expect(zone[tileIndex(p.x, p.y)]).toBe(1);
        }
        for (const p of s.players) if (s.status === 'fighting' && p.hp > 0) s = ok(s, { type: 'end' }, p.id).state;
      }
    }
  });

  it('still shows the full reach when an enemy ahead of it moves out of the way', () => {
    // The first crawler plugs the only gap in the wall, then goes through it and lets the second one follow.
    const wall = [0, 1, 2, 3, 5, 6, 7].map((y): [number, number] => [5, y]);
    const s = arena([3, 4], [['crawler', 5, 4, 'flanker'], ['crawler', 6, 4]], wall);
    const r = ok(s, { type: 'end' });
    expect(r.events.filter((e) => e.type === 'attack').map((e) => e.id)).toEqual(['e0', 'e1']);
    for (const enemy of s.enemies) expect(threatened(s, enemy)[tileIndex(3, 4)]).toBe(1);
  });

  it('a trooper reaches 6 tiles, a crawler its move plus the squares around', () => {
    const zone = (kind: EnemyKind) => {
      const s = arena([9, 7], [[kind, 0, 0]]);
      return [...threatened(s, s.enemies[0]!)].flatMap((on, i) => (on && i < 10 ? [i] : []));
    };
    expect(Math.max(...zone('trooper'))).toBe(6);
    expect(Math.max(...zone('crawler'))).toBe(4);
  });

  it('names are all different within a fight, vary between fights and do not give away a nature', () => {
    const seen = new Map<string, Set<string>>();
    for (let i = 0; i < 2000; i++) {
      const { enemies } = createFight('hard', team(4), Math.imul(i, 2654435761) >>> 0);
      // By the name itself, so there is never both a Crawler Joe and a Space trooper Joe.
      expect(new Set(enemies.map((e) => e.name.replace(/^(Crawler|Space trooper) /, ''))).size).toBe(enemies.length);
      for (const e of enemies) seen.set(e.name, (seen.get(e.name) ?? new Set()).add(e.nature));
    }
    // 43 everyday names as both crawlers and troopers, and 13 grand ones.
    expect(seen.size).toBe(43 * 2 + 13);
    for (const [name, natures] of seen) expect(natures.size, name).toBe(/^(Crawler|Space)/.test(name) ? 2 : 1);
  });

  it('a pair of the same kind always differs, and the seed changes who is who', () => {
    const natures = (seed: number) => createFight('standard', team(1), seed).enemies.map((e) => e.nature);
    for (let seed = 0; seed < 8; seed++) expect(natures(seed)[0]).not.toBe(natures(seed)[1]);
    expect(new Set([0, 1, 2, 3].map((n) => natures(n).join())).size).toBe(4);
  });

  it('brutes smash a turn after winding up, and are ready again at once', () => {
    const s = arena([4, 4], [['brute', 5, 4]]);
    let r = ok(s, { type: 'end' });
    expect(r.state.players[0]!.hp).toBe(20);
    expect(r.state.enemies[0]).toMatchObject({ charging: false });
    expect(r.state.enemies[0]!.windup).toContainEqual({ x: 4, y: 4 });
    expect(ok(ok(r.state, { type: 'defend' }).state, { type: 'end' }).state.players[0]!.hp).toBe(16);
    r = ok(r.state, { type: 'end' });
    expect(r.state.players[0]!.hp).toBe(13);
    expect(r.state.enemies[0]!.windup).not.toBeNull();
  });

  it('a charge follows you if you back away, and misses if you step aside', () => {
    const wound = ok(arena([4, 4], [['brute', 9, 4]]), { type: 'end' }).state;
    expect(wound.enemies[0]!.charging).toBe(true);
    const after = (x: number, y: number) => ok(ok(wound, { type: 'move', x, y }).state, { type: 'end' }).state;
    expect(after(2, 4).players[0]!.hp).toBe(13);
    expect(after(4, 5).players[0]!.hp).toBe(20);
    expect(after(4, 5).enemies[0]!.x).toBeLessThan(6);
  });

  it('a brute flattens its own side, which leaves a med cell', () => {
    const s = arena([4, 7], [['brute', 7, 4], ['crawler', 5, 4]]);
    Object.assign(s.enemies[0]!, { charging: true, windup: [6, 5, 4, 3, 2].map((x) => ({ x, y: 4 })) });
    s.enemies[1]!.hp = 7;
    const r = ok(s, { type: 'end' });
    expect(r.state.enemies).toHaveLength(1);
    expect(r.state.pickups).toEqual([{ x: 5, y: 4 }]);
    expect(r.events).toContainEqual({ type: 'drop', x: 5, y: 4 });
  });

  it('forecast matches what then happens', () => {
    let s = createFight('hard', team(1), 1);
    for (let i = 0; i < 12 && s.status === 'fighting'; i++) {
      s = botTurn(s, 'p0');
      if (s.status !== 'fighting') break;
      const hp = s.players[0]!.hp;
      const expected = forecast(s).get('p0') ?? 0;
      s = ok(s, { type: 'end' }).state;
      expect(s.players[0]!.hp).toBe(Math.max(0, hp - expected));
    }
  });

  it('losing all health ends the fight', () => {
    const s = arena([0, 0], [['crawler', 1, 0]]);
    s.players[0]!.hp = 3;
    const r = ok(s, { type: 'end' });
    expect(r.state.status).toBe('lost');
    expect(r.events.at(-1)).toEqual({ type: 'lost' });
  });
});

describe('untrusted input', () => {
  it('nobody joins with weapons or grenades that do not exist', () => {
    const join = (kit: object) => () => makeRoom(1, 'plain', 5, [{ id: 'p1', name: 'One', ...kit }]);
    for (const kit of [{ melee: '__proto__' }, { melee: 'toString' }, { melee: ['axe'] }, { gun: 'rifle' }, { gun: 'toString' }, { gun: null }]) expect(join(kit)).toThrow('Unknown weapon');
    for (const grenades of [-3, 1.5, NaN, 1e9, '2', null]) expect(join({ grenades })).toThrow('Not a number of grenades');
    expect(join({ melee: 'axe', gun: 'shotgun', grenades: 2 })().players[0]).toMatchObject({ melee: 'axe', gun: 'shotgun', grenades: 2 });
  });

  const s = createFight('standard', team(1), 1);
  it.each([
    null, undefined, 5, 'end', [], {}, { type: 'win' }, { type: 'move' }, { type: 'move', x: 1.5, y: 0 },
    { type: 'move', x: -1, y: 0 }, { type: 'move', x: 10, y: 3 }, { type: 'move', x: NaN, y: 0 }, { type: 'move', x: '1', y: 3 },
    { type: 'move', x: 0, y: 3 }, { type: 'attack' }, { type: 'attack', weapon: 'nuke', target: 'enemy:0' },
    { type: 'attack', weapon: 'gun', target: 'p0' }, { type: 'attack', weapon: 'gun', target: { id: 1 } }, { type: 'shove' }, { type: 'shove', target: 'enemy:0' }, { type: 'shove', target: 'p0' }, { type: '__proto__' },
    { type: 'aim' }, { type: 'aim', x: 'toString', y: 0 }, { type: 'aim', x: 1.5, y: 0 }, { type: 'aim', x: -1, y: 0 }, { type: 'aim', x: 1e9, y: 0 },
  ])('rejects %j', (action) => expect(applyAction(s, 'p0', action).ok).toBe(false));
  it('rejects unknown players and scenario names', () => {
    expect(reason(s, { type: 'end' }, 'nobody')).toBe('Unknown player');
    expect(isScenarioId('toString')).toBe(false);
    expect(isScenarioId('hard')).toBe(true);
  });
});

describe('teams of 1 to 4', () => {
  const ids = Object.keys(SCENARIOS) as ScenarioId[];
  it.each(ids)('%s has room for every unit', (id) => {
    expect(SCENARIOS[id].map).toHaveLength(8);
    for (const row of SCENARIOS[id].map) expect(row).toHaveLength(10);
    const base = SCENARIOS[id].enemies.length;
    for (const [n, mult] of [[1, 1], [2, 1.5], [3, 2], [4, 2.5]] as const) {
      const f = createFight(id, team(n), 1);
      expect(f.enemies).toHaveLength(Math.round(base * mult));
      const tiles = [...f.players, ...f.enemies, ...f.crates].map((u) => `${u.x},${u.y}`);
      expect(new Set(tiles).size).toBe(tiles.length);
      expect(tiles.join()).not.toContain('undefined');
    }
  });

  it('enemies wait until all four players have ended', () => {
    let s = createFight('standard', team(4), 1);
    for (const id of ['p0', 'p1', 'p2']) s = ok(s, { type: 'end' }, id).state;
    expect(s.round).toBe(1);
    expect(reason(s, { type: 'move', x: 1, y: 3 }, 'p0')).toBe('You have ended your turn');
    expect(ok(s, { type: 'end' }, 'p3').state.round).toBe(2);
  });

  it("one player cannot undo another's move, and a downed player does not hold up the round", () => {
    let s = createFight('standard', team(2), 1);
    s = ok(s, { type: 'move', x: 1, y: 3 }, 'p0').state;
    expect(reason(s, { type: 'undo' }, 'p1')).toBe('Nothing to undo');
    s.players[1]!.hp = 0;
    expect(reason(s, { type: 'defend' }, 'p1')).toBe('You are down');
    s = ok(s, { type: 'end' }, 'p0').state;
    expect(s).toMatchObject({ round: 2, status: 'fighting' });
  });

  it('plays a full 4-player fight to the end', () => {
    expect(play(createFight('standard', team(4), 1), botTurn).status).toBe('exploring');
  }, 60_000);
});

describe('random play', () => {
  it('never overlaps units, breaks a limit, contradicts the forecast or gets stuck', () => {
    const pick = dice(7);
    for (let game = 0; game < 60; game++) {
      const n = (game % 4) + 1;
      let s = game % 3 ? makeRoom(game % ROOMS, kindFor(game), game, team(n), DOORS) : createFight(game % 2 ? 'standard' : 'hard', team(n), game);
      for (let turn = 0; turn < 5000 && s.status === 'fighting'; turn++) {
        const target = s.enemies[pick(s.enemies.length)]!.id;
        const actions = [
          { type: 'move', x: pick(GRID_W), y: pick(GRID_H) },
          { type: 'attack', weapon: 'sword', target },
          { type: 'attack', weapon: 'gun', target },
          { type: 'shove', target },
          { type: 'attack', weapon: pick(2) ? 'gun' : 'sword', target: s.barrels[0]?.id ?? target },
          { type: 'reload' },
          { type: 'defend' },
          { type: 'aim', x: pick(14) - 1, y: pick(12) - 1 },
          { type: 'undo' },
          { type: 'end' },
        ];
        const ahead = forecast(s);
        const r = applyAction(s, `p${pick(n)}`, actions[pick(actions.length)]);
        if (!r.ok) continue;
        if (r.events.some((e) => e.type === 'enemyPhase')) {
          // Med cells underfoot are used once the enemies have finished.
          const healed = (id: string) => r.events.reduce((n, e) => n + (e.type === 'heal' && e.id === id ? e.amount : 0), 0);
          const burnt = (id: string) => r.events.reduce((n, e) => n + (e.type === 'burn' && e.hit.target === id ? e.hit.damage : 0), 0);
          const expected = s.players.map((p) => Math.max(0, p.hp - (ahead.get(p.id) ?? 0)) + healed(p.id)).map((hp, i) => Math.max(0, hp - burnt(s.players[i]!.id)));
          expect(r.state.players.map((p) => p.hp)).toEqual(expected);
        }
        s = r.state;
        const tiles = [...s.players, ...s.enemies, ...s.crates, ...s.barrels].map((u) => `${u.x},${u.y}`);
        expect(new Set(tiles).size).toBe(tiles.length);
        for (const p of s.players) {
          expect(p.ap >= 0 && p.ap <= PLAYER.ap && p.ammo >= 0 && p.ammo <= WEAPONS.gun.clip).toBe(true);
        }
        if (s.status === 'fighting') expect(s.players.some((p) => p.hp > 0 && !p.ended)).toBe(true);
      }
      expect(s.status).not.toBe('fighting');
    }
  }, 60_000);
});

describe('balance', () => {
  it('careful solo play wins both fights, the harder one with most line-ups; careless play loses the harder one', () => {
    // The seed only decides which natures the enemies have, and after four of them those come round again.
    const wins = (id: ScenarioId, turn: typeof botTurn) => [1, 2, 3, 4].filter((seed) => play(createFight(id, team(1), seed), turn).status === 'exploring').length;
    expect(wins('standard', botTurn)).toBe(4);
    expect(wins('hard', botTurn)).toBeGreaterThanOrEqual(3);
    expect(wins('hard', carelessTurn)).toBe(0);
  }, 60_000);
});
