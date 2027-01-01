/** The space station: worn metal and lamps. */
import { TorusGeometry } from 'three';
import { dice } from '../../engine/random';
import { floors, ground } from '../floors/station';
import { at, ball, glow, GUNMETAL, type Part, plain, slab, STEEL, taper, V } from '../real';
import type { Theme } from '../theme';

export const station: Theme = {
  name: 'Space Station',
  outside: 'stars',
  lip: ['#343b3e', 0.5, 0.7, 0, 0.7],
  posts: ['#4c565b', 0.45, 0.75, 0, 0.7],
  floors,
  ground,
  walls: [
    // Hull panels: bolted plates of different sizes.
    {
      name: 'Hull panels',
      parts: (x, w) => [
        [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.25), ['#23282b', 0.7, 0.5, 0, 0.5]],
        ...([[0.03, 0.47, 0.06, 0.62], [0.5, 0.97, 0.06, 0.62], [0.03, 0.62, 0.68, 1.42], [0.65, 0.97, 0.68, 1.42]] as const).flatMap(([a, b, y0, y1]): Part[] => [
          [slab((b - a) * w, y1 - y0, 0.07, x + ((a + b) / 2) * w, (y0 + y1) / 2, -0.09, 0.025), ['#59646a', 0.5, 0.65, 0, 0.7]],
          ...[a * w + 0.05, b * w - 0.05].flatMap((bx) => [y0 + 0.05, y1 - 0.05].map((y): Part => [ball(0.014, x + bx, y, -0.055, [1, 1, 0.6], 8), STEEL])),
        ]),
      ],
    },
    // Pipes and cables over a dark wall.
    {
      name: 'Pipes',
      parts: (x, w) => [
        [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.25), ['#2c3234', 0.75, 0.45, 0, 0.9]],
        ...([[0.22, 0.09, '#4d5a4c'], [0.45, 0.055, '#7a4a2c'], [0.6, 0.035, '#33383b'], [1.34, 0.07, '#5a5148']] as const).map(([y, r, c]): Part => [taper(V(x, y, -0.02), V(x + w, y, -0.02), r, r, 16), [c, 0.42, 0.7, 0, 0.7]]),
        ...[0.3, 1.45].flatMap((dx): Part[] => [
          [taper(V(x + dx, 0.22, -0.02), V(x + dx + 0.08, 0.22, -0.02), 0.115, 0.115, 16), GUNMETAL],
          [taper(V(x + dx, 0.05, 0.0), V(x + dx, 1.45, 0.0), 0.04, 0.04, 12), ['#6a3f26', 0.45, 0.7, 0, 0.8]],
        ]),
        [at(new TorusGeometry(0.1, 0.018, 8, 24), x + 1.02, 0.45, 0.07), ['#a8281e', 0.45, 0.4, 0, 0.4]],
        [taper(V(x + 1.02, 0.45, -0.02), V(x + 1.02, 0.45, 0.08), 0.02, 0.02), STEEL],
      ],
    },
    // Ribs: heavy frames with ribbed panels between them.
    {
      name: 'Ribs',
      parts: (x, w) => [
        [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.25), ['#1f2426', 0.7, 0.5, 0, 0.6]],
        ...[0.09, w - 0.09].map((dx): Part => [slab(0.18, 1.5, 0.22, x + dx, 0.75, -0.03, 0.04), ['#4c565b', 0.45, 0.75, 0, 0.7]]),
        ...Array.from({ length: 9 }, (_, i): Part => [taper(V(x + 0.24, 0.12 + i * 0.09, -0.08), V(x + w - 0.24, 0.12 + i * 0.09, -0.08), 0.034, 0.034, 10), ['#3a4245', 0.5, 0.7, 0, 0.5]]),
        [slab(w - 0.36, 0.34, 0.05, x + w / 2, 1.2, -0.08, 0.02), ['#4c565b', 0.5, 0.65, 0, 0.7]],
      ],
    },
    // Windows out to space.
    {
      name: 'Windows',
      once: true,
      beside: 0,
      parts: (x, w) => {
        const roll = dice(97);
        return [
          [plain(w, 0.46, 0.3, x + w / 2, 0.23, -0.25), ['#30373b', 0.6, 0.6, 0, 0.7]],
          [slab(w, 0.1, 0.24, x + w / 2, 0.48, -0.08, 0.03), ['#596369', 0.45, 0.7, 0, 0.6]],
          [plain(w, 0.18, 0.3, x + w / 2, 1.41, -0.25), ['#30373b', 0.6, 0.6, 0, 0.7]],
          [slab(w, 0.08, 0.2, x + w / 2, 1.32, -0.1, 0.03), ['#596369', 0.45, 0.7, 0, 0.6]],
          ...[0.05, w / 2, w - 0.05].map((dx): Part => [slab(0.1, 0.86, 0.2, x + dx, 0.9, -0.1, 0.03), ['#596369', 0.45, 0.7, 0, 0.6]]),
          [plain(w, 0.9, 0.02, x + w / 2, 0.9, -0.36), ['#04060c', 0.05, 0.6, 0, 0]],
          [ball(0.34, x + 1.45, 0.72, -0.4, [1, 1, 0.2], 32), glow('#3a6f9e', 0.35)],
          ...Array.from({ length: 34 }, (): Part => [plain(0.012, 0.012, 0.01, x + 0.05 + roll(190) / 100, 0.55 + roll(74) / 100, -0.34), glow('#dfe9ff', 1 + roll(4))]),
        ];
      },
    },
    // Clean lab: white panels with thin gaps and a blue line.
    {
      name: 'Clean lab',
      beside: 2,
      parts: (x, w) => [
        [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.25), ['#101416', 0.6, 0.4, 0, 0.2]],
        ...[0, 1].flatMap((i): Part[] => [
          [slab(w / 2 - 0.03, 0.42, 0.07, x + (i + 0.5) * (w / 2), 0.25, -0.09, 0.03), ['#8f9492', 0.42, 0.15, 0, 0.35]],
          [slab(w / 2 - 0.03, 0.88, 0.07, x + (i + 0.5) * (w / 2), 1.0, -0.09, 0.03), ['#9aa09d', 0.42, 0.15, 0, 0.35]],
        ]),
        [plain(w, 0.025, 0.03, x + w / 2, 0.51, -0.08), glow('#58c8ff', 3)],
        [slab(0.3, 0.2, 0.03, x + 0.5, 0.82, -0.045, 0.02), ['#0b1114', 0.15, 0.3, 0, 0]],
        ...[0.86, 0.82, 0.78].map((y, i): Part => [plain(0.2 - i * 0.05, 0.012, 0.01, x + 0.47 - i * 0.025, y, -0.028), glow('#58ffb0', 2.5)]),
      ],
    },
    // Rusted plates, patched and uneven.
    {
      name: 'Rusted plates',
      beside: 1,
      parts: (x, w) => {
        const roll = dice(31);
        return [
          [plain(w, 1.5, 0.3, x + w / 2, 0.75, -0.25), ['#2a1d16', 0.9, 0.3, 0, 1.4]],
          ...Array.from({ length: 8 }, (_, i): Part => {
            const [c, r] = [i % 4, Math.floor(i / 4)];
            return [slab(w / 4 + 0.02, 0.7 + roll(8) / 100, 0.05, x + (c + 0.5) * (w / 4), 0.38 + r * 0.74, -0.09 + roll(4) / 100, 0.012), [['#5e3a27', '#553625', '#523a2d', '#644029'][roll(4)]!, 0.88, 0.35, 0, 1.6]];
          }),
          [slab(w, 0.08, 0.08, x + w / 2, 0.75, -0.04, 0.015), ['#3a2a20', 0.8, 0.5, 0, 1.2]],
          ...Array.from({ length: 8 }, (_, i): Part => [ball(0.02, x + 0.12 + i * 0.25, 0.75, 0.005, [1, 1, 0.7], 8), ['#6a5340', 0.6, 0.6, 0, 0.5]]),
        ];
      },
    },
  ],
  lights: [
    { name: 'Furnace', lamp: '#ff7a3d', power: 13, sky: '#a9c8ff', sun: 1.66, air: 0.32 },
    { name: 'Warm strips', lamp: '#ffd9a0', power: 13, sky: '#ffe6c4', sun: 1.87, air: 0.36 },
    { name: 'Cold strips', lamp: '#cfe6ff', power: 13, sky: '#dcebff', sun: 1.87, air: 0.4 },
    { name: 'Red alert', lamp: '#ff2a22', power: 18, sky: '#a9b6d4', sun: 1.45, air: 0.3 },
    { name: 'Toxic', lamp: '#8dff5a', power: 11, sky: '#c4e8c0', sun: 1.37, air: 0.29 },
    { name: 'Violet', lamp: '#a45cff', power: 18, sky: '#b4d8ff', sun: 1.65, air: 0.35 },
  ],
};
