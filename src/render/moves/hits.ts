/** What shots and blows stir up. */
import { Vector3 } from 'three';
import type { Vec } from '../../engine/types';
import type { Side } from '../rig';
import type { UnitView, View } from '../view';
import { facing, flash, tipOf } from './act';

/** Where a shot or a blow lands on somebody, or on a tile. */
export function bodyOf(target: UnitView | undefined, t: Vec, high = 0.62): Vector3 {
  return target ? new Vector3(target.body.position.x, target.body.position.y + target.height * high, target.body.position.z) : new Vector3(t.x + 0.5, 0.5, t.y + 0.5);
}

/** Fires what is in a hand: flash, smoke, an empty case and the bullet. Resolves when that arrives. */
export async function shoot(view: View, u: UnitView, side: Side, at: Vector3, { size = 1, long = 1, thick = 0.45, smoke = 0.6, brass = true, ms }: { size?: number; long?: number; thick?: number; smoke?: number; brass?: boolean; ms?: number } = {}): Promise<void> {
  const from = tipOf(u, side);
  const way = at.clone().sub(from).normalize();
  const { effects } = view;
  flash(view, () => tipOf(u, side), way, size);
  effects.puff(from.x + way.x * 0.12, from.y, from.z + way.z * 0.12, 0.26, smoke, 0.7 * size);
  effects.spray('spark', Math.round(6 * size), from.x, from.y, from.z, way.x * 4, way.y * 4 + 0.3, way.z * 4, 1.1, 0.2);
  if (brass) {
    const { x, z } = facing(u);
    const port = tipOf(u, side, 0.12);
    // Out to the right, and a little back.
    effects.spray('brass', 1, port.x, port.y, port.z, -z * 1.5 - x * 0.5, 2.1, x * 1.5 - z * 0.5, 0.35);
  }
  await view.bullet(from, at, { long, thick, ...(ms && { ms }) });
}
