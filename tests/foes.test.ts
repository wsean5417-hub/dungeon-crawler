import { describe, expect, it } from 'vitest';
import { strikesNow, threatened } from '../src/engine/ai';
import { ACID, BARREL, BURN, ENEMY, GRID_W, KNOCKED, MARKED, MED_CELL, WEAK } from '../src/engine/balance';
import { applyAction, moveField, previewAttack } from '../src/engine/fight';
import { FOE } from '../src/engine/foes';
import { blockedTiles, distance, tileIndex, touching, UNREACHED } from '../src/engine/grid';
import { makeRoom } from '../src/engine/rooms';
import { NATURES } from '../src/engine/scenarios';
import type { EnemyKind } from '../src/engine/types';
import { ABOUT, WORLDS } from '../src/engine/worlds';
import { count, stat } from '../src/engine/stats';
import { crate, end, fire, foe, hp, move, of, ok, put, room, shove, shown, slash, stand } from './arena';

it('every kind has a home, a nature and a line about it', () => {
  const homes = Object.values(WORLDS).flatMap((w) => w.kinds);
  for (const kind of Object.keys(ENEMY) as EnemyKind[]) {
    expect(homes.includes(kind)).toBe(!ENEMY[kind].boss && !ENEMY[kind].part);
    expect(ABOUT[kind].length).toBeGreaterThan(20);
    expect(NATURES[kind].length).toBeGreaterThan(0);
  }
});

describe('spitter', () => {
  it('spits over cover and leaves acid that only hurts if you stay', () => {
    const r = end(room([['spitter', 8, 4]], { crates: [crate(5, 4)] }));
    expect(hp(r.state)).toBe(20 - ENEMY.spitter.damage);
    expect(r.state.floor).toMatchObject([{ x: 4, y: 4, kind: 'acid' }]);
    expect(hp(end(r.state).state)).toBe(20 - 2 * ENEMY.spitter.damage - ACID.damage);
    expect(hp(ok(r.state, move(2, 4)).state)).toBe(20 - ENEMY.spitter.damage);
  });
  it('leaves acid where it dies, for a while, and none in water or in a room that is clear', () => {
    const near = () => put(room([['spitter', 5, 4], ['armour', 11, 0]]), 0, { hp: 1 });
    const r = ok(near(), slash()).state;
    expect(r.floor).toEqual([{ x: 5, y: 4, kind: 'acid', left: ACID.rounds }]);
    expect(hp(r)).toBe(20);
    // It costs less to fetch what it left there than that is worth.
    expect(r.pickups).toHaveLength(1);
    expect(ACID.damage).toBeLessThan(MED_CELL);
    r.players[0]!.hp = 10;
    expect(hp(ok(r, move(5, 4)).state)).toBe(10 - ACID.damage + MED_CELL);
    const wet = near();
    wet.floor = [{ x: 5, y: 4, kind: 'water', left: null }];
    expect(ok(wet, slash()).state.floor).toEqual(wet.floor);
    const last = ok(put(room([['spitter', 5, 4]]), 0, { hp: 1 }), slash()).state;
    expect(last.status).toBe('exploring');
    expect(last.floor).toEqual([]);
  });
  it('acid hurts whoever crosses it, once a walk, and dries up', () => {
    const s = room([['armour', 11, 0]]);
    s.floor = [{ x: 5, y: 4, kind: 'acid', left: 2 }, { x: 6, y: 4, kind: 'acid', left: 2 }];
    // Straight through is the only way.
    s.crates = [crate(4, 3), crate(4, 5), crate(3, 4)];
    const over = ok(s, move(7, 4)).state;
    expect(hp(over)).toBe(20 - ACID.damage);
    expect(end(end(over).state).state.floor).toEqual([]);
  });
  it('backs away instead of spitting when you are beside it', () => {
    const r = end(room([['spitter', 5, 4]]));
    expect(hp(r.state)).toBe(20);
    expect(distance(foe(r.state), r.state.players[0]!)).toBeGreaterThan(2);
  });
});

describe('crab', () => {
  it('moves only sideways and spends a turn on turning', () => {
    let s = room([['crab', 8, 6]], { at: [2, 1] });
    expect(foe(s).facing).toEqual({ x: 0, y: 1 });
    let hit = false;
    for (let i = 0; i < 9; i++) {
      const before = foe(s);
      const r = end(s);
      const after = foe(r.state);
      if (after.x !== before.x || after.y !== before.y) {
        expect(after[before.facing!.x ? 'x' : 'y']).toBe(before[before.facing!.x ? 'x' : 'y']);
        expect(after.facing).toEqual(before.facing);
      }
      hit ||= hp(r.state) < 20;
      s = r.state;
    }
    expect(hit).toBe(true);
  });
  it('shrugs off hits until it is shoved onto its back', () => {
    const s = room([['crab', 5, 4]]);
    expect(foe(ok(s, slash()).state).hp).toBe(ENEMY.crab.hp - 2);
    const flipped = ok(s, shove());
    expect(foe(flipped.state)).toMatchObject({ exposed: true, stunned: true, x: 6 });
    expect(foe(ok(flipped.state, fire()).state).hp).toBe(ENEMY.crab.hp - 4);
    const up = end(flipped.state).state;
    expect(foe(up).exposed).toBeUndefined();
    expect(hp(up)).toBe(20);
  });
});

describe('pirate', () => {
  it('fires once, then only has his cutlass', () => {
    const s = end(room([['pirate', 8, 4]])).state;
    expect(hp(s)).toBe(20 - ENEMY.pirate.damage);
    expect(foe(s).armed).toBe(false);
    const r = end(s);
    expect(of(r.events, 'attack')[0]!.style).toBe('sword');
    expect(hp(r.state)).toBe(20 - ENEMY.pirate.damage - FOE.cutlass.damage);
  });
  it('loses his balance against someone defending', () => {
    const s = put(room([['pirate', 6, 4]]), 0, { armed: false });
    const r = end(ok(s, { type: 'defend' }).state).state;
    expect(foe(r).stunned).toBe(true);
    expect(hp(end(r).state)).toBe(hp(r));
  });
  it('the duellist waits for a clean shot', () => {
    const s = room([['pirate', 9, 4, 'duellist']], { crates: [crate(5, 4)] });
    expect(of(end(s).events, 'attack')).toEqual([]);
  });
});

describe('explosions', () => {
  it('a cannonball aimed at a crate lands on it, breaks every crate on the red tiles and touches nothing else', () => {
    const s = put(room([['cannoneer', 8, 4, 'gambler']], { at: [2, 4], crates: [crate(3, 4), { ...crate(4, 5), tall: true }, crate(6, 4)] }), 0, {});
    const aimed = end(s).state;
    const red = foe(aimed).windup!;
    expect(red[0]).toEqual({ x: 3, y: 4 });
    expect(red).toHaveLength(9);
    const r = end(aimed);
    expect(r.state.crates).toEqual([{ x: 4, y: 5, broken: true }, crate(6, 4)]);
    expect(hp(r.state)).toBe(20 - ENEMY.cannoneer.damage);
    expect(r.events.find((e) => e.type === 'strike')).toHaveProperty('broken');
  });
  it('grenades break crates as well', () => {
    const s = room([['armour', 11, 0]], { crates: [crate(6, 4), crate(9, 4)] });
    s.players[0]!.grenades = 1;
    expect(end(ok(s, { type: 'throw', x: 5, y: 4 }).state).state.crates).toEqual([crate(9, 4)]);
  });
});

describe('cannoneer', () => {
  it('hits nine tiles a turn later, his own side too', () => {
    const s = end(room([['cannoneer', 10, 4], ['armour', 0, 0]])).state;
    expect(shown(s)).toHaveLength(9);
    expect(hp(s)).toBe(20);
    put(s, 1, { x: 5, y: 4 });
    expect(hp(end(s).state)).toBe(20 - ENEMY.cannoneer.damage);
    const gone = end(ok(s, move(1, 3)).state).state;
    expect(foe(gone, 1).hp).toBe(ENEMY.armour.hp - ENEMY.cannoneer.damage);
    expect(hp(gone)).toBe(20);
  });
  it('only pushes you away up close', () => {
    const r = end(room([['cannoneer', 5, 4]]));
    expect(r.state.players[0]).toMatchObject({ x: 3, hp: 20 - FOE.ramrod.damage });
  });
});

describe('burrower', () => {
  it('cracks the ground, then bursts out there', () => {
    const dug = end(room([['burrower', 7, 4]])).state;
    expect(foe(dug)).toMatchObject({ burrowed: true });
    expect(shown(dug)).toContain('4,4');
    expect(previewAttack(dug, dug.players[0]!, foe(dug), 'sword')).toMatchObject({ ok: false });
    const stayed = end(dug).state;
    expect(hp(stayed)).toBe(20 - ENEMY.burrower.damage);
    expect(foe(stayed).burrowed).toBeUndefined();
    expect(hp(end(ok(dug, move(1, 4)).state).state)).toBe(20);
  });
  it('can be walked over, and throws off and stuns whoever is on top when it comes up', () => {
    const dug = end(room([['burrower', 7, 4]])).state;
    const { x, y } = foe(dug);
    const on = ok(dug, move(x, y)).state;
    expect(on.players[0]).toMatchObject({ x, y });
    // Straight across and off the cracks is fine.
    expect(end(ok(on, move(x + 2, y)).state).state.players[0]).toMatchObject({ hp: 20, ap: 2 });
    const { state, events } = end(on);
    const [p] = state.players;
    expect(touching(p!, foe(state))).toBe(true);
    expect(foe(state)).toMatchObject({ x, y });
    expect(p).toMatchObject({ hp: 20 - ENEMY.burrower.damage, ap: 1 });
    expect(of(events, 'stunned')).toEqual([{ type: 'stunned', id: 'p0' }]);
    // Only for one turn, and never the same way for certain.
    expect(end(state).state.players[0]).toMatchObject({ ap: 2 });
    const ways = Array.from({ length: 20 }, (_, i) => end({ ...on, round: on.round + i }).state.players[0]!);
    expect(new Set(ways.map((w) => `${w.x},${w.y}`)).size).toBeGreaterThan(3);
  });
  it('is forced up unhurt by a fire barrel beside it, and untouched by the others', () => {
    for (const leaves of ['fire', 'ice', 'water'] as const) for (const x of [6, 5]) {
      const s = put(room([['burrower', 7, 4]]), 0, { burrowed: true, windup: [{ x: 7, y: 4 }], trick: 'burst' });
      s.barrels = [{ id: 'barrel:0', x, y: 4, leaves }];
      const { state, events } = ok(s, { type: 'attack', target: 'barrel:0', weapon: 'gun' });
      const up = leaves === 'fire' && x === 6;
      expect(foe(state)).toMatchObject({ x: 7, y: 4, hp: ENEMY.burrower.hp, windup: up ? null : [{ x: 7, y: 4 }] });
      expect(foe(state).burrowed).toBe(up ? undefined : true);
      expect(of(events, 'stance').map((e) => e.now)).toEqual(up ? ['surface'] : []);
      expect(previewAttack(state, state.players[0]!, foe(state), 'gun').ok).toBe(up);
    }
  });
  it('throws off whoever stands on it when a fire barrel forces it up', () => {
    const s = put(room([['burrower', 4, 4]]), 0, { burrowed: true });
    s.barrels = [{ id: 'barrel:0', x: 5, y: 4, leaves: 'fire' }];
    const { state } = ok(s, { type: 'attack', target: 'barrel:0', weapon: 'gun' });
    expect(touching(state.players[0]!, foe(state))).toBe(true);
    expect(state.players[0]!.dazed).toBe(2);
  });
  it('still blocks other enemies while it is under the ground', () => {
    const s = put(room([['burrower', 7, 4], ['crawler', 9, 4]]), 0, { burrowed: true });
    expect(blockedTiles(s, s.players[0])[tileIndex(7, 4)]).toBe(0);
    expect(blockedTiles(s, s.enemies[1])[tileIndex(7, 4)]).toBe(1);
  });
  it('can be blown up under the ground', () => {
    const dug = end(room([['burrower', 7, 4]], { kit: { grenades: 1 } })).state;
    const { x, y } = foe(dug);
    const away = ok(ok(dug, { type: 'throw', x, y }).state, move(1, 4)).state;
    expect(of(end(away).events, 'bang')[0]!.hits[0]).toMatchObject({ target: 'enemy:0', damage: 8 });
  });
});

describe('miner', () => {
  it('throws his only pickaxe, and cannot get it back while someone stands on it', () => {
    const s = end(room([['miner', 7, 4]])).state;
    expect(hp(s)).toBe(20 - ENEMY.miner.damage);
    expect(foe(s)).toMatchObject({ armed: false, dropped: { x: 4, y: 4 } });
    let guard = s;
    for (let i = 0; i < 3; i++) guard = end(guard).state;
    expect(foe(guard).armed).toBe(false);
    const left = end(ok(s, move(0, 4)).state).state;
    expect(foe(left)).toMatchObject({ armed: true, x: 4, y: 4 });
    expect(foe(left).dropped).toBeUndefined();
  });
  it('drops the dynamite when he falls, or when he is shoved', () => {
    const lit = end(room([['miner', 7, 4, 'blaster'], ['armour', 11, 0]])).state;
    expect(foe(lit).trick).toBe('dynamite');
    expect(shown(lit)).toContain('4,4');
    const { x, y } = foe(lit);
    put(lit, 1, { x: x + 1, y: y + 1 });
    const felled = ok(put(structuredClone(lit), 0, { hp: 4 }), fire()).state;
    expect(foe(felled, 1).hp).toBe(ENEMY.armour.hp - FOE.miner.dynamite);
    const fumbled = ok(stand(lit, x, y + 1), shove()).state;
    expect(shown(fumbled)[0]).toBe(`${foe(fumbled).x},${foe(fumbled).y}`);
    const after = end(ok(fumbled, move(x - 3, y + 1)).state).state;
    expect(foe(after).hp).toBe(ENEMY.miner.hp - FOE.miner.dynamite);
  });
});

describe('yeti', () => {
  it('leaps to where you were and leaves ice', () => {
    const s = end(room([['yeti', 8, 4]])).state;
    expect(shown(s)).toHaveLength(5);
    const r = end(ok(s, move(2, 2)).state).state;
    expect(hp(r)).toBe(20);
    expect(foe(r)).toMatchObject({ x: 4, y: 4 });
    expect(r.floor.filter((f) => f.kind === 'ice')).toHaveLength(5);
    const stayed = end(s).state;
    expect(hp(stayed)).toBe(20 - ENEMY.yeti.damage);
    expect(distance(foe(stayed), stayed.players[0]!)).toBe(1);
  });
  it('leaves its ice for good, and ice slows everyone but hurts nobody', () => {
    let s = end(ok(end(room([['yeti', 8, 4]])).state, move(2, 2)).state).state;
    const iced = s.floor.filter((f) => f.kind === 'ice').map((f) => tileIndex(f.x, f.y));
    for (let i = 0; i < 8; i++) s = end({ ...s, players: s.players.map((p) => ({ ...p, hp: 20 })) }).state;
    expect(s.floor.filter((f) => f.kind === 'ice').map((f) => tileIndex(f.x, f.y))).toEqual(expect.arrayContaining(iced));
    const ice = Array.from({ length: 12 }, (_, x) => x).flatMap((x) => Array.from({ length: 8 }, (_, y) => ({ x, y, kind: 'ice' as const, left: null })));
    const far = (floor: typeof ice) => {
      const r = room([['crawler', 11, 4]]);
      r.floor = floor;
      const steps = [...moveField(r, r.players[0]!)].map((n, i) => (n === UNREACHED ? 0 : distance({ x: i % GRID_W, y: Math.floor(i / GRID_W) }, r.players[0]!)));
      const after = end(r).state;
      return { you: Math.max(...steps), it: 11 - foe(after).x + Math.abs(foe(after).y - 4), hp: hp(ok(r, move(5, 4)).state) };
    };
    const [dry, icy] = [far([]), far(ice)];
    expect([dry.you, dry.it > 1]).toEqual([4, true]);
    expect(icy).toMatchObject({ you: 2, it: Math.floor(dry.it / 2), hp: 20 });
  });
  it('knocks you across the ice until something stops you', () => {
    const s = room([['yeti', 5, 4]]);
    s.floor = [3, 2, 1].map((x) => ({ x, y: 4, kind: 'ice', left: null }));
    expect(end(s).state.players[0]).toMatchObject({ x: 0, y: 4, hp: 20 - FOE.yeti.swat });
    s.crates = [crate(1, 4)];
    expect(end(s).state.players[0]).toMatchObject({ x: 2, y: 4, hp: 20 - FOE.yeti.swat - KNOCKED.damage });
  });
});

describe('ghost', () => {
  const coffin = (x: number, y: number) => ({ ...crate(x, y), coffin: true as const });
  it('comes through coffins, and is safe inside one', () => {
    const wall = Array.from({ length: 8 }, (_, y) => coffin(6, y));
    const s = end(end(room([['ghost', 10, 4]], { crates: wall })).state).state;
    expect(hp(s)).toBe(20 - ENEMY.ghost.damage);
    expect(foe(s).inside).toBeUndefined();
    const hid = end(s).state;
    expect(foe(hid)).toMatchObject({ inside: true, x: 6 });
    expect(previewAttack(hid, hid.players[0]!, foe(hid), 'gun')).toMatchObject({ ok: false });
    expect(foe(ok(s, fire()).state).hp).toBe(ENEMY.ghost.hp - 4);
  });
  it('never goes into anything that is not a coffin', () => {
    for (const tall of [false, true]) {
      // One gap in the wall, which it has to go round to.
      const wall = Array.from({ length: 7 }, (_, y) => ({ ...crate(6, y), tall }));
      let s = room([['ghost', 10, 2]], { crates: wall });
      for (let i = 0; i < 6; i++) {
        const { state, events } = end(s);
        s = state;
        expect(foe(s).inside).toBeUndefined();
        for (const e of events) if (e.type === 'move' && e.id === foe(s).id) expect(wall.some((c) => e.path.some((p) => p.x === c.x && p.y === c.y))).toBe(false);
      }
      expect(hp(s)).toBeLessThan(20);
    }
  });
  it('always has coffins to hide in, in the castle and wherever else it turns up', () => {
    let some = 0;
    for (const world of ['castle', 'station'] as const) for (let seed = 1; seed < 150; seed++) {
      const { enemies, crates } = makeRoom(2 + (seed % 5), 'plain', seed, [{ id: 'p', name: '' }], undefined, undefined, { world, level: 1 });
      const coffins = crates.filter((c) => c.coffin).length;
      const low = crates.filter((c) => !c.tall && !c.loose && !c.mirror && c.lamp === undefined).length;
      if (enemies.some((e) => e.kind === 'ghost')) (some++, expect(coffins).toBeGreaterThanOrEqual(Math.min(3, low)));
      else if (world !== 'castle') expect(coffins).toBe(0);
      expect(crates.some((c) => c.coffin && c.tall)).toBe(false);
    }
    expect(some).toBeGreaterThan(20);
  });
  it('is seen as soon as it comes out, before anyone who was ready shoots it', () => {
    for (const hp of [1, ENEMY.ghost.hp]) {
      const wall = [coffin(8, 4), coffin(9, 4)];
      const s = put(room([['ghost', 9, 4]], { crates: wall }), 0, { inside: true, hp });
      s.players[0]!.aiming = { x: 1, y: 0 };
      s.players[0]!.snaps = 1;
      const { events } = end(s);
      const names = events.filter((e) => 'id' in e && e.id === 'enemy:0').map((e) => (e.type === 'stance' ? e.now : e.type));
      expect(of(events, 'snap')).toHaveLength(1);
      expect(names.slice(0, 3)).toEqual(['move', 'appear', 'move']);
      expect(events.findIndex((e) => e.type === 'stance')).toBeLessThan(events.findIndex((e) => e.type === 'snap'));
    }
  });
  it('is driven out at once by a fire barrel beside it, but safe from the others', () => {
    for (const leaves of ['fire', 'ice', 'water'] as const) for (const tall of [false, true]) {
      const s = put(room([['ghost', 7, 4]], { crates: [{ ...crate(7, 4), tall }] }), 0, { inside: true });
      s.barrels = [{ id: 'barrel:0', x: 6, y: 4, leaves }];
      const { state, events } = ok(s, { type: 'attack', target: 'barrel:0', weapon: 'gun' });
      if (leaves !== 'fire') {
        expect(foe(state)).toMatchObject({ inside: true, x: 7, y: 4, hp: ENEMY.ghost.hp });
        continue;
      }
      expect(foe(state).inside).toBeUndefined();
      expect(state.crates.some((c) => c.x === foe(state).x && c.y === foe(state).y)).toBe(false);
      expect(distance(foe(state), { x: 7, y: 4 })).toBeLessThanOrEqual(2);
      expect(of(events, 'stance')).toMatchObject([{ now: 'appear' }]);
      expect(previewAttack(state, state.players[0]!, foe(state), 'gun')).toMatchObject({ ok: true });
      // Not one that is further away.
      s.barrels = [{ id: 'barrel:0', x: 5, y: 4, leaves }];
      expect(foe(ok(s, { type: 'attack', target: 'barrel:0', weapon: 'gun' }).state).inside).toBe(true);
    }
  });
  it('still comes for you where there are no crates', () => {
    expect(hp(end(end(room([['ghost', 9, 4]])).state).state)).toBe(20 - ENEMY.ghost.damage);
  });
});

describe('knight', () => {
  it('cannot be hurt from the front, but from behind or with his shield aside', () => {
    const s = room([['knight', 5, 4]]);
    expect(ok(s, slash()).events[0]).toMatchObject({ hit: { damage: 0 } });
    expect(foe(ok(stand(structuredClone(s), 6, 4), slash()).state).hp).toBe(ENEMY.knight.hp - 6);
    const aside = ok(s, shove()).state;
    expect(foe(aside).exposed).toBe(true);
    expect(foe(ok(aside, fire()).state).hp).toBe(ENEMY.knight.hp - 4);
    expect(foe(end(aside).state).exposed).toBeUndefined();
  });
  it('cannot strike whoever got behind him, and only turns round', () => {
    const s = room([['knight', 3, 4]]);
    expect(threatened(s, foe(s))[tileIndex(4, 4)]).toBe(0);
    const r = end(s).state;
    expect(hp(r)).toBe(20);
    expect(foe(r).facing).toEqual({ x: 1, y: 0 });
    expect(hp(end(r).state)).toBe(20 - ENEMY.knight.damage);
  });
  it('goes on facing the way he walked, also while he strikes', () => {
    // From above and to the side: his last step decides, not where the player is.
    for (const at of [[4, 1], [6, 1], [7, 2], [9, 7], [1, 0], [3, 7]] as const) {
      let s = room([['knight', ...at]]);
      for (let i = 0; i < 4; i++) {
        const { state, events } = end(s);
        const walked = of(events, 'move').filter((e) => e.id === 'enemy:0').flatMap((e) => e.path);
        const [a, b] = [foe(s), ...walked].slice(-2);
        if (walked.length) expect(foe(state).facing).toEqual({ x: b!.x - a!.x, y: b!.y - a!.y });
        else if (hp(state) < hp(s)) expect(foe(state).facing).toEqual(foe(s).facing);
        s = state;
      }
      expect(hp(s)).toBeLessThan(20);
    }
  });
  it('runs with his shield down when he has been kept waiting', () => {
    let s = room([['knight', 11, 0]], { at: [0, 7] });
    for (let i = 0; i < 3; i++) s = end(s).state;
    expect(foe(s).exposed).toBeUndefined();
    const before = distance(foe(s), s.players[0]!);
    s = end(s).state;
    expect(before - distance(foe(s), s.players[0]!)).toBe(2 * ENEMY.knight.move);
    expect(foe(s).exposed).toBe(true);
    expect(foe(end(s).state).exposed).toBeUndefined();
  });
  it('walks through a shot at his front', () => {
    const r = end(ok(room([['knight', 8, 4]]), { type: 'aim', x: 9, y: 4 }).state);
    expect(of(r.events, 'snap')[0]!.hit.damage).toBe(0);
    expect(foe(r.state).x).toBeLessThan(7);
  });
});

describe('armour', () => {
  it('sleeps until someone comes near or hurts it, and dozes off again', () => {
    const s = room([['armour', 10, 4]]);
    expect(foe(end(s).state)).toMatchObject({ asleep: true, x: 10 });
    const near = end(stand(structuredClone(s), 8, 4)).state;
    expect(foe(near).asleep).toBeUndefined();
    expect(shown(near)).toHaveLength(6);
    expect(foe(end(ok(s, fire()).state).state).asleep).toBeUndefined();
    expect(foe(end(end(stand(near, 0, 0)).state).state).asleep).toBe(true);
  });
  it('is open to a dagger while it sleeps', () => {
    const s = room([['armour', 5, 4]], { kit: { melee: 'dagger' } });
    expect(foe(ok(s, slash()).state).hp).toBe(ENEMY.armour.hp - 12);
  });
});

describe('beetle', () => {
  it('rolls along diagonals, bounces, and is dizzy if a bounce misses', () => {
    const s = end(room([['beetle', 8, 2]], { at: [4, 2] })).state;
    expect(shown(s)).toContain('4,2');
    foe(s).windup!.forEach((t, i) => {
      const from = i ? foe(s).windup![i - 1]! : foe(s);
      expect([Math.abs(t.x - from.x), Math.abs(t.y - from.y)]).toEqual([1, 1]);
    });
    expect(hp(end(s).state)).toBeLessThanOrEqual(20 - ENEMY.beetle.damage);
    const missed = end(ok(s, move(4, 5)).state).state;
    if (!shown(s).includes('4,5')) expect(hp(missed)).toBe(20);
    expect(foe(missed).stunned).toBe(true);
  });
});

describe('wasp', () => {
  it('stings and is out of reach again', () => {
    const r = end(room([['wasp', 7, 4]])).state;
    expect(hp(r)).toBe(20 - ENEMY.wasp.damage);
    expect(distance(foe(r), r.players[0]!)).toBeGreaterThan(2);
  });
  it('is shot down by someone who is ready for it', () => {
    const r = end(ok(room([['wasp', 7, 4], ['armour', 11, 7]]), { type: 'aim', x: 8, y: 4 }).state).state;
    expect(foe(r)).toBeUndefined();
    expect(hp(r)).toBe(20);
  });
  it('the pest only comes while you are busy', () => {
    const s = room([['wasp', 7, 4, 'pest'], ['armour', 11, 7]]);
    expect(hp(end(s).state)).toBe(20);
    expect(hp(end(put(s, 1, { x: 5, y: 5 })).state)).toBe(20 - ENEMY.wasp.damage);
  });
});

describe('snapper', () => {
  it('reels you in, and lets go when it is hurt', () => {
    const s = end(room([['snapper', 8, 4]])).state;
    expect(s.players[0]).toMatchObject({ x: 7, y: 4, held: 'enemy:0', hp: 20 - FOE.snapper.lash });
    expect(applyAction(s, 'p0', move(6, 4)).ok).toBe(false);
    const free = ok(s, slash()).state;
    expect(free.players[0]!.held).toBeUndefined();
    expect(foe(free).holding).toBeUndefined();
    ok(free, move(4, 4));
    // It needs a turn before it can grab again.
    expect(end(free).state.players[0]!.held).toBeUndefined();
  });
  it('bites once and lets go by itself', () => {
    const s = end(end(room([['snapper', 8, 4]])).state).state;
    expect(hp(s)).toBe(20 - FOE.snapper.lash - ENEMY.snapper.damage);
    expect(s.players[0]!.held).toBeUndefined();
  });
  it('shuffles closer when nobody comes', () => {
    let s = room([['snapper', 11, 0]], { at: [0, 7] });
    for (let i = 0; i < 3; i++) s = end(s).state;
    expect(foe(s)).toMatchObject({ x: 11, y: 0 });
    expect(distance(foe(end(s).state), { x: 11, y: 0 })).toBe(2);
  });
  it('cannot reach further than six tiles, or round corners', () => {
    expect(end(room([['snapper', 8, 4]], { crates: [{ ...crate(6, 4), tall: true }] })).state.players[0]!.held).toBeUndefined();
    expect(end(room([['snapper', 11, 4]])).state.players[0]!.held).toBeUndefined();
  });
});

describe('cinder', () => {
  it('bursts into flames when it falls', () => {
    const r = ok(put(room([['cinder', 7, 4], ['armour', 11, 0]]), 0, { hp: 4 }), fire()).state;
    expect(r.floor).toHaveLength(5);
    expect(r.floor.every((f) => f.kind === 'fire')).toBe(true);
  });
  it('blows itself up a turn after reaching you, or wherever you shove it', () => {
    const s = end(room([['cinder', 7, 4], ['armour', 11, 0]])).state;
    expect(foe(s)).toMatchObject({ trick: 'selfdestruct', x: 5 });
    expect(hp(end(s).state)).toBe(20 - ENEMY.cinder.damage - 2);
    put(s, 1, { x: 7, y: 5 });
    const r = end(ok(ok(s, shove()).state, move(1, 4)).state).state;
    expect(hp(r)).toBe(20);
    expect(foe(r, 1).hp).toBe(ENEMY.armour.hp - ENEMY.cinder.damage);
  });
  it('the other kind leaves fire behind it', () => {
    const r = end(room([['cinder', 9, 4, 'trailer']])).state;
    expect(r.floor.some((f) => f.kind === 'fire' && f.x === 9)).toBe(true);
    expect(foe(r).burning).toBe(0);
  });
});

describe('stoker', () => {
  it('breathes in, then burns a cone, and a shove moves it', () => {
    const s = end(room([['stoker', 7, 4]])).state;
    expect(foe(s).trick).toBe('flames');
    expect(shown(s)).toContain('4,4');
    const burnt = end(s).state;
    expect(burnt.floor.some((f) => f.kind === 'fire' && f.x === 4 && f.y === 4)).toBe(true);
    expect(hp(burnt)).toBeLessThan(20 - ENEMY.stoker.damage);
    // Beside him is safe, and a shove from there pushes the cone off its line.
    const { x, y } = foe(s);
    const pushed = ok(stand(s, x, y - 1), shove()).state;
    expect(foe(pushed).y).toBe(y + 1);
    expect(shown(pushed)).not.toEqual(shown(s));
    expect(hp(end(pushed).state)).toBe(20);
  });
});

describe('hammerer', () => {
  it('hits close by, then further out', () => {
    const s = end(room([['hammerer', 6, 4]])).state;
    expect(foe(s).trick).toBe('inner');
    const near = shown(s);
    const second = end(stand(s, 0, 0)).state;
    expect(foe(second).trick).toBe('outer');
    expect(shown(second).some((t) => near.includes(t))).toBe(false);
    const { x, y } = foe(second);
    expect(hp(end(stand(second, x - 1, y)).state)).toBe(20);
    expect(hp(end(stand(second, x - 2, y)).state)).toBe(20 - FOE.hammerer.outer);
  });
});

describe('thug', () => {
  it('is bold beside a friend and a coward alone', () => {
    const pair = end(room([['thug', 7, 4], ['thug', 7, 5]])).state;
    expect(foe(pair).angry).toBe(true);
    expect(hp(pair)).toBeLessThan(20);
    const alone = end(room([['thug', 7, 4]])).state;
    expect(foe(alone).angry).toBeUndefined();
    expect(hp(alone)).toBe(20);
    expect(distance(foe(alone), alone.players[0]!)).toBeGreaterThan(4);
  });
  it('does not stay a coward for good', () => {
    let s = room([['thug', 7, 4]]);
    for (let i = 0; i < 6; i++) s = end(s).state;
    expect(hp(s)).toBeLessThan(20);
  });
});

describe('drone', () => {
  it('marks you, so that others hit harder, until it is shot down', () => {
    const s = end(room([['drone', 8, 4], ['armour', 11, 7]])).state;
    expect(s.players[0]!.marked).toBe('enemy:0');
    put(s, 1, { x: 5, y: 4, asleep: false, trick: 'cleave', windup: [{ x: 4, y: 4 }] });
    expect(hp(end(s).state)).toBe(20 - ENEMY.armour.damage - MARKED);
    const down = ok(s, fire()).state;
    expect(down.players[0]!.marked).toBeUndefined();
    expect(hp(end(down).state)).toBe(20 - ENEMY.armour.damage);
  });
});

describe('bouncer', () => {
  it('throws you straight away from him, into whatever is there', () => {
    const s = room([['bouncer', 5, 4]]);
    expect(end(s).state.players[0]).toMatchObject({ x: 0, y: 4, hp: 20 - ENEMY.bouncer.damage });
    s.crates = [crate(2, 4)];
    expect(end(s).state.players[0]).toMatchObject({ x: 3, hp: 20 - ENEMY.bouncer.damage - KNOCKED.damage });
    const pal = room([['bouncer', 5, 4], ['armour', 2, 4]]);
    expect(foe(end(pal).state, 1).hp).toBe(ENEMY.armour.hp - KNOCKED.damage);
  });
  it('takes a turn before the next throw, and the doorman stays on his patch', () => {
    expect(hp(end(put(room([['bouncer', 5, 4]]), 0, { clock: 1 })).state)).toBe(20);
    const far = room([['bouncer', 11, 7, 'doorman'], ['armour', 11, 0]]);
    expect(foe(end(far).state)).toMatchObject({ x: 11, y: 7 });
  });
});

describe('upgrades and later worlds', () => {
  it('armour and parry work against the new attacks', () => {
    const s = put(room([['pirate', 5, 4]], { kit: { upgrades: { armour: 1, parry: 1 } } }), 0, { armed: false });
    expect(hp(end(s).state)).toBe(20 - Math.max(0, FOE.cutlass.damage - 6));
    const parried = end(ok(s, { type: 'defend' }).state);
    expect(hp(parried.state)).toBe(20);
    expect(of(parried.events, 'attack')[0]!.hit.parried).toBe(true);
    const thrown = room([['bouncer', 5, 4]], { kit: { upgrades: { parry: 1 } } });
    expect(end(ok(thrown, { type: 'defend' }).state).state.players[0]).toMatchObject({ x: 4, hp: 20 });
  });
  it('tougher enemies hit harder', () => {
    expect(hp(end(put(room([['spitter', 8, 4]]), 0, { might: 2 })).state)).toBe(20 - ENEMY.spitter.damage - 2);
  });
});

it('nobody hits a tile outside the reach the game shows', () => {
  for (const kind of (Object.keys(ENEMY) as EnemyKind[]).filter((k) => !ENEMY[k].boss && k !== 'brute')) {
    for (const nature of NATURES[kind]) {
      for (const facing of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }]) {
        for (let x = 0; x < 12; x++) {
          const s = room([[kind, x, 2, nature]]);
          if (foe(s).facing) foe(s).facing = facing;
          const zone = threatened(s, foe(s));
          const r = end(s).state;
          const hit = hp(r) < 20 || r.enemies.some((e) => e.windup?.some((t) => t.x === 4 && t.y === 4));
          if (hit) expect([kind, nature, x, zone[tileIndex(4, 4)]]).toEqual([kind, nature, x, 1]);
        }
      }
    }
  }
});

it('nobody is hit outside the tiles that show where it can hit this turn, whatever everyone does', () => {
  for (const kind of (Object.keys(ENEMY) as EnemyKind[]).filter((k) => !ENEMY[k].boss)) {
    for (const nature of NATURES[kind]) {
      for (let x = 0; x < 12; x++) for (const y of [2, 4]) {
        if (x === 4 && y === 4) continue;
        let s = room([[kind, x, y, nature]]);
        // Three turns of standing still, so that whatever it got ready lands as well.
        for (let i = 0; i < 3 && s.status === 'fighting' && s.enemies.length; i++) {
          const now = strikesNow(s, foe(s))[tileIndex(4, 4)];
          const was = hp(s);
          const [at, on] = [s.players[0]!, threatened(s, foe(s))[tileIndex(4, 4)]];
          if (at.x !== 4 || at.y !== 4) break;
          const r = end(s);
          if (of(r.events, 'attack').length || of(r.events, 'strike').some((e) => e.hits.length) || (hp(r.state) < was && !of(r.events, 'burn').length)) expect([kind, nature, x, y, i, now, on]).toEqual([kind, nature, x, y, i, 1, 1]);
          s = r.state;
        }
      }
    }
  }
});

it('a knight who is tired of walking after you shows how far he comes', () => {
  const s = room([['knight', 9, 4, 'sentinel']]);
  const far = (clock: number) => threatened({ ...s, enemies: [{ ...foe(s), clock }] }, { ...foe(s), clock }).reduce((a, b) => a + b, 0);
  expect(far(9)).toBeGreaterThan(far(0));
});

describe('weaknesses', () => {
  const beside = (kind: EnemyKind, leaves: 'fire' | 'water' | 'ice') => {
    const s = put(room([[kind, 7, 4]]), 0, { hp: 40 });
    s.barrels = [{ id: 'b', x: 6, y: 4, leaves }];
    return ok(s, { type: 'attack', weapon: 'gun', target: 'b' });
  };
  const blast = (r: ReturnType<typeof beside>) => of(r.events, 'blast')[0]!.hits[0]!;
  it('fire does more to the jungle, water to the volcano and ice to the tomb, and to nobody else', () => {
    for (const kind of Object.keys(ENEMY) as EnemyKind[]) {
      const [jungle, volcano, tomb] = (['jungle', 'volcano', 'tomb'] as const).map((w) => WORLDS[w].kinds.includes(kind) || (w === 'jungle' && (kind === 'root' || kind === 'vine')));
      expect(ENEMY[kind].weak, kind).toBe(jungle ? 'fire' : volcano ? 'water' : tomb ? 'ice' : undefined);
      if (ABOUT[kind].includes('Weak to')) expect(ABOUT[kind]).toContain(`Weak to ${ENEMY[kind].weak}.`);
      else expect(jungle || volcano || tomb).toBe(false);
    }
    expect(blast(beside('snapper', 'fire'))).toMatchObject({ damage: WEAK.fire.barrel, weak: true });
    expect(blast(beside('snapper', 'water'))).toMatchObject({ damage: BARREL.burst });
    expect(blast(beside('hammerer', 'water'))).toMatchObject({ damage: WEAK.water.barrel, weak: true });
    for (const kind of WORLDS.tomb.kinds) expect(blast(beside(kind, 'ice')), kind).toMatchObject({ damage: WEAK.ice.barrel, weak: true });
    expect(blast(beside('mummy', 'fire'))).toMatchObject({ damage: BARREL.damage });
    expect(blast(beside('yeti', 'ice'))).toMatchObject({ damage: BARREL.burst });
    expect(blast(beside('yeti', 'fire'))).toMatchObject({ damage: BARREL.damage });
    expect(blast(beside('yeti', 'fire')).weak).toBeUndefined();
  });
  it('jungle enemies burn harder', () => {
    const burnt = (kind: EnemyKind) => of(end(put(room([[kind, 9, 4]]), 0, { hp: 40, burning: 2 })).events, 'burn')[0]!.hit;
    expect(burnt('snapper')).toMatchObject({ damage: WEAK.fire.floor, weak: true });
    expect(burnt('yeti').damage).toBe(BURN.damage);
  });
  it('tomb enemies take damage from ice when they are shoved onto it and while they stand there, and walk round it', () => {
    const s = put(room([['mummy', 5, 4]]), 0, { hp: 40 });
    s.floor = [{ x: 6, y: 4, kind: 'ice', left: null }];
    const r = ok(s, shove());
    expect(of(r.events, 'burn')[0]!.hit).toMatchObject({ target: 'enemy:0', damage: WEAK.ice.floor, weak: true });
    expect(of(end(r.state).events, 'burn')[0]!.hit).toMatchObject({ target: 'enemy:0', damage: WEAK.ice.floor, weak: true });
    // Everyone else is only slowed by it.
    const cold = put(room([['trooper', 5, 4]]), 0, { hp: 40 });
    cold.floor = s.floor;
    expect(of(ok(cold, shove()).events, 'burn')).toEqual([]);
    const wall = room([['mummy', 9, 4]]);
    wall.floor = [2, 3, 4, 5].map((y) => ({ x: 7, y, kind: 'ice', left: null }));
    expect(of(end(wall).events, 'burn')).toEqual([]);
  });
  it('volcano enemies take damage from water when they are shoved in, and walk round it', () => {
    const s = put(room([['stoker', 5, 4]]), 0, { hp: 40 });
    s.floor = [{ x: 6, y: 4, kind: 'water', left: null }];
    const r = ok(s, shove());
    expect(of(r.events, 'burn')[0]!.hit).toMatchObject({ target: 'enemy:0', damage: WEAK.water.floor, weak: true });
    // Everyone else only gets wet feet.
    const dry = put(room([['trooper', 5, 4]]), 0, { hp: 40 });
    dry.floor = s.floor;
    expect(of(ok(dry, shove()).events, 'burn')).toEqual([]);
    const wall = room([['cinder', 9, 4]]);
    wall.floor = [2, 3, 4, 5].map((y) => ({ x: 7, y, kind: 'water', left: null }));
    expect(of(end(wall).events, 'burn')).toEqual([]);
  });
});

it('nobody whom quicksand finishes off is left standing', () => {
  const s = room([['trooper', 8, 4], ['crawler', 11, 0]]);
  s.floor = [{ x: 8, y: 4, kind: 'sand', left: null, mid: { x: 8, y: 4 } }];
  Object.assign(s.enemies[0]!, { hp: 1, stunned: true });
  const r = end(s);
  expect(of(r.events, 'sink')).toHaveLength(1);
  expect(r.state.enemies.map((e) => e.kind)).toEqual(['crawler']);
});

describe('mummies', () => {
  const felled = (extra: [EnemyKind, number, number][] = [['crawler', 11, 0]]) => {
    const s = room([['mummy', 5, 4, 'shambler'], ...extra]);
    s.enemies[0]!.hp = 3;
    return s;
  };
  it('fall to pieces and get up again two turns later with half their health', () => {
    const r = ok(felled(), { type: 'attack', weapon: 'sword', target: 'enemy:0' });
    expect(foe(r.state)).toMatchObject({ hp: 1, down: 2 });
    expect(of(r.events, 'stance').at(-1)).toMatchObject({ now: 'down' });
    // Nothing is won yet, so there is no action back.
    expect(of(r.events, 'momentum')).toHaveLength(0);
    let s = put(r.state, 0, { hp: 200 });
    s = end(s).state;
    expect(foe(s).down).toBe(1);
    s = end(s).state;
    expect(foe(s)).toMatchObject({ hp: Math.ceil(ENEMY.mummy.hp / 2) });
    expect(foe(s).down).toBeUndefined();
  });
  it('are gone for good once the remains are hit, burnt, or blown up', () => {
    const r = ok(ok(felled(), { type: 'attack', weapon: 'sword', target: 'enemy:0' }).state, { type: 'attack', weapon: 'sword', target: 'enemy:0' });
    expect(r.state.enemies.map((e) => e.kind)).toEqual(['crawler']);
    const s = felled();
    s.barrels = [{ id: 'b', x: 6, y: 4, leaves: 'fire' }];
    s.players[0]!.x = 2;
    expect(ok(s, { type: 'attack', weapon: 'gun', target: 'b' }).state.enemies.map((e) => e.kind)).toEqual(['crawler']);
  });
  it('count as one kill, however often they fall', () => {
    const s = felled();
    s.goal = { kind: 'sword', done: 0, need: 2, status: 'open' };
    const blow = { type: 'attack', weapon: 'sword', target: 'enemy:0' } as const;
    const a = ok(s, blow);
    const b = ok(a.state, blow);
    const me = s.players[0]!.id;
    expect([stat(count(s, a.state, a.events, me, blow), 'kill.mummy'), stat(count(a.state, b.state, b.events, me, blow), 'kill.mummy')]).toEqual([1, 0]);
    expect([a.state.goal?.done, b.state.goal?.done]).toEqual([1, 1]);
  });
  it('do not get up for nobody', () => {
    const r = ok(felled([]), { type: 'attack', weapon: 'sword', target: 'enemy:0' });
    expect(r.state.status).toBe('exploring');
  });
  it('pull you in with their bandages, and not every turn', () => {
    const s = room([['mummy', 8, 4, 'binder']]);
    const r = end(s);
    expect(of(r.events, 'fling')[0]).toMatchObject({ how: 'pull', to: { x: 7, y: 4 } });
    expect(hp(r.state)).toBe(20 - FOE.mummy.wrap);
    expect(of(end(r.state).events, 'fling')).toHaveLength(0);
  });
});

describe('scarabs', () => {
  it('bite less the fewer are left, and pour over low crates', () => {
    const s = room([['scarabs', 7, 4]]);
    expect(20 - hp(end(s).state)).toBe(4);
    s.enemies[0]!.hp = 3;
    expect(20 - hp(end(s).state)).toBe(2);
  });
});

describe('statues', () => {
  it('come half as far as you walk, rounded down, and by themselves once you hardly move for too long', () => {
    const s = room([['statue', 11, 4, 'marcher']]);
    const far = (f: typeof s) => Math.abs(foe(f).x - 11) + Math.abs(foe(f).y - 4);
    expect(far(end(s).state)).toBe(0);
    for (const steps of [1, 2, 3]) expect(far(end(ok(s, { type: 'move', x: 4, y: 4 + steps }).state).state), `${steps}`).toBe(Math.floor(steps / 2));
    const walked = ok(s, { type: 'move', x: 4, y: 7 }).state;
    expect(walked.players[0]!.walked).toBe(3);
    // Taking it back takes the steps back as well.
    expect(ok(walked, { type: 'undo' }).state.players[0]!.walked).toBeUndefined();
    let still = s;
    for (let i = 0; i < 3; i++) still = end(still).state;
    expect(far(still)).toBeGreaterThan(0);
    // One tile a turn does not keep it away either.
    let pacing = s;
    for (let i = 0; i < 3; i++) pacing = end(ok(pacing, { type: 'move', x: 4, y: i % 2 ? 4 : 5 }).state).state;
    expect(far(pacing)).toBeGreaterThan(0);
  });
  it('break through a crate that is in the way', () => {
    const s = room([['statue', 8, 4, 'breaker']]);
    s.crates = Array.from({ length: s.h }, (_, y) => ({ x: 7, y }));
    const r = end(ok(s, { type: 'move', x: 1, y: 4 }).state);
    expect(r.state.crates.some((c) => c.x === 7 && c.y === 4)).toBe(false);
    expect(of(r.events, 'strike')[0]!.broken).toBeDefined();
  });
});

it('quicksand drags you to its middle, where it hurts', () => {
  const s = room([['crawler', 11, 0]]);
  s.enemies[0]!.unaware = true;
  const mid = { x: 5, y: 5 };
  s.floor = Array.from({ length: 9 }, (_, i) => ({ x: 4 + (i % 3), y: 4 + Math.floor(i / 3), kind: 'sand' as const, left: null, mid }));
  const r = end(s);
  expect(of(r.events, 'sink')[0]).toMatchObject({ id: 'p0', to: mid });
  expect(r.state.players[0]).toMatchObject({ ...mid, hp: 18 });
});

it('no boss hits outside the tiles that show where it can hit this turn', () => {
  for (const kind of (Object.keys(ENEMY) as EnemyKind[]).filter((k) => ENEMY[k].boss)) {
    for (const health of [1, 0.45]) for (const facing of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }]) {
      for (let x = 0; x < 12; x++) for (const y of [1, 4, 6]) {
        if (x === 4 && y === 4) continue;
        let s = room([[kind, x, y]]);
        if (foe(s).facing) foe(s).facing = facing;
        foe(s).hp = Math.ceil(foe(s).maxHp * health);
        s.players[0]!.hp = s.players[0]!.maxHp = 200;
        for (let i = 0; i < 8 && s.status === 'fighting'; i++) {
          const boss = s.enemies.find((e) => e.kind === kind)!;
          const me = s.players[0]!;
          const alone = { ...s, enemies: [boss] };
          const now = strikesNow(alone, boss)[tileIndex(me.x, me.y)];
          const r = end(alone);
          const struck = r.events.some((e) => 'id' in e && e.id === boss.id && (('hit' in e && e.hit?.target === 'p0') || ('hits' in e && e.hits?.some((h) => h.target === 'p0'))));
          if (struck) expect([kind, health, facing, x, y, i, now, boss.trick]).toEqual([kind, health, facing, x, y, i, 1, boss.trick]);
          s = r.state;
        }
      }
    }
  }
});
