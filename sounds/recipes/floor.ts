import { sound, type Group } from '../types';

export const floor: Group = {
  id: 'floor',
  name: 'Barrels and floor',
  sounds: [
    sound('barrel-hit', 'Hitting a barrel', 'Your sword or a shot strikes a barrel, just before it blows.', 'burst', 'effect', {
      'Hollow drum': (s) => {
        s.ring({ f: 138, ratios: [1, 1.59, 2.3, 3.6], d: 0.5, g: 0.45 });
        s.noise({ bp: 1500, d: 0.05, g: 0.6 });
      },
      'Punctured tank': (s) => {
        s.ring({ f: 640, ratios: [1, 1.83], d: 0.18, g: 0.35 });
        s.noise({ t: 0.04, bp: [2500, 6500], q: 2, d: 0.35, a: 0.03, h: 0.15, g: 0.5 });
      },
      'Short clonk': (s) => {
        s.tone({ type: 'triangle', f: [410, 250], bend: 0.03, d: 0.12, g: 0.9 });
        s.noise({ kind: 'pink', bp: 1000, d: 0.05, g: 0.6 });
      },
    }),
    sound('blast-fire', 'Fuel barrel explodes', 'Leaves fire on the floor.', "blast (barrel.leaves 'fire')", 'big', {
      'Rolling fireball': (s) => {
        s.noise({ lp: [6000, 300], d: 0.4, g: 0.9, drive: 2, wet: 0.3 });
        s.tone({ f: [190, 42], bend: 0.18, d: 0.7, g: 1 });
        s.noise({ t: 0.1, kind: 'pink', bp: [300, 800, 220], q: 0.6, d: 1.5, a: 0.25, h: 0.2, g: 1.8, trem: [11, 0.6], wet: 0.4 });
        s.noise({ t: 0.35, kind: 'crackle', bp: 1500, q: 0.5, d: 1.1, g: 2 });
      },
      'Double blast': (s) => {
        s.noise({ hp: 1500, d: 0.06, g: 0.8 });
        s.tone({ f: [320, 60], bend: 0.05, d: 0.12, g: 0.8 });
        s.noise({ t: 0.17, lp: [9000, 400], d: 0.45, g: 1.2, drive: 4, wet: 0.2 });
        s.tone({ t: 0.17, f: [210, 40], bend: 0.15, d: 0.5, g: 1 });
      },
      'Whump and flames': (s) => {
        s.tone({ f: [60, 140, 45], bend: 0.3, d: 0.6, a: 0.04, g: 1.1 });
        s.noise({ kind: 'pink', bp: [400, 2400, 700], q: 0.7, d: 0.95, a: 0.1, g: 1 });
      },
    }),
    sound('blast-ice', 'Coolant barrel explodes', 'Leaves ice on the floor.', "blast (barrel.leaves 'ice')", 'big', {
      'Burst and freeze over': (s) => {
        s.noise({ bp: 1400, q: 0.5, d: 0.12, g: 0.9 });
        s.tone({ f: [300, 95], bend: 0.06, d: 0.2, g: 0.7 });
        s.noise({ t: 0.04, hp: [2500, 7000], d: 0.9, a: 0.05, g: 0.5 });
        for (let i = 0; i < 9; i++) s.tone({ t: 0.22 + i * 0.08 * s.between(0.8, 1.2), f: s.between(2200, 5200), d: 0.16, g: 0.32, wet: 0.4 });
      },
      'Shattering glass': (s) => {
        s.tone({ f: [260, 70], bend: 0.06, d: 0.2, g: 0.9 });
        s.noise({ hp: 3200, d: 0.35, g: 0.8 });
        for (let i = 0; i < 6; i++) s.ring({ t: i * 0.045, f: s.between(1900, 3600), ratios: [1, 2.76], d: 0.35, g: 0.18, wet: 0.4 });
      },
      'Frozen gasp': (s) => {
        s.noise({ bp: [6500, 900], q: 1, d: 0.75, a: 0.02, g: 0.9, wet: 0.3 });
        s.tone({ f: [1760, 1720], d: 0.95, a: 0.12, fm: [2.76, 1.2, 0.6], g: 0.2, hall: 0.3 });
        s.tone({ f: [120, 52], d: 0.35, g: 0.9 });
      },
    }),
    sound('blast-water', 'Water barrel explodes', 'Leaves water, which puts fires out.', "blast (barrel.leaves 'water')", 'big', {
      'Crashing splash': (s) => {
        s.tone({ f: [170, 65], bend: 0.1, d: 0.22, g: 0.7 });
        s.noise({ bp: [2800, 900], q: 0.6, d: 0.42, a: 0.015, g: 1, wet: 0.2 });
        s.noise({ t: 0.22, kind: 'crackle', bp: [2600, 1500], q: 0.7, d: 0.95, a: 0.1, g: 2, rate: 1.6 });
        s.bubbles({ t: 0.2, d: 0.85, n: 14, f: [380, 1100], g: 0.75 });
      },
      'Deep plunge': (s) => {
        s.tone({ f: [420, 90, 160], bend: 0.35, d: 0.6, g: 0.9 });
        s.noise({ kind: 'pink', bp: [1300, 280], q: 1, d: 0.9, a: 0.03, g: 1.2 });
        s.bubbles({ t: 0.25, d: 0.8, n: 8, f: [140, 330], g: 0.6 });
      },
      'Burst water balloon': (s) => {
        s.noise({ bp: 2000, q: 0.6, d: 0.05, g: 1 });
        s.noise({ t: 0.04, bp: [1500, 3800], q: 1, d: 0.5, a: 0.03, g: 0.7, trem: [23, 0.7] });
        s.bubbles({ t: 0.08, d: 0.45, n: 10, f: [700, 1900], g: 0.4 });
      },
    }),
    sound('fire', 'Fire burning', 'While anything on the floor is on fire. Repeats.', "loop while state.floor holds 'fire'", 'bed', {
      'Campfire crackle': (s) => {
        for (let i = 0; i < 4; i++) s.noise({ t: i * 1.5, kind: 'crackle', hp: 700, d: 2.6, a: 0.6, h: 0.8, g: 1.4, pan: i % 2 ? 0.3 : -0.3 });
        for (let i = 0; i < 6; i++) s.noise({ t: i, kind: 'pink', bp: s.between(280, 420), q: 0.7, d: 2.4, a: 0.9, h: 0.2, g: 0.5 });
      },
      'Roaring blaze': (s) => {
        for (let i = 0; i < 8; i++) s.noise({ t: i * 0.75, kind: 'pink', bp: [s.between(180, 300), s.between(450, 700), 220], q: 0.8, d: 2.2, a: 0.8, g: 1, trem: [s.between(6, 11), 0.5] });
        for (let i = 0; i < 4; i++) s.noise({ t: i * 1.5, kind: 'crackle', bp: 1400, d: 2.6, a: 0.6, h: 0.8, g: 0.7, rate: 0.7 });
      },
      'Small flicker': (s) => {
        for (let i = 0; i < 26; i++) s.noise({ t: (i * 6) / 26 + s.between(0, 0.18), kind: 'pink', bp: s.between(500, 1300), q: 2, d: s.between(0.08, 0.3), a: 0.03, g: s.between(0.3, 1) });
        for (let i = 0; i < 4; i++) s.noise({ t: i * 1.5, kind: 'pink', bp: 700, q: 0.8, d: 2.6, a: 0.6, h: 0.8, g: 0.18 });
      },
    }, { loop: 6 }),
    sound('fire-out', 'Fire goes out', 'Water or time puts a fire out.', "burning (on is false); floor (a 'fire' tile is gone)", 'effect', {
      'Long hiss': (s) => {
        s.noise({ bp: [5500, 1800], q: 0.7, d: 0.85, a: 0.03, g: 0.7 });
        s.noise({ kind: 'crackle', bp: 1200, d: 0.4, g: 0.8 });
      },
      'Steam puff': (s) => {
        s.noise({ kind: 'pink', bp: [300, 1700, 900], q: 1.2, d: 0.45, a: 0.09, g: 1 });
        s.tone({ f: [150, 70], d: 0.2, g: 0.4 });
      },
      'Snuffed candle': (s) => {
        s.noise({ bp: [1600, 500], q: 1.5, d: 0.15, a: 0.02, g: 0.8 });
        s.noise({ t: 0.12, hp: 5500, d: 0.35, a: 0.03, g: 0.22 });
        s.tone({ t: 0.05, f: [420, 210], d: 0.14, g: 0.3 });
      },
    }),
    sound('step-ice', 'Stepping on ice', 'A step onto an icy tile, instead of the usual step.', "move onto an 'ice' tile", 'step', {
      'Creaking crunch': (s) => {
        s.noise({ kind: 'crackle', bp: 3000, q: 0.8, d: 0.16, g: 2, rate: 1.4 });
        s.tone({ t: 0.02, f: [950, 1300], d: 0.12, a: 0.03, vib: [45, 120], g: 0.14 });
        s.tone({ f: [160, 90], d: 0.06, g: 0.4 });
      },
      'Glassy slide': (s) => {
        s.noise({ bp: [3500, 6000], q: 2.5, d: 0.2, a: 0.07, g: 0.6 });
        s.tone({ f: 2350, d: 0.12, g: 0.1 });
      },
      'Icy tinkle': (s) => {
        for (const [i, f] of [2640, 3520, 3080].entries()) s.tone({ t: i * 0.035, f, d: 0.08, g: 0.3 });
      },
    }),
    sound('step-water', 'Stepping in water', 'A step onto a wet tile, instead of the usual step.', "move onto a 'water' tile", 'step', {
      'Splashy step': (s) => {
        s.noise({ bp: [900, 2600], q: 0.8, d: 0.17, a: 0.012, g: 0.8 });
        s.bubbles({ t: 0.04, d: 0.09, n: 3, f: [500, 1000], g: 0.35 });
      },
      Squelch: (s) => {
        s.noise({ kind: 'pink', bp: [350, 950, 420], q: 4, d: 0.18, a: 0.03, g: 1.5 });
        s.tone({ f: [120, 210], d: 0.1, a: 0.03, g: 0.3 });
      },
      'Single plip': (s) => {
        s.tone({ f: [480, 1250], bend: 0.06, d: 0.1, g: 0.5 });
        s.noise({ hp: 2500, d: 0.05, g: 0.15 });
      },
    }),
  ],
};
