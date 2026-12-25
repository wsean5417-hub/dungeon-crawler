import { describe, expect, it } from 'vitest';
import { GRENADE, GRID_W, GUNS } from '../src/engine/balance';
import { applyAction, cannotThrow, moveField, previewAttack } from '../src/engine/fight';
import { tileIndex, UNREACHED } from '../src/engine/grid';
import { dice } from '../src/engine/random';
import { makeTest, MOST } from '../src/engine/rooms';
import { setUp } from '../src/engine/scenarios';
import type { Action, Crate, EnemyKind, FightState, Recruit } from '../src/engine/types';

type Spot = [EnemyKind, number, number];
/** An open 10 by 8 room with the player at 4, 4. */
function room(kit: Partial<Recruit>, enemies: Spot[], { crates = [] as Crate[], quiet = false } = {}): FightState {
  return setUp(
    { w: 10, h: 8, crates, starts: [{ x: 4, y: 4 }], enemies: enemies.map(([kind, x, y]) => ({ kind, x, y })), doors: [{ id: 'door', tiles: [{ x: 9, y: 3 }] }], quiet },
    [{ id: 'p0', name: 'A', ...kit }],
    1,
  );
}
function ok(s: FightState, a: Action) {
  const r = applyAction(s, 'p0', a);
  if (!r.ok) throw new Error(r.reason);
  return r;
}
const no = (s: FightState, a: unknown) => {
  const r = applyAction(s, 'p0', a);
  return r.ok ? null : r.reason;
};
const hit = (n: number): Action => ({ type: 'attack', weapon: 'sword', target: `enemy:${n}` });
const fire = (n: number): Action => ({ type: 'attack', weapon: 'gun', target: `enemy:${n}` });
const hps = (s: FightState) => Object.fromEntries(s.enemies.map((e) => [e.id, e.hp]));

describe('the dagger', () => {
  it('stabs once a turn for free, even with no actions left', () => {
    let s = room({ melee: 'dagger' }, [['brute', 5, 4], ['trooper', 9, 0]]);
    s = ok(s, hit(0)).state;
    expect([s.players[0]!.ap, s.enemies[0]!.hp]).toEqual([2, 21]);
    s = ok(s, hit(0)).state;
    expect([s.players[0]!.ap, s.enemies[0]!.hp]).toEqual([1, 18]);
    s = ok(ok(s, { type: 'end' }).state, { type: 'defend' }).state;
    s.players[0]!.ap = 0;
    Object.assign(s.enemies[0]!, { x: 5, y: 4 });
    expect(ok(s, hit(0)).state.players[0]!.ap).toBe(0);
    expect(no(ok(s, hit(0)).state, hit(0))).toBe('No actions left');
  });

  it('never earns an action from a free stab', () => {
    const s = room({ melee: 'dagger' }, [['crawler', 5, 4], ['trooper', 9, 0]]);
    s.enemies[0]!.hp = 3;
    const r = ok(s, hit(0));
    expect(r.state.players[0]!.ap).toBe(2);
    expect(r.events.some((e) => e.type === 'momentum')).toBe(false);
  });

  it('kills without a sound, but wakes everyone if it does not kill', () => {
    const two: Spot[] = [['trooper', 5, 4], ['brute', 3, 4]];
    const s = room({ melee: 'dagger' }, two, { quiet: true });
    const quiet = ok(s, hit(0)).state;
    expect([quiet.enemies.length, quiet.alertedAt]).toEqual([1, null]);
    const loud = ok(s, hit(1)).state;
    expect([hps(loud)['enemy:1'], loud.alertedAt]).toEqual([12, 1]);
    expect(previewAttack(loud, loud.players[0]!, loud.enemies[0]!, 'sword')).toMatchObject({ damage: 3 });
  });
});

describe('the battle axe', () => {
  it('hits everyone around, once a turn, and gives back one action at most', () => {
    const s = room({ melee: 'axe' }, [['crawler', 5, 4], ['crawler', 3, 3], ['trooper', 4, 5], ['brute', 7, 4]]);
    s.enemies[0]!.hp = s.enemies[1]!.hp = 6;
    const r = ok(s, hit(0));
    expect(hps(r.state)).toEqual({ 'enemy:2': 6, 'enemy:3': 24 });
    expect(r.state.players[0]!.ap).toBe(2);
    expect(no(r.state, hit(2))).toBe('Once a turn');
  });

  it('does not reach between two crates that touch at a corner', () => {
    const s = room({ melee: 'axe' }, [['crawler', 5, 5], ['crawler', 3, 4]], { crates: [{ x: 5, y: 4 }, { x: 4, y: 5 }] });
    expect(hps(ok(s, hit(1)).state)).toEqual({ 'enemy:0': 8, 'enemy:1': 2 });
  });
});

describe('the shotgun', () => {
  it('hits a cone and throws everyone but brutes back, the furthest first', () => {
    const s = room({ gun: 'shotgun' }, [['trooper', 5, 4], ['trooper', 6, 4], ['brute', 5, 3], ['crawler', 3, 4]]);
    const r = ok(s, fire(0));
    expect(hps(r.state)).toEqual({ 'enemy:0': 6, 'enemy:1': 6, 'enemy:2': 24, 'enemy:3': 8 });
    expect(r.state.enemies.map((e) => [e.x, e.y])).toEqual([[6, 4], [7, 4], [5, 3], [3, 4]]);
    expect(r.state.players[0]!.ammo).toBe(1);
  });

  it('slams someone into a crate', () => {
    const r = ok(room({ gun: 'shotgun' }, [['trooper', 5, 4], ['trooper', 9, 0]], { crates: [{ x: 6, y: 4 }] }), fire(0));
    expect(r.state.enemies[0]).toMatchObject({ hp: 4, stunned: true, x: 5 });
  });

  it('never throws anyone onto a downed teammate', () => {
    const layout = { w: 10, h: 8, crates: [], starts: [{ x: 4, y: 4 }, { x: 6, y: 4 }], enemies: [{ kind: 'trooper' as const, x: 5, y: 4 }], doors: [], quiet: false };
    const s = setUp(layout, [{ id: 'p0', name: 'A', gun: 'shotgun' }, { id: 'p1', name: 'B' }], 1);
    s.players[1]!.hp = 0;
    for (const a of [fire(0), { type: 'shove', target: 'enemy:0' }] as Action[]) expect(ok(s, a).state.enemies[0]).toMatchObject({ x: 5, y: 4 });
  });

  it('reaches 3 tiles, holds 2, and covers 3 when ready to fire', () => {
    const s = room({ gun: 'shotgun' }, [['trooper', 8, 4]]);
    expect(no(s, fire(0))).toBe('4 tiles away, reaches 3');
    expect(s.players[0]!.ammo).toBe(GUNS.shotgun.clip);
    expect(no(s, { type: 'reload' })).toBe('Already loaded');
  });
});

describe('grenades', () => {
  const at = (x: number, y: number): Action => ({ type: 'throw', x, y });
  it('go off after the enemies have moved, and hurt both sides', () => {
    const s = room({ grenades: 2 }, [['brute', 6, 4], ['trooper', 9, 0]]);
    let r = ok(s, at(5, 4));
    expect(r.state).toMatchObject({ grenades: [{ x: 5, y: 4 }], players: [{ grenades: 1, ap: 1 }] });
    r = ok(r.state, { type: 'end' });
    const kinds = r.events.map((e) => e.type);
    expect(kinds.indexOf('bang')).toBeGreaterThan(kinds.indexOf('enemyPhase'));
    expect(kinds.indexOf('bang')).toBeLessThan(kinds.indexOf('round'));
    const bang = r.events.find((e) => e.type === 'bang')!;
    expect(bang.hits.map((h) => [h.target, h.damage])).toEqual([['p0', GRENADE.damage], ['enemy:0', GRENADE.damage]]);
    expect(r.state.grenades).toEqual([]);
  });

  it('are quiet until then', () => {
    const s = ok(room({ grenades: 1 }, [['brute', 9, 0], ['trooper', 9, 1]], { quiet: true }), at(6, 1)).state;
    expect(s.alertedAt).toBeNull();
    expect(ok(s, { type: 'end' }).state.alertedAt).not.toBeNull();
  });

  it('set off barrels', () => {
    const s = room({ grenades: 1 }, [['trooper', 9, 0]]);
    s.barrels = [{ id: 'barrel:0', x: 1, y: 6, leaves: 'ice' }];
    expect(ok(ok(s, at(2, 5)).state, { type: 'end' }).state.barrels).toEqual([]);
  });

  it('can only land on the floor, in reach', () => {
    const s = room({ grenades: 1 }, [['trooper', 9, 0]], { crates: [{ x: 5, y: 4 }] });
    expect(no(s, at(5, 4))).toBe('It would land on a crate');
    expect(no(s, at(9, 5))).toBe('Too far, reaches 5');
    for (const bad of [{ x: -1, y: 0 }, { x: 1.5, y: 0 }, { x: '1', y: 0 }, {}, { x: 4, y: 9 }]) expect(no(s, { type: 'throw', ...bad })).toBe('Not a tile');
    expect(no(ok(s, at(4, 1)).state, at(4, 1))).toBe('No grenades left');
    expect(cannotThrow(room({}, [['trooper', 9, 0]]), s.players[0]!, { x: 4, y: 4 })).toBeNull();
  });
});

it('testing rooms take any weapons and up to 6 enemies, and survive random play', () => {
  const kinds: EnemyKind[] = ['crawler', 'trooper', 'brute'];
  expect(() => makeTest('plain', [], 1, { id: 'p0', name: 'A' })).toThrow();
  expect(() => makeTest('plain', Array(MOST + 1).fill('crawler'), 1, { id: 'p0', name: 'A' })).toThrow();
  for (let seed = 1; seed <= 72; seed++) {
    const roll = dice(seed);
    const kit = { melee: (['sword', 'dagger', 'axe'] as const)[seed % 3]!, gun: (['handgun', 'shotgun'] as const)[seed % 2]!, grenades: 2 };
    const enemies = Array.from({ length: 1 + (seed % MOST) }, () => kinds[roll(3)]!);
    let s = makeTest((['plain', 'quiet', 'store', 'medbay'] as const)[seed % 4]!, enemies, seed, { id: 'p0', name: 'A', ...kit });
    expect(s.enemies.map((e) => e.kind)).toEqual(enemies);
    for (let i = 0; i < 120 && s.status === 'fighting'; i++) {
      const steps = [...moveField(s, s.players[0]!).entries()].filter(([, d]) => d > 0 && d !== UNREACHED).map(([t]) => t);
      const step = steps[roll(steps.length || 1)] ?? 0;
      const target = s.enemies[roll(s.enemies.length)]!;
      const tries: Action[] = [{ type: 'attack', weapon: 'sword', target: target.id }, { type: 'attack', weapon: 'gun', target: target.id }, { type: 'throw', x: target.x, y: target.y }, { type: 'move', x: step % GRID_W, y: Math.floor(step / GRID_W) }, { type: 'aim', x: target.x, y: target.y }, { type: 'reload' }, { type: 'end' }];
      const before = JSON.stringify(s);
      const r = applyAction(s, 'p0', tries[roll(5)]!);
      expect(JSON.stringify(s)).toBe(before);
      s = r.ok ? r.state : ok(s, { type: 'end' }).state;
      const spots = [...s.players, ...s.enemies].filter((u) => u.hp > 0).map((u) => tileIndex(u.x, u.y));
      expect(new Set(spots).size).toBe(spots.length);
      expect(s.players[0]!.ap >= 0 && s.players[0]!.grenades >= 0).toBe(true);
    }
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  }
});
