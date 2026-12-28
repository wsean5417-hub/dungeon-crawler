/** Puts shapes together into one model, with what each point is made of, how worn its edge is and how much dirt sits in the corner it is in. */
import { BufferAttribute, BufferGeometry, Color, type Matrix4, type Vector3 } from 'three';
import { atOnce, type Steps } from '../steps';
import { clamp, type Shape, V } from './mesh';

/** What a surface is made of, for `skin.ts`. */
export const KIND = { plain: 0, paint: 1, cloth: 2, rubber: 3, glass: 4, metal: 5, wood: 6, suit: 7, camo: 8 } as const;
export interface Look { color: string; rough: number; metal: number; glow?: number; bump?: number; kind: number }
/** `suit` is the paint that differs between players. Its colour here is the first player's. */
export const RUST: Look = { color: '#8c4524', rough: 0.46, metal: 0.3, bump: 0.18, kind: KIND.suit };
export const PALE: Look = { color: '#a39b8a', rough: 0.5, metal: 0.25, bump: 0.2, kind: KIND.paint };
export const CLOTH: Look = { color: '#34322f', rough: 0.92, metal: 0, bump: 0.35, kind: KIND.cloth };
export const RUBBER: Look = { color: '#1a1b1c', rough: 0.72, metal: 0, bump: 0.2, kind: KIND.rubber };
export const STRAP: Look = { color: '#3a2d20', rough: 0.78, metal: 0, bump: 0.3, kind: KIND.cloth };
export const LEATHER: Look = { color: '#432d1d', rough: 0.66, metal: 0, bump: 0.5, kind: KIND.rubber };
export const GUN: Look = { color: '#2d3135', rough: 0.4, metal: 0.85, bump: 0.12, kind: KIND.metal };
export const DARK: Look = { color: '#1d2023', rough: 0.55, metal: 0.7, bump: 0.15, kind: KIND.metal };
export const STEEL: Look = { color: '#8b9299', rough: 0.3, metal: 0.95, bump: 0.08, kind: KIND.metal };
export const BRASS: Look = { color: '#8f6c35', rough: 0.36, metal: 0.9, bump: 0.1, kind: KIND.metal };
export const WOOD: Look = { color: '#5a3b22', rough: 0.55, metal: 0, bump: 0.2, kind: KIND.wood };
export const GLASS: Look = { color: '#0a0e12', rough: 0.07, metal: 0.9, kind: KIND.glass };
export const lit = (color: string, much = 3): Look => ({ color, rough: 0.4, metal: 0, glow: 0.5 + much * 0.28, bump: 0, kind: KIND.plain });
export const but = (look: Look, more: Partial<Look>): Look => ({ ...look, ...more });

export type Bound = [a: number, b: number, much: number];
/** `i` says which of its points it is. */
export type Where = Bound | ((v: Vector3, i: number) => Bound);
export interface Piece {
  shape: Shape;
  look: Look;
  /** Which bones it goes along with. */
  bone?: Where;
  /** Solid things go along with this point when a body breathes and walks: see `pose.ts`. */
  about?: Vector3 | ((v: Vector3, i: number) => Vector3);
}
export const piece = (shape: Shape, look: Look, bone?: Where, about?: Piece['about']): Piece => ({ shape, look, ...(bone && { bone }), ...(about && { about }) });
export const moved = (parts: Piece[], how: Matrix4): Piece[] => parts.map((p) => ({ ...p, shape: p.shape.move(how) }));

/** How much of the sky each point sees within a short distance: 1 is all of it. */
function* open(parts: Piece[], far = 0.075, cell = 0.0125): Steps<Float32Array[]> {
  const seen = new Set<number>();
  const key = (x: number, y: number, z: number) => (Math.floor(x / cell) + 512) * 1048576 + (Math.floor(y / cell) + 512) * 1024 + Math.floor(z / cell) + 512;
  const [a, b, c, p, n, u, w, d] = Array.from({ length: 8 }, () => V(0, 0, 0)) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3];
  let work = 0;
  /** Puts it down after every so many points. */
  const pause = (much: number) => (work += much) > 700 && ((work = 0), true);
  for (const { shape: s } of parts) for (let t = 0; t < s.i.length; t += 3) {
    if (pause(1)) yield;
    s.at(s.i[t]!, a); s.at(s.i[t + 1]!, b); s.at(s.i[t + 2]!, c);
    const m = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / cell));
    for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) {
      const [x, y] = [i / m, j / m];
      const z = 1 - x - y;
      seen.add(key(a.x * x + b.x * y + c.x * z, a.y * x + b.y * y + c.y * z, a.z * x + b.z * y + c.z * z));
    }
  }
  // Straight up, and two rings of rays that lean out.
  const rays: [number, number, number][] = [[1, 0, 0], ...[0, 1, 2, 3].map((k): [number, number, number] => [0.8, 0.6 * Math.cos((k * Math.PI) / 2), 0.6 * Math.sin((k * Math.PI) / 2)]), ...[0, 1, 2, 3, 4].map((k): [number, number, number] => [0.42, 0.9 * Math.cos(k * 1.2566 + 0.5), 0.9 * Math.sin(k * 1.2566 + 0.5)])];
  const whole = rays.reduce((t, r) => t + r[0], 0);
  const all: Float32Array[] = [];
  for (const { shape: s } of parts) {
    const out = new Float32Array(s.count);
    for (let i = 0; i < s.count; i++) {
      if (pause(2)) yield;
      s.at(i, p);
      n.fromArray(s.n, i * 3);
      u.set(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0).addScaledVector(n, -(Math.abs(n.y) > 0.9 ? n.x : n.y)).normalize();
      w.crossVectors(n, u);
      let sky = 0;
      for (const [up, x, y] of rays) {
        d.copy(n).multiplyScalar(up).addScaledVector(u, x).addScaledVector(w, y);
        let free = 1;
        for (let q = cell * 1.9; q < far; q += cell) if (seen.has(key(p.x + n.x * cell * 0.4 + d.x * q, p.y + n.y * cell * 0.4 + d.y * q, p.z + n.z * cell * 0.4 + d.z * q))) { free = q / far * 0.7; break; }
        sky += free * up;
      }
      out[i] = sky / whole;
    }
    all.push(out);
  }
  return all;
}

const soft = (v: Vector3): [number, number, number] => {
  // Each leg goes its own way, down to the last thread between them.
  const own = v.y < 0.66 && Math.abs(v.z) < 0.065 ? Math.sign(v.z || 1) * 0.065 : v.z;
  return [v.x, v.y, own];
};
/** Joins everything into one model that costs one draw call. */
export const build = (parts: Piece[]): BufferGeometry => atOnce(building(parts));
export function* building(parts: Piece[]): Steps<BufferGeometry> {
  const sky = yield* open(parts);
  yield;
  const n = parts.reduce((t, p) => t + p.shape.count, 0);
  const [position, normal, about, bone] = [3, 3, 3, 3].map((k) => new Float32Array(n * k)) as [Float32Array, Float32Array, Float32Array, Float32Array];
  const color = new Float32Array(n * 3);
  const surface = new Float32Array(n * 4);
  const detail = new Uint8Array(n * 4);
  const index = new (n > 65535 ? Uint32Array : Uint16Array)(parts.reduce((t, p) => t + p.shape.i.length, 0));
  const [paint, v] = [new Color(), V(0, 0, 0)];
  let [at, to] = [0, 0];
  let since = 0;
  for (const [k, { shape: s, look, bone: where, about: middle }] of parts.entries()) {
    if ((since += s.count) > 1500) {
      since = 0;
      yield;
    }
    paint.set(look.color);
    position.set(s.p, at * 3);
    normal.set(s.n, at * 3);
    for (const i of s.i) index[to++] = i + at;
    for (let i = 0; i < s.count; i++, at++) {
      s.at(i, v);
      const open = look.glow ? 1 : clamp(sky[k]![i]! * 1.12);
      // Corners are darker by themselves. The rest of the dirt is the shader's.
      const shade = 0.58 + 0.42 * open;
      color.set([paint.r * shade, paint.g * shade, paint.b * shade], at * 3);
      surface.set([look.rough, look.metal, look.glow ?? 0, look.bump ?? 0], at * 4);
      detail.set([look.kind * 16, Math.round(clamp(s.e[i]!) * 255), Math.round((1 - open) * 255), 0], at * 4);
      about.set(typeof middle === 'function' ? middle(v, i).toArray() : middle ? middle.toArray() : soft(v), at * 3);
      if (where) bone.set(typeof where === 'function' ? where(v, i) : where, at * 3);
    }
  }
  const g = new BufferGeometry();
  const put = (name: string, a: BufferAttribute) => g.setAttribute(name, a);
  put('position', new BufferAttribute(position, 3));
  put('normal', new BufferAttribute(normal, 3));
  put('color', new BufferAttribute(color, 3));
  put('surface', new BufferAttribute(surface, 4));
  put('about', new BufferAttribute(about, 3));
  put('bone', new BufferAttribute(bone, 3));
  put('detail', new BufferAttribute(detail, 4, true));
  g.setIndex(new BufferAttribute(index, 1));
  return g;
}
