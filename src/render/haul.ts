/** What the Captain sends through a room: his anchor on its chain, and what his ship fires. The same with the new animations and without. */
import { type BufferGeometry, InstancedMesh, Mesh, Quaternion, Vector3 } from 'three';
import type { GameEvent, Hit, Vec } from '../engine/types';
import { ANCHOR, anchorShape, BOOM, LINK, linkAt, linkShape, shotShape, WINCH } from './captain';
import { skeletonOf } from './rig';
import type { UnitView, View } from './view';

type Strike = Extract<GameEvent, { type: 'strike' }>;
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const UP = V(0, 1, 0);
const MOST = 120;
/** How large he is. */
const by = (u: UnitView) => skeletonOf(u.model.geometry)?.by ?? 1.5;
const R = 0.024;

/** The wheel at the end of his boom, wherever that is now. */
export function boomOf(u: UnitView): Vector3 {
  u.body.updateMatrixWorld(true);
  const { rig } = u.pose;
  const at = rig?.rigged.value ? BOOM.clone().applyMatrix4(rig.holds.R) : BOOM.clone().add(WINCH);
  return at.multiplyScalar(by(u)).applyMatrix4(u.model.matrixWorld);
}

class Tether {
  readonly links: InstancedMesh;
  readonly anchor: Mesh<BufferGeometry>;
  /** Where the chain goes after the boom, and the end of it. */
  private line: Vector3[] = [];
  owner: UnitView | null = null;
  constructor(view: View) {
    this.links = new InstancedMesh(linkShape(), view.solid, MOST);
    this.anchor = new Mesh(anchorShape(), view.solid);
    this.links.frustumCulled = false;
    for (const m of [this.links, this.anchor]) { m.castShadow = true; view.stageProp(m); }
  }
  show(u: UnitView, line: Vector3[], way: Quaternion): void {
    this.owner = u;
    this.line = line;
    const size = by(u);
    this.anchor.scale.setScalar(ANCHOR * size);
    this.anchor.position.copy(line.at(-1)!);
    this.anchor.quaternion.copy(way);
    this.links.visible = this.anchor.visible = true;
    this.follow();
  }
  /** Links from wherever the boom is now, sagging a little on the way to the first corner. */
  follow(): void {
    const u = this.owner;
    if (!u || !this.line.length) return;
    const size = R * by(u);
    const from = boomOf(u);
    const first = this.line[0]!;
    const sag = Math.min(0.3, from.distanceTo(first) * 0.05);
    const points = [from, ...[0.25, 0.5, 0.75].map((k) => from.clone().lerp(first, k).add(V(0, -sag * 4 * k * (1 - k), 0))), ...this.line];
    let [i, last, left] = [0, from.clone(), LINK * size];
    for (let n = 1; n < points.length && i < MOST; n++) {
      const [a, b] = [points[n - 1]!.clone(), points[n]!];
      let far = a.distanceTo(b);
      while (far >= left && i < MOST) {
        a.lerp(b, left / far);
        if (a.distanceTo(last) > 1e-4) this.links.setMatrixAt(i, linkAt(last, a, i++, size));
        last = a.clone();
        far = a.distanceTo(b);
        left = LINK * size;
      }
      left -= far;
    }
    this.links.count = i;
    this.links.instanceMatrix.needsUpdate = true;
  }
  hide(): void {
    this.owner = null;
    this.links.visible = this.anchor.visible = false;
  }
}
const tethers = new WeakMap<View, Tether>();
const tetherOf = (view: View) => tethers.get(view) ?? tethers.set(view, new Tether(view)).get(view)!;
/** Called for every frame, as he may move with his chain out. */
export const followChain = (view: View): void => tethers.get(view)?.follow();
export const loseChain = (view: View): void => tethers.get(view)?.hide();

/** Hanging as it does on his arm. */
const hanging = (u: UnitView) => new Quaternion().setFromAxisAngle(UP, u.body.rotation.y + 1.2);
/** Crown first, along this way. */
const flying = (way: Vector3) => new Quaternion().setFromUnitVectors(UP, way.clone().negate().normalize());

/** Once round the crate, and the anchor hangs on the side he sees. `much` is how far round it has got. */
function round(u: UnitView, crate: Vec, much = 1): { line: Vector3[]; way: Quaternion } {
  const [cx, cz] = [crate.x + 0.5, crate.y + 0.5];
  const d = V(cx - u.body.position.x, 0, cz - u.body.position.z).normalize();
  // From the corner nearest to him.
  const [r, y] = [0.47, 0.42];
  const start = Math.atan2(-d.z, -d.x);
  const corners = [0, 1, 2, 3].map((i) => (Math.round((start - Math.PI / 4) / (Math.PI / 2)) + i + 0.5) * (Math.PI / 2)).map((a) => V(cx + Math.cos(a) * r * Math.SQRT2, y, cz + Math.sin(a) * r * Math.SQRT2));
  const full = [...corners, corners[0]!.clone(), corners[0]!.clone().lerp(corners[1]!, 0.45)].map((p, i) => p.setY(y - i * 0.012));
  const lengths = full.slice(1).map((p, i) => p.distanceTo(full[i]!));
  let left = lengths.reduce((a, b) => a + b, 0) * much;
  const line = [full[0]!];
  for (const [i, l] of lengths.entries()) {
    if (left <= 0) break;
    line.push(full[i]!.clone().lerp(full[i + 1]!, Math.min(1, left / l)));
    left -= l;
  }
  const end = line.at(-1)!;
  const out = V(end.x - cx, 0, end.z - cz);
  const side = Math.abs(out.x) > Math.abs(out.z) ? V(Math.sign(out.x), 0, 0) : V(0, 0, Math.sign(out.z));
  if (much === 1) end.addScaledVector(side, 0.05);
  const heading = end.clone().sub(line.at(-2) ?? end).setY(0);
  const flat = new Quaternion().setFromAxisAngle(UP, Math.abs(side.x) > 0 ? 0 : Math.PI / 2);
  return { line, way: much < 1 && heading.length() > 0.01 ? flying(heading).slerp(flat, much * much) : flat };
}
/** He is held by this crate, or no longer. */
export function heldBy(view: View, u: UnitView, crate: Vec | undefined): void {
  if (!crate) {
    if (tethers.get(view)?.owner === u) loseChain(view);
    return;
  }
  const { line, way } = round(u, crate);
  tetherOf(view).show(u, line, way);
}

const ease = (t: number) => t * t * (3 - 2 * t);
/** Back to where it hangs. */
async function reels(view: View, u: UnitView, from: Vector3, way: Quaternion, ms: number, each?: (k: number) => void): Promise<void> {
  const t = tetherOf(view);
  await view.tween(ms, (k) => {
    const e = ease(k);
    const home = boomOf(u);
    const at = from.clone().lerp(home, e);
    // Low over the floor for most of the way.
    at.y = from.y + (home.y - from.y) * e ** 3;
    t.show(u, [at], way.clone().slerp(hanging(u), Math.max(0, (k - 0.6) / 0.4)));
    each?.(e);
  });
}
export interface Cast { tiles: Vec[]; hook?: { target: string; to: Vec }; stuck?: Vec; hits: Hit[] }
/**
 * The anchor flies until it catches something. `free` and `caught` say when it leaves his arm and when it is back on it.
 * It stays out if a crate has it.
 */
export async function castAnchor(view: View, u: UnitView, e: Cast, { free, back, land }: { free: () => void; back: () => void; land: () => Promise<unknown> }): Promise<void> {
  const t = tetherOf(view);
  const from = boomOf(u);
  const last = e.stuck ?? e.tiles.at(-1);
  if (!last) return void (await land());
  const target = e.hook && view.units.get(e.hook.target);
  const flat = V(last.x + 0.5 - from.x, 0, last.y + 0.5 - from.z);
  const far = flat.length();
  flat.normalize();
  const hitsSomebody = !!target || e.hits.length > 0;
  // Its crown gets there first, and the ring is behind that.
  const long = 1.5 * ANCHOR * by(u);
  const end = V(last.x + 0.5, hitsSomebody ? 0.98 : e.stuck ? 0.55 : 0.14, last.y + 0.5).addScaledVector(flat, -long - (e.stuck ? 0.45 : hitsSomebody ? 0.1 : -0.3));
  free();
  view.effects.spray('spark', 12, from.x, from.y, from.z, flat.x * 2, 0.6, flat.z * 2, 1.2, 0.4);
  view.effects.puff(from.x, from.y, from.z, 0.3, 0.6, 0.2);
  void view.shake(0.4);
  const way = new Quaternion();
  await view.tween(90 + far * 48, (k) => {
    const at = from.clone().lerp(end, k);
    at.y += Math.sin(k * Math.PI) * 0.22;
    const next = from.clone().lerp(end, Math.min(1, k + 0.05));
    next.y += Math.sin(Math.min(1, k + 0.05) * Math.PI) * 0.22;
    if (k < 0.95) way.copy(flying(next.sub(at)));
    t.show(u, [at], way);
  });
  if (e.stuck) {
    const crate = e.stuck;
    void view.shake(0.8);
    view.effects.spray('chip', 18, crate.x + 0.5 - flat.x * 0.5, 0.6, crate.y + 0.5 - flat.z * 0.5, -flat.x, 1.6, -flat.z, 1.6, 0.7);
    await view.tween(420, (k) => {
      const r = round(u, crate, 0.02 + 0.98 * k);
      t.show(u, r.line, r.way);
    });
    view.effects.spray('spark', 10, crate.x + 0.5, 0.55, crate.y + 0.5, 0, 0.8, 0, 1.6, 0.3);
    return;
  }
  if (target && e.hook) {
    const { to } = e.hook;
    void view.shake(1);
    const start = { x: target.body.position.x - 0.5, y: target.body.position.z - 0.5 };
    view.effects.spray('gore', 10, target.body.position.x, 0.9, target.body.position.z, flat.x, 0.8, flat.z, 1, 0.6);
    target.body.rotation.y = -Math.atan2(-flat.z, -flat.x);
    await view.wait(110);
    const slides = Math.hypot(to.x - start.x, to.y - start.y);
    // The palms are round him all the way, and his feet cannot keep up.
    const hold = V(0, 0.95, 0).addScaledVector(flat, -0.16);
    let puffed = 0;
    if (slides > 0.05) await view.tween(150 + slides * 105, (k) => {
      const e = k * k * (1.6 - 0.6 * k);
      const [x, y] = [start.x + (to.x - start.x) * e, start.y + (to.y - start.y) * e];
      view.place(target, x, y);
      const falls = Math.sin(Math.min(1, k * 1.15) * Math.PI) ** 0.6;
      target.model.rotation.z = -0.42 * falls;
      if (k - puffed > 0.16) { puffed = k; view.effects.dust(x + flat.x * 0.3, y + flat.z * 0.3, 0.18); }
      const at = V(x + 0.5, 0, y + 0.5).add(hold).addScaledVector(flat, -long * 0.75 - 0.35 * falls * 0.62);
      const home = boomOf(u);
      // It never goes further back than his arm.
      if (at.clone().sub(home).dot(flat) < 0) at.copy(home);
      t.show(u, [at], way);
    });
    target.model.rotation.z = 0;
    view.place(target, to.x, to.y);
    const at = t.anchor.position.clone();
    await Promise.all([land(), reels(view, u, at, way.clone(), 220).then(() => { loseChain(view); back(); })]);
    return;
  }
  void view.shake(0.6);
  if (hitsSomebody) view.effects.spray('chip', 8, end.x, 0.6, end.z, 0, 1, 0, 1.4, 0.6);
  else {
    view.effects.dust(last.x, last.y, 0.7);
    view.effects.spray('spark', 14, end.x, 0.1, end.z, flat.x, 1, flat.z, 1.6, 0.4);
  }
  await Promise.all([land(), view.wait(120).then(() => reels(view, u, end, way.clone(), 200 + far * 60)).then(() => { loseChain(view); back(); })]);
}
/** Pulls until something gives, and the anchor comes home with bits of crate on it. */
export async function tearsFree(view: View, u: UnitView, back: () => void): Promise<void> {
  const t = tetherOf(view);
  const from = t.owner === u ? t.anchor.position.clone() : boomOf(u);
  await reels(view, u, from.setY(0.3), t.anchor.quaternion.clone(), 200 + from.distanceTo(boomOf(u)) * 55);
  loseChain(view);
  back();
}

const shots = new WeakMap<View, Mesh[]>();
/** One ball along each row, from his ship on the right, skimming the floor until something stops it. */
export async function volley(view: View, e: { tiles: Vec[]; hits: Hit[] } & Pick<Strike, 'broken'>, hurt: (h: Hit) => Promise<unknown>): Promise<void> {
  const rows = [...new Set(e.tiles.map((t) => t.y))];
  let balls = shots.get(view);
  if (!balls) {
    balls = [0, 1, 2].map(() => new Mesh(shotShape(), view.solid));
    for (const b of balls) { b.castShadow = true; view.stageProp(b); }
    shots.set(view, balls);
  }
  const [w] = view.size;
  const crates = e.broken ? view.changed(e.broken.crates) : [];
  let left = rows.filter((y) => crates.some((c) => c.y === y)).length;
  const landing: Promise<unknown>[] = [];
  await Promise.all(rows.map(async (y, i) => {
    await view.wait(1 + i * 130);
    const ball = balls![i % 3]!;
    const z = y + 0.5;
    const stop = Math.min(...e.tiles.filter((t) => t.y === y).map((t) => t.x));
    const crate = crates.some((c) => c.y === y);
    const [from, to] = [w + 1.6, stop + (crate ? 0.12 : 0.22)];
    view.effects.muzzle(from + 0.3, 1.7, z, -1, 0);
    view.effects.spray('spark', 16, from, 1.7, z, -3, 0.4, 0, 1.2, 0.4);
    void view.shake(0.5);
    // Down over the rail, and then it only skips.
    const first = Math.max(to + 0.4, w - 1.7);
    const waiting = e.hits.filter((h) => { const t = view.units.get(h.target); return t && Math.abs(t.body.position.z - z) < 0.5; });
    let skipped = -1;
    ball.visible = true;
    await view.tween(150 + (from - to) * 42, (k) => {
      const x = from + (to - from) * k;
      let high: number;
      if (x > first) high = 0.16 + 1.55 * (1 - ((from - x) / (from - first)) ** 2);
      else {
        const s = (first - x) / 2.1;
        const n = Math.floor(s);
        if (n !== skipped) { skipped = n; view.effects.dust(x - 0.5, y, 0.35); view.effects.spray('chip', 5, x, 0.1, z, -1.5, 1.2, 0, 1, 0.5); }
        high = 0.16 + 0.32 * 4 * (s - n) * (1 - s + n);
      }
      ball.position.set(x, high, z);
      ball.rotation.z = k * 14;
      view.effects.whoosh(x, high, z, 0, 0);
      for (const h of [...waiting]) if (x < view.units.get(h.target)!.body.position.x + 0.3) { waiting.splice(waiting.indexOf(h), 1); void view.shake(0.7); landing.push(hurt(h)); }
    });
    ball.visible = false;
    view.effects.puff(to, 0.4, z, 0.5, 0.9, 0.2);
    void view.shake(0.8);
    if (crate && !--left && e.broken) view.breakCrates(e.broken);
    if (!crate) view.effects.spray('chip', 18, to, 0.35, z, 2, 1.4, 0, 1.6, 0.6);
    for (const h of waiting) landing.push(hurt(h));
  }));
  await Promise.all(landing);
}

/** All of it without the new animations: he only turns and leans. Returns true if whoever was hurt has been shown. */
export async function old(view: View, u: UnitView, e: Strike, struck: (h: Hit) => Promise<unknown>): Promise<boolean> {
  const look = (t: Vec) => (u.body.rotation.y = -Math.atan2(t.y + 0.5 - u.body.position.z, t.x + 0.5 - u.body.position.x));
  const rock = (much: number, ms: number) => view.tween(ms, (k) => (u.model.rotation.z = Math.sin(k * Math.PI) * much));
  if (e.trick === 'broadside') {
    await rock(-0.12, 260);
    await volley(view, e, struck);
    return e.hits.length > 0;
  }
  if (e.trick === 'yank') {
    await rock(0.12, 300);
    await rock(0.2, 340);
    if (e.broken) view.breakCrates(e.broken);
    void view.shake(1);
    await tearsFree(view, u, () => view.stance(u.id, 'fetched'));
    return true;
  }
  look(e.stuck ?? e.tiles.at(-1)!);
  await rock(0.1, 200);
  await castAnchor(view, u, e, {
    free: () => view.stance(u.id, 'dropped'), back: () => view.stance(u.id, 'fetched'),
    land: async () => { if (e.hits.length) return Promise.all(e.hits.map(struck)); view.floatText(u.id, 'Miss', '#f3efe2'); },
  });
  u.model.rotation.z = 0;
  return true;
}
