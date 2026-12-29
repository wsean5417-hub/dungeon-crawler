/** Haunted castle: ghosts, knights, and armour with nobody in it. */
import { type Vector3 } from 'three';
import { both, loft, near, paint, range, sheet, step, tube } from './clay';
import type { Foe } from './foes';
import { hand, hood, mop, type Plate, plate, plateArm, skull, sleeve } from './folk';
import { ball, blade, glow, LEATHER, held, pin, type Part, posed, STEEL, type Stuff, taper, V } from './real';

const GOLD: Stuff = ['#b98a3c', 0.3, 0.95, 0, 0.4];
/** Lit a little from inside, so that it never looks quite solid. */
const misty = (much: number): Stuff => ['#fff', 0.7, 0, much, 1.4];
const rag = (u: number, k = 0) => 0.5 + 0.28 * Math.sin(u * 37 + k) + 0.22 * Math.sin(u * 83 + k * 2);

function ghost(pale: string, dark: string, eyes: string, lady: boolean): Part[] {
  // The shroud: hung from the shoulders, trailing back, and torn away to nothing.
  const shroud = (r: number, long: number, k: number, back: number) => sheet((u, v) => {
    const a = u * Math.PI * 2 + Math.PI;
    const drop = 1.17 - v * (long - 0.42 * rag(u, k) * (0.4 + 0.6 * v));
    const wide = (0.1 + (r - 0.1) * Math.sin(Math.min(1, v * 5) * 1.57)) * (1 + 0.42 * v * v) * (1 + 0.13 * v * Math.sin(u * 44 + k) + 0.05 * v * Math.sin(u * 19));
    const trail = -back * v * v;
    return V(Math.cos(a) * wide * 0.82 + trail, drop, Math.sin(a) * wide + 0.05 * Math.sin(v * 5 + k) * v);
  }, long > 1 ? 40 : 26, long > 1 ? 9 : 6, 0.01);
  const fade = (g: ReturnType<typeof sheet>) => paint(g, pale, [dark, (p) => 1.3 - p.y * 1.35], [dark, (p) => 0.6 * Math.max(0, Math.sin(Math.atan2(p.z, p.x + 0.1) * 9 + p.y * 3)) ** 2], ['#ffffff', (p) => 0.12 * step(0.9, 1.15, p.y)]);
  const cloth = misty(0.07);
  const parts: Part[] = [
    [fade(shroud(0.19, 1.12, 0, 0.3)), cloth],
    [fade(shroud(0.165, 0.92, 2, 0.12)), misty(0.12)],
    // Chest and ribs seen through the open front.
    [paint(loft([[-0.02, 0.6, 0, 0.05, 0.04], [0, 0.85, 0, 0.11, 0.07], [0, 1.03, 0, 0.14, 0.085], [-0.01, 1.13, 0, 0.09, 0.06], [0.01, 1.25, 0, 0.045, 0.045]], { sides: 18, fine: 3 }), dark, [pale, (p) => (p.y - 0.8) * 1.5]), misty(0.05)],
  ];
  // Loose strips, hanging in no wind.
  for (const [x, z, y, long, k] of [[-0.16, 0.12, 0.72, 0.6, 1], [-0.2, -0.1, 0.66, 0.62, 3], [0.1, 0.17, 0.62, 0.42, 5], [0.08, -0.19, 0.6, 0.46, 2], [-0.05, 0.22, 0.8, 0.6, 4]] as const) {
    parts.push([fade(sheet((u, v) => V(x - v * v * 0.34 + 0.02 * Math.sin(v * 9 + k), y - v * long, z * (1 + v * 0.45) + (u - 0.5) * 0.085 * (1 - v ** 3) + 0.045 * Math.sin(v * 7 + k)), 3, 11, 0.008)), cloth]);
  }
  const reach = (s: number, elbow: Vector3, wrist: Vector3, way: Vector3) => {
    const own: Part[] = [];
    // Wide torn sleeves.
    const line = [V(-0.01, 1.08, 0.13 * s), elbow, wrist];
    own.push([paint(sheet((u, v) => {
      const t = v * 0.94;
      const p = t < 0.5 ? line[0]!.clone().lerp(line[1]!, t * 2) : line[1]!.clone().lerp(line[2]!, t * 2 - 1);
      const a = u * Math.PI * 2 * -1;
      const r = 0.062 + 0.045 * v * v;
      const sag = Math.max(0, -Math.sin(a)) * v * v * (0.13 + 0.12 * rag(u, s));
      return p.add(V(Math.cos(a) * r * 0.35, Math.sin(a) * r - sag, Math.cos(a) * r * 0.95));
    }, 16, 6, 0.009), pale, [dark, (p) => 1.0 - (p.y - 0.72) * 2.6]), cloth]);
    own.push(...sleeve(line[0]!, elbow, wrist, ['#9fb3a4', 0.6, 0, 0.04, 1], { size: 0.62 }));
    own.push(...hand(wrist, way, V(0.1, -1, 0), ['#8fa390', 0.6, 0, 0.03, 0.8], { size: 1.2, claw: 0.045, curl: 0.5, nails: ['#3a3a30', 0.4, 0, 0, 0.3] }));
    return own;
  };
  if (!lady) {
    parts.push(...skull('#93a58c', eyes, { open: 0.045, dark: '#0a1210' }), hood(['#fff', 0.7, 0, 0.09, 1.4], { r: 0.16, peak: 0.055, open: 1.12 }));
    parts[parts.length - 1]![0] = paint(parts[parts.length - 1]![0], pale, [dark, (p) => 0.8 - (p.y - 1.15) * 2.2]);
    parts.push(...reach(1, V(0.13, 0.98, 0.29), V(0.38, 1.03, 0.25), V(1, 0.12, -0.1)), ...reach(-1, V(0.1, 0.92, -0.3), V(0.36, 0.9, -0.28), V(1, -0.15, 0.1)));
    // A broken chain round the neck and down.
    parts.push(...range(12).map((i): Part => { const t = i / 11; const p = V(0.12 + 0.05 * Math.sin(t * 3), 1.1 - t * 0.55, 0.12 - t * 0.2); return [tube(range(7).map((k) => { const a = (k / 6) * 6.28; return i % 2 ? V(p.x + Math.cos(a) * 0.017, p.y + Math.sin(a) * 0.03, p.z) : V(p.x, p.y + Math.sin(a) * 0.03, p.z + Math.cos(a) * 0.017); }), 0.006, 0.006, 5, 1), ['#3c3e3c', 0.6, 0.8, 0, 0.8]]; }));
  } else {
    parts.push(...skull('#9b93aa', eyes, { open: 0.01, dark: '#120d1c' }), mop('#2b2440', 0.12, 1.6));
    // Long wet hair, and a veil slipping off it.
    for (const s of [1, -1]) for (const [a, long] of [[0.1, 0.42], [0.55, 0.55], [1.0, 0.62], [1.5, 0.7]] as const) parts.push([loft([[HEAD_X - 0.02 + Math.cos(a * 1.2) * 0.1, 1.42, Math.sin(a * 1.2 + 0.45) * 0.1 * s, 0.026, 0.02], [HEAD_X - 0.03 + Math.cos(a) * 0.105 - a * 0.05, 1.27, (0.1 + 0.015 * Math.sin(a * 9)) * s, 0.034, 0.02], [0.05 - a * 0.13, 1.4 - long * 0.62, (0.13 + 0.02 * Math.cos(a * 7)) * s, 0.026, 0.016], [0.02 - a * 0.17, 1.4 - long, 0.12 * s, 0.003]], { sides: 7 }), ['#2b2440', 0.35, 0, 0, 1.4]]);
    parts.push([paint(sheet((u, v) => { const a = Math.PI + (0.5 - u) * 3.6; const d = v * 1.35; const r = 0.135 * Math.sin(Math.min(1.5, 0.1 + d * 1.9)) * (1 + 0.5 * Math.max(0, v - 0.4)) + 0.02 * Math.sin(u * 26) * v; return V(0.0 + Math.cos(a) * r * 1.15 - v * v * 0.14, 1.505 - Math.max(0, d - 0.25) * (0.55 + 0.14 * rag(u, 7)), Math.sin(a) * r); }, 20, 7, 0.007), '#b5a8d0', ['#2a2044', (p) => 1.55 - p.y * 1.25]), misty(0.14)]);
    parts.push([tube(range(15).map((i) => { const a = (i / 14) * 6.28; return V(0.018 + Math.cos(a) * 0.118, 1.435 + 0.012 * Math.sin(a * 6), Math.sin(a) * 0.108); }), 0.012, 0.012, 6, 1), GOLD], ...[-1, 0, 1].map((k): Part => [taper(V(0.13 - Math.abs(k) * 0.012, 1.44, k * 0.045), V(0.135 - Math.abs(k) * 0.012, 1.5 - Math.abs(k) * 0.02, k * 0.05), 0.013, 0.002, 6), GOLD]));
    parts.push(...reach(1, V(0.12, 0.93, 0.28), V(0.34, 1.04, 0.23), V(0.5, 0.9, -0.2)), ...reach(-1, V(0.08, 0.92, -0.28), V(0.33, 0.87, -0.24), V(1, 0.05, 0.25)));
    // A lantern held out, with something still alight in it.
    const [x, y, z] = [0.4, 0.66, -0.23];
    parts.push(...pin([[ball(0.045, x, y, z, [1, 1.4, 1], 14), glow('#b98cff', 3)], [taper(V(x, y - 0.09, z), V(x, y - 0.07, z), 0.075, 0.07, 6), STEEL], [taper(V(x, y + 0.075, z), V(x, y + 0.14, z), 0.08, 0.012, 6), STEEL],
      ...range(6).map((i): Part => { const a = (i / 6) * 6.28 + 0.52; return [taper(V(x + Math.cos(a) * 0.066, y - 0.07, z + Math.sin(a) * 0.066), V(x + Math.cos(a) * 0.07, y + 0.08, z + Math.sin(a) * 0.07), 0.006, 0.006, 5), STEEL]; }),
      [tube(range(9).map((i) => { const a = (i / 8) * 6.28; return V(x, y + 0.17 + Math.sin(a) * 0.035, z + Math.cos(a) * 0.03); }), 0.006, 0.006, 5, 1), STEEL]], V(0.4, 0.83, -0.24)));
  }
  return parts;
}
const HEAD_X = 0.03;

type Helm = 'great' | 'snout' | 'winged';
function helm(kind: Helm, metal: Stuff, trim: Stuff, eyes: string | null): Part[] {
  const dark: Stuff = eyes ? glow(eyes, 5) : ['#050506', 0.9, 0, 0, 0];
  if (kind === 'great') return [
    [loft([[0.03, 1.19, 0, 0.108, 0.125], [0.03, 1.3, 0, 0.122, 0.138], [0.022, 1.43, 0, 0.116, 0.132], [0.02, 1.485, 0, 0.1, 0.115], [0.02, 1.5, 0, 0.05, 0.06]], { sides: 26, shape: (a) => 1 + 0.1 * Math.exp(-(((a - 1.57) / 0.3) ** 2)) }), metal],
    // A cross in brass, with slits to see through.
    [sheet((u, v) => { const a = (u - 0.5) * 2.4; return V(0.028 + Math.cos(a) * (0.144 + 0.0145 * Math.exp(-((a / 0.3) ** 2))), 1.362 + v * 0.044, Math.sin(a) * 0.13); }, 16, 1, 0.012), trim],
    [taper(V(0.182, 1.23, 0), V(0.172, 1.47, 0), 0.014, 0.014, 6), trim],
    ...both((s): Part[] => [[tube([V(0.177, 1.384, 0.02 * s), V(0.162, 1.384, 0.06 * s), V(0.128, 1.384, 0.098 * s)], 0.009, 0.007, 6), dark],
      ...range(6).map((i): Part => [ball(0.0065, 0.17 - (i % 3) * 0.013 - 0.004, 1.32 - Math.floor(i / 3) * 0.035, (0.036 + (i % 3) * 0.022) * s, [1, 1, 1], 6), ['#050506', 0.9, 0, 0, 0]])]),
    [loft([[0.03, 1.185, 0, 0.114, 0.131], [0.03, 1.2, 0, 0.114, 0.131]], { sides: 24, fine: 1, ends: 'flat' }), trim],
  ];
  if (kind === 'snout') return [
    [loft([[-0.012, 1.16, 0, 0.1, 0.1], [0, 1.28, 0, 0.115, 0.122], [-0.005, 1.4, 0, 0.112, 0.125], [-0.03, 1.5, 0, 0.062, 0.075], [-0.055, 1.57, 0, 0.012]], { sides: 24 }), metal],
    // A visor like a hound's face, on hinges.
    [loft([[0.02, 1.33, 0, 0.125, 0.105], [0.1, 1.325, 0, 0.1, 0.085], [0.17, 1.305, 0, 0.056, 0.05], [0.225, 1.285, 0, 0.012]], { sides: 22, fine: 4 }), metal],
    ...both((s): Part[] => [[ball(0.024, 0.02, 1.36, 0.122 * s, [1, 1, 0.5], 10), trim], [tube([V(0.142, 1.384, 0.012 * s), V(0.125, 1.383, 0.048 * s), V(0.09, 1.38, 0.078 * s)], 0.01, 0.008, 6), dark],
      ...range(8).map((i): Part => [ball(0.0065, 0.185 - Math.floor(i / 4) * 0.03, 1.33 - (i % 4) * 0.016, (0.034 + Math.floor(i / 4) * 0.02) * s, [1, 1, 1], 6), ['#050506', 0.9, 0, 0, 0]])]),
    [loft([[0, 1.155, 0, 0.118, 0.12], [0, 1.19, 0, 0.104, 0.108]], { sides: 22, fine: 2, ends: 'flat', shape: (a) => 1 + 0.03 * Math.sin(a * 14) }), ['#4a4d50', 0.6, 0.7, 0, 2.2]],
  ];
  return [
    [loft([[0.005, 1.17, 0, 0.092, 0.095], [0.02, 1.26, 0, 0.11, 0.125], [0.018, 1.36, 0, 0.118, 0.135], [0.0, 1.45, 0, 0.098, 0.115], [-0.01, 1.495, 0, 0.04, 0.05]], { sides: 26 }), metal],
    // Nothing behind the opening.
    [loft([[0.105, 1.3, 0, 0.074, 0.03], [0.118, 1.36, 0, 0.08, 0.028], [0.1, 1.405, 0, 0.07, 0.03]], { sides: 16 }), ['#050506', 0.9, 0, 0, 0]],
    ...(eyes ? both((s): Part[] => [[ball(0.019, 0.142, 1.358, 0.036 * s, [0.6, 0.75, 1.3], 10), dark]]) : []),
    [loft([[0.05, 1.21, 0, 0.1, 0.09], [0.075, 1.27, 0, 0.1, 0.088], [0.085, 1.315, 0, 0.098, 0.078]], { sides: 22, ends: 'flat', shape: (a) => 1 + 0.16 * Math.exp(-(((a - 1.57) / 0.25) ** 2)) }), metal],
    ...range(5).map((i): Part => [taper(V(0.155 - Math.abs(i - 2) * 0.017, 1.312, (i - 2) * 0.034), V(0.142 - Math.abs(i - 2) * 0.015, 1.41, (i - 2) * 0.03), 0.0065, 0.0065, 5), trim]),
    [sheet((u, v) => { const a = (u - 0.5) * 2.2; return V(0.02 + Math.cos(a) * (0.137 + v * 0.02), 1.41 + v * 0.028 - 0.01 * Math.cos(a), Math.sin(a) * (0.12 + v * 0.01)); }, 16, 2, 0.014), trim],
    [loft([[0.12, 1.45, 0, 0.012, 0.012], [0.03, 1.52, 0, 0.012, 0.03], [-0.09, 1.49, 0, 0.012, 0.03], [-0.13, 1.38, 0, 0.012, 0.02]], { sides: 8 }), trim],
  ];
}
/** Feathers from the top of a helmet. */
const plume = (color: string, dark: string, from: Vector3): Part => {
  const g = loft([[from.x, from.y, 0, 0.012], [from.x - 0.03, from.y + 0.09, 0, 0.03, 0.03], [from.x - 0.13, from.y + 0.13, 0, 0.042, 0.05], [from.x - 0.23, from.y + 0.04, 0, 0.04, 0.05], [from.x - 0.27, from.y - 0.12, 0, 0.02, 0.03], [from.x - 0.26, from.y - 0.2, 0, 0.004]], { sides: 14, fine: 4, shape: (a, t) => 1 + 0.2 * Math.sin(a * 6 + t * 26) });
  return [paint(g, color, [dark, (p) => 0.5 * (1 + Math.sin(p.x * 90 + p.y * 60))]), ['#fff', 0.8, 0, 0, 1.4]];
};

function knight(lion: boolean): Part[] {
  const metal: Stuff = lion ? ['#9aa0a5', 0.3, 0.95, 0, 0.4] : ['#8b8f92', 0.38, 0.92, 0, 0.6];
  const trim: Stuff = lion ? GOLD : ['#6a6258', 0.45, 0.85, 0, 0.5];
  const suit: Plate = { metal, trim, under: ['#33363a', 0.6, 0.6, 0, 2.2] };
  const [main, other] = lion ? ['#8e1b1e', '#d2a540'] : ['#c9c2ae', '#1d3a63'];
  const cloth: Stuff = ['#fff', 0.85, 0, 0, 0.9];
  const quarter = (y: number, z: number) => (y > 0.9) === (z > 0);
  const parts: Part[] = [...plate(suit)];
  // A surcoat, quartered, open at the sides.
  for (const front of [1, -1]) {
    const g = sheet((u, v) => {
      const a = (u - 0.5) * 2.3;
      const y = 1.13 - v * 0.62;
      const r = v < 0.55 ? 0.012 + 0.0 * v : 0.012 + (v - 0.55) * 0.12;
      const body = y > 1.05 ? 0.13 - (y - 1.05) * 0.35 : 0.158 - Math.max(0, 0.98 - y) * 0.16 + Math.max(0, 0.8 - y) * 0.4;
      return V(front * Math.cos(a) * (body + r) + 0.004, y - (v > 0.95 ? 0.02 * Math.sin(u * 40) : 0), front * Math.sin(-a) * (body + r) * 1.1 * (y > 1.05 ? 1.1 : 1));
    }, 12, 9, 0.01);
    parts.push([paint(g, main, [other, (p) => (quarter(p.y, p.z) ? 1 : 0)], ['#2a1a12', (p) => 0.6 - (p.y - 0.5) * 4]), cloth]);
  }
  parts.push([loft([[0.004, 0.785, 0, 0.158, 0.137], [0.004, 0.83, 0, 0.16, 0.14]], { sides: 26, fine: 1, ends: 'flat' }), LEATHER], [ball(0.028, 0.142, 0.807, 0, [0.4, 1, 1], 12), trim]);
  parts.push(...helm(lion ? 'great' : 'snout', metal, trim, null));
  if (lion) parts.push(plume('#a3201f', '#5c0f12', V(0.02, 1.5, 0)));
  // Sword arm.
  const [elbow, wrist] = [V(0.03, 0.87, -0.33), V(0.25, 0.9, -0.33)];
  parts.push(...plateArm(V(-0.01, 1.09, -0.2), elbow, wrist, lion ? V(0.45, 1, 0.05) : V(1, 0.1, 0), suit));
  // A sword for standing behind a shield, a lance for coming at you.
  if (lion) parts.push(...held(sword(0.72), posed(0.3, 0.907, -0.33, 1.05), 'Knight’s sword'));
  else parts.push(...held(lance(main, other), posed(0.3, 0.907, -0.33, 0.1), 'Lance'));
  // Shield arm.
  parts.push(...plateArm(V(-0.01, 1.09, 0.2), V(0.07, 0.86, 0.32), V(0.24, 0.9, 0.24), V(0, 1, 0), suit));
  const shield = parts.length;
  const face = sheet((u, v) => {
    const y = 1.2 - v * 0.62;
    const half = lion ? 0.2 * Math.min(1, (1 - v) * 2.1) ** 0.62 : 0.2 * Math.sqrt(Math.max(0.0, 1 - ((v - 0.5) * 2) ** 2));
    const z = (u - 0.5) * 2 * Math.max(0.004, half);
    return V(0.375 - z * z * 1.6, y - (lion ? 0 : -0.0), 0.25 + z * -1);
  }, 10, 10, 0.03);
  parts.push([paint(face, main, [other, (p) => (quarter(p.y, p.z - 0.25) ? 1 : 0)], ['#20160f', (p) => 0.75 * near(0.33, 0.74, 0.3, 0.13)(p)]), ['#fff', 0.55, 0.15, 0, 1.1]]);
  const rim = range(29).map((i) => {
    const t = i / 28;
    if (!lion) { const a = t * 6.28; const z = Math.sin(a) * 0.2; return V(0.378 - z * z * 1.6, 0.89 + Math.cos(a) * 0.31, 0.25 + z); }
    const v = Math.abs(t - 0.5) * 2;
    const down = Math.min(1, v / 0.8);
    const z = (t < 0.5 ? -1 : 1) * (v > 0.8 ? 0.2 * (1 - (v - 0.8) / 0.2) : 0.2 * Math.min(1, down * 2.1) ** 0.62);
    return V(0.38 - z * z * 1.6, 0.58 + down * 0.62, 0.25 + z);
  });
  parts.push([tube(rim, 0.013, 0.013, 6, 1), trim], [ball(0.05, 0.385, 0.91, 0.25, [0.5, 1, 1], 14), trim]);
  if (lion) parts.push(...both((s): Part[] => [[loft([[0.375, 1.08, 0.25 + 0.05 * s, 0.01], [0.38, 1.03, 0.25 + 0.075 * s, 0.018, 0.01], [0.372, 0.97, 0.25 + 0.05 * s, 0.006]], { sides: 7 }), GOLD]]));
  pin(parts.slice(shield), V(0.29, 0.91, 0.22));
  return parts;
}
/** Lying along x from the grip. */
const sword = (long: number, wide = 0.036): Part[] => [
  [blade([[0.06, -wide], [long * 0.85, -wide * 0.72], [long, 0], [long * 0.85, wide * 0.72], [0.06, wide]], 0.007, 0.014), STEEL],
  [taper(V(0.06, 0, 0), V(long * 0.7, 0, 0), 0.007, 0.004, 5), ['#5a6066', 0.4, 0.9, 0, 0.2]],
  [loft([[0.05, -0.13, 0, 0.012], [0.062, -0.05, 0, 0.014], [0.055, 0, 0, 0.02], [0.062, 0.05, 0, 0.014], [0.05, 0.13, 0, 0.012]], { sides: 8 }), GOLD],
  [taper(V(-0.11, 0, 0), V(0.05, 0, 0), 0.015, 0.017, 9), LEATHER],
  [ball(0.03, -0.13, 0, 0, [1, 1, 0.7], 12), GOLD],
];
const lance = (main: string, other: string): Part[] => {
  const pole = loft([[-0.42, 0, 0, 0.022], [-0.1, 0, 0, 0.024], [0.1, 0, 0, 0.034], [0.55, 0, 0, 0.024], [0.86, 0, 0, 0.013]], { sides: 11, fine: 8, ends: 'flat' });
  // Striped like a barber's pole.
  return [
    [paint(pole, main, [other, (p) => Math.sin(p.x * 34 + Math.atan2(p.z, p.y)) * 3]), ['#fff', 0.5, 0.05, 0, 0.7]],
    [loft([[0.075, 0, 0, 0.03], [0.1, 0, 0, 0.075], [0.14, 0, 0, 0.09]], { sides: 18, fine: 3, hollow: 0.012 }), STEEL],
    [loft([[0.84, 0, 0, 0.022], [0.87, 0, 0, 0.026], [0.98, 0, 0, 0.002]], { sides: 7, fine: 1 }), STEEL],
    [sheet((u, v) => V(0.8 - u * 0.24, -0.015 - v * 0.13 * (1 - Math.abs(v - 0.5) * u * 0.8) - u * 0.02, 0.025 * Math.sin(u * 7 + v)), 7, 3, 0.008), [other, 0.85, 0, 0, 0.8]],
  ];
};

/** Drawn at the size of a person and made larger. Asleep it leans on its sword; awake, something looks out. */
function armour(awake: boolean): Part[] {
  const metal: Stuff = ['#7f8a94', 0.28, 0.96, 0, 0.5];
  const suit: Plate = { metal, trim: GOLD, under: awake ? ['#ff5a1e', 0.5, 0, 0.75, 0] : ['#0a0a0c', 0.9, 0, 0, 0.6], stout: 1.12 };
  const parts: Part[] = [...plate(suit), ...helm('winged', metal, GOLD, awake ? '#ff6a1e' : null)];
  // Etched gold down the breast, and roses on the knees.
  parts.push(...both((s): Part[] => [
    [tube([V(0.168, 1.02, 0.03 * s), V(0.17, 0.97, 0.07 * s), V(0.158, 0.91, 0.05 * s), V(0.156, 0.87, 0.012 * s)], 0.007, 0.007, 5), GOLD],
    [loft([[-0.02, 1.15, 0.27 * s, 0.03, 0.02], [-0.03, 1.23, 0.3 * s, 0.024, 0.014], [-0.06, 1.33, 0.3 * s, 0.003]], { sides: 8 }), GOLD],
    [loft([[0.0, 1.42, 0.12 * s, 0.022], [-0.03, 1.5, 0.17 * s, 0.026, 0.014], [-0.09, 1.6, 0.185 * s, 0.02, 0.01], [-0.16, 1.66, 0.16 * s, 0.003]], { sides: 8, fine: 4 }), GOLD],
  ]));
  // A torn cape.
  parts.push([paint(sheet((u, v) => { const a = Math.PI + (u - 0.5) * 2.2; const r = 0.17 + v * 0.1 + 0.022 * v * Math.sin(u * 30); return V(Math.cos(a) * r * 0.95 - 0.02 - v * 0.03, 1.13 - v * (0.86 - 0.16 * rag(u, 4)), Math.sin(a) * r * 1.15); }, 20, 7, 0.012), '#4c1526', ['#1c0a12', (p) => 1 - p.y]), ['#fff', 0.85, 0, 0, 1.2]]);
  parts.push(plume('#5a1a30', '#260a16', V(0.0, 1.5, 0)));
  const tall = sword(0.98, 0.05);
  if (awake) {
    parts.push(...plateArm(V(-0.01, 1.1, 0.215), V(0.1, 0.9, 0.34), V(0.27, 1.04, 0.24), V(0.1, 1, 0.3), suit, 1.12), ...plateArm(V(-0.01, 1.1, -0.215), V(0.1, 0.85, -0.3), V(0.29, 0.9, -0.12), V(0.1, 1, 0.3), suit, 1.12));
    const how = posed(0.33, 1.06, 0.2, 1.3, 0);
    parts.push(...held(tall, how, 'Greatsword'));
  } else {
    parts.push(...plateArm(V(-0.01, 1.1, 0.215), V(0.06, 0.88, 0.33), V(0.25, 0.94, 0.09), V(0, 0, 1), suit, 1.12), ...plateArm(V(-0.01, 1.1, -0.215), V(0.06, 0.86, -0.33), V(0.25, 0.92, -0.09), V(0, 0, 1), suit, 1.12));
    const how = posed(0.3, 0.99, 0, -Math.PI / 2, Math.PI / 2);
    parts.push(...held(tall, how, 'Greatsword'));
  }
  return parts;
}

export const castle: Record<string, Foe> = {
  ghost: { build: 'ghost', looks: [() => ghost('#7fb0a5', '#06100f', '#8dffe0', false), () => ghost('#9c8bc4', '#0f0a1c', '#e0a8ff', true)] },
  knight: { build: 'person', looks: [() => knight(true), () => knight(false)] },
  armour: { build: ['statue', 'big'], size: 1.22, bulk: 1.3, looks: [() => armour(false), () => armour(true)] },
};
