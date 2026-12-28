import { describe, expect, it } from 'vitest';
import { applyAction } from '../src/engine/fight';
import { checkProfile, fromCode, newProfile, toCode } from '../src/engine/profile';
import { dice, mix } from '../src/engine/random';
import { makeRoom } from '../src/engine/rooms';
import { add, checkTally, count, dealt, KINDS, kills, stat, type Tally } from '../src/engine/stats';
import type { Action, Enemy, EnemyKind, FightState } from '../src/engine/types';
import { WORLD_IDS } from '../src/engine/worlds';
import { makeTest } from '../src/engine/rooms';
import { randomAction } from './fuzz';

const me = [{ id: 'me', name: 'You' }];
/** An empty hall with these enemies in it, wide awake, and the player at 3,4. */
function hall(...foes: [EnemyKind, number, number, number][]): FightState {
  const s = makeTest('plain', foes.map((f) => f[0]), 5, me);
  Object.assign(s, { crates: [], barrels: [], w: 12, h: 8 });
  Object.assign(s.players[0]!, { x: 3, y: 4 });
  foes.forEach(([, x, y, hp], i) => Object.assign(s.enemies[i] as Enemy, { x, y, hp }));
  return s;
}
function act(s: FightState, ...actions: Action[]): { s: FightState; t: Tally } {
  let t: Tally = {};
  for (const a of actions) {
    const r = applyAction(s, 'me', a);
    if (!r.ok) throw new Error(r.reason);
    t = add(t, count(s, r.state, r.events, 'me', a));
    s = r.state;
  }
  return { s, t };
}

describe('counting', () => {
  it('knows a kill by what did it', () => {
    const s = hall(['crawler', 4, 4, 1], ['trooper', 7, 4, 1], ['brute', 11, 0, 50]);
    const { t } = act(s, { type: 'attack', weapon: 'sword', target: s.enemies[0]!.id }, { type: 'attack', weapon: 'gun', target: s.enemies[1]!.id });
    expect(t).toMatchObject({ 'kill.crawler': 1, 'kill.trooper': 1, 'by.melee': 1, 'by.projectile': 1, swings: 1, shots: 1 });
    expect(kills(t)).toBe(2);
    expect(dealt(t)).toBe(stat(t, 'dealt.sword') + stat(t, 'dealt.handgun'));
    expect(t.biggest).toBe(Math.max(t['dealt.sword']!, t['dealt.handgun']!));
    expect(t['by.unaware']).toBeUndefined();
  });
  it('knows who had not noticed', () => {
    const s = { ...hall(['crawler', 4, 4, 1], ['crawler', 11, 0, 9]), alertedAt: null };
    expect(act(s, { type: 'attack', weapon: 'sword', target: s.enemies[0]!.id }).t).toMatchObject({ 'by.unaware': 1, 'by.melee': 1 });
  });
  it('counts a barrel, and everyone it takes along', () => {
    const s = hall(['crawler', 8, 4, 1], ['crawler', 8, 5, 1], ['brute', 11, 0, 50]);
    s.barrels = [{ id: 'barrel:0', x: 7, y: 4, leaves: 'fire' }];
    expect(act(s, { type: 'attack', weapon: 'gun', target: 'barrel:0' }).t).toMatchObject({ barrels: 1, shots: 1, 'by.explosion': 2, 'kill.crawler': 2 });
  });
  it('takes back a walk that is undone', () => {
    const s = hall(['brute', 11, 0, 50]);
    const { t } = act(s, { type: 'move', x: 3, y: 6 }, { type: 'move', x: 4, y: 6 });
    expect(t.walked).toBe(3);
    expect(act(s, { type: 'move', x: 3, y: 6 }, { type: 'move', x: 4, y: 6 }, { type: 'undo' }).t.walked).toBe(2);
    expect(act(s, { type: 'move', x: 3, y: 6 }, { type: 'undo' }).t).toEqual({});
  });
  it('knows whom the damage came from', () => {
    const s = hall(['crawler', 4, 4, 20]);
    const { t, s: after } = act(s, { type: 'end' });
    expect(t).toMatchObject({ turns: 1, idle: 1 });
    expect(t.taken).toBe(20 - after.players[0]!.hp);
    expect(t['from.crawler']).toBe(t.taken);
    expect(t.attacked).toBeGreaterThan(0);
  });
  it('counts boxes, but not one that is put back', () => {
    const s = makeRoom(1, 'crates', 1, me);
    s.crates = [{ x: 4, y: 4, loose: true }, { x: 8, y: 0, tall: true }];
    s.puzzle = { kind: 'crates', plates: [{ x: 6, y: 4 }], solved: false, log: [], dropped: 0, start: { crates: s.crates, players: [{ x: 3, y: 4 }] } };
    Object.assign(s.players[0]!, { x: 3, y: 4 });
    const push = (x: number): Action => ({ type: 'push', x, y: 4 });
    expect(act(s, push(4), { type: 'undo' }).t).toEqual({});
    expect(act(s, push(4), push(5)).t).toMatchObject({ boxes: 2, puzzles: 1, goals: 1 });
    // Starting over costs health, and what was done was done.
    expect(act(s, push(4), { type: 'reset' }).t).toMatchObject({ boxes: 1, taken: 2, 'from.puzzle': 2 });
  });
});

describe('adding up', () => {
  it('adds, except for records', () => {
    expect(add({ biggest: 9, walked: 3, fastest: 50, endless: 4 }, { biggest: 5, walked: 4, fastest: 40, endless: 6 })).toEqual({ biggest: 9, walked: 7, fastest: 40, endless: 6 });
    expect(add({}, { fastest: 40 })).toEqual({ fastest: 40 });
    expect(add({ boxes: 1 }, { boxes: -3 })).toEqual({});
    expect(add({ walked: 999_999_998 }, { walked: 50 }).walked).toBe(999_999_999);
  });
  it('keeps only what it knows when loaded', () => {
    expect(checkTally({ walked: 5, 'kill.crawler': 2, 'kill.moon': 3, boxes: -1, taken: 1.5, rooms: '7', xp: 1e12, constructor: 4 })).toEqual({ walked: 5, 'kill.crawler': 2, xp: 999_999_999 });
    for (const bad of [null, 5, 'x', undefined]) expect(checkTally(bad)).toEqual({});
  });
  it('is part of a profile, but not of its code, and old ones do without', () => {
    const p = { ...newProfile(), tally: { walked: 5 } };
    expect(checkProfile(JSON.parse(JSON.stringify(p)))).toEqual(p);
    expect(checkProfile({ ...p, tally: 'nonsense' })).toEqual(newProfile());
    expect(fromCode(toCode(p))).toEqual(newProfile());
  });
});

it('adds up in random fights in every world', () => {
  const all = new Set<EnemyKind>();
  for (const [n, world] of [...WORLD_IDS, ...WORLD_IDS].entries()) {
    const roll = dice(mix(n, 9));
    let s = makeRoom(3, n % 3 ? 'plain' : 'store', n, [{ id: 'me', name: 'You', melee: n % 2 ? 'axe' : 'dagger', gun: n % 2 ? 'handgun' : 'shotgun', grenades: 2 }], undefined, undefined, { world });
    s = { ...s, players: [{ ...s.players[0]!, hp: 300, maxHp: 300 }] };
    const came = new Map(s.enemies.map((e) => [e.id, e.kind]));
    let t: Tally = {};
    let healed = 0;
    for (let i = 0; i < 600 && s.status === 'fighting'; i++) {
      const a = randomAction(s, 'me', roll);
      const r = applyAction(s, 'me', a);
      if (!r.ok) continue;
      t = add(t, count(s, r.state, r.events, 'me', a));
      for (const e of r.events) {
        if (e.type === 'summon') for (const x of e.enemies) came.set(x.id, x.kind);
        if (e.type === 'heal') healed += e.amount;
      }
      s = r.state;
    }
    for (const kind of KINDS) {
      const gone = [...came].filter(([id, k]) => k === kind && !s.enemies.some((e) => e.id === id && !e.fell)).length;
      expect([world, kind, stat(t, `kill.${kind}`)]).toEqual([world, kind, gone]);
      if (gone) all.add(kind);
    }
    expect(300 - s.players[0]!.hp).toBe((t.taken ?? 0) - healed);
    expect(Object.entries(t).filter(([k]) => k.startsWith('from.')).reduce((n, [, v]) => n + v!, 0)).toBe(t.taken ?? 0);
    expect((['melee', 'projectile', 'explosion', 'hazard', 'shove', 'aimed', 'friendly'] as const).reduce((n, w) => n + stat(t, `by.${w}`), 0)).toBe(kills(t));
    expect(checkTally(t)).toEqual(t);
  }
  expect(all.size).toBeGreaterThan(12);
});
