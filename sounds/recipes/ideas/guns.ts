import type { Sketch } from '../../kit';
import { sound, under, type Sound } from '../../types';

/** One mechanical click. */
function click(s: Sketch, t: number, f: number, g = 0.7): void {
  s.noise({ t, bp: f, q: 2.5, d: 0.035, g });
  s.tone({ t, type: 'triangle', f: [f * 0.3, f * 0.18], bend: 0.02, d: 0.045, g: g * 0.6 });
}
/** Something sliding, such as a pump or a bolt. */
function slide(s: Sketch, t: number, from: number, to: number, g = 0.7): void {
  s.noise({ t, bp: [from, to], q: 2, d: 0.1, a: 0.04, g });
}

const machineGun = under('Machine gun', [
  sound('machine-fire', 'Machine gun burst', 'Several weak shots. Only the first and last are sharp, so it does not tire the ears.', 'idea: weapon fires', 'effect', {
    'Soft chatter': (s) => {
      for (let i = 0; i < 7; i++) {
        const t = i * 0.082 + s.between(0, 0.012);
        const g = 0.94 ** i;
        s.tone({ t, type: 'triangle', f: [s.between(330, 390), 105], bend: 0.03, d: 0.07, g: 0.8 * g });
        s.noise({ t, kind: 'pink', bp: s.between(750, 1000), q: 0.9, d: 0.05, g: 0.9 * g });
        if (i === 0 || i === 6) s.noise({ t, hp: 3200, d: 0.04, g: 0.5, wet: 0.4 });
      }
    },
    'Rattling mechanism': (s) => {
      for (let i = 0; i < 9; i++) {
        const t = i * 0.062 + s.between(0, 0.008);
        const g = 0.95 ** i;
        s.noise({ t, bp: i % 2 ? 1250 : 820, q: 4, d: 0.045, g: 1.6 * g });
        s.tone({ t, f: [230, 90], bend: 0.025, d: 0.05, g: 0.7 * g });
      }
      s.noise({ t: 0.5, kind: 'pink', bp: [1400, 500], d: 0.25, g: 0.4, wet: 0.5 });
    },
  }),
  sound('machine-impact', 'Machine gun hits', 'A row of small hits.', 'idea: shot lands', 'effect', {
    'Row of taps': (s) => {
      for (let i = 0; i < 5; i++) {
        const t = i * 0.082;
        s.tone({ t, f: [s.between(420, 620), 190], bend: 0.02, d: 0.05, g: 0.7 });
        s.noise({ t, kind: 'crackle', bp: 2100, d: 0.05, g: 1.6 });
      }
    },
    'Walking up the target': (s) => {
      for (let i = 0; i < 6; i++) s.noise({ t: i * 0.07, kind: 'pink', bp: 600 * 1.28 ** i, q: 3, d: 0.06, g: 1.4 });
      s.thud({ t: 0.4, f: 110, d: 0.12, g: 0.5 });
    },
  }),
  sound('machine-reload', 'Machine gun reload', 'A new belt of bullets.', 'idea: weapon reload', 'effect', {
    'Feeding the belt': (s) => {
      for (let i = 0; i < 8; i++) click(s, i * 0.055, 1500 + (i % 2) * 500, 0.7 + i * 0.03);
      click(s, 0.56, 800, 1);
    },
    'Drum and bolt': (s) => {
      s.thud({ f: 145, d: 0.12, g: 0.7, slap: 1300 });
      s.tone({ t: 0.12, type: 'triangle', f: [240, 520, 380], d: 0.36, a: 0.08, trem: [38, 0.9], g: 0.5 });
      slide(s, 0.52, 1000, 2600);
      click(s, 0.62, 1900, 0.9);
    },
  }),
  sound('machine-empty', 'Machine gun empty', 'Out of bullets.', 'idea: fire with no ammo', 'menu', {
    'Clicks running down': (s) => {
      for (const [i, t] of [0, 0.07, 0.17, 0.32].entries()) click(s, t, 1300 - i * 170, 0.6 - i * 0.08);
    },
    'Motor with no load': (s) => s.tone({ type: 'triangle', f: [420, 560, 210], d: 0.4, a: 0.05, h: 0.1, trem: [24, 0.9], g: 0.5 }),
  }),
]);

const shotgun = under('Shotgun', [
  sound('shotgun-fire', 'Shotgun shot', 'A boom, then the pump.', 'idea: weapon fires', 'blast', {
    'Boom, pump, shell': (s) => {
      s.noise({ lp: [4200, 260], d: 0.36, g: 1, drive: 2, wet: 0.25 });
      s.tone({ f: [170, 48], bend: 0.1, d: 0.3, g: 1 });
      slide(s, 0.5, 900, 1700, 0.35);
      slide(s, 0.64, 1900, 1000, 0.4);
      click(s, 0.73, 1500, 0.35);
      for (const [t, g] of [[0.92, 0.12], [1.02, 0.07]] as const) s.ring({ t, f: 1900, ratios: [1, 1.7], d: 0.14, g });
    },
    'Barn door': (s) => {
      s.noise({ kind: 'pink', bp: [900, 300], q: 0.6, d: 0.28, g: 1.6, drive: 3 });
      s.tone({ type: 'triangle', f: [240, 60], bend: 0.06, d: 0.22, g: 0.9 });
      s.noise({ t: 0.05, kind: 'pink', bp: [500, 200], q: 0.8, d: 0.45, g: 0.4, wet: 0.5 });
      click(s, 0.46, 900, 0.6);
      click(s, 0.6, 700, 0.75);
    },
  }),
  sound('shotgun-impact', 'Shotgun hits', 'Many pellets at once.', 'idea: shot lands', 'effect', {
    'Spray of pellets': (s) => {
      s.thud({ f: 95, d: 0.12, g: 0.4 });
      for (let i = 0; i < 9; i++) s.noise({ t: i * s.between(0.012, 0.02), bp: s.between(1200, 4200), q: 3, d: 0.03, g: 1.8 });
    },
    'Knocked off its feet': (s) => {
      s.noise({ kind: 'pink', bp: [1600, 420], q: 0.8, d: 0.14, g: 1.5 });
      s.tone({ f: [260, 62], bend: 0.09, d: 0.24, g: 0.9 });
      s.noise({ t: 0.16, kind: 'pink', bp: [700, 350], q: 1.5, d: 0.3, a: 0.08, g: 0.6 });
    },
  }),
  sound('shotgun-reload', 'Shotgun reload', 'Shells go in one at a time.', 'idea: weapon reload', 'effect', {
    'Shell by shell': (s) => {
      for (const t of [0, 0.24, 0.48]) {
        slide(s, t, 700, 1500, 0.55);
        click(s, t + 0.09, 1150, 0.8);
      }
    },
    'Break and slam': (s) => {
      click(s, 0, 800);
      s.tone({ t: 0.03, type: 'triangle', f: [190, 270], d: 0.12, a: 0.05, trem: [33, 0.7], g: 0.4 });
      for (const t of [0.24, 0.33]) s.tone({ t, f: [520, 390], bend: 0.03, d: 0.08, g: 0.6 });
      s.thud({ t: 0.55, f: 100, d: 0.18, g: 0.9, slap: 1700 });
    },
  }),
  sound('shotgun-empty', 'Shotgun empty', 'No shells left.', 'idea: fire with no ammo', 'menu', {
    'Hollow clack': (s) => {
      s.ring({ f: 330, ratios: [1, 2.3], d: 0.12, g: 0.7 });
      s.noise({ bp: 900, q: 2, d: 0.04, g: 0.6 });
    },
    'Loose pump': (s) => {
      slide(s, 0, 800, 1300, 0.6);
      slide(s, 0.14, 1300, 700, 0.6);
    },
  }),
]);

const laser = under('Laser rifle', [
  sound('laser-fire', 'Laser rifle beam', 'It charges, then holds one straight beam.', 'idea: weapon fires', 'blast', {
    'Whine, then beam': (s) => {
      s.tone({ f: [420, 1760], bend: 0.36, d: 0.38, a: 0.34, g: 0.28 });
      for (const detune of [-9, 9]) s.tone({ t: 0.38, type: 'sawtooth', f: 880, detune, lp: 4200, d: 0.55, a: 0.004, h: 0.4, g: 0.35, wet: 0.2 });
      s.tone({ t: 0.38, f: [220, 110], d: 0.3, g: 0.5 });
      s.noise({ t: 0.38, hp: 5000, d: 0.5, h: 0.3, g: 0.12 });
    },
    'Three ticks, held note': (s) => {
      for (const [i, t] of [0, 0.13, 0.22].entries()) s.tone({ t, f: 1320 + i * 220, d: 0.04, g: 0.3 });
      s.tone({ t: 0.32, f: 1175, d: 0.7, a: 0.006, h: 0.5, fm: [1.5, 1.2, 0.9], g: 0.5, wet: 0.2 });
      s.tone({ t: 0.32, type: 'square', f: 587, lp: 2200, d: 0.65, a: 0.006, h: 0.45, g: 0.2 });
    },
  }),
  sound('laser-impact', 'Laser rifle hits', 'It burns straight through.', 'idea: shot lands', 'effect', {
    'Burning through': (s) => {
      s.noise({ bp: [1500, 6500], q: 1.4, d: 0.5, a: 0.04, h: 0.25, g: 0.9 });
      s.tone({ type: 'sawtooth', f: [880, 930], lp: 3000, d: 0.4, h: 0.25, g: 0.2 });
      s.noise({ t: 0.46, bp: 1100, q: 2, d: 0.07, g: 1 });
    },
    'Melting edge': (s) => {
      s.tone({ f: [1900, 350], d: 0.45, a: 0.01, vib: [31, 70], g: 0.5 });
      s.bubbles({ t: 0.22, d: 0.35, n: 5, f: [320, 560], g: 0.5 });
    },
  }),
  sound('laser-reload', 'Laser rifle reload', 'The crystal cools and turns.', 'idea: weapon reload', 'effect', {
    'Cooling vent': (s) => {
      s.noise({ hp: [6500, 2200], d: 0.6, a: 0.02, g: 0.5 });
      for (const t of [0.42, 0.52, 0.6]) s.tone({ t, f: 2350, d: 0.03, g: 0.3 });
      click(s, 0.7, 1700, 0.8);
    },
    'Turning the crystal': (s) => {
      for (const [i, f] of [1245, 1397, 1568, 1865].entries()) s.tone({ t: i * 0.12, f, d: 0.2, fm: [2.76, 0.5, 0.05], g: 0.4 });
      s.tone({ t: 0.5, f: [440, 880], d: 0.3, a: 0.15, g: 0.25 });
    },
  }),
  sound('laser-empty', 'Laser rifle empty', 'No charge left.', 'idea: fire with no ammo', 'menu', {
    'Whine that fails': (s) => s.tone({ f: [420, 900, 260], d: 0.36, a: 0.1, h: 0.05, g: 0.5 }),
    'Dying blink': (s) => {
      for (const [t, g] of [[0, 0.5], [0.12, 0.35], [0.27, 0.2]] as const) s.tone({ t, f: 1480, d: 0.045, g });
    },
  }),
]);

const acid = under('Acid gun', [
  sound('acidgun-fire', 'Acid gun shot', 'Pump, squirt, sizzle.', 'idea: weapon fires', 'effect', {
    'Pump, squirt, sizzle': (s) => {
      s.tone({ type: 'triangle', f: [190, 280], d: 0.09, a: 0.03, g: 0.7 });
      s.noise({ bp: [700, 1300], q: 3, d: 0.09, a: 0.03, g: 0.8 });
      s.noise({ t: 0.13, bp: [3000, 1500], q: 1.6, d: 0.28, a: 0.015, h: 0.12, trem: [22, 0.5], g: 1 });
      s.noise({ t: 0.36, hp: 4000, d: 0.5, a: 0.05, trem: [39, 0.7], g: 0.3 });
    },
    'Pressure hose': (s) => {
      s.tone({ f: [520, 390], bend: 0.03, d: 0.05, g: 0.6 });
      s.noise({ t: 0.03, kind: 'pink', bp: [1000, 2300, 1300], q: 2.2, d: 0.55, a: 0.05, h: 0.3, trem: [14, 0.7], g: 1.4 });
      s.bubbles({ t: 0.4, d: 0.35, n: 5, f: [500, 900], g: 0.3 });
    },
  }),
  sound('acidgun-impact', 'Acid gun hits', 'It sticks and eats in.', 'idea: shot lands', 'effect', {
    'Slap and fizz': (s) => {
      s.noise({ kind: 'pink', bp: [1300, 600], q: 2, d: 0.1, g: 1.6 });
      s.noise({ t: 0.08, kind: 'crackle', bp: [4200, 2600], q: 1, d: 0.7, a: 0.08, h: 0.15, g: 3, rate: 1.9 });
    },
    'Eating through': (s) => {
      s.tone({ f: [420, 160], bend: 0.05, d: 0.1, g: 0.8 });
      s.noise({ t: 0.05, hp: 2600, d: 0.6, a: 0.05, h: 0.15, trem: [17, 0.9], g: 0.5 });
      s.bubbles({ t: 0.1, d: 0.6, n: 9, f: [300, 1000], g: 0.5 });
    },
  }),
  sound('acidgun-reload', 'Acid gun reload', 'The tank fills up.', 'idea: weapon reload', 'effect', {
    'Tank filling': (s) => {
      for (let i = 0; i < 10; i++) s.tone({ t: i * 0.06, f: [260 + i * 45, 420 + i * 70], d: 0.08, g: 0.6 });
      click(s, 0.68, 1400, 0.9);
    },
    'Canister twist': (s) => {
      s.noise({ bp: [900, 2100], q: 3, d: 0.16, a: 0.08, trem: [48, 0.9], g: 1 });
      s.noise({ t: 0.2, hp: 3500, d: 0.16, g: 0.5 });
      s.noise({ t: 0.42, bp: [2100, 900], q: 3, d: 0.16, a: 0.08, trem: [48, 0.9], g: 1 });
      s.tone({ t: 0.6, f: [310, 200], d: 0.09, g: 0.7 });
    },
  }),
  sound('acidgun-empty', 'Acid gun empty', 'Nothing left in the tank.', 'idea: fire with no ammo', 'menu', {
    'Spitting air': (s) => {
      for (const t of [0, 0.09, 0.16]) s.noise({ t, bp: 1900, q: 1.5, d: 0.05, a: 0.01, g: 0.6 });
    },
    'Last drops': (s) => {
      for (const [t, f] of [[0, 640], [0.16, 520], [0.34, 760]] as const) s.tone({ t, f: [f, f * 1.8], bend: 0.05, d: 0.08, g: 0.5 });
    },
  }),
]);

export const guns: Sound[] = [...machineGun, ...shotgun, ...laser, ...acid];
