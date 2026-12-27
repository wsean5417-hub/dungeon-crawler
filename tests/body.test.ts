import { describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import { paintOf, playerModel, playerWeapon } from '../src/render/body';
import { forge, unitParts } from '../src/render/real';
import { heldShape, rig, skeletonOf } from '../src/render/rig';

rig.on = true;
const PAIRS = (['sword', 'dagger', 'axe'] as const).flatMap((m) => (['handgun', 'shotgun'] as const).map((g) => [m, g] as const));
const boxOf = (g: BufferGeometry) => {
  g.computeBoundingBox();
  return g.boundingBox!;
};

describe("the player's model", () => {
  it.each(PAIRS)('with %s and %s has the joints and the reach of the old one', (melee, gun) => {
    const now = playerModel(melee, gun);
    const old = forge(unitParts('player', melee, gun));
    const [a, b] = [skeletonOf(now)!, skeletonOf(old)!];
    delete a.arms.L!.knuckles;
    expect(a).toEqual(b);
    for (const side of ['R', 'L'] as const) {
      const [x, y] = [boxOf(heldShape(now, side)!), boxOf(heldShape(old, side)!)];
      expect(x.max.x).toBeCloseTo(y.max.x, 1);
      expect(x.min.x).toBeCloseTo(y.min.x, 1);
    }
  });
  it.each(PAIRS)('with %s and %s is light enough for a phone, and whole', (melee, gun) => {
    const g = playerModel(melee, gun);
    expect(g.index!.count / 3).toBeLessThan(17000);
    for (const a of Object.values(g.attributes)) expect(Array.from(a.array).every(Number.isFinite)).toBe(true);
    const bone = g.getAttribute('bone');
    for (let i = 0; i < bone.count; i++) expect(bone.getX(i) < 17 && bone.getY(i) < 17 && bone.getZ(i) >= 0 && bone.getZ(i) <= 1).toBe(true);
  });
  it('has more points close by', () => {
    expect(playerModel('sword', 'handgun', 'close').index!.count).toBeGreaterThan(playerModel('sword', 'handgun').index!.count * 2);
    expect(playerWeapon('grenade').index!.count / 3).toBeLessThan(1500);
  });
  it('is not repainted in its own colour', () => {
    expect(paintOf('#8c4524').toArray().map((x) => +x.toFixed(3))).toEqual([1, 1, 1]);
  });
});
