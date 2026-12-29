/** The gritty look: worn metal, wet hide and lamps, all made in code. */
import {
  CustomBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ZeroFactor,
  Box3,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeAttributes } from 'three/addons/utils/BufferGeometryUtils.js';
import type { GunKind, MeleeKind, Nature } from '../engine/types';
import type { Build } from './pose';
import { bind, type Limb, rig } from './rig';
import { atOnce, type Steps } from './steps';

/** Colour, roughness, metalness, glow, and how bumpy. Less than no bumps marks a part that moves by itself, such as a wing: see `pose.ts`. */
export type Stuff = [color: string, rough: number, metal: number, glow: number, bump: number];
export type Part = [geometry: BufferGeometry, stuff: Stuff];
export const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const matrix = new Matrix4();

export const GUNMETAL: Stuff = ['#2b2f33', 0.42, 0.85, 0, 0.25];
export const STEEL: Stuff = ['#8b9299', 0.32, 0.95, 0, 0.2];
export const EDGE: Stuff = ['#3c4247', 0.5, 0.8, 0, 0.4];
export const RUBBER: Stuff = ['#17191b', 0.85, 0, 0, 0.3];
export const LEATHER: Stuff = ['#3a2c20', 0.75, 0, 0, 0.5];
export const BONE: Stuff = ['#a3916a', 0.55, 0, 0, 1];
/** Much brighter than this and the colour burns out to white. */
export const glow = (color: string, much = 3): Stuff => [color, 0.4, 0, 0.5 + much * 0.28, 0];

/** Joins parts into one model, with what each is made of stored in its points, so that it costs one draw call. */
export const forge = (parts: Part[]): BufferGeometry => atOnce(forging(parts));
export function* forging(parts: Part[]): Steps<BufferGeometry> {
  const color = new Color();
  const made: BufferGeometry[] = [];
  for (const [i, [geometry, [hex, rough, metal, shine, bump]]] of parts.entries()) {
    if (i % 24 === 23) yield;
    const n = geometry.getAttribute('position').count;
    if (!geometry.index) geometry.setIndex([...Array(n).keys()]);
    color.set(hex);
    // Painted already, point by point.
    const painted = geometry.hasAttribute('color');
    const colors = new Float32Array(n * 3);
    const surface = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      color.toArray(colors, i * 3);
      surface.set([rough, metal, shine, bump], i * 4);
    }
    if (!painted) geometry.setAttribute('color', new BufferAttribute(colors, 3));
    geometry.setAttribute('surface', new BufferAttribute(surface, 4));
    geometry.deleteAttribute('uv');
    geometry.morphAttributes = {};
    geometry.clearGroups();
    made.push(geometry);
  }
  const merged = new BufferGeometry();
  for (const name of Object.keys(made[0]!.attributes)) {
    yield;
    // Where one of them lacks something the others have, this says so.
    merged.setAttribute(name, mergeAttributes(made.map((g) => g.getAttribute(name) as BufferAttribute))!);
  }
  yield;
  const index = new Uint32Array(made.reduce((n, g) => n + g.index!.count, 0));
  let [from, points] = [0, 0];
  for (const g of made) {
    const own = g.index!.array;
    for (let i = 0; i < own.length; i++) index[from++] = own[i]! + points;
    points += g.getAttribute('position').count;
  }
  merged.setIndex(new BufferAttribute(points > 65535 ? index : new Uint16Array(index), 1));
  const skeleton = made.find((g) => g.userData.skeleton)?.userData.skeleton;
  if (skeleton) merged.userData.skeleton = skeleton;
  for (const g of made) g.dispose();
  return merged;
}

export const at = <G extends BufferGeometry>(g: G, x: number, y: number, z: number): G => g.translate(x, y, z) as G;
/** A box with rounded edges, which catch the light the way real ones do. */
export const slab = (w: number, h: number, d: number, x: number, y: number, z: number, r = 0.02) => at(new RoundedBoxGeometry(w, h, d, r > 0.03 ? 2 : 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), x, y, z);
export const plain = (w: number, h: number, d: number, x: number, y: number, z: number) => at(new BoxGeometry(w, h, d), x, y, z);
export const ball = (r: number, x: number, y: number, z: number, s: [number, number, number] = [1, 1, 1], detail = 24) => at(new SphereGeometry(r, r < 0.06 ? Math.min(detail, 12) : detail, Math.round((r < 0.06 ? Math.min(detail, 12) : detail) * 0.7)).scale(...s), x, y, z);
/** From one point to another, rounded or getting thinner. */
export function between(g: BufferGeometry, a: Vector3, b: Vector3): BufferGeometry {
  matrix.compose(a.clone().add(b).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1));
  return g.applyMatrix4(matrix);
}
export const limb = (a: Vector3, b: Vector3, r: number) => between(new CapsuleGeometry(r, a.distanceTo(b), 4, 12), a, b);
export const taper = (a: Vector3, b: Vector3, from: number, to: number, sides = 10) => between(new CylinderGeometry(to, from, a.distanceTo(b), sides), a, b);
/** A flat shape with sharp, bevelled edges. Points are x and y. */
export function blade(points: [number, number][], thick: number, bevel: number): BufferGeometry {
  const shape = new Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  return new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelThickness: thick * 1.5, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1 }).translate(0, 0, -thick / 2);
}

/** Weapons lie along x with the grip at the middle. */
const MELEE_PARTS: Record<MeleeKind, () => Part[]> = {
  sword: () => [
    [taper(V(-0.13, 0, 0), V(0.06, 0, 0), 0.022, 0.022), LEATHER],
    [ball(0.032, -0.15, 0, 0), STEEL],
    [slab(0.05, 0.17, 0.05, 0.08, 0, 0), GUNMETAL],
    [blade([[0.1, -0.035], [0.7, -0.028], [0.82, 0], [0.7, 0.028], [0.1, 0.035]], 0.008, 0.012), STEEL],
    [plain(0.58, 0.014, 0.034, 0.4, 0, 0), glow('#7fe9ff', 4)],
  ],
  dagger: () => [
    [taper(V(-0.1, 0, 0), V(0.05, 0, 0), 0.02, 0.018), RUBBER],
    [slab(0.025, 0.1, 0.04, 0.06, 0, 0), GUNMETAL],
    [blade([[0.07, -0.03], [0.3, -0.024], [0.4, 0.012], [0.28, 0.03], [0.07, 0.03]], 0.006, 0.012), STEEL],
    [plain(0.16, 0.006, 0.026, 0.17, 0.005, 0), GUNMETAL],
  ],
  axe: () => [
    [taper(V(-0.3, 0, 0), V(0.52, 0, 0), 0.02, 0.022), ['#4a3524', 0.7, 0, 0, 0.6]],
    [taper(V(-0.12, 0, 0), V(0.06, 0, 0), 0.027, 0.027), LEATHER],
    [slab(0.13, 0.1, 0.07, 0.46, 0, 0), GUNMETAL],
    // The big blade is underneath, which is ahead when it is held upright.
    [blade([[0.4, -0.04], [0.52, -0.04], [0.6, -0.2], [0.68, -0.25], [0.46, -0.3], [0.24, -0.25], [0.33, -0.2]], 0.014, 0.022), STEEL],
    [blade([[0.42, 0.04], [0.5, 0.04], [0.48, 0.2]], 0.014, 0.01), STEEL],
    [ball(0.03, -0.31, 0, 0), STEEL],
  ],
};
const GUN_PARTS: Record<GunKind | 'rifle' | 'carbine', () => Part[]> = {
  handgun: () => [
    [slab(0.3, 0.075, 0.05, 0.11, 0.05, 0, 0.012), GUNMETAL],
    [slab(0.27, 0.04, 0.042, 0.1, 0, 0, 0.01), EDGE],
    [slab(0.065, 0.15, 0.042, 0, -0.07, 0, 0.014), RUBBER],
    [new TorusGeometry(0.032, 0.008, 6, 14).translate(0.075, -0.035, 0), GUNMETAL],
    [plain(0.02, 0.02, 0.012, 0.24, 0.095, 0), glow('#7fe9ff', 2)],
  ],
  shotgun: () => [
    [taper(V(0.1, 0.055, 0), V(0.66, 0.055, 0), 0.024, 0.024), GUNMETAL],
    [taper(V(0.1, 0.008, 0), V(0.56, 0.008, 0), 0.021, 0.021), EDGE],
    [slab(0.24, 0.1, 0.06, 0.04, 0.03, 0, 0.015), GUNMETAL],
    [slab(0.17, 0.06, 0.062, 0.36, 0.006, 0, 0.02), ['#5a3d26', 0.6, 0, 0, 0.6]],
    [slab(0.06, 0.13, 0.042, -0.03, -0.07, 0, 0.015), ['#5a3d26', 0.6, 0, 0, 0.6]],
    [slab(0.24, 0.1, 0.045, -0.2, 0, 0, 0.02), ['#5a3d26', 0.6, 0, 0, 0.6]],
    [taper(V(0.6, 0.055, 0), V(0.67, 0.055, 0), 0.032, 0.032), STEEL],
  ],
  rifle: () => [
    [taper(V(0.2, 0.04, 0), V(0.86, 0.04, 0), 0.017, 0.015), GUNMETAL],
    [taper(V(0.8, 0.04, 0), V(0.92, 0.04, 0), 0.028, 0.028), EDGE],
    [slab(0.42, 0.09, 0.055, 0.1, 0.03, 0, 0.015), GUNMETAL],
    [slab(0.2, 0.055, 0.06, 0.38, 0.03, 0, 0.02), RUBBER],
    [slab(0.05, 0.13, 0.04, 0, -0.07, 0), RUBBER],
    [slab(0.07, 0.15, 0.035, 0.14, -0.08, 0), EDGE],
    [slab(0.24, 0.09, 0.04, -0.2, 0.01, 0, 0.02), RUBBER],
    [taper(V(0.02, 0.125, 0), V(0.24, 0.125, 0), 0.03, 0.03), GUNMETAL],
    [ball(0.027, 0.24, 0.125, 0, [0.4, 1, 1]), glow('#ff3b46', 5)],
  ],
  carbine: () => [
    [slab(0.36, 0.1, 0.07, 0.1, 0.03, 0, 0.018), GUNMETAL],
    [taper(V(0.25, 0.04, 0), V(0.42, 0.04, 0), 0.028, 0.024), EDGE],
    [slab(0.05, 0.13, 0.045, 0, -0.07, 0), RUBBER],
    [slab(0.06, 0.2, 0.04, 0.14, -0.1, 0), EDGE],
    [slab(0.12, 0.05, 0.03, 0.08, 0.1, 0), RUBBER],
  ],
};
const grenadeParts = (): Part[] => [
  [ball(0.085, 0, 0.085, 0, [1, 1.15, 1]), ['#3f4a34', 0.6, 0.3, 0, 0.7]],
  ...[0.05, 0.1, 0.15].map((y): Part => [at(new TorusGeometry(0.083 - Math.abs(y - 0.1) * 0.25, 0.007, 6, 24).rotateX(Math.PI / 2), 0, y, 0), ['#2b3325', 0.6, 0.4, 0, 0.2]]),
  // Lit, so that one lying on the floor is easy to see.
  [at(new TorusGeometry(0.087, 0.012, 6, 24).rotateX(Math.PI / 2), 0, 0.1, 0), glow('#ff5a3c', 4)],
  [taper(V(0, 0.17, 0), V(0, 0.225, 0), 0.03, 0.026), STEEL],
  [slab(0.02, 0.12, 0.03, 0.05, 0.16, 0, 0.008), STEEL],
  [at(new TorusGeometry(0.026, 0.005, 6, 16), -0.05, 0.215, 0), STEEL],
  [ball(0.014, 0, 0.235, 0), glow('#ff3b2a', 6)],
];
export const move = (parts: Part[], how: Matrix4): Part[] => parts.map(([g, s]) => {
  (g.userData.about as Vector3 | undefined)?.applyMatrix4(how);
  (g.userData.grip as Matrix4 | undefined)?.premultiply(how);
  const bar = g.userData.bar as { at: Vector3; way: Vector3 } | undefined;
  if (bar) {
    bar.at.applyMatrix4(how);
    bar.way.transformDirection(how);
  }
  const open = g.userData.open as { at: Vector3; way: Vector3; palm: Vector3 } | undefined;
  if (open) {
    open.at.applyMatrix4(how);
    open.way.transformDirection(how);
    open.palm.transformDirection(how);
  }
  const limb = g.userData.limb as Limb | undefined;
  if (limb) for (const v of [limb.from, limb.elbow, limb.to]) v.applyMatrix4(how);
  return [g.applyMatrix4(how), s];
});
/** Makes parts one solid thing, which goes wherever that point goes when a model bends: see `pose.ts`. */
export const pin = (parts: Part[], about: Vector3): Part[] => {
  for (const [g] of parts) g.userData.about = about.clone();
  return parts;
};
/** Something solid in a hand, which is where `how` puts its middle. A weapon has a name, so that it can be shown by itself: see `weaponsOf`. */
export const held = (parts: Part[], how: Matrix4, weapon?: string): Part[] => {
  const all = pin(move(parts, how), new Vector3().setFromMatrixPosition(how));
  for (const [g] of all) {
    g.userData.grip = how.clone();
    if (weapon) g.userData.weapon = weapon;
  }
  return all;
};
/** Notes that these parts are an arm, or the hand at the end of one, and where it bends: see `rig.ts`. */
export const limbs = (parts: Part[], from: Vector3, elbow: Vector3, to: Vector3, hand = false): Part[] => {
  for (const [g] of parts) {
    delete g.userData.grip;
    g.userData.limb = { from: from.clone(), elbow: elbow.clone(), to: to.clone(), hand } satisfies Limb;
  }
  return parts;
};
export const posed = (x: number, y: number, z: number, tilt = 0, roll = 0) => new Matrix4().makeRotationZ(tilt).multiply(new Matrix4().makeRotationX(roll)).setPosition(x, y, z);

const HEADS: Partial<Record<Build, { about: Vector3; has: (c: Vector3) => boolean }>> = {
  person: { about: V(0.03, 1.335, 0), has: (c) => c.y > 1.2 && Math.hypot(c.x, c.z) < 0.26 },
  brute: { about: V(0.3, 1.22, 0), has: (c) => c.y > 1.05 && c.x > 0.15 && Math.abs(c.z) < 0.3 },
};
for (const build of ['big', 'huge', 'stone', 'ghost'] as const) HEADS[build] = HEADS.person;
const box = new Box3();
/**
 * Writes down for each point whom it goes along with. A head and everything on it are one piece, and so is
 * anything pinned. The rest is soft: each point moves by itself. `by` is how much larger the model will be made.
 */
export function settle(parts: Part[], build: Build, by = 1, kind = ''): Part[] {
  const head = HEADS[build];
  const walks = ['person', 'big', 'huge', 'stone', 'egg', 'brute', 'stilts'].includes(build);
  for (const [g] of parts) {
    const p = g.getAttribute('position');
    const c = box.setFromBufferAttribute(p as BufferAttribute).getCenter(V(0, 0, 0));
    const size = box.getSize(V(0, 0, 0));
    const { min, max } = box;
    let about = g.userData.about as Vector3 | undefined;
    if (!about && head?.has(c)) about = head.about;
    // Teeth go with their own jaw, and whatever hangs under a drone looks about with it.
    if (build === 'plant' && c.x > 0.2 && Math.max(size.x, size.y, size.z) < 0.26) about ??= c;
    if (build === 'drone' && max.y < 0.88) about ??= V(0, 0.6, 0);
    const to = new Float32Array(p.count * 3);
    // Legs pull one way each. A leg or a boot belongs to one of them, and cloth across both is pulled gently from side to side.
    const low = walks && min.y < 0.75;
    const apart = Math.min(Math.abs(min.z), Math.abs(max.z)) < 0.035 && Math.max(size.x, size.z) > Math.max(0.24, size.y / 1.5) && c.y > 0.3;
    const across = low && (Math.abs(c.z) < 0.04 || apart);
    const s = Math.sign(c.z);
    // Broad parts belong to an arm or to the body, never to both.
    const side = (z: number) =>
      build === 'brute' && Math.abs(c.z) > 0.36 ? s * Math.max(0.45, z * s)
      : build === 'brute' && Math.abs(z) > 0.33 ? Math.sign(z) * 0.33
      : low && max.y < 0.9 && Math.abs(c.z) > 0.05 ? s * Math.max(0.065, z * s)
      : z;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      to[i * 3] = (about ? about.x : p.getX(i)) * by;
      to[i * 3 + 1] = (about ? about.y : build === 'egg' && c.y > 0.36 ? Math.max(0.46, y) : y) * by;
      to[i * 3 + 2] = (about ? about.z : across ? p.getZ(i) * 0.25 : side(p.getZ(i))) * by;
    }
    g.setAttribute('about', new BufferAttribute(to, 3));
  }
  if (rig.on) bind(parts, build, by, kind);
  return parts;
}

/** A person in armour. `lean` is how far forward they stoop. */
export function soldier({ suit, plate, trim, light, hands, hunched = 0 }: { suit: string; plate: string; trim: string; light: string; hands: Part[]; hunched?: number }): Part[] {
  const cloth: Stuff = [suit, 0.9, 0, 0, 0.9];
  const armour: Stuff = [plate, 0.48, 0.35, 0, 0.55];
  const accent: Stuff = [trim, 0.5, 0.3, 0, 0.6];
  const legs: Part[] = [1, -1].flatMap((s): Part[] => [
    [limb(V(-0.01, 0.68, 0.1 * s), V(0.05, 0.4, 0.13 * s), 0.078), cloth],
    [limb(V(0.05, 0.4, 0.13 * s), V(-0.02, 0.13, 0.14 * s), 0.058), cloth],
    [slab(0.09, 0.2, 0.13, 0.075, 0.56, 0.13 * s, 0.03), armour],
    [ball(0.062, 0.095, 0.4, 0.135 * s, [0.8, 1, 1]), accent],
    [slab(0.09, 0.22, 0.125, 0.035, 0.25, 0.14 * s, 0.03), armour],
    [slab(0.25, 0.09, 0.115, 0.045, 0.055, 0.14 * s, 0.035), RUBBER],
    [slab(0.09, 0.05, 0.12, 0.13, 0.09, 0.14 * s, 0.02), armour],
  ]);
  const top: Part[] = [
    [slab(0.2, 0.3, 0.29, -0.01, 0.92, 0, 0.09), cloth],
    // Chest, belly, back.
    [slab(0.17, 0.22, 0.36, 0.06, 1.03, 0, 0.07), armour],
    [slab(0.05, 0.12, 0.13, 0.145, 1.05, 0.085, 0.02), accent],
    [slab(0.05, 0.12, 0.13, 0.145, 1.05, -0.085, 0.02), accent],
    [slab(0.13, 0.07, 0.25, 0.075, 0.88, 0, 0.03), armour],
    [slab(0.12, 0.06, 0.24, 0.07, 0.81, 0, 0.03), armour],
    [slab(0.17, 0.34, 0.29, -0.17, 0.99, 0, 0.05), GUNMETAL],
    [taper(V(-0.27, 0.85, 0.08), V(-0.27, 1.14, 0.08), 0.05, 0.05, 14), accent],
    [taper(V(-0.27, 0.85, -0.08), V(-0.27, 1.14, -0.08), 0.05, 0.05, 14), accent],
    [plain(0.01, 0.03, 0.1, 0.172, 0.985, 0), glow(light, 4)],
    // Head: helmet, visor, jaw, ear pieces.
    [taper(V(0, 1.12, 0), V(0.02, 1.24, 0), 0.07, 0.06), cloth],
    [ball(0.135, 0.02, 1.34, 0, [1.08, 1.05, 0.95]), armour],
    [ball(0.118, 0.062, 1.335, 0, [1, 0.72, 0.94]), ['#0b0f12', 0.06, 0.9, 0, 0]],
    [slab(0.09, 0.055, 0.15, 0.115, 1.255, 0, 0.025), GUNMETAL],
    [slab(0.24, 0.025, 0.05, 0.01, 1.475, 0, 0.012), accent],
    ...[1, -1].flatMap((s): Part[] => [
      [taper(V(0, 1.33, 0.115 * s), V(0, 1.33, 0.15 * s), 0.045, 0.038, 14), GUNMETAL],
      [ball(0.1, 0, 1.14, 0.225 * s, [1, 0.85, 0.95]), armour],
      [slab(0.17, 0.03, 0.12, 0, 1.185, 0.235 * s, 0.014), accent],
      [plain(0.1, 0.011, 0.01, 0.045, 1.38, 0.112 * s), glow(light, 3)],
    ]),
  ];
  const belt: Part[] = [
    [slab(0.23, 0.07, 0.3, 0, 0.74, 0, 0.03), LEATHER],
    ...[0.1, 0, -0.1].map((z): Part => [slab(0.06, 0.09, 0.075, 0.12, 0.72, z, 0.015), RUBBER]),
  ];
  if (hunched) for (const [g] of top) g.applyMatrix4(new Matrix4().makeTranslation(0, 0.75, 0).multiply(new Matrix4().makeRotationZ(-hunched)).multiply(new Matrix4().makeTranslation(0, -0.75, 0)));
  return [...legs, ...belt, ...top, ...hands];
}
/** An arm from the shoulder, by way of the elbow, to a gloved hand. */
export const arm = (suit: string, plate: string, from: Vector3, elbow: Vector3, to: Vector3): Part[] => [
  ...limbs([[limb(from, elbow, 0.052), [suit, 0.9, 0, 0, 0.9]],
    [limb(elbow, to, 0.042), [suit, 0.9, 0, 0, 0.9]],
    [limb(elbow.clone().lerp(to, 0.2), elbow.clone().lerp(to, 0.7), 0.055), [plate, 0.48, 0.35, 0, 0.55]]], from, elbow, to),
  ...limbs([[ball(0.05, to.x, to.y, to.z), RUBBER]], from, elbow, to, true),
];

/** Living things are lumpy: a ball pushed about, with ridges across it. */
export function flesh(r: number, x: number, y: number, z: number, s: [number, number, number], ridges = 0, detail = 32): BufferGeometry {
  const g = new SphereGeometry(r, detail, Math.round(detail * 0.7)).scale(...s);
  const p = g.getAttribute('position');
  const n = V(0, 0, 0);
  const v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    n.copy(v).normalize();
    const lump = Math.sin(v.x * 17 + 1) * Math.sin(v.y * 15 + 2) * Math.sin(v.z * 19 + 3) * r * 0.09;
    const ridge = ridges ? Math.abs(Math.sin(v.x * ridges)) * r * 0.13 * Math.max(0, n.y + 0.3) : 0;
    v.addScaledVector(n, lump + ridge);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return at(g, x, y, z);
}

function crawler(skin: string, belly: string, shell: string, eyes: string, long: boolean): Part[] {
  const hide: Stuff = [skin, 0.5, 0, 0, 2.2];
  const soft: Stuff = [belly, 0.55, 0, 0, 2];
  const plate: Stuff = [shell, 0.36, 0.15, 0, 1.3];
  const y = long ? 0.29 : 0.35;
  const wide = long ? 0.82 : 1;
  const parts: Part[] = [
    [flesh(0.25, -0.22, y, 0, [1.35, 0.78, wide], 16, 40), hide],
    [flesh(0.19, 0.13, y + 0.02, 0, [1.05, 0.85, wide], 18), hide],
    [flesh(0.21, -0.1, y - 0.07, 0, [1.7, 0.6, wide * 0.85]), soft],
    [flesh(0.14, 0.38, y + 0.02, 0, [1.25, 0.82, 0.95]), hide],
    [flesh(0.09, 0.51, y - 0.03, 0, [1.1, 0.7, 1.1], 0, 20), soft],
    // Overlapping plates down the back.
    ...[-0.44, -0.3, -0.16, -0.02, 0.12].map((x, i): Part => [at(new SphereGeometry(0.17 - Math.abs(i - 2) * 0.018, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4).scale(0.62, 0.75, wide * 1.15).rotateZ(0.28), x, y + 0.075, 0), plate]),
    ...[-0.36, -0.22, -0.08, 0.06].map((x, i): Part => [taper(V(x, y + 0.16, 0), V(x - 0.09, y + 0.31 - i * 0.012, 0), 0.026, 0.002, 7), BONE]),
  ];
  for (const s of [1, -1]) {
    for (const [i, x] of [-0.3, -0.06, 0.16].entries()) {
      const swing = [-0.14, -0.02, 0.14][i]!;
      const hip = V(x, y - 0.03, 0.17 * s * wide);
      const knee = V(x + swing * 0.6, y + 0.17, (long ? 0.4 : 0.38) * s);
      const foot = V(x + swing * 1.5, 0.02, (long ? 0.58 : 0.52) * s);
      const shin = knee.clone().lerp(foot, 0.45).add(V(0, 0.03, 0.03 * s));
      parts.push([taper(hip, knee, 0.052, 0.032, 9), hide], [ball(0.036, knee.x, knee.y, knee.z, [1, 1, 1], 12), plate], [taper(knee, shin, 0.032, 0.022, 8), plate], [taper(shin, foot, 0.022, 0.003, 8), BONE]);
    }
    // Two pairs of eyes, and pincers.
    parts.push([ball(0.026, 0.49, y + 0.075, 0.062 * s, [1, 1, 1], 12), glow(eyes, 5)], [ball(0.017, 0.525, y + 0.045, 0.088 * s, [1, 1, 1], 12), glow(eyes, 5)]);
    const root = V(0.54, y - 0.04, 0.07 * s);
    const bend = V(0.66, y - 0.05, 0.105 * s);
    parts.push([taper(root, bend, 0.03, 0.022, 8), plate], [taper(bend, V(0.76, y - 0.08, 0.02 * s), 0.022, 0.002, 8), BONE]);
    if (!long) parts.push([taper(V(0.36, y + 0.1, 0.08 * s), V(0.46, y + 0.22, 0.14 * s), 0.035, 0.022, 8), BONE], [taper(V(0.46, y + 0.22, 0.14 * s), V(0.62, y + 0.27, 0.12 * s), 0.022, 0.002, 8), BONE]);
  }
  if (long) {
    const tail = [V(-0.5, y, 0), V(-0.68, y + 0.1, 0.02), V(-0.8, y + 0.28, 0.03), V(-0.76, y + 0.47, 0.02), V(-0.6, y + 0.55, 0)];
    for (let i = 1; i < tail.length; i++) parts.push([taper(tail[i - 1]!, tail[i]!, 0.08 - i * 0.013, 0.068 - i * 0.013, 10), hide], [ball(0.074 - i * 0.012, tail[i]!.x, tail[i]!.y, tail[i]!.z, [1, 1, 1], 12), plate]);
    parts.push([taper(tail[4]!, V(-0.43, y + 0.44, 0), 0.03, 0.002, 8), BONE]);
  }
  return parts;
}

function brute(): Part[] {
  const hide: Stuff = ['#54303a', 0.55, 0, 0, 2.6];
  const soft: Stuff = ['#6e4844', 0.6, 0, 0, 2.2];
  const plate: Stuff = ['#1f191d', 0.42, 0.15, 0, 1.4];
  const parts: Part[] = [
    [flesh(0.36, -0.02, 0.78, 0, [0.88, 1.05, 1.05], 0, 48), hide],
    [flesh(0.27, 0.1, 0.72, 0, [0.95, 1.1, 1.05]), soft],
    [flesh(0.33, -0.05, 1.08, 0, [0.9, 0.75, 1.35], 11, 48), hide],
    [flesh(0.16, 0.13, 1.1, 0.13, [0.8, 0.8, 1]), hide],
    [flesh(0.16, 0.13, 1.1, -0.13, [0.8, 0.8, 1]), hide],
    [flesh(0.15, 0.28, 1.22, 0, [1.05, 0.95, 0.95]), hide],
    [flesh(0.115, 0.36, 1.13, 0, [1.05, 0.65, 1.1], 0, 20), soft],
    [at(new SphereGeometry(0.15, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.6).scale(1.05, 0.8, 1), 0.25, 1.265, 0), plate],
    ...[0, 1, 2, 3].map((i): Part => [at(new SphereGeometry(0.21 - i * 0.02, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4).scale(0.7, 0.8, 1.3).rotateZ(0.7 + i * 0.25), -0.2 - i * 0.045, 1.16 - i * 0.15, 0), plate]),
    ...[0, 1, 2, 3].map((i): Part => [taper(V(-0.27 - i * 0.05, 1.27 - i * 0.16, 0), V(-0.46 - i * 0.04, 1.42 - i * 0.18, 0), 0.045, 0.003, 7), BONE]),
  ];
  for (const s of [1, -1]) {
    parts.push(
      [flesh(0.19, 0, 1.12, 0.4 * s, [1, 1, 0.95]), hide],
      [at(new SphereGeometry(0.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.3), 0, 1.13, 0.41 * s), plate],
      [taper(V(0, 1.1, 0.42 * s), V(0.1, 0.78, 0.53 * s), 0.13, 0.1, 14), hide],
      [flesh(0.13, 0.11, 0.77, 0.53 * s, [1, 1, 1], 0, 20), hide],
      [taper(V(0.11, 0.77, 0.53 * s), V(0.27, 0.46, 0.5 * s), 0.115, 0.145, 14), hide],
      [flesh(0.17, 0.31, 0.38, 0.49 * s, [1.05, 0.95, 0.9]), soft],
      [slab(0.2, 0.2, 0.05, 0.19, 0.6, 0.63 * s, 0.02), plate],
      [flesh(0.18, 0, 0.42, 0.2 * s, [1, 1.15, 0.9]), hide],
      [taper(V(0.02, 0.36, 0.21 * s), V(-0.01, 0.06, 0.23 * s), 0.12, 0.1, 14), hide],
      [flesh(0.13, 0.05, 0.07, 0.23 * s, [1.3, 0.55, 1], 0, 20), plate],
      [taper(V(0.27, 1.31, 0.1 * s), V(0.34, 1.45, 0.24 * s), 0.055, 0.038, 9), BONE],
      [taper(V(0.34, 1.45, 0.24 * s), V(0.52, 1.56, 0.21 * s), 0.038, 0.003, 9), BONE],
      [taper(V(0.44, 1.1, 0.07 * s), V(0.5, 1.2, 0.09 * s), 0.018, 0.002, 7), BONE],
      [ball(0.022, 0.415, 1.235, 0.058 * s, [1, 0.7, 1], 12), glow('#ffb02e', 6)],
    );
    for (const f of [-0.06, 0.02, 0.1]) parts.push([taper(V(0.42, 0.34, (0.45 + f) * s), V(0.51, 0.24, (0.45 + f) * s), 0.034, 0.006, 8), BONE]);
    for (const f of [-0.06, 0.06]) parts.push([taper(V(0.17, 0.05, (0.23 + f) * s), V(0.27, 0.01, (0.23 + f) * s), 0.028, 0.003, 7), BONE]);
  }
  return parts;
}

/** The player with these in hand: `long` guns are held lower, and an upright blade has its edge ahead. */
function armed(melee: Part[], gun: Part[], long: boolean, upright: boolean): Part[] {
  const [suit, plate] = ['#2f2e2c', '#8c4524'];
  return soldier({ suit, plate, trim: '#a39b8a', light: '#7fe9ff', hands: inHands(suit, plate, melee, gun, long, upright) });
}
const inHands = (suit: string, plate: string, melee: Part[], gun: Part[], long: boolean, upright: boolean): Part[] => [
  ...arm(suit, plate, V(0, 1.12, 0.25), V(0.08, 0.88, 0.33), V(0.32, long ? 0.86 : 0.98, 0.24)),
  ...arm(suit, plate, V(0, 1.12, -0.25), V(0.04, 0.86, -0.35), V(0.3, 0.88, -0.33)),
  ...held(gun, posed(0.33, long ? 0.88 : 1.03, 0.24, long ? 0.1 : 0)),
  ...held(melee, posed(0.32, 0.88, -0.33, upright ? 0.9 : 0.35)),
];
/** Only the player's arms and what is in them, which is all that decides where their joints are. */
export const armsOf = (melee: MeleeKind, gun: GunKind): Part[] => inHands('#000', '#000', MELEE_PARTS[melee](), GUN_PARTS[gun](), gun === 'shotgun', melee === 'axe');
/** With weapons that are not in the game yet: only for the page in `animations/`. */
export const realWith = (key: string, melee: (() => Part[]) | null, gun: (() => Part[]) | null) =>
  kept(`with ${key}`, () => settle(armed((melee ?? MELEE_PARTS.sword)(), (gun ?? GUN_PARTS.handgun)(), !!gun, false), 'person'));

function person(look: 'player' | Nature, melee: MeleeKind, gun: GunKind): Part[] {
  if (look === 'player') return armed(MELEE_PARTS[melee](), GUN_PARTS[gun](), gun === 'shotgun', melee === 'axe');
  const sniper = look === 'marksman';
  const [suit, plate] = sniper ? ['#1e2329', '#46525f'] : ['#201e1a', '#3b3934'];
  return soldier({ suit, plate, trim: sniper ? '#8a2f35' : '#c26a22', light: sniper ? '#ff3b46' : '#ff9a2e', hunched: sniper ? 0 : 0.22, hands: sniper
    ? [
        ...arm(suit, plate, V(0, 1.12, 0.25), V(0.1, 0.9, 0.28), V(0.26, 1.0, 0.12)),
        ...arm(suit, plate, V(0, 1.12, -0.25), V(0.24, 0.93, -0.2), V(0.56, 1.06, 0.06)),
        ...held(GUN_PARTS.rifle(), posed(0.26, 1.07, 0.11)),
      ]
    : [
        ...arm(suit, plate, V(0.08, 1.08, 0.25), V(0.12, 0.84, 0.32), V(0.36, 0.84, 0.16)),
        ...arm(suit, plate, V(0.08, 1.08, -0.25), V(0.24, 0.83, -0.26), V(0.52, 0.87, 0.06)),
        ...held(GUN_PARTS.carbine(), posed(0.37, 0.9, 0.14)),
      ] });
}

const cache = new Map<string, BufferGeometry>();
export const kept = (key: string, make: () => Part[]) => cache.get(key) ?? atOnce(keeping(key, make));
export function* keeping(key: string, make: () => Part[]): Steps<BufferGeometry> {
  const old = cache.get(key);
  if (old) return old;
  const parts = make();
  yield;
  const g = yield* forging(parts);
  cache.set(key, g);
  return g;
}
export const unitParts = (look: 'player' | Nature, melee: MeleeKind = 'sword', gun: GunKind = 'handgun'): Part[] =>
  look === 'charger' ? settle(crawler('#4a5228', '#77704a', '#23260f', '#ff9a1e', false), 'crawler', 1, 'crawler 0')
  : look === 'flanker' ? settle(crawler('#264541', '#5a7268', '#10211f', '#4dffe0', true), 'crawler', 1, 'crawler 1')
  : look === 'smasher' ? settle(brute(), 'brute')
  : settle(person(look, melee, gun), 'person');
/** Whatever stands in for the player, their weapons and the troopers: `body/index.ts` puts it here. */
export const newer: { trooper?: (nature: 'marksman' | 'hunter', number: number) => Steps<BufferGeometry>; unit?: (melee: MeleeKind, gun: GunKind) => BufferGeometry; weapon?: (kind: MeleeKind | GunKind | 'grenade') => BufferGeometry } = {};
const isTrooper = (look: 'player' | Nature) => look === 'marksman' || look === 'hunter';
export const realUnit = (look: 'player' | Nature, melee: MeleeKind = 'sword', gun: GunKind = 'handgun') =>
  look === 'player' && newer.unit ? newer.unit(melee, gun) : kept(look === 'player' ? `player ${melee} ${gun}` : look, () => unitParts(look, melee, gun));
/** `number` is the one beside its name: not all troopers wear the same. */
export const unitSteps = (look: Nature, number = 0): Steps<BufferGeometry> => (newer.trooper && isTrooper(look) ? newer.trooper(look as 'marksman', number) : keeping(look, () => unitParts(look)));
export const foeUnit = (look: Nature, number = 0): BufferGeometry => atOnce(unitSteps(look, number));

/** A weapon by itself, for looking at. */
export const realWeapon = (kind: MeleeKind | GunKind | 'grenade') =>
  newer.weapon?.(kind) ?? kept(`weapon ${kind}`, () => (kind === 'grenade' ? grenadeParts() : kind in MELEE_PARTS ? MELEE_PARTS[kind as MeleeKind]() : GUN_PARTS[kind as GunKind]()));

/** A frame of bars round a box. */
export const frame = (w: number, h: number, d: number, bar: number, stuff: Stuff, y0 = 0): Part[] => [
  ...[-1, 1].flatMap((sx) => [-1, 1].map((sz): Part => [slab(bar, h - 0.012, bar, (sx * (w - bar)) / 2, y0 + h / 2, (sz * (d - bar)) / 2, 0.012), stuff])),
  ...[y0 + bar / 2, y0 + h - bar / 2].flatMap((y) => [-1, 1].flatMap((s): Part[] => [
    [slab(w - 0.008, bar, bar, 0, y, (s * (d - bar - 0.008)) / 2, 0.012), stuff],
    [slab(bar, bar - 0.006, d - 0.016, (s * (w - bar - 0.014)) / 2, y, 0, 0.012), stuff],
  ])),
];
export const PROPS = {
  crate: (): Part[] => [
    [slab(0.78, 0.56, 0.78, 0, 0.31, 0, 0.02), ['#7a6238', 0.72, 0.25, 0, 0.8]],
    ...frame(0.88, 0.64, 0.88, 0.075, EDGE),
    ...[-1, 1].flatMap((s): Part[] => [
      [slab(0.36, 0.17, 0.02, 0, 0.34, 0.395 * s, 0.008), ['#b8ad94', 0.65, 0.1, 0, 0.6]],
      [slab(0.02, 0.05, 0.22, 0.4 * s, 0.42, 0, 0.008), STEEL],
    ]),
    [slab(0.3, 0.02, 0.08, 0, 0.6, 0, 0.01), STEEL],
  ],
  tall: (): Part[] => [
    [slab(0.8, 1.24, 0.8, 0, 0.66, 0, 0.02), ['#56636f', 0.5, 0.6, 0, 0.6]],
    ...frame(0.88, 1.34, 0.88, 0.07, GUNMETAL),
    ...[-1, 1].flatMap((s): Part[] => [
      ...[0.36, 0.68].map((y): Part => [plain(0.56, 0.03, 0.03, 0, y, 0.4 * s), GUNMETAL]),
      ...[0.98, 1.03, 1.08].map((y): Part => [plain(0.4, 0.02, 0.02, 0, y, 0.405 * s), RUBBER]),
      [slab(0.05, 0.16, 0.03, 0.26, 0.52, 0.41 * s, 0.01), STEEL],
      [plain(0.08, 0.02, 0.012, -0.24, 0.86, 0.405 * s), glow('#ff9a2e', 4)],
    ]),
  ],
  /** Mostly white, because the view colours it by what is inside. */
  barrel: (): Part[] => [
    [taper(V(0, 0.03, 0), V(0, 0.76, 0), 0.28, 0.28, 28), ['#ffffff', 0.5, 0.35, 0, 0.7]],
    ...[0.04, 0.28, 0.52, 0.75].map((y): Part => [at(new TorusGeometry(0.285, 0.02, 8, 32).rotateX(Math.PI / 2), 0, y, 0), EDGE]),
    [taper(V(0, 0.75, 0), V(0, 0.765, 0), 0.25, 0.25, 28), EDGE],
    [taper(V(0.13, 0.76, 0), V(0.13, 0.8, 0), 0.045, 0.045, 12), STEEL],
    [slab(0.02, 0.15, 0.22, 0.272, 0.4, 0, 0.008), ['#1c1a14', 0.6, 0, 0, 0.2]],
    [plain(0.012, 0.045, 0.17, 0.284, 0.4, 0), glow('#ffb02e', 1.5)],
  ],
  loose: (): Part[] => [
    [slab(0.7, 0.5, 0.7, 0, 0.36, 0, 0.03), ['#2f6f9c', 0.5, 0.45, 0, 0.6]],
    ...frame(0.8, 0.58, 0.8, 0.07, ['#c99a2e', 0.5, 0.4, 0, 0.6], 0.08),
    ...[-1, 1].flatMap((x) => [-1, 1].map((z): Part => [ball(0.05, x * 0.3, 0.05, z * 0.3, [1, 1, 1], 12), RUBBER])),
  ],
  mirror: (): Part[] => [
    [taper(V(0, 0, 0), V(0, 0.1, 0), 0.3, 0.24, 24), GUNMETAL],
    [slab(1.02, 0.74, 0.07, 0, 0.5, 0, 0.02), ['#8d6a3a', 0.35, 0.9, 0, 0.3]],
    [plain(0.9, 0.62, 0.09, 0, 0.5, 0), ['#f2f8ff', 0.03, 1, 0, 0]],
  ],
  /** White light, because the view colours it by whether the beam has arrived. The plate's is the same. */
  lamp: (): Part[] => [
    [slab(0.5, 0.12, 0.3, 0, 0.06, 0, 0.03), GUNMETAL],
    [slab(0.12, 0.3, 0.12, 0, 0.25, 0, 0.02), EDGE],
    [ball(0.17, 0, 0.5, 0), glow('#ffffff', 1.2)],
    ...[0, 1, 2].map((i): Part => [at(new TorusGeometry(0.19, 0.012, 6, 24).rotateY((i * Math.PI) / 3), 0, 0.5, 0), GUNMETAL]),
  ],
  plate: (): Part[] => [
    [slab(0.84, 0.04, 0.84, 0, 0.02, 0, 0.015), GUNMETAL],
    ...[[0.72, 0.03, 0, 0.35], [0.72, 0.03, 0, -0.35], [0.03, 0.72, 0.35, 0], [0.03, 0.72, -0.35, 0]].map(([w, d, x, z]): Part => [plain(w!, 0.012, d!, x!, x ? 0.0435 : 0.042, z!), glow('#ffffff', 1.2)]),
  ],
  medCell: (): Part[] => [
    [slab(0.36, 0.16, 0.26, 0, 0.09, 0, 0.04), ['#d9dcd6', 0.45, 0.1, 0, 0.4]],
    [slab(0.37, 0.025, 0.27, 0, 0.1, 0, 0.01), GUNMETAL],
    [plain(0.15, 0.012, 0.05, 0, 0.172, 0), glow('#4fff7a', 3)],
    [plain(0.05, 0.012, 0.15, 0, 0.1735, 0), glow('#4fff7a', 3)],
    [slab(0.12, 0.03, 0.03, 0, 0.19, 0.12, 0.01), STEEL],
  ],
  /** Under a weapon on show. */
  stand: (): Part[] => [
    [taper(V(0, 0, 0), V(0, 0.07, 0), 0.4, 0.36, 32), GUNMETAL],
    [at(new TorusGeometry(0.33, 0.012, 6, 40).rotateX(Math.PI / 2), 0, 0.072, 0), glow('#7fe9ff', 3)],
  ],
  door: (): Part[] => [
    ...[-0.5, 0.5].flatMap((z): Part[] => [
      [slab(0.16, 1.12, 0.97, 0, 0.56, z, 0.02), ['#6b2f1c', 0.5, 0.55, 0, 0.8]],
      [slab(0.2, 0.42, 0.7, 0, 0.72, z, 0.03), ['#7d3a22', 0.5, 0.5, 0, 0.7]],
      [slab(0.2, 0.12, 0.8, 0, 0.26, z, 0.02), GUNMETAL],
    ]),
    [plain(0.19, 0.05, 1.7, 0, 0.42, 0), glow('#ff9a2e', 2)],
  ],
};
export type Prop = keyof typeof PROPS | 'broken' | 'wreck';

export const NOISE = `
float hash31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float noise3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float grit(vec3 p){ return noise3(p)*.55+noise3(p*2.3+7.)*.3+noise3(p*5.1+3.)*.15; }`;

/** Reads what each point is made of, and adds dirt, wear and small bumps, so that nothing looks like clean plastic. */
export function realMaterial(options: ConstructorParameters<typeof MeshStandardMaterial>[0] = {}): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...options });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 surface; varying vec4 vSurface; varying vec3 vSpot;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vSurface = surface; vSpot = position;
#ifdef USE_INSTANCING
vSpot += instanceMatrix[3].xyz * 1.37;
#endif`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vSurface; varying vec3 vSpot;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float dirt = grit(vSpot * 3.1);
float wear = grit(vSpot * vec3(23., 9., 23.) + 11.);
if (vSurface.z == 0.) diffuseColor.rgb *= mix(vSurface.w < .4 ? .6 : .34, 1.12, smoothstep(.25, .72, dirt)) * mix(.75, 1.12, wear);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * vSurface.x + (dirt - .5) * -.45 + (wear - .5) * .25, .04, 1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vSurface.y * smoothstep(.15, .5, dirt);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
float rugged = abs(vSurface.w);
if (rugged > 0.) {
  vec3 at = vSpot * 26.;
  // Too small to see from here: fade out rather than sparkle.
  float seen = 1. - smoothstep(.25, 1.1, length(fwidth(at)));
  float bump = (grit(at) * seen + grit(vSpot * 9.) * 1.6) * rugged * .011;
  // Hide has wrinkles and pores as well.
  if (rugged > 1.5) bump += abs(noise3(vSpot * vec3(38., 30., 34.)) - .5) * .02 * seen;
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float d = dot(sx, r1);
  normal = normalize(abs(d) * normal - sign(d) * (dFdx(bump) * r1 + dFdy(bump) * r2));
}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;\ntotalEmissiveRadiance += vColor.rgb * vSurface.z;');
  };
  return m;
}
/** Half the width, the full height and half the depth of the part of a shape above `from`. */
export function sizeAbove(g: BufferGeometry, from: number): Vector3 {
  const at = g.getAttribute('position');
  const size = new Vector3();
  for (let i = 0; i < at.count; i++) if (at.getY(i) > from) size.set(Math.max(size.x, Math.abs(at.getX(i))), Math.max(size.y, at.getY(i)), Math.max(size.z, Math.abs(at.getZ(i))));
  return size;
}
/** Makes the upper half see-through, except along the edges, as far as the attribute `clear` says for each. `frame` is half as wide, as high and half as deep as what it is on. */
export function clearTop(m: MeshStandardMaterial, frame: Vector3): MeshStandardMaterial {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, renderer) => {
    before.call(m, s, renderer);
    s.uniforms.frame = { value: frame };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float clear; varying float vClear; varying vec3 vInside;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvInside = position; vClear = clear;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vClear; varying vec3 vInside; uniform vec3 frame;').replace('#include <opaque_fragment>', `#include <opaque_fragment>
// How far in from the sides and the top. Two of them are small only along an edge.
vec3 deep = vec3(frame.x - abs(vInside.x), frame.z - abs(vInside.z), frame.y - vInside.y);
float second = max(min(deep.x, deep.y), min(max(deep.x, deep.y), deep.z));
float rim = 1. - smoothstep(.05, .08, second);
gl_FragColor.a *= mix(1., mix(.4, .95, rim), smoothstep(.5, .72, vInside.y) * vClear);`);
  };
  m.customProgramCacheKey = () => 'clear';
  return m;
}
/** A soft round spot. Dark where things stand, bright round lamps. */
export function spot(inner: string, solid = 0): CanvasTexture {
  const el = document.createElement('canvas');
  el.width = el.height = 64;
  const c = el.getContext('2d')!;
  const g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(solid, inner);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new CanvasTexture(el);
}
/** Marks a tile with light: a bright rim and a faint middle. It covers what is below as much as it shines, or every colour would turn white on a white floor. */
export function haloMaterial(): MeshBasicMaterial {
  const el = document.createElement('canvas');
  el.width = el.height = 64;
  const c = el.getContext('2d')!;
  c.fillStyle = '#000';
  c.fillRect(0, 0, 64, 64);
  c.fillStyle = '#6a6a6a';
  c.fillRect(3, 3, 58, 58);
  c.strokeStyle = '#fff';
  c.lineWidth = 3;
  c.strokeRect(4.5, 4.5, 55, 55);
  const material = new MeshBasicMaterial({ map: new CanvasTexture(el), blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, transparent: true, depthWrite: false, toneMapped: false });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\n  gl_FragColor.a = 0.65 * max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));');
  };
  return material;
}
/** Light falling from a lamp. */
export const shaftGeometry = () => {
  const g = new ConeGeometry(1, 1, 20, 1, true).translate(0, -0.5, 0);
  const p = g.getAttribute('position');
  // Fades out towards the floor.
  g.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: p.count }, (_, i) => Array(3).fill(p.getY(i) > -0.5 ? 1 : 0)).flat()), 3));
  return g;
};