/** What a world looks like: its floors, walls, lights and the things standing about in it. */
import type { FloorKind } from '../engine/types';
import { BufferAttribute, type BufferGeometry, CanvasTexture, Color, Matrix4, type MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three';
import { dice } from '../engine/random';
import type { WorldId } from '../engine/worlds';
import type { Outside } from './outside';
import { fill, type Pen, type Roll, SIZE } from './pens';
import { forge, glow, GUNMETAL, kept, move, type Part, plain, type Prop, PROPS, realMaterial, slab, type Stuff } from './real';
import { flattened, halved } from './wreck';
import { castle } from './worlds/castle';
import { jungle } from './worlds/jungle';
import { mine } from './worlds/mine';
import { neon } from './worlds/neon';
import { pirate } from './worlds/pirate';
import { station } from './worlds/station';
import { volcano } from './worlds/volcano';

/** Which floor, walls and lights of a world, by number. 'all' shows one of each side by side. */
export interface Look {
  world: WorldId;
  floor: number | 'all';
  wall: number | 'all';
  light: number | 'all';
}

export interface Floor {
  name: string;
  /** How much of a metal it is. */
  metal: number;
  /** All tiles lie one way, instead of each being turned at random so that the same marks do not repeat in rows. */
  fixed?: boolean;
  draw: (colour: Pen, height: Pen, rough: Pen, roll: Roll) => void;
  /** What gives light, on black. */
  shine?: (light: Pen) => void;
  /** The colour a tile is tinted. */
  tint?: (x: number, y: number) => string;
}
export interface Wall {
  name: string;
  /** Something there is only one of, such as a planet outside or a treasure chest, so it is never twice in a room. */
  once?: true;
  /** The number of the kind that goes best next to it. Otherwise the next one that can be repeated. */
  beside?: number;
  /** One section of the back wall, `w` wide and 1.5 high, with its left edge at `x` and its face near z = 0. */
  parts: (x: number, w: number) => Part[];
}
/** Lamp colour, how strong, the colour and strength of the light from above, and how much the room lights itself. */
export interface Light {
  name: string;
  lamp: string;
  power: number;
  sky: string;
  sun: number;
  air: number;
}
export interface Theme {
  name: string;
  /** What is all around the room. */
  outside: Outside;
  floors: Floor[];
  /** Rooms mix two that can be repeated, or put one that cannot in the middle of those. */
  walls: Wall[];
  lights: Light[];
  /** The edges of the room, and the posts beside the doors. */
  lip: Stuff;
  posts: Stuff;
  /** What the light on the wall hangs in, around `x`. The usual one is a strip under a steel hood. */
  lamp?: (x: number, color: string) => Part[];
  /** Things that look different here. */
  props?: Partial<Record<keyof typeof PROPS, () => Part[]>>;
  /** What those are called. */
  names?: Partial<Record<Prop, string>>;
}

const FILLS: Record<FloorKind, string> = { fire: 'Fuel barrel', ice: 'Coolant barrel', water: 'Water barrel', acid: 'Acid barrel' };
/** What a barrel is called, which depends on the world. */
export const barrelName = (world: WorldId, leaves: FloorKind): string => {
  const { barrel } = THEMES[world].names ?? {};
  return barrel ? `${barrel} (${leaves})` : FILLS[leaves];
};
export const THEMES: Record<WorldId, Theme> = { station, pirate, mine, castle, jungle, volcano, neon };

/** A wall section with a lamp on it is two tiles wide. */
export const SECTION = 2;
/** How far from the end of a section its colours start to change into those of the next. */
const FADE = 0.9;
export const sectionsOf = (w: number) => Math.ceil(w / SECTION);
export const pick = <T>(choice: number | 'all', section: number, of: T[]): T => of[choice === 'all' ? section % of.length : choice]!;
export const lampsOf = ({ world, light }: Look, sections: number) => Array.from({ length: sections }, (_, i) => pick(light, i, THEMES[world].lights));
/** With one of each lamp, the light from above is a neutral one. */
export const moodOf = ({ world, light }: Look) => pick(light === 'all' ? 2 : light, 0, THEMES[world].lights);

const wrecks = new Map<string, BufferGeometry>();
export const propOf = (world: WorldId, kind: Prop): BufferGeometry => {
  if (kind === 'broken' || kind === 'wreck') {
    const key = `${world} ${kind}`;
    if (!wrecks.has(key)) wrecks.set(key, kind === 'broken' ? halved(propOf(world, 'tall')) : flattened(propOf(world, 'crate')));
    return wrecks.get(key)!;
  }
  const own = THEMES[world].props?.[kind];
  return own ? kept(`${world} ${kind}`, own) : kept(`prop ${kind}`, PROPS[kind]);
};

const hood = (x: number, color: string): Part[] => [
  [slab(1.05, 0.05, 0.2, x, 1.195, 0.04, 0.02), GUNMETAL],
  [plain(0.94, 0.075, 0.05, x, 1.13, 0.11), glow(color, 5)],
  ...[-1, 1].map((s): Part => [slab(0.05, 0.12, 0.14, x + s * 0.5, 1.12, 0.03, 0.015), GUNMETAL]),
];

/** The first kind of wall that there can be more of. */
const usual = (walls: Wall[]) => walls.find((wall) => !wall.once)!;

/** How far it is from one room to the next, and how far out a room's own walls stand on the left and right. */
export const HALL = 4;
export const [LEFT, RIGHT] = [0.36, 0.38];
/** The way between two rooms, along x from 0, with its middle at z = 0. Cut open towards the camera, like the rooms. */
export const realHall = (world: WorldId): BufferGeometry =>
  kept(`${world} hall`, () => {
    const { walls, lip, posts, lights } = THEMES[world];
    const parts: Part[] = [[plain(HALL, 0.4, 2.7, HALL / 2, -0.26, 0), ['#0d1112', 0.9, 0.3, 0, 0.5]]];
    for (let i = 0; i < HALL; i++) parts.push([slab(0.97, 0.08, 2.3, i + 0.5, -0.044, 0, 0.015), i % 2 ? lip : posts]);
    for (let x = 0; x < HALL; x += SECTION) parts.push(...move(usual(walls).parts(0, SECTION), new Matrix4().makeTranslation(x, 0, -1.12)));
    parts.push([slab(HALL, 0.14, 0.5, HALL / 2, 1.54, -1.32, 0.04), lip], [slab(HALL, 0.34, 0.24, HALL / 2, 0.05, 1.22, 0.05), lip]);
    for (const x of [0.9, HALL - 0.9]) {
      parts.push([slab(0.2, 1.5, 0.2, x, 0.72, -1.04, 0.03), posts], [slab(0.2, 1.42, 0.2, x, 0.68, 1.2, 0.03), posts], [slab(0.24, 0.13, 2.6, x, 1.42, 0.06, 0.03), posts], [plain(0.1, 0.03, 1.5, x, 1.342, 0), glow(lights[0]!.lamp, 4)]);
    }
    return parts;
  });

/** Which kinds of wall stand side by side in a room, by number, and which of them sets the colour. Two take turns, so that it is not the same picture five times. */
export function layOut(walls: Wall[], chosen: number, count: number): { kinds: number[]; main: number } {
  const plain = walls.flatMap((wall, i) => (wall.once ? [] : [i]));
  const special = walls[chosen]!.once;
  const main = special ? (walls[chosen]!.beside ?? plain[chosen % plain.length]!) : chosen;
  const other = walls[main]!.beside ?? plain[(plain.indexOf(main) + 1) % plain.length]!;
  const middle = Math.floor((count - 1) / 2);
  return { main, kinds: Array.from({ length: count }, (_, i) => (special && i === middle ? chosen : (i - middle) % 2 === 0 ? main : other)) };
}

const tones = new Map<Wall, Color>();
/** The colour a kind of wall has seen from afar. */
function toneOf(walls: Wall[], kind: number): Color {
  const wall = walls[kind]!;
  let tone = tones.get(wall);
  if (tone) return tone;
  tone = new Color(0);
  const [one, size] = [new Color(), new Vector3()];
  let all = 0;
  for (const [g, [hex, , , shine]] of wall.parts(0, SECTION)) {
    g.computeBoundingBox();
    const { x, y } = g.boundingBox!.getSize(size);
    g.dispose();
    if (shine) continue;
    all += x * y;
    tone.add(one.set(hex).multiplyScalar(x * y));
  }
  tone.multiplyScalar(1 / (all || 1));
  tones.set(wall, tone);
  return tone;
}

/** Shifts the colours of a section, which is `own` from afar, towards the `main` wall of the room, and towards its neighbours at either end, so that there is no edge between them. */
function blend(section: Part[], from: number, to: number, own: Color, left: Color, right: Color, main: Color): void {
  const [color, goal, shift] = [new Color(), new Color(), new Color()];
  for (const [g, [hex, , , shine]] of section) {
    if (shine || g.hasAttribute('color')) continue;
    const at = g.getAttribute('position');
    const colors = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i);
      const [a, b] = [Math.max(0, 1 - (x - from) / FADE), Math.max(0, 1 - (to - x) / FADE)];
      // Halfway to the neighbour at the very edge, where the neighbour comes halfway too.
      goal.copy(own).lerp(main, 0.55);
      if (left !== own) goal.lerp(shift.copy(left).lerp(main, 0.5), a);
      if (right !== own) goal.lerp(shift.copy(right).lerp(main, 0.5), b);
      color.set(hex);
      // By how much rather than to what, so that light and dark parts stay so.
      for (const c of ['r', 'g', 'b'] as const) color[c] *= Math.max(0.3, Math.min(3, goal[c] / Math.max(own[c], 0.004)));
      color.toArray(colors, i * 3);
    }
    g.setAttribute('color', new BufferAttribute(colors, 3));
  }
}

/**
 * A side wall at full height, facing the room, from `from` to `to` along z. It only goes as far as the door nearest the
 * camera: from there on it would stand in front of the room.
 */
function sideWall(wall: Wall, lip: Stuff, right: boolean, w: number, from: number, to: number): Part[] {
  const n = Math.max(1, Math.round((to - from) / SECTION));
  const long = (to - from) / n;
  const parts: Part[] = [];
  for (let i = 0; i < n; i++) {
    const turned = new Matrix4().makeRotationY(right ? -Math.PI / 2 : Math.PI / 2);
    turned.setPosition(right ? w + 0.04 : -0.02, 0, from + (right ? i : i + 1) * long);
    parts.push(...move(wall.parts(0, SECTION), turned.multiply(new Matrix4().makeScale(long / SECTION, 1, 0.85))));
  }
  const [x, side, middle] = [right ? w + 0.2 : -0.18, right ? -1 : 1, (from + to) / 2];
  // On top it runs on to the wall of the passage.
  return [...parts, [slab(0.36, 0.14, to - from + 0.08, x, 1.54, middle + 0.09, 0.04), lip], [slab(0.08, 0.09, to - from, x + side * 0.19, 0.045, middle, 0.02), lip]];
}

/** Everything solid round the room. `doors` are the middles of the gaps in the right wall, and `entry` of the one in the left wall, if there is one. */
export function realRoom(w: number, h: number, doors: number[], look: Look, entry: number | null): BufferGeometry {
  const { walls, lip, posts, lamp = hood } = THEMES[look.world];
  const parts: Part[] = [[plain(w + 0.9, 0.5, h + 0.9, w / 2, -0.3, h / 2), ['#0d1112', 0.9, 0.3, 0, 0.5]]];
  const count = sectionsOf(w);
  const lights = lampsOf(look, count);
  const { kinds, main } = look.wall === 'all' ? { kinds: Array.from({ length: count }, (_, i) => i % walls.length), main: 0 } : layOut(walls, look.wall, count);
  for (let i = 0; i < sectionsOf(w); i++) {
    const x = i * SECTION;
    const wide = Math.min(SECTION, w - x);
    // Half a section squeezes to fit, rather than sticking out.
    const section = move(walls[kinds[i]!]!.parts(0, SECTION), new Matrix4().makeTranslation(x, 0, 0).multiply(new Matrix4().makeScale(wide / SECTION, 1, 1)));
    if (look.wall !== 'all') blend(section, x, x + wide, toneOf(walls, kinds[i]!), toneOf(walls, kinds[i - 1] ?? kinds[i]!), toneOf(walls, kinds[i + 1] ?? kinds[i]!), toneOf(walls, main));
    parts.push(...section);
    // A pillar where one kind ends against another, so that pipes and planks run into something.
    if (i && kinds[i] !== kinds[i - 1]) parts.push([slab(0.26, 1.5, 0.3, x, 0.75, -0.06, 0.04), posts], [slab(0.36, 0.2, 0.38, x, 0.1, -0.05, 0.04), lip], [slab(0.36, 0.12, 0.38, x, 1.42, -0.06, 0.04), lip]);
    parts.push(...lamp(x + wide / 2, lights[i]!.lamp));
  }
  parts.push([slab(w + 0.86, 0.14, 0.5, w / 2, 1.54, -0.2, 0.04), lip], [slab(w + 0.4, 0.09, 0.08, w / 2, 0.045, -0.01, 0.02), lip]);
  parts.push([slab(w + 0.86, 0.2, 0.3, w / 2, -0.06, h + 0.18, 0.05), lip]);
  const edges = [-0.4, ...doors.flatMap((d) => [d - 1, d + 1]), h + 0.3];
  for (let i = 0; i < edges.length; i += 2) parts.push([slab(0.32, 0.34, edges[i + 1]! - edges[i]!, w + 0.22, 0.05, (edges[i]! + edges[i + 1]!) / 2, 0.05), lip]);
  const sides = [-0.38, ...(entry === null ? [] : [entry - 1, entry + 1]), h + 0.43];
  for (let i = 0; i < sides.length; i += 2) parts.push([slab(0.32, 0.34, sides[i + 1]! - sides[i]!, -0.2, 0.05, (sides[i]! + sides[i + 1]!) / 2, 0.05), lip]);
  // Whatever there is only one of stays on the back wall.
  const beside = walls[main]!.once ? usual(walls) : walls[main]!;
  doors.forEach((d, i) => parts.push(...sideWall(beside, lip, true, w, i ? doors[i - 1]! + 1.2 : 0, d - 1.15)));
  if (entry !== null) parts.push(...sideWall(beside, lip, false, w, 0, entry - 1.15));
  if (entry !== null) for (const s of [-1.1, 1.1]) parts.push([slab(0.32, 1.35, 0.24, -0.2, 0.66, entry + s, 0.04), posts], [plain(0.02, 0.4, 0.05, -0.035, 0.85, entry + s), glow('#ff9a2e', 3)]);
  for (const d of doors) for (const s of [-1.1, 1.1]) parts.push([slab(0.36, 1.35, 0.24, w + 0.24, 0.66, d + s, 0.04), posts], [plain(0.02, 0.4, 0.05, w + 0.055, 0.85, d + s), glow('#ff9a2e', 3)]);
  // Doors sink into a slot between two metal lips.
  for (const [x, z] of [...doors.map((d) => [w + 0.25, d]), ...(entry === null ? [] : [[-0.22, entry]])] as [number, number][]) {
    parts.push([plain(0.26, 0.02, 1.98, x, -0.045, z), ['#020303', 1, 0, 0, 0]]);
    for (const s of [-1, 1]) parts.push([slab(0.09, 0.07, 1.98, x + s * 0.17, -0.012, z, 0.015), posts]);
  }
  return forge(parts);
}

const canvas = () => {
  const el = document.createElement('canvas');
  el.width = el.height = SIZE;
  return el;
};
export function floorMaterial({ draw, shine }: Floor, seed: number): MeshStandardMaterial {
  const [c, h, r] = [canvas(), canvas(), canvas()];
  draw(c.getContext('2d')!, h.getContext('2d')!, r.getContext('2d')!, dice(seed + 5));
  const texture = (el: HTMLCanvasElement) => {
    const t = new CanvasTexture(el);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const map = texture(c);
  map.colorSpace = SRGBColorSpace;
  const options = { map, bumpMap: texture(h), bumpScale: 2.5, roughnessMap: texture(r) };
  if (!shine) return realMaterial(options);
  const e = canvas();
  fill(e.getContext('2d')!, '#000');
  shine(e.getContext('2d')!);
  const emissiveMap = texture(e);
  emissiveMap.colorSpace = SRGBColorSpace;
  return realMaterial({ ...options, emissive: 0xffffff, emissiveMap, emissiveIntensity: 1.6 });
}
export const floorGeometry = ({ metal }: Floor) => {
  const g = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const n = g.getAttribute('position').count;
  g.setAttribute('color', new BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  g.setAttribute('surface', new BufferAttribute(new Float32Array(Array.from({ length: n }, () => [1, metal, 0, 0.35]).flat()), 4));
  return g;
};
