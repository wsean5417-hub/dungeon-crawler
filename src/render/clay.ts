/** Tools for modelling living things and cloth: tubes that swell and bend, sheets with folds, and pushed and pulled lumps. */
import { BufferAttribute, BufferGeometry, Color, SphereGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { dice } from '../engine/random';
import { type Part, type Stuff, V } from './real';

/** Middle, half its width (towards z, or x for a tube along z), and half its thickness if that differs. */
export type Ring = [x: number, y: number, z: number, wide: number, thick?: number];
interface LoftOptions {
  /** Points round each ring, and rings between the given ones. */
  sides?: number;
  fine?: number;
  ends?: 'round' | 'flat';
  /** Open at both ends, with walls this thick. */
  hollow?: number;
  /** Pushes a point in or out. Upright, angle 0 is towards z and a quarter turn is the front. `t` goes from 0 to 1 along it. */
  shape?: (angle: number, t: number) => number;
}

/** Below 1, everything here is made of fewer points than asked for. The one place to trade looks for speed. */
const DETAIL = 0.75;
const fewer = (n: number, least: number) => Math.max(Math.min(n, least), Math.round(n * DETAIL));

const smooth = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** A smooth skin over rings: limbs, bodies, horns, coats. */
export function loft(rings: Ring[], { sides: wanted = 12, fine: between = 3, ends = 'round', hollow = 0, shape }: LoftOptions = {}): BufferGeometry {
  const sides = fewer(wanted, 5);
  const fine = fewer(between, 3);
  const full = rings.map(([x, y, z, a, b]) => [x, y, z, a, b ?? a]);
  const path: number[][] = [];
  const last = full.length - 1;
  for (let i = 0; i < last; i++) {
    const [p, q, r, s] = [full[Math.max(0, i - 1)]!, full[i]!, full[i + 1]!, full[Math.min(last, i + 2)]!];
    for (let k = 0; k < fine; k++) path.push(q.map((_, n) => smooth(p[n]!, q[n]!, r[n]!, s[n]!, k / fine)));
  }
  path.push(full[last]!);
  const mids = path.map((p) => V(p[0]!, p[1]!, p[2]!));
  // Rings are lined up with an axis the tube never runs along: z if possible.
  const along = (axis: Vector3) => Math.max(...mids.slice(1).map((m, i) => { const d = m.clone().sub(mids[i]!); return Math.abs(d.dot(axis)) / (d.length() || 1); }));
  const axes = [V(0, 0, 1), V(1, 0, 0), V(0, 1, 0)];
  const worst = axes.map(along);
  const steady = worst[0]! < 0.85;
  const across = steady ? axes[0]! : axes[worst.indexOf(Math.min(...worst))]!;
  const spots: number[] = [];
  const faces: number[] = [];
  let count = 0;
  const point = (v: Vector3) => (spots.push(v.x, v.y, v.z), count++);
  let side = across.clone();
  const frames = mids.map((m, i) => {
    const t = mids[Math.min(i + 1, mids.length - 1)]!.clone().sub(mids[Math.max(0, i - 1)]!).normalize();
    // Otherwise each carries on from the one before, so that nothing twists.
    const next = steady ? across : side;
    side = next.clone().addScaledVector(t, -next.dot(t)).normalize();
    return { m, t, side, up: t.clone().cross(side) };
  });
  const ring = (i: number, along: number, scale: number, less = 0) => {
    const { m, t, side, up } = frames[i]!;
    const [, , , a, b] = path[i]!;
    return Array.from({ length: sides }, (_, j) => {
      const angle = (j / sides) * Math.PI * 2;
      const s = scale * (shape ? shape(angle, i / (path.length - 1)) : 1);
      return point(m.clone().addScaledVector(t, along).addScaledVector(side, Math.cos(angle) * Math.max(0.001, a! * s - less)).addScaledVector(up, Math.sin(angle) * Math.max(0.001, b! * s - less)));
    });
  };
  const stitch = (a: number[], b: number[]) => a.forEach((p, j) => {
    const k = (j + 1) % sides;
    faces.push(p, a[k]!, b[j]!, a[k]!, b[k]!, b[j]!);
  });
  const all: number[][] = [];
  const end = path.length - 1;
  if (hollow) {
    // Down the outside, and back up the inside.
    for (let i = 0; i <= end; i++) all.push(ring(i, 0, 1));
    for (let i = end; i >= 0; i--) all.push(ring(i, 0, 1, hollow));
    all.push(all[0]!);
  } else {
    const deep = (i: number) => Math.min(path[i]![3]!, path[i]![4]!);
    const round = ends === 'round';
    // Small ends need few points.
    const capsOf = (i: number) => (!round ? [] : deep(i) < 0.012 ? [90] : deep(i) < 0.045 ? [88, 45] : [85, 55, 27]);
    const rad = Math.PI / 180;
    if (!round) all.push(ring(0, 0, 0.001), ring(0, 0, 1));
    for (const c of capsOf(0)) all.push(ring(0, -deep(0) * Math.sin(c * rad), Math.cos(c * rad)));
    for (let i = 0; i <= end; i++) all.push(ring(i, 0, 1));
    for (const c of capsOf(end).reverse()) all.push(ring(end, deep(end) * Math.sin(c * rad), Math.cos(c * rad)));
    if (!round) all.push(ring(end, 0, 1), ring(end, 0, 0.001));
  }
  for (let i = 1; i < all.length; i++) {
    // A sharp edge: the flat end and the side do not share points.
    if (!hollow && ends === 'flat' && (i === 2 || i === all.length - 2)) continue;
    stitch(all[i - 1]!, all[i]!);
  }
  return finish(spots, faces);
}
function finish(spots: number[], faces: number[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}

/** A tube through points, from one thickness to another. */
export const tube = (points: Vector3[], from: number, to: number, sides = 8, fine = 3) =>
  loft(points.map((p, i): Ring => [p.x, p.y, p.z, from + ((to - from) * i) / (points.length - 1)]), { sides, fine });

/** Cloth, wings and leaves: a sheet with two sides. `where` takes 0 to 1 both ways. */
export function sheet(where: (u: number, v: number) => Vector3, nu: number, nv: number, thick = 0.008): BufferGeometry {
  const spots: number[] = [];
  const faces: number[] = [];
  const id = (i: number, j: number, back: number) => 2 * (i * (nv + 1) + j) + back;
  const e = 0.004;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const [u, v] = [i / nu, j / nv];
    const p = where(u, v);
    const du = where(Math.min(1, u + e), v).sub(where(Math.max(0, u - e), v));
    const dv = where(u, Math.min(1, v + e)).sub(where(u, Math.max(0, v - e)));
    const n = du.cross(dv).normalize().multiplyScalar(thick / 2);
    spots.push(p.x + n.x, p.y + n.y, p.z + n.z, p.x - n.x, p.y - n.y, p.z - n.z);
  }
  const quad = (a: number, b: number, c: number, d: number) => faces.push(a, b, c, a, c, d);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    quad(id(i, j, 0), id(i + 1, j, 0), id(i + 1, j + 1, 0), id(i, j + 1, 0));
    quad(id(i, j, 1), id(i, j + 1, 1), id(i + 1, j + 1, 1), id(i + 1, j, 1));
  }
  for (let i = 0; i < nu; i++) {
    quad(id(i, 0, 0), id(i, 0, 1), id(i + 1, 0, 1), id(i + 1, 0, 0));
    quad(id(i, nv, 0), id(i + 1, nv, 0), id(i + 1, nv, 1), id(i, nv, 1));
  }
  for (let j = 0; j < nv; j++) {
    quad(id(0, j, 0), id(0, j + 1, 0), id(0, j + 1, 1), id(0, j, 1));
    quad(id(nu, j, 0), id(nu, j, 1), id(nu, j + 1, 1), id(nu, j + 1, 0));
  }
  return finish(spots, faces);
}

/** A thumb pressed in or pulled out: where, how wide, how far, and which way if not straight out. */
export type Bump = [x: number, y: number, z: number, wide: number, far: number, way?: Vector3];
/** A ball of clay, in its own middle, pushed into shape. `front` puts more points on the side facing x. */
export function lump(size: [number, number, number], bumps: Bump[], { around = 32, up = 22, front = 1, before }: { around?: number; up?: number; front?: number; before?: (p: Vector3) => void } = {}): BufferGeometry {
  const raw = new SphereGeometry(1, fewer(around, 10), fewer(up, 8));
  const p = raw.getAttribute('position');
  const v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    if (front !== 1) {
      const flat = Math.hypot(v.x, v.z);
      const s = Math.atan2(v.z, v.x) / Math.PI;
      const a = Math.PI * Math.sign(s) * Math.abs(s) ** front;
      v.x = flat * Math.cos(a);
      v.z = flat * Math.sin(a);
    }
    before?.(v);
    p.setXYZ(i, v.x * size[0], v.y * size[1], v.z * size[2]);
  }
  raw.deleteAttribute('uv');
  raw.deleteAttribute('normal');
  const g = mergeVertices(raw, 1e-5);
  push(g, bumps);
  return g;
}
export function push(g: BufferGeometry, bumps: Bump[]): BufferGeometry {
  g.computeVertexNormals();
  const p = g.getAttribute('position');
  const normals = g.getAttribute('normal');
  const [v, n] = [V(0, 0, 0), V(0, 0, 0)];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const to = v.clone();
    n.fromBufferAttribute(normals, i);
    for (const [x, y, z, wide, far, way] of bumps) {
      const d = ((v.x - x) ** 2 + (v.y - y) ** 2 + (v.z - z) ** 2) / (wide * wide);
      if (d < 6) to.addScaledVector(way ?? n, far * Math.exp(-d * 1.4));
    }
    p.setXYZ(i, to.x, to.y, to.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Locks of hair all over a shape, following its surface and drooping. `where` leaves out bare places. */
export function fur(g: BufferGeometry, count: number, long: number, thick: number, droop = 0.6, where: (p: Vector3) => boolean = () => true): BufferGeometry {
  g.computeVertexNormals();
  const [p, normals] = [g.getAttribute('position'), g.getAttribute('normal')];
  const roll = dice(count);
  const spots: number[] = [];
  const faces: number[] = [];
  const [v, n] = [V(0, 0, 0), V(0, 0, 0)];
  for (let i = 0, tries = 0; i < count && tries < count * 6; tries++) {
    const k = roll(p.count);
    v.fromBufferAttribute(p, k);
    n.fromBufferAttribute(normals, k);
    if (!where(v)) continue;
    i++;
    const size = 0.7 + roll(60) / 100;
    const way = n.clone().multiplyScalar(0.45).add(V((roll(40) - 20) / 100, -droop, (roll(40) - 20) / 100)).normalize();
    const side = way.clone().cross(n).normalize();
    if (side.length() < 0.5) side.set(0, 0, 1);
    const up = side.clone().cross(way);
    const root = v.clone().addScaledVector(n, -thick * 0.5);
    const mid = root.clone().addScaledVector(way, long * size * 0.5).addScaledVector(n, thick * 0.8);
    const tip = root.clone().addScaledVector(way, long * size);
    const at = spots.length / 3;
    for (const [c, r] of [[root, thick], [mid, thick * 0.75]] as const) for (const a of [0, 2.09, 4.19]) spots.push(...c.clone().addScaledVector(side, Math.cos(a) * r * size).addScaledVector(up, Math.sin(a) * r * size * 0.7).toArray());
    spots.push(...tip.toArray());
    for (const j of [0, 1, 2]) { const m = (j + 1) % 3; faces.push(at + j, at + 3 + j, at + m, at + m, at + 3 + j, at + 3 + m, at + 3 + j, at + 6, at + 3 + m); }
  }
  return finish(spots, faces);
}

const shades = new Map<string, Color>();
const shade = (hex: string) => shades.get(hex) ?? (shades.set(hex, new Color(hex)), shades.get(hex)!);
/** Colours each point by hand: the first colour, with others laid over it by as much as each function says, from 0 to 1. */
export function paint(g: BufferGeometry, base: string, ...coats: [string, (p: Vector3) => number][]): BufferGeometry {
  const p = g.getAttribute('position');
  const out = new Float32Array(p.count * 3);
  const [c, v] = [new Color(), V(0, 0, 0)];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.copy(shade(base));
    for (const [hex, much] of coats) c.lerp(shade(hex), Math.min(1, Math.max(0, much(v))));
    c.toArray(out, i * 3);
  }
  g.setAttribute('color', new BufferAttribute(out, 3));
  return g;
}
/** 1 at a spot, fading to 0 at `wide` from it. */
export const near = (x: number, y: number, z: number, wide: number) => (p: Vector3) => 1 - Math.hypot(p.x - x, p.y - y, p.z - z) / wide;
export const step = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Marks a part as one that moves by itself: a wing, a leg or a blade. */
export const loose = ([color, rough, metal, shine, bump]: Stuff): Stuff => [color, rough, metal, shine, -Math.max(0.01, bump)];
export const both = (make: (s: number) => Part[]): Part[] => [...make(1), ...make(-1)];
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** As in `real.ts`, with a third of the points: these models have many small parts. */
export const slab = (w: number, h: number, d: number, x: number, y: number, z: number, r = 0.02) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)).translate(x, y, z);
