/** Pirate ship: crabs, pirates, and the one who carries the cannon. */
import { TorusGeometry } from 'three';
import { both, type Bump, loft, loose, lump, paint, range, type Ring, sheet, slab, step, tube } from './clay';
import type { Foe } from './foes';
import { type Face, figure, fist, head, HEAD, jacket, mop, neck, skinAt, skirts, sleeve, strap } from './folk';
import { ball, blade, GUNMETAL, LEATHER, held, pin, move, type Part, posed, STEEL, type Stuff, taper, V } from './real';

const BRASS: Stuff = ['#b0803a', 0.35, 0.95, 0, 0.5];
const WOOD: Stuff = ['#5c3b22', 0.65, 0, 0, 1];
const IRON: Stuff = ['#2c2e31', 0.5, 0.85, 0, 1];
const barnacle = (x: number, y: number, z: number, r: number): Part => [loft([[x, y - r * 0.4, z, r], [x, y + r * 0.35, z, r * 0.75], [x, y + r * 0.7, z, r * 0.42]], { sides: 7, fine: 1, ends: 'flat', shape: (a) => 1 + 0.16 * Math.sin(a * 5) }), ['#b9b3a0', 0.8, 0, 0, 1.2]];

/** One big claw and one small. The second look has moved into a shell. */
function crab(main: string, dark: string, pale: string, hermit: boolean): Part[] {
  const shell: Stuff = ['#fff', 0.34, 0.05, 0, 1.7];
  const leg: Stuff = ['#fff', 0.4, 0.05, 0, 1.3];
  const hue = (g: ReturnType<typeof loft>, lift = 0) => paint(g, main, [dark, (p) => 0.9 * step(0.34 + lift, 0.5 + lift, p.y) * (0.6 + 0.4 * Math.sin(p.x * 34) * Math.sin(p.z * 30))], [pale, (p) => 0.95 - (p.y - lift) * 4]);
  const parts: Part[] = [];
  if (hermit) {
    parts.push([hue(loft([[-0.2, 0.36, 0, 0.13], [0.02, 0.36, 0, 0.17, 0.12], [0.2, 0.35, 0, 0.15, 0.1], [0.3, 0.33, 0, 0.08, 0.06]], { sides: 18, fine: 3 })), shell]);
    // A turban shell: one long whorl that winds up to a point, leaning back.
    const TURNS = 4.2;
    const wind = (t: number, a: number) => { const f = Math.max(0, t + 0.1) ** 0.75 * TURNS + a / (Math.PI * 2); return f - Math.floor(f); };
    const wide = (t: number) => (t < 0 ? 0.25 * Math.sqrt(Math.max(0, 1 - (t / 0.36) ** 2)) : 0.25 * (1 - t) ** 0.9);
    const TALL = 0.62;
    const turban = sheet((u, v) => {
      const [a, t] = [u * Math.PI * 2, -0.36 + v * 1.36];
      const r = wide(t) * (0.84 + 0.28 * Math.sin(Math.PI * wind(t, a)) ** 0.7);
      return V(Math.cos(a) * r, t * TALL, Math.sin(a) * r);
    }, 26, 40, 0.012);
    paint(turban, '#dcc08a', ['#7a3a22', (p) => { const a = Math.atan2(p.z, p.x); return 0.9 * step(0.25, 0.6, Math.sin(a * 9 + p.y * 14)) * Math.sin(Math.PI * wind(p.y / TALL, a)); }], ['#3a2418', (p) => { const f = wind(p.y / TALL, Math.atan2(p.z, p.x)); return 1.1 - Math.min(f, 1 - f) * 9; }]);
    const lean = posed(-0.13, 0.55, 0, 0.8);
    parts.push([turban.applyMatrix4(lean), ['#fff', 0.35, 0, 0, 1]]);
    // Knobs along the widest turn.
    parts.push(...move(range(8).map((i): Part => { const a = 0.5 + i * 0.7; const y = 0.03 + i * 0.016; const r = wide(y / TALL); return [taper(V(Math.cos(a) * r, y, Math.sin(a) * r), V(Math.cos(a) * (r + 0.1), y + 0.03, Math.sin(a) * (r + 0.1)), 0.04, 0.004, 7), ['#efe0b8', 0.4, 0, 0, 0.8]]; }), lean));
    parts.push(barnacle(-0.04, 0.8, 0.08, 0.034), barnacle(0.0, 0.79, 0.02, 0.026));
  } else {
    const back = lump([0.29, 0.17, 0.43], [
      ...[1, -1].flatMap((s): Bump[] => [[0.1, 0.12, 0.13 * s, 0.09, 0.035], [-0.1, 0.13, 0.17 * s, 0.1, 0.035], [0.02, 0.12, 0.29 * s, 0.07, 0.025]]),
      [-0.08, 0.15, 0, 0.09, 0.03], [0.14, 0.12, 0, 0.06, -0.02],
    ], { around: 34, up: 20, before: (p) => { if (p.y < 0) p.y *= 0.55; p.x *= 1 - 0.35 * p.z * p.z; } }).rotateZ(-0.12).translate(-0.03, 0.38, 0);
    parts.push([hue(back), shell]);
    // Teeth along the front edge.
    parts.push(...both((s) => range(6).map((i): Part => { const z = (0.09 + i * 0.062) * s; const x = 0.255 - z * z * 0.95; return [taper(V(x - 0.03, 0.375, z), V(x + 0.045, 0.385, z * 1.06), 0.026, 0.003, 6), [dark, 0.35, 0, 0, 0.8]]; })));
    parts.push(barnacle(-0.14, 0.54, 0.1, 0.034), barnacle(-0.19, 0.51, 0.04, 0.026), barnacle(-0.06, 0.53, -0.25, 0.03), barnacle(-0.13, 0.5, -0.29, 0.022));
  }
  parts.push(...both((s) => {
    const own: Part[] = [
      // Eyes on stalks.
      [tube([V(0.2, 0.4, 0.075 * s), V(0.27, 0.5, 0.09 * s), V(0.28, 0.58, 0.1 * s)], 0.024, 0.02, 8), [main, 0.4, 0, 0, 1]],
      [ball(0.042, 0.285, 0.61, 0.1 * s, [1, 1.1, 1], 14), ['#e8dcae', 0.1, 0, 0, 0]], [ball(0.024, 0.313, 0.617, 0.104 * s, [0.6, 1.3, 1], 10), ['#0c0907', 0.05, 0, 0, 0]],
      [loft([[0.25, 0.645, 0.085 * s, 0.03, 0.01], [0.29, 0.655, 0.1 * s, 0.045, 0.013], [0.325, 0.64, 0.11 * s, 0.03, 0.008]], { sides: 7 }), [dark, 0.4, 0, 0, 1]],
      // Mouthparts, always busy.
      [tube([V(0.24, 0.35, 0.03 * s), V(0.3, 0.32, 0.05 * s), V(0.32, 0.25, 0.025 * s)], 0.026, 0.008, 7), [pale, 0.4, 0, 0, 1]],
      [tube([V(0.22, 0.42, 0.04 * s), V(0.36, 0.47, 0.1 * s), V(0.47, 0.44, 0.17 * s)], 0.008, 0.002, 5), [dark, 0.4, 0, 0, 0.5]],
    ];
    const places = hermit ? [[0.08, 0.16], [-0.05, 0.02], [-0.16, -0.14]] : [[0.1, 0.18], [0.0, 0.06], [-0.1, -0.08], [-0.19, -0.24]];
    for (const [x, reach] of places as [number, number][]) {
      const w = hermit ? 0.88 : 1;
      own.push([hue(loft([[x, 0.36, 0.2 * s * w, 0.045, 0.055], [x + reach * 0.45, 0.47, 0.42 * s * w, 0.04, 0.055], [x + reach * 0.6, 0.48, 0.47 * s * w, 0.026, 0.034], [x + reach * 0.85, 0.27, 0.57 * s * w, 0.024, 0.04], [x + reach, 0.13, 0.605 * s * w, 0.016, 0.024], [x + reach * 1.15, 0.004, 0.62 * s * w, 0.004]], { sides: 9, fine: 3 }), -0.05), loose(leg)]);
    }
    // Claws: arm, then a fat hand with a fixed finger and a moving one.
    const big = (s > 0) === !hermit ? 1.25 : 0.82;
    const [wx, wy, wz] = [0.38, 0.34, 0.33 * s];
    own.push([hue(loft([[0.12, 0.35, 0.24 * s, 0.05], [0.2, 0.36, 0.42 * s, 0.062], [0.3, 0.35, 0.44 * s, 0.04], [wx, wy, wz, 0.05 * big]], { sides: 10, fine: 4 }), -0.04), leg]);
    const claw: Part[] = [
      [hue(loft([[0, 0, 0, 0.04, 0.045], [0.08, 0.01, 0, 0.075, 0.1], [0.17, 0.005, 0, 0.066, 0.09], [0.25, -0.035, 0, 0.034, 0.045], [0.35, -0.02, 0, 0.022, 0.024], [0.4, 0.015, 0, 0.004]], { sides: 13, fine: 3 }), -0.32), shell],
      [hue(loft([[0.17, 0.06, 0, 0.036, 0.04], [0.25, 0.1, 0, 0.032, 0.036], [0.35, 0.085, 0, 0.022, 0.024], [0.41, 0.035, 0, 0.004]], { sides: 10, fine: 3 }), -0.42), shell],
      ...range(4).map((i): Part => [ball(0.012, 0.25 + i * 0.034, 0.005 - 0.006 * i, 0, [1, 1, 1.4], 6), [pale, 0.4, 0, 0, 0.4]]),
      ...range(3).map((i): Part => [ball(0.014, 0.07 + i * 0.05, 0.1 - i * 0.004, 0, [1, 1, 1], 7), [dark, 0.4, 0, 0, 0.8]]),
    ];
    for (const [g, m] of claw) own.push([g.scale(big, big, big).rotateZ(0.32).rotateY(0.5 * s).translate(wx, wy, wz), m]);
    return own;
  }));
  return parts;
}

/** Three-cornered, worn low. */
function tricorn(felt: Stuff, edge: Stuff): Part[] {
  const brim = (u: number, v: number) => {
    const a = u * Math.PI * 2 + Math.PI;
    const corner = (1 + Math.cos(3 * a)) / 2;
    const r = 0.112 + v * (0.055 + 0.105 * corner);
    return V(0.015 + Math.cos(a) * r * 1.05, 1.425 + v ** 1.3 * (0.115 - 0.1 * corner), Math.sin(a) * r);
  };
  return [
    [loft([[0.012, 1.41, 0, 0.115, 0.13], [0.008, 1.47, 0, 0.108, 0.122], [0.0, 1.52, 0, 0.085, 0.095], [0, 1.535, 0, 0.02]], { sides: 20, fine: 2 }), felt],
    [sheet(brim, 40, 3, 0.013), felt],
    [tube(range(37).map((i) => brim(i / 36, 1)), 0.0085, 0.0085, 5, 1), edge],
  ];
}
/** A cloth tied round the head. */
const bandana = (color: string): Part[] => {
  const cloth: Stuff = [color, 0.8, 0, 0, 1];
  return [
    [loft([[0.018, 1.385, 0, 0.111, 0.128], [0.012, 1.43, 0, 0.111, 0.126], [0.0, 1.48, 0, 0.084, 0.095], [-0.005, 1.505, 0, 0.03, 0.035]], { sides: 22, fine: 3, shape: (a, t) => 1 + 0.025 * Math.sin(a * 7 + t * 9) }), cloth],
    [ball(0.024, -0.115, 1.4, 0.03, [1, 1, 1], 9), cloth],
    ...[[0.05, 0.2], [0.0, 0.15]].map(([z, long]): Part => [sheet((u, v) => V(-0.12 - v * 0.1 + 0.012 * Math.sin(v * 8), 1.4 - v * long!, z! + (u - 0.5) * 0.055 * (0.5 + v) + 0.02 * Math.sin(v * 5)), 2, 5, 0.009), cloth]),
  ];
};
const patch = (): Part[] => [
  [ball(0.034, HEAD.x + 0.102, HEAD.y + 0.01, 0.041, [0.42, 0.95, 1], 12), ['#0f0c0a', 0.5, 0, 0, 0.6]],
  [tube(range(19).map((i) => { const a = (i / 18) * Math.PI * 2; return V(HEAD.x - 0.005 + Math.cos(a) * 0.129, HEAD.y + 0.045 - 0.04 * Math.sin(a), Math.sin(a) * 0.109); }), 0.006, 0.006, 5, 1), ['#0f0c0a', 0.5, 0, 0, 0.4]],
];
const cutlass = (): Part[] => [
  [blade([[0.05, -0.022], [0.3, -0.03], [0.5, -0.005], [0.62, 0.06], [0.5, 0.052], [0.3, 0.026], [0.05, 0.026]], 0.006, 0.01), STEEL],
  [taper(V(-0.08, 0, 0), V(0.045, 0, 0), 0.016, 0.016, 8), LEATHER], [ball(0.022, -0.09, 0, 0, [1, 1, 1], 9), BRASS],
  // A guard like a cup.
  [sheet((u, v) => V(0.045 - 0.13 * v, -0.055 * Math.sin(Math.min(1, v * 1.2) * Math.PI) * 1.0 - 0.002, (u - 0.5) * 0.07 * (1 - 0.5 * v)), 3, 7, 0.008), BRASS],
  [ball(0.045, 0.045, 0, 0, [0.25, 1.1, 1], 12), BRASS],
];
const flintlock = (): Part[] => [
  [loft([[-0.075, -0.075, 0, 0.018, 0.024], [-0.04, -0.03, 0, 0.018, 0.024], [0.03, 0.005, 0, 0.02, 0.026], [0.24, 0.008, 0, 0.016, 0.016]], { sides: 9 }), WOOD],
  [taper(V(0.0, 0.034, 0), V(0.34, 0.034, 0), 0.017, 0.014, 9), GUNMETAL], [taper(V(0.32, 0.034, 0), V(0.365, 0.034, 0), 0.016, 0.026, 10), BRASS],
  [ball(0.027, -0.085, -0.09, 0, [1, 1, 1], 9), BRASS], [slab(0.06, 0.03, 0.014, 0.02, 0.03, -0.024, 0.005), STEEL], [tube([V(0.0, 0.045, -0.02), V(-0.02, 0.075, -0.02), V(0.01, 0.09, -0.02)], 0.008, 0.005, 5), STEEL],
  [new TorusGeometry(0.024, 0.005, 5, 10).translate(0.03, -0.03, 0), BRASS],
];

function pirate(captain: boolean): Part[] {
  const skin = captain ? '#a87350' : '#8a5a3c';
  const hide: Stuff = [skin, 0.62, 0, 0, 0.9];
  const body = skinAt(1, 1);
  if (captain) {
    const coat: Stuff = ['#0f4a50', 0.8, 0, 0, 1.1];
    const shirt: Stuff = ['#cfc6ae', 0.85, 0, 0, 0.9];
    const elbow = V(0.03, 0.87, -0.31);
    const other = V(0.02, 0.86, 0.3);
    return [
      ...figure({ trousers: ['#5a2a22', 0.85, 0, 0, 1], boots: ['#1d1713', 0.45, 0, 0, 0.9], shirt, shaft: 0.36, buckle: BRASS }),
      neck(skin), ...head({ skin, hair: '#1c1310', nose: 1.35, jaw: 1.1, angry: 1.3, gaunt: 0.7, stubble: 0.7, moustache: 'thin', beard: 0.05, wild: 0.8 }), ...patch(),
      mop('#1c1310', 0.1, 1.5), ...tricorn(['#1a1614', 0.85, 0, 0, 1], BRASS),
      ...jacket(body, coat, { gap: 0.5 }), ...skirts(0.76, 0.38, coat, { wide: 0.16, deep: 0.122, flare: 1.42, gap: 0.62, ragged: 0.14 }),
      // Turned-back edges with buttons.
      ...both((s): Part[] => [strap(body, [[1.12, 0.35 * s], [0.95, 0.42 * s], [0.76, 0.52 * s]], 0.05, ['#a23a22', 0.8, 0, 0, 0.8], 0.036), ...range(4).map((i): Part => { const p = body(1.06 - i * 0.085, (0.42 + i * 0.03) * s, 0.044); return [ball(0.0125, p.x, p.y, p.z, [1, 1, 1], 7), BRASS]; })]),
      strap(body, [[0.77, -2.4], [0.77, 0], [0.77, 2.4]], 0.075, ['#a23a22', 0.8, 0, 0, 1.2], 0.02),
      strap(body, [[1.12, -0.7], [0.95, 0.05], [0.8, 0.9]], 0.045, LEATHER, 0.03),
      ...sleeve(V(-0.01, 1.085, -0.19), elbow, V(0.24, 0.93, -0.28), coat, { size: 1.08 }), ...fist(V(0.3, 0.95, -0.27), V(0.6, 1, 0.1), elbow, hide),
      [loft([[0.14, 0.898, -0.295, 0.055], [0.22, 0.922, -0.283, 0.062]], { sides: 12, fine: 1, ends: 'flat' }), ['#a23a22', 0.8, 0, 0, 0.8]],
      ...held(cutlass(), posed(0.3, 0.95, -0.27, 0.95), 'Cutlass'),
      ...sleeve(V(-0.01, 1.085, 0.19), other, V(0.21, 1.05, 0.268), coat, { size: 1.08 }),
      [taper(V(0.13, 0.98, 0.283), V(0.2, 1.045, 0.27), 0.056, 0.06, 12), ['#a23a22', 0.8, 0, 0, 0.8]],
      ...fist(V(0.26, 1.105, 0.265), V(0.9, 0.7, 0.0), other, hide), ...held(flintlock(), posed(0.27, 1.13, 0.265, 0.75), 'Flintlock'),
    ];
  }
  // Stripes, a wooden leg, and a pistol.
  const torso = figure({ trousers: ['#3a4a5c', 0.9, 0, 0, 1.2], boots: ['#1d1713', 0.5, 0, 0, 0.9], shirt: ['#fff', 0.9, 0, 0, 0.9], shaft: 0.3, belt: null, peg: 1 });
  const shirt = torso[torso.length - 1]!;
  const striped = (g: typeof shirt[0]) => paint(g, '#c9bfa6', ['#8e2320', (p) => (Math.sin(p.y * 76) * 2 + 0.5)]);
  striped(shirt[0]);
  const elbow = V(0.05, 0.88, -0.3);
  const other = V(0.02, 0.85, 0.31);
  const cloth: Stuff = ['#fff', 0.9, 0, 0, 0.9];
  const sleeves = [...sleeve(V(-0.01, 1.085, -0.185), elbow, V(0.26, 0.99, -0.22), cloth, { bare: 0.5, skin: hide }), ...sleeve(V(-0.01, 1.085, 0.185), other, V(0.2, 0.9, 0.3), cloth, { bare: 0.5, skin: hide })];
  for (const [g, m] of sleeves) if (m === cloth) striped(g);
  return [
    ...torso, neck(skin, 1.1), ...head({ skin, hair: '#4a2a16', nose: 1.1, jaw: 1.3, angry: 1, beard: 0.09, wild: 1.3, snarl: true }), ...bandana('#23577a'), ...sleeves,
    [new TorusGeometry(0.02, 0.0045, 5, 12).translate(HEAD.x + 0.005, HEAD.y - 0.055, -0.112), BRASS],
    strap(body, [[0.755, -3.1], [0.755, -1], [0.755, 1], [0.755, 3.1]], 0.08, ['#23577a', 0.85, 0, 0, 1.3], 0.016),
    [sheet((u, v) => V(0.03 - 0.02 * v + 0.01 * Math.sin(v * 7), 0.75 - v * 0.24, -0.165 - v * 0.02 + 0 * u).add(V((u - 0.5) * 0.07 * (1 + v * 0.5), 0, 0)), 3, 5, 0.01), ['#23577a', 0.85, 0, 0, 1]],
    strap(body, [[1.1, 0.75], [0.95, -0.1], [0.8, -0.95]], 0.045, LEATHER, 0.018),
    ...range(3).map((i): Part => { const p = body(1.03 - i * 0.075, 0.32 - i * 0.4, 0.045); return [slab(0.045, 0.06, 0.05, p.x, p.y, p.z, 0.012), LEATHER]; }),
    ...fist(V(0.32, 1.02, -0.2), V(0.75, 1, 0.1), elbow, hide), ...held(flintlock(), posed(0.34, 1.05, -0.2, 0.12), 'Flintlock'),
    ...fist(V(0.26, 0.915, 0.295), V(0.25, 1, 0.1), other, hide), ...held([
      [blade([[0.05, -0.016], [0.2, -0.014], [0.27, 0.006], [0.05, 0.02]], 0.005, 0.008), STEEL], [taper(V(-0.06, 0, 0), V(0.05, 0, 0), 0.014, 0.014, 7), WOOD], [slab(0.012, 0.07, 0.03, 0.05, 0, 0, 0.005), BRASS]], posed(0.26, 0.915, 0.295, 1.25), 'Knife'),
  ];
}

/** Drawn at the size of a person. Holds a ship's gun as others hold a barrel of beer. */
function cannoneer(old: boolean): Part[] {
  const skin = old ? '#b07a58' : '#7c4c30';
  const hide: Stuff = [skin, 0.6, 0, 0, 1.1];
  const [belly, chest] = [1.75, 1.42];
  const body = skinAt(belly, chest);
  const vest: Stuff = old ? ['#a8781c', 0.85, 0, 0, 1.2] : ['#7a1f1c', 0.85, 0, 0, 1.2];
  const face: Face = old ? { skin, hair: '#b9b2a4', nose: 1.5, jaw: 1.5, moustache: 'walrus', beard: 0.14, wild: 1.3 } : { skin, hair: '#15100d', nose: 1.2, jaw: 1.55, angry: 1.4, stubble: 0.5, moustache: 'walrus', snarl: true };
  const parts: Part[] = [
    ...figure({ trousers: old ? ['#33475e', 0.9, 0, 0, 1.2] : ['#8d8468', 0.9, 0, 0, 1.2], boots: ['#1a1512', 0.45, 0, 0, 0.9], shirt: old ? ['#c8beA4', 0.9, 0, 0, 1] : hide, belly, chest, legs: 1.28, shaft: 0.3, belt: LEATHER, buckle: BRASS }),
    neck(skin, 1.5), ...head(face),
    ...jacket(body, vest, { gap: 0.75, to: 0.77 }),
    strap(body, [[1.1, -0.7], [0.97, 0.1], [0.82, 0.95]], 0.06, LEATHER, 0.03),
  ];
  if (old) parts.push(...tricorn(['#3a1512', 0.85, 0, 0, 1], ['#c8beA4', 0.7, 0, 0, 0.4]), mop('#b9b2a4', 0.06, 1.6));
  else parts.push(...bandana('#b38a1e'), [new TorusGeometry(0.024, 0.006, 5, 12).translate(HEAD.x + 0.005, HEAD.y - 0.06, 0.112), BRASS]);
  // Iron shot on the strap, and a powder horn.
  for (let i = 0; i < 4; i++) { const p = body(1.05 - i * 0.075, -0.42 + i * 0.38, 0.07); parts.push([ball(0.04, p.x, p.y, p.z, [1, 1, 1], 11), IRON], [ball(0.043, p.x - 0.008, p.y, p.z, [0.75, 0.35, 1.02], 9), LEATHER]); }
  parts.push([loft([[0.02, 0.7, -0.3, 0.05], [0.09, 0.66, -0.31, 0.04], [0.16, 0.7, -0.3, 0.022], [0.19, 0.76, -0.29, 0.008]], { sides: 9 }), ['#cbbd98', 0.4, 0, 0, 0.7]]);
  // The gun: rings, a flared mouth, and a rope sling.
  const gun = ([[-0.42, 0.035], [-0.385, 0.05], [-0.36, 0.03], [-0.34, 0.1], [-0.28, 0.125], [-0.25, 0.115], [0, 0.103], [0.03, 0.118], [0.06, 0.1], [0.36, 0.084], [0.4, 0.1], [0.46, 0.112], [0.48, 0.1]] as const).map(([x, r]): Ring => [x, 0, 0, r]);
  const cannon: Part[] = [
    [loft(gun, { sides: 20, fine: 2, ends: 'flat' }), old ? BRASS : IRON], [taper(V(0.4, 0, 0), V(0.485, 0, 0), 0.066, 0.068, 14), ['#050505', 1, 0, 0, 0]],
    [taper(V(0.0, 0, -0.15), V(0.0, 0, 0.15), 0.034, 0.034, 10), IRON],
    ...[-0.2, 0.2].map((x): Part => [loft([[x, 0, 0, 0.123], [x + 0.03, 0, 0, 0.123]], { sides: 18, fine: 1, ends: 'flat' }), old ? IRON : BRASS]),
    // Its fuse, lit.
    [tube([V(-0.27, 0.12, 0), V(-0.29, 0.18, 0.01), V(-0.32, 0.2, 0.02)], 0.009, 0.007, 5), ['#c8beA4', 0.9, 0, 0, 1]], [ball(0.02, -0.325, 0.205, 0.02, [1, 1, 1], 8), ['#ff9a2e', 0.4, 0, 2, 0]],
  ];
  const [gx, gy, gz] = [0.2, 0.86, 0.3];
  parts.push(...held(cannon, posed(gx, gy, gz, 0.06), old ? 'Brass cannon' : 'Iron cannon'));
  parts.push([tube([V(-0.05, 0.85, 0.42), V(-0.06, 1.0, 0.36), V(-0.04, 1.17, 0.17), V(-0.1, 1.17, 0), V(-0.17, 1.0, -0.05), V(-0.21, 0.88, 0.12), V(-0.05, 0.75, 0.26)], 0.018, 0.018, 7, 4), ['#b59a68', 0.9, 0, 0, 1.6]]);
  const [near1, far1] = [V(-0.1, 0.93, 0.44), V(0.2, 0.96, -0.24)];
  const cloth: Stuff = old ? ['#c8beA4', 0.9, 0, 0, 1] : hide;
  parts.push(...sleeve(V(-0.02, 1.1, 0.25), near1, V(0.02, 0.77, 0.42), cloth, old ? { size: 1.5, bare: 0.5, skin: hide } : { size: 1.45 }), ...pin(fist(V(0.06, 0.735, 0.36), V(1, 0.05, 0), near1, hide, 1.3), V(gx, gy, gz)));
  parts.push(...sleeve(V(-0.02, 1.1, -0.25), far1, V(0.37, 0.98, 0.1), cloth, old ? { size: 1.5, bare: 0.5, skin: hide } : { size: 1.45 }), ...pin(fist(V(0.42, 0.97, 0.18), V(1, 0.05, 0.1), far1, hide, 1.3), V(gx, gy, gz)));
  if (!old) for (const p of [V(-0.02, 1.02, -0.36), V(0.0, 1.05, 0.375)]) parts.push([tube(range(9).map((i) => { const a = (i / 8) * 6.28; return V(p.x + Math.cos(a) * 0.035, p.y + Math.sin(a) * 0.035, p.z); }), 0.006, 0.006, 5, 1), ['#1a2a38', 0.7, 0, 0, 0.4]]);
  return parts;
}

export const pirates: Record<string, Foe> = {
  crab: { build: 'crab', looks: [() => crab('#b3341c', '#5e130c', '#dba06a', false), () => crab('#2f6d8c', '#12303f', '#d0b48a', true)] },
  pirate: { build: 'person', looks: [() => pirate(false), () => pirate(true)] },
  cannoneer: { build: 'big', bulk: 1.35, looks: [() => cannoneer(false), () => cannoneer(true)] },
};
