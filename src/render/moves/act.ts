/** Acts out a list of stances, twelve poses a second, like clay figures that are filmed frame by frame. */
import { BufferAttribute, BufferGeometry, DoubleSide, Matrix4, DynamicDrawUsage, Mesh, Quaternion, AdditiveBlending, ShaderMaterial, Vector3 } from 'three';
import { NOISE } from '../real';
import type { Vec } from '../../engine/types';
import { between, gone, heldShape, lift, type Numbers, restOf, type Side, type Side3, skeletonOf, stand, type Stance } from '../rig';
import type { UnitView, View } from '../view';

export const FPS = 12;
const EASE = {
  line: (k: number) => k,
  /** Slow at first, then all at once. */
  in: (k: number) => k * k,
  out: (k: number) => k * (2 - k),
  soft: (k: number) => k * k * (3 - 2 * k),
};
/** A stance and the frame it is reached on. Whatever it leaves out stays as in the one before. */
export interface Key extends Stance {
  at: number;
  ease?: keyof typeof EASE;
  /** Starts from how it was drawn instead of from the last one. */
  rest?: boolean;
}
interface Options {
  /** What happens on which frame. */
  on?: Record<number, () => unknown>;
  /** Leaves the last stance as it is, for whatever comes next. */
  keep?: boolean;
  /** The mark a blade leaves in the air between two frames. */
  trail?: { side: Side; from: number; to: number; root?: number; color?: [number, number, number] }[];
  /** Called for every frame. */
  each?: (frame: number) => void;
  /** Where it is on a frame, and the tile it is on its way to, for those who do not go in one straight line. */
  route?: (frame: number) => Vec & { next: Vec };
  fps?: number;
  /** Never sinks into the floor: it lies on whichever part of it is lowest. For whoever falls down. */
  lies?: boolean;
}
/** The same with left and right swapped. */
export function mirror(k: Key): Key {
  const over = (p?: [number, number, number]): [number, number, number] | undefined => p && [p[0]!, p[1]!, -p[2]!];
  const hand = (h: Stance['R']): Stance['R'] => h && { ...h, ...(h.p && { p: over(h.p)! }), ...(h.way && { way: over(h.way)! }), ...(h.edge && { edge: over(h.edge)! }) };
  const foot = (f: Stance['footR']): Stance['footR'] => f && [f[0], f[1], -f[2], ...(f[3] === undefined ? [] : [f[3]])] as Stance['footR'];
  const out: Key = { ...k };
  for (const n of ['turn', 'roll', 'twist', 'side', 'tilt', 'look', 'aside'] as const) if (k[n] !== undefined) out[n] = -k[n]!;
  if (k.hip) out.hip = over(k.hip)!;
  if (k.fall) out.fall = [k.fall[0], -k.fall[1]!, -k.fall[2]!];
  for (const [a, c] of [['R', 'L'], ['L', 'R']] as const) {
    delete out[a]; delete out[`foot${a}`]; delete out[`elbow${a}`];
    if (k[c]) out[a] = hand(k[c]);
    if (k[`foot${c}`]) out[`foot${a}`] = foot(k[`foot${c}`])!;
    if (k[`elbow${c}`]) out[`elbow${a}`] = over(k[`elbow${c}`])!;
  }
  return out;
}
/** The last stance of those who are still in one. */
const held = new WeakMap<UnitView, Numbers>();

export const facing = (u: UnitView) => ({ x: Math.cos(u.body.rotation.y), z: -Math.sin(u.body.rotation.y) });
export const faceTo = (u: UnitView, t: Vec) => {
  const [x, z] = [t.x + 0.5 - u.body.position.x, t.y + 0.5 - u.body.position.z];
  if (Math.hypot(x, z) > 0.05) u.body.rotation.y = -Math.atan2(z, x);
};
/** Comes round to it over a few poses instead of all at once. */
export async function comesRound(view: View, u: UnitView, t: Vec, frames: number): Promise<void> {
  const from = u.body.rotation.y;
  faceTo(u, t);
  const by = Math.atan2(Math.sin(u.body.rotation.y - from), Math.cos(u.body.rotation.y - from));
  u.body.rotation.y = from;
  if (Math.abs(by) > 0.05) await view.tween((frames / FPS) * 1000, (k) => (u.body.rotation.y = from + (by * Math.floor(k * frames + 1e-3)) / frames));
  u.body.rotation.y = from + by;
}
export const farTo = (u: UnitView, t: Vec) => Math.hypot(t.x + 0.5 - u.body.position.x, t.y + 0.5 - u.body.position.z);

export function letGo(u: UnitView): void {
  u.pose.rig?.rest();
  u.pose.held = false;
  held.delete(u);
  homes.delete(u);
}
/** Whoever of the players is closest, for those who should not look at anything else for long. */
export function nearestTo(view: View, u: UnitView): Vec | undefined {
  let [found, least] = [undefined as Vec | undefined, Infinity];
  for (const p of view.units.values()) {
    const far = p.body.position.distanceTo(u.body.position);
    if (p.kind === 'player' && far < least) [found, least] = [{ x: p.body.position.x - 0.5, y: p.body.position.z - 0.5 }, far];
  }
  return found;
}
/** Lets go of a stance that led to nothing, and stands where it belongs again. */
export function standDown(view: View, u: UnitView): void {
  const home = homes.get(u);
  if (home && puts.get(u) && puts.get(u)!.distanceToSquared(u.body.position) < 1e-6) view.place(u, home.x - 0.5, home.z - 0.5);
  turns.set(u, turnOf(u) + 1);
  letGo(u);
}
/** Where they really are, while a stance has them lean or step out of it. */
const homes = new WeakMap<UnitView, Vector3>();
/** Where the last pose put them. */
const puts = new WeakMap<UnitView, Vector3>();
/** Counts what each of them has been told to do. Only the last thing is done. */
const turns = new WeakMap<UnitView, number>();
/** Set by the game: nobody waits for a fighter who only goes back to how they stood. On the page to choose on, all of it is played. */
export const flow = { overlap: false };
/** Those who are on their way back, while others act already. */
const settling = new WeakSet<UnitView>();
/** Nothing that they were still doing goes on. */
export function takeOver(u: UnitView): void {
  turns.set(u, turnOf(u) + 1);
  settling.delete(u);
}
export const turnOf = (u: UnitView): number => turns.get(u) ?? 0;

/** What is solid around somebody, seen from where they stand and turned as they are. Not what is right ahead: that is what they hit. */
function around(view: View, u: UnitView, by: number, much: number): Side3[] {
  const { x: px, y: py, z: pz } = u.body.position;
  const { x: dx, z: dz } = facing(u);
  const scale = by * u.model.getWorldScale(v1).x;
  const seen = (x: number, z: number) => new Vector3(x * dx + z * dz, 0, z * dx - x * dz);
  const out: Side3[] = [];
  /** `nx` and `nz` say which way it faces in the room, and `at` is where. */
  const side = (nx: number, nz: number, at: number, middle: number, half: number, top: number) => out.push({
    way: seen(nx, nz), far: ((at - (nx ? px : pz)) * (nx + nz)) / scale,
    across: nx ? seen(0, 1) : seen(1, 0), middle: (middle - (nx ? pz : px)) / scale, half: half / scale, top: (top - py) / scale, much,
  });
  for (const { x, z, half, top } of view.solids()) {
    const [ox, oz] = [x - px, z - pz];
    const far = Math.hypot(ox, oz);
    if (far > 2.3 || far < 0.6 || (ox * dx + oz * dz) / far > 0.9) continue;
    if (Math.abs(ox) > Math.abs(oz) - 0.2) side(-Math.sign(ox), 0, x - Math.sign(ox) * half, z, half, top);
    else side(0, -Math.sign(oz), z - Math.sign(oz) * half, x, half, top);
  }
  const [w, h] = view.size;
  if (pz > 0.2 && pz < 2.3) side(0, 1, 0.03, w / 2, w, 1.9);
  if (px > 0.2 && px < 2.3) side(1, 0, 0.03, h / 2, h, 1.9);
  if (px < w - 0.2 && px > w - 2.3) side(-1, 0, w - 0.03, h / 2, h, 1.9);
  return out;
}
/** Takes up one stance at once. */
export function strike(u: UnitView, s: Stance, fresh = false): void {
  const sk = skeletonOf(u.model.geometry);
  if (!sk || !u.pose.rig) return;
  const n = stand(sk, (!fresh && u.pose.held && held.get(u)) || restOf(sk), s);
  held.set(u, n);
  u.pose.rig.set(sk, n);
}

/** Which way what a hand holds points in the room. */
export const barrelOf = (u: UnitView, side: Side = 'R'): Vector3 => new Vector3().setFromMatrixColumn(u.pose.rig!.holds[side], 0).transformDirection(world(u));
/**
 * The same stance with the gun pointing exactly at `at`, so that a shot leaves along the barrel. The hand stays where it is, and
 * the other one goes along with the barrel it carries. They have to face it already.
 */
export function onTarget(u: UnitView, s: Stance, at: Vector3): Stance {
  const sk = skeletonOf(u.model.geometry);
  const { rig } = u.pose;
  if (!sk || !rig || !s.R?.way) return s;
  const was = u.pose.held && held.get(u);
  const { x: dx, z: dz } = facing(u);
  let [way, left] = [s.R.way, s.L?.p];
  const with_ = (): Stance => ({ ...s, R: { ...s.R, way }, ...(s.L && { L: { ...s.L, ...(left && { p: left }) } }) });
  for (let i = 0; i < 9; i++) {
    rig.near = [];
    rig.set(sk, stand(sk, restOf(sk), with_()));
    const off = at.clone().sub(tipOf(u, 'R')).normalize().sub(barrelOf(u));
    const [ahead, up, right] = [off.x * dx + off.z * dz, off.y, off.z * dx - off.x * dz];
    way = [way[0] + ahead, way[1] + up, way[2] + right];
    if (left) left = [left[0], left[1] + up * 0.29, left[2] + right * 0.29];
  }
  // As it was, for the one frame before anything else is shown.
  rig.set(sk, was || restOf(sk));
  return with_();
}

export async function act(view: View, u: UnitView, keys: Key[], { on = {}, keep = false, trail = [], each, route, lies, fps = FPS }: Options = {}): Promise<void> {
  const sk = skeletonOf(u.model.geometry);
  const { rig } = u.pose;
  if (!sk || !rig) {
    for (const f of Object.values(on)) f();
    return;
  }
  takeOver(u);
  const turn = turnOf(u);
  let last = (u.pose.held && held.get(u)) || restOf(sk);
  const rest = restOf(sk);
  const line = [{ at: 0, n: last, ease: EASE.soft }];
  for (const key of keys) {
    last = stand(sk, key.rest ? rest : last, key);
    if (key.at <= 0) line[0]!.n = last;
    else line.push({ at: key.at, n: last, ease: EASE[key.ease ?? 'soft'] });
  }
  const end = line.at(-1)!.at;
  const n: Numbers = new Float64Array(rest);
  const sample = (f: number) => {
    const i = line.findIndex((k) => k.at >= f - 1e-6);
    const b = line[i < 0 ? line.length - 1 : i]!;
    const a = line[Math.max(0, (i < 0 ? line.length : i) - 1)]!;
    return b === a || f >= b.at ? n.set(b.n) : between(a.n, b.n, b.ease((f - a.at) / (b.at - a.at)), n);
  };
  // Somebody may have moved them since, and then that is where they belong.
  const was = u.pose.held && homes.get(u);
  const left = was && puts.get(u);
  const at = was && left && left.distanceToSquared(u.body.position) < 1e-6 ? was : u.body.position.clone();
  homes.set(u, at);
  let { x: dx, z: dz } = facing(u);
  const put = () => {
    const [go, up, aside] = gone(n);
    u.body.position.set(at.x + dx * go - dz * aside, at.y + up, at.z + dz * go + dx * aside);
    u.shadow.position.set(u.body.position.x, 0.012, u.body.position.z);
    puts.set(u, u.body.position.clone());
  };
  // Bit by bit from how they stand, and back again, as nothing keeps them clear of things while they only stand there.
  const clear = u.pose.held && rig.near.length ? 1 : 0;
  const nearBy = (f: number) => (sk.beast ? [] : around(view, u, sk.by, Math.min(1, clear + f / 3, keep ? 1 : Math.max(0, (end - f) / 4))));
  const cues = Object.entries(on).map(([f, run]) => ({ f: +f, run })).sort((a, b) => a.f - b.f);
  const ribbons = trail.length ? ribbonsOf(view) : [];
  let shown = -1;
  u.pose.held = true;
  // From here on they only go back.
  const back = flow.overlap && !keep && keys.at(-1)!.rest && line.length > 1 ? line.at(-2)!.at : Infinity;
  let free = () => {};
  const enough = new Promise<void>((done) => (free = done));
  const whole = view.tween((end / fps) * 1000, (t) => {
    // The room is gone already, and its joints are somebody else's.
    if (view.units.get(u.id) !== u || turns.get(u) !== turn) return;
    const f = Math.min(end, Math.floor(t * end + 1e-3));
    if (f >= back && !settling.has(u)) {
      settling.add(u);
      // The next one who swings something needs these.
      for (const r of ribbons) r.fade(0);
      free();
    }
    // Moved by somebody else in the meantime, as by a shove while it is stunned: then that is where it belongs now.
    const put0 = puts.get(u);
    if (shown >= 0 && put0 && (put0.x !== u.body.position.x || put0.z !== u.body.position.z)) at.copy(u.body.position).setY(at.y);
    if (f !== shown) {
      shown = f;
      if (!settling.has(u)) trail.forEach((tr, i) => {
        // The blade was somewhere between the poses as well, and the mark shows where.
        const [a, b] = [Math.max(tr.from, f - 1.6), Math.min(tr.to, f)];
        ribbons[i]!.begin(tr.color ?? [1, 0.95, 0.86], b > a ? 1 : 0);
        if (b <= a) return;
        for (let k = 0; k <= STEPS; k++) {
          sample(a + ((b - a) * k) / STEPS);
          put();
          rig.near = nearBy(f);
          rig.set(sk, n);
          u.body.updateMatrixWorld();
          ribbons[i]!.point(k, rig.tip(sk, tr.side, tr.root ?? 0.45, v1).applyMatrix4(u.body.matrixWorld), rig.tip(sk, tr.side, 1, v2).applyMatrix4(u.body.matrixWorld));
        }
        ribbons[i]!.done();
      });
      sample(f);
      if (route) {
        const { x, y, next } = route(f);
        u.body.position.set(x + 0.5, 0, y + 0.5);
        at.copy(u.body.position);
        faceTo(u, next);
        ({ x: dx, z: dz } = facing(u));
      }
      put();
      rig.near = nearBy(f);
      rig.set(sk, n);
      if (lies && !sk.beast) {
        const up = -rig.lowest(u.model.geometry) * u.model.getWorldScale(v1).y;
        if (up > gone(n)[1]) {
          lift(n, up);
          put();
        }
      }
      held.set(u, n);
      each?.(f);
    }
    // Fades between the poses, so that it is gone a moment after the swing.
    if (!settling.has(u)) trail.forEach((tr, i) => ribbons[i]!.fade(t * end > tr.to ? 1 - (t * end - tr.to) / 1.6 : 1));
    while (cues[0] && cues[0].f <= f) cues.shift()!.run();
  }).then(() => {
    if (back === Infinity) for (const r of ribbons) r.fade(0);
    if (view.units.get(u.id) !== u || turns.get(u) !== turn) return;
    settling.delete(u);
    if (keep) {
      held.set(u, new Float64Array(line.at(-1)!.n));
      return;
    }
    u.body.position.copy(at);
    u.shadow.position.set(at.x, 0.012, at.z);
    letGo(u);
  });
  await Promise.race([whole, enough]);
}
const v1 = new Vector3();
const v2 = new Vector3();

const outlines = new WeakMap<object, number[]>();
/** A few points of every part of a body: those that stick out furthest each way, and some in between. */
function outlineOf(g: UnitView['model']['geometry']): number[] {
  const known = outlines.get(g);
  if (known) return known;
  const [bone, at] = [g.getAttribute('bone'), g.getAttribute('position')];
  const parts = new Map<number, number[]>();
  for (let i = 0; i < bone.count; i++) {
    const b = Math.round(bone.getZ(i) > 0.5 ? bone.getY(i) : bone.getX(i));
    const list = parts.get(b);
    if (list) list.push(i); else parts.set(b, [i]);
  }
  const out = new Set<number>();
  for (const list of parts.values()) {
    for (const [x, y, z] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, -1, 0], [0, 1, 1], [0, 1, -1], [1, 0, 1], [1, 0, -1]] as const) {
      const far = (i: number) => at.getX(i) * x + at.getY(i) * y + at.getZ(i) * z;
      let [low, high] = [list[0]!, list[0]!];
      for (const i of list) { if (far(i) < far(low)) low = i; if (far(i) > far(high)) high = i; }
      out.add(low).add(high);
    }
    // Evenly over all of it, so that nothing fits in between.
    const seen = new Set<string>();
    for (const i of list) {
      const cell = [at.getX(i), at.getY(i), at.getZ(i)].map((v) => Math.round(v / 0.2)).join();
      if (!seen.has(cell)) { seen.add(cell); out.add(i); }
    }
  }
  const all = [...out];
  outlines.set(g, all);
  return all;
}
/** How somebody comes to lie: which of the stances, which way their head goes (ahead and to the right), how far they are moved, and how high that is. */
export interface Landing { n: number; f: number; r: number; go: number; aside: number; up: number; face: 1 | -1 }
/**
 * Finds room to lie down. `lying` is how they could lie, best first, with their head straight ahead, or straight back if `face` is -1.
 * `shift` moves them along towards their head, and `onBack` is for whoever never falls on his face.
 * They go the way they were pushed, unless that is into a wall, a crate or somebody else: then as little beside it as it takes.
 */
export function landsIn(view: View, u: UnitView, lying: (face: 1 | -1) => Stance[], f: number, r: number, shift = 0, onBack = false): Landing {
  const g = u.model.geometry;
  const sk = skeletonOf(g);
  const { rig } = u.pose;
  const long = Math.hypot(f, r) || 1;
  const push = Math.atan2(r / long, f / long);
  const faceOf = (a: number): 1 | -1 => (!onBack && Math.cos(a) > 0.5 ? 1 : -1);
  const plain = { n: 0, f: Math.cos(push), r: Math.sin(push), go: Math.cos(push) * shift, aside: Math.sin(push) * shift, up: 0, face: faceOf(push) };
  if (!sk || !rig) return plain;
  const { x: px, z: pz } = u.body.position;
  const { x: dx, z: dz } = facing(u);
  const near = view.solids().filter((s) => Math.hypot(s.x - px, s.z - pz) < 3.6);
  const others = [...view.units.values()].filter((o) => o !== u && !view.dying.has(o.id) && o.body.position.distanceTo(u.body.position) < 2.8).map((o) => o.body.position);
  const [w, h] = view.size;
  const walls = Math.min(px, pz, w - px, h - pz) < 2.4;
  const was = u.pose.held && held.get(u);
  const by = u.model.getWorldScale(new Vector3()).x;
  const bone = g.getAttribute('bone');
  const v = new Vector3();
  const ups: [number[], number[]] = [[], []];
  const points = ([1, -1] as const).map((face) => lying(face).map((s) => {
    rig.near = [];
    rig.set(sk, stand(sk, restOf(sk), s));
    const out: { ahead: number; right: number; up: number; much: number }[] = [];
    let low = Infinity;
    for (const i of outlineOf(g)) {
      rig.at(g, i, v);
      if (sk.beast || bone.getX(i) < 14.5) low = Math.min(low, v.y);
      // Turned so that the head is straight ahead. What they hold counts for less.
      out.push({ ahead: v.x * by * face + shift, right: v.z * by * face, up: v.y * by, much: bone.getX(i) > 14.5 ? 0.35 : 1 });
    }
    for (const p of out) p.up -= low * by;
    ups[face === 1 ? 0 : 1].push(-low * by);
    return out;
  }));
  if (was) rig.set(sk, was);
  else rig.rest();
  plain.up = ups[plain.face === 1 ? 0 : 1][0]!;
  if (!near.length && !walls && !others.length) return plain;
  let [best, least]: [Landing, number] = [plain, Infinity];
  const steps = [0, 0.15, -0.15, 0.3, -0.3, 0.42, -0.42];
  for (let k = 0; k < 24; k++) {
    // First the way it was pushed, then more and more to either side.
    const off = Math.ceil(k / 2) * (k % 2 ? 1 : -1) * (Math.PI / 12);
    if (Math.abs(off) * 1.2 >= least) break;
    const a = push + off;
    const [c, s, face] = [Math.cos(a), Math.sin(a), faceOf(a)];
    for (const [n, all] of points[face === 1 ? 0 : 1]!.entries()) {
      const turned = all.map((p) => {
        const [go, aside] = [p.ahead * c - p.right * s, p.ahead * s + p.right * c];
        return { x: px + dx * go - dz * aside, z: pz + dz * go + dx * aside, up: p.up, much: p.much };
      });
      for (const go of steps) for (const aside of steps) {
        let cost = Math.abs(off) * 1.2 + (Math.abs(go) + Math.abs(aside)) * 1.6 + n * 1.2;
        if (cost >= least) continue;
        const [mx, mz] = [dx * go - dz * aside, dz * go + dx * aside];
        for (let i = 0; i < turned.length; i++) {
          const p = turned[i]!;
          const [x, z] = [p.x + mx, p.z + mz];
          for (const q of near) if (p.up < q.top) {
            const into = q.half + 0.02 - Math.max(Math.abs(x - q.x), Math.abs(z - q.z));
            if (into > 0) cost += p.much * (0.8 + into * 20);
          }
          const out = 0.06 - Math.min(x, z, w - x, h - z);
          if (out > 0) cost += p.much * (0.8 + out * 20);
          for (const o of others) if (Math.hypot(x - o.x, z - o.z) < 0.24) cost += 0.25 * p.much;
          if (cost >= least) {
            // What was in the way here probably is a little further on as well, so that one goes first.
            const first = Math.floor(i / 4);
            [turned[i], turned[first]] = [turned[first]!, p];
            break;
          }
        }
        if (cost < least) [best, least] = [{ n, f: c, r: s, go: go + c * shift, aside: aside + s * shift, up: ups[face === 1 ? 0 : 1][n]!, face }, cost];
      }
    }
  }
  return best;
}
/** Where the end of what somebody holds is in the room. */
export function tipOf(u: UnitView, side: Side, k = 1): Vector3 {
  const sk = skeletonOf(u.model.geometry);
  if (!sk || !u.pose.rig || !u.pose.rig.rigged.value) return new Vector3(0.4, u.height * 0.7, 0).applyMatrix4(world(u));
  return u.pose.rig.tip(sk, side, k).applyMatrix4(world(u));
}
/** Where a hand is, or the grip of what is in it. */
export function handOf(u: UnitView, side: Side): Vector3 {
  const rig = u.pose.rig;
  const sk = skeletonOf(u.model.geometry);
  if (!sk || !rig?.rigged.value) return tipOf(u, side);
  return sk.arms[side]?.grip ? new Vector3().setFromMatrixPosition(rig.holds[side]).multiplyScalar(sk.by).applyMatrix4(world(u)) : rig.tip(sk, side, 0).applyMatrix4(world(u));
}
/** What leaves a hand: its shape, and how it is tilted at that moment. */
export function thrown(u: UnitView, side: Side): { shape: BufferGeometry; tilt: number } | undefined {
  const shape = heldShape(u.model.geometry, side);
  const rig = u.pose.rig;
  if (!shape || !rig) return undefined;
  const { elements: e } = rig.holds[side];
  return { shape, tilt: Math.atan2(e[1]!, e[0]!) };
}
/** Puts something into a hand that is not part of the model, and keeps it there until it is hidden. */
export function carries(view: View, u: UnitView, side: Side, shape: BufferGeometry, turn = new Matrix4()): { follow: () => void; hide: () => void } {
  const m = (inHand.get(view) ?? inHand.set(view, new Mesh(shape, view.solid)).get(view))!;
  if (!m.parent) view.stageProp(m);
  m.geometry = shape;
  m.castShadow = true;
  m.matrixAutoUpdate = false;
  const sk = skeletonOf(u.model.geometry);
  return {
    follow: () => {
      const { rig } = u.pose;
      if (!sk || !rig?.rigged.value) return;
      const p = handOf(u, side);
      m.matrix.copy(world(u)).multiply(rig.holds[side]).multiply(turn).setPosition(p);
      m.visible = true;
    },
    hide: () => { m.visible = false; },
  };
}
/**
 * Whatever is in that hand drops out of it, lands with a bounce and lies flat on the floor next to them, at `at` if there is room.
 * The hand has to be empty from then on.
 */
export async function drops(view: View, u: UnitView, hand: Side, at: { x: number; z: number }, lands: (p: Vector3) => void): Promise<void> {
  const shape = heldShape(u.model.geometry, hand);
  const { rig } = u.pose;
  if (!shape || !rig?.rigged.value) return;
  const m = new Mesh(shape, view.solid);
  m.castShadow = m.receiveShadow = true;
  new Matrix4().copy(world(u)).multiply(rig.holds[hand]).setPosition(handOf(u, hand)).decompose(m.position, m.quaternion, m.scale);
  shape.computeBoundingBox();
  const size = shape.boundingBox!.getSize(new Vector3());
  const middle = shape.boundingBox!.getCenter(new Vector3());
  // Flat is on its broadest side, whichever of the two is nearer.
  const thin = size.x <= size.y && size.x <= size.z ? new Vector3(1, 0, 0) : size.y <= size.z ? new Vector3(0, 1, 0) : new Vector3(0, 0, 1);
  const half = (Math.min(size.x, size.y, size.z) / 2) * m.scale.x;
  const now = thin.clone().applyQuaternion(m.quaternion);
  const flat = new Quaternion().setFromUnitVectors(now, new Vector3(0, Math.sign(now.y) || 1, 0)).multiply(m.quaternion);
  const from = { p: middle.clone().multiply(m.scale).applyQuaternion(m.quaternion).add(m.position), q: m.quaternion.clone() };
  const long = (Math.max(size.x, size.y, size.z) / 2) * m.scale.x;
  const spot = view.roomFor(at.x, at.z, long * 0.7, u) ? at : { x: (at.x + from.p.x) / 2, z: (at.z + from.p.z) / 2 };
  view.stageProp(m);
  m.visible = true;
  u.body.attach(m);
  const [p, q, s, off] = [new Vector3(), new Quaternion(), m.getWorldScale(new Vector3()), new Vector3()];
  const corner = new Vector3();
  const put = (k: number, high: number, turned: number) => {
    q.slerpQuaternions(from.q, flat, turned);
    p.set(from.p.x + (spot.x - from.p.x) * k, 0, from.p.z + (spot.z - from.p.z) * k);
    // However it is tilted, no corner of it goes into the floor.
    let low = 0;
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) low = Math.min(low, corner.set((x * size.x) / 2, (y * size.y) / 2, (z * size.z) / 2).multiply(s).applyQuaternion(q).y);
    p.y = Math.max(high, -low + 0.004);
    p.sub(off.copy(middle).multiply(s).applyQuaternion(q));
    new Matrix4().compose(p, q, s).premultiply(u.body.matrixWorld.clone().invert()).decompose(m.position, m.quaternion, m.scale);
  };
  await view.tween(260, (t) => put(t * 0.8, from.p.y + (half - from.p.y) * t * t, t * 0.75));
  lands(new Vector3(spot.x, 0, spot.z));
  await view.tween(190, (t) => put(0.8 + t * 0.2, half + Math.sin(t * Math.PI) * 0.07, 0.75 + 0.25 * t));
}
/**
 * Lets go of a shield, which lands on its edge, topples and lies there for as long as the body does.
 * Or anything else out of either hand, if `faced` and `upright` say where its front and its top were drawn.
 * `way` is where it topples to, `spots` are the places its middle may come to lie, the best first.
 */
export async function dropsShield(view: View, u: UnitView, way: { x: number; z: number }, spots: { x: number; z: number }[], lands: (at: Vector3, much: number) => void, hand: Side = 'R', faced = new Vector3(Math.cos(0.2), 0, -Math.sin(0.2)), upright = new Vector3(0, 1, 0)): Promise<void> {
  const shape = heldShape(u.model.geometry, hand);
  const [grip, rig] = [skeletonOf(u.model.geometry)?.arms[hand]?.grip, u.pose.rig];
  if (!shape || !grip || !rig?.rigged.value) return;
  const at = new Matrix4().copy(world(u)).multiply(rig.holds[hand]).setPosition(handOf(u, hand));
  const m = new Mesh(shape, view.solid);
  m.castShadow = m.receiveShadow = true;
  at.decompose(m.position, m.quaternion, m.scale);
  // Its front and its top, the way it was modelled, and how far it reaches along them.
  const back = new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(grip)).invert();
  const front = faced.clone().applyQuaternion(back);
  const top = upright.clone().applyQuaternion(back);
  const side = new Vector3().crossVectors(top, front);
  const point = new Vector3();
  const corners = shape.getAttribute('position');
  const reach = [front, top, side].map((axis) => {
    let [low, high] = [Infinity, -Infinity];
    for (let i = 0; i < corners.count; i++) {
      const k = point.fromBufferAttribute(corners, i).dot(axis);
      low = Math.min(low, k);
      high = Math.max(high, k);
    }
    return { half: ((high - low) / 2) * m.scale.x, mid: (high + low) / 2 };
  });
  const middle = new Vector3().addScaledVector(front, reach[0]!.mid).addScaledVector(top, reach[1]!.mid).addScaledVector(side, reach[2]!.mid).multiplyScalar(m.scale.x);
  const over = new Vector3(way.x, 0, way.z).normalize();
  const up = new Vector3(0, 1, 0);
  // Onto its back, unless that would mean turning right round in the air.
  const faces = over.clone().multiplyScalar(front.clone().applyQuaternion(m.quaternion).dot(over) > 0.4 ? 1 : -1);
  const own = new Matrix4().makeBasis(front, top, side).invert();
  const stands = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(faces, up, new Vector3().crossVectors(up, faces)).multiply(own));
  const axis = new Vector3().crossVectors(up, over);
  const [thick, half] = [reach[0]!.half, reach[1]!.half];
  const spot = spots.find((s) => view.roomFor(s.x, s.z, half * 0.8, u)) ?? spots[0]!;
  const edge = new Vector3(spot.x, 0, spot.z).addScaledVector(over, -half);
  const from = { p: m.position.clone().add(middle.clone().applyQuaternion(m.quaternion)), q: m.quaternion.clone() };
  const centre = new Vector3();
  const put = () => m.position.copy(centre).sub(point.copy(middle).applyQuaternion(m.quaternion));
  view.stageProp(m);
  m.visible = true;
  // It goes when the body goes.
  u.body.attach(m);
  const home = u.body.matrixWorld.clone().invert();
  const [p, q, s] = [new Vector3(), new Quaternion(), new Vector3()];
  const size = at.getMaxScaleOnAxis();
  const show = () => new Matrix4().compose(m.position, m.quaternion, s.setScalar(size)).premultiply(home).decompose(m.position, m.quaternion, m.scale);
  await view.tween(300, (t) => {
    m.quaternion.slerpQuaternions(from.q, stands, t * t * (3 - 2 * t));
    centre.lerpVectors(from.p, p.copy(edge).setY(half), t).setY(from.p.y + (half - from.p.y) * t * t);
    put();
    show();
  });
  lands(edge, 0.5);
  const tips = (angle: number) => {
    m.quaternion.copy(q.setFromAxisAngle(axis, angle)).multiply(stands);
    // On its lower edge all the way, and flat on the floor at the end.
    centre.copy(edge).addScaledVector(over, Math.sin(angle) * half).setY(Math.cos(angle) * half + Math.sin(angle) * thick);
    put();
    show();
  };
  const flat = Math.PI / 2;
  await view.tween(420, (t) => tips(flat * t * t));
  lands(new Vector3(spot.x, 0, spot.z), 1);
  await view.tween(150, (t) => tips(flat - 0.13 * Math.sin(t * Math.PI)));
  await view.tween(100, (t) => tips(flat - 0.04 * Math.sin(t * Math.PI)));
}
const inHand = new WeakMap<View, Mesh>();
/** Where it bites or spits. */
export function mouthOf(u: UnitView): Vector3 {
  const sk = skeletonOf(u.model.geometry);
  if (!sk || !u.pose.rig?.rigged.value) return new Vector3(0.4, u.height * 0.7, 0).applyMatrix4(world(u));
  return u.pose.rig.mouth(sk).applyMatrix4(world(u));
}
/** The end of the tail. */
export function sternOf(u: UnitView): Vector3 {
  const sk = skeletonOf(u.model.geometry);
  if (!sk?.beast?.stern || !u.pose.rig?.rigged.value) return new Vector3(-0.5, 0.3, 0).applyMatrix4(world(u));
  return u.pose.rig.stern(sk).applyMatrix4(world(u));
}
/** Where the neck is, however they stand. */
export function neckOf(u: UnitView): Vector3 {
  const sk = skeletonOf(u.model.geometry);
  if (!sk || !u.pose.rig?.rigged.value) return new Vector3(0, u.height * 0.74, 0).applyMatrix4(world(u));
  return u.pose.rig.collar(sk).applyMatrix4(world(u));
}
const world = (u: UnitView) => {
  u.body.updateMatrixWorld(true);
  return u.model.matrixWorld;
};

const STEPS = 14;
class Ribbon {
  private readonly at = new Float32Array((STEPS + 1) * 6);
  private readonly geometry = new BufferGeometry();
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  constructor() {
    const index: number[] = [];
    for (let i = 0; i < STEPS; i++) index.push(...[0, 1, 2, 2, 1, 3].map((n) => n + i * 2));
    const k = new Float32Array((STEPS + 1) * 4);
    for (let i = 0; i <= STEPS; i++) k.set([i / STEPS, 0, i / STEPS, 1], i * 4);
    this.geometry.setAttribute('position', new BufferAttribute(this.at, 3).setUsage(DynamicDrawUsage));
    this.geometry.setAttribute('k', new BufferAttribute(k, 2));
    this.geometry.setIndex(index);
    this.mesh = new Mesh(this.geometry, new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide,
      uniforms: { much: { value: 0 }, color: { value: new Vector3(1, 1, 1) } },
      vertexShader: 'attribute vec2 k; varying vec2 at; void main() { at = k; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      // Newest at the blade, and thin towards the hilt.
      fragmentShader: `uniform vec3 color; uniform float much; varying vec2 at;
void main() { gl_FragColor = vec4(color, at.x * at.x * smoothstep(0., .75, at.y) * smoothstep(1., .93, at.y) * much * .62); }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 9;
  }
  begin(color: [number, number, number], much: number): void {
    this.mesh.material.uniforms.color!.value.fromArray(color);
    this.full = much;
  }
  private full = 0;
  point(i: number, root: Vector3, tip: Vector3): void {
    root.toArray(this.at, i * 6);
    tip.toArray(this.at, i * 6 + 3);
  }
  done(): void {
    this.geometry.getAttribute('position').needsUpdate = true;
  }
  fade(much: number): void {
    const k = Math.max(0, much) * this.full;
    this.mesh.material.uniforms.much!.value = k;
    this.mesh.visible = k > 0;
  }
}
const props = new WeakMap<View, { ribbons: Ribbon[]; flash: Mesh<BufferGeometry, ShaderMaterial> }>();
/** Made once for each view, and used by everyone in turn. */
function propsOf(view: View) {
  let own = props.get(view);
  if (!own) {
    own = { ribbons: [new Ribbon(), new Ribbon()], flash: flashMesh() };
    own.flash.renderOrder = 9;
    for (const m of [...own.ribbons.map((r) => r.mesh), own.flash]) view.stageProp(m);
    props.set(view, own);
  }
  return own;
}
const ribbonsOf = (view: View) => propsOf(view).ribbons;

/** A burst of burning gas, on two sheets that cross: a torn tongue ahead, and a hot ball where it leaves the gun. */
function flashMesh(): Mesh<BufferGeometry, ShaderMaterial> {
  const g = new BufferGeometry();
  const at: number[] = [];
  const spot: number[] = [];
  for (const [y, z] of [[1, 0], [0, 1]] as const) {
    for (const [x, s] of [[-0.25, -1], [1, -1], [1, 1], [-0.25, -1], [1, 1], [-0.25, 1]] as const) {
      at.push(x * 0.75, s * y * 0.3, s * z * 0.3);
      spot.push(x, s);
    }
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('spot', new BufferAttribute(new Float32Array(spot), 2));
  return new Mesh(g, new ShaderMaterial({
    blending: AdditiveBlending, transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: { much: { value: 1 }, seed: { value: 0 }, tint: { value: new Vector3(1, 0.62, 0.24) } },
    vertexShader: 'attribute vec2 spot; varying vec2 at; void main() { at = spot; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float much, seed; uniform vec3 tint; varying vec2 at;
${NOISE}
void main() {
  float x = at.x;
  float torn = noise3(vec3(x * 5. - seed, at.y * 3., seed)) * .6 + noise3(vec3(x * 13. - seed * 3., at.y * 8., seed)) * .4;
  float wide = .75 * smoothstep(-.02, .22, x) * (1. - smoothstep(.25, 1., x)) + .04;
  float tongue = smoothstep(1., .0, abs(at.y) / (wide * (.35 + torn * 1.2))) * step(0., x) * (1. - smoothstep(.45, 1., x + torn * .35));
  float ball = exp(-dot(vec2(x * 1.15, at.y * .55), vec2(x * 1.15, at.y * .55)) * 30.);
  float k = (tongue * 1.1 + ball * 1.6) * much;
  gl_FragColor = vec4((tint * k + vec3(1., .9, .7) * k * k * .7), 1.);
}`,
  }));
}
/** The flash at the end of a gun, for a frame and a half. */
export function flash(view: View, at: Vector3 | (() => Vector3), way: Vector3, size = 1, tint: [number, number, number] = [1, 0.62, 0.24]): void {
  view.fired?.();
  const { flash: m } = propsOf(view);
  const where = typeof at === 'function' ? at : () => at;
  m.position.copy(where());
  m.quaternion.setFromUnitVectors(v1.set(1, 0, 0), v2.copy(way).normalize());
  m.rotateX(Math.random() * 6);
  m.material.uniforms.seed!.value = Math.random() * 50;
  (m.material.uniforms.tint!.value as Vector3).set(...tint);
  m.visible = true;
  void view.tween(85, (t) => {
    // Goes along with the gun.
    m.position.copy(where());
    m.scale.setScalar(size * (t < 0.6 ? 1 : 0.7));
    m.material.uniforms.much!.value = t < 0.6 ? 1 : 0.4;
    m.visible = t < 1;
  });
}

/** No longer ready to fire, or whatever else it kept standing like. */
export function endStance(view: View, id: string): void {
  const u = view.units.get(id);
  if (view.resume.delete(id) && u?.pose.held) standDown(view, u);
}
