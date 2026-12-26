/** A forge inside a volcano: burnt rock, iron, chains and rivers of fire. */
import { ConeGeometry, TorusGeometry } from 'three';
import { dice } from '../../engine/random';
import { blobs, blotches, bolts, CUTS, cracks, fill, seams, SIZE, specks, stones } from '../pens';
import { at, ball, flesh, frame, glow, type Part, plain, slab, type Stuff, taper, V } from '../real';
import type { Theme } from '../theme';

const ROCK: Stuff = ['#2e2826', 0.85, 0.05, 0, 1.8];
const BASALT: Stuff = ['#3c3633', 0.7, 0.05, 0, 1.3];
const IRON: Stuff = ['#2f2b2a', 0.5, 0.8, 0, 1];
const COPPER: Stuff = ['#8a4a26', 0.4, 0.85, 0, 0.8];
const STEEL: Stuff = ['#6f6a66', 0.38, 0.9, 0, 0.6];
const LAVA = glow('#ff5a12', 1.6);
const HOT = glow('#ffa030', 2.6);

const cliff = (x: number, w: number, seed: number): Part[] => {
  const roll = dice(seed);
  return [
    [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.32), ['#120d0b', 0.95, 0, 0, 1]],
    ...Array.from({ length: 21 }, (_, i): Part => {
      const [col, row] = [i % 7, Math.floor(i / 7)];
      const r = 0.17 + roll(8) / 100;
      return [flesh(r, x + Math.max(r, Math.min(w - r, (col + 0.5 + (roll(40) - 20) / 100) * (w / 7))), 0.22 + row * 0.47 + (roll(18) - 9) / 100, -0.22 + roll(6) / 100, [1.1, 1.3, 0.62], 0, 11), [['#2e2826', '#38302d', '#262120', '#423733'][roll(4)]!, 0.85, 0.05, 0, 2]];
    }),
  ];
};
/** Fire running down between the rocks. */
const flow = (x: number, y0: number, y1: number, wide: number, seed: number, z = 0.01): Part[] =>
  Array.from({ length: 7 }, (_, i): Part => {
    const p = (t: number) => V(x + Math.sin(t * 5 + seed) * 0.07, y0 + (y1 - y0) * t, z + (1 - t) * 0.05);
    return [taper(p(i / 7), p((i + 1.12) / 7), wide * (1.3 - i * 0.07), wide * (1.23 - i * 0.07), 8), i % 3 ? LAVA : HOT];
  });
const chain = (x: number, top: number, links: number, z = 0.1): Part[] => Array.from({ length: links }, (_, i): Part => [at(new TorusGeometry(0.032, 0.009, 6, 12).scale(0.75, 1.25, 1).rotateY(i % 2 ? 1.57 : 0), x, top - i * 0.062, z), IRON]);
const cog = (x: number, y: number, z: number, r: number, stuff: Stuff): Part[] => [
  [taper(V(x, y, z), V(x, y, z + 0.06), r, r, 28), stuff], [taper(V(x, y, z + 0.05), V(x, y, z + 0.075), r * 0.66, r * 0.66, 24), IRON], [taper(V(x, y, z + 0.06), V(x, y, z + 0.1), r * 0.2, r * 0.2, 12), STEEL],
  ...Array.from({ length: 12 }, (_, i): Part => [at(slab(r * 0.24, r * 0.3, 0.06, 0, r * 1.05, 0, 0.01).rotateZ(i * 0.5236), x, y, z + 0.03), stuff]),
];

export const volcano: Theme = {
  name: 'Volcano forge',
  outside: 'lava',
  lip: BASALT,
  posts: IRON,
  names: { crate: 'Ore box', tall: 'Coke furnace', barrel: 'Gas drum' },
  floors: [
    {
      name: 'Cooling crust', metal: 0,
      draw: (c, h, r, roll) => { fill(c, '#2f2a28'); fill(h, '#909090'); fill(r, '#d0d0d0'); blotches(c, h, roll, 12, ['rgba(64,54,50,.5)', 'rgba(16,12,11,.5)'], 20, 60, 0.12); specks(c, h, roll, 900); cracks([[c, '#7a2a0c'], [h, '#101010']], dice(9), 4, 3.4); seams(c, h, 2); },
      shine: (e) => cracks([[e, '#8a2404']], dice(9), 4, 3.4),
    },
    { name: 'Basalt columns', metal: 0.05, draw: (c, h, r, roll) => { fill(c, '#151211'); fill(h, '#181818'); fill(r, '#e0e0e0'); for (let row = -1; row < 6; row++) for (let i = -1; i < 5; i++) { const [x, y, level] = [i * 64 + (row % 2 ? 32 : 0) + 16, row * 55 + 22, 120 + roll(110)]; for (const [pen, col] of [[c, ['#3d3835', '#35302e', '#46403c', '#2f2b2a'][roll(4)]!], [h, `rgb(${level},${level},${level})`], [r, '#a8a8a8']] as const) { pen.fillStyle = col; pen.beginPath(); for (let k = 0; k < 6; k++) pen.lineTo(x + Math.sin(k * 1.0472) * 34, y + Math.cos(k * 1.0472) * 34); pen.fill(); } } specks(c, h, roll, 700); seams(c, h, 1.8); } },
    { name: 'Forge plates', metal: 0.7, draw: (c, h, r, roll) => { fill(c, '#46403d'); fill(h, '#989898'); fill(r, '#8c8c8c'); blotches(c, r, roll, 12, ['rgba(110,54,26,.45)', 'rgba(20,17,16,.5)', 'rgba(70,64,74,.35)'], 16, 60); for (const [pen, col] of [[c, 'rgba(12,10,9,.75)'], [h, '#383838']] as const) { pen.strokeStyle = col; pen.lineWidth = 4; pen.strokeRect(34, 34, 188, 188); } specks(c, h, roll, 400); seams(c, h, 4); bolts(c, h); } },
    {
      name: 'Fire grate', metal: 0.6, fixed: true,
      draw: (c, h, r) => { fill(c, '#200c06'); fill(h, '#101010'); fill(r, '#e0e0e0'); for (const [pen, col] of [[c, '#4c4643'], [h, '#d0d0d0'], [r, '#808080']] as const) { pen.fillStyle = col; for (let i = 0; i < 9; i++) pen.fillRect(8 + i * 28.5, 0, 15, SIZE); pen.fillRect(0, 118, SIZE, 20); pen.strokeStyle = col; pen.lineWidth = 18; pen.strokeRect(0, 0, SIZE, SIZE); } seams(c, h, 4); },
      shine: (e) => { const g = e.createRadialGradient(128, 128, 10, 128, 128, 170); g.addColorStop(0, '#9c3407'); g.addColorStop(1, '#330a02'); e.fillStyle = g; e.fillRect(0, 0, SIZE, SIZE); e.fillStyle = '#000'; for (let i = 0; i < 9; i++) e.fillRect(8 + i * 28.5, 0, 15, SIZE); e.fillRect(0, 118, SIZE, 20); e.strokeStyle = '#000'; e.lineWidth = 18; e.strokeRect(0, 0, SIZE, SIZE); },
    },
    { name: 'Ash', metal: 0, draw: (c, h, r, roll) => { fill(c, '#5b5552'); fill(h, '#808080'); fill(r, '#fafafa'); blotches(c, h, roll, 16, ['rgba(110,104,100,.35)', 'rgba(38,33,31,.4)'], 18, 64, 0.14); specks(c, h, roll, 1300); blobs([[c, '#2a2422'], [h, '#d0d0d0']], roll, 9, 5, 0.8); seams(c, h, 1.2); } },
    { name: 'Fire bricks', metal: 0, draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.bond, ['#6b3526', '#5b2c20', '#763f2c', '#4a2720'], { gap: 2.6, round: 4, mortar: '#1c1412' }); blotches(c, h, roll, 6, ['rgba(14,10,9,.5)'], 16, 50); specks(c, h, roll, 500); seams(c, h, 2.2); } },
  ],
  walls: [
    { name: 'Lava falls', once: true, parts: (x, w) => [...cliff(x, w, 4), ...flow(x + 0.62, 0, 1.46, 0.1, 2), ...flow(x + 1.42, 0, 1.0, 0.06, 5), ...[0.45, 0.8, 1.3, 1.55].map((dx, i): Part => [flesh(0.12, x + dx, 0.05, 0.1, [1.3, 0.7, 1], 0, 10), i % 2 ? ROCK : BASALT])] },
    {
      name: 'Great cogs',
      once: true,
      parts: (x, w) => [[plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.3), ['#1a1514', 0.8, 0.4, 0, 1.2]], ...cog(x + 0.56, 0.78, -0.13, 0.42, COPPER), ...cog(x + 1.24, 0.46, -0.11, 0.26, IRON), ...cog(x + 1.36, 1.02, -0.13, 0.27, STEEL), ...[0.06, w - 0.06].map((dx): Part => [slab(0.13, 1.5, 0.2, x + dx, 0.75, -0.04, 0.025), IRON]), [slab(w, 0.09, 0.16, x + w / 2, 1.42, -0.04, 0.02), IRON]],
    },
    {
      name: 'Furnace mouth',
      once: true,
      parts: (x, w) => [
        [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.3), ['#1c1614', 0.9, 0.1, 0, 1]],
        ...[0, 1, 2, 3, 4, 5].flatMap((row) => Array.from({ length: 6 }, (_, i): Part => [slab(w / 6 - 0.015, 0.232, 0.09, x + (i + 0.5) * (w / 6), 0.125 + row * 0.248, -0.1 + ((i * 7 + row * 5) % 3) / 100, 0.015), [['#5b2c20', '#6b3526', '#4a2720'][(i + row * 2) % 3]!, 0.88, 0, 0, 1.4]])),
        [taper(V(x + w / 2, 0.52, -0.07), V(x + w / 2, 0.52, 0.03), 0.5, 0.47, 32), IRON], [taper(V(x + w / 2, 0.52, 0.0), V(x + w / 2, 0.52, 0.04), 0.39, 0.39, 32), glow('#ff6a14', 1.5)],
        ...[-0.26, -0.13, 0, 0.13, 0.26].map((dx): Part => [taper(V(x + w / 2 + dx, 0.52 - Math.sqrt(0.16 - dx * dx), 0.06), V(x + w / 2 + dx, 0.52 + Math.sqrt(0.16 - dx * dx), 0.06), 0.022, 0.022, 7), IRON]), [plain(0.36, 0.04, 0.05, x + w / 2, 0.52, 0.06), IRON],
      ],
    },
    { name: 'Chains and hooks', parts: (x, w) => [...cliff(x, w, 13), [slab(w, 0.1, 0.12, x + w / 2, 1.4, 0.06, 0.02), IRON], ...[[0.25, 12], [0.7, 7], [1.15, 14], [1.7, 9]].flatMap(([dx, n]): Part[] => [...chain(x + dx!, 1.34, n!), [at(new TorusGeometry(0.06, 0.016, 7, 16, 4.2).rotateZ(2.6), x + dx!, 1.34 - n! * 0.062 - 0.05, 0.1), STEEL]]), ...flow(x + 1.42, 0, 0.35, 0.05, 1)] },
    {
      name: 'Pipes and bellows',
      once: true,
      parts: (x, w) => [
        [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.3), ['#211b19', 0.85, 0.3, 0, 1.4]],
        ...([[0.2, 0.1, COPPER], [0.48, 0.05, IRON], [0.62, 0.035, COPPER], [1.33, 0.075, IRON]] as const).map(([y, r, s]): Part => [taper(V(x, y, -0.03), V(x + w, y, -0.03), r, r, 16), s]),
        ...[0.35, 1.62].map((dx): Part => [taper(V(x + dx, 0.05, 0.0), V(x + dx, 1.45, 0.0), 0.05, 0.05, 12), COPPER]),
        ...[0, 1, 2, 3, 4].map((i): Part => [slab(0.62 - i * 0.05, 0.07, 0.2, x + 0.98, 0.72 + i * 0.085, 0.03, 0.025), i % 2 ? ['#2a1a12', 0.85, 0, 0, 1.4] : ['#5a3420', 0.8, 0, 0, 1.2]]),
        [taper(V(x + 0.62, 0.86, 0.05), V(x + 0.62, 0.86, 0.09), 0.09, 0.09, 20), ['#c9bfa8', 0.4, 0, 0, 0.2]], [plain(0.012, 0.07, 0.01, x + 0.63, 0.885, 0.095), ['#a01c10', 0.5, 0, 0, 0]],
      ],
    },
    { name: 'Rack of tools', parts: (x, w) => [...cliff(x, w, 19), [slab(w - 0.2, 0.07, 0.08, x + w / 2, 1.18, 0.04, 0.02), IRON], ...[0.3, 0.62, 0.95, 1.28, 1.65].flatMap((dx, i): Part[] => [[taper(V(x + dx, 1.16, 0.08), V(x + dx, 0.52, 0.09), 0.018, 0.018, 7), i % 2 ? ['#4a3320', 0.8, 0, 0, 1] : IRON], ...(i % 2 ? [[slab(0.2, 0.12, 0.12, x + dx, 0.5, 0.09, 0.02), STEEL] as Part] : [[at(new TorusGeometry(0.06, 0.014, 6, 16, 5), x + dx, 0.47, 0.09), i === 2 ? HOT : STEEL] as Part])]), ...flow(x + 1.0, 0, 0.3, 0.07, 3)] },
  ],
  lights: [
    { name: 'Lava glow', lamp: '#ff6a22', power: 18, sky: '#c4b0a8', sun: 1.5, air: 0.28 },
    { name: 'White heat', lamp: '#ffd08a', power: 17, sky: '#ffe6d0', sun: 1.9, air: 0.34 },
    { name: 'Smoky daylight', lamp: '#ff8a4a', power: 9, sky: '#e8dcd2', sun: 2.0, air: 0.42 },
    { name: 'Embers', lamp: '#ff3a1a', power: 19, sky: '#d09a90', sun: 1.3, air: 0.26 },
    { name: 'Sulphur', lamp: '#e8e03a', power: 13, sky: '#dcd8b0', sun: 1.5, air: 0.3 },
    { name: 'Blue flame', lamp: '#4a9cff', power: 18, sky: '#c8b8c0', sun: 1.4, air: 0.28 },
  ],
  lamp: (x, color) => [
    ...chain(x - 0.12, 1.42, 4, 0.14), ...chain(x + 0.12, 1.42, 4, 0.14),
    [taper(V(x, 1.06, 0.14), V(x, 1.17, 0.14), 0.09, 0.16, 16), IRON], [at(new TorusGeometry(0.16, 0.014, 6, 22).rotateX(1.57), x, 1.17, 0.14), COPPER], ...[-0.07, 0.01, 0.08].map((dx, i): Part => [ball(0.06, x + dx, 1.19, 0.14 + (i % 2) * 0.03, [1, 0.8, 1], 9), glow(color, 4.5)]), [at(new ConeGeometry(0.05, 0.13, 8), x, 1.27, 0.14), glow(color, 4)],
  ],
  props: {
    crate: () => { const roll = dice(6); return [[slab(0.78, 0.44, 0.78, 0, 0.27, 0, 0.03), IRON], ...frame(0.88, 0.52, 0.88, 0.075, COPPER), ...Array.from({ length: 18 }, (_, i): Part => [flesh(0.08 + roll(5) / 100, -0.27 + roll(54) / 100, 0.52 + roll(8) / 100, -0.27 + roll(54) / 100, [1, 0.9, 1], 0, 9), i % 4 ? ROCK : ['#b5702c', 0.3, 0.9, 0, 0.8]])]; },
    tall: () => [
      [slab(0.84, 0.14, 0.84, 0, 0.07, 0, 0.02), IRON], ...[0, 1, 2, 3].flatMap((row) => [-1, 0, 1].flatMap((i) => [-1, 1].flatMap((s): Part[] => [[slab(0.245, 0.22, 0.08, i * 0.255, 0.26 + row * 0.235, 0.36 * s, 0.015), [(i + row) % 2 ? '#5b2c20' : '#6e3828', 0.88, 0, 0, 1.4]], [slab(0.08, 0.22, 0.245, 0.36 * s, 0.26 + row * 0.235, i * 0.255, 0.015), [(i + row) % 2 ? '#6e3828' : '#5b2c20', 0.88, 0, 0, 1.4]]]))),
      [plain(0.7, 0.95, 0.7, 0, 0.62, 0), ['#1a1210', 0.9, 0, 0, 1]], [slab(0.82, 0.08, 0.82, 0, 1.12, 0, 0.02), IRON], [taper(V(0, 1.12, 0), V(0, 1.36, 0), 0.3, 0.2, 18), IRON],
      ...[-1, 1].flatMap((s): Part[] => [[slab(0.4, 0.28, 0.05, 0, 0.42, 0.395 * s, 0.03), IRON], [plain(0.3, 0.18, 0.06, 0, 0.42, 0.395 * s), glow('#ff6a14', 1.7)], ...[-0.08, 0, 0.08].map((dx): Part => [plain(0.02, 0.2, 0.08, dx, 0.42, 0.395 * s), IRON])]),
    ],
    barrel: () => [
      [taper(V(0, 0.03, 0), V(0, 0.66, 0), 0.26, 0.26, 24), ['#ffffff', 0.45, 0.5, 0, 0.8]], [ball(0.26, 0, 0.66, 0, [1, 0.42, 1]), ['#ffffff', 0.45, 0.5, 0, 0.8]],
      ...[0.06, 0.34, 0.62].map((y): Part => [at(new TorusGeometry(0.265, 0.018, 7, 28).rotateX(1.57), 0, y, 0), IRON]), [taper(V(0, 0.75, 0), V(0, 0.84, 0), 0.05, 0.05, 12), COPPER], [at(new TorusGeometry(0.075, 0.014, 6, 18).rotateX(1.57), 0, 0.85, 0), ['#a02c18', 0.5, 0.4, 0, 0.4]], [plain(0.012, 0.12, 0.12, 0.262, 0.48, 0), glow('#ffb02e', 1.5)],
    ],
    door: () => [
      ...[-0.5, 0.5].flatMap((z): Part[] => [[slab(0.17, 1.12, 0.97, 0, 0.56, z, 0.02), ['#3f3734', 0.5, 0.75, 0, 1]], ...[0.16, 0.56, 0.96].map((y): Part => [slab(0.21, 0.1, 0.94, 0, y, z, 0.02), COPPER]), ...[0.16, 0.56, 0.96].flatMap((y) => [-0.36, -0.12, 0.12, 0.36].map((dz): Part => [ball(0.028, -0.105, y, z + dz, [0.6, 1, 1], 8), STEEL]))]),
      [plain(0.2, 0.05, 1.7, 0, 0.36, 0), glow('#ff6a1e', 2)],
    ],
  },
};
