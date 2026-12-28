/** Tools for hard and soft surfaces that hold up close by: skins over blended shapes, bevelled plates, turned metal, straps and hoses. */
import { type Matrix4, ShapeUtils, Vector2, Vector3 } from 'three';
import { atOnce, type Steps } from '../steps';

export const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** How finely everything is made. Below 1, bevels and small things get by with fewer points. */
export const grain = { fine: 1 };
const rough = () => grain.fine < 1;

/** Points, which way each faces, triangles, and how much of a sharp edge each point is on, where paint wears off first. */
export class Shape {
  p: number[] = [];
  n: number[] = [];
  e: number[] = [];
  i: number[] = [];
  get count() {
    return this.e.length;
  }
  point(v: Vector3, n?: Vector3, edge = 0): number {
    this.p.push(v.x, v.y, v.z);
    this.n.push(n?.x ?? 0, n?.y ?? 0, n?.z ?? 0);
    this.e.push(edge);
    return this.e.length - 1;
  }
  tri(a: number, b: number, c: number): void {
    this.i.push(a, b, c);
  }
  quad(a: number, b: number, c: number, d: number): void {
    this.i.push(a, b, c, a, c, d);
  }
  at(i: number, out = V(0, 0, 0)): Vector3 {
    return out.fromArray(this.p, i * 3);
  }
  /** Moves every point. Mirrored shapes stay the right way out. */
  move(m: Matrix4): this {
    const v = V(0, 0, 0);
    for (let i = 0; i < this.count; i++) {
      v.fromArray(this.p, i * 3).applyMatrix4(m).toArray(this.p, i * 3);
      v.fromArray(this.n, i * 3).transformDirection(m).toArray(this.n, i * 3);
    }
    if (m.determinant() < 0) this.flip(false);
    return this;
  }
  shift(x: number, y: number, z: number): this {
    for (let i = 0; i < this.p.length; i += 3) {
      this.p[i]! += x;
      this.p[i + 1]! += y;
      this.p[i + 2]! += z;
    }
    return this;
  }
  flip(normals = true): this {
    for (let i = 0; i < this.i.length; i += 3) [this.i[i], this.i[i + 1]] = [this.i[i + 1]!, this.i[i]!];
    if (normals) this.n = this.n.map((x) => -x);
    return this;
  }
  /** The same on the other side of the body. */
  mirror(): Shape {
    const s = new Shape();
    s.p = this.p.map((x, i) => (i % 3 === 2 ? -x : x));
    s.n = this.n.map((x, i) => (i % 3 === 2 ? -x : x));
    s.e = [...this.e];
    s.i = [...this.i];
    return s.flip(false);
  }
  add(o: Shape): this {
    const k = this.count;
    for (const x of o.p) this.p.push(x);
    for (const x of o.n) this.n.push(x);
    for (const x of o.e) this.e.push(x);
    for (const x of o.i) this.i.push(x + k);
    return this;
  }
  /** Big faces count for more, so that a flat plate stays flat up to its bevel. */
  shade(): this {
    const [a, b, c, n] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), new Float64Array(this.p.length)];
    for (let i = 0; i < this.i.length; i += 3) {
      const t = [this.i[i]!, this.i[i + 1]!, this.i[i + 2]!];
      this.at(t[0]!, a); this.at(t[1]!, b).sub(a); this.at(t[2]!, c).sub(a);
      b.cross(c);
      for (const k of t) { n[k * 3]! += b.x; n[k * 3 + 1]! += b.y; n[k * 3 + 2]! += b.z; }
    }
    for (let i = 0; i < this.count; i++) a.fromArray(n, i * 3).normalize().toArray(this.n, i * 3);
    return this;
  }
}

export type Field = (x: number, y: number, z: number) => number;
/** Blends two shapes into each other over about `k`. */
export const melt = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
/** A limb from one point to another that gets thinner. */
export function cone(a: Vector3, b: Vector3, from: number, to: number): Field {
  const [bx, by, bz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const l = bx * bx + by * by + bz * bz || 1e-9;
  return (x, y, z) => {
    const [px, py, pz] = [x - a.x, y - a.y, z - a.z];
    const t = clamp((px * bx + py * by + pz * bz) / l);
    return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (from + (to - from) * t);
  };
}
export const egg = (c: Vector3, rx: number, ry: number, rz: number): Field => {
  const r = Math.min(rx, ry, rz);
  return (x, y, z) => (Math.hypot((x - c.x) / rx, (y - c.y) / ry, (z - c.z) / rz) - 1) * r;
};
/** A smooth skin where a field is zero. Faces of which `hide` says that nobody ever sees them are left out. */
export const net = (f: Field, min: Vector3, max: Vector3, cell: number, hide?: (v: Vector3) => boolean): Shape => atOnce(netting(f, min, max, cell, hide));
export function* netting(f: Field, min: Vector3, max: Vector3, cell: number, hide?: (v: Vector3) => boolean): Steps<Shape> {
  const s = new Shape();
  const size = max.clone().sub(min);
  const [nx, ny, nz] = [Math.ceil(size.x / cell) + 1, Math.ceil(size.y / cell) + 1, Math.ceil(size.z / cell) + 1];
  const d = new Float32Array(nx * ny * nz);
  const id = (i: number, j: number, k: number) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) {
    if (k % 4 === 3) yield;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[id(i, j, k)] = f(min.x + i * cell, min.y + j * cell, min.z + k * cell);
  }
  const spot = new Int32Array(nx * ny * nz).fill(-1);
  const corner = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]] as const;
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const;
  const [v, n] = [V(0, 0, 0), V(0, 0, 0)];
  const e = cell * 0.3;
  const slope = (at: Vector3) => n.set(f(at.x + e, at.y, at.z) - f(at.x - e, at.y, at.z), f(at.x, at.y + e, at.z) - f(at.x, at.y - e, at.z), f(at.x, at.y, at.z + e) - f(at.x, at.y, at.z - e)).divideScalar(2 * e);
  const hidden: boolean[] = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (!i && !j && k % 3 === 2) yield;
    const at = corner.map(([a, b, c]) => d[id(i + a, j + b, k + c)]!);
    const inside = at.reduce((m, x) => m + (x < 0 ? 1 : 0), 0);
    if (!inside || inside === 8) continue;
    v.set(0, 0, 0);
    let many = 0;
    for (const [a, b] of edges) {
      if (at[a]! < 0 === at[b]! < 0) continue;
      const t = at[a]! / (at[a]! - at[b]!);
      const [p, q] = [corner[a]!, corner[b]!];
      v.x += mix(p[0], q[0], t); v.y += mix(p[1], q[1], t); v.z += mix(p[2], q[2], t);
      many++;
    }
    v.divideScalar(many);
    v.set(min.x + (i + v.x) * cell, min.y + (j + v.y) * cell, min.z + (k + v.z) * cell);
    for (let r = 0; r < 2; r++) {
      slope(v);
      v.addScaledVector(n, clamp(-f(v.x, v.y, v.z) / Math.max(0.2, n.lengthSq()), -cell / 2, cell / 2));
    }
    slope(v).normalize();
    spot[id(i, j, k)] = s.point(v, n);
    hidden.push(hide?.(v) ?? false);
  }
  const face = (a: number, b: number, c: number, e4: number, out: boolean) => {
    if (a < 0 || b < 0 || c < 0 || e4 < 0 || (hidden[a] && hidden[b] && hidden[c] && hidden[e4])) return;
    const q = out ? [a, b, c, e4] : [a, e4, c, b];
    const far = (m: number, o: number) => Math.hypot(s.p[m * 3]! - s.p[o * 3]!, s.p[m * 3 + 1]! - s.p[o * 3 + 1]!, s.p[m * 3 + 2]! - s.p[o * 3 + 2]!);
    if (far(q[0]!, q[2]!) <= far(q[1]!, q[3]!)) s.quad(q[0]!, q[1]!, q[2]!, q[3]!);
    else s.quad(q[1]!, q[2]!, q[3]!, q[0]!);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const here = d[id(i, j, k)]! < 0;
    if (here !== d[id(i + 1, j, k)]! < 0) face(spot[id(i, j - 1, k - 1)]!, spot[id(i, j, k - 1)]!, spot[id(i, j, k)]!, spot[id(i, j - 1, k)]!, here);
    if (here !== d[id(i, j + 1, k)]! < 0) face(spot[id(i - 1, j, k - 1)]!, spot[id(i - 1, j, k)]!, spot[id(i, j, k)]!, spot[id(i, j, k - 1)]!, here);
    if (here !== d[id(i, j, k + 1)]! < 0) face(spot[id(i - 1, j - 1, k)]!, spot[id(i, j - 1, k)]!, spot[id(i, j, k)]!, spot[id(i - 1, j, k)]!, here);
  }
  return tidy(s);
}
/** Without the points that no triangle uses. */
function tidy(s: Shape): Shape {
  const to = new Int32Array(s.count).fill(-1);
  const o = new Shape();
  for (const i of s.i) {
    if (to[i]! < 0) {
      to[i] = o.count;
      o.p.push(s.p[i * 3]!, s.p[i * 3 + 1]!, s.p[i * 3 + 2]!);
      o.n.push(s.n[i * 3]!, s.n[i * 3 + 1]!, s.n[i * 3 + 2]!);
      o.e.push(s.e[i]!);
    }
    o.i.push(to[i]!);
  }
  return o;
}

/** A block with its edges cut off, or if `r` is 0 not even that. */
function block(half: readonly [number, number, number], x: number, y: number, z: number, r: number): Shape {
  const s = new Shape();
  const o = V(x, y, z);
  /** A corner of a face, seen from the middle. */
  const spot = (axis: number, signs: readonly number[]) => {
    const p = signs.map((q, i) => q * (half[i]! - (i === axis ? 0 : r)));
    return V(p[0]!, p[1]!, p[2]!).add(o);
  };
  const face = (axis: number, sign: number) => { const n = [0, 0, 0]; n[axis] = sign; return V(n[0]!, n[1]!, n[2]!); };
  const right = (ids: number[], way: Vector3) => {
    const [a, b, c] = [s.at(ids[0]!), s.at(ids[1]!), s.at(ids[2]!)];
    if (b.sub(a).cross(c.sub(a)).dot(way) < 0) ids.reverse();
    if (ids.length === 4) s.quad(ids[0]!, ids[1]!, ids[2]!, ids[3]!);
    else s.tri(ids[0]!, ids[1]!, ids[2]!);
  };
  const turns = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  for (let axis = 0; axis < 3; axis++) for (const sign of [1, -1]) {
    const [a, b] = [(axis + 1) % 3, (axis + 2) % 3];
    const n = face(axis, sign);
    right(turns.map(([u, v]) => { const q = [0, 0, 0]; q[axis] = sign; q[a] = u; q[b] = v; return s.point(spot(axis, q), n, r ? 0.12 : 0.5); }), n);
  }
  if (!r) return s;
  for (let along = 0; along < 3; along++) for (const [u, v] of turns) {
    const [a, b] = [(along + 1) % 3, (along + 2) % 3];
    const at = (end: number, axis: number) => { const q = [0, 0, 0]; q[along] = end; q[a] = u; q[b] = v; return s.point(spot(axis, q), face(axis, axis === a ? u : v), 0.9); };
    right([at(-1, a), at(1, a), at(1, b), at(-1, b)], face(a, u).add(face(b, v)));
  }
  for (const i of [1, -1]) for (const j of [1, -1]) for (const k of [1, -1]) right([0, 1, 2].map((axis) => s.point(spot(axis, [i, j, k]), face(axis, [i, j, k][axis]!), 1)), V(i, j, k));
  return s;
}
/** A block with rounded edges. With `steps` 0 it is too small for anybody to see how they are made. */
export function brick(w: number, h: number, d: number, x: number, y: number, z: number, r = 0.008, steps = 1): Shape {
  const half = [w / 2, h / 2, d / 2] as const;
  r = Math.min(r, w / 2.05, h / 2.05, d / 2.05);
  if (!steps || rough()) return block(half, x, y, z, steps || grain.fine > 1.2 ? r * 0.8 : 0);
  const s = new Shape();
  const turns = Array.from({ length: steps + 1 }, (_, i) => Math.tan(((1 - i / steps) * Math.PI) / 4));
  const line = [...turns.map((t) => [-1, -t] as const), ...[...turns].reverse().map((t) => [1, t] as const)];
  for (let axis = 0; axis < 3; axis++) for (const sign of [1, -1]) {
    const [a, b] = [(axis + 1) % 3, (axis + 2) % 3];
    const ids = line.map(([sa, ta]) => line.map(([sb, tb]) => {
      const n = [0, 0, 0];
      n[axis] = sign; n[a] = ta; n[b] = tb;
      const dir = V(n[0]!, n[1]!, n[2]!).normalize();
      const p = [0, 0, 0];
      p[axis] = sign * (half[axis]! - r); p[a] = sa * (half[a]! - r); p[b] = sb * (half[b]! - r);
      return s.point(V(p[0]! + dir.x * r + x, p[1]! + dir.y * r + y, p[2]! + dir.z * r + z), dir, ta || tb ? 1 : 0.12);
    }));
    for (let i = 1; i < line.length; i++) for (let j = 1; j < line.length; j++) {
      const q = [ids[i - 1]![j - 1]!, ids[i]![j - 1]!, ids[i]![j]!, ids[i - 1]![j]!];
      if (sign > 0) s.quad(q[0]!, q[1]!, q[2]!, q[3]!);
      else s.quad(q[0]!, q[3]!, q[2]!, q[1]!);
    }
  }
  return s;
}

const across = (way: Vector3, hint?: Vector3) => {
  const h = hint ?? (Math.abs(way.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0));
  const u = h.clone().addScaledVector(way, -h.dot(way));
  return u.normalize();
};
/** Something turned on a lathe, from `a` towards `b`. The outline is how far out and how far along, from 0 to 1. Corners stay sharp. */
export function turned(a: Vector3, b: Vector3, outline: [out: number, along: number][], sides = 16, { flat = 1, hint }: { flat?: number; hint?: Vector3 } = {}): Shape {
  const s = new Shape();
  const way = b.clone().sub(a);
  const long = way.length();
  way.normalize();
  const u = across(way, hint);
  const w = way.clone().cross(u);
  // Each stretch faces outwards from the line between its ends.
  const faces = outline.slice(1).map(([r, t], i) => {
    const [r0, t0] = outline[i]!;
    const [dr, dt] = [r - r0, (t - t0) * long];
    const l = Math.hypot(dr, dt) || 1;
    return [dt / l, -dr / l] as const;
  });
  const ring = ([r, t]: [number, number], n: readonly [number, number], edge: number) => Array.from({ length: sides + 1 }, (_, i) => {
    const c = (i / sides) * Math.PI * 2;
    const [cu, cw] = [Math.cos(c), Math.sin(c) * flat];
    const p = a.clone().addScaledVector(way, t * long).addScaledVector(u, cu * r).addScaledVector(w, cw * r);
    return s.point(p, V(0, 0, 0).addScaledVector(u, cu * n[0]).addScaledVector(w, (Math.sin(c) * n[0]) / flat).addScaledVector(way, n[1]).normalize(), edge);
  });
  let before: number[] | null = null;
  outline.forEach((at, i) => {
    const [prev, next] = [faces[i - 1], faces[i]];
    const turn = prev && next ? prev[0] * next[0] + prev[1] * next[1] : 1;
    const out = prev && next ? prev[1] * next[0] - prev[0] * next[1] : 0;
    const edge = turn < 0.92 && out < 0 ? 1 : 0;
    const link = (ids: number[]) => {
      if (before) for (let k = 0; k < sides; k++) s.quad(before[k]!, before[k + 1]!, ids[k + 1]!, ids[k]!);
    };
    if (prev && next && turn > 0.55) {
      const [x, y] = [prev[0] + next[0], prev[1] + next[1]];
      const l = Math.hypot(x, y);
      const ids = ring(at, [x / l, y / l], edge);
      link(ids);
      before = ids;
    } else {
      if (prev) link(ring(at, prev, edge));
      if (next) before = ring(at, next, edge);
    }
  });
  return s;
}
/** A rounded rod or a can, which is what most turned things are. */
export const rod = (a: Vector3, b: Vector3, r: number, sides = 12, bevel = 0.2, to = r) => {
  const c = Math.min(0.49, (bevel * r) / a.distanceTo(b));
  return turned(a, b, [[0, 0], [r * (1 - bevel), 0], [r, c], [to, 1 - c], [to * (1 - bevel), 1], [0, 1]], sides);
};
/** The head of a bolt, `high` above `p`. */
export const stud = (p: Vector3, out: Vector3, r: number, high = 0.005): Shape => {
  const d = out.clone().normalize();
  return turned(p.clone().addScaledVector(d, -0.003), p.clone().addScaledVector(d, high), rough() ? [[r, 0], [r * 0.75, 1], [0, 1]] : [[r, 0], [r, 0.65], [r * 0.7, 1], [0, 1]], rough() ? 6 : 8);
};
/** A ring that lies square to `way`. */
export function hoop(c: Vector3, way: Vector3, r: number, thick: number, sides = 20, around = 6, { flat = 1, tall = 1, hint }: { flat?: number; tall?: number; hint?: Vector3 } = {}): Shape {
  const s = new Shape();
  way = way.clone().normalize();
  const u = across(way, hint);
  const w = way.clone().cross(u);
  for (let i = 0; i < sides; i++) for (let j = 0; j < around; j++) {
    const [a, b] = [(i / sides) * Math.PI * 2, (j / around) * Math.PI * 2];
    const out = V(0, 0, 0).addScaledVector(u, Math.cos(a)).addScaledVector(w, Math.sin(a) * flat);
    const p = c.clone().addScaledVector(out, r + Math.cos(b) * thick).addScaledVector(way, Math.sin(b) * thick * tall);
    s.point(p, out.clone().multiplyScalar(Math.cos(b)).addScaledVector(way, Math.sin(b) / tall).normalize(), Math.max(0, Math.cos(b)) * 0.55);
  }
  for (let i = 0; i < sides; i++) for (let j = 0; j < around; j++) {
    const [i1, j1] = [(i + 1) % sides, (j + 1) % around];
    s.quad(i * around + j, i1 * around + j, i1 * around + j1, i * around + j1);
  }
  return s;
}

const curve = (pts: Vector3[], t: number) => {
  const x = t * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(x));
  const k = x - i;
  const [p, q, r, s] = [pts[Math.max(0, i - 1)]!, pts[i]!, pts[i + 1]!, pts[Math.min(pts.length - 1, i + 2)]!];
  const c = (a: number, b: number, d: number, e: number) => 0.5 * (2 * b + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k * k * k);
  return V(c(p.x, q.x, r.x, s.x), c(p.y, q.y, r.y, s.y), c(p.z, q.z, r.z, s.z));
};
/** A hose or a cable through points. `r` may depend on how far along it is. */
export function hose(pts: Vector3[], r: number | ((t: number) => number), sides = 8, steps = 12): Shape {
  const s = new Shape();
  const path = Array.from({ length: steps + 1 }, (_, i) => curve(pts, i / steps));
  let u: Vector3 | null = null;
  path.forEach((p, i) => {
    const way = path[Math.min(steps, i + 1)]!.clone().sub(path[Math.max(0, i - 1)]!).normalize();
    u = across(way, u ?? undefined);
    const w = way.clone().cross(u);
    const [a, b, c] = [-1, 0, 1].map((k) => (typeof r === 'number' ? r : r(clamp((i + k) / steps)))) as [number, number, number];
    const steep = (c - a) / Math.max(1e-6, path[Math.min(steps, i + 1)]!.distanceTo(path[Math.max(0, i - 1)]!));
    for (let j = 0; j < sides; j++) {
      const q = (j / sides) * Math.PI * 2;
      const out = V(0, 0, 0).addScaledVector(u, Math.cos(q)).addScaledVector(w, Math.sin(q));
      s.point(p.clone().addScaledVector(out, b), out.addScaledVector(way, -steep).normalize(), b > (a + c) / 2 + 1e-6 ? 0.8 : 0);
    }
  });
  for (let i = 0; i < steps; i++) for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides;
    s.quad(i * sides + j, i * sides + k, (i + 1) * sides + k, (i + 1) * sides + j);
  }
  return s;
}

/** A strap, belt or raised rim along a surface: `out` says which way that faces at each point. */
export function strap(path: { p: Vector3; out: Vector3 }[], wide: number, thick: number, { closed = false, round = 0.35 }: { closed?: boolean; round?: number } = {}): Shape {
  const s = new Shape();
  const n = path.length;
  const b = Math.min(wide * 0.3, thick) * round * 2;
  const cut: [number, number, number][] = rough() ? [[-wide / 2, -thick * 0.5, 0.8], [-wide / 2 + b * 0.5, thick, 0.5], [wide / 2 - b * 0.5, thick, 0.5], [wide / 2, -thick * 0.5, 0.8]]
    : [[-wide / 2, -thick * 0.6, 0.3], [-wide / 2, thick * 0.55, 1], [-wide / 2 + b, thick, 0.8], [wide / 2 - b, thick, 0.8], [wide / 2, thick * 0.55, 1], [wide / 2, -thick * 0.6, 0.3]];
  path.forEach(({ p, out }, i) => {
    const way = path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]!.p.clone().sub(path[closed ? (i + n - 1) % n : Math.max(0, i - 1)]!.p).normalize();
    const side = out.clone().cross(way).normalize();
    const up = way.clone().cross(side);
    for (const [x, y, e] of cut) s.point(p.clone().addScaledVector(side, x).addScaledVector(up, y), undefined, e);
  });
  const m = cut.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < m - 1; j++) {
    const k = (i + 1) % n;
    s.quad(i * m + j, k * m + j, k * m + j + 1, i * m + j + 1);
  }
  if (!closed) for (const [i, turn] of [[0, 1], [n - 1, -1]] as const) for (let j = 1; j < m - 1; j++) {
    if (turn > 0) s.tri(i * m, i * m + j, i * m + j + 1);
    else s.tri(i * m, i * m + j + 1, i * m + j);
  }
  return s.shade();
}

export interface Plating {
  /** Points along and across, without those of the bevel. */
  nu?: number;
  nv?: number;
  thick?: number;
  /** How wide the bevel is. */
  bevel?: number;
  /** 0 has square corners and 1 is round. */
  round?: number;
  /** Goes this far into what it lies on. */
  sink?: number;
  /** Roughly which way it faces, in case across and along are the other way round. */
  out?: Vector3;
  /** Seen from behind as well. */
  back?: boolean;
}
/** A plate over a curved surface, with thickness and a bevel all round. `where` takes -1 to 1 both ways. */
export function plating(where: (u: number, v: number) => Vector3, { nu = 6, nv = 5, thick = 0.014, bevel = 0.007, round = 0.35, sink = 0.006, back = false, out }: Plating = {}): Shape {
  if (out) {
    const [a, b, c] = [where(0, 0), where(0.05, 0), where(0, 0.05)];
    if (b.sub(a).cross(c.sub(a)).dot(out) < 0) {
      const as = where;
      where = (u, v) => as(-u, v);
    }
  }
  const s = new Shape();
  const bent = (u: number, v: number) => where(u * Math.sqrt(1 - (round * v * v) / 2), v * Math.sqrt(1 - (round * u * u) / 2));
  const middle = bent(0, 0);
  const [lu, lv] = [middle.distanceTo(bent(0.9, 0)) / 0.9, middle.distanceTo(bent(0, 0.9)) / 0.9];
  let rims = 0;
  type Line = [at: number, high: number, edge: number];
  const lines = (n: number, l: number): Line[] => {
    const b = Math.min(0.4, bevel / l);
    const rim: Line[] = !rough() ? [[-1, -sink, 0.4], [-1, thick * 0.6, 1], [-1 + b * 0.35, thick * 0.9, 1], [-1 + b, thick, 0.5]]
      : [[-1, -sink, 1], [-1 + b * 0.55, thick, 0.62]];
    rims = rim.length;
    const inner: Line[] = Array.from({ length: Math.max(0, n - 1) }, (_, i) => [mix(-1 + b, 1 - b, (i + 1) / n), thick, 0]);
    return [...rim, ...inner, ...rim.map(([a, h, e]): Line => [-a, h, e]).reverse()];
  };
  const [us, vs] = [lines(nu, lu), lines(nv, lv)];
  const face = (u: number, v: number) => {
    const e = 0.02;
    const c = (x: number) => clamp(x, -1, 1);
    const du = bent(c(u + e), v).sub(bent(c(u - e), v));
    return du.cross(bent(u, c(v + e)).sub(bent(u, c(v - e)))).normalize();
  };
  const ids = us.map(([u, hu, eu], a) => vs.map(([v, hv, ev], b) => {
    const p = bent(u, v).addScaledVector(face(clamp(u, -0.97, 0.97), clamp(v, -0.97, 0.97)), Math.min(hu, hv));
    const rim = a < rims || b < rims || a >= us.length - rims || b >= vs.length - rims;
    return s.point(p, undefined, rim ? Math.max(eu, ev) : 0);
  }));
  for (let i = 1; i < us.length; i++) for (let j = 1; j < vs.length; j++) s.quad(ids[i - 1]![j - 1]!, ids[i]![j - 1]!, ids[i]![j]!, ids[i - 1]![j]!);
  s.shade();
  if (back) {
    const b = new Shape();
    const [n, m] = [Math.max(2, Math.ceil(nu / 2)), Math.max(2, Math.ceil(nv / 2))];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const [u, v] = [mix(-1, 1, i / n), mix(-1, 1, j / m)];
      b.point(bent(u, v).addScaledVector(face(clamp(u, -0.97, 0.97), clamp(v, -0.97, 0.97)), -sink * 0.9));
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.quad(i * (m + 1) + j, i * (m + 1) + j + 1, (i + 1) * (m + 1) + j + 1, (i + 1) * (m + 1) + j);
    s.add(b.shade());
  }
  return s;
}

/** A flat shape cut out of a plate, in x and y, with its edges ground down by `bevel` over `slope`. With `slope` nearly as much as the thickness it is a blade. */
export function cut(outline: [number, number][], thick: number, bevel: number, slope = bevel, z = 0): Shape {
  const s = new Shape();
  let pts = outline.map(([x, y]) => new Vector2(x, y));
  if (ShapeUtils.area(pts) < 0) pts = pts.reverse();
  const n = pts.length;
  const inner = pts.map((p, i) => {
    const [a, b] = [pts[(i + n - 1) % n]!, pts[(i + 1) % n]!];
    const [d1, d2] = [p.clone().sub(a).normalize(), b.clone().sub(p).normalize()];
    const [n1, n2] = [new Vector2(-d1.y, d1.x), new Vector2(-d2.y, d2.x)];
    const m = n1.clone().add(n2).normalize();
    return p.clone().addScaledVector(m, bevel / Math.max(0.45, m.dot(n1)));
  });
  const flat = ShapeUtils.triangulateShape(inner, []);
  const half = thick / 2;
  for (const side of [1, -1]) {
    const up = V(0, 0, side);
    const k = s.count;
    for (const p of inner) s.point(V(p.x, p.y, z + side * half), up, 0.15);
    for (const [a, b, c] of flat) side > 0 ? s.tri(k + a!, k + b!, k + c!) : s.tri(k + a!, k + c!, k + b!);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const way = pts[j]!.clone().sub(pts[i]!).normalize();
      const face = V(way.y * slope, -way.x * slope, side * bevel).normalize();
      const q = [inner[i]!, pts[i]!, pts[j]!, inner[j]!].map((p, m) => s.point(V(p.x, p.y, z + side * (m === 0 || m === 3 ? half : half - slope)), face, m === 0 || m === 3 ? 0.5 : 1));
      side > 0 ? s.quad(q[0]!, q[1]!, q[2]!, q[3]!) : s.quad(q[0]!, q[3]!, q[2]!, q[1]!);
    }
  }
  if (half - slope > 1e-4) for (let i = 0; i < n; i++) {
    const [a, b] = [pts[i]!, pts[(i + 1) % n]!];
    const way = b.clone().sub(a).normalize();
    const out = V(way.y, -way.x, 0);
    const h = half - slope;
    s.quad(s.point(V(a.x, a.y, z - h), out, 0.8), s.point(V(b.x, b.y, z - h), out, 0.8), s.point(V(b.x, b.y, z + h), out, 0.8), s.point(V(a.x, a.y, z + h), out, 0.8));
  }
  return s;
}
/** Rounded corners for an outline: each is replaced by a few points. */
export function soften(outline: [number, number][], r: number, steps = 2): [number, number][] {
  const n = outline.length;
  if (rough()) steps = 1;
  return outline.flatMap((p, i): [number, number][] => {
    const [a, b] = [outline[(i + n - 1) % n]!, outline[(i + 1) % n]!];
    const [da, db] = [Math.hypot(a[0] - p[0], a[1] - p[1]), Math.hypot(b[0] - p[0], b[1] - p[1])];
    const [ka, kb] = [Math.min(0.45, r / da), Math.min(0.45, r / db)];
    const [s, e] = [[mix(p[0], a[0], ka), mix(p[1], a[1], ka)], [mix(p[0], b[0], kb), mix(p[1], b[1], kb)]] as const;
    return Array.from({ length: steps + 1 }, (_, k) => {
      const t = k / steps;
      const f = (m: 0 | 1) => (1 - t) ** 2 * s[m]! + 2 * t * (1 - t) * p[m] + t * t * e[m]!;
      return [f(0), f(1)];
    });
  });
}
