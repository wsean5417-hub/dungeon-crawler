/** An overgrown temple: carved stone, roots, vines and moss. */
import { ConeGeometry, TorusGeometry } from 'three';
import { dice } from '../../engine/random';
import { blobs, blotches, CUTS, cracks, fill, planks, seams, SIZE, specks, stones } from '../pens';
import { at, ball, flesh, glow, type Part, plain, slab, type Stuff, taper, V } from '../real';
import type { Theme } from '../theme';

const STONE: Stuff = ['#6d6a56', 0.88, 0, 0, 1.6];
const DARK: Stuff = ['#494837', 0.88, 0, 0, 1.5];
const PALE: Stuff = ['#878268', 0.85, 0, 0, 1.4];
const MOSS: Stuff = ['#4a6226', 0.95, 0, 0, 2];
const LEAF: Stuff = ['#2f6124', 0.55, 0, 0, 0.8];
const BARK: Stuff = ['#4a3823', 0.88, 0, 0, 1.8];
const GOLD: Stuff = ['#c0913a', 0.3, 0.9, 0, 0.6];

const blocks = (x: number, w: number, seed: number, colors = ['#6d6a56', '#5f5d4a', '#7a7560', '#55553f']): Part[] => {
  const roll = dice(seed);
  const parts: Part[] = [[plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.29), ['#1c1d14', 0.95, 0, 0, 0.8]]];
  for (let row = 0; row < 4; row++) {
    const cuts = row % 2 ? [0, 0.32, 0.7, 1] : [0, 0.5, 1];
    for (let i = 0; i < cuts.length - 1; i++) parts.push([slab((cuts[i + 1]! - cuts[i]!) * w - 0.02, 0.36, 0.12, x + ((cuts[i]! + cuts[i + 1]!) / 2) * w, 0.19 + row * 0.375, -0.11 + roll(5) / 100, 0.045), [colors[roll(colors.length)]!, 0.88, 0, 0, 1.8]]);
  }
  return parts;
};
/** A vine hanging down, with leaves either side. */
const vine = (x: number, top: number, long: number, seed: number, z = 0.05): Part[] => {
  const roll = dice(seed);
  const n = Math.max(3, Math.round(long / 0.11));
  const sway = (i: number) => Math.sin(i * 0.9 + seed) * 0.035;
  return Array.from({ length: n }, (_, i): Part[] => {
    const y = top - (i / n) * long;
    const leaf = 0.05 + roll(4) / 100;
    const s = i % 2 ? 1 : -1;
    return [[taper(V(x + sway(i), y, z), V(x + sway(i + 1), y - long / n - 0.01, z), 0.013, 0.011, 5), ['#3b4a20', 0.8, 0, 0, 1]], [at(ball(leaf, 0, 0, 0, [1.15, 0.24, 0.6], 8).rotateZ(-s * (0.5 + roll(50) / 100)), x + sway(i) + s * leaf * 0.85, y, z + 0.02), roll(4) ? LEAF : ['#4b7a2a', 0.55, 0, 0, 0.8]]];
  }).flat();
};
const moss = (x: number, y: number, z: number, r: number): Part => [flesh(r, x, y, z, [1.5, 0.34, 0.8], 0, 12), MOSS];
/** Big leaves fanning out from one spot. */
const fern = (x: number, y: number, z: number, size: number, many = 7): Part[] =>
  Array.from({ length: many }, (_, i): Part => {
    const a = (i / (many - 1) - 0.5) * 2.4;
    return [at(ball(size, 0, 0, 0, [0.17, 1, 0.07], 10).translate(0, size * 0.9, 0).rotateX(0.35).rotateZ(a), x, y, z), i % 2 ? LEAF : ['#3f7a2c', 0.55, 0, 0, 0.8]];
  });
const face = (x: number, y: number, z: number, s: number): Part[] => [
  [slab(0.6 * s, 0.74 * s, 0.16, x, y, z, 0.06), PALE], [slab(0.66 * s, 0.13 * s, 0.22, x, y + 0.33 * s, z, 0.03), STONE], [slab(0.5 * s, 0.07 * s, 0.24, x, y + 0.2 * s, z + 0.01, 0.02), STONE],
  ...[-1, 1].flatMap((e): Part[] => [[slab(0.15 * s, 0.09 * s, 0.2, x + e * 0.14 * s, y + 0.1 * s, z + 0.02, 0.02), ['#17170f', 0.9, 0, 0, 0.3]], [ball(0.028 * s, x + e * 0.14 * s, y + 0.1 * s, z + 0.12, [1, 1, 0.5], 8), glow('#7dffa0', 2.2)], [at(new TorusGeometry(0.07 * s, 0.025 * s, 7, 16), x + e * 0.35 * s, y - 0.04 * s, z + 0.02), GOLD]]),
  [slab(0.1 * s, 0.2 * s, 0.26, x, y - 0.01 * s, z + 0.03, 0.03), STONE], [slab(0.36 * s, 0.13 * s, 0.2, x, y - 0.23 * s, z + 0.01, 0.02), ['#17170f', 0.9, 0, 0, 0.3]], ...[-1.5, -0.5, 0.5, 1.5].map((i): Part => [slab(0.06 * s, 0.06 * s, 0.04, x + i * 0.078 * s, y - 0.2 * s, z + 0.11, 0.01), PALE]),
];

export const jungle: Theme = {
  name: 'Jungle temple',
  outside: 'canopy',
  lip: DARK,
  posts: STONE,
  names: { crate: 'Carved block', tall: 'Idol', barrel: 'Clay urn' },
  floors: [
    { name: 'Mossy slabs', metal: 0, draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.mixed, ['#66634f', '#5b5946', '#716d57'], { gap: 4, round: 9, mortar: '#26301a' }); specks(c, h, roll, 600); blotches(c, h, roll, 7, ['rgba(70,96,36,.55)', 'rgba(48,74,26,.55)'], 12, 42, 0.12); seams(c, h, 2.4); } },
    {
      name: 'Sun carving', metal: 0,
      draw: (c, h, r, roll) => {
        stones(c, h, r, roll, CUTS.one, ['#736e58'], { gap: 5, round: 8, mortar: '#24281a' });
        for (const [pen, col, w] of [[c, 'rgba(36,34,22,.8)', 5], [h, '#282828', 6]] as const) {
          pen.strokeStyle = col; pen.lineWidth = w;
          for (const s of [94, 62, 26]) { pen.beginPath(); pen.arc(128, 128, s, 0, 7); pen.stroke(); }
          for (let i = 0; i < 12; i++) { const a = i * 0.5236; pen.beginPath(); pen.moveTo(128 + Math.cos(a) * 66, 128 + Math.sin(a) * 66); pen.lineTo(128 + Math.cos(a + 0.16) * 90, 128 + Math.sin(a + 0.16) * 90); pen.stroke(); }
        }
        specks(c, h, roll, 700); blotches(c, h, roll, 5, ['rgba(66,92,34,.5)'], 12, 40, 0.1);
      },
    },
    {
      name: 'Jungle floor', metal: 0,
      draw: (c, h, r, roll) => {
        fill(c, '#40331f'); fill(h, '#707070'); fill(r, '#f0f0f0');
        blotches(c, h, roll, 14, ['rgba(64,84,30,.5)', 'rgba(28,22,12,.5)', 'rgba(86,70,42,.4)'], 16, 56, 0.12);
        for (const col of ['#5c4a1f', '#6a3f1c', '#46601f', '#3a5220']) blobs([[c, col], [h, 'rgba(255,255,255,.3)']], roll, 13, 9, 0.42);
        specks(c, h, roll, 700); seams(c, h, 1.2);
      },
    },
    { name: 'Rope bridge', metal: 0, fixed: true, draw: (c, h, r, roll) => { planks(c, h, r, roll, 4, ['#6e5636', '#5f4a2e', '#7a613e']); for (const x of [26, 230]) for (const [pen, col] of [[c, '#a78a55'], [h, '#ffffff']] as const) { pen.strokeStyle = col; pen.lineWidth = 7; pen.setLineDash([9, 3]); pen.beginPath(); pen.moveTo(x, 0); pen.lineTo(x, SIZE); pen.stroke(); pen.setLineDash([]); } blotches(c, h, roll, 5, ['rgba(70,96,36,.45)'], 10, 34); seams(c, h, 2); } },
    { name: 'Old bricks', metal: 0, draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.bond, ['#6d5a40', '#60503a', '#786448', '#57533c'], { gap: 3, round: 6, mortar: '#28301c' }); specks(c, h, roll, 600); cracks([[c, 'rgba(24,22,14,.8)'], [h, '#282828']], roll, 2, 1.5); blotches(c, h, roll, 4, ['rgba(70,96,36,.5)'], 10, 30, 0.1); seams(c, h, 2.2); } },
    {
      name: 'Glowing glyphs', metal: 0,
      draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.four, ['#56564a', '#4c4d42', '#5f5e50'], { gap: 5, round: 6, mortar: '#1b2016' }); specks(c, h, roll, 600); glyphs(c, '#2f4a38'); glyphs(h, '#303030'); seams(c, h, 2.2); },
      shine: (e) => glyphs(e, '#0f5a36'),
    },
  ],
  walls: [
    { name: 'Overgrown blocks', parts: (x, w) => [...blocks(x, w, 4), ...[0.2, 0.62, 1.1, 1.5, 1.85].flatMap((dx, i) => vine(x + dx, 1.5, [0.9, 0.5, 1.15, 0.7, 0.45][i]!, i + 3)), moss(x + 0.5, 0.05, 0.06, 0.16), moss(x + 1.4, 0.04, 0.08, 0.18)] },
    { name: 'Stone face', once: true, parts: (x, w) => [...blocks(x, w, 9), ...face(x + w / 2, 0.72, 0, 1.35), ...vine(x + 0.25, 1.5, 0.8, 4), ...vine(x + w - 0.22, 1.5, 1.0, 8), moss(x + 0.8, 1.23, 0.05, 0.13)] },
    {
      name: 'Great roots',
      parts: (x, w) => {
        const roll = dice(31);
        return [...blocks(x, w, 12), ...Array.from({ length: 7 }, (_, i): Part[] => {
          const px = x + 0.2 + i * 0.27;
          const [a, b, d] = [V(px + 0.1, 1.5, -0.02), V(px + (roll(30) - 15) / 100, 0.8, 0.05), V(Math.max(x + 0.08, Math.min(x + w - 0.08, px + (roll(60) - 30) / 100)), 0, 0.12)];
          const r = 0.045 + roll(5) / 100;
          return [[taper(a, b, r, r * 1.1, 9), BARK], [ball(r * 1.12, b.x, b.y, b.z, [1, 1, 1], 10), BARK], [taper(b, d, r * 1.1, r * 1.5, 9), BARK]];
        }).flat(), moss(x + 0.6, 0.05, 0.12, 0.16), moss(x + 1.55, 0.62, 0.06, 0.1), ...fern(x + 1.0, 0, 0.14, 0.17)];
      },
    },
    {
      name: 'Waterfall',
      once: true,
      parts: (x, w) => [
        ...blocks(x, w, 16, ['#56594c', '#4b4f43', '#62644f']),
        ...Array.from({ length: 11 }, (_, i): Part => [taper(V(x + 0.62 + i * 0.076, 1.46, 0.0), V(x + 0.6 + i * 0.08, 0.05, 0.08 + (i % 3) * 0.015), 0.045, 0.055, 7), [i % 3 ? '#7fb9c2' : '#c6e4e6', 0.06, 0.1, 0.05, 0.6]]),
        ...Array.from({ length: 9 }, (_, i): Part => [ball(0.07, x + 0.56 + i * 0.11, 0.05, 0.14 + (i % 2) * 0.04, [1.2, 0.7, 1], 10), ['#dceef0', 0.5, 0, 0.08, 1]]),
        [slab(1.1, 0.12, 0.24, x + w / 2, 1.44, 0, 0.04), STONE], ...fern(x + 0.25, 0, 0.12, 0.2), ...fern(x + w - 0.24, 0, 0.12, 0.18), moss(x + 0.42, 0.7, 0.03, 0.12), moss(x + 1.62, 1.05, 0.03, 0.11),
      ],
    },
    {
      name: 'Snake carving',
      once: true,
      parts: (x, w) => [
        ...blocks(x, w, 22), [slab(w - 0.1, 0.5, 0.05, x + w / 2, 0.82, -0.02, 0.02), DARK],
        ...Array.from({ length: 20 }, (_, i): Part => { const p = (t: number) => V(x + 0.14 + t * (w - 0.5), 0.82 + Math.sin(t * 12.5) * 0.14, 0.03); return [taper(p(i / 20), p((i + 1.15) / 20), 0.05 + i * 0.0008, 0.05 + i * 0.0008, 9), i % 4 ? PALE : GOLD]; }),
        [ball(0.12, x + w - 0.26, 0.83, 0.06, [1.35, 0.75, 0.7], 14), PALE], ...[-1, 1].map((s): Part => [ball(0.022, x + w - 0.2, 0.86 + s * 0.022, 0.13, [1, 1, 1], 8), glow('#ff4a2e', 2.4)]),
        ...vine(x + 0.4, 1.5, 0.45, 5), ...vine(x + 1.35, 1.5, 0.35, 9), moss(x + 1.0, 0.04, 0.08, 0.17),
      ],
    },
    { name: 'Thicket', parts: (x, w) => [[plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.32), ['#0d140a', 0.95, 0, 0, 1]], ...[0.3, 0.95, 1.65].map((dx, i): Part => [taper(V(x + dx, 0, -0.08), V(x + dx + 0.06 - i * 0.05, 1.5, -0.12), 0.11, 0.08, 10), BARK]), ...[0.12, 0.6, 1.25, 1.82].flatMap((dx, i) => fern(x + dx, 0, 0.06, 0.22 + (i % 2) * 0.05)), ...[0.4, 1.0, 1.55].flatMap((dx) => fern(x + dx, 0.55, -0.06, 0.2)), ...[0.15, 0.8, 1.4, 1.85].flatMap((dx, i) => vine(x + dx, 1.5, 0.6 + (i % 2) * 0.35, i + 20, 0.02)), ...[[0.45, 0.42], [1.5, 0.5], [1.08, 0.92]].flatMap(([dx, y]): Part[] => [...[0, 1, 2, 3, 4].map((i): Part => [ball(0.045, x + dx! + Math.cos(i * 1.257) * 0.05, y! + Math.sin(i * 1.257) * 0.05, 0.12, [1, 1, 0.4], 8), ['#c0406a', 0.6, 0, 0, 0.3]]), [ball(0.028, x + dx!, y!, 0.14, [1, 1, 1], 8), ['#e8c040', 0.6, 0, 0, 0.3]]])] },
  ],
  lights: [
    { name: 'Torches', lamp: '#ff9a3c', power: 14, sky: '#d8ecc0', sun: 1.6, air: 0.34 },
    { name: 'Midday', lamp: '#ffe0a0', power: 7, sky: '#f6f4d0', sun: 2.4, air: 0.44 },
    { name: 'Green shade', lamp: '#c8ff8a', power: 9, sky: '#cdeec0', sun: 1.7, air: 0.36 },
    { name: 'Monsoon', lamp: '#8fd0d8', power: 11, sky: '#a4c0b8', sun: 1.4, air: 0.36 },
    { name: 'Golden evening', lamp: '#ffb040', power: 13, sky: '#ffcb8a', sun: 2.0, air: 0.34 },
    { name: 'Glow-worms', lamp: '#5dffc8', power: 14, sky: '#98b8d8', sun: 1.2, air: 0.28 },
  ],
  lamp: (x, color) => [
    [at(new TorusGeometry(0.05, 0.013, 6, 14).rotateX(1.57), x, 1.0, 0.1), GOLD], [taper(V(x, 0.84, 0.03), V(x, 1.08, 0.13), 0.02, 0.035, 8), BARK], [taper(V(x, 1.05, 0.12), V(x, 1.11, 0.14), 0.045, 0.055, 9), ['#2a2016', 0.9, 0, 0, 1]],
    [ball(0.058, x, 1.16, 0.145, [0.9, 1.35, 0.9], 10), glow(color, 5)], [at(new ConeGeometry(0.036, 0.12, 8), x + 0.01, 1.27, 0.145), glow(color, 4)],
  ],
  props: {
    crate: () => [
      [slab(0.84, 0.6, 0.84, 0, 0.31, 0, 0.06), STONE], [slab(0.9, 0.1, 0.9, 0, 0.06, 0, 0.03), DARK], [slab(0.88, 0.08, 0.88, 0, 0.6, 0, 0.03), PALE],
      ...[-1, 1].flatMap((s) => [0, 1].flatMap((turn): Part[] => [[at(new TorusGeometry(0.14, 0.026, 7, 18), 0, 0.33, 0.42 * s), DARK], [ball(0.05, 0, 0.33, 0.42 * s, [1, 1, 0.5], 10), GOLD]].map(([g, st]): Part => [turn ? (g as Part[0]).rotateY(1.57) : (g as Part[0]), st as Stuff]))),
      moss(-0.18, 0.64, 0.12, 0.13), moss(0.24, 0.64, -0.2, 0.1),
    ],
    tall: () => [[slab(0.84, 0.2, 0.84, 0, 0.1, 0, 0.04), DARK], [slab(0.64, 1.0, 0.6, 0, 0.7, 0, 0.09), STONE], ...face(0, 0.72, 0.26, 1.15), [slab(0.76, 0.12, 0.7, 0, 1.26, 0, 0.04), PALE], moss(-0.16, 1.32, 0.05, 0.13), ...vine(0.34, 1.3, 0.8, 2, 0.3), ...vine(-0.35, 1.3, 0.55, 6, 0.28)],
    barrel: () => [
      ...Array.from({ length: 7 }, (_, i): Part => [taper(V(0, 0.02 + i * 0.09, 0), V(0, 0.115 + i * 0.09, 0), [0.15, 0.22, 0.275, 0.295, 0.28, 0.23, 0.17][i]!, [0.22, 0.275, 0.295, 0.28, 0.23, 0.17, 0.15][i]!, 20), ['#ecdccb', 0.8, 0, 0, 0.9]]),
      [at(new TorusGeometry(0.17, 0.035, 8, 24).rotateX(1.57), 0, 0.68, 0), BARK], [taper(V(0, 0.69, 0), V(0, 0.7, 0), 0.15, 0.15, 16), ['#14100a', 0.9, 0, 0, 0]],
      ...[0.24, 0.44].map((y): Part => [at(new TorusGeometry(y < 0.3 ? 0.285 : 0.283, 0.012, 6, 28).rotateX(1.57), 0, y, 0), GOLD]), ...Array.from({ length: 10 }, (_, i): Part => [at(new ConeGeometry(0.035, 0.08, 4).rotateX(1.57), Math.cos(i * 0.628) * 0.288, 0.34, Math.sin(i * 0.628) * 0.288), BARK]),
    ],
    door: () => [
      ...[-0.5, 0.5].flatMap((z): Part[] => [[slab(0.17, 1.12, 0.97, 0, 0.56, z, 0.04), STONE], [slab(0.22, 0.12, 0.86, 0, 0.16, z, 0.03), DARK], [slab(0.22, 0.12, 0.86, 0, 0.98, z, 0.03), DARK], [at(new TorusGeometry(0.2, 0.03, 7, 24).rotateY(1.57), -0.09, 0.57, z), PALE], [ball(0.07, -0.1, 0.57, z, [0.5, 1, 1], 12), GOLD]]),
      [plain(0.2, 0.035, 1.7, 0, 0.3, 0), glow('#5dff9a', 1.6)], moss(0, 1.13, 0.4, 0.1),
    ],
  },
};

/** Four signs, one on each stone. */
function glyphs(pen: CanvasRenderingContext2D, color: string) {
  pen.strokeStyle = color; pen.lineWidth = 6; pen.lineCap = pen.lineJoin = 'round';
  const line = (...points: number[]) => { pen.beginPath(); for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i]!, points[i + 1]!); pen.stroke(); };
  pen.beginPath(); pen.arc(64, 64, 26, 0, 7); pen.stroke(); line(64, 64, 64, 65);
  line(164, 92, 192, 36, 220, 92, 164, 92); line(180, 70, 204, 70);
  line(40, 170, 88, 170, 88, 212, 54, 212, 54, 190, 74, 190);
  line(166, 192, 180, 176, 194, 192, 208, 176, 222, 192); line(166, 212, 222, 212);
}
