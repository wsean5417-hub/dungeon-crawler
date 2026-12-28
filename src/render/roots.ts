/** What Old Mother Root does to a floor: thorny loops that break out of it and slip back in, the seed she spits, and what she drops. The same with the new animations and without. */
import { type BufferGeometry, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import type { GameEvent, Vec } from '../engine/types';
import { helmetShape, loopShape, seedShape } from './mother';
import { skeletonOf } from './rig';
import type { UnitView, View } from './view';

type Strike = Extract<GameEvent, { type: 'strike' }>;
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const UP = V(0, 1, 0);
const MOST = 80;
const beds = new WeakMap<View, InstancedMesh>();

/** Up out of every one of these tiles and down again. `wait` is how many thousandths of a second later than the first each comes. */
export async function bursts(view: View, tiles: Vec[], wait: (t: Vec, i: number) => number = () => 0): Promise<void> {
  let m = beds.get(view);
  if (!m) {
    m = new InstancedMesh(loopShape(), view.solid, MOST);
    m.frustumCulled = false;
    m.castShadow = true;
    view.stageProp(m);
    beds.set(view, m);
  }
  const mesh = m;
  const all = tiles.slice(0, MOST).map((t, i) => ({ t, late: wait(t, i), up: false, turned: new Quaternion().setFromAxisAngle(UP, (t.x * 7 + t.y * 13) % 6) }));
  const long = 560;
  const whole = long + Math.max(0, ...all.map((o) => o.late));
  const [at, size, how] = [V(0, 0, 0), V(1, 1, 1), new Matrix4()];
  mesh.count = all.length;
  mesh.visible = true;
  await view.tween(whole, (k) => {
    all.forEach((o, i) => {
      const t = Math.min(1, Math.max(0, (k * whole - o.late) / long));
      if (t > 0 && !o.up) {
        o.up = true;
        view.effects.dust(o.t.x, o.t.y, 0.35);
        view.effects.spray('dirt', 5, o.t.x + 0.5, 0.1, o.t.y + 0.5, 0, 1.9, 0, 1.1, 0.5);
      }
      // Out in a jerk, and back at its leisure.
      const out = t < 0.18 ? t / 0.18 : t < 0.5 ? 1 : 1 - ((t - 0.5) / 0.5) ** 2;
      mesh.setMatrixAt(i, how.compose(at.set(o.t.x + 0.5, -0.62 * (1 - out), o.t.y + 0.5), o.turned, size));
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  mesh.visible = false;
}

/** Out of her mouth and into somebody. */
export const seedOf = (): { shape: BufferGeometry; tilt: number } => ({ shape: seedShape(), tilt: 0 });

/** What she kept for so long rolls off to `spot`. Gone with the body. */
export async function losesHelmet(view: View, u: UnitView, start: Vector3, spot: { x: number; z: number }): Promise<void> {
  const cap = new Mesh(helmetShape(), view.solid);
  cap.castShadow = true;
  view.stageProp(cap);
  cap.visible = true;
  const way = V(spot.x - start.x, 0, spot.z - start.z).normalize();
  const over = V(way.z, 0, -way.x);
  const r = 0.134;
  const from = u.body.quaternion.clone();
  await view.tween(900, (k) => {
    cap.position.set(start.x + (spot.x - start.x) * (1 - (1 - k) ** 1.6), 0, start.z + (spot.z - start.z) * (1 - (1 - k) ** 1.6));
    const falls = Math.min(1, k / 0.4);
    cap.position.y = k < 0.4 ? start.y + (r - start.y) * falls ** 2 : r + 0.12 * Math.abs(Math.sin(((k - 0.4) / 0.6) * Math.PI * 2)) * (1 - k);
    cap.quaternion.setFromAxisAngle(over, (1 - (1 - k) ** 2) * 1.9).multiply(from);
  });
  cap.position.y = r;
  u.body.updateMatrixWorld(true);
  u.body.attach(cap);
}
/** Where that is as long as she holds it. */
export function helmetOf(u: UnitView): Vector3 | null {
  const sk = skeletonOf(u.model.geometry);
  if (!sk || !u.pose.rig?.rigged.value) return null;
  u.body.updateMatrixWorld(true);
  return u.pose.rig.guest(sk).applyMatrix4(u.model.matrixWorld);
}

/** Up through the floor, without joints. */
export async function comesUp(view: View, u: UnitView, back = false): Promise<void> {
  await view.tween(back ? 600 : 320, (t) => (u.model.position.y = -1.7 * (back ? t * t : (1 - t) ** 2)));
}
/** What she and her vines do, without joints. */
export async function old(view: View, u: UnitView, e: Strike): Promise<void> {
  const { x, z } = u.body.position;
  await view.tween(180, (t) => (u.model.rotation.z = 0.12 * Math.sin(t * Math.PI)));
  u.model.rotation.z = 0;
  void view.shake(0.8);
  void bursts(view, e.tiles, e.trick === 'slam' ? (t) => (Math.hypot(t.x + 0.5 - x, t.y + 0.5 - z) - 1) * 55 : undefined);
  await view.wait(120);
}
