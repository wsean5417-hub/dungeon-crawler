/** Rooftops and dance floors in an eighties city that never goes to bed. */
import { TorusGeometry } from 'three';
import { dice } from '../../engine/random';
import { blobs, blotches, cracks, fill, planks, type Pen, seams, SIZE, specks } from '../pens';
import { at, ball, frame, glow, GUNMETAL, type Part, plain, RUBBER, slab, STEEL, type Stuff, taper, V } from '../real';
import type { Theme } from '../theme';

const WALL: Stuff = ['#2b2436', 0.8, 0, 0, 0.8];
const CHROME: Stuff = ['#c9ced8', 0.12, 1, 0, 0.05];
const BLACK: Stuff = ['#121017', 0.35, 0.2, 0, 0.3];
const PINK = glow('#ff2f92', 2.4);
const CYAN = glow('#22d8ff', 2.4);
const back = (x: number, w: number, stuff = WALL): Part => [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.25), stuff];
/** A bent glass tube, through a list of points. */
const tube = (points: [number, number][], stuff: Stuff, z = -0.03, r = 0.017): Part[] => points.slice(1).flatMap(([x, y], i): Part[] => [[taper(V(points[i]![0], points[i]![1], z), V(x, y, z), r, r, 7), stuff], [ball(r, x, y, z, [1, 1, 1], 7), stuff]]);
const ring = (x: number, y: number, r: number, stuff: Stuff, part = 6.283, turn = 0, z = -0.03): Part => [at(new TorusGeometry(r, 0.017, 7, 28, part).rotateZ(turn), x, y, z), stuff];

/** Squares of light under glass. */
const squares = (pen: Pen, colors: string[]) => { colors.forEach((color, i) => { const [x, y] = [(i % 2) * 128, Math.floor(i / 2) * 128]; const g = pen.createRadialGradient(x + 64, y + 64, 8, x + 64, y + 64, 84); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,.25)'); pen.fillStyle = g; pen.beginPath(); pen.roundRect(x + 7, y + 7, 114, 114, 8); pen.fill(); }); };

export const neon: Theme = {
  name: 'Neon rooftops',
  outside: 'city',
  lip: ['#28222f', 0.6, 0.2, 0, 0.6],
  posts: BLACK,
  names: { crate: 'Speaker', tall: 'Arcade machine', barrel: 'Beer keg' },
  floors: [
    {
      name: 'Dance floor', metal: 0.1, tint: (x, y) => ['#ff5fa8', '#5fd0ff', '#a06bff', '#ff9a5f'][(x + y * 2 + (x * y) % 3) % 4]!,
      draw: (c, h, r) => { fill(c, '#0b0a10'); fill(h, '#505050'); fill(r, '#585858'); squares(c, Array(4).fill('#4a4a55')); squares(h, Array(4).fill('#d0d0d0')); seams(c, h, 3); },
      shine: (e) => squares(e, ['#4a4a4a', '#1c1c1c', '#222222', '#3a3a3a']),
    },
    { name: 'Roof gravel', metal: 0, draw: (c, h, r, roll) => { fill(c, '#34323b'); fill(h, '#707070'); fill(r, '#f0f0f0'); for (const col of ['#45434d', '#2a2831', '#54515c', '#3a3742']) blobs([[c, col], [h, 'rgba(255,255,255,.35)']], roll, 130, 5, 0.75); blotches(c, r, roll, 3, ['rgba(12,11,18,.6)'], 26, 70); seams(c, h, 1.4); } },
    { name: 'Diner tiles', metal: 0.05, tint: (x, y) => ((x + y) % 2 ? '#8d8894' : '#2a2433'), draw: (c, h, r, roll) => { fill(c, '#e8e4ee'); fill(h, '#b0b0b0'); fill(r, '#3c3c3c'); blotches(c, r, roll, 5, ['rgba(60,50,70,.25)'], 20, 60); cracks([[c, 'rgba(40,34,50,.35)']], roll, 1, 1.2); seams(c, h, 2.2); } },
    {
      name: 'Laser grid', metal: 0.2, fixed: true,
      draw: (c, h, r) => { fill(c, '#0f0b1c'); fill(h, '#808080'); fill(r, '#4a4a4a'); lines(c, '#3a1c5a'); seams(c, h, 1.5); },
      shine: (e) => lines(e, '#7a1f86'),
    },
    { name: 'Club carpet', metal: 0, draw: (c, h, r, roll) => { fill(c, '#251d3a'); fill(h, '#909090'); fill(r, '#fafafa'); for (const col of ['#8a2a62', '#23708a', '#8a7a2a', '#5a2f8a']) { c.strokeStyle = c.fillStyle = col; c.lineWidth = 5; for (let i = 0; i < 4; i++) { const [x, y, a] = [20 + roll(216), 20 + roll(216), roll(6)]; c.beginPath(); if (i % 3 === 0) c.arc(x, y, 13, 0, 7); else if (i % 3 === 1) { c.moveTo(x - 18, y); c.lineTo(x - 6, y - 12); c.lineTo(x + 6, y + 6); c.lineTo(x + 18, y - 8); } else c.arc(x, y, 12, a, a + 3.2); c.stroke(); } } specks(c, h, roll, 1500, 'rgba(0,0,0,.3)', 'rgba(255,255,255,.05)'); seams(c, h, 1.6); } },
    { name: 'Pool deck', metal: 0, fixed: true, draw: (c, h, r, roll) => { planks(c, h, r, roll, 5, ['#6b5560', '#5f4a56', '#75606a']); blotches(c, r, roll, 5, ['rgba(20,40,56,.5)'], 14, 46); seams(c, h, 1.8); } },
  ],
  walls: [
    { name: 'Neon palm', once: true, parts: (x, w) => [back(x, w), ...[0, 1, 2, 3, 4, 5].map((i): Part => [slab(w + 0.01, 0.235, 0.05, x + w / 2, 0.13 + i * 0.247, -0.1, 0.01), ['#352c42', 0.75, 0, 0, 0.8]]), ring(x + 1.36, 0.88, 0.32, PINK), ...[0.74, 0.84, 0.94].map((y): Part => [taper(V(x + 1.36 - Math.sqrt(0.1024 - (y - 0.88) ** 2), y, -0.03), V(x + 1.36 + Math.sqrt(0.1024 - (y - 0.88) ** 2), y, -0.03), 0.012, 0.012, 6), PINK]), ...tube([[x + 0.58, 0.28], [x + 0.62, 0.55], [x + 0.58, 0.85]], CYAN), ...[[-0.3, 0.02], [-0.22, 0.2], [0.24, 0.2], [0.3, 0.02], [0.02, 0.28]].flatMap(([dx, dy]) => tube([[x + 0.58, 0.85], [x + 0.58 + dx! * 0.55, 0.87 + dy! * 0.9 + 0.05], [x + 0.58 + dx!, 0.85 + dy! - 0.04]], glow('#3dff9a', 2.4)))] },
    {
      name: 'City windows',
      parts: (x, w) => { const roll = dice(61); return [back(x, w, ['#17131f', 0.85, 0, 0, 1]), ...Array.from({ length: 24 }, (_, i): Part[] => { const [px, y] = [x + 0.17 + (i % 6) * 0.332, 0.3 + Math.floor(i / 6) * 0.33]; const lit = roll(3); return [[slab(0.24, 0.24, 0.05, px, y, -0.09, 0.012), ['#3a3247', 0.7, 0.2, 0, 0.6]], [plain(0.19, 0.19, 0.06, px, y, -0.08), lit ? glow(['#ffb35c', '#ff5fa0', '#4ac0ff', '#ffd9a0'][roll(4)]!, 0.25 + roll(5) / 10) : ['#0c0a14', 0.1, 0.5, 0, 0]], [plain(0.012, 0.19, 0.07, px, y, -0.08), ['#3a3247', 0.7, 0.2, 0, 0.3]]]; }).flat(), [slab(w, 0.06, 0.1, x + w / 2, 0.08, -0.06, 0.015), ['#3a3247', 0.7, 0.2, 0, 0.6]]]; },
    },
    {
      name: 'Speaker stack',
      parts: (x, w) => [back(x, w, BLACK), ...[0.26, 0.76, 1.26].flatMap((dx, i) => [0.36, 1.08].flatMap((y, j): Part[] => { const px = x + dx * (w / 1.52); const big = (i + j) % 2 === 0; return [[slab(w / 3 - 0.03, 0.7, 0.14, px, y, -0.07, 0.025), ['#1c1922', 0.7, 0.05, 0, 0.9]], [at(new TorusGeometry(big ? 0.24 : 0.16, 0.025, 8, 28), px, y, 0.0), GUNMETAL], [ball(big ? 0.22 : 0.145, px, y, -0.02, [1, 1, 0.25], 20), RUBBER], [ball(big ? 0.08 : 0.05, px, y, 0.03, [1, 1, 0.5], 14), CHROME], ...(big ? [] : [-1, 1].map((s): Part => [ball(0.045, px + s * 0.19, y + 0.24, 0.0, [1, 1, 0.4], 10), CHROME]))]; })), [plain(w, 0.03, 0.03, x + w / 2, 0.72, 0.01), PINK]],
    },
    {
      name: 'Bar',
      once: true,
      parts: (x, w) => { const roll = dice(19); return [back(x, w, ['#1f1526', 0.6, 0.1, 0, 0.4]), [plain(w - 0.1, 0.9, 0.02, x + w / 2, 0.98, -0.104), glow('#7a1f6a', 0.25)], ...[0.62, 0.95].flatMap((y): Part[] => [[slab(w - 0.06, 0.035, 0.18, x + w / 2, y, -0.02, 0.01), CHROME], ...Array.from({ length: 15 }, (_, i): Part[] => { if (!roll(6)) return []; const px = x + 0.13 + i * 0.124; const tall = 0.12 + roll(6) / 100; const stuff: Stuff = [['#2f8a4a', '#a0522a', '#3a6fc0', '#b03a5a', '#c0a040'][roll(5)]!, 0.08, 0.1, 0.12, 0]; return [[taper(V(px, y + 0.02, -0.01), V(px, y + 0.02 + tall, -0.01), 0.034, 0.032, 10), stuff], [taper(V(px, y + 0.02 + tall, -0.01), V(px, y + 0.09 + tall, -0.01), 0.014, 0.012, 8), stuff]]; }).flat()]), [slab(w, 0.42, 0.2, x + w / 2, 0.21, -0.02, 0.03), ['#5a1f3e', 0.4, 0, 0, 0.4]], [slab(w, 0.05, 0.28, x + w / 2, 0.44, 0.0, 0.02), BLACK], [plain(w, 0.022, 0.02, x + w / 2, 0.4, 0.09), CYAN], ...tube([[x + 0.4, 1.36], [x + 0.55, 1.24], [x + 0.7, 1.36], [x + 0.4, 1.36]], PINK)]; },
    },
    { name: 'Water tower roof', once: true, parts: (x, w) => [[slab(w, 0.5, 0.2, x + w / 2, 0.25, -0.18, 0.03), ['#4a3540', 0.88, 0, 0, 1.4]], [slab(w, 0.07, 0.3, x + w / 2, 0.52, -0.18, 0.02), ['#5d5060', 0.8, 0, 0, 1]], ...[0.42, 0.98].map((dx): Part => [taper(V(x + dx, 0.5, -0.2), V(x + dx + 0.06, 0.92, -0.22), 0.022, 0.022, 7), GUNMETAL]), [taper(V(x + 0.7, 0.9, -0.24), V(x + 0.7, 1.32, -0.24), 0.36, 0.34, 20), ['#6a4a38', 0.85, 0, 0, 1.5]], [taper(V(x + 0.7, 1.32, -0.24), V(x + 0.7, 1.5, -0.24), 0.38, 0.04, 20), ['#3f3640', 0.6, 0.4, 0, 1]], ...[1.0, 1.22].map((y): Part => [at(new TorusGeometry(0.36, 0.012, 6, 30).rotateX(1.57), x + 0.7, y, -0.24), GUNMETAL]), [slab(0.5, 0.4, 0.24, x + 1.58, 0.74, -0.2, 0.03), STEEL], ...[0, 1, 2, 3].map((i): Part => [plain(0.42, 0.03, 0.02, x + 1.58, 0.62 + i * 0.075, -0.07), RUBBER]), [taper(V(x + 1.25, 0.54, -0.2), V(x + 1.25, 1.44, -0.2), 0.014, 0.01, 6), STEEL], [ball(0.028, x + 1.25, 1.45, -0.2, [1, 1, 1], 8), glow('#ff2a22', 4)]] },
    { name: 'Laser lines', once: true, parts: (x, w) => [back(x, w, ['#140f22', 0.4, 0.3, 0, 0.2]), ...[0.12, 0.2, 0.3, 0.42].map((y, i): Part => [plain(w, 0.012 + i * 0.002, 0.02, x + w / 2, y, -0.09), glow('#b026d8', 1.6)]), ...[-3, -2, -1, 0, 1, 2, 3].map((i): Part => [taper(V(x + w / 2 + i * 0.33, 0.04, -0.09), V(x + w / 2 + i * 0.14, 0.44, -0.09), 0.008, 0.008, 5), glow('#b026d8', 1.6)]), ...tube([[x, 0.48], [x + 0.3, 0.7], [x + 0.5, 0.56], [x + 0.8, 0.86], [x + 1.12, 0.54], [x + 1.4, 0.74], [x + 1.66, 0.58], [x + w, 0.48]], CYAN, -0.09, 0.013), [ball(0.24, x + 1.18, 1.02, -0.11, [1, 1, 0.08], 28), glow('#ff8a3a', 1.1)], ...[0.86, 0.94, 1.02].map((y, i): Part => [plain(0.5, 0.034 - i * 0.008, 0.03, x + 1.18, y, -0.085), ['#140f22', 0.6, 0, 0, 0]])] },
  ],
  lights: [
    { name: 'Pink and blue', lamp: '#ff3f9a', power: 17, sky: '#8fb4ff', sun: 1.5, air: 0.3 },
    { name: 'Cyan', lamp: '#2fd4ff', power: 15, sky: '#d0a8ff', sun: 1.45, air: 0.3 },
    { name: 'Street lamps', lamp: '#ffb35c', power: 13, sky: '#c8c4ff', sun: 1.7, air: 0.36 },
    { name: 'Purple haze', lamp: '#a04aff', power: 20, sky: '#ff9fd0', sun: 1.35, air: 0.28 },
    { name: 'Sunset strip', lamp: '#ff7a4a', power: 14, sky: '#ffb0a0', sun: 1.8, air: 0.34 },
    { name: 'Closing time', lamp: '#f4f0e0', power: 12, sky: '#e8e6f0', sun: 1.9, air: 0.42 },
  ],
  lamp: (x, color) => [[slab(0.9, 0.05, 0.04, x, 1.38, -0.02, 0.012), BLACK], [taper(V(x - 0.4, 1.34, 0.03), V(x + 0.4, 1.34, 0.03), 0.02, 0.02, 9), glow(color, 5)], ...[-0.42, 0.42].map((dx): Part => [slab(0.04, 0.07, 0.07, x + dx, 1.35, 0.02, 0.01), CHROME])],
  props: {
    crate: () => [
      [slab(0.84, 0.64, 0.8, 0, 0.33, 0, 0.03), ['#1d1a24', 0.75, 0.05, 0, 0.9]], ...frame(0.88, 0.68, 0.84, 0.045, GUNMETAL),
      ...[-1, 1].flatMap((s): Part[] => [[at(new TorusGeometry(0.21, 0.024, 8, 28), 0.08, 0.31, 0.405 * s), CHROME], [ball(0.2, 0.08, 0.31, 0.39 * s, [1, 1, 0.22], 20), RUBBER], [ball(0.07, 0.08, 0.31, 0.43 * s, [1, 1, 0.5], 12), CHROME], [ball(0.07, -0.28, 0.5, 0.4 * s, [1, 1, 0.35], 12), GUNMETAL]]),
      [plain(0.5, 0.02, 0.03, 0, 0.675, 0.3), PINK], [plain(0.5, 0.02, 0.03, 0, 0.675, -0.3), PINK],
    ],
    tall: () => [
      [slab(0.72, 1.3, 0.62, 0, 0.67, -0.06, 0.03), ['#2a1c4a', 0.45, 0.1, 0, 0.3]], [slab(0.78, 0.2, 0.74, 0, 1.24, 0, 0.03), BLACK], [plain(0.66, 0.13, 0.76, 0, 1.24, 0), glow('#ff2f92', 1.3)],
      [slab(0.62, 0.44, 0.06, 0, 0.92, 0.25, 0.02), BLACK], [plain(0.5, 0.34, 0.07, 0, 0.92, 0.255), glow('#1a6f9a', 0.8)], ...[[-0.15, 0.98], [0, 1.02], [0.15, 0.98], [-0.08, 0.9], [0.08, 0.9]].map(([x, y]): Part => [plain(0.05, 0.035, 0.08, x!, y!, 0.258), glow('#7dff6a', 2.2)]), [plain(0.06, 0.03, 0.08, 0.02, 0.79, 0.258), glow('#ffd23a', 2.4)],
      [slab(0.7, 0.07, 0.3, 0, 0.63, 0.32, 0.02), BLACK], [taper(V(-0.18, 0.66, 0.34), V(-0.18, 0.75, 0.34), 0.012, 0.012, 7), CHROME], [ball(0.03, -0.18, 0.76, 0.34, [1, 1, 1], 10), ['#d02030', 0.25, 0, 0, 0]], ...[0.05, 0.14, 0.23].map((x, i): Part => [ball(0.026, x, 0.67, 0.36, [1, 0.5, 1], 10), [PINK, CYAN, glow('#ffd23a', 2.4)][i]!]),
      ...[-1, 1].map((s): Part => [plain(0.02, 1.0, 0.03, 0.365 * s, 0.66, 0.2), CYAN]), [slab(0.24, 0.16, 0.03, 0, 0.32, 0.255, 0.01), GUNMETAL],
    ],
    barrel: () => [[taper(V(0, 0.06, 0), V(0, 0.68, 0), 0.26, 0.26, 28), ['#ffffff', 0.22, 0.85, 0, 0.3]], ...[0.04, 0.22, 0.52, 0.7].map((y): Part => [at(new TorusGeometry(0.265, 0.025, 9, 32).rotateX(1.57), 0, y, 0), CHROME]), [taper(V(0, 0.68, 0), V(0, 0.7, 0), 0.24, 0.24, 24), STEEL], [taper(V(0, 0.7, 0), V(0, 0.78, 0), 0.05, 0.05, 12), CHROME], [plain(0.012, 0.1, 0.16, 0.262, 0.37, 0), glow('#ffb02e', 1.4)]],
    door: () => [...[-0.5, 0.5].flatMap((z): Part[] => [[slab(0.15, 1.12, 0.97, 0, 0.56, z, 0.02), ['#5a1636', 0.45, 0.1, 0, 0.7]], ...[0, 1, 2].flatMap((i) => [0, 1].map((j): Part => [slab(0.18, 0.28, 0.36, 0, 0.23 + i * 0.33, z - 0.21 + j * 0.42, 0.06), ['#6e1c42', 0.4, 0.1, 0, 0.5]])), [slab(0.22, 0.4, 0.04, 0, 0.56, z * 0.12, 0.01), CHROME]]), [plain(0.19, 0.03, 1.8, 0, 1.08, 0), PINK], [plain(0.19, 0.03, 1.8, 0, 0.05, 0), CYAN]],
  },
};

function lines(pen: Pen, color: string) {
  pen.strokeStyle = color; pen.lineWidth = 3;
  for (const i of [0, 64, 128, 192, 256]) { pen.beginPath(); pen.moveTo(i, 0); pen.lineTo(i, SIZE); pen.moveTo(0, i); pen.lineTo(SIZE, i); pen.stroke(); }
}
