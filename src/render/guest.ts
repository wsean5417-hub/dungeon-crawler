/** Small, warm and lit from inside, in a scarf that is too big for him, with pages of other people's writing drifting round. */
import { both, loft, paint, sheet, tube } from './clay';
import { ball, glow, type Part, type Stuff, V } from './real';

const DARK: Stuff = ['#1a1210', 0.25, 0, 0, 0];
const WOOL: Stuff = ['#2f6f73', 0.95, 0, 0, 1.6];

export function claude(): Part[] {
  const parts: Part[] = [
    // Round on top and drawn out below, like a flame.
    [paint(loft([[-0.07, 0.24, 0, 0.012], [0.015, 0.36, 0, 0.055], [-0.01, 0.52, 0, 0.14], [0, 0.72, 0, 0.255], [0, 0.95, 0, 0.32], [0, 1.15, 0, 0.27], [0, 1.27, 0, 0.13], [0, 1.31, 0, 0.03]], { sides: 30, fine: 5 }), '#b4532f', ['#e9a06a', (p) => Math.max(0, 0.75 - p.y) * 1.5], ['#cf7148', (p) => Math.max(0, p.y - 0.95) * 1.6]), ['#fff', 0.72, 0, 0.2, 1.1]],
    // Three tufts, no two alike.
    ...([[0, 0.2, 0.05], [0.09, 0.14, 0.12], [-0.1, 0.12, -0.02]] as const).map(([z, h, back]): Part => [loft([[0, 1.24, z, 0.05], [-back * 0.5, 1.28 + h * 0.5, z * 1.35, 0.034], [-back, 1.3 + h, z * 1.8, 0.008]], { sides: 9, fine: 4 }), ['#e08a52', 0.6, 0, 0.45, 0.6]]),
    [tube([V(0.301, 0.975, -0.075), V(0.316, 0.915, -0.045), V(0.32, 0.89, 0), V(0.316, 0.915, 0.045), V(0.301, 0.975, 0.075)], 0.011, 0.011, 7), DARK],
    // The scarf, and its long end behind.
    [tube(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return V(Math.cos(a) * 0.255, 0.7 + 0.022 * Math.sin(a * 2 + 1) + Math.cos(a) * -0.02, Math.sin(a) * 0.255); }), 0.055, 0.055, 9), WOOL],
    [sheet((u, v) => V(-0.25 - u * 0.36, 0.71 - u * 0.24 + 0.045 * Math.sin(u * 8), 0.08 + (v - 0.5) * 0.12 + 0.05 * Math.sin(u * 5)), 16, 4, 0.022), WOOL],
  ];
  parts.push(...both((s): Part[] => [
    [ball(0.045, 0.281, 1.06, 0.115 * s, [0.5, 1.35, 0.9], 16), DARK],
    [ball(0.013, 0.303, 1.09, 0.103 * s), glow('#fff2dc', 1)],
    // Mittens with nothing between them and him.
    [ball(0.07, 0.2, 0.68, 0.39 * s, [1, 0.9, 0.85], 16), ['#b4532f', 0.72, 0, 0.12, 1]],
  ]));
  // In one hand, all he ever carries: the little bar that waits for you to type.
  parts.push([loft([[0.22, 0.72, 0.39, 0.016], [0.22, 1.0, 0.39, 0.016]], { sides: 8, ends: 'flat' }), glow('#ffd9a0', 2)]);
  // The pages.
  for (let i = 0; i < 6; i++) {
    const a = 0.75 + i * 0.96;
    const [cx, cy, cz] = [Math.cos(a) * 0.52, 0.72 + 0.19 * Math.sin(i * 2.3) + (i % 2) * 0.22, Math.sin(a) * 0.52];
    const lean = 0.5 * Math.sin(i * 4.1);
    const page = sheet((u, v) => { const [w, h] = [(u - 0.5) * 0.17, (v - 0.5) * 0.22]; const bow = 0.03 * Math.sin(u * 3.1); return V(cx - Math.sin(a) * w + Math.cos(a) * (bow + h * lean), cy + h, cz + Math.cos(a) * w + Math.sin(a) * (bow + h * lean)); }, 10, 18, 0.005);
    const written = (p: { x: number; y: number; z: number }) => { const h = (p.y - cy) / 0.22; const w = (-(p.x - cx) * Math.sin(a) + (p.z - cz) * Math.cos(a)) / 0.17; return Math.abs(w) < 0.36 && Math.abs(h) < 0.4 && Math.sin(h * 44) > 0.35 ? 0.75 : 0; };
    parts.push([paint(page, '#d8ccb0', ['#4a4038', written]), ['#fff', 0.9, 0, 0.1, 0.4]]);
  }
  return parts;
}
