/** What shots and blows stir up. */
import { AdditiveBlending, BoxGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import type { Vec } from '../../engine/types';
import type { Side } from '../rig';
import type { UnitView, View } from '../view';
import { facing, flash, tipOf } from './act';

/** Where a shot or a blow lands on somebody, or on a tile. */
export function bodyOf(target: UnitView | undefined, t: Vec, high = 0.62): Vector3 {
  return target ? new Vector3(target.body.position.x, target.body.position.y + target.height * high, target.body.position.z) : new Vector3(t.x + 0.5, 0.5, t.y + 0.5);
}

export interface Shot { size?: number; long?: number; thick?: number; smoke?: number; brass?: boolean; ms?: number; pellets?: number }
/** Fires what is in a hand: flash, smoke, an empty case and the bullet. Resolves when that arrives. */
export async function shoot(view: View, u: UnitView, side: Side, at: Vector3, { size = 1, long = 1, thick = 0.45, smoke = 0.6, brass = true, ms, pellets = 0 }: Shot = {}): Promise<void> {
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
  if (pellets) effects.spray('spark', pellets, from.x, from.y, from.z, way.x * 13, way.y * 13 + 0.5, way.z * 13, 2.6, 0.35);
  await view.bullet(from, at, { long, thick, ...(ms && { ms }) });
}

/** Who has no blood in them, and who has the wrong colour of it. */
const DRY = new Set(['drone', 'armour', 'knight', 'warden', 'ghost', 'twin', 'cinder', 'statue', 'headliner', 'speaker', 'caret']);
/** Nothing in them but dust. */
const DUSTY = new Set(['mummy']);
const GREEN = new Set(['crawler', 'spitter', 'queen', 'snapper', 'burrower', 'wasp', 'crab', 'beetle', 'scarabs', 'root', 'vine']);
/** What the dead leave under them: blood, whatever is in something with a shell, or oil. Nothing if there was nothing in them. */
export function runsOut(kind: string): readonly [number, number, number] | null {
  if (GREEN.has(kind)) return [0.04, 0.075, 0.006];
  if (kind === 'drone' || kind === 'speaker') return [0.006, 0.006, 0.007];
  return DRY.has(kind) || DUSTY.has(kind) ? null : [0.07, 0.004, 0.003];
}
/** What flies off somebody who is cut or struck, along `way`. Those in armour spark as well. */
export function gash(view: View, target: UnitView | undefined, at: Vector3, way: { x: number; y?: number; z: number }, much = 1): void {
  if (!target) return;
  const { effects } = view;
  const dry = DRY.has(target.kind);
  if (DUSTY.has(target.kind)) {
    effects.spray('dust', Math.round(30 * much), at.x, at.y, at.z, way.x * 1.6, 0.8, way.z * 1.6, 1, 0.9);
    effects.spray('chip', Math.round(5 * much), at.x, at.y, at.z, way.x * 2, 0.9, way.z * 2, 0.8, 0.6);
    return;
  }
  const [x, y, z] = [way.x * 2.2, (way.y ?? 0.2) * 2.2 + 0.7, way.z * 2.2];
  if (!dry) effects.spray(GREEN.has(target.kind) ? 'ichor' : 'gore', Math.round(34 * much), at.x, at.y, at.z, x, y, z, 1.1, 0.8);
  if (dry || target.kind === 'trooper' || target.kind === 'player') effects.spray('spark', Math.round((dry ? 14 : 7) * much), at.x, at.y, at.z, x * 1.3, y, z * 1.3, 1.4, 0.3);
  if (dry) effects.spray('chip', Math.round(6 * much), at.x, at.y, at.z, x, y, z, 0.9, 0.6);
}
/** From one to the other, one tile long. */
export function wayTo(u: UnitView, t: Vec): { x: number; z: number } {
  const [x, z] = [t.x + 0.5 - u.body.position.x, t.y + 0.5 - u.body.position.z];
  const far = Math.hypot(x, z) || 1;
  return { x: x / far, z: z / far };
}

const beams = new WeakMap<View, Mesh<BoxGeometry, MeshBasicMaterial>>();
/** A straight line of light from the end of a gun, there at once and then fading. Moves along with the gun. */
export async function beam(view: View, u: UnitView, at: Vector3, { ms = 220, thick = 0.035, tint = [2.6, 0.35, 0.3] as [number, number, number] } = {}): Promise<void> {
  let m = beams.get(view);
  if (!m) {
    m = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ blending: AdditiveBlending, transparent: true, depthWrite: false }));
    m.renderOrder = 9;
    view.stageProp(m);
    beams.set(view, m);
  }
  const ray = m;
  ray.visible = true;
  await view.tween(ms, (t) => {
    const a = tipOf(u, 'R');
    ray.position.lerpVectors(a, at, 0.5);
    ray.lookAt(at);
    const k = (1 - t) ** 1.5;
    ray.scale.set(thick * (0.4 + 0.6 * k), thick * (0.4 + 0.6 * k), a.distanceTo(at));
    ray.material.color.setRGB(tint[0] * k, tint[1] * k, tint[2] * k);
    ray.visible = t < 1;
  });
}
