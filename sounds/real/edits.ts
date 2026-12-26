/** Code-made sounds that were liked, changed the way the notes asked. Rendered by render.mjs. */
import { music } from '../recipes/music';
import type { Sketch } from '../kit';
import { sound, type Sound } from '../types';

type Versions = Record<string, (s: Sketch) => void>;
const edit = (id: string, versions: Versions): Sound => sound(id, id, '', '', 'sting', versions, { fixed: true });

const deep = (bright: number) => (s: Sketch) => {
  for (const [i, f] of [147, 220, 294, 370].entries()) s.tone({ t: i * 0.05, type: 'sawtooth', f, lp: [500, bright, 400], d: 2, a: 0.12, h: 0.3, g: 0.2, hall: 0.4 });
};
const knock = (low: number, high: number) => (s: Sketch) => {
  s.tone({ type: 'triangle', f: low, d: 0.2, g: 0.6 });
  s.tone({ t: 0.13, type: 'triangle', f: high, d: 0.4, g: 0.7, wet: 0.2 });
  s.noise({ kind: 'pink', bp: 900, d: 0.03, g: 0.3 });
};
const buzz = (f: number) => (s: Sketch) => {
  for (const t of [0, 0.11]) s.tone({ t, type: 'square', f, lp: 900, d: 0.09, h: 0.05, g: 0.4 });
};

export const EDITS: Sound[] = [
  edit('bonus', {
    'Just the whoosh': (s) => s.noise({ kind: 'pink', bp: [500, 2600], q: 1.4, d: 0.42, a: 0.3, g: 0.6 }),
    'Whoosh and chime': (s) => {
      s.noise({ kind: 'pink', bp: [500, 2600], q: 1.4, d: 0.42, a: 0.3, g: 0.6 });
      s.tone({ t: 0.38, type: 'triangle', f: 587, d: 0.28, g: 0.5, wet: 0.2 });
    },
  }),
  edit('your-turn', { 'Double knock, brighter': knock(294, 440) }),
  edit('enemy-turn', {
    'Dark drum, as before': (s) => {
      s.thud({ f: 58, d: 0.35, g: 0.9, slap: 350, wet: 0.3 });
      s.tone({ type: 'sawtooth', f: [98, 92], lp: 500, d: 0.6, a: 0.03, g: 0.4 });
    },
  }),
  edit('press', {
    'Lower soft blip': (s) => s.tone({ f: [440, 466], d: 0.08, a: 0.008, g: 0.5 }),
    'Barely there': (s) => s.tone({ f: [294, 311], d: 0.07, a: 0.012, g: 0.5 }),
  }),
  edit('invalid', { 'Lower buzz': buzz(104), 'Lowest buzz': buzz(82) }),
  edit('cleared', { 'Deep relief, no beat': deep(1500) }),
  edit('run-over', {
    'Switched off': (s) => s.tone({ type: 'square', f: [587, 73], lp: 1600, d: 1.1, h: 0.4, g: 0.25 }),
    'Switched off, then static': (s) => {
      s.tone({ type: 'square', f: [587, 55], lp: 1300, d: 1.2, h: 0.4, g: 0.25 });
      s.noise({ t: 0.75, bp: 1700, q: 0.8, d: 0.9, a: 0.2, h: 0.2, g: 0.12, trem: [27, 0.6] });
    },
  }),
  music('music-calm', '', '', '', {
    // Half the speed of the fight, so the two still line up.
    'Slower corridors': (b) => {
      const chords = [[7, 11, 16], [5, 9, 14], [3, 10, 14], [4, 11, 13]];
      chords.forEach((chord, i) => {
        b.pad(i * 8, 8, chord, 0.2, 520);
        b.bass(i * 8, 7, chord[0]! - 7, 0.14, 130, 'triangle');
      });
      for (const [at, step] of [[3, 18], [5, 16], [11, 14], [14, 16], [19, 21], [21, 18], [27, 16], [30, 14]] as const) b.bell(at, step, 0.13, 6, (step % 3) / 3 - 0.3);
    },
  }, 60, 32),
];
