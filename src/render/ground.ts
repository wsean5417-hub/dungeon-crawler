/**
 * The floor of a room: one main kind, with others laid into it where they make sense, all drawn in one go. Every tile
 * picks one of a few versions of its floor. Stains, cracks and changes of colour take no notice of the tiles.
 */
import { Color, DataArrayTexture, DataTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, NearestFilter, PlaneGeometry, RedFormat, RepeatWrapping, RGBAFormat, RGFormat, SRGBColorSpace, type Texture, UnsignedByteType, Vector2, Vector3, Vector4, type IUniform } from 'three';
import { GRID_H, GRID_W } from '../engine/balance';
import { dice, mix } from '../engine/random';
import { atOnce, type Steps } from './steps';
import { age, BROKEN, CLEAN, fill, type Pen, type Roll, SIZE, STAINED, type Stuffing, WORN } from './pens';

/** Where something is laid into the main floor: in front of the doors, from door to door, along the back wall, in the middle, in a corner, over one side of the room, here and there, or in one row right across. */
export type Way = 'door' | 'path' | 'wall' | 'middle' | 'corner' | 'spots' | 'row';
export interface Floor {
  name: string;
  /** How much of a metal it is. */
  metal: number;
  stuff: Stuffing;
  /** How dark the line between two tiles is, from 0 to 1. */
  seam: number;
  /** How many of the tiles are part of a larger plate or slab, inside of which the lines are faint. */
  plates?: number;
  /** All tiles lie one way, instead of each being turned at random so that the same marks do not repeat in rows. */
  fixed?: boolean;
  /** One surface that takes no notice of the tiles. */
  seamless?: boolean;
  /** Loose, such as sand: seamless as well, and it runs out into the floor beside it instead of ending at a trim. */
  soft?: boolean;
  /** Too bold to fill a room: only ever laid into another, in one of these ways. */
  small?: Way[];
  /** Numbers of the floors that look right laid into this one. Bold ones may go into any. */
  beside?: number[];
  /** How it is laid into others, for those that are not small. */
  as?: Way[];
  /** `base` is the same for every version of this floor. So is `veins` for drawing and shining the same one. */
  draw: (colour: Pen, height: Pen, rough: Pen, roll: Roll, base: Roll, veins: () => Roll) => void;
  /** What gives light, on black, in shades of one colour. */
  shine?: (light: Pen, veins: () => Roll) => void;
  /** The colour a tile is tinted. */
  tint?: (x: number, y: number) => string;
}
/** What has got onto the floors of a world, light and dark, with how rough each is, and the strip of metal, wood or stone round what is laid in. */
export interface Ground {
  light: [color: string, rough: number];
  dark: [color: string, rough: number];
  trim: [color: string, rough: number, metal: number];
}
/** What a room looks like from above, for whatever is on its floor. */
export interface Plan {
  w: number;
  h: number;
  /** The middles of the doors in the right wall, and of the one in the left wall, if there is one. */
  doors: number[];
  entry: number | null;
}
/** One floor of a room. `at` is how far inside it a place is, in tiles, or below 0 outside of it. The main one is everywhere. */
export interface Coat {
  floor: Floor;
  at?: (x: number, y: number) => number;
}

const MOST = 3;
/** Dots for each tile in the picture of stains, cracks and edges. */
const FINE = 32;
const FAR = 1;
/** Where there is a reason for it, such as a door. A room is never simply split in two. */
const usual = ({ soft }: Floor): Way[] => (soft ? ['corner', 'corner', 'path', 'spots'] : ['door', 'door', 'path']);
/** Two of these in one room would cut each other up. */
const CLASH: Partial<Record<Way, Way[]>> = { path: ['middle', 'door', 'row'], middle: ['path', 'row'], door: ['path'], row: ['path', 'middle'] };
const box = (x0: number, y0: number, x1: number, y1: number) => (x: number, y: number) => {
  const [dx, dy] = [Math.min(x - x0, x1 - x), Math.min(y - y0, y1 - y)];
  return dx > 0 && dy > 0 ? Math.min(dx, dy) : -Math.hypot(Math.min(0, dx), Math.min(0, dy));
};
const round = (cx: number, cy: number, r: number) => (x: number, y: number) => r - Math.hypot(x - cx, y - cy);
type Shape = NonNullable<Coat['at']>;
const any = (shapes: Shape[]): Shape => (x, y) => shapes.reduce((most, s) => Math.max(most, s(x, y)), -9);

/** The part of the room that a floor laid in this way takes up. */
export function area(way: Way, soft: boolean, { w, h, doors, entry }: Plan, roll: Roll): Shape {
  const [OUT, all] = [3, [...doors.map((d) => ({ x: w, y: d })), ...(entry === null ? [] : [{ x: 0, y: entry }])]];
  switch (way) {
    case 'door': {
      const deep = 2 + (w > 10 ? roll(2) : 0);
      return any(all.map(({ x, y }) => (x ? box(w - deep, y - 1, w + OUT, y + 1) : box(-OUT, y - 1, deep, y + 1))));
    }
    case 'path': {
      const turn = Math.floor(w / 2) - 1 + roll(3);
      const from = entry ?? doors[0] ?? Math.floor(h / 2);
      const legs = [[-OUT, from, turn, from], ...(doors.length ? doors : [from]).flatMap((d) => [[turn, Math.min(from, d), turn, Math.max(from, d)], [turn, d, w + OUT, d]])] as [number, number, number, number][];
      if (!soft) return any(legs.map(([x0, y0, x1, y1]) => box(x0 - 1, y0 - 1, x1 + 1, y1 + 1)));
      return any(legs.map(([x0, y0, x1, y1]) => (x, y) => 0.85 - Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1))));
    }
    case 'wall': {
      const from = roll(2) ? 0 : 2 * roll(2);
      const to = from ? w : w - 2 * roll(3);
      return box(from || -OUT, -OUT, to === w ? w + OUT : to, 1);
    }
    case 'row': {
      const y = entry !== null ? entry - 1 : (doors[0] ?? Math.floor(h / 2)) - 1;
      return box(-OUT, y + roll(2), w + OUT, y + 1);
    }
    case 'middle': {
      const [x, y] = [2 + roll(2), h > 8 ? 2 + roll(2) : 2];
      return box(x, y, w - x, h - y);
    }
    case 'corner': {
      const corners = [[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => ({ x: x!, y: y!, r: 2 + roll(20) / 10 }));
      const first = roll(4);
      return any([corners[first]!, corners[(first + 1 + roll(3)) % 4]!].flatMap(({ x, y, r }) => [round(x, y, r), round(x ? x - r * 0.7 : r * 0.7, y, r * 0.75)]));
    }
    case 'spots': {
      const spots: { x: number; y: number }[] = [];
      for (let i = 0; i < 30 && spots.length < 3 + roll(2); i++) {
        const s = { x: 1 + roll(w - 2), y: roll(h - 1) };
        if (spots.every((o) => Math.abs(o.x - s.x) + Math.abs(o.y - s.y) > 3)) spots.push(s);
      }
      if (soft) return any(spots.flatMap(({ x, y }) => [round(x + 0.5, y + 0.5, 0.7 + roll(8) / 10), round(x + roll(20) / 10 - 0.5, y + roll(20) / 10 - 0.5, 0.6 + roll(6) / 10)]));
      return any(spots.map(({ x, y }) => box(x, y, Math.min(w, x + 1 + roll(2)), y + 1)));
    }
  }
}

/** Which floors a room is made of and where they go. Without a seed it is all one floor. */
export function lay(floors: Floor[], chosen: number, seed: number | undefined, plan: Plan, also?: number): Coat[] {
  const own = floors[chosen]!;
  if (seed === undefined) return [{ floor: own }];
  const roll = dice(mix(seed, 977));
  const one = <T>(list: T[]) => list[roll(list.length)]!;
  const mains = floors.filter((f) => !f.small);
  const main = own.small ? one(mains) : own;
  const bold = own.small ? own : also !== undefined ? floors[also]! : roll(5) < 2 ? one(floors.filter((f) => f.small)) : null;
  const near = (main.beside ?? []).map((i) => floors[i]!).filter((f) => f !== bold && (!bold || !f.small));
  const coats: Coat[] = [{ floor: main }];
  const [taken, hard]: [Way[], Way[]] = [[], []];
  // A way straight along a wall would cut the room in two.
  const from = plan.entry ?? plan.doors[0]!;
  const along = plan.doors.every((d) => d === from) && (from <= 2 || from >= plan.h - 2);
  const put = (floor: Floor, ways: Way[]) => {
    // Not twice in the same place, nor right across what is there already.
    const free = ways.map((way) => (way === 'path' && !floor.soft && along ? 'door' : way)).filter((way) => !taken.includes(way) && (floor.soft || !CLASH[way]?.some((o) => hard.includes(o))));
    if (!free.length) return;
    const way = one(free);
    taken.push(way);
    if (!floor.soft) hard.push(way);
    coats.push({ floor, at: area(way, floor.soft === true, plan, roll) });
  };
  // Another plain one in most rooms, and then on top of it now and then a bold one.
  if (near.length && roll(6)) {
    const other = one(near);
    put(other, other.small ?? other.as ?? usual(other));
  }
  if (bold) put(bold, bold.small!);
  else if (near.length > 1 && roll(2)) {
    const third = one(near.filter((f) => f !== coats[1]?.floor));
    if (third) put(third, third.small ?? third.as ?? usual(third));
  }
  return coats;
}

const canvas = () => {
  const el = document.createElement('canvas');
  el.width = el.height = SIZE;
  return el.getContext('2d', { willReadFrequently: true })!;
};
let pens: [Pen, Pen, Pen, Pen] | null = null;
/** Draws one version of a floor: into `paint` its colour and how rough it is, and into `shape` how high it is and how much of it shines. */
function picture(floor: Floor, version: number, seed: number, paint: Uint8Array, shape: Uint8Array): Color {
  const [c, h, r, e] = (pens ??= [canvas(), canvas(), canvas(), canvas()]);
  const roll = dice(mix(seed, version * 71 + 5));
  const veins = () => dice(mix(seed, version * 31 + 9));
  for (const pen of pens) { pen.setLineDash([]); pen.lineCap = 'butt'; }
  floor.draw(c, h, r, roll, dice(mix(seed, 3)), veins);
  if (!floor.soft && !floor.seamless) age(c, h, r, roll, version, floor.stuff);
  const read = (pen: Pen) => pen.getImageData(0, 0, SIZE, SIZE).data;
  const [colour, high, rough] = [read(c), read(h), read(r)];
  for (let i = 0; i < SIZE * SIZE; i++) {
    paint[i * 4] = colour[i * 4]!;
    paint[i * 4 + 1] = colour[i * 4 + 1]!;
    paint[i * 4 + 2] = colour[i * 4 + 2]!;
    paint[i * 4 + 3] = rough[i * 4]!;
    shape[i * 2] = high[i * 4]!;
    shape[i * 2 + 1] = 0;
  }
  const glow = new Color(0);
  if (!floor.shine) return glow;
  fill(e, '#000');
  floor.shine(e, veins);
  const light = read(e);
  let [most, best] = [1, 0];
  const strong = (i: number) => Math.max(light[i]!, light[i + 1]!, light[i + 2]!);
  for (let i = 0; i < light.length; i += 4) if (strong(i) > most) [most, best] = [strong(i), i];
  // Everything here is kept as the eye sees it, and only the shader makes light of it.
  for (let i = 0; i < SIZE * SIZE; i++) shape[i * 2 + 1] = Math.round((strong(i * 4) / most) * 255);
  return glow.setRGB(light[best]! / 255, light[best + 1]! / 255, light[best + 2]! / 255, SRGBColorSpace);
}

/** How often each version comes up. A floor with fewer of them leaves out the last ones. */
const STATES = [CLEAN, CLEAN, CLEAN, CLEAN, WORN, WORN, WORN, BROKEN, STAINED, STAINED];

const VERTEX = /* glsl */ `varying vec2 vAt;`;
const FRAGMENT = /* glsl */ `
varying vec2 vAt;
uniform highp sampler2DArray paint, shape;
uniform highp sampler2D cells;
uniform sampler2D marks;
uniform vec2 roomy;
uniform int coats;
// Metal, whether it is seamless, how dark its lines are, and how well cracks and stains show on it.
uniform vec4 nature[${MOST}];
// How ragged its edge is, or 0 for a trim.
uniform float ragged[${MOST}];
uniform vec3 glows[${MOST}];
uniform vec4 lighter, darker, trimmed;
uniform float trimMetal;
uniform sampler2D grain;
// Smooth noise from a small picture of random dots, which costs far less than working it out.
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); return texture2D(grain, (i + f * f * (3. - 2. * f) + .5) / 64.).r; }
struct Lain { vec3 color; float rough, metal, high; vec2 slope; vec3 light; };
vec2 gx, gy;
float dot1;
float highAt(vec3 uv, vec2 x, vec2 y) { return textureGrad(shape, uv, x, y).r; }
Lain pattern(vec2 uv, float layer, vec2 x, vec2 y) {
  vec4 p = textureGrad(paint, vec3(uv, layer), x, y);
  vec2 s = textureGrad(shape, vec3(uv, layer), x, y).rg;
  Lain l;
  l.color = p.rgb; l.rough = p.a; l.high = s.r; l.light = vec3(s.g * s.g);
#ifdef LEAN
  l.slope = vec2(0.);
#else
  l.slope = vec2(highAt(vec3(uv + x, layer), x, y), highAt(vec3(uv + y, layer), x, y)) - s.r;
#endif
  return l;
}
Lain lain(int i, float n) {
  vec2 tile = clamp(floor(vAt), vec2(0.), roomy - 1.);
  ivec2 cell = ivec2(tile) + ivec2(0, i * ${GRID_H});
  vec4 c = texelFetch(cells, cell, 0);
  float id = c.a;
  float layer = floor(id / 256.);
  int bits = int(mod(id, 256.));
  int turn = bits / 16;
  vec2 p = vAt - tile;
  Lain l;
  if (nature[i].y > .5) {
    // Two pictures at odd angles to the tiles, one or the other coming through.
    mat2 a = mat2(.848, .53, -.53, .848) * .83, b = mat2(.407, -.914, .914, .407) * .71;
    float t = smoothstep(-.06, .06, noise(vAt * .9 + 7.7) + n * .22 - .5);
    if (t < 1.) l = pattern(a * vAt, layer, a * gx, a * gy);
    if (t > 0.) {
      Lain o = pattern(b * vAt + .37, layer + 1., b * gx, b * gy);
      if (t < 1.) { l.color = mix(l.color, o.color, t); l.rough = mix(l.rough, o.rough, t); l.high = mix(l.high, o.high, t); l.slope = mix(l.slope, o.slope, t); l.light = mix(l.light, o.light, t); }
      else l = o;
    }
  } else {
    vec2 q = p - .5, x = gx, y = gy;
    if (turn >= 4) { q.x = -q.x; x.x = -x.x; y.x = -y.x; turn -= 4; }
    if (turn >= 2) { q = -q; x = -x; y = -y; turn -= 2; }
    if (turn == 1) { q = vec2(-q.y, q.x); x = vec2(-x.y, x.x); y = vec2(-y.y, y.x); }
    l = pattern(q + .5, layer, x, y);
  }
  l.color *= c.rgb;
  l.light *= glows[i] * c.rgb;
  l.metal = nature[i].x;
  // The lines between tiles: dark round a whole plate, faint inside it.
  vec4 d = vec4(p.x, 1. - p.x, p.y, 1. - p.y);
  vec4 strong = vec4((bits & 1) != 0, (bits & 2) != 0, (bits & 4) != 0, (bits & 8) != 0);
  float wide = nature[i].y > .5 ? .02 : .011;
  vec4 on = clamp((wide - d) / max(dot1, .004) + .5, 0., 1.) * mix(vec4(.34), vec4(1.), strong);
  float line = max(max(on.x, on.y), max(on.z, on.w)) * nature[i].z;
  l.color *= 1. - .82 * line * (.75 + n * .5);
  l.high -= line * .3;
  l.rough = mix(l.rough, .9, line);
  l.light *= 1. - line;
  return l;
}
void blendIn(inout Lain l, Lain o, float t) {
  l.color = mix(l.color, o.color, t); l.rough = mix(l.rough, o.rough, t); l.metal = mix(l.metal, o.metal, t); l.high = mix(l.high, o.high, t); l.slope = mix(l.slope, o.slope, t); l.light = mix(l.light, o.light, t);
}`;
const MAIN = /* glsl */ `
gx = dFdx(vAt); gy = dFdy(vAt);
dot1 = max(length(gx), length(gy));
vec4 mark = texture2D(marks, vAt / roomy);
float small1 = noise(vAt * 6.5 + 3.7), fine1 = noise(vAt * 21. + 9.7);
float n1 = small1 * .62 + fine1 * .38 - .5;
float edges[${MOST}];
edges[0] = 9.; edges[1] = (mark.b - .5) * ${(2 * FAR).toFixed(1)}; edges[2] = (mark.a - .5) * ${(2 * FAR).toFixed(1)};
Lain g;
// Whatever lies on top everywhere here hides the rest.
int from = 0;
for (int i = 1; i < coats; i++) if (edges[i] > .6) from = i;
g = lain(from, n1);
float hard = nature[from].w, extra = 0.;
for (int i = from + 1; i < coats; i++) {
  if (edges[i] < -.6) continue;
  Lain o = lain(i, n1);
  float t;
  if (ragged[i] > 0.) t = smoothstep(-.07, .07, edges[i] + n1 * ragged[i] + (o.high - g.high) * .12);
  else t = clamp(edges[i] / max(dot1, .004) + .5, 0., 1.);
  blendIn(g, o, t);
  hard = mix(hard, nature[i].w, t);
  if (ragged[i] > 0.) { g.color *= 1. - .35 * smoothstep(.16, 0., abs(edges[i] + n1 * ragged[i] + .1)); continue; }
  float strip = clamp((.045 - abs(edges[i])) / max(dot1, .004) + .5, 0., 1.);
  Lain s = Lain(trimmed.rgb * (.75 + small1 * .5), trimmed.a, trimMetal, .8, vec2(0.), vec3(0.));
  blendIn(g, s, strip);
  // It stands up a little, so there is a shadow along it.
  g.color *= 1. - .5 * smoothstep(.13, .045, abs(edges[i])) * (1. - strip);
}
float crack = smoothstep(.8, .94, mark.g + (fine1 - .5) * .18 + (small1 - .5) * .22) * smoothstep(.4, .6, hard);
g.color *= 1. - .55 * crack; g.light *= 1. - crack; extra -= crack * .05; g.rough = mix(g.rough, .95, crack);
float got = (mark.r - .5) * 2., low = (.55 - g.high) * .5;
float pale = smoothstep(.12, .95, got + n1 * .3 + low * .7) * .5, dull = smoothstep(.15, .85, -got + n1 * .35 + low * .5) * .55;
g.color = mix(g.color, lighter.rgb * (.82 + fine1 * .36), pale); g.rough = mix(g.rough, lighter.a, pale); g.metal *= 1. - pale;
g.color = mix(g.color, darker.rgb, dull); g.rough = mix(g.rough, darker.a, dull); g.metal *= 1. - dull * .7;
// Large, slow changes of colour, and dirt.
float broad = noise(vAt * .42 + 1.7) * .6 + noise(vAt * 1.25 + 5.7) * .4;
float dirt = broad * .4 + small1 * .35 + fine1 * .25;
diffuseColor.rgb = g.color * mix(.62, 1.16, smoothstep(.2, .8, broad)) * mix(.66, 1.12, smoothstep(.25, .72, dirt));
diffuseColor.rgb *= mix(vec3(1.05, 1., .94), vec3(.95, 1., 1.06), noise(vAt.yx * .5 + 22.7));`;

/** Of these there are two for a whole visit, as during the way to the next room both can be seen. */
class GroundMaterial extends MeshStandardMaterial {
  readonly own: Record<string, IUniform> = {};
  constructor() {
    super({ roughness: 1, metalness: 1 });
    this.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.own);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERTEX}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position.xz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\n${FRAGMENT}`)
        .replace('#include <color_fragment>', MAIN)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(g.rough + (dirt - .5) * -.4 + (fine1 - .5) * .18, .12, 1.);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = g.metal * smoothstep(.15, .5, dirt);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifndef LEAN
{
  vec3 sx = normalize(dFdx(-vViewPosition)), sy = normalize(dFdy(-vViewPosition));
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float d = dot(sx, r1);
  vec2 rise = clamp(g.slope + vec2(dFdx(extra), dFdy(extra)), -.22, .22) * 2.5;
  normal = normalize(abs(d) * normal - sign(d) * (rise.x * r1 + rise.y * r2));
}
#endif`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += g.light * 1.6;');
    };
  }
  customProgramCacheKey() {
    return 'ground';
  }
}
const materials: GroundMaterial[] = [];
let lean = false;
/** For slow machines: without the light catching on bumps, which takes most of the work. */
export function leaner(): void {
  if (lean) return;
  lean = true;
  for (const m of materials) thin(m);
}
const thin = (m: GroundMaterial) => { m.defines = { ...m.defines, LEAN: '' }; m.needsUpdate = true; };
let grain: DataTexture | null = null;
/** Random dots, once for all floors. */
function dots(): DataTexture {
  if (grain) return grain;
  const roll = dice(4);
  grain = new DataTexture(Uint8Array.from({ length: 64 * 64 }, () => roll(256)), 64, 64, RedFormat, UnsignedByteType);
  grain.wrapS = grain.wrapT = RepeatWrapping;
  grain.magFilter = grain.minFilter = LinearFilter;
  grain.needsUpdate = true;
  return grain;
}

/** Stains, cracks and how far it is to the edges of what is laid in, for the whole room. */
function marksOf(coats: Coat[], { w, h, doors, entry }: Plan, roll: Roll, plain: boolean): DataTexture {
  const [wide, high] = [w * FINE, h * FINE];
  const draw = (color: string) => {
    const el = document.createElement('canvas');
    [el.width, el.height] = [wide, high];
    const pen = el.getContext('2d', { willReadFrequently: true })!;
    pen.fillStyle = color;
    pen.fillRect(0, 0, wide, high);
    return pen;
  };
  // Grey is clean. Lighter and darker are the two kinds of stain.
  const stain = draw('#808080');
  const blot = (x: number, y: number, r: number, level: number, much: number) => {
    const g = stain.createRadialGradient(x * FINE, y * FINE, 0, x * FINE, y * FINE, r * FINE);
    g.addColorStop(0, `rgba(${level},${level},${level},${much})`);
    g.addColorStop(0.5, `rgba(${level},${level},${level},${much * 0.6})`);
    g.addColorStop(1, `rgba(${level},${level},${level},0)`);
    stain.fillStyle = g;
    stain.fillRect(0, 0, wide, high);
  };
  // Dirt gathers along the walls, more on some stretches than on others.
  for (let i = 0; i < w + h; i++) {
    const along = roll(2 * (w + h) * 10) / 10;
    const [x, y] = along < w ? [along, 0] : along < 2 * w ? [along - w, h] : along < 2 * w + h ? [0, along - 2 * w] : [w, along - 2 * w - h];
    blot(x, y, 0.6 + roll(12) / 10, i % 4 === 0 ? 255 : 0, 0.42);
  }
  for (let i = 0; i < 4 + roll(3); i++) {
    // A few big ones, each of several that run together.
    const [x, y, level] = [roll(w * 10) / 10, roll(h * 10) / 10, i % 2 ? 255 : 0];
    for (let n = 0; n < 5; n++) blot(x + roll(24) / 10 - 1.2, y + roll(20) / 10 - 1, 0.5 + roll(12) / 10, level, 0.5);
  }
  // Nothing stays where everybody walks.
  for (const [x, y] of [...doors.map((d) => [w, d]), ...(entry === null ? [] : [[0, entry]])] as [number, number][]) blot(x, y, 1.7, 128, 0.9);
  const split = draw('#000');
  split.lineCap = split.lineJoin = 'round';
  const crack = (x: number, y: number, way: number, steps: number) => {
    const points: [number, number][] = [[x, y]];
    for (let i = 0; i < steps; i++) {
      way += (roll(200) - 100) / 170;
      const long = 0.2 + roll(35) / 100;
      points.push([(x += Math.cos(way) * long), (y += Math.sin(way) * long)]);
      if (steps > 5 && !roll(5)) crack(x, y, way + (roll(2) ? 0.9 : -0.9), 2 + roll(3));
    }
    // From wide and dark to thin and light, so that it slopes up to the middle however large it is drawn.
    split.globalCompositeOperation = 'lighten';
    for (let i = 1; i <= 8; i++) {
      split.strokeStyle = `rgb(${i * 32 - 1},${i * 32 - 1},${i * 32 - 1})`;
      split.lineWidth = (9 - i) * 0.95 + 0.3;
      split.beginPath();
      points.forEach(([px, py], n) => (n ? split.lineTo(px * FINE, py * FINE) : split.moveTo(px * FINE, py * FINE)));
      split.stroke();
    }
  };
  if (!plain) for (let i = 0; i < 2 + roll(3); i++) crack(roll(w * 10) / 10, roll(h * 10) / 10, roll(628) / 100, 4 + roll(7));
  const [stains, cracks] = [stain, split].map((pen) => pen.getImageData(0, 0, wide, high).data) as [Uint8ClampedArray, Uint8ClampedArray];
  const data = new Uint8Array(wide * high * 4);
  for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) {
    const i = (y * wide + x) * 4;
    data[i] = plain ? Math.round(128 + (stains[i]! - 128) * 0.6) : stains[i]!;
    data[i + 1] = cracks[i]!;
    for (const n of [1, 2]) {
      const far = coats[n]?.at?.((x + 0.5) / FINE, (y + 0.5) / FINE) ?? -FAR;
      data[i + 1 + n] = Math.round((Math.max(-1, Math.min(1, far / FAR)) * 0.5 + 0.5) * 255);
    }
  }
  const t = new DataTexture(data, wide, high, RGBAFormat, UnsignedByteType);
  t.magFilter = t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Joins tiles into larger plates, and says for each tile at which of its sides (left, right, back and front) there is a line that shows. */
function joints(share: number, w: number, h: number, roll: Roll): { sides: Uint8Array; plate: Uint8Array } {
  const [sides, plate] = [new Uint8Array(w * h), new Uint8Array(w * h)];
  let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (plate[y * w + x]) continue;
    const joined = roll(100) < share * 100;
    const [a, b] = joined ? ([[2, 2], [2, 1], [1, 2], [3, 1]] as const)[roll(4)]! : [1, 1];
    let wide = 1;
    while (wide < a && x + wide < w && !plate[y * w + x + wide]) wide++;
    const deep = Math.min(b, h - y);
    n = (n % 250) + 1;
    for (let j = 0; j < deep; j++) for (let i = 0; i < wide; i++) {
      plate[(y + j) * w + x + i] = n;
      sides[(y + j) * w + x + i] = (i ? 0 : 1) | (i === wide - 1 ? 2 : 0) | (j ? 0 : 4) | (j === deep - 1 ? 8 : 0);
    }
  }
  return { sides, plate };
}

/** Where the samples of every floor are, each two tiles square: the back left tile of each. */
export function samplesOf(many: number, w: number, h: number): { x: number; y: number }[] {
  const columns = Math.floor(w / 2);
  const rows = Math.ceil(many / columns);
  return Array.from({ length: many }, (_, i) => ({ x: (i % columns) * 2, y: h - (rows - Math.floor(i / columns)) * 2 }));
}
/** Makes the floor of a room. With `all` there is one of each kind to look at along the front, and the rest is that one. `own` is for a floor that stays while rooms come and go. */
export function groundOf(floors: Floor[], ground: Ground, coats: Coat[], plan: Plan, seed: number, all: number | null = null, own = false): Mesh<PlaneGeometry, MeshStandardMaterial> {
  return spread(atOnce(groundSteps(floors, ground, coats, plan, seed, all)), own);
}
/** Everything about a floor that takes long, before it is on one. */
export interface Drawn {
  w: number;
  h: number;
  values: Record<string, unknown>;
  textures: Texture[];
}
export function spread({ w, h, values, textures }: Drawn, own = false): Mesh<PlaneGeometry, MeshStandardMaterial> {
  const material = own || materials.length < 2 ? new GroundMaterial() : materials.shift()!;
  if (lean && material.defines?.LEAN === undefined) thin(material);
  if (!own) materials.push(material);
  for (const [name, value] of Object.entries(values)) (material.own[name] ??= { value: null }).value = value;
  const geometry = new PlaneGeometry(w, h).rotateX(-Math.PI / 2).translate(w / 2, 0, h / 2);
  geometry.addEventListener('dispose', () => textures.forEach((t) => t.dispose()));
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}
export function* groundSteps(floors: Floor[], ground: Ground, coats: Coat[], plan: Plan, seed: number, all: number | null = null): Steps<Drawn> {
  const { w, h } = plan;
  const roll = dice(mix(seed, 55));

  // Which pictures there have to be.
  const layers: { floor: Floor; version: number }[] = [];
  const first = new Map<Floor, number>();
  const versions = new Map<Floor, number>();
  const want = (floor: Floor, many: number) => {
    if (first.has(floor)) return;
    first.set(floor, layers.length);
    versions.set(floor, many);
    for (let version = 0; version < many; version++) layers.push({ floor, version });
  };
  const seamless = (f: Floor) => f.soft === true || f.seamless === true;
  if (all !== null) for (const f of floors) want(f, seamless(f) ? 2 : 1);
  else coats.forEach(({ floor }, i) => want(floor, seamless(floor) ? 2 : i ? 3 : 4));
  const paint = new Uint8Array(layers.length * SIZE * SIZE * 4);
  const shape = new Uint8Array(layers.length * SIZE * SIZE * 2);
  const glows = new Map<Floor, Color>();
  for (const [i, { floor, version }] of layers.entries()) {
    yield;
    const glow = picture(floor, version, floors.indexOf(floor), paint.subarray(i * SIZE * SIZE * 4, (i + 1) * SIZE * SIZE * 4), shape.subarray(i * SIZE * SIZE * 2, (i + 1) * SIZE * SIZE * 2));
    glows.set(floor, glow);
  }
  yield;
  const pictures = [new DataArrayTexture(paint, SIZE, SIZE, layers.length), new DataArrayTexture(shape, SIZE, SIZE, layers.length)] as const;
  pictures[0].colorSpace = SRGBColorSpace;
  pictures[1].format = RGFormat;
  pictures[0].anisotropy = 4;
  for (const t of pictures) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.magFilter = LinearFilter;
    t.minFilter = LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
  }

  // What every tile looks like, for each of the floors.
  const row = Math.max(GRID_W, w);
  const cells = new Float32Array(row * GRID_H * MOST * 4);
  const tint = new Color();
  const fill1 = (n: number, floorAt: (x: number, y: number) => Floor) => {
    const share = floorAt(0, 0).plates ?? 0;
    const { sides, plate } = joints(share, w, h, roll);
    const tones = Array.from({ length: 251 }, () => 0.93 + roll(14) / 100);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const floor = floorAt(x, y);
      const many = versions.get(floor)!;
      const state = STATES[roll(STATES.length)]!;
      const layer = first.get(floor)! + (seamless(floor) || many < 2 ? 0 : state < many ? state : CLEAN);
      const turn = floor.fixed || seamless(floor) ? 0 : roll(8);
      const at = ((n * GRID_H + y) * row + x) * 4;
      tint.setScalar(seamless(floor) ? 1 : tones[plate[y * w + x]!]!);
      if (floor.tint) tint.set(floor.tint(x, y));
      tint.toArray(cells, at);
      cells[at + 3] = layer * 256 + turn * 16 + (all !== null ? 15 : sides[y * w + x]!);
    }
  };
  if (all !== null) {
    const samples = new Map(samplesOf(floors.length, w, h).flatMap(({ x, y }, i) => [0, 1, w, w + 1].map((more): [number, Floor] => [y * w + x + more, floors[i]!])));
    fill1(0, (x, y) => samples.get(y * w + x) ?? floors[all]!);
  }
  else coats.forEach(({ floor }, i) => fill1(i, () => floor));
  const cellMap = new DataTexture(cells, row, GRID_H * MOST, RGBAFormat, FloatType);
  cellMap.magFilter = cellMap.minFilter = NearestFilter;
  cellMap.needsUpdate = true;

  yield;
  const marks = marksOf(coats, plan, roll, seed === 0);
  const colour = ([color, rough]: readonly [string, number, number?]) => { const c = new Color(color); return new Vector4(c.r, c.g, c.b, rough); };
  const main = coats[0]!.floor;
  const every = <T>(of: (floor: Floor, i: number) => T) => Array.from({ length: MOST }, (_, i) => of(coats[i]?.floor ?? main, i));
  const values: Record<string, unknown> = {
    paint: pictures[0],
    shape: pictures[1],
    cells: cellMap,
    grain: dots(),
    marks,
    roomy: new Vector2(w, h),
    coats: coats.length,
    nature: every((f) => new Vector4(f.metal, seamless(f) ? 1 : 0, f.seam, !f.soft && (f.stuff === 'stone' || f.stuff === 'tile') ? 1 : 0)),
    // Sand blows over the edge of a stone as well, but only a little.
    ragged: every((f) => (f.soft ? 0.75 : main.soft ? 0.32 : 0)),
    glows: every((f) => { const { r, g, b } = glows.get(f) ?? new Color(0); return new Vector3(r, g, b); }),
    lighter: colour(ground.light),
    darker: colour(ground.dark),
    trimmed: colour(ground.trim),
    trimMetal: ground.trim[2],
  };
  return { w, h, values, textures: [...pictures, cellMap, marks] };
}
