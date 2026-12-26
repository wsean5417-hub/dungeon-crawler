/** A vampire's castle: dark stone, candles, red cloth and coloured glass. */
import { TorusGeometry } from 'three';
import { dice } from '../../engine/random';
import { blotches, CUTS, cracks, fill, planks, seams, SIZE, specks, stones } from '../pens';
import { at, ball, flesh, glow, type Part, plain, slab, type Stuff, taper, V } from '../real';
import type { Theme } from '../theme';

const STONE: Stuff = ['#55535a', 0.85, 0, 0, 1.4];
const DARK: Stuff = ['#36343b', 0.85, 0, 0, 1.3];
const PALE: Stuff = ['#77747a', 0.8, 0, 0, 1.2];
const IRON: Stuff = ['#242427', 0.5, 0.8, 0, 0.8];
const GOLD: Stuff = ['#b08536', 0.32, 0.9, 0, 0.5];
const CLOTH: Stuff = ['#6d1119', 0.88, 0, 0, 1];
const WAX: Stuff = ['#cfc3a2', 0.5, 0, 0, 0.5];
const OAK: Stuff = ['#3d2718', 0.7, 0, 0, 1.2];

/** Big uneven blocks. */
const blocks = (x: number, w: number, seed: number, colors = ['#55535a', '#4a484f', '#605d62', '#423f48']): Part[] => {
  const roll = dice(seed);
  const parts: Part[] = [[plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.28), ['#15141a', 0.95, 0, 0, 0.6]]];
  for (let row = 0; row < 5; row++) {
    const cuts = row % 2 ? [0, 0.27, 0.62, 1] : [0, 0.42, 0.74, 1];
    for (let i = 0; i < 3; i++) parts.push([slab((cuts[i + 1]! - cuts[i]!) * w - 0.018, 0.285, 0.1, x + ((cuts[i]! + cuts[i + 1]!) / 2) * w, 0.15 + row * 0.3, -0.1 + roll(4) / 100, 0.035), [colors[roll(colors.length)]!, 0.86, 0, 0, 1.5]]);
  }
  return parts;
};
/** A pointed arch, as a row of stones. */
const arch = (x: number, half: number, y0: number, spring: number, top: number, z: number, stuff: Stuff, thick = 0.09): Part[] =>
  [-1, 1].flatMap((s): Part[] => [
    [slab(thick, spring - y0, 0.14, x + s * half, (y0 + spring) / 2, z, 0.02), stuff],
    ...[0, 1, 2, 3].map((i): Part => {
      const p = (t: number) => V(x + s * half * Math.cos(t * 1.57) ** 0.8, spring + (top - spring) * Math.sin(t * 1.57), z);
      return [taper(p(i / 4), p((i + 1.1) / 4 > 1 ? 1 : (i + 1.1) / 4), thick * 0.62, thick * 0.62, 6), stuff];
    }),
  ]);
const candle = (x: number, y: number, z: number, tall: number): Part[] => [[taper(V(x, y, z), V(x, y + tall, z), 0.026, 0.022, 9), WAX], [ball(0.018, x, y + tall + 0.028, z, [0.8, 1.9, 0.8], 8), glow('#ffb14a', 5)]];
const skull = (x: number, y: number, z: number, r = 0.08): Part[] => [[flesh(r, x, y, z, [0.9, 1, 1.05], 0, 16), ['#b9ad8c', 0.6, 0, 0, 0.8]], ...[-1, 1].map((s): Part => [ball(r * 0.26, x + s * r * 0.36, y - r * 0.05, z + r * 0.85, [1, 1, 0.6], 8), ['#0b0908', 0.9, 0, 0, 0]])];

export const castle: Theme = {
  name: 'Haunted castle',
  outside: 'night',
  lip: DARK,
  posts: STONE,
  names: { crate: 'Coffin', tall: 'Stone pillar', barrel: 'Wine cask' },
  floors: [
    { name: 'Flagstones', metal: 0, draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.mixed, ['#55535a', '#4c4a50', '#5f5c61', '#48454e'], { mortar: '#19181d' }); specks(c, h, roll, 500); cracks([[c, 'rgba(12,11,15,.7)'], [h, '#303030']], roll, 2, 1.3); seams(c, h, 2.4); } },
    {
      name: 'Red carpet', metal: 0, fixed: true,
      draw: (c, h, r, roll) => {
        fill(c, '#6e141b'); fill(h, '#a0a0a0'); fill(r, '#f4f4f4');
        for (let i = 0; i < SIZE; i += 3) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.14)' : 'rgba(255,190,150,.05)'; c.fillRect(0, i, SIZE, 1.5); h.fillStyle = 'rgba(0,0,0,.14)'; h.fillRect(0, i, SIZE, 1.5); }
        c.strokeStyle = '#a87c34'; c.lineWidth = 3;
        for (const [x, y] of [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]] as const) for (const s of [54, 34]) { c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x + s * 0.3, y - s * 0.3, x + s, y); c.quadraticCurveTo(x + s * 0.3, y + s * 0.3, x, y + s); c.quadraticCurveTo(x - s * 0.3, y + s * 0.3, x - s, y); c.quadraticCurveTo(x - s * 0.3, y - s * 0.3, x, y - s); c.stroke(); }
        blotches(c, h, roll, 5, ['rgba(20,4,6,.35)'], 20, 60); seams(c, h, 1.4);
      },
    },
    { name: 'Chess marble', metal: 0.1, tint: (x, y) => ((x + y) % 2 ? '#7d7a78' : '#2c2a30'), draw: (c, h, r, roll) => { fill(c, '#d8d4cc'); fill(h, '#a0a0a0'); fill(r, '#4c4c4c'); cracks([[c, 'rgba(70,66,74,.4)']], roll, 7, 1.5); cracks([[c, 'rgba(255,255,255,.35)']], roll, 4, 1); seams(c, h, 2); } },
    { name: 'Crypt cobbles', metal: 0, draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.cobbles, ['#47474d', '#3e3e45', '#525057', '#3a3b3f'], { gap: 4, round: 22, mortar: '#121216' }); blotches(c, h, roll, 6, ['rgba(52,66,44,.4)'], 14, 44); seams(c, h, 2); } },
    { name: 'Old oak', metal: 0, fixed: true, draw: (c, h, r, roll) => { planks(c, h, r, roll, 4, ['#3b2618', '#33211a', '#46301f']); seams(c, h, 2); } },
    { name: 'Graves', metal: 0, draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.one, ['#5b5a5e'], { gap: 7, round: 5, mortar: '#17191a' }); for (const [pen, col] of [[c, 'rgba(24,23,28,.75)'], [h, '#2c2c2c']] as const) { pen.fillStyle = col; pen.fillRect(118, 60, 20, 136); pen.fillRect(84, 92, 88, 20); pen.strokeStyle = col; pen.lineWidth = 5; pen.strokeRect(30, 30, 196, 196); } specks(c, h, roll, 700); blotches(c, h, roll, 5, ['rgba(58,72,48,.4)'], 16, 50); cracks([[c, 'rgba(12,12,15,.8)'], [h, '#202020']], roll, 2, 1.8); } },
  ],
  walls: [
    { name: 'Great blocks', parts: (x, w) => [...blocks(x, w, 4), ...[0.35, w - 0.35].flatMap((dx) => [[slab(0.12, 0.3, 0.12, x + dx, 0.42, 0, 0.02), IRON] as Part, ...[0, 1, 2, 3].map((i): Part => [at(new TorusGeometry(0.035, 0.009, 6, 14).rotateY(i % 2 ? 1.57 : 0), x + dx, 0.3 - i * 0.055, 0.07), IRON])])] },
    {
      name: 'Coloured glass',
      parts: (x, w) => {
        const roll = dice(40);
        const panes: Part[] = [];
        for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) {
          const [px, y] = [(i - 2) * 0.13, 0.42 + j * 0.118];
          if (y > 1.32 - Math.abs(px) * 1.35) continue;
          panes.push([plain(0.118, 0.106, 0.03, x + w / 2 + px, y, -0.05), glow(['#a3182a', '#c8742a', '#273f9c', '#5b1f86', '#1e6b52'][(roll(3) + Math.abs(i - 2) + j) % 5]!, 0.9)]);
        }
        return [...blocks(x, w, 9), [plain(0.72, 0.98, 0.04, x + w / 2, 0.84, -0.066), ['#0b0a0e', 0.6, 0.4, 0, 0]], ...panes, ...arch(x + w / 2, 0.38, 0.34, 0.9, 1.42, -0.02, PALE), [slab(0.94, 0.07, 0.2, x + w / 2, 0.32, 0, 0.02), PALE]];
      },
    },
    {
      name: 'Banners',
      parts: (x, w) => [
        ...blocks(x, w, 14),
        ...[0.45, w - 0.45].flatMap((dx): Part[] => [
          [taper(V(x + dx - 0.27, 1.36, 0.04), V(x + dx + 0.27, 1.36, 0.04), 0.018, 0.018, 8), GOLD],
          ...[-2, -1, 0, 1, 2].map((i): Part => [taper(V(x + dx + i * 0.09, 1.35, 0.03), V(x + dx + i * 0.088, 0.42 + Math.abs(i) * 0.09, 0.05 + (i % 2 ? 0.02 : 0)), 0.05, 0.05, 9), CLOTH]),
          // A gold bat.
          [ball(0.05, x + dx, 0.95, 0.1, [0.7, 1.2, 0.4], 12), GOLD], ...[-1, 1].flatMap((s): Part[] => [[ball(0.09, x + dx + s * 0.09, 0.98, 0.095, [1.1, 0.5, 0.16], 12), GOLD], [ball(0.05, x + dx + s * 0.15, 0.93, 0.095, [0.8, 0.8, 0.2], 10), GOLD]]),
        ]),
        [slab(0.18, 1.5, 0.16, x + w / 2, 0.75, -0.02, 0.03), DARK],
      ],
    },
    {
      name: 'Bookcase',
      parts: (x, w) => {
        const roll = dice(77);
        return [
          [plain(w, 1.5, 0.2, x + w / 2, 0.75, -0.3), ['#100b08', 0.9, 0, 0, 0.5]],
          ...[0.04, w / 2, w - 0.04].map((dx): Part => [slab(0.08, 1.5, 0.24, x + dx, 0.75, -0.08, 0.015), OAK]), ...[0.05, 0.4, 0.75, 1.1, 1.46].map((y): Part => [slab(w, 0.05, 0.234, x + w / 2, y, -0.08, 0.012), OAK]),
          ...[0, 1, 2, 3].flatMap((row) => Array.from({ length: 22 }, (_, i): Part | null => {
            const px = 0.12 + i * 0.083;
            if (Math.abs(px - w / 2) < 0.07 || px > w - 0.1 || !roll(9)) return null;
            const tall = 0.2 + roll(9) / 100;
            return [slab(0.066, tall, 0.14, x + px, 0.08 + row * 0.35 + tall / 2, -0.07, 0.01), [['#5a1a1a', '#1f3a34', '#3a2a55', '#5c4420', '#28303c', '#6a5a40'][roll(6)]!, 0.75, 0, 0, 0.7]];
          }).filter((p): p is Part => p !== null)),
          ...skull(x + 0.6, 0.86, 0.02), ...candle(x + 1.45, 0.77, 0.03, 0.12),
        ];
      },
    },
    {
      name: 'Crypt',
      once: true,
      parts: (x, w) => [
        ...blocks(x, w, 21, ['#46464a', '#3d3c42', '#4f4d52']),
        ...[0.5, 1.5].flatMap((dx, n): Part[] => [[plain(0.6, 0.5, 0.1, x + dx, 0.42, -0.06), ['#08070a', 0.95, 0, 0, 0.3]], ...arch(x + dx, 0.33, 0.14, 0.42, 0.78, -0.01, PALE, 0.08), [slab(0.74, 0.06, 0.16, x + dx, 0.14, 0, 0.02), PALE], ...(n ? [...skull(x + dx - 0.12, 0.25, 0.02), ...skull(x + dx + 0.09, 0.24, 0.04, 0.075), ...skull(x + dx, 0.37, 0.0, 0.07)] : candle(x + dx - 0.1, 0.17, 0.03, 0.1).concat(candle(x + dx + 0.08, 0.17, 0.02, 0.17)))]),
      ],
    },
    {
      name: 'Portraits',
      once: true,
      parts: (x, w) => [
        ...blocks(x, w, 33, ['#4a2a2c', '#432427', '#52302f']),
        [slab(w, 0.42, 0.05, x + w / 2, 0.21, 0, 0.015), OAK], [slab(w, 0.05, 0.09, x + w / 2, 0.43, 0.01, 0.015), OAK],
        ...[[0.5, 0.86, 0.22, 0.3], [1.42, 0.82, 0.26, 0.24]].flatMap(([dx, y, hw, hh]): Part[] => [[slab(hw! * 2 + 0.1, hh! * 2 + 0.1, 0.06, x + dx!, y!, -0.0, 0.02), GOLD], [plain(hw! * 2, hh! * 2, 0.07, x + dx!, y!, 0.0), ['#1a120d', 0.5, 0, 0, 0.3]],
          // A pale face with red eyes.
          [ball(0.07, x + dx!, y! + 0.06, 0.035, [0.85, 1.15, 0.25], 14), ['#a89c88', 0.7, 0, 0, 0.2]], [ball(0.15, x + dx!, y! - 0.16, 0.03, [1, 0.8, 0.12], 14), ['#2c0d12', 0.8, 0, 0, 0.3]], ...[-1, 1].map((s): Part => [ball(0.011, x + dx! + s * 0.025, y! + 0.075, 0.055, [1, 1, 1], 6), glow('#ff2a22', 3)])]),
      ],
    },
  ],
  lights: [
    { name: 'Candles', lamp: '#ff9c44', power: 15, sky: '#a9b8ff', sun: 1.4, air: 0.28 },
    { name: 'Blood moon', lamp: '#ff4a36', power: 15, sky: '#ff9f90', sun: 1.35, air: 0.28 },
    { name: 'Moonlight', lamp: '#c9d8ff', power: 11, sky: '#b9ccff', sun: 1.9, air: 0.36 },
    { name: 'Ghost light', lamp: '#6df0e0', power: 14, sky: '#a4c8d8', sun: 1.3, air: 0.28 },
    { name: 'Ballroom', lamp: '#ffcf8a', power: 17, sky: '#ffe8cc', sun: 1.8, air: 0.38 },
    { name: 'Witching hour', lamp: '#b06bff', power: 17, sky: '#a8b8ff', sun: 1.3, air: 0.28 },
  ],
  lamp: (x, color) => [
    [slab(0.09, 0.16, 0.05, x, 1.02, 0.02, 0.015), IRON], [taper(V(x - 0.17, 1.0, 0.13), V(x + 0.17, 1.0, 0.13), 0.013, 0.013, 7), IRON], [taper(V(x, 1.0, 0.02), V(x, 1.0, 0.13), 0.014, 0.014, 7), IRON],
    ...[-0.17, 0, 0.17].flatMap((dx): Part[] => [[taper(V(x + dx, 1.0, 0.13), V(x + dx, 1.03, 0.13), 0.02, 0.045, 10), IRON], [taper(V(x + dx, 1.03, 0.13), V(x + dx, 1.13 + (dx ? 0 : 0.05), 0.13), 0.022, 0.02, 9), WAX], [ball(0.024, x + dx, 1.18 + (dx ? 0 : 0.05), 0.13, [0.8, 1.8, 0.8], 10), glow(color, 5)]]),
  ],
  props: {
    crate: () => [
      // A coffin on two blocks.
      ...[-0.2, 0.2].map((z): Part => [slab(0.6, 0.12, 0.14, 0, 0.06, z, 0.02), DARK]),
      [slab(0.62, 0.34, 0.88, 0, 0.3, 0, 0.03), OAK], [slab(0.74, 0.332, 0.42, 0, 0.3, -0.12, 0.05), OAK],
      [slab(0.68, 0.09, 0.92, 0, 0.51, 0, 0.03), ['#4d3120', 0.6, 0, 0, 1]], [slab(0.8, 0.098, 0.46, 0, 0.51, -0.12, 0.04), ['#4d3120', 0.6, 0, 0, 1]],
      [slab(0.06, 0.03, 0.5, 0, 0.565, -0.02, 0.01), GOLD], [slab(0.26, 0.034, 0.06, 0, 0.565, -0.14, 0.01), GOLD],
      ...[-1, 1].flatMap((s) => [-0.22, 0.2].map((z): Part => [at(new TorusGeometry(0.05, 0.012, 6, 14), 0.38 * s, 0.32, z), GOLD])),
    ],
    tall: () => [
      [slab(0.84, 0.16, 0.84, 0, 0.08, 0, 0.03), DARK], [slab(0.7, 0.1, 0.7, 0, 0.2, 0, 0.03), STONE],
      [taper(V(0, 0.22, 0), V(0, 1.14, 0), 0.27, 0.25, 24), PALE], ...Array.from({ length: 10 }, (_, i): Part => [taper(V(Math.cos(i * 0.628) * 0.265, 0.26, Math.sin(i * 0.628) * 0.265), V(Math.cos(i * 0.628) * 0.245, 1.1, Math.sin(i * 0.628) * 0.245), 0.035, 0.035, 6), STONE]),
      [slab(0.66, 0.1, 0.66, 0, 1.16, 0, 0.03), STONE], [slab(0.8, 0.12, 0.8, 0, 1.27, 0, 0.03), DARK],
      ...[-1, 1].flatMap((s) => skull(0, 1.16, 0.33 * s, 0.07).map(([g, st]): Part => [s < 0 ? g : g, st])),
    ],
    barrel: () => [
      [slab(0.5, 0.1, 0.5, 0, 0.05, 0, 0.02), OAK],
      ...Array.from({ length: 6 }, (_, i): Part => [taper(V(0, 0.08 + i * 0.115, 0), V(0, 0.2 + i * 0.115, 0), [0.22, 0.26, 0.285, 0.295, 0.285, 0.26][i]!, [0.26, 0.285, 0.295, 0.285, 0.26, 0.22][i]!, 20), ['#e4d4c4', 0.65, 0, 0, 1.2]]),
      ...[[0.15, 0.25], [0.3, 0.285], [0.55, 0.285], [0.7, 0.25]].map(([y, r]): Part => [at(new TorusGeometry(r!, 0.015, 6, 30).rotateX(Math.PI / 2).scale(1, 1.6, 1), 0, y!, 0), GOLD]),
      [taper(V(0, 0.76, 0), V(0, 0.783, 0), 0.2, 0.2, 20), OAK], ...candle(0.05, 0.77, 0.03, 0.08),
    ],
    door: () => [
      ...[-0.5, 0.5].flatMap((z): Part[] => [
        ...[0, 1, 2, 3].map((i): Part => [slab(0.15, 1.12, 0.235, 0, 0.56, z - 0.36 + i * 0.24, 0.02), OAK]),
        ...[0.22, 0.56, 0.9].map((y): Part => [slab(0.19, 0.06, 0.92, 0, y, z, 0.012), IRON]),
        ...[0.22, 0.56, 0.9].flatMap((y) => [-0.34, -0.1, 0.14, 0.36].map((dz): Part => [ball(0.026, -0.1, y, z + dz, [0.6, 1, 1], 8), GOLD])),
      ]),
      [plain(0.21, 0.035, 1.7, 0, 0.39, 0), glow('#ff5a2e', 1.8)],
    ],
  },
};
