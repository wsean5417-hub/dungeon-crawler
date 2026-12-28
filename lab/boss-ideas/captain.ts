/** The Captain, twice: a giant of a man, and one who went down with his ship and came back up as part of it. */
import { TorusGeometry, Vector3 } from 'three';
import { both, loft, paint, range, type Ring, sheet, step, tube } from '../../src/render/clay';
import { figure, fist, head, HEAD, jacket, mop, neck, skinAt, skirts, sleeve, strap } from '../../src/render/folk';
import { at, ball, glow, LEATHER, move, type Part, plain, slab, type Stuff, taper, V } from '../../src/render/real';
import { along, BRASS, chain, grow, IRON, put, root, some } from './tools';

const RUST: Stuff = ['#fff', 0.55, 0.75, 0, 0.9];
const OAK: Stuff = ['#6b4526', 0.72, 0, 0, 1];
const DARK_OAK: Stuff = ['#3a261a', 0.72, 0, 0, 1];
const SAIL: Stuff = ['#fff', 0.92, 0, 0, 0.7];
const rusty = (g: ReturnType<typeof tube>) => paint(g, '#4a4d52', ['#7a3d1e', (p) => 0.9 * step(0.1, 0.8, Math.sin(p.x * 9 + 1) * Math.sin(p.y * 7) * Math.sin(p.z * 8 + 2) + 0.2)]);

/** Stands on its crown with the ring on top, arms along z. 1.55 high. */
export function anchor(): Part[] {
  const parts: Part[] = [
    [rusty(loft([[0, 0.06, 0, 0.1, 0.085], [0, 0.2, 0, 0.085, 0.075], [0, 0.7, 0, 0.062, 0.058], [0, 1.24, 0, 0.056, 0.052], [0, 1.4, 0, 0.066, 0.05]], { sides: 12, fine: 4 })), RUST],
    ...both((s): Part[] => [
      [rusty(loft([[0, 0.085, 0, 0.09, 0.08], [0, 0.1, 0.18 * s, 0.088, 0.075], [0, 0.21, 0.4 * s, 0.07, 0.062], [0, 0.4, 0.55 * s, 0.05, 0.045], [0, 0.6, 0.6 * s, 0.012, 0.012]], { sides: 12, fine: 5 })), RUST],
      // The palms, which are what goes round you.
      [rusty(sheet((u, v) => { const k = (v - 0.5) * 2; const w = 0.17 * Math.sin(Math.PI * (0.12 + 0.88 * u)) ** 0.7; return V(k * w, 0.27 + u * 0.36, (0.39 + 0.17 * Math.sin(u * 1.7) - 0.03 * (1 - k * k)) * s); }, 8, 4, 0.035)), RUST],
    ]),
    // The stock, of oak with iron hoops.
    [loft([[-0.46, 1.2, 0, 0.045], [-0.2, 1.2, 0, 0.072], [0, 1.2, 0, 0.085], [0.2, 1.2, 0, 0.072], [0.46, 1.2, 0, 0.045]], { sides: 12, fine: 3, ends: 'flat' }), OAK],
    ...[-0.36, -0.13, 0.13, 0.36].map((x): Part => [loft([[x - 0.022, 1.2, 0, 0.088 - Math.abs(x) * 0.07], [x + 0.022, 1.2, 0, 0.088 - Math.abs(x) * 0.07]], { sides: 14, fine: 1, ends: 'flat' }), IRON]),
    [at(new TorusGeometry(0.105, 0.024, 9, 24), 0, 1.47, 0), IRON],
  ];
  return parts;
}
export const RING = 1.56;

const brimmed = (felt: Stuff, edge: Stuff, big = 1): Part[] => {
  const brim = (u: number, v: number) => {
    const a = u * Math.PI * 2 + Math.PI;
    const corner = (1 + Math.cos(3 * a)) / 2;
    const r = 0.12 + v * (0.07 + 0.15 * corner) * big;
    return V(0.005 + Math.cos(a) * r * 1.05, 1.425 + v ** 1.3 * (0.17 - 0.14 * corner) * big, Math.sin(a) * r * 1.05);
  };
  return [
    [loft([[0.005, 1.405, 0, 0.122, 0.132], [0, 1.47, 0, 0.12, 0.128], [-0.005, 1.55, 0, 0.1, 0.105], [-0.005, 1.575, 0, 0.03]], { sides: 22, fine: 3 }), felt],
    [sheet(brim, 48, 4, 0.016), felt], [tube(range(49).map((i) => brim(i / 48, 1)), 0.0115, 0.0115, 6, 1), edge],
    [tube(range(25).map((i) => { const a = (i / 24) * Math.PI * 2; return V(Math.cos(a) * 0.13, 1.455, Math.sin(a) * 0.137); }), 0.014, 0.014, 6, 1), edge],
  ];
};
/** Sits on the hat, has a hat, and is not afraid of anybody. Its feet are at the origin. */
function gull(): Part[] {
  const white: Stuff = ['#e9e6dc', 0.85, 0, 0, 0.5];
  const wing = (s: number) => paint(loft([[0.05, 0.12, 0.043 * s, 0.012, 0.03], [-0.02, 0.12, 0.056 * s, 0.016, 0.042], [-0.1, 0.105, 0.045 * s, 0.013, 0.03], [-0.18, 0.09, 0.02 * s, 0.004, 0.01]], { sides: 9 }), '#8d979f', ['#1c1e22', (p) => step(-0.09, -0.13, p.x)]);
  return [
    [loft([[0.085, 0.13, 0, 0.03], [0.05, 0.118, 0, 0.052, 0.054], [-0.03, 0.108, 0, 0.056, 0.053], [-0.11, 0.1, 0, 0.028, 0.022], [-0.17, 0.095, 0, 0.03, 0.007]], { sides: 13 }), white],
    [loft([[0.06, 0.13, 0, 0.034], [0.085, 0.18, 0, 0.026], [0.092, 0.215, 0, 0.034], [0.09, 0.232, 0, 0.026]], { sides: 12 }), white],
    ...both((s): Part[] => [[wing(s), ['#fff', 0.8, 0, 0, 0.5]], [ball(0.0065, 0.116, 0.224, 0.02 * s, [1, 1, 1], 7), ['#0b0a0a', 0.1, 0, 0, 0]], [tube([V(-0.01, 0.07, 0.022 * s), V(0.0, 0.035, 0.024 * s), V(-0.006, 0.0, 0.024 * s), V(0.03, -0.002, 0.026 * s)], 0.006, 0.005, 5), ['#d88a2a', 0.5, 0, 0, 0.3]]]),
    [loft([[0.118, 0.214, 0, 0.0125], [0.15, 0.21, 0, 0.01], [0.172, 0.2, 0, 0.003]], { sides: 8 }), ['#e0982c', 0.4, 0, 0, 0.2]],
    // Somebody's gold tooth.
    [ball(0.012, 0.172, 0.19, 0, [1, 1.3, 1], 8), BRASS],
    ...grow(brimmed(['#1a1614', 0.85, 0, 0, 0.6], BRASS, 0.8), 0.24).map(([g, m]): Part => [g.translate(0.09, -0.102, 0), m]),
  ];
}
const plume = (color: string, dark: string): Part[] => {
  const spine = (t: number) => V(0.05 - 0.5 * t, 1.47 + 0.3 * Math.sin(t * 2.5) - 0.1 * t * t, 0.15 + 0.07 * t);
  const vane = sheet((u, v) => { const p = spine(u); const k = (v - 0.5) * 2; const w = 0.1 * Math.sin(Math.PI * (0.08 + 0.9 * u ** 0.8)) ** 0.6 * (1 + 0.1 * Math.sin(u * 60 + k * 2)); return p.add(V(-0.5 * w * Math.abs(k), k * w * 0.8, -w * k * 0.6 - 0.03 * k * k)); }, 34, 4, 0.01);
  return [[paint(vane, color, [dark, (p) => 0.5 + 0.5 * Math.sin(p.x * 90 + p.y * 40)]), ['#fff', 0.9, 0, 0, 0.8]], [tube(range(9).map((i) => spine(i / 8)), 0.009, 0.004, 6), ['#d8cba8', 0.6, 0, 0, 0.3]]];
};

/** Everything he hauls with is on one straight line, in his own size: from the floor behind him, through both fists, to whoever is on the other end. */
const HAUL = { from: V(0.3, 0.93, 0.035), way: V(1, -0.15, 0).normalize() };
export const BIG = 1.78;
/** Where the chain leaves his front hand, in tiles. */
export const haulFrom = () => HAUL.from.clone().addScaledVector(HAUL.way, 0.34).multiplyScalar(BIG);
export const haulWay = HAUL.way;

/** Two and a half tiles of captain. He stands with a hand on his anchor, or hauls somebody in. */
export function captainA(pose: 'stand' | 'haul'): Part[] {
  const skin = '#b5704c';
  const hide: Stuff = [skin, 0.55, 0, 0, 0.7];
  const [belly, chest] = [1.72, 1.62];
  const body = skinAt(belly, chest);
  const coat: Stuff = ['#8e1f22', 0.78, 0, 0, 0.8];
  const lining: Stuff = ['#d9b25c', 0.6, 0.2, 0, 0.6];
  const waist: Stuff = ['#fff', 0.85, 0, 0, 0.7];
  const legs = figure({ trousers: ['#2c3548', 0.9, 0, 0, 0.9], boots: ['#1a1412', 0.38, 0, 0, 0.6], shirt: waist, belly, chest, legs: 1.32, shaft: 0.36, belt: null, peg: -1 });
  paint(legs.at(-1)![0], '#d8cbac', ['#2f4d63', (p) => (Math.sin(p.y * 70) * 3 > 0.4 ? 1 : 0)]);
  const parts: Part[] = [
    ...legs, neck(skin, 1.9),
    ...head({ skin, hair: '#3a1c10', jaw: 1.6, nose: 1.75, angry: 1.5, beard: 0.2, wild: 1.25, moustache: 'walrus', snarl: false }),
    mop('#3a1c10', 0.08, 1.6),
    ...brimmed(['#1c1a20', 0.85, 0, 0, 0.8], BRASS, 1.12), ...plume('#e8e0cc', '#b03a2a'),
    // His own badge: an anchor, what else.
    ...grow(anchor(), 0.085).map(([g]): Part => [g.rotateZ(-0.35).translate(0.155, 1.455, 0), BRASS]),
    ...put(gull(), -0.03, 1.572, -0.02, 0.35),
    // Patch, and a scar through it.
    [ball(0.036, HEAD.x + 0.102, HEAD.y + 0.01, -0.041, [0.42, 0.95, 1], 12), ['#0f0c0a', 0.5, 0, 0, 0.4]],
    [tube(range(19).map((i) => { const a = (i / 18) * Math.PI * 2; return V(HEAD.x - 0.005 + Math.cos(a) * 0.131, HEAD.y + 0.042 + 0.04 * Math.sin(a), Math.sin(a) * 0.111); }), 0.007, 0.007, 5, 1), ['#0f0c0a', 0.5, 0, 0, 0.4]],
    ...both((s): Part[] => [[new TorusGeometry(0.026, 0.0065, 6, 14).translate(HEAD.x + 0.005, HEAD.y - 0.066, 0.112 * s), BRASS]]),
    // Three braids with rings on them.
    ...[-1, 0, 1].flatMap((i): Part[] => {
      const way = (t: number) => V(0.13 + 0.085 * Math.sin(t * 1.8) + (i ? 0 : 0.012), 1.2 - t * (i ? 0.2 : 0.27), i * (0.055 + 0.05 * t));
      return [[root(range(6).map((k) => way(k / 5)), (t) => 0.036 - 0.016 * t, 10, 5, (a, t) => 1 + 0.16 * Math.sin(t * 34 + a)), ['#4a2414', 0.8, 0, 0, 1]],
        ...[0.55, 0.96].map((t): Part => { const p = way(t); return [loft([[p.x, p.y + 0.012, p.z, 0.033 - 0.011 * t], [p.x, p.y - 0.012, p.z, 0.033 - 0.011 * t]], { sides: 11, fine: 1, ends: 'flat' }), BRASS]; })];
    }),
    // The coat.
    ...jacket(body, coat, { gap: 0.8, to: 0.72, out: 0.032 }), ...skirts(0.77, 0.3, coat, { wide: 0.262, deep: 0.205, flare: 1.32, gap: 0.86, ragged: 0.07, folds: 1.3 }),
    ...both((s): Part[] => [
      strap(body, [[1.13, 0.5 * s], [1.0, 0.58 * s], [0.86, 0.66 * s], [0.73, 0.78 * s]], 0.075, lining, 0.054),
      ...range(4).map((i): Part => { const p = body(1.06 - i * 0.088, (0.66 + i * 0.05) * s, 0.062); return [ball(0.019, p.x, p.y, p.z, [1, 1, 1], 9), BRASS]; }),
    ]),
    // A sash with a buckle as large as a plate, and a strap for two pistols.
    strap(body, [[0.755, -3.12], [0.75, -1.5], [0.74, 0], [0.75, 1.5], [0.755, 3.12]], 0.12, ['#c8791f', 0.8, 0, 0, 1], 0.045),
    strap(body, [[0.755, -3.12], [0.75, -1.5], [0.74, 0], [0.75, 1.5], [0.755, 3.12]], 0.062, LEATHER, 0.058),
    [slab(0.028, 0.125, 0.15, 0.247, 0.74, 0, 0.012), BRASS], [slab(0.03, 0.075, 0.095, 0.249, 0.74, 0, 0.01), LEATHER],
    // One leg is a ship's gun.
    [loft([[0.036, 0.42, -0.116, 0.064], [0.034, 0.39, -0.116, 0.086], [0.03, 0.33, -0.118, 0.082], [0.026, 0.27, -0.12, 0.072], [0.016, 0.12, -0.124, 0.06], [0.012, 0.07, -0.126, 0.062], [0.01, 0.045, -0.126, 0.08], [0.01, 0.004, -0.126, 0.083]], { sides: 18, fine: 3, ends: 'flat' }), BRASS],
    ...[0.355, 0.255, 0.095].map((y, i): Part => [loft([[0.031 - i * 0.008, y, -0.118 - i * 0.003, [0.092, 0.08, 0.07][i]!], [0.031 - i * 0.008, y + 0.022, -0.118 - i * 0.003, [0.092, 0.08, 0.07][i]!]], { sides: 18, fine: 1, ends: 'flat' }), IRON]),
    [tube([V(-0.045, 0.36, -0.12), V(-0.075, 0.4, -0.13), V(-0.1, 0.39, -0.14), V(-0.13, 0.42, -0.14)], 0.009, 0.007, 5), ['#c8bea4', 0.9, 0, 0, 0.8]],
  ];
  // Shoulders like capstans.
  const shoulder = (s: number): Part[] => [[ball(0.128, -0.02, 1.115, 0.3 * s, [1.08, 0.5, 1], 16), BRASS], ...range(11).map((i): Part => { const a = -1.7 + (i / 10) * 3.4; const p = V(-0.02 + Math.sin(a) * 0.128, 1.105, (0.305 + Math.cos(a) * 0.12) * s); return [taper(p, p.clone().add(V(Math.sin(a) * 0.012, -0.1, Math.cos(a) * 0.02 * s)), 0.016, 0.013, 6), lining]; })];
  const reach = (elbow: Vector3, wrist: Vector3, grip: Vector3, way: Vector3, s: number): Part[] => {
    const cuff = (k: number) => wrist.clone().lerp(elbow, k);
    const ring = (k: number, r: number): Ring => { const p = cuff(k); return [p.x, p.y, p.z, r]; };
    return [...sleeve(V(-0.02, 1.075, 0.285 * s), elbow, wrist, coat, { size: 1.72 }), ...fist(grip, way, elbow, hide, 1.5),
      [loft([ring(0.02, 0.09), ring(0.2, 0.108), ring(0.42, 0.116)], { sides: 18, fine: 3, ends: 'flat' }), lining], [loft([ring(-0.06, 0.066), ring(0.04, 0.074)], { sides: 14, fine: 2, shape: (a) => 1 + 0.08 * Math.sin(a * 9) }), ['#ded4ba', 0.9, 0, 0, 0.8]],
      ...shoulder(s)];
  };
  if (pose === 'haul') {
    const near = HAUL.from.clone();
    const far = near.clone().addScaledVector(HAUL.way, 0.19);
    parts.push(...reach(V(0.03, 0.87, 0.44), V(0.235, 0.905, 0.13), near, HAUL.way, 1), ...reach(V(0.12, 0.9, -0.42), V(0.42, 0.925, -0.08), far, HAUL.way, -1));
    const whole = grow(parts, BIG);
    const hand = near.clone().multiplyScalar(BIG);
    // What he has hauled in already lies beside him.
    whole.push(...chain([haulFrom(), hand, hand.clone().add(V(-0.08, -0.12, 0.16)), V(0.38, 0.95, 0.7), V(0.3, 0.45, 0.84), V(0.16, 0.075, 0.9), V(-0.2, 0.06, 0.95), V(-0.62, 0.06, 0.78), V(-0.98, 0.06, 0.5), V(-1.22, 0.06, 0.72), V(-1.02, 0.06, 0.98), V(-0.74, 0.075, 0.74), V(-0.92, 0.12, 0.42), V(-1.3, 0.06, 0.36)], 0.062));
    return whole;
  }
  const [anchorAt, lean] = [V(0.46, 0, 0.98), 0.0];
  // One fist round the shank under the stock, the other on the chain.
  const shank = V(anchorAt.x / BIG, 0.585, anchorAt.z / BIG);
  const chained = V(0.4, 0.95, -0.36);
  const down = V(0.05, 1, -0.16).normalize();
  parts.push(...reach(V(0.02, 0.84, 0.5), V(0.205, 0.64, 0.52), shank, V(0, 1, 0), 1), ...reach(V(0.0, 0.84, -0.47), V(0.31, 0.915, -0.4), chained, down, -1));
  const whole = grow(parts, BIG);
  const h = chained.clone().multiplyScalar(BIG);
  whole.push(...put(anchor(), anchorAt.x, 0.0, anchorAt.z, 0.35, lean));
  const ring = V(anchorAt.x, RING, anchorAt.z);
  whole.push(...chain([ring, V(0.62, 1.5, 0.86), V(0.8, 1.16, 0.45), V(0.84, 1.08, 0.05), V(0.82, 1.3, -0.4), h.clone().addScaledVector(down, 0.14), h, h.clone().addScaledVector(down, -0.2), V(0.72, 0.8, -0.7), V(0.74, 0.3, -0.72), V(0.78, 0.07, -0.66), V(1.02, 0.06, -0.5), V(1.24, 0.06, -0.72), V(1.1, 0.06, -1.0), V(0.8, 0.06, -1.02), V(0.6, 0.06, -1.16)], 0.06));
  return whole;
}

/** He went down with his ship. Neither of them stayed down. */
export function captainB(): Part[] {
  const roll = some(41);
  const plank: Stuff = ['#fff', 0.75, 0, 0, 1];
  // The bows are his chest: a keel in front, boards lapped over each other, and a rail round the top.
  const half = (y: number, a: number) => {
    const t = (y - 0.72) / 1.2;
    const wide = 0.36 + 0.42 * Math.sin(Math.min(1, t * 1.05) * 1.45);
    const deep = 0.3 + 0.42 * t;
    const c = Math.cos(a);
    const front = c > 0 ? deep * c ** 0.75 * 1.05 + 0.1 * t * c ** 6 : -0.36 * Math.abs(c) ** 0.7;
    return V(front, y, Math.sin(a) * wide * (c > 0 ? 1 - 0.22 * c : 1));
  };
  const lap = 9;
  const hull = sheet((u, v) => { const p = half(0.72 + v * 1.2, u * Math.PI * 2); const k = 1 + 0.045 * (1 - ((v * lap) % 1)); return V(p.x * k, p.y, p.z * k); }, 44, 54, 0.03);
  paint(hull, '#6f4a2b', ['#4a2f1c', (p) => (Math.floor(((p.y - 0.72) / 1.2) * lap) % 2 ? 0.75 : 0)], ['#2f5a4c', (p) => 0.75 * step(1.25, 0.78, p.y)], ['#8f2b20', (p) => (p.y > 1.655 && p.y < 1.785 ? 0.85 : 0)]);
  const parts: Part[] = [
    [hull, plank], [loft([[0, 0.72, 0, 0.36, 0.3], [0, 0.76, 0, 0.38, 0.32]], { sides: 24, fine: 1, ends: 'flat' }), DARK_OAK],
    [loft([[0.02, 1.8, 0, 0.72, 0.5], [0.02, 1.84, 0, 0.72, 0.5]], { sides: 28, fine: 1, ends: 'flat' }), OAK],
    // Keel and rail.
    [root([V(0.3, 0.68, 0), V(0.44, 0.9, 0), V(0.6, 1.3, 0), V(0.77, 1.72, 0), V(0.88, 2.0, 0), V(0.86, 2.14, 0), V(0.76, 2.12, 0)], (t) => 0.055 - 0.015 * t, 10), DARK_OAK],
    [tube(range(37).map((i) => { const p = half(1.92, (i / 36) * Math.PI * 2); return V(p.x * 1.04, 1.94, p.z * 1.04); }), 0.045, 0.045, 9, 1), DARK_OAK],
    // Shot away on one side, and the lamp is still lit in there.
    ...(() => { const a = -0.62; const p = half(1.36, a); const out = V(Math.cos(a) * 1.0, -0.15, Math.sin(a)).normalize(); const how = along(p.clone().addScaledVector(out, 0.02), out);
      return move([[ball(0.17, -0.012, 0, 0, [0.22, 1, 1.15], 18), ['#090504', 1, 0, 0, 0]], [ball(0.075, 0.01, -0.02, 0, [0.6, 1.2, 1], 14), glow('#58ffb4', 3.4)],
        ...range(9).map((i): Part => { const b = i * 0.698 + 0.2; const r = 0.185; return [slab(0.05, 0.13 + roll(0, 0.07), 0.055, 0.015, 0, 0, 0.008).rotateX(-b + roll(-0.4, 0.4)).translate(0, Math.cos(b) * r, Math.sin(b) * r * 1.15), i % 2 ? OAK : DARK_OAK]; })], how); })(),
    // A patch, nailed on by somebody in a hurry.
    ...(() => { const a = 0.8; const p = half(1.4, a).multiplyScalar(1); const out = V(Math.cos(a), -0.2, Math.sin(a)).normalize(); const how = along(p.clone().addScaledVector(out, 0.045), out);
      return move([-1, 0, 1].flatMap((i): Part[] => [[slab(0.04, 0.09, 0.4 - Math.abs(i) * 0.05, 0, i * 0.098, i * 0.02, 0.01).rotateX(0.18), ['#9a7142', 0.75, 0, 0, 0.9]], ...both((s): Part[] => [[ball(0.014, 0.022, i * 0.098 - 0.028 * s, 0.14 * s, [1, 1, 1], 7), IRON]])]), how); })(),
    ...range(16).map((): Part => { const a = roll(-2.6, 2.6); const y = roll(0.8, 1.2); const p = half(y, a); const r = roll(0.022, 0.045); const n = V(Math.cos(a), 0, Math.sin(a)); return [taper(p.clone(), p.clone().addScaledVector(n, 0.045 + r), r * 1.35, r * 0.6, 7), ['#c9c2a8', 0.8, 0, 0, 1]]; }),
  ];
  // Legs: two thick timbers with iron boots.
  parts.push(...both((s): Part[] => [
    [root([V(-0.02, 0.86, 0.2 * s), V(0.05, 0.62, 0.27 * s), V(0.06, 0.45, 0.29 * s), V(-0.02, 0.2, 0.31 * s)], (t) => 0.165 - 0.05 * t, 12, 4, (a) => 1 + 0.05 * Math.sin(a * 6)), DARK_OAK],
    ...[[0.62, 0.05, 0.27, 0.152], [0.33, 0.035, 0.302, 0.133]].map(([y, x, z, r]): Part => [loft([[x!, y! - 0.025, z! * s, r!], [x!, y! + 0.025, z! * s, r!]], { sides: 16, fine: 1, ends: 'flat' }), IRON]),
    [loft([[-0.02, 0.03, 0.31 * s, 0.15], [-0.02, 0.16, 0.31 * s, 0.14], [-0.02, 0.27, 0.31 * s, 0.155]], { sides: 16, fine: 2, ends: 'flat' }), ['#241c18', 0.45, 0, 0, 0.6]],
    [loft([[-0.12, 0.075, 0.31 * s, 0.1, 0.07], [0.08, 0.1, 0.325 * s, 0.13, 0.095], [0.26, 0.075, 0.345 * s, 0.12, 0.075], [0.34, 0.06, 0.35 * s, 0.07, 0.05]], { sides: 14, fine: 3 }), ['#241c18', 0.45, 0, 0, 0.6]],
    [slab(0.12, 0.03, 0.17, 0.14, 0.185, 0.33 * s, 0.01), BRASS],
  ]));
  // The mast grows out of his back, and what is left of the sail is his cape.
  const mast = (t: number) => V(-0.3 - 0.34 * t, 1.3 + 2.15 * t, 0);
  const yard = mast(0.7);
  parts.push([taper(mast(0), mast(1), 0.095, 0.055, 14), OAK], [ball(0.075, ...(mast(1.01).toArray() as [number, number, number]), [1, 1, 1], 12), BRASS],
    [taper(V(yard.x + 0.09, yard.y, -1.12), V(yard.x + 0.09, yard.y, 1.12), 0.05, 0.05, 10), DARK_OAK],
    ...[-0.05, 0.05].map((z): Part => [tube(range(11).map((i) => { const a = (i / 10) * Math.PI * 2; return V(yard.x + 0.03 + Math.cos(a) * 0.13, yard.y + Math.sin(a) * 0.085, z); }), 0.018, 0.018, 6, 1), ['#a3834f', 0.9, 0, 0, 1]]));
  const sail = sheet((u, v) => {
    const k = (u - 0.5) * 2;
    const tear = 0.12 * Math.sin(u * 37) * Math.cos(u * 17) + 0.1 * Math.abs(Math.sin(u * 9 + 1));
    const far = v * (1.62 - 0.1 * Math.abs(k) - tear);
    return V(yard.x + 0.04 - 0.5 * Math.sin(v * 2.2) * (1 - 0.35 * k * k) + 0.05 * Math.sin(u * 19) * v - 0.12 * v, yard.y - 0.03 - far, k * (1.02 - 0.12 * v) + 0.03 * Math.sin(v * 9));
  }, 40, 16, 0.018);
  parts.push([paint(sail, '#c4b797', ['#6d6249', (p) => 0.6 * step(1.9, 1.2, p.y) + 0.35 * Math.max(0, Math.sin(p.z * 9.6))], ['#7e2620', (p) => (Math.abs(((p.z + 3) % 0.5) - 0.25) < 0.07 ? 0.8 : 0)]), SAIL],
    ...both((s): Part[] => [[tube([V(yard.x + 0.09, yard.y, 1.08 * s), V(-0.28, 2.3, 0.86 * s), V(-0.1, 1.95, 0.66 * s)], 0.014, 0.014, 6), ['#a3834f', 0.9, 0, 0, 1]], [tube([V(yard.x + 0.09, yard.y, 1.05 * s), mast(0.86), mast(0.97)], 0.012, 0.012, 6, 1), ['#a3834f', 0.9, 0, 0, 1]]]));
  // His own old head, with a beard of rope and a green light behind the eyes.
  const hair = '#6f7f6a';
  const face: Part[] = [
    neck('#8a9a86', 1.7), ...head({ skin: '#93a38c', hair, jaw: 1.35, nose: 2.0, gaunt: 1.5, angry: 1.7, eyes: '#6dffc0', lids: '#2c3a30', snarl: true }), mop(hair, 0.12, 2),
    ...range(13).map((i): Part => { const k = (i - 6) / 6; const long = 0.25 - 0.09 * Math.abs(k) + 0.05 * Math.sin(i * 5); const z = k * 0.085; const x = 0.115 - 0.06 * k * k; return [root([V(x, 1.262 + 0.03 * k * k, z), V(x + 0.045, 1.2, z * 1.15), V(x + 0.055, 1.2 - long * 0.5, z * 1.4), V(x + 0.04 + 0.02 * Math.sin(i * 3), 1.2 - long, z * 1.5 + 0.02 * Math.sin(i * 7))], (t) => 0.021 - 0.005 * t, 7, 6, (a, t) => 1 + 0.18 * Math.sin(t * 50 + a)), i % 3 ? ['#a08a5c', 0.9, 0, 0, 0.8] : ['#7d7a50', 0.9, 0, 0, 0.8]]; }),
    // A hat that has been to the bottom, worn broadside on, with a lantern where the feather was.
    [sheet((u, v) => { const a = u * Math.PI * 2; const c = Math.abs(Math.sin(a)); return V(0.0 + Math.cos(a) * (0.125 + 0.035 * v), 1.41 + v * (0.115 + 0.05 * (1 - c)) - 0.09 * v * c ** 6, Math.sin(a) * (0.13 + v * 0.27)); }, 44, 5, 0.018), ['#1f2a2c', 0.85, 0, 0, 1.1]],
    [tube(range(45).map((i) => { const a = (i / 44) * Math.PI * 2; const c = Math.abs(Math.sin(a)); return V(Math.cos(a) * 0.16, 1.525 + 0.05 * (1 - c) - 0.09 * c ** 6, Math.sin(a) * 0.4); }), 0.0125, 0.0125, 6, 1), ['#8a8a5a', 0.5, 0.7, 0, 0.8]],
    [loft([[0, 1.4, 0, 0.12, 0.12], [0, 1.5, 0, 0.12, 0.115], [0, 1.57, 0, 0.05, 0.05]], { sides: 18, fine: 3 }), ['#1f2a2c', 0.85, 0, 0, 1]],
    ...range(5).map((i): Part => [taper(V(0.158, 1.49, 0), V(0.162, 1.49 + Math.cos(i * 1.257) * 0.055, Math.sin(i * 1.257) * 0.055), 0.024, 0.007, 7), ['#c4552e', 0.7, 0, 0, 1]]),
  ];
  parts.push(...grow(face, 1.95).map(([g, m]): Part => [g.translate(0.24, 0.0, 0), m]));
  // The collar of his coat comes up out of the deck, lace and all.
  parts.push([loft([[0.02, 1.8, 0, 0.52, 0.36], [0.06, 1.98, 0, 0.44, 0.33], [0.14, 2.12, 0, 0.27, 0.24], [0.17, 2.2, 0, 0.22, 0.2]], { sides: 26, fine: 4, ends: 'flat', shape: (a, t) => 1 + 0.03 * Math.sin(a * 7 + t * 4) }), ['#2a4a50', 0.85, 0, 0, 1]],
    [loft(range(25).map((i): Ring => { const a = (i / 24) * Math.PI * 2; return [0.16 + Math.cos(a) * 0.21, 2.17 + 0.02 * Math.sin(a * 9), Math.sin(a) * 0.23, 0.05, 0.055]; }), { sides: 9, fine: 2 }), ['#c9c3a4', 0.9, 0, 0, 1]]);
  // The right hand has the crank, the left arm is the cathead: a drum full of chain, and the anchor hanging from it.
  const green: Stuff = ['#93a38c', 0.55, 0, 0, 0.8];
  const cloth: Stuff = ['#2a4a50', 0.85, 0, 0, 1];
  const arm = (a: Vector3, b: Vector3, c: Vector3, r: number): Part[] => [[root([a, a.clone().lerp(b, 0.5), b, b.clone().lerp(c, 0.5), c], (t) => r * (1.1 - 0.35 * t), 13, 5, (_, t) => 1 + 0.04 * Math.sin(t * 60)), cloth]];
  const drum = V(0.62, 1.5, 0.98);
  parts.push([ball(0.23, 0.0, 1.95, 0.72, [1.1, 0.75, 1], 18), DARK_OAK], [ball(0.21, 0.0, 1.95, -0.72, [1.1, 0.75, 1], 18), DARK_OAK]);
  parts.push(...arm(V(0, 1.9, 0.74), V(0.12, 1.62, 1.0), V(0.36, 1.5, 0.98), 0.14),
    // The boom.
    [slab(1.15, 0.13, 0.12, 0.78, 1.36, 0.98, 0.03), OAK], ...[0.42, 0.86, 1.28].map((x): Part => [slab(0.06, 0.15, 0.14, x, 1.36, 0.98, 0.015), IRON]),
    ...both((s): Part[] => [[slab(0.16, 0.32, 0.04, drum.x, 1.48, drum.z + 0.17 * s, 0.02), IRON], [at(new TorusGeometry(0.19, 0.022, 8, 26), drum.x, drum.y + 0.08, drum.z + 0.14 * s), IRON]]),
    [taper(V(drum.x, drum.y + 0.08, drum.z - 0.36), V(drum.x, drum.y + 0.08, drum.z + 0.22), 0.035, 0.035, 10), IRON], [taper(V(drum.x, drum.y + 0.08, drum.z - 0.13), V(drum.x, drum.y + 0.08, drum.z + 0.13), 0.11, 0.11, 16), OAK],
    ...chain(range(31).map((i) => { const a = i * 0.62; return V(drum.x + Math.cos(a) * 0.165, drum.y + 0.08 + Math.sin(a) * 0.165, drum.z - 0.1 + (i / 30) * 0.2); }), 0.045),
    // Crank and the hand on it.
    [taper(V(drum.x, drum.y + 0.08, drum.z - 0.35), V(drum.x + 0.14, drum.y + 0.27, drum.z - 0.35), 0.028, 0.024, 8), IRON]);
  const tip = V(1.32, 1.42, 0.98);
  parts.push([at(new TorusGeometry(0.085, 0.03, 8, 22), tip.x, tip.y, tip.z), IRON], [taper(V(tip.x, tip.y, tip.z - 0.06), V(tip.x, tip.y, tip.z + 0.06), 0.03, 0.03, 10), BRASS]);
  const crank = V(drum.x + 0.14, drum.y + 0.27, drum.z - 0.46);
  parts.push([taper(V(crank.x, crank.y, crank.z + 0.12), V(crank.x, crank.y, crank.z - 0.13), 0.034, 0.034, 9), OAK]);
  parts.push(...arm(V(0, 1.9, -0.74), V(0.12, 1.5, -1.04), V(0.42, 1.24, -1.0), 0.135), ...fist(V(0.52, 1.18, -1.0), V(0.1, 1, 0.0), V(0.12, 1.5, -1.04), green, 2.4),
    // A boarding axe in it.
    [taper(V(0.45, 0.5, -1.0), V(0.63, 2.2, -1.0), 0.038, 0.034, 9), OAK]);

  const top = V(0.6, 1.95, -1.0);
  parts.push(...move([[slab(0.14, 0.22, 0.12, 0, 0, 0, 0.02), IRON],
    [loft([[0.05, 0, 0, 0.045, 0.09], [0.2, -0.02, 0, 0.03, 0.12], [0.36, -0.05, 0, 0.006, 0.22]], { sides: 12, fine: 4 }), ['#9aa0a4', 0.32, 0.9, 0, 0.3]], [taper(V(-0.05, 0, 0), V(-0.24, 0.03, 0), 0.045, 0.006, 6), ['#9aa0a4', 0.32, 0.9, 0, 0.3]]], along(top, V(1, -0.1, 0))));
  // From the drum along the boom, over the wheel, and down to the ring.
  const lift = 0.0;
  parts.push(...chain([V(drum.x + 0.02, drum.y + 0.255, drum.z), V(0.95, 1.63, 0.98), V(1.28, 1.535, 0.98), V(1.42, 1.44, 0.98), V(1.435, 1.3, 0.98), V(1.435, lift + 1.03, 0.98)], 0.045));
  parts.push(...grow(anchor(), 0.68).map(([g, m]): Part => [g.rotateY(1.2).translate(1.435, lift + 0.02, 0.98), m]));

  return parts;
}

/** His ship, with its side to -x and guns at these places along z. y is 0 where the room's floor is. */
export function ship(guns: number[], long: number, firing: number[] = []): Part[] {
  const side = (z: number, y: number) => 0.55 - 0.5 * Math.sin(Math.min(1, (y + 2.4) / 3.3) * 2.2) * (1 - (Math.abs(z) / (long * 0.56)) ** 4) + 0.5 * (Math.abs(z) / (long * 0.5)) ** 4;
  const [bottom, top] = [-2.3, 1.15];
  const rows = 14;
  const hull = sheet((u, v) => { const y = bottom + v * (top - bottom); const z = (u - 0.5) * long; return V(side(z, y) - 0.05 * (1 - ((v * rows) % 1)), y + 0.12 * (Math.abs(z) / (long / 2)) ** 2, -z); }, 40, 70, 0.05);
  paint(hull, '#6a4226', ['#4a2d1b', (p) => (Math.floor(((p.y - bottom) / (top - bottom)) * rows) % 2 ? 0.7 : 0)], ['#1d2a2c', (p) => step(-0.9, -1.6, p.y)], ['#a8792c', (p) => (p.y > 0.62 && p.y < 0.8 ? 0.8 : 0)]);
  const rail = (y: number, r: number, stuff: Stuff, out = 0): Part => [tube(range(17).map((i) => { const z = (i / 16 - 0.5) * long; return V(side(z, y) + out, y + 0.12 * (Math.abs(z) / (long / 2)) ** 2, z); }), r, r, 8, 2), stuff];
  const parts: Part[] = [[hull, ['#fff', 0.7, 0, 0, 0.9]], rail(top, 0.07, DARK_OAK), rail(top + 0.36, 0.05, BRASS), rail(-0.35, 0.055, DARK_OAK, -0.03),
    ...range(Math.floor(long / 0.42)).map((i): Part => { const z = -long / 2 + 0.3 + i * 0.42; const x = side(z, top); const y = 0.12 * (Math.abs(z) / (long / 2)) ** 2; return [taper(V(x, top + y, z), V(x, top + 0.36 + y, z), 0.036, 0.026, 8), OAK]; }),
    [plain(1.3, 0.1, long * 0.8, 1.35, top - 0.2, 0), ['#6b4a2c', 0.8, 0, 0, 1]]];
  for (const z of guns) {
    const x = side(z, 0.18) - 0.09;
    parts.push([slab(0.1, 0.56, 0.62, x - 0.03, 0.2, z, 0.03), ['#a8792c', 0.6, 0.2, 0, 0.7]], [plain(0.112, 0.44, 0.5, x - 0.032, 0.2, z), ['#060403', 1, 0, 0, 0]],
      ...put([[slab(0.05, 0.46, 0.54, 0, 0.23, 0, 0.02), ['#8e2a1c', 0.7, 0, 0, 0.9]], [slab(0.02, 0.38, 0.06, -0.03, 0.22, -0.14, 0.01), IRON], [slab(0.02, 0.38, 0.06, -0.03, 0.22, 0.14, 0.01), IRON]], x - 0.07, 0.5, z, 0, 1.05),
      [loft([[x + 0.4, 0.17, z, 0.17], [x + 0.05, 0.18, z, 0.15], [x - 0.3, 0.19, z, 0.115], [x - 0.42, 0.19, z, 0.13], [x - 0.5, 0.19, z, 0.155], [x - 0.53, 0.19, z, 0.145]], { sides: 18, fine: 3, ends: 'flat' }), IRON],
      [taper(V(x - 0.5, 0.19, z), V(x - 0.536, 0.19, z), 0.088, 0.09, 16), firing.includes(z) ? glow('#ff9a3a', 4) : ['#020202', 1, 0, 0, 0]],
      ...[0.02, -0.26].map((d): Part => [loft([[x + d, 0.185, z, 0.158 + d * 0.1], [x + d - 0.05, 0.186, z, 0.156 + d * 0.1]], { sides: 18, fine: 1, ends: 'flat' }), BRASS]));
  }
  // Masts with furled and full sails, shrouds, and lamps.
  for (const [i, z] of [-0.27, 0.22].map((k) => k * long).entries()) {
    parts.push([taper(V(1.3, top - 0.2, z), V(1.3, 5.6, z), 0.16, 0.09, 14), OAK]);
    for (const [y, w, drop] of [[2.35 + i * 0.1, 1.75, 0], [4.35, 1.5, 1.7]] as const) {
      parts.push([taper(V(1.12, y, z - w), V(1.12, y, z + w), 0.06, 0.06, 10), DARK_OAK]);
      if (drop) parts.push([paint(sheet((u, v) => { const k = (u - 0.5) * 2; return V(1.08 - 0.55 * Math.sin(v * 2.7) * (1 - 0.4 * k * k), y - 0.05 - v * drop, z + k * (w - 0.08 + 0.12 * v)); }, 20, 12, 0.02), '#d6c8a4', ['#8a2a22', (p) => (Math.abs(((p.z + 20) % 0.7) - 0.35) < 0.17 ? 0.85 : 0)]), SAIL]);
      else parts.push([loft(range(13).map((j): Ring => [1.05, y - 0.13 - 0.03 * (j % 2), z - w * 0.94 + (j / 12) * w * 1.88, 0.11 + 0.03 * (j % 2), 0.12]), { sides: 12, fine: 3 }), ['#c9bb98', 0.92, 0, 0, 0.9]]);
    }
    for (const s of [-1, -0.5, 0, 0.5, 1]) parts.push([taper(V(side(z, top) + 0.02, top + 0.1, z + s * 0.75), V(1.25, 4.2, z + s * 0.1), 0.018, 0.015, 6), ['#8a7148', 0.9, 0, 0, 0.9]]);
    for (const k of [0.2, 0.36, 0.5, 0.62]) { const [a, b] = [V(side(z, top) + 0.02, top + 0.1, 0), V(1.25, 4.2, 0)]; const p = a.lerp(b, k); parts.push([taper(V(p.x, p.y, z - 0.75 + 0.65 * k), V(p.x, p.y, z + 0.75 - 0.65 * k), 0.012, 0.012, 5), ['#8a7148', 0.9, 0, 0, 0.9]]); }
  }
  for (const z of [-0.42, -0.03, 0.4].map((k) => k * long)) { const x = side(z, top) - 0.05; parts.push([taper(V(x, top + 0.38, z), V(x, top + 0.5, z), 0.03, 0.03, 8), IRON], [taper(V(x, top + 0.5, z), V(x, top + 0.74, z), 0.085, 0.1, 10), glow('#ffb45a', 4)], [taper(V(x, top + 0.74, z), V(x, top + 0.84, z), 0.12, 0.03, 10), BRASS]); }

  return parts;
}
