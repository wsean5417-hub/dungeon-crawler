/** Neon rooftops: thugs in masks, drones, and the doorman nobody gets past. */
import { Matrix4, SphereGeometry } from 'three';
import { both, type Bump, loft, loose, lump, paint, range, sheet, slab, tube } from './clay';
import type { Foe } from './foes';
import { figure, fist, hand, head, HEAD, jacket, mop, neck, skinAt, skirts, sleeve, strap } from './folk';
import { ball, glow, GUNMETAL, LEATHER, held, move, type Part, posed, RUBBER, STEEL, type Stuff, taper, V } from './real';

const GOLD: Stuff = ['#c9963a', 0.25, 0.95, 0, 0.3];
const PINK = '#ff1590';
const CYAN = '#0fc6f0';
/** A lit tube bent to a line. */
const neon = (line: ReturnType<typeof V>[], color: string, r = 0.009): Part => [tube(line, r, r, 6), glow(color, 0.9)];
const chain = (line: ReturnType<typeof V>[], n: number, stuff: Stuff, r = 0.011): Part[] => range(n).map((i): Part => {
  const t = (i / (n - 1)) * (line.length - 1);
  const k = Math.min(line.length - 2, Math.floor(t));
  const p = line[k]!.clone().lerp(line[k + 1]!, t - k);
  return [ball(r, p.x, p.y, p.z, i % 2 ? [1, 0.7, 1.3] : [0.8, 1.2, 0.8], 7), stuff];
});

/** A rubber pig, pulled on over the head. */
function pigMask(): Part[] {
  const rubber: Stuff = ['#fff', 0.35, 0, 0, 0.8];
  const pink = '#d97f8c';
  const face = lump([0.142, 0.165, 0.128], [
    [0.13, -0.045, 0, 0.055, 0.05], [0.1, -0.12, 0, 0.05, 0.02],
    ...[1, -1].flatMap((s): Bump[] => [[0.1, -0.03, 0.09 * s, 0.05, 0.028], [0.12, 0.045, 0.045 * s, 0.026, -0.022], [0.115, 0.08, 0.045 * s, 0.03, 0.016]]),
    [0.05, 0.15, 0, 0.08, 0.008],
  ], { around: 38, up: 28, front: 1.3 });
  paint(face, pink, ['#8a3a48', (p) => 0.6 - (p.y + 0.16) * 7], ['#4a1820', (p) => 1.3 - Math.min(Math.hypot(p.x - 0.115, p.y - 0.04, p.z - 0.045), Math.hypot(p.x - 0.115, p.y - 0.04, p.z + 0.045)) / 0.024], ['#e8a8ac', (p) => (p.x - 0.13) * 14]);
  const parts: Part[] = [
    [face, rubber],
    [loft([[0.15, -0.045, 0, 0.05, 0.045], [0.2, -0.042, 0, 0.05, 0.043], [0.213, -0.041, 0, 0.044, 0.037]], { sides: 18, fine: 2, ends: 'flat' }), ['#cf6f7e', 0.3, 0, 0, 0.8]],
    [loft([[0.112, -0.105, -0.075, 0.006, 0.008], [0.148, -0.1, -0.03, 0.009, 0.011], [0.152, -0.103, 0, 0.009, 0.012], [0.148, -0.1, 0.03, 0.009, 0.011], [0.112, -0.105, 0.075, 0.006, 0.008]], { sides: 7 }), ['#3a1016', 0.5, 0, 0, 0]],
  ];
  parts.push(...both((s): Part[] => [
    [ball(0.013, 0.213, -0.04, 0.02 * s, [0.4, 1.3, 0.8], 8), ['#3a1016', 0.4, 0, 0, 0]], [ball(0.014, 0.112, 0.042, 0.043 * s, [1, 1, 1], 9), ['#e8e4d8', 0.1, 0, 0, 0]], [ball(0.007, 0.124, 0.041, 0.043 * s, [1, 1, 1], 7), ['#0c0808', 0.1, 0, 0, 0]],
    [loft([[0.02, 0.12, 0.08 * s, 0.035, 0.02], [0.035, 0.18, 0.115 * s, 0.045, 0.014], [0.085, 0.185, 0.13 * s, 0.03, 0.01], [0.12, 0.145, 0.13 * s, 0.006]], { sides: 9, fine: 3 }), ['#c4697a', 0.35, 0, 0, 0.8]],
    [loft([[0.12, -0.105, 0.05 * s, 0.013], [0.148, -0.075, 0.062 * s, 0.01], [0.155, -0.04, 0.066 * s, 0.002]], { sides: 7 }), ['#d8cda8', 0.35, 0, 0, 0.4]],
  ]));
  return move(parts, posed(HEAD.x - 0.012, HEAD.y, 0));
}
const bat = (nails: boolean): Part[] => [
  [loft([[-0.12, 0, 0, 0.024], [-0.105, 0, 0, 0.017], [0.1, 0, 0, 0.018], [0.32, 0, 0, 0.033], [0.55, 0, 0, 0.04], [0.6, 0, 0, 0.034]], { sides: 13, fine: 2 }), ['#b98a4e', 0.45, 0, 0, 0.8]],
  [taper(V(-0.1, 0, 0), V(0.07, 0, 0), 0.0215, 0.0215, 10), RUBBER],
  ...(nails ? range(11).map((i): Part => { const a = i * 2.4; const x = 0.34 + i * 0.021; return [taper(V(x, 0, 0), V(x + 0.01, Math.cos(a) * 0.085, Math.sin(a) * 0.085), 0.0045, 0.0035, 5), STEEL]; }) : []),
];

const bottle = (color: string, lit: boolean): Part[] => [
  [loft([[-0.09, 0, 0, 0.036], [-0.08, 0, 0, 0.042], [0.06, 0, 0, 0.042], [0.11, 0, 0, 0.018], [0.17, 0, 0, 0.016]], { sides: 12, fine: 2, ends: 'flat' }), [color, 0.06, 0.15, 0.12, 0]],
  [taper(V(-0.05, 0, 0), V(0.035, 0, 0), 0.046, 0.046, 12), ['#d8c9a0', 0.8, 0, 0, 0.4]],
  ...(lit ? [[tube([V(0.16, 0, 0), V(0.21, 0.01, 0), V(0.23, 0.04, 0.01)], 0.016, 0.012, 6), ['#cfc4a8', 0.9, 0, 0, 1]], [loft([[0.21, 0.02, 0, 0.022], [0.26, 0.05, 0, 0.04], [0.33, 0.035, 0.01, 0.022], [0.39, 0.05, 0, 0.002]], { sides: 8 }), glow('#ff8a1e', 2.5)]] as Part[] : []),
];

function thug(pig: boolean): Part[] {
  const body = skinAt(1.02, 1.05);
  if (pig) {
    // A varsity jacket and a bat with nails.
    const wool: Stuff = ['#1b8f9a', 0.85, 0, 0, 0.9];
    const hide: Stuff = ['#e6ddc8', 0.45, 0, 0, 0.8];
    const tan: Stuff = ['#b07f5c', 0.62, 0, 0, 0.9];
    const [elbow, other] = [V(0.02, 0.88, -0.31), V(0.1, 0.87, 0.3)];
    return [
      ...figure({ trousers: ['#3b5f8f', 0.85, 0, 0, 1], boots: ['#d8d4ca', 0.5, 0, 0, 0.4], shirt: ['#d8d2c2', 0.85, 0, 0, 0.8], shaft: 0.16, chest: 1.05, belt: LEATHER }),
      ...both((s): Part[] => [[slab(0.12, 0.012, 0.06, 0.06, 0.075, 0.185 * s, 0.005), glow(PINK, 1.6)]]),
      neck('#b07f5c'), ...pigMask(),
      ...jacket(body, wool, { gap: 0.42, to: 0.77, out: 0.026 }),
      // Ribbed hem, collar, buttons, and a letter.
      strap(body, [[0.775, -2.9], [0.775, -0.5]], 0.055, ['#d8267f', 0.85, 0, 0, 1.2], 0.03), strap(body, [[0.775, 0.5], [0.775, 2.9]], 0.055, ['#d8267f', 0.85, 0, 0, 1.2], 0.03),
      [loft([[-0.012, 1.13, 0, 0.1, 0.09], [-0.008, 1.18, 0, 0.078, 0.074]], { sides: 20, fine: 2, hollow: 0.012 }), ['#d8267f', 0.85, 0, 0, 1.2]],
      ...range(4).map((i): Part => { const p = body(1.07 - i * 0.075, 0.45, 0.034); return [ball(0.0105, p.x, p.y, p.z, [0.6, 1, 1], 7), STEEL]; }),
      ...[[-0.5, 0.0], [-0.95, 0.0]].map(([a]): Part => strap(body, [[1.055, a!], [0.955, a!]], 0.02, hide, 0.04)), strap(body, [[1.0, -0.5], [1.0, -0.95]], 0.024, hide, 0.04),
      ...sleeve(V(-0.01, 1.085, -0.195), elbow, V(0.22, 0.97, -0.27), hide, { size: 1.12 }), ...fist(V(0.27, 1.0, -0.26), V(0.35, 1, -0.15), elbow, tan), ...held(bat(true), posed(0.27, 1.0, -0.26, 1.2, 0.1), 'Bat'),
      ...sleeve(V(-0.01, 1.085, 0.195), other, V(0.28, 0.96, 0.24), hide, { size: 1.12 }), ...fist(V(0.33, 0.99, 0.23), V(0.1, 1, 0.3), other, tan, 1.05),
      ...both((s): Part[] => [[s < 0 ? taper(V(0.185, 0.955, -0.275), V(0.215, 0.968, -0.27), 0.044, 0.042, 12) : taper(V(0.24, 0.942, 0.25), V(0.27, 0.957, 0.242), 0.044, 0.042, 12), ['#d8267f', 0.85, 0, 0, 1.2]]]),
    ];
  }
  // A mohawk, a vest with no sleeves, shades that glow, and a length of chain.
  const skin = '#c99a78';
  const tan: Stuff = [skin, 0.6, 0, 0, 0.9];
  const hide: Stuff = ['#231a2c', 0.32, 0.1, 0, 0.8];
  const [elbow, other] = [V(0.04, 0.9, -0.32), V(0.0, 0.86, 0.32)];
  const comb = range(9).map((i) => { const a = -0.35 + i * 0.3; return V(HEAD.x - 0.01 + Math.cos(a) * 0.1, HEAD.y + 0.02 + Math.sin(a) * 0.115, 0); });
  return [
    ...figure({ trousers: ['#6e2f7a', 0.6, 0, 0, 1], boots: ['#17131a', 0.25, 0.1, 0, 0.6], shirt: ['#e0d030', 0.85, 0, 0, 0.9], shaft: 0.33, chest: 1.06, buckle: STEEL }),
    neck(skin, 1.1), ...head({ skin, hair: '#1c1418', jaw: 1.25, nose: 1.15, gaunt: 0.8, angry: 1.4, stubble: 0.5, snarl: true }),
    ...comb.flatMap((p, i): Part[] => { const out = p.clone().sub(V(HEAD.x - 0.01, HEAD.y, 0)).normalize(); const tall = 0.1 + 0.06 * Math.sin((i / 8) * Math.PI); return [[paint(loft([[p.x - out.x * 0.02, p.y - out.y * 0.02, 0, 0.02, 0.034], [p.x + out.x * tall * 0.6 - 0.012, p.y + out.y * tall * 0.6, 0, 0.014, 0.03], [p.x + out.x * tall - 0.035, p.y + out.y * tall, 0, 0.003]], { sides: 7 }), '#ff2f8a', [CYAN, (q) => (q.distanceTo(HEAD) - 0.17) * 11]), ['#fff', 0.6, 0, 0.12, 1.2]]]; }),
    [sheet((u, v) => { const a = (u - 0.5) * 2.4; return V(HEAD.x - 0.003 + Math.cos(a) * 0.139, HEAD.y + 0.03 - v * 0.042 * (1 - 0.4 * Math.abs(u - 0.5)), Math.sin(a) * 0.113); }, 14, 1, 0.012), ['#120a18', 0.06, 0.6, 0, 0]],
    neon(range(9).map((i) => { const a = (i / 8 - 0.5) * 2.4; return V(HEAD.x + Math.cos(a) * 0.144, HEAD.y + 0.029, Math.sin(a) * 0.117); }), CYAN, 0.006),
    ...jacket(body, hide, { gap: 0.6, to: 0.8, out: 0.034 }),
    // Studs and spikes on the shoulders, a bolt of light down the back.
    ...both((s): Part[] => [...range(5).map((i): Part => { const a = 0.3 + i * 0.5; const p = V(-0.01 + Math.cos(a) * 0.055, 1.145, (0.16 + Math.sin(a) * 0.03) * s); return [taper(p, p.clone().add(V(Math.cos(a) * 0.02, 0.055, 0.02 * s)), 0.013, 0.002, 6), STEEL]; }), strap(body, [[1.12, 0.45 * s], [0.95, 0.6 * s], [0.8, 0.62 * s]], 0.04, hide, 0.038)]),
    neon([[1.08, 3.0], [0.96, 3.35], [0.965, 2.95], [0.83, 3.25]].map(([y, a]) => body(y!, a!, 0.036)), PINK, 0.01),
    ...sleeve(V(-0.01, 1.085, -0.185), elbow, V(0.25, 1.05, -0.27), tan), ...fist(V(0.3, 1.09, -0.26), V(0.2, 1, 0.1), elbow, tan),
    ...sleeve(V(-0.01, 1.085, 0.185), other, V(0.18, 0.83, 0.33), tan), ...fist(V(0.23, 0.82, 0.33), V(0.4, 1, 0), other, tan),
    ...[[V(0.19, 1.0, -0.283), V(0.225, 1.027, -0.276)], [V(0.12, 0.842, 0.327), V(0.155, 0.836, 0.33)]].map(([a, b]): Part => [taper(a!, b!, 0.045, 0.042, 12), hide]),
    ...chain([V(0.23, 0.9, 0.33), V(0.26, 0.76, 0.34), V(0.33, 0.6, 0.36), V(0.36, 0.42, 0.37), V(0.3, 0.3, 0.38)], 19, STEEL, 0.019),
    // A bottle ready to go, a rag alight in its neck, and more at the belt.
    ...held(bottle('#3f8f3a', true), posed(0.31, 1.06, -0.258, 1.35), 'Bottle'),
    ...[[0.12, 0.12], [0.0, 0.165], [-0.1, 0.14]].map(([x, z], i): Part[] => move(bottle(['#8a4a1a', '#3f8f3a', '#4a86a8'][i]!, false), posed(x!, 0.7, z!, 1.45 + i * 0.12, 0.1).multiply(new Matrix4().makeScale(0.8, 0.8, 0.8)))).flat(),
    ...chain([V(0.09, 0.71, -0.07), V(0.1, 0.62, -0.14), V(0.0, 0.7, -0.16)], 11, STEEL, 0.009),
  ];
}

/** Hovers at chest height on four rotors, two on each side. */
function drone(disco: boolean): Part[] {
  const coat: Stuff = disco ? ['#d8d4e0', 0.25, 0.4, 0, 0.3] : ['#e8457f', 0.3, 0.3, 0, 0.4];
  const light = disco ? PINK : CYAN;
  const parts: Part[] = [];
  if (disco) {
    const mirror = new SphereGeometry(0.17, 18, 12).toNonIndexed();
    mirror.computeVertexNormals();
    parts.push([mirror.translate(0, 0.74, 0), ['#dfe6f2', 0.05, 1, 0, 0]], [taper(V(0, 0.88, 0), V(0, 0.95, 0), 0.05, 0.07, 14), GUNMETAL],
      [loft([[0, 0.92, 0, 0.13], [0, 0.96, 0, 0.17, 0.2], [0, 1.0, 0, 0.12, 0.15]], { sides: 20, fine: 2 }), coat],
      // The eye that does the aiming.
      [taper(V(0.13, 0.74, 0), V(0.21, 0.74, 0), 0.06, 0.066, 16), GUNMETAL], [ball(0.05, 0.205, 0.74, 0, [0.5, 1, 1], 14), glow('#ff2430', 1.6)],
      ...both((s): Part[] => [[taper(V(0.02, 0.9, 0.1 * s), V(0.06, 0.64, 0.19 * s), 0.014, 0.014, 7), GUNMETAL], [taper(V(0.04, 0.64, 0.19 * s), V(0.27, 0.64, 0.17 * s), 0.024, 0.018, 9), GUNMETAL], [ball(0.018, 0.275, 0.64, 0.17 * s, [0.6, 1, 1], 8), glow(CYAN, 4)]]));
  } else {
    parts.push([paint(lump([0.24, 0.1, 0.15], [[0.15, 0.03, 0, 0.09, 0.03], [-0.2, 0.04, 0, 0.08, 0.03]], { around: 26, up: 16, before: (p) => { p.y = Math.sign(p.y) * Math.abs(p.y) ** 0.75; } }), '#e8457f', ['#2a1030', (p) => 0.6 - (p.y + 0.02) * 30], ['#f2d23a', (p) => (Math.abs(p.z) < 0.03 && p.y > 0 ? 1 : 0)]).translate(0, 0.93, 0), ['#fff', 0.28, 0.35, 0, 0.35]],
      // One great lens, on a turret, with a gun slung under it.
      [ball(0.115, 0.08, 0.76, 0, [1, 1, 1], 18), GUNMETAL], [taper(V(0.14, 0.76, 0), V(0.225, 0.75, 0), 0.075, 0.085, 18), RUBBER], [ball(0.066, 0.215, 0.75, 0, [0.45, 1, 1], 14), glow('#ff2430', 1.4)],
      [taper(V(0.02, 0.64, 0), V(0.36, 0.63, 0), 0.024, 0.02, 10), GUNMETAL], [taper(V(0.31, 0.632, 0), V(0.385, 0.629, 0), 0.031, 0.031, 10), STEEL], [slab(0.13, 0.08, 0.07, 0.04, 0.65, 0, 0.015), coat], [slab(0.06, 0.1, 0.12, 0.0, 0.62, 0.08, 0.015), GUNMETAL],
      [tube([V(-0.2, 1.0, 0.03), V(-0.28, 1.16, 0.04), V(-0.31, 1.28, 0.04)], 0.007, 0.004, 5), RUBBER], [ball(0.014, -0.312, 1.285, 0.04, [1, 1, 1], 7), glow('#ff2430', 1.6)]);
  }
  parts.push(neon(range(17).map((i) => { const a = (i / 16) * Math.PI * 2; return V(Math.cos(a) * (disco ? 0.2 : 0.235), disco ? 0.955 : 0.915, Math.sin(a) * (disco ? 0.17 : 0.155)); }), light, 0.011));
  for (const x of [-0.33, 0.33]) parts.push(...both((s): Part[] => {
    const hub = V(x, 0.99, 0.33 * s);
    return [
      [loft([[x * 0.35, 0.95, 0.08 * s, 0.03, 0.022], [x * 0.7, 0.97, 0.22 * s, 0.024, 0.016], [hub.x, 0.97, hub.z, 0.03, 0.022]], { sides: 9 }), coat],
      [taper(V(hub.x, 0.94, hub.z), V(hub.x, 1.01, hub.z), 0.036, 0.03, 12), GUNMETAL],
      // A lit guard round each rotor.
      neon(range(17).map((i) => { const a = (i / 16) * Math.PI * 2; return V(hub.x + Math.cos(a) * 0.175, 0.99, hub.z + Math.sin(a) * 0.175); }), light, 0.0085),
      ...[0, 1, 2].map((k): Part => { const a = k * 2.094 + 0.5; return [taper(V(hub.x, 0.965, hub.z), V(hub.x + Math.cos(a) * 0.172, 0.988, hub.z + Math.sin(a) * 0.172), 0.007, 0.006, 5), GUNMETAL]; }),
      ...[0, Math.PI].map((a): Part => [sheet((u, v) => V(hub.x + Math.cos(a) * u * 0.16 - Math.sin(a) * (v - 0.5) * 0.04, 1.022 + (v - 0.5) * 0.014, hub.z + Math.sin(a) * u * 0.16 + Math.cos(a) * (v - 0.5) * 0.04), 4, 1, 0.006), loose(['#d8d8e0', 0.3, 0.5, 0, 0])]),
      [ball(0.017, hub.x, 1.028, hub.z, [1, 0.8, 1], 8), STEEL],
    ];
  }));
  return parts;
}

/** Drawn at the size of a person. If your name is not on the list, that is that. */
function bouncer(velvet: boolean): Part[] {
  const skin = velvet ? '#7a4a30' : '#c08c6c';
  const tan: Stuff = [skin, 0.55, 0, 0, 0.9];
  const [belly, chest] = [1.42, 1.62];
  const body = skinAt(belly, chest);
  const suit: Stuff = velvet ? ['#6a1f8c', 0.55, 0, 0, 0.7] : ['#ddd8cc', 0.7, 0, 0, 0.6];
  const shirt: Stuff = velvet ? ['#15101a', 0.5, 0, 0, 0.5] : ['#e0418f', 0.7, 0, 0, 0.6];
  const parts: Part[] = [
    ...figure({ trousers: velvet ? suit : ['#1c1a26', 0.6, 0, 0, 0.7], boots: ['#0d0b10', 0.12, 0.2, 0, 0.2], shirt, belly, chest, legs: 1.2, shaft: 0.12, baggy: 0.7, belt: LEATHER, buckle: GOLD }),
    neck(skin, 1.75), ...head({ skin, hair: velvet ? '#120c0c' : '#5a3a22', jaw: 1.7, nose: 1.25, angry: 1.2, stubble: velvet ? 0.3 : 0.6, moustache: velvet ? undefined : 'walrus', beard: velvet ? 0.03 : 0, wild: 0.4 }),
    ...jacket(body, suit, { gap: 0.5, to: 0.75, out: 0.034 }), ...skirts(0.77, 0.6, suit, { wide: 0.142 * belly + 0.03, deep: 0.102 * belly + 0.028, flare: 1.1, gap: 0.5, folds: 0.4 }),
    // Lapels.
    ...both((s): Part[] => [[sheet((u, v) => body(1.13 - u * 0.27, (0.3 + 0.1 * u + v * 0.42 * Math.sin(Math.min(1, 0.25 + u * 0.95) * Math.PI) ** 0.8) * s, 0.044 + 0.006 * v), 8, 3, 0.012), velvet ? ['#2a0d38', 0.18, 0.1, 0, 0.2] : ['#ece8de', 0.35, 0, 0, 0.3]]]),
    // Shades and an earpiece with a curly wire.
    [sheet((u, v) => { const a = (u - 0.5) * 2.3; return V(HEAD.x - 0.003 + Math.cos(a) * 0.141, HEAD.y + 0.032 - v * (0.048 - 0.02 * Math.exp(-(((u - 0.5) / 0.09) ** 2))), Math.sin(a) * 0.114); }, 18, 1, 0.012), ['#08060c', 0.05, 0.6, 0, 0]],
    [ball(0.017, HEAD.x + 0.01, HEAD.y - 0.005, 0.118, [1, 1, 0.7], 8), ['#1a1a1e', 0.4, 0, 0, 0]], [tube(range(16).map((i) => V(HEAD.x - 0.03 - i * 0.003 + Math.cos(i * 1.9) * 0.008, HEAD.y - 0.015 - i * 0.012, 0.112 + Math.sin(i * 1.9) * 0.008 + (i > 9 ? (i - 9) * 0.005 : 0))), 0.0035, 0.0035, 4, 2), ['#d8d8dc', 0.3, 0, 0, 0]],
  ];
  if (velvet) {
    // A flat top, gold round the neck, and rings on both hands.
    parts.push([loft([[0.012, 1.41, 0, 0.108, 0.12], [0.012, 1.45, 0, 0.112, 0.125], [0.012, 1.495, 0, 0.114, 0.128]], { sides: 22, fine: 2, ends: 'flat', shape: (a) => 1 + 0.05 * Math.cos(4 * a) }), ['#120c0c', 0.95, 0, 0, 2.4]], mop('#120c0c', -0.05, 0.4),
      ...chain(range(9).map((i) => { const a = -1.15 + (i / 8) * 2.3; return body(1.1 - 0.13 * Math.cos(a) ** 2, a * 0.62, 0.035); }), 19, GOLD, 0.019), ...chain(range(9).map((i) => { const a = -1.15 + (i / 8) * 2.3; return body(1.1 - 0.2 * Math.cos(a) ** 2, a * 0.55, 0.035); }), 21, GOLD, 0.016));
    const p = body(0.885, 0, 0.04);
    parts.push([ball(0.036, p.x, p.y, 0, [0.35, 1, 1], 14), GOLD], [ball(0.018, p.x + 0.011, p.y, 0, [0.4, 1, 1], 9), glow(PINK, 2)]);
  } else {
    // A bow tie, a flower, and very little hair, combed over.
    parts.push(...both((s): Part[] => [[loft([[0.098, 1.128, 0.004 * s, 0.012, 0.012], [0.104, 1.13, 0.03 * s, 0.03, 0.014], [0.1, 1.133, 0.06 * s, 0.034, 0.012]], { sides: 9, ends: 'flat' }), ['#120f16', 0.25, 0, 0, 0.3]]]), [ball(0.016, 0.107, 1.129, 0, [0.8, 1, 1], 8), ['#120f16', 0.25, 0, 0, 0.3]]);
    const p = body(1.04, -0.62, 0.062);
    parts.push(...range(6).map((i): Part => [ball(0.014, p.x + 0.004, p.y + Math.cos(i * 1.05) * 0.017, p.z + Math.sin(i * 1.05) * 0.017, [0.6, 1, 1], 7), ['#c81f3a', 0.5, 0, 0, 0.6]]), ...range(5).map((i): Part => [tube([V(HEAD.x + 0.06, 1.465 - i * 0.003, -0.06 + i * 0.012), V(HEAD.x + 0.01 - i * 0.022, 1.492, 0.0), V(HEAD.x - 0.01 - i * 0.022, 1.46, 0.07)], 0.008, 0.005, 5), ['#5a3a22', 0.4, 0, 0, 0.8]]));
  }
  // Open hands with a lit ring on every finger; or a rope post, carried like a club.
  const neonRing: Stuff = glow(CYAN, 2.2);
  const arms: [number, ReturnType<typeof V>, ReturnType<typeof V>, ReturnType<typeof V>][] = velvet ? [[-1, V(0.02, 0.86, -0.42), V(0.25, 0.86, -0.36), V(1, 0.75, 0.1)], [1, V(0.05, 0.88, 0.42), V(0.31, 0.98, 0.27), V(0.1, 1, 0.35)]] : [[-1, V(0.06, 0.86, -0.42), V(0.3, 1.02, -0.26), V(0.1, 1, -0.35)], [1, V(0.02, 0.86, 0.42), V(0.28, 0.93, 0.3), V(0.1, 1, 0.35)]];
  for (const [s, elbow, wrist, way] of arms) {
    const grip = wrist.clone().add(wrist.clone().sub(elbow).normalize().multiplyScalar(0.07));
    parts.push(...sleeve(V(-0.02, 1.08, 0.285 * s), elbow, wrist, suit, { size: 1.55 }), ...(velvet && s < 0 ? fist(grip, way, elbow, tan, 1.45) : hand(wrist, wrist.clone().sub(elbow).add(V(0, 0.12, 0)), V(0.35, 0.1, -s), tan, { size: 1.5, curl: 0.45, rings: neonRing })),
      [taper(wrist.clone().lerp(elbow, 0.12), wrist.clone().lerp(elbow, -0.04), 0.054, 0.05, 12), shirt]);
    if (velvet && s < 0) parts.push(...held([
      [taper(V(-0.16, 0, 0), V(0.7, 0, 0), 0.022, 0.022, 12), GOLD], [loft([[0.66, 0, 0, 0.06], [0.69, 0, 0, 0.13], [0.72, 0, 0, 0.14], [0.725, 0, 0, 0.12]], { sides: 20, fine: 1, ends: 'flat' }), GOLD], [ball(0.042, -0.18, 0, 0, [1, 1, 1], 12), GOLD], [taper(V(-0.12, 0, 0), V(-0.09, 0, 0), 0.035, 0.035, 12), GOLD],
      [tube([V(-0.1, -0.03, 0), V(-0.02, -0.16, -0.05), V(0.02, -0.34, -0.09), V(-0.02, -0.46, -0.1)], 0.024, 0.024, 9, 4), ['#a8142c', 0.85, 0, 0, 1.4]], [ball(0.03, -0.022, -0.475, -0.1, [0.9, 1.1, 0.9], 9), GOLD],
    ] as Part[], posed(grip.x, grip.y, grip.z, 0.64), 'Rope post'));
  }
  return parts;
}

export const neonRoofs: Record<string, Foe> = {
  thug: { build: 'person', looks: [() => thug(true), () => thug(false)] },
  drone: { build: 'drone', bulk: 0.85, looks: [() => drone(false), () => drone(true)] },
  bouncer: { build: 'big', bulk: 1.35, looks: [() => bouncer(false), () => bouncer(true)] },
};
