import { describe, expect, it } from 'vitest';
import { trooperSteps } from '../src/render/body';
import { DRESSES } from '../src/render/body/trooper';
import { heldShape, rig, skeletonOf } from '../src/render/rig';
import { atOnce } from '../src/render/steps';

rig.on = true;
const ALL = (['marksman', 'hunter'] as const).flatMap((duty) => Array.from({ length: DRESSES }, (_, i) => [duty, i] as const));

describe("the troopers' model", () => {
  it.each(ALL)('%s %i is light enough for a phone, and whole', (duty, which) => {
    const g = atOnce(trooperSteps(duty, which));
    expect(g.index!.count / 3).toBeLessThan(18000);
    for (const a of Object.values(g.attributes)) expect(Array.from(a.array).every(Number.isFinite)).toBe(true);
    const bone = g.getAttribute('bone');
    for (let i = 0; i < bone.count; i++) expect(bone.getX(i) < 17 && bone.getY(i) < 17 && bone.getZ(i) >= 0 && bone.getZ(i) <= 1).toBe(true);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    expect(min.y).toBeGreaterThan(-0.01);
    expect(max.y).toBeLessThan(1.5);
  });
  it.each(ALL)('%s %i has both hands on a gun as long as it should be', (duty, which) => {
    const g = atOnce(trooperSteps(duty, which));
    const { arms } = skeletonOf(g)!;
    for (const side of ['R', 'L'] as const) expect(arms[side]!.to.toArray().every(Number.isFinite)).toBe(true);
    const gun = heldShape(g, 'R')!;
    gun.computeBoundingBox();
    expect(gun.boundingBox!.max.x).toBeGreaterThan(duty === 'marksman' ? 0.9 : 0.45);
  });
  it('is made once for each look', () => {
    expect(atOnce(trooperSteps('hunter', 1))).toBe(atOnce(trooperSteps('hunter', 1 + DRESSES)));
    expect(atOnce(trooperSteps('hunter', 1))).not.toBe(atOnce(trooperSteps('hunter', 2)));
  });
});
