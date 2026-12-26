/** The five bosses. Drawn a third larger than a person, or shaped to their own size. */
import { both, loft, loose, lump, near, paint, range, type Ring, sheet, slab, step, tube } from './clay';
import type { Foe } from './foes';
import { figure, fist, girdle, head, mop, neck, skirts, sleeve } from './folk';
import { ball, glow, GUNMETAL, LEATHER, type Part, plain, STEEL, type Stuff, taper, V } from './real';

const GOLD: Stuff = ['#c08a35', 0.3, 0.95, 0, 0.35];

/** A giant bee that was never from here: swollen with brood, too many eyes, and a crown. */
function queen(): Part[] {
  const fur: Stuff = ['#fff', 0.85, 0, 0, 2.6];
  const shell: Stuff = ['#1d1512', 0.24, 0.25, 0, 1.2];
  const amber: Stuff = ['#fff', 0.22, 0.1, 0, 1.3];
  const horn: Stuff = ['#b98a3a', 0.35, 0.1, 0, 1];
  // The swollen back, lying on the floor behind her: rings of shell with brood glowing in the seams.
  const line: Ring[] = [[-0.16, 0.92, 0, 0.12], [-0.3, 0.84, 0, 0.27, 0.27], [-0.5, 0.63, 0, 0.41, 0.4], [-0.68, 0.45, 0, 0.42, 0.42], [-0.84, 0.32, 0, 0.33, 0.31], [-0.98, 0.27, 0, 0.17, 0.17], [-1.08, 0.3, 0, 0.05]];
  const back = loft(line, { sides: 34, fine: 8, shape: (a, t) => 1 + 0.05 * Math.abs(Math.sin(t * Math.PI * 7)) + 0.012 * Math.sin(a * 9 + t * 30) });
  const bands = (p: { x: number; y: number }) => {
    const t = (-(p.x + 0.16) + (0.92 - p.y) * 0.55) / 1.22;
    return Math.sin(t * Math.PI * 7) ** 2;
  };
  paint(back, '#d98a14', ['#1a100a', (p) => step(0.5, 0.72, bands(p))], ['#ffcf4a', (p) => 0.7 * step(0.2, 0.02, bands(p))], ['#5a2a10', (p) => 0.6 - p.y * 1.6]);
  // Thorax, reared up, with a mane.
  const chest = loft([[-0.2, 0.86, 0, 0.13, 0.13], [-0.08, 0.92, 0, 0.23, 0.22], [0.08, 1.04, 0, 0.25, 0.24], [0.2, 1.16, 0, 0.18, 0.18], [0.27, 1.24, 0, 0.09, 0.09]], { sides: 30, fine: 5, shape: (a, t) => 1 + 0.045 * Math.sin(a * 17 + Math.sin(t * 40) * 2) + 0.03 * Math.sin(a * 11 - t * 50) });
  paint(chest, '#8f5c1c', ['#e0a94a', (p) => (p.y - 1.0) * 3], ['#2a170c', (p) => 0.9 - (p.y - 0.75) * 5]);
  // A heart-shaped head, held high.
  const skull = lump([0.15, 0.17, 0.15], [[0.1, 0.09, 0, 0.05, -0.02], [0.13, -0.05, 0, 0.06, 0.03], [0, 0.14, 0.09, 0.07, 0.03], [0, 0.14, -0.09, 0.07, 0.03], [0.13, 0.03, 0, 0.04, 0.012]], { around: 34, up: 24, before: (p) => { if (p.y < 0) p.z *= 1 + p.y * 0.5; } });
  paint(skull, '#3a2414', ['#c98a2c', near(0.15, 0.0, 0, 0.12)], ['#120b08', (p) => (p.y - 0.06) * 9]);
  const parts: Part[] = [
    [back, amber],
    // Brood cells between the plates.
    ...[[-0.44, 1.07], [-0.6, 0.93], [-0.755, 0.74], [-0.87, 0.6]].flatMap(([x, y], i) => range(5).map((k): Part => {
      const a = (k - 2) * 0.42;
      const r = [0.42, 0.44, 0.4, 0.31][i]!;
      return [ball(0.034 - i * 0.003, x! + (1 - Math.cos(a)) * 0.1, y! - (1 - Math.cos(a)) * r, Math.sin(a) * r, [1, 0.8, 1], 9), glow('#ffb52e', 1.4)];
    })),
    [tube([V(-1.05, 0.29, 0), V(-1.16, 0.34, 0), V(-1.26, 0.45, 0)], 0.045, 0.002, 9), ['#2a1a12', 0.2, 0.5, 0, 0.5]],
    [chest, fur],
    [loft([[0.16, 1.2, 0, 0.09], [0.26, 1.3, 0, 0.075]], { sides: 14 }), shell],
    [skull.rotateZ(-0.18).translate(0.33, 1.42, 0), ['#fff', 0.3, 0.15, 0, 1.2]],
    // Mouth: a plate with a tongue under it.
    [loft([[0.46, 1.36, 0, 0.05, 0.02], [0.485, 1.29, 0, 0.055, 0.018], [0.47, 1.24, 0, 0.03, 0.012]], { sides: 12 }), horn],
    [tube([V(0.45, 1.26, 0), V(0.49, 1.17, 0), V(0.47, 1.06, 0), V(0.51, 0.99, 0)], 0.02, 0.006, 8), ['#7a2a1e', 0.2, 0, 0, 0.6]],
    [ball(0.022, 0.455, 1.5, 0, [1, 1, 1], 10), glow('#ff5a1e', 4)],
  ];
  // Crown: a fan of horns, tallest in the middle.
  for (const [k, z] of [-2, -1, 0, 1, 2].entries()) {
    const tall = 0.34 - Math.abs(z) * 0.055;
    parts.push([loft([[0.27, 1.53 - Math.abs(z) * 0.018, z * 0.05, 0.028], [0.21, 1.62, z * 0.085, 0.024], [0.2 - (k % 2) * 0.01, 1.55 + tall * 0.75, z * 0.125, 0.015], [0.26, 1.55 + tall, z * 0.145, 0.002]], { sides: 9 }), horn]);
  }
  parts.push(...both((s) => {
    const own: Part[] = [
      // Eyes of many cells, and two small ones above.
      [paint(lump([0.055, 0.105, 0.045], [], { around: 18, up: 14 }), '#2a0d08', ['#c8401a', near(0.03, 0.05, 0.02 * s, 0.075)]).rotateZ(-0.35).rotateY(-0.55 * s).translate(0.385, 1.44, 0.115 * s), ['#fff', 0.05, 0.35, 0.25, 0]],
      [ball(0.017, 0.435, 1.535, 0.05 * s, [1, 1, 1], 10), glow('#ff5a1e', 4)],
      [tube([V(0.42, 1.52, 0.06 * s), V(0.53, 1.65, 0.13 * s), V(0.68, 1.66, 0.19 * s), V(0.77, 1.56, 0.21 * s)], 0.016, 0.011, 7), shell],
      // Jaws like shears.
      [loft([[0.42, 1.31, 0.075 * s, 0.035], [0.53, 1.26, 0.12 * s, 0.032, 0.026], [0.61, 1.2, 0.09 * s, 0.022, 0.016], [0.63, 1.16, 0.015 * s, 0.003]], { sides: 10, fine: 4 }), shell],
      // Scythes, raised.
      [loft([[0.14, 1.12, 0.17 * s, 0.075], [0.26, 1.16, 0.33 * s, 0.062], [0.36, 1.28, 0.44 * s, 0.042]], { sides: 12 }), shell],
      [ball(0.052, 0.365, 1.285, 0.443 * s, [1, 1, 1], 12), horn],
      [loft([[0.36, 1.29, 0.44 * s, 0.035, 0.045], [0.52, 1.33, 0.46 * s, 0.026, 0.06], [0.7, 1.2, 0.42 * s, 0.018, 0.045], [0.8, 0.94, 0.36 * s, 0.003]], { sides: 12, fine: 5 }), horn],
      ...range(4).map((i): Part => [taper(V(0.5 + i * 0.065, 1.29 - i * i * 0.013, 0.455 * s - i * 0.012 * s), V(0.49 + i * 0.055, 1.21 - i * i * 0.013, 0.45 * s - i * 0.012 * s), 0.018, 0.002, 6), shell]),
    ];
    // Legs that spread her weight.
    for (const [x, reach, wide] of [[0.1, 0.36, 0.44], [-0.02, 0.06, 0.58], [-0.12, -0.24, 0.6]] as const) {
      const [knee, heel, foot] = [V(x + reach * 0.5, 0.86, (wide * 0.72) * s), V(x + reach * 0.9, 0.3, wide * 0.94 * s), V(x + reach * 1.15, 0.02, wide * s)];
      own.push(
        [loft([[x, 0.92, 0.13 * s, 0.07], [x + reach * 0.25, 0.94, wide * 0.42 * s, 0.075], [knee.x, knee.y, knee.z, 0.04]], { sides: 11 }), shell],
        [loft([[knee.x, knee.y, knee.z, 0.048], [knee.x + reach * 0.2, 0.62, wide * 0.86 * s, 0.062, 0.05], [heel.x, heel.y, heel.z, 0.03], [foot.x, foot.y, foot.z, 0.008]], { sides: 11, fine: 4, shape: (a, t) => 1 + 0.12 * Math.max(0, Math.sin(a * 6 + t * 20)) }), horn],
      );
    }
    // Four wings, veined like old glass.
    for (const [x, y, long, broad, up, sweep] of [[0.02, 1.22, 1.05, 0.52, 0.75, -0.55], [-0.1, 1.12, 0.8, 0.44, 0.22, -0.8]] as const) {
      const dir = V(Math.sin(sweep), up, Math.cos(sweep) * s * 0.72).normalize();
      const across = V(-0.8, -0.35, 0.75 * s).addScaledVector(dir, 0.1).normalize();
      const spot = (u: number, v: number) => {
        const w = broad * (Math.sin(Math.min(1, u * 1.08) ** 0.75 * Math.PI) ** 0.7 * 0.95 + 0.06) * (1 - 0.12 * Math.abs(Math.sin(u * 9)) * v);
        return V(x, y, 0.1 * s).addScaledVector(dir, u * long).addScaledVector(across, (v - 0.22) * w).add(V(0, 0.05 * Math.sin(u * 3), 0.02 * Math.sin(v * 14) * s));
      };
      const glass = sheet(s > 0 ? spot : (u, v) => spot(u, 1 - v), 15, 6, 0.008);
      own.push([paint(glass, '#a8794a', ['#f0d9a0', (p) => (p.distanceTo(V(x, y, 0)) / long - 0.25) * 1.2], ['#5a3418', near(x, y, 0, 0.35)]), loose(['#fff', 0.16, 0.25, 0.05, 0.5])]);
      for (const v of [0.02, 0.3, 0.55, 0.8]) own.push([tube(range(7).map((i) => spot(0.02 + (i / 6) * (0.96 - Math.abs(v - 0.2) * 0.25), v + 0.1 * Math.sin(i * 0.9) * v)), v < 0.1 ? 0.017 : 0.01, 0.003, 5, 2), loose(shell)]);
    }
    return own;
  }));
  // Her weight sits over the middle of the tile.
  for (const [g] of parts) g.translate(0.16, 0, 0);
  return parts;
}

/** Medals, polish and a moustache one could hang a coat on. */
function commander(): Part[] {
  const coat: Stuff = ['#23304a', 0.72, 0, 0, 0.7];
  const white: Stuff = ['#d6d2c4', 0.7, 0, 0, 0.5];
  const red: Stuff = ['#8c1f22', 0.6, 0, 0, 0.5];
  const boots: Stuff = ['#0c0b0c', 0.12, 0.2, 0, 0.15];
  const skin = '#c08a6a';
  const parts: Part[] = [
    ...figure({ trousers: white, boots, shirt: coat, belly: 1.0, chest: 1.12, shaft: 0.4, belt: null, baggy: 0.35 }),
    ...skirts(0.76, 0.47, coat, { wide: 0.146, deep: 0.106, flare: 1.4, gap: 0.75, folds: 0.6 }),
    ...girdle(0.755, 0.153, 0.113, white, GOLD, 0.055),
    neck(skin, 1.05),
    // A collar that would not let a chin drop.
    [loft([[-0.004, 1.135, 0, 0.085, 0.082], [0.006, 1.215, 0, 0.074, 0.076]], { sides: 22, fine: 2, hollow: 0.012 }), red],
    [loft([[-0.003, 1.128, 0, 0.088, 0.085], [-0.003, 1.14, 0, 0.088, 0.085]], { sides: 22, fine: 1, ends: 'flat' }), GOLD],
    ...head({ skin, hair: '#8f8a83', jaw: 1.25, nose: 1.25, gaunt: 0.5, angry: 0.7, moustache: 'waxed' }), mop('#8f8a83', 0, 0.4),
    // Sash.
    [loft([[0.02, 1.13, -0.15, 0.05, 0.02], [0.115, 1.05, -0.07, 0.045, 0.014], [0.128, 0.93, 0.04, 0.045, 0.014], [0.113, 0.8, 0.12, 0.045, 0.014]], { sides: 8, fine: 4 }), red],
  ];
  // Peaked cap.
  parts.push(
    [loft([[0.018, 1.41, 0, 0.112, 0.128], [0.022, 1.452, 0, 0.112, 0.13]], { sides: 28, fine: 1, ends: 'flat' }), red],
    [loft([[0.02, 1.448, 0, 0.114, 0.13], [0.0, 1.49, 0, 0.162, 0.172], [-0.012, 1.522, 0, 0.168, 0.17], [-0.014, 1.54, 0, 0.11, 0.11], [-0.014, 1.543, 0, 0.004]], { sides: 30 }), coat],
    [loft([[0.018, 1.446, 0, 0.1155, 0.1325], [0.018, 1.455, 0, 0.1155, 0.1325]], { sides: 28, fine: 1, ends: 'flat' }), GOLD],
    [sheet((u, v) => { const a = (u - 0.5) * 2.1; const r = 0.112 + v * 0.085 * Math.cos(a * 0.9); return V(0.03 + Math.cos(a) * r, 1.418 - v * 0.035 + 0.008 * Math.cos(a * 2) * v, Math.sin(a) * r * 0.92); }, 14, 4, 0.01), boots],
    [ball(0.026, 0.158, 1.492, 0, [0.5, 1.15, 1], 12), GOLD],
    ...both((s): Part[] => [[loft([[0.158, 1.482, 0.01 * s, 0.008], [0.152, 1.497, 0.04 * s, 0.011, 0.006], [0.136, 1.52, 0.062 * s, 0.002]], { sides: 7 }), GOLD]]),
  );
  // Monocle, on its cord.
  parts.push([tube(range(13).map((i) => V(0.138, 1.344 + Math.sin(i * Math.PI / 6) * 0.026, 0.04 + Math.cos(i * Math.PI / 6) * 0.026)), 0.0042, 0.0042, 6, 1), GOLD], [ball(0.024, 0.1345, 1.344, 0.04, [0.12, 1, 1], 14), ['#cfe6ea', 0.03, 0.6, 0.12, 0]],
    [tube([V(0.137, 1.32, 0.05), V(0.13, 1.24, 0.08), V(0.125, 1.12, 0.08), V(0.13, 1.06, 0.06)], 0.0035, 0.0035, 5), GOLD]);
  // Two rows of buttons, cords, and more medals than wars.
  for (const y of [1.08, 1.005, 0.93, 0.855]) for (const z of [0.052, -0.052]) parts.push([ball(0.0125, 0.128 - Math.abs(y - 1.02) * 0.09, y, z, [0.6, 1, 1], 9), GOLD]);
  for (const [i, c] of ['#b8302c', '#2f6fa8', '#d8c04a', '#3f8a4a', '#d6d2c4', '#7a3f8f'].entries()) {
    const [y, z] = [1.055 - Math.floor(i / 3) * 0.062, 0.078 + (i % 3) * 0.033];
    const x = 0.122 - (z - 0.07) * 0.42;
    parts.push([slab(0.012, 0.022, 0.026, x, y, z, 0.003), [c, 0.7, 0, 0, 0.3]], [ball(0.0135, x + 0.003, y - 0.024, z, [0.4, 1, 1], 9), i % 2 ? STEEL : GOLD]);
  }
  parts.push(...both((s) => [
    // Epaulettes with a fringe.
    [ball(0.066, -0.008, 1.128, 0.185 * s, [1.05, 0.34, 1.15], 18), GOLD],
    ...range(11).map((i): Part => { const a = -1.5 + (i / 10) * 3; return [taper(V(Math.sin(a) * 0.066 - 0.008, 1.12, (0.195 + Math.cos(a) * 0.068) * s), V(Math.sin(a) * 0.076 - 0.008, 1.066, (0.198 + Math.cos(a) * 0.08) * s), 0.008, 0.007, 5), GOLD]; }),
    [loft([[0.06, 1.12, 0.17 * s, 0.006], [0.135, 1.0, 0.13 * s, 0.007], [0.128, 0.97, 0.05 * s, 0.007], [0.13, 1.03, 0.01 * s, 0.006]], { sides: 6 }), s > 0 ? GOLD : coat],
  ] as Part[]));
  // One hand behind the back; the other points with a baton.
  const [elbow, wrist] = [V(-0.09, 0.87, -0.29), V(-0.19, 0.83, -0.08)];
  parts.push(...sleeve(V(-0.02, 1.085, -0.185), elbow, wrist, coat, { size: 1.02 }), [ball(0.045, -0.2, 0.825, -0.045, [0.8, 0.9, 1.3], 12), white]);
  const [out, tip] = [V(0.14, 0.93, 0.28), V(0.36, 1.03, 0.2)];
  parts.push(...sleeve(V(-0.01, 1.09, 0.19), out, tip, coat, { size: 1.02 }), ...fist(V(0.4, 1.05, 0.185), V(1, 0.35, -0.12), out, white, 0.95),
    [loft([[0.3, 1.0, 0.227, 0.05], [0.34, 1.02, 0.21, 0.052]], { sides: 14, ends: 'flat', fine: 1 }), red],
    [taper(V(0.18, 0.973, 0.21), V(0.86, 1.21, 0.13), 0.0125, 0.0125, 10), ['#2a1710', 0.25, 0.1, 0, 0.4]], [ball(0.024, 0.18, 0.973, 0.21, [1, 1, 1], 12), GOLD], [taper(V(0.78, 1.182, 0.14), V(0.875, 1.215, 0.128), 0.0165, 0.0165, 10), GOLD]);
  // A half cape, thrown back over one shoulder, and a sword at the hip.
  const drape = (u: number, v: number) => {
    const a = 1.35 + u * 2.05;
    const r = 0.17 + v * 0.075 + 0.02 * Math.sin(u * 19) * v;
    return V(Math.cos(a) * r * 0.86 - 0.03, 1.135 - v * 0.6, -Math.sin(a) * r * 1.08);
  };
  parts.push([sheet(drape, 20, 5, 0.012), coat], [sheet((u, v) => drape(u, v).multiply(V(0.93, 1, 0.93)), 20, 5, 0.006), red]);
  parts.push([tube([V(0.03, 1.12, -0.13), V(0.105, 1.085, -0.02), V(0.03, 1.13, 0.12)], 0.008, 0.008, 6), GOLD]);
  parts.push([loft([[0.02, 0.75, 0.262, 0.018, 0.012], [-0.16, 0.55, 0.29, 0.018, 0.012], [-0.4, 0.35, 0.31, 0.014, 0.01]], { sides: 9, fine: 4 }), GUNMETAL], [taper(V(0.02, 0.755, 0.262), V(0.1, 0.835, 0.25), 0.014, 0.012, 9), GOLD], [tube([V(0.02, 0.77, 0.285), V(0.09, 0.78, 0.29), V(0.115, 0.845, 0.25)], 0.006, 0.006, 6), GOLD]);
  return parts;
}
void LEATHER; void plain; void girdle; void taper;

export const bosses: Record<string, Foe> = {
  queen: { build: 'queen', bulk: 1.9, looks: [queen] },
  commander: { build: 'huge', bulk: 1.3, looks: [commander] },
};
