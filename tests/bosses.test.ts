import { describe, expect, it } from 'vitest';
import { ahead, land } from '../src/engine/tricks';
import { threatened } from '../src/engine/ai';
import { ENEMY, GRID_W } from '../src/engine/balance';
import { BOSS } from '../src/engine/bosses';
import { applyAction } from '../src/engine/fight';
import { cratesOnly, distance, distanceField, ground, inCover, tileIndex } from '../src/engine/grid';
import { ricochet } from '../src/engine/ricochet';
import { makeTest } from '../src/engine/rooms';
import { area, rings } from '../src/engine/tricks';
import type { BossKind, FightState, Vec } from '../src/engine/types';
import { BOSSES, isPart, PARTS } from '../src/engine/worlds';
import { along, rollWay } from '../src/render/stunts';
import { crate, end, fire, foe, hp, of, ok, put, room, shove, shown, slash, stand } from './arena';
import { tally } from './steady';

const half = (kind: BossKind) => ({ hp: ENEMY[kind].hp / 2 - 1 });
/** Plays on with a player nothing can kill, who does nothing, until something happens. */
function until(s: FightState, test: (s: FightState) => boolean, most = 12): FightState {
  for (let i = 0; i < most && !test(s); i++) s = end(Object.assign(structuredClone(s), { players: s.players.map((p) => ({ ...p, hp: 20 })) })).state;
  expect(test(s)).toBe(true);
  return s;
}

describe('the Hive Queen', () => {
  const eggs = () => until(room([['queen', 9, 4]]), (s) => foe(s).trick === 'eggs');
  it('lays eggs that hatch into what lives in this world', () => {
    const s = eggs();
    expect(shown(s)).toHaveLength(2);
    const r = end(stand(s, 0, 0));
    expect(of(r.events, 'summon')[0]!.enemies.map((e) => e.kind)).toEqual(['crawler', 'crawler']);
    expect(new Set(r.state.enemies.map((e) => e.id)).size).toBe(r.state.enemies.length);
    const wood = until(room([['queen', 9, 4]], { world: 'jungle' }), (t) => t.enemies.length > 1);
    expect(foe(wood, 1).kind).toBe('beetle');
  });
  it('loses the egg somebody stands on', () => {
    const s = eggs();
    const { x, y } = foe(s).windup![0]!;
    expect(end(stand(s, x, y)).state.enemies).toHaveLength(2);
  });
  it('flies well away from anyone beside her before she lays, and swoops back from as far', () => {
    const s = end(stand(put(room([['queen', 9, 4]]), 0, { clock: 1 }), 8, 4)).state;
    expect(foe(s).trick).toBe('eggs');
    const far = Math.abs(foe(s).x - 8) + Math.abs(foe(s).y - 4);
    expect(far).toBeGreaterThanOrEqual(5);
    const back = end(s).state;
    expect(hp(back)).toBeLessThan(20);
    // Nobody near means no reason to go anywhere.
    const calm = end(stand(put(room([['queen', 9, 4]]), 0, { clock: 1 }), 0, 4)).state;
    expect(foe(calm)).toMatchObject({ trick: 'eggs', x: 9, y: 4 });
    expect(foe(calm).fled).toBeUndefined();
  });
  it('stings whoever stands beside her, angry or not', () => {
    for (const more of [{}, half('queen')]) {
      const s = end(stand(put(room([['queen', 9, 4]]), 0, { clock: 0, calls: 0, ...more }), 8, 4)).state;
      expect(hp(s)).toBe(20 - ENEMY.queen.damage);
      expect(foe(s).trick).toBe('hp' in more ? 'dive' : undefined);
    }
  });
  it('only has so many eggs', () => {
    let s = room([['queen', 9, 4]]);
    let hatched = 0;
    for (let i = 0; i < 40; i++) {
      s = { ...s, players: s.players.map((p) => ({ ...p, hp: 20 })), enemies: s.enemies.filter((e) => e.kind === 'queen') };
      const r = end(s);
      hatched += of(r.events, 'summon').flatMap((e) => e.enemies).length;
      s = r.state;
    }
    expect(hatched).toBe(BOSS.brood.solo);
  });
  const diving = (more = {}) => put(room([['queen', 8, 4]]), 0, { trick: 'dive', windup: [{ x: 4, y: 4 }, { x: 5, y: 4 }], ...more });
  it('is stuck for a turn when a dive misses, but no longer once she is angry', () => {
    expect(hp(end(diving()).state)).toBe(20 - BOSS.queen.dive);
    const missed = end(stand(diving(), 0, 0)).state;
    expect(foe(missed)).toMatchObject({ stunned: true, x: 4, y: 4 });
    const angry = end(stand(diving(half('queen')), 0, 0)).state;
    expect(foe(angry)).toMatchObject({ angry: true, stunned: false });
    expect(angry.floor.some((f) => f.kind === 'acid')).toBe(true);
  });
});

describe('a boss room', () => {
  it('starts with cover close by for everyone, and the boss in the open', () => {
    for (const { kind: boss } of BOSSES) for (let seed = 1; seed <= 25; seed++) {
      const players = Array.from({ length: 1 + (seed % 4) }, (_, i) => ({ id: `p${i}`, name: '' }));
      const s = makeTest('plain', [], seed, players, { boss });
      expect(makeTest('plain', [], seed, players, { boss })).toEqual(s);
      const crates = cratesOnly(s);
      const him = s.enemies[0]!;
      for (const p of s.players) {
        expect(inCover(crates, p, him)).toBe(false);
        const near = [...distanceField(p, ground(s))].some((n, i) => n <= p.stats.move && inCover(crates, him, { x: i % GRID_W, y: Math.floor(i / GRID_W) }));
        expect(near).toBe(true);
      }
    }
  });
});

describe('the Commander', () => {
  it('calls troops at once, and only so many', () => {
    const r = end(room([['commander', 10, 4]]));
    expect(of(r.events, 'order')[0]!.order).toBe('help');
    expect(r.state.enemies.map((e) => e.kind)).toEqual(['commander', 'crawler', 'trooper']);
    let s = r.state;
    for (let i = 0; i < 25; i++) s = end({ ...s, players: s.players.map((p) => ({ ...p, hp: 20 })), enemies: s.enemies.filter((e) => e.kind === 'commander') }).state;
    expect(s.called).toBe(1 + BOSS.troops.solo);
  });
  it('sends one of them an extra time', () => {
    const begun = end(room([['commander', 11, 0], ['armour', 11, 7]])).state;
    expect(of(end(put(begun, 0, { clock: 5, calls: 0 })).events, 'order')[0]!.order).toBe('advance');
    // Not straight after calling them: first he has to reload.
    const early = end(put(begun, 0, { clock: 2, calls: 0 })).events;
    expect(of(early, 'order')).toEqual([]);
    expect(of(early, 'stance').map((e) => e.now)).toContain('reload');
  });
  it('starts fires with his shells and breaks crates, but lights none under anybody', () => {
    let [fires, broken] = [0, 0];
    for (let round = 1; round <= 40; round++) {
      const s = { ...put(room([['commander', 11, 0], ['trooper', 7, 5]]), 0, { trick: 'barrage', windup: [] as Vec[], calls: 0, clock: 4 }), round };
      s.crates = [{ x: 4, y: 3, tall: true }, { x: 6, y: 4 }, { x: 0, y: 0 }];
      s.enemies[0]!.windup = area(s, { x: 5, y: 4 }, 2).filter((t) => distance(t, { x: 5, y: 4 }) < 4);
      const { events, state } = end(s);
      expect(end(s).events).toEqual(events);
      const e = of(events, 'strike')[0]!;
      const lit = e.floor.filter((f) => f.kind === 'fire');
      for (const f of lit) expect([...s.players, s.enemies[1]!].some((u) => u.x === f.x && u.y === f.y)).toBe(false);
      fires += lit.length;
      broken += Number(!!e.broken);
      // A tall one becomes a low one, a low one wreckage, and those further off stay whole.
      if (e.broken) expect(e.broken.crates.length + e.broken.wrecks.length).toBe(3);
      expect(state.crates).toContainEqual({ x: 0, y: 0 });
      expect(e.broken?.crates.some((c) => c.x === 4 && c.tall && e.broken!.wrecks.length === 0) ?? false).toBe(false);
    }
    expect(fires).toBeGreaterThan(80);
    expect(broken).toBeGreaterThan(8);
  });
  it('calls recruits, who are not as tough as the real thing', () => {
    const [, small, other] = end(room([['commander', 10, 4]])).state.enemies;
    expect([small!.maxHp, other!.maxHp]).toEqual([6, 10]);
    expect(small!.maxHp).toBeLessThan(ENEMY.crawler.hp);
  });
  it('changes places instead of standing in the open, except while he reloads', () => {
    const step = (clock: number) => {
      const s = put(room([['commander', 10, 4], ['armour', 11, 7]]), 0, { calls: 0, clock });
      return of(end(s).events, 'move').filter((e) => e.id === s.enemies[0]!.id).length;
    };
    expect([step(3), step(4), step(5), step(2)]).toEqual([1, 1, 1, 0]);
  });
  it('has the guns fire at where you stood', () => {
    const s = end(put(room([['commander', 10, 4], ['armour', 11, 7]]), 0, { calls: 0, clock: 3 })).state;
    expect(foe(s).trick).toBe('barrage');
    expect(shown(s)).toContain('4,4');
    expect(hp(end(s).state)).toBeLessThanOrEqual(20 - BOSS.commander.barrage);
  });
  it('draws his sabre once he is alone, or badly hurt', () => {
    const alone = put(room([['commander', 7, 4]]), 0, { calls: 0, clock: 5 });
    const s = end(alone).state;
    expect(foe(s).angry).toBe(true);
    expect(foe(s).trick).toBe('lunge');
    expect(foe(end(put(room([['commander', 7, 4], ['armour', 11, 7]]), 0, { ...half('commander'), clock: 5 })).state).angry).toBe(true);
  });
});

describe('the Warden', () => {
  it('cannot be hurt from the front, unless his shield is shoved aside', () => {
    const s = room([['warden', 5, 4]]);
    expect(foe(ok(s, slash()).state).hp).toBe(ENEMY.warden.hp);
    expect(foe(ok(stand(structuredClone(s), 6, 4), slash()).state).hp).toBe(ENEMY.warden.hp - 6);
    expect(foe(ok(ok(s, shove()).state, slash()).state).hp).toBe(ENEMY.warden.hp - 6);
  });
  it('turns only a quarter at a time, and stamps when somebody is behind him', () => {
    const s = end(room([['warden', 3, 4]])).state;
    expect(foe(s).facing).not.toEqual({ x: 1, y: 0 });
    expect(foe(s).trick).toBe('quake');
    expect(shown(s)).toContain('4,4');
  });
  it('is always square on to the room', () => {
    for (const [x, y] of [[6, 3], [2, 3], [5, 6], [8, 1], [9, 7], [1, 1]] as const) {
      let s = room([['warden', x, y]]);
      for (let i = 0; i < 8 && s.status === 'fighting'; i++) {
        const { facing: was, wary } = foe(s);
        s = end(stand(s, [4, 7, 2, 10][i % 4]!, [4, 6, 1, 3][i % 4]!)).state;
        const now = foe(s).facing!;
        expect(Math.abs(now.x) + Math.abs(now.y)).toBe(1);
        // Never all the way round at once, unless he charges, or has just been led round and turns again after walking.
        if (!wary && foe(s).trick !== 'lunge') expect(now).not.toEqual({ x: -was!.x || 0, y: -was!.y || 0 });
      }
    }
  });
  it('never just stands there', () => {
    for (const [x, y] of [[6, 3], [6, 5], [2, 3], [5, 6], [3, 2], [6, 6]] as const) {
      expect(hp(end(end(end(room([['warden', x, y]])).state).state).state)).toBeLessThan(20);
    }
  });
  it('opens himself up with a thrust at nobody', () => {
    const s = put(room([['warden', 5, 4]]), 0, { trick: 'thrust', windup: [{ x: 4, y: 4 }] });
    expect(foe(end(s).state).exposed).toBeUndefined();
    const missed = end(stand(s, 0, 0)).state;
    expect(foe(missed).exposed).toBe(true);
    expect(foe(ok(stand(missed, foe(missed).x - 2, foe(missed).y), fire()).state).hp).toBe(ENEMY.warden.hp - 4);
  });
  const throwing = (extra = {}) => until(put(room([['warden', 8, 4]], extra), 0, { ...half('warden'), clock: 5 }), (t) => foe(t).trick === 'shield');
  it('throws his shield in the second half, and has it back the same turn', () => {
    const s = throwing();
    const r = end(s);
    const thrown = of(r.events, 'strike').find((e) => e.trick === 'shield')!;
    expect(thrown.hits.map((h) => h.target)).toContain(s.players[0]!.id);
    expect(thrown.bounces!.length).toBeGreaterThan(0);
    expect(foe(r.state).armed).toBe(true);
    expect(foe(r.state).bounces).toBeUndefined();
  });
  it('can be hurt from the front while he aims, and only until he has thrown', () => {
    const s = throwing();
    const { x, y, hp: before } = foe(s);
    expect(foe(ok(stand(structuredClone(s), Math.max(0, x - 1), y), slash()).state).hp).toBeLessThan(before);
    expect(foe(end(stand(structuredClone(s), 0, 0)).state).exposed).toBeUndefined();
  });
  it('turns to whoever he throws at before he throws', () => {
    let thrown = 0;
    for (const [x, y] of [[8, 4], [2, 6], [4, 1], [6, 6], [1, 1]] as const) {
      let s = put(room([['warden', x, y]]), 0, { ...half('warden'), clock: 5 });
      s.players[0]!.hp = s.players[0]!.maxHp = 500;
      for (let i = 0; i < 12; i++) {
        s = end(stand(s, [4, 9, 6, 2][i % 4]!, [4, 1, 6, 5][i % 4]!)).state;
        if (foe(s).trick !== 'shield') continue;
        thrown++;
        expect(ahead(foe(s), foe(s).facing!, s.players[0]!)).toBe(true);
        // Nor does it leave over his shoulder.
        const { x: bx, y: by, facing: f, bounces } = foe(s);
        expect((bounces![0]!.x - bx) * f!.x + (bounces![0]!.y - by) * f!.y).toBeGreaterThan(0);
      }
    }
    expect(thrown).toBeGreaterThan(3);
  });
  it('misses whoever leaves the flight it showed', () => {
    const s = throwing();
    const free = Array.from({ length: s.w * s.h }, (_, i) => ({ x: i % s.w, y: Math.floor(i / s.w) })).find((t) => !shown(s).includes(`${t.x},${t.y}`) && rings(t, foe(s)) > 3)!;
    const r = end(stand(s, free.x, free.y));
    expect(of(r.events, 'strike').find((e) => e.trick === 'shield')!.hits).toEqual([]);
  });
  it('his shield is a projectile, so a moving target takes half from it', () => {
    const thrown = (from: number) => {
      const s = throwing();
      const p = s.players[0]!;
      p.stats = { ...p.stats, dodge: true };
      p.from = { x: p.x + from, y: p.y };
      const turn = { state: s, me: foe(s), events: [] };
      return land(turn, 8).find((h) => h.target === p.id)!.damage;
    };
    expect([thrown(0), thrown(4)]).toEqual([8, 4]);
  });
  it('bounces the shield round a crate that is in the way', () => {
    const s = room([['warden', 8, 4]]);
    s.crates = [3, 4, 5].map((y) => ({ x: 6, y, tall: true }));
    const flight = ricochet(s, foe(s), s.players[0]!)!;
    expect(flight.tiles).toContainEqual({ x: 4, y: 4 });
    expect(flight.tiles.some((t) => s.crates.some((c) => c.x === t.x && c.y === t.y))).toBe(false);
    expect(flight.tiles).not.toContainEqual({ x: 8, y: 4 });
  });
});

describe('the Twins', () => {
  const pair = () => put(room([['twin', 9, 4], ['twin', 9, 5]]), 0, { clock: 5 });
  it('one throws the other, a turn after pointing', () => {
    const s = end(pair()).state;
    expect(foe(s).trick).toBe('fastball');
    const r = end(s);
    expect(of(r.events, 'fling')[0]).toMatchObject({ id: 'enemy:0', target: 'enemy:1' });
    expect(hp(r.state)).toBeLessThanOrEqual(20 - BOSS.twin.fastball);
    expect(rings(foe(r.state, 1), { x: 4, y: 4 })).toBeLessThanOrEqual(1);
  });
  it('cannot throw what is not there', () => {
    const s = put(end(pair()).state, 1, { x: 0, y: 0 });
    expect(of(end(s).events, 'fling')).toEqual([]);
  });
  it('hit harder with both beside you', () => {
    const one = hp(end(put(room([['twin', 5, 4], ['twin', 11, 7]]), 0, {})).state);
    const two = hp(end(room([['twin', 5, 4], ['twin', 3, 4]])).state);
    expect(20 - two).toBeGreaterThan(2 * (20 - one));
  });
  it('runs at whoever is far away, but is too out of breath to punch', () => {
    const far = room([['twin', 10, 4], ['twin', 4, 0]]);
    foe(far, 1).stunned = true;
    const r = end(far);
    expect(distance(foe(r.state), { x: 10, y: 4 })).toBe(ENEMY.twin.move + BOSS.twin.run);
    // Right beside you after a run, and nothing happens yet.
    const near = room([['twin', 8, 4], ['twin', 11, 7]]);
    foe(near, 1).stunned = true;
    const s = end(near);
    expect(rings(foe(s.state), { x: 4, y: 4 })).toBe(1);
    expect(hp(s.state)).toBe(20);
    // Close by, it walks and punches.
    const close = room([['twin', 7, 4], ['twin', 11, 7]]);
    foe(close, 1).stunned = true;
    expect(hp(end(close).state)).toBe(20 - ENEMY.twin.damage);
  });
  it('whoever is left gets angry, and leaps', () => {
    const s = ok(put(room([['twin', 5, 4], ['twin', 9, 4]]), 0, { hp: 3 }), slash()).state;
    expect(foe(s, 1).angry).toBe(true);
    expect(until(s, (t) => foe(t, 1).trick === 'leap', 4)).toBeTruthy();
  });
});

describe('the Foreman', () => {
  it('throws barrels that go off by themselves a turn later', () => {
    const s = end(room([['foreman', 9, 4]])).state;
    expect(s.barrels).toHaveLength(2);
    expect(s.barrels.every((b) => b.fuse === 1 && rings(b, { x: 4, y: 4 }) === 1)).toBe(true);
    const stayed = end(s).state;
    expect(hp(stayed)).toBeLessThan(20);
    expect(stayed.barrels.some((b) => s.barrels.some((o) => o.id === b.id))).toBe(false);
  });
  it('takes whoever stands by his burning barrels with him', () => {
    const last = (at: number) => {
      const s = put(end(room([['foreman', 9, 4]])).state, 0, { x: 5, y: 4, hp: 1, windup: null });
      s.barrels = [{ id: 'b', x: at, y: 5, leaves: 'fire', fuse: 1 }];
      return s;
    };
    const near = stand(last(4), 4, 4);
    near.players[0]!.hp = 2;
    const down = ok(near, slash());
    expect(down.state).toMatchObject({ status: 'lost', enemies: [], barrels: [] });
    expect(down.events.map((e) => e.type)).not.toContain('cleared');
    const hurt = ok(stand(last(4), 4, 4), slash()).state;
    expect(hurt.status).toBe('exploring');
    expect(hp(hurt)).toBeLessThan(20);
    const clear = ok(stand(last(12), 4, 4), slash()).state;
    expect(clear).toMatchObject({ status: 'exploring', barrels: [] });
    expect(hp(clear)).toBe(20);
  });
  it('throws three in the second half', () => {
    expect(end(put(room([['foreman', 9, 4]]), 0, half('foreman'))).state.barrels).toHaveLength(3);
  });
  it('is hurt twice as much by a barrel, so set it off while he is beside it', () => {
    const s = end(room([['foreman', 9, 4]])).state;
    const barrel = { ...s.barrels[0]!, leaves: 'fire' as const };
    s.barrels = [barrel];
    put(s, 0, { x: barrel.x + 1, y: barrel.y, windup: null });
    delete foe(s).trick;
    const r = ok(stand(s, Math.max(0, barrel.x - 3), barrel.y), { type: 'attack', weapon: 'gun', target: barrel.id }).state;
    expect(foe(r).hp).toBeLessThanOrEqual(ENEMY.foreman.hp - 12);
    expect(hp(r)).toBe(20);
  });
});

describe('the Captain', () => {
  const aimed = (extra = {}) => put(room([['captain', 8, 4]], extra), 0, { trick: 'anchor', windup: [7, 6, 5, 4, 3, 2].map((x) => ({ x, y: 4 })), line: [7, 6, 5, 4, 3, 2].map((x) => ({ x, y: 4 })) });
  it('points his anchor a turn ahead, and hauls in whoever is still there', () => {
    const s = end(room([['captain', 9, 4]])).state;
    expect(foe(s).trick).toBe('anchor');
    expect(shown(s)).toContain('4,4');
    expect(hp(s)).toBe(20);
    const r = end(aimed());
    const e = of(r.events, 'strike')[0]!;
    expect(e).toMatchObject({ trick: 'anchor', hook: { target: 'p0', to: { x: 7, y: 4 } } });
    expect(r.state.players[0]).toMatchObject({ x: 7, y: 4, hp: 20 - BOSS.captain.anchor });
    // He has his hands full, so the axe comes a turn later.
    expect(of(r.events, 'attack')).toHaveLength(0);
    expect(hp(end(r.state).state)).toBeLessThan(hp(r.state));
  });
  it('catches a crate if there is one behind whoever stepped aside, and loses a turn tearing loose', () => {
    const line = [7, 6, 5, 4].map((x) => ({ x, y: 4 }));
    const s = stand(put(room([['captain', 8, 4]], { crates: [crate(3, 4)] }), 0, { trick: 'anchor', windup: line, line }), 5, 6);
    const r = end(s);
    expect(of(r.events, 'strike')[0]).toMatchObject({ trick: 'anchor', hits: [], stuck: { x: 3, y: 4 } });
    expect(foe(r.state)).toMatchObject({ stunned: true, stuck: { x: 3, y: 4 }, windup: null });
    const loose = end(r.state);
    expect(of(loose.events, 'strike').map((e) => e.trick)).toEqual(['yank']);
    expect(loose.state.crates).toEqual([]);
    expect(foe(loose.state)).toMatchObject({ x: 8, y: 4, stunned: false, windup: null });
    expect(foe(loose.state).stuck).toBeUndefined();
    expect(foe(end(loose.state).state).windup).not.toBeNull();
  });
  it('hits a wall or nothing at all without getting stuck', () => {
    const r = end(stand(aimed(), 5, 6));
    expect(of(r.events, 'strike')[0]!.hits).toEqual([]);
    expect(foe(r.state).stuck).toBeUndefined();
    expect(hp(r.state)).toBe(20);
  });
  it('the anchor sets off a barrel on its way', () => {
    const s = aimed();
    s.barrels = [{ id: 'b', x: 6, y: 4, leaves: 'fire' }];
    const r = end(s);
    expect(r.state.barrels).toEqual([]);
    expect(r.state.players[0]!.x).toBe(4);
  });
  it('his ship fires along a whole row, as far as the first crate, which breaks', () => {
    const s = put(room([['captain', 8, 1]], { crates: [crate(2, 4)] }), 0, { trick: 'broadside', rows: [4], windup: [11, 10, 9, 8, 7, 6, 5, 4, 3].map((x) => ({ x, y: 4 })) });
    const r = end(s);
    expect(of(r.events, 'strike')[0]!.hits[0]!.damage).toBe(BOSS.captain.guns);
    expect(r.state.crates).toEqual([]);
    const safe = end(stand(structuredClone(s), 1, 4));
    expect(of(safe.events, 'strike')[0]).toMatchObject({ hits: [], broken: { crates: [], wrecks: [{ x: 2, y: 4 }] } });
  });
  it('the ship never fires through him', () => {
    for (let y = 0; y < 8; y++) for (const more of [{}, half('captain')]) {
      let s = put(room([['captain', 8, y]]), 0, more);
      for (let i = 0; i < 6 && s.status === 'fighting'; i++) {
        s = end(s).state;
        s.players[0]!.hp = 20;
        const e = foe(s);
        if (e.trick !== 'broadside' || !e.rows!.includes(e.y)) continue;
        expect(e.windup!.filter((t) => t.y === e.y).every((t) => t.x > e.x)).toBe(true);
      }
    }
  });
  it('fires two rows at once, or one with the anchor, in the second half and not before', () => {
    const seen = (more: object) => {
      const rows = new Set<string>();
      let s = put(room([['captain', 9, 4]]), 0, more);
      for (let i = 0; i < 10; i++) {
        s = end(put(stand(s, 4, 4), 0, { x: 9, y: 4 })).state;
        s.players[0]!.hp = 20;
        if (foe(s).windup) rows.add(`${foe(s).trick} ${foe(s).rows?.length ?? 0}`);
      }
      return rows;
    };
    expect([...seen({})].every((t) => t === 'anchor 0' || t === 'broadside 1')).toBe(true);
    const late = seen(half('captain'));
    expect(late.has('salvo 1') && late.has('broadside 2')).toBe(true);
  });
  it('swings his axe at whoever is beside him, and then all the way round if he is in the way of his ship', () => {
    const s = end(room([['captain', 5, 4]])).state;
    expect(hp(s)).toBe(20 - ENEMY.captain.damage);
    const wide = end(s).state;
    expect(foe(wide).trick).toBe('cleave');
    expect(hp(wide)).toBe(hp(s));
    expect(hp(end(wide).state)).toBe(hp(s) - ENEMY.captain.damage);
    // On the other side of him, the guns can reach.
    expect(foe(end(end(room([['captain', 3, 4]])).state).state)).toMatchObject({ trick: 'broadside', rows: [4] });
  });
});

it('a boss is never out of reach where the game says you are safe', () => {
  for (const { kind } of BOSSES) {
    for (let x = 0; x < 12; x++) {
      const s = kind === 'twin' ? room([[kind, x, 2], [kind, 11, 7]]) : room([[kind, x, 2]]);
      const zone = threatened(s, foe(s));
      if (hp(end(s).state) < 20) expect([kind, x, zone[tileIndex(4, 4)]]).toEqual([kind, x, 1]);
    }
  }
});

it.each(BOSSES)('$name can be beaten by someone sensible, and beats someone who stands still', ({ kind }) => {
  const start = (seed: number) => makeTest('plain', [], seed, { id: 'p0', name: '' }, { boss: kind });
  expect(tally(start, 20).won).toBeGreaterThan(0.3);
  expect(tally(start, 20, { move: false }).won).toBeLessThan(0.7);
}, 60_000);

it('the beetle is drawn rolling over every red tile, bounces and all', () => {
  const tiles = [[7, 6], [6, 7], [5, 6], [4, 5], [5, 6]].map(([x, y]) => ({ x: x!, y: y! }));
  const way = rollWay({ x: 8, y: 5 }, tiles, { x: 4, y: 5 });
  expect(way).toEqual([{ x: 8, y: 5 }, ...tiles.slice(0, 4)]);
  way.forEach((t, i) => expect(Math.hypot(along(way, i / 4).x - t.x, along(way, i / 4).y - t.y)).toBeLessThan(1e-4));
  // It could not move at all.
  expect(along(rollWay({ x: 8, y: 5 }, tiles, { x: 8, y: 5 }), 0.5)).toMatchObject({ x: 8, y: 5 });
});

it('going to and fro round the Warden works once, not twice running', () => {
  // Beside him, then behind him, and so on.
  let s = put(room([['warden', 6, 4]], { at: [5, 4] }), 0, { facing: { x: -1, y: 0 } });
  let idle = 0;
  for (const [x, y] of [[6, 3], [5, 4], [6, 3], [5, 4]] as const) {
    const w = foe(s);
    s = put(s, 0, { x: 6, y: 4 });
    s.players[0] = { ...s.players[0]!, x, y, hp: 20 };
    expect(w.kind).toBe('warden');
    s = end(s).state;
    if (hp(s) === 20 && !foe(s).windup) idle++;
    else idle = 0;
    expect(idle).toBeLessThan(2);
  }
});

describe('the Headliner', () => {
  const lit = (s: FightState, t: Vec) => foe(s).windup?.some((o) => o.x === t.x && o.y === t.y) ?? false;
  it('lights up one half of the floor and then the other, starting with yours', () => {
    const a = end(room([['headliner', 10, 1]])).state;
    expect(foe(a).trick).toBe('beat');
    expect(lit(a, { x: 4, y: 4 })).toBe(true);
    const r = end(a);
    expect(hp(r.state)).toBe(hp(a) - BOSS.headliner.beat);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) if (rings({ x, y }, foe(a))) expect(lit(r.state, { x, y })).toBe(!lit(a, { x, y }));
    // Then he needs a moment.
    expect(foe(end(r.state).state).windup).toBe(null);
  });
  it('plays the same patterns in the same order', () => {
    let s = room([['headliner', 10, 1]]);
    const looks: string[] = [];
    for (let i = 0; i < 12; i++) {
      s = end(Object.assign(structuredClone(s), { players: s.players.map((p) => ({ ...p, hp: 20, x: 0, y: 0 })) })).state;
      const has = (x: number, y: number) => lit(s, { x, y });
      if (foe(s).windup && i % 3 === 0) looks.push(has(0, 1) === has(0, 0) ? 'columns' : has(1, 0) === has(0, 0) ? (has(1, 2) === has(0, 2) ? 'rows' : 'rings') : 'chequers');
    }
    expect(looks.slice(0, 3)).toEqual(['rows', 'chequers', 'columns']);
    expect(looks).toHaveLength(4);
  });
  it('always leaves somewhere dark within reach', () => {
    for (let seed = 1; seed <= 25; seed++) for (const more of [{}, half('headliner')]) {
      let s = makeTest('plain', [], seed, { id: 'p0', name: 'A' }, { boss: 'headliner' });
      Object.assign(foe(s), more);
      for (let i = 0; i < 8; i++) {
        const [me] = s.players;
        const steps = distanceField(me!, ground({ ...s, barrels: [] }), me!.stats.move);
        if (foe(s).windup) expect([...steps].some((n, t) => n <= me!.stats.move && !lit(s, { x: t % GRID_W, y: Math.floor(t / GRID_W) }))).toBe(true);
        s = end(Object.assign(structuredClone(s), { players: [{ ...me!, hp: 20 }] })).state;
      }
    }
  });
  it('is protected until the last speaker stack is gone', () => {
    const s = room([['headliner', 5, 4], ['speaker', 4, 3], ['speaker', 3, 4]]);
    expect(foe(ok(s, slash()).state).hp).toBe(ENEMY.headliner.hp - 3);
    let r = ok(put(put(s, 1, { hp: 1 }), 2, { hp: 1 }), slash(1));
    expect(foe(r.state).guarded).toBe(true);
    r = ok(r.state, slash(2));
    expect(of(r.events, 'stance')).toMatchObject([{ id: 'enemy:0', now: 'bare' }]);
    expect(foe(r.state).guarded).toBeUndefined();
    Object.assign(r.state.players[0]!, { ap: 2, struck: false });
    expect(foe(ok(r.state, slash()).state).hp).toBe(ENEMY.headliner.hp - 6);
  });
  it('takes his speakers down with him', () => {
    const r = ok(put(room([['headliner', 5, 4], ['speaker', 9, 3]]), 0, { hp: 1 }), slash());
    expect(r.state.status).toBe('exploring');
    expect(of(r.events, 'stance')).toMatchObject([{ id: 'enemy:1', now: 'crumble' }]);
  });
  it('slaps you away in his break, and throws records only at those far off', () => {
    const near = end(room([['headliner', 5, 4]]));
    expect(near.state.players[0]).toMatchObject({ x: 3, y: 4, hp: 20 - BOSS.headliner.slap });
    expect(hp(end(room([['headliner', 7, 4]])).state)).toBe(20);
    expect(hp(end(room([['headliner', 9, 4]])).state)).toBe(20 - BOSS.headliner.record);
  });
  it('takes no more breaks once he is badly hurt', () => {
    let s = put(room([['headliner', 10, 1]]), 0, half('headliner'));
    for (let i = 0; i < 7; i++) {
      s = end(Object.assign(structuredClone(s), { players: s.players.map((p) => ({ ...p, hp: 20 })) })).state;
      expect(foe(s).trick).toBe('beat');
      expect(foe(s).windup!.length).toBeGreaterThan(55);
    }
  });
});

describe('Old Mother Root', () => {
  const at = (s: FightState) => ({ x: foe(s).x, y: foe(s).y });
  const beds = (s: FightState) => foe(s).line!;
  /** With vines standing on these tiles. */
  const grown = (...tiles: [number, number][]) => room([['root', 9, 4], ...tiles.map(([x, y]) => ['vine', x, y] as ['vine', number, number])]);
  it('has vines come up a turn after the floor turned red, but not under somebody who stays there', () => {
    const s = end(room([['root', 9, 4]])).state;
    expect(foe(s).trick).toBe('sprout');
    expect(beds(s)).toHaveLength(BOSS.root.sprouts);
    // The first right under you.
    expect(beds(s)[0]).toEqual({ x: 4, y: 4 });
    const stays = end(s);
    expect(hp(stays.state)).toBeLessThanOrEqual(20 - BOSS.root.sprout);
    expect(of(stays.events, 'summon')[0]!.enemies.map((e) => e.kind)).toEqual(['vine']);
    const goes = end(stand(s, 0, 0));
    expect(of(goes.events, 'summon')[0]!.enemies).toHaveLength(2);
    expect(hp(goes.state)).toBe(20);
  });
  it('never moves, and cannot be shoved', () => {
    let s = room([['root', 5, 4]]);
    expect(applyAction(s, 'p0', shove()).ok).toBe(false);
    for (let i = 0; i < 8; i++) {
      s = end(Object.assign(structuredClone(s), { players: s.players.map((p) => ({ ...p, hp: 20 })) })).state;
      expect(at(s)).toEqual({ x: 5, y: 4 });
    }
  });
  it('spits a seed at whoever she can see on every other turn, and lashes whoever stays beside her', () => {
    const spat = (x: number, y: number) => 20 - hp(end(stand(put(room([['root', 9, 4]], { crates: [crate(6, 6)] }), 0, { clock: 1 }), x, y)).state);
    expect(spat(4, 4)).toBe(BOSS.root.seed);
    expect(spat(1, 4)).toBe(0);
    const s = end(room([['root', 5, 4]])).state;
    expect(foe(s).trick).toBe('lash');
    expect(foe(s).windup).toHaveLength(8);
    expect(hp(end(s).state)).toBe(20 - ENEMY.root.damage);
  });
  it('takes half damage until enough vines are cut, and every one of them hurts her too', () => {
    let s = put(put(put(grown([4, 3], [5, 3]), 1, { hp: 1 }), 2, { hp: 1 }), 0, { x: 5, y: 4 });
    const ache = Math.ceil(ENEMY.root.hp * BOSS.root.ache);
    expect(foe(ok(s, slash()).state).hp).toBe(ENEMY.root.hp - 3);
    let r = ok(s, slash(1));
    expect(foe(r.state)).toMatchObject({ guarded: true, hp: ENEMY.root.hp - ache });
    r = ok(put(r.state, 0, { windup: [{ x: 0, y: 0 }], trick: 'sprout' }), slash(2));
    expect(foe(r.state)).toMatchObject({ open: BOSS.root.open, windup: null, hp: ENEMY.root.hp - 2 * ache });
    expect(foe(r.state).guarded).toBeUndefined();
    s = r.state;
    Object.assign(s.players[0]!, { ap: 2, struck: false });
    expect(foe(ok(s, slash()).state).hp).toBe(ENEMY.root.hp - 2 * ache - 6);
    // Two more turns of yours, and then it is over.
    s = stand(s, 0, 0);
    const shut = Array.from({ length: BOSS.root.open }, () => { s = end(stand(s, 0, 0)).state; return !!foe(s).guarded; });
    expect(shut).toEqual([false, false, true]);
  });
  it('has vines that hit along a line or all round themselves, always red a turn ahead', () => {
    const s = end(put(grown([7, 4]), 0, { clock: 5, stunned: true })).state;
    expect(foe(s, 1)).toMatchObject({ trick: 'slam', windup: [6, 5, 4, 3].map((x) => ({ x, y: 4 })) });
    expect(hp(end(s).state)).toBeLessThanOrEqual(20 - ENEMY.vine.damage);
    const near = end(put(grown([5, 4]), 0, { stunned: true })).state;
    expect(foe(near, 1).trick).toBe('lash');
    expect(foe(near, 1).windup).toHaveLength(8);
  });
  it('has vines that go back into the ground when nobody is near, which does not count', () => {
    let s = put(stand(grown([8, 7]), 0, 0), 0, { clock: 0 });
    for (let i = 0; i <= BOSS.root.bored; i++) s = put(end(stand(s, 0, 0)).state, 0, { windup: null });
    expect(s.enemies.some((e) => e.x === 8 && e.y === 7 && e.kind === 'vine')).toBe(false);
    expect(foe(s)).toMatchObject({ guarded: true, hp: ENEMY.root.hp });
    expect(foe(s).cut).toBeUndefined();
  });
  it('never walls anybody in, and never has more vines than she may', () => {
    for (let seed = 1; seed <= 25; seed++) for (const more of [{}, half('root')]) {
      let s = makeTest('plain', [], seed, { id: 'p0', name: 'A' }, { boss: 'root', world: 'jungle' });
      const { x, y } = foe(s);
      expect(s.crates.some((c) => rings(c, { x, y }) < 2)).toBe(false);
      Object.assign(foe(s), more);
      for (let i = 0; i < 10; i++) {
        s = end(Object.assign(structuredClone(s), { players: [{ ...s.players[0]!, hp: 200 }] })).state;
        const vines = s.enemies.filter((e) => e.kind === 'vine');
        expect(vines.length).toBeLessThanOrEqual(BOSS.root.most + 1);
        const walls = cratesOnly(s);
        for (const e of s.enemies) walls[tileIndex(e.x, e.y)] = 1;
        const steps = distanceField(s.players[0]!, walls);
        for (let ty = 0; ty < s.h; ty++) for (let tx = 0; tx < s.w; tx++) if (!walls[tileIndex(tx, ty)]) expect(steps[tileIndex(tx, ty)]).toBeLessThan(200);
      }
    }
  });
  it('has more vines at a time once she is badly hurt, and takes them with her', () => {
    expect(beds(end(put(room([['root', 9, 4]]), 0, half('root'))).state)).toHaveLength(BOSS.root.sprouts + 1);
    const r = ok(put(put(grown([2, 2]), 0, { hp: 1, x: 5, y: 4 }), 1, {}), slash());
    expect(r.state.status).toBe('exploring');
    expect(of(r.events, 'stance')).toMatchObject([{ id: 'enemy:1', now: 'crumble' }]);
  });
});

it('what belongs to a boss is there from the start, for every player one more, and walls nobody in', () => {
  for (const [boss, part] of Object.entries(PARTS)) for (let seed = 1; seed <= 40; seed++) for (const n of [1, 4]) {
    const team = Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: 'A' }));
    const s = makeTest('plain', [], seed, team, { boss: boss as BossKind });
    const parts = s.enemies.filter((e) => isPart(e.kind));
    expect(parts.map((e) => e.kind)).toEqual(Array(part.count(n)).fill(part.kind));
    const walls = cratesOnly(s);
    for (const p of parts) walls[tileIndex(p.x, p.y)] = 1;
    const steps = distanceField(s.players[0]!, walls);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (!walls[tileIndex(x, y)]) expect(steps[tileIndex(x, y)]).toBeLessThan(200);
  }
});
