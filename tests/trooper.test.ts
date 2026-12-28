import { describe, expect, it } from 'vitest';
import { SCENES } from '../animations/scenes';
import { trooperSteps } from '../src/render/body';
import { DRESSES } from '../src/render/body/trooper';
import { barrelOf } from '../src/render/moves/act';
import { picked } from '../src/render/moves/catalog';
import { heldShape, jointsOf, rig, skeletonOf } from '../src/render/rig';
import { atOnce } from '../src/render/steps';
import { played } from './played';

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
  // Whichever of the three he wears, by the number beside his name.
  it.each(['trooper-aimed', 'trooper-hip', 'trooper-hunter', 'trooper-walk', 'stunned-people'].flatMap((id) => [0, 2, 4].map((number) => [id, number] as const)))('%s, number %i: no wrist is bent, and every shot leaves along the barrel', async (id, number) => {
    const scene = SCENES[id]!();
    for (const e of scene.state.enemies) e.number = number;
    let bent = 0;
    const off: number[] = [];
    await played(scene, picked(), {
      each: (units) => {
        const u = units.get('enemy:0')!;
        if (u.pose.held) for (const j of Object.values(jointsOf(u.pose.rig!, skeletonOf(u.model.geometry)!))) bent = Math.max(bent, j.bend);
      },
      bullet: (from, at, units) => off.push((barrelOf(units.get('enemy:0')!).angleTo(at.clone().sub(from)) * 180) / Math.PI),
    });
    expect(bent).toBeGreaterThan(0);
    expect(bent).toBeLessThan(45);
    for (const degrees of off) expect(degrees).toBeLessThan(6);
  });
});
