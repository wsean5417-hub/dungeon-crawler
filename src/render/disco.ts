/** What the Headliner does to a room: tiles that shine when the beat drops, a record that comes back, and a microphone nobody wants. The same with the new animations and without. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import type { GameEvent, Vec } from '../engine/types';
import { micShape, recordShape } from './headliner';
import { PLACES } from './joints';
import { skeletonOf } from './rig';
import type { UnitView, View } from './view';

type Strike = Extract<GameEvent, { type: 'strike' }>;
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const by = (u: UnitView) => skeletonOf(u.model.geometry)?.by ?? 0.68;

/** Four walls of light round a tile and a lit floor, bright at the bottom. */
function shaft(): BufferGeometry {
  const [points, shades, faces]: [number[], number[], number[]] = [[], [], []];
  const quad = (corners: [number, number, number][], light: number[]) => {
    const n = points.length / 3;
    corners.forEach((c, i) => { points.push(...c); shades.push(light[i]!, light[i]!, light[i]!); });
    faces.push(n, n + 1, n + 2, n, n + 2, n + 3);
  };
  const h = 0.44;
  quad([[-h, 0.02, -h], [h, 0.02, -h], [h, 0.02, h], [-h, 0.02, h]], [0.55, 0.55, 0.55, 0.55]);
  for (const [a, b] of [[[-h, -h], [h, -h]], [[h, -h], [h, h]], [[h, h], [-h, h]], [[-h, h], [-h, -h]]] as const) quad([[a[0], 0.02, a[1]], [b[0], 0.02, b[1]], [b[0], 1, b[1]], [a[0], 1, a[1]]], [0.4, 0.4, 0, 0]);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(shades), 3));
  g.setIndex(faces);
  return g;
}
/** None of them red or purple, because those mean something. */
const LIGHTS = ['#28d8ff', '#ffd23a', '#d8fff4'].map((c) => new Color(c));
const floors = new WeakMap<View, InstancedMesh>();
/** Every tile that was red goes off like a stage light. */
export async function drops(view: View, tiles: Vec[]): Promise<void> {
  let m = floors.get(view);
  if (!m) {
    m = new InstancedMesh(shaft(), new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }), 160);
    m.frustumCulled = false;
    view.stageProp(m);
    floors.set(view, m);
  }
  const mesh = m;
  mesh.count = Math.min(160, tiles.length);
  const at = new Matrix4();
  const put = (high: number) => { tiles.slice(0, mesh.count).forEach((t, i) => mesh.setMatrixAt(i, at.makeScale(1, high, 1).setPosition(t.x + 0.5, 0, t.y + 0.5))); mesh.instanceMatrix.needsUpdate = true; };
  tiles.slice(0, mesh.count).forEach((t, i) => mesh.setColorAt(i, LIGHTS[(t.x + t.y * 2) % 3]!));
  mesh.instanceColor!.needsUpdate = true;
  mesh.visible = true;
  await view.tween(520, (t) => {
    const f = Math.floor(t * 7) / 7;
    put(0.2 + 0.45 * Math.min(1, f * 3) * (1 - f * 0.4));
    (mesh.material as MeshBasicMaterial).opacity = 0.5 * (1 - f) ** 1.2;
  });
  mesh.visible = false;
}

/** Where the record lies on his deck, in the room. */
export function deckOf(u: UnitView): Vector3 {
  u.body.updateMatrixWorld(true);
  const sk = skeletonOf(u.model.geometry);
  const { rig } = u.pose;
  return (sk && rig?.rigged.value ? rig.platter(sk) : PLACES.disc.clone().multiplyScalar(by(u))).applyMatrix4(u.model.matrixWorld);
}
const discs = new WeakMap<View, Mesh>();
/** Out, off whoever it hits, and back onto the deck. `land` is called when it hits, and `home` when it is back. */
export async function spins(view: View, u: UnitView, target: UnitView, land: () => Promise<unknown>, home: () => void): Promise<void> {
  const disc = discs.get(view) ?? discs.set(view, new Mesh(recordShape(), view.solid)).get(view)!;
  if (!disc.parent) { disc.castShadow = true; view.stageProp(disc); }
  const from = deckOf(u);
  const to = target.body.position.clone().setY(target.height * 0.62);
  const way = to.clone().sub(from).setY(0).normalize();
  to.addScaledVector(way, -0.25);
  const side = V(-way.z, 0, way.x);
  const ms = 90 + from.distanceTo(to) * 62;
  const fly = (a: Vector3, b: () => Vector3, bow: number, tilt: number, time: number) => view.tween(time, (k) => {
    disc.position.copy(a).lerp(b(), k).addScaledVector(side, Math.sin(k * Math.PI) * bow);
    disc.rotation.set(Math.sin(k * Math.PI) * tilt, k * 26, 0, 'XYZ');
    disc.visible = true;
  });
  await fly(from, () => to, 0.35, 0.3, ms);
  view.effects.spray('spark', 8, to.x, to.y, to.z, -way.x, 0.6, -way.z, 1.4, 0.3);
  const landing = land();
  await fly(to.clone(), () => deckOf(u), -0.5, -0.3, ms * 1.25);
  disc.visible = false;
  home();
  await landing;
}

/** Out of his hand and onto the roof, where it bounces and lies. Gone with the body. */
export async function losesMic(view: View, u: UnitView, { at: start, way }: { at: Vector3; way: Vector3 }, spot: { x: number; z: number }): Promise<void> {
  const mic = new Mesh(micShape(), view.solid);
  mic.castShadow = true;
  view.stageProp(mic);
  mic.visible = true;
  mic.quaternion.setFromUnitVectors(V(1, 0, 0), way);
  const [q, flat] = [mic.quaternion.clone(), mic.quaternion.clone().setFromUnitVectors(V(1, 0, 0), way.clone().setY(0).normalize())];
  await view.tween(620, (k) => {
    const e = k < 0.5 ? k * 2 : 1;
    mic.position.x = start.x + (spot.x - start.x) * k;
    mic.position.z = start.z + (spot.z - start.z) * k;
    mic.position.y = k < 0.5 ? start.y + (0.065 - start.y) * e * e : 0.065 + 0.22 * Math.abs(Math.sin((k - 0.5) * 2 * Math.PI)) * (1.5 - k);
    mic.quaternion.copy(q).slerp(flat, e);
  });
  mic.position.y = 0.065;
  view.effects.spray('spark', 6, spot.x, 0.08, spot.z, 0, 0.8, 0, 1.2, 0.3);
  u.body.updateMatrixWorld(true);
  u.body.attach(mic);
}

/** The beat without the new animations: he jumps, and the floor does the rest. */
export async function old(view: View, u: UnitView, e: Strike): Promise<void> {
  await view.hop(u, { x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 }, 0.45, 320);
  void view.shake(0.9);
  void drops(view, e.tiles);
  await view.wait(120);
}
