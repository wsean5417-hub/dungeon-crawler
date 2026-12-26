/** Overgrown temple: beetles, wasps, and a plant that has learned to wait. */
import { Matrix4, type Vector3 } from 'three';
import { dice } from '../engine/random';
import { both, type Bump, loft, loose, lump, near, paint, range, type Ring, sheet, step, tube } from './clay';
import type { Foe } from './foes';
import { ball, glow, type Part, type Stuff, V } from './real';

const MOSS: Stuff = ['#3d5220', 1, 0, 0, 3];

/** Armoured from nose to tail. One has a horn to toss you with, the other has jaws like antlers. */
function beetle(wing: string, sheen: string, dark: string, stag: boolean): Part[] {
  const gloss: Stuff = ['#fff', 0.16, 0.55, 0, 0.5];
  const leg: Stuff = [dark, 0.3, 0.35, 0, 0.8];
  // Wing cases: grooved lengthwise, split down the middle.
  const cases = lump([0.37, 0.27, 0.29], [], {
    around: 44, up: 26,
    before: (p) => {
      if (p.y < 0) p.y *= 0.45;
      const a = Math.atan2(p.z, p.y);
      const line = Math.max(0, Math.cos(a * 11)) ** 3 * 0.022 * step(-0.95, -0.4, p.x) * step(0.95, 0.5, p.x);
      p.multiplyScalar(1 - line - 0.07 * Math.exp(-((p.z / 0.035) ** 2)) * step(0, 0.3, p.y));
      p.z *= 1 + 0.12 * step(0.2, -0.5, p.x);
    },
  }).translate(-0.15, 0.33, 0);
  paint(cases, wing, [sheen, (p) => 0.85 * Math.max(0, Math.sin(p.x * 7 + p.y * 9 + 0.6))], [dark, (p) => 0.95 - (p.y - 0.28) * 9], ...(stag ? [[dark, (p: Vector3) => (Math.sin(p.x * 21 + 1) + Math.cos(p.z * 26) > 0.75 ? 0.95 : 0)] as [string, (p: Vector3) => number]] : []));
  const shield = lump([0.17, 0.2, 0.24], [[0.04, 0.19, 0, 0.07, 0.03], ...[1, -1].map((s): Bump => [-0.02, 0.14, 0.15 * s, 0.06, 0.022])], { around: 30, up: 18, before: (p) => { if (p.y < 0) p.y *= 0.6; } }).translate(0.24, 0.32, 0);
  paint(shield, sheen, [wing, (p) => Math.sin(p.z * 14) ** 2], [dark, (p) => 0.9 - (p.y - 0.28) * 8]);
  const parts: Part[] = [
    [cases, gloss], [shield, gloss],
    [loft([[-0.46, 0.27, 0, 0.12, 0.08], [-0.2, 0.22, 0, 0.23, 0.12], [0.1, 0.22, 0, 0.2, 0.11], [0.32, 0.25, 0, 0.12, 0.08]], { sides: 18, fine: 3, shape: (_, t) => 1 + 0.04 * Math.sin(t * 40) }), ['#5c3d22', 0.45, 0, 0, 1.3]],
    // Head.
    [lump([0.115, 0.085, 0.115], [[0.08, 0.05, 0, 0.05, 0.02]], { around: 20, up: 14 }).translate(0.42, 0.27, 0), leg],
    [ball(0.09, -0.2, 0.55, 0.12, [1.5, 0.45, 0.9], 12), MOSS], [ball(0.07, -0.33, 0.5, -0.1, [1.3, 0.4, 1], 10), MOSS],
    ...range(4).map((i): Part => [tube([V(-0.22 + i * 0.03, 0.58, 0.11), V(-0.24 + i * 0.05, 0.65, 0.12 + i * 0.012), V(-0.28 + i * 0.085, 0.68 - (i % 2) * 0.03, 0.13 + i * 0.02)], 0.009, 0.004, 5, 2), ['#7d9a35', 0.7, 0, 0, 0.8]]),
  ];
  if (!stag) parts.push(
    [loft([[0.46, 0.3, 0, 0.06], [0.58, 0.38, 0, 0.045], [0.68, 0.54, 0, 0.032], [0.66, 0.69, 0, 0.024], [0.6, 0.76, 0, 0.016, 0.012]], { sides: 11, fine: 4 }), leg],
    ...both((s): Part[] => [[loft([[0.62, 0.72, 0.004 * s, 0.018], [0.62, 0.78, 0.045 * s, 0.015], [0.66, 0.82, 0.08 * s, 0.003]], { sides: 7 }), leg]]),
    [loft([[0.27, 0.47, 0, 0.055], [0.37, 0.56, 0, 0.036], [0.5, 0.58, 0, 0.004]], { sides: 10, fine: 4 }), leg],
  );
  parts.push(...both((s) => {
    const own: Part[] = [
      [ball(0.029, 0.483, 0.3, 0.088 * s, [1, 1, 1], 12), glow('#ff9a1e', 1.5)],
      [tube([V(0.5, 0.26, 0.07 * s), V(0.6, 0.27, 0.16 * s), V(0.66, 0.31, 0.2 * s)], 0.011, 0.008, 6), leg],
      ...range(3).map((i): Part => [ball(0.021, 0.67 + i * 0.022, 0.315 + i * 0.012, (0.205 + i * 0.006) * s, [0.7, 1.5, 0.5], 7), ['#a8672c', 0.6, 0, 0, 0.8]]),
      [loft([[0.5, 0.23, 0.05 * s, 0.025], [0.57, 0.21, 0.06 * s, 0.02], [0.6, 0.2, 0.015 * s, 0.003]], { sides: 7 }), leg],
    ];
    if (stag) {
      own.push([loft([[0.47, 0.28, 0.065 * s, 0.045], [0.6, 0.31, 0.17 * s, 0.038], [0.74, 0.35, 0.17 * s, 0.03], [0.83, 0.37, 0.06 * s, 0.004]], { sides: 10, fine: 5 }), leg]);
      for (const [x, z, long] of [[0.64, 0.175, 0.07], [0.72, 0.172, 0.055], [0.78, 0.13, 0.04]] as const) own.push([loft([[x, 0.335, z * s, 0.022], [x + 0.02, 0.345, (z - long) * s, 0.003]], { sides: 7, fine: 2 }), leg]);
    }
    for (const [x, reach] of [[-0.32, -0.2], [-0.02, 0.02], [0.24, 0.2]] as const) {
      own.push([loft([[x, 0.25, 0.16 * s, 0.05], [x + reach * 0.4, 0.34, 0.34 * s, 0.052, 0.06], [x + reach * 0.55, 0.36, 0.41 * s, 0.03]], { sides: 9 }), loose(leg)],
        [loft([[x + reach * 0.55, 0.37, 0.4 * s, 0.03], [x + reach * 0.8, 0.22, 0.5 * s, 0.034, 0.042], [x + reach, 0.07, 0.54 * s, 0.018], [x + reach * 1.25, 0.018, 0.56 * s, 0.014], [x + reach * 1.5, 0.008, 0.575 * s, 0.004]], { sides: 8, fine: 3 }), loose(leg)],
        ...range(3).map((i): Part => { const t = 0.25 + i * 0.25; const p = V(x + reach * (0.55 + 0.45 * t), 0.37 - 0.3 * t, (0.4 + 0.14 * t) * s); return [loft([[p.x, p.y, p.z, 0.014], [p.x + reach * 0.1, p.y - 0.015, p.z + 0.06 * s, 0.002]], { sides: 5, fine: 1 }), loose(leg)]; }));
    }
    return own;
  }));
  return parts;
}

/** Drawn in the air already: her feet hang well clear of the floor. */
function wasp(body: string, band: string, wing: string, edge: string, slim: boolean): Part[] {
  const metal: Stuff = ['#fff', 0.2, 0.45, 0, 0.8];
  const leg: Stuff = [slim ? body : '#2a1a10', 0.3, 0.3, 0, 0.7];
  const line: Ring[] = [[-0.1, 0.83, 0, 0.022], [-0.17, 0.83, 0, 0.03], [-0.27, 0.8, 0, 0.115, 0.12], [-0.42, 0.7, 0, 0.14, 0.145], [-0.55, 0.56, 0, 0.105, 0.105], [-0.61, 0.44, 0, 0.05], [-0.62, 0.38, 0, 0.018]];
  const tail = loft(line, { sides: 24, fine: 7, shape: (_, t) => 1 + 0.07 * ((t * 6.5) % 1) });
  paint(tail, body, [band, (p) => { const t = Math.hypot(p.x + 0.12, (p.y - 0.83) * 0.9) * 13.5; return Math.sin(t * 1.55) * 3 - (slim ? 1.7 : 0.3); }], ['#05060a', (p) => 0.4 - (p.y - 0.4) * 0.6]);
  const parts: Part[] = [
    [tail, metal],
    [tube([V(-0.62, 0.4, 0), V(-0.615, 0.29, 0), V(-0.56, 0.2, 0)], 0.02, 0.0015, 8), ['#120c08', 0.12, 0.6, 0, 0.2]],
    // Thorax with a short pelt.
    [paint(loft([[-0.12, 0.84, 0, 0.05], [-0.04, 0.88, 0, 0.115, 0.12], [0.08, 0.9, 0, 0.125, 0.125], [0.17, 0.9, 0, 0.07, 0.07], [0.22, 0.9, 0, 0.03]], { sides: 26, fine: 4, shape: (a, t) => 1 + 0.04 * Math.sin(a * 13 + Math.sin(t * 30) * 2) }), body, [band, (p) => (p.y - 0.95) * 11 * (slim ? 0.35 : 1)]), ['#fff', 0.6, 0.1, 0, 2.2]],
    [paint(lump([0.085, 0.115, 0.115], [[0.07, -0.05, 0, 0.05, 0.02], [0.075, 0.03, 0, 0.03, 0.012]], { around: 22, up: 15 }), band, [body, (p) => (p.y + 0.01) * 22]).rotateZ(-0.15).translate(0.27, 0.9, 0), metal],
  ];
  parts.push(...both((s) => {
    const own: Part[] = [
      [lump([0.045, 0.082, 0.04], [], { around: 15, up: 11 }).rotateZ(-0.25).rotateY(-0.5 * s).translate(0.305, 0.925, 0.085 * s), ['#6a1208', 0.05, 0.4, 0.35, 0]],
      [tube([V(0.33, 0.97, 0.035 * s), V(0.4, 1.09, 0.07 * s), V(0.5, 1.12, 0.12 * s), V(0.57, 1.05, 0.15 * s), V(0.56, 0.98, 0.15 * s)], 0.015, 0.009, 7), [slim ? edge : '#2a1a10', 0.5, 0, 0, 0.7]],
      [loft([[0.31, 0.82, 0.045 * s, 0.028], [0.38, 0.775, 0.065 * s, 0.024], [0.415, 0.74, 0.012 * s, 0.003]], { sides: 8 }), ['#1a0f08', 0.3, 0.2, 0, 0.6]],
    ];
    for (const [i, [x, y]] of ([[0.13, 0.82], [0.04, 0.8], [-0.05, 0.8]] as const).entries()) {
      const back = -0.07 - i * 0.09;
      own.push([loft([[x, y, 0.07 * s, 0.026], [x + back * 0.2 + 0.05, y - 0.03, 0.2 * s, 0.03], [x + back * 0.5 + 0.04, y - 0.1, 0.25 * s, 0.018], [x + back, y - 0.27, 0.22 * s, 0.015], [x + back * 1.4, y - 0.42 - i * 0.03, 0.17 * s, 0.009], [x + back * 1.4 + 0.045, y - 0.47 - i * 0.03, 0.17 * s, 0.003]], { sides: 7, fine: 3 }), leg]);
    }
    for (const [x, long, broad, sweep, up] of [[0.08, 0.78, 0.25, -0.35, 0.42], [-0.01, 0.52, 0.19, -0.75, 0.24]] as const) {
      const dir = V(Math.sin(sweep), up, Math.cos(sweep) * s).normalize();
      const across = V(-1, -0.12, 0).addScaledVector(dir, 0.35).normalize();
      const spot = (u: number, v: number) => V(x, 0.97, 0.05 * s).addScaledVector(dir, u * long).addScaledVector(across, (v - 0.2) * broad * (0.12 + Math.sin(Math.min(1, u * 1.06) ** 0.8 * Math.PI) ** 0.65 * 0.95)).add(V(0, 0.035 * Math.sin(u * 3) + 0.008 * Math.sin(v * 15), 0));
      own.push([paint(sheet(s > 0 ? spot : (u, v) => spot(u, 1 - v), 13, 5, 0.007), wing, [edge, (p) => step(0.62, 0.98, Math.abs(p.z) / (long * 0.93))]), loose(['#fff', 0.16, 0.2, 0.04, 0.5])]);
      for (const v of [0.03, 0.36, 0.68]) own.push([tube(range(6).map((i) => spot(0.02 + i * (0.19 - v * 0.03), v + 0.06 * Math.sin(i))), v < 0.1 ? 0.013 : 0.008, 0.003, 5, 2), loose([slim ? '#4a1604' : '#3a2410', 0.4, 0.1, 0, 0.5])]);
    }
    return own;
  }));
  return parts;
}

/** Stem, leaves, and a mouth that is mostly teeth. */
function snapper(skin: string, vein: string, flesh: string, tooth: string, flower: string | null): Part[] {
  const roll = dice(flower ? 8 : 3);
  const bark: Stuff = ['#fff', 0.7, 0, 0, 1.8];
  const wet: Stuff = ['#fff', 0.2, 0, 0, 1.3];
  const leafy: Stuff = ['#fff', 0.45, 0, 0, 1.1];
  const green = '#3d5a1e';
  const woody = (g: ReturnType<typeof loft>) => paint(g, '#5e4c2c', [green, (p) => (p.y - 0.05) * 6], ['#2c2214', (p) => 0.7 * Math.max(0, Math.sin(p.x * 60 + p.z * 70 + p.y * 20))]);
  const parts: Part[] = [
    [woody(loft([[0, 0.0, 0, 0.2], [0, 0.1, 0, 0.16], [-0.03, 0.26, 0.01, 0.1], [-0.07, 0.46, 0.03, 0.085], [-0.1, 0.68, 0.02, 0.078], [-0.09, 0.86, 0, 0.085], [0.0, 0.99, 0, 0.1]], { sides: 16, fine: 4, shape: (a, t) => 1 + 0.1 * Math.sin(a * 4 + t * 9) })), bark],
    [ball(0.27, 0, 0.01, 0, [1, 0.25, 1], 18), ['#3a2a1c', 0.95, 0, 0, 2.6]],
  ];
  // Roots, over and under the floor.
  for (const i of range(9)) {
    const a = (i / 9) * Math.PI * 2 + roll(40) / 100;
    const far = 0.36 + roll(16) / 100;
    const bow = roll(10) / 200 - 0.02;
    const at = (r: number, y: number, turn = 0) => V(Math.cos(a + turn) * r, y, Math.sin(a + turn) * r);
    parts.push([woody(tube([at(0.08, 0.13), at(0.19, 0.1 + bow), at(0.29, 0.05 + bow, 0.18), at(far, 0.02, 0.05), at(far + 0.07, -0.015, 0.25)], 0.05, 0.008, 8)), bark]);
  }
  // Leaves round the foot and up the stem.
  const leaf = (from: Vector3, a: number, long: number, wide: number, rise: number, droop: number): Part => {
    const g = sheet((u, v) => {
      const w = wide * Math.sin(Math.min(1, u * 1.02 + 0.02) ** 0.7 * Math.PI) ** 0.8 * (1 + 0.12 * Math.sin(u * 24));
      const side = (v - 0.5) * 2;
      const r = u * long;
      return V(from.x + Math.cos(a) * r - Math.sin(a) * side * w, from.y + rise * Math.sin(u * 2.2) - droop * u * u + Math.abs(side) * w * 0.45, from.z + Math.sin(a) * r + Math.cos(a) * side * w);
    }, 11, 4, 0.012);
    return [paint(g, green, ['#86a03a', (p) => 0.8 - Math.abs(Math.sin(a) * (p.x - from.x) - Math.cos(a) * (p.z - from.z)) * 28], [vein, (p) => (Math.hypot(p.x - from.x, p.z - from.z) / long - 0.6) * 1.8]), leafy];
  };
  for (const i of range(6)) parts.push(leaf(V(0, 0.12, 0), i * 1.05 + 0.4, 0.42 + roll(10) / 100, 0.1, 0.17, 0.2));
  parts.push(leaf(V(-0.07, 0.48, 0.03), 2.4, 0.34, 0.075, 0.12, 0.16), leaf(V(-0.09, 0.62, 0), -2.2, 0.32, 0.07, 0.14, 0.14), leaf(V(-0.05, 0.4, 0), 1.2, 0.3, 0.07, 0.1, 0.12));

  // The mouth: two bowls on a hinge.
  const hinge = V(0.02, 1.02, 0);
  const jaw = (up: number, turn: number) => {
    const how = new Matrix4().makeRotationZ(turn).setPosition(hinge);
    const bowl = (k: number) => sheet((u, v) => {
      const a = u * Math.PI * 2 * up;
      const t = v * Math.PI * 0.5;
      const rim = 1 + 0.035 * Math.sin(u * Math.PI * 24) * v ** 6;
      return V(0.29 + Math.cos(a) * Math.sin(t) * 0.33 * k * rim, up * (Math.cos(t) * (up > 0 ? 0.2 : 0.15) * k + 0.005), Math.sin(a) * Math.sin(t) * 0.255 * k * rim);
    }, 30, 8, 0.01);
    const outer = paint(bowl(1), skin, [vein, (p) => 0.9 * Math.max(0, Math.sin(Math.atan2(p.z, p.x - 0.29) * 9)) ** 3 * step(0.02, 0.1, Math.abs(p.y))], [green, (p) => 0.9 - (p.x + 0.04) * 6]);
    const inner = paint(bowl(0.92), flesh, ['#3a0610', near(0.12, 0, 0, 0.26)], ['#ffb0a0', (p) => 0.55 * Math.max(0, Math.sin(p.x * 90) * Math.sin(p.z * 80) - 0.35)]);
    const own: Part[] = [[outer, wet], [inner, ['#fff', 0.14, 0, 0.05, 1.3]]];
    for (const i of range(17)) {
      const a = -2.35 + (i / 16) * 4.7;
      const [cx, cz] = [Math.cos(a), Math.sin(a)];
      const tall = (0.13 + 0.05 * Math.cos(a) + (i % 2) * 0.03) * (up > 0 ? 1 : 0.85);
      own.push([loft([[0.29 + cx * 0.315, 0.0, cz * 0.243, 0.018], [0.29 + cx * 0.35, -up * tall * 0.5, cz * 0.268, 0.013], [0.29 + cx * 0.33, -up * tall, cz * 0.25, 0.002]], { sides: 6, fine: 2 }), [tooth, 0.35, 0, 0, 0.6]]);
    }
    return own.map(([g, m]): Part => [g.applyMatrix4(how), m]);
  };
  parts.push(...jaw(1, 0.52), ...jaw(-1, -0.22));
  parts.push([paint(tube([V(0.12, 1.0, 0), V(0.3, 0.98, 0.01), V(0.45, 1.01, 0.03), V(0.58, 0.95, 0.07), V(0.68, 0.98, 0.1)], 0.055, 0.012, 9), flesh, ['#ffd0c0', (p) => (p.x - 0.4) * 2]), ['#fff', 0.1, 0, 0.04, 0.8]]);
  parts.push([tube([V(0.52, 0.93, -0.1), V(0.53, 0.84, -0.1)], 0.008, 0.013, 6), ['#d8f0a0', 0.05, 0, 0.2, 0]]);
  if (flower) for (const i of range(9)) {
    // Petals behind the mouth, pretending to be harmless.
    const a = (i / 9) * Math.PI * 2;
    const out = V(-0.25, Math.sin(a), Math.cos(a)).normalize();
    const wide = V(0, Math.cos(a), -Math.sin(a));
    const long = 0.36 + (i % 2) * 0.06;
    parts.push([paint(sheet((u, v) => hinge.clone().add(V(-0.06 - 0.14 * u * u, 0.05, 0)).addScaledVector(out, 0.08 + u * long).addScaledVector(wide, (v - 0.5) * 0.24 * Math.sin((0.12 + 0.85 * u) * Math.PI) ** 0.7).add(V(0.05 * Math.abs(v - 0.5), 0, 0)), 6, 3, 0.012), flower, [vein, (p) => 1 - (p.distanceTo(hinge) - 0.12) * 5]), leafy]);
  } else for (const s of [1, -1]) parts.push(leaf(V(0.0, 1.1, 0.07 * s), 2.5 * s, 0.4, 0.085, 0.24, 0.12));
  // Grabbing vines, with smaller mouths.
  for (const [s, reach, high] of [[1, 0.5, 0.62], [-1, 0.44, 0.44]] as const) {
    const line = [V(-0.04, 0.32, 0.05 * s), V(0.02, 0.36, 0.24 * s), V(0.14, 0.24, 0.4 * s), V(0.32, 0.3, 0.44 * s), V(reach - 0.06, high, 0.36 * s)];
    parts.push([woody(tube(line, 0.045, 0.024, 8, 4)), bark]);
    for (const i of range(5)) { const p = line[1]!.clone().lerp(line[3]!, i / 5).add(V(0, 0.05, 0)); parts.push([loft([[p.x, p.y - 0.06, p.z, 0.014], [p.x - 0.01, p.y + 0.02, p.z + 0.015 * s, 0.002]], { sides: 5, fine: 1 }), [tooth, 0.4, 0, 0, 0.6]]); }
    const tip = line[4]!;
    for (const up of [1, -1]) {
      parts.push([paint(loft([[tip.x - 0.02, tip.y, tip.z, 0.022], [tip.x + 0.06, tip.y + 0.035 * up + 0.02, tip.z, 0.062, 0.02], [tip.x + 0.13, tip.y + 0.055 * up + 0.03, tip.z, 0.045, 0.015], [tip.x + 0.18, tip.y + 0.04 * up + 0.035, tip.z, 0.008]], { sides: 9 }), skin, [flesh, (p) => ((p.y - tip.y - 0.025) * -up + 0.045) * 30]), wet]);
      for (const i of range(3)) parts.push([loft([[tip.x + 0.1 + i * 0.03, tip.y + 0.05 * up + 0.03, tip.z + (i - 1) * 0.035, 0.009], [tip.x + 0.115 + i * 0.03, tip.y + 0.012 * up + 0.03, tip.z + (i - 1) * 0.035, 0.0015]], { sides: 5, fine: 1 }), [tooth, 0.35, 0, 0, 0.4]]);
    }
  }
  return parts;
}

export const jungle: Record<string, Foe> = {
  beetle: { build: 'bug', looks: [() => beetle('#8a1f3f', '#d8862a', '#1c0f16', false), () => beetle('#e07a1c', '#f0b53a', '#15100e', true)] },
  wasp: { build: 'wasp', bulk: 0.85, looks: [() => wasp('#14204e', '#2f63b8', '#e0701a', '#5e1c08', true), () => wasp('#2a160c', '#f0b51e', '#c9a878', '#5a3a20', false)] },
  snapper: { build: 'plant', bulk: 1.2, looks: [() => snapper('#8c1f3a', '#e0a23a', '#d8405a', '#e6dcae', null), () => snapper('#6a2f8a', '#e8d048', '#e0506a', '#f0ead0', '#e8a21e')] },
};
