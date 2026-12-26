/** Frozen mine: a burrowing beast, a frozen miner and a yeti. */
import { dice } from '../engine/random';
import { lump, paint, range, slab } from './clay';
import type { Foe } from './foes';
import { ball, type Part, posed } from './real';

/** Where something is digging: the floor pushed up, and broken slabs of it leaning outwards. */
export function mound(): Part[] {
  const roll = dice(5);
  const heap = lump([0.36, 0.2, 0.34], range(14).map((i) => [Math.cos(i * 2.4) * 0.2, 0.12 + 0.04 * Math.sin(i), Math.sin(i * 2.4) * 0.2, 0.07, 0.03 * (i % 3 ? 1 : -1)]), { around: 30, up: 16 });
  return [
    [paint(heap, '#4a3b31', ['#7d6b5c', (p) => (p.y - 0.1) * 6]), ['#fff', 0.95, 0, 0, 2.4]],
    ...range(11).map((i): Part => {
      const a = (i / 11) * Math.PI * 2 + roll(30) / 100;
      const r = 0.3 + roll(8) / 100;
      const g = slab(0.16 + roll(9) / 100, 0.05, 0.13 + roll(12) / 100, 0, 0, 0, 0.012);
      g.applyMatrix4(posed(0, 0, 0, 0.45 + roll(50) / 100)).rotateY(-a).translate(Math.cos(a) * r, 0.055 + roll(4) / 100, Math.sin(a) * r);
      return [g, [['#8fa3b0', '#a9bcc8', '#74838d'][i % 3]!, 0.55, 0, 0, 1.2]];
    }),
    ...range(12).map((i): Part => [ball(0.02 + roll(22) / 1000, Math.cos(i * 2.1) * (0.15 + roll(32) / 100), 0.02 + (i % 4 === 0 ? 0.15 : 0), Math.sin(i * 2.1) * (0.15 + roll(32) / 100), [1, 0.8, 1.1], 7), ['#6a5a4d', 0.9, 0, 0, 1.6]]),
  ];
}

export const mine: Record<string, Foe> = {};
