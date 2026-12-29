/**
 * The player: a rust-coloured armoured spacesuit. A soft suit that is one skin from collar to boots, plates that lie on it,
 * and hands with fingers round the grips. The joints are where `rig.ts` has them for anybody shaped like a person.
 * Models face along x, so their right hand is at positive z.
 */
import { Matrix4, Vector3 } from 'three';
import type { GunKind, MeleeKind } from '../../engine/types';
import { type Bound, BRASS, but, CLOTH, DARK, GLASS, GUN, lit, type Look, moved, PALE, type Piece, piece, RUBBER, RUST, STEEL, STRAP, type Where } from './kit';
import { atOnce, type Steps } from '../steps';
import { brick, clamp, cone, cut, egg, type Field, grain, hoop, hose, melt, mix, net, netting, plating, type Plating, rod, Shape, smooth, soften, strap, stud, turned, V } from './mesh';
import { WEAPONS } from './weapons';

const [HIPS, CHEST, SKULL] = [0, 1, 2];
type Side = 'R' | 'L';
const ARM = { R: 3, L: 6 };
const LEG = { R: 9, L: 12 };
const ITEM = { R: 15, L: 16 };
const SIDES = ['R', 'L'] as const;
const sign = (s: Side) => (s === 'R' ? 1 : -1);
const LIGHT = '#7fe9ff';
const HEAD = V(0.03, 1.335, 0);
const UP = V(0, 1, 0);

/** Soft skins need a little more than plates do. */
const skin = (fine: number) => (fine < 1 ? fine * 1.25 : fine);
interface Limb { from: Vector3; elbow: Vector3; to: Vector3 }
/** Where the arms are drawn. The same as in the old model, or every animation would be off. */
const armOf = (s: Side, long: boolean): Limb => s === 'R'
  ? { from: V(0, 1.12, 0.25), elbow: V(0.08, 0.88, 0.33), to: V(0.32, long ? 0.86 : 0.98, 0.24) }
  : { from: V(0, 1.12, -0.25), elbow: V(0.04, 0.86, -0.35), to: V(0.3, 0.88, -0.33) };
const HIP = V(0, 0.68, 0.1);
const KNEE = V(0.045, 0.4, 0.122);
const ANKLE = V(-0.012, 0.1, 0.136);

// The trunk: how wide, how deep and how far forward it is at each height.
const RINGS: [y: number, wide: number, deep: number, x: number][] = [
  [0.6, 0.118, 0.078, -0.004], [0.68, 0.134, 0.093, -0.004], [0.75, 0.134, 0.095, 0], [0.8, 0.129, 0.092, 0.002], [0.87, 0.139, 0.1, 0.004],
  [0.95, 0.163, 0.114, 0.006], [1.03, 0.182, 0.12, 0.002], [1.09, 0.182, 0.11, -0.006], [1.14, 0.142, 0.09, -0.012], [1.2, 0.075, 0.066, -0.004],
];
const ringAt = (y: number) => {
  const i = clamp(RINGS.findIndex(([h]) => h >= y), 1, RINGS.length - 1) || RINGS.length - 1;
  const [a, b] = [RINGS[y > 1.2 ? RINGS.length - 2 : i - 1]!, RINGS[y > 1.2 ? RINGS.length - 1 : i]!];
  const t = clamp((y - a[0]) / (b[0] - a[0]));
  const k = t * t * (3 - 2 * t) * 0.5 + t * 0.5;
  return { wide: mix(a[1], b[1], k), deep: mix(a[2], b[2], k), x: mix(a[3], b[3], k) };
};
const BOXY = 2.35;
/** On the trunk: 0 is the front, and a quarter turn its right side. */
const trunk = (y: number, turn: number, out = 0): Vector3 => {
  const { wide, deep, x } = ringAt(y);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const r = (Math.abs(c / deep) ** BOXY + Math.abs(s / wide) ** BOXY) ** (-1 / BOXY) + out;
  return V(x + c * r, y, s * r);
};
const trunkField: Field = (x, y, z) => {
  const { wide, deep, x: at } = ringAt(y);
  const k = (Math.abs((x - at) / deep) ** BOXY + Math.abs(z / wide) ** BOXY) ** (1 / BOXY);
  return Math.max((k - 1) * Math.min(wide, deep), 0.62 - y, y - 1.2);
};

/** The soft suit, with folds where it bends. */
function suitField(arms: Record<Side, Limb>) {
  const armFields = SIDES.map((s) => {
    const { from, elbow, to } = arms[s];
    const top = from.clone().add(V(0, -0.006, -0.045 * sign(s)));
    const end = to.clone().sub(elbow).setLength(elbow.distanceTo(to) - 0.112).add(elbow);
    const [a, b] = [cone(top, elbow, 0.067, 0.047), cone(elbow, end, 0.049, 0.035)];
    const upper = elbow.clone().sub(from).normalize();
    const lower = to.clone().sub(elbow).normalize();
    return (x: number, y: number, z: number) => {
      const d = melt(a(x, y, z), b(x, y, z), 0.02);
      if (d > 0.03) return d;
      const far = (x - elbow.x) * (upper.x + lower.x) + (y - elbow.y) * (upper.y + lower.y) + (z - elbow.z) * (upper.z + lower.z);
      const bend = Math.exp(-((far / 0.13) ** 2));
      return d + 0.0042 * bend * Math.sin(far * 135 + Math.sin(z * 40 + y * 23) * 1.1);
    };
  });
  const [thigh, shin, hip] = [cone(HIP.clone().add(V(-0.004, 0.0, -0.008)), KNEE, 0.084, 0.06), cone(KNEE, V(-0.014, 0.15, 0.136), 0.06, 0.05), egg(V(-0.05, 0.69, 0.07), 0.07, 0.075, 0.07)];
  const calf = egg(V(-0.012, 0.3, 0.128), 0.058, 0.1, 0.055);
  const leg: Field = (x, y, z) => {
    const w = Math.abs(z);
    let d = melt(melt(thigh(x, y, w), shin(x, y, w), 0.03), calf(x, y, w), 0.03);
    d = melt(d, hip(x, y, w), 0.04);
    if (d > 0.03) return d;
    // Creases behind the knee, across the lap, and where the leg goes into the boot.
    const knee = Math.exp(-(((y - 0.4) / 0.07) ** 2)) * smooth(0.09, -0.02, x);
    const lap = Math.exp(-(((y - 0.63) / 0.05) ** 2)) * 0.7;
    const low = smooth(0.27, 0.19, y) * 0.8;
    return d + 0.0048 * (knee * Math.sin(y * 170 + Math.sin(w * 60) * 0.8) + lap * Math.sin((y + x * 0.7) * 120 + 1) + low * Math.sin(y * 150 + x * 20));
  };
  const neck = cone(V(-0.006, 1.1, 0), V(0.004, 1.2, 0), 0.07, 0.058);
  const all: Field = (x, y, z) => {
    let d = trunkField(x, y, z);
    if (d < 0.04) d += 0.0035 * Math.exp(-(((y - 0.8) / 0.06) ** 2)) * Math.sin(y * 140 + Math.sin(z * 22 + x * 9) * 1.3);
    if (y > 1.05) d = melt(d, neck(x, y, z), 0.04);
    if (y < 0.8) d = melt(d, leg(x, y, z), 0.035);
    if (y > 0.8) d = melt(d, armFields[z > 0 ? 0 : 1]!(x, y, z), 0.03);
    return d;
  };
  return { all, armFields, leg };
}

const legBone = (s: Side) => (v: Vector3): Bound => {
  const b = LEG[s];
  if (v.y > 0.53) {
    // Between the legs, the cloth belongs to neither.
    const mid = mix(smooth(0, 0.05, Math.abs(v.z)), 1, smooth(0.64, 0.58, v.y));
    return [HIPS, b, smooth(0.745, 0.61, v.y) * mid];
  }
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
/** Around the wrist, from the forearm into the hand. */
const wristBone = (s: Side, { elbow, to }: Limb) => {
  const way = to.clone().sub(elbow).normalize();
  return (v: Vector3): Bound => [ARM[s] + 1, ARM[s] + 2, smooth(-0.105, -0.03, v.clone().sub(to).dot(way))];
};

/** A plate round a limb. `turn` is measured from `front`, towards the outside. */
export function around(a: Vector3, b: Vector3, front: Vector3, s: number, r: (t: number, turn: number) => number, [t0, t1]: [number, number], [a0, a1]: [number, number], more: Plating = {}): Shape {
  const way = b.clone().sub(a).normalize();
  const f = front.clone().addScaledVector(way, -front.dot(way)).normalize();
  const o = way.clone().cross(f).multiplyScalar(way.clone().cross(f).z * s < 0 ? -1 : 1);
  const at = (u: number, v: number) => {
    const [t, turn] = [mix(t0, t1, (v + 1) / 2), mix(a0, a1, (u + 1) / 2)];
    return a.clone().lerp(b, t).addScaledVector(f, Math.cos(turn) * r(t, turn)).addScaledVector(o, Math.sin(turn) * r(t, turn));
  };
  const mid = (a0 + a1) / 2;
  return plating(at, { ...more, out: f.clone().multiplyScalar(Math.cos(mid)).addScaledVector(o, Math.sin(mid)) });
}
/** A strap all the way round a limb. */
export function tied(a: Vector3, b: Vector3, t: number, r: number, wide: number, thick: number, sides: number, deep = 1): Shape {
  const way = b.clone().sub(a).normalize();
  const u = V(1, 0, 0).addScaledVector(way, -way.x).normalize();
  const w = way.clone().cross(u);
  const c = a.clone().lerp(b, t);
  return strap(Array.from({ length: sides }, (_, i) => {
    const q = (i / sides) * Math.PI * 2;
    const out = V(0, 0, 0).addScaledVector(u, Math.cos(q) * deep).addScaledVector(w, Math.sin(q));
    return { p: c.clone().addScaledVector(out, r), out: out.clone().normalize() };
  }), wide, thick, { closed: true });
}
/** A block that lies on a surface: `out` is up, and `along` is its long side. */
export const onto = (p: Vector3, out: Vector3, along: Vector3) => {
  const y = out.clone().normalize();
  const x = along.clone().addScaledVector(y, -along.dot(y)).normalize();
  return new Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(p);
};
/** A buckle: a frame, with a tongue through it. */
export const buckle = (p: Vector3, out: Vector3, along: Vector3, w: number, h: number, bone: Where): Piece[] => moved([
  piece(grain.fine < 1 ? strap([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({ p: V((x! * w) / 2, 0.003, (z! * h) / 2), out: V(0, 1, 0) })), 0.0065, 0.004, { closed: true }).add(brick(w * 0.9, 0.0045, 0.004, 0, 0.006, 0, 0)) : brick(w, 0.007, 0.0055, 0, 0.003, h / 2, 0.002, 0).add(brick(w, 0.007, 0.0055, 0, 0.003, -h / 2, 0.002, 0)).add(brick(0.0055, 0.007, h, w / 2, 0.003, 0, 0.002, 0)).add(brick(0.0055, 0.007, h, -w / 2, 0.003, 0, 0.002, 0)).add(brick(w * 0.9, 0.0045, 0.004, 0, 0.006, 0, 0.001, 0)), STEEL, bone),
], onto(p, out, along));

// The helmet is drawn as rings round the way it looks, so that the opening for the visor has a clean edge.
const SKULL_AT = V(0.012, 1.327, 0);
const LOOKS = -0.07;
const [AHEAD, BROW] = [V(Math.cos(LOOKS), Math.sin(LOOKS), 0), V(-Math.sin(LOOKS), Math.cos(LOOKS), 0)];
const toward = (around: number, off: number) => AHEAD.clone().multiplyScalar(Math.cos(off)).add(V(0, 0, Math.cos(around) * Math.sin(off))).addScaledVector(BROW, Math.sin(around) * Math.sin(off));
const shellAt = (d: Vector3, more = 0): Vector3 => {
  const [rx, ry, rz] = [d.x > 0 ? 0.134 : 0.137, d.y > 0 ? 0.128 : 0.13, 0.116];
  const p = 2.25;
  let r = (Math.abs(d.x / rx) ** p + Math.abs(d.y / ry) ** p + Math.abs(d.z / rz) ** p) ** (-1 / p) + more;
  // Flat underneath, where the neck goes in.
  const low = 0.1 + more;
  if (d.y * r < -low) r = low / -d.y;
  return SKULL_AT.clone().addScaledVector(d, r);
};
const opening = (a: number) => {
  const [c, s] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))];
  return ((c / 1.3) ** 2.9 + (s / (Math.sin(a) > 0 ? 0.6 : 0.56)) ** 2.9) ** (-1 / 2.9);
};
function helmet(fine: number): Piece[] {
  const parts: Piece[] = [];
  const add = (shape: Shape, look: Look) => parts.push(piece(shape, look, [SKULL, 0, 0], HEAD));
  const n = Math.max(22, Math.round(36 * fine));
  const grid = (rows: { at: (a: number) => Vector3; edge: number }[], turns = n) => {
    const s = new Shape();
    for (const { at, edge } of rows) for (let i = 0; i < turns; i++) s.point(at((i / turns) * Math.PI * 2), undefined, edge);
    for (let j = 1; j < rows.length; j++) for (let i = 0; i < turns; i++) {
      const k = (i + 1) % turns;
      s.quad((j - 1) * turns + i, (j - 1) * turns + k, j * turns + k, j * turns + i);
    }
    return s.shade();
  };
  const back = Math.max(6, Math.round(9 * fine));
  const outer = grid([
    { at: (a) => shellAt(toward(a, opening(a) - 0.02), -0.016), edge: 0.2 },
    { at: (a) => shellAt(toward(a, opening(a) - 0.01), -0.002), edge: 1 },
    { at: (a) => shellAt(toward(a, opening(a) + 0.02), 0.003), edge: 1 },
    { at: (a) => shellAt(toward(a, opening(a) + 0.07), 0.002), edge: 0.2 },
    ...Array.from({ length: back }, (_, i) => ({ at: (a: number) => { const from = opening(a) + 0.07; return shellAt(toward(a, mix(from, Math.PI * 0.999, ((i + 1) / back) ** 0.9))); }, edge: 0 })),
  ]);
  add(outer, RUST);
  // The seal, the frame that holds it, and the glass, which stands out a little in the middle.
  const rim = (off: number, high: number, wide: number, thick: number, turns = n) => strap(Array.from({ length: turns }, (_, i) => {
    const a = (i / turns) * Math.PI * 2;
    const d = toward(a, opening(a) + off);
    return { p: shellAt(d, high), out: d };
  }), wide, thick, { closed: true });
  add(rim(0.055, 0.0, 0.017, 0.0065), GUN);
  add(rim(-0.055, -0.013, 0.013, 0.007), RUBBER);
  const g = Math.round(9 * fine);
  const glassAt = (d: Vector3) => {
    const r = ((d.x / 0.131) ** 2 + (d.y / 0.128) ** 2 + (d.z / 0.111) ** 2) ** -0.5;
    return SKULL_AT.clone().addScaledVector(d, r);
  };
  const glass = new Shape();
  const m = Math.max(20, Math.round(28 * fine));
  for (let j = 0; j <= g; j++) for (let i = 0; i < m; i++) {
    const a = (i / m) * Math.PI * 2;
    const d = toward(a, (opening(a) - 0.03) * Math.max(0.002, j / g));
    const p = glassAt(d);
    const q = p.clone().sub(SKULL_AT);
    glass.point(p, V(q.x / 0.131 ** 2, q.y / 0.128 ** 2, q.z / 0.111 ** 2).normalize(), j / g);
  }
  for (let j = 1; j <= g; j++) for (let i = 0; i < m; i++) glass.quad((j - 1) * m + i, (j - 1) * m + ((i + 1) % m), j * m + ((i + 1) % m), j * m + i);
  add(glass, GLASS);
  // A pale comb over the top, on a dark bed.
  const comb = (from: number, to: number, wide: number, thick: number, high: number, k: number) => strap(Array.from({ length: Math.round(k * fine) + 1 }, (_, i) => {
    const q = mix(from, to, i / Math.round(k * fine));
    const d = V(Math.cos(q), Math.sin(q), 0);
    return { p: shellAt(d, high), out: d };
  }), wide, thick);
  if (fine >= 1) add(comb(0.66, 2.75, 0.056, 0.005, 0.0, 12), DARK);
  add(comb(0.74, 2.62, 0.042, 0.011, 0.002, 12), PALE);
  // The jaw: a dark guard with slots to breathe through, and a filter on either side.
  const low = (a: number, y: number, more: number) => {
    const d = V(Math.cos(a), y, Math.sin(a)).normalize();
    return shellAt(d, more);
  };
  add(plating((u, v) => low(u * 0.86, mix(-0.72, -0.5, (v + 1) / 2) + 0.03 * u * u, 0.003 + 0.007 * (1 - u * u)), { nu: Math.max(3, Math.round(8 * fine)), nv: 2, thick: 0.015, bevel: 0.006, out: V(1, -0.4, 0) }), GUN);
  for (const k of [-2, -1, 0, 1, 2]) {
    const p = low(k * 0.13, -0.6, 0.024);
    parts.push(...moved([piece(brick(0.0075, 0.006, 0.024, 0, 0, 0, 0.002, 0), DARK, [SKULL, 0, 0], HEAD)], onto(p, V(Math.cos(k * 0.13), -0.5, Math.sin(k * 0.13)), V(0, 0, 1))));
  }
  for (const s of [1, -1]) {
    const [d, p] = [V(Math.cos(0.92), -0.45, Math.sin(0.92) * s).normalize(), low(0.92 * s, -0.62, 0)];
    add(turned(p.clone().addScaledVector(d, -0.01), p.clone().addScaledVector(d, 0.027), [[0.0235, 0], [0.0235, 0.5], [0.0265, 0.52], [0.0265, 0.86], [0.023, 1], [0.017, 1], [0.016, 0.9], [0, 0.9]], Math.round(14 * fine)), DARK);
    add(turned(p.clone().addScaledVector(d, 0.015), p.clone().addScaledVector(d, 0.029), [[0.0125, 0.2], [0.0125, 0.8], [0.009, 1], [0, 1]], Math.round(10 * fine)), PALE);
    // Over the ears.
    const ear = V(-0.006, 1.33, 0);
    add(turned(ear.clone().setZ(0.1 * s), ear.clone().setZ(0.137 * s), [[0.05, 0], [0.05, 0.42], [0.044, 0.62], [0.037, 0.66], [0.034, 1], [0, 1]], Math.round(18 * fine)), GUN);
    add(turned(ear.clone().setZ(0.13 * s), ear.clone().setZ(0.145 * s), [[0.024, 0], [0.024, 0.55], [0.019, 0.9], [0, 1]], Math.round(14 * fine)), PALE);
    // A strip of light along the temple, in a frame of its own.
    const strip = (more: number, wide: number, thick: number) => strap(Array.from({ length: 7 }, (_, i) => {
      const d = V(Math.cos(mix(0.98, 1.95, i / 6)), 0.56, Math.sin(mix(0.98, 1.95, i / 6)) * s).normalize();
      return { p: shellAt(d, more), out: d };
    }), wide, thick);
    add(strip(0.001, 0.019, 0.0055), DARK);
    add(strip(0.0045, 0.0085, 0.003), lit(LIGHT, 3));
    // Bolts beside the visor.
    for (const a of [0.55, -0.6]) {
      const d = toward(s > 0 ? a : Math.PI - a, opening(a) + 0.15);
      const b = shellAt(d);
      add(stud(b, d, 0.0068, 0.006), STEEL);
    }
  }
  // A torch on one side only, and an aerial on the other.
  const torch = V(0.045, 1.418, 0.082);
  add(brick(0.052, 0.024, 0.026, torch.x - 0.008, torch.y - 0.006, torch.z, 0.006), GUN);
  add(turned(torch.clone().add(V(0.012, -0.006, 0)), torch.clone().add(V(0.028, -0.006, 0)), [[0.0125, 0], [0.0125, 0.9], [0.0105, 1], [0.0095, 0.8]], 12), DARK);
  add(turned(torch.clone().add(V(0.02, -0.006, 0)), torch.clone().add(V(0.0265, -0.006, 0)), [[0.0098, 0], [0.007, 1], [0, 1]], 12), lit('#fff1d0', 1.6));
  add(rod(V(-0.05, 1.38, -0.1), V(-0.057, 1.42, -0.103), 0.0075, 8), GUN);
  add(hose([V(-0.056, 1.415, -0.103), V(-0.066, 1.47, -0.106), V(-0.09, 1.52, -0.11)], (t) => 0.0032 - 0.0016 * t, 5, 4), RUBBER);
  // The ring it locks onto.
  add(turned(V(0.002, 1.2, 0), V(0.002, 1.236, 0), [[0.074, 0], [0.09, 0], [0.093, 0.2], [0.093, 0.6], [0.087, 0.8], [0.087, 1]], Math.round(24 * fine)), GUN);
  return parts;
}

function trunkParts(fine: number, field: Field): Piece[] {
  const parts: Piece[] = [];
  const add = (shape: Shape, look: Look, bone: Where = trunkBone) => parts.push(piece(shape, look, bone));
  const k = (n: number) => Math.max(1, Math.round(n * fine));
  const onChest: Bound = [CHEST, 0, 0];
  const onHips: Bound = [HIPS, 0, 0];
  /** Straight in from outside, until it touches the suit. */
  const touch = (from: Vector3, way: Vector3, more = 0) => {
    const p = from.clone();
    way = way.clone().normalize();
    for (let i = 0; i < 40; i++) {
      const d = field(p.x, p.y, p.z);
      if (d < 0.001) break;
      p.addScaledVector(way, Math.max(0.0015, d * 0.7));
    }
    return p.addScaledVector(way, -more);
  };

  // Front: a breastplate with a keel, and two pale plates on it.
  const breast = (turn: number, y: number, out: number) => trunk(y, turn, out + 0.013 * Math.exp(-((turn / 0.22) ** 2)) * smooth(1.13, 1.0, y) + 0.004);
  add(plating((u, v) => {
    const turn = u * 1.16;
    const [low, high] = [0.893 + 0.028 * u * u, 1.118 + 0.022 * Math.abs(u) - 0.05 * Math.max(0, Math.abs(u) - 0.6)];
    return breast(turn, mix(low, high, (v + 1) / 2), 0.004);
  }, { nu: k(16), nv: k(8), thick: 0.02, bevel: 0.009, round: 0.28, out: V(1, 0, 0) }), RUST, onChest);
  for (const s of [1, -1]) add(plating((u, v) => {
    const y = mix(1.016 + 0.012 * u, 1.098 + 0.006 * u, (v + 1) / 2);
    return breast(s * mix(0.17, 0.86, (u + 1) / 2) * (1 - 0.06 * v), y, 0.022);
  }, { nu: k(6), nv: k(4), thick: 0.011, bevel: 0.006, round: 0.3, out: V(1, 0, 0.3 * s) }), PALE, onChest);
  // Its light sits in a dark housing below them.
  const lamp = trunk(0.972, 0, 0.034);
  add(cut(soften([[-0.066, -0.014], [-0.054, -0.026], [0.054, -0.026], [0.066, -0.014], [0.066, 0.014], [0.054, 0.024], [-0.054, 0.024], [-0.066, 0.014]], 0.004, 1), 0.022, 0.005, 0.005).move(new Matrix4().makeRotationY(Math.PI / 2).setPosition(lamp.x + 0.002, 0.972, 0)), DARK, onChest);
  add(brick(0.01, 0.017, 0.098, lamp.x + 0.0115, 0.973, 0, 0.004), lit(LIGHT, 4), onChest);
  for (const s of [1, -1]) add(stud(V(lamp.x + 0.011, 0.972, 0.0585 * s), V(1, 0, 0), 0.0045, 0.0055), STEEL, onChest);
  // A small gauge and two switches, on one side.
  add(turned(V(0.115, 0.936, 0.068), V(0.147, 0.934, 0.0775), [[0.0165, 0], [0.0165, 0.7], [0.014, 1], [0.012, 0.86], [0, 0.86]], k(14)), BRASS, onChest);
  add(turned(V(0.13, 0.935, 0.0725), V(0.1445, 0.9347, 0.0768), [[0.0118, 0], [0.0118, 1], [0, 1]], k(12)), { color: '#c9c2ab', rough: 0.3, metal: 0, bump: 0, kind: 0 }, onChest);
  for (const z of [-0.06, -0.082]) add(brick(0.014, 0.018, 0.012, 0.145 - Math.abs(z) * 0.12, 0.937, z, 0.003, 0), z < -0.07 ? but(RUBBER, { color: '#7c1f18', rough: 0.45 }) : PALE, onChest);

  // The belly: bands that slide over each other.
  for (const [i, [y, tall, wide]] of ([[0.866, 0.044, 1.02], [0.826, 0.044, 0.96], [0.787, 0.042, 0.9]] as const).entries()) add(plating((u, v) => trunk(y + v * tall * 0.5 - 0.012 * (1 - u * u), u * wide, 0.007 - i * 0.0012 + (1 - v) * 0.0026), { nu: k(9), nv: 1, thick: 0.0115, bevel: 0.0055, round: 0.22, out: V(1, 0, 0) }), i % 2 ? but(RUST, {}) : RUST);
  // The back below the pack.
  for (const [y, tall] of [[0.865, 0.05], [0.812, 0.05]] as const) add(plating((u, v) => trunk(y + v * tall * 0.5, Math.PI + u * 0.95, 0.006 + (1 - v) * 0.0025), { nu: k(7), nv: 1, thick: 0.0115, bevel: 0.0055, round: 0.22, out: V(-1, 0, 0) }), GUN);
  add(plating((u, v) => trunk(mix(0.9, 1.115, (v + 1) / 2), Math.PI + u * 1.12, 0.004), { nu: k(9), nv: k(4), thick: 0.016, bevel: 0.008, round: 0.25, out: V(-1, 0, 0) }), RUST, onChest);
  // Straps down the sides hold front and back together.
  for (const s of [1, -1]) for (const y of [0.93, 0.985]) {
    const path = Array.from({ length: 6 }, (_, i) => { const a = s * mix(1.08, 2.1, i / 5); return { p: trunk(y, a, 0.004), out: trunk(y, a, 1).sub(trunk(y, a)).normalize() }; });
    add(strap(path, 0.026, 0.0065), STRAP, onChest);
    parts.push(...buckle(trunk(y, s * 1.5, 0.011), V(0.05, 0, s), V(1, 0, 0), 0.024, 0.032, onChest));
  }
  // Harness over the shoulders, from the pack to the breastplate.
  for (const s of [1, -1]) {
    const c = V(-0.01, 1.05, 0.112 * s);
    const path = Array.from({ length: k(9) + 3 }, (_, i) => {
      const a = mix(0.42, 2.72, i / (k(9) + 2));
      const d = V(Math.cos(a), Math.sin(a), 0);
      const p = touch(c.clone().addScaledVector(d, 0.25), d.clone().negate(), 0.0085 + 0.0175 * smooth(0.95, 0.55, a));
      return { p, out: d };
    });
    add(strap(path, 0.036, 0.0095), STRAP, onChest);
    const [a, b] = [path[Math.round(path.length * 0.22)]!, path[Math.round(path.length * 0.22) + 1]!];
    parts.push(...buckle(a.p.clone().addScaledVector(a.out, 0.009), a.out, a.p.clone().sub(b.p), 0.026, 0.043, onChest));
    // Below them, a plate from the collar to where the arm begins.
    // Towards the middle of the chest, so that it always meets the body.
    add(plating((u, v) => {
      const d = V(Math.cos(1.57 - u * 0.72), Math.sin(1.57 - u * 0.72), 0);
      return touch(V(-0.01, 1.05, s * mix(0.09, 0.163, (v + 1) / 2)).addScaledVector(d, 0.25), d.clone().negate(), 0.001);
    }, { nu: k(8), nv: k(5), thick: 0.0085, bevel: 0.006, round: 0.4, out: UP }), RUST, onChest);
    // Where the sleeve is joined to the body.
    const joint = V(0, 1.09, 0.176 * s);
    add(hoop(joint, V(0.12, -0.32, s), 0.071, 0.0085, k(20), 6, { hint: UP }), RUBBER, onChest);
  }

  // The collar the helmet turns in, and the bellows between them.
  add(turned(V(-0.003, 1.122, 0), V(-0.002, 1.182, 0), [[0.112, 0], [0.109, 0.35], [0.1, 0.62], [0.101, 0.72], [0.096, 0.94], [0.086, 1], [0.074, 1]], k(26)), GUN, onChest);
  add(hoop(V(-0.003, 1.152, 0), UP, 0.1035, 0.005, k(26), 5), PALE, onChest);
  add(turned(V(-0.001, 1.14, 0), V(0.002, 1.228, 0), Array.from({ length: fine < 1 ? 7 : 11 }, (_, i, all = fine < 1 ? 6 : 10): [number, number] => [i % 2 ? 0.081 : 0.073, i / all]), k(20)), RUBBER, (v) => [CHEST, SKULL, smooth(1.165, 1.212, v.y)]);

  // The belt, with whatever may be needed on it.
  const belt = (y: number, more: number) => Array.from({ length: k(26) }, (_, i) => { const a = (i / k(26)) * Math.PI * 2; return { p: trunk(y, a, more), out: trunk(y, a, 1).sub(trunk(y, a)).normalize() }; });
  add(strap(belt(0.738, 0.009), 0.046, 0.01, { closed: true }), STRAP, onHips);
  const front = trunk(0.738, 0, 0.019);
  parts.push(...moved([
    piece(brick(0.05, 0.012, 0.042, 0, 0, 0, 0.006), STEEL, onHips),
    piece(brick(0.034, 0.012, 0.026, 0, 0.002, 0, 0.004), DARK, onHips),
    piece(brick(0.007, 0.013, 0.034, 0, 0.003, 0, 0.002, 0), STEEL, onHips),
  ], onto(front, V(1, 0, 0), V(0, 0, 1))));
  /** A pouch with a flap and a stud. */
  const pouch = (turn: number, w: number, h: number, d: number, look: Look, y = 0.722) => {
    const out = trunk(y, turn, 1).sub(trunk(y, turn)).normalize();
    parts.push(...moved([
      piece(brick(w, h, d, 0, 0, d / 2, 0.009), look, onHips),
      piece(plating((u, v) => V((u * w * 1.05) / 2, h / 2 + 0.003 - (1 - v) * h * 0.24, d + 0.0015 - 0.007 * Math.max(0, v) ** 3), { nu: 2, nv: k(3), thick: 0.0055, bevel: 0.004, round: 0.18, out: V(0, 0, 1) }), look, onHips),
      piece(stud(V(0, h * 0.13, d + 0.006), V(0, 0, 1), 0.0052, 0.0055), BRASS, onHips),
      piece(brick(w * 0.24, h * 0.5, 0.005, 0, h * 0.32, d + 0.0045, 0.0015, 0), STRAP, onHips),
    ], new Matrix4().makeBasis(UP.clone().cross(out).normalize(), UP, out).setPosition(trunk(y, turn, 0.014).setY(y))));
  };
  const CANVAS = but(CLOTH, { color: '#3d382f' });
  pouch(0.52, 0.05, 0.068, 0.03, CANVAS);
  pouch(-0.52, 0.05, 0.068, 0.03, CANVAS);
  pouch(-1.0, 0.046, 0.068, 0.03, CANVAS);
  pouch(1.92, 0.07, 0.074, 0.036, but(CANVAS, { color: '#453a2b' }));
  pouch(-2.2, 0.06, 0.07, 0.036, CANVAS);
  // The pack.
  const P: Bound = onChest;
  const X = -0.186;
  add(brick(0.13, 0.27, 0.235, X, 0.995, 0, 0.022, fine > 1.3 ? 2 : 1), GUN, P);
  add(brick(0.112, 0.05, 0.2, X + 0.002, 1.144, 0, 0.016), RUST, P);
  add(brick(0.108, 0.05, 0.2, X + 0.006, 0.852, 0, 0.014), DARK, P);
  // Its frame, which takes the knocks.
  for (const s of [1, -1]) {
    add(hose([V(X + 0.045, 1.135, 0.124 * s), V(X - 0.03, 1.15, 0.124 * s), V(X - 0.074, 1.11, 0.126 * s), V(X - 0.078, 0.99, 0.127 * s), V(X - 0.074, 0.87, 0.126 * s), V(X - 0.03, 0.838, 0.124 * s), V(X + 0.045, 0.85, 0.124 * s)], 0.0085, 7, k(14)), PALE, P);
    // Two cylinders with domed ends, valves and bands.
    const at = (y: number) => V(X - 0.092, y, 0.062 * s);
    add(turned(at(0.848), at(1.146), [[0, 0], [0.026, 0.012], [0.042, 0.055], [0.0475, 0.115], [0.0475, 0.86], [0.043, 0.92], [0.029, 0.965], [0.0145, 0.985], [0.0145, 1], [0, 1]], k(18)), PALE, P);
    for (const y of [0.915, 1.07]) add(strap(Array.from({ length: k(16) }, (_, i) => { const a = (i / k(16)) * Math.PI * 2; const d = V(Math.cos(a), 0, Math.sin(a)); return { p: at(y).addScaledVector(d, 0.0475), out: d }; }), 0.017, 0.005, { closed: true }), DARK, P);
    add(turned(at(1.142), at(1.178), [[0.0125, 0], [0.0125, 0.45], [0.019, 0.5], [0.019, 0.92], [0.0165, 1], [0, 1]], 8), BRASS, P);
    // One hose to the jaw, and one to the breastplate.
    add(hose([V(X - 0.092, 1.165, 0.062 * s), V(X - 0.05, 1.19, 0.09 * s), V(-0.1, 1.185, 0.118 * s), V(-0.03, 1.165, 0.13 * s)], (t) => (Math.round(t * k(18)) % 2 ? 0.0105 : 0.0086), 7, k(18)), RUBBER, P);
    add(turned(V(-0.045, 1.168, 0.1285 * s), V(-0.004, 1.147, 0.1315 * s), [[0.013, 0], [0.015, 0.1], [0.015, 0.75], [0.012, 1], [0, 1]], 10), STEEL, P);
    add(hose([V(X + 0.03, 0.9, 0.115 * s), V(X + 0.05, 0.885, 0.165 * s), V(-0.03, 0.895, 0.178 * s), V(0.055, 0.915, 0.158 * s), V(0.092, 0.925, 0.122 * s)], (t) => (Math.round(t * k(22)) % 2 ? 0.0095 : 0.0078), 7, k(22)), RUBBER, P);
    add(brick(0.02, 0.026, 0.02, 0.094, 0.925, 0.12 * s, 0.005, 0), STEEL, P);
  }
  // Between the cylinders: a spine with louvres and a light.
  add(brick(0.05, 0.2, 0.036, X - 0.075, 0.985, 0, 0.007), RUST, P);
  for (const i of [0, 1, 2, 3, 4]) add(brick(0.01, 0.0075, 0.026, X - 0.1, 0.915 + i * 0.02, 0, 0.002, 0), DARK, P);
  add(brick(0.012, 0.016, 0.022, X - 0.1, 1.052, 0, 0.003, 0), lit('#ff7a3a', 2.2), P);
  add(brick(0.05, 0.01, 0.1, X + 0.004, 1.17, 0, 0.004, 0), DARK, P);
  for (const s of [1, -1]) add(brick(0.075, 0.13, 0.012, X + 0.012, 0.99, 0.12 * s, 0.004), RUST, P);
  return parts;
}

function legParts(s: Side, fine: number): Piece[] {
  const m = sign(s);
  const parts: Piece[] = [];
  const k = (n: number) => Math.max(1, Math.round(n * fine));
  const side = (p: Vector3) => V(p.x, p.y, p.z * m);
  const [hip, knee, ankle] = [side(HIP), side(KNEE), side(ANKLE)];
  const [thigh, shin, foot] = [[LEG[s], 0, 0], [LEG[s] + 1, 0, 0], [LEG[s] + 2, 0, 0]] as [Bound, Bound, Bound];
  const front = V(1, 0, 0);
  const add = (shape: Shape, look: Look, bone: Where) => parts.push(piece(shape, look, bone));

  // The thigh: one plate over the front and the outside, with a pale edge, held by two straps.
  const r = (t: number) => mix(0.086, 0.066, t);
  add(around(hip, knee, front, m, (t) => r(t) + 0.004, [0.2, 0.74], [-0.72, 1.62], { nu: k(9), nv: k(4), thick: 0.014, bevel: 0.007, round: 0.42 }), RUST, thigh);
  add(around(hip, knee, front, m, (t) => r(t) + 0.018, [0.3, 0.62], [0.5, 1.28], { nu: k(3), nv: k(3), thick: 0.0075, bevel: 0.005, round: 0.3 }), PALE, thigh);
  for (const t of [0.36, 0.64]) add(tied(hip, knee, t, r(t) + 0.004, 0.022, 0.006, k(16)), STRAP, thigh);
  const [inner, up] = [V(0.35, 0, -m), knee.clone().sub(hip)];
  for (const t of [0.36, 0.64]) parts.push(...buckle(hip.clone().lerp(knee, t).addScaledVector(inner.clone().normalize(), r(t) + 0.008), inner, up.clone().cross(inner), 0.02, 0.026, thigh));
  // Hip guard, hung from the belt.
  add(plating((u, v) => { const a = m * (1.42 + u * 0.42); const p = trunk(0.7 + v * 0.045, a, 0.03 + (1 - v) * 0.009); return p; }, { nu: k(4), nv: k(2), thick: 0.011, bevel: 0.006, round: 0.5, out: V(0, 0, m), back: true }), RUST, [HIPS, LEG[s], 0.35]);

  // The knee: a dome on a rubber bed.
  const cap = (more: number, size: number) => (u: number, v: number) => {
    const d = V(1 - 0.32 * (u * u + v * v), v * 0.86 * size, u * 0.8 * size);
    return knee.clone().add(V(-0.004, 0.002, 0)).addScaledVector(d.normalize(), 0.066 + more).add(V(0, 0, 0.004 * m));
  };
  add(plating(cap(0.001, 1.12), { nu: k(5), nv: k(5), thick: 0.008, bevel: 0.006, round: 0.7, out: front }), RUBBER, shin);
  add(plating(cap(0.008, 0.88), { nu: k(5), nv: k(5), thick: 0.013, bevel: 0.007, round: 0.75, out: front }), PALE, shin);
  add(tied(knee.clone().add(V(0, 0.05, 0)), knee.clone().add(V(0, -0.06, 0)), 0.98, 0.0625, 0.018, 0.005, k(16)), STRAP, shin);

  // The shin: a greave with a ridge down it.
  const low = V(-0.012, 0.13, 0.137 * m);
  const calf = (t: number) => mix(0.069, 0.057, t) + 0.006 * Math.sin(t * Math.PI);
  add(around(knee, low, front, m, (t, a) => calf(t) + 0.003 + 0.011 * Math.exp(-((a / 0.3) ** 2)), [0.27, 0.86], [-1.45, 1.45], { nu: k(12), nv: k(4), thick: 0.014, bevel: 0.007, round: 0.3 }), RUST, shin);
  add(around(knee, low, front, m, (t) => calf(t) + 0.0145, [0.36, 0.72], [0.62, 1.12], { nu: 2, nv: 2, thick: 0.007, bevel: 0.0045, round: 0.3 }), PALE, shin);
  for (const t of [0.4, 0.72]) add(tied(knee, low, t, calf(t) + 0.002, 0.021, 0.006, k(16)), STRAP, shin);
  parts.push(...buckle(knee.clone().lerp(low, 0.4).add(V(-0.045, 0, 0.056 * m)), V(-0.6, 0, m), UP, 0.026, 0.02, shin));

  // The boot. Drawn with its heel under the ankle, then turned out a little.
  const boot: Field = (x, y, z) => {
    let d = melt(cone(V(-0.036, 0.062, 0), V(0.04, 0.06, 0), 0.051, 0.05)(x, y, z), egg(V(0.093, 0.045, 0.004 * m), 0.075, 0.045, 0.056)(x, y, z), 0.03);
    d = melt(d, cone(V(-0.012, 0.07, 0), V(0.0, 0.205, 0), 0.052, 0.058)(x, y, z), 0.035);
    d = melt(d, cone(V(0.03, 0.095, 0), V(0.085, 0.062, 0), 0.036, 0.032)(x, y, z), 0.03);
    const crease = Math.exp(-(((x - 0.045) / 0.035) ** 2) - ((y - 0.1) / 0.03) ** 2);
    return Math.max(d + 0.0035 * crease * Math.sin((x - y * 0.6) * 230), 0.02 - y, y - 0.204);
  };
  const cell = 0.0135 / skin(fine);
  const LEATHERY: Look = { color: '#26231f', rough: 0.62, metal: 0, bump: 0.5, kind: RUBBER.kind };
  const footed: Piece[] = [piece(net(boot, V(-0.105, 0.0, -0.078), V(0.18, 0.225, 0.078), cell, (v) => v.y > 0.19 && Math.hypot(v.x, v.z) < 0.045), LEATHERY)];
  const print = (grow: number): [number, number][] => ([[-0.088, 0], [-0.074, 0.038], [-0.035, 0.05], [0.02, 0.046], [0.07, 0.054], [0.115, 0.053], [0.15, 0.036], [0.166, 0.004], [0.152, -0.032], [0.115, -0.05], [0.07, -0.05], [0.02, -0.043], [-0.035, -0.049], [-0.074, -0.038]] as [number, number][]).map(([x, z]) => [x + Math.sign(x - 0.04) * grow, (z + Math.sign(z) * grow) * -m]);
  const laid = (outline: [number, number][], y: number, tall: number, bevel: number) => cut(outline, tall, bevel, bevel).move(new Matrix4().makeRotationX(-Math.PI / 2).setPosition(0, y + tall / 2, 0));
  footed.push(piece(laid(fine < 1 ? print(0.003) : soften(print(0.004), 0.012, 1), 0.016, 0.017, 0.004), RUBBER));
  // Tread: a heel, and blocks in front with gaps between them.
  const slice = (from: number, to: number) => {
    const all = print(0.001);
    const wide = (x: number, up: number) => {
      for (let i = 0; i < all.length; i++) {
        const [[ax, az], [bx, bz]] = [all[i]!, all[(i + 1) % all.length]!];
        if ((ax - x) * (bx - x) <= 0 && ax !== bx) { const z = az + ((bz - az) * (x - ax)) / (bx - ax); if (z * up >= 0 && Math.abs(z) > 1e-4) return z; }
      }
      return 0.02 * up;
    };
    return laid([[from, wide(from, 1)], [to, wide(to, 1)], [to, wide(to, -1)], [from, wide(from, -1)]], 0, 0.02, 0.003);
  };
  footed.push(piece((fine < 1 ? [[-0.08, -0.002], [0.04, 0.09], [0.1, 0.15]] : [[-0.08, -0.058], [-0.052, -0.03], [-0.024, -0.002], [0.04, 0.062], [0.068, 0.09], [0.096, 0.118], [0.124, 0.15]]).reduce((all, [a, b]) => all.add(slice(a!, b!)), new Shape()), but(RUBBER, { color: '#141414' })));
  // A steel cap over the toes, a plate over the instep, and a heel counter.
  const over = (x: number, a: number, more: number) => {
    // Out from the middle of the foot, until the leather ends.
    const [c, d] = [V(x, 0.03, 0), V(0, Math.cos(a), Math.sin(a))];
    let [lo, hi] = [0, 0.12];
    for (let i = 0; i < 14; i++) { const q = (lo + hi) / 2; if (boot(c.x, Math.max(0.0201, c.y + d.y * q), c.z + d.z * q) < 0) lo = q; else hi = q; }
    return c.addScaledVector(d, lo + more);
  };
  footed.push(piece(plating((u, v) => { const q = mix(0.075, 0.158, (v + 1) / 2); return over(q, u * 1.5, 0.003).add(V(Math.max(0, v - 0.6) * 0.012 * Math.cos(u * 1.2), 0, 0)); }, { nu: k(9), nv: k(4), thick: 0.01, bevel: 0.006, round: 0.3, out: UP }), RUST));
  footed.push(piece(plating((u, v) => over(mix(0.04, 0.072, (v + 1) / 2), u * 1.15, 0.004), { nu: k(6), nv: 1, thick: 0.009, bevel: 0.005, round: 0.3, out: UP }), GUN));
  footed.push(piece(tied(V(-0.03, 0.13, 0), V(0.012, 0.075, 0), 0.5, 0.0625, 0.022, 0.006, k(16), 1.0), STRAP));
  footed.push(...buckle(V(-0.004, 0.104, 0.0665 * m), V(0, 0, m), V(0.3, 1, 0), 0.026, 0.02, foot));
  footed.push(piece(plating((u, v) => V(-0.036 - Math.cos(u * 1.25) * 0.053, mix(0.036, 0.088, (v + 1) / 2), Math.sin(u * 1.25) * 0.053), { nu: k(5), nv: 1, thick: 0.007, bevel: 0.005, round: 0.4, out: V(-1, 0, 0) }), GUN));
  footed.push(piece(tied(V(-0.004, 0.18, 0), V(-0.001, 0.205, 0), 0.5, 0.0575, 0.022, 0.008, k(18)), RUBBER));
  const out = new Matrix4().makeRotationY(-0.09 * m).setPosition(ankle.x + 0.012, 0, ankle.z + 0.001 * m);
  for (const p of moved(footed, out)) parts.push({ ...p, bone: (v) => [LEG[s] + 1, LEG[s] + 2, smooth(0.155, 0.095, v.y)] });
  void foot;
  return parts;
}

/**
 * A closed hand. The bar it is round runs along x, with the thumb towards positive x. Knuckles are ahead, along y, and the
 * palm faces z. `half` is half the thickness of that bar, along y and z, and `wrist` where the arm comes from.
 */
/** Something thicker than a handle that a hand is held under: how thick, how far it runs across the hand, and how far open that is, from 0 (closed) to 1. */
interface Around { r: number; across: number; open: number }
/** Where the middle of that is, as seen from the hand: as near as the palm lets it. */
const middleOf = ([a, c]: readonly [number, number], { r, across }: Pick<Around, 'r' | 'across'>) => V(0, Math.sqrt((r + 0.0225) ** 2 - (r + 0.0015 - c) ** 2) / Math.cos(across) - a - 0.007, r - 0.0035 - c);
interface Hand { glove: Shape; knuckles: Vector3[]; back: (u: number, v: number) => Vector3; out: Vector3; r: number }
export const hand = (...how: Parameters<typeof handing>): Hand => atOnce(handing(...how));
function* handing([a, c]: [number, number], wrist: Vector3, fine: number, trigger: Vector3 | null, round: Around | null = null, slack = 0): Steps<Hand> {
  const fields: Field[] = [];
  const r = 0.0122;
  const xs = [0.0325, 0.011, -0.0105, -0.031];
  /** That far round it, from straight ahead of the hand towards what the palm faces, instead of where it was. */
  const opened = (was: Vector3, turn: number, thick: number, x = was.x): Vector3 => {
    if (!round) return was;
    const far = (round.r + thick) * 1.075;
    const { y, z } = middleOf([a, c], round);
    return was.lerp(V(x, y + x * Math.tan(round.across) + (Math.cos(turn) * far) / Math.cos(round.across), z + Math.sin(turn) * far), round.open);
  };
  /** With the fingers out straight and the thumb out of the way, the same for whatever was in it. */
  const loosen = (was: Vector3, x: number, y: number, z: number): Vector3 => was.lerp(V(x, y, z), slack);
  const knuckles: Vector3[] = [];
  xs.forEach((x, i) => {
    const long = [0.97, 1.04, 1, 0.88][i]!;
    const k = loosen(V(x, a * 0.72 + 0.001, -c - 0.0135), x, 0.017, -0.034);
    knuckles.push(k);
    const size = r * [1, 1.03, 1, 0.92][i]!;
    // Fanned out a little, and bent a little, as fingers are.
    const [out, l] = [(x - 0.001) * 0.16, long * (1 - 0.06 * Math.abs(i - 1.2))];
    const ends = [V(x + out, 0.017 + 0.036 * l, -0.036), V(x + out * 1.7, 0.017 + 0.061 * l, -0.031), V(x + out * 2.2, 0.017 + 0.081 * l, -0.022)] as const;
    if (trigger && !i && slack) {
      const mid = V(trigger.x - 0.003, a + 0.03, -c - 0.003);
      const [p1, p2, p3] = [mid.clone().lerp(ends[0], slack), mid.clone().lerp(trigger, 0.5).lerp(ends[1], slack), trigger.clone().lerp(ends[2], slack)];
      const [one, two, three] = [cone(k, p1, size, size * 0.98), cone(p1, p2, size * 0.97, size * 0.95), cone(p2, p3, size * 0.93, size * 0.84)];
      fields.push((p, q, s) => melt(melt(one(p, q, s), two(p, q, s), 0.005), three(p, q, s), 0.005));
      return;
    }
    if (trigger && !i) {
      const mid = V(trigger.x - 0.003, a + 0.03, -c - 0.003);
      const one = cone(k, mid, size, size * 0.96);
      const two = cone(mid, trigger, size * 0.96, size * 0.84);
      fields.push((p, q, s) => melt(one(p, q, s), two(p, q, s), 0.006));
      return;
    }
    const p1 = opened(V(x, a + 0.0135, -c * 0.35), -0.85, size);
    const p2 = opened(V(x - 0.001, a * 0.9 + 0.0045, c + 0.0085), -0.08, size * 0.96);
    const p3 = opened(V(x - 0.002, mix(a * 0.3, -a * 0.75, (long - 0.88) / 0.16), c + 0.0105), 0.5 + (long - 1) * 0.8, size * 0.9);
    if (slack) [p1, p2, p3].forEach((p, j) => p.lerp(ends[j]!, slack));
    const [one, two, three] = [cone(k, p1, size, size * 0.98), cone(p1, p2, size * 0.97, size * 0.95), cone(p2, p3, size * 0.93, size * 0.84)];
    fields.push((p, q, s) => melt(melt(one(p, q, s), two(p, q, s), 0.005), three(p, q, s), 0.005));
  });
  // From the wrist to each knuckle, which makes the back of the hand.
  const bones = knuckles.map((k, i) => cone(wrist, k.clone().add(V(0, -0.012, 0.001)), 0.026, 0.0135 - i * 0.0004));
  const pad = egg(V(0.008, -a - 0.012, -c * 0.2), 0.033, 0.019, 0.021);
  const heel = cone(wrist, V(-0.004, -a - 0.008, 0), 0.026, 0.021);
  const [t0, t1, t2] = trigger
    ? [V(0.03, -a - 0.012, c * 0.2), V(0.047, -a * 0.3, c + 0.0095), V(0.05, a + 0.016, c + 0.0085)]
    : [opened(V(0.022, -a - 0.016, c * 0.5), Math.PI + 0.42, 0.0165), opened(V(0.042, -a - 0.002, c + 0.017), Math.PI - 0.12, 0.0145, 0.043), opened(V(0.029, a * 0.75, c + 0.0285), Math.PI - 0.62, 0.0115, 0.058)];
  if (slack) {
    loosen(t0, 0.03, -0.034, 0.004);
    loosen(t1, 0.058, -0.03, 0.008);
    loosen(t2, 0.08, -0.018, 0.008);
  }
  const [th0, th1, th2] = [cone(V(0.004, -a - 0.018, -0.006), t0, 0.019, 0.0165), cone(t0, t1, 0.0165, 0.0145), cone(t1, t2, 0.014, 0.0115)];
  const field: Field = (x, y, z) => {
    let palm = Math.min(...bones.map((f) => f(x, y, z)));
    palm = melt(melt(palm, pad(x, y, z), 0.016), heel(x, y, z), 0.016);
    let d = palm;
    let fingers = 1;
    for (const f of fields) fingers = melt(fingers, f(x, y, z), 0.0035);
    d = melt(d, fingers, 0.007);
    const thumb = melt(melt(th0(x, y, z), th1(x, y, z), 0.008), th2(x, y, z), 0.005);
    return melt(d, thumb, 0.006);
  };
  const glove = yield* netting(field, V(-0.085, -a - 0.085, -c - 0.075), V(slack ? 0.1 : 0.075, a + (slack ? 0.1 : trigger ? 0.075 : round ? 0.1 : 0.045), c + (round ? 0.08 : 0.055)), 0.0092 / skin(fine));
  const [near, far] = [wrist.clone().lerp(knuckles[1]!.clone().add(knuckles[2]!).multiplyScalar(0.5), 0.28), knuckles[1]!.clone().add(knuckles[2]!).multiplyScalar(0.5).add(V(0, -0.012, 0))];
  const way = far.clone().sub(near).normalize();
  const row = V(1, 0, 0).addScaledVector(way, -way.x).normalize();
  let out = way.clone().cross(row);
  if (out.z > 0) out = out.negate();
  const back = (u: number, v: number) => near.clone().lerp(far, (v + 1) / 2).addScaledVector(row, u * mix(0.023, 0.036, (v + 1) / 2)).addScaledVector(out, mix(0.0235, 0.0145, (v + 1) / 2) - 0.0055 * u * u);
  return { glove, knuckles, back, out, r };
}
/** The player's: with a plate on the back of the hand, and a cap on every knuckle. */
const fist = (...how: Parameters<typeof fisting>): Piece[] => atOnce(fisting(...how));
function* fisting(half: [number, number], wrist: Vector3, fine: number, trigger: Vector3 | null, round: Around | null = null, slack = 0): Steps<Piece[]> {
  const { glove, knuckles, back, out, r } = yield* handing(half, wrist, fine, trigger, round, slack);
  const GLOVE: Look = { color: '#242322', rough: 0.74, metal: 0, bump: 0.45, kind: RUBBER.kind };
  const parts: Piece[] = [piece(glove, GLOVE)];
  parts.push(piece(plating(back, { nu: Math.round(4 * fine), nv: Math.round(3 * fine), thick: 0.0068, bevel: 0.0045, round: 0.35, sink: 0.007, out }), RUST));
  knuckles.forEach((k, i) => {
    if (trigger && !i) return;
    const up = V(0, 0.55, -0.83);
    parts.push(...moved([piece(brick(0.0165, 0.007, 0.017, 0, 0, 0, 0.003, fine > 1.3 ? 1 : 0), PALE)], onto(k.clone().addScaledVector(up, r + 0.0005), up, V(1, 0, 0))));
  });
  return parts;
}

/** Straight down the arm, as far as the handle lets it: where the knuckles go when a hand is closed round something. */
export const KNUCKLES = 0.4;
export const knucklesOf = (along: Vector3, fore: Vector3, down: Vector3) => {
  const y = fore.clone().addScaledVector(down, KNUCKLES);
  return y.addScaledVector(along, -y.dot(along)).normalize();
};

/** How each thing is held: the middle of its handle, half its thickness, and where a finger rests on a trigger. */
const GRIPS = {
  handgun: { at: V(-0.004, -0.058, 0), up: V(0.12, 1, 0), half: [0.031, 0.0205], trigger: V(0.018, 0.066, 0.002) },
  shotgun: { at: V(-0.027, -0.066, 0), up: V(0.1, 1, 0), half: [0.029, 0.02], trigger: V(0.022, 0.062, 0.002) },
} as const;
const THICK: Record<MeleeKind, [number, number]> = { sword: [0.021, 0.019], dagger: [0.0215, 0.018], axe: [0.024, 0.024] };

/** Where a hand is that is closed round a handle: see `hand`. */
function roundHandle(s: Side, { elbow, to }: Limb, grip: Matrix4): Matrix4 {
  const along = V(1, 0, 0).transformDirection(grip);
  const y = knucklesOf(along, to.clone().sub(elbow).normalize(), V(0, -1, 0));
  return new Matrix4().makeBasis(along, y, along.clone().cross(y).multiplyScalar(sign(s))).setPosition(new Vector3().setFromMatrixPosition(grip));
}
/** The wrist, seen from the hand. Close to it, so that a hand that is turned far does not leave it behind. */
function wristIn(how: Matrix4, half: readonly [number, number], { elbow, to }: Limb): Vector3 {
  const wrist = to.clone().addScaledVector(to.clone().sub(elbow).normalize(), -0.05).applyMatrix4(how.clone().invert());
  const most = half[0] + 0.036;
  return wrist.set(clamp(wrist.x, -0.052, 0.02), clamp(wrist.y, -most, -0.012), clamp(wrist.z, -half[1] - 0.012, half[1]));
}
const leftGrip = (melee: MeleeKind) => posed(0.32, 0.88, -0.33, melee === 'axe' ? 0.9 : 0.35);
/** The wood under the barrel of a shotgun: where a hand takes hold of it, how thick it is, and how that hand lies on it: at a slant, and a little from the outside. */
const FOREND = { at: V(0.35, 0.004, 0), r: 0.035, across: 0.35, roll: 0.35 };
/** Where the end of the arm is then, as seen from the hand: behind the palm, and not beside it as with a handle that runs along the arm. */
const HEEL = V(-0.008, -0.05, -0.014);
const behind = (how: Matrix4, open: number) => how.clone().multiply(new Matrix4().setPosition(armOf('L', true).to.applyMatrix4(how.clone().invert()).sub(HEEL).multiplyScalar(open)));
/** Where the left hand goes on a shotgun: from its own place in the model to that of the gun. */
export function underBarrel(melee: MeleeKind): Matrix4 {
  const { at, across, roll } = FOREND;
  const [x, right] = [V(Math.cos(across), Math.sin(across), 0), V(-Math.sin(across), Math.cos(across), 0)];
  const [up, side] = [V(0, 0, Math.cos(roll)).addScaledVector(right, -Math.sin(roll)), V(0, 0, Math.sin(roll)).addScaledVector(right, Math.cos(roll))];
  const inHand = new Matrix4().makeBasis(x, up, side);
  const [to, from] = [middleOf(THICK[melee], FOREND), at.clone().applyMatrix4(inHand)];
  return behind(roundHandle('L', armOf('L', true), leftGrip(melee)), 1).multiply(inHand.setPosition(to.sub(from))).invert();
}
/** The left hand by itself, that far open. */
export function openHand(melee: MeleeKind, open: number, fine: number): Piece[] {
  grain.fine = fine;
  const [limb, half] = [armOf('L', true), THICK[melee]];
  const how = roundHandle('L', limb, leftGrip(melee));
  const wrist = wristIn(how, half, limb).lerp(V(0, -0.035, -0.004).add(HEEL), open);
  return moved(fist(half, wrist, fine, null, { r: FOREND.r, across: FOREND.across, open }), behind(how, open)).map((q) => ({ ...q, bone: LEFT_HAND }));
}
export const LEFT_HAND: Bound = [ARM.L + 2, 0, 0];

export const HAND: Record<Side, Bound> = { R: [ARM.R + 2, 0, 0], L: LEFT_HAND };
/** Where a hand is that holds this: the bar in it along x, the knuckles along y, and the palm facing z. */
function holding(s: Side, limb: Limb, grip: Matrix4, hold: GunKind | MeleeKind): { how: Matrix4; half: readonly [number, number]; trigger: Vector3 | null } {
  if (hold !== 'handgun' && hold !== 'shotgun') return { how: roundHandle(s, limb, grip), half: THICK[hold], trigger: null };
  const { at, half, trigger, up: top } = GRIPS[hold];
  const up = top.clone().transformDirection(grip);
  const ahead = V(1, 0, 0).transformDirection(grip).addScaledVector(up, -V(1, 0, 0).transformDirection(grip).dot(up)).normalize();
  // The palm faces the body.
  return { how: new Matrix4().makeBasis(up, ahead, up.clone().cross(ahead).multiplyScalar(sign(s))).setPosition(at.clone().applyMatrix4(grip)), half, trigger };
}
const gripsOf = (melee: MeleeKind, long: boolean) => ({ R: posed(0.33, long ? 0.88 : 1.03, 0.24, long ? 0.1 : 0), L: leftGrip(melee) });
/** The same for somebody with these, in the model. */
export const palmOf = (s: Side, melee: MeleeKind, gun: GunKind): Matrix4 => holding(s, armOf(s, gun === 'shotgun'), gripsOf(melee, gun === 'shotgun')[s], s === 'R' ? gun : melee).how;
/** One hand by itself, letting go of what it has: 0 is closed, 1 wide open. */
export function* lettingGo(s: Side, melee: MeleeKind, gun: GunKind, slack: number, fine: number): Steps<Piece[]> {
  grain.fine = fine;
  const limb = armOf(s, gun === 'shotgun');
  const { how, half, trigger } = holding(s, limb, gripsOf(melee, gun === 'shotgun')[s], s === 'R' ? gun : melee);
  const parts = yield* fisting(half as [number, number], wristIn(how, half, limb), fine, trigger, null, slack);
  return moved(parts, how).map((q) => ({ ...q, bone: HAND[s] }));
}

function armParts(s: Side, limb: Limb, grip: Matrix4, hold: GunKind | MeleeKind, fine: number): Piece[] {
  const { from, elbow, to } = limb;
  const m = sign(s);
  const parts: Piece[] = [];
  const k = (n: number) => Math.max(1, Math.round(n * fine));
  const [upper, fore] = [elbow.clone().sub(from), to.clone().sub(elbow)];
  const [onUpper, onFore] = [[ARM[s], 0, 0], [ARM[s] + 1, 0, 0]] as [Bound, Bound];
  const add = (shape: Shape, look: Look, bone: Where) => parts.push(piece(shape, look, bone));
  /** Away from the inside of the elbow. */
  const outside = elbow.clone().sub(from.clone().add(to).multiplyScalar(0.5)).add(V(0, 0, 0.12 * m)).normalize();

  // The shoulder: a dome round the joint, two bands below it, and a pale stripe.
  const joint = from.clone().add(V(0, -0.006, -0.038 * m));
  const [o, x] = [V(0, 0.5, 0.87 * m).normalize(), V(1, 0, 0)];
  const down = V(0, -0.87, 0.5 * m).normalize();
  const dome = (more: number, from0: number, to0: number, wide: number) => (u: number, v: number) => {
    const [a, b] = [u * wide, mix(from0, to0, (v + 1) / 2)];
    const d = o.clone().multiplyScalar(Math.cos(b) * Math.cos(a)).addScaledVector(down, Math.sin(b) * Math.cos(a * 0.8)).addScaledVector(x, Math.sin(a)).normalize();
    return joint.clone().add(V(d.x * (0.072 + more), d.y * (0.065 + more), d.z * (0.073 + more)));
  };
  add(plating(dome(0.012, -0.66, 0.55, 1.12), { nu: k(9), nv: k(8), thick: 0.0125, bevel: 0.0075, round: 0.42, out: o, back: true }), RUST, onUpper);
  add(plating(dome(0.005, 0.4, 0.92, 1.02), { nu: k(8), nv: k(2), thick: 0.0105, bevel: 0.006, round: 0.25, out: V(0, 0, m), back: true }), RUST, onUpper);
  add(plating(dome(-0.001, 0.78, 1.24, 0.92), { nu: k(7), nv: k(2), thick: 0.01, bevel: 0.006, round: 0.25, out: V(0, -0.3, m), back: true }), RUST, onUpper);
  add(plating(dome(0.0275, -0.46, 0.24, 0.84), { nu: k(6), nv: k(2), thick: 0.0065, bevel: 0.005, round: 0.25, out: o }), PALE, onUpper);
  for (const a of [-0.93, 0.93]) {
    const p = dome(0.026, 0.02, 0.02, a)(1, 0);
    const d = p.clone().sub(joint).normalize();
    add(stud(p, d, 0.0065, 0.004), STEEL, onUpper);
  }
  // Round the upper arm.
  add(tied(from, elbow, 0.6, 0.0545, 0.021, 0.006, k(14)), STRAP, onUpper);
  parts.push(...buckle(from.clone().lerp(elbow, 0.6).addScaledVector(V(0.75, 0.2, 0.62 * m).normalize(), 0.0585), V(0.75, 0.2, 0.62 * m), upper.clone().cross(V(0.75, 0.2, 0.62 * m)), 0.022, 0.024, onUpper));

  // The elbow: a cup on a rubber bed.
  const cup = (more: number, size: number) => {
    const [f, w] = [fore.clone().normalize(), fore.clone().normalize().cross(outside).normalize()];
    const n = w.clone().cross(f).normalize();
    if (n.dot(outside) < 0) n.negate();
    return (u: number, v: number) => elbow.clone().addScaledVector(n.clone().multiplyScalar(1 - 0.3 * (u * u + v * v)).addScaledVector(w, u * 0.85 * size).addScaledVector(f, v * 0.95 * size - 0.12).normalize(), 0.0515 + more);
  };
  if (fine >= 1) add(plating(cup(0, 1.1), { nu: k(4), nv: k(4), thick: 0.0075, bevel: 0.005, round: 0.75, out: outside }), RUBBER, onFore);
  add(plating(cup(0.007, 0.84), { nu: k(4), nv: k(4), thick: 0.011, bevel: 0.006, round: 0.75, out: outside }), RUST, onFore);

  // The forearm: a plate three quarters of the way round, a pale band, and a strap.
  const long = fore.length();
  const end = to.clone().addScaledVector(fore, -0.106 / long);
  const r = (t: number) => mix(0.051, 0.0385, t);
  add(around(elbow, end, outside, m, (t) => r(t) + 0.0045, [0.3, 0.9], [-1.75, 1.75], { nu: k(12), nv: k(4), thick: 0.0115, bevel: 0.0065, round: 0.24 }), RUST, onFore);
  add(around(elbow, end, outside, m, (t) => r(t) + 0.0145, [0.42, 0.62], [-1.0, 1.0], { nu: k(6), nv: 1, thick: 0.0065, bevel: 0.0045, round: 0.2 }), PALE, onFore);
  add(tied(elbow, end, 0.7, r(0.7) + 0.0045, 0.02, 0.0085, k(14)), STRAP, onFore);
  // Metal ring, and the soft wrist that joins the arm to the glove however the hand is turned.
  const way = fore.clone().normalize();
  const p = (back: number) => to.clone().addScaledVector(way, -back);
  add(turned(p(0.126), p(0.094), [[0.034, 0], [0.0415, 0.05], [0.0435, 0.2], [0.0435, 0.7], [0.04, 0.95], [0.031, 1]], k(18)), GUN, onFore);
  if (fine >= 1) add(hoop(p(0.11), way, 0.0435, 0.0035, k(18), 5), BRASS, onFore);
  const flex = fine < 1 ? [0.034, 0.0335, 0.0325, 0.031, 0.022] : [0.034, 0.0355, 0.031, 0.0345, 0.0305, 0.0335, 0.0295, 0.031, 0.026, 0.02];
  add(turned(p(0.1), p(0.018), flex.map((q, i): [number, number] => [q, i / (flex.length - 1)]), k(14)), RUBBER, wristBone(s, limb));
  if (s === 'L') {
    // A small screen on the forearm.
    const t = elbow.clone().lerp(end, 0.6);
    const face = V(0.1, 0.75, 0.66 * m).normalize();
    parts.push(...moved([
      piece(brick(0.056, 0.012, 0.04, 0, 0, 0, 0.004), DARK, onFore),
      piece(brick(0.04, 0.005, 0.026, -0.003, 0.0055, 0, 0.001, 0), lit('#3f97a8', 0.6), onFore),
      piece(brick(0.0055, 0.006, 0.007, 0.0225, 0.006, 0.008, 0.001, 0).add(brick(0.0055, 0.006, 0.007, 0.0225, 0.006, -0.006, 0.001, 0)), PALE, onFore),
    ], onto(t.addScaledVector(face, r(0.6) + 0.021), face, way)));
  }

  // The hand, and what is in it.
  const middle = new Vector3().setFromMatrixPosition(grip);
  const onHand = HAND[s];
  const { how, half, trigger } = holding(s, limb, grip, hold);
  const wrist = wristIn(how, half, limb);
  parts.push(...moved(fist(half as [number, number], wrist, fine, trigger), how).map((q) => ({ ...q, bone: onHand, about: middle })));
  parts.push(...moved(WEAPONS[hold](fine), grip).map((q) => ({ ...q, bone: [ITEM[s], 0, 0] as Bound, about: middle })));
  return parts;
}

/** Whatever does not depend on what is in their hands is made once. */
const bodies = new Map<number, Piece[]>();
const body = (fine: number, field: Field): Piece[] => {
  const known = bodies.get(fine);
  if (known) return known;
  const made = [...trunkParts(fine, field), ...helmet(fine), ...SIDES.flatMap((s) => legParts(s, fine))];
  bodies.set(fine, made);
  return made;
};
const posed = (x: number, y: number, z: number, tilt: number) => new Matrix4().makeRotationZ(tilt).setPosition(x, y, z);
/** All of the player, with these in hand. `fine` is how many points it gets: 1 for a room, 1.7 for close by. */
export function suit(melee: MeleeKind, gun: GunKind, fine = 1): Piece[] {
  grain.fine = fine;
  const long = gun === 'shotgun';
  const arms = { R: armOf('R', long), L: armOf('L', long) };
  const grips = gripsOf(melee, long);
  const { all, armFields } = suitField(arms);
  /** How far along a limb a point is, and how far round from the front. */
  const on = (a: Vector3, b: Vector3, front: Vector3) => {
    const way = b.clone().sub(a);
    const long = way.length();
    way.normalize();
    const f = front.clone().addScaledVector(way, -front.dot(way)).normalize();
    const o = way.clone().cross(f);
    return (v: Vector3) => { const q = v.clone().sub(a); return [q.dot(way) / long, Math.abs(Math.atan2(q.dot(o), q.dot(f)))] as const; };
  };
  const [thigh, shin] = [on(HIP, KNEE, V(1, 0, 0.45)), on(KNEE, V(-0.012, 0.13, 0.137), V(1, 0, 0))];
  // Never seen: under the breastplate, the bands, the pack, the plates on the legs, the boots and the collar.
  const covered = (v: Vector3) => {
    if (v.y < 0.165 || (v.y > 1.15 && Math.abs(v.z) < 0.09)) return true;
    if (v.y > 0.8) return v.y < 1.105 && Math.abs(v.z) < 0.112 && Math.abs(v.x) > 0.05;
    const w = V(v.x, v.y, Math.abs(v.z));
    const [t, a] = thigh(w);
    if (t > 0.27 && t < 0.68 && a < 0.8) return true;
    const [u, b] = shin(w);
    return u > 0.33 && u < 0.8 && b < 1.2;
  };
  const cloth = net(all, V(-0.17, 0.14, -0.42), V(0.32, 1.22, 0.42), 0.0205 / skin(fine), covered);
  const inArm = { R: armBone('R', arms.R), L: armBone('L', arms.L) };
  const bone = (v: Vector3): Bound => {
    const s: Side = v.z > 0 ? 'R' : 'L';
    if (v.y < 0.72) return legBone(s)(v);
    const arm = armFields[s === 'R' ? 0 : 1]!(v.x, v.y, v.z);
    const own = trunkField(v.x, v.y, v.z);
    if (v.y > 0.8 && arm < own + 0.03) {
      const b = inArm[s](v);
      return b[0] === CHEST ? [b[0], b[1], b[2] * smooth(0.016, -0.014, arm - own)] : b;
    }
    // The waist and the lap overlap a little: whichever pulls harder wins.
    const [hips, legs] = [trunkBone(v), legBone(s)(v)];
    return hips[2] > 0.02 ? hips : legs;
  };
  const parts = [
    piece(cloth, CLOTH, bone),
    ...body(fine, all),
    ...armParts('R', arms.R, grips.R, gun, fine),
    ...armParts('L', arms.L, grips.L, melee, fine),
  ];
  // In a room nobody can tell whether the smallest bolts are there.
  return fine < 1 ? parts.filter(({ shape, look }) => look.glow || sizeOf(shape) > 0.021) : parts;
}
const sizeOf = ({ p }: Shape) => {
  const [low, high] = [[9, 9, 9], [-9, -9, -9]];
  p.forEach((x, i) => { low[i % 3] = Math.min(low[i % 3]!, x); high[i % 3] = Math.max(high[i % 3]!, x); });
  return Math.max(...high.map((x, i) => x - low[i]!));
};
