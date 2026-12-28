/** What weapons hang in: see `HANGS` in `render/carry.ts`. Each is drawn where it is on somebody who stands up straight, so it goes along with the bone it hangs on. */
import type { BufferGeometry, Vector3 } from 'three';
import { gripAt, HANGS, isLong, type Kind } from '../carry';
import { BRASS, build, but, DARK, GUN, LEATHER, moved, type Piece, piece, STEEL, STRAP } from './kit';
import { brick, cut, grain, soften, strap, stud, V } from './mesh';

const OUT = V(0, 0, 1);
/** A spring clip round a bar along x, open at the back. */
const clamp = (x: number, r: number): Piece[] => {
  const path = Array.from({ length: 11 }, (_, i) => { const a = 0.95 + (i / 10) * (Math.PI * 2 - 1.9); const d = V(0, Math.sin(a), Math.cos(a)); return { p: V(x, 0, 0).addScaledVector(d, r + 0.002), out: d }; });
  return [piece(strap(path, 0.03, 0.0055), GUN), ...[-1, 1].map((s) => piece(brick(0.03, 0.008, 0.012, x, Math.sin(0.95) * (r + 0.006) * s, Math.cos(0.95) * (r + 0.006) + 0.004, 0.003), STEEL))];
};
// Along x as the weapon lies in it, with z away from the back.
const sword = (): Piece[] => [
  piece(cut(soften([[0.115, -0.03], [0.14, -0.044], [0.7, -0.038], [0.79, -0.028], [0.842, 0], [0.79, 0.028], [0.7, 0.038], [0.14, 0.044], [0.115, 0.03]], 0.006, 1), 0.01, 0.003, 0.003, -0.0165), LEATHER),
  // The point stands in a cup, and two clips hold the blade by its edges.
  piece(cut(soften([[0.752, -0.036], [0.79, -0.031], [0.852, 0], [0.79, 0.031], [0.752, 0.036]], 0.005, 1), 0.036, 0.004, 0.004, 0.0005), GUN),
  ...[0.19, 0.5].flatMap((x) => [
    piece(brick(0.03, 0.092, 0.007, x, 0, -0.0105, 0.002), DARK),
    ...[-1, 1].flatMap((s) => [piece(brick(0.03, 0.007, 0.034, x, 0.043 * s, 0.001, 0.002), DARK), piece(brick(0.03, 0.018, 0.006, x, 0.0365 * s, 0.0155, 0.002), STEEL)]),
  ]),
];
const axe = (): Piece[] => [
  piece(brick(0.35, 0.04, 0.011, 0.235, 0, -0.031, 0.004), DARK),
  ...[0.115, 0.36].flatMap((x) => [...clamp(x, 0.0255), piece(brick(0.05, 0.07, 0.01, x, 0, -0.0315, 0.003), GUN), ...[-1, 1].map((s) => piece(stud(V(x, 0.027 * s, -0.026), OUT, 0.005, 0.004), BRASS))]),
];
const shotgun = (): Piece[] => [
  piece(brick(0.34, 0.036, 0.009, 0.24, 0.045, -0.0405, 0.003), DARK),
  // Round the front of it, so it comes out backwards.
  ...([[0.138, -0.004, 0.0355], [0.345, -0.012, 0.0405]] as const).flatMap(([x, low, z]) => [
    piece(brick(0.03, 0.096 - low, 0.006, x, (0.096 + low) / 2, -z - 0.001, 0.002), GUN),
    piece(brick(0.03, 0.007, z * 2 + 0.008, x, 0.096, 0, 0.002), GUN),
    piece(brick(0.03, 0.07, 0.006, x, 0.062, z + 0.001, 0.002), GUN),
    piece(brick(0.03, 0.012, 0.01, x, 0.03, z - 0.0015, 0.003), STEEL),
  ]),
];
/** Round the thigh, a little deeper than wide. */
const garter = (y: number, m: number, wide = 0.026): Piece => {
  const k = (0.68 - y) / 0.28;
  const c = V(0.045 * k + 0.004, y, (0.1 + 0.022 * k) * m);
  return piece(strap(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; const d = V(Math.cos(a), 0, Math.sin(a)); return { p: c.clone().add(V(d.x * 0.088, 0, d.z * 0.091)), out: d }; }), wide, 0.006, { closed: true }), STRAP);
};
/** From the belt down to it. */
const hanger = (x: number, low: number, m: number): Piece => piece(strap([[0.725, 0.196], [0.69, 0.207], [0.65, 0.212], [low, 0.213]].map(([y, z]) => ({ p: V(x, y!, z! * m), out: V(0, 0, m) })), 0.04, 0.007), LEATHER);
const handgun = (): Piece[] => [
  piece(cut(soften([[-0.012, 0.6], [0.02, 0.63], [0.15, 0.605], [0.152, 0.42], [0.13, 0.392], [0.045, 0.392], [0.022, 0.42], [0.012, 0.52]], 0.012, 2), 0.06, 0.007, 0.008, 0.247), LEATHER),
  piece(brick(0.125, 0.014, 0.066, 0.09, 0.6, 0.247, 0.004), but(LEATHER, { color: '#33220f' })),
  piece(stud(V(0.07, 0.56, 0.276), OUT, 0.007, 0.006), BRASS), piece(stud(V(0.105, 0.43, 0.276), OUT, 0.007, 0.006), BRASS),
  hanger(0.055, 0.6, 1), garter(0.555, 1), garter(0.462, 1, 0.022),
];
const dagger = (): Piece[] => [
  piece(cut(soften([[0.004, 0.662], [0.09, 0.656], [0.075, 0.4], [0.04, 0.312], [0.012, 0.318], [-0.012, 0.4]], 0.01, 2), 0.026, 0.006, 0.007, -0.235), LEATHER),
  piece(brick(0.098, 0.02, 0.034, 0.046, 0.648, -0.235, 0.005), DARK),
  piece(cut(soften([[0.066, 0.372], [0.042, 0.306], [0.01, 0.312], [-0.006, 0.372]], 0.008, 2), 0.031, 0.005, 0.006, -0.235), STEEL),
  piece(stud(V(0.04, 0.6, -0.248), V(0, 0, -1), 0.007, 0.006), BRASS),
  hanger(0.046, 0.63, -1), garter(0.555, -1), garter(0.452, -1, 0.022),
];
const SHAPES: Record<Kind, () => Piece[]> = { sword, axe, shotgun, handgun, dagger };
const cache = new Map<Kind, BufferGeometry>();
export function holderOf(kind: Kind): BufferGeometry {
  let g = cache.get(kind);
  if (!g) {
    grain.fine = 0.45;
    const parts = SHAPES[kind]();
    cache.set(kind, (g = build(isLong(kind) ? moved(parts, gripAt(HANGS[kind])) : parts)));
  }
  return g;
}
/** The belt that the short ones hang from: where it runs, from the back at -1 round to the back at 1, with its buckle at 0. */
export const beltAt = (k: number, p: Vector3, out: Vector3): void => {
  const a = k * Math.PI;
  out.set(Math.cos(a) / 0.137, 0, Math.sin(a) / 0.187).normalize();
  p.set(Math.cos(a) * 0.137, 0.703 + 0.012 * Math.cos(a), Math.sin(a) * 0.187);
};
