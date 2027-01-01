/**
 * Joints, for animations that need more than the small bends in `pose.ts`: an elbow, a knee, a gun brought to the shoulder.
 * Every point of a model goes along with one or two bones. Where the bones are is worked out here, from where the hands
 * and feet should be, twelve times a second and only while something is being acted out.
 *
 * Off unless something needs it, and then every model and shader is exactly as it was without this file.
 */
import { Box3, BufferAttribute, BufferGeometry, Color, Matrix4, Quaternion, Vector3 } from 'three';
import { BACK, MOTHER, PLACES, STEM } from './joints';

export const rig = { on: false };

/** The most any body needs. */
export const BONES = 17;
const [HIPS, CHEST, SKULL] = [0, 1, 2];
/** The first of three: upper arm, forearm, hand. Thigh, shin, foot. */
const ARM = { R: 3, L: 6 };
const LEG = { R: 9, L: 12 };
/** Whatever a hand holds has a bone of its own, so that it can leave the hand. */
const ITEM = { R: 15, L: 16 };

/** Models face along x, so their right hand is at positive z. */
export type Side = 'R' | 'L';
/** What an arm was drawn through. Written on its parts by `arm`, `sleeve` and `plateArm`. */
export interface Limb { from: Vector3; elbow: Vector3; to: Vector3; hand?: boolean }
interface Arm extends Limb {
  /** How whatever is in the hand was put there: its long side is x. */
  grip: Matrix4 | null;
  /** How far that reaches from the hand, both ways along x, and how high its top edge is there. */
  tip: number;
  tail: number;
  top: number;
  /** The corners of it, along its own sides: of its far half and of its near half, as one end may be much thicker. */
  corners?: Vector3[];
  /** The far end of an arm that ends in something else than a hand, such as a nozzle. */
  far?: Vector3;
  /** A closed hand with nothing in it: where its middle is, and which way a bar through it would run. */
  bar?: { at: Vector3; way: Vector3 };
  /** Which way the knuckles of a hand point that may slide round what it holds, because that is round. */
  knuckles?: Vector3;
  /** An open hand: where its fingers point, and what its palm faces. */
  open?: { way: Vector3; palm: Vector3 };
}
interface Leg { hip: Vector3; knee: Vector3; ankle: Vector3 }
export interface Skeleton {
  /** How much larger the model was made afterwards. */
  by: number;
  hips: Vector3;
  waist: Vector3;
  neck: Vector3;
  arms: Partial<Record<Side, Arm>>;
  legs: Record<Side, Leg>;
  /** Both hands are on the same thing. */
  both: boolean;
  /** Not like a person at all. Then none of the above but `by` counts. */
  beast?: Beast;
}
/** Those who are not like a person: what turns about where. Feet stay on the floor while the body moves over them. */
interface Beast {
  body: Vector3;
  head?: Vector3;
  tail?: Vector3;
  jaw?: Vector3;
  /** Claws, scythes, sleeves: whatever is at the front, right and left. `rider` if they are on the head's part. */
  arms?: { R: Vector3; L: Vector3; rider?: Side[] };
  /** Elbows, for the one whose arms bend. */
  fore?: { R: Vector3; L: Vector3 };
  /** Mother Root's: something is held by the left arm, and two sets of bars open. */
  bars?: true;
  feet: Vector3;
  /** Where it bites, or spits, on its head. */
  mouth: Vector3;
  /** The far ends of its arms. */
  tips: Record<Side, Vector3>;
  /** The far end of its tail. */
  stern?: Vector3;
}
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const smooth = (from: number, to: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const sideOf = (z: number): Side => (z >= 0 ? 'R' : 'L');
const sign = (s: Side) => (s === 'R' ? 1 : -1);

const LIKE_A_PERSON = {
  hips: V(0, 0.7, 0), waist: V(0, 0.77, 0), neck: V(0, 1.19, 0),
  leg: { hip: V(0, 0.68, 0.1), knee: V(0.05, 0.4, 0.12), ankle: V(-0.01, 0.1, 0.135) },
};
const LIKE_A_BRUTE = {
  hips: V(0, 0.6, 0), waist: V(0, 0.72, 0), neck: V(0.12, 1.12, 0),
  leg: { hip: V(0, 0.52, 0.19), knee: V(0.05, 0.3, 0.21), ankle: V(0, 0.09, 0.23) },
  arm: { from: V(0, 1.12, 0.4), elbow: V(0.11, 0.77, 0.53), to: V(0.3, 0.4, 0.49) },
};
const mirrored = (v: Vector3, s: Side) => V(v.x, v.y, v.z * sign(s));

type Bound = [a: number, b: number, much: number];
const [BODY, HEAD, TAIL, JAW, LOW] = [0, 1, 2, 7, 8];
const CLAW = { R: 3, L: 4 };
const FOOT = { R: 5, L: 6 };
/** The first of four that come off. */
const ROTOR = 9;
const FORE = { R: ROTOR, L: ROTOR + 1 };
/** What the parts of the Headliner go along with. */
const ZONES: Record<string, number> = { armR: CLAW.R, foreR: FORE.R, mic: ROTOR + 2, armL: CLAW.L, foreL: FORE.L, disc: TAIL };
/** Where the fuse of a cinder goes in. */
const FUSE = new Vector3(0.02, 0.77, 0.02);
interface Whole { c: Vector3; min: Vector3; max: Vector3; size: Vector3; loose: boolean; limb: Limb | undefined; zone: string | undefined }
interface Kind extends Omit<Beast, 'tips'> { where: (v: Vector3, part: Whole) => Bound }
const alone = (bone: number): Bound => [bone, 0, 0];
const legsOut = (from: number, to: number) => (v: Vector3): Bound => [BODY, FOOT[sideOf(v.z)], smooth(from, to, Math.abs(v.z))];
const bothSides = (x: number, y: number, z: number) => ({ R: V(x, y, z), L: V(x, y, -z) });
const crawls = (y: number): Kind => ({
  body: V(-0.05, y, 0), head: V(0.28, y, 0), tail: V(-0.48, y, 0), feet: V(0, y, 0.17), mouth: V(0.72, y - 0.06, 0), arms: { ...bothSides(0.54, y - 0.04, 0.07), rider: ['R', 'L'] },
  where: (v, { c, max, min }) =>
    Math.max(max.z, -min.z) > 0.3 ? legsOut(0.15, 0.48)(v)
    : c.x > 0.57 && c.y < y ? alone(CLAW[sideOf(c.z)])
    : c.x < -0.45 && c.y > y + 0.02 && max.y > y + 0.09 && y < 0.32 ? [BODY, TAIL, c.y > y + 0.2 ? 1 : smooth(-0.46, -0.6, v.x)]
    : [BODY, HEAD, smooth(0.24, 0.36, v.x)],
});
/** By name, or by name and look. */
const KINDS: Record<string, Kind> = {
  'crawler 0': crawls(0.35),
  'crawler 1': crawls(0.29),
  spitter: {
    body: V(-0.05, 0.4, 0), head: V(0.22, 0.52, 0), jaw: V(0.4, 0.86, 0), feet: V(0, 0.4, 0.13), mouth: V(0.7, 0.89, 0),
    where: (v, { c, loose, max }) => loose ? legsOut(0.13, 0.44)(v) : c.x > 0.5 && max.y < 0.88 && c.y > 0.65 ? alone(JAW) : v.x > 0.14 || c.x > 0.2 ? [BODY, HEAD, smooth(0.48, 0.74, v.y)] : alone(BODY),
  },
  beetle: {
    body: V(-0.1, 0.33, 0), head: V(0.34, 0.28, 0), feet: V(0, 0.3, 0.2), mouth: V(0.66, 0.6, 0),
    where: (v, { c, loose }) => loose ? legsOut(0.2, 0.46)(v) : c.x > 0.36 ? alone(HEAD) : alone(BODY),
  },
  burrower: {
    body: V(-0.1, 0.33, 0), head: V(0.36, 0.28, 0), arms: bothSides(0.14, 0.29, 0.2), feet: V(-0.3, 0.26, 0.2), mouth: V(0.7, 0.27, 0),
    where: (v, { c, loose }) => loose ? (c.x > 0 ? [BODY, CLAW[sideOf(c.z)], smooth(0.18, 0.3, Math.abs(v.z))] : legsOut(0.2, 0.32)(v)) : [BODY, HEAD, smooth(0.32, 0.5, v.x)],
  },
  cinder: {
    body: V(0, 0.4, 0), tail: FUSE, feet: V(0, 0.33, 0.19), mouth: V(0.28, 0.5, 0),
    where: (v, { c, loose }) => (loose ? legsOut(0.19, 0.44)(v) : c.y > 0.86 && c.x < -0.05 ? alone(TAIL) : alone(BODY)),
  },
  crab: {
    body: V(0, 0.35, 0), arms: bothSides(0.13, 0.35, 0.24), feet: V(0, 0.36, 0.2), mouth: V(0.45, 0.4, 0),
    where: (v, { c, loose }) => loose ? legsOut(0.2, 0.55)(v) : c.x > 0.12 && Math.abs(c.z) > 0.2 ? [BODY, CLAW[sideOf(c.z)], smooth(0.22, 0.32, Math.abs(v.z) + Math.max(0, v.x - 0.25))] : alone(BODY),
  },
  wasp: {
    body: V(0.05, 0.9, 0), head: V(0.2, 0.9, 0), tail: V(-0.1, 0.83, 0), feet: V(0, 0, 0), mouth: V(0.4, 0.76, 0),
    where: (v, { c, loose }) => loose ? alone(BODY) : c.x < -0.25 && Math.abs(c.z) < 0.04 ? [BODY, TAIL, smooth(-0.12, -0.24, v.x)] : c.x > 0.22 ? alone(HEAD) : alone(BODY),
  },
  drone: {
    body: V(0, 0.95, 0), head: V(0, 0.86, 0), feet: V(0, 0, 0), mouth: V(0.38, 0.64, 0),
    where: (_, { c, min, max }) => alone(Math.abs(c.x) > 0.25 && Math.abs(c.z) > 0.25 && min.y > 0.93 ? ROTOR + (c.x > 0 ? 1 : 0) + (c.z > 0 ? 2 : 0) : max.y < 0.88 ? HEAD : BODY),
  },
  ghost: {
    body: V(0, 0.9, 0), head: V(0, 1.2, 0), arms: bothSides(-0.01, 1.08, 0.13), feet: V(0, 0, 0), mouth: V(0.12, 1.28, 0),
    where: (v, { c }) => c.x > 0.08 && Math.abs(c.z) > 0.16 && c.y > 0.65 && c.y < 1.15 ? [BODY, CLAW[sideOf(c.z)], smooth(0, 0.1, v.x)] : [BODY, HEAD, Math.abs(v.z) < 0.22 && c.y > 0.95 ? smooth(1.16, 1.25, v.y) : 0],
  },
  snapper: {
    body: V(0, 0.12, 0), head: V(0.02, 1.02, 0), jaw: V(0.02, 1.02, 0), feet: V(0, 0, 0), mouth: V(0.5, 1.03, 0),
    where: (v, { c, max }) => max.y < 0.4 && Math.hypot(c.x, c.z) < 0.7 ? alone(LOW) : c.x > 0.1 && c.y > 0.72 ? alone(c.y < 1.0 ? JAW : HEAD) : c.y > 0.95 ? alone(HEAD) : [LOW, BODY, smooth(0.05, 0.6, v.y)],
  },
  twin: {
    body: V(0, 0.6, 0), arms: bothSides(0, 0.95, 0.45), feet: V(0, 0.4, 0.15), mouth: V(0.45, 1.08, 0),
    where: (v, { c, limb, min }) => limb || (Math.abs(c.z) > 0.42 && c.x > 0.16) ? alone(CLAW[sideOf(c.z)]) : min.y < 0.3 && c.y < 0.45 && Math.abs(c.z) > 0.04 ? [BODY, FOOT[sideOf(c.z)], smooth(0.42, 0.24, v.y)] : alone(BODY),
  },
  queen: {
    body: V(0, 0.92, 0), head: V(0.2, 1.24, 0), tail: V(-0.16, 0.9, 0), arms: bothSides(0.14, 1.12, 0.17), feet: V(0, 0.92, 0.13), mouth: V(0.55, 1.22, 0),
    where: (v, { c, loose }) =>
      loose ? alone(BODY)
      : c.x < -0.35 && Math.abs(c.z) < 0.45 && c.y < 1.15 && !(Math.abs(c.z) > 0.2 && c.y > 0.6 && c.x > -0.4) ? [BODY, TAIL, smooth(-0.14, -0.3, v.x)]
      : c.x > 0.12 && Math.abs(c.z) > 0.22 && c.y > 1.0 && c.y < 1.45 ? [BODY, CLAW[sideOf(c.z)], smooth(0.17, 0.3, Math.abs(v.z))]
      : Math.abs(c.z) > 0.2 && c.y < 1.0 ? [BODY, FOOT[sideOf(c.z)], smooth(0.92, 0.2, v.y)]
      : [BODY, HEAD, v.x > 0.05 ? smooth(1.2, 1.32, v.y) : 0],
  },
  headliner: {
    body: PLACES.hips, tail: PLACES.disc, arms: { R: PLACES.R.shoulder, L: PLACES.L.shoulder }, fore: { R: PLACES.R.elbow, L: PLACES.L.elbow }, feet: V(BACK, 1.02, 0.25), mouth: V(0.4 + BACK, 1.6, 0),
    where: (v, { zone, c }) => zone === 'leg' ? [BODY, FOOT[sideOf(c.z)], smooth(1.0, 0.42, v.y)] : alone(ZONES[zone ?? ''] ?? BODY),
  },
  root: {
    body: V(0, 0.1, 0), head: MOTHER.neck, jaw: MOTHER.bloom.clone().add(V(0.2, -0.26, 0)), tail: MOTHER.heart, arms: { R: MOTHER.armR, L: MOTHER.armL }, bars: true, feet: V(0, 0, 0), mouth: MOTHER.bloom.clone().add(V(0.4, -0.3, 0)),
    where: (v, { zone }) => zone === 'neck' ? [BODY, HEAD, smooth(MOTHER.neck.y, MOTHER.neck.y + 0.8, v.y)] : zone === 'armR' || zone === 'armL' ? [BODY, CLAW[zone === 'armR' ? 'R' : 'L'], smooth(0.2, 0.75, Math.abs(v.z))]
      : alone(({ low: LOW, bloom: HEAD, jaw: JAW, heart: TAIL, barR: ROTOR, barL: ROTOR + 1, guest: ROTOR + 2 } as Record<string, number>)[zone ?? ''] ?? BODY),
  },
  vine: {
    body: V(0, 0, 0), head: STEM.cut, feet: V(0, 0, 0), mouth: V(0.5, 1.2, 0),
    where: (v, { zone }) => zone === 'stump' ? [LOW, BODY, smooth(-0.1, 0.25, v.y)] : alone(zone === 'low' ? LOW : HEAD),
  },
  speaker: {
    body: V(0, 0.02, 0), head: V(0.36, 1.02, 0), feet: V(0, 0, 0), mouth: V(0.4, 1.3, 0),
    where: (_, { zone }) => alone(zone === 'top' ? HEAD : BODY),
  },
  commander: {
    body: V(0, 0.92, 0), head: V(0, 1.235, 0), arms: { R: V(-0.01, 1.66, 0.12), L: V(0.05, 0.92, -0.33), rider: ['R'] }, feet: V(0, 0.86, 0.19), mouth: V(0.12, 1.8, 0),
    where: (v, { c, limb, max, size }) =>
      (limb && c.z > 0.08) || (c.x > 0.13 && c.z > 0.16 && c.y > 1.5) ? alone(CLAW.R)
      : c.z < -0.27 && c.x > 0.05 && c.y > 0.8 && c.y < 1.1 ? alone(CLAW.L)
      : c.y > 1.21 ? alone(HEAD)
      : max.y < 0.9 && Math.abs(c.z) > 0.08 && size.z < 0.4 ? [BODY, FOOT[sideOf(c.z)], smooth(0.88, 0.45, v.y)]
      : alone(BODY),
  },
};
function bindBeast(parts: [BufferGeometry, unknown][], kind: Kind, by: number): void {
  const { where, ...own } = kind;
  const beast: Beast = { ...own, tips: { R: own.mouth.clone(), L: own.mouth.clone() } };
  const far = { R: 0, L: 0 };
  const v = V(0, 0, 0);
  for (const [g, stuff] of parts) {
    const p = g.getAttribute('position') as BufferAttribute;
    const { min, max } = box.setFromBufferAttribute(p).clone();
    const c = min.clone().add(max).multiplyScalar(0.5);
    const part: Whole = { c, min, max, size: max.clone().sub(min), loose: ((stuff as number[])[4] ?? 0) < 0, limb: g.userData.limb as Limb | undefined, zone: g.userData.zone as string | undefined };
    const to = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const b = where(v.fromBufferAttribute(p, i), part);
      to.set(b, i * 3);
      if (own.tail && b[1] === TAIL && b[2] > 0.9 && !(v.distanceTo(own.tail) < (beast.stern?.distanceTo(own.tail) ?? 0))) beast.stern = v.clone();
      for (const s of ['R', 'L'] as const) {
        if (!own.arms || (b[0] !== CLAW[s] && !(b[1] === CLAW[s] && b[2] > 0.9))) continue;
        const d = v.distanceTo(own.arms[s]);
        if (d > far[s]) [far[s], beast.tips[s]] = [d, v.clone()];
      }
    }
    g.setAttribute('bone', new BufferAttribute(to, 3));
  }
  cling(parts);
  const like = LIKE_A_PERSON;
  if (parts[0]) parts[0][0].userData.skeleton = { by, hips: like.hips, waist: like.waist, neck: like.neck, arms: {}, legs: { R: like.leg, L: like.leg }, both: false, beast } satisfies Skeleton;
}
const box = new Box3();

/** Says for each point of a model which bones it goes along with. Called before the parts are joined and scaled, so it keeps copies of what it is told. */
export function bind(parts: [BufferGeometry, unknown][], build: string, by: number, kind = ''): void {
  const beast = KINDS[kind] ?? KINDS[kind.split(' ')[0]!];
  if (beast) return bindBeast(parts, beast, by);
  const heavy = build === 'brute';
  if (!heavy && !['person', 'big', 'huge', 'stone'].includes(build)) return;
  const like = heavy ? LIKE_A_BRUTE : LIKE_A_PERSON;
  const arms: Skeleton['arms'] = {};
  for (const [g] of parts) {
    const limb = g.userData.limb as Limb | undefined;
    if (limb) arms[sideOf(limb.from.z)] ??= { from: limb.from.clone(), elbow: limb.elbow.clone(), to: limb.to.clone(), grip: null, tip: 0, tail: 0, top: 0 };
  }
  if (heavy) for (const s of ['R', 'L'] as const) arms[s] = { from: mirrored(LIKE_A_BRUTE.arm.from, s), elbow: mirrored(LIKE_A_BRUTE.arm.elbow, s), to: mirrored(LIKE_A_BRUTE.arm.to, s), grip: null, tip: 0, tail: 0, top: 0 };

  const own = parts.map(([g]) => {
    const p = g.getAttribute('position') as BufferAttribute;
    const c = box.setFromBufferAttribute(p).getCenter(V(0, 0, 0));
    const { min, max } = box.clone();
    const size = max.clone().sub(min);
    const about = g.userData.about as Vector3 | undefined;
    /** The hand that holds it, if one does. */
    let holds: Side | null = null;
    if (about) {
      // A big thing has its middle further from the hand.
      let nearest = heavy ? 0.4 : g.userData.grip ? 0.32 : 0.17;
      for (const s of ['R', 'L'] as const) {
        const far = arms[s]?.to.distanceTo(about) ?? Infinity;
        if (far < nearest) [holds, nearest] = [s, far];
      }
    }
    const how = g.userData.grip as Matrix4 | undefined;
    if (holds && how) {
      const arm = arms[holds]!;
      arm.grip ??= how.clone();
      const back = how.clone().invert();
      const v = V(0, 0, 0);
      const points = Array.from({ length: p.count }, (_, i) => V(0, 0, 0).fromBufferAttribute(p, i).applyMatrix4(back));
      const mid = points.reduce((sum, o) => sum + o.x, 0) / Math.max(1, points.length);
      for (const half of [points.filter((o) => o.x >= mid), points.filter((o) => o.x < mid)]) {
        if (!half.length) continue;
        const { min, max } = new Box3().setFromPoints(half);
        for (let k = 0; k < 8; k++) (arm.corners ??= []).push(V(k & 1 ? max.x : min.x, k & 2 ? max.y : min.y, k & 4 ? max.z : min.z));
      }
      for (let i = 0; i < p.count; i++) {
        v.copy(points[i]!);
        if (v.x > arm.tip) arm.top = v.y;
        arm.tip = Math.max(arm.tip, v.x);
        arm.tail = Math.min(arm.tail, v.x);
      }
    }
    return { g, p, c, min, max, size, about, holds, item: !!holds && !!how };
  });
  for (const { g, p } of own) {
    const limb = g.userData.limb as Limb | undefined;
    const arm = limb?.hand && arms[sideOf(limb.from.z)];
    if (arm && !arm.grip) for (let i = 0; i < p.count; i++) {
      const v = V(0, 0, 0).fromBufferAttribute(p, i);
      if (!arm.far || v.distanceTo(arm.elbow) > arm.far.distanceTo(arm.elbow)) arm.far = v;
    }
    const open = g.userData.open as { at: Vector3; way: Vector3; palm: Vector3 } | undefined;
    if (open) for (const s of ['R', 'L'] as const) if (arms[s] && !arms[s]!.grip && arms[s]!.to.distanceTo(open.at) < 0.2) arms[s]!.open = { way: open.way.clone(), palm: open.palm.clone() };
    const bar = g.userData.bar as { at: Vector3; way: Vector3 } | undefined;
    if (bar) for (const s of ['R', 'L'] as const) if (arms[s] && !arms[s]!.grip && arms[s]!.to.distanceTo(bar.at) < 0.2) arms[s]!.bar = { at: bar.at.clone(), way: bar.way.clone() };
  }

  const skeleton: Skeleton = {
    by,
    hips: like.hips, waist: like.waist, neck: like.neck, arms,
    legs: { R: like.leg, L: { hip: mirrored(like.leg.hip, 'L'), knee: mirrored(like.leg.knee, 'L'), ankle: mirrored(like.leg.ankle, 'L') } },
    both: false,
  };
  // A second hand near the line of what the first one holds is on it too.
  for (const [a, b] of [['R', 'L'], ['L', 'R']] as const) {
    const [one, other] = [arms[a], arms[b]];
    if (!one?.grip || !other || other.grip) continue;
    const v = other.to.clone().applyMatrix4(one.grip.clone().invert());
    if (Math.hypot(v.y, v.z) < 0.13 && v.x < one.tip) skeleton.both = true;
    // Or it is drawn as taking hold of that very thing.
    const grip = V(0, 0, 0).setFromMatrixPosition(one.grip);
    if (own.some((o) => !o.item && o.about && o.about.distanceTo(grip) < 0.01 && o.min.clone().add(o.max).multiplyScalar(0.5).distanceTo(other.to) < 0.16)) skeleton.both = true;
  }

  const [hipY, kneeY, ankleY] = [like.leg.hip.y, like.leg.knee.y, like.leg.ankle.y];
  const wide = heavy ? 0.08 : 0.04;
  /** An arm bends at the elbow, along the line halfway between both parts of it. */
  const alongArm = (limb: Limb, s: Side) => {
    const way = limb.to.clone().sub(limb.elbow).normalize().add(limb.elbow.clone().sub(limb.from).normalize()).normalize();
    return (v: Vector3): Bound => [ARM[s], ARM[s] + 1, smooth(-wide, wide, (v.x - limb.elbow.x) * way.x + (v.y - limb.elbow.y) * way.y + (v.z - limb.elbow.z) * way.z)];
  };
  /** Whatever small thing sits round a wrist, such as a cuff or a watch, goes along with the forearm. */
  const cuffOf = (c: Vector3, size: Vector3): Side | null =>
    size.length() > 0.3 ? null : (['R', 'L'] as const).find((s) => arms[s] && arms[s]!.to.distanceTo(c) < 0.09) ?? null;
  const alongLeg = (s: Side) => (v: Vector3): Bound =>
    v.y > (hipY + kneeY) / 2 ? [HIPS, LEG[s], smooth(hipY + 0.05, hipY - 0.06, v.y)]
    : v.y > (kneeY + ankleY) / 2 ? [LEG[s], LEG[s] + 1, smooth(kneeY + 0.04, kneeY - 0.04, v.y)]
    : [LEG[s] + 1, LEG[s] + 2, smooth(ankleY + 0.035, ankleY - 0.025, v.y)];

  for (const { g, p, c, min, max, size, about, holds, item } of own) {
    const limb = g.userData.limb as Limb | undefined;
    const head = about ? about.distanceTo(heavy ? V(0.3, 1.22, 0) : V(0.03, 1.335, 0)) < 0.12 : heavy ? c.y > 1.05 && c.x > 0.15 && Math.abs(c.z) < 0.3 : c.y > 1.2 && Math.hypot(c.x, c.z) < 0.26;
    let where: (v: Vector3) => Bound;
    const hose = g.userData.hose as { from: Vector3; to: Vector3 } | undefined;
    if (hose) where = (v) => { const [a, b] = [v.distanceTo(hose.from), v.distanceTo(hose.to)]; return [CHEST, ARM[sideOf(hose.to.z)] + 1, smooth(0.05, 0.9, a / (a + b))]; };
    else if (holds) where = () => [item ? ITEM[holds] : ARM[holds] + 2, 0, 0];
    else if (limb) where = limb.hand ? () => [ARM[sideOf(limb.from.z)] + 2, 0, 0] : alongArm(limb, sideOf(limb.from.z));
    else if (head) where = () => [SKULL, 0, 0];
    else if (heavy && Math.abs(c.z) > 0.36 && (c.y > 0.25 || Math.abs(c.z) > 0.45)) {
      const s = sideOf(c.z);
      where = alongArm(arms[s]!, s);
    } else if (!heavy && cuffOf(c, size)) {
      const s = cuffOf(c, size)!;
      where = () => [ARM[s] + 1, 0, 0];
    } else if (about) where = () => [about.y > like.waist.y ? CHEST : HIPS, 0, 0];
    else if (c.y < like.waist.y && min.y < hipY - 0.02 && Math.abs(c.z) > 0.05 && size.z < (heavy ? 0.45 : min.y < 0.2 ? 0.36 : 0.24) && min.z * max.z > -0.004) {
      const leg = alongLeg(sideOf(c.z));
      // Whatever is stiff, such as a knee plate, does not bend in the middle.
      const stiff = size.y < 0.16 ? leg(c) : null;
      const one: Bound | null = stiff && [stiff[2] > 0.5 ? stiff[1] : stiff[0], 0, 0];
      where = one ? () => one : leg;
    } else if (min.y < hipY - 0.02 && c.y < like.waist.y + 0.05) {
      // Cloth across both legs is pulled along by the nearest one.
      where = (v) => (v.y > like.waist.y - 0.02 ? [HIPS, CHEST, smooth(-0.04, 0.05, v.y - like.waist.y)] : [HIPS, LEG[sideOf(v.z)], 0.75 * smooth(0.01, 0.12, Math.abs(v.z)) * smooth(hipY + 0.02, hipY - 0.2, v.y)]);
    } else if (size.y < 0.13) {
      const bone = c.y > like.waist.y ? CHEST : HIPS;
      where = () => [bone, 0, 0];
    } else where = (v) => (v.y > like.neck.y - 0.03 && Math.hypot(v.x, v.z) < 0.12 && !heavy ? [CHEST, SKULL, smooth(-0.03, 0.05, v.y - like.neck.y)] : [HIPS, CHEST, smooth(-0.05, 0.05, v.y - like.waist.y)]);
    const to = new Float32Array(p.count * 3);
    const v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) to.set(where(v.fromBufferAttribute(p, i)), i * 3);
    g.setAttribute('bone', new BufferAttribute(to, 3));
  }
  cling(parts);
  const first = parts[0];
  if (first) first[0].userData.skeleton = skeleton;
}
/** A small piece, such as a rivet or a cuff, that touches nothing it would move along with, goes along with what it does touch. */
function cling(parts: [BufferGeometry, unknown][]): void {
  const all = parts.map(([g]) => {
    const bone = g.getAttribute('bone') as BufferAttribute;
    const at = box.setFromBufferAttribute(g.getAttribute('position') as BufferAttribute).clone();
    return { p: g.getAttribute('position').array, count: bone.count, bone: bone.array, at, long: at.getSize(V(0, 0, 0)).length(), stays: !!(g.userData.zone || g.userData.limb || g.userData.hose || g.userData.grip) };
  });
  const near = box.clone();
  const mine = new Uint8Array(64);
  for (const one of all) {
    if (one.stays || one.long > 0.55) continue;
    mine.fill(0);
    // Which bones move a point: the first, the second, or both.
    for (let i = 0; i < one.count * 3; i += 3) {
      const much = one.bone[i + 2]!;
      if (much <= 0.99) mine[one.bone[i]!] = 1;
      if (much >= 0.01) mine[one.bone[i + 1]!] = 1;
    }
    const step = Math.max(1, Math.floor(one.count / 24)) * 3;
    let [own, other, to] = [0.12, 0.05, null as [number, number, number] | null];
    near.copy(one.at).expandByScalar(0.12);
    const { min, max } = near;
    for (const d of all) {
      if (d === one || !near.intersectsBox(d.at)) continue;
      const { p, bone } = d;
      for (let j = 0; j < d.count * 3; j += 3) {
        const [x, y, z] = [p[j]!, p[j + 1]!, p[j + 2]!];
        if (x < min.x || x > max.x || y < min.y || y > max.y || z < min.z || z > max.z) continue;
        const much = bone[j + 2]!;
        const shared = (much <= 0.99 && mine[bone[j]!] === 1) || (much >= 0.01 && mine[bone[j + 1]!] === 1);
        let least = Infinity;
        for (let i = 0; i < one.count * 3; i += step) {
          const [a, b, c] = [x - one.p[i]!, y - one.p[i + 1]!, z - one.p[i + 2]!];
          least = Math.min(least, a * a + b * b + c * c);
        }
        const f = Math.sqrt(least);
        if (shared) own = Math.min(own, f);
        else if (f < other) [other, to] = [f, [bone[j]!, bone[j + 1]!, much]];
      }
    }
    if (to && own > 0.045 && own > other * 1.6) for (let i = 0; i < one.count * 3; i += 3) [one.bone[i], one.bone[i + 1], one.bone[i + 2]] = to;
  }
}

/** Goes into a vertex shader, before the bends. */
/** The size of a beetle that has rolled up. */
export const CURLED = 0.31;
/** Shell all round a ball, and the legs in it. Runs before the bones do. */
export const CURL_CODE = `
uniform float curl;
vec3 curled(vec3 p) {
  if (curl <= 0.) return p;
  vec3 d = (p - vec3(0., .33, 0.)) / vec3(1.25, 1., 1.);
  float far = max(length(d), .001);
  bool leg = int(bone.x + .5) == ${FOOT.R} || int(bone.x + .5) == ${FOOT.L};
  float r = leg ? min(far, .12) : ${CURLED} * (.9 + .1 * smoothstep(.1, .45, far));
  return mix(p, vec3(0., ${CURLED}, 0.) + d / far * r, curl);
}
vec3 curledNormal(vec3 n) { return curl <= 0. ? n : mix(n, normalize(position - vec3(0., .33, 0.)), curl * .75); }
`;
export const RIG_CODE = `
uniform vec4 bones[${BONES * 3}];
uniform float rigged;
attribute vec3 bone;
vec3 rigTurn(vec3 v, float w) {
  if (rigged < .5) return v;
  vec4 p = vec4(v, w);
  int a = int(bone.x + .5) * 3, b = int(bone.y + .5) * 3;
  vec3 one = vec3(dot(bones[a], p), dot(bones[a + 1], p), dot(bones[a + 2], p));
  if (bone.z <= 0.) return one;
  return mix(one, vec3(dot(bones[b], p), dot(bones[b + 1], p), dot(bones[b + 2], p)), bone.z);
}
`;

// How a body stands: plain numbers, so that one stance can be turned into another bit by bit.

export type P3 = [x: number, y: number, z: number];
/**
 * Where a hand is and how it holds what it holds. `way` is where the long side points, and `edge` where its top edge does:
 * the sights of a gun, or the way a blade cuts. Goes along with the chest, unless it is `free`.
 */
export interface Hand { p?: P3; way?: P3; edge?: P3; free?: boolean }
export interface Stance {
  /** Moves the hips: forwards, up, and to the right. */
  hip?: P3;
  /** Turns the hips to the right, tips them forwards, and rolls them to the right. */
  turn?: number;
  tip?: number;
  roll?: number;
  /** The same for the chest, on top of that. */
  twist?: number;
  lean?: number;
  side?: number;
  /** The head: down, to the right, and tilted. It keeps looking ahead by itself. */
  nod?: number;
  look?: number;
  tilt?: number;
  /** Moves a foot: forwards, up, to the right, and how far the toes point down. From where it stood, wherever the body has gone. */
  footR?: [x: number, y: number, z: number, toes?: number];
  footL?: [x: number, y: number, z: number, toes?: number];
  R?: Hand | null;
  L?: Hand | null;
  /** The left hand stays on what the right one holds. */
  both?: number;
  /** Where on it, along its own sides, for those who do not hold it like that at first. */
  on?: P3;
  /** How far the right and the left hand, if they are open, are turned the way `way` and `edge` say: the fingers, and what the palm faces. */
  palms?: [R: number, L: number];
  /** What the right and the left hand held is 0: there, 1: gone, 2: left where it was on the chest. Changes all at once. */
  empty?: [R: number, L: number];
  /** Which way the elbow points, if not as usual. */
  elbowR?: P3;
  elbowL?: P3;
  /** Everything together: how far it has gone forwards from where it stood, up, and to the right. */
  go?: number;
  up?: number;
  aside?: number;
  /** Topples forwards, rolls to the right, and spins, all about the feet. */
  fall?: [forwards: number, roll?: number, spin?: number];
  /** Squashed is less than 1. */
  tall?: number;
  /** How long it has been falling to pieces, in seconds: for empty armour. */
  apart?: number;
  /** For those who are not like a person, instead of everything up to the elbows. */
  b?: Pose4;
}
/** Angles are positive for: down at the front, to its right, and rolled to its right. */
export interface Pose4 {
  at?: P3;
  tip?: number;
  turn?: number;
  roll?: number;
  head?: P3;
  headTip?: number;
  headTurn?: number;
  /** How far the mouth is open. */
  jaw?: number;
  tail?: [tip: number, turn: number];
  /** Moves an arm, and turns it inwards and up. */
  R?: P3;
  L?: P3;
  armR?: [inwards: number, up: number];
  armL?: [inwards: number, up: number];
  /** Raises the whole arm sideways. */
  outR?: number;
  outL?: number;
  /** Bends an elbow: inwards, up, and sideways. */
  foreR?: P3;
  foreL?: P3;
  /** How far Mother Root's bars are flung open, from 0 to 1. */
  open?: number;
  /** 1 is with nothing in its hand any more, and no record on its deck if `fuse` is 1 as well. */
  bare?: number;
  footR?: P3;
  footL?: P3;
  /** Legs up and out, or curled in below. */
  splay?: number;
  /** How much of its fuse has burnt away: 1 is all of it. */
  fuse?: number;
  /** How long its rotors have been off, in seconds. */
  apart?: number;
  /** 1 is rolled up into a ball, with everything inside. The middle of it is `CURLED` above the floor. */
  curl?: number;
}
const N = 60;
/** The same for those who are not like a person. The two are told apart by how long they are. */
const M = 52;
const BT = { at: 0, tip: 3, turn: 4, roll: 5, head: 6, headTip: 9, headTurn: 10, jaw: 11, tail: 12, R: 14, L: 17, armR: 20, armL: 22, footR: 24, footL: 27, splay: 30, go: 31, up: 32, aside: 33, fall: 34, tall: 37, fuse: 38, apart: 39, curl: 40, foreR: 41, foreL: 44, outR: 47, outL: 48, bare: 49, open: 50 } as const;
export const AT = { hip: 0, turn: 3, tip: 4, roll: 5, twist: 6, lean: 7, side: 8, nod: 9, look: 10, tilt: 11, footR: 12, footL: 16, go: 20, up: 21, aside: 22, fall: 23, both: 26, tall: 27, R: 28, L: 35, elbowR: 42, elbowL: 46, apart: 50, empty: 51, on: 53, palms: 56 } as const;
export type Numbers = Float64Array;

const UP = V(0, 1, 0);
const m1 = new Matrix4();
const m2 = new Matrix4();
const m3 = new Matrix4();
const q1 = new Quaternion();
const q2 = new Quaternion();
const spare = Array.from({ length: 14 }, () => V(0, 0, 0));
/** Turned about y, then tipped forwards, then rolled, all about a point. */
function joint(out: Matrix4, about: Vector3, turn: number, tip: number, roll: number, dx = 0, dy = 0, dz = 0): Matrix4 {
  q1.setFromAxisAngle(UP, -turn);
  q1.multiply(q2.setFromAxisAngle(spare[0]!.set(0, 0, 1), -tip));
  q1.multiply(q2.setFromAxisAngle(spare[0]!.set(1, 0, 0), roll));
  out.makeRotationFromQuaternion(q1);
  const v = spare[0]!.copy(about).applyMatrix4(out);
  return out.setPosition(about.x - v.x + dx, about.y - v.y + dy, about.z - v.z + dz);
}

export function restOf(sk: Skeleton): Numbers {
  if (sk.beast) {
    const n = new Float64Array(M);
    n[BT.tall] = 1;
    return n;
  }
  const n = new Float64Array(N);
  n[AT.both] = sk.both ? 1 : 0;
  n[AT.tall] = 1;
  for (const s of ['R', 'L'] as const) {
    const arm = sk.arms[s];
    if (!arm) continue;
    if (arm.grip) {
      q1.setFromRotationMatrix(arm.grip);
      spare[0]!.setFromMatrixPosition(arm.grip).toArray(n, AT[s]);
    } else {
      q1.identity();
      arm.to.toArray(n, AT[s]);
    }
    q1.toArray(n, AT[s] + 3);
  }
  return n;
}

const pelvis = new Matrix4();
const chest = new Matrix4();
const skull = new Matrix4();
function trunk(sk: Skeleton, n: Numbers): void {
  joint(pelvis, sk.hips, n[AT.turn]!, n[AT.tip]!, n[AT.roll]!, n[AT.hip], n[AT.hip + 1], n[AT.hip + 2]);
  chest.multiplyMatrices(pelvis, joint(m1, sk.waist, n[AT.twist]!, n[AT.lean]!, n[AT.side]!));
}

/** Everything a stance says is written over `from`. What it leaves out stays as it was, and hands stay where they were on the chest. */
export function stand(sk: Skeleton, from: Numbers, s: Stance): Numbers {
  const n = new Float64Array(from);
  if (sk.beast) {
    for (const [key, v] of Object.entries({ ...s.b, go: s.go, up: s.up, aside: s.aside, fall: s.fall, tall: s.tall })) {
      const i = BT[key as keyof typeof BT];
      if (typeof v === 'number') n[i] = v;
      else v?.forEach((x, k) => (n[i + k] = x ?? 0));
    }
    return n;
  }
  trunk(sk, from);
  const before = chest.clone().invert();
  const put = (i: number, v: number | readonly (number | undefined)[] | undefined) => {
    if (typeof v === 'number') n[i] = v;
    else v?.forEach((x, k) => (n[i + k] = x ?? 0));
  };
  for (const key of ['hip', 'turn', 'tip', 'roll', 'twist', 'lean', 'side', 'nod', 'look', 'tilt', 'footR', 'footL', 'go', 'up', 'aside', 'fall', 'both', 'tall', 'apart', 'empty', 'on', 'palms'] as const) put(AT[key], s[key]);
  trunk(sk, n);
  const rest = restOf(sk);
  for (const side of ['R', 'L'] as const) {
    const hand = s[side];
    const i = AT[side];
    // As a place and a turn, on the chest.
    const place = V(0, 0, 0);
    const turn = new Quaternion();
    if (hand === null) {
      place.fromArray(rest, i);
      turn.fromArray(rest, i + 3);
    } else {
      place.fromArray(from, i).applyMatrix4(before);
      turn.fromArray(from, i + 3).premultiply(q1.setFromRotationMatrix(before));
    }
    const { p, way, edge, free } = hand ?? {};
    if (p) place.set(...p);
    if (way || edge) {
      const x = way ? V(...way).normalize() : V(1, 0, 0).applyQuaternion(turn);
      const y = edge ? V(...edge) : V(0, 1, 0);
      y.addScaledVector(x, -y.dot(x));
      if (y.lengthSq() < 1e-4) y.set(-x.y, x.x, 0);
      y.normalize();
      turn.setFromRotationMatrix(m1.makeBasis(x, y, x.clone().cross(y)));
    }
    if (free) {
      // Only what was said is measured from the floor.
      if (!p) place.applyMatrix4(chest);
      if (!way && !edge) turn.premultiply(q1.setFromRotationMatrix(chest));
    } else {
      place.applyMatrix4(chest);
      turn.premultiply(q1.setFromRotationMatrix(chest));
    }
    place.toArray(n, i);
    turn.toArray(n, i + 3);
    const elbow = side === 'R' ? s.elbowR : s.elbowL;
    if (elbow) put(AT[side === 'R' ? 'elbowR' : 'elbowL'], [...elbow, 1]);
    if (hand === null) n[AT[side === 'R' ? 'elbowR' : 'elbowL'] + 3] = 0;
  }
  return n;
}

export function between(a: Numbers, b: Numbers, k: number, out: Numbers): Numbers {
  for (let i = 0; i < a.length; i++) out[i] = a[i]! + (b[i]! - a[i]!) * k;
  if (a.length === M) return out;
  for (const s of ['R', 'L'] as const) {
    const i = AT[s] + 3;
    q1.fromArray(a, i).slerp(q2.fromArray(b, i), k).toArray(out, i);
  }
  for (const i of [AT.empty, AT.empty + 1]) out[i] = (k < 1 ? a : b)[i]!;
  return out;
}

/** The same with a `k` for each arm. Everything else goes with whichever of them is further. */
export function blend(a: Numbers, b: Numbers, kR: number, kL: number): Numbers {
  const out = between(a, b, Math.max(kR, kL), new Float64Array(a));
  const arms = [between(a, b, kR, new Float64Array(a)), between(a, b, kL, new Float64Array(a))];
  for (const [n, s] of (['R', 'L'] as const).entries()) for (const [i, wide] of [[AT[s], 7], [AT[s === 'R' ? 'elbowR' : 'elbowL'], 4]] as const) out.set(arms[n]!.subarray(i, i + wide), i);
  return out;
}
/** The same, with one arm the way it is in `from`. */
export function still(n: Numbers, from: Numbers, s: Side): Numbers {
  const out = new Float64Array(n);
  for (const [i, wide] of [[AT[s], 7], [AT[s === 'R' ? 'elbowR' : 'elbowL'], 4]] as const) out.set(from.subarray(i, i + wide), i);
  return out;
}
/** Leads a hand, `k` of the way, to where `to` has what it holds, with its elbow towards `elbow`. Both as seen from the body, not from the chest. */
export function lead(n: Numbers, s: Side, to: Matrix4, elbow: Vector3, k: number): void {
  const [i, e] = [AT[s], AT[s === 'R' ? 'elbowR' : 'elbowL']];
  for (const [c, v] of [to.elements[12]!, to.elements[13]!, to.elements[14]!].entries()) n[i + c]! += (v - n[i + c]!) * k;
  q1.fromArray(n, i + 3).slerp(q2.setFromRotationMatrix(to), k).toArray(n, i + 3);
  const was = spare[0]!.fromArray(n, e);
  if (was.lengthSq() > 1e-6) was.normalize();
  was.lerp(elbow, k).toArray(n, e);
  n[e + 3] = Math.max(n[e + 3]!, k);
}
/** Moves a hand that far from where it is. */
export function nudge(n: Numbers, s: Side, by: P3): void {
  for (const [c, v] of by.entries()) n[AT[s] + c]! += v;
}
/** Adds this to how the trunk and the head are, and takes the hands along. */
export function sway(sk: Skeleton, n: Numbers, by: Partial<Record<'twist' | 'lean' | 'side' | 'nod' | 'look' | 'tilt' | 'low', number>>): Numbers {
  const s: Stance = { hip: [n[AT.hip]!, n[AT.hip + 1]! - (by.low ?? 0), n[AT.hip + 2]!] };
  for (const key of ['twist', 'lean', 'side', 'nod', 'look', 'tilt'] as const) s[key] = n[AT[key]]! + (by[key] ?? 0);
  return stand(sk, n, s);
}

const basis = new Matrix4();
/** The turn that takes one pair of directions to another. */
function frame(out: Matrix4, along: Vector3, normal: Vector3): Matrix4 {
  const x = spare[1]!.copy(along).normalize();
  const z = spare[2]!.copy(normal).addScaledVector(x, -normal.dot(x));
  if (z.lengthSq() < 1e-10) z.set(0, 0, 1).addScaledVector(x, -x.z);
  z.normalize();
  return out.makeBasis(x, spare[3]!.crossVectors(z, x), z);
}
/** Moves a bone from where it was drawn, `a0` to `b0`, to between `a` and `b`. */
function carry(out: Matrix4, a0: Vector3, b0: Vector3, n0: Vector3, a: Vector3, b: Vector3, n: Vector3): void {
  frame(basis, spare[4]!.subVectors(b0, a0), n0).transpose();
  frame(out, spare[4]!.subVectors(b, a), n).multiply(basis);
  const v = spare[4]!.copy(a0).applyMatrix4(out);
  out.setPosition(a.x - v.x, a.y - v.y, a.z - v.z);
}
/** Bends a limb of two bones so that its end is at `end`, or as near as it can. The joint goes towards `pole`. Returns how far short it fell. */
function reach(upper: Matrix4, lower: Matrix4, a0: Vector3, b0: Vector3, c0: Vector3, a: Vector3, end: Vector3, pole: Vector3): number {
  const [l1, l2] = [a0.distanceTo(b0), b0.distanceTo(c0)];
  const way = spare[5]!.subVectors(end, a);
  const far = way.length() || 1e-6;
  const most = (l1 + l2) * 0.999;
  const d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(far, most));
  way.divideScalar(far);
  const out = spare[6]!.copy(pole).addScaledVector(way, -pole.dot(way));
  if (out.lengthSq() < 1e-8) out.set(-way.y, way.x, 0.01);
  out.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const b = spare[7]!.copy(a).addScaledVector(way, x).addScaledVector(out, y);
  const c = spare[8]!.copy(a).addScaledVector(way, d);
  const n = spare[12]!.crossVectors(way, out);
  const n0 = spare[9]!.set(0, 0, 1);
  const bend0 = spare[13]!.copy(b0).sub(a0);
  const straight = spare[10]!.subVectors(c0, a0).normalize();
  bend0.addScaledVector(straight, -bend0.dot(straight));
  if (bend0.lengthSq() > 1e-8) n0.crossVectors(straight, bend0);
  carry(upper, a0, b0, n0, a, b, n);
  carry(lower, b0, c0, n0, b, c, n);
  return Math.max(0, far - most);
}

const DEG = Math.PI / 180;
/** Where the joint of a limb ends up: see `reach`. */
function jointAt(a: Vector3, end: Vector3, l1: number, l2: number, pole: Vector3): Vector3 {
  const way = V(0, 0, 0).subVectors(end, a);
  const far = way.length() || 1e-6;
  const d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(far, (l1 + l2) * 0.999));
  way.divideScalar(far);
  const out = V(0, 0, 0).copy(pole).addScaledVector(way, -pole.dot(way));
  if (out.lengthSq() < 1e-8) out.set(-way.y, way.x, 0.01);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  return way.multiplyScalar(x).addScaledVector(out.normalize(), Math.sqrt(Math.max(0, l1 * l1 - x * x))).add(a);
}
/** The way a forearm comes into this hand when its wrist is straight, on the hand. */
/** Turns one hand towards another, `k` of the way, without moving that point of it. */
function mix(hand: Matrix4, to: Matrix4, k: number, point: Vector3): void {
  const at = V(0, 0, 0).copy(point).applyMatrix4(hand).lerp(V(0, 0, 0).copy(point).applyMatrix4(to), k);
  hand.makeRotationFromQuaternion(new Quaternion().setFromRotationMatrix(hand).slerp(new Quaternion().setFromRotationMatrix(to), k));
  const v = V(0, 0, 0).copy(point).applyMatrix4(hand);
  hand.setPosition(at.x - v.x, at.y - v.y, at.z - v.z);
}
const straightOf = (arm: Arm) => (arm.knuckles ? V(0, 0, 0).copy(arm.knuckles) : V(0, 0, 0).subVectors(arm.to, arm.elbow).normalize());
/** Whether a hand can turn about what it holds: a handle, but not a gun, whose top is above the hand. */
const isRound = (arm: Arm) => !!arm.grip && arm.top < 0.03;
/**
 * Makes an arm go where a real one would for a hand that is held like this. First the elbow moves, then the hand slides
 * round the handle, and only what is left over is for the wrist. Changes `hand`, `end` and `pole`.
 * `handle` is a line that the hand is round, if it may slide.
 */
function ease(arm: Arm, hand: Matrix4, start: Vector3, end: Vector3, pole: Vector3, handle: { at: Vector3; along: Vector3 } | null, was: Was | null = null, step = 0): void {
  const [l1, l2] = [arm.from.distanceTo(arm.elbow), arm.elbow.distanceTo(arm.to)];
  const want = straightOf(arm).transformDirection(hand);
  const fore = V(0, 0, 0).subVectors(end, jointAt(start, end, l1, l2, pole)).normalize();
  const off = Math.acos(Math.max(-1, Math.min(1, want.dot(fore)))) / DEG;
  if (handle) {
    const { at, along } = handle;
    // Only as far as it is needed, unless this hand always does.
    const [have, to] = [want.clone().addScaledVector(along, -want.dot(along)), fore.clone().addScaledVector(along, -fore.dot(along))];
    const sure = smooth(0.1, 0.45, Math.min(have.length(), to.length())) * (arm.knuckles ? 1 : smooth(30, 70, off));
    const turn = Math.atan2(V(0, 0, 0).crossVectors(have, to).dot(along), have.dot(to)) * sure;
    // Halfway round there is no telling which way is shorter, so there it stays.
    let by = Math.sign(turn) * Math.min(Math.abs(turn), 1.5) * (1 - smooth(2.4, 3.05, Math.abs(turn)));
    if (was) by = was.by = was.by === null ? by : was.by + Math.max(-step, Math.min(step, by - was.by));
    const m = new Matrix4().makeRotationAxis(along, by);
    const v = at.clone().applyMatrix4(m);
    m.setPosition(at.x - v.x, at.y - v.y, at.z - v.z);
    hand.premultiply(m);
    end.applyMatrix4(m);
    want.transformDirection(m);
  }
  const way = V(0, 0, 0).subVectors(end, start).normalize();
  const best = want.clone().addScaledVector(way, -want.dot(way)).negate();
  const now = pole.clone().addScaledVector(way, -pole.dot(way)).normalize();
  const left = Math.acos(Math.max(-1, Math.min(1, want.dot(V(0, 0, 0).subVectors(end, jointAt(start, end, l1, l2, pole)).normalize())))) / DEG;
  const much = smooth(30, 80, left) * smooth(0.1, 0.5, best.length());
  if (much > 0) {
    // Round the line from the shoulder to the hand, and no more than a quarter of the way about.
    best.normalize();
    const turn = Math.atan2(V(0, 0, 0).crossVectors(now, best).dot(way), now.dot(best));
    pole.copy(now).applyAxisAngle(way, Math.sign(turn) * Math.min(Math.abs(turn), 1.3) * much * (1 - smooth(2.6, 3.1, Math.abs(turn))));
  }
}
/** What is left over is more than a wrist can do: then the hand gives way, and what it holds with it. */
function relieve(arm: Arm, hand: Matrix4, lower: Matrix4): void {
  const want = straightOf(arm).transformDirection(hand);
  const fore = V(0, 0, 0).subVectors(arm.to, arm.elbow).normalize().transformDirection(lower);
  const off = Math.acos(Math.max(-1, Math.min(1, want.dot(fore)))) / DEG;
  const most = arm.knuckles ? 80 : 68;
  if (off <= most) return;
  const axis = V(0, 0, 0).crossVectors(want, fore);
  if (axis.lengthSq() < 1e-6) return;
  const m = new Matrix4().makeRotationAxis(axis.normalize(), (off - most) * 0.8 * DEG);
  const at = V(0, 0, 0).copy(arm.to).applyMatrix4(hand);
  const v = at.clone().applyMatrix4(m);
  hand.premultiply(m.setPosition(at.x - v.x, at.y - v.y, at.z - v.z));
}
/** One side of something solid close by, as the body sees it: `way` points out of it, and it is `far` along that. `much` is 1 once it counts in full. */
export interface Side3 { way: Vector3; far: number; across: Vector3; middle: number; half: number; top: number; much: number }
/**
 * Keeps what a hand holds, `item`, out of the floor and of whatever stands close by: it turns away about the hand, or goes
 * along with it if it points straight there. Once the arm is where it is, and `hand` given, it can only turn.
 */
function rest(arm: Arm, item: Matrix4, floor: number, near: Side3[], hand: Matrix4 | null = null): void {
  const v = V(0, 0, 0);
  // Where there is no room at all, a corner in a crate looks better than a broken wrist.
  let turns = hand ? 0.35 : 0.7;
  for (let i = 0; i < 4; i++) {
    const held = m1.multiplyMatrices(item, arm.grip!);
    const worst = V(0, 0, 0);
    let [deep, way] = [0, UP];
    for (const c of arm.corners ?? []) {
      v.copy(c).applyMatrix4(held);
      if (floor - v.y > deep) { deep = floor - v.y; way = UP; worst.copy(v); }
      for (const s of near) {
        const into = s.far - v.dot(s.way);
        if (into <= deep || into > 1.1) continue;
        // Less at its edges, or it would jump out of the way as it comes round a corner.
        const much = into * s.much * smooth(0, 0.12, s.half - Math.abs(v.dot(s.across) - s.middle)) * smooth(0, 0.12, s.top - v.y);
        if (much > deep) { deep = much; way = s.way; worst.copy(v); }
      }
    }
    if (deep <= 0.001) return;
    const about = hand ? V(0, 0, 0).copy(arm.to).applyMatrix4(hand) : V(0, 0, 0).setFromMatrixPosition(held);
    const flat = worst.sub(about).addScaledVector(way, -worst.dot(way));
    const far = flat.length();
    const share = smooth(0.08, 0.3, far);
    const m = m2.identity();
    const by = Math.min(way === UP ? 0.9 : turns, share > 0 ? (deep * share) / far : 0);
    if (way !== UP) turns -= by;
    if (by > 0) m.makeRotationAxis(V(0, 0, 0).crossVectors(flat, way).normalize(), by);
    const to = about.clone().applyMatrix4(m);
    m.setPosition(about.sub(to).addScaledVector(way, hand ? 0 : deep * (1 - share)));
    item.premultiply(m);
    hand?.premultiply(m);
  }
}
/** How far a hand is rolled round its forearm. */
function rollOf(arm: Arm, lower: Matrix4, hand: Matrix4): number {
  const axis = V(0, 0, 0).subVectors(arm.to, arm.elbow).normalize();
  const by = new Quaternion().setFromRotationMatrix(lower).invert().multiply(new Quaternion().setFromRotationMatrix(hand));
  const roll = 2 * Math.atan2(V(by.x, by.y, by.z).dot(axis), by.w);
  return Math.atan2(Math.sin(roll), Math.cos(roll));
}
/**
 * No wrist bends or rolls further than a real one, whatever an animation asks for. Turns the hand about the end of the
 * arm, and says how, so that what it holds can come along. The limits are where it starts to look broken. `more` is
 * how many degrees further it may go, to keep something heavy out of the floor.
 */
function limit(arm: Arm, hand: Matrix4, lower: Matrix4, more = 0): Matrix4 | null {
  const at = V(0, 0, 0).copy(arm.to).applyMatrix4(hand);
  const all = new Matrix4();
  let any = false;
  const about = (axis: Vector3, by: number) => {
    const m = new Matrix4().makeRotationAxis(axis, by);
    const v = at.clone().applyMatrix4(m);
    m.setPosition(at.x - v.x, at.y - v.y, at.z - v.z);
    hand.premultiply(m);
    all.premultiply(m);
    any = true;
  };
  const fore = V(0, 0, 0).subVectors(arm.to, arm.elbow).normalize().transformDirection(lower);
  const roll = rollOf(arm, lower, hand);
  const most = (92 + more) * DEG;
  // A round handle can be held either way round. Nearly upside down there is no telling which way is shorter: less of it there, or it would jump.
  if (Math.abs(roll) > most && !isRound(arm)) about(fore, -Math.sign(roll) * (Math.abs(roll) - most) * (1 - smooth(2.75, 3.1, Math.abs(roll))));
  const want = straightOf(arm).transformDirection(hand);
  const off = Math.acos(Math.max(-1, Math.min(1, want.dot(fore)))) / DEG;
  if (off > 74 + more) {
    const axis = V(0, 0, 0).crossVectors(want, fore);
    if (axis.lengthSq() > 1e-6) about(axis.normalize(), (off - 74 - more) * DEG);
  }
  return any ? all : null;
}
/** Half of a roll happens in the forearm, all the way from the elbow. */
function twist(arm: Arm, lower: Matrix4, hand: Matrix4, was: Was | null = null, step = 0): void {
  const roll = rollOf(arm, lower, hand);
  let share = Math.sign(roll) * Math.min(Math.abs(roll) * 0.45, 0.75) * (1 - smooth(2.7, 3.1, Math.abs(roll)));
  if (was) share = was.share = was.share === null ? share : was.share + Math.max(-step, Math.min(step, share - was.share));
  const axis = V(0, 0, 0).subVectors(arm.to, arm.elbow).normalize();
  const m = new Matrix4().makeRotationAxis(axis, share);
  const v = V(0, 0, 0).copy(arm.elbow).applyMatrix4(m);
  lower.multiply(m.setPosition(arm.elbow.x - v.x, arm.elbow.y - v.y, arm.elbow.z - v.z));
}

/** How an arm was a moment ago: how far the hand had slid round what it holds, and where the elbow pointed, seen from the chest. */
interface Was {
  by: number | null;
  share: number | null;
  pole: Vector3 | null;
}

/** The bones of one body, ready for the graphics card. */
export class Rig {
  readonly bones = { value: new Float32Array(BONES * 12) };
  readonly rigged = { value: 0 };
  /** How much of it has gone up in smoke. */
  readonly fade = { value: 0 };
  readonly ember = { value: new Color(0xff7a22) };
  /** How badly it is burnt. */
  readonly singed = { value: 0 };
  /** From 0 to 1, how much of its colour and light has gone out of it, once it is dead. */
  readonly dead = { value: 0 };
  /** 1 once nothing moves by itself any more: no breath, no beating wings. */
  readonly limp = { value: 0 };
  /** Rolled up: see `Pose4`. */
  readonly curl = { value: 0 };
  /** Where what is held ended up: takes a point of it, along its own sides, to the model. */
  readonly holds: Record<Side, Matrix4> = { R: new Matrix4(), L: new Matrix4() };
  /**
   * From 0 to 1, how little each hand cares about what it held, now that it is put away: the wrist is straight, and
   * nothing that cannot be seen gets in the way. Otherwise a hand stays as if it were still there, ready to take it back.
   */
  readonly loose: Record<Side, number> = { R: 0, L: 0 };
  /**
   * How far an elbow may swing round since the last time, in radians. The best place for it can change sides from one
   * moment to the next, and without this it would jump there. Null: every stance stands by itself, as in a fight.
   */
  calm: number | null = null;
  /** The left hand helps to hold what the right one has: how far it is there, and where on it, as seen from that. */
  readonly helps = { much: 0, at: new Matrix4() };
  /** How far a hand is from the end of its arm, along the sides of what it holds, while it goes over from one thing to another. */
  readonly slips: Record<Side, Vector3> = { R: V(0, 0, 0), L: V(0, 0, 0) };
  private readonly was: Record<Side, Was> = { R: { by: null, share: null, pole: null }, L: { by: null, share: null, pole: null } };
  /** What is solid close by. Whoever moves this body keeps it up to date. */
  near: Side3[] = [];
  /** The most that a hand or foot could not reach, for finding stances that are impossible. */
  strain = 0;
  /** How much lower the hips are than they were told to be, so that both feet reach the floor. */
  sunk = 0;
  /** The middle of the head, and of the chest. */
  readonly head = V(0, 0, 0);
  readonly heart = V(0, 0, 0);
  /** Where a bone has taken things to, before the body topples. */
  bone(i: number): Matrix4 {
    return this.all[i]!;
  }
  get chestTurn(): Matrix4 {
    return this.all[CHEST]!;
  }
  private readonly all = Array.from({ length: BONES }, () => new Matrix4());
  /** Where the first hand would be if it had not slid round what it holds. */
  private readonly led = new Matrix4();
  private readonly now: Numbers = new Float64Array(N);

  rest(): void {
    this.near = [];
    this.calm = null;
    this.helps.much = 0;
    this.forget();
    this.rigged.value = 0;
    this.fade.value = 0;
    this.singed.value = 0;
    this.dead.value = 0;
    this.limp.value = 0;
    this.curl.value = 0;
  }

  /** Somewhere else all at once: no arm has to come from where it was. */
  forget(): void {
    for (const w of Object.values(this.was)) w.by = w.share = w.pole = null;
  }

  set(sk: Skeleton, given: Numbers): void {
    const { all } = this;
    if (sk.beast) return this.setBeast(sk, sk.beast, given);
    const n = this.now;
    n.set(given);
    this.strain = 0;
    this.rigged.value = 1;
    trunk(sk, n);
    // Low enough for both feet to reach the floor.
    const ends = { R: V(0, 0, 0), L: V(0, 0, 0) };
    const starts = { R: V(0, 0, 0), L: V(0, 0, 0) };
    let sink = 0;
    for (const s of ['R', 'L'] as const) {
      const { hip, knee, ankle } = sk.legs[s];
      const i = AT[s === 'R' ? 'footR' : 'footL'];
      ends[s].copy(ankle).add(spare[0]!.set(n[i]! - n[AT.go]!, n[i + 1]!, n[i + 2]! - n[AT.aside]!));
      const toes = n[i + 3]!;
      // On its toes the heel is higher.
      ends[s].y += Math.max(0, Math.sin(toes)) * 0.12;
      ends[s].x += Math.max(0, Math.sin(toes)) * 0.05;
      starts[s].copy(hip).applyMatrix4(pelvis);
      const long = (hip.distanceTo(knee) + knee.distanceTo(ankle)) * 0.997;
      // No leg gets longer than it is, wherever its foot was left behind.
      const away = Math.hypot(ends[s].x - starts[s].x, ends[s].z - starts[s].z);
      const flat = Math.min(away, long * 0.96);
      if (away > flat) {
        ends[s].x = starts[s].x + ((ends[s].x - starts[s].x) * flat) / away;
        ends[s].z = starts[s].z + ((ends[s].z - starts[s].z) * flat) / away;
      }
      const high = Math.sqrt(Math.max(0, long * long - flat * flat));
      sink = Math.max(sink, starts[s].y - ends[s].y - high);
    }
    this.sunk = sink;
    if (sink > 0) {
      n[AT.hip + 1] = n[AT.hip + 1]! - sink;
      for (const s of ['R', 'L'] as const) {
        starts[s].y -= sink;
        n[AT[s] + 1] = n[AT[s] + 1]! - sink;
      }
      trunk(sk, n);
    }
    all[HIPS]!.copy(pelvis);
    all[CHEST]!.copy(chest);
    // The head stays level and looks ahead, most of the way.
    const turned = n[AT.turn]! + n[AT.twist]!;
    joint(skull, sk.neck, n[AT.look]! - turned * 0.8, n[AT.nod]! - (n[AT.tip]! + n[AT.lean]!) * 0.7, n[AT.tilt]! - (n[AT.roll]! + n[AT.side]!) * 0.6);
    all[SKULL]!.multiplyMatrices(chest, skull);
    for (const s of ['R', 'L'] as const) {
      const { hip, knee, ankle } = sk.legs[s];
      const i = AT[s === 'R' ? 'footR' : 'footL'];
      const pole = V(1, 0.05, 0.12 * sign(s)).applyAxisAngle(UP, -n[AT.turn]! * 0.7);
      this.strain = Math.max(this.strain, reach(all[LEG[s]]!, all[LEG[s] + 1]!, hip, knee, ankle, starts[s], ends[s], pole));
      joint(all[LEG[s] + 2]!, ankle, 0, n[i + 3]!, 0, ends[s].x - ankle.x, ends[s].y - ankle.y, ends[s].z - ankle.z);
    }
    const which = [(sk.arms.L?.grip && !sk.arms.R?.grip ? 'L' : 'R') as Side];
    which.push(which[0] === 'R' ? 'L' : 'R');
    const floor = -n[AT.up]! / sk.by - 0.02;
    const stands = !n[AT.fall] && !n[AT.fall + 1] && !n[AT.apart];
    for (const s of which) {
      const arm = sk.arms[s];
      const other = sk.arms[which[0]!];
      if (!arm) continue;
      const [upper, lower, hand] = [all[ARM[s]]!, all[ARM[s] + 1]!, all[ARM[s] + 2]!];
      const start = V(0, 0, 0).copy(arm.from).applyMatrix4(chest);
      const end = V(0, 0, 0);
      const back = m2.copy(arm.grip ?? m1.identity());
      const loose = arm.grip ? this.loose[s] : 0;
      if (arm.grip) {
        // Takes the hand along with what it holds.
        hand.makeRotationFromQuaternion(q1.fromArray(n, AT[s] + 3)).setPosition(n[AT[s]]!, n[AT[s] + 1]!, n[AT[s] + 2]!).multiply(back.invert());
        if (stands && loose < 1) {
          const free = loose ? hand.clone() : null;
          rest(arm, hand, floor, this.near);
          if (free) mix(hand, free, loose, arm.to);
        }
        end.copy(arm.to).applyMatrix4(hand);
        if (loose) {
          // Straight on from the arm, as far as the handle would have been.
          const at = V(n[AT[s]]!, n[AT[s] + 1]!, n[AT[s] + 2]!);
          const far = V(0, 0, 0).setFromMatrixPosition(arm.grip).distanceTo(arm.to);
          end.lerp(at.addScaledVector(V(0, 0, 0).subVectors(at, start).normalize(), -far), loose);
        }
      } else end.fromArray(n, AT[s]);
      const shared = s === which[1] ? n[AT.both]! : 0;
      // Those who take hold of it only now do so where they are told.
      const joins = shared > 0 && !sk.both && other?.grip ? V(n[AT.on]!, n[AT.on + 1]!, n[AT.on + 2]!).applyMatrix4(this.holds[which[0]!]) : null;
      const behind = arm.bar ? arm.bar.at.distanceTo(arm.to) : 0;
      if (joins) {
        // The wrist is a little behind the hand.
        joins.addScaledVector(spare[0]!.subVectors(joins, start).normalize(), -behind);
        end.lerp(joins, shared);
      } else if (shared > 0) end.lerp(V(0, 0, 0).copy(arm.to).applyMatrix4(this.led), shared);
      const joined = s === 'L' && arm.grip && sk.arms.R?.grip ? this.helps.much : 0;
      const under = joined ? V(0, 0, 0).copy(arm.to).applyMatrix4(m3.multiplyMatrices(this.holds.R, this.helps.at)) : end;
      if (joined) end.lerp(under.addScaledVector(spare[0]!.setFromMatrixColumn(this.holds.R, 1), -0.1 * (1 - joined)), joined);
      const pole = V(0, 0, 0);
      const k = AT[s === 'R' ? 'elbowR' : 'elbowL'];
      // As it was drawn, as far as nothing else is said.
      const line = spare[0]!.subVectors(arm.to, arm.from).normalize();
      pole.subVectors(arm.elbow, arm.from);
      pole.addScaledVector(line, -pole.dot(line)).normalize().transformDirection(chest);
      if (n[k + 3]! > 0) pole.lerp(spare[0]!.set(n[k]!, n[k + 1]!, n[k + 2]!).normalize(), n[k + 3]!);
      const item = all[ITEM[s]]!;
      const was = this.calm === null ? null : this.was[s];
      const step = this.calm ?? 0;
      const helps = !joins && shared > 0.5 && !!other?.grip && !arm.grip;
      if (arm.grip) {
        item.copy(hand);
        const handle = isRound(arm) ? { at: V(0, 0, 0).setFromMatrixPosition(arm.grip).applyMatrix4(hand), along: V(1, 0, 0).transformDirection(arm.grip).transformDirection(hand) } : null;
        if (!loose) ease(arm, hand, start, end, pole, handle, was, step);
        else if (loose < 1) {
          const [h, e, p] = [hand.clone(), end.clone(), pole.clone()];
          ease(arm, h, start, e, p, handle, was, step);
          mix(hand, h, 1 - loose, arm.to);
          end.lerp(e, 1 - loose);
          pole.lerp(p, 1 - loose);
        }
      } else if (helps) {
        hand.copy(this.led);
        const held = this.holds[which[0]!];
        const [at, along] = [V(0, 0, 0).setFromMatrixPosition(held), V(1, 0, 0).transformDirection(held)];
        ease(arm, hand, start, end, pole, { at, along }, was, step);
      }
      if (was) {
        const way = V(0, 0, 0).subVectors(end, start).normalize();
        const across = (v: Vector3) => v.addScaledVector(way, -v.dot(way));
        const to = across(pole.clone());
        const from = was.pole && across(was.pole.clone().transformDirection(chest));
        if (from && from.length() > 0.05 && to.lengthSq() > 1e-6) {
          from.normalize();
          const turn = Math.atan2(V(0, 0, 0).crossVectors(from, to).dot(way), from.dot(to));
          pole.copy(from).applyAxisAngle(way, Math.max(-step, Math.min(step, turn)));
        }
        was.pole = across(pole.clone()).normalize().transformDirection(chest.clone().invert());
      }
      const short = reach(upper, lower, arm.from, arm.elbow, arm.to, start, end, pole);
      this.strain = Math.max(this.strain, short);
      if (arm.grip) {
        const before = hand.clone();
        relieve(arm, hand, lower);
        if (loose) {
          const fore = V(0, 0, 0).subVectors(arm.to, arm.elbow).normalize();
          const free = lower.clone().multiply(m1.makeRotationFromQuaternion(q1.setFromUnitVectors(straightOf(arm), fore)));
          // It only turns: the wrist stays where it is.
          const [at, off] = [V(0, 0, 0).copy(arm.to).applyMatrix4(hand), V(0, 0, 0).copy(arm.to).applyMatrix4(free)];
          free.elements[12]! += at.x - off.x;
          free.elements[13]! += at.y - off.y;
          free.elements[14]! += at.z - off.z;
          mix(hand, free, loose, arm.to);
        }
        // What it holds comes along.
        item.premultiply(before.invert().premultiply(hand));
        // Out of reach: it comes along with the hand rather than floating off.
        const got = spare[0]!.copy(arm.to).applyMatrix4(lower);
        got.sub(V(0, 0, 0).copy(arm.to).applyMatrix4(hand));
        for (const [k, v] of [got.x, got.y, got.z].entries()) {
          hand.elements[12 + k]! += v;
          item.elements[12 + k]! += v;
        }
        if (joined) {
          mix(hand, m3, joined, arm.to);
          const at = V(0, 0, 0).copy(arm.to).applyMatrix4(lower).sub(V(0, 0, 0).copy(arm.to).applyMatrix4(hand));
          for (const [k, v] of [at.x, at.y, at.z].entries()) hand.elements[12 + k]! += v;
        }
        if (stands && !loose) rest(arm, item, floor, this.near, hand);
        this.holds[s].multiplyMatrices(item, arm.grip);
        if (s === which[0]) this.led.copy(item);
      } else if (joins && shared > 0.5 && arm.bar) {
        // Its fingers go round what it takes hold of.
        const along = spare[11]!.setFromMatrixColumn(this.holds[which[0]!], 0);
        const fore = V(0, 0, 0).copy(arm.to).applyMatrix4(lower).sub(V(0, 0, 0).copy(arm.elbow).applyMatrix4(lower));
        if (along.dot(V(0, 0, 0).copy(arm.bar.way).transformDirection(lower)) < 0) along.negate();
        const n0 = V(0, 0, 0).subVectors(arm.to, arm.elbow);
        const from = frame(new Matrix4(), arm.bar.way, n0).transpose();
        hand.copy(frame(m1, along, fore)).multiply(from);
        const at = V(0, 0, 0).copy(arm.to).applyMatrix4(hand);
        const got = V(0, 0, 0).copy(arm.to).applyMatrix4(lower);
        hand.setPosition(got.x - at.x, got.y - at.y, got.z - at.z);
      } else if (helps) {
        // Turned with what it helps to hold.
        relieve(arm, hand, lower);
        const got = spare[0]!.copy(arm.to).applyMatrix4(lower);
        const at = spare[1]!.copy(arm.to).applyMatrix4(hand);
        hand.elements[12]! += got.x - at.x;
        hand.elements[13]! += got.y - at.y;
        hand.elements[14]! += got.z - at.z;
      } else hand.copy(lower);
      const flat = n[AT.palms + (s === 'R' ? 0 : 1)]!;
      if (arm.open && flat > 0) {
        const from = frame(new Matrix4(), arm.open.way, arm.open.palm).transpose();
        q1.fromArray(n, AT[s] + 3);
        const to = frame(m1, V(1, 0, 0).applyQuaternion(q1), V(0, 1, 0).applyQuaternion(q1)).multiply(from);
        const got = V(0, 0, 0).copy(arm.to).applyMatrix4(lower);
        q2.setFromRotationMatrix(to);
        hand.makeRotationFromQuaternion(q1.setFromRotationMatrix(hand).slerp(q2, flat));
        const at = V(0, 0, 0).copy(arm.to).applyMatrix4(hand);
        hand.setPosition(got.x - at.x, got.y - at.y, got.z - at.z);
      }
      const eased = limit(arm, hand, lower);
      if (eased && arm.grip) {
        item.premultiply(eased);
        // Out of the floor again, as far as the wrist allows.
        if (stands && !loose) {
          rest(arm, item, floor, this.near, hand);
          const again = limit(arm, hand, lower, 18);
          if (again) item.premultiply(again);
        }
        this.holds[s].multiplyMatrices(item, arm.grip);
        if (s === which[0]) this.led.copy(item);
      }
      const left = n[AT.empty + (s === 'R' ? 0 : 1)]!;
      if (left === 2) item.copy(chest);
      else if (!arm.grip) item.copy(hand);
      twist(arm, lower, hand, was, step);
      const far = this.slips[s].length();
      if (far > 0) {
        const v = spare[0]!.copy(this.slips[s]).transformDirection(this.holds[s]).multiplyScalar(far);
        for (const [k, by] of [v.x, v.y, v.z].entries()) hand.elements[12 + k]! += by;
      }
      if (left === 1) item.makeScale(0, 0, 0).setPosition(spare[0]!.copy(arm.to).applyMatrix4(hand));
    }
    if (n[AT.apart]! > 0) this.shed(sk, n[AT.apart]!);
    this.topple([n[AT.fall]!, n[AT.fall + 1]!, n[AT.fall + 2]!], n[AT.tall]!);
    this.head.copy(sk.neck).setY(sk.neck.y + 0.15).applyMatrix4(all[SKULL]!);
    this.heart.copy(sk.waist).setY(sk.waist.y + 0.25).applyMatrix4(all[CHEST]!);
    this.send(sk.by);
  }

  private setBeast(sk: Skeleton, b: Beast, n: Numbers): void {
    const { all } = this;
    this.strain = 0;
    this.rigged.value = 1;
    const three = (i: number): P3 => [n[i]!, n[i + 1]!, n[i + 2]!];
    const body = joint(all[BODY]!, b.body, n[BT.turn]!, n[BT.tip]!, n[BT.roll]!, ...three(BT.at));
    all[LOW]!.identity();
    const on = (bone: number, parent: Matrix4, about: Vector3 | undefined, turn: number, tip: number, by: P3 = [0, 0, 0]) => {
      if (about) all[bone]!.multiplyMatrices(parent, joint(m1, about, turn, tip, 0, ...by));
      else all[bone]!.copy(parent);
    };
    on(HEAD, body, b.head, n[BT.headTurn]!, n[BT.headTip]!, three(BT.head));
    on(JAW, all[HEAD]!, b.jaw, 0, n[BT.jaw]!);
    on(TAIL, body, b.tail, n[BT.tail + 1]!, n[BT.tail]!);
    this.curl.value = n[BT.curl]!;
    const burnt = n[BT.fuse]!;
    if (burnt && b.tail) {
      const { x, y, z } = b.tail;
      const k = 1 - burnt;
      all[TAIL]!.multiply(m1.makeScale(k, k, k).setPosition(x * burnt, y * burnt, z * burnt));
    }
    for (let i = 0; i < 4; i++) all[ROTOR + i]!.copy(body);
    for (const s of ['R', 'L'] as const) {
      const i = BT[s === 'R' ? 'armR' : 'armL'];
      on(CLAW[s], b.arms?.rider?.includes(s) ? all[HEAD]! : body, b.arms?.[s], -n[i]! * sign(s), -n[i + 1]!, three(BT[s]));
      if (b.fore) this.elbow(b, n, s);
      // Feet do not go along: where they are is said by itself.
      const foot = three(BT[s === 'R' ? 'footR' : 'footL']);
      joint(all[FOOT[s]]!, spare[1]!.set(b.feet.x, b.feet.y, b.feet.z * sign(s)), 0, 0, -n[BT.splay]! * sign(s), foot[0] - n[BT.go]!, foot[1], foot[2] - n[BT.aside]!);
    }
    if (b.bars) {
      for (const [i, s] of ([[0, 1], [1, -1]] as const)) all[ROTOR + i]!.multiply(joint(m1, spare[1]!.copy(MOTHER.heart).setZ(MOTHER.hinge * s), n[BT.open]! * MOTHER.wide * s, 0, 0));
      all[ROTOR + 2]!.copy(all[CLAW.L]!);
      if (n[BT.bare]! > 0.5) all[ROTOR + 2]!.multiply(m1.makeScale(0, 0, 0).setPosition(b.arms!.L));
    }
    if (this.curl.value > 0.5) for (const s of ['R', 'L'] as const) all[FOOT[s]]!.copy(body);
    this.topple(three(BT.fall), n[BT.tall]!);
    if (n[BT.apart]! > 0) this.throwOff(n[BT.apart]!, n[BT.up]!, sk.by);
    this.head.copy(b.mouth).applyMatrix4(all[HEAD]!);
    this.heart.copy(b.body).applyMatrix4(body);
    this.send(sk.by);
  }

  /** Falling over, all in one piece. */
  private topple([forwards, roll, spin]: P3, tall: number): void {
    const { all } = this;
    if (forwards || roll || spin || tall !== 1) {
      joint(m2, spare[13]!.set(0, 0, 0), spin, forwards, roll);
      if (tall !== 1) m2.multiply(m1.makeScale(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall)));
      for (const m of all) m.premultiply(m2);
      this.holds.R.premultiply(m2);
      this.holds.L.premultiply(m2);
    }
  }

  /** Every piece falls by itself, bounces once and lies still. */
  private shed(sk: Skeleton, t: number): void {
    const { all } = this;
    const arm = (s: Side) => V(0.2, 0.92, 0.3 * sign(s));
    const leg = (s: Side) => V(0.02, 0.35, 0.12 * sign(s));
    // Which bones, their middle, how thick, which way it goes, and how it turns: about z, then about x.
    const pieces: [number[], Vector3, number, P3, number, number][] = [
      [[SKULL], V(sk.neck.x, sk.neck.y + 0.15, 0), 0.13, [0.55, 1.1, 0.25], -5, 1],
      [[HIPS, CHEST], V(0, 0.95, 0), 0.16, [-0.1, 0, 0], 1.35, 0.2],
      [[ARM.R, ARM.R + 1, ARM.R + 2], arm('R'), 0.08, [0.15, 0.5, 0.9], 0.15, 1.45],
      [[ARM.L, ARM.L + 1, ARM.L + 2], arm('L'), 0.08, [0.25, 0.3, -0.9], -0.12, -1.45],
      [[LEG.R, LEG.R + 1, LEG.R + 2], leg('R'), 0.09, [0.05, 0, 0.35], -0.3, 1.45],
      [[LEG.L, LEG.L + 1, LEG.L + 2], leg('L'), 0.09, [-0.05, 0, -0.3], 0.4, -1.45],
    ];
    for (const [i, [bones, whole, thick, [dx, dy, dz], a, r]] of pieces.entries()) {
      const late = Math.max(0, t - [0, 0.1, 0.02, 0.05, 0.16, 0.2][i]!);
      // From wherever it is by now.
      const middle = whole.applyMatrix4(all[bones.at(-1)!]!);
      const [high, low] = [Math.max(thick, middle.y), thick];
      const lands = (dy + Math.sqrt(dy * dy + 2 * 9 * (high - low))) / 9;
      const after = late - lands;
      const up = after < 0 ? high + dy * late - 4.5 * late * late : low + Math.max(0, 0.9 * after - 4.5 * after * after);
      const far = Math.min(late, lands + 0.15);
      const k = Math.min(1, late / lands);
      joint(m2, middle, 0, -a * k, r * k, dx * far, up - high, dz * far);
      for (const n of bones) all[n]!.premultiply(m2);
    }
    // What the hands held slips out of them and ends up flat on the floor.
    for (const s of ['R', 'L'] as const) {
      const arm = sk.arms[s];
      if (!arm?.grip) continue;
      const held = this.holds[s];
      const middle = V((arm.tail + arm.tip) / 2, 0, 0).applyMatrix4(held);
      const way = V(0, 0, 0).setFromMatrixColumn(held, 0).normalize();
      const flat = V(way.x, 0, way.z).normalize();
      const low = 0.05;
      const k = Math.min(1, t / Math.max(0.12, Math.sqrt((2 * Math.max(0, middle.y - low)) / 9)));
      const turned = q1.identity().slerp(q2.setFromUnitVectors(way, flat), k);
      const half = (arm.tip - arm.tail) / 2;
      const steep = Math.abs(way.applyQuaternion(turned).y) * half;
      m2.makeRotationFromQuaternion(turned);
      const was = middle.clone().applyMatrix4(m2);
      // Never lower than its lower end allows.
      m2.setPosition(middle.x - was.x, Math.max(low + steep, middle.y + (low - middle.y) * k * k) - was.y, middle.z - was.z + 0.12 * k * sign(s));
      all[ITEM[s]]!.premultiply(m2);
      held.premultiply(m2);
    }
  }

  /** Its rotors fly off, spinning, and end up flat on the floor, which is `up` below its feet. */
  private throwOff(t: number, up: number, by: number): void {
    for (let i = 0; i < 4; i++) {
      const bone = this.all[ROTOR + i]!;
      const [sx, sz] = [i % 2 ? 1 : -1, i > 1 ? 1 : -1];
      const middle = V(0.33 * sx, 0.99, 0.33 * sz).applyMatrix4(bone);
      const late = Math.max(0, t - i * 0.04);
      const low = 0.03 - up / by;
      const rise = 1.5 + (i % 3) * 0.7;
      const lands = (rise + Math.sqrt(Math.max(0, rise * rise + 18 * (middle.y - low)))) / 9;
      const after = Math.max(0, late - lands);
      const high = after ? low + Math.max(0, 1.1 * after - 4.5 * after * after) : middle.y + rise * late - 4.5 * late * late;
      const far = Math.min(late, lands + 0.12) * (0.75 + (i % 3) * 0.3);
      const k = Math.min(1, late / lands);
      // However it is tilted when it leaves, it ends up level.
      q1.setFromRotationMatrix(m1.extractRotation(bone));
      q2.setFromAxisAngle(UP, (5 + i) * Math.min(late, lands + 0.1) * sx * sz);
      q1.slerp(q2, Math.min(1, k * 1.6));
      if (k < 1) q1.multiply(new Quaternion().setFromAxisAngle(spare[1]!.set(sx, 0, sz).normalize(), Math.sin(k * Math.PI) * 1.1));
      bone.makeRotationFromQuaternion(q1);
      const at = V(0.33 * sx, 0.99, 0.33 * sz).applyMatrix4(bone);
      bone.setPosition(middle.x + sx * far - at.x, high - at.y, middle.z + sz * far * 0.9 - at.z);
    }
  }

  private send(by: number): void {
    const { all } = this;
    const to = this.bones.value;
    all.forEach(({ elements: e }, i) => {
      for (let row = 0; row < 3; row++) {
        const at = i * 12 + row * 4;
        to[at] = e[row]!;
        to[at + 1] = e[row + 4]!;
        to[at + 2] = e[row + 8]!;
        to[at + 3] = e[row + 12]! * by;
      }
    });
  }

  /** Where one point of the model is now. False if nothing is acted out, and it is where it was made. */
  at(g: BufferGeometry, i: number, out: Vector3): boolean {
    const b = g.getAttribute('bone');
    if (!b || !this.rigged.value) return false;
    const [p, to] = [g.getAttribute('position'), this.bones.value];
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const on = (k: number, row: number) => to[k * 12 + row * 4]! * x + to[k * 12 + row * 4 + 1]! * y + to[k * 12 + row * 4 + 2]! * z + to[k * 12 + row * 4 + 3]!;
    const [one, two, much] = [Math.round(b.getX(i)), Math.round(b.getY(i)), b.getZ(i)];
    const of = (row: number) => (much > 0 ? on(one, row) * (1 - much) + on(two, row) * much : on(one, row));
    out.set(of(0), of(1), of(2));
    return true;
  }

  /** How high the lowest point of the body is, without what it holds. A body that falls lies on that. */
  lowest(g: BufferGeometry): number {
    const [p, b, to] = [g.getAttribute('position'), g.getAttribute('bone'), this.bones.value];
    let low = Infinity;
    // Every few points are enough: whatever is missed is thinner than a finger.
    for (let i = 0; i < p.count; i += 5) {
      const [one, two, much] = [Math.round(b.getX(i)), Math.round(b.getY(i)), b.getZ(i)];
      if (one >= ITEM.R && one <= ITEM.L) continue;
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const high = (k: number) => to[k * 12 + 4]! * x + to[k * 12 + 5]! * y + to[k * 12 + 6]! * z + to[k * 12 + 7]!;
      low = Math.min(low, much > 0 ? high(one) * (1 - much) + high(two) * much : high(one));
    }
    return low;
  }
  joints(sk: Skeleton): Partial<Record<Side, Joints>> {
    const out: Partial<Record<Side, Joints>> = {};
    for (const s of ['R', 'L'] as const) {
      const arm = sk.arms[s];
      if (!arm) continue;
      const [lower, hand] = [this.all[ARM[s] + 1]!, this.all[ARM[s] + 2]!];
      const fore = V(0, 0, 0).subVectors(arm.to, arm.elbow).normalize().transformDirection(lower);
      const shoulder = V(0, 0, 0).copy(arm.from).applyMatrix4(this.all[CHEST]!);
      const elbow = V(0, 0, 0).copy(arm.elbow).applyMatrix4(this.all[ARM[s]]!);
      const wrist = V(0, 0, 0).copy(arm.to).applyMatrix4(lower);
      const v = elbow.clone().lerp(shoulder, 0.25).applyMatrix4(this.all[CHEST]!.clone().invert());
      const deep = v.y > sk.waist.y && v.y < sk.neck.y ? (1 - Math.hypot((v.x + 0.02) / 0.13, v.z / (Math.abs(arm.from.z) * 0.72))) * 0.13 : 0;
        out[s] = {
        bend: Math.acos(Math.max(-1, Math.min(1, fore.dot(straightOf(arm).transformDirection(hand))))) / DEG,
        // A handle can be held either way round.
        roll: ((r) => (isRound(arm) ? Math.min(r, 180 - r) : r))(Math.abs(rollOf(arm, lower, hand)) / DEG),
        // An arm that reaches up may have its elbow up too.
        high: wrist.y > elbow.y + 0.02 ? Math.min(0, elbow.y - shoulder.y) : elbow.y - shoulder.y, inside: deep,
        gap: V(0, 0, 0).copy(arm.to).applyMatrix4(lower).distanceTo(V(0, 0, 0).copy(arm.to).applyMatrix4(hand)),
      };
    }
    return out;
  }

  /** The rest of an arm that bends, and what is in its hand. */
  private elbow(b: Beast, n: Numbers, s: Side): void {
    const { all } = this;
    const shoulder = b.arms![s];
    all[CLAW[s]]!.multiply(joint(m1, shoulder, 0, 0, -n[s === 'R' ? BT.outR : BT.outL]! * sign(s)));
    const i = BT[s === 'R' ? 'foreR' : 'foreL'];
    all[FORE[s]]!.multiplyMatrices(all[CLAW[s]]!, joint(m1, b.fore![s], -n[i]! * sign(s), -n[i + 1]!, -n[i + 2]! * sign(s)));
    if (s === 'L') return;
    all[ROTOR + 2]!.copy(all[FORE.R]!);
    if (n[BT.bare]! > 0.5) all[ROTOR + 2]!.multiply(m1.makeScale(0, 0, 0).setPosition(b.fore!.R));
  }

  /** The middle of the helmet that Mother Root holds. */
  guest(sk: Skeleton): Vector3 {
    return MOTHER.guest.clone().applyMatrix4(this.all[CLAW.L]!).multiplyScalar(sk.by);
  }
  /** The middle of the Headliner's right-hand record, and his microphone: where it is and which way it points. */
  platter(sk: Skeleton): Vector3 {
    return sk.beast!.tail!.clone().applyMatrix4(this.all[TAIL]!).multiplyScalar(sk.by);
  }
  mic(sk: Skeleton): { at: Vector3; way: Vector3 } {
    const m = this.all[FORE.R]!;
    return { at: PLACES.R.hand.clone().applyMatrix4(m).multiplyScalar(sk.by), way: V(-0.12, 0.12, -1).transformDirection(m) };
  }

  /** Where it bites or spits, in the model. */
  mouth(sk: Skeleton, out = V(0, 0, 0)): Vector3 {
    return out.copy(sk.beast?.mouth ?? sk.neck).applyMatrix4(this.all[sk.beast ? HEAD : SKULL]!).multiplyScalar(sk.by);
  }

  /** The far end of a tail. */
  stern(sk: Skeleton): Vector3 {
    return V(0, 0, 0).copy(sk.beast?.stern ?? this.heart).applyMatrix4(this.all[sk.beast?.stern ? TAIL : BODY]!).multiplyScalar(sk.by);
  }
  collar(sk: Skeleton): Vector3 {
    return V(sk.neck.x, sk.neck.y + 0.02, sk.neck.z).applyMatrix4(this.all[sk.beast ? HEAD : SKULL]!).multiplyScalar(sk.by);
  }

  /** The end of what a hand holds, in the model: a muzzle, or the point of a blade. `k` is 0 at the grip and 1 at the end. */
  tip(sk: Skeleton, s: Side, k = 1, out = V(0, 0, 0)): Vector3 {
    if (sk.beast) {
      const { arms, tips, mouth } = sk.beast;
      return arms ? out.copy(tips[s]).lerp(arms[s], 1 - k).applyMatrix4(this.all[CLAW[s]]!).multiplyScalar(sk.by) : out.copy(mouth).applyMatrix4(this.all[HEAD]!).multiplyScalar(sk.by);
    }
    const arm = sk.arms[s];
    if (!arm) return out.copy(this.heart).multiplyScalar(sk.by);
    // A nozzle, or an empty hand.
    if (!arm.grip) return out.copy(arm.to).lerp(arm.far ?? arm.to, k).applyMatrix4(this.all[ARM[s] + 2]!).multiplyScalar(sk.by);
    return out.set(arm.tip * k, arm.top * 0.6, 0).applyMatrix4(this.holds[s]).multiplyScalar(sk.by);
  }
}
/**
 * How deep what the hands hold is inside its owner's own head or chest, or how far a hand or foot fell short, in tiles.
 * Only for checking animations.
 */
export function faults(r: Rig, sk: Skeleton): { head: number; chest: number; strain: number } {
  const out = { head: 0, chest: 0, strain: r.strain };
  if (!r.rigged.value || sk.beast) return out;
  const heavy = sk.waist.y < 0.75;
  const back = r.chestTurn.clone().invert();
  for (const s of ['R', 'L'] as const) {
    const arm = sk.arms[s];
    if (!arm?.grip) continue;
    for (let i = 0; i <= 24; i++) {
      const x = arm.tail + ((arm.tip - arm.tail) * i) / 24;
      if (x > -0.12 && x < 0.12) continue;
      const v = V(x, 0, 0).applyMatrix4(r.holds[s]);
      out.head = Math.max(out.head, (heavy ? 0.16 : 0.125) - v.distanceTo(r.head));
      v.applyMatrix4(back);
      if (v.y > sk.waist.y && v.y < 1.13) out.chest = Math.max(out.chest, (1 - Math.hypot((v.x + 0.02) / 0.14, v.z / 0.17)) * 0.14);
    }
  }
  return out;
}
/** How the joints of one arm stand, in degrees away from how it was drawn, for finding what no arm can do. */
export interface Joints {
  /** How far the hand has come off the end of the arm, in tiles. */
  gap: number;
  /** The hand out of line with the forearm, and rolled round it. */
  bend: number;
  roll: number;
  /** How high the elbow is above the shoulder, and how deep in the chest, in tiles. */
  high: number;
  inside: number;
}
/** The same for every arm that is really there. Only for checking animations. */
export const jointsOf = (r: Rig, sk: Skeleton): Partial<Record<Side, Joints>> => (r.rigged.value && !sk.beast ? r.joints(sk) : {});

export const skeletonOf = (g: BufferGeometry): Skeleton | null => (g.userData.skeleton as Skeleton | undefined) ?? null;
/** Where the middle of a fist is. */
export const fistOf = (n: Numbers, side: 'R' | 'L'): [number, number, number] => [n[AT[side]]!, n[AT[side] + 1]!, n[AT[side] + 2]!];
/** What each hand held is 0: there, 1: gone, 2: on the chest. */
export const emptied = (n: Numbers): [R: number, L: number] => [n[AT.empty]!, n[AT.empty + 1]!];
/** How far forwards, up and aside all of it has gone. */
/** Lifts all of it to that height. */
export const lift = (n: Numbers, up: number): void => { n[AT.up] = up; };
export const gone = (n: Numbers): P3 => (n.length === M ? [n[BT.go]!, n[BT.up]!, n[BT.aside]!] : [n[AT.go]!, n[AT.up]!, n[AT.aside]!]);

const shapes = new WeakMap<BufferGeometry, Partial<Record<Side, BufferGeometry>>>();
/** What a hand of this model holds, by itself and along its own sides, or null if it holds nothing. */
export function heldShape(g: BufferGeometry, s: Side): BufferGeometry | null {
  const sk = skeletonOf(g);
  const grip = sk?.arms[s]?.grip;
  if (!sk || !grip) return null;
  const known = shapes.get(g) ?? {};
  shapes.set(g, known);
  if (known[s]) return known[s]!;
  const bone = g.getAttribute('bone');
  const order = g.index ? Array.from(g.index.array) : Array.from({ length: bone.count }, (_, i) => i);
  const mine = order.filter((i) => Math.round(bone.getX(i)) === ITEM[s]);
  const out = new BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) {
    const [from, wide] = [a as BufferAttribute, a.itemSize];
    const to = new Float32Array(mine.length * wide);
    mine.forEach((i, k) => { for (let c = 0; c < wide; c++) to[k * wide + c] = from.getComponent(i, c); });
    out.setAttribute(name, new BufferAttribute(to, wide));
  }
  const back = new Matrix4().makeScale(sk.by, sk.by, sk.by).multiply(grip).invert();
  out.applyMatrix4(new Matrix4().makeScale(sk.by, sk.by, sk.by).multiply(back));
  return (known[s] = out);
}
