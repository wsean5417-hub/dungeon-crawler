/** The Headliner: a boombox on legs with four arms, who brings his own decks and thinks he is the best thing on this roof. And his speakers. */
import { type BufferGeometry, Matrix4, TorusGeometry, Vector3 } from 'three';
import { both, loft, range, type Ring, sheet, slab, tube } from './clay';
import type { Foe } from './foes';
import { fist, hand } from './folk';
import { BACK, JOINTS } from './joints';
import { ball, forge, glow, GUNMETAL, move, type Part, pin, plain, RUBBER, type Stuff, taper, V } from './real';

const CHROME: Stuff = ['#c9ced8', 0.14, 1, 0, 0.05];
const BLACK: Stuff = ['#15131b', 0.32, 0.25, 0, 0.2];
const VINYL: Stuff = ['#0c0b0f', 0.22, 0.1, 0, 0];
const GOLD: Stuff = ['#e0ab3c', 0.22, 1, 0, 0.1];
const METAL: Stuff = ['#aeb4c4', 0.22, 0.95, 0, 0.15];
const SHELL: Stuff = ['#12a3a0', 0.28, 0.15, 0, 0.25];
const TRIM: Stuff = ['#ff5a2e', 0.32, 0.1, 0, 0.2];
const WHITE: Stuff = ['#f1ede4', 0.5, 0, 0, 0.3];
const PINK = '#ff2f92';
const CYAN = '#22d8ff';

/** What turns by itself: see the bones of `headliner` in `rig.ts`. */
export type Zone = 'body' | 'armR' | 'foreR' | 'mic' | 'armL' | 'foreL' | 'disc' | 'leg' | 'top';
/** Notes which of those these parts belong to. `about` is what the small movements of `pose.ts` know them by. */
const zone = (parts: Part[], name: Zone, about?: Vector3): Part[] => {
  if (about) pin(parts, about);
  for (const [g] of parts) g.userData.zone = name;
  return parts;
};
const put = (parts: Part[], x: number, y: number, z: number, yaw = 0, tilt = 0, roll = 0): Part[] =>
  move(parts, new Matrix4().makeRotationY(yaw).multiply(new Matrix4().makeRotationZ(tilt)).multiply(new Matrix4().makeRotationX(roll)).setPosition(x, y, z));
const hoop = (r: number, thick: number, sides = 26): BufferGeometry => new TorusGeometry(r, thick, 6, sides).rotateY(Math.PI / 2);

const [MIC, WAGS, BOX] = [V(0, 2, 3), V(0, 2, -3), V(0, 2, 0)];
/** How much smaller the game has him than he is drawn. */
export const HEADLINER = 0.68;

const record = (label: string): Part[] => [
  [taper(V(0, -0.012, 0), V(0, 0.012, 0), 0.285, 0.285, 26), VINYL],
  ...[0.16, 0.225].map((r): Part => [new TorusGeometry(r, 0.0045, 4, 26).rotateX(Math.PI / 2).translate(0, 0.0125, 0), ['#2c2a36', 0.12, 0.4, 0, 0]]),
  [taper(V(0, -0.0135, 0), V(0, 0.0145, 0), 0.1, 0.1, 18), glow(label, 1.2)], [taper(V(0, 0.01, 0), V(0, 0.034, 0), 0.012, 0.009, 6), CHROME],
  // So that you can see it turn.
  [plain(0.07, 0.004, 0.02, 0.05, 0.0155, 0), VINYL],
];
/** What the record lies on. */
const deck = (armed: number): Part[] => [
  [taper(V(0, 0, 0), V(0, 0.045, 0), 0.3, 0.3, 28), CHROME], [taper(V(0, 0.04, 0), V(0, 0.05, 0), 0.27, 0.27, 24), RUBBER],
  ...range(14).map((i): Part => { const a = (i / 14) * Math.PI * 2; return [plain(0.014, 0.014, 0.014, 0, 0, 0).rotateY(-a).translate(Math.cos(a) * 0.3, 0.024, Math.sin(a) * 0.3), glow('#ff5a3a', 2)]; }),
  [taper(V(-0.2, 0, 0.33 * armed), V(-0.2, 0.1, 0.33 * armed), 0.045, 0.04, 10), CHROME], [tube([V(-0.24, 0.1, 0.36 * armed), V(-0.2, 0.108, 0.33 * armed), V(0.02, 0.106, 0.3 * armed), V(0.11, 0.1, 0.2 * armed)], 0.012, 0.01, 5, 2), CHROME],
  [slab(0.055, 0.025, 0.03, 0.125, 0.094, 0.185 * armed, 0.005), GOLD],
];
const mixer = (wide: number, deep: number): Part[] => [
  [slab(deep, 0.075, wide, 0, 0.0375, 0, 0.012), ['#2a2733', 0.4, 0.5, 0, 0.2]],
  ...range(3).flatMap((i): Part[] => { const z = (i - 1) * wide * 0.3; return [[plain(deep * 0.42, 0.006, 0.014, deep * 0.2, 0.077, z), ['#050507', 0.9, 0, 0, 0]], [plain(0.035, 0.035, 0.05, deep * (0.1 + 0.09 * i), 0.09, z), CHROME],
    ...[-0.1, -0.26].map((x, k): Part => [taper(V(deep * x, 0.075, z), V(deep * x, 0.108, z), 0.021, 0.017, 8), [glow(PINK, 1), glow(CYAN, 1), CHROME][(i + k) % 3]!])]; }),
  ...range(8).map((i): Part => [plain(0.02, 0.006, 0.026, -deep * 0.41, 0.077, (i - 3.5) * wide * 0.095), glow(i < 5 ? '#4dff7a' : i < 7 ? '#ffd23a' : '#ff3b3b', 2.4)]),
];
const cone = (r: number, light: string, sides = 26): Part[] => [
  [hoop(r, r * 0.12, sides), CHROME],
  [loft([[0.02, 0, 0, r * 0.96], [0.045, 0, 0, r * 0.86], [0.012, 0, 0, r * 0.76]], { sides: Math.round(sides * 0.75), fine: 2, ends: 'flat' }), RUBBER],
  [hoop(r * 1.15, r * 0.035, sides), glow(light, 2.4)],
];
/** A metal arm: two tubes, a ball at the elbow, and rings. The halves by themselves. */
const half = (a: Vector3, b: Vector3, from: number, to: number, stuff: Stuff): Part[] => [
  [taper(a, b, from, to, 12), stuff],
  ...[0.32, 0.7].map((t): Part => { const m = a.clone().lerp(b, t); const d = b.clone().sub(a).normalize().multiplyScalar(from * 0.18); return [taper(m.clone().sub(d), m.add(d), from * 1.1, from * 1.08, 12), BLACK]; }),
];
const joint = (r: number, { x, y, z }: Vector3): Part => [ball(r, x, y, z, [1, 1, 1], 14), CHROME];

/** The microphone, along x with its head at the far end, held at the origin. */
const microphone = (): Part[] => [[taper(V(-0.24, 0, 0), V(0.3, 0, 0), 0.034, 0.05, 12), BLACK], [ball(0.095, 0.36, 0, 0, [1, 1, 1], 16), ['#b8bcc8', 0.35, 0.9, 0, 1.4]], [taper(V(0.29, 0, 0), V(0.32, 0, 0), 0.075, 0.09, 14), GOLD]];
const along = (at: Vector3, way: Vector3) => {
  const x = way.clone().normalize();
  const y = V(0, 1, 0).addScaledVector(x, -x.y).normalize();
  return new Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(at);
};

function headliner(): Part[] {
  const cy = 1.92;
  const [deep, high, wide] = [0.62, 1.18, 2.2];
  const f = deep / 2;
  const box: Part[] = [
    [slab(deep, high, wide, 0, 0, 0, 0.1), SHELL], [slab(deep + 0.02, high - 0.14, wide - 0.16, 0.008, 0, 0, 0.05), ['#2a2835', 0.4, 0.4, 0, 0.2]],
    ...both((s): Part[] => [[slab(deep + 0.06, high + 0.05, 0.13, 0, 0, (wide / 2 - 0.02) * s, 0.05), CHROME], [slab(deep + 0.08, 0.1, 0.17, 0, 0.36, (wide / 2 - 0.02) * s, 0.03), TRIM]]),
    // Two woofers to look at you with, and heavy lids.
    ...both((s): Part[] => [
      ...put(cone(0.36, CYAN), f + 0.02, 0.1, 0.66 * s), [ball(0.21, f + 0.05, 0.1, 0.645 * s, [0.42, 1, 1], 18), ['#eafcff', 0.35, 0, 0.55, 0]], [ball(0.105, f + 0.12, 0.085, 0.61 * s, [0.4, 1, 1], 14), ['#07060a', 0.05, 0.2, 0, 0]], [ball(0.03, f + 0.158, 0.13, 0.58 * s, [0.5, 1, 1], 7), glow('#ffffff', 2)],
      [loft(range(9).map((i): Ring => { const a = -0.25 + (i / 8) * (Math.PI + 0.5); return [f + 0.1, 0.17 + Math.sin(a) * 0.26 + Math.cos(a) * -0.05, (0.66 + Math.cos(a) * 0.36) * s, 0.055, 0.075]; }), { sides: 8, fine: 2 }), TRIM],
      [sheet((u, v) => { const k = (u - 0.5) * 2; const top = 0.17 + Math.sqrt(Math.max(0, 1 - k * k)) * 0.27; const low = 0.19 + k * 0.05; return V(f + 0.115 + 0.05 * Math.sin(v * 3) * (1 - k * k), top + (low - top) * v, (0.66 - k * 0.33) * s); }, 12, 4, 0.03), TRIM],
    ]),
    // Tuner, buttons, and a volume knob for a nose.
    [slab(0.05, 0.12, 1.1, f + 0.01, 0.46, 0, 0.015), BLACK], [plain(0.052, 0.07, 1.02, f + 0.013, 0.46, 0), glow('#ff9a2e', 0.7)], ...range(15).map((i): Part => [plain(0.054, i % 3 ? 0.025 : 0.045, 0.008, f + 0.015, 0.46, (i - 7) * 0.066), ['#120c06', 0.8, 0, 0, 0]]), [plain(0.056, 0.085, 0.014, f + 0.017, 0.46, 0.21), glow('#ff2a2a', 3)],
    [taper(V(f, 0.13, 0), V(f + 0.15, 0.13, 0), 0.115, 0.1, 20), CHROME], ...range(12).map((i): Part => { const a = i * 0.5236; return [taper(V(f + 0.03, 0.13 + Math.cos(a) * 0.112, Math.sin(a) * 0.112), V(f + 0.145, 0.13 + Math.cos(a) * 0.1, Math.sin(a) * 0.1), 0.01, 0.01, 4), GUNMETAL]; }), [plain(0.012, 0.075, 0.018, f + 0.153, 0.17, 0), glow(PINK, 3)],
    // The mouth is where the tape goes, and its keys are the teeth.
    [slab(0.09, 0.4, 0.92, f + 0.02, -0.33, 0, 0.05), CHROME], [slab(0.1, 0.32, 0.82, f + 0.024, -0.33, 0, 0.04), ['#0a0810', 0.2, 0.3, 0, 0]],
    ...both((s): Part[] => [[taper(V(f + 0.06, -0.26, 0.17 * s), V(f + 0.085, -0.26, 0.17 * s), 0.058, 0.058, 14), ['#e8e2d0', 0.4, 0, 0, 0.1]], ...range(3).map((i): Part => [plain(0.03, 0.02, 0.05, f + 0.076, -0.26 + Math.cos(i * 2.09) * 0.045, 0.17 * s + Math.sin(i * 2.09) * 0.045), BLACK])]),
    [plain(0.012, 0.05, 0.3, f + 0.074, -0.26, 0), ['#5a2f1a', 0.3, 0.2, 0, 0]],
    ...range(8).map((i): Part => [slab(0.13, 0.13, 0.088, f + 0.05, -0.43 - (i === 5 ? 0.02 : 0), (i - 3.5) * 0.098, 0.016), i === 2 ? GOLD : ['#efe9da', 0.25, 0, 0, 0.1]]),
    ...both((s): Part[] => range(3).map((i): Part => [taper(V(f, -0.42, (0.62 + i * 0.13) * s), V(f + 0.06, -0.42, (0.62 + i * 0.13) * s), 0.042, 0.036, 10), [glow(PINK, 1.5), glow('#ffd23a', 1.5), glow(CYAN, 1.5)][i]!])),
    // His back: a battery cover with screws, and where the sound comes out.
    [slab(0.04, 0.5, 0.9, -f - 0.01, -0.22, 0, 0.02), BLACK], ...both((s): Part[] => [[taper(V(-f, -0.04, 0.4 * s), V(-f - 0.045, -0.04, 0.4 * s), 0.025, 0.025, 8), CHROME], [taper(V(-f, 0.2, 0.62 * s), V(-f - 0.03, 0.2, 0.62 * s), 0.26, 0.24, 22), GUNMETAL], ...range(4).map((i): Part => [plain(0.012, 0.02, 0.36, -f - 0.032, 0.11 + i * 0.06, 0.62 * s), RUBBER])]),
    // Handle and aerial.
    [tube([V(0, 0.55, -0.88), V(0, 0.8, -0.86), V(0, 0.88, -0.72), V(0, 0.88, 0), V(0, 0.88, 0.72), V(0, 0.8, 0.86), V(0, 0.55, 0.88)], 0.055, 0.055, 10, 4), CHROME], [taper(V(0, 0.88, -0.34), V(0, 0.88, 0.34), 0.078, 0.078, 14), RUBBER], ...both((s): Part[] => [[ball(0.1, 0, 0.6, 0.88 * s, [1, 0.8, 1], 12), TRIM]]),
    [taper(V(-0.2, 0.55, -0.95), V(-0.32, 1.1, -1.2), 0.022, 0.018, 6), CHROME], [taper(V(-0.32, 1.1, -1.2), V(-0.44, 1.62, -1.44), 0.013, 0.01, 5), CHROME], [ball(0.035, -0.445, 1.64, -1.45, [1, 1, 1], 8), glow('#ff2a2a', 4)],
  ];
  const body: Part[] = put(box, 0, cy, 0, 0, 0.06, 0.05);
  body.push([loft([[-0.02, 1.0, 0, 0.42, 0.22], [0, 1.16, 0, 0.5, 0.26], [0, 1.38, 0, 0.55, 0.26]], { sides: 18, fine: 2, ends: 'flat' }), GUNMETAL], [loft([[-0.02, 1.1, 0, 0.485, 0.262], [-0.02, 1.16, 0, 0.51, 0.275]], { sides: 18, fine: 1, ends: 'flat' }), TRIM]);
  // The decks hang in front of him like a tray of ice creams.
  const [tx, ty] = [0.78, 1.16];
  body.push(...put([
    [slab(0.74, 0.12, 1.86, 0, -0.06, 0, 0.03), BLACK], [slab(0.78, 0.035, 1.9, 0, -0.012, 0, 0.012), ['#3a3546', 0.3, 0.6, 0, 0.2]], [plain(0.02, 0.03, 1.84, 0.375, -0.075, 0), glow(PINK, 3)],
    ...put(deck(1), 0, 0, 0.56), ...put(deck(-1), 0, 0, -0.56), ...put(record(PINK), 0, 0.065, -0.56), ...put(mixer(0.38, 0.5), 0.02, 0, 0),
  ], tx, ty, 0));
  body.push(...both((s): Part[] => [[taper(V(0.12, 1.1, 0.36 * s), V(0.46, 1.09, 0.36 * s), 0.05, 0.05, 10), CHROME], [taper(V(0.1, 1.02, 0.36 * s), V(0.52, 1.08, 0.36 * s), 0.03, 0.03, 8), GUNMETAL]]));
  // Four arms. The lower two play, well out of the way of the others.
  body.push(...both((s): Part[] => {
    const [a, b, c] = [V(0.02, 1.5, 1.12 * s), V(0.12, 1.02, 1.42 * s), V(0.64, 1.31, 1.0 * s)];
    return [joint(0.13, a), ...half(a, b, 0.08, 0.069, TRIM), joint(0.108, b), ...half(b, c, 0.076, 0.058, TRIM), joint(0.076, c), ...hand(c.clone().add(V(0.02, -0.02, -0.03 * s)), V(0.35, -0.32, -1 * s), V(0, -1, 0.32 * s), METAL, { size: 2.1, curl: 0.1 })];
  }));

  const { R, L, disc } = JOINTS;
  const way = V(-0.12, 0.12, -1).normalize();
  const grip = R.hand.clone().add(V(0.09, 0.04, -0.09));
  const foam: Stuff = ['#ff3d8f', 0.95, 0, 0, 0.7];
  // One hand is its own biggest fan.
  const palm: Part[] = [
    [loft([[0, -0.08, 0, 0.17, 0.09], [0, 0.05, 0, 0.2, 0.105], [0, 0.28, 0, 0.25, 0.115], [0, 0.44, 0, 0.24, 0.11]], { sides: 16, fine: 3, ends: 'flat' }), foam],
    [loft([[0, 0.36, 0.12, 0.092, 0.095], [0, 0.6, 0.115, 0.092, 0.095], [0, 0.88, 0.11, 0.085, 0.085]], { sides: 12, fine: 3 }), foam],
    ...[-0.13, -0.02].map((z, i): Part => [loft([[0.02, 0.4, z - 0.02, 0.075, 0.09], [0.035, 0.5, z - 0.02, 0.07, 0.085], [0.06, 0.45, z - 0.02, 0.06, 0.085 + i * 0.002]], { sides: 10, fine: 2 }), foam]),
    [loft([[0.06, 0.12, 0.2, 0.07, 0.075], [0.11, 0.25, 0.1, 0.07, 0.07], [0.12, 0.3, -0.06, 0.055, 0.055]], { sides: 10, fine: 3 }), foam],
    [taper(V(0, -0.1, 0), V(0, -0.04, 0), 0.18, 0.185, 18), ['#fff2f8', 0.9, 0, 0, 0.4]],
  ];
  return [
    ...zone(body, 'body', BOX),
    ...zone([joint(0.15, R.shoulder), ...half(R.shoulder, R.elbow, 0.085, 0.073, SHELL)], 'armR', MIC),
    ...zone([joint(0.115, R.elbow), ...half(R.elbow, R.hand, 0.081, 0.061, SHELL), joint(0.081, R.hand), ...fist(grip, way, R.elbow, METAL, 2.1)], 'foreR', MIC),
    ...zone(move(microphone(), along(grip, way)), 'mic', MIC),
    ...zone([joint(0.15, L.shoulder), ...half(L.shoulder, L.elbow, 0.085, 0.073, SHELL)], 'armL', WAGS),
    ...zone([joint(0.115, L.elbow), ...half(L.elbow, L.hand, 0.081, 0.061, SHELL), joint(0.081, L.hand), ...put(palm, L.hand.x, L.hand.y + 0.06, L.hand.z, 0.1, 0, 0.12)], 'foreL', WAGS),
    ...zone(put(record(CYAN), disc.x, disc.y, disc.z), 'disc', BOX),
    // Hoses for legs, in very large trainers.
    ...zone(both((s): Part[] => {
      const z = 0.42 * s;
      return [
        [loft([[-0.02, 1.04, 0.25 * s, 0.125], [0.08, 0.78, 0.36 * s, 0.125], [0.07, 0.56, z, 0.125], [-0.02, 0.34, z, 0.125]], { sides: 10, fine: 8, shape: (_, t) => 1 + 0.09 * Math.sin(t * 95) }), ['#2d2b36', 0.55, 0.3, 0, 0.2]],
        [loft([[-0.03, 0.2, z, 0.165, 0.17], [-0.03, 0.34, z, 0.16, 0.165], [-0.04, 0.44, z, 0.18, 0.185]], { sides: 14, fine: 2, ends: 'flat' }), WHITE],
        [loft([[-0.16, 0.17, z, 0.12, 0.1], [0.0, 0.2, z, 0.17, 0.14], [0.2, 0.18, z, 0.185, 0.13], [0.4, 0.15, z, 0.175, 0.1], [0.5, 0.13, z, 0.1, 0.07]], { sides: 14, fine: 3 }), WHITE],
        [loft([[-0.2, 0.055, z, 0.13, 0.05], [-0.05, 0.055, z, 0.18, 0.055], [0.22, 0.055, z, 0.2, 0.055], [0.44, 0.055, z, 0.17, 0.055], [0.53, 0.06, z, 0.1, 0.045]], { sides: 12, fine: 3 }), ['#e4e0d6', 0.7, 0, 0, 0.3]],
        [loft([[-0.19, 0.075, z, 0.136, 0.012], [-0.05, 0.075, z, 0.186, 0.012], [0.22, 0.075, z, 0.206, 0.012], [0.44, 0.075, z, 0.176, 0.012], [0.53, 0.075, z, 0.1, 0.01]], { sides: 12, fine: 3 }), glow(PINK, 3)],
        ...range(4).map((i): Part => [taper(V(0.1 + i * 0.065, 0.335 - i * 0.028, z - 0.07), V(0.1 + i * 0.065, 0.335 - i * 0.028, z + 0.07), 0.015, 0.015, 5), TRIM]),
        ...both((k): Part[] => [[tube([V(-0.12, 0.16, z + 0.165 * k), V(0.03, 0.25, z + 0.178 * k), V(0.2, 0.28, z + 0.15 * k)], 0.022, 0.012, 5, 2), SHELL]]),
      ];
    }), 'leg'),
  ];
}

/** Two cabinets, one on the other. */
function speaker(): Part[] {
  const box = (h: number, y: number): Part[] => [[slab(0.8, h, 0.86, 0, y, 0, 0.04), SHELL], [slab(0.04, h - 0.12, 0.76, 0.39, y, 0, 0.02), BLACK],
    ...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c): Part => [ball(0.075, a * 0.365, y + b * (h / 2 - 0.035), c * 0.395, [1, 1, 1], 7), TRIM])))];
  const paper = (r: number): Part[] => [[ball(r * 0.78, 0, 0, 0, [0.16, 1, 1], 16), ['#2b2835', 0.5, 0.2, 0, 0.3]], [ball(r * 0.27, r * 0.12, 0, 0, [0.55, 1, 1], 10), CHROME]];
  const low = [...box(0.98, 0.52), ...put(cone(0.33, PINK, 24), 0.415, 0.55, 0)];
  const top = [...box(0.78, 1.42), ...put(cone(0.24, CYAN, 20), 0.415, 1.32, 0), ...both((s): Part[] => put([...cone(0.085, PINK, 12), ...paper(0.085)], 0.415, 1.68, 0.2 * s)), [taper(V(0, 1.8, -0.2), V(0, 1.8, 0.2), 0.02, 0.02, 6), CHROME] as Part, [slab(0.5, 0.03, 0.5, 0, 1.81, 0, 0.01), BLACK] as Part];
  // The paper of both cones jumps on the beat.
  return [
    ...zone(low, 'body', V(0, 0.5, 0)), ...zone(put(paper(0.33), 0.415, 0.55, 0), 'body', V(9, 0.5, 0)),
    ...zone(top, 'top', V(0, 1.4, 0)), ...zone(put(paper(0.24), 0.415, 1.32, 0), 'top', V(9, 1.4, 0)),
  ];
}
/** How much smaller the game has them. */
export const SPEAKER = 0.7;

const once = <T>(make: () => T) => { let made: T | undefined; return () => (made ??= make()); };
const sized = (parts: Part[]) => forge(move(parts, new Matrix4().makeScale(HEADLINER, HEADLINER, HEADLINER)));
/** By themselves: the record when he throws it, lying flat, and the microphone when he drops it, along x. */
export const recordShape = once(() => sized(record(CYAN)));
export const micShape = once(() => sized(microphone()));

export const headliners: Record<string, Foe> = {
  headliner: { build: 'boombox', size: HEADLINER, bulk: 1.8, looks: [() => move(headliner(), new Matrix4().makeTranslation(BACK, 0, 0))] },
  speaker: { build: 'stack', size: SPEAKER, bulk: 1.3, looks: [speaker], world: 'neon' },
};
