import { BufferGeometry, MeshBasicMaterial, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { type Rig, rig, skeletonOf } from '../src/render/rig';
import { type Act, MOVES } from '../src/ship/acts';
import { Mate } from '../src/ship/mate';
import type { PlaceId } from '../src/ship/plan';

// Once, the best place for an elbow changed sides from one moment to the next, and it jumped there at 27 tiles a second.
it.each([['spar', 'sword', 'handgun', 7.5], ['balance', 'dagger', 'handgun', 7.5], ['axe', 'axe', 'handgun', 7.5], ['shotgun', 'sword', 'shotgun', 7.5], ['gun', 'sword', 'handgun', 7.5], ['blade', 'sword', 'handgun', 13]] as const)('%s: no elbow jumps', (name, melee, gun, most) => {
  rig.on = true;
  const mate = new Mate({ melee, gun, grenades: false }, new MeshBasicMaterial(), new BufferGeometry(), () => 0.5, false);
  const inside = mate as unknown as { place: PlaceId; arrive(): void; waits: number; play(a: Act): void; pose: { rig: Rig }; model: { geometry: BufferGeometry } };
  inside.place = 'spar';
  inside.arrive();
  inside.waits = 99;
  mate.tick(0.02, []);
  inside.play(MOVES[name]!);
  const end = MOVES[name]!.beats.at(-1)![0];
  const { arms } = skeletonOf(inside.model.geometry)!;
  const last: Partial<Record<'R' | 'L', Vector3>> = {};
  let fastest = 0;
  for (let t = 0; t < end; t += 0.02) {
    mate.tick(0.02, []);
    const b = inside.pose.rig.bones.value;
    for (const [s, bone] of [['R', 3], ['L', 6]] as const) {
      const { x, y, z } = arms[s]!.elbow;
      const at = new Vector3(...([0, 4, 8].map((r) => b[bone * 12 + r]! * x + b[bone * 12 + r + 1]! * y + b[bone * 12 + r + 2]! * z + b[bone * 12 + r + 3]!) as [number, number, number]));
      // Drawing and putting away are quick, and close to the shoulder.
      const drawn = name !== 'spar' || (t > 1.15 && t < 9.4);
      if (last[s] && drawn) fastest = Math.max(fastest, at.distanceTo(last[s]) / 0.02);
      last[s] = at;
    }
  }
  expect(fastest).toBeLessThan(most);
});
