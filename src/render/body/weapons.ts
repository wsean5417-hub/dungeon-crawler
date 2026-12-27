/** What the player holds. Everything lies along x with the grip at the middle, and reaches exactly as far as the old ones did. */
import type { GunKind, MeleeKind } from '../../engine/types';
import { BRASS, but, DARK, GUN, KIND, LEATHER, lit, type Look, type Piece, piece, RUBBER, STEEL, WOOD } from './kit';
import { brick, cut, hoop, hose, mix, plating, rod, Shape, smooth, soften, strap, stud, turned, V } from './mesh';

const X = V(1, 0, 0);
const CYAN = '#7fe9ff';
/** A strip wound round a handle: it swells a little with every turn. */
const wound = (from: number, to: number, r: number, turns: number, fine: number, flat = 1) => {
  const n = Math.round(turns * 3 * Math.min(1.35, fine));
  return turned(V(from, 0, 0), V(to, 0, 0), [[r * 0.9, 0], ...Array.from({ length: n }, (_, i): [number, number] => [r * (1 + 0.055 * Math.sin(((i + 0.5) / n) * turns * Math.PI * 2)), (i + 0.5) / n]), [r * 0.9, 1]], Math.round(12 * fine), { flat });
};
const bolt = (x: number, y: number, z: number, r = 0.006, side = Math.sign(z) || 1) => stud(V(x, y, z), V(0, 0, side), r, 0.0045);
const both = (make: (s: number) => Shape) => make(1).add(make(-1));

const sword = (fine: number): Piece[] => {
  const edge = 0.021;
  const outline: [number, number][] = [[0.098, -0.031], [0.13, -0.0335], [0.4, -0.031], [0.7, -0.027], [0.77, -0.017], [0.818, 0], [0.77, 0.017], [0.7, 0.027], [0.4, 0.031], [0.13, 0.0335], [0.098, 0.031]];
  return [
    piece(wound(-0.128, 0.052, 0.0205, 8, fine, 0.86), LEATHER),
    piece(turned(V(-0.182, 0, 0), V(-0.122, 0, 0), [[0, 0], [0.012, 0], [0.026, 0.2], [0.031, 0.45], [0.029, 0.68], [0.019, 0.88], [0.019, 1]], Math.round(14 * fine)), STEEL),
    piece(hoop(V(-0.128, 0, 0), X, 0.02, 0.0045, 14, 5), BRASS),
    piece(hoop(V(0.05, 0, 0), X, 0.021, 0.0045, 14, 5), BRASS),
    // The guard sweeps towards the blade.
    piece(cut(soften([[0.054, -0.026], [0.066, -0.086], [0.088, -0.09], [0.094, -0.07], [0.09, -0.03], [0.106, -0.02], [0.106, 0.02], [0.09, 0.03], [0.094, 0.07], [0.088, 0.09], [0.066, 0.086], [0.054, 0.026]], 0.006, 1), 0.036, 0.006, 0.007), GUN),
    piece(both((s) => brick(0.03, 0.016, 0.044, 0.079, 0.078 * s, 0, 0.004)), BRASS),
    piece(cut(outline, 0.017, edge * 0.55, 0.0076), STEEL),
    // A dark channel down the middle, with the light at the bottom of it.
    piece(both((s) => cut([[0.1, -0.0105], [0.68, -0.0085], [0.7, 0], [0.68, 0.0085], [0.1, 0.0105]], 0.004, 0.0025, 0.002, 0.0095 * s)), DARK),
    piece(brick(0.575, 0.0085, 0.0265, 0.395, 0, 0, 0.002, 0), lit(CYAN, 4)),
    piece(both((s) => bolt(0.074, 0, 0.018 * s, 0.009)), but(STEEL, { color: '#6d747b' })),
  ];
};
const dagger = (fine: number): Piece[] => {
  // Teeth along the back, near the guard.
  const teeth = [0, 1, 2, 3, 4].flatMap((i): [number, number][] => [[0.168 - i * 0.017, 0.031], [0.16 - i * 0.017, 0.0225]]);
  return [
    piece(turned(V(-0.1, 0, 0), V(0.05, 0, 0), [[0, 0], [0.017, 0], [0.0215, 0.04], [0.0225, 0.12], ...[0, 1, 2, 3, 4].flatMap((i): [number, number][] => [[0.0215, 0.2 + i * 0.145], [0.0178, 0.235 + i * 0.145], [0.0178, 0.265 + i * 0.145], [0.0215, 0.3 + i * 0.145]]), [0.019, 1]], Math.round(12 * fine), { flat: 0.8 }), RUBBER),
    piece(cut(soften([[0.046, -0.052], [0.066, -0.056], [0.071, -0.02], [0.073, 0.03], [0.07, 0.052], [0.05, 0.05], [0.046, 0]], 0.005, 1), 0.034, 0.005, 0.006), GUN),
    piece(cut([[0.066, -0.0285], [0.3, -0.025], [0.36, -0.006], [0.4, 0.012], [0.35, 0.0215], [0.29, 0.031], [0.19, 0.031], ...teeth, [0.07, 0.03]], 0.011, 0.0125, 0.005), STEEL),
    piece(both((s) => cut([[0.085, -0.004], [0.27, 0.002], [0.27, 0.0095], [0.085, 0.0095]], 0.002, 0.0015, 0.001, 0.0056 * s)), DARK),
    piece(both((s) => bolt(0.0585, 0, 0.0165 * s, 0.007)), STEEL),
    piece(hoop(V(-0.098, 0, 0), V(0, 0, 1), 0.011, 0.0032, 12, 5), STEEL),
  ];
};
const axe = (fine: number): Piece[] => {
  const n = Math.max(8, Math.round(12 * fine));
  /** The big blade: swept at the top, with a beard below. */
  const big: [number, number][] = [[0.415, -0.035], [0.515, -0.035], [0.545, -0.1], [0.605, -0.185], [0.675, -0.252], [0.6, -0.282], [0.52, -0.297], [0.44, -0.3], [0.35, -0.288], [0.25, -0.255], [0.31, -0.215], [0.36, -0.16], [0.395, -0.1]];
  const keen: [number, number][] = [[0.605, -0.222], [0.679, -0.253], [0.6, -0.286], [0.52, -0.302], [0.44, -0.305], [0.35, -0.293], [0.245, -0.256], [0.33, -0.245], [0.44, -0.262], [0.53, -0.256]];
  return [
    piece(hose([V(-0.305, -0.002, 0), V(-0.1, 0.002, 0), V(0.2, -0.002, 0), V(0.53, 0, 0)], (t) => 0.0195 + 0.004 * (1 - t) ** 6 + 0.002 * t, n, Math.round(9 * fine)), WOOD),
    piece(wound(-0.135, 0.085, 0.0245, 9, fine), LEATHER),
    piece(hoop(V(-0.137, 0, 0), X, 0.0225, 0.004, 14, 5).add(hoop(V(0.087, 0, 0), X, 0.0225, 0.004, 14, 5)), BRASS),
    piece(turned(V(-0.34, 0, 0), V(-0.27, 0, 0), [[0, 0], [0.015, 0], [0.028, 0.2], [0.03, 0.45], [0.0265, 0.62], [0.0265, 0.94], [0.022, 1]], n), STEEL),
    // Straps of iron down the haft, and the socket the blade sits on.
    piece(both((s) => brick(0.24, 0.014, 0.008, 0.31, 0, 0.0225 * s, 0.003)), GUN),
    piece(both((s) => bolt(0.225, 0, 0.0265 * s, 0.0065).add(bolt(0.335, 0, 0.0265 * s, 0.0065))), STEEL),
    piece(cut(soften([[0.388, -0.042], [0.54, -0.042], [0.548, 0], [0.532, 0.046], [0.4, 0.046], [0.382, 0]], 0.012, 2), 0.066, 0.01, 0.012), GUN),
    piece(turned(V(0.53, 0, 0), V(0.562, 0, 0), [[0.026, 0], [0.026, 0.4], [0.016, 1], [0, 1]], n), STEEL),
    piece(both((s) => bolt(0.462, 0, 0.034 * s, 0.013)), BRASS),
    piece(cut(big, 0.032, 0.012, 0.007), but(GUN, { color: '#50565c' })),
    // Ground bright towards the edge.
    piece(cut(keen, 0.022, 0.015, 0.0105), STEEL),
    piece(both((s) => cut([[0.44, -0.075], [0.5, -0.075], [0.53, -0.14], [0.55, -0.185], [0.47, -0.2], [0.385, -0.185], [0.415, -0.14]], 0.003, 0.003, 0.0015, 0.0162 * s)), DARK),
    piece(cut([[0.415, 0.036], [0.51, 0.036], [0.5, 0.1], [0.479, 0.2], [0.445, 0.115]], 0.03, 0.013, 0.012), STEEL),
  ];
};

const POLYMER: Look = { color: '#26282a', rough: 0.68, metal: 0.1, bump: 0.3, kind: KIND.rubber };
const handgun = (fine: number): Piece[] => {
  const n = Math.max(8, Math.round(12 * fine));
  return [
    // The slide, with its top edges cut off.
    piece(cut(soften([[-0.036, 0.022], [0.26, 0.022], [0.26, 0.074], [0.25, 0.086], [-0.03, 0.086], [-0.04, 0.07]], 0.004, 1), 0.048, 0.007, 0.007), GUN),
    // Its grooves, where a thumb and finger pull it back.
    piece([0, 1, 2, 3, 4, 5].reduce((s, i) => s.add(both((k) => brick(0.004, 0.044, 0.004, -0.026 + i * 0.0095, 0.053, 0.0235 * k, 0.001, 0))), new Shape()), DARK),
    piece(brick(0.062, 0.03, 0.004, 0.102, 0.063, 0.0235, 0.002, 0), STEEL),
    piece(cut(soften([[-0.045, -0.014], [0.03, -0.02], [0.1, -0.018], [0.245, -0.008], [0.245, 0.021], [-0.05, 0.021], [-0.062, 0.012]], 0.005, 1), 0.04, 0.005, 0.005), POLYMER),
    piece(brick(0.09, 0.008, 0.03, 0.19, -0.0105, 0, 0.002, 0), DARK),
    // The grip leans back a little and swells where the palm is.
    piece(cut(soften([[-0.024, 0], [0.028, 0], [0.027, -0.055], [0.024, -0.1], [0.03, -0.144], [-0.034, -0.144], [-0.04, -0.1], [-0.034, -0.05]], 0.008, 2), 0.041, 0.009, 0.009), RUBBER),
    piece(both((s) => plating((u, v) => V(-0.005 + u * 0.021 - (v + 1) * -0.001, -0.068 + v * 0.05, 0.0195 * s), { nu: 2, nv: 2, thick: 0.004, bevel: 0.004, sink: 0.002, out: V(0, 0, s) })), POLYMER),
    piece(brick(0.074, 0.012, 0.045, -0.003, -0.147, 0, 0.004), GUN),
    // Guard and trigger.
    piece(strap([[0.026, -0.018], [0.03, -0.05], [0.045, -0.064], [0.075, -0.066], [0.1, -0.058], [0.108, -0.04], [0.108, -0.014]].map(([x, y], i, all) => {
      const [a, b] = [all[Math.max(0, i - 1)]!, all[Math.min(all.length - 1, i + 1)]!];
      return { p: V(x!, y!, 0), out: V(b[1]! - a[1]!, -(b[0]! - a[0]!), 0).normalize() };
    }), 0.014, 0.005), POLYMER),
    piece(hose([V(0.066, -0.014, 0), V(0.07, -0.032, 0), V(0.063, -0.05, 0)], 0.0042, 6, 4), STEEL),
    piece(turned(V(0.246, 0.056, 0), V(0.27, 0.056, 0), [[0.0165, 0], [0.0165, 0.85], [0.0145, 1], [0.0105, 1], [0.0095, 0.5], [0, 0.45]], n), STEEL),
    piece(brick(0.018, 0.02, 0.012, -0.034, 0.093, 0, 0.003, 0).add(brick(0.018, 0.014, 0.01, 0.24, 0.091, 0, 0.003, 0)), DARK),
    piece(brick(0.012, 0.007, 0.007, 0.238, 0.0985, 0, 0.002, 0).add(brick(0.004, 0.006, 0.014, -0.0445, 0.094, 0, 0.001, 0)), lit(CYAN, 2)),
    piece(brick(0.016, 0.024, 0.012, -0.044, 0.066, 0, 0.004, 0), STEEL),
    piece(both((s) => bolt(0.005, 0.005, 0.0205 * s, 0.005).add(bolt(0.17, 0.006, 0.0205 * s, 0.004))), STEEL),
  ];
};
const shotgun = (fine: number): Piece[] => {
  const n = Math.max(8, Math.round(14 * fine));
  return [
    piece(turned(V(0.1, 0.055, 0), V(0.67, 0.055, 0), [[0.026, 0], [0.024, 0.1], [0.0225, 1], [0.0165, 1], [0.0155, 0.9], [0, 0.88]], n), GUN),
    piece(turned(V(0.605, 0.055, 0), V(0.668, 0.055, 0), [[0.024, 0], [0.031, 0], [0.0325, 0.12], [0.0325, 0.42], [0.0285, 0.46], [0.0285, 0.56], [0.0325, 0.6], [0.0325, 0.9], [0.029, 1], [0.022, 1]], n), STEEL),
    piece(rod(V(0.1, 0.008, 0), V(0.555, 0.008, 0), 0.0195, n, 0.15), DARK),
    piece(turned(V(0.545, 0.008, 0), V(0.585, 0.008, 0), [[0.0225, 0], [0.0225, 0.55], [0.017, 0.8], [0.007, 0.82], [0.007, 1], [0, 1]], n), STEEL),
    piece(cut(soften([[0.505, -0.01], [0.54, -0.01], [0.54, 0.07], [0.505, 0.07]], 0.008, 1), 0.02, 0.004, 0.004), GUN),
    // The rib along the top, with a bead to aim by.
    piece(brick(0.5, 0.005, 0.01, 0.4, 0.0845, 0, 0.0015, 0), DARK),
    piece([0, 1, 2, 3, 4].reduce((s, i) => s.add(brick(0.008, 0.01, 0.008, 0.18 + i * 0.11, 0.0785, 0, 0.001, 0)), new Shape()), DARK),
    piece(rod(V(0.638, 0.086, 0), V(0.638, 0.098, 0), 0.005, 8), BRASS),
    // The receiver.
    piece(cut(soften([[-0.085, 0.0], [-0.04, -0.018], [0.1, -0.022], [0.16, -0.012], [0.16, 0.076], [0.02, 0.082], [-0.055, 0.07], [-0.085, 0.045]], 0.01, 2), 0.06, 0.009, 0.009), GUN),
    piece(brick(0.075, 0.032, 0.004, 0.07, 0.05, 0.029, 0.0015, 0), DARK),
    piece(rod(V(0.05, 0.048, 0.03), V(0.092, 0.048, 0.03), 0.0075, 8), BRASS),
    piece(both((s) => bolt(-0.035, 0.012, 0.03 * s, 0.006).add(bolt(0.125, 0.0, 0.03 * s, 0.006))), STEEL),
    piece(brick(0.03, 0.01, 0.014, 0.1, 0.05, 0.036, 0.003, 0), STEEL),
    // The sliding wood, grooved for the fingers.
    piece(turned(V(0.27, 0.004, 0), V(0.45, 0.004, 0), [[0.022, 0], [0.032, 0.02], [0.0345, 0.09], ...(fine < 1 ? [0.5, 2.5, 4.5] : [0, 1, 2, 3, 4, 5]).flatMap((i): [number, number][] => [[0.0345, 0.15 + i * 0.125], [0.0305, 0.17 + i * 0.125], [0.0305, 0.195 + i * 0.125], [0.0345, 0.215 + i * 0.125]]), [0.032, 0.98], [0.022, 1]], n, { flat: 1.02 }), WOOD),
    piece(cut(soften([[-0.055, 0.0], [0.004, -0.012], [0.004, -0.05], [-0.004, -0.09], [0.002, -0.137], [-0.052, -0.137], [-0.062, -0.09], [-0.055, -0.05]], 0.009, 2), 0.04, 0.0105, 0.0105), WOOD),
    piece(brick(0.058, 0.008, 0.043, -0.025, -0.139, 0, 0.003), DARK),
    piece(cut(soften([[-0.07, 0.052], [-0.07, -0.002], [-0.16, -0.03], [-0.305, -0.055], [-0.305, 0.05], [-0.2, 0.05], [-0.12, 0.046]], 0.012, 2), 0.045, 0.013, 0.012), WOOD),
    piece(brick(0.018, 0.108, 0.043, -0.311, -0.003, 0, 0.006), RUBBER),
    piece(strap([[0.0, -0.016], [0.006, -0.046], [0.024, -0.06], [0.052, -0.06], [0.074, -0.048], [0.08, -0.02]].map(([x, y], i, all) => {
      const [a, b] = [all[Math.max(0, i - 1)]!, all[Math.min(all.length - 1, i + 1)]!];
      return { p: V(x!, y!, 0), out: V(b[1]! - a[1]!, -(b[0]! - a[0]!), 0).normalize() };
    }), 0.014, 0.005), GUN),
    piece(hose([V(0.038, -0.014, 0), V(0.042, -0.03, 0), V(0.034, -0.047, 0)], 0.0042, 6, 4), STEEL),
    // Two more shells on the side of the stock.
    piece([0, 1].reduce((s, i) => s.add(rod(V(-0.17 - i * 0.03, -0.022, 0.026), V(-0.17 - i * 0.03, 0.03, 0.026), 0.0105, 9)), new Shape()), { color: '#7a2a1e', rough: 0.5, metal: 0, bump: 0.1, kind: KIND.plain }),
    piece([0, 1].reduce((s, i) => s.add(rod(V(-0.17 - i * 0.03, -0.034, 0.026), V(-0.17 - i * 0.03, -0.02, 0.026), 0.0112, 9)), new Shape()), BRASS),
    piece(brick(0.075, 0.018, 0.026, -0.185, 0.004, 0.024, 0.004, 0), LEATHER),
  ];
};
const OLIVE: Look = { color: '#465038', rough: 0.55, metal: 0.35, bump: 0.35, kind: KIND.paint };
const grenade = (fine: number): Piece[] => {
  const [sides, rows] = [Math.round(32 * Math.min(fine, 1.5)), Math.round(16 * Math.min(fine, 1.5))];
  // Cast in blocks, so that it breaks into pieces.
  const s = new Shape();
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= sides; i++) {
    const [a, b] = [(i / sides) * Math.PI * 2, (j / rows) * Math.PI];
    const up = -Math.cos(b);
    const groove = (x: number) => smooth(0.05, 0.3, Math.abs(((x % 1) + 1.5) % 1 - 0.5));
    const block = Math.min(groove((i / sides) * 8), groove((j / rows) * 5));
    const high = mix(0.92, 1, Math.abs(up) > 0.86 ? 1 : block);
    const r = 0.082 * Math.sin(b) ** 0.8 * high;
    s.point(V(Math.cos(a) * r, 0.087 + up * 0.093 * mix(1, high, 0.3), Math.sin(a) * r), undefined, block * 0.7);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) {
    const [p, q] = [j * (sides + 1) + i, (j + 1) * (sides + 1) + i];
    s.quad(p, q, q + 1, p + 1);
  }
  s.shade();
  return [
    piece(s, OLIVE),
    piece(hoop(V(0, 0.1, 0), V(0, 1, 0), 0.082, 0.0105, 24, 6, { tall: 0.9 }), lit('#ff5a3c', 4)),
    piece(turned(V(0, 0.163, 0), V(0, 0.228, 0), [[0.034, 0], [0.034, 0.18], [0.028, 0.22], [0.028, 0.62], [0.023, 0.68], [0.023, 0.95], [0.019, 1], [0, 1]], Math.round(12 * fine)), STEEL),
    piece(strap([[-0.012, 0.222], [0.02, 0.232], [0.05, 0.218], [0.075, 0.18], [0.092, 0.13], [0.094, 0.075]].map(([x, y], i, all) => {
      const [a, b] = [all[Math.max(0, i - 1)]!, all[Math.min(all.length - 1, i + 1)]!];
      return { p: V(x!, y!, 0), out: V(-(b[1]! - a[1]!), b[0]! - a[0]!, 0).normalize() };
    }), 0.026, 0.005), STEEL),
    piece(rod(V(0, 0.206, -0.034), V(0, 0.206, 0.034), 0.004, 6), STEEL),
    piece(hoop(V(-0.05, 0.215, 0), V(0, 0, 1), 0.025, 0.0036, 16, 5), STEEL),
    piece(rod(V(0, 0.222, 0), V(0, 0.249, 0), 0.0115, 10, 0.5), lit('#ff3b2a', 6)),
  ];
};

export const WEAPONS: Record<MeleeKind | GunKind | 'grenade', (fine: number) => Piece[]> = { sword, dagger, axe, handgun, shotgun, grenade };
