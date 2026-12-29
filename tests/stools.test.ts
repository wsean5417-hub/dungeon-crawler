import { BufferGeometry, type Matrix4, type Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { expect, test } from 'vitest';
import type { Gear } from '../src/render/gear';
import { rig } from '../src/render/rig';
import type { Kit } from '../src/ship/acts';
import { Mate } from '../src/ship/mate';
import { FURNITURE } from '../src/ship/plan';

/** How high a seat is, and how thick. */
const SEAT = { top: 0.56, thick: 0.07, r: 0.155 };
interface Inside { here: Matrix4; gear: Gear; path: unknown[]; x: number; z: number; chair: unknown }

const KITS: [Kit['melee'], Kit['gun']][] = [['sword', 'handgun'], ['axe', 'shotgun'], ['dagger', 'handgun'], ['sword', 'shotgun'], ['axe', 'handgun']];
test.each((['bench', 'bar'] as const).flatMap((from) => KITS.map((k) => [from, ...k] as const)))('nothing on them goes through a stool as they get up from the %s with %s and %s', (from, melee, gun) => {
  rig.on = true;
  const stools = Object.entries(FURNITURE).filter(([k]) => k.startsWith('stool')).map(([, [x, z]]) => ({ x, z }));
  const mate = new Mate({ melee, gun, grenades: true }, new MeshBasicMaterial(), new BufferGeometry(), () => 0.5, false);
  const { gear } = mate as unknown as Inside;
  if (from === 'bench') void mate.send('bench', new Set());
  else Object.assign(mate, { place: from });
  mate.arrive();
  const seat = stools.find((s) => s.x === (from === 'bench' ? 0 : -5.4));
  for (let i = 0; i < 30; i++) mate.tick(1 / 60, []);
  void mate.send('armoury', new Set(), true);
  const v = new Vector3();
  const worst = { deep: 0, what: '' };
  for (let i = 0; i < 360; i++) {
    mate.tick(1 / 60, []);
    const { here, x, z, chair } = mate as unknown as Inside;
    if (i % 2) continue;
    for (const [name, m] of [['holder R', gear.holders.R], ['holder L', gear.holders.L], ['item R', gear.items.R], ['item L', gear.items.L]] as [string, Mesh][]) {
      if (!m.visible) continue;
      const p = m.geometry.getAttribute('position');
      const floor = here.elements[13]!;
      for (let k = 0; k < p.count; k += 3) {
        v.fromBufferAttribute(p, k).applyMatrix4(m.matrix).applyMatrix4(here);
        const low = v.y - floor;
        if (low > SEAT.top || low < SEAT.top - SEAT.thick) continue;
        for (const s of stools) {
          // Straps give way to the one they sit on.
          if (chair && s === seat) continue;
          const deep = Math.min(SEAT.r - Math.hypot(v.x - s.x, v.z - s.z), SEAT.top - low);
          if (deep > worst.deep) Object.assign(worst, { deep, what: `${name} ${deep.toFixed(3)} at ${(i / 60).toFixed(2)} s, stool ${s.x}, body ${x.toFixed(2)} ${z.toFixed(2)}` });
        }
      }
    }
  }
  expect(worst.deep, worst.what).toBeLessThan(0.012);
});
