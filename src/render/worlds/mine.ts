/** A mine shaft full of snow and ice: props of old timber, rails and lanterns. */
import { ConeGeometry, TorusGeometry } from 'three';
import { dice } from '../../engine/random';
import { blobs, blotches, cracks, fill, planks, seams, SIZE, specks, stones } from '../pens';
import { at, ball, flesh, frame, glow, type Part, plain, slab, type Stuff, taper, V } from '../real';
import type { Theme } from '../theme';

const TIMBER: Stuff = ['#5b4430', 0.8, 0, 0, 1.4];
const DARK_TIMBER: Stuff = ['#3a2b20', 0.82, 0, 0, 1.3];
const ROCK: Stuff = ['#4c5561', 0.85, 0, 0, 1.6];
const IRON: Stuff = ['#3a3532', 0.6, 0.7, 0, 1.1];
const SNOW: Stuff = ['#c9d8e2', 0.75, 0, 0, 0.7];
const ICE: Stuff = ['#7fb4cc', 0.1, 0.12, 0, 0.35];
const ROPE: Stuff = ['#94794c', 0.9, 0, 0, 1.6];

/** Lumps of rock pushed together. */
const cliff = (x: number, w: number, seed: number, colors = ['#4c5561', '#424b57', '#58626d', '#3b434e']): Part[] => {
  const roll = dice(seed);
  return [
    [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.3), ['#1c222a', 0.95, 0, 0, 1]],
    ...Array.from({ length: 18 }, (_, i): Part => {
      const [col, row] = [i % 6, Math.floor(i / 6)];
      const r = 0.2 + roll(8) / 100;
      return [flesh(r, x + Math.max(r, Math.min(w - r, (col + 0.5 + (roll(40) - 20) / 100) * (w / 6))), 0.24 + row * 0.47 + (roll(16) - 8) / 100, -0.2 + roll(5) / 100, [1.05, 1.1, 0.62], 0, 12), [colors[roll(colors.length)]!, 0.86, 0, 0, 1.8]];
    }),
  ];
};
const icicles = (x: number, w: number, y: number, seed: number, z = 0.02): Part[] => {
  const roll = dice(seed);
  return Array.from({ length: Math.round(w * 7) }, (_, i): Part => { const px = x + (i + 0.5) / 7; const long = 0.09 + roll(22) / 100; return [at(new ConeGeometry(0.022 + roll(14) / 1000, long, 7).rotateX(Math.PI), px, y - long / 2, z + roll(5) / 100), ICE]; });
};
const drift = (x: number, w: number, y: number, seed: number, z = 0): Part[] => {
  const roll = dice(seed);
  return Array.from({ length: Math.round(w * 3.5) }, (_, i): Part => [flesh(0.15, x + Math.max(0.13, Math.min(w - 0.13, (i + 0.5) / 3.5)), y, z + roll(5) / 100, [1.25, 0.3 + roll(18) / 100, 0.75], 0, 12), SNOW]);
};
/** Two posts and a beam. */
const shaft = (x: number, w: number): Part[] => [
  ...[0.12, w - 0.12].map((dx): Part => [slab(0.2, 1.42, 0.22, x + dx, 0.71, 0.02, 0.035), TIMBER]),
  [slab(w + 0.02, 0.2, 0.24, x + w / 2, 1.4, 0.03, 0.035), TIMBER],
  ...[-1, 1].map((s): Part => [taper(V(x + w / 2 + s * (w / 2 - 0.2), 0.98, 0.06), V(x + w / 2 + s * (w / 2 - 0.5), 1.34, 0.06), 0.055, 0.055, 7), DARK_TIMBER]),
  ...[0.12, w - 0.12].map((dx): Part => [ball(0.026, x + dx, 1.4, 0.16, [1, 1, 0.6], 8), IRON]),
];

export const mine: Theme = {
  name: 'Frozen mine',
  outside: 'cavern',
  lip: ROCK,
  posts: TIMBER,
  names: { crate: 'Dynamite crate', tall: 'Ice block', barrel: 'Oil drum' },
  floors: [
    {
      name: 'Trodden snow', metal: 0,
      draw: (c, h, r, roll) => {
        fill(c, '#93a3af'); fill(h, '#909090'); fill(r, '#dcdcdc');
        blotches(c, h, roll, 14, ['rgba(180,198,210,.4)', 'rgba(96,114,130,.32)'], 20, 66, 0.12);
        blobs([[c, 'rgba(82,100,116,.4)'], [h, 'rgba(0,0,0,.4)']], roll, 8, 13, 0.45);
        specks(c, h, roll, 700, 'rgba(66,78,90,.3)', 'rgba(240,250,255,.35)'); seams(c, h, 1.2);
      },
    },
    {
      name: 'Frozen lake', metal: 0.05,
      draw: (c, h, r, roll) => {
        fill(c, '#48707f'); fill(h, '#a0a0a0'); fill(r, '#2c2c2c');
        blotches(c, h, roll, 9, ['rgba(26,56,74,.45)', 'rgba(130,176,190,.25)'], 26, 80);
        cracks([[c, 'rgba(198,226,236,.6)'], [h, '#d0d0d0'], [r, '#909090']], roll, 5, 1.3); blotches(c, r, roll, 5, ['rgba(190,212,222,.35)'], 10, 34, 0.3); seams(c, h, 1.4);
      },
    },
    {
      name: 'Mine rails', metal: 0.1, fixed: true,
      draw: (c, h, r, roll) => {
        fill(c, '#474b50'); fill(h, '#606060'); fill(r, '#e8e8e8');
        blobs([[c, '#565b61'], [h, '#8c8c8c']], roll, 60, 8, 0.75); blobs([[c, '#383c41'], [h, '#404040']], roll, 40, 6, 0.75);
        for (const x of [16, 80, 144, 208]) for (const [pen, col] of [[c, '#4f3b2a'], [h, '#b0b0b0'], [r, '#c0c0c0']] as const) { pen.fillStyle = col; pen.fillRect(x, 22, 34, 212); }
        for (const y of [62, 180]) for (const [pen, col, top] of [[c, '#54483f', '#8f8881'], [h, '#d8d8d8', '#ffffff'], [r, '#808080', '#484848']] as const) { pen.fillStyle = col; pen.fillRect(0, y, SIZE, 15); pen.fillStyle = top; pen.fillRect(0, y + 4, SIZE, 7); }
        blotches(c, h, roll, 6, ['rgba(196,212,222,.55)'], 10, 36, 0.2); seams(c, h, 1.2);
      },
    },
    { name: 'Bare rock', metal: 0, draw: (c, h, r, roll) => { stones(c, h, r, roll, [[0, 0, 7, 9], [7, 0, 9, 6], [7, 6, 5, 10], [12, 6, 4, 6], [0, 9, 7, 7], [12, 12, 4, 4]], ['#4d5661', '#454d58', '#565f69'], { gap: 1.5, round: 20, mortar: '#23282f' }); specks(c, h, roll, 900); cracks([[c, 'rgba(20,24,30,.8)'], [h, '#202020']], roll, 3, 1.6); blotches(c, h, roll, 4, ['rgba(190,206,216,.4)'], 10, 32, 0.2); seams(c, h, 2); } },
    { name: 'Walkway', metal: 0, fixed: true, draw: (c, h, r, roll) => { planks(c, h, r, roll, 4, ['#57432f', '#4d3a2a', '#604a34']); blotches(c, h, roll, 7, ['rgba(200,216,226,.6)'], 10, 40, 0.25); seams(c, h, 2.4); } },
    {
      name: 'Crystal veins', metal: 0.05,
      draw: (c, h, r, roll) => { fill(c, '#333b47'); fill(h, '#808080'); fill(r, '#d0d0d0'); blotches(c, h, roll, 10, ['rgba(70,82,98,.5)', 'rgba(20,26,34,.5)'], 20, 60, 0.15); specks(c, h, roll, 700); cracks([[c, '#5fc9e6'], [h, '#ffffff'], [r, '#303030']], dice(9), 4, 3); seams(c, h, 2); },
      shine: (e) => cracks([[e, '#0c4a5e']], dice(9), 4, 3),
    },
  ],
  walls: [
    { name: 'Timbered shaft', parts: (x, w) => [...cliff(x, w, 6), ...shaft(x, w), ...drift(x + 0.2, w - 0.4, 0.06, 5, 0.06)] },
    { name: 'Ice wall', parts: (x, w) => { const roll = dice(15); return [...cliff(x, w, 7, ['#5e8ea4', '#75a7ba', '#4c7a90', '#8bb9c9']).map(([g, s], i): Part => [g, i ? [s[0], 0.14, 0.1, 0, 0.5] : s]), ...icicles(x, w, 1.48, 3, 0.06), ...Array.from({ length: 5 }, (_, i): Part => { const px = x + 0.2 + i * 0.4; const tall = 0.25 + roll(35) / 100; return [at(new ConeGeometry(0.09 + roll(5) / 100, tall, 6), px, tall / 2, 0.02), ICE]; })]; } },
    {
      name: 'Ore cart',
      once: true,
      parts: (x, w) => {
        const roll = dice(23);
        return [
          ...cliff(x, w, 8), ...shaft(x, w),
          [plain(1.2, 0.95, 0.12, x + w / 2, 0.5, -0.03), ['#07090c', 0.95, 0, 0, 0.2]],
          [slab(0.72, 0.34, 0.36, x + w / 2, 0.4, 0.16, 0.04), IRON], [slab(0.8, 0.06, 0.42, x + w / 2, 0.57, 0.16, 0.02), ['#5b4a40', 0.5, 0.7, 0, 1]],
          ...[-0.22, 0.22].map((dx): Part => [taper(V(x + w / 2 + dx, 0.12, 0.32), V(x + w / 2 + dx, 0.12, 0.38), 0.1, 0.1, 18), IRON]),
          ...Array.from({ length: 16 }, (_, i): Part => [flesh(0.07 + roll(4) / 100, x + w / 2 - 0.28 + roll(56) / 100, 0.6 + roll(8) / 100, 0.04 + roll(24) / 100, [1, 0.9, 1], 0, 9), i % 3 ? ROCK : ['#e0b040', 0.3, 0.9, 0, 0.6]]),
        ];
      },
    },
    { name: 'Snowed in', parts: (x, w) => [...cliff(x, w, 9), ...drift(x, w, 0.14, 1, 0.04), ...drift(x, w, 0.3, 2, -0.02), ...drift(x + 0.3, w - 0.8, 0.45, 4, -0.06), ...drift(x, w, 1.42, 8, -0.02), ...icicles(x, w, 1.36, 12, 0.04), [taper(V(x + 1.4, 0.2, 0.12), V(x + 1.62, 0.98, 0.02), 0.022, 0.022, 7), TIMBER], [slab(0.22, 0.05, 0.05, x + 1.63, 0.98, 0.02, 0.015), IRON]] },
    {
      name: 'Crystals',
      parts: (x, w) => {
        const roll = dice(52);
        return [...cliff(x, w, 10, ['#323a46', '#2b323d', '#3c4552']), ...Array.from({ length: 16 }, (_, i): Part => {
          const [px, y] = [x + (i < 9 ? 0.3 + roll(60) / 100 : 1.2 + roll(55) / 100), 0.15 + roll(95) / 100];
          const long = 0.16 + roll(26) / 100;
          const lean = (roll(140) - 70) / 100;
          return [taper(V(px, y, -0.02), V(px + Math.sin(lean) * long, y + Math.cos(lean) * long * 0.7, 0.1 + long * 0.3), 0.045, 0.012, 6), i % 3 ? ['#6fd4ee', 0.08, 0.1, 0.35, 0.1] : ['#b98bff', 0.08, 0.1, 0.35, 0.1]];
        })];
      },
    },
    {
      name: 'Boarded up',
      once: true,
      parts: (x, w) => [...cliff(x, w, 11), ...shaft(x, w), [plain(1.3, 1.1, 0.12, x + w / 2, 0.58, -0.03), ['#06080b', 0.95, 0, 0, 0.2]],
        ...[[0.3, 0.06], [0.62, -0.1], [0.94, 0.08]].map(([y, tilt]): Part => [taper(V(x + 0.22, y! - tilt!, 0.1), V(x + w - 0.22, y! + tilt!, 0.1), 0.075, 0.075, 5), DARK_TIMBER]),
        [slab(0.5, 0.26, 0.03, x + w / 2, 0.64, 0.19, 0.01), ['#8b6a3c', 0.8, 0, 0, 1]], ...[-0.15, -0.05, 0.05, 0.15].map((dx): Part => [plain(0.045, 0.11, 0.01, x + w / 2 + dx, 0.64, 0.21), ['#561712', 0.8, 0, 0, 0.3]]),
        // Two eyes in the dark.
        ...[-0.05, 0.05].map((dx): Part => [ball(0.02, x + 0.62 + dx, 0.8, 0.05, [1.3, 0.8, 1], 8), glow('#ffd23a', 3)])],
    },
  ],
  lights: [
    { name: 'Oil lamps', lamp: '#ffa24a', power: 16, sky: '#b4d4ff', sun: 1.5, air: 0.32 },
    { name: 'Daylight', lamp: '#ffe2b0', power: 7, sky: '#eaf4ff', sun: 2.2, air: 0.44 },
    { name: 'Blue deep', lamp: '#6fc8ff', power: 14, sky: '#a2ccf0', sun: 1.5, air: 0.32 },
    { name: 'Aurora', lamp: '#6dffb4', power: 13, sky: '#a8c0ff', sun: 1.4, air: 0.32 },
    { name: 'Blizzard', lamp: '#dfeeff', power: 10, sky: '#c4d4e0', sun: 1.7, air: 0.5 },
    { name: 'Crystal glow', lamp: '#c08bff', power: 15, sky: '#a4c8f0', sun: 1.3, air: 0.3 },
  ],
  lamp: (x, color) => [
    [taper(V(x, 1.42, 0.16), V(x, 1.26, 0.16), 0.008, 0.008, 5), IRON], [at(new TorusGeometry(0.05, 0.007, 6, 16), x, 1.25, 0.16), IRON],
    [taper(V(x, 1.18, 0.16), V(x, 1.23, 0.16), 0.07, 0.035, 12), IRON], [ball(0.055, x, 1.11, 0.16, [1, 1.3, 1], 12), glow(color, 5)], [taper(V(x, 1.0, 0.16), V(x, 1.05, 0.16), 0.075, 0.06, 12), IRON],
  ],
  props: {
    crate: () => [
      [slab(0.76, 0.5, 0.76, 0, 0.3, 0, 0.02), ['#7c5f3c', 0.8, 0, 0, 1.3]], ...frame(0.86, 0.58, 0.86, 0.085, TIMBER),
      ...[-0.24, -0.08, 0.08, 0.24].flatMap((x, i): Part[] => [[taper(V(x, 0.62, -0.24 + i * 0.03), V(x, 0.62, 0.16 + i * 0.03), 0.055, 0.055, 12), ['#96281c', 0.7, 0, 0, 0.5]], [taper(V(x, 0.62, 0.16 + i * 0.03), V(x + 0.03, 0.66, 0.26 + i * 0.03), 0.008, 0.008, 5), ROPE]]),
      [slab(0.7, 0.05, 0.08, 0, 0.66, -0.06, 0.02), ['#2a2320', 0.8, 0, 0, 0.4]], ...drift(-0.36, 0.5, 0.6, 3, 0.26).slice(0, 2),
    ],
    tall: () => [
      [slab(0.84, 0.12, 0.84, 0, 0.06, 0, 0.04), SNOW],
      [slab(0.76, 1.2, 0.74, 0, 0.7, 0, 0.09), ['#6fa6bf', 0.08, 0.12, 0, 0.5]], [slab(0.62, 0.3, 0.8, 0.06, 0.32, 0, 0.09), ['#8fc0d2', 0.1, 0.1, 0, 0.5]], [slab(0.8, 0.34, 0.6, -0.028, 1.0, 0.04, 0.09), ['#7fb4ca', 0.09, 0.1, 0, 0.5]],
      ...drift(-0.36, 0.76, 1.3, 9, -0.1), ...drift(-0.36, 0.76, 1.3, 10, 0.14),
    ],
    barrel: () => [
      [taper(V(0, 0.03, 0), V(0, 0.76, 0), 0.27, 0.27, 24), ['#ffffff', 0.55, 0.4, 0, 1.2]], ...[0.05, 0.27, 0.52, 0.75].map((y): Part => [at(new TorusGeometry(0.275, 0.02, 7, 28).rotateX(Math.PI / 2), 0, y, 0), IRON]),
      [taper(V(0.1, 0.76, 0.04), V(0.1, 0.8, 0.04), 0.045, 0.045, 10), IRON], ...drift(-0.24, 0.42, 0.77, 2, -0.08),
    ],
    door: () => [
      ...[-0.5, 0.5].flatMap((z): Part[] => [...[0, 1, 2, 3].map((i): Part => [slab(0.13, 1.1, 0.23, 0, 0.55, z - 0.36 + i * 0.24, 0.025), i % 2 ? TIMBER : DARK_TIMBER]), ...[0.2, 0.9].map((y): Part => [slab(0.18, 0.1, 0.92, 0, y, z, 0.02), DARK_TIMBER]), [slab(0.17, 0.09, 1.12, 0, 0.55, z, 0.02), DARK_TIMBER]]),
      [plain(0.2, 0.035, 1.7, 0, 0.42, 0), glow('#ff9a2e', 1.8)],
    ],
  },
};
