/**
 * The space troopers: soldiers' kit that was made on Earth and has been mended in space ever since. Underneath a combat
 * uniform, a plate carrier, webbing and knee pads; on top a sealed collar and mask, a rebreather, tape over every seam,
 * plates that do not match and soles that stick to a deck. The joints are where `rig.ts` has them for anybody shaped like
 * a person. Models face along x, so their right hand is at positive z.
 */
import { BufferGeometry, Matrix4, Quaternion, Vector3 } from 'three';
import { type Bound, BRASS, but, DARK, GLASS, GUN, KIND, lit, type Look, moved, type Piece, piece, RUBBER, STEEL, type Where } from './kit';
import { brick, clamp, cone, cut, egg, type Field, grain, hoop, hose, melt, mix, net, netting, plating, rod, Shape, smooth, strap, stud, turned, V } from './mesh';
import { carbine, FORE, rifle, TAPE } from './rifles';
import type { Skeleton } from '../rig';
import type { Steps } from '../steps';
import { around, buckle, hand, onto, tied } from './suit';

const [HIPS, CHEST, SKULL] = [0, 1, 2];
type Side = 'R' | 'L';
const ARM = { R: 3, L: 6 };
const LEG = { R: 9, L: 12 };
const ITEM = { R: 15, L: 16 };
const SIDES = ['R', 'L'] as const;
const sign = (s: Side) => (s === 'R' ? 1 : -1);
const UP = V(0, 1, 0);

export type Duty = 'marksman' | 'hunter';
/** What one of them wears that another may not. */
interface Dress {
  uniform: string;
  plate: string;
  /** Plates that came from somewhere else. */
  spare: string;
  spare2: string;
  /** The cloth of his carrier and bags. */
  vest: string;
  webbing: string;
  mark: string;
  light: string;
  /** A painted steel helmet, one with a cloth cover and things tucked under its band, or one with plates riveted on. */
  helmet: 'bare' | 'cover' | 'riveted';
  /** What he looks through: one low band of glass, or two round ones. */
  eyes: 'band' | 'round';
  /** One tin on the side of the mask, or two hoses to the chest. */
  breath: 'tin' | 'hoses';
  number: string;
  /** What is on the back beside the tank. */
  back: 'roll' | 'radio' | 'plain';
  /** Which shoulder has a plate on it, and which knee pad is not like the other. */
  shoulder: Side;
  knee: Side;
}
const OLIVE = { uniform: '#535741', plate: '#7a8069', vest: '#555a45', webbing: '#64573b', mark: '#7a2124', light: '#ff4a3c' };
const NAVY = { uniform: '#3d4657', plate: '#50657f', vest: '#435268', webbing: '#57523f', mark: '#c79a2c', light: '#ffb43a' };
const DRESS: Record<Duty, Dress[]> = {
  marksman: [
    { ...OLIVE, spare: '#9b9a90', spare2: '#3c4a58', helmet: 'cover', eyes: 'band', breath: 'hoses', number: '07', back: 'roll', shoulder: 'L', knee: 'R' },
    { ...OLIVE, spare: '#8a7d5e', spare2: '#8f9296', helmet: 'riveted', eyes: 'round', breath: 'tin', number: '31', back: 'radio', shoulder: 'L', knee: 'L' },
    { ...OLIVE, spare: '#44505c', spare2: '#a39f92', helmet: 'bare', eyes: 'band', breath: 'tin', number: '12', back: 'plain', shoulder: 'L', knee: 'R' },
  ],
  hunter: [
    { ...NAVY, spare: '#8d8768', spare2: '#8b8e90', helmet: 'bare', eyes: 'round', breath: 'hoses', number: '24', back: 'plain', shoulder: 'R', knee: 'L' },
    { ...NAVY, spare: '#94979a', spare2: '#5d6548', helmet: 'cover', eyes: 'round', breath: 'tin', number: '09', back: 'roll', shoulder: 'L', knee: 'R' },
    { ...NAVY, spare: '#5c6348', spare2: '#8d8768', helmet: 'riveted', eyes: 'band', breath: 'hoses', number: '58', back: 'radio', shoulder: 'R', knee: 'L' },
  ],
};
export const DRESSES = 3;

/** How each stands: turned a little to the side that shoots, and one of them stooped over a short gun. */
interface Stand { yaw: number; stoop: number; grip: Vector3; to: Record<Side, Vector3>; nod: number; tilt: number }
const STAND: Record<Duty, Stand> = {
  marksman: { yaw: 0.2, stoop: 0.03, grip: V(0.33, 1.075, 0.12), to: { R: V(0.316, 1.012, 0.133), L: V(0.532, 1.062, 0.087) }, nod: 0.05, tilt: 0.05 },
  hunter: { yaw: 0.16, stoop: 0.17, grip: V(0.335, 0.905, 0.15), to: { R: V(0.322, 0.842, 0.163), L: V(0.52, 0.882, 0.118) }, nod: 0.03, tilt: 0 },
};
interface Limb { from: Vector3; elbow: Vector3; to: Vector3 }
/** Two bones of these lengths, with the joint towards `pole`. */
function limbOf(from: Vector3, to: Vector3, upper: number, lower: number, pole: Vector3): Limb {
  const way = to.clone().sub(from);
  const far = Math.min(way.length(), (upper + lower) * 0.995);
  way.normalize();
  const x = (upper * upper - lower * lower + far * far) / (2 * far);
  const out = pole.clone().addScaledVector(way, -pole.dot(way)).normalize();
  return { from, to, elbow: from.clone().addScaledVector(way, x).addScaledVector(out, Math.sqrt(Math.max(0, upper * upper - x * x))) };
}

/** The upper body is drawn straight, and then stooped and turned: the higher up, the more. */
function bending({ yaw, stoop }: Stand) {
  const lean = (y: number) => stoop * smooth(0.72, 0.92, y);
  const turn = (y: number) => yaw * smooth(0.76, 1.02, y);
  const on = (v: Vector3, y = v.y): Vector3 => {
    const [a, b] = [turn(y), lean(y)];
    const [x, z] = [v.x * Math.cos(a) - v.z * Math.sin(a), v.x * Math.sin(a) + v.z * Math.cos(a)];
    return v.set(x * Math.cos(b) + (v.y - 0.75) * Math.sin(b), 0.75 + (v.y - 0.75) * Math.cos(b) - x * Math.sin(b), z);
  };
  /** The other way round, for fields. */
  const off = (x: number, y: number, z: number, out: Vector3): Vector3 => {
    if (y < 0.7) return out.set(x, y, z);
    let [own, dx, dy] = [y, x, y - 0.75];
    for (let i = 0; i < 3; i++) {
      const b = lean(own);
      dx = x * Math.cos(b) - (y - 0.75) * Math.sin(b);
      dy = x * Math.sin(b) + (y - 0.75) * Math.cos(b);
      own = 0.75 + dy;
    }
    const a = turn(own);
    return out.set(dx * Math.cos(a) + z * Math.sin(a), 0.75 + dy, -dx * Math.sin(a) + z * Math.cos(a));
  };
  const v = V(0, 0, 0);
  const n = V(0, 0, 0);
  const shape = (s: Shape): Shape => {
    for (let i = 0; i < s.count; i++) {
      s.at(i, v);
      if (v.y < 0.7) continue;
      const [a, b] = [turn(v.y), lean(v.y)];
      n.fromArray(s.n, i * 3);
      const [x, z] = [n.x * Math.cos(a) - n.z * Math.sin(a), n.x * Math.sin(a) + n.z * Math.cos(a)];
      n.set(x * Math.cos(b) + n.y * Math.sin(b), n.y * Math.cos(b) - x * Math.sin(b), z).toArray(s.n, i * 3);
      on(v).toArray(s.p, i * 3);
    }
    return s;
  };
  return { on, off, shape };
}
type Bending = ReturnType<typeof bending>;

// The trunk, in a jacket: how wide, how deep and how far forward it is at each height.
const RINGS: [y: number, wide: number, deep: number, x: number][] = [
  [0.6, 0.128, 0.088, -0.006], [0.68, 0.143, 0.103, -0.006], [0.76, 0.139, 0.1, 0], [0.82, 0.142, 0.102, 0.004], [0.9, 0.152, 0.108, 0.006],
  [0.98, 0.171, 0.116, 0.004], [1.05, 0.186, 0.118, -0.002], [1.1, 0.183, 0.108, -0.008], [1.145, 0.146, 0.092, -0.012], [1.2, 0.08, 0.07, -0.004],
];
const ringAt = (y: number) => {
  let i = 1;
  while (i < RINGS.length - 1 && RINGS[i]![0] < y) i++;
  const [a, b] = [RINGS[i - 1]!, RINGS[i]!];
  const k = smooth(a[0], b[0], y) * 0.5 + clamp((y - a[0]) / (b[0] - a[0])) * 0.5;
  return { wide: mix(a[1], b[1], k), deep: mix(a[2], b[2], k), x: mix(a[3], b[3], k) };
};
const BOXY = 2.5;
/** On the trunk: 0 is the front, and a quarter turn its right side. */
export const trunk = (y: number, turn: number, out = 0): Vector3 => {
  const { wide, deep, x } = ringAt(y);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const r = (Math.abs(c / deep) ** BOXY + Math.abs(s / wide) ** BOXY) ** (-1 / BOXY) + out;
  return V(x + c * r, y, s * r);
};
const awayAt = (y: number, turn: number) => trunk(y, turn, 0.05).sub(trunk(y, turn)).normalize();
const trunkField: Field = (x, y, z) => {
  const { wide, deep, x: at } = ringAt(y);
  const k = (Math.abs((x - at) / deep) ** BOXY + Math.abs(z / wide) ** BOXY) ** (1 / BOXY);
  return Math.max((k - 1) * Math.min(wide, deep), 0.62 - y, y - 1.2);
};

const HIP = V(0, 0.68, 0.1);
const KNEE = V(0.045, 0.4, 0.122);
const ANKLE = V(-0.012, 0.1, 0.136);
/** Trousers and jacket: wide, creased, and gathered over the boots. */
function uniformField(arms: Record<Side, Limb>, bent: Bending) {
  const armFields = SIDES.map((s) => {
    const { from, elbow, to } = arms[s];
    const top = from.clone().add(V(0, -0.004, -0.045 * sign(s)));
    const end = to.clone().sub(elbow).setLength(elbow.distanceTo(to) - 0.1).add(elbow);
    const [a, b] = [cone(top, elbow, 0.068, 0.053), cone(elbow, end, 0.054, 0.045)];
    const upper = elbow.clone().sub(from).normalize();
    const lower = to.clone().sub(elbow).normalize();
    return (x: number, y: number, z: number) => {
      const d = melt(a(x, y, z), b(x, y, z), 0.022);
      if (d > 0.03) return d;
      const far = (x - elbow.x) * (upper.x + lower.x) + (y - elbow.y) * (upper.y + lower.y) + (z - elbow.z) * (upper.z + lower.z);
      const bend = 0.35 + Math.exp(-((far / 0.15) ** 2));
      return d + 0.0048 * bend * Math.sin(far * 105 + Math.sin(z * 34 + y * 27) * 1.5);
    };
  });
  const [thigh, shin, seat] = [cone(HIP.clone().add(V(-0.004, 0, -0.008)), KNEE, 0.091, 0.071), cone(KNEE, V(-0.014, 0.2, 0.136), 0.069, 0.064), egg(V(-0.052, 0.69, 0.07), 0.074, 0.08, 0.075)];
  const gathered = egg(V(-0.014, 0.235, 0.135), 0.079, 0.055, 0.076);
  const leg: Field = (x, y, z) => {
    const w = Math.abs(z);
    let d = melt(melt(thigh(x, y, w), shin(x, y, w), 0.03), gathered(x, y, w), 0.03);
    d = Math.max(melt(d, seat(x, y, w), 0.04), 0.17 - y);
    if (d > 0.03) return d;
    const knee = Math.exp(-(((y - 0.4) / 0.08) ** 2)) * smooth(0.1, -0.02, x);
    const lap = Math.exp(-(((y - 0.62) / 0.06) ** 2)) * 0.8;
    const low = smooth(0.34, 0.24, y);
    const down = smooth(0.62, 0.5, y) * smooth(0.36, 0.46, y) * 0.5;
    return d + 0.0058 * (knee * Math.sin(y * 140 + Math.sin(w * 55) * 1.1) + lap * Math.sin((y + x * 0.7) * 105 + 1) + low * Math.sin(y * 125 + x * 26 + Math.sin(w * 60)) + down * Math.sin(y * 70 + x * 60 + w * 30));
  };
  const neck = cone(V(-0.006, 1.1, 0), V(0.002, 1.2, 0), 0.075, 0.06);
  const own = V(0, 0, 0);
  const upper: Field = (x, y, z) => {
    bent.off(x, y, z, own);
    let d = trunkField(own.x, own.y, own.z);
    if (own.y > 1.05) d = melt(d, neck(own.x, own.y, own.z), 0.04);
    return d;
  };
  const all: Field = (x, y, z) => {
    let d = upper(x, y, z);
    if (d < 0.04) d += 0.005 * Math.exp(-(((y - 0.82) / 0.07) ** 2)) * Math.sin(y * 115 + Math.sin(z * 24 + x * 11) * 1.5);
    if (y < 0.8) d = melt(d, leg(x, y, z), 0.035);
    if (y > 0.76) d = melt(d, armFields[z > 0 ? 0 : 1]!(x, y, z), 0.028);
    return d;
  };
  return { all, armFields, upper };
}

const legBone = (s: Side) => (v: Vector3): Bound => {
  const b = LEG[s];
  if (v.y > 0.53) return [HIPS, b, smooth(0.745, 0.61, v.y) * mix(smooth(0, 0.05, Math.abs(v.z)), 1, smooth(0.64, 0.58, v.y))];
  return v.y > 0.26 ? [b, b + 1, smooth(0.45, 0.35, v.y)] : [b + 1, b + 2, smooth(0.15, 0.08, v.y)];
};
const trunkBone = (v: Vector3): Bound => [HIPS, CHEST, smooth(0.7, 0.84, v.y)];
const armBone = (s: Side, { from, elbow, to }: Limb) => {
  const upper = elbow.clone().sub(from).normalize();
  const half = to.clone().sub(elbow).normalize().add(upper).normalize();
  return (v: Vector3): Bound => {
    const far = v.clone().sub(from).dot(upper);
    if (far < from.distanceTo(elbow) * 0.5) return [CHEST, ARM[s], smooth(-0.045, 0.02, far)];
    return [ARM[s], ARM[s] + 1, smooth(-0.05, 0.05, v.clone().sub(elbow).dot(half))];
  };
};
const wristBone = (s: Side, { elbow, to }: Limb) => {
  const way = to.clone().sub(elbow).normalize();
  return (v: Vector3): Bound => [ARM[s] + 1, ARM[s] + 2, smooth(-0.105, -0.03, v.clone().sub(to).dot(way))];
};

const painted = (color: string, worn = 0.5): Look => ({ color, rough: worn, metal: 0.25, bump: 0.22, kind: KIND.paint });
const canvas = (color: string): Look => ({ color, rough: 0.9, metal: 0, bump: 0.4, kind: KIND.cloth });

/** Which strokes make up a digit: top, upper right, lower right, bottom, lower left, upper left, middle. */
const DIGITS = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];
/** Numbers sprayed on through a stencil. `at` is the surface, in x to the right as one reads it and y up. */
function stencil(text: string, high: number, at: (x: number, y: number) => Vector3, out: Vector3): Shape {
  const s = new Shape();
  const wide = high * 0.66;
  const bar = high * 0.18;
  const n = V(0, 0, 0);
  const box = (x0: number, y0: number, x1: number, y1: number) => {
    const p = [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)] as const;
    n.copy(p[1]).sub(p[0]).cross(p[3].clone().sub(p[0])).normalize();
    const turned = n.dot(out) < 0;
    if (turned) n.negate();
    const q = p.map((v) => s.point(v.addScaledVector(n, 0.0035), n, 0.3));
    if (turned) s.quad(q[0]!, q[3]!, q[2]!, q[1]!);
    else s.quad(q[0]!, q[1]!, q[2]!, q[3]!);
  };
  const gap = bar * 0.16;
  [...text].forEach((c, i) => {
    const x = (i - (text.length - 1) / 2) * wide * 1.3;
    const [l, r, h] = [x - wide / 2, x + wide / 2, high / 2];
    const on = DIGITS[+c]!;
    if (on[0] === '1') box(l + bar + gap, h - bar, r - bar - gap, h);
    if (on[1] === '1') box(r - bar, gap, r, h);
    if (on[2] === '1') box(r - bar, -h, r, -gap);
    if (on[3] === '1') box(l + bar + gap, -h, r - bar - gap, -h + bar);
    if (on[4] === '1') box(l, -h, l + bar, -gap);
    if (on[5] === '1') box(l, gap, l + bar, h);
    if (on[6] === '1') box(l + bar + gap, -bar / 2, r - bar - gap, bar / 2);
  });
  return s;
}
/** A bag with a flap over it, closed by a tab. It lies on whatever faces `out` at `p`. */
function pouch(p: Vector3, out: Vector3, [w, h, d]: [number, number, number], look: Look, tab: Look, bone: Where, fine: number, up = UP): Piece[] {
  const z = out.clone().normalize();
  const y = up.clone().addScaledVector(z, -up.dot(z)).normalize();
  const nv = Math.max(2, Math.round(3 * fine));
  return moved([
    piece(brick(w, h, d, 0, 0, d / 2, Math.min(0.011, d * 0.32)), look, bone),
    piece(plating((u, v) => V((u * w * 1.06) / 2, h / 2 + 0.003 - (1 - v) * h * 0.23, d + 0.0015 - 0.009 * Math.max(0, v) ** 3), { nu: 2, nv, thick: 0.006, bevel: 0.004, round: 0.2, out: V(0, 0, 1) }), look, bone),
    piece(brick(w * 0.26, h * 0.46, 0.005, 0, h * 0.2, d + 0.0065, 0.0015, 0), tab, bone),
  ], new Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(p));
}
const ringOf = (c: Vector3, way: Vector3, r: number, sides: number) => {
  const u = V(0, 0, 0).crossVectors(way, Math.abs(way.y) > 0.9 ? V(1, 0, 0) : UP).normalize();
  const w = way.clone().normalize().cross(u);
  return Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2;
    const out = V(0, 0, 0).addScaledVector(u, Math.cos(a)).addScaledVector(w, Math.sin(a));
    return { p: c.clone().addScaledVector(out, r), out };
  });
};
/** A round of rows of points that closes on itself, as for a helmet. */
function rounds(rows: { at: (a: number) => Vector3; edge: number }[], turns: number): Shape {
  const s = new Shape();
  for (const { at, edge } of rows) for (let i = 0; i < turns; i++) s.point(at((i / turns) * Math.PI * 2), undefined, edge);
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < turns; i++) {
    const k = (i + 1) % turns;
    s.quad((j - 1) * turns + i, (j - 1) * turns + k, j * turns + k, j * turns + i);
  }
  return s.shade();
}

// The head. `a` goes round it: 0 is ahead, and a quarter turn his right ear.
const FACE: [y: number, x: number, z: number, at: number][] = [[1.2, 0.084, 0.082, 0.002], [1.235, 0.104, 0.092, 0.008], [1.275, 0.12, 0.101, 0.014], [1.32, 0.124, 0.106, 0.014], [1.37, 0.12, 0.107, 0.01], [1.41, 0.1, 0.095, 0.006]];
export const faceAt = (a: number, y: number, more = 0): Vector3 => {
  let i = 1;
  while (i < FACE.length - 1 && FACE[i]![0] < y) i++;
  const [p, q] = [FACE[i - 1]!, FACE[i]!];
  const k = clamp((y - p[0]) / (q[0] - p[0]));
  const [rx, rz, x] = [mix(p[1], q[1], k), mix(p[2], q[2], k), mix(p[3], q[3], k)];
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const r = (Math.abs(c / rx) ** 2.3 + Math.abs(s / rz) ** 2.3) ** (-1 / 2.3) + more;
  return V(x + c * r, y, s * r);
};
/** How low the edge of the helmet is: over the brow, over the ears and at the nape. */
const rimAt = (a: number) => {
  const c = Math.cos(a);
  return c > 0 ? mix(1.293, 1.377, smooth(0.3, 0.86, c)) : mix(1.293, 1.262, smooth(0, 0.9, -c));
};
const [CROWN, HIGH] = [1.348, 0.112];
/** The helmet: `t` is 0 on top and 1 at the edge, where it flares out. */
const shellAt = (a: number, t: number, more = 0): Vector3 => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const low = rimAt(a);
  const most = low > CROWN ? Math.acos((low - CROWN) / HIGH) : Math.PI / 2 + (CROWN - low) / 0.09;
  const q = t * most;
  const down = Math.max(0, q - Math.PI / 2);
  const out = Math.sin(Math.min(q, Math.PI / 2)) ** 0.84;
  const y = q < Math.PI / 2 ? CROWN + Math.cos(q) * (HIGH + more) : CROWN - down * 0.09;
  const flare = 0.02 * smooth(0.72, 1, t) ** 1.5 * (0.55 + 0.45 * Math.abs(s)) + 0.012 * smooth(0.8, 1, t) * Math.max(0, c) ** 3;
  const r = (Math.abs(c / (c > 0 ? 0.147 : 0.152)) ** 2.2 + Math.abs(s / 0.138) ** 2.2) ** (-1 / 2.2);
  return V(0.004 + c * (r * out + flare + more), y, s * (r * out + flare + more));
};
const shellOut = (a: number, t: number) => {
  const e = 0.02;
  const [u, v] = [shellAt(a + e, t).sub(shellAt(a - e, t)), shellAt(a, Math.min(1, t + e)).sub(shellAt(a, t - e))];
  const n = v.cross(u).normalize();
  return n.dot(V(Math.cos(a), 0.6, Math.sin(a))) < 0 ? n.negate() : n;
};
const HEAD = V(0.03, 1.335, 0);

function* headParts(d: Dress, fine: number): Steps<Piece[]> {
  const parts: Piece[] = [];
  const add = (shape: Shape, look: Look) => parts.push(piece(shape, look, [SKULL, 0, 0], HEAD));
  const k = (n: number) => Math.max(1, Math.round(n * fine));
  const n = Math.max(20, k(38));
  const [plate, cover] = [painted(d.plate), { ...canvas(d.uniform), kind: KIND.camo }];
  const cloth = d.helmet === 'cover';

  // The old helmet.
  const rows = Math.max(7, k(11));
  const puff = (a: number, t: number) => (cloth ? 0.004 + 0.0018 * Math.sin(a * 9 + t * 7) * smooth(0.2, 0.6, t) : 0);
  add(rounds([
    ...Array.from({ length: rows }, (_, i) => { const t = Math.max(0.004, (i / (rows - 1)) ** 0.9 * 0.96); return { at: (a: number) => shellAt(a, t, puff(a, t)), edge: 0 }; }),
    { at: (a) => shellAt(a, 1, 0.001 + puff(a, 1)), edge: 1 },
    { at: (a) => shellAt(a, 1, -0.004).setY(rimAt(a) - 0.004), edge: 1 },
    { at: (a) => shellAt(a, 1, -0.013).setY(rimAt(a) - 0.001), edge: 0.5 },
    { at: (a) => shellAt(a, 0.86, -0.014), edge: 0 },
  ], n), cloth ? cover : plate);
  const band = (t: number, more: number, wide: number, thick: number, look: Look) => add(strap(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return { p: shellAt(a, t, more), out: shellOut(a, t) }; }), wide, thick, { closed: true }), look);
  const over = (a0: number, a1: number, t0: number, t1: number, look: Look, more = 0.002, thick = 0.008, nu = 5, nv = 4) => add(plating((u, v) => shellAt(mix(a0, a1, (u + 1) / 2), mix(t0, t1, (1 - v) / 2), more), { nu: k(nu), nv: k(nv), thick, bevel: 0.005, round: 0.3, out: shellOut((a0 + a1) / 2, (t0 + t1) / 2) }), look);
  if (cloth) {
    // An elastic band, with a cartridge clip and a bandage tucked under it.
    band(0.74, 0.006, 0.021, 0.004, canvas(d.webbing));
    for (const a of [0.92, 1.06, 1.2]) { const [p, o] = [shellAt(a, 0.75, 0.014), shellOut(a, 0.75)]; const up = UP.clone().addScaledVector(o, -o.y).normalize(); add(rod(p.clone().addScaledVector(up, -0.025), p.clone().addScaledVector(up, 0.026), 0.0062, 7, 0.4, 0.0045), BRASS); }
    parts.push(...moved([piece(brick(0.05, 0.02, 0.03, 0, 0, 0, 0.008), canvas('#a9a391'), [SKULL, 0, 0], HEAD)], onto(shellAt(-1.15, 0.72, 0.014), shellOut(-1.15, 0.72), V(1, 0, 0))));
  } else band(0.93, 0.001, 0.016, 0.004, d.helmet === 'riveted' ? TAPE : DARK);
  if (d.helmet === 'riveted') {
    // Where it was hit once, and what they had to mend it with.
    over(0.35, 1.5, 0.3, 0.76, painted(d.spare), 0.001, 0.009, 7, 5);
    over(2.0, 3.0, 0.42, 0.84, painted(d.spare2), 0.001, 0.008);
    for (const [a, t] of [[0.48, 0.38], [0.48, 0.68], [1.36, 0.38], [1.38, 0.68], [0.92, 0.34], [2.12, 0.5], [2.88, 0.76], [2.12, 0.76]] as const) { const o = shellOut(a, t); add(stud(shellAt(a, t, 0.009), o, 0.008, 0.005), STEEL); }
  }
  if (d.helmet === 'bare') {
    // A stripe from front to back, and somebody else's plate over one ear.
    add(strap(Array.from({ length: k(12) + 3 }, (_, i, all = k(12) + 2) => { const t = mix(-0.9, 0.86, i / all); return { p: shellAt(t < 0 ? 0 : Math.PI, Math.abs(t), 0.0005), out: t === 0 ? UP : shellOut(t < 0 ? 0 : Math.PI, Math.max(0.03, Math.abs(t))) }; }), 0.03, 0.0032), painted(d.mark, 0.6));
    over(-1.95, -1.15, 0.56, 0.9, painted(d.spare), 0.001, 0.009);
    for (const a of [-1.82, -1.28]) add(stud(shellAt(a, 0.64, 0.009), shellOut(a, 0.64), 0.008, 0.005), STEEL);
  }
  yield;
  grain.fine = fine;
  // His number, at the back and on the left where there is room.
  const from = d.helmet === 'cover' ? Math.PI : -0.78;
  if (d.helmet !== 'cover') add(stencil(d.number, 0.034, (x, y) => shellAt(from - x / 0.145, 0.6 - y / 0.19, 0.0004), shellOut(from, 0.6)), painted('#c9c4b2', 0.7));
  // A mount for a lamp that is long gone, or that is still there.
  parts.push(...moved([piece(brick(0.03, 0.01, 0.034, 0, 0, 0, 0.003, 0), DARK, [SKULL, 0, 0], HEAD)], onto(shellAt(0, 0.8, 0.004), shellOut(0, 0.8), V(0, 0, 1).cross(shellOut(0, 0.8)))));
  // Rails over the ears, with a torch on one.
  for (const s of [1, -1]) add(strap(Array.from({ length: 5 }, (_, i) => { const a = s * mix(1.15, 2.0, i / 4); return { p: shellAt(a, 0.95, 0.001), out: V(Math.cos(a) * 0.2, 0.1, s).normalize() }; }), 0.018, 0.0085), DARK);
  for (const s of [1, -1]) add(strap(Array.from({ length: 4 }, (_, i) => { const a = s * mix(1.42, 1.94, i / 3); return { p: shellAt(a, 0.95, 0.009), out: V(Math.cos(a) * 0.2, 0.1, s).normalize() }; }), 0.0075, 0.003), lit(d.light, 3));
  const lamp = shellAt(-1.12, 0.93, 0.02);
  add(turned(lamp.clone().add(V(-0.045, 0, 0)), lamp.clone().add(V(0.03, 0, 0)), [[0, 0], [0.0105, 0.02], [0.0105, 0.6], [0.0145, 0.72], [0.0145, 1], [0.012, 0.92]], 10), DARK);
  add(turned(lamp.clone().add(V(0.02, 0, 0)), lamp.clone().add(V(0.029, 0, 0)), [[0.0118, 0], [0.008, 1], [0, 1]], 10), lit('#ffe9c4', 1.3));

  yield;
  grain.fine = fine;
  // Under it a mask over the whole face, sealed against the helmet by a rubber lip.
  const MASK: Look = { color: '#2d2e2b', rough: 0.62, metal: 0, bump: 0.35, kind: KIND.rubber };
  add(rounds([1.2, 1.222, 1.25, 1.285, 1.32, 1.36, 1.41].map((y) => ({ at: (a: number) => faceAt(a, y), edge: 0 })).reverse(), Math.max(15, k(26))), MASK);
  add(strap(Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; const y = rimAt(a) - 0.006; return { p: faceAt(a, y, 0.003), out: V(Math.cos(a), 0, Math.sin(a)) }; }), 0.018, 0.008, { closed: true }), RUBBER);
  if (d.eyes === 'band') {
    // One low band of glass in a heavy frame, bolted on.
    const frame = (y0: number, y1: number, wide: number, more: number) => (u: number, v: number) => faceAt(u * wide, mix(y0, y1, (v + 1) / 2) - 0.006 * u * u, more);
    add(plating(frame(1.294, 1.372, 1.12, 0.002), { nu: k(14), nv: k(3), thick: 0.017, bevel: 0.007, round: 0.34, out: V(1, 0, 0) }), painted(d.spare2, 0.45));
    add(plating(frame(1.308, 1.362, 0.96, 0.017), { nu: k(12), nv: k(3), thick: 0.0045, bevel: 0.004, round: 0.4, out: V(1, 0, 0) }), RUBBER);
    add(plating(frame(1.313, 1.357, 0.91, 0.0205), { nu: k(12), nv: k(3), thick: 0.0045, bevel: 0.005, round: 0.42, out: V(1, 0, 0) }), GLASS);
    for (const u of [-1.03, 1.03]) add(stud(faceAt(u, 1.33, 0.018), V(Math.cos(u), 0, Math.sin(u)), 0.0075, 0.005), STEEL);
    add(brick(0.006, 0.006, 0.026, faceAt(0.62, 1.367, 0.021).x, 1.3665, faceAt(0.62, 1.367, 0.021).z, 0.002, 0), lit(d.light, 3));
  } else for (const s of [1, -1]) {
    // Two round glasses, one of them with a guard over it.
    const a = 0.43 * s;
    const o = V(Math.cos(a * 1.05), 0.02, Math.sin(a * 1.05)).normalize();
    const p = faceAt(a, 1.328, -0.012);
    const go = (far: number) => p.clone().addScaledVector(o, far);
    add(turned(go(0), go(0.034), [[0.046, 0], [0.0465, 0.35], [0.0425, 0.5], [0.0425, 0.86], [0.039, 1], [0.0335, 1], [0.0325, 0.8]], Math.max(12, k(22))), painted(s > 0 ? d.spare2 : d.plate, 0.45));
    const glass = turned(go(0.018), go(0.0325), [[0.0335, 0.3], [0.029, 0.72], [0.018, 0.95], [0, 1]], Math.max(12, k(22)));
    glass.e = glass.e.map((_, i) => clamp(glass.at(i).sub(go(0.03)).addScaledVector(o, -glass.at(i).sub(go(0.03)).dot(o)).length() / 0.034));
    add(glass, GLASS);
    add(hoop(go(0.0345), o, 0.0365, 0.003, Math.max(10, k(18)), 5), lit(d.light, 0.55));
    if (s > 0) for (const y of [-0.014, 0.014]) { const h = Math.sqrt(0.037 ** 2 - y * y); const side = V(0, 0, 0).crossVectors(o, UP).normalize(); const c = go(0.0365).add(V(0, y, 0)); add(rod(c.clone().addScaledVector(side, -h), c.clone().addScaledVector(side, h), 0.0032, 6), STEEL); }
  }
  yield;
  grain.fine = fine;
  // What he breathes through.
  const ahead = V(0.96, -0.28, 0).normalize();
  const mouth = V(0.112, 1.258, 0);
  const go = (far: number) => mouth.clone().addScaledVector(ahead, far);
  add(turned(go(-0.01), go(0.05), [[0.05, 0], [0.049, 0.35], [0.042, 0.55], [0.0405, 0.86], [0.036, 1], [0.027, 1]], Math.max(10, k(20))), RUBBER);
  add(turned(go(0.034), go(0.059), [[0.0285, 0], [0.0285, 0.7], [0.0245, 0.96], [0.0165, 1], [0.0145, 0.7], [0, 0.7]], Math.max(9, k(16))), GUN);
  add([-1, 0, 1].reduce((all, i) => all.add(brick(0.003, 0.0045, 0.03, go(0.0555).x + i * 0.003, go(0.0555).y + i * 0.0095, 0, 0.001, 0)), new Shape()), DARK);
  const tin = (s: number, long: number, r: number, look: Look) => {
    const o = V(0.55, -0.3, 0.8 * s).normalize();
    const p = V(0.115, 1.25, 0.05 * s);
    const at = (far: number) => p.clone().addScaledVector(o, far);
    const m = Math.max(9, k(18));
    add(turned(at(-0.015), at(0.016), [[0.024, 0], [0.024, 0.9], [0.021, 1]], m), RUBBER);
    add(turned(at(0.01), at(0.01 + long), [[r * 0.75, 0], [r, 0.08], [r, 0.36], [r * 1.05, 0.4], [r * 1.05, 0.52], [r, 0.56], [r, 0.9], [r * 0.92, 1], [r * 0.7, 1], [r * 0.66, 0.92], [0, 0.92]], m), look);
  };
  if (d.breath === 'tin') {
    tin(-1, 0.055, 0.034, painted(d.spare));
    tin(1, 0.018, 0.024, DARK);
  } else for (const s of [1, -1]) tin(s, 0.016, 0.023, STEEL);
  yield;
  grain.fine = fine;
  // Straps that hold the mask, below the helmet.
  for (const s of [1, -1]) add(strap(Array.from({ length: 6 }, (_, i) => { const a = s * mix(1.15, 2.7, i / 5); return { p: faceAt(a, mix(1.262, 1.25, i / 5), 0.001), out: V(Math.cos(a), 0, Math.sin(a)) }; }), 0.02, 0.0045), canvas(d.webbing));
  return parts;
}

/** Everything on the body above the hips, drawn as if he stood straight. */
function* trunkParts(d: Dress, fine: number): Steps<Piece[]> {
  const parts: Piece[] = [];
  const add = (shape: Shape, look: Look, bone: Where = trunkBone) => parts.push(piece(shape, look, bone));
  const k = (n: number) => Math.max(1, Math.round(n * fine));
  const onChest: Bound = [CHEST, 0, 0];
  const onHips: Bound = [HIPS, 0, 0];
  const [web, plate, spare, spare2, mark] = [canvas(d.webbing), painted(d.plate), painted(d.spare), painted(d.spare2), painted(d.mark, 0.6)];
  const vest = canvas(d.vest);
  const sheet = (y0: number, y1: number, a0: number, a1: number, more: number, rest: { nu: number; nv: number; thick: number; bevel?: number; round?: number }) => plating((u, v) => trunk(mix(y0, y1, (v + 1) / 2), mix(a0, a1, (u + 1) / 2), more), { bevel: 0.007, round: 0.28, ...rest, nu: k(rest.nu), nv: k(rest.nv), out: awayAt((y0 + y1) / 2, (a0 + a1) / 2) });

  yield;
  grain.fine = fine;
  // The carrier: a thick panel in front and one behind, with tapes sewn across them to hang things on.
  add(sheet(0.905, 1.112, -0.94, 0.94, 0.002, { nu: 12, nv: 6, thick: 0.026, bevel: 0.013, round: 0.2 }), vest, onChest);
  add(sheet(0.9, 1.125, Math.PI - 0.96, Math.PI + 0.96, 0.002, { nu: 12, nv: 6, thick: 0.024, bevel: 0.012, round: 0.2 }), vest, onChest);
  const across = (y: number, a0: number, a1: number, more: number, wide: number, thick: number, look: Look, bone: Where = onChest) => add(strap(Array.from({ length: Math.max(5, k(14)) }, (_, i, all = Math.max(5, k(14)) - 1) => { const a = mix(a0, a1, i / all); return { p: trunk(y, a, more), out: awayAt(y, a) }; }), wide, thick), look, bone);
  for (const y of [0.932, 0.966]) across(y, -0.88, 0.88, 0.0275, 0.015, 0.003, web);
  yield;
  grain.fine = fine;
  // A hard plate on the chest, bolted through, and half of it replaced.
  add(sheet(0.99, 1.094, -0.72, 0.1, 0.027, { nu: 7, nv: 4, thick: 0.011 }), plate, onChest);
  add(sheet(0.985, 1.09, 0.13, 0.74, 0.0265, { nu: 6, nv: 4, thick: 0.0095, round: 0.18 }), spare, onChest);
  for (const [a, y] of [[-0.62, 1.004], [-0.62, 1.08], [0.02, 1.004], [0.22, 1.0], [0.64, 1.0], [0.22, 1.074], [0.64, 1.07]] as const) add(stud(trunk(y, a, a > 0.1 ? 0.035 : 0.037), awayAt(y, a), 0.0068, 0.005), STEEL, onChest);
  add(stencil(d.number, 0.05, (x, y) => trunk(1.043 + y, -0.32 - x / 0.135, 0.0382), awayAt(1.04, -0.32)), painted('#d3cdba', 0.7), onChest);
  // A strip of tape where a crack ran, and his stripes: two bent bars that mean nothing to anybody outside this ship.
  add(sheet(1.028, 1.046, 0.1, 0.6, 0.0365, { nu: 4, nv: 1, thick: 0.002, bevel: 0.002, round: 0 }), TAPE, onChest);

  yield;
  grain.fine = fine;
  // Four magazines across the belly, and one place that is empty.
  const EMPTY = d.number === '12' ? 2 : d.number === '24' ? 0 : -1;
  [-0.72, -0.25, 0.22, 0.68].forEach((a, i) => {
    if (i === EMPTY) return void add(sheet(0.835, 0.9, a - 0.17, a + 0.17, 0.004, { nu: 2, nv: 1, thick: 0.006 }), web, trunkBone);
    parts.push(...pouch(trunk(0.868, a, 0.003), awayAt(0.868, a), [0.052, 0.086, 0.032], web, i % 2 ? DARK : canvas(d.uniform), onChest, fine));
  });
  yield;
  grain.fine = fine;
  // The box that mixes his air, on the breastbone, with a gauge and a light.
  const box = trunk(0.958, 0, 0.032);
  parts.push(...moved([
    piece(brick(0.094, 0.052, 0.03, 0, 0, 0.012, 0.007), GUN, onChest),
    piece(turned(V(-0.022, 0.004, 0.024), V(-0.022, 0.004, 0.035), [[0.0155, 0], [0.0155, 0.7], [0.0135, 1], [0.0115, 0.8], [0, 0.8]], Math.max(8, k(14))), BRASS, onChest),
    piece(turned(V(-0.022, 0.004, 0.03), V(-0.022, 0.004, 0.0335), [[0.0118, 0], [0.0118, 1], [0, 1]], Math.max(7, k(12))), { color: '#c9c2ab', rough: 0.3, metal: 0, bump: 0, kind: 0 }, onChest),
    piece(brick(0.034, 0.011, 0.007, 0.02, 0.01, 0.0285, 0.002, 0), lit(d.light, 4), onChest),
    piece([0, 1].reduce((s, i) => s.add(brick(0.01, 0.01, 0.01, 0.012 + i * 0.017, -0.011, 0.028, 0.002, 0)), new Shape()), but(RUBBER, { color: '#5d2320' }), onChest),
  ], new Matrix4().makeBasis(V(0, 0, -1), UP, V(1, 0, 0)).setPosition(box)));

  yield;
  grain.fine = fine;
  // Wide straps over the shoulders, padded, with a buckle in front.
  for (const s of [1, -1]) {
    const path = Array.from({ length: Math.max(7, k(13)) }, (_, i, all = Math.max(7, k(13)) - 1) => {
      const t = i / all;
      const a = mix(0.02, Math.PI - 0.02, t);
      const h = Math.sin(a) ** 0.7;
      return { p: V(mix(0.118, -0.128, (1 - Math.cos(a)) / 2), 1.082 + 0.073 * h, mix(0.104, 0.092, h) * s), out: V(Math.cos(a) * 0.9, 0.25 + Math.sin(a), 0.12 * s).normalize() };
    });
    add(strap(path, 0.054, 0.013), vest, onChest);
    add(strap(path.slice(1, -1).map(({ p, out }) => ({ p: p.clone().addScaledVector(out, 0.012), out })), 0.022, 0.0045), web, onChest);
    const b = path[2]!;
    parts.push(...buckle(b.p.clone().addScaledVector(b.out, 0.0165), b.out, V(0, 0, 1).cross(b.out), 0.026, 0.034, onChest));
    // Panels round the sides, laced to both.
    add(sheet(0.9, 1.0, s * 1.0, s * 2.14, 0.002, { nu: 6, nv: 3, thick: 0.012, round: 0.2 }), vest, onChest);
    for (const y of [0.925, 0.972]) across(y, s * 0.98, s * 2.16, 0.0135, 0.02, 0.0045, web);
    parts.push(...buckle(trunk(0.948, s * 1.42, 0.017), awayAt(0.948, s * 1.42), V(1, 0, 0), 0.03, 0.028, onChest));
  }
  yield;
  grain.fine = fine;
  // A small radio on the left of his chest, with a short aerial.
  const talk = trunk(1.07, -1.02, 0.02);
  parts.push(...moved([
    piece(brick(0.042, 0.082, 0.026, 0, -0.012, 0.012, 0.006), DARK, onChest),
    piece(brick(0.026, 0.02, 0.004, 0, -0.03, 0.026, 0.001, 0), but(RUBBER, { color: '#3b3f40' }), onChest),
    piece(turned(V(0.012, 0.026, 0.012), V(0.012, 0.036, 0.012), [[0.007, 0], [0.007, 1], [0, 1]], 7), STEEL, onChest),
    piece(hose([V(-0.012, 0.024, 0.012), V(-0.012, 0.07, 0.012), V(-0.016, 0.118, 0.014)], (t) => 0.0046 - 0.0016 * t, 6, 4), RUBBER, onChest),
    piece(brick(0.008, 0.006, 0.004, -0.004, 0.018, 0.026, 0.001, 0), lit('#8dff6a', 2), onChest),
  ], new Matrix4().makeBasis(UP.clone().cross(awayAt(1.07, -1.02)).normalize(), UP, awayAt(1.07, -1.02)).setPosition(talk)));

  yield;
  grain.fine = fine;
  // The sealed collar: a ring clamped onto the old jacket, with a skirt of rubber under it.
  add(turned(V(-0.004, 1.12, 0), V(-0.002, 1.172, 0), [[0.142, 0], [0.13, 0.4], [0.113, 0.8], [0.106, 1]], Math.max(15, k(28))), RUBBER, onChest);
  add(turned(V(-0.002, 1.156, 0), V(0, 1.2, 0), [[0.108, 0], [0.12, 0.08], [0.1235, 0.25], [0.1235, 0.62], [0.118, 0.8], [0.108, 1], [0.092, 1]], Math.max(15, k(28))), spare2, onChest);
  add(hoop(V(-0.001, 1.179, 0), UP, 0.1235, 0.0042, Math.max(15, k(28)), 5), mark, onChest);
  for (const a of [0.62, -0.62, 2.45, -2.45]) {
    const o = V(Math.cos(a), 0, Math.sin(a));
    parts.push(...moved([piece(brick(0.03, 0.013, 0.036, 0, 0.006, 0, 0.004), STEEL, onChest), piece(brick(0.012, 0.008, 0.044, 0, 0.0135, 0, 0.002, 0), DARK, onChest)], onto(V(-0.001, 1.177, 0).addScaledVector(o, 0.1225), o, V(0, 0, 0).crossVectors(UP, o))));
  }

  yield;
  grain.fine = fine;
  // On his back a number, the tank across the small of it, and what else he carries.
  add(sheet(0.985, 1.1, Math.PI - 0.62, Math.PI + 0.62, 0.0255, { nu: 8, nv: 4, thick: 0.01 }), d.back === 'plain' ? spare : plate, onChest);
  for (const a of [-0.52, 0.52]) for (const y of [1.0, 1.085]) add(stud(trunk(y, Math.PI + a, 0.0345), awayAt(y, Math.PI + a), 0.0068, 0.005), STEEL, onChest);
  if (d.back !== 'radio') add(stencil(d.number, 0.066, (x, y) => trunk(1.043 + y, Math.PI - x / 0.13, 0.0362), V(-1, 0, 0)), painted(d.back === 'plain' ? '#26282a' : '#d3cdba', 0.7), onChest);
  const X = -0.178;
  const m = Math.max(9, k(18));
  add(turned(V(X, 0.915, -0.142), V(X, 0.915, 0.12), [[0, 0], [0.024, 0.01], [0.04, 0.05], [0.0465, 0.12], [0.0465, 0.86], [0.04, 0.93], [0.022, 0.975], [0.014, 1], [0, 1]], m), painted(d.back === 'radio' ? d.spare : d.spare2), onChest);
  add(turned(V(X, 0.915, 0.118), V(X, 0.915, 0.152), [[0.0125, 0], [0.0125, 0.4], [0.021, 0.46], [0.021, 0.9], [0.018, 1], [0, 1]], 9), BRASS, onChest);
  for (const z of [-0.075, 0.062]) {
    add(strap(ringOf(V(X, 0.915, z), V(0, 0, 1), 0.0465, m), 0.024, 0.0045, { closed: true }), web, onChest);
    add(brick(0.05, 0.05, 0.03, X + 0.048, 0.922, z, 0.006), GUN, onChest);
  }
  add(turned(V(X, 0.915, 0.012), V(X, 0.915, 0.034), [[0.0472, 0], [0.0482, 0.1], [0.0482, 0.9], [0.0472, 1]], m), mark, onChest);
  add(turned(V(X, 0.915, -0.03), V(X, 0.915, 0.008), [[0.0472, 0], [0.049, 0.05], [0.0485, 0.5], [0.049, 0.95], [0.0472, 1]], m), TAPE, onChest);
  yield;
  grain.fine = fine;
  // A hose from it, under the arm to the box in front.
  add(hose([V(X, 0.915, 0.146), V(X + 0.03, 0.9, 0.186), V(-0.06, 0.888, 0.198), V(0.03, 0.892, 0.19), V(0.098, 0.912, 0.142), V(0.146, 0.94, 0.082), V(0.152, 0.948, 0.05)], (t) => (Math.round(t * k(26)) % 2 ? 0.0098 : 0.0078), 7, k(26)), RUBBER, onChest);
  if (d.back === 'roll') {
    // A blanket from home, rolled up and strapped on above it.
    const y = 1.158;
    add(turned(V(-0.142, y, -0.155), V(-0.142, y, 0.155), [[0, 0.02], [0.012, 0], [0.022, 0.012], [0.031, 0.004], [0.041, 0.02], [0.0435, 0.2], [0.042, 0.33], [0.0445, 0.5], [0.042, 0.68], [0.0435, 0.8], [0.041, 0.98], [0.031, 0.996], [0.022, 0.988], [0.012, 1], [0, 0.98]], m), { ...canvas('#6d5d45'), bump: 0.8 }, onChest);
    for (const z of [-0.09, 0.09]) add(strap(ringOf(V(-0.142, y, z), V(0, 0, 1), 0.0425, m), 0.02, 0.0045, { closed: true }), canvas('#2e2d29'), onChest);
  } else if (d.back === 'radio') {
    add(brick(0.05, 0.13, 0.17, -0.168, 1.045, 0, 0.012), painted(d.spare2), onChest);
    add(brick(0.008, 0.05, 0.1, -0.194, 1.072, -0.018, 0.003), DARK, onChest);
    add(brick(0.006, 0.01, 0.05, -0.1985, 1.076, -0.03, 0.002, 0), lit(d.light, 1.6), onChest);
    add([0, 1, 2].reduce((s, i) => s.add(turned(V(-0.19, 1.012, -0.05 + i * 0.034), V(-0.206, 1.012, -0.05 + i * 0.034), [[0.0105, 0], [0.0105, 0.8], [0.008, 1], [0, 1]], 8)), new Shape()), STEEL, onChest);
    add(rod(V(-0.17, 1.105, 0.066), V(-0.17, 1.14, 0.066), 0.0095, 8), GUN, onChest);
    add(hose([V(-0.17, 1.135, 0.066), V(-0.182, 1.25, 0.069), V(-0.205, 1.37, 0.072)], (t) => 0.0045 - 0.0025 * t, 5, 5), RUBBER, onChest);
  }

  yield;
  grain.fine = fine;
  // The belt, and what hangs on it.
  add(strap(Array.from({ length: Math.max(12, k(26)) }, (_, i) => { const a = (i / Math.max(12, k(26))) * Math.PI * 2; return { p: trunk(0.742, a, 0.006), out: awayAt(0.742, a) }; }), 0.05, 0.011, { closed: true }), web, onHips);
  parts.push(...moved([piece(brick(0.056, 0.012, 0.044, 0, 0, 0, 0.006), DARK, onHips), piece(brick(0.02, 0.012, 0.05, 0, 0.003, 0, 0.003, 0), STEEL, onHips)], onto(trunk(0.742, 0, 0.017), V(1, 0, 0), V(0, 0, 1))));
  const side = (a: number, size: [number, number, number], look: Look, y = 0.728) => parts.push(...pouch(trunk(y, a, 0.013), awayAt(y, a), size, look, DARK, onHips, fine));
  side(-0.95, [0.062, 0.08, 0.038], vest);
  side(-2.05, [0.078, 0.088, 0.044], web);
  side(Math.PI, [0.1, 0.062, 0.036], canvas(d.uniform));
  yield;
  grain.fine = fine;
  // A water bottle in its cover, on the right behind the hip.
  const [at, o] = [trunk(0.72, 2.25, 0.012), awayAt(0.72, 2.25)];
  parts.push(...moved([
    piece(turned(V(0, -0.055, 0), V(0, 0.045, 0), [[0, 0], [0.036, 0.02], [0.045, 0.14], [0.046, 0.7], [0.036, 0.92], [0.016, 1]], m, { flat: 0.6, hint: V(1, 0, 0) }), canvas(d.uniform), onHips),
    piece(turned(V(0, 0.038, 0), V(0, 0.068, 0), [[0.0165, 0], [0.0165, 0.4], [0.02, 0.45], [0.02, 0.95], [0.017, 1], [0, 1]], 9), DARK, onHips),
  ], new Matrix4().makeBasis(UP.clone().cross(o).normalize(), UP, o).setPosition(at.addScaledVector(o, 0.024))));
  return parts;
}

function* legParts(s: Side, d: Dress, fine: number): Steps<Piece[]> {
  const m = sign(s);
  const parts: Piece[] = [];
  const k = (n: number) => Math.max(1, Math.round(n * fine));
  const side = (p: Vector3) => V(p.x, p.y, p.z * m);
  const [hip, knee, ankle] = [side(HIP), side(KNEE), side(ANKLE)];
  const [thigh, shin] = [[LEG[s], 0, 0], [LEG[s] + 1, 0, 0]] as [Bound, Bound];
  const add = (shape: Shape, look: Look, bone: Where) => parts.push(piece(shape, look, bone));
  const [web, spare] = [canvas(d.webbing), painted(d.spare)];
  const uniform: Look = { ...canvas(d.uniform), kind: KIND.camo };
  const front = V(1, 0, 0);
  const odd = d.knee === s;

  yield;
  grain.fine = fine;
  // A pocket on the outside of the thigh, and tape or a strap round it.
  const r = (t: number) => mix(0.092, 0.073, t);
  const out = V(0.12, 0.02, m).normalize();
  parts.push(...pouch(hip.clone().lerp(knee, 0.5).addScaledVector(out, r(0.5) - 0.004), out, [0.086, 0.108, 0.02], uniform, web, thigh, fine));
  if (odd) add(tied(hip, knee, 0.8, r(0.8) + 0.001, 0.034, 0.003, Math.max(9, k(18))), TAPE, thigh);
  else {
    // A small bag strapped round this one.
    add(tied(hip, knee, 0.3, r(0.3) + 0.001, 0.024, 0.005, Math.max(9, k(18))), web, thigh);
    parts.push(...buckle(hip.clone().lerp(knee, 0.3).add(V(0.092, 0, 0.012 * m)), front, V(0, 0, 1), 0.026, 0.026, thigh));
  }

  yield;
  grain.fine = fine;
  // The knee pad: a hard shell on a soft one, and two straps.
  const cap = (more: number, wide: number, tall: number) => (u: number, v: number) => {
    const w = V(1 - 0.3 * (u * u + v * v), v * tall, u * wide).normalize();
    return knee.clone().add(V(-0.004, -0.004, 0.003 * m)).addScaledVector(w, 0.073 + more);
  };
  for (const dy of [0.045, -0.05]) add(tied(knee.clone().add(V(0, 0.06, 0)), knee.clone().add(V(0, -0.06, 0)), 0.5 - dy / 0.12, 0.0725, 0.018, 0.0045, Math.max(9, k(18))), web, shin);
  add(plating(cap(0.001, 0.95, 1.12), { nu: k(5), nv: k(6), thick: 0.011, bevel: 0.008, round: 0.45, out: front }), canvas('#33342f'), shin);
  add(plating(cap(0.011, 0.72, 0.86), { nu: k(5), nv: k(6), thick: 0.0125, bevel: 0.007, round: 0.5, out: front }), odd ? spare : painted(d.plate), shin);
  add(plating(cap(0.0225, 0.5, 0.16), { nu: k(4), nv: 1, thick: 0.005, bevel: 0.003, round: 0.1, out: front }), painted(odd ? d.spare2 : d.plate, 0.55), shin);

  // One shin has a guard that came from another suit.
  const low = V(-0.012, 0.15, 0.137 * m);
  if (odd) {
    add(around(knee, low, front, m, (t) => mix(0.07, 0.066, t) + 0.009 * smooth(0.45, 0.62, t) * smooth(0.95, 0.7, t), [0.37, 0.78], [-0.95, 0.95], { nu: k(8), nv: k(4), thick: 0.0125, bevel: 0.007, round: 0.26 }), painted(d.spare2), shin);
    for (const t of [0.46, 0.76]) add(tied(knee, low, t, 0.076, 0.02, 0.005, Math.max(9, k(18))), web, shin);
  } else add(tied(knee, low, 0.93, 0.071, 0.02, 0.005, Math.max(9, k(18))), web, shin);

  yield;
  grain.fine = fine;
  // The boot: tall, laced, with a rounded toe. Drawn with its heel under the ankle, then turned out a little.
  const boot: Field = (x, y, z) => {
    let f = melt(cone(V(-0.034, 0.07, 0), V(0.035, 0.068, 0), 0.052, 0.05)(x, y, z), egg(V(0.09, 0.056, 0.003 * m), 0.078, 0.048, 0.055)(x, y, z), 0.03);
    f = melt(f, cone(V(-0.012, 0.08, 0), V(-0.002, 0.215, 0), 0.053, 0.057)(x, y, z), 0.035);
    f = melt(f, cone(V(0.02, 0.12, 0), V(0.08, 0.075, 0), 0.035, 0.03)(x, y, z), 0.03);
    const crease = Math.exp(-(((x - 0.04) / 0.035) ** 2) - ((y - 0.108) / 0.03) ** 2);
    return Math.max(f + 0.004 * crease * Math.sin((x - y * 0.6) * 210), 0.03 - y, y - 0.214);
  };
  const BOOT: Look = { color: '#2f2820', rough: 0.6, metal: 0, bump: 0.55, kind: KIND.rubber };
  const footed: Piece[] = [piece(net(boot, V(-0.105, 0.005, -0.078), V(0.185, 0.235, 0.078), 0.0135 / (fine < 1 ? fine * 1.25 : fine), (v) => v.y > 0.2 && Math.hypot(v.x, v.z) < 0.045), BOOT)];
  const print = (grow: number): [number, number][] => ([[-0.09, 0], [-0.075, 0.04], [-0.035, 0.05], [0.02, 0.046], [0.07, 0.054], [0.12, 0.052], [0.155, 0.034], [0.168, 0.002], [0.155, -0.032], [0.12, -0.05], [0.07, -0.05], [0.02, -0.044], [-0.035, -0.049], [-0.075, -0.04]] as [number, number][]).map(([x, z]) => [x + Math.sign(x - 0.04) * grow, (z + Math.sign(z) * grow) * -m]);
  const laid = (outline: [number, number][], y: number, tall: number, bevel: number) => cut(outline, tall, bevel, bevel).move(new Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, y + tall / 2, 0));
  footed.push(piece(laid(print(0.004), 0.02, 0.02, 0.004), RUBBER));
  yield;
  grain.fine = fine;
  // Under it two steel plates with coils in them, which hold on to a deck, and the clamps that keep them on.
  const part = (from: number, to: number) => { const p = print(0.007); const inside = p.map(([x, z]): [number, number] => [clamp(x, from, to), z]); return inside.filter(([x, z], i) => { const [a, b] = inside[(i + inside.length - 1) % inside.length]!; return Math.hypot(a - x, b - z) > 0.004; }); };
  footed.push(piece(laid(part(-0.2, -0.012), 0, 0.021, 0.004).add(laid(part(0.03, 0.3), 0, 0.021, 0.004)), STEEL));
  for (const [x, z] of [[0.085, 0.0585], [0.085, -0.0545], [-0.035, 0.0545], [-0.035, -0.0535]] as const) footed.push(piece(brick(0.026, 0.042, 0.007, x, 0.03, z * m, 0.003), GUN), piece(stud(V(x, 0.04, (z + Math.sign(z) * 0.003) * m), V(0, 0, z * m), 0.007, 0.004), STEEL));
  footed.push(piece(brick(0.012, 0.022, 0.04, -0.094, 0.032, 0, 0.004), GUN), piece(brick(0.004, 0.008, 0.022, -0.101, 0.034, 0, 0.001, 0), lit(d.light, 2)));
  // Laces up the front, and a cap over the toes that has lost its colour.
  const lace = (y: number, x: number, wide: number): Shape => hose([V(x - 0.022, y - 0.004, -wide), V(x + 0.001, y + 0.003, -wide * 0.45), V(x + 0.001, y + 0.003, wide * 0.45), V(x - 0.022, y - 0.004, wide)], 0.0042, 5, 5);
  footed.push(piece([[0.112, 0.085], [0.132, 0.064], [0.153, 0.057]].reduce((all, [y, x]) => all.add(lace(y!, x!, 0.036)), new Shape()), web));
  const reach = (x: number, a: number, more: number) => {
    const [c, w] = [V(x, 0.045, 0), V(0, Math.cos(a), Math.sin(a))];
    let [lo, hi] = [0, 0.12];
    for (let i = 0; i < 13; i++) { const q = (lo + hi) / 2; if (boot(c.x, Math.max(0.0301, c.y + w.y * q), c.z + w.z * q) < 0) lo = q; else hi = q; }
    return c.addScaledVector(w, lo + more);
  };
  footed.push(piece(plating((u, v) => reach(mix(0.098, 0.158, (v + 1) / 2), u * 1.35, 0.002), { nu: k(9), nv: k(4), thick: 0.007, bevel: 0.005, round: 0.3, out: UP }), odd ? GUN : painted(d.plate, 0.6)));
  const how = new Matrix4().makeRotationY(-0.1 * m).setPosition(ankle.x + 0.012, 0, ankle.z + 0.001 * m);
  for (const p of moved(footed, how)) parts.push({ ...p, bone: (v) => [LEG[s] + 1, LEG[s] + 2, smooth(0.155, 0.095, v.y)] });
  return parts;
}

/** How each hand holds what it holds: along the bar, which way the knuckles go, and the middle of it. */
function* armParts(s: Side, limb: Limb, duty: Duty, grip: Matrix4, d: Dress, fine: number): Steps<Piece[]> {
  const { from, elbow, to } = limb;
  const m = sign(s);
  const parts: Piece[] = [];
  const k = (n: number) => Math.max(1, Math.round(n * fine));
  const sides = Math.max(9, k(18));
  const fore = to.clone().sub(elbow);
  const [onUpper, onFore] = [[ARM[s], 0, 0], [ARM[s] + 1, 0, 0]] as [Bound, Bound];
  const add = (shape: Shape, look: Look, bone: Where) => parts.push(piece(shape, look, bone));
  const outside = elbow.clone().sub(from.clone().add(to).multiplyScalar(0.5)).add(V(0, 0, 0.12 * m)).normalize();
  const [web, mark] = [canvas(d.webbing), painted(d.mark, 0.6)];

  yield;
  grain.fine = fine;
  // One shoulder has a plate hung from it, square like a tile, with his stripes on it. The other has only the band.
  const down = elbow.clone().sub(from).normalize();
  const o = V(0, 0.32, m).addScaledVector(down, -V(0, 0.32, m).dot(down)).normalize();
  const across = V(0, 0, 0).crossVectors(down, o).normalize();
  // The middle of the sleeve, which begins nearer to the neck than the joint does: see `uniformField`.
  const sleeve = from.clone().add(V(0, -0.004, -0.045 * m));
  const top = from.clone().add(V(0, 0.012, -0.03 * m));
  const cape = (more: number, t0: number, t1: number, wide: number, bow = 1) => (u: number, v: number) => {
    const t = mix(t1, t0, (v + 1) / 2);
    const a = u * wide;
    // Over the top of the arm it bends in towards the neck.
    const over = Math.min(0, t);
    const p = top.clone().addScaledVector(down, Math.max(0, t)).addScaledVector(o, Math.cos(a) * (0.074 + more) * Math.cos(over * 12 * bow)).addScaledVector(across, Math.sin(a) * (0.076 + more));
    return p.addScaledVector(down, Math.sin(over * 12 * bow) * (0.076 + more) * 0.7);
  };
  if (d.shoulder === s) {
    add(plating(cape(0.006, -0.105, 0.105, 0.86), { nu: k(8), nv: k(8), thick: 0.0135, bevel: 0.008, round: 0.2, out: o, back: true }), painted(d.plate), onUpper);
    add(plating(cape(0.0175, 0.02, 0.092, 0.6), { nu: k(5), nv: k(3), thick: 0.006, bevel: 0.004, round: 0.12, out: o }), painted(d.spare), onUpper);
    for (const t of [0.044, 0.07]) {
      // Two bent bars.
      const bar = new Shape();
      for (const w of [1, -1]) {
        const at = (a: number, y: number) => cape(0.0243, 0, 0.1, 1)(a, 1 - 2 * (y / 0.1));
        const p = [at(0, t), at(0.3 * w, t + 0.014), at(0.3 * w, t + 0.025), at(0, t + 0.011)];
        const ids = p.map((v) => bar.point(v, o, 0.3));
        const ok = p[1]!.clone().sub(p[0]!).cross(p[3]!.clone().sub(p[0]!)).dot(o) > 0;
        if (ok) bar.quad(ids[0]!, ids[1]!, ids[2]!, ids[3]!);
        else bar.quad(ids[0]!, ids[3]!, ids[2]!, ids[1]!);
      }
      add(bar, mark, onUpper);
    }
    for (const a of [-0.7, 0.7]) for (const v of [0.72, -0.8]) { const p = cape(0.018, -0.105, 0.105, 1)(a, v); add(stud(p, p.clone().sub(cape(-0.05, -0.105, 0.105, 1)(a, v)), 0.0072, 0.005), STEEL, onUpper); }
    add(tied(sleeve, elbow, 0.6, 0.0605, 0.02, 0.005, sides), web, onUpper);
  } else {
    // Something smaller, off another suit.
    add(plating(cape(0.003, -0.095, 0.062, 0.72), { nu: k(6), nv: k(7), thick: 0.012, bevel: 0.007, round: 0.42, out: o, back: true }), painted(d.spare), onUpper);
    add(plating(cape(0.0145, -0.012, 0.012, 0.52), { nu: k(5), nv: 1, thick: 0.004, bevel: 0.003, round: 0.05, out: o }), TAPE, onUpper);
    add(tied(sleeve, elbow, 0.62, 0.06, 0.036, 0.004, sides), mark, onUpper);
  }

  yield;
  grain.fine = fine;
  // A pad on the elbow, on its own straps.
  const f = fore.clone().normalize();
  const w = f.clone().cross(outside).normalize();
  const n = w.clone().cross(f).normalize();
  if (n.dot(outside) < 0) n.negate();
  const cup = (more: number, size: number) => (u: number, v: number) => elbow.clone().addScaledVector(n.clone().multiplyScalar(1 - 0.3 * (u * u + v * v)).addScaledVector(w, u * 0.8 * size).addScaledVector(f, v * 0.95 * size - 0.1).normalize(), 0.0535 + more);
  add(plating(cup(-0.002, 0.95), { nu: k(5), nv: k(5), thick: 0.0095, bevel: 0.006, round: 0.55, out: outside }), canvas('#33342f'), onFore);
  add(plating(cup(0.007, 0.66), { nu: k(5), nv: k(5), thick: 0.0105, bevel: 0.006, round: 0.55, out: outside }), painted(s === d.knee ? d.spare2 : d.plate), onFore);

  yield;
  grain.fine = fine;
  // Sleeves taped shut over long gloves with a metal ring, so that they hold air.
  const long = fore.length();
  const p = (back: number) => to.clone().addScaledVector(f, -back);
  const cuff = 0.128;
  add(tied(elbow, to, (long - cuff - 0.012) / long, 0.0505, 0.036, 0.003, sides), TAPE, onFore);
  if (s === 'R') add(tied(elbow, to, (long - cuff - 0.048) / long, 0.051, 0.022, 0.0032, sides), but(TAPE, { color: '#6f6b5a' }), onFore);
  add(turned(p(cuff), p(0.062), [[0.043, 0], [0.0495, 0.04], [0.0505, 0.18], [0.0505, 0.34], [0.0465, 0.42], [0.0445, 0.8], [0.0415, 1], [0.03, 1]], sides), { color: '#3a372f', rough: 0.7, metal: 0, bump: 0.5, kind: KIND.rubber }, onFore);
  add(hoop(p(0.114), f, 0.0505, 0.004, sides, 5), STEEL, onFore);
  const flex = [0.04, 0.0385, 0.036, 0.033, 0.024];
  add(turned(p(0.075), p(0.016), flex.map((q, i): [number, number] => [q, i / (flex.length - 1)]), Math.max(8, k(14))), RUBBER, wristBone(s, limb));
  if (s === 'L') {
    // An old watch, strapped on over it all.
    const face = V(-0.15, 0.85, 0.5 * m).addScaledVector(f, -V(-0.15, 0.85, 0.5 * m).dot(f)).normalize();
    parts.push(...moved([
      piece(turned(V(0, 0, 0), V(0, 0.012, 0), [[0.019, 0], [0.0195, 0.6], [0.017, 1], [0.0145, 0.85], [0, 0.85]], 12), STEEL, onFore),
      piece(turned(V(0, 0.006, 0), V(0, 0.0108, 0), [[0.0142, 0], [0.0142, 1], [0, 1]], 10), lit('#6fae7a', 0.4), onFore),
    ], onto(p(0.088).addScaledVector(face, 0.044), face, f)));
  }

  yield;
  grain.fine = fine;
  // The hand.
  const onHand: Bound = [ARM[s] + 2, 0, 0];
  const about = new Vector3().setFromMatrixPosition(grip);
  const ahead = V(1, 0, 0).transformDirection(grip);
  let how: Matrix4;
  let half: [number, number];
  let trigger: Vector3 | null = null;
  if (s === 'R') {
    const up = V(0.11, 1, 0).transformDirection(grip);
    const y = ahead.clone().addScaledVector(up, -ahead.dot(up)).normalize();
    how = new Matrix4().makeBasis(up, y, up.clone().cross(y).multiplyScalar(m)).setPosition(V(-0.005, -0.056, 0).applyMatrix4(grip));
    half = [0.0305, 0.0205];
    trigger = V(0.018, 0.064, 0.002);
  } else {
    // From below, with the fingers up the far side.
    const { at, half: size } = FORE[duty === 'marksman' ? 'rifle' : 'carbine'];
    half = [...size];
    const y = V(0, 0.3, 1).addScaledVector(ahead, -V(0, 0.3, 1).dot(ahead)).normalize();
    how = new Matrix4().makeBasis(ahead, y, ahead.clone().cross(y).multiplyScalar(m)).setPosition(at.clone().applyMatrix4(grip));
  }
  const wrist = p(0.05).applyMatrix4(how.clone().invert());
  const most = half[0] + 0.036;
  wrist.set(clamp(wrist.x, -0.056, 0.02), clamp(wrist.y, -most, -0.012), clamp(wrist.z, -half[1] - 0.012, half[1]));
  const own = hand(half, wrist, fine, trigger);
  const GLOVE: Look = { color: '#4a4132', rough: 0.76, metal: 0, bump: 0.5, kind: KIND.rubber };
  const gloved: Piece[] = [
    piece(own.glove, GLOVE),
    piece(plating(own.back, { nu: 2, nv: 2, thick: 0.0052, bevel: 0.004, round: 0.3, sink: 0.007, out: own.out }), canvas(d.vest)),
  ];
  // One hard bar over all the knuckles.
  const row = own.knuckles.slice(trigger ? 1 : 0).map((q) => ({ p: q.clone().addScaledVector(V(0, 0.55, -0.83), own.r - 0.001), out: V(0, 0.55, -0.83) }));
  const last = row.at(-1)!;
  gloved.push(piece(strap([{ p: row[0]!.p.clone().add(V(0.01, 0, 0)), out: row[0]!.out }, ...row.slice(1, -1), { p: last.p.clone().add(V(-0.01, 0, 0)), out: last.out }], 0.019, 0.0062), DARK));
  parts.push(...moved(gloved, how).map((q) => ({ ...q, bone: onHand, about })));
  return parts;
}

const sizeOf = ({ p }: Shape) => {
  const [low, high] = [[9, 9, 9], [-9, -9, -9]];
  p.forEach((x, i) => { low[i % 3] = Math.min(low[i % 3]!, x); high[i % 3] = Math.max(high[i % 3]!, x); });
  return Math.max(...high.map((x, i) => x - low[i]!));
};

/** All that does not depend on what he wears: how he stands, and his gun in his hands. */
export function frameOf(duty: Duty) {
  const stand = STAND[duty];
  const bent = bending(stand);
  const far = duty === 'marksman' ? { R: [0.262, 0.272], L: [0.3, 0.3] } : { R: [0.255, 0.255], L: [0.29, 0.29] };
  const shoulder = (s: Side) => bent.on(V(0, 1.12, 0.25 * sign(s)));
  const arms: Record<Side, Limb> = {
    R: limbOf(shoulder('R'), stand.to.R, far.R[0]!, far.R[1]!, V(-0.15, -1, 0.45)),
    L: limbOf(shoulder('L'), stand.to.L, far.L[0]!, far.L[1]!, V(0.1, -1, -0.45)),
  };
  const grip = new Matrix4().setPosition(stand.grip);
  // The head sits on the neck wherever that is, and looks ahead.
  const neck = bent.on(V(0, 1.19, 0));
  const head = new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromAxisAngle(V(0, 0, 1), -stand.nod).multiply(new Quaternion().setFromAxisAngle(V(1, 0, 0), stand.tilt)));
  const v = V(0, 1.19, 0).applyMatrix4(head);
  head.setPosition(neck.x - v.x, neck.y - v.y, neck.z - v.z);
  return { bent, arms, grip, neck, head };
}

/** Everything up to the last buckle. `fine` is how many points it gets: see `suit`. A little at a time. */
export function* trooper(duty: Duty, which: number, fine = 1): Steps<Piece[]> {
  const d = DRESS[duty][which % DRESSES]!;
  const { bent, arms, grip, head } = frameOf(duty);
  const set = () => (grain.fine = fine);
  set();
  const { all, armFields, upper } = uniformField(arms, bent);
  const own = V(0, 0, 0);
  // Never seen: under the panels, the belt and the boots.
  const covered = (v: Vector3) => {
    if (v.y < 0.19) return true;
    if (v.y < 0.76) return false;
    bent.off(v.x, v.y, v.z, own);
    return (own.y > 1.15 && Math.hypot(own.x, own.z) < 0.1) || (own.y > 0.92 && own.y < 1.1 && Math.abs(own.z) < 0.115 && Math.abs(own.x) > 0.05);
  };
  const cell = 0.0205 / (fine < 1 ? fine * 1.25 : fine);
  const cloth = yield* netting(all, V(-0.17, 0.15, -0.44), V(0.5, 1.23, 0.44), cell, covered);
  yield;
  set();
  const inArm = { R: armBone('R', arms.R), L: armBone('L', arms.L) };
  const bone = (v: Vector3): Bound => {
    const s: Side = v.z > 0 ? 'R' : 'L';
    if (v.y < 0.72) return legBone(s)(v);
    const arm = armFields[s === 'R' ? 0 : 1]!(v.x, v.y, v.z);
    const body = upper(v.x, v.y, v.z);
    if (v.y > 0.76 && arm < body + 0.03) {
      const b = inArm[s](v);
      return b[0] === CHEST ? [b[0], b[1], b[2] * smooth(0.016, -0.014, arm - body)] : b;
    }
    const [hips, legs] = [trunkBone(v), legBone(s)(v)];
    return hips[2] > 0.02 ? hips : legs;
  };
  const parts: Piece[] = [piece(cloth, { ...canvas(d.uniform), kind: KIND.camo }, bone)];
  for (const p of yield* trunkParts(d, fine)) parts.push({ ...p, shape: bent.shape(p.shape) });
  yield;
  set();
  const middle = HEAD.clone().applyMatrix4(head);
  parts.push(...moved(yield* headParts(d, fine), head).map((p) => ({ ...p, about: middle })));
  yield;
  set();
  // Between collar and mask everything gives: partly with the chest, partly with the head.
  const k = (n: number) => Math.max(1, Math.round(n * fine));
  const give = (s: Shape, look: Look, share: (v: Vector3) => number) => {
    const shares: number[] = [];
    const [a, b] = [V(0, 0, 0), V(0, 0, 0)];
    for (let i = 0; i < s.count; i++) {
      s.at(i, a);
      const t = share(a);
      shares.push(t);
      b.copy(a).applyMatrix4(head);
      bent.on(a).lerp(b, t).toArray(s.p, i * 3);
    }
    parts.push(piece(s, look, (_, i) => [CHEST, SKULL, shares[i]!], (v, i) => v.clone().lerp(middle, shares[i]! ** 2)));
  };
  give(turned(V(-0.001, 1.17, 0), V(0.004, 1.245, 0), Array.from({ length: 8 }, (_, i): [number, number] => [i % 2 ? 0.096 : 0.086, i / 7]), Math.max(12, k(22))), RUBBER, (v) => smooth(1.175, 1.235, v.y));
  if (d.breath === 'hoses') for (const s of [1, -1]) {
    // From the mask to the box on his chest.
    const path = [V(0.124, 1.243, 0.062 * s), V(0.158, 1.212, 0.074 * s), V(0.18, 1.14, 0.058 * s), V(0.174, 1.06, 0.044 * s), V(0.158, 0.985, 0.034 * s)];
    give(hose(path, (t) => (Math.round(t * k(20)) % 2 ? 0.0135 : 0.0108), 8, Math.max(10, k(20))), RUBBER, (v) => smooth(1.1, 1.235, v.y));
  }
  yield;
  for (const s of SIDES) {
    set();
    parts.push(...(yield* legParts(s, d, fine)));
    yield;
    set();
    parts.push(...(yield* armParts(s, arms[s], duty, grip, d, fine)));
    yield;
  }
  set();
  const web = canvas(duty === 'marksman' ? '#6b5d3f' : '#2e2d29');
  const about = new Vector3().setFromMatrixPosition(grip);
  parts.push(...moved((duty === 'marksman' ? rifle : carbine)(fine, web, d.light), grip).map((q) => ({ ...q, bone: [ITEM.R, 0, 0] as Bound, about })));
  // In a room nobody can tell whether the smallest bolts are there.
  return fine < 1 ? parts.filter(({ shape, look }) => look.glow || sizeOf(shape) > 0.0165) : parts;
}

/** Where they bend. `like` has everything but the arms, and is what `rig.ts` says about anybody shaped like a person. */
export function jointsOf(duty: Duty, model: BufferGeometry, like: Skeleton): Skeleton {
  const { arms, grip, neck } = frameOf(duty);
  // The corners of the gun, half by half: see `Skeleton`.
  const [p, bone] = [model.getAttribute('position'), model.getAttribute('bone')];
  const back = grip.clone().invert();
  const points: Vector3[] = [];
  for (let i = 0; i < p.count; i++) if (Math.round(bone.getX(i)) === ITEM.R) points.push(V(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(back));
  const mid = points.reduce((sum, o) => sum + o.x, 0) / Math.max(1, points.length);
  const corners: Vector3[] = [];
  for (const half of [points.filter((o) => o.x >= mid), points.filter((o) => o.x < mid)]) {
    const [low, high] = [V(9, 9, 9), V(-9, -9, -9)];
    for (const o of half) { low.min(o); high.max(o); }
    for (let k = 0; k < 8; k++) corners.push(V(k & 1 ? high.x : low.x, k & 2 ? high.y : low.y, k & 4 ? high.z : low.z));
  }
  const tip = Math.max(...points.map((o) => o.x));
  const own = {
    R: { ...arms.R, grip: grip.clone(), tip, tail: Math.min(...points.map((o) => o.x)), top: Math.max(...points.filter((o) => o.x > tip - 0.004).map((o) => o.y)), corners },
    L: { ...arms.L, grip: null, tip: 0, tail: 0, top: 0 },
  };
  return { ...like, neck, arms: own, both: true };
}
