import { describe, expect, it } from 'vitest';
import { GUNS, PLAYER } from '../src/engine/balance';
import { applyAction, carefulField, moveField, previewAttack } from '../src/engine/fight';
import { noticed, tileIndex, UNREACHED } from '../src/engine/grid';
import { makeRoom } from '../src/engine/rooms';
import { enterRoom, loseLife, nextRoom, startRun } from '../src/engine/run';
import { setUp } from '../src/engine/scenarios';
import { gunOf, type Levels, statsFor, suits, UPGRADE_IDS, UPGRADES, wrongUpgrades } from '../src/engine/upgrades';
import type { Action, Crate, EnemyKind, FightState, FloorKind, GameEvent, Recruit } from '../src/engine/types';

type Spot = [EnemyKind, number, number];
/** An open 10 by 8 room with the player at 4, 4. The last enemy stands far off, so that the room is never clear too soon. */
function room(upgrades: Levels, enemies: Spot[], { crates = [] as Crate[], quiet = false, kit = {} as Partial<Recruit>, floor = [] as [number, number, FloorKind][] } = {}): FightState {
  const s = setUp(
    { w: 10, h: 8, crates, starts: [{ x: 4, y: 4 }], enemies: enemies.map(([kind, x, y]) => ({ kind, x, y })), doors: [{ id: 'door', tiles: [{ x: 9, y: 3 }] }], quiet },
    [{ id: 'p0', name: 'A', upgrades, ...kit }],
    1,
  );
  s.floor = floor.map(([x, y, kind]) => ({ x, y, kind, left: null }));
  return s;
}
function ok(s: FightState, ...actions: Action[]): { state: FightState; events: GameEvent[] } {
  let events: GameEvent[] = [];
  for (const a of actions) {
    const r = applyAction(s, 'p0', a);
    if (!r.ok) throw new Error(r.reason);
    [s, events] = [r.state, r.events];
  }
  return { state: s, events };
}
const end: Action = { type: 'end' };
const defend: Action = { type: 'defend' };
const move = (x: number, y: number): Action => ({ type: 'move', x, y });
const use = (weapon: 'sword' | 'gun', n = 0): Action => ({ type: 'attack', weapon, target: `enemy:${n}` });
const shove = (n = 0): Action => ({ type: 'shove', target: `enemy:${n}` });
const throwAt = (x: number, y: number): Action => ({ type: 'throw', x, y });
const me = (s: FightState) => s.players[0]!;
const enemy = (s: FightState, n = 0) => s.enemies.find((e) => e.id === `enemy:${n}`);
const steps = (s: FightState, x: number, y: number) => moveField(s, me(s))[tileIndex(x, y)]!;

describe('upgrades from outside', () => {
  it('are refused unless every one is known and has a whole level in range', () => {
    for (const bad of [null, 'sword', [], 3, { sword: 1.5 }, { sword: -1 }, { sword: 99 }, { sword: '1' }, { sword: NaN }, { wings: 1 }, { toString: 1 }, { constructor: 1 }, JSON.parse('{"__proto__": 1}')]) {
      expect(wrongUpgrades(bad), JSON.stringify(bad)).not.toBeNull();
    }
    for (const good of [{}, { sword: 0 }, ...UPGRADE_IDS.map((id) => ({ [id]: UPGRADES[id].max }))]) expect(wrongUpgrades(good)).toBeNull();
    expect(() => makeRoom(1, 'plain', 1, [{ id: 'p0', name: '', upgrades: { sword: 9 } }])).toThrow();
  });

  it('each change something at every level, and nothing without them', () => {
    const plain = statsFor();
    expect([plain.hp, plain.move, plain.damage.handgun]).toEqual([PLAYER.hp, PLAYER.move, GUNS.handgun.damage]);
    for (const id of UPGRADE_IDS) {
      const each = Array.from({ length: UPGRADES[id].max + 1 }, (_, n) => JSON.stringify(statsFor({ [id]: n })));
      expect(each[0]).toBe(JSON.stringify(plain));
      expect(new Set(each).size, id).toBe(UPGRADES[id].max + 1);
    }
  });

  it('are only offered to those who can use them', () => {
    expect([suits('sword', {}), suits('axe', {}), suits('axe', { melee: 'axe' }), suits('flash', {}), suits('flash', { upgrades: { pouch: 1 } }), suits('health', {})]).toEqual([true, false, true, false, true, true]);
  });
});

describe('plain upgrades', () => {
  it('add damage, health, movement, range and shots', () => {
    const s = room({ sword: 1, handgun: 1, health: 2, move: 1, range: 1, clip: 1 }, [['brute', 5, 4], ['brute', 9, 6]]);
    expect(me(s)).toMatchObject({ hp: 32, maxHp: 32, ammo: 4 });
    expect(enemy(ok(s, use('sword')).state)!.hp).toBe(16);
    expect(enemy(ok(s, use('gun')).state)!.hp).toBe(19);
    expect(previewAttack(s, me(s), enemy(s, 1)!, 'gun')).toMatchObject({ ok: true, damage: 5 });
    expect([steps(s, 0, 3), steps(room({}, [['brute', 9, 6]]), 0, 3)]).toEqual([5, UNREACHED]);
    expect(gunOf(me(s))).toEqual({ range: 7, clip: 4, damage: 5, ready: 9 });
  });

  it('come along in a run, along with the health they give', () => {
    let run = startRun(9, [{ id: 'p', name: '', upgrades: { health: 1, rest: 1 } }]);
    const fight = enterRoom(run);
    expect(fight.players[0]).toMatchObject({ hp: 26, maxHp: 26 });
    fight.status = 'left';
    Object.assign(fight.players[0]!, { hp: 4, leaving: fight.exits[0]!.id });
    run = nextRoom(run, fight);
    expect(run.players[0]!.hp).toBe(19);
    run.players[0]!.hp = 1;
    expect(loseLife(run).players[0]!.hp).toBe(13);
  });
});

describe('armour', () => {
  it('soaks up the first damage of a room, but not burning, and is not repaired until the next', () => {
    const after = (armour: number, floor: [number, number, FloorKind][] = []) => me(ok(room({ armour }, [['trooper', 9, 4], ['crawler', 5, 4]], { floor }), end).state);
    expect([after(0), after(1), after(2), after(3)].map((p) => [p.hp, p.plates])).toEqual([[12, 0], [18, 0], [20, 4], [20, 10]]);
    expect(after(3, [[4, 4, 'fire']]).hp).toBe(18);
  });
});

describe('tricks', () => {
  it('parry stops the first close attack, stuns the attacker and strikes back, but only while defending', () => {
    const two: Spot[] = [['crawler', 5, 4], ['crawler', 3, 4]];
    const r = ok(room({ parry: 1 }, two), defend, end);
    expect(me(r.state).hp).toBe(18);
    expect(r.state.enemies.map((e) => [e.hp, e.stunned])).toEqual([[2, true], [5, true]]);
    // The blow struck back can finish the attacker.
    expect(ok(room({ parry: 1, sword: 1 }, two), defend, end).state.enemies.map((e) => e.id)).toEqual(['enemy:1']);
    expect(me(ok(room({ parry: 1 }, two), end).state).hp).toBe(12);
    // And again the next round.
    const again = ok(r.state, end);
    expect(me(again.state).hp).toBe(18);
    expect(me(ok(again.state, defend, end).state).hp).toBe(16);
  });

  it('vault crosses low crates, but not tall ones, and never stops on one', () => {
    const wall = (tall: boolean) => ({ crates: Array.from({ length: 8 }, (_, y) => ({ x: 5, y, ...(tall && { tall }) })) });
    const s = room({ vault: 1 }, [['trooper', 9, 0]], wall(false));
    expect([steps(s, 6, 4), steps(s, 5, 4), steps(s, 7, 4)]).toEqual([2, UNREACHED, 3]);
    expect(ok(s, move(6, 4)).events[0]).toMatchObject({ path: [{ x: 5, y: 4 }, { x: 6, y: 4 }] });
    expect(applyAction(s, 'p0', move(5, 4)).ok).toBe(false);
    expect(steps(room({ vault: 1 }, [['trooper', 9, 0]], wall(true)), 6, 4)).toBe(UNREACHED);
    expect(steps(room({}, [['trooper', 9, 0]], wall(false)), 6, 4)).toBe(UNREACHED);
  });

  it('a hazard suit does not burn, and is not slowed by ice', () => {
    const floor: [number, number, FloorKind][] = [[5, 4, 'fire'], [6, 4, 'ice']];
    const walk = (hazard: number) => ok(room({ hazard }, [['brute', 9, 0]], { floor }), move(5, 4)).state;
    expect([me(walk(0)).burning, me(walk(1)).burning]).toEqual([2, 0]);
    expect(me(ok(walk(1), end).state).hp).toBe(20);
    expect([steps(room({ hazard: 1 }, [['brute', 9, 0]], { floor }), 6, 4), steps(room({}, [['brute', 9, 0]], { floor }), 6, 4)]).toEqual([2, 3]);
  });

  it('a strong arm sends enemies further, up to whatever is in the way', () => {
    const far = (shoveLevel: number, crates: Crate[] = [], floor: [number, number, FloorKind][] = []) => enemy(ok(room({ shove: shoveLevel }, [['trooper', 5, 4], ['brute', 9, 0]], { crates, floor }), shove()).state)!;
    expect([far(0).x, far(1).x, far(2).x]).toEqual([6, 7, 8]);
    expect(far(2, [{ x: 7, y: 4 }])).toMatchObject({ x: 6, hp: 12 - 8, stunned: true });
    expect(far(1, [], [[6, 4, 'fire']])).toMatchObject({ x: 7, burning: 2 });
  });

  it('double tap shoots twice while ready', () => {
    const wait = (double: number) => {
      const s = room({ double }, [['crawler', 7, 4], ['crawler', 8, 5], ['brute', 9, 0]]);
      for (const e of s.enemies) if (e.kind === 'crawler') e.nature = 'charger';
      return ok(s, { type: 'aim', x: 5, y: 4 }, end);
    };
    expect([wait(0), wait(1)].map((r) => r.events.filter((e) => e.type === 'snap').length)).toEqual([1, 2]);
    expect(me(wait(1).state)).toMatchObject({ ammo: 1, aiming: null });
  });

  it('quick hands reload for a kill', () => {
    const s = room({ reload: 1 }, [['crawler', 5, 4], ['brute', 9, 0]]);
    s.enemies[0]!.hp = 1;
    me(s).ammo = 1;
    expect(me(ok(s, use('sword')).state).ammo).toBe(3);
    expect(me(ok(s, use('gun')).state).ammo).toBe(3);
  });

  it('a second wind saves you once a room', () => {
    const s = room({ secondwind: 1 }, [['crawler', 5, 4], ['brute', 9, 0]]);
    me(s).hp = 3;
    const once = ok(s, end).state;
    expect([me(once).hp, once.status]).toEqual([1, 'fighting']);
    expect(ok(once, end).state.status).toBe('lost');
  });

  it('a second wind keeps you up for the rest of that turn, however many hit you', () => {
    const s = room({ secondwind: 1 }, [['crawler', 5, 4], ['crawler', 4, 5], ['crawler', 3, 4], ['brute', 9, 0]]);
    me(s).hp = 3;
    me(s).burning = 2;
    const r = ok(s, end);
    expect(r.events.filter((e) => e.type === 'attack').length).toBeGreaterThan(1);
    expect([me(r.state).hp, me(r.state).rallied, r.state.status]).toEqual([1, undefined, 'fighting']);
  });

  it('soft shoes let you into any room unnoticed, and at level 2 closer, and hit twice as hard until then', () => {
    expect([room({}, [['trooper', 9, 4]]), room({ quiet: 1 }, [['trooper', 9, 4]]), room({ quiet: 1 }, [['queen', 9, 4]])].map((s) => s.alertedAt)).toEqual([1, null, 1]);
    const s = room({ quiet: 2 }, [['trooper', 9, 4], ['brute', 9, 7]]);
    expect([noticed(s, me(s))[tileIndex(5, 4)], noticed(s)[tileIndex(5, 4)]]).toEqual([0, 1]);
    expect(carefulField(s, me(s))[tileIndex(5, 4)]).toBe(1);
    const shot = ok(s, use('gun')).state;
    expect([enemy(shot)!.hp, shot.alertedAt]).toEqual([4, 1]);
    // Back to normal afterwards: 4 more and it is gone.
    expect(enemy(ok(shot, use('gun')).state)).toBeUndefined();
  });

  it('a scavenger gets a med cell from everyone, from 2 tiles away, and good medicine makes them heal more', () => {
    const drop = (upgrades: Levels) => {
      const s = room(upgrades, [['trooper', 6, 4], ['brute', 9, 0]]);
      s.enemies[0]!.hp = 1;
      me(s).hp = 10;
      return ok(s, use('gun')).state;
    };
    expect([drop({}).pickups.length, drop({ salvage: 1 }).pickups.length]).toEqual([0, 1]);
        expect(me(ok(drop({ salvage: 1, cells: 1 }), move(5, 5)).state).hp).toBe(15);
  });

  it('a hazard suit halves blasts, and grenades can flash, burn and be carried by anyone', () => {
    const bang = (upgrades: Levels) => ok(room({ pouch: 1, ...upgrades }, [['trooper', 5, 5], ['brute', 9, 0]]), throwAt(5, 4), end).state;
    expect([20 - me(bang({ grenade: 1 })).hp, 20 - me(bang({ grenade: 1, hazard: 1 })).hp].map((n) => n - 4)).toEqual([11, 6]);
    expect(enemy(bang({}))).toMatchObject({ hp: 4, stunned: false });
    expect(enemy(bang({ flash: 1 }))!.stunned).toBe(true);
    const fire = bang({ napalm: 1 });
    expect(fire.floor.filter((f) => f.kind === 'fire')).toHaveLength(9);
    expect(enemy(fire)!.burning).toBe(2);
  });

  it('piercing rounds ignore crates, and a lunge reaches two tiles in a clear line', () => {
    const behind = (pierce: number) => room({ pierce }, [['trooper', 7, 4], ['brute', 9, 0]], { crates: [{ x: 6, y: 4 }] });
    expect([0, 1].map((n) => previewAttack(behind(n), me(behind(n)), behind(n).enemies[0]!, 'gun'))).toMatchObject([{ damage: 2, cover: true }, { damage: 4, cover: false }]);
    const lunge = (level: number, at: [number, number], crates: Crate[] = []) => applyAction(room({ lunge: level }, [['crawler', ...at], ['brute', 9, 0]], { crates }), 'p0', use('sword')).ok;
    expect([lunge(1, [6, 4]), lunge(1, [2, 6]), lunge(1, [6, 5]), lunge(0, [6, 4]), lunge(1, [6, 4], [{ x: 5, y: 4 }]), lunge(1, [7, 4])]).toEqual([true, true, false, false, false, false]);
  });

  it('a moving target takes half from shots', () => {
    const shot = (dodge: number, x: number) => 20 - me(ok(room({ dodge }, [['trooper', 9, 4]]), move(x, x === 4 ? 3 : 4), end).state).hp;
    expect([shot(1, 8), shot(0, 8), shot(1, 5)]).toEqual([2, 4, 4]);
  });
});
