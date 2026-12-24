import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  SphereGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { UnitKind } from '../engine/types';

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
const BUILDERS: Record<UnitKind, () => BufferGeometry> = {
  player: () =>
    build([
      [pill(0.1, 0.16), 0xb8481a, 0, 0.18, -0.12],
      [pill(0.1, 0.16), 0xb8481a, 0, 0.18, 0.12],
      [pill(0.23, 0.22), 0xff7a3d, 0, 0.56, 0],
      [box(0.16, 0.34, 0.34), 0xf3efe2, -0.24, 0.62, 0],
      [ball(0.25), 0xf3efe2, 0, 0.98, 0],
      [ball(0.19), 0x1d4a55, 0.1, 0.99, 0, [0.95, 0.75, 0.95]],
      [box(0.3, 0.1, 0.08), 0x33424a, 0.3, 0.6, 0.27],
      [box(0.08, 0.16, 0.07), 0x33424a, 0.2, 0.5, 0.27],
      [box(0.62, 0.09, 0.03), 0x9ff3ff, 0.4, 0.62, -0.3],
      [box(0.06, 0.2, 0.09), 0x33424a, 0.1, 0.62, -0.3],
    ]),
  crawler: () =>
    build([
      [ball(0.3), 0x8bd448, -0.05, 0.3, 0, [1.25, 0.8, 1]],
      [ball(0.2), 0xb4ef6a, 0.32, 0.34, 0],
      [ball(0.07), 0x1b1030, 0.46, 0.42, 0.1],
      [ball(0.07), 0x1b1030, 0.46, 0.42, -0.1],
      ...[-0.25, 0, 0.25].flatMap((x): Part[] => [
        [box(0.07, 0.3, 0.07), 0x5a9a2c, x, 0.15, 0.32],
        [box(0.07, 0.3, 0.07), 0x5a9a2c, x, 0.15, -0.32],
      ]),
      [new ConeGeometry(0.07, 0.22, 6), 0xe8ffd0, -0.2, 0.6, 0],
      [new ConeGeometry(0.07, 0.22, 6), 0xe8ffd0, 0.02, 0.6, 0],
    ]),
  trooper: () =>
    build([
      [pill(0.1, 0.18), 0x3b4a63, 0, 0.2, -0.12],
      [pill(0.1, 0.18), 0x3b4a63, 0, 0.2, 0.12],
      [box(0.36, 0.46, 0.46), 0x6d86b3, 0, 0.62, 0],
      [box(0.26, 0.16, 0.64), 0x4d6188, 0, 0.8, 0],
      [box(0.32, 0.3, 0.32), 0x6d86b3, 0, 1.04, 0],
      [box(0.06, 0.08, 0.26), 0xff4d5a, 0.16, 1.05, 0],
      [box(0.7, 0.1, 0.09), 0x222c3c, 0.36, 0.62, 0.24],
      [tube(0.09, 0.4), 0x4d6188, -0.24, 0.7, 0],
    ]),
  brute: () =>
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

export const HEIGHT: Record<UnitKind, number> = { player: 1.3, crawler: 0.85, trooper: 1.3, brute: 1.6 };

const cache = new Map<UnitKind, BufferGeometry>();
export function unitGeometry(kind: UnitKind): BufferGeometry {
  let g = cache.get(kind);
  if (!g) cache.set(kind, (g = BUILDERS[kind]()));
  return g;
}

export const crateGeometry = () =>
  build([
    [box(0.84, 0.62, 0.84), 0xd9a441, 0, 0.31, 0],
    [box(0.9, 0.1, 0.9), 0x8f6420, 0, 0.62, 0],
    [box(0.9, 0.1, 0.9), 0x8f6420, 0, 0.05, 0],
    [box(0.3, 0.2, 0.88), 0xf3efe2, 0, 0.34, 0],
  ]);

export const roomGeometry = (w: number, h: number) =>
  build([
    [box(w + 0.8, 0.5, h + 0.8), 0x1d3a3f, w / 2, -0.32, h / 2],
    [box(w + 0.8, 1.5, 0.4), 0x4e8a8c, w / 2, 0.68, -0.2],
    [box(w + 0.8, 0.14, 0.5), 0x2a5257, w / 2, 1.48, -0.2],
    [box(w + 0.8, 0.12, 0.44), 0xff7a3d, w / 2, 0.42, -0.19],
    [box(0.3, 0.32, h + 0.8), 0x2a5257, -0.25, 0.08, h / 2],
    // Right wall, with a gap for the door.
    [box(0.3, 0.32, h / 2 - 0.6), 0x2a5257, w + 0.25, 0.08, h / 4 - 0.7],
    [box(0.3, 0.32, h / 2 - 0.6), 0x2a5257, w + 0.25, 0.08, (h * 3) / 4 + 0.7],
    [box(0.36, 1.3, 0.24), 0x4e8a8c, w + 0.25, 0.57, h / 2 - 1.1],
    [box(0.36, 1.3, 0.24), 0x4e8a8c, w + 0.25, 0.57, h / 2 + 1.1],
    // Ceiling lamps on the back wall.
    ...[1.5, 5, 8.5].map((x): Part => [box(1, 0.16, 0.06), 0xfff3c9, x, 1.05, 0.02]),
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
