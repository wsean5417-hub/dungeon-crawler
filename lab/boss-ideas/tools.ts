/** What all the boss ideas are made with, on top of the game's own parts. */
import { Matrix4, Quaternion, TorusGeometry, Vector3 } from 'three';
import { dice } from '../../src/engine/random';
import { loft, type Ring, sheet } from '../../src/render/clay';
import { move, type Part, type Stuff, V } from '../../src/render/real';

export const IRON: Stuff = ['#34363a', 0.45, 0.85, 0, 0.5];
export const BRASS: Stuff = ['#c08c3c', 0.3, 0.95, 0, 0.3];
export const CHROME: Stuff = ['#c9ced8', 0.14, 1, 0, 0.05];

export const grow = (parts: Part[], by: number): Part[] => move(parts, new Matrix4().makeScale(by, by, by));
export const put = (parts: Part[], x: number, y: number, z: number, yaw = 0, tilt = 0, roll = 0): Part[] =>
  move(parts, new Matrix4().makeRotationY(yaw).multiply(new Matrix4().makeRotationZ(tilt)).multiply(new Matrix4().makeRotationX(roll)).setPosition(x, y, z));
/** Its own x along `way`, with its y as much upwards as that leaves. */
export const along = (at: Vector3, way: Vector3, up = V(0, 1, 0)): Matrix4 => {
  const x = way.clone().normalize();
  const y = up.clone().addScaledVector(x, -up.dot(x)).normalize();
  return new Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(at);
};

/** Evenly spaced points on a smooth line through these. */
export function line(points: Vector3[], gap: number): Vector3[] {
  const fine: Vector3[] = [];
  const n = points.length - 1;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [points[Math.max(0, i - 1)]!, points[i]!, points[i + 1]!, points[Math.min(n, i + 2)]!];
    for (let k = 0; k < 24; k++) {
      const t = k / 24;
      const f = (p: number, q: number, r: number, s: number) => 0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t);
      fine.push(V(f(a.x, b.x, c.x, d.x), f(a.y, b.y, c.y, d.y), f(a.z, b.z, c.z, d.z)));
    }
  }
  fine.push(points[n]!.clone());
  const out = [fine[0]!.clone()];
  let left = gap;
  for (let i = 1; i < fine.length; i++) {
    let [a, b] = [fine[i - 1]!.clone(), fine[i]!];
    let far = a.distanceTo(b);
    while (far >= left) {
      a = a.lerp(b, left / far);
      out.push(a.clone());
      far = a.distanceTo(b);
      left = gap;
    }
    left -= far;
  }
  return out;
}
/** A chain through these points: real links, one through the next. `r` is half as wide as a link. */
export function chain(points: Vector3[], r = 0.055, stuff: Stuff = IRON): Part[] {
  const thick = r * 0.32;
  const spots = line(points, 2 * (r * 1.45 - thick) * 0.98);
  return spots.slice(1).map((b, i): Part => {
    const a = spots[i]!;
    const way = b.clone().sub(a).normalize();
    const turn = new Quaternion().setFromUnitVectors(V(1, 0, 0), way).multiply(new Quaternion().setFromAxisAngle(V(1, 0, 0), i % 2 ? Math.PI / 2 + 0.25 : 0.25));
    const g = new TorusGeometry(r, thick, 7, 16).scale(1.45, 1, 1);
    return [g.applyMatrix4(new Matrix4().compose(a.clone().lerp(b, 0.5), turn, V(1, 1, 1))), stuff];
  });
}
/** A rounded tube through many points whose thickness is worked out along the way. */
export const root = (points: Vector3[], thick: (t: number) => number, sides = 10, fine = 4, shape?: (a: number, t: number) => number) =>
  loft(points.map((p, i): Ring => [p.x, p.y, p.z, thick(i / (points.length - 1))]), { sides, fine, ...(shape && { shape }) });

export const some = (seed: number) => { const roll = dice(seed); return (a: number, b: number) => a + ((b - a) * roll(1000)) / 1000; };
/** A pointed leaf or petal from `at` along `way`, facing `face`. `curl` bends its tip towards where it faces. */
export function leaf(at: Vector3, way: Vector3, face: Vector3, long: number, wide: number, curl = 0.3, thick = 0.012, cup = 0.25, point = 1): ReturnType<typeof sheet> {
  const x = way.clone().normalize();
  const n = face.clone().addScaledVector(x, -face.dot(x)).normalize();
  const s = n.clone().cross(x);
  return sheet((u, v) => {
    const w = wide * Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.92) ** (0.8 * point)) ** 0.8;
    const k = (v - 0.5) * 2;
    return at.clone().addScaledVector(x, long * (u - curl * 0.3 * u * u)).addScaledVector(n, long * curl * u * u + cup * w * k * k).addScaledVector(s, w * k * 0.5);
  }, 9, 4, thick);
}
