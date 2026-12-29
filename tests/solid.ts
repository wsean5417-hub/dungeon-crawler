import { type BufferGeometry, Matrix4, Vector3 } from 'three';

/** What bones have done to a point, and back from there. */
export type Bones = readonly Matrix4[];
/** Edges of the little cubes everything is measured in. */
const CELL = 0.0125;

/**
 * How deep a point is in something, looked up in little cubes that are filled once. Models are made of many pieces that
 * overlap, and cloth ends where a plate covers it, so a cube counts as inside if ways in and out say so along two of three
 * directions. Each cube goes along with the bone of the surface next to it.
 */
export class Solid {
  private readonly low = new Vector3();
  private readonly size: [number, number, number];
  private readonly deep: Float32Array;
  private readonly bone: Uint8Array;
  readonly bones: number[];

  /** `skip` leaves out what goes along with these bones. */
  constructor(g: BufferGeometry, skip: readonly number[] = []) {
    const [p, order, b] = [g.getAttribute('position'), g.index, g.getAttribute('bone')];
    const mine = (i: number) => (b ? Math.round(b.getZ(i) > 0.5 ? b.getY(i) : b.getX(i)) : 0);
    const n = (order ?? p).count;
    const sides: number[][] = [];
    const [lo, hi] = [new Vector3(Infinity, Infinity, Infinity), new Vector3(-Infinity, -Infinity, -Infinity)];
    const v = new Vector3();
    const near: number[] = [];
    for (let i = 0; i < n; i += 3) {
      const ids = [0, 1, 2].map((k) => (order ? order.getX(i + k) : i + k));
      if (ids.some((k) => skip.includes(mine(k)))) continue;
      sides.push(ids.flatMap((k) => { v.fromBufferAttribute(p, k); lo.min(v); hi.max(v); return v.toArray(); }));
      near.push(mine(ids[0]!));
    }
    this.low.copy(lo).addScalar(-CELL * 1.5);
    const size = (this.size = [0, 1, 2].map((k) => Math.ceil((hi.getComponent(k) - lo.getComponent(k)) / CELL) + 3) as [number, number, number]);
    const [nx, ny, nz] = size;
    const all = nx * ny * nz;
    const votes = new Uint8Array(all);
    const step = [ny * nz, nz, 1];
    const from = this.low.toArray();
    for (let axis = 0; axis < 3; axis++) {
      const [u, w] = [(axis + 1) % 3, (axis + 2) % 3];
      const ways: [at: number, turn: number][][] = Array.from({ length: size[u]! * size[w]! });
      for (const t of sides) {
        // A little off the middle, so that no line runs along an edge.
        const at = (k: number, c: number) => (t[k * 3 + c]! - from[c]!) / CELL - (c === u ? 0.5031 : c === w ? 0.4967 : 0.5);
        const [au, aw, bu, bw, cu, cw] = [at(0, u), at(0, w), at(1, u), at(1, w), at(2, u), at(2, w)];
        const area = (bu - au) * (cw - aw) - (cu - au) * (bw - aw);
        if (Math.abs(area) < 1e-9) continue;
        for (let i = Math.max(0, Math.ceil(Math.min(au, bu, cu))); i <= Math.max(au, bu, cu); i++) for (let j = Math.max(0, Math.ceil(Math.min(aw, bw, cw))); j <= Math.max(aw, bw, cw); j++) {
          const k1 = ((i - au) * (cw - aw) - (cu - au) * (j - aw)) / area;
          const k2 = ((bu - au) * (j - aw) - (i - au) * (bw - aw)) / area;
          if (k1 < 0 || k2 < 0 || k1 + k2 > 1) continue;
          (ways[i * size[w]! + j] ??= []).push([at(0, axis) + k1 * (at(1, axis) - at(0, axis)) + k2 * (at(2, axis) - at(0, axis)), Math.sign(area)]);
        }
      }
      ways.forEach((list, k) => {
        list?.sort((a, b) => a[0] - b[0]);
        const [i, j] = [Math.floor(k / size[w]!), k % size[w]!];
        let turns = 0;
        for (let m = 0; m < (list?.length ?? 0) - 1; m++) {
          turns += list![m]![1];
          if (turns) for (let c = Math.max(0, Math.ceil(list![m]![0])); c <= Math.min(size[axis]! - 1, list![m + 1]![0]); c++) votes[c * step[axis]! + i * step[u]! + j * step[w]!]!++;
        }
      });
    }
    // From the surface inwards, always remembering the nearest point of it.
    const place = (i: number, out: Vector3) => out.set(Math.floor(i / step[0]!), Math.floor(i / nz) % ny, i % nz).addScalar(0.5).multiplyScalar(CELL).add(this.low);
    this.deep = new Float32Array(all);
    this.bone = new Uint8Array(all);
    const points: Vector3[] = [];
    const owner: number[] = [];
    const nearest = new Int32Array(all).fill(-1);
    const far = new Float32Array(all).fill(Infinity);
    const cell = (q: Vector3) => { const [i, j, k] = [0, 1, 2].map((c) => Math.floor((q.getComponent(c) - from[c]!) / CELL)) as [number, number, number]; return i * step[0]! + j * nz + k; };
    const [a, bb, c] = [new Vector3(), new Vector3(), new Vector3()];
    sides.forEach((t, k) => {
      a.fromArray(t, 0); bb.fromArray(t, 3); c.fromArray(t, 6);
      const m = Math.max(1, Math.ceil(Math.max(a.distanceTo(bb), bb.distanceTo(c), c.distanceTo(a)) / (CELL * 0.9)));
      for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { points.push(new Vector3().copy(a).multiplyScalar((m - i - j) / m).addScaledVector(bb, i / m).addScaledVector(c, j / m)); owner.push(near[k]!); }
    });
    // Only what can be seen from outside is a surface.
    let edge: number[] = [];
    points.forEach((q, k) => {
      const i = cell(q);
      const d = place(i, v).distanceTo(q);
      if (d >= far[i]!) return;
      if (nearest[i]! < 0) edge.push(i);
      far[i] = d; nearest[i] = k;
    });
    const inside = (i: number) => votes[i]! >= 2;
    const around = [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => [-1, 0, 1].map((k) => i * step[0]! + j * nz + k))).filter(Boolean);
    const open = (i: number) => around.some((s) => i + s >= 0 && i + s < all && !inside(i + s));
    edge = edge.filter((i) => { if (!inside(i) || open(i)) return true; nearest[i] = -1; far[i] = Infinity; return false; });
    while (edge.length) {
      const next: number[] = [];
      for (const i of edge) for (const s of around) {
        const o = i + s;
        if (o < 0 || o >= all || !inside(o)) continue;
        const d = place(o, v).distanceTo(points[nearest[i]!]!);
        if (d < far[o]! - 1e-6) { far[o] = d; nearest[o] = nearest[i]!; next.push(o); }
      }
      edge = [...new Set(next)];
    }
    for (let i = 0; i < all; i++) if (nearest[i]! >= 0) {
      if (inside(i)) this.deep[i] = far[i]!;
      this.bone[i] = owner[nearest[i]!]!;
    }
    this.bones = [...new Set(owner)];
  }
  /** How deep this is in it, as it was drawn, for the parts that go along with this bone. */
  at(v: Vector3, bone = 0): number {
    const { low, size, deep } = this;
    const [i, j, k] = [Math.floor((v.x - low.x) / CELL), Math.floor((v.y - low.y) / CELL), Math.floor((v.z - low.z) / CELL)];
    if (i < 0 || j < 0 || k < 0 || i >= size[0] || j >= size[1] || k >= size[2]) return 0;
    const c = (i * size[1] + j) * size[2] + k;
    return this.bone[c] === bone ? deep[c]! : 0;
  }
}

/** Points all over a thing, no further apart than that. */
export function skinOf(g: BufferGeometry, apart = 0.022): Vector3[] {
  const [p, order] = [g.getAttribute('position'), g.index];
  const out = new Map<string, Vector3>();
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let i = 0; i < (order ?? p).count; i += 3) {
    [a, b, c].forEach((v, k) => v.fromBufferAttribute(p, order ? order.getX(i + k) : i + k));
    const m = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / apart));
    for (let x = 0; x <= m; x++) for (let y = 0; y <= m - x; y++) {
      const v = new Vector3().copy(a).multiplyScalar((m - x - y) / m).addScaledVector(b, x / m).addScaledVector(c, y / m);
      const key = [v.x, v.y, v.z].map((q) => Math.round(q / (apart * 0.7))).join();
      if (!out.has(key)) out.set(key, v);
    }
  }
  return [...out.values()];
}

const [to, back, v] = [new Matrix4(), new Matrix4(), new Vector3()];
/** The deepest of those points, and what it is in. `thing` and `bones` say where both are now. */
export function deepest(points: readonly Vector3[], thing: Matrix4, solid: Solid, bones: Bones, skip: (bone: number) => boolean = () => false): { deep: number; bone: number; at: Vector3 | null } {
  let [deep, bone, at]: [number, number, Vector3 | null] = [0, -1, null];
  for (const i of solid.bones) {
    if (skip(i)) continue;
    to.copy(back.copy(bones[i]!).invert()).multiply(thing);
    for (const p of points) {
      const d = solid.at(v.copy(p).applyMatrix4(to), i);
      if (d > deep) [deep, bone, at] = [d, i, p];
    }
  }
  return { deep, bone, at };
}
