/** Over the ice in a puzzle room: the feet go their own way, the arms try to help, and it spins them round. */
import type { Vec } from '../../engine/types';
import type { Stance } from '../rig';
import type { UnitView, View } from '../view';
import { faceTo, FPS, letGo, strike, takeOver } from './act';

/** Arms going round like a windmill, and one foot or the other off the ice. `a` is how far round they are, and `k` how bad it is. */
function flail(a: number, k: number): Stance {
  const arm = (late: number): [number, number] => [Math.cos(a + late) * 0.3 * k, 1.12 + Math.sin(a + late) * 0.3 * k];
  const [[rx, ry], [lx, ly]] = [arm(0), arm(Math.PI * 0.8)];
  const sway = Math.sin(a * 0.5);
  return {
    hip: [0.03 * k, -0.1 * k, 0.05 * sway * k], side: 0.3 * sway * k, lean: 0.2 * Math.cos(a * 0.5) * k, tilt: -0.25 * sway * k, nod: 0.1 * k,
    R: { p: [rx + 0.1, ry, 0.36 + 0.26 * k], way: [0.35, 0.65, 0.65], edge: [1, 0, 0], free: true },
    L: { p: [lx + 0.1, ly, -0.36 - 0.26 * k], way: [0.35, 0.65, -0.65], edge: [1, 0, 0], free: true },
    elbowR: [-0.2, -1, 0.3], elbowL: [-0.2, -1, -0.3],
    footR: [0.1 * sway * k, Math.max(0, sway) * 0.16 * k, 0.14 * k], footL: [-0.1 * sway * k, Math.max(0, -sway) * 0.16 * k, -0.14 * k],
  };
}

export async function skid(view: View, u: UnitView, path: Vec[]): Promise<void> {
  const from = { x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 };
  const end = path.at(-1)!;
  const far = path.length;
  faceTo(u, end);
  const way = u.body.rotation.y;
  // Once round on a short one, twice on a long one, and not always the same way.
  const spin = (far > 4 ? 2 : 1) * Math.PI * 2 * ((from.x + from.y + end.x) % 2 ? 1 : -1);
  const ms = 280 + far * 115;
  takeOver(u);
  letGo(u);
  u.pose.held = true;
  let shown = -1;
  const pose = (time: number, k: number) => {
    const f = Math.floor((time / 1000) * FPS + 1e-3);
    if (f === shown) return;
    shown = f;
    strike(u, flail((f / FPS) * 15, k), true);
  };
  await view.tween(ms, (t) => {
    view.place(u, from.x + (end.x - from.x) * t, from.y + (end.y - from.y) * t);
    // Gets going a moment after the feet do.
    u.body.rotation.y = way + spin * t * t * (3 - 2 * t);
    pose(t * ms, Math.min(1, t * 4));
  });
  view.place(u, end.x, end.y);
  u.body.rotation.y = way;
  view.effects.spray('chip', 8, u.body.position.x, 0.06, u.body.position.z, Math.cos(way) * 0.8, 0.7, -Math.sin(way) * 0.8, 0.9, 0.5);
  // Stops dead, and only just stays up.
  await view.tween(300, (t) => pose(ms + t * 300, 0.8 * (1 - t)));
  letGo(u);
}
