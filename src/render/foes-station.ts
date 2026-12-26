/** Space station: the spitter, a cousin of the crawlers that has grown sacs of acid. */
import { SphereGeometry } from 'three';
import { both, loft, loose, lump, near, paint, range, type Ring, sheet, tube } from './clay';
import type { Foe } from './foes';
import { ball, BONE, flesh, glow, type Part, type Stuff, V } from './real';

const DRIP: Stuff = ['#9dff2e', 0.08, 0, 0.75, 0];
/** A tight wet bag, dark where it grows out of the hide, with veins, and bright where the skin is thin. */
const sac = (x: number, y: number, z: number, r: number, sy = 1, lean = 0): Part => {
  const g = lump([r, r * sy, r], [[r * 0.8, r * 0.3, r * 0.4, r * 0.5, r * 0.12], [-r * 0.5, r * 0.6, -r * 0.4, r * 0.5, r * 0.16]], { around: 18, up: 13 });
  const vein = (p: { x: number; y: number; z: number }) => Math.abs(Math.sin((p.x + p.z * 0.6) / r * 3.2 + Math.sin(p.y / r * 4) * 0.9));
  paint(g, '#6f9c1c', ['#d6ff5a', near(r * 0.3, r * sy, r * 0.2, r * 0.95)], ['#18210a', (p) => 0.95 - (p.y / (r * sy) + 0.6) * 1.1], ['#3a3413', (p) => 0.7 - vein(p) * 1.8]);
  return [g.rotateZ(lean).translate(x, y, z), ['#fff', 0.1, 0, 0.16, 0.9]];
};

function spitter(skin: string, belly: string, shell: string, eyes: string, hooded: boolean): Part[] {
  const hide: Stuff = [skin, 0.42, 0, 0, 2.3];
  const soft: Stuff = [belly, 0.4, 0, 0, 2];
  const plate: Stuff = [shell, 0.36, 0.15, 0, 1.4];
  const neck: Ring[] = [[0.06, 0.4, 0, 0.17, 0.16], [0.2, 0.5, 0, 0.135, 0.13], [0.27, 0.64, 0, 0.1, 0.105], [0.32, 0.78, 0, 0.08, 0.085], [0.4, 0.88, 0, 0.075, 0.07]];
  const parts: Part[] = [
    // One body from tail to shoulders, sagging in the middle.
    [loft([[-0.66, 0.3, 0, 0.012], [-0.54, 0.33, 0, 0.05], [-0.4, 0.38, 0, 0.13, 0.12], [-0.2, 0.42, 0, 0.21, 0.17], [0.02, 0.41, 0, 0.18, 0.17], [0.16, 0.42, 0, 0.14, 0.14]], { sides: 22, fine: 4, shape: (a, t) => 1 + 0.05 * Math.sin(t * 44) * Math.max(0, -Math.sin(a) + 0.4) + 0.03 * Math.sin(a * 5 + t * 9) }), hide],
    [flesh(0.17, -0.14, 0.31, 0, [1.7, 0.62, 0.95], 0, 18), soft],
    [loft(neck, { sides: 16, fine: 4, shape: (a, t) => 1 + 0.045 * Math.sin(t * 55) + 0.03 * Math.sin(a * 4) }), hide],
    // The throat, full and lit from inside.
    sac(0.325, 0.62, 0, 0.12, 1.5, -0.12),
    // Skull, long and flat, with a spout of a mouth.
    [paint(lump([0.15, 0.085, 0.105], [[0.09, 0.05, 0.05, 0.05, 0.022], [0.09, 0.05, -0.05, 0.05, 0.022], [0.13, 0.03, 0, 0.04, -0.012], [-0.1, 0.05, 0, 0.08, 0.03]], { around: 24, up: 15 }), skin, [shell, (p) => (p.y - 0.03) * 14]).translate(0.46, 0.93, 0), hide],
    [loft([[0.5, 0.9, 0, 0.075, 0.055], [0.6, 0.9, 0, 0.052, 0.044], [0.66, 0.895, 0, 0.046, 0.042], [0.685, 0.893, 0, 0.056, 0.05]], { sides: 18, hollow: 0.016, shape: (a, t) => 1 + 0.06 * t * Math.sin(a * 6) }), soft],
    [ball(0.036, 0.655, 0.893, 0, [0.5, 1, 1], 14), DRIP],
    // Lower jaw.
    [loft([[0.42, 0.86, 0, 0.055, 0.03], [0.55, 0.835, 0, 0.045, 0.022], [0.66, 0.83, 0, 0.02, 0.012]], { sides: 12 }), hide],
    [tube([V(0.67, 0.86, 0.01), V(0.685, 0.8, 0.012), V(0.68, 0.745, 0.01)], 0.011, 0.004, 7), DRIP],
    [ball(0.012, 0.682, 0.71, 0.01, [1, 1.4, 1], 8), DRIP],
    // Bags along the back.
    sac(-0.2, 0.6, 0.095, 0.165, 1.1), sac(-0.14, 0.59, -0.11, 0.15, 1.05), sac(-0.4, 0.52, -0.01, 0.13), sac(0.02, 0.55, 0.03, 0.115, 1.1),
    // Hide that never quite closed over them.
    ...([[-0.33, 0.2, 0.05, 0.78, -0.24], [-0.09, 0.2, 0.02, 0.78, 0.03], [-0.5, 0.1, -0.3, 0.66, 0.03], [-0.05, -0.2, -0.2, 0.76, -0.03]] as const).map(([x, z, x2, y2, z2]): Part => [tube([V(x, 0.4, z), V(x * 0.8 + x2 * 0.2, 0.56, z * 1.32), V((x + x2) / 2, y2 - 0.02, (z + z2) / 2 + z * 0.35), V(x2 - 0.1, y2 - 0.03, z2)], 0.05, 0.01, 8), hide]),
    ...range(4).map((i): Part => [new SphereGeometry(0.115 - i * 0.012, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2.4).scale(0.75, 0.7, 1).rotateZ(1.0 + i * 0.1).translate(0.225 - i * 0.012 + (i > 2 ? 0.02 : 0), 0.55 + i * 0.1, 0), plate]),
  ];
  parts.push(...both((s) => {
    const own: Part[] = [
      [ball(0.027, 0.52, 0.972, 0.068 * s, [1, 1, 1], 12), glow(eyes, 4)],
      [ball(0.016, 0.475, 0.985, 0.09 * s, [1, 1, 1], 10), glow(eyes, 4)],
      [loft([[0.46, 1.0, 0.05 * s, 0.02, 0.014], [0.53, 1.005, 0.068 * s, 0.028, 0.014], [0.575, 0.975, 0.066 * s, 0.01, 0.008]], { sides: 8 }), plate],
      // Feelers that knead the mouth.
      [tube([V(0.54, 0.87, 0.07 * s), V(0.64, 0.83, 0.12 * s), V(0.73, 0.83, 0.09 * s), V(0.76, 0.87, 0.045 * s)], 0.022, 0.003, 8), BONE],
    ];
    for (const [i, [x, reach]] of ([[-0.36, -0.2], [-0.06, 0.04], [0.14, 0.2]] as const).entries()) {
      const thick = i === 1 ? 0.9 : 1.05;
      const hip = V(x, 0.4, 0.13 * s);
      const knee = V(x + reach * 0.55, 0.53 - i * 0.02, 0.36 * s);
      const heel = V(x + reach * 0.9, 0.2, 0.42 * s);
      const foot = V(x + reach * 1.25, 0.025, 0.47 * s);
      own.push(
        [loft([[hip.x, hip.y, hip.z, 0.1 * thick], [(hip.x + knee.x) / 2, (hip.y + knee.y) / 2 + 0.02, (hip.z + knee.z) / 2, 0.082 * thick], [knee.x, knee.y, knee.z, 0.044 * thick], [(knee.x + heel.x) / 2, (knee.y + heel.y) / 2, (knee.z + heel.z) / 2 + 0.02 * s, 0.05 * thick], [heel.x, heel.y, heel.z, 0.024], [foot.x, foot.y + 0.02, foot.z, 0.03]], { sides: 9, fine: 2 }), loose(hide)],
        [loft([[knee.x, knee.y - 0.05, knee.z + 0.012 * s, 0.02], [knee.x, knee.y + 0.02, knee.z + 0.012 * s, 0.042], [knee.x - 0.02, knee.y + 0.1, knee.z + 0.03 * s, 0.003]], { sides: 7, fine: 2 }), loose(plate)],
        ...[-0.5, 0.15, 0.8].map((a): Part => [tube([foot, V(foot.x + Math.cos(a) * 0.05, 0.035, foot.z + Math.sin(a) * 0.05 * s), V(foot.x + Math.cos(a) * 0.1, 0.004, foot.z + Math.sin(a) * 0.1 * s)], 0.022, 0.003, 6, 2), loose(BONE)]),
      );
    }
    if (hooded) {
      // A frill, held open by thin bones.
      own.push([paint(sheet((u, v) => {
        const a = -0.9 + 2.3 * (s > 0 ? u : 1 - u);
        const r = 0.05 + v * (0.27 - 0.045 * Math.abs(Math.sin(a * 5.2)));
        return V(0.36 - v * 0.12, 0.86 + Math.sin(a) * r, s * (0.05 + Math.cos(a) * r));
      }, 18, 5, 0.012), '#7a3a5a', ['#c8f04a', (p) => (Math.hypot(p.y - 0.86, p.z) - 0.2) * 9], ['#2a1626', (p) => 0.7 - Math.hypot(p.y - 0.86, p.z) * 5]), [skin, 0.45, 0, 0, 1.6]]);
      for (const a of [-0.85, -0.25, 0.35, 0.95, 1.38]) own.push([tube([V(0.37, 0.86 + Math.sin(a) * 0.05, s * (0.05 + Math.cos(a) * 0.05)), V(0.29, 0.86 + Math.sin(a) * 0.2, s * (0.05 + Math.cos(a) * 0.2)), V(0.23, 0.86 + Math.sin(a) * 0.35, s * (0.05 + Math.cos(a) * 0.35))], 0.014, 0.003, 6, 2), BONE]);
    } else {
      own.push([loft([[0.38, 0.97, 0.05 * s, 0.035], [0.27, 1.04, 0.11 * s, 0.026], [0.14, 1.03, 0.15 * s, 0.003]], { sides: 9 }), BONE], [tube([V(-0.48, 0.36, 0.05 * s), V(-0.58, 0.44, 0.12 * s), V(-0.68, 0.45, 0.13 * s)], 0.022, 0.002, 7), BONE]);
    }
    return own;
  }));
  return parts;
}

export const station: Record<string, Foe> = {
  spitter: { build: 'bug', looks: [() => spitter('#5b4a5c', '#8c7a72', '#2a1e2c', '#ffd23a', false), () => spitter('#6a4238', '#a08464', '#33191a', '#ff5a3a', true)] },
};
