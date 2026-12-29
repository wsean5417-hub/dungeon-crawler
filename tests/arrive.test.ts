import { BufferGeometry, MeshBasicMaterial, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { type Rig, rig, skeletonOf } from '../src/render/rig';
import { Mate } from '../src/ship/mate';
import type { Errand } from '../src/ship/plan';

const DT = 1 / 60;
interface Inside { x: number; z: number; yaw: number; model: { geometry: BufferGeometry }; pose: { rig: Rig }; path: unknown[] }
const somebody = () => {
  rig.on = true;
  const mate = new Mate({ melee: 'axe', gun: 'shotgun', grenades: false }, new MeshBasicMaterial(), new BufferGeometry(), () => 0.5, false);
  return { mate, inside: mate as unknown as Inside };
};

test.each(['armoury', 'bench', 'friends', 'settings', 'stats'] as Errand[])('no leg stays behind after going straight to the %s in the middle of a walk', (errand) => {
  const { mate, inside } = somebody();
  void mate.send('door', new Set(), true);
  for (let i = 0; i < 70; i++) mate.tick(DT, []);
  void mate.send(errand, new Set(), true);
  mate.tick(DT, []);
  mate.arrive();
  for (let i = 0; i < 30; i++) mate.tick(DT, []);
  void mate.send('waiting', new Set());
  const legs = skeletonOf(inside.model.geometry as never)!.legs;
  for (let i = 0; i < 180; i++) {
    mate.tick(DT, []);
    for (const [s, bone] of [['R', 11], ['L', 14]] as const) {
      const at = new Vector3().copy(legs[s].ankle).applyMatrix4(inside.pose.rig.bone(bone));
      expect(Math.hypot(at.x, at.z), `${s} at ${i}`).toBeLessThan(0.75);
    }
  }
});

test('whoever goes straight to the armoury stands there with everything held out from the first moment', () => {
  const { mate, inside } = somebody();
  for (let i = 0; i < 60; i++) mate.tick(DT, []);
  void mate.send('armoury', new Set(), true);
  for (let i = 0; i < 6; i++) mate.tick(DT, []);
  mate.arrive();
  const arms = skeletonOf(inside.model.geometry as never)!.arms;
  const elbows = () => ([['R', 3], ['L', 6]] as const).map(([s, bone]) => new Vector3().copy(arms[s]!.elbow).applyMatrix4(inside.pose.rig.bone(bone)));
  mate.tick(DT, []);
  const first = elbows();
  for (let i = 0; i < 60; i++) mate.tick(DT, []);
  for (const [i, e] of elbows().entries()) expect(e.distanceTo(first[i]!)).toBeLessThan(0.05);
});

test('from the bench to the armoury they turn by their left, and not all the way round', () => {
  const { mate, inside } = somebody();
  void mate.send('bench', new Set());
  mate.arrive();
  for (let i = 0; i < 30; i++) mate.tick(DT, []);
  void mate.send('armoury', new Set(), true);
  let [was, all, least] = [inside.yaw, 0, 0];
  for (let i = 0; i < 480 && inside.path.length; i++) {
    mate.tick(DT, []);
    all += Math.atan2(Math.sin(inside.yaw - was), Math.cos(inside.yaw - was));
    was = inside.yaw;
    least = Math.min(least, all);
  }
  expect(inside.path.length).toBe(0);
  expect(all).toBeCloseTo(Math.PI, 1);
  expect(least).toBeGreaterThan(-0.05);
});
