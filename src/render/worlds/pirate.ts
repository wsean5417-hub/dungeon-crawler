/** An old wooden pirate ship on a rough sea. */
import { TorusGeometry } from 'three';
import { dice } from '../../engine/random';
import { blobs, blotches, fill, planks, seams, SIZE, specks, stones } from '../pens';
import { at, ball, flesh, frame, glow, type Part, plain, slab, type Stuff, taper, V } from '../real';
import type { Theme } from '../theme';

const OAK: Stuff = ['#5d3d22', 0.72, 0, 0, 1.2];
const DARK_OAK: Stuff = ['#38241a', 0.7, 0, 0, 1.1];
const PALE_OAK: Stuff = ['#7d5a35', 0.75, 0, 0, 1.1];
const IRON: Stuff = ['#2a2a2b', 0.5, 0.75, 0, 0.8];
const BRASS: Stuff = ['#b98a3a', 0.32, 0.9, 0, 0.4];
const ROPE: Stuff = ['#a3834f', 0.9, 0, 0, 1.6];
const SAIL: Stuff = ['#a99c80', 0.9, 0, 0, 0.9];

/** Boards one above another. Every wall starts from these. */
const boards = (x: number, w: number, colors: string[], seed: number): Part[] => {
  const roll = dice(seed);
  return [
    [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.27), ['#120c08', 0.9, 0, 0, 0.6]],
    ...Array.from({ length: 6 }, (_, i): Part => [slab(w + 0.01, 0.235, 0.08, x + w / 2, 0.13 + i * 0.247, -0.09 + roll(3) / 100, 0.025), [colors[roll(colors.length)]!, 0.74, 0, 0, 1.3]]),
  ];
};
const post = (x: number, r = 0.09): Part[] => [[slab(r * 2, 1.5, 0.2, x, 0.75, -0.01, 0.03), DARK_OAK], ...[0.2, 1.3].map((y): Part => [ball(0.022, x, y, 0.1, [1, 1, 0.6], 8), IRON])];
/** Rope hanging between two pegs. */
const swag = (a: number, b: number, y: number, dip: number, z = 0.06): Part[] =>
  Array.from({ length: 8 }, (_, i): Part => {
    const point = (t: number) => V(a + (b - a) * t, y - Math.sin(t * Math.PI) * dip, z);
    return [taper(point(i / 8), point((i + 1.08) / 8), 0.022, 0.022, 7), ROPE];
  });

export const pirate: Theme = {
  name: 'Pirate ship',
  outside: 'sea',
  lip: DARK_OAK,
  posts: OAK,
  names: { crate: 'Rum crate', tall: 'Cargo stack', barrel: 'Powder keg' },
  floors: [
    { name: 'Deck boards', metal: 0, fixed: true, draw: (c, h, r, roll) => { planks(c, h, r, roll, 5, ['#6b4a2c', '#5f4127', '#755334', '#573b24']); seams(c, h, 1.6); } },
    {
      name: 'Wet boards', metal: 0.12, fixed: true,
      draw: (c, h, r, roll) => {
        planks(c, h, r, roll, 5, ['#46301f', '#3d2a1c', '#4e3724']);
        blotches(c, h, roll, 5, ['rgba(22,34,36,.55)'], 30, 80);
        for (let i = 0; i < 6; i++) blotches(r, r, roll, 1, ['rgba(12,12,12,.85)'], 34, 80);
        seams(c, h, 1.6);
      },
    },
    {
      name: 'Hatch grating', metal: 0, fixed: true,
      draw: (c, h, r, roll) => {
        fill(c, '#0b0806'); fill(h, '#0c0c0c'); fill(r, '#e8e8e8');
        for (const [pen, one, two] of [[c, '#6a492b', '#7a5736'], [h, '#b0b0b0', '#dcdcdc'], [r, '#a8a8a8', '#989898']] as const) {
          pen.fillStyle = one; for (let i = 0; i < 6; i++) pen.fillRect(0, 12 + i * 42, SIZE, 20);
          pen.fillStyle = two; for (let i = 0; i < 6; i++) pen.fillRect(12 + i * 42, 0, 20, SIZE);
        }
        specks(c, h, roll, 500); seams(c, h, 5);
      },
    },
    { name: 'Hold planks', metal: 0, fixed: true, draw: (c, h, r, roll) => { planks(c, h, r, roll, 3, ['#4a3323', '#54392a', '#3f2b1f']); blotches(c, h, roll, 9, ['rgba(74,92,58,.32)', 'rgba(20,14,10,.4)'], 14, 50); specks(c, h, roll, 300); seams(c, h, 2); } },
    {
      name: 'Beach sand', metal: 0,
      draw: (c, h, r, roll) => {
        fill(c, '#a08a62'); fill(h, '#808080'); fill(r, '#f4f4f4');
        blotches(c, h, roll, 14, ['rgba(210,186,138,.3)', 'rgba(96,76,48,.3)'], 20, 70, 0.12);
        specks(c, h, roll, 1500, 'rgba(70,52,34,.35)', 'rgba(255,245,220,.3)');
        blobs([[c, 'rgba(228,214,190,.85)'], [h, '#d0d0d0']], roll, 7, 5, 0.7);
        seams(c, h, 1);
      },
    },
    { name: 'Captain’s parquet', metal: 0.05, draw: (c, h, r, roll) => { stones(c, h, r, roll, [[0, 0, 4, 12], [4, 0, 12, 4], [4, 4, 4, 12], [8, 4, 8, 4], [8, 8, 4, 8], [12, 8, 4, 8], [0, 12, 4, 4]], ['#7a3f22', '#6a3520', '#8a4c2a', '#5b2c1b'], { gap: 1.6, round: 2, mortar: '#1a0e08' }); fill(r, '#707070'); seams(c, h, 1.6); } },
  ],
  walls: [
    { name: 'Hull boards', parts: (x, w) => [...boards(x, w, ['#5d3d22', '#523620', '#684628'], 3), ...post(x + 0.09), ...post(x + w - 0.09), ...swag(x + 0.2, x + w - 0.2, 1.05, 0.3), ...[0.2, w - 0.2].map((dx): Part => [taper(V(x + dx, 1.05, -0.04), V(x + dx, 1.07, 0.12), 0.025, 0.02), PALE_OAK])] },
    {
      name: 'Gun ports',
      parts: (x, w) => [
        ...boards(x, w, ['#4d3320', '#573a24'], 8), ...post(x + 0.09), ...post(x + w - 0.09),
        [slab(0.86, 0.62, 0.1, x + w / 2, 0.5, -0.05, 0.03), DARK_OAK], [plain(0.68, 0.46, 0.11, x + w / 2, 0.5, -0.03), ['#071820', 0.2, 0.2, 0, 0]],
        [slab(0.8, 0.07, 0.4, x + w / 2, 0.86, 0.08, 0.02), ['#7a2a1c', 0.7, 0, 0, 1]],
        // A cannon looking out.
        [taper(V(x + w / 2, 0.42, 0.42), V(x + w / 2, 0.47, -0.02), 0.15, 0.11, 18), IRON], [ball(0.15, x + w / 2, 0.42, 0.42), IRON], [ball(0.045, x + w / 2, 0.42, 0.59), IRON],
        [at(new TorusGeometry(0.135, 0.022, 8, 24), x + w / 2, 0.45, 0.22), BRASS],
        ...[-1, 1].flatMap((s): Part[] => [[slab(0.07, 0.22, 0.44, x + w / 2 + s * 0.17, 0.22, 0.3, 0.02), OAK], [taper(V(x + w / 2 + s * 0.2, 0.09, 0.42), V(x + w / 2 + s * 0.27, 0.09, 0.42), 0.09, 0.09, 16), DARK_OAK]]),
      ],
    },
    {
      name: 'Open rail',
      once: true,
      parts: (x, w) => [
        [slab(w, 0.42, 0.16, x + w / 2, 0.21, -0.12, 0.03), OAK], [slab(w, 0.1, 0.3, x + w / 2, 0.86, -0.12, 0.04), PALE_OAK],
        ...Array.from({ length: 7 }, (_, i): Part[] => { const px = x + (i + 0.5) * (w / 7); return [[taper(V(px, 0.42, -0.12), V(px, 0.6, -0.12), 0.03, 0.06, 12), PALE_OAK], [taper(V(px, 0.6, -0.12), V(px, 0.82, -0.12), 0.06, 0.028, 12), PALE_OAK]]; }).flat(),
        // The rigging goes up from the rail.
        ...Array.from({ length: 5 }, (_, i): Part => [taper(V(x + 0.25 + i * 0.38, 0.9, -0.16), V(x + 0.62 + i * 0.19, 1.52, -0.2), 0.016, 0.014, 6), ROPE]),
        ...[1.04, 1.18, 1.32, 1.45].map((y, i): Part => [taper(V(x + 0.32 + i * 0.075, y, -0.17), V(x + w - 0.24 - i * 0.13, y, -0.17), 0.011, 0.011, 6), ROPE]),
      ],
    },
    {
      name: 'Captain’s cabin',
      once: true,
      parts: (x, w) => [
        ...boards(x, w, ['#5a2a1a', '#64301e'], 5), ...post(x + 0.09), ...post(x + w - 0.09),
        // A big window with small panes, and the moon outside.
        [slab(1.24, 0.72, 0.08, x + w / 2, 0.86, -0.05, 0.03), BRASS], [plain(1.12, 0.6, 0.09, x + w / 2, 0.86, -0.03), glow('#12384c', 0.6)], [ball(0.1, x + w / 2 + 0.3, 1, 0.005, [1, 1, 0.08]), glow('#e8f0d8', 1.4)],
        ...[-0.28, 0, 0.28].map((dx): Part => [plain(0.03, 0.6, 0.12, x + w / 2 + dx, 0.86, -0.03), DARK_OAK]), ...[0.76, 0.96].map((y): Part => [plain(1.12, 0.025, 0.12, x + w / 2, y, -0.03), DARK_OAK]),
        ...[-1, 1].flatMap((s) => [0, 1, 2].map((i): Part => [taper(V(x + w / 2 + s * (0.66 + i * 0.055), 0.32, 0.03), V(x + w / 2 + s * (0.6 + i * 0.05), 1.28, 0.02), 0.045, 0.03, 10), ['#7c1f22', 0.85, 0, 0, 1.1]])),
        [slab(1.3, 0.05, 0.16, x + w / 2, 0.44, 0.02, 0.015), PALE_OAK], [ball(0.07, x + 0.72, 0.53, 0.04, [1, 1, 1], 16), ['#c9b98e', 0.6, 0, 0, 0.6]],
      ],
    },
    {
      name: 'Nets and treasure',
      once: true,
      parts: (x, w) => {
        const roll = dice(12);
        return [
          ...boards(x, w, ['#4b3525', '#43301f'], 11), ...post(x + 0.09), ...post(x + w - 0.09),
          ...Array.from({ length: 8 }, (_, i): Part[] => [[taper(V(x + 0.2 + i * 0.2, 1.36, 0.02), V(x + 0.4 + i * 0.2, 0.52 + roll(12) / 100, 0.07), 0.009, 0.009, 5), ROPE], [taper(V(x + 0.4 + i * 0.2, 1.36, 0.02), V(x + 0.2 + i * 0.2, 0.52 + roll(12) / 100, 0.07), 0.009, 0.009, 5), ROPE]]).flat(),
          // A chest that will not shut any more.
          [slab(0.62, 0.26, 0.34, x + 0.65, 0.17, 0.2, 0.03), OAK], [slab(0.62, 0.16, 0.3, x + 0.65, 0.47, 0.04, 0.05), OAK], ...[-0.24, 0.24].map((dx): Part => [slab(0.05, 0.28, 0.36, x + 0.65 + dx, 0.17, 0.2, 0.01), BRASS]),
          ...Array.from({ length: 26 }, (): Part => [taper(V(x + 0.4 + roll(50) / 100, 0.31 + roll(6) / 100, 0.08 + roll(24) / 100), V(x + 0.41 + roll(50) / 100, 0.33 + roll(5) / 100, 0.1 + roll(24) / 100), 0.022, 0.022, 9), ['#e0ab3c', 0.25, 0.95, 0, 0.1]]),
          [flesh(0.1, x + 1.35, 0.1, 0.18, [1, 1.05, 1.1]), ['#c9bd9c', 0.6, 0, 0, 0.8]],
        ];
      },
    },
    {
      name: 'Sails and flag',
      once: true,
      parts: (x, w) => [
        ...boards(x, w, ['#3f2c1e', '#4a3423'], 17), ...post(x + 0.09), ...post(x + w - 0.09),
        [taper(V(x + 0.15, 1.38, 0.03), V(x + w - 0.15, 1.38, 0.03), 0.04, 0.04, 12), PALE_OAK],
        ...Array.from({ length: 12 }, (_, i): Part => { const px = x + 0.36 + i * 0.116; return [taper(V(px, 1.36, 0.04), V(px + 0.01, 0.42 + (i % 3) * 0.05, 0.05 + (i % 2) * 0.03), 0.055, 0.07, 9), i > 2 && i < 9 ? ['#17161a', 0.85, 0, 0, 0.9] : SAIL]; }),
        // Skull and crossbones.
        [ball(0.13, x + w / 2 - 0.02, 0.98, 0.13, [1, 1, 0.35]), ['#d8d2c0', 0.7, 0, 0, 0.4]], [slab(0.13, 0.09, 0.05, x + w / 2 - 0.02, 0.85, 0.14, 0.02), ['#d8d2c0', 0.7, 0, 0, 0.4]],
        ...[-1, 1].flatMap((s): Part[] => [[ball(0.035, x + w / 2 - 0.02 + s * 0.05, 0.97, 0.17, [1, 1, 0.4], 10), ['#0a0909', 0.9, 0, 0, 0]], [taper(V(x + w / 2 - 0.02 - s * 0.2, 0.62, 0.14), V(x + w / 2 - 0.02 + s * 0.2, 0.8, 0.14), 0.022, 0.022, 8), ['#d8d2c0', 0.7, 0, 0, 0.4]]]),
      ],
    },
  ],
  lights: [
    { name: 'Lanterns', lamp: '#ff9d3f', power: 15, sky: '#a8c4ff', sun: 1.5, air: 0.3 },
    { name: 'Midday sun', lamp: '#ffd9a0', power: 7, sky: '#fff0d2', sun: 2.5, air: 0.46 },
    { name: 'Moonlight', lamp: '#ffb35c', power: 9, sky: '#9fc0ff', sun: 1.7, air: 0.34 },
    { name: 'Storm', lamp: '#9fd0ff', power: 12, sky: '#8ea9b8', sun: 1.35, air: 0.34 },
    { name: 'Sunset', lamp: '#ff7a3a', power: 13, sky: '#ffb07a', sun: 1.9, air: 0.32 },
    { name: 'Cursed', lamp: '#4dffb0', power: 13, sky: '#a8d8cc', sun: 1.3, air: 0.28 },
  ],
  lamp: (x, color) => [
    [taper(V(x, 1.4, 0.0), V(x, 1.4, 0.16), 0.02, 0.02, 8), IRON],
    [taper(V(x, 1.4, 0.15), V(x, 1.26, 0.15), 0.008, 0.008, 6), IRON],
    [taper(V(x, 1.22, 0.15), V(x, 1.27, 0.15), 0.1, 0.02, 12), BRASS],
    [ball(0.062, x, 1.13, 0.15, [1, 1.25, 1], 14), glow(color, 5)],
    ...[0, 1, 2, 3].map((i): Part => [taper(V(x + Math.cos(i * 1.57 + 0.78) * 0.085, 1.03, 0.15 + Math.sin(i * 1.57 + 0.78) * 0.085), V(x + Math.cos(i * 1.57 + 0.78) * 0.085, 1.22, 0.15 + Math.sin(i * 1.57 + 0.78) * 0.085), 0.008, 0.008, 5), BRASS]),
    [taper(V(x, 1.0, 0.15), V(x, 1.04, 0.15), 0.1, 0.1, 12), BRASS],
  ],
  props: {
    crate: () => [
      [slab(0.74, 0.52, 0.74, 0, 0.31, 0, 0.02), ['#2a1a10', 0.85, 0, 0, 0.6]],
      ...[-1, 1].flatMap((s) => [0.13, 0.32, 0.51].flatMap((y): Part[] => [[slab(0.8, 0.155, 0.04, 0, y, 0.385 * s, 0.015), PALE_OAK], [slab(0.04, 0.155, 0.8, 0.385 * s, y, 0, 0.015), PALE_OAK]])),
      ...frame(0.86, 0.62, 0.86, 0.08, OAK),
      // Bottles in straw.
      ...[[-0.2, -0.15], [0.05, 0.18], [0.22, -0.1], [-0.12, 0.2], [0.02, -0.22]].flatMap(([bx, bz]): Part[] => [[taper(V(bx!, 0.45, bz!), V(bx!, 0.62, bz!), 0.06, 0.05, 12), ['#1f4a30', 0.12, 0.1, 0, 0]], [taper(V(bx!, 0.62, bz!), V(bx! + 0.01, 0.72, bz!), 0.028, 0.02, 10), ['#1f4a30', 0.12, 0.1, 0, 0]], [ball(0.022, bx! + 0.01, 0.725, bz!, [1, 1, 1], 8), ['#8a6a42', 0.9, 0, 0, 0.3]]]),
      [slab(0.68, 0.06, 0.68, 0, 0.5, 0, 0.02), ['#a08848', 0.95, 0, 0, 2]],
    ],
    tall: () => [
      ...[[0, 0.34], [0.03, 0.98]].flatMap(([dx, y]): Part[] => [[slab(0.76, 0.58, 0.76, dx!, y!, 0, 0.02), y! > 0.5 ? PALE_OAK : OAK], ...frame(0.84, 0.64, 0.84, 0.075, DARK_OAK, y! - 0.32).map(([g, s]): Part => [g.translate(dx!, 0, 0), s])]),
      ...[-1, 1].map((s): Part => [taper(V(-0.36, 0.1, 0.44 * s), V(0.38, 1.24, 0.44 * s), 0.02, 0.02, 7), ROPE]),
      ...[-1, 1].map((s): Part => [taper(V(0.36, 0.1, 0.44 * s), V(-0.34, 1.24, 0.44 * s), 0.02, 0.02, 7), ROPE]),
      [slab(0.3, 0.16, 0.02, 0.03, 0.98, 0.4, 0.01), ['#17130f', 0.9, 0, 0, 0.4]],
    ],
    barrel: () => [
      ...Array.from({ length: 6 }, (_, i): Part => [taper(V(0, 0.02 + i * 0.13, 0), V(0, 0.155 + i * 0.13, 0), [0.23, 0.27, 0.295, 0.305, 0.295, 0.27][i]!, [0.27, 0.295, 0.305, 0.295, 0.27, 0.23][i]!, 20), ['#e9dcc8', 0.7, 0, 0, 1.3]]),
      ...[[0.08, 0.255], [0.26, 0.295], [0.54, 0.295], [0.72, 0.255]].map(([y, r]): Part => [at(new TorusGeometry(r!, 0.016, 6, 30).rotateX(Math.PI / 2).scale(1, 1.7, 1), 0, y!, 0), IRON]),
      [taper(V(0, 0.77, 0), V(0, 0.785, 0), 0.21, 0.21, 20), DARK_OAK],
      [taper(V(0.05, 0.78, 0), V(0.12, 0.9, 0.02), 0.012, 0.009, 6), ROPE], [ball(0.022, 0.12, 0.905, 0.02, [1, 1, 1], 8), glow('#ffb02e', 3)],
    ],
    door: () => [
      ...[-0.5, 0.5].flatMap((z): Part[] => [
        ...[0, 1, 2, 3].map((i): Part => [slab(0.13, 1.12, 0.235, 0, 0.56, z - 0.36 + i * 0.24, 0.02), i % 2 ? OAK : PALE_OAK]),
        ...[0.24, 0.88].map((y): Part => [slab(0.18, 0.08, 0.92, 0, y, z, 0.015), IRON]),
        [at(new TorusGeometry(0.07, 0.014, 8, 20).rotateY(Math.PI / 2), -0.1, 0.55, z * 0.35), BRASS],
      ]),
      [plain(0.19, 0.04, 1.7, 0, 0.42, 0), glow('#ff9a2e', 1.6)],
    ],
  },
};
