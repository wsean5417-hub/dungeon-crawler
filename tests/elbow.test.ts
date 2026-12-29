import { BufferGeometry, MeshBasicMaterial, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { type Rig, rig, skeletonOf } from '../src/render/rig';
import { type Act, MOVES } from '../src/ship/acts';
import { Mate } from '../src/ship/mate';
import type { PlaceId } from '../src/ship/plan';

// Once, the best place for an elbow changed sides from one moment to the next, and it jumped there at 27 tiles a second.
it.each([['spar', 'sword', 'handgun', 7.5], ['balance', 'dagger', 'handgun', 7.5], ['axe', 'axe', 'handgun', 7.5], ['any', 'axe', 'handgun', 7.5], ['any', 'dagger', 'shotgun', 7.5], ['shotgun', 'sword', 'shotgun', 7.5], ['long', 'sword', 'shotgun', 7.5], ['gun', 'sword', 'handgun', 7.5], ['blade', 'sword', 'handgun', 7.5], ['blade', 'axe', 'handgun', 7.5], ['blade', 'dagger', 'handgun', 7.5]] as const)('%s with %s and %s: no elbow jumps, not even while drawing', (name, melee, gun, most) => {
  rig.on = true;
  const mate = new Mate({ melee, gun, grenades: false }, new MeshBasicMaterial(), new BufferGeometry(), () => 0.5, false);
  const inside = mate as unknown as { place: PlaceId; arrive(): void; waits: number; play(a: Act): void; pose: { rig: Rig }; model: { geometry: BufferGeometry } };
  inside.place = 'spar';
  inside.arrive();
  inside.waits = 99;
  mate.tick(0.02, []);
  inside.play(MOVES[name]!);
  // Taking it out first, and putting it away again.
  const end = MOVES[name]!.beats.at(-1)![0] + 5;
  const { arms } = skeletonOf(inside.model.geometry)!;
  const last: Partial<Record<'R' | 'L', Vector3>> = {};
  let fastest = 0;
  for (let t = 0; t < end; t += 0.02) {
    mate.tick(0.02, []);
    const b = inside.pose.rig.bones.value;
    for (const [s, bone] of [['R', 3], ['L', 6]] as const) {
      const { x, y, z } = arms[s]!.elbow;
      const at = new Vector3(...([0, 4, 8].map((r) => b[bone * 12 + r]! * x + b[bone * 12 + r + 1]! * y + b[bone * 12 + r + 2]! * z + b[bone * 12 + r + 3]!) as [number, number, number]));
      if (last[s]) fastest = Math.max(fastest, at.distanceTo(last[s]) / 0.02);
      last[s] = at;
    }
  }
  expect(fastest).toBeLessThan(most);
});
