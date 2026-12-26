/** The five bosses. Drawn a third larger than a person, or shaped to their own size. */
import { Matrix4, SphereGeometry, type Vector3 } from 'three';
import { both, type Bump, loft, loose, lump, near, paint, push, range, type Ring, sheet, slab, step, tube } from './clay';
import type { Foe } from './foes';
import { figure, fist, girdle, hand, HEAD, head, jacket, mop, neck, skinAt, skirts, sleeve, strap } from './folk';
import { ball, blade, glow, held, LEATHER, move, type Part, pin, plain, posed, STEEL, type Stuff, taper, V } from './real';

const GOLD: Stuff = ['#c08a35', 0.3, 0.95, 0, 0.35];

/** A giant bee that was never from here: swollen with brood, too many eyes, and a crown. */
function queen(): Part[] {
  const fur: Stuff = ['#fff', 0.85, 0, 0, 2.6];
  const shell: Stuff = ['#1d1512', 0.24, 0.25, 0, 1.2];
  const amber: Stuff = ['#fff', 0.22, 0.1, 0, 1.3];
  const horn: Stuff = ['#b98a3a', 0.35, 0.1, 0, 1];
  // The swollen back, lying on the floor behind her: rings of shell with brood glowing in the seams.
  const line: Ring[] = [[-0.16, 0.92, 0, 0.12], [-0.3, 0.84, 0, 0.27, 0.27], [-0.5, 0.63, 0, 0.41, 0.4], [-0.68, 0.45, 0, 0.42, 0.42], [-0.84, 0.32, 0, 0.33, 0.31], [-0.98, 0.27, 0, 0.17, 0.17], [-1.08, 0.3, 0, 0.05]];
  const back = loft(line, { sides: 27, fine: 5, shape: (a, t) => 1 + 0.05 * Math.abs(Math.sin(t * Math.PI * 7)) + 0.012 * Math.sin(a * 9 + t * 30) });
  const bands = (p: { x: number; y: number }) => {
    const t = (-(p.x + 0.16) + (0.92 - p.y) * 0.55) / 1.22;
    return Math.sin(t * Math.PI * 7) ** 2;
  };
  paint(back, '#d98a14', ['#1a100a', (p) => step(0.5, 0.72, bands(p))], ['#ffcf4a', (p) => 0.7 * step(0.2, 0.02, bands(p))], ['#5a2a10', (p) => 0.6 - p.y * 1.6]);
  // Thorax, reared up, with a mane.
  const chest = loft([[-0.2, 0.86, 0, 0.13, 0.13], [-0.08, 0.92, 0, 0.23, 0.22], [0.08, 1.04, 0, 0.25, 0.24], [0.2, 1.16, 0, 0.18, 0.18], [0.27, 1.24, 0, 0.09, 0.09]], { sides: 28, fine: 4, shape: (a, t) => 1 + 0.045 * Math.sin(a * 17 + Math.sin(t * 40) * 2) + 0.03 * Math.sin(a * 11 - t * 50) });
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
      return [ball(0.034 - i * 0.003, x! + (1 - Math.cos(a)) * 0.1, y! - (1 - Math.cos(a)) * r, Math.sin(a) * r, [1, 0.8, 1], 7), glow('#ffb52e', 1.4)];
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
      [paint(lump([0.055, 0.105, 0.045], [], { around: 15, up: 11 }), '#2a0d08', ['#c8401a', near(0.03, 0.05, 0.02 * s, 0.075)]).rotateZ(-0.35).rotateY(-0.55 * s).translate(0.385, 1.44, 0.115 * s), ['#fff', 0.05, 0.35, 0.25, 0]],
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

/** Five feet of general on three feet of machine, which nobody is to mention. */
function commander(): Part[] {
  const coat: Stuff = ['#23304a', 0.72, 0, 0, 0.7];
  const white: Stuff = ['#d6d2c4', 0.7, 0, 0, 0.5];
  const red: Stuff = ['#8c1f22', 0.6, 0, 0, 0.5];
  const shiny: Stuff = ['#0c0b0c', 0.12, 0.2, 0, 0.15];
  const iron: Stuff = ['#3a3f45', 0.42, 0.85, 0, 0.6];
  const brass: Stuff = ['#b0803a', 0.32, 0.9, 0, 0.4];
  const skin = '#cf9a7c';
  const wheel = (x: number, y: number, z: number, r: number, stuff: Stuff): Part[] => [
    [loft([[x, y, z - 0.02, r], [x, y, z + 0.02, r]], { sides: 40, fine: 1, ends: 'flat', shape: (a) => (Math.sin(a * 10) > 0 ? 1 : 0.84) }), stuff], [taper(V(x, y, z - 0.032), V(x, y, z + 0.032), r * 0.32, r * 0.32, 10), iron]];
  const parts: Part[] = [];
  // Boots far too large for him, on pistons that are not trying to look like legs.
  parts.push(...both((s): Part[] => {
    const z = 0.19 * s;
    return [
      [loft([[-0.12, 0.07, z, 0.075, 0.06], [0.0, 0.09, z, 0.095, 0.085], [0.13, 0.08, z + 0.012 * s, 0.1, 0.075], [0.25, 0.065, z + 0.022 * s, 0.08, 0.055]], { sides: 16, fine: 3 }), shiny],
      [loft([[-0.03, 0.1, z, 0.09, 0.1], [-0.02, 0.26, z, 0.098, 0.108], [-0.01, 0.43, z, 0.122, 0.13]], { sides: 18, fine: 3, ends: 'flat' }), shiny],
      [loft([[-0.01, 0.405, z, 0.128, 0.136], [-0.01, 0.445, z, 0.13, 0.138]], { sides: 18, fine: 1, ends: 'flat' }), brass],
      [slab(0.46, 0.03, 0.2, 0.06, 0.015, z + 0.01 * s, 0.012), iron], [slab(0.12, 0.05, 0.16, -0.1, 0.035, z, 0.012), brass],
      // A spur, for a horse he does not have.
      [taper(V(-0.13, 0.2, z), V(-0.22, 0.2, z), 0.012, 0.01, 6), brass], ...wheel(-0.235, 0.2, z, 0.035, brass),
      [taper(V(0.03, 0.42, z), V(0.03, 0.62, z), 0.042, 0.042, 12), iron], [taper(V(0.03, 0.6, z), V(0.02, 0.86, z * 0.94), 0.024, 0.024, 10), STEEL],
      [taper(V(-0.07, 0.42, z), V(-0.06, 0.86, z * 0.94), 0.02, 0.02, 8), brass],
      ...range(6).map((i): Part => [loft(range(9).map((k): Ring => { const a = (k / 8) * Math.PI * 2; return [0.03 + Math.cos(a) * 0.05, 0.62 + i * 0.035 + k * 0.0044, z * 0.97 + Math.sin(a) * 0.05, 0.0085]; }), { sides: 5, fine: 1 }), STEEL]),
    ];
  }));
  // The engine: a box of cogs, a gauge in the red, and two chimneys.
  parts.push([slab(0.3, 0.17, 0.46, 0, 0.93, 0, 0.03), iron], [slab(0.32, 0.03, 0.48, 0, 0.86, 0, 0.012), brass], [slab(0.32, 0.03, 0.48, 0, 1.005, 0, 0.012), brass],
    ...wheel(0.0, 0.94, 0.265, 0.088, brass), ...wheel(0.1, 0.875, 0.262, 0.05, STEEL), ...wheel(0.0, 0.94, -0.265, 0.088, brass),
    [taper(V(0.14, 0.94, 0.09), V(0.17, 0.94, 0.09), 0.062, 0.058, 18), brass], [taper(V(0.168, 0.94, 0.09), V(0.174, 0.94, 0.09), 0.05, 0.05, 18), ['#e8e2cf', 0.4, 0, 0.1, 0]], [taper(V(0.178, 0.94, 0.09), V(0.178, 0.968, 0.122), 0.005, 0.003, 5), ['#c01818', 0.4, 0, 0.3, 0]],
    ...both((s): Part[] => [[tube([V(-0.14, 0.93, 0.13 * s), V(-0.24, 0.95, 0.14 * s), V(-0.27, 1.05, 0.145 * s), V(-0.275, 1.2, 0.15 * s)], 0.034, 0.03, 10), brass], [taper(V(-0.275, 1.19, 0.15 * s), V(-0.275, 1.24, 0.15 * s), 0.03, 0.046, 12), iron], [taper(V(-0.275, 1.235, 0.15 * s), V(-0.275, 1.243, 0.15 * s), 0.036, 0.036, 10), glow('#ff7a1e', 2)]]),
    // The gun that does the shooting for him.
    [taper(V(0.05, 0.92, -0.33), V(0.2, 0.92, -0.33), 0.055, 0.055, 14), iron], ...range(5).map((i): Part => { const a = i * 1.257; const [y, z] = [0.92 + Math.cos(a) * 0.03, -0.33 + Math.sin(a) * 0.03]; return [taper(V(0.19, y, z), V(0.46, y, z), 0.0125, 0.0125, 7), STEEL]; }), [taper(V(0.41, 0.92, -0.33), V(0.435, 0.92, -0.33), 0.05, 0.05, 14), brass], [slab(0.1, 0.09, 0.09, 0.08, 0.95, -0.27, 0.015), brass]);
  // A lift made of crossed bars, wound right up.
  for (const s of [1, -1]) for (const k of [0, 1]) {
    const [low, high] = [1.02 + k * 0.095, 1.115 + k * 0.095];
    parts.push([taper(V(-0.11, low, 0.13 * s), V(0.11, high, 0.13 * s), 0.013, 0.013, 6), STEEL], [taper(V(0.11, low, 0.15 * s), V(-0.11, high, 0.15 * s), 0.013, 0.013, 6), STEEL], [taper(V(0, (low + high) / 2, 0.115 * s), V(0, (low + high) / 2, 0.165 * s), 0.018, 0.018, 8), brass]);
  }
  const FLOOR = 1.235;
  parts.push([taper(V(0, FLOOR - 0.025, 0), V(0, FLOOR, 0), 0.24, 0.25, 28), ['#6b2a22', 0.8, 0, 0, 1]], [loft(range(25).map((i): Ring => { const a = (i / 24) * Math.PI * 2; return [Math.cos(a) * 0.25, FLOOR - 0.012, Math.sin(a) * 0.25, 0.018]; }), { sides: 7, fine: 1 }), brass],
    // The lever that makes it higher. It is as far as it goes.
    [taper(V(0.17, FLOOR, 0.13), V(0.24, FLOOR + 0.2, 0.15), 0.011, 0.009, 7), STEEL], [ball(0.026, 0.243, FLOOR + 0.215, 0.151, [1, 1, 1], 11), red]);
  // The tails of a coat cut for somebody seven feet tall, hung round the works, and not reaching at the front.
  const tail = (u: number, v: number, out = 0) => {
    const a = 1.15 + u * (Math.PI * 2 - 2.3);
    const r = 0.27 + v * 0.13 + 0.018 * Math.sin(u * 34) * v + out;
    return V(Math.cos(a) * r - 0.02, FLOOR - 0.03 - v * 0.62, Math.sin(a) * r * 1.02);
  };
  parts.push([sheet((u, v) => tail(u, v), 34, 7, 0.012), coat], [sheet((u, v) => tail(u, v, -0.016), 34, 7, 0.006), red], [tube(range(31).map((i) => tail(i / 30, 0.985, 0.004)), 0.011, 0.011, 5, 1), GOLD]);
  // The man himself. Mostly hat.
  const small = new Matrix4().makeTranslation(-0.01, FLOOR, 0).multiply(new Matrix4().makeScale(0.6, 0.4, 0.6));
  const body = skinAt(1.35, 1.15);
  parts.push(...move([
    ...figure({ trousers: white, boots: shiny, shirt: white, belly: 1.35, chest: 1.15, legs: 1.15, shaft: 0.42, belt: null, baggy: 0.5 }),
    ...jacket(body, coat, { gap: 0.55, to: 0.72, out: 0.03 }), ...skirts(0.76, 0.42, coat, { wide: 0.175, deep: 0.15, flare: 1.25, gap: 1.0, folds: 0.6 }),
    strap(body, [[1.12, -0.9], [0.98, -0.1], [0.8, 0.75]], 0.1, red, 0.022),
    ...[1.02, 0.93, 0.84].flatMap((y): Part[] => both((s): Part[] => [[ball(0.017, ...(body(y, 0.64 * s, 0.05).toArray() as [number, number, number]), [1, 1.5, 1], 7), GOLD]])),
  ], small));
  const chin = FLOOR + 0.47;
  parts.push([loft([[-0.01, chin - 0.03, 0, 0.066, 0.066], [0, chin + 0.035, 0, 0.056, 0.058]], { sides: 18, fine: 2, ends: 'flat' }), red], [loft([[-0.01, chin - 0.036, 0, 0.069, 0.069], [-0.01, chin - 0.024, 0, 0.069, 0.069]], { sides: 18, fine: 1, ends: 'flat' }), GOLD]);
  // More medals than wars, and epaulettes wider than he is.
  for (const [i, c] of ['#b8302c', '#2f6fa8', '#d8c04a', '#3f8a4a', '#d6d2c4', '#7a3f8f'].entries()) {
    const p = skinAt(1.35, 1.15)(1.06 - Math.floor(i / 3) * 0.12, 0.62 + (i % 3) * 0.24, 0.052).multiply(V(0.6, 0.4, 0.6)).add(V(-0.01, FLOOR, 0));
    parts.push([ball(0.0125, p.x, p.y + 0.012, p.z, [0.7, 1, 1], 6), [c, 0.7, 0, 0, 0.3]], [ball(0.014, p.x + 0.004, p.y - 0.01, p.z, [0.5, 1, 1], 7), i % 2 ? STEEL : GOLD]);
  }
  parts.push(...both((s): Part[] => [[ball(0.062, -0.012, chin - 0.02, 0.148 * s, [1.05, 0.42, 1.2], 13), GOLD], ...range(9).map((i): Part => { const a = -1.5 + (i / 8) * 3; const p = V(Math.sin(a) * 0.058 - 0.012, chin - 0.03, (0.157 + Math.cos(a) * 0.066) * s); return [taper(p, p.clone().add(V(Math.sin(a) * 0.012, -0.05, 0.012 * s)), 0.0085, 0.007, 5), GOLD]; })]));
  // One hand inside his waistcoat. The other points at somebody else to go first.
  const arm = (from: Vector3, elbow: Vector3, wrist: Vector3) => sleeve(from, elbow, wrist, coat, { size: 0.72 });
  parts.push(...arm(V(-0.015, chin - 0.045, -0.115), V(-0.01, chin - 0.19, -0.2), V(0.1, chin - 0.17, -0.09)), [taper(V(0.075, chin - 0.176, -0.11), V(0.105, chin - 0.168, -0.085), 0.034, 0.032, 11), red], [ball(0.032, 0.115, chin - 0.165, -0.06, [0.7, 0.9, 1.3], 10), [skin, 0.62, 0, 0, 0.9]]);
  const [out, tip, grip] = [V(0.07, chin - 0.13, 0.23), V(0.2, chin - 0.02, 0.24), V(0.235, chin + 0.008, 0.242)];
  parts.push(...arm(V(-0.01, chin - 0.045, 0.12), out, tip), ...fist(grip, V(1, 0.45, -0.05), out, white, 0.72), [taper(tip.clone().lerp(out, 0.2), tip, 0.035, 0.037, 12), red],
    ...held([[taper(V(-0.1, 0, 0), V(0.32, 0, 0), 0.013, 0.013, 10), ['#2a1710', 0.25, 0.1, 0, 0.4]], [ball(0.022, -0.105, 0, 0, [1, 1, 1], 11), GOLD], [taper(V(0.27, 0, 0), V(0.335, 0, 0), 0.0175, 0.0175, 10), GOLD]], posed(grip.x, grip.y, grip.z, 0.42)));
  // A large, cross head under a hat as wide as the machine.
  const up = new Matrix4().makeTranslation(0.0, chin + 0.125, 0).multiply(new Matrix4().makeScale(0.92, 0.86, 0.98)).multiply(new Matrix4().makeTranslation(-HEAD.x, -HEAD.y, 0));
  const hat = lump([0.135, 0.15, 0.34], [], { around: 40, up: 26, before: (p) => { if (p.y < 0) p.y *= 0.2; p.y -= p.z * p.z * 0.52; p.x *= 1 - 0.35 * p.z * p.z; } });
  const brim = (s: number) => range(17).map((i) => { const z = (i / 16 - 0.5) * 1.94; const w = Math.sqrt(Math.max(0, 1 - z * z)); return V(HEAD.x - 0.01 + 0.137 * (1 - 0.35 * z * z) * w * s, HEAD.y + 0.105 - 0.078 * z * z, z * 0.34); });
  parts.push(...pin(move([...head({ skin, hair: '#2a1a12', jaw: 1.55, nose: 1.35, angry: 1.9, stubble: 0.15 }), mop('#2a1a12', -0.03, 0.8),
    // One curl, arranged.
    [tube([V(0.1, 1.44, 0.01), V(0.145, 1.42, 0.02), V(0.152, 1.39, 0.005), V(0.142, 1.378, -0.012)], 0.012, 0.005, 6), ['#2a1a12', 0.6, 0, 0, 1]],
    [hat.translate(HEAD.x - 0.01, HEAD.y + 0.105, 0), ['#161a24', 0.75, 0, 0, 0.8]], ...[1, -1].map((s): Part => [tube(brim(s), 0.012, 0.012, 6, 1), GOLD]),
    [taper(V(0.13, 1.475, 0.085), V(0.152, 1.475, 0.085), 0.044, 0.042, 16), red], [taper(V(0.15, 1.475, 0.085), V(0.156, 1.475, 0.085), 0.03, 0.03, 16), white], [taper(V(0.154, 1.475, 0.085), V(0.162, 1.475, 0.085), 0.016, 0.016, 12), ['#2f5fa8', 0.6, 0, 0, 0.4]],
    ...range(3).map((i): Part => [loft([[0.12, 1.5, 0.085 + (i - 1) * 0.012, 0.012], [0.09, 1.6, 0.085 + (i - 1) * 0.035, 0.022, 0.012], [0.03, 1.69 - Math.abs(i - 1) * 0.02, 0.085 + (i - 1) * 0.055, 0.004]], { sides: 7 }), i === 1 ? white : red]),
  ], up), V(0, chin + 0.125, 0)));
  return parts;
}

const SAND: Stuff = ['#fff', 0.8, 0.05, 0, 1.6];
const BRONZE: Stuff = ['#8f6a34', 0.36, 0.9, 0, 0.7];
const LAPIS: Stuff = ['#1f4f9a', 0.35, 0.1, 0, 0.5];
const SPIRIT = '#36e0c8';
/** Sandstone, darker where the weather never reached, green where the bronze has wept on it. */
const worn = (g: ReturnType<typeof loft>) => paint(g, '#b39a6e', ['#5e4c33', (p) => 0.75 - p.y * 0.8], ['#4f7d68', (p) => 0.55 * Math.max(0, Math.sin(p.y * 9 + p.z * 21) * Math.sin(p.x * 17 + 2) - 0.35) * 2]);
function jackal(): Part[] {
  const [stone, bronze, blue, eye] = [SAND, BRONZE, LAPIS, SPIRIT];
  const parts: Part[] = [];
  // A jackal's head under a striped cloth, as on the walls.
  const face = lump([0.12, 0.135, 0.1], [[0.05, 0.06, 0.05, 0.05, 0.012], [0.05, 0.06, -0.05, 0.05, 0.012], [0.085, 0.02, 0.05, 0.026, -0.018], [0.085, 0.02, -0.05, 0.026, -0.018]], { around: 26, up: 20 });
  const black = (g: ReturnType<typeof loft>) => paint(g, '#2a2620', ['#6a5636', (p) => 0.6 * Math.max(0, Math.sin(p.x * 31 + p.y * 27) * Math.sin(p.z * 40 + 1) - 0.3)]);
  parts.push([black(face.translate(0.02, 1.35, 0)), stone], [black(loft([[0.06, 1.335, 0, 0.082, 0.078], [0.15, 1.315, 0, 0.055, 0.052], [0.25, 1.295, 0, 0.038, 0.034], [0.3, 1.29, 0, 0.026, 0.022]], { sides: 16, fine: 4 })), stone], [ball(0.021, 0.318, 1.305, 0, [0.8, 0.8, 1.1], 9), ['#0a0908', 0.2, 0.2, 0, 0.2]],
    [tube([V(0.13, 1.272, 0.045), V(0.24, 1.262, 0.034), V(0.31, 1.27, 0), V(0.24, 1.262, -0.034), V(0.13, 1.272, -0.045)], 0.006, 0.006, 5), bronze]);
  const cloth = paint(sheet((u, v) => {
    const a = Math.PI + (0.5 - u) * 4.5;
    const low = v < 0.45 ? 0 : (v - 0.45) / 0.55;
    const top = Math.sin(Math.min(1, v / 0.45) * 1.5);
    const front = Math.abs(u - 0.5) * 2;
    return V(0.0 + Math.cos(a) * top * 0.135 * (1 + low * 0.1) + low * 0.09 * front ** 3, 1.52 - (1 - Math.cos(Math.min(1, v / 0.45) * 1.5)) * 0.15 - low * (0.2 + 0.1 * front ** 4), Math.sin(a) * top * 0.128 * (1 + low * 0.5));
  }, 22, 15, 0.016), '#c08a35', ['#1f4f9a', (p) => (Math.sin(p.y * 105) > 0.1 ? 1 : 0)]);
  parts.push([cloth, ['#fff', 0.4, 0.35, 0, 0.6]], [tube(range(11).map((i) => { const a = (i / 10 - 0.5) * 2.7; return V(0.02 + Math.cos(a) * 0.125, 1.44 - 0.012 * Math.cos(a), Math.sin(a) * 0.118); }), 0.0165, 0.0165, 7), bronze],
    [tube([V(0.14, 1.43, 0), V(0.175, 1.47, 0), V(0.16, 1.53, 0), V(0.195, 1.56, 0)], 0.019, 0.013, 8), bronze], [ball(0.021, 0.205, 1.56, 0, [1.4, 0.8, 1], 8), glow(eye, 1.2)]);
  parts.push(...both((s): Part[] => [
    [ball(0.019, 0.106, 1.37, 0.052 * s, [1, 0.62, 1.1], 10), glow(eye, 3)], [tube([V(0.122, 1.386, 0.03 * s), V(0.112, 1.39, 0.06 * s), V(0.05, 1.375, 0.104 * s)], 0.0075, 0.005, 5), bronze],
    [black(loft([[0.0, 1.45, 0.07 * s, 0.028, 0.045], [-0.01, 1.57, 0.088 * s, 0.022, 0.042], [0.0, 1.7, 0.092 * s, 0.003, 0.004]], { sides: 11, fine: 4 })), stone], [loft([[0.034, 1.49, 0.076 * s, 0.013, 0.008], [0.028, 1.57, 0.088 * s, 0.013, 0.008], [0.008, 1.66, 0.092 * s, 0.002]], { sides: 7 }), blue],
  ]));
  return parts;
}

/** Stone and bronze, older than whoever it was set to guard. Its shield faces one way, and so must you. */
function warden(): Part[] {
  const [stone, bronze, blue, eye] = [SAND, BRONZE, LAPIS, SPIRIT];
  const parts: Part[] = [
    ...both((s): Part[] => [
      [worn(loft([[-0.01, 0.7, 0.085 * s, 0.1, 0.11], [0.02, 0.55, 0.115 * s, 0.1, 0.11], [0.04, 0.4, 0.125 * s, 0.078, 0.088], [0.005, 0.26, 0.13 * s, 0.085, 0.095], [-0.01, 0.1, 0.135 * s, 0.062, 0.07]], { sides: 14, fine: 4 })), stone],
      [worn(loft([[-0.09, 0.045, 0.14 * s, 0.06, 0.045], [0.02, 0.06, 0.142 * s, 0.07, 0.06], [0.14, 0.04, 0.15 * s, 0.07, 0.038], [0.19, 0.03, 0.15 * s, 0.05, 0.026]], { sides: 12, fine: 2, ends: 'flat' })), stone],
      ...range(4).map((i): Part => [ball(0.019, 0.21, 0.03, (0.15 + (i - 1.5) * 0.027) * s, [1.5, 0.9, 0.9], 7), ['#a58c62', 0.8, 0, 0, 1]]),
      [loft([[0.012, 0.32, 0.13 * s, 0.1, 0.11], [0.0, 0.17, 0.133 * s, 0.083, 0.092]], { sides: 16, fine: 5, ends: 'flat', shape: (_, t) => 1 + 0.05 * ((t * 4) % 1) }), bronze],
      [ball(0.066, 0.09, 0.4, 0.125 * s, [0.8, 1, 1], 11), bronze],
    ]),
    [worn(loft([[0, 0.64, 0, 0.165, 0.12], [0.01, 0.76, 0, 0.16, 0.12], [0.015, 0.92, 0, 0.22, 0.155], [0, 1.06, 0, 0.27, 0.17], [-0.01, 1.14, 0, 0.18, 0.12], [0, 1.2, 0, 0.09, 0.08]], { sides: 22, fine: 3, shape: (a, t) => 1 + 0.03 * Math.cos(2 * a) + 0.01 * Math.sin(a * 5 + t * 9) })), stone],
    // A kilt of folded linen turned to stone, and a long apron down the front.
    [paint(loft([[0, 0.8, 0, 0.17, 0.13], [0, 0.66, 0, 0.2, 0.165], [0, 0.47, 0, 0.24, 0.215]], { sides: 38, fine: 2, hollow: 0.015, shape: (a, t) => 1 + 0.045 * t * Math.sin(a * 22) }), '#cdb98c', ['#6b5638', (p) => 0.8 - (p.y - 0.42) * 2.6]), stone],
    [sheet((u, v) => V(0.135 + v * 0.1, 0.8 - v * 0.42, (u - 0.5) * (0.12 + v * 0.06)), 4, 6, 0.018), blue], ...range(5).map((i): Part => [plain(0.016, 0.014, 0.125 + i * 0.012, 0.158 + i * 0.018, 0.74 - i * 0.078, 0), bronze]),
    ...girdle(0.79, 0.178, 0.14, bronze, bronze, 0.055),
    // The collar: rows of blue and bronze.
    ...range(4).map((i): Part => [loft([[0.004, 1.175 - i * 0.032, 0, 0.1 + i * 0.047, 0.094 + i * 0.03], [0.004, 1.148 - i * 0.034, 0, 0.142 + i * 0.045, 0.12 + i * 0.026]], { sides: 30, fine: 1, ends: 'flat' }), i % 2 ? bronze : blue]),
    // Cracks with something alive behind them.
    ...[[V(0.17, 0.98, -0.05), V(0.172, 0.93, -0.09), V(0.158, 0.9, -0.06), V(0.143, 0.84, -0.1)], [V(-0.135, 1.05, 0.05), V(-0.16, 0.97, 0.1), V(-0.135, 0.92, 0.03), V(-0.13, 0.85, 0.07)], [V(0.165, 0.95, 0.09), V(0.155, 0.9, 0.12), V(0.14, 0.87, 0.09)]].map((line): Part => [tube(line, 0.011, 0.004, 5), glow(eye, 1.4)]),
  ];
  parts.push(...jackal());
  parts.push(...both((s): Part[] => [
    [ball(0.115, -0.005, 1.1, 0.295 * s, [1, 0.85, 1], 14), bronze], ...[0, 1].map((i): Part => [loft([[0, 1.1 - i * 0.05, (0.345 + i * 0.02) * s, 0.105 - i * 0.012], [0, 1.05 - i * 0.05, (0.37 + i * 0.015) * s, 0.1 - i * 0.012]], { sides: 14, fine: 1, ends: 'flat' }), i ? blue : bronze]),
  ]));
  const upper = (s: number, elbow: Vector3, wrist: Vector3): Part[] => [
    [worn(loft([[0, 1.09, 0.31 * s, 0.092], [elbow.x * 0.5, (1.09 + elbow.y) / 2, (0.31 * s + elbow.z) / 2, 0.088], [elbow.x, elbow.y, elbow.z, 0.068], [(elbow.x + wrist.x) / 2, (elbow.y + wrist.y) / 2, (elbow.z + wrist.z) / 2, 0.076], [wrist.x, wrist.y, wrist.z, 0.052]], { sides: 13, fine: 4 })), stone],
    [loft([elbow.clone().lerp(wrist, 0.45), wrist].map((p, i): Ring => [p.x, p.y, p.z, 0.085 - i * 0.02]), { sides: 14, fine: 5, ends: 'flat', shape: (_, t) => 1 + 0.05 * ((t * 3) % 1) }), bronze],
  ];
  // The shield: as tall as you are, and only ever between the two of you.
  const [elbow, wrist] = [V(0.08, 0.86, 0.41), V(0.3, 0.84, 0.3)];
  parts.push(...upper(1, elbow, wrist), ...fist(V(0.35, 0.84, 0.27), V(0, 1, 0), elbow, bronze, 1.35));
  const shield = parts.length;
  const [mid, tall, broad] = [V(0.44, 0.665, 0.14), 0.5, 0.35];
  const half = (v: number) => (v < 0.35 ? broad * (0.62 + 0.38 * Math.sin((v / 0.35) * 1.571)) : broad);
  const shieldAt = (u: number, v: number, out = 0) => { const z = (u - 0.5) * 2 * half(v); return V(mid.x - z * z * 0.85 + out, mid.y + tall - v * tall * 2 + (v < 0.2 ? 0.09 * (1 - (z / broad) ** 2) * (1 - v / 0.2) : 0), mid.z - z); };
  const front = paint(sheet((u, v) => shieldAt(1 - u, v), 12, 13, 0.05), '#a98f63', ['#5e4c33', (p) => 0.7 - (p.y - 0.2) * 1.2], ['#4f7d68', (p) => 0.5 * Math.max(0, Math.sin(p.y * 11 + p.z * 15) - 0.4)]);
  parts.push([front, stone]);
  const round = [...range(9).map((i) => shieldAt(0, 1 - i / 8, 0.012)), ...range(7).map((i) => shieldAt((i + 1) / 7, 0, 0.012)), ...range(8).map((i) => shieldAt(1, (i + 1) / 8, 0.012)), ...range(6).map((i) => shieldAt(1 - (i + 1) / 6, 1, 0.012))];
  parts.push([tube(round, 0.028, 0.028, 7, 1), bronze]);
  // On its face an eye that is always open, over rows of old writing.
  const onShield = (z: number, y: number, out = 0.03) => V(mid.x - z * z * 0.85 + out, mid.y + y, mid.z + z);
  const lid = (k: number) => range(13).map((i) => { const z = (i / 12 - 0.5) * 0.44; return onShield(z, 0.2 + k * 0.105 * Math.cos((z / 0.22) * 1.571), 0.034); });
  parts.push([tube(lid(1), 0.017, 0.017, 6, 1), bronze], [tube(lid(-0.75), 0.014, 0.014, 6, 1), bronze], [ball(0.075, mid.x + 0.012, mid.y + 0.205, mid.z, [0.42, 1, 1], 16), glow(eye, 1.5)], [ball(0.036, mid.x + 0.034, mid.y + 0.205, mid.z, [0.42, 1.15, 0.8], 10), ['#06201c', 0.1, 0.2, 0, 0]],
    [tube([onShield(0.05, 0.11), onShield(0.06, 0.02), onShield(0.03, -0.04)], 0.016, 0.006, 6), bronze], [tube([onShield(-0.08, 0.1), onShield(-0.13, 0.03), onShield(-0.19, 0.03), onShield(-0.19, 0.075), onShield(-0.15, 0.075)], 0.014, 0.007, 6), bronze]);
  for (const [r, y] of [-0.12, -0.21, -0.3, -0.39].entries()) for (const i of range(6)) {
    const z = (i - 2.5) * 0.088;
    const kind = (i * 5 + r * 3) % 4;
    const p = onShield(z, y, 0.026);
    parts.push([kind === 0 ? ball(0.02, p.x, p.y, p.z, [0.4, 1, 1], 7) : kind === 1 ? plain(0.014, 0.05, 0.016, p.x, p.y, p.z) : kind === 2 ? plain(0.014, 0.016, 0.052, p.x, p.y, p.z) : taper(V(p.x, p.y - 0.022, p.z), V(p.x, p.y + 0.03, p.z), 0.022, 0.002, 4), r % 2 ? blue : bronze]);
  }
  pin(parts.slice(shield), V(0.35, 0.84, 0.27));
  // The other hand has a hooked sword.
  const [low, hold] = [V(0.0, 0.85, -0.42), V(0.22, 0.82, -0.41)];
  parts.push(...upper(-1, low, hold), ...fist(V(0.285, 0.82, -0.405), V(0.5, 1, 0), low, bronze, 1.35),
    ...held([[taper(V(-0.12, 0, 0), V(0.16, 0, 0), 0.021, 0.021, 9), ['#3a2a1c', 0.6, 0, 0, 1]], [ball(0.032, -0.13, 0, 0, [1, 1, 1], 10), GOLD], [taper(V(0.13, 0, 0), V(0.2, 0, 0), 0.028, 0.03, 8), GOLD],
      [blade([[0.17, -0.022], [0.3, -0.02], [0.4, -0.085], [0.55, -0.12], [0.7, -0.09], [0.8, 0.0], [0.83, 0.07], [0.74, 0.03], [0.62, -0.015], [0.5, -0.015], [0.4, 0.03], [0.3, 0.032], [0.17, 0.022]], 0.012, 0.014), ['#b08a4a', 0.26, 0.95, 0, 0.4]]], posed(0.285, 0.82, -0.405, 1.12)));
  return parts;
}

/** The same guard, if the statue were never of a man: hunched, on arms as long as it is tall, with the sand running out of it. */
function colossus(): Part[] {
  const [stone, bronze, blue, eye] = [SAND, BRONZE, LAPIS, SPIRIT];
  const parts: Part[] = [
    // A back like a hill, and hardly any waist.
    [worn(loft([[-0.02, 0.58, 0, 0.17, 0.15], [-0.04, 0.72, 0, 0.18, 0.15], [-0.05, 0.92, 0, 0.26, 0.21], [-0.08, 1.14, 0, 0.36, 0.27], [-0.13, 1.32, 0, 0.3, 0.22], [-0.14, 1.42, 0, 0.16, 0.12]], { sides: 26, fine: 4, shape: (a, t) => 1 + 0.03 * Math.cos(2 * a) + 0.015 * Math.sin(a * 7 + t * 9) })), stone],
    // Ribs, cut as if by a mason who had only heard of them.
    ...range(4).flatMap((i): Part[] => both((s): Part[] => [[tube(range(6).map((k) => { const a = 0.22 + k * 0.22; const y = 1.08 - i * 0.085; const [w, d] = [0.335 - i * 0.03, 0.255 - i * 0.02]; return V(-0.068 + Math.cos(a) * d, y - k * 0.012, Math.sin(a) * w * s); }), 0.018, 0.008, 6), stone]])).map(([g, m]): Part => [worn(g), m]),
    // Blocks along the spine, some missing.
    ...range(6).filter((i) => i !== 3).map((i): Part => [worn(slab(0.12, 0.09, 0.15 - i * 0.012, -0.32 + i * 0.03 + (i === 0 ? 0.03 : 0), 1.34 - i * 0.125, 0, 0.02).rotateZ(0)), stone]),
    ...range(4).map((i): Part => [loft([[0.02 - i * 0.012, 1.36 - i * 0.045, 0, 0.15 + i * 0.062, 0.14 + i * 0.042], [0.015 - i * 0.012, 1.32 - i * 0.047, 0, 0.2 + i * 0.058, 0.175 + i * 0.038]], { sides: 32, fine: 1, ends: 'flat' }), i % 2 ? bronze : blue]),
    ...girdle(0.67, 0.205, 0.178, bronze, bronze, 0.06),
    [paint(sheet((u, v) => V(0.165 + v * 0.05, 0.66 - v * 0.44, (u - 0.5) * (0.17 + v * 0.08)), 5, 7, 0.02), '#1f4f9a', ['#c9b27c', (p) => (Math.sin(p.y * 80) > 0.55 ? 1 : 0)]), blue],
    // What moves it, seen through the cracks.
    ...[[V(0.19, 1.02, 0.1), V(0.205, 0.95, 0.05), V(0.17, 0.9, 0.09), V(0.165, 0.82, 0.03)], [V(-0.3, 1.2, 0.18), V(-0.29, 1.08, 0.22), V(-0.25, 0.98, 0.15)], [V(0.12, 1.06, -0.24), V(0.13, 0.98, -0.2), V(0.12, 0.93, -0.22)]].map((line): Part => [tube(line, 0.014, 0.005, 5), glow(eye, 1.6)]),
  ];
  parts.push(...pin(move(jackal(), new Matrix4().makeTranslation(0.2, 1.36, 0).multiply(new Matrix4().makeRotationZ(-0.12)).multiply(new Matrix4().makeScale(1.42, 1.3, 1.42)).multiply(new Matrix4().makeTranslation(-0.02, -1.35, 0))), V(0.3, 1.22, 0)));
  parts.push(...both((s): Part[] => {
    // A dog's back legs, with the heel off the floor.
    const legs: Part[] = [
      [worn(loft([[0.0, 0.62, 0.14 * s, 0.1, 0.12], [0.07, 0.48, 0.18 * s, 0.105, 0.125], [0.1, 0.37, 0.2 * s, 0.075, 0.08], [-0.02, 0.28, 0.2 * s, 0.058, 0.06], [-0.1, 0.2, 0.2 * s, 0.05, 0.05], [-0.04, 0.1, 0.2 * s, 0.048, 0.05]], { sides: 13, fine: 4 })), stone],
      [worn(loft([[-0.05, 0.06, 0.2 * s, 0.055, 0.05], [0.06, 0.06, 0.205 * s, 0.08, 0.055], [0.16, 0.045, 0.21 * s, 0.075, 0.04]], { sides: 12, fine: 2 })), stone], ...range(3).map((i): Part => [taper(V(0.2, 0.05, (0.21 + (i - 1) * 0.048) * s), V(0.27, 0.012, (0.21 + (i - 1) * 0.054) * s), 0.021, 0.004, 6), bronze]),
      [loft([[-0.09, 0.225, 0.2 * s, 0.062, 0.062], [-0.055, 0.13, 0.2 * s, 0.06, 0.062]], { sides: 13, fine: 1, ends: 'flat' }), bronze],
    ];
    const [shoulder, elbow, wrist] = [V(-0.05, 1.22, 0.44 * s), V(-0.02, 0.76, 0.62 * s), V(0.2, 0.34, 0.6 * s)];
    const arms: Part[] = [
      [worn(ball(0.18, shoulder.x, shoulder.y, shoulder.z, [1, 0.95, 0.95], 18)), stone], ...range(3).map((i): Part => [new SphereGeometry(0.205 - i * 0.006, 20, 7, 0, Math.PI * 2, 0, 1.25 - i * 0.1).scale(1.02, 0.95, 1).rotateX((0.35 + i * 0.3) * s).translate(shoulder.x, shoulder.y + 0.012 - i * 0.03, shoulder.z + 0.02 * s), i === 1 ? blue : bronze]),
      [worn(loft([[-0.05, 1.12, 0.52 * s, 0.115], [-0.05, 0.94, 0.59 * s, 0.12], [elbow.x, elbow.y, elbow.z, 0.088], [0.08, 0.58, 0.625 * s, 0.13], [wrist.x, wrist.y, wrist.z, 0.09]], { sides: 15, fine: 4, shape: (a, t) => 1 + 0.02 * Math.sin(a * 6 + t * 8) })), stone],
      [loft([[0.06, 0.62, 0.624 * s, 0.142], [0.18, 0.4, 0.606 * s, 0.115]], { sides: 18, fine: 6, ends: 'flat', shape: (_, t) => 1 + 0.05 * ((t * 4) % 1) }), bronze],
      // Fists it walks on.
      [worn(slab(0.24, 0.2, 0.24, 0.25, 0.2, 0.6 * s, 0.05)), stone], ...range(4).map((i): Part => [worn(slab(0.12, 0.15, 0.052, 0.34, 0.12, (0.6 + (i - 1.5) * 0.06) * s, 0.02)), stone]), [worn(slab(0.13, 0.08, 0.07, 0.29, 0.24, 0.46 * s, 0.025)), stone],
      [tube([V(-0.02, 0.96, 0.71 * s), V(0.03, 0.88, 0.73 * s), V(-0.03, 0.8, 0.715 * s)], 0.013, 0.005, 5), glow(eye, 1.6)],
    ];
    return [...legs, ...arms];
  }));
  // Its shield is the door of the tomb, torn off and strapped to one arm.
  const [X, Y, Z] = [0.47, 0.62, 0.5];
  const door: Part[] = [
    [worn(slab(0.09, 1.02, 0.56, 0, 0, 0, 0.03)), stone], ...[0.47, -0.47].map((y): Part => [slab(0.115, 0.07, 0.6, 0, y, 0, 0.015), bronze]), ...[0.26, -0.26].map((z): Part => [slab(0.112, 0.9, 0.05, 0, 0, z, 0.012), bronze]),
    [ball(0.075, 0.045, 0.2, 0, [0.42, 1, 1.25], 16), glow(eye, 1.5)], [ball(0.036, 0.068, 0.2, 0, [0.42, 1.15, 0.8], 10), ['#06201c', 0.1, 0.2, 0, 0]],
    ...[1, -0.8].map((k): Part => [tube(range(13).map((i) => { const z = (i / 12 - 0.5) * 0.4; return V(0.056, 0.2 + k * 0.105 * Math.cos((z / 0.2) * 1.571), z); }), 0.016, 0.016, 6, 1), bronze]),
    ...range(3).flatMap((r) => range(5).map((i): Part => { const [y, z] = [-0.06 - r * 0.12, (i - 2) * 0.09]; const kind = (i * 5 + r * 3) % 3; return [kind === 0 ? ball(0.022, 0.05, y, z, [0.4, 1, 1], 7) : kind === 1 ? plain(0.02, 0.06, 0.018, 0.05, y, z) : plain(0.02, 0.018, 0.058, 0.05, y, z), r % 2 ? blue : bronze]; })),
  ];
  parts.push(...pin(move(door, new Matrix4().makeTranslation(X, Y, Z).multiply(new Matrix4().makeRotationY(0.22)).multiply(new Matrix4().makeRotationZ(0.06))), V(0.3, 0.45, 0.6)));
  // Sand, running out of it as it has for four thousand years.
  const grains: Stuff = ['#d8b878', 0.95, 0, 0, 1.8];
  for (const [x, y, z, r] of [[-0.02, 0.78, -0.7, 0.02], [0.21, 0.88, 0.1, 0.016], [-0.29, 1.0, 0.2, 0.018]] as const) parts.push([loft([[x, y, z, r * 0.7], [x + 0.01, y * 0.55, z, r], [x, 0.03, z, r * 1.3]], { sides: 7, fine: 5, shape: (a, t) => 1 + 0.25 * Math.sin(t * 40 + a * 3) }), grains], [loft([[x, 0.0, z, r * 6], [x, 0.03, z, r * 3.4], [x, 0.06, z, r * 0.8]], { sides: 12, fine: 2 }), grains]);
  return parts;
}

/** How far the shell is from the middle, and the height of its two ends. */
const EGG = { low: 0.3, high: 1.7, wide: 0.45 };
const sides = (make: (s: number) => Bump[]): Bump[] => [...make(1), ...make(-1)];
const eggAt = (y: number, a: number, out = 0): Vector3 => {
  const u = Math.min(1, Math.max(-1, ((y - EGG.low) / (EGG.high - EGG.low)) * 2 - 1));
  const r = EGG.wide * Math.sqrt(1 - u * u) * (1 - 0.2 * u) + out;
  return V(Math.cos(a) * r, y, Math.sin(a) * r);
};
/** One of two enormous eggs, hatched from the same nest and dressed for the same circus. Heads boils over, tails froze solid. */
function twin(heads: boolean): Part[] {
  const main: Stuff = heads ? ['#a8231c', 0.6, 0, 0, 0.8] : ['#1c3f7a', 0.6, 0, 0, 0.8];
  const second: Stuff = heads ? ['#e2b23a', 0.5, 0.1, 0, 0.7] : ['#d9dfe6', 0.5, 0.1, 0, 0.7];
  const legs: Stuff = heads ? ['#d8c9a4', 0.8, 0, 0, 0.8] : ['#20242c', 0.8, 0, 0, 0.8];
  const boots: Stuff = ['#120f10', 0.2, 0.1, 0, 0.4];
  const metal: Stuff = heads ? GOLD : ['#b9c2cc', 0.25, 0.95, 0, 0.3];
  const glove: Stuff = ['#e9e4d8', 0.7, 0, 0, 0.9];
  const light = heads ? '#ff6a1a' : '#2aa8ff';
  const shell = heads ? '#dcb98c' : '#8fb4c8';
  const own = heads ? 1 : -1;
  // The top is broken off, all round in points.
  const rim = (a: number) => 1.53 + 0.05 * Math.abs(((a * own * 3.5) / Math.PI + 40) % 2 - 1) + 0.035 * Math.sin(a * 2 + own) + 0.02 * Math.sin(a * 7);
  const freckles = range(46).map((i) => eggAt(0.75 + ((i * 0.618) % 1) * 0.72, i * 2.4 + own));
  const egg = lump([1, 1, 1], [], { around: 64, up: 46, front: 1.15 });
  const at = egg.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const a = Math.atan2(at.getZ(i), at.getX(i));
    const y = EGG.low + ((at.getY(i) + 1) / 2) * (EGG.high - EGG.low);
    const edge = rim(a);
    const p = y <= edge ? eggAt(y, a) : eggAt(edge, a).multiply(V(1 - (y - edge) * 4.5, 1, 1 - (y - edge) * 4.5));
    if (y > edge) p.y = edge - (y - edge) * 0.9;
    at.setXYZ(i, p.x, p.y, p.z);
  }
  // Cheeks, the bags under the eyes, a chin, and a grin pressed in from ear to ear, if it had ears.
  const mouth = (z: number) => 1.075 + z * z * 2.6;
  push(egg, [...sides((s) => [[0.33, 1.13, 0.21 * s, 0.075, 0.035], [0.37, 1.29, 0.12 * s, 0.08, -0.03], [0.37, 1.385, 0.12 * s, 0.05, 0.03]]), [0.44, 0.99, 0, 0.08, 0.022]]);
  paint(egg, shell,
    ['#8d6a4c', (p) => (freckles.some((f) => f.distanceToSquared(p) < 0.0007) ? 0.55 : 0)],
    [heads ? '#c2452f' : '#5a7fc0', (p) => 0.55 * Math.max(near(0.36, 1.13, 0.21, 0.1)(p), near(0.36, 1.13, -0.21, 0.1)(p))],
    ['#3a1c16', (p) => 0.6 * Math.max(near(0.37, 1.28, 0.12, 0.1)(p), near(0.37, 1.28, -0.12, 0.1)(p))],
    [heads ? '#3a0f06' : '#17364f', (p) => (p.y > 1.4 && Math.hypot(p.x, p.z) < eggAt(p.y, 0).x - 0.03 ? 0.9 : 0)]);
  const parts: Part[] = [[egg, ['#fff', 0.42, 0, 0, 0.5]]];
  // The mouth: a dark crescent, with far too many teeth.
  const lip = (z: number, up: number) => eggAt(mouth(z) + up, Math.asin(Math.min(0.99, z / 0.42)), 0.012);
  parts.push([loft(range(9).map((i): Ring => { const z = (i - 4) * 0.048; const p = lip(z, 0); return [p.x - 0.012, p.y, p.z, 0.012, 0.034 * Math.sqrt(1.03 - (z / 0.195) ** 2) + 0.002]; }), { sides: 10, fine: 2 }), ['#2a0b0a', 0.4, 0, 0, 0.3]],
    ...range(9).flatMap((i): Part[] => [0.013, -0.015].map((up): Part => { const z = (i - 4) * 0.036; const p = lip(z, up * (1 - (z / 0.2) ** 2)); return [slab(0.018, 0.025, 0.031, p.x + 0.008, p.y, p.z, 0.007), i === 6 && up > 0 ? metal : ['#d9cda6', 0.3, 0, 0, 0.2]]; })),
    [ball(0.062, 0.45, 1.215, 0, [1, 0.92, 1.05], 14), [heads ? '#c9482c' : '#4f7fc4', 0.45, 0, 0, 0.6]]);
  parts.push(...both((s): Part[] => {
    const eye = eggAt(1.3, 0.3 * s, -0.022);
    return [
      [ball(0.07, eye.x, eye.y, eye.z, [0.85, 1.05, 1], 14), ['#e6dfcf', 0.1, 0, 0, 0]],
      // Heads looks at you with one good eye, tails with the other.
      ...(s === own ? [[ball(0.03, eye.x + 0.052, eye.y - 0.004, eye.z - 0.006 * s, [0.5, 1, 1], 11), glow(light, 3)] as Part, [ball(0.013, eye.x + 0.066, eye.y - 0.004, eye.z - 0.006 * s, [0.5, 1, 1], 8), ['#0a0605', 0.05, 0, 0, 0]] as Part] : [[ball(0.021, eye.x + 0.054, eye.y - 0.004, eye.z - 0.008 * s, [0.5, 1, 1], 9), ['#120c0a', 0.05, 0, 0, 0]] as Part]),
      [new SphereGeometry(0.077, 14, 6, 0, Math.PI * 2, 0, 1.25).scale(0.9, 1.05, 1.02).rotateX(0.3 * s).rotateZ(-0.42).translate(eye.x, eye.y, eye.z), [shell, 0.5, 0, 0, 0.5]],
      // Brows and half a moustache.
      [loft([[eye.x + 0.075, 1.355, 0.035 * s, 0.014, 0.018], [eye.x + 0.06, 1.395, 0.12 * s, 0.026, 0.02], [eye.x - 0.02, 1.425, 0.215 * s, 0.006]], { sides: 9, shape: (a, t) => 1 + 0.1 * Math.sin(a * 5 + t * 9) }), [heads ? '#4a100c' : '#16202e', 0.8, 0, 0, 1.4]],
      [loft([[0.475, 1.163, 0.004 * s, 0.014, 0.017], [0.46, 1.148, 0.07 * s, 0.027, 0.022], [0.405, 1.15, 0.16 * s, 0.018], [0.37, 1.2, 0.235 * s, 0.011], [0.375, 1.262, 0.25 * s, 0.006], [0.395, 1.275, 0.222 * s, 0.002]], { sides: 9, fine: 4 }), [heads ? '#4a100c' : '#16202e', 0.8, 0, 0, 1.4]],
    ];
  }));
  // What is inside: a yolk on the boil, or a block of ice.
  if (heads) {
    parts.push([ball(0.215, 0, 1.45, 0, [1, 0.5, 1], 16), glow('#ff8a1e', 2.2)],
      ...range(13).map((i): Part => { const a = i * 2.4; const r = i ? 0.06 + (i % 3) * 0.05 : 0; const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]; const tall = 0.36 - r * 1.2 + (i % 4) * 0.03; return [paint(loft([[x, 1.48, z, 0.055], [x * 1.25 + 0.015, 1.48 + tall * 0.45, z * 1.25, 0.045], [x * 1.1 - 0.05, 1.48 + tall, z * 1.35, 0.002]], { sides: 7, fine: 2 }), '#ffa01e', ['#c81e08', (p) => (p.y - 1.5) * 4.5]), ['#fff', 0.5, 0, 0.9, 0.8]]; }),
      // It ran over the edge, twice.
      ...[-0.75, 2.2].map((a): Part => [loft([1.56, 1.5, 1.4, 1.31].map((y, i): Ring => { const p = eggAt(y, a + i * 0.03, 0.004); return [p.x, p.y, p.z, [0.05, 0.036, 0.026, 0.036][i]!, 0.018]; }), { sides: 9 }), glow('#ff9a22', 1.4)]));
  } else {
    parts.push([ball(0.24, 0, 1.46, 0, [1, 0.42, 1], 12), ['#9fdcf5', 0.08, 0.1, 0.35, 0.4]],
      ...range(11).map((i): Part => { const a = i * 2.4; const r = i ? 0.08 + (i % 3) * 0.045 : 0; const from = V(Math.cos(a) * r, 1.44, Math.sin(a) * r); const way = V(Math.cos(a) * r * 2.4 - 0.05, 0.44 - r * 0.8 + (i % 4) * 0.035, Math.sin(a) * r * 2.4); const tip = from.clone().add(way); const mid = from.clone().addScaledVector(way, 0.62); return [loft([[from.x, from.y, from.z, 0.05], [mid.x, mid.y, mid.z, 0.046], [tip.x, tip.y, tip.z, 0.003]], { sides: 7, fine: 1, ends: 'flat' }), ['#7fcdf2', 0.06, 0.1, 0.25, 0.2]]; }),
      ...[-0.6, 0.55, 1.9, 2.9].map((a, i): Part => { const p = eggAt(1.52, a, 0.006); return [taper(p, V(p.x * 1.12, 1.42 - (i % 2) * 0.06, p.z * 1.12), 0.026, 0.002, 6), ['#7fcdf2', 0.06, 0.1, 0.25, 0.2]]; }));
  }
  // Old cracks, and the staples and plates that hold them shut.
  const crack = (points: [number, number][], thick = 0.006): Part => [tube(points.map(([y, a]) => eggAt(y, a, -0.001)), thick, 0.002, 4, 1), ['#33201a', 0.8, 0, 0, 0.5]];
  parts.push(crack([[1.55, 0.75 * own], [1.47, 0.62 * own], [1.42, 0.8 * own], [1.33, 0.72 * own], [1.27, 0.9 * own]]), crack([[1.42, 0.8 * own], [1.39, 1.0 * own], [1.31, 1.08 * own]]),
    crack([[1.52, 2.6 * own], [1.36, 2.42 * own], [1.28, 2.65 * own], [1.12, 2.5 * own]], 0.009), crack([[1.52, -1.6 * own], [1.4, -1.75 * own], [1.3, -1.58 * own], [1.18, -1.7 * own]], 0.008),
    ...range(3).map((i): Part => { const y = 1.24 + i * 0.09; const a = -1.67 * own; return [tube([eggAt(y, a - 0.12, -0.005), eggAt(y, a - 0.11, 0.013), eggAt(y + 0.01, a + 0.11, 0.013), eggAt(y + 0.01, a + 0.12, -0.005)], 0.007, 0.007, 5, 1), metal]; }));
  // The coat: buttoned round the middle, tails behind, and a bow under the chin.
  const wrap = (from: number, to: number, gap: number, out: number, stuff: Stuff, waves = 0.006): Part[] => both((s): Part[] => [[sheet((u, v) => {
    const k = s > 0 ? 1 - u : u;
    return eggAt(from + (to - from) * v, (gap * (1.25 - 0.5 * v) + (Math.PI + 0.03 - gap * (1.25 - 0.5 * v)) * k) * s, out + (s > 0 ? 0 : 0.009) + waves * Math.sin(k * 19 + v * 5));
  }, 13, 6, 0.016), stuff]]);
  parts.push([paint(loft([[0, 0.315, 0, 0.12], [0, 0.36, 0, 0.215], [0, 0.44, 0, 0.32], [0, 0.55, 0, 0.405], [0, 0.66, 0, 0.452]], { sides: 30, fine: 2, shape: (a, t) => 1 + 0.012 * Math.sin(a * 9 + t * 8) }), legs[0]), ['#fff', legs[1], 0, 0, 0.8]],
    ...wrap(0.98, 0.62, 0, 0.012, second, 0.003), ...wrap(0.995, 0.6, 0.62, 0.03, main),
    ...both((s): Part[] => [[sheet((u, v) => { const k = s > 0 ? 1 - u : u; const a = (1.75 + 1.32 * k) * s; const p = eggAt(0.64, a, (s > 0 ? 0.03 : 0.038) + v * 0.1); return V(p.x * (1 + v * 0.1), 0.64 - v * (heads ? 0.44 : 0.3) * (0.55 + 0.45 * k), p.z * (1 - v * 0.12) + 0.01 * Math.sin(u * 14) * v); }, 8, 5, 0.016), main]]),
    [loft(range(25).map((i): Ring => { const p = eggAt(0.655, (i / 24) * Math.PI * 2, 0.034); return [p.x, p.y, p.z, 0.014, 0.04]; }), { sides: 7, fine: 1 }), second],
    // The coin on the belt, with their own side showing.
    [taper(V(0.475, 0.655, 0), V(0.51, 0.655, 0), 0.078, 0.078, 22), metal], ...(heads ? [[ball(0.042, 0.51, 0.66, 0, [0.4, 1.15, 0.85], 10), metal] as Part] : range(4).map((i): Part => [tube([V(0.515, 0.61, 0), V(0.515, 0.655, (i - 1.5) * 0.024), V(0.512, 0.705, (i - 1.5) * 0.042)], 0.009, 0.004, 5), metal])),
    ...range(3).flatMap((i): Part[] => both((s): Part[] => { const y = 0.915 - i * 0.075; return [[tube([0.36, 0.6, 0.85].map((a) => eggAt(y, a * s, 0.044)), 0.01, 0.01, 5, 2), metal], [ball(0.019, ...(eggAt(y, 0.34 * s, 0.048).toArray() as [number, number, number]), [1, 1, 1], 7), metal]]; })),
    ...both((s): Part[] => [[loft([[0.475, 0.985, 0.01 * s, 0.022, 0.02], [0.47, 0.985, 0.075 * s, 0.05, 0.026], [0.445, 0.985, 0.15 * s, 0.062, 0.022]], { sides: 10, fine: 2 }), second]]), [ball(0.032, 0.485, 0.985, 0, [0.9, 1.1, 0.9], 9), metal]);
  // Short legs in very shiny boots.
  parts.push(...both((s): Part[] => [
    [loft([[0, 0.42, 0.15 * s, 0.115], [0.01, 0.29, 0.17 * s, 0.1], [0, 0.2, 0.18 * s, 0.075]], { sides: 13, fine: 3, shape: (a, t) => 1 + 0.05 * Math.sin(t * 26 + Math.sin(a)) }), legs],
    [loft([[-0.01, 0.05, 0.19 * s, 0.07], [-0.005, 0.14, 0.185 * s, 0.078], [0.005, 0.23, 0.18 * s, 0.093]], { sides: 13, fine: 2, ends: 'flat' }), boots],
    [loft([[-0.07, 0.055, 0.19 * s, 0.055, 0.045], [0.02, 0.07, 0.195 * s, 0.07, 0.062], [0.12, 0.068, 0.21 * s, 0.08, 0.06], [0.2, 0.062, 0.22 * s, 0.062, 0.05]], { sides: 13, fine: 3 }), boots],
    [slab(0.36, 0.026, 0.15, 0.06, 0.013, 0.202 * s, 0.012), ['#0f0d0c', 0.9, 0, 0, 0.5]],
    [slab(0.085, 0.018, 0.115, 0.11, 0.128, 0.208 * s, 0.006), metal],
  ]));
  // Long thin arms with big gloves. Each carries one of a pair of clubs, in the hand the other does not.
  parts.push(...both((s): Part[] => {
    const armed = s === own;
    const from = V(0.02, 0.93, 0.42 * s);
    const elbow = armed ? V(0.08, 0.76, 0.62 * s) : V(0.02, 0.72, 0.6 * s);
    const wrist = armed ? V(0.36, 0.86, 0.6 * s) : V(0.3, 0.7, 0.54 * s);
    const way = armed ? V(0.3, 1, 0.12 * s) : V(0.1, 1, -0.3 * s);
    const grip = wrist.clone().add(wrist.clone().sub(elbow).normalize().multiplyScalar(0.075));
    const list: Part[] = [...sleeve(from, elbow, wrist, main, { size: 1.12 }), ...fist(grip, way, elbow, glove, 1.65), [taper(wrist.clone().lerp(elbow, 0.25), wrist.clone().lerp(elbow, -0.05), 0.066, 0.058, 13), second],
      [ball(0.105, 0.0, 0.965, 0.425 * s, [1.05, 0.62, 1], 12), metal], ...range(8).map((i): Part => { const a = -1.4 + (i / 7) * 2.8; const p = V(Math.sin(a) * 0.105, 0.955, (0.435 + Math.cos(a) * 0.095) * s); return [taper(p, p.clone().add(V(0, -0.085, 0.014 * s)), 0.013, 0.01, 5), second]; })];
    if (!armed) return [...list, [loft(range(9).map((i): Ring => { const a = (i / 8) * Math.PI * 2; return [grip.x + 0.06 + Math.cos(a) * 0.012, grip.y + Math.cos(a) * 0.065, grip.z + Math.sin(a) * 0.055, 0.014]; }), { sides: 6, fine: 1 }), metal]];
    const club: Part[] = [
      [taper(V(-0.17, 0, 0), V(0.34, 0, 0), 0.02, 0.024, 10), ['#2a1a14', 0.4, 0, 0, 0.7]], ...[-0.17, 0.09, 0.31].map((x): Part => [ball(0.032, x, 0, 0, [0.7, 1, 1], 10), metal]),
      ...(heads
        ? [[ball(0.1, 0.44, 0, 0, [1.1, 1, 1], 14), metal] as Part, ...range(12).map((i): Part => { const a = i * 2.4; const c = 0.8 - (i / 11) * 1.4; const r = Math.sqrt(1 - c * c); const o = V(c, Math.cos(a) * r, Math.sin(a) * r); const p = V(0.44, 0, 0); return [taper(p.clone().addScaledVector(o, 0.09), p.clone().addScaledVector(o, 0.175), 0.022, 0.002, 6), GOLD]; }), [taper(V(0.415, 0, 0), V(0.465, 0, 0), 0.107, 0.107, 18), glow(light, 1.2)] as Part]
        : [[loft([[0.36, 0, 0, 0.05, 0.05], [0.4, 0, 0, 0.085, 0.085], [0.52, 0, 0, 0.095, 0.095], [0.57, 0, 0, 0.06, 0.06]], { sides: 8, fine: 1, ends: 'flat' }), metal] as Part, ...range(4).map((i): Part => [taper(V(0.46, Math.cos(i * 1.571) * 0.09, Math.sin(i * 1.571) * 0.09), V(0.48, Math.cos(i * 1.571) * 0.2, Math.sin(i * 1.571) * 0.2), 0.036, 0.003, 4), metal]), [loft([[0.44, 0, 0, 0.101], [0.48, 0, 0, 0.101]], { sides: 8, fine: 1, ends: 'flat' }), glow(light, 1.2)] as Part]),
    ];
    const lined = V(way.x, way.y, way.z).normalize();
    const z = V(0, 0, 1).addScaledVector(lined, -lined.z).normalize();
    return [...list, ...held(club, new Matrix4().makeBasis(lined, z.clone().cross(lined), z).setPosition(grip))];
  }));
  return parts;
}

/** Thirty years at the same forge, and he would like a word about the noise. */
function foreman(): Part[] {
  const skin = '#c08a6c';
  const hide: Stuff = [skin, 0.55, 0, 0, 1.1];
  const [belly, chest] = [1.66, 1.62];
  const body = skinAt(belly, chest);
  const shirt: Stuff = ['#7d93a0', 0.9, 0, 0, 1.2];
  const apron: Stuff = ['#fff', 0.7, 0, 0, 1.3];
  const iron: Stuff = ['#3a3c40', 0.45, 0.85, 0, 0.9];
  const parts: Part[] = [
    ...figure({ trousers: ['#2f3a4a', 0.9, 0, 0, 1.3], boots: ['#33200f', 0.6, 0, 0, 1.2], shirt, belly, chest, legs: 1.3, shaft: 0.3, belt: null }),
    neck(skin, 1.8), ...head({ skin, hair: '#6a2c14', jaw: 1.7, nose: 1.6, angry: 1.4, moustache: 'walrus', beard: 0.13, wild: 0.9, stubble: 0.3 }),
    // A flat cap, and goggles pushed up on it.
    [loft([[0.01, 1.415, 0, 0.114, 0.125], [0.01, 1.455, 0, 0.13, 0.142], [-0.005, 1.49, 0, 0.105, 0.115], [-0.01, 1.505, 0, 0.03, 0.035]], { sides: 22, fine: 3, shape: (a) => 1 + 0.02 * Math.sin(a * 8) }), ['#4a4438', 0.95, 0, 0, 1.4]],
    [sheet((u, v) => { const a = (u - 0.5) * 2.1; const r = 0.12 + v * 0.07 * Math.cos(a * 0.9); return V(0.02 + Math.cos(a) * r, 1.43 - v * 0.018, Math.sin(a) * r * 0.95); }, 12, 3, 0.014), ['#4a4438', 0.95, 0, 0, 1.4]],
    [tube(range(15).map((i) => { const a = (i / 14) * Math.PI * 2; return V(0.01 + Math.cos(a) * 0.142, 1.462, Math.sin(a) * 0.13); }), 0.011, 0.011, 5), LEATHER],
    ...both((s): Part[] => [[taper(V(0.125, 1.468, 0.044 * s), V(0.168, 1.48, 0.05 * s), 0.042, 0.038, 14), GOLD], [ball(0.031, 0.163, 1.479, 0.0495 * s, [0.4, 1, 1], 11), ['#1d3a30', 0.04, 0.5, 0, 0]]]),
  ];
  // The apron: one hide, burnt and patched, from the chest to the shins.
  const front = sheet((u, v) => {
    const y = 1.1 - v * 0.78;
    const a = (u - 0.5) * 2 * (v < 0.28 ? 0.62 + v * 2.2 : 1.24);
    const out = 0.03 + Math.max(0, 0.72 - y) * 0.22 + 0.012 * Math.sin(u * 15 + 1) * v;
    const p = body(Math.max(y, 0.68), a, out);
    p.y = y - (v > 0.95 ? 0.012 * Math.sin(u * 30) : 0);
    return p;
  }, 18, 16, 0.018);
  parts.push([paint(front, '#5c3a22', ['#22140c', (p) => 0.8 - (p.y - 0.3) * 1.8], ['#1a100a', (p) => 1.4 * near(0.26, 0.62, -0.13, 0.1)(p)], ['#1a100a', (p) => 1.3 * near(0.2, 0.95, 0.1, 0.055)(p)]), apron],
    ...both((s): Part[] => [strap(body, [[1.07, 0.55 * s], [1.13, 0.9 * s], [1.14, 1.9 * s], [1.0, 2.9 * s]], 0.045, LEATHER, 0.024), [ball(0.02, ...(body(1.075, 0.52 * s, 0.045).toArray() as [number, number, number]), [1, 1, 1], 9), GOLD]]),
    strap(body, [[0.8, -3.1], [0.79, -1.2], [0.78, 0], [0.79, 1.2], [0.8, 3.1]], 0.06, LEATHER, 0.05), [slab(0.02, 0.085, 0.1, 0.236, 0.78, 0, 0.008), GOLD]);
  // Tongs and a rag at the belt.
  parts.push(...pin([1, -1].map((k): Part => [tube([V(0.12 + k * 0.012, 0.86, -0.25), V(0.13 - k * 0.012, 0.68, -0.275), V(0.13 - k * 0.028, 0.5, -0.28), V(0.13 + k * 0.004, 0.42, -0.28)], 0.0115, 0.0115, 6), iron]), V(0.12, 0.7, -0.06)), [sheet((u, v) => V(0.14 - u * 0.08, 0.76 - v * 0.2 - 0.02 * Math.sin(u * 5), 0.245 + 0.015 * Math.sin(u * 12 + v * 4)), 4, 4, 0.012), ['#a83a22', 0.9, 0, 0, 1.2]]);
  // Bare forearms like other people's legs. One hand has the hammer.
  const [elbow, wrist] = [V(0.02, 0.86, -0.43), V(0.27, 0.95, -0.38)];
  const rolled = (e: Vector3, w: Vector3, s: number) => sleeve(V(-0.02, 1.08, 0.285 * s), e, w, shirt, { size: 1.72, bare: 0.5, skin: hide });
  const grip = V(0.35, 0.98, -0.39);
  parts.push(...rolled(elbow, wrist, -1), ...fist(grip, V(0.3, 1, 0), elbow, hide, 1.5),
    ...held([[taper(V(-0.24, 0, 0), V(0.5, 0, 0), 0.024, 0.027, 10), ['#6b4a2c', 0.6, 0, 0, 1]], [taper(V(0.42, 0, 0), V(0.6, 0, 0), 0.042, 0.042, 8), iron], [slab(0.19, 0.27, 0.19, 0.51, 0, 0, 0.03), iron],
      ...both((s): Part[] => [[loft([[0.51, 0.12 * s, 0, 0.09], [0.51, 0.165 * s, 0, 0.115], [0.51, 0.2 * s, 0, 0.115]], { sides: 8, fine: 1, ends: 'flat' }), STEEL]]), [slab(0.196, 0.035, 0.196, 0.51, 0.04, 0, 0.01), GOLD]], posed(grip.x, grip.y, grip.z, 1.28)));
  // The other has a barrel on its shoulder, ready to throw.
  const [up, palm] = [V(0.12, 0.98, 0.5), V(0.13, 1.2, 0.49)];
  parts.push(...rolled(up, palm, 1), ...hand(V(0.12, 1.22, 0.49), V(-0.45, 1, 0.05), V(0, 0.2, -1), hide, { size: 1.5, curl: 0.4 }));
  const [bx, by, bz] = [-0.13, 1.33, 0.36];
  const staves = loft([[bx - 0.25, by, bz, 0.115], [bx - 0.12, by, bz, 0.145], [bx + 0.0, by, bz, 0.152], [bx + 0.12, by, bz, 0.145], [bx + 0.25, by, bz, 0.115]], { sides: 28, fine: 2, ends: 'flat', shape: (a) => 1 - 0.03 * (Math.abs(Math.sin(a * 7)) < 0.25 ? 1 : 0) });
  parts.push(...pin([[paint(staves, '#a8331c', ['#4a160c', (p) => (Math.sin(Math.atan2(p.y - by, p.z - bz) * 14) > 0.75 ? 0.8 : 0)]), ['#fff', 0.6, 0.05, 0, 1]], ...[-0.2, -0.07, 0.07, 0.2].map((x): Part => [loft([[bx + x - 0.014, by, bz, 0.133 + (0.2 - Math.abs(x)) * 0.17], [bx + x + 0.014, by, bz, 0.133 + (0.2 - Math.abs(x)) * 0.17]], { sides: 22, fine: 1, ends: 'flat' }), iron]),
    [taper(V(bx + 0.245, by + 0.05, bz), V(bx + 0.275, by + 0.05, bz), 0.028, 0.024, 9), ['#8a6a44', 0.8, 0, 0, 1]], [tube([V(bx + 0.27, by + 0.05, bz), V(bx + 0.33, by + 0.07, bz + 0.01), V(bx + 0.34, by + 0.12, bz)], 0.009, 0.007, 5), ['#cfc4a8', 0.9, 0, 0, 1]], [ball(0.022, bx + 0.342, by + 0.135, bz, [1, 1.3, 1], 8), glow('#ffb02e', 4)]], V(0.12, 1.22, 0.49)));
  // Work under the nails: soot, burns, and a mended elbow.
  parts.push(...range(5).map((i): Part => { const p = elbow.clone().lerp(wrist, 0.35 + i * 0.12).add(V(0, 0.077 - i * 0.004, (i % 2 ? 0.01 : -0.012))); return [ball(0.013, p.x, p.y, p.z, [1.6, 0.35, 1], 7), ['#4a1c12', 0.6, 0, 0, 0.6]]; }));
  return parts;
}

export const bosses: Record<string, Foe> = {
  queen: { build: 'queen', bulk: 1.9, looks: [queen] },
  commander: { build: 'stilts', bulk: 1.35, looks: [commander] },
  warden: { build: 'huge', bulk: 1.5, looks: [warden] },
  twin: { build: 'egg', bulk: 1.45, looks: [() => twin(true), () => twin(false)] },
  foreman: { build: 'huge', bulk: 1.55, looks: [foreman] },
};
/** Shapes to choose from, only to be looked at in `lab`. */
export const ideas: Record<string, Foe> = { colossus: { build: 'brute', bulk: 1.9, looks: [colossus] } };
