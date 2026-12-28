import { solution } from '../src/engine/hint';
import { describe, expect, it } from 'vitest';
import { applyAction } from '../src/engine/fight';
import { STUCK, XP } from '../src/engine/balance';
import { buy, buyItem, cannotBuy, carry, checkProfile, CODE_ORDER, fromCode, itemPrice, ITEMS, kitOf, newProfile, type Profile, spent, toCode, upgradePrice, xpOf } from '../src/engine/profile';
import { PUZZLES, untilFree } from '../src/engine/puzzle';
import { actionFor } from './solver';
import { dice } from '../src/engine/random';
import { makeRoom, ROOMS } from '../src/engine/rooms';
import { enterRoom, isHarder, nextRoom, nextWorld, startCampaign, type Run, xpFor } from '../src/engine/run';
import { FITTINGS } from '../src/ui/shop';
import { UPGRADE_IDS, UPGRADES } from '../src/engine/upgrades';
import { WORLD_IDS } from '../src/engine/worlds';
import type { FightState, PuzzleKind } from '../src/engine/types';

const rich = (best = 9): Profile => ({ ...newProfile(), earned: 5000, best });

describe('buying', () => {
  it('takes the price off, and each one makes the next dearer', () => {
    let p = buy(rich(), 'health');
    expect(xpOf(p)).toBe(5000 - upgradePrice({}));
    p = buy(buy(p, 'health'), 'health');
    expect(p.upgrades.health).toBe(3);
    expect(spent(p)).toBe(upgradePrice({}) + upgradePrice({ health: 1 }) + upgradePrice({ health: 2 }));
    expect(cannotBuy(p, 'health')).toBe('All yours');
    expect(buy(p, 'health')).toBe(p);
  });
  it('refuses what cannot be paid for', () => {
    const poor = { ...newProfile(), earned: upgradePrice({}) - 1 };
    expect(cannotBuy(poor, 'health')).toBe('Not enough XP');
    expect(buy(poor, 'health')).toBe(poor);
    expect(buyItem(poor, 'axe')).toBe(poor);
    expect(xpOf(buy({ ...poor, earned: upgradePrice({}) }, 'health'))).toBe(0);
  });
  it('sells one level of weapon damage for each world beaten', () => {
    expect(cannotBuy(rich(0), 'sword')).toBe('Beat world 1');
    const once = buy(rich(1), 'sword');
    expect(once.upgrades.sword).toBe(1);
    expect(cannotBuy(once, 'sword')).toBe('Beat world 2');
  });
  it('sells a weapon once, takes it along, and lets it be changed for free', () => {
    let p = buyItem(rich(), 'axe');
    expect(p).toMatchObject({ owned: ['axe'], melee: 'axe' });
    expect(xpOf(p)).toBe(5000 - itemPrice('axe'));
    expect(buyItem(p, 'axe')).toBe(p);
    expect(carry(p, 'dagger')).toBe(p);
    p = carry(p, 'sword');
    expect(p.melee).toBe('sword');
    // Upgrades are for anything you own, carried or not.
    expect(cannotBuy(p, 'axe')).toBeNull();
    expect(cannotBuy(p, 'dagger')).toBe('Not for what you own');
    expect(cannotBuy(p, 'flash')).toBe('Not for what you own');
    expect(kitOf(carry(p, 'axe'))).toMatchObject({ melee: 'axe', gun: 'handgun', grenades: 0 });
    const bombs = buyItem(p, 'grenades');
    expect(kitOf(bombs).grenades).toBeGreaterThan(0);
    expect(kitOf(carry(bombs, 'grenades')).grenades).toBe(0);
  });
});

describe('the bench', () => {
  it('has every upgrade somewhere, and only what is for the thing that lies there', () => {
    const all = Object.values(FITTINGS).flatMap((lists) => lists.flatMap((l) => l.ids));
    expect([...new Set(all)].sort()).toEqual([...UPGRADE_IDS].sort());
    for (const [what, lists] of Object.entries(FITTINGS)) {
      for (const id of lists.flatMap((l) => l.ids)) {
        const { needs } = UPGRADES[id];
        if (needs) expect([needs].flat(), `${id} on the ${what}`).toContain(what);
      }
    }
  });
});

describe('recovery codes', () => {
  /** Anything a player could have. */
  const anybody = (seed: number): Profile => {
    const roll = dice(seed);
    let p: Profile = { ...rich(roll(6)), earned: 9000 + roll(4000) };
    for (const item of ITEMS) if (roll(2)) p = buyItem(p, item);
    if (roll(2)) p = carry(p, 'sword');
    for (let i = 0; i < 40; i++) p = buy(p, UPGRADE_IDS[roll(UPGRADE_IDS.length)]!);
    return p;
  };
  it('has a place for every upgrade, and two bits are enough for each', () => {
    expect([...CODE_ORDER].sort()).toEqual([...UPGRADE_IDS].sort());
    for (const id of UPGRADE_IDS) expect(UPGRADES[id].max).toBeLessThan(4);
  });
  it('bring back exactly what was there', () => {
    for (let seed = 1; seed < 200; seed++) {
      const p = anybody(seed);
      const code = toCode(p);
      expect(fromCode(code)).toEqual(p);
      expect(code.length).toBeLessThan(40);
    }
    expect(fromCode(toCode(newProfile()))).toEqual(newProfile());
  });
  it('forgive spaces, small letters and letters that look like digits', () => {
    const p = anybody(3);
    const sloppy = toCode(p).toLowerCase().replace(/-/g, ' ').replace(/0/g, 'o').replace(/1/g, 'l');
    expect(fromCode(` ${sloppy} `)).toEqual(p);
  });
  it('notice a wrong letter, and never fall over', () => {
    const code = toCode(anybody(5));
    let slipped = 0;
    for (let i = 0; i < code.length - 1; i++) {
      if (code[i] === '-') continue;
      const wrong = code.slice(0, i) + (code[i] === '7' ? '8' : '7') + code.slice(i + 1);
      if (fromCode(wrong)) slipped++;
    }
    expect(slipped).toBe(0);
    for (const bad of ['', 'hello', '💥', '0'.repeat(99), 'Z'.repeat(1e5), code.slice(0, 12), code + code]) expect(fromCode(bad)).toBeNull();
  });
  it('and saved profiles are refused when they make no sense', () => {
    const good = anybody(8);
    expect(checkProfile(JSON.parse(JSON.stringify(good)))).toEqual(good);
    for (const bad of [null, 3, [], {}, { ...good, earned: -1 }, { ...good, earned: 1.5 }, { ...good, best: 'x' }, { ...good, upgrades: { health: 9 } }, { ...good, upgrades: { nope: 1 } }, { ...good, upgrades: [] }, { ...good, owned: null }, { ...newProfile(), melee: 'axe' }, { ...newProfile(), gun: 'toString' }, { ...newProfile(), grenades: true }]) {
      expect(checkProfile(bad)).toBeNull();
    }
  });
});

describe('a campaign', () => {
  const me = [{ id: 'p', name: '' }];
  const out = (run: Run, won: boolean) => {
    const fight = enterRoom(run);
    fight.status = 'left';
    fight.enemies = [];
    if (fight.goal) fight.goal.status = won ? 'won' : 'failed';
    fight.players[0]!.leaving = fight.exits[0]!.id;
    return nextRoom(run, fight);
  };
  const clear = (run: Run, won = false) => {
    while (run.status === 'playing') run = out(run, won);
    return run;
  };
  it('pays for every room left, goals on top, and more in later worlds', () => {
    const first = clear(startCampaign(5, me));
    expect(first).toMatchObject({ status: 'cleared', earned: ROOMS * XP.room + XP.boss });
    expect(Array.from({ length: 5 }, (_, i) => clear(startCampaign(i, me), true).earned!).some((n) => n > first.earned!)).toBe(true);
    const second = nextWorld(first, me);
    expect(xpFor(second, { ...enterRoom(second), enemies: [] })).toBe(Math.round(XP.room * (1 + XP.more)));
    expect(second.earned).toBe(first.earned);
  });
  it('goes on to a world not seen yet, with new lives and full health', () => {
    const run = startCampaign(77, me);
    expect(nextWorld(run, me)).toBe(run);
    let now: Run = { ...clear(run), lives: 1 };
    const seen = ['station'];
    for (let level = 2; level <= WORLD_IDS.length; level++) {
      now = nextWorld(now, me);
      expect(now).toMatchObject({ level, lives: 3, room: 0, status: 'playing', players: [{ hp: 20 }] });
      expect(seen).not.toContain(now.world);
      expect(now.world).not.toBe(seen.at(-1));
      seen.push(now.world!);
      expect(enterRoom(now).enemies.length).toBeGreaterThan(0);
      now = clear(now);
    }
  });
  it('meets tougher enemies with many upgrades, but not for hints or weapons left at home', () => {
    const start = (upgrades: object) => startCampaign(4, [{ id: 'p', name: '', upgrades }]).threat;
    expect(start({})).toBe(1);
    expect(start({ hint: 2, axe: 3, shotgun: 3, grenade: 3 })).toBe(1);
    expect(start({ health: 3, armour: 3, move: 2, clip: 2, vault: 1, sword: 1 })).toBeGreaterThan(1.5);
  });
});

describe('puzzle hints', () => {
  const room = (kind: PuzzleKind, seed: number, hint = 2): FightState => makeRoom(3, kind, seed, [{ id: 'p', name: '', upgrades: { hint } }]);
  const ask = (s: FightState) => {
    const r = applyAction(s, 'p', { type: 'hint' });
    if (!r.ok) throw new Error(r.reason);
    return r;
  };
  it('lead to the answer in as few steps as the best player needs', () => {
    for (const kind of PUZZLES) for (let seed = 1; seed <= 4; seed++) {
      let s = room(kind, seed);
      let steps = 0;
      while (!s.puzzle!.solved && steps < 60) {
        s.players[0]!.hints = 1;
        const [told] = ask(s).events;
        if (told?.type !== 'hint') throw new Error('No hint');
        // Walking there is up to the player.
        s = { ...s, players: [{ ...s.players[0]!, ...told.stand }] };
        const r = applyAction(s, 'p', actionFor(s, told));
        if (!r.ok) throw new Error(r.reason);
        s = r.state;
        steps++;
      }
      expect(s.goal!.status).toBe('won');
    }
  });
  it('run out, and do nothing to the room', () => {
    const s = room('crates', 4, 1);
    const r = ask(s);
    expect(r.state.players[0]!.hints).toBe(0);
    expect({ ...r.state, players: [] }).toEqual({ ...s, players: [] });
    expect(applyAction(r.state, 'p', { type: 'hint' })).toMatchObject({ ok: false });
    expect(applyAction(room('crates', 4, 0), 'p', { type: 'hint' })).toMatchObject({ ok: false });
  });
  it('are free and without end once someone has tried for long enough, and then always lead out', () => {
    for (let seed = 1; seed <= 6; seed++) {
      let s = room('lamps', seed, 0);
      expect(applyAction(s, 'p', { type: 'hint' })).toMatchObject({ ok: false });
      const lamp = s.crates.find((c) => c.lamp !== undefined)!;
      Object.assign(s.players[0]!, solution(s, s.players[0]!)!.find(() => true)!.stand);
      const near = s.crates.find((c) => c.lamp !== undefined && Math.max(Math.abs(c.x - s.players[0]!.x), Math.abs(c.y - s.players[0]!.y)) === 1) ?? lamp;
      // Resets do not start the count again.
      for (let i = 0; i < STUCK.steps; i++) {
        const r = applyAction(s, 'p', { type: 'turn', x: near.x, y: near.y });
        if (!r.ok) throw new Error(r.reason);
        s = r.state;
        if (i === 4) s = (applyAction(s, 'p', { type: 'reset' }) as { state: FightState }).state;
        if (i === 4) Object.assign(s.players[0]!, r.state.players[0]!);
      }
      expect(untilFree(s.puzzle!)).toBe(0);
      for (let n = 0; !s.puzzle!.solved; n++) {
        expect(n).toBeLessThan(6);
        const [told] = ask(s).events;
        if (told?.type !== 'hint') throw new Error('No hint');
        s = { ...s, players: [{ ...s.players[0]!, ...told.stand }] };
        s = (applyAction(s, 'p', actionFor(s, told)) as { state: FightState }).state;
      }
    }
  });
  it('say so when there is no way left, and do not charge for it', () => {
    const s = room('crates', 4);
    const loose = s.crates.filter((c) => c.loose);
    // Into the corners, from where nothing can be pushed out.
    const corners = [{ x: 0, y: 0 }, { x: 0, y: s.h - 1 }, { x: s.w - 1, y: 0 }];
    s.crates = [...loose.map((c, i) => ({ ...c, ...corners[i]! }))];
    expect(applyAction(s, 'p', { type: 'hint' })).toMatchObject({ ok: false, reason: expect.stringContaining('Reset') });
    expect(s.players[0]!.hints).toBe(2);
  });
});

describe('bonus goals in a run', () => {
  it('are rare: behind the harder doors, and in at most one other room', () => {
    let goals = 0;
    for (let seed = 1; seed <= 60; seed++) {
      let run = startCampaign(seed, [{ id: 'p', name: '' }]);
      let plain = 0;
      while (run.status === 'playing') {
        const fight = enterRoom(run);
        if (isHarder(run.path[run.room]!)) expect(fight.goal).not.toBeNull();
        else if (fight.goal) plain++;
        run = nextRoom(run, { ...fight, status: 'left', players: [{ ...fight.players[0]!, leaving: fight.exits[seed % fight.exits.length]!.id }] });
      }
      expect(plain).toBeLessThan(2);
      goals += plain;
    }
    expect(goals).toBeGreaterThan(30);
  });
});
