import { type BufferAttribute, BufferGeometry, MeshBasicMaterial, Vector3 } from 'three';
import { expect, it } from 'vitest';
import '../src/render/body';
import { rig } from '../src/render/rig';
import type { Kit } from '../src/ship/acts';
import { Mate } from '../src/ship/mate';
import { type PlaceId, placeOf } from '../src/ship/plan';

it('takes everything off before lying down, and puts it all on again before going anywhere else', () => {
  rig.on = true;
  for (const kit of [{ melee: 'axe', gun: 'shotgun', grenades: true }, { melee: 'sword', gun: 'handgun', grenades: true }, { melee: 'dagger', gun: 'handgun', grenades: false }] as Kit[]) for (const quick of [false, true]) {
    const m = new Mate(kit, new MeshBasicMaterial(), new BufferGeometry(), () => 0.5, false);
    const inside = m as unknown as { place: PlaceId; arrive(): void; waits: number; sat: number };
    inside.place = 'middle';
    inside.arrive();
    m.tick(0.05, []);
    /** How far from them each thing is. */
    const far = () => m.gear.meshes.filter((mesh) => mesh.visible).map((mesh) => {
      const at = mesh.geometry.getAttribute('position') as BufferAttribute;
      const p = new Vector3();
      let near = Infinity;
      for (let i = 0; i < at.count; i += 7) near = Math.min(near, p.fromBufferAttribute(at, i).applyMatrix4(mesh.matrix).setY(0).length());
      return near;
    });
    const all = far().length;
    const only = (to: PlaceId) => ({ has: (p: PlaceId) => p !== to }) as unknown as ReadonlySet<PlaceId>;
    void m.send('waiting', only('bunk'), quick);
    for (let i = 0; i < 1200 && inside.sat < 1; i++) {
      m.tick(0.05, []);
      if (inside.sat > 0) expect(Math.min(...far()), `${kit.melee} on the way down`).toBeGreaterThan(0.6);
    }
    expect([m.x, m.z, inside.sat, far().length]).toEqual([placeOf('bunk').x, placeOf('bunk').z, 1, all]);
    // Out of the middle of it as well.
    for (let i = 0; i < 100; i++) m.tick(0.05, []);
    void m.send('waiting', only('floor'), quick);
    // As he goes on from there. What he does once he has arrived may take one of them.
    for (let i = 0; i < 1200 && m.x < -5.5; i++) m.tick(0.05, []);
    expect([m.gear.belt, m.gear.where.R, m.gear.where.L]).toEqual(['on', 'slung', 'slung']);
    expect(Math.max(...far())).toBeLessThan(0.45);
    for (let i = 0; i < 1200 && m.walking; i++) m.tick(0.05, []);
    expect([m.walking, m.x]).toEqual([false, placeOf('floor').x]);
  }
});
