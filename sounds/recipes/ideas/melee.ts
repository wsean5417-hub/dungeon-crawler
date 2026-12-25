import type { Sketch } from '../../kit';
import { sound, under, type Sound } from '../../types';

/** A tiny stab: a tick, a tap and a little wet noise. */
function stab(s: Sketch, t: number, g = 1): void {
  s.noise({ t, hp: 5200, d: 0.018, g: 0.7 * g });
  s.tone({ t, type: 'triangle', f: [980, 430], bend: 0.025, d: 0.05, g: 0.6 * g });
  s.noise({ t: t + 0.008, kind: 'pink', bp: [2200, 1300], q: 3, d: 0.07, g: 0.9 * g });
}

/** An axe head going into something, with its wooden handle knocking behind it. */
function chop(s: Sketch, t: number, g = 1, low = 1): void {
  s.thud({ t, f: 52 * low, d: 0.3, g: 0.8 * g, slap: 900 });
  s.tone({ t, type: 'triangle', f: [330 * low, 215 * low], bend: 0.02, d: 0.15, g: 0.9 * g });
  s.tone({ t: t + 0.004, type: 'triangle', f: 590 * low, d: 0.07, g: 0.5 * g });
  s.noise({ t: t + 0.01, kind: 'crackle', bp: 850, q: 0.8, d: 0.2, g: 2.4 * g, rate: 0.7 });
}

/** The two beating buzzes of the energy sword, which bend with whatever it does. */
function hum(s: Sketch, o: { t?: number; f: number[]; d: number; a?: number; h?: number; g?: number; lp?: number[] }): void {
  const { lp = [700, 700], g = 0.5, ...rest } = o;
  s.tone({ ...rest, type: 'sawtooth', lp, q: 2, g });
  s.tone({ ...rest, type: 'square', detune: 14, f: o.f.map((f) => f * 1.5), lp, g: g * 0.45 });
}

const dagger = under('Dagger', [
  sound('dagger-swing', 'Dagger swing', 'Two quick flicks.', 'idea: weapon swing', 'effect', {
    'Two flicks': (s) => {
      for (const t of [0, 0.11]) s.noise({ t, bp: [4200, 8200], q: 3, d: 0.065, a: 0.025, g: 0.9 });
    },
    'Sleeve and steel': (s) => {
      for (const t of [0, 0.13]) {
        s.noise({ t, kind: 'pink', bp: [1500, 3200], q: 2, d: 0.07, a: 0.03, g: 0.9 });
        s.tone({ t: t + 0.03, f: 4300, d: 0.06, g: 0.12 });
      }
    },
  }),
  sound('dagger-hit', 'Dagger hit', 'Two small stabs.', 'idea: weapon hit', 'effect', {
    'In and out, twice': (s) => {
      stab(s, 0);
      stab(s, 0.12, 0.85);
    },
    'Needle points': (s) => {
      for (const t of [0, 0.1]) {
        s.ring({ t, f: 3100, ratios: [1, 1.58], d: 0.16, g: 0.35 });
        s.tone({ t, f: [700, 300], bend: 0.03, d: 0.05, g: 0.6 });
      }
    },
  }),
  sound('dagger-finish', 'Dagger finishing blow', 'The stab that ends it.', 'idea: weapon hit, target falls', 'effect', {
    'Stab and twist': (s) => {
      stab(s, 0.1);
      s.tone({ t: 0.1, f: [260, 100], bend: 0.05, d: 0.14, g: 0.7 });
      s.noise({ t: 0.24, kind: 'crackle', bp: [1200, 2600], q: 1.5, d: 0.28, a: 0.08, trem: [19, 0.8], g: 3 });
    },
    'Three in a row': (s) => {
      for (const [t, g] of [[0, 0.6], [0.09, 0.75], [0.16, 0.85]] as const) stab(s, t, g);
      s.thud({ t: 0.34, f: 105, d: 0.2, g: 0.8, slap: 1500 });
    },
  }),
]);

const axe = under('Battle axe', [
  sound('axe-swing', 'Battle axe swing', 'A long, heavy arc.', 'idea: weapon swing', 'effect', {
    'Long low arc': (s) => {
      s.noise({ kind: 'pink', bp: [140, 560, 190], q: 1.4, d: 0.8, a: 0.5, g: 1.2 });
      s.tone({ type: 'triangle', f: [150, 270, 130], d: 0.7, a: 0.45, trem: [11, 0.5], g: 0.35 });
    },
    'Heave and swing': (s) => {
      s.growl({ f: [95, 128], throat: [[[480, 640], 1, 5], [1100, 0.5, 6]], rough: [31, 0.4], breath: 0.5, d: 0.3, a: 0.16, g: 0.5 });
      s.noise({ t: 0.26, kind: 'pink', bp: [220, 820, 260], q: 1.3, d: 0.5, a: 0.26, g: 1.2 });
    },
  }),
  sound('axe-hit', 'Battle axe hit', 'It lands, then has to be pulled free.', 'idea: weapon hit', 'effect', {
    'Chop and pull free': (s) => {
      chop(s, 0);
      s.noise({ t: 0.36, kind: 'pink', bp: [380, 900], q: 4, d: 0.22, a: 0.12, g: 1.3 });
      s.tone({ t: 0.38, type: 'sawtooth', f: [120, 210], bp: 700, d: 0.17, a: 0.08, trem: [44, 0.9], g: 0.7 });
    },
    'Split log': (s) => {
      s.ring({ f: 205, ratios: [1, 2.12, 3.4, 4.9], d: 0.22, g: 0.7 });
      s.noise({ bp: [2600, 900], q: 0.8, d: 0.06, g: 1 });
      for (const [t, f] of [[0.09, 410], [0.15, 330], [0.24, 520]] as const) s.tone({ t, type: 'triangle', f: [f, f * 0.7], d: 0.07, g: 0.5 });
      s.tone({ t: 0.42, type: 'triangle', f: [240, 330], d: 0.2, a: 0.1, trem: [26, 0.9], g: 0.4 });
    },
  }),
  sound('axe-finish', 'Battle axe finishing blow', 'The chop that ends it.', 'idea: weapon hit, target falls', 'effect', {
    'Felled like a tree': (s) => {
      chop(s, 0.1, 1.2, 0.85);
      s.noise({ t: 0.28, kind: 'crackle', bp: [1600, 420], q: 0.8, d: 0.42, a: 0.1, g: 3.5, rate: 0.6 });
      s.thud({ t: 0.62, f: 58, d: 0.3, g: 0.8, slap: 500 });
    },
    'Double chop': (s) => {
      chop(s, 0.06, 0.8, 1.15);
      chop(s, 0.4, 1.3, 0.8);
      s.tone({ t: 0.4, f: [120, 46], bend: 0.15, d: 0.4, g: 0.8 });
    },
  }),
]);

const energy = under('Energy sword', [
  sound('energy-on', 'Energy sword switches on', 'You draw it.', 'idea: weapon ready', 'effect', {
    'Snap and rise': (s) => {
      s.noise({ bp: 2400, d: 0.04, g: 1 });
      hum(s, { t: 0.02, f: [45, 118, 110], d: 0.75, a: 0.12, h: 0.35, lp: [300, 2600, 700], g: 0.6 });
      s.noise({ t: 0.03, kind: 'crackle', hp: 2500, d: 0.3, g: 1.5 });
    },
    'Catching, then lit': (s) => {
      for (const [t, d] of [[0, 0.05], [0.09, 0.04], [0.2, 0.06]] as const) hum(s, { t, f: [100, 90], d, h: 0.02, lp: [3000, 1500], g: 0.6 });
      hum(s, { t: 0.32, f: [82, 164], d: 0.6, a: 0.05, h: 0.25, lp: [900, 2000], g: 0.6 });
      s.tone({ t: 0.32, f: [410, 820], d: 0.4, a: 0.05, g: 0.2 });
    },
  }),
  sound('energy-hum', 'Energy sword humming', 'All the time it is drawn. Repeats.', 'idea: loop while it is held', 'bed', {
    'Slow breathing hum': (s) => {
      for (let t = 0; t < 4; t++) hum(s, { t, f: [110, 110], d: 3.4, a: 1.1, h: 0.4, lp: [500, 900, 500], g: 0.4 });
    },
    'Restless crackle': (s) => {
      for (let i = 0; i < 8; i++) hum(s, { t: i / 2, f: [82, 82], d: 1.3, a: 0.45, h: 0.1, lp: [i % 2 ? 1500 : 800, 600], g: 0.4 });
      for (let i = 0; i < 4; i++) s.noise({ t: i, kind: 'crackle', hp: 3000, d: 1.7, a: 0.4, h: 0.4, g: 0.7, rate: 0.8 });
    },
  }, { loop: 4 }),
  sound('energy-swing', 'Energy sword swing', 'The hum bends as it moves.', 'idea: weapon swing', 'effect', {
    'Bending hum': (s) => hum(s, { f: [110, 235, 88, 110], d: 0.6, a: 0.12, h: 0.18, lp: [700, 3800, 600], g: 0.7 }),
    'Passing roar': (s) => {
      hum(s, { f: [165, 178, 98, 92], d: 0.5, a: 0.2, h: 0.03, lp: [500, 5000, 900, 400], g: 0.7 });
      s.noise({ bp: [900, 3600, 700], q: 1.5, d: 0.42, a: 0.18, g: 1, trem: [55, 0.8] });
    },
  }),
  sound('energy-hit', 'Energy sword hit', 'It spits where it touches.', 'idea: weapon hit', 'effect', {
    'Spitting contact': (s) => {
      hum(s, { f: [220, 130], d: 0.4, h: 0.12, lp: [6000, 1500], g: 0.5 });
      s.noise({ kind: 'crackle', hp: 2200, d: 0.45, g: 3, rate: 1.5 });
      s.tone({ f: [200, 70], bend: 0.06, d: 0.15, g: 0.7 });
    },
    'Clean burn': (s) => {
      s.noise({ hp: [2500, 6000], d: 0.5, a: 0.01, h: 0.1, trem: [110, 0.9], g: 0.7 });
      hum(s, { f: [330, 110], d: 0.25, lp: [5000, 700], g: 0.7 });
    },
  }),
  sound('energy-finish', 'Energy sword finishing blow', 'The cut that ends it.', 'idea: weapon hit, target falls', 'effect', {
    'Through and through': (s) => {
      hum(s, { t: 0.08, f: [440, 82, 60], d: 0.75, h: 0.15, lp: [7000, 1800, 400], g: 0.7 });
      s.noise({ t: 0.08, kind: 'crackle', hp: 1800, d: 0.7, g: 3 });
      s.tone({ t: 0.1, f: [170, 45], bend: 0.15, d: 0.4, g: 0.9 });
    },
    'Overload': (s) => {
      hum(s, { f: [110, 440], d: 0.3, a: 0.24, lp: [900, 6000], g: 0.6 });
      s.noise({ t: 0.28, bp: [3500, 500], q: 0.7, d: 0.35, g: 1 });
      hum(s, { t: 0.3, f: [98, 55], d: 0.55, lp: [2500, 300], g: 0.7 });
    },
  }),
]);

export const melee: Sound[] = [...dagger, ...axe, ...energy];
