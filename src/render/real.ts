/** The gritty look: worn metal, wet hide and lamps, all made in code. Used in the testing area while it is being tried out. */
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CustomBlending,
  CylinderGeometry,
  ExtrudeGeometry,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dice } from '../engine/random';
import type { GunKind, MeleeKind, Nature } from '../engine/types';

/** Which floor, walls and lights, by number. 'all' shows one of each side by side. */
export interface Look {
  floor: number | 'all';
  wall: number | 'all';
  light: number | 'all';
}
export const FLOORS = ['Deck plates', 'Grating', 'Rubber studs', 'Concrete', 'White tiles', 'Rusted plates'];
export const WALLS = ['Hull panels', 'Pipes', 'Ribs', 'Windows', 'Clean lab', 'Rusted plates'];
export const LIGHTS = ['Furnace', 'Warm strips', 'Cold strips', 'Red alert', 'Toxic', 'Violet'];
/** Lamp colour, how strong, the colour and strength of the light from above, and how much the room lights itself. */
const MOODS: { lamp: string; power: number; sky: string; sun: number; air: number }[] = [
  { lamp: '#ff7a3d', power: 13, sky: '#a9c8ff', sun: 1.66, air: 0.32 },
  { lamp: '#ffd9a0', power: 13, sky: '#ffe6c4', sun: 1.87, air: 0.36 },
  { lamp: '#cfe6ff', power: 13, sky: '#dcebff', sun: 1.87, air: 0.40 },
  { lamp: '#ff2a22', power: 20, sky: '#8fa3c8', sun: 1.08, air: 0.23 },
  { lamp: '#8dff5a', power: 11, sky: '#c4e8c0', sun: 1.37, air: 0.29 },
  { lamp: '#a45cff', power: 20, sky: '#9fd0ff', sun: 1.37, air: 0.29 },
];
/** A wall section with a lamp on it is two tiles wide. */
export const SECTION = 2;
export const pick = (choice: number | 'all', section: number, count: number) => (choice === 'all' ? section % count : choice);
export const lampsOf = (look: Look, sections: number) => Array.from({ length: sections }, (_, i) => MOODS[pick(look.light, i, MOODS.length)]!);
/** With one of each lamp, the light from above is neutral. */
export const moodOf = (look: Look) => MOODS[look.light === 'all' ? 2 : look.light]!;

/** Colour, roughness, metalness, glow, and how bumpy. */
type Stuff = [color: string, rough: number, metal: number, glow: number, bump: number];
type Part = [geometry: BufferGeometry, stuff: Stuff];
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const matrix = new Matrix4();

const GUNMETAL: Stuff = ['#2b2f33', 0.42, 0.85, 0, 0.25];
const STEEL: Stuff = ['#8b9299', 0.32, 0.95, 0, 0.2];
const EDGE: Stuff = ['#3c4247', 0.5, 0.8, 0, 0.4];
const RUBBER: Stuff = ['#17191b', 0.85, 0, 0, 0.3];
const LEATHER: Stuff = ['#3a2c20', 0.75, 0, 0, 0.5];
const BONE: Stuff = ['#a3916a', 0.55, 0, 0, 1];
/** Much brighter than this and the colour burns out to white. */
const glow = (color: string, much = 3): Stuff => [color, 0.4, 0, 0.5 + much * 0.28, 0];

/** Joins parts into one model, with what each is made of stored in its points, so that it costs one draw call. */
function forge(parts: Part[]): BufferGeometry {
  const color = new Color();
  const made = parts.map(([geometry, [hex, rough, metal, shine, bump]]) => {
    const n = geometry.getAttribute('position').count;
    if (!geometry.index) geometry.setIndex([...Array(n).keys()]);
    color.set(hex);
    const colors = new Float32Array(n * 3);
    const surface = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      color.toArray(colors, i * 3);
      surface.set([rough, metal, shine, bump], i * 4);
    }
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    geometry.setAttribute('surface', new BufferAttribute(surface, 4));
    geometry.deleteAttribute('uv');
    geometry.morphAttributes = {};
    geometry.clearGroups();
    return geometry;
  });
  const merged = mergeGeometries(made);
  for (const g of made) g.dispose();
  return merged;
}

const at = <G extends BufferGeometry>(g: G, x: number, y: number, z: number): G => g.translate(x, y, z) as G;
/** A box with rounded edges, which catch the light the way real ones do. */
const slab = (w: number, h: number, d: number, x: number, y: number, z: number, r = 0.02) => at(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), x, y, z);
const plain = (w: number, h: number, d: number, x: number, y: number, z: number) => at(new BoxGeometry(w, h, d), x, y, z);
const ball = (r: number, x: number, y: number, z: number, s: [number, number, number] = [1, 1, 1], detail = 24) => at(new SphereGeometry(r, detail, Math.round(detail * 0.7)).scale(...s), x, y, z);
/** From one point to another, rounded or getting thinner. */
function between(g: BufferGeometry, a: Vector3, b: Vector3): BufferGeometry {
  matrix.compose(a.clone().add(b).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1));
  return g.applyMatrix4(matrix);
}
const limb = (a: Vector3, b: Vector3, r: number) => between(new CapsuleGeometry(r, a.distanceTo(b), 4, 12), a, b);
const taper = (a: Vector3, b: Vector3, from: number, to: number, sides = 10) => between(new CylinderGeometry(to, from, a.distanceTo(b), sides), a, b);
/** A flat shape with sharp, bevelled edges. Points are x and y. */
function blade(points: [number, number][], thick: number, bevel: number): BufferGeometry {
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
    [blade([[0.4, 0.04], [0.52, 0.04], [0.6, 0.2], [0.68, 0.25], [0.46, 0.3], [0.24, 0.25], [0.33, 0.2]], 0.014, 0.022), STEEL],
    [blade([[0.42, -0.04], [0.5, -0.04], [0.48, -0.2]], 0.014, 0.01), STEEL],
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
  [taper(V(0, 0.17, 0), V(0, 0.225, 0), 0.03, 0.026), STEEL],
  [slab(0.02, 0.12, 0.03, 0.05, 0.16, 0, 0.008), STEEL],
  [at(new TorusGeometry(0.026, 0.005, 6, 16), -0.05, 0.215, 0), STEEL],
  [ball(0.014, 0, 0.235, 0), glow('#ff3b2a', 6)],
];
const move = (parts: Part[], how: Matrix4): Part[] => parts.map(([g, s]) => [g.applyMatrix4(how), s]);
const posed = (x: number, y: number, z: number, tilt = 0, roll = 0) => new Matrix4().makeRotationZ(tilt).multiply(new Matrix4().makeRotationX(roll)).setPosition(x, y, z);

/** A person in armour. `lean` is how far forward they stoop. */
function soldier({ suit, plate, trim, light, hands, hunched = 0 }: { suit: string; plate: string; trim: string; light: string; hands: Part[]; hunched?: number }): Part[] {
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
const arm = (suit: string, plate: string, from: Vector3, elbow: Vector3, to: Vector3): Part[] => [
  [limb(from, elbow, 0.052), [suit, 0.9, 0, 0, 0.9]],
  [limb(elbow, to, 0.042), [suit, 0.9, 0, 0, 0.9]],
  [limb(elbow.clone().lerp(to, 0.2), elbow.clone().lerp(to, 0.7), 0.055), [plate, 0.48, 0.35, 0, 0.55]],
  [ball(0.05, to.x, to.y, to.z), RUBBER],
];

/** Living things are lumpy: a ball pushed about, with ridges across it. */
function flesh(r: number, x: number, y: number, z: number, s: [number, number, number], ridges = 0, detail = 32): BufferGeometry {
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

function person(look: 'player' | Nature, melee: MeleeKind, gun: GunKind): Part[] {
  if (look === 'player') {
    const [suit, plate] = ['#2f2e2c', '#8c4524'];
    const long = gun === 'shotgun';
    return soldier({ suit, plate, trim: '#a39b8a', light: '#7fe9ff', hands: [
      ...arm(suit, plate, V(0, 1.12, 0.25), V(0.08, 0.88, 0.33), V(0.32, long ? 0.86 : 0.98, 0.24)),
      ...arm(suit, plate, V(0, 1.12, -0.25), V(0.04, 0.86, -0.35), V(0.3, 0.88, -0.33)),
      ...move(GUN_PARTS[gun](), posed(0.33, long ? 0.88 : 1.03, 0.24, long ? 0.1 : 0)),
      ...move(MELEE_PARTS[melee](), posed(0.32, 0.88, -0.33, melee === 'axe' ? 0.9 : 0.35)),
    ] });
  }
  const sniper = look === 'marksman';
  const [suit, plate] = sniper ? ['#1e2329', '#46525f'] : ['#201e1a', '#3b3934'];
  return soldier({ suit, plate, trim: sniper ? '#8a2f35' : '#c26a22', light: sniper ? '#ff3b46' : '#ff9a2e', hunched: sniper ? 0 : 0.22, hands: sniper
    ? [
        ...arm(suit, plate, V(0, 1.12, 0.25), V(0.1, 0.9, 0.28), V(0.26, 1.0, 0.12)),
        ...arm(suit, plate, V(0, 1.12, -0.25), V(0.24, 0.93, -0.2), V(0.56, 1.06, 0.06)),
        ...move(GUN_PARTS.rifle(), posed(0.26, 1.07, 0.11)),
      ]
    : [
        ...arm(suit, plate, V(0.08, 1.08, 0.25), V(0.12, 0.84, 0.32), V(0.36, 0.84, 0.16)),
        ...arm(suit, plate, V(0.08, 1.08, -0.25), V(0.24, 0.83, -0.26), V(0.52, 0.87, 0.06)),
        ...move(GUN_PARTS.carbine(), posed(0.37, 0.9, 0.14)),
      ] });
}

const cache = new Map<string, BufferGeometry>();
const kept = (key: string, make: () => Part[]) => {
  let g = cache.get(key);
  if (!g) cache.set(key, (g = forge(make())));
  return g;
};
export const realUnit = (look: 'player' | Nature, melee: MeleeKind = 'sword', gun: GunKind = 'handgun') =>
  kept(look === 'player' ? `player ${melee} ${gun}` : look, () =>
    look === 'charger' ? crawler('#4a5228', '#77704a', '#23260f', '#ff9a1e', false)
    : look === 'flanker' ? crawler('#264541', '#5a7268', '#10211f', '#4dffe0', true)
    : look === 'smasher' ? brute()
    : person(look, melee, gun));

/** A weapon by itself, for looking at. */
export const realWeapon = (kind: MeleeKind | GunKind | 'grenade') =>
  kept(`weapon ${kind}`, () => (kind === 'grenade' ? grenadeParts() : kind in MELEE_PARTS ? MELEE_PARTS[kind as MeleeKind]() : GUN_PARTS[kind as GunKind]()));

/** A frame of bars round a box. */
const frame = (w: number, h: number, d: number, bar: number, stuff: Stuff, y0 = 0): Part[] => [
  ...[-1, 1].flatMap((sx) => [-1, 1].map((sz): Part => [slab(bar, h, bar, (sx * (w - bar)) / 2, y0 + h / 2, (sz * (d - bar)) / 2, 0.012), stuff])),
  ...[y0 + bar / 2, y0 + h - bar / 2].flatMap((y) => [-1, 1].flatMap((s): Part[] => [
    [slab(w, bar, bar, 0, y, (s * (d - bar)) / 2, 0.012), stuff],
    [slab(bar, bar, d, (s * (w - bar)) / 2, y, 0, 0.012), stuff],
  ])),
];
const PROPS = {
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
  lamp: (): Part[] => [
    [slab(0.5, 0.12, 0.3, 0, 0.06, 0, 0.03), GUNMETAL],
    [slab(0.12, 0.3, 0.12, 0, 0.25, 0, 0.02), EDGE],
    [ball(0.17, 0, 0.5, 0), glow('#ff9a3d', 2.5)],
    ...[0, 1, 2].map((i): Part => [at(new TorusGeometry(0.19, 0.012, 6, 24).rotateY((i * Math.PI) / 3), 0, 0.5, 0), GUNMETAL]),
  ],
  plate: (): Part[] => [
    [slab(0.84, 0.04, 0.84, 0, 0.02, 0, 0.015), GUNMETAL],
    ...[[0.72, 0.03, 0, 0.35], [0.72, 0.03, 0, -0.35], [0.03, 0.72, 0.35, 0], [0.03, 0.72, -0.35, 0]].map(([w, d, x, z]): Part => [plain(w!, 0.012, d!, x!, 0.042, z!), glow('#ff9a3d', 3)]),
  ],
  medCell: (): Part[] => [
    [slab(0.36, 0.16, 0.26, 0, 0.09, 0, 0.04), ['#d9dcd6', 0.45, 0.1, 0, 0.4]],
    [slab(0.37, 0.025, 0.27, 0, 0.1, 0, 0.01), GUNMETAL],
    [plain(0.15, 0.012, 0.05, 0, 0.172, 0), glow('#4fff7a', 3)],
    [plain(0.05, 0.012, 0.15, 0, 0.172, 0), glow('#4fff7a', 3)],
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
export type Prop = keyof typeof PROPS;
export const realProp = (kind: Prop) => kept(`prop ${kind}`, PROPS[kind]);

/** One section of the back wall, two tiles wide. Its left edge is at `x`. */
const WALL_PARTS: ((x: number, w: number) => Part[])[] = [
  // Hull panels: bolted plates of different sizes.
  (x, w) => [
    [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.25), ['#23282b', 0.7, 0.5, 0, 0.5]],
    ...([[0.03, 0.47, 0.06, 0.62], [0.5, 0.97, 0.06, 0.62], [0.03, 0.62, 0.68, 1.42], [0.65, 0.97, 0.68, 1.42]] as const).flatMap(([a, b, y0, y1]): Part[] => [
      [slab((b - a) * w, y1 - y0, 0.07, x + ((a + b) / 2) * w, (y0 + y1) / 2, -0.09, 0.025), ['#59646a', 0.5, 0.65, 0, 0.7]],
      ...[a * w + 0.05, b * w - 0.05].flatMap((bx) => [y0 + 0.05, y1 - 0.05].map((y): Part => [ball(0.014, x + bx, y, -0.055, [1, 1, 0.6], 8), STEEL])),
    ]),
  ],
  // Pipes and cables over a dark wall.
  (x, w) => [
    [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.25), ['#2c3234', 0.75, 0.45, 0, 0.9]],
    ...([[0.22, 0.09, '#4d5a4c'], [0.45, 0.055, '#7a4a2c'], [0.6, 0.035, '#33383b'], [1.34, 0.07, '#5a5148']] as const).map(([y, r, c]): Part => [taper(V(x, y, -0.02), V(x + w, y, -0.02), r, r, 16), [c, 0.42, 0.7, 0, 0.7]]),
    ...[0.3, 1.45].flatMap((dx): Part[] => [
      [taper(V(x + dx, 0.22, -0.02), V(x + dx + 0.08, 0.22, -0.02), 0.115, 0.115, 16), GUNMETAL],
      [taper(V(x + dx, 0.05, 0.0), V(x + dx, 1.45, 0.0), 0.04, 0.04, 12), ['#6a3f26', 0.45, 0.7, 0, 0.8]],
    ]),
    [at(new TorusGeometry(0.1, 0.018, 8, 24), x + 1.02, 0.45, 0.07), ['#a8281e', 0.45, 0.4, 0, 0.4]],
    [taper(V(x + 1.02, 0.45, -0.02), V(x + 1.02, 0.45, 0.08), 0.02, 0.02), STEEL],
  ],
  // Ribs: heavy frames with ribbed panels between them.
  (x, w) => [
    [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.25), ['#1f2426', 0.7, 0.5, 0, 0.6]],
    ...[0.09, w - 0.09].map((dx): Part => [slab(0.18, 1.5, 0.22, x + dx, 0.75, -0.03, 0.04), ['#4c565b', 0.45, 0.75, 0, 0.7]]),
    ...Array.from({ length: 9 }, (_, i): Part => [taper(V(x + 0.24, 0.12 + i * 0.09, -0.08), V(x + w - 0.24, 0.12 + i * 0.09, -0.08), 0.034, 0.034, 10), ['#3a4245', 0.5, 0.7, 0, 0.5]]),
    [slab(w - 0.36, 0.34, 0.05, x + w / 2, 1.2, -0.08, 0.02), ['#4c565b', 0.5, 0.65, 0, 0.7]],
  ],
  // Windows out to space.
  (x, w) => {
    const roll = dice(97);
    return [
      [plain(w, 0.46, 0.3, x + w / 2, 0.23, -0.25), ['#30373b', 0.6, 0.6, 0, 0.7]],
      [slab(w, 0.1, 0.24, x + w / 2, 0.48, -0.08, 0.03), ['#596369', 0.45, 0.7, 0, 0.6]],
      [plain(w, 0.18, 0.3, x + w / 2, 1.41, -0.25), ['#30373b', 0.6, 0.6, 0, 0.7]],
      [slab(w, 0.08, 0.2, x + w / 2, 1.32, -0.1, 0.03), ['#596369', 0.45, 0.7, 0, 0.6]],
      ...[0.05, w / 2, w - 0.05].map((dx): Part => [slab(0.1, 0.86, 0.2, x + dx, 0.9, -0.1, 0.03), ['#596369', 0.45, 0.7, 0, 0.6]]),
      [plain(w, 0.9, 0.02, x + w / 2, 0.9, -0.36), ['#04060c', 0.05, 0.6, 0, 0]],
      [ball(0.34, x + 1.45, 0.72, -0.4, [1, 1, 0.2], 32), glow('#3a6f9e', 0.35)],
      ...Array.from({ length: 34 }, (): Part => [plain(0.012, 0.012, 0.01, x + 0.05 + roll(190) / 100, 0.55 + roll(74) / 100, -0.34), glow('#dfe9ff', 1 + roll(4))]),
    ];
  },
  // Clean lab: white panels with thin gaps and a blue line.
  (x, w) => [
    [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.25), ['#101416', 0.6, 0.4, 0, 0.2]],
    ...[0, 1].flatMap((i): Part[] => [
      [slab(w / 2 - 0.03, 0.42, 0.07, x + (i + 0.5) * (w / 2), 0.25, -0.09, 0.03), ['#8f9492', 0.42, 0.15, 0, 0.35]],
      [slab(w / 2 - 0.03, 0.88, 0.07, x + (i + 0.5) * (w / 2), 1.0, -0.09, 0.03), ['#9aa09d', 0.42, 0.15, 0, 0.35]],
    ]),
    [plain(w, 0.025, 0.03, x + w / 2, 0.51, -0.08), glow('#58c8ff', 3)],
    [slab(0.3, 0.2, 0.03, x + 0.5, 0.82, -0.045, 0.02), ['#0b1114', 0.15, 0.3, 0, 0]],
    ...[0.86, 0.82, 0.78].map((y, i): Part => [plain(0.2 - i * 0.05, 0.012, 0.01, x + 0.47 - i * 0.025, y, -0.028), glow('#58ffb0', 2.5)]),
  ],
  // Rusted plates, patched and uneven.
  (x, w) => {
    const roll = dice(31);
    return [
      [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.25), ['#2a1d16', 0.9, 0.3, 0, 1.4]],
      ...Array.from({ length: 8 }, (_, i): Part => {
        const [c, r] = [i % 4, Math.floor(i / 4)];
        return [slab(w / 4 + 0.02, 0.7 + roll(8) / 100, 0.05, x + (c + 0.5) * (w / 4), 0.38 + r * 0.74, -0.09 + roll(4) / 100, 0.012), [['#6e3d22', '#59331f', '#4b3a30', '#7a4a28'][roll(4)]!, 0.88, 0.35, 0, 1.6]];
      }),
      [slab(w, 0.08, 0.08, x + w / 2, 0.75, -0.04, 0.015), ['#3a2a20', 0.8, 0.5, 0, 1.2]],
      ...Array.from({ length: 8 }, (_, i): Part => [ball(0.02, x + 0.12 + i * 0.25, 0.75, 0.005, [1, 1, 0.7], 8), ['#6a5340', 0.6, 0.6, 0, 0.5]]),
    ];
  },
];
export const sectionsOf = (w: number) => Math.ceil(w / SECTION);

/** Everything solid round the room. `doors` are the middles of the gaps in the right wall. */
export function realRoom(w: number, h: number, doors: number[], look: Look): BufferGeometry {
  const lip: Stuff = ['#343b3e', 0.5, 0.7, 0, 0.7];
  const parts: Part[] = [[plain(w + 0.9, 0.5, h + 0.9, w / 2, -0.3, h / 2), ['#0d1112', 0.9, 0.3, 0, 0.5]]];
  for (let i = 0; i < sectionsOf(w); i++) {
    const x = i * SECTION;
    const wide = Math.min(SECTION, w - x);
    // Half a section squeezes to fit, rather than sticking out.
    const section = WALL_PARTS[pick(look.wall, i, WALLS.length)]!(0, SECTION);
    parts.push(...move(section, new Matrix4().makeTranslation(x, 0, 0).multiply(new Matrix4().makeScale(wide / SECTION, 1, 1))));
    // A lamp under a steel hood.
    const mid = x + wide / 2;
    const { lamp } = MOODS[pick(look.light, i, MOODS.length)]!;
    parts.push([slab(1.05, 0.05, 0.2, mid, 1.195, 0.04, 0.02), GUNMETAL], [plain(0.94, 0.075, 0.05, mid, 1.13, 0.11), glow(lamp, 5)]);
    for (const s of [-1, 1]) parts.push([slab(0.05, 0.12, 0.14, mid + s * 0.5, 1.12, 0.03, 0.015), GUNMETAL]);
  }
  parts.push([slab(w + 0.86, 0.14, 0.5, w / 2, 1.54, -0.2, 0.04), lip], [slab(w + 0.4, 0.09, 0.08, w / 2, 0.045, -0.01, 0.02), lip]);
  parts.push([slab(0.32, 0.34, h + 0.86, -0.2, 0.05, h / 2, 0.05), lip], [slab(w + 0.86, 0.2, 0.3, w / 2, -0.06, h + 0.18, 0.05), lip]);
  const edges = [-0.4, ...doors.flatMap((d) => [d - 1, d + 1]), h + 0.3];
  for (let i = 0; i < edges.length; i += 2) parts.push([slab(0.32, 0.34, edges[i + 1]! - edges[i]!, w + 0.22, 0.05, (edges[i]! + edges[i + 1]!) / 2, 0.05), lip]);
  for (const d of doors) for (const s of [-1.1, 1.1]) parts.push([slab(0.36, 1.35, 0.24, w + 0.24, 0.66, d + s, 0.04), ['#4c565b', 0.45, 0.75, 0, 0.7]], [plain(0.02, 0.4, 0.05, w + 0.055, 0.85, d + s), glow('#ff9a2e', 3)]);
  return forge(parts);
}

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
if (vSurface.z == 0.) diffuseColor.rgb *= mix(.34, 1.12, smoothstep(.25, .72, dirt)) * mix(.75, 1.12, wear);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor * vSurface.x + (dirt - .5) * -.45 + (wear - .5) * .25, .04, 1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vSurface.y * smoothstep(.15, .5, dirt);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (vSurface.w > 0.) {
  vec3 at = vSpot * 26.;
  // Too small to see from here: fade out rather than sparkle.
  float seen = 1. - smoothstep(.25, 1.1, length(fwidth(at)));
  float bump = (grit(at) * seen + grit(vSpot * 9.) * 1.6) * vSurface.w * .011;
  // Hide has wrinkles and pores as well.
  if (vSurface.w > 1.5) bump += abs(noise3(vSpot * vec3(38., 30., 34.)) - .5) * .02 * seen;
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float d = dot(sx, r1);
  normal = normalize(abs(d) * normal - sign(d) * (dFdx(bump) * r1 + dFdy(bump) * r2));
}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vSurface.z;');
  };
  return m;
}

const SIZE = 256;
type Pen = CanvasRenderingContext2D;
/** Draws one floor tile: its colour, its height, and how rough it is. */
const TILE_PENS: ((colour: Pen, height: Pen, rough: Pen, roll: (n: number) => number) => void)[] = [
  // Deck plates: a raised lozenge pattern inside a bolted edge.
  (c, h, r) => {
    fill(c, '#4f5559'); fill(h, '#808080'); fill(r, '#8a8a8a');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) for (const [pen, col] of [[c, '#666d71'], [h, '#d8d8d8'], [r, '#5c5c5c']] as const) {
      pen.save(); pen.translate(32 + x * 27.5, 32 + y * 27.5); pen.rotate((x + y) % 2 ? 0.785 : -0.785);
      pen.fillStyle = col; pen.beginPath(); pen.ellipse(0, 0, 10, 3.2, 0, 0, 7); pen.fill(); pen.restore();
    }
    seams(c, h, 5); bolts(c, h);
  },
  // Grating: bars over a dark drop.
  (c, h, r) => {
    fill(c, '#0c0f10'); fill(h, '#101010'); fill(r, '#d0d0d0');
    for (const [pen, col, dark] of [[c, '#7b8387', '#596064'], [h, '#d0d0d0', '#a0a0a0'], [r, '#606060', '#707070']] as const) {
      pen.fillStyle = dark; for (let i = 0; i < 5; i++) pen.fillRect(0, 22 + i * 51, SIZE, 7);
      pen.fillStyle = col; for (let i = 0; i < 13; i++) pen.fillRect(4 + i * 20, 0, 7, SIZE);
      pen.strokeStyle = col; pen.lineWidth = 20; pen.strokeRect(0, 0, SIZE, SIZE);
    }
    seams(c, h, 4);
  },
  // Rubber with round studs.
  (c, h, r) => {
    fill(c, '#33373a'); fill(h, '#707070'); fill(r, '#c8c8c8');
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) for (const [pen, col] of [[c, '#454a4e'], [h, '#d0d0d0'], [r, '#9a9a9a']] as const) {
      pen.fillStyle = col; pen.beginPath(); pen.arc(26 + x * 41, 26 + y * 41, 13, 0, 7); pen.fill();
    }
    seams(c, h, 4);
  },
  // Concrete: stained, with a crack.
  (c, h, r, roll) => {
    fill(c, '#5d5b56'); fill(h, '#909090'); fill(r, '#e0e0e0');
    for (let i = 0; i < 900; i++) {
      const [x, y, s] = [roll(SIZE), roll(SIZE), 0.5 + roll(20) / 10];
      const dark = roll(2);
      c.fillStyle = dark ? 'rgba(40,38,34,.28)' : 'rgba(210,205,190,.2)'; c.fillRect(x, y, s, s);
      h.fillStyle = dark ? 'rgba(0,0,0,.4)' : 'rgba(255,255,255,.2)'; h.fillRect(x, y, s, s);
    }
    for (const [pen, col] of [[c, 'rgba(25,23,20,.75)'], [h, '#202020']] as const) {
      pen.strokeStyle = col; pen.lineWidth = 1.6; pen.beginPath(); pen.moveTo(0, 90);
      for (const [x, y] of [[40, 104], [70, 92], [108, 128], [150, 120], [176, 160], [216, 158], [256, 186]] as const) pen.lineTo(x, y);
      pen.stroke();
    }
    seams(c, h, 3);
  },
  // White tiles, four to a square.
  (c, h, r) => {
    fill(c, '#33393a'); fill(h, '#404040'); fill(r, '#d0d0d0');
    for (const [pen, col] of [[c, '#8d9391'], [h, '#d0d0d0'], [r, '#484848']] as const) {
      pen.fillStyle = col;
      for (const x of [0, 1]) for (const y of [0, 1]) { pen.beginPath(); pen.roundRect(4 + x * 126, 4 + y * 126, 121, 121, 6); pen.fill(); }
    }
  },
  // Rusted plates with a hazard edge worn half away.
  (c, h, r, roll) => {
    fill(c, '#4c3b30'); fill(h, '#808080'); fill(r, '#d8d8d8');
    c.save(); c.beginPath(); c.rect(12, 212, 232, 26); c.clip(); c.lineWidth = 15;
    for (let i = -1; i < 9; i++) { c.strokeStyle = 'rgba(176,132,38,.75)'; c.beginPath(); c.moveTo(i * 32, 244); c.lineTo(i * 32 + 34, 206); c.stroke(); }
    c.restore();
    for (let i = 0; i < 70; i++) {
      const [x, y, s] = [roll(SIZE), roll(SIZE), 6 + roll(38)];
      const g = c.createRadialGradient(x, y, 0, x, y, s);
      g.addColorStop(0, ['rgba(126,58,22,.5)', 'rgba(50,28,18,.5)', 'rgba(150,84,36,.38)'][roll(3)]!); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(x - s, y - s, 2 * s, 2 * s);
      h.fillStyle = `rgba(${roll(2) ? '255,255,255' : '0,0,0'},.1)`; h.beginPath(); h.arc(x, y, s * 0.5, 0, 7); h.fill();
    }
    seams(c, h, 5); bolts(c, h);
  },
];
function fill(pen: Pen, color: string) {
  pen.fillStyle = color;
  pen.fillRect(0, 0, SIZE, SIZE);
}
function seams(c: Pen, h: Pen, width: number) {
  for (const [pen, col] of [[c, 'rgba(5,7,8,.92)'], [h, '#101010']] as const) {
    pen.strokeStyle = col;
    pen.lineWidth = width * 2;
    pen.strokeRect(0, 0, SIZE, SIZE);
  }
}
function bolts(c: Pen, h: Pen) {
  for (const x of [16, 240]) for (const y of [16, 240]) for (const [pen, col] of [[c, '#9aa1a4'], [h, '#ffffff']] as const) {
    pen.fillStyle = col;
    pen.beginPath();
    pen.arc(x, y, 4.5, 0, 7);
    pen.fill();
  }
}
const canvas = () => {
  const el = document.createElement('canvas');
  el.width = el.height = SIZE;
  return el;
};
const floors = new Map<number, MeshStandardMaterial>();
export function floorMaterial(kind: number): MeshStandardMaterial {
  let m = floors.get(kind);
  if (m) return m;
  const [c, h, r] = [canvas(), canvas(), canvas()];
  TILE_PENS[kind]!(c.getContext('2d')!, h.getContext('2d')!, r.getContext('2d')!, dice(kind + 5));
  const texture = (el: HTMLCanvasElement) => {
    const t = new CanvasTexture(el);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const map = texture(c);
  map.colorSpace = SRGBColorSpace;
  m = realMaterial({ map, bumpMap: texture(h), bumpScale: 2.5, roughnessMap: texture(r) });
  floors.set(kind, m);
  return m;
}
/** How much of a metal each floor is. */
const FLOOR_METAL = [0.75, 0.8, 0, 0, 0.05, 0.4];
export const floorGeometry = (kind: number) => {
  const g = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const n = g.getAttribute('position').count;
  g.setAttribute('color', new BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  g.setAttribute('surface', new BufferAttribute(new Float32Array(Array.from({ length: n }, () => [1, FLOOR_METAL[kind]!, 0, 0.35]).flat()), 4));
  return g;
};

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
/** Marks a tile with light: a bright rim and a faint middle. */
export function haloMaterial(): MeshBasicMaterial {
  const el = document.createElement('canvas');
  el.width = el.height = 64;
  const c = el.getContext('2d')!;
  fill(c, '#000');
  c.fillStyle = '#6a6a6a';
  c.fillRect(3, 3, 58, 58);
  c.strokeStyle = '#fff';
  c.lineWidth = 3;
  c.strokeRect(4.5, 4.5, 55, 55);
  return new MeshBasicMaterial({ map: new CanvasTexture(el), blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false });
}
/** Painted flames that always face the camera, so that they are there from any side, and from above. */
export function fireMaterial(time: { value: number }): MeshBasicMaterial {
  // The painting only says how hot it is. The shader tears it into tongues and gives it colour.
  const el = canvas();
  const c = el.getContext('2d')!;
  fill(c, '#000');
  c.globalCompositeOperation = 'lighter';
  const roll = dice(12);
  for (let i = 0; i < 170; i++) {
    const up = (roll(100) / 100) ** 1.3;
    const x = 128 + (roll(160) - 80) * (1 - up) * 0.8 + Math.sin(up * 7 + roll(3) * 2) * 10;
    const y = 222 - up * 175;
    const r = 13 + (1 - up) * 26;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,.085)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // The brighter the flame, the less shows through it. Only adding light would make it invisible on a white floor.
  const m = new MeshBasicMaterial({ map: new CanvasTexture(el), blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, transparent: true, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.uniforms['time'] = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSeed;').replace('#include <project_vertex>', `
vSeed = vec3(instanceMatrix[3].xz * 3.7, position.z * 90.);
vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0., .04, 0., 1.);
// Seen from above, the flame is centred on its tile instead of standing on it.
float steep = abs(viewMatrix[1].z);
mvPosition.xy += position.xy - vec2(0., .42 * steep * steep);
// Towards the camera, so that it does not sink into the floor.
mvPosition.z += .35 + position.z;
gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vSeed; uniform float time;\n${NOISE}`)
      .replace('#include <map_fragment>', `
vec2 at = vMapUv;
// The noise climbs, so the tongues lick upwards, and the whole flame leans about.
float bend = noise3(vec3(at.x * 3., at.y * 2.5 - time * 1.5, vSeed.z + time * .3) + vSeed) - .5;
at.x += bend * .42 * at.y + sin(time * 2.3 + vSeed.x + vSeed.z) * .05 * at.y;
at.y *= .93 + .14 * noise3(vec3(time * 2.6, vSeed.xz));
float heat = texture2D(map, at).r;
float tongues = grit(vec3(at.x * 11. + bend * 2., at.y * 3.2 - time * 2.6, vSeed.z + time * .5) + vSeed);
heat = clamp(min(heat, .82) * 1.25 - tongues * (.75 + at.y * .75), 0., 1.) * 1.5 * smoothstep(0., .16, vMapUv.y);
vec3 hot = mix(vec3(.55, .05, .01), vec3(1.15, .2, .015), smoothstep(.03, .25, heat));
hot = mix(hot, vec3(1.6, .48, .04), smoothstep(.3, .75, heat));
hot = mix(hot, vec3(2., 1.05, .22), smoothstep(.8, 1.25, heat));
float solid = smoothstep(0., .3, heat);
diffuseColor = vec4(hot * solid, solid * .85);`);
  };
  return m;
}
/** A tall flame with a smaller one either side of it, one of them mirrored. */
export const fireGeometry = () =>
  mergeGeometries(
    ([[0, 0.95, 1.05], [-0.2, 0.6, 0.7], [0.22, -0.55, 0.62]] as const).map(([x, w, h], i) => {
      const g = new PlaneGeometry(Math.abs(w), h).translate(x, h / 2 - 0.03, i * 0.03);
      const uv = g.getAttribute('uv');
      if (w < 0) for (let n = 0; n < uv.count; n++) uv.setX(n, 1 - uv.getX(n));
      return g;
    }),
  );
/** Light falling from a lamp. */
export const shaftGeometry = () => {
  const g = new ConeGeometry(1, 1, 20, 1, true).translate(0, -0.5, 0);
  const p = g.getAttribute('position');
  // Fades out towards the floor.
  g.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: p.count }, (_, i) => Array(3).fill(p.getY(i) > -0.5 ? 1 : 0)).flat()), 3));
  return g;
};
