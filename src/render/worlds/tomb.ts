/** A tomb under the dunes: sandstone, worn paint, reed pillars, and sand in every corner. */
import { BufferAttribute, BufferGeometry, Matrix4, TorusGeometry } from 'three';
import { dice } from '../../engine/random';
import { loft, lump, paint, range, sheet, tube } from '../clay';
import { floors, ground } from '../floors/tomb';
import { at, ball, glow, move, type Part, plain, slab, type Stuff, taper, V } from '../real';
import type { Theme } from '../theme';

const STONE: Stuff = ['#8d744f', 0.9, 0, 0, 1.5];
const DARK: Stuff = ['#5f4a30', 0.9, 0, 0, 1.4];
const PALE: Stuff = ['#a48b64', 0.88, 0, 0, 1.3];
const SAND: Stuff = ['#a5804e', 0.98, 0, 0, 0.5];
const PAINTED: Stuff = ['#fff', 0.9, 0, 0, 1];
const BRONZE: Stuff = ['#8f6a34', 0.36, 0.9, 0, 0.7];
const GOLD: Stuff = ['#c4943c', 0.3, 0.9, 0, 0.5];
const LAPIS: Stuff = ['#24507e', 0.5, 0.05, 0, 0.8];
const RED: Stuff = ['#8a3a22', 0.8, 0, 0, 1];
const CLAY: Stuff = ['#9a6440', 0.8, 0, 0, 0.9];
const VOID: Stuff = ['#120c07', 0.95, 0, 0, 0.3];

/** Large blocks, close together. */
const blocks = (x: number, w: number, seed: number, colors = ['#8d744f', '#826a47', '#987f59', '#776040']): Part[] => {
  const roll = dice(seed);
  const parts: Part[] = [[plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.285), ['#35281a', 0.95, 0, 0, 0.8]]];
  for (let row = 0; row < 4; row++) {
    const cuts = [[0, 0.44, 1], [0, 0.24, 0.7, 1], [0, 0.56, 1], [0, 0.33, 0.78, 1]][(row + seed) % 4]!;
    for (let i = 0; i < cuts.length - 1; i++) parts.push([slab((cuts[i + 1]! - cuts[i]!) * w - 0.012, 0.365, 0.12, x + ((cuts[i]! + cuts[i + 1]!) / 2) * w, 0.19 + row * 0.375, -0.11 + roll(3) / 100, 0.03), [colors[roll(colors.length)]!, 0.9, 0, 0, 1.6]]);
  }
  return parts;
};

/** Sand blown against the foot of a wall. It is as high at either end as every other one, so that one runs into the next. */
const drift = (x: number, w: number, seed: number, high = 0.1, heaps: [at: number, high: number, wide: number][] = []): Part => {
  const top = (u: number) => 0.05 + Math.sin(u * Math.PI) ** 2 * (high * (0.55 + 0.45 * Math.sin(u * 11 + seed))) + heaps.reduce((n, [a, h, wide]) => n + h * Math.exp(-((((u - a) * w) / wide) ** 2)), 0);
  return [paint(sheet((u, v) => {
    const t = top(u);
    const out = 0.05 + t * 0.75;
    return V(x + u * w, t * (1 - v) ** 1.7 - 0.012 * v, -0.05 + (out + 0.1) * v + 0.012 * Math.sin(u * 31 + v * 7));
  }, 26, 5, 0.004), '#a5804e', ['#c49c62', (p) => 0.35 * Math.sin(p.x * 13 + p.z * 40) + 0.2], ['#7a5c38', (p) => 0.4 - p.y * 5]), SAND];
};

type Pen = CanvasRenderingContext2D;
type Draw = (paint: Pen, cut: Pen) => void;
const DOTS = 128;
const reliefs = new Map<string, BufferGeometry>();
/**
 * A stretch of wall with pictures cut a little into it and painted long ago. Both are drawn first, `DOTS` to a tile: the
 * colours, and how deep each spot is (white is out, black is in). Then a fine net of points takes them on, so that the
 * paint is part of the stone, and worn off it in places.
 */
function relief(name: string, x: number, y: number, z: number, w: number, h: number, draw: Draw, wear = 0.5, fine = 46): Part {
  if (!reliefs.has(name)) {
    const pen = (color: string) => {
      const el = document.createElement('canvas');
      el.width = Math.round(w * DOTS);
      el.height = Math.round(h * DOTS);
      const c = el.getContext('2d', { willReadFrequently: true })!;
      c.fillStyle = color;
      c.fillRect(0, 0, el.width, el.height);
      c.lineCap = c.lineJoin = 'round';
      return c;
    };
    const [colour, cut] = [pen('#927953'), pen('#808080')];
    draw(colour, cut);
    const [W, H] = [colour.canvas.width, colour.canvas.height];
    const [cs, hs] = [colour.getImageData(0, 0, W, H).data, cut.getImageData(0, 0, W, H).data];
    const [nx, ny] = [Math.round(w * fine), Math.round(h * fine)];
    const [spots, colors, faces] = [new Float32Array((nx + 1) * (ny + 1) * 3), new Float32Array((nx + 1) * (ny + 1) * 3), [] as number[]];
    // Flakes, and scratches where hands have been.
    const rough = (a: number, b: number) => Math.sin(a * 7.1 + b * 3.3) * Math.sin(b * 9.7 - a * 2.1) + 0.6 * Math.sin(a * 23 + 4 * Math.sin(b * 11)) * Math.sin(b * 19 + 3 * Math.sin(a * 13)) + 0.35 * Math.sin(a * 51 + b * 37) * Math.sin(b * 61 - a * 29);
    const linear = (n: number) => ((n / 255 + 0.055) / 1.055) ** 2.4;
    const bare = [0.262, 0.172, 0.082];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const n = j * (nx + 1) + i;
      const [u, v] = [(i / nx) * w, (j / ny) * h];
      let [r, g, b, d, k] = [0, 0, 0, 0, 0];
      const step = DOTS / fine / 2;
      for (const ox of [-0.5, 0.5]) for (const oy of [-0.5, 0.5]) {
        const [px, py] = [Math.max(0, Math.min(W - 1, Math.round(u * DOTS + ox * step))), Math.max(0, Math.min(H - 1, Math.round(v * DOTS + oy * step)))];
        const o = (py * W + px) * 4;
        r += linear(cs[o]!); g += linear(cs[o + 1]!); b += linear(cs[o + 2]!); d += hs[o]!; k++;
      }
      const flaked = Math.max(0, Math.min(1, (rough(u * 1.3 + y, v * 1.3) - 1 + wear * 1.6) * 2.2)) * 0.85;
      // Lost along the foot, where the sand has rubbed at it, and at both ends.
      const lost = Math.min(1, Math.max(flaked, 1 - Math.min(1, (h - v) / 0.22), 1 - Math.min(1, Math.min(u, w - u) / 0.1)));
      const shade = 0.86 + 0.14 * Math.sin(u * 4.3 + v * 2.9) * Math.sin(v * 5.1);
      const deep = (d / k / 255 - 0.5) * (1 - lost * 0.45);
      const dark = 1 + Math.min(0, deep) * 0.8;
      [r / k, g / k, b / k].forEach((c, q) => (colors[n * 3 + q] = (c + (bare[q]! - c) * lost) * shade * dark));
      spots.set([u, h - v, deep * 0.05 - flaked * 0.004], n * 3);
      if (i < nx && j < ny) faces.push(n, n + nx + 1, n + 1, n + 1, n + nx + 1, n + nx + 2);
    }
    const made = new BufferGeometry();
    made.setAttribute('position', new BufferAttribute(spots, 3));
    made.setAttribute('color', new BufferAttribute(colors, 3));
    made.setIndex(faces);
    made.computeVertexNormals();
    made.setAttribute('uv', new BufferAttribute(new Float32Array((nx + 1) * (ny + 1) * 2), 2));
    reliefs.set(name, made);
  }
  return [reliefs.get(name)!.clone().translate(x, y, z), PAINTED];
}

const [OCHRE, BRICK, BLUE, GREEN, INK, CREAM] = ['#b3823a', '#86391f', '#255a78', '#3f6a4c', '#33251a', '#bda77c'];
/** Fills a shape in both pictures: painted, and standing out from the ground or sunk into it. */
const shape = (c: Pen, h: Pen, color: string, out: number, draw: (pen: Pen) => void) => {
  for (const [pen, ink] of [[h, `rgb(${out},${out},${out})`], [c, color]] as const) { pen.fillStyle = pen.strokeStyle = ink; pen.beginPath(); draw(pen); }
};
const poly = (...p: number[]) => (pen: Pen) => { for (let i = 0; i < p.length; i += 2) pen.lineTo(p[i]!, p[i + 1]!); pen.closePath(); pen.fill(); };
const line = (wide: number, ...p: number[]) => (pen: Pen) => { pen.lineWidth = wide; for (let i = 0; i < p.length; i += 2) pen.lineTo(p[i]!, p[i + 1]!); pen.stroke(); };
const oval = (x: number, y: number, a: number, b: number, turn = 0) => (pen: Pen) => { pen.ellipse(x, y, a, b, turn, 0, 7); pen.fill(); };

/** Bands of colour, as along the top and the foot of every painted wall. */
const bands = (c: Pen, h: Pen, y: number, wide: number) => {
  shape(c, h, INK, 96, (p) => p.fillRect(0, y - 2, wide, 18));
  for (let x = 0, i = 0; x < wide; x += 16, i++) shape(c, h, [BRICK, CREAM, BLUE, CREAM][i % 4]!, 140, (p) => p.fillRect(x + 1.5, y + 1, 13, 12));
};
const star = (c: Pen, h: Pen, x: number, y: number, s: number) => shape(c, h, '#c9a552', 150, poly(...range(10).flatMap((i) => { const [a, r] = [i * 0.6283 - 1.571, i % 2 ? s * 0.36 : s]; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; })));

/** One sign, about `s` high, with its middle at x and y. */
function sign(c: Pen, h: Pen, kind: number, x: number, y: number, s: number, color: string) {
  const p = (...n: number[]) => n.map((v, i) => (i % 2 ? y : x) + v * s);
  const cut = 72;
  switch (kind) {
    case 0: shape(c, h, color, cut, poly(...p(-0.42, 0.3, -0.2, -0.02, 0.02, -0.34, 0.2, -0.42, 0.36, -0.3, 0.22, -0.24, 0.2, 0.02, 0.02, 0.2))); shape(c, h, color, cut, line(s * 0.07, ...p(0.02, 0.18, 0.02, 0.44, 0.14, 0.44))); break;
    case 1: shape(c, h, color, cut, poly(...p(-0.06, 0.46, -0.04, -0.46, 0.18, -0.24, 0.16, 0.14, 0.03, 0.2, 0.04, 0.46))); break;
    case 2: for (const d of [-0.22, 0, 0.22]) shape(c, h, color, cut, line(s * 0.07, ...p(-0.42, d + 0.05, -0.28, d - 0.05, -0.14, d + 0.05, 0, d - 0.05, 0.14, d + 0.05, 0.28, d - 0.05, 0.42, d + 0.05))); break;
    case 3: shape(c, h, color, cut, line(s * 0.08, ...p(-0.44, 0, -0.2, -0.2, 0.18, -0.2, 0.44, 0, 0.14, 0.13, -0.2, 0.13, -0.44, 0))); shape(c, h, color, cut, oval(x, y - 0.03 * s, s * 0.11, s * 0.11)); shape(c, h, color, cut, line(s * 0.07, ...p(0.02, 0.16, 0.06, 0.42))); break;
    case 4: shape(c, h, color, cut, (q) => { q.arc(x, y + 0.14 * s, s * 0.32, Math.PI, 0); q.closePath(); q.fill(); }); break;
    case 5: shape(c, h, color, cut, line(s * 0.1, ...p(0, 0.44, 0, -0.1))); shape(c, h, color, cut, line(s * 0.1, ...p(-0.22, 0.02, 0.22, 0.02))); shape(c, h, color, cut, (q) => { q.lineWidth = s * 0.09; q.ellipse(x, y - 0.26 * s, s * 0.13, s * 0.18, 0, 0, 7); q.stroke(); }); break;
    case 6: shape(c, h, color, cut, oval(x, y, s * 0.24, s * 0.24)); shape(c, h, CREAM, 110, oval(x, y, s * 0.08, s * 0.08)); break;
    case 7: shape(c, h, color, cut, poly(...p(-0.3, 0.4, -0.3, -0.05, -0.16, -0.05, -0.16, 0.18, 0.3, 0.18, 0.3, 0.4))); break;
    case 8: shape(c, h, color, cut, oval(x, y + 0.02 * s, s * 0.2, s * 0.26)); for (const e of [-1, 1]) { shape(c, h, color, cut, line(s * 0.06, ...p(0.16 * e, -0.1, 0.36 * e, -0.3))); shape(c, h, color, cut, line(s * 0.06, ...p(0.18 * e, 0.12, 0.38 * e, 0.28))); } break;
    default: shape(c, h, color, cut, line(s * 0.08, ...p(-0.3, 0.42, 0.12, -0.3, 0.06, -0.44, -0.12, -0.34)));
  }
}
/** Columns of signs between lines. */
const writing = (c: Pen, h: Pen, x: number, y: number, wide: number, high: number, columns: number, seed: number) => {
  const roll = dice(seed);
  const step = wide / columns;
  for (let i = 0; i <= columns; i++) shape(c, h, '#5d3a22', 84, line(2.4, x + i * step, y, x + i * step, y + high));
  for (let i = 0; i < columns; i++) for (let py = y + step * 0.55; py < y + high - step * 0.4;) {
    const small = roll(3) === 0;
    const color = [BRICK, INK, BLUE, INK, GREEN, INK][roll(6)]!;
    if (small) for (const s of [-1, 1]) sign(c, h, roll(10), x + (i + 0.5 + s * 0.22) * step, py - step * 0.12, step * 0.46, color);
    else sign(c, h, roll(10), x + (i + 0.5) * step, py, step * 0.84, color);
    py += step * (small ? 0.62 : 1.02);
  }
};
/** Somebody in profile, from the feet at x and y up, `s` high, going right or left. `arms` says what they carry. */
function person(c: Pen, h: Pen, x: number, y: number, s: number, way: 1 | -1, { skin = '#8a4a2a', kilt = CREAM, head = 'man', carries = 'jar' }: { skin?: string; kilt?: string; head?: 'man' | 'falcon' | 'king'; carries?: 'jar' | 'staff' | 'gift' } = {}) {
  const p = (...n: number[]) => n.map((v, i) => (i % 2 ? y - v * s : x + v * s * way));
  const o = (cx: number, cy: number, a: number, b: number, turn = 0) => oval(x + cx * s * way, y - cy * s, a * s, b * s, turn * way);
  const out = 176;
  // Legs and feet both to the side, shoulders to the front, as they always are.
  shape(c, h, skin, out, poly(...p(-0.1, 0.4, -0.02, 0.4, -0.1, 0.2, -0.13, 0.03, -0.04, 0.0, -0.2, 0, -0.18, 0.2)));
  shape(c, h, skin, out, poly(...p(0.0, 0.4, 0.09, 0.4, 0.12, 0.2, 0.13, 0.03, 0.24, 0, 0.06, 0, 0.06, 0.2)));
  shape(c, h, skin, out, poly(...p(-0.13, 0.8, 0.15, 0.8, 0.08, 0.62, 0.08, 0.5, -0.07, 0.5, -0.06, 0.62)));
  shape(c, h, kilt, out + 12, poly(...p(-0.08, 0.54, 0.09, 0.54, 0.17, 0.3, -0.13, 0.33)));
  shape(c, h, BRICK, out + 24, line(s * 0.022, ...p(-0.08, 0.535, 0.09, 0.535)));
  // Collar.
  shape(c, h, BLUE, out + 16, poly(...p(-0.1, 0.81, 0.12, 0.81, 0.06, 0.73, -0.04, 0.73)));
  shape(c, h, OCHRE, out + 20, line(s * 0.018, ...p(-0.06, 0.755, 0.08, 0.755)));
  shape(c, h, skin, out, poly(...p(-0.02, 0.8, 0.04, 0.8, 0.04, 0.88, -0.02, 0.88)));
  if (head === 'falcon') {
    shape(c, h, GREEN, out + 6, o(0.02, 0.915, 0.062, 0.058)); shape(c, h, INK, out + 6, poly(...p(0.06, 0.93, 0.12, 0.895, 0.07, 0.885))); shape(c, h, BLUE, out + 2, poly(...p(-0.04, 0.95, -0.02, 0.86, -0.02, 0.76, -0.09, 0.76, -0.08, 0.9)));
    shape(c, h, '#b8542a', out + 20, o(0.01, 1.04, 0.075, 0.075));
  } else {
    shape(c, h, skin, out, o(0.028, 0.915, 0.055, 0.06)); shape(c, h, skin, out, poly(...p(0.07, 0.94, 0.098, 0.905, 0.06, 0.885)));
    if (head === 'king') { shape(c, h, BLUE, out + 14, poly(...p(0.08, 0.95, 0.05, 0.94, 0.0, 0.9, -0.02, 0.76, -0.1, 0.76, -0.08, 0.92, -0.05, 0.985, 0.03, 1.0))); shape(c, h, OCHRE, out + 22, poly(...p(0.08, 0.965, -0.05, 0.98, -0.1, 1.13, -0.02, 1.2, 0.05, 1.02))); } else shape(c, h, INK, out + 10, poly(...p(0.072, 0.965, 0.03, 0.945, 0.01, 0.9, 0.0, 0.83, -0.075, 0.83, -0.07, 0.93, -0.03, 0.985, 0.04, 0.99)));
  }
  shape(c, h, INK, out + 4, line(s * 0.014, ...p(0.03, 0.922, 0.066, 0.922)));
  if (carries === 'jar') {
    shape(c, h, skin, out + 8, line(s * 0.042, ...p(0.12, 0.77, 0.25, 0.72, 0.31, 0.86))); shape(c, h, skin, out + 8, line(s * 0.042, ...p(-0.1, 0.77, 0.1, 0.62, 0.27, 0.8)));
    shape(c, h, BRICK, out + 14, o(0.31, 0.93, 0.062, 0.075)); shape(c, h, OCHRE, out + 18, line(s * 0.03, ...p(0.275, 1.01, 0.345, 1.01)));
  } else if (carries === 'gift') {
    shape(c, h, skin, out + 8, line(s * 0.042, ...p(0.12, 0.77, 0.2, 0.64, 0.33, 0.7))); shape(c, h, skin, out + 8, line(s * 0.042, ...p(-0.1, 0.77, 0.05, 0.6, 0.31, 0.67)));
    shape(c, h, OCHRE, out + 16, poly(...p(0.2, 0.75, 0.44, 0.75, 0.42, 0.71, 0.22, 0.71))); for (const [d, col] of [[0.25, GREEN], [0.32, BRICK], [0.38, BLUE]] as const) shape(c, h, col, out + 16, o(d, 0.785, 0.032, 0.036));
  } else {
    shape(c, h, OCHRE, out + 8, line(s * 0.02, ...p(0.31, 0, 0.31, 0.92, 0.25, 0.97))); shape(c, h, skin, out + 14, line(s * 0.042, ...p(0.12, 0.77, 0.2, 0.62, 0.31, 0.66))); shape(c, h, skin, out + 14, line(s * 0.042, ...p(-0.1, 0.77, -0.17, 0.6, -0.15, 0.46)));
    shape(c, h, OCHRE, out + 14, line(s * 0.024, ...p(-0.15, 0.46, -0.15, 0.34))); shape(c, h, OCHRE, out + 14, o(-0.15, 0.48, 0.026, 0.04));
  }
}

/** A pillar like a bundle of reeds, half out of the wall, tied at the neck and opening above. */
const reeds = (x: number, z: number, r: number, high: number, whole = false): Part[] => {
  const ridges = (a: number, t: number) => 1 + (t > 0.09 && t < 0.72 ? 0.055 * Math.abs(Math.cos(a * 4)) - 0.03 : 0);
  const body = loft([[x, 0.1, z, r * 0.84], [x, 0.2, z, r * 1.0], [x, high * 0.4, z, r * 0.95], [x, high * 0.7, z, r * 0.82], [x, high * 0.8, z, r * 0.98], [x, high * 0.88, z, r * 1.12], [x, high * 0.96, z, r * 0.92]], { sides: whole ? 40 : 32, fine: 4, ends: 'flat', shape: ridges });
  const stripes = (y0: number, hues: string[]): [string, (p: { y: number }) => number][] => hues.map((hex, i) => [hex, (p) => (Math.abs(p.y - y0 - i * 0.034) < 0.017 ? 0.8 : 0)]);
  const [a, b] = [high * 0.7, high * 0.16];
  return [
    [paint(body, '#97805a', ...stripes(a, [BLUE, OCHRE, BRICK, OCHRE, BLUE]), [GREEN, (p) => (p.y > high * 0.83 ? 0.6 * Math.max(0, Math.sin(Math.atan2(p.z - z, p.x - x) * 8)) : 0)], [BRICK, (p) => (p.y < b + 0.1 ? 0.65 * Math.max(0, Math.sin(Math.atan2(p.z - z, p.x - x) * 8 + 0.8)) : 0)], ['#8d744f', (p) => 0.55 + 0.6 * Math.sin(p.x * 23 + p.y * 9) * Math.sin(p.y * 13 + p.z * 17)], ['#5f4a30', (p) => 0.6 - p.y * 3]), PAINTED],
    [taper(V(x, 0, z), V(x, 0.12, z), r * 1.24, r * 1.12, 28), DARK],
  ];
};
const shards = (x: number, z: number, seed: number, many: number, wide: number): Part[] => {
  const roll = dice(seed);
  return range(many).map((): Part => { const s = 0.02 + roll(35) / 1000; return [at(slab(s * 2.2, s, s * 1.6, 0, 0, 0, 0.008).rotateY(roll(314) / 100).rotateZ(roll(60) / 100 - 0.3), x + (roll(200) / 100 - 1) * wide, s * 0.5, z + (roll(100) / 100) * 0.1), roll(3) ? STONE : PALE]; });
};
/** What the dead king looks at the world with. Faces along z, its chin at y. */
const mask = (x: number, y: number, z: number, s: number): Part[] => {
  const cloth = paint(lump([0.2 * s, 0.24 * s, 0.12 * s], [], { around: 34, up: 24, before: (p) => { if (p.y < 0) { p.x *= 1 + 0.16 * Math.sin(Math.min(1, -p.y) * 3); } } }), '#c4943c', ['#1f4a7a', (p) => (Math.sin((p.y + Math.abs(p.x) * 0.5) * (92 / s)) > 0.15 ? 1 : 0)]).translate(x, y + 0.14 * s, z - 0.02 * s);
  const face = lump([0.115 * s, 0.155 * s, 0.09 * s], [[0, 0, 0.09 * s, 0.026 * s, 0.02 * s]], { around: 24, up: 18 }).translate(x, y + 0.14 * s, z + 0.055 * s);
  return [[cloth, ['#fff', 0.38, 0.6, 0, 0.6]], [face, GOLD],
    ...[-1, 1].flatMap((e): Part[] => [[ball(0.024 * s, x + e * 0.045 * s, y + 0.165 * s, z + 0.125 * s, [1.5, 0.75, 0.5], 9), ['#efe6d0', 0.3, 0, 0, 0.1]], [ball(0.013 * s, x + e * 0.045 * s, y + 0.165 * s, z + 0.136 * s, [1, 1, 0.5], 8), ['#0a0806', 0.2, 0, 0, 0]], [tube([V(x + e * 0.012 * s, y + 0.19 * s, z + 0.135 * s), V(x + e * 0.05 * s, y + 0.202 * s, z + 0.125 * s), V(x + e * 0.095 * s, y + 0.185 * s, z + 0.095 * s)], 0.007 * s, 0.005 * s, 5), LAPIS]]),
    [taper(V(x, y + 0.012 * s, z + 0.1 * s), V(x, y - 0.11 * s, z + 0.12 * s), 0.02 * s, 0.028 * s, 9), LAPIS]];
};
const jar = (x: number, z: number, s: number, stuff: Stuff, lid = false): Part[] => [
  [loft([[x, 0, z, 0.07 * s], [x, 0.08 * s, z, 0.12 * s], [x, 0.26 * s, z, 0.16 * s], [x, 0.42 * s, z, 0.13 * s], [x, 0.5 * s, z, 0.075 * s], [x, 0.56 * s, z, 0.09 * s]], { sides: 20, fine: 4, ends: 'flat' }), stuff],
  lid ? [ball(0.085 * s, x, 0.6 * s, z, [1, 1.15, 1], 14), PALE] : [taper(V(x, 0.562 * s, z), V(x, 0.566 * s, z), 0.066 * s, 0.066 * s, 14), VOID],
];

export const tomb: Theme = {
  name: 'Desert tomb',
  outside: 'dunes',
  lip: ['#75603f', 0.92, 0, 0, 0.39],
  posts: ['#86704c', 0.92, 0, 0, 0.39],
  names: { crate: 'Sarcophagus', tall: 'Broken pillar', barrel: 'Clay jar' },
  floors,
  ground,
  beams: true,
  walls: [
    { name: 'Sandstone blocks', beside: 1, parts: (x, w) => [...blocks(x, w, 4), drift(x, w, 1, 0.1), ...shards(x + 1.5, 0.05, 6, 4, 0.2)] },
    {
      name: 'Old writing', beside: 2,
      parts: (x, w) => [
        [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.24), ['#4a3822', 0.95, 0, 0, 0.8]],
        relief('writing', x, 0.02, -0.055, w, 1.46, (c, h) => { bands(c, h, 8, 256); writing(c, h, 8, 32, 240, 108, 8, 12); bands(c, h, 146, 256); }, 0.62),
        drift(x, w, 2, 0.08, [[0.12, 0.09, 0.3]]),
      ],
    },
    { name: 'Reed pillars', beside: 0, parts: (x, w) => [...blocks(x, w, 7), ...reeds(x + 0.42, -0.02, 0.15, 1.5), ...reeds(x + w - 0.42, -0.02, 0.15, 1.5), [slab(w, 0.13, 0.2, x + w / 2, 1.43, -0.05, 0.02), PALE], drift(x, w, 3, 0.09, [[0.36, 0.1, 0.2]])] },
    {
      name: 'Painted procession', once: true, beside: 0,
      parts: (x, w) => [
        [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.24), ['#4a3822', 0.95, 0, 0, 0.8]],
        relief('procession', x, 0.02, -0.055, w, 1.46, (c, h) => {
          shape(c, h, '#7f6a4a', 118, (p) => p.fillRect(0, 24, 256, 128));
          for (let i = 0; i < 16; i++) star(c, h, 8 + i * 16, 31, 5.5);
          bands(c, h, 4, 256);
          shape(c, h, BRICK, 96, line(3, 0, 151, 256, 151));
          // The one with the falcon's head sits, everybody else brings something.
          shape(c, h, BLUE, 160, poly(20, 151, 20, 112, 50, 112, 50, 151)); shape(c, h, OCHRE, 170, poly(24, 147, 24, 117, 46, 117, 46, 147)); shape(c, h, BLUE, 160, poly(14, 112, 20, 84, 24, 84, 24, 112));
          person(c, h, 38, 140, 86, 1, { head: 'falcon', carries: 'staff', kilt: OCHRE });
          person(c, h, 112, 151, 88, -1, { head: 'king', carries: 'gift' });
          person(c, h, 160, 151, 82, -1, { carries: 'jar' });
          person(c, h, 210, 151, 82, -1, { carries: 'gift', skin: '#a06a3a', kilt: '#c9b68e' });
          for (const [px, k] of [[84, 5], [84, 3], [137, 1], [185, 0], [238, 2], [238, 7]] as const) sign(c, h, k, px, k === 3 || k === 7 ? 66 : 50, 14, INK);
        }, 0.5),
        drift(x, w, 4, 0.05, [[0.9, 0.09, 0.3]]),
      ],
    },
    {
      name: 'Burial niche', once: true, beside: 2,
      parts: (x, w) => {
        const m = x + w / 2;
        // A painted coffin standing in the wall, feet together and arms crossed.
        const coffin = paint(loft([[m, 0.13, -0.03, 0.13, 0.085], [m, 0.17, -0.03, 0.17, 0.1], [m, 0.36, -0.04, 0.155, 0.09], [m, 0.72, -0.04, 0.215, 0.11], [m, 0.9, -0.04, 0.225, 0.115], [m, 1.02, -0.045, 0.15, 0.1], [m, 1.1, -0.05, 0.1, 0.07]], { sides: 30, fine: 5, ends: 'flat' }).rotateY(0), '#b5822f', [BLUE, (p) => (Math.sin(p.y * 58) > 0.45 && p.y < 0.72 ? 0.9 : 0)], [BRICK, (p) => (Math.abs(p.x - m) < 0.035 && p.y < 0.72 ? 1 : 0)], [BLUE, (p) => (p.y > 0.76 && Math.sin(Math.hypot(p.x - m, (p.y - 1.06) * 1.2) * 120) > 0 ? 0.9 : 0)], ['#6d5030', (p) => 0.45 * Math.sin(p.x * 31 + p.y * 17) * Math.sin(p.y * 23 + 1)]);
        return [
          ...blocks(x, 0.56, 11), ...blocks(x + w - 0.56, 0.56, 13), [plain(w - 1.1, 1.5, 0.2, m, 0.75, -0.34), VOID],
          ...[-1, 1].flatMap((s): Part[] => [[slab(0.12, 1.24, 0.2, m + s * 0.45, 0.62, -0.05, 0.02), PALE], ...jar(m + s * 0.76, 0.06, 0.62, s > 0 ? CLAY : PALE, true)]),
          [slab(1.08, 0.13, 0.22, m, 1.28, -0.04, 0.02), PALE], [slab(1.16, 0.1, 0.26, m, 1.4, -0.03, 0.03), STONE], [slab(0.78, 0.13, 0.24, m, 0.065, -0.02, 0.02), DARK],
          [ball(0.055, m, 1.285, 0.075, [1, 1, 0.4], 14), RED], ...[-1, 1].map((s): Part => [tube([V(m + s * 0.05, 1.285, 0.072), V(m + s * 0.22, 1.31, 0.074), V(m + s * 0.42, 1.28, 0.07)], 0.028, 0.008, 6), LAPIS]),
          [coffin, ['#fff', 0.45, 0.3, 0, 0.7]], ...mask(m, 0.96, 0.02, 0.78),
          ...[-1, 1].flatMap((s): Part[] => [[tube([V(m + s * 0.17, 0.86, 0.05), V(m + s * 0.05, 0.76, 0.095), V(m - s * 0.08, 0.84, 0.1)], 0.036, 0.03, 9), GOLD], [taper(V(m - s * 0.08, 0.78, 0.115), V(m - s * 0.12, 1.0, 0.105), 0.011, 0.011, 7), s > 0 ? LAPIS : RED]]),
          drift(x, w, 5, 0.06, [[0.06, 0.06, 0.3]]),
        ];
      },
    },
    {
      name: 'Fallen in', once: true, beside: 0,
      parts: (x, w) => {
        const roll = dice(51);
        const m = x + 1.05;
        // The wall has given way, and the desert is coming through.
        const edge: [number, number][] = [[-0.62, 1.5], [-0.5, 1.2], [-0.56, 0.95], [-0.36, 0.72], [-0.3, 0.5], [0.24, 0.42], [0.4, 0.62], [0.46, 0.9], [0.62, 1.1], [0.56, 1.5]];
        const stones: Part[] = [];
        for (let row = 0; row < 6; row++) for (let i = 0; i < 9; i++) {
          const [bx, by] = [(i + (row % 2 ? 0.5 : 0)) * 0.235, row * 0.25 + 0.125];
          const inside = Math.abs(bx - 1.05) < [0.2, 0.32, 0.38, 0.5, 0.6, 0.66][row]! && row > 0;
          if (inside || bx > w - 0.05) continue;
          const by_ = Math.abs(bx - 1.05) < [0.2, 0.32, 0.38, 0.5, 0.6, 0.66][row]! + 0.2;
          stones.push([at(slab(0.228, 0.243, 0.16, 0, 0, 0, 0.03).rotateZ(by_ ? (roll(20) - 10) / 140 : 0), x + Math.max(0.115, bx), by, -0.12 + roll(5) / 100), [['#8d744f', '#826a47', '#987f59', '#776040'][roll(4)]!, 0.9, 0, 0, 1.6]]);
        }
        const far: Part = [plain(1.5, 1.5, 0.02, m, 0.75, -0.42), ['#141a2c', 0.98, 0, 0, 0]];
        const dune: Part = [paint(sheet((u, v) => V(m - 0.75 + u * 1.5, (0.8 + 0.14 * Math.sin(u * 5 + 0.6)) * (1 - v), -0.4 + v * 0.1), 18, 4, 0.004), '#4a4038', ['#8c7452', (p) => (p.y - 0.62) * 3]), SAND];
        return [
          [plain(0.36, 1.5, 0.3, x + 0.18, 0.75, -0.3), ['#35281a', 0.95, 0, 0, 0.8]], [plain(0.28, 1.5, 0.3, x + w - 0.14, 0.75, -0.3), ['#35281a', 0.95, 0, 0, 0.8]], far, dune,
          ...range(13).map((): Part => [ball(0.006 + roll(4) / 1000, m - 0.55 + roll(110) / 100, 1.0 + roll(48) / 100, -0.4, [1, 1, 0.5], 6), glow('#d8e4ff', 2 + roll(3))]),
          ...stones, ...edge.slice(3, 7).map(([ex, ey], i): Part => [at(slab(0.17 + i * 0.02, 0.13, 0.16, 0, 0, 0, 0.03).rotateZ(roll(90) / 100).rotateX(0.2), m + ex, ey - 0.1, -0.04), STONE]),
          [paint(sheet((u, v) => { const [a, b] = [(u - 0.5) * 1.7, v]; const top = 0.5 * Math.exp(-((a / 0.42) ** 2)) + 0.05; return V(m + a * (0.8 + 0.2 * b), top * (1 - b) ** 1.35 - 0.012 * b, -0.18 + b * (0.2 + top * 0.44)); }, 26, 9, 0.004), '#a5804e', ['#c49c62', (p) => 0.4 * Math.sin(p.x * 17 + p.y * 30) + 0.2]), SAND],
          ...shards(m + 0.55, 0.05, 9, 6, 0.28), drift(x, w, 6, 0.03),
        ];
      },
    },
  ],
  lights: [
    { name: 'Braziers', lamp: '#ff9a40', power: 15, sky: '#b4c2ff', sun: 1.35, air: 0.28 },
    { name: 'Moon shafts', lamp: '#ffb468', power: 10, sky: '#b8ccff', sun: 1.9, air: 0.34 },
    { name: 'Daybreak', lamp: '#ffc07a', power: 10, sky: '#ffd9a8', sun: 2.2, air: 0.38 },
    { name: 'Low fires', lamp: '#ff7a34', power: 15, sky: '#a8a4d8', sun: 1.25, air: 0.27 },
    { name: 'Gold room', lamp: '#ffd27a', power: 15, sky: '#ffe4b8', sun: 1.7, air: 0.34 },
    { name: 'Cursed light', lamp: '#58e0b8', power: 14, sky: '#c0b8a8', sun: 1.35, air: 0.28 },
  ],
  lamp: (x, color) => [
    // A torch in a bronze ring.
    [slab(0.09, 0.2, 0.05, x, 0.98, 0.0, 0.015), BRONZE], [at(new TorusGeometry(0.05, 0.012, 6, 14).rotateX(1.57), x, 0.98, 0.09), BRONZE],
    [taper(V(x, 0.74, 0.05), V(x, 1.1, 0.13), 0.018, 0.032, 8), ['#4a3220', 0.9, 0, 0, 1.2]], [taper(V(x, 1.07, 0.122), V(x, 1.14, 0.138), 0.042, 0.05, 10), ['#2a1c12', 0.95, 0, 0, 1.4]],
    [loft([[x, 1.12, 0.137, 0.04], [x, 1.18, 0.14, 0.052], [x + 0.008, 1.26, 0.145, 0.03], [x + 0.016, 1.36, 0.15, 0.004]], { sides: 9, fine: 3 }), glow(color, 5)],
    [loft([[x - 0.03, 1.15, 0.15, 0.022], [x - 0.036, 1.2, 0.152, 0.018], [x - 0.03, 1.27, 0.155, 0.003]], { sides: 7 }), glow(color, 4)],
  ],
  props: {
    crate: () => {
      // A stone chest, with whoever is in it lying on the lid.
      const lid = paint(loft([[-0.36, 0.6, 0, 0.05, 0.1], [-0.3, 0.605, 0, 0.055, 0.12], [-0.12, 0.6, 0, 0.05, 0.11], [0.1, 0.605, 0, 0.06, 0.17], [0.18, 0.605, 0, 0.055, 0.16], [0.24, 0.6, 0, 0.045, 0.09]], { sides: 24, fine: 4 }), '#a98a55', [BLUE, (p) => (Math.sin(p.x * 60) > 0.5 && p.x < 0.08 ? 0.75 : 0)], [OCHRE, (p) => (Math.abs(p.z) < 0.02 && p.x < 0.08 ? 0.9 : 0)], ['#7a6040', (p) => 0.5 * Math.sin(p.x * 21 + p.z * 33) * Math.sin(p.x * 13 + 2)]);
      const head = move(mask(0, 0, 0, 0.62), new Matrix4().makeTranslation(0.21, 0.615, 0).multiply(new Matrix4().makeRotationY(Math.PI / 2)).multiply(new Matrix4().makeRotationX(-Math.PI / 2)).multiply(new Matrix4().makeScale(0.9, 0.8, 0.7)));
      const band = (s: number): Part[] => [
        ...range(5).map((i): Part => [slab(0.1, 0.24, 0.02, -0.3 + i * 0.15, 0.31, 0.345 * s, 0.006), i % 2 ? RED : LAPIS]), [slab(0.8, 0.03, 0.02, 0, 0.455, 0.35 * s, 0.006), GOLD], [slab(0.8, 0.03, 0.02, 0, 0.165, 0.35 * s, 0.006), GOLD],
        ...range(4).map((i): Part => [slab(0.1, 0.24, 0.02, 0, 0.31, 0, 0.006).rotateY(1.571).translate(0.425 * s, 0, -0.225 + i * 0.15), i % 2 ? LAPIS : RED]),
      ];
      return [[slab(0.9, 0.1, 0.76, 0, 0.05, 0, 0.025), DARK], [slab(0.84, 0.42, 0.68, 0, 0.29, 0, 0.03), STONE], [slab(0.9, 0.1, 0.75, 0, 0.53, 0, 0.03), PALE], ...band(1), ...band(-1), [lid, ['#fff', 0.7, 0.1, 0, 1]], ...head];
    },
    tall: () => {
      const top = (a: number) => 1.24 + 0.11 * Math.sin(a * 1 + 0.6) + 0.05 * Math.sin(a * 3 + 1) + 0.025 * Math.sin(a * 7);
      const shaft = loft([[0, 0.18, 0, 0.29], [0, 0.3, 0, 0.335], [0, 0.6, 0, 0.32], [0, 0.9, 0, 0.3], [0, 1.3, 0, 0.28]], { sides: 48, fine: 5, ends: 'flat', shape: (a) => 1 + 0.05 * Math.abs(Math.cos(a * 4)) });
      // Snapped off, higher on one side.
      const p = shaft.getAttribute('position');
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.95) p.setY(i, 0.95 + ((p.getY(i) - 0.95) / 0.35) * (top(Math.atan2(p.getZ(i), p.getX(i))) - 0.95 - Math.max(0, 0.12 - Math.hypot(p.getX(i), p.getZ(i)))));
      shaft.computeVertexNormals();
      return [[slab(0.86, 0.12, 0.86, 0, 0.06, 0, 0.03), DARK], [taper(V(0, 0.1, 0), V(0, 0.2, 0), 0.4, 0.37, 30), STONE],
        [paint(shaft, '#9a815a', [BLUE, (q) => (Math.abs(q.y - 0.92) < 0.03 ? 0.8 : 0)], [OCHRE, (q) => (Math.abs(q.y - 0.85) < 0.022 ? 0.85 : 0)], [BRICK, (q) => (Math.abs(q.y - 0.79) < 0.024 ? 0.8 : 0)], [GREEN, (q) => (q.y < 0.46 ? 0.55 * Math.max(0, Math.sin(Math.atan2(q.z, q.x) * 8)) : 0)], ['#8d744f', (q) => 0.5 + 0.7 * Math.sin(q.x * 19 + q.y * 9) * Math.sin(q.y * 11 + q.z * 15)], ['#5f4a30', (q) => 0.8 - q.y * 3]), PAINTED],
        [at(slab(0.24, 0.16, 0.18, 0, 0, 0, 0.04).rotateZ(0.4).rotateY(0.7), 0.3, 0.2, 0.3), STONE], [at(slab(0.14, 0.1, 0.12, 0, 0, 0, 0.03).rotateZ(-0.3), -0.33, 0.17, 0.28), PALE],
        [ball(0.3, 0.16, 0.12, 0.22, [1, 0.24, 0.7], 16), SAND]];
    },
    barrel: () => [
      [loft([[0, 0.02, 0, 0.13], [0, 0.1, 0, 0.19], [0, 0.32, 0, 0.29], [0, 0.48, 0, 0.3], [0, 0.6, 0, 0.23], [0, 0.67, 0, 0.13], [0, 0.72, 0, 0.125], [0, 0.76, 0, 0.16]], { sides: 30, fine: 4, ends: 'flat' }), ['#f4e4d2', 0.78, 0, 0, 0.9]],
      ...[0.36, 0.54].map((y, i): Part => [at(new TorusGeometry(i ? 0.272 : 0.3, 0.011, 6, 30).rotateX(1.57), 0, y, 0), DARK]),
      // Signs between the two lines, and a seal of clay on top.
      ...range(12).map((i): Part => { const a = i * 0.5236; return [at(slab(0.012, i % 2 ? 0.07 : 0.035, i % 2 ? 0.02 : 0.07, 0, 0, 0, 0.005), 0.303, 0.45, 0).rotateY(a), DARK]; }),
      [taper(V(0, 0.75, 0), V(0, 0.8, 0), 0.15, 0.11, 20), ['#7a5636', 0.9, 0, 0, 1.4]], [ball(0.04, 0, 0.8, 0, [1, 0.5, 1], 10), RED],
      ...[-1, 1].map((s): Part => [tube([V(0.12 * s, 0.7, 0), V(0.21 * s, 0.72, 0), V(0.25 * s, 0.64, 0), V(0.24 * s, 0.56, 0)], 0.022, 0.026, 8), ['#f4e4d2', 0.78, 0, 0, 0.9]]),
      [ball(0.21, 0, 0.0, 0, [1.25, 0.2, 1.25], 18), SAND],
    ],
    loose: () => [
      // Blue, because that is how the puzzle speaks of them. On runners, so that it can be pushed.
      ...[-0.24, 0.24].map((z): Part => [slab(0.82, 0.1, 0.12, 0, 0.05, z, 0.03), ['#5b3e25', 0.8, 0, 0, 1.3]]), [slab(0.76, 0.5, 0.76, 0, 0.35, 0, 0.03), ['#2c659a', 0.6, 0.05, 0, 0.9]],
      ...[0.13, 0.57].map((y): Part => [slab(0.82, 0.07, 0.82, 0, y, 0, 0.02), ['#b98d3e', 0.42, 0.6, 0, 0.7]]), [slab(0.7, 0.05, 0.7, 0, 0.6, 0, 0.02), ['#2c659a', 0.6, 0.05, 0, 0.9]], [ball(0.1, 0, 0.62, 0, [1, 0.24, 1], 16), GOLD], ...[-1, 1].flatMap((s) => [-1, 1].map((t): Part => [slab(0.07, 0.46, 0.07, s * 0.375, 0.36, t * 0.375, 0.02), ['#b98d3e', 0.42, 0.6, 0, 0.7]])),
      ...range(4).flatMap((i) => move([[ball(0.06, 0, 0.37, 0.385, [1, 1.15, 0.35], 14), GOLD], ...[-1, 1].map((s): Part => [tube([V(s * 0.05, 0.38, 0.388), V(s * 0.15, 0.46, 0.388), V(s * 0.27, 0.42, 0.386)], 0.022, 0.006, 6), GOLD])], new Matrix4().makeRotationY(i * 1.5708))),
    ],
    mirror: () => [
      [taper(V(0, 0, 0), V(0, 0.09, 0), 0.32, 0.28, 24), DARK], [taper(V(0, 0.08, 0), V(0, 0.14, 0), 0.2, 0.12, 20), BRONZE],
      [slab(1.02, 0.74, 0.07, 0, 0.5, 0, 0.03), GOLD], [plain(0.9, 0.62, 0.09, 0, 0.5, 0), ['#fff1d8', 0.03, 1, 0, 0]],
      // The sun between two wings along the top.
      ...[-1, 1].flatMap((f): Part[] => [[ball(0.055, 0, 0.87, 0.02 * f, [1, 1, 0.5], 14), RED], ...[-1, 1].map((s): Part => [tube([V(s * 0.05, 0.87, 0.015 * f), V(s * 0.24, 0.905, 0.015 * f), V(s * 0.48, 0.88, 0.015 * f)], 0.034, 0.01, 7), LAPIS])]),
    ],
    lamp: () => [
      [slab(0.46, 0.08, 0.46, 0, 0.04, 0, 0.02), DARK], [loft([[0, 0.07, 0, 0.12], [0, 0.2, 0, 0.065], [0, 0.3, 0, 0.075], [0, 0.36, 0, 0.17], [0, 0.42, 0, 0.22]], { sides: 24, fine: 4, ends: 'flat' }), BRONZE],
      [at(new TorusGeometry(0.215, 0.018, 7, 28).rotateX(1.57), 0, 0.42, 0), GOLD], [ball(0.17, 0, 0.5, 0), glow('#ffffff', 1.2)],
      ...[0, 1, 2, 3].map((i): Part => { const a = i * 1.571 + 0.785; return [tube([V(Math.cos(a) * 0.21, 0.42, Math.sin(a) * 0.21), V(Math.cos(a) * 0.23, 0.53, Math.sin(a) * 0.23), V(Math.cos(a) * 0.16, 0.66, Math.sin(a) * 0.16)], 0.018, 0.007, 6), BRONZE]; }),
    ],
    door: () => [
      ...[-0.5, 0.5].flatMap((z, i): Part[] => [
        [slab(0.17, 1.12, 0.97, 0, 0.56, z, 0.03), STONE], ...[0.12, 1.02].map((y): Part => [slab(0.21, 0.09, 0.9, 0, y, z, 0.02), DARK]),
        // One great wing on each half.
        ...range(5).map((k): Part => [tube([V(-0.09, 0.62 + k * 0.012, (i ? 0.1 : -0.1)), V(-0.1, 0.84 - k * 0.09, (i ? 1 : -1) * (0.5 - k * 0.02)), V(-0.09, 0.78 - k * 0.13, (i ? 1 : -1) * (0.88 - k * 0.07))], 0.03, 0.016, 6), k % 2 ? LAPIS : GOLD]),
      ]),
      [ball(0.13, -0.075, 0.64, 0, [0.4, 1, 1], 20), GOLD], [ball(0.08, -0.11, 0.64, 0, [0.4, 1, 1], 16), RED], [plain(0.2, 0.035, 1.7, 0, 0.24, 0), glow('#ffb04a', 1.6)],
    ],
  },
};
