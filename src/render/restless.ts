/** The dead of the desert tomb who do not stay down, what they hold on with, and the sand that takes the living. */
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { Vec } from '../engine/types';
import type { UnitView, View } from './view';

const soft = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const [LONG, ROUND] = [18, 30];

/** Strips of old linen, from a hand to whoever they have hold of, and round them. */
export class Bandage {
  readonly all = new Group();
  private readonly strips: Mesh<BufferGeometry, MeshStandardMaterial>[];
  private readonly wraps: Mesh<BufferGeometry, MeshStandardMaterial>;
  constructor() {
    const cloth = new MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.95, metalness: 0, side: DoubleSide });
    const strip = (parts: number, k: number) => {
      const g = new BufferGeometry();
      const n = (parts + 1) * 2;
      g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
      const tint = new Float32Array(n * 3);
      // Stained here and there, and darker along one edge.
      for (let i = 0; i < n; i++) {
        const dirt = 0.72 + 0.28 * Math.sin((i >> 1) * 1.7 + k) * Math.sin((i >> 1) * 0.6 + k * 2) - (i % 2) * 0.16;
        tint.set([0.47 * dirt, 0.35 * dirt, 0.2 * dirt], i * 3);
      }
      g.setAttribute('color', new BufferAttribute(tint, 3));
      const index: number[] = [];
      for (let i = 0; i < parts; i++) index.push(...[0, 1, 2, 2, 1, 3].map((v) => v + i * 2));
      g.setIndex(index);
      const m = new Mesh(g, cloth);
      m.frustumCulled = false;
      m.castShadow = true;
      return m;
    };
    this.strips = [strip(LONG, 0), strip(LONG, 3)];
    this.wraps = strip(ROUND, 5);
    this.all.add(...this.strips, this.wraps);
    this.all.visible = false;
  }
  /** `slack` is how far they hang down in the middle, and `holds`, from 0 to 1, how far round whoever is at `b` they are. */
  between(a: Vector3, b: Vector3, slack: number, holds: number, t: number): void {
    this.all.visible = true;
    const way = b.clone().sub(a);
    const side = new Vector3(-way.z, 0, way.x).normalize();
    this.strips.forEach(({ geometry: g }, n) => {
      const p = g.getAttribute('position');
      for (let i = 0; i <= LONG; i++) {
        const k = i / LONG;
        const wave = Math.sin(k * Math.PI);
        // They turn over on the way, each at its own places, and flutter less the tighter they are.
        const roll = 0.9 * Math.sin(k * (5 + n * 2) + t * 0.5 + n * 2) * (0.4 + slack * 3);
        const off = wave * (n ? 1 : -1) * (0.035 + slack * 0.35 * Math.sin(k * 8 - t * 0.8 + n));
        const [x, y, z] = [a.x + way.x * k + side.x * off, a.y + way.y * k - wave * slack * (1 + n * 0.5) + (n - 0.5) * 0.05, a.z + way.z * k + side.z * off];
        const half = 0.034 * (0.8 + 0.2 * Math.sin(k * 21 + n));
        for (const [j, s] of [-1, 1].entries()) p.setXYZ(i * 2 + j, x + side.x * Math.sin(roll) * half * s, y + Math.cos(roll) * half * s, z + side.z * Math.sin(roll) * half * s);
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    });
    this.wraps.visible = holds > 0;
    if (!holds) return;
    const { geometry: g } = this.wraps;
    const p = g.getAttribute('position');
    const from = Math.atan2(a.z - b.z, a.x - b.x);
    for (let i = 0; i <= ROUND; i++) {
      // Two and a half times round the chest and the arms, going down.
      const k = (i / ROUND) * holds;
      const r = 0.215 + 0.012 * Math.sin(i * 1.3) - 0.03 * k;
      const at = from + k * Math.PI * 5;
      for (const [j, s] of [-1, 1].entries()) p.setXYZ(i * 2 + j, b.x + Math.cos(at) * r, b.y + 0.05 - k * 0.3 + 0.02 * Math.sin(at + 1) + s * 0.034, b.z + Math.sin(at) * r);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
  }
}
const bandages = new WeakMap<View, Bandage>();
export function bandageOf(view: View): Bandage {
  let b = bandages.get(view);
  if (!b) {
    bandages.set(view, (b = new Bandage()));
    view.stageProp(b.all);
  }
  return b;
}
export const chestOf = (u: UnitView) => new Vector3(u.body.position.x, u.body.position.y + u.height * 0.66, u.body.position.z);

/** A mummy throws its bandages round somebody and hauls them in. `haul` slides them there. */
export async function lash(view: View, u: UnitView, target: UnitView, haul: () => Promise<unknown>): Promise<void> {
  const yaw = -Math.atan2(target.body.position.z - u.body.position.z, target.body.position.x - u.body.position.x);
  u.body.rotation.y = yaw;
  if (view.reducedMotion) return void (await haul());
  const strips = bandageOf(view);
  const { x, z } = u.body.position;
  const lean = (k: number) => u.body.position.set(x + Math.cos(yaw) * k, 0, z - Math.sin(yaw) * k);
  const from = () => new Vector3(u.body.position.x + Math.cos(yaw) * 0.3, 0.92, u.body.position.z - Math.sin(yaw) * 0.3);
  await view.tween(150, (t) => lean(-0.12 * soft(t)));
  await view.tween(190, (t) => {
    lean(-0.12 + 0.24 * soft(t));
    strips.between(from(), from().lerp(chestOf(target), t), 0.2 * (1 - t) + 0.03, 0, t * 6);
  });
  await view.tween(170, (t) => strips.between(from(), chestOf(target), 0.03, soft(t), 6));
  view.effects.spray('dust', 8, target.body.position.x, 0.9, target.body.position.z, 0, 0.5, 0, 0.8, 0.5);
  let hauling = true;
  const follow = view.tween(2000, () => { if (hauling) strips.between(from(), chestOf(target), 0.02, 1, 8); });
  void view.tween(220, (t) => lean(0.12 - 0.26 * soft(t)));
  await haul();
  hauling = false;
  void follow;
  await view.tween(180, (t) => {
    strips.between(from(), from().lerp(chestOf(target), 1 - soft(t)), 0.16 * t, 0, 10 + t * 4);
    lean(-0.14 * (1 - t));
  });
  strips.all.visible = false;
  u.body.position.set(x, 0, z);
}

/** Linen, chips of bone and a lot of dust. */
function burst(view: View, u: UnitView, much = 1): void {
  const { x, z } = u.body.position;
  view.effects.dust(x - 0.5, z - 0.5, 0.75 * much);
  view.effects.spray('chip', Math.round(12 * much), x, 0.6, z, 0, 1.1, 0, 1.2, 0.8);
  view.effects.spray('dust', Math.round(22 * much), x, 0.7, z, 0, 0.7, 0, 1.3, 0.9);
}
/** Whatever held it up is gone. What is left lies there, and `swap` changes one for the other behind the dust. */
export async function fallApart(view: View, u: UnitView, swap: () => void): Promise<void> {
  burst(view, u, 0.6);
  await view.tween(260, (t) => {
    // Straight down, knees first, and through what will be lying there.
    u.model.position.y = -u.height * 0.62 * t * t;
    u.model.rotation.z = -0.3 * t * t;
    u.model.rotation.y = 0.35 * t;
  });
  burst(view, u);
  void view.shake(0.25);
  u.model.rotation.set(0, 0, 0);
  u.model.position.y = 0;
  swap();
  await view.tween(260, (t) => {
    const k = 1 + 0.35 * Math.sin(t * Math.PI * 2) * (1 - t);
    u.body.scale.set(0.75 + 0.25 * soft(t * 1.6), k, 0.75 + 0.25 * soft(t * 1.6));
  });
  u.body.scale.setScalar(1);
}
/** From now on every piece of it rattles: next turn it is up. */
export async function stirs(view: View, u: UnitView): Promise<void> {
  u.pose.rattle = 1;
  const { x, z } = u.body.position;
  view.effects.spray('dust', 16, x, 0.15, z, 0, 0.8, 0, 0.9, 0.8);
  await view.wait(480);
}
/** All of it comes together again, from the feet up. */
export async function risesAgain(view: View, u: UnitView, swap: () => void): Promise<void> {
  u.pose.rattle = 1;
  await view.tween(320, (t) => {
    // The pieces are drawn in to the middle.
    const k = 1 - 0.45 * soft(t);
    u.body.scale.set(k, 1 + 0.5 * soft(t), k);
    u.body.rotation.y += 0.05 * t;
  });
  burst(view, u, 0.8);
  u.body.scale.setScalar(1);
  swap();
  await view.tween(520, (t) => {
    const k = soft(t);
    u.model.position.y = -u.height * 0.6 * (1 - k);
    u.model.rotation.z = -0.32 * (1 - k) + 0.1 * Math.sin(t * Math.PI);
    u.model.rotation.x = 0.07 * Math.sin(t * 34) * (1 - t);
  });
  u.model.rotation.set(0, 0, 0);
  u.model.position.y = 0;
}
/** Nothing left to get up for, or nothing left to get up: it is only dust now. */
export async function crumbles(view: View, u: UnitView): Promise<void> {
  burst(view, u, 0.8);
  u.pose.rattle = 0;
  await view.tween(520, (t) => {
    u.body.scale.set(1 + 0.18 * soft(t), Math.max(0.02, 1 - soft(t)), 1 + 0.18 * soft(t));
    u.model.position.y = -0.06 * t;
  });
}
/** The last of a swarm: a few stay behind on their backs. */
export async function scatters(view: View, u: UnitView): Promise<void> {
  const { x, z } = u.body.position;
  view.effects.spray('chip', 18, x, 0.12, z, 0, 0.9, 0, 1.5, 0.7);
  view.effects.spray('ichor', 16, x, 0.1, z, 0, 0.6, 0, 1.3, 0.6);
  u.pose.left.value = 0;
  await view.wait(200);
}

/** The sand turns, and whoever stands in it goes round with it and down, whether they want to or not. */
export async function dragged(view: View, u: UnitView, to: Vec): Promise<void> {
  const from = { x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 };
  const home = u.body.rotation.y;
  view.effects.swallow(from.x + 0.5, from.y + 0.5);
  let puffs = 0;
  await view.tween(view.reducedMotion ? 260 : 620, (t) => {
    const k = soft(t);
    // Not straight there: a little round, the way it turns.
    const bend = Math.sin(k * Math.PI) * 0.16;
    view.place(u, from.x + (to.x - from.x) * k - (to.y - from.y) * bend, from.y + (to.y - from.y) * k + (to.x - from.x) * bend);
    if (view.reducedMotion) return;
    // Up to the knees in it, and fighting it.
    u.body.position.y = -0.13 * Math.sin(t * Math.PI);
    u.model.rotation.x = 0.13 * Math.sin(t * Math.PI * 5) * (1 - t);
    u.model.rotation.z = 0.16 * Math.sin(t * Math.PI);
    u.body.rotation.y = home - 0.5 * Math.sin(k * Math.PI);
    if (t * 3 > puffs) {
      puffs++;
      view.effects.swallow(u.body.position.x, u.body.position.z);
    }
  });
  u.model.rotation.x = u.model.rotation.z = 0;
  u.body.rotation.y = home;
  view.place(u, to.x, to.y);
}
/** Stone feet: no spring in them, and the floor knows about every one. */
export async function tread(view: View, u: UnitView, path: Vec[]): Promise<void> {
  if (!path.length) return;
  let from = { x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 };
  for (const to of path) {
    const [a, yaw] = [u.body.rotation.y, -Math.atan2(to.y - from.y, to.x - from.x)];
    const by = Math.atan2(Math.sin(yaw - a), Math.cos(yaw - a));
    if (Math.abs(by) > 0.05) await view.tween(90 + 70 * Math.abs(by), (t) => (u.body.rotation.y = a + by * soft(t)));
    let step = 0;
    const { x, y } = from;
    await view.tween(430, (t) => {
      // Two steps a tile. Each one is slow to start, and is down all at once.
      const half = Math.min(1, Math.floor(t * 2));
      const k = (half + (t * 2 - half) ** 1.7) / 2;
      view.place(u, x + (to.x - x) * Math.min(1, k), y + (to.y - y) * Math.min(1, k));
      if (view.reducedMotion) return;
      u.model.rotation.x = Math.sin(t * Math.PI * 2) * 0.045;
      if (Math.floor(t * 2) > step && step < 2) {
        step++;
        view.effects.dust(u.body.position.x - 0.5, u.body.position.z - 0.5, 0.32);
        void view.shake(0.18);
      }
    });
    u.model.rotation.x = 0;
    view.place(u, to.x, to.y);
    from = to;
  }
}
/** A stone fist goes through whatever stands in its way. `land` breaks it. */
export async function through(view: View, u: UnitView, at: Vec, land: () => void): Promise<void> {
  const { x, z } = u.body.position;
  const [dx, dz] = [at.x + 0.5 - x, at.y + 0.5 - z];
  const far = Math.hypot(dx, dz) || 1;
  u.body.rotation.y = -Math.atan2(dz, dx);
  const lean = (k: number, tilt: number) => {
    u.body.position.set(x + (dx / far) * k, 0, z + (dz / far) * k);
    u.model.rotation.z = tilt;
  };
  await view.tween(260, (t) => lean(-0.16 * soft(t), 0.14 * soft(t)));
  await view.tween(110, (t) => lean(-0.16 + 0.52 * t * t, 0.14 - 0.34 * t * t));
  land();
  view.effects.dust(at.x, at.y, 1);
  view.effects.spray('chip', 26, at.x + 0.5, 0.4, at.y + 0.5, (dx / far) * 2, 1.2, (dz / far) * 2, 1.4, 0.9);
  view.effects.spray('dust', 26, at.x + 0.5, 0.4, at.y + 0.5, dx / far, 1, dz / far, 1.3, 1);
  await view.shake(0.9);
  await view.tween(240, (t) => lean(0.36 * (1 - soft(t)), -0.2 * (1 - soft(t))));
  u.body.position.set(x, 0, z);
  u.model.rotation.z = 0;
}
