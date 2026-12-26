import { describe, expect, it } from 'vitest';
import { ENEMY, GUNS, MELEE } from '../src/engine/balance';
import { makeRoom } from '../src/engine/rooms';
import { LEVELS, scaleFor } from '../src/engine/scaling';
import { open, statsFor } from '../src/engine/upgrades';
import type { EnemyKind, Recruit } from '../src/engine/types';

const me: Recruit[] = [{ id: 'p0', name: 'A' }];
/** Later worlds, and some past the end of the list. */
const LATER = [2, 3, 4, 5, 6, 9];

describe('scaling', () => {
  it('leaves the first world as it is', () => {
    expect(scaleFor(1)).toEqual({ hp: 1, might: 0, ahead: 0, extra: 0 });
    expect(makeRoom(2, 'plain', 7, me, undefined, undefined, { level: 1 })).toEqual(makeRoom(2, 'plain', 7, me));
  });
  it('never gets easier from one world to the next', () => {
    for (const level of LATER) {
      const [before, now] = [scaleFor(level - 1), scaleFor(level)];
      for (const key of ['hp', 'might', 'ahead', 'extra'] as const) expect(now[key]).toBeGreaterThanOrEqual(before[key]);
      expect(now.hp + now.might).toBeGreaterThan(before.hp + before.might);
    }
  });
  it('refuses anything that is not a world', () => {
    for (const level of [0, -1, 1.5, NaN, Infinity]) expect(() => scaleFor(level)).toThrow();
  });
  it('makes the enemies in a room tougher', () => {
    const [first, third] = [1, 3].map((level) => makeRoom(1, 'plain', 7, me, undefined, ['crawler', 'brute'], { level }));
    for (const kind of ['crawler', 'brute']) {
      const [a, b] = [first!, third!].map((s) => s.enemies.find((e) => e.kind === kind)!);
      expect(b!.hp).toBe(Math.round(a!.hp * scaleFor(3).hp));
      expect([a!.might ?? 0, b!.might]).toEqual([0, scaleFor(3).might]);
    }
  });
  it('keeps the hits an enemy takes as they were for whoever upgrades their weapon in every world, and not for others', () => {
    const hits = (kind: EnemyKind, damage: number, level: number) => Math.ceil(Math.round(ENEMY[kind].hp * scaleFor(level).hp) / damage);
    for (const [kind, weapon, fresh] of [['crawler', 'sword', MELEE.sword.damage], ['trooper', 'sword', MELEE.sword.damage], ['brute', 'sword', MELEE.sword.damage], ['trooper', 'handgun', GUNS.handgun.damage]] as [EnemyKind, 'sword' | 'handgun', number][]) {
      for (let level = 2; level <= 4; level++) {
        expect(hits(kind, statsFor({ [weapon]: level - 1 }).damage[weapon], level)).toBe(hits(kind, fresh, 1));
      }
      expect(hits(kind, fresh, 4)).toBeGreaterThan(hits(kind, fresh, 1));
    }
  });
  it('opens one level of weapon damage for each world cleared', () => {
    expect([1, 2, 3].map((level) => open({ upgrades: { sword: 1 } }, level).includes('sword'))).toEqual([false, false, true]);
    expect(open({}, 1)).toContain('health');
    expect(open({}, 2)).toContain('sword');
    expect(open({ upgrades: { sword: 3 } }, LEVELS.length + 3)).not.toContain('sword');
  });
});
