import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  RingGeometry,
  SphereGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { GunKind, MeleeKind, Nature, UnitKind } from '../engine/types';

type Part = [geometry: BufferGeometry, color: number, x: number, y: number, z: number, scale?: [number, number, number]];

/** Bakes colours into the vertices and joins the parts, so each model costs a single draw call. */
function build(parts: Part[]): BufferGeometry {
  const color = new Color();
  const geometries = parts.map(([geometry, hex, x, y, z, scale]) => {
    if (scale) geometry.scale(...scale);
    geometry.translate(x, y, z);
    color.set(hex);
    const n = geometry.getAttribute('position').count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) color.toArray(colors, i * 3);
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    geometry.deleteAttribute('uv');
    return geometry;
  });
  const merged = mergeGeometries(geometries);
  for (const g of geometries) g.dispose();
  return merged;
}

const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
const ball = (r: number) => new SphereGeometry(r, 14, 10);
const pill = (r: number, h: number) => new CapsuleGeometry(r, h, 4, 12);
const tube = (r: number, h: number) => new CylinderGeometry(r, r, h, 10);

/** Models face +x and stand on y = 0. */
/** What is held in each hand. */
const HELD: Record<MeleeKind | GunKind, () => Part[]> = {
  sword: () => [[box(0.62, 0.09, 0.03), 0x9ff3ff, 0.4, 0.62, -0.3]],
  dagger: () => [[box(0.3, 0.08, 0.03), 0xd5dee0, 0.27, 0.62, -0.3]],
  axe: () => [
    [box(0.62, 0.06, 0.05), 0x7a5230, 0.32, 0.62, -0.3],
    [box(0.18, 0.4, 0.05), 0xd5dee0, 0.56, 0.66, -0.3],
  ],
  handgun: () => [
    [box(0.3, 0.1, 0.08), 0x33424a, 0.3, 0.6, 0.27],
    [box(0.08, 0.16, 0.07), 0x33424a, 0.2, 0.5, 0.27],
  ],
  shotgun: () => [
    [box(0.62, 0.1, 0.09), 0x33424a, 0.4, 0.6, 0.27],
    [box(0.2, 0.12, 0.11), 0x8a5a30, 0.4, 0.55, 0.27],
    [box(0.1, 0.18, 0.08), 0x8a5a30, 0.12, 0.52, 0.27],
  ],
};
/** Natures without a model of their own yet look like a hunter. */
const BUILDERS: Partial<Record<Nature, (melee: MeleeKind, gun: GunKind) => BufferGeometry>> & Record<'player' | 'hunter', (melee: MeleeKind, gun: GunKind) => BufferGeometry> = {
  player: (melee, gun) =>
    build([
      [pill(0.1, 0.16), 0xb8481a, 0, 0.18, -0.12],
      [pill(0.1, 0.16), 0xb8481a, 0, 0.18, 0.12],
      [pill(0.23, 0.22), 0xff7a3d, 0, 0.56, 0],
      [box(0.16, 0.34, 0.34), 0xf3efe2, -0.24, 0.62, 0],
      [ball(0.25), 0xf3efe2, 0, 0.98, 0],
      [ball(0.19), 0x1d4a55, 0.1, 0.99, 0, [0.95, 0.75, 0.95]],
      ...HELD[gun](),
      ...HELD[melee](),
      [box(0.06, 0.2, 0.09), 0x33424a, 0.1, 0.62, -0.3],
    ]),
  // Each nature has its own look, so players can learn who does what by watching.
  // Slim, blue-green and striped, with a long tail and its body held low.
  flanker: () =>
    build([
      [ball(0.26), 0x2fa58f, -0.05, 0.27, 0, [1.45, 0.65, 0.8]],
      [ball(0.17), 0x7fe6cf, 0.36, 0.3, 0],
      [ball(0.065), 0x1b1030, 0.48, 0.37, 0.09],
      [ball(0.065), 0x1b1030, 0.48, 0.37, -0.09],
      ...[-0.25, 0, 0.25].flatMap((x): Part[] => [
        [box(0.06, 0.24, 0.06), 0x1c6d62, x, 0.12, 0.34],
        [box(0.06, 0.24, 0.06), 0x1c6d62, x, 0.12, -0.34],
      ]),
      ...[-0.24, -0.04, 0.14].map((x): Part => [box(0.07, 0.06, 0.34), 0x124a46, x, 0.42, 0]),
      [new ConeGeometry(0.1, 0.5, 8).rotateZ(Math.PI / 2), 0x2fa58f, -0.58, 0.32, 0],
    ]),
  // Stocky, bright green and spiked, with horns pointing at whatever it is about to run into.
  charger: () =>
    build([
      [ball(0.3), 0x8bd448, -0.05, 0.3, 0, [1.25, 0.8, 1]],
      [ball(0.2), 0xb4ef6a, 0.32, 0.34, 0],
      [new ConeGeometry(0.06, 0.26, 6).rotateZ(-Math.PI / 2.4), 0xe8ffd0, 0.52, 0.5, 0.13],
      [new ConeGeometry(0.06, 0.26, 6).rotateZ(-Math.PI / 2.4), 0xe8ffd0, 0.52, 0.5, -0.13],
      [ball(0.07), 0x1b1030, 0.46, 0.42, 0.1],
      [ball(0.07), 0x1b1030, 0.46, 0.42, -0.1],
      ...[-0.25, 0, 0.25].flatMap((x): Part[] => [
        [box(0.07, 0.3, 0.07), 0x5a9a2c, x, 0.15, 0.32],
        [box(0.07, 0.3, 0.07), 0x5a9a2c, x, 0.15, -0.32],
      ]),
      [new ConeGeometry(0.07, 0.22, 6), 0xe8ffd0, -0.2, 0.6, 0],
      [new ConeGeometry(0.07, 0.22, 6), 0xe8ffd0, 0.02, 0.6, 0],
    ]),
  // Upright, with a long scoped rifle.
  marksman: () =>
    build([
      [pill(0.1, 0.18), 0x3b4a63, 0, 0.2, -0.12],
      [pill(0.1, 0.18), 0x3b4a63, 0, 0.2, 0.12],
      [box(0.36, 0.46, 0.46), 0x6d86b3, 0, 0.62, 0],
      [box(0.26, 0.16, 0.64), 0x4d6188, 0, 0.8, 0],
      [box(0.32, 0.3, 0.32), 0x6d86b3, 0, 1.04, 0],
      [box(0.06, 0.08, 0.26), 0xff4d5a, 0.16, 1.05, 0],
      [box(1, 0.08, 0.08), 0x222c3c, 0.46, 0.7, 0.24],
      [box(0.2, 0.09, 0.07), 0xff4d5a, 0.3, 0.8, 0.24],
      [tube(0.09, 0.4), 0x4d6188, -0.24, 0.7, 0],
    ]),
  // Leaning forward, in dark armour with orange shoulders, a round helmet and a short gun held low.
  hunter: () =>
    build([
      [pill(0.1, 0.18), 0x2e3440, -0.08, 0.2, -0.14],
      [pill(0.1, 0.18), 0x2e3440, 0.08, 0.2, 0.14],
      [box(0.36, 0.44, 0.44), 0x5a6479, 0.06, 0.6, 0],
      [ball(0.15), 0xf08a3c, 0.08, 0.82, 0.29],
      [ball(0.15), 0xf08a3c, 0.08, 0.82, -0.29],
      [ball(0.2), 0x5a6479, 0.18, 0.98, 0],
      [box(0.06, 0.1, 0.24), 0xffc14d, 0.36, 0.99, 0],
      [box(0.42, 0.14, 0.12), 0x222c3c, 0.4, 0.5, 0.24],
    ]),
  smasher: () =>
    build([
      [pill(0.15, 0.12), 0x7c2a55, 0, 0.22, -0.2],
      [pill(0.15, 0.12), 0x7c2a55, 0, 0.22, 0.2],
      [ball(0.42), 0xc9447f, 0, 0.78, 0, [0.9, 1, 1.05]],
      [ball(0.2), 0xe56a9f, 0.26, 1.12, 0],
      [ball(0.05), 0xfff3a0, 0.42, 1.18, 0.08],
      [ball(0.05), 0xfff3a0, 0.42, 1.18, -0.08],
      [ball(0.21), 0x7c2a55, 0.22, 0.45, 0.46],
      [ball(0.21), 0x7c2a55, 0.22, 0.45, -0.46],
      [new ConeGeometry(0.09, 0.28, 6), 0xffe3c4, 0.16, 1.38, 0.14],
      [new ConeGeometry(0.09, 0.28, 6), 0xffe3c4, 0.16, 1.38, -0.14],
    ]),
};

export const HEIGHT: Record<UnitKind, number> = { player: 1.3, crawler: 0.85, trooper: 1.3, brute: 1.6,
  spitter: 1, crab: 0.7, pirate: 1.3, cannoneer: 1.5, burrower: 0.9, miner: 1.3, yeti: 1.7, ghost: 1.4, knight: 1.4, armour: 1.6, beetle: 0.8, wasp: 1.2,
  snapper: 1.4, cinder: 0.8, stoker: 1.4, hammerer: 1.7, thug: 1.3, drone: 1.2, bouncer: 1.7, queen: 1.9, commander: 1.5, warden: 1.9, twin: 1.5, foreman: 1.7,
};

const cache = new Map<string, BufferGeometry>();
export function unitGeometry(look: 'player' | Nature, melee: MeleeKind = 'sword', gun: GunKind = 'handgun'): BufferGeometry {
  const key = look === 'player' ? `${look} ${melee} ${gun}` : look;
  let g = cache.get(key);
  if (!g) cache.set(key, (g = (BUILDERS[look] ?? BUILDERS.hunter)(melee, gun)));
  return g;
}

export const crateGeometry = () =>
  build([
    [box(0.84, 0.62, 0.84), 0xd9a441, 0, 0.31, 0],
    [box(0.9, 0.1, 0.9), 0x8f6420, 0, 0.62, 0],
    [box(0.9, 0.1, 0.9), 0x8f6420, 0, 0.05, 0],
    [box(0.3, 0.2, 0.88), 0xf3efe2, 0, 0.34, 0],
  ]);

/** A steel locker stack. Drawn see-through, so it never hides who is behind it. */
export const tallCrateGeometry = () =>
  build([
    [box(0.84, 1.3, 0.84), 0x7f9bb8, 0, 0.65, 0],
    [box(0.9, 0.1, 0.9), 0x3d5270, 0, 1.3, 0],
    [box(0.9, 0.1, 0.9), 0x3d5270, 0, 0.68, 0],
    [box(0.9, 0.1, 0.9), 0x3d5270, 0, 0.05, 0],
    [box(0.4, 0.14, 0.88), 0xff7a3d, 0, 1, 0],
  ]);

/** `doors` are the middles of the gaps in the right wall, from the back forwards. Each is two tiles wide. */
export const roomGeometry = (w: number, h: number, doors: number[]) => {
  const edges = [-0.4, ...doors.flatMap((d) => [d - 1, d + 1]), h + 0.4];
  const wall: Part[] = [];
  for (let i = 0; i < edges.length; i += 2) {
    const [from, to] = [edges[i]!, edges[i + 1]!];
    wall.push([box(0.3, 0.32, to - from), 0x2a5257, w + 0.25, 0.08, (from + to) / 2]);
  }
  return build([
    [box(w + 0.8, 0.5, h + 0.8), 0x1d3a3f, w / 2, -0.32, h / 2],
    [box(w + 0.8, 1.5, 0.4), 0x4e8a8c, w / 2, 0.68, -0.2],
    [box(w + 0.8, 0.14, 0.5), 0x2a5257, w / 2, 1.48, -0.2],
    [box(w + 0.8, 0.12, 0.44), 0xff7a3d, w / 2, 0.42, -0.19],
    [box(0.3, 0.32, h + 0.8), 0x2a5257, -0.25, 0.08, h / 2],
    ...wall,
    ...doors.flatMap((d) => [d - 1.1, d + 1.1]).map((z): Part => [box(0.36, 1.3, 0.24), 0x4e8a8c, w + 0.25, 0.57, z]),
    // Ceiling lamps on the back wall.
    ...[0.15, 0.5, 0.85].map((at) => at * w).map((x): Part => [box(1, 0.16, 0.06), 0xfff3c9, x, 1.05, 0.02]),
  ]);
};

/** The white parts take the colour of what is inside. */
export const barrelGeometry = () =>
  build([
    [tube(0.3, 0.72), 0xffffff, 0, 0.36, 0],
    [tube(0.33, 0.08), 0x25363a, 0, 0.72, 0],
    [tube(0.33, 0.08), 0x25363a, 0, 0.38, 0],
    [tube(0.33, 0.08), 0x25363a, 0, 0.05, 0],
  ]);

/** Marks a tile where a player would be noticed. */
export const eyeGeometry = () =>
  mergeGeometries([new RingGeometry(0.15, 0.2, 20), new CircleGeometry(0.07, 12)].map((g) => g.scale(1.25, 0.85, 1).rotateX(-Math.PI / 2)));

export const flameGeometry = () =>
  build([
    [new ConeGeometry(0.17, 0.5, 6), 0xff7a1f, 0, 0.25, 0],
    [new ConeGeometry(0.1, 0.34, 6), 0xffd166, 0.03, 0.2, 0.12],
    [new ConeGeometry(0.1, 0.3, 6), 0xff7a1f, -0.24, 0.15, 0.1],
    [new ConeGeometry(0.1, 0.32, 6), 0xff9a2f, 0.22, 0.16, -0.12],
  ]);

export const medCellGeometry = () =>
  build([
    [tube(0.2, 0.12), 0xf3efe2, 0, 0.1, 0],
    [box(0.3, 0.1, 0.1), 0x4fd06a, 0, 0.17, 0],
    [box(0.1, 0.1, 0.3), 0x4fd06a, 0, 0.17, 0],
  ]);

export const doorGeometry = () =>
  build([
    [box(0.2, 1.05, 1.98), 0xb8481a, 0, 0.52, 0],
    [box(0.24, 0.14, 1.98), 0xffd166, 0, 0.5, 0],
  ]);

/** A crate that can be pushed. Blue with a bright rim, to set it apart from the ones that cannot. */
export const looseCrateGeometry = () =>
  build([
    [box(0.78, 0.56, 0.78), 0x3f9fd8, 0, 0.36, 0],
    [box(0.86, 0.08, 0.86), 0xffd166, 0, 0.62, 0],
    [box(0.66, 0.04, 0.66), 0x7cc8f2, 0, 0.66, 0],
    [box(0.86, 0.08, 0.86), 0xffd166, 0, 0.12, 0],
    [box(0.66, 0.1, 0.66), 0x23343a, 0, 0.05, 0],
  ]);

/** A frame on the floor, white so that it can be tinted. */
export const plateGeometry = () =>
  build([
    [box(0.86, 0.03, 0.12), 0xffffff, 0, 0.015, -0.37],
    [box(0.86, 0.03, 0.12), 0xffffff, 0, 0.015, 0.37],
    [box(0.12, 0.03, 0.62), 0xffffff, -0.37, 0.015, 0],
    [box(0.12, 0.03, 0.62), 0xffffff, 0.37, 0.015, 0],
    [box(0.3, 0.02, 0.3), 0xffffff, 0, 0.01, 0],
  ]);

/** Stands along x, and is turned by the view. */
export const mirrorGeometry = () =>
  build([
    [tube(0.3, 0.12), 0x3d5270, 0, 0.06, 0],
    [box(1.04, 0.74, 0.08), 0xb9824a, 0, 0.5, 0],
    [box(0.92, 0.6, 0.12), 0xd8f4ff, 0, 0.5, 0],
  ]);

/** Where the beam comes from, or has to go. White so that it can be tinted. */
export const lampGeometry = () => build([[box(0.6, 0.62, 0.16), 0x23343a, 0, 0.45, 0], [ball(0.25), 0xffffff, 0, 0.45, 0], [box(0.14, 0.45, 0.14), 0x3d5270, 0, 0.05, 0]]);
