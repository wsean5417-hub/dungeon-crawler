/** What troopers carry: guns from Earth, mended for years in space. They lie along x with the right hand at the middle, and the bore is at y 0.04. */
import { CatmullRomCurve3 } from 'three';
import { BRASS, but, DARK, GUN, KIND, lit, type Look, type Piece, piece, RUBBER, STEEL, WOOD } from './kit';
import { brick, cut, hose, mix, rod, Shape, soften, strap, stud, turned, V } from './mesh';

export const TAPE: Look = { color: '#85867f', rough: 0.55, metal: 0.05, bump: 0.35, kind: KIND.rubber };
const POLYMER: Look = { color: '#2b2d2c', rough: 0.7, metal: 0.05, bump: 0.3, kind: KIND.rubber };
const OLD: Look = but(WOOD, { color: '#6a4529' });
/** Where their butts end, behind the hand. */
export const BUTT = { rifle: -0.2, carbine: -0.17 } as const;
/** Half of what the left hand goes round, and where. */
export const FORE = { rifle: { at: V(0.215, 0.022, 0), half: [0.03, 0.03] }, carbine: { at: V(0.2, 0.012, 0), half: [0.028, 0.03] } } as const;

const both = (make: (s: number) => Shape) => make(1).add(make(-1));
const bolt = (x: number, y: number, z: number, r = 0.006) => stud(V(x, y, z), V(0, 0, Math.sign(z) || 1), r, 0.0045);
/** Bent along points in x and y, with a flat side out. */
const bow = (points: [number, number][], wide: number, thick: number, z = 0) => strap(points.map(([x, y], i, all) => {
  const [a, b] = [all[Math.max(0, i - 1)]!, all[Math.min(all.length - 1, i + 1)]!];
  return { p: V(x, y, z), out: V(b[1] - a[1], a[0] - b[0], 0).normalize() };
}), wide, thick);
const handle = (look: Look): Piece[] => [
  piece(cut(soften([[-0.03, 0.004], [0.026, 0.0], [0.026, -0.055], [0.022, -0.098], [0.027, -0.138], [-0.034, -0.138], [-0.041, -0.098], [-0.035, -0.05]], 0.009, 2), 0.041, 0.01, 0.01), look),
  piece(brick(0.066, 0.009, 0.044, -0.004, -0.14, 0, 0.003), DARK),
];
const trigger = (): Piece[] => [
  piece(bow([[0.024, -0.012], [0.029, -0.044], [0.05, -0.058], [0.08, -0.054], [0.092, -0.034], [0.092, -0.008]], 0.014, 0.0045), GUN),
  piece(hose([V(0.056, -0.008, 0), V(0.061, -0.026, 0), V(0.054, -0.043, 0)], 0.0042, 6, 4), STEEL),
];
/** Slack webbing that hangs in a loop on the left, clear of both hands. */
const sling = (points: [number, number, number][], look: Look, fine: number): Piece[] => {
  const n = Math.max(8, Math.round(14 * fine));
  const line = new CatmullRomCurve3(points.map((p) => V(...p)));
  const path = line.getPoints(n);
  const [a, b] = [path[0]!, path[n]!];
  return [
    piece(strap(path.map((p, i) => {
      const way = path[Math.min(n, i + 1)]!.clone().sub(path[Math.max(0, i - 1)]!);
      // On edge at the ends, and flat where it hangs.
      return { p, out: V(0, way.x, 0).addScaledVector(V(1, 0, 0), -way.y).add(V(0, 0, 0.35 * Math.abs(way.x))).normalize() };
    }), 0.022, 0.003), look),
    piece(rod(a.clone().add(V(0, 0.004, 0.018)), a.clone().add(V(0, 0.004, -0.014)), 0.005, 7).add(rod(b.clone().add(V(0, 0.004, 0.018)), b.clone().add(V(0, 0.004, -0.014)), 0.005, 7)), STEEL),
  ];
};

/** Long, with wood on it, glass on top, and a bottle that drives the bolt where there is no air. */
export function rifle(fine: number, webbing: Look, red: string): Piece[] {
  const n = Math.max(7, Math.round(14 * fine));
  const end = BUTT.rifle;
  return [
    piece(turned(V(0.2, 0.04, 0), V(0.9, 0.04, 0), [[0.022, 0], [0.0195, 0.3], [0.0155, 0.42], [0.0145, 1]], n), GUN),
    // The brake at the end of it, with its ports.
    piece(turned(V(0.815, 0.04, 0), V(0.92, 0.04, 0), [[0.017, 0], [0.026, 0.06], [0.026, 0.26], [0.019, 0.29], [0.019, 0.38], [0.0275, 0.41], [0.0275, 0.6], [0.02, 0.63], [0.02, 0.72], [0.0275, 0.75], [0.0275, 0.95], [0.024, 1], [0.0105, 1], [0.01, 0.8], [0, 0.78]], n), DARK),
    piece(cut(soften([[0.7, 0.05], [0.73, 0.05], [0.722, 0.092], [0.708, 0.092]], 0.004, 1), 0.012, 0.003, 0.003), GUN),
    piece(turned(V(0.695, 0.04, 0), V(0.735, 0.04, 0), [[0.0215, 0], [0.0215, 1]], n), GUN),
    // The receiver, with a cover that lifts.
    piece(cut(soften([[-0.085, 0.012], [-0.04, -0.012], [0.16, -0.016], [0.185, 0.0], [0.185, 0.066], [0.15, 0.078], [-0.05, 0.078], [-0.085, 0.06]], 0.009, 2), 0.052, 0.008, 0.008), GUN),
    piece(brick(0.088, 0.026, 0.004, 0.075, 0.046, 0.0262, 0.0015, 0), DARK),
    piece(rod(V(0.05, 0.046, 0.027), V(0.1, 0.046, 0.027), 0.0085, 8), STEEL),
    piece(rod(V(-0.012, 0.052, 0.024), V(-0.012, 0.052, 0.056), 0.0052, 7).add(rod(V(-0.012, 0.052, 0.051), V(-0.012, 0.052, 0.066), 0.0095, 8)), STEEL),
    piece(both((s) => bolt(-0.05, 0.026, 0.0262 * s).add(bolt(0.15, 0.012, 0.0262 * s))), STEEL),
    // Wood in front, two bands round it, and tape where it split.
    piece(cut(soften([[0.18, -0.008], [0.42, 0.0], [0.45, 0.014], [0.45, 0.056], [0.18, 0.062]], 0.012, 2), 0.056, 0.014, 0.013), OLD),
    piece(turned(V(0.425, 0.034, 0), V(0.445, 0.034, 0), [[0.03, 0], [0.032, 0.15], [0.032, 0.85], [0.03, 1]], n), GUN),
    piece(turned(V(0.345, 0.028, 0), V(0.395, 0.03, 0), [[0.0335, 0], [0.0355, 0.1], [0.035, 0.5], [0.036, 0.9], [0.034, 1]], n), TAPE),
    // The gas bottle under the barrel, and the line from it.
    piece(turned(V(0.46, 0.002, 0), V(0.625, 0.002, 0), [[0, 0], [0.012, 0], [0.0175, 0.05], [0.0175, 0.88], [0.012, 0.97], [0.006, 1], [0, 1]], n), but(BRASS, { color: '#7d6236' })),
    piece(strap(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; const d = V(0, Math.cos(a), Math.sin(a)); return { p: V(0.585, 0.02 + d.y * 0.038, d.z * 0.021), out: d }; }), 0.014, 0.003, { closed: true }), DARK),
    // Magazine, curved, with a pull tab made of tape.
    piece(cut(soften([[0.105, -0.008], [0.165, -0.008], [0.176, -0.07], [0.196, -0.135], [0.138, -0.15], [0.115, -0.075]], 0.005, 1), 0.032, 0.005, 0.005), but(GUN, { color: '#3b4038' })),
    piece(both((s) => brick(0.006, 0.09, 0.003, 0.145, -0.07, 0.0165 * s, 0.001, 0)), DARK),
    piece(brick(0.063, 0.02, 0.036, 0.165, -0.14, 0, 0.004), TAPE),
    ...handle(OLD),
    ...trigger(),
    // The stock: wood, with a plate at the end and a pad for the cheek.
    piece(cut(soften([[-0.07, 0.062], [-0.07, 0.01], [-0.11, -0.012], [end + 0.012, -0.05], [end + 0.012, 0.058], [-0.12, 0.05]], 0.011, 2), 0.042, 0.012, 0.012), OLD),
    piece(brick(0.018, 0.116, 0.045, end + 0.006, 0.003, 0, 0.006), RUBBER),
    piece(cut(soften([[-0.09, 0.052], [-0.17, 0.052], [-0.165, 0.075], [-0.098, 0.074]], 0.006, 1), 0.048, 0.008, 0.008), webbing),
    ...sling([[0.437, -0.004, -0.02], [0.4, -0.09, -0.045], [0.26, -0.155, -0.068], [0.08, -0.16, -0.07], [-0.06, -0.105, -0.05], [-0.12, -0.022, -0.026]], webbing, fine),
    // The glass: older than the rifle, and with one lens that is newer than either.
    piece(turned(V(-0.03, 0.124, 0), V(0.235, 0.124, 0), [[0.019, 0], [0.0265, 0.01], [0.0265, 0.13], [0.018, 0.22], [0.018, 0.4], [0.0235, 0.42], [0.0235, 0.52], [0.018, 0.54], [0.018, 0.66], [0.031, 0.8], [0.031, 0.985], [0.028, 1], [0.026, 0.95], [0, 0.95]], n), DARK),
    piece(turned(V(0.215, 0.124, 0), V(0.236, 0.124, 0), [[0.0255, 0.5], [0.021, 0.85], [0.012, 1], [0, 1]], n), lit(red, 1.6)),
    piece(turned(V(0.088, 0.124, 0), V(0.088, 0.16, 0), [[0.013, 0], [0.013, 0.85], [0.011, 1], [0, 1]], 9).add(turned(V(0.088, 0.124, 0), V(0.088, 0.124, 0.034), [[0.012, 0], [0.012, 0.9], [0.01, 1], [0, 1]], 9)), GUN),
    piece([0.03, 0.145].reduce((s, x) => s.add(brick(0.02, 0.034, 0.03, x, 0.092, 0, 0.004)), new Shape()), GUN),
    piece([0.03, 0.145].reduce((s, x) => s.add(turned(V(x - 0.009, 0.124, 0), V(x + 0.009, 0.124, 0), [[0.0235, 0], [0.0235, 1]], n)), new Shape()), GUN),
  ];
}

/** Short and square, with a large magazine, holes to cool it and a torch taped to its side. */
export function carbine(fine: number, webbing: Look, warm: string): Piece[] {
  const n = Math.max(7, Math.round(14 * fine));
  const end = BUTT.carbine;
  return [
    piece(cut(soften([[-0.085, 0.006], [-0.045, -0.014], [0.15, -0.016], [0.165, 0.0], [0.165, 0.074], [0.13, 0.084], [-0.06, 0.084], [-0.085, 0.066]], 0.007, 2), 0.056, 0.008, 0.008), GUN),
    // Its shroud, with holes, and the barrel in it.
    piece(cut(soften([[0.155, -0.018], [0.33, -0.012], [0.35, 0.002], [0.35, 0.066], [0.335, 0.078], [0.155, 0.078]], 0.008, 2), 0.05, 0.011, 0.011), POLYMER),
    piece(both((s) => [0.275, 0.315].reduce((all, x) => all.add(turned(V(x, 0.042, 0.022 * s), V(x, 0.042, 0.0265 * s), [[0.012, 0], [0.012, 1], [0, 0.6]], 8)), new Shape())), DARK),
    piece(turned(V(0.33, 0.04, 0), V(0.46, 0.04, 0), [[0.016, 0], [0.016, 0.34], [0.0245, 0.38], [0.0245, 0.62], [0.021, 0.65], [0.021, 0.7], [0.0245, 0.73], [0.0245, 0.95], [0.022, 1], [0.0115, 1], [0.011, 0.75], [0, 0.74]], n), DARK),
    // A rail along the top, a ring to aim through, and a post.
    piece(brick(0.35, 0.008, 0.026, 0.145, 0.086, 0, 0.002, 0), DARK),
    piece([0, 1, 2, 3, 4, 5, 6].reduce((s, i) => s.add(brick(0.016, 0.006, 0.028, 0.0 + i * 0.047, 0.092, 0, 0.0015, 0)), new Shape()), DARK),
    piece(cut(soften([[-0.02, 0.09], [0.045, 0.09], [0.045, 0.106], [0.022, 0.112], [0.02, 0.146], [0.0, 0.146], [-0.004, 0.112], [-0.02, 0.106]], 0.005, 1), 0.034, 0.006, 0.006), GUN),
    piece(brick(0.004, 0.024, 0.022, 0.0215, 0.129, 0, 0.001, 0), lit(warm, 3)),
    piece(brick(0.012, 0.034, 0.01, 0.325, 0.104, 0, 0.002, 0), GUN),
    piece(brick(0.08, 0.028, 0.004, 0.07, 0.05, 0.0282, 0.0015, 0), STEEL),
    piece(brick(0.028, 0.013, 0.018, 0.02, 0.064, 0.036, 0.004, 0), STEEL),
    piece(both((s) => bolt(-0.052, 0.024, 0.0282 * s).add(bolt(0.13, 0.008, 0.0282 * s))), STEEL),
    // The magazine: long and bent, two of them taped together head to tail.
    piece(cut(soften([[0.098, -0.008], [0.15, -0.008], [0.155, -0.08], [0.174, -0.165], [0.122, -0.18], [0.102, -0.09]], 0.005, 1), 0.034, 0.005, 0.005), but(GUN, { color: '#434239' })),
    piece(cut(soften([[0.108, -0.055], [0.156, -0.05], [0.166, -0.12], [0.182, -0.196], [0.134, -0.212], [0.114, -0.13]], 0.005, 1), 0.028, 0.004, 0.004, -0.032), but(GUN, { color: '#4b4a3d' })),
    piece(cut([[0.1, -0.088], [0.162, -0.082], [0.17, -0.12], [0.106, -0.128]], 0.072, 0.005, 0.005, -0.015), TAPE),
    ...handle(POLYMER),
    ...trigger(),
    // Wire for a stock.
    piece(hose([V(-0.07, 0.062, 0), V(-0.12, 0.062, 0), V(end + 0.012, 0.058, 0), V(end, 0.04, 0), V(end, -0.03, 0), V(end + 0.012, -0.05, 0), V(-0.11, -0.014, 0), V(-0.07, 0.016, 0)], 0.0072, 7, Math.round(mix(14, 22, Math.min(1, fine)))), STEEL),
    piece(brick(0.02, 0.09, 0.036, end, 0.004, 0, 0.006), RUBBER),
    piece(turned(V(-0.095, 0.062, 0), V(-0.145, 0.061, 0), [[0.012, 0], [0.0135, 0.1], [0.0125, 0.5], [0.0135, 0.9], [0.012, 1]], 9), TAPE),
    ...sling([[0.335, -0.006, -0.02], [0.3, -0.1, -0.05], [0.2, -0.165, -0.075], [0.05, -0.16, -0.075], [-0.05, -0.09, -0.055], [-0.076, 0.0, -0.032]], webbing, fine),
    // The torch.
    piece(turned(V(0.235, 0.052, 0.04), V(0.375, 0.052, 0.04), [[0, 0], [0.0125, 0], [0.0125, 0.66], [0.0185, 0.78], [0.0185, 0.97], [0.016, 1], [0.014, 0.93]], n), DARK),
    piece(turned(V(0.362, 0.052, 0.04), V(0.374, 0.052, 0.04), [[0.0148, 0], [0.01, 1], [0, 1]], n), lit('#ffe2ae', 1.7)),
    piece(turned(V(0.262, 0.05, 0.037), V(0.292, 0.05, 0.037), [[0.0145, 0], [0.0155, 0.2], [0.0155, 0.8], [0.0145, 1]], 10), TAPE),
  ];
}
