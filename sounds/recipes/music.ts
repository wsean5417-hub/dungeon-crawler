/**
 * Music, written as notes and turned into a loop once by `bake` in player.ts.
 *
 * In one world, calm, sneaking and fighting music share the tempo, the scale and the length (16 bars). They can all run
 * in step, so fading from one to another on a beat always fits.
 */
import type { Layer, Sketch, Tone } from '../kit';
import { SHIP } from '../worlds';
import { sound, type Group, type Sound } from '../types';

/** Writes music in beats and scale steps instead of seconds and Hz. Step 0 is the world's lowest note, 7 is an octave up. */
class Band {
  readonly s: Sketch;
  readonly beat: number;
  constructor(s: Sketch, bpm: number) {
    this.s = s;
    this.beat = 60 / bpm;
  }
  hz(step: number): number {
    const { root, scale } = this.s.world;
    const octave = Math.floor(step / scale.length);
    return 440 * 2 ** ((root + octave * 12 + scale[step - octave * scale.length]! - 69) / 12);
  }

  private play(at: number, beats: number, step: number, o: Omit<Tone, 'f' | 'd'>) {
    this.s.tone({ ...o, t: at * this.beat, d: beats * this.beat, f: this.hz(step) });
  }

  /** Soft held chord. Overlaps the next one so there is no gap. */
  pad(at: number, beats: number, steps: number[], g: number, bright = 900, type: OscillatorType = 'sawtooth') {
    steps.forEach((step, i) => {
      for (const detune of [-6, 7]) {
        this.play(at, beats * 1.35, step, { type, detune, lp: [bright * 0.8, bright * 2, bright * 0.8], a: beats * this.beat * 0.35, h: beats * this.beat * 0.4, g: g * 0.5, pan: ((i % 3) - 1) * 0.4 + detune / 40, hall: 0.35 });
      }
    });
  }
  /** The last layer is an octave up, so that phone speakers, which cannot play the rest, still carry the line. */
  bass(at: number, beats: number, step: number, g: number, bright = 500, type: OscillatorType = 'sawtooth') {
    const held = { a: 0.005, h: beats * this.beat * 0.3 };
    this.play(at, beats, step, { ...held, type, lp: [bright * 2, bright * 0.6], q: 2, g: g * 0.6 });
    this.play(at, beats, step, { ...held, g: g * 0.4 });
    this.play(at, beats, step + this.s.world.scale.length, { ...held, type: 'sawtooth', lp: [bright * 4 + 600, bright * 1.5 + 300], g: g * 0.32 });
  }
  pluck(at: number, step: number, g: number, bright = 1800, beats = 1, pan = 0) {
    this.play(at, beats, step, { type: 'sawtooth', lp: [bright, bright * 0.15], q: 2, g, pan, hall: 0.2 });
  }
  /** Like a small wooden bar being struck. */
  mallet(at: number, step: number, g: number, pan = 0) {
    this.play(at, 1.1, step, { fm: [4, 0.9, 0.06], g, pan, hall: 0.25 });
  }
  bell(at: number, step: number, g: number, beats = 5, pan = 0) {
    this.play(at, beats, step, { fm: [2.76, 0.8, 0.5], g, pan, hall: 0.5 });
  }
  lead(at: number, beats: number, step: number, g: number, bright = 2200) {
    for (const detune of [-7, 7]) this.play(at, beats * 1.1, step, { type: 'sawtooth', detune, lp: bright, a: 0.02, h: beats * this.beat * 0.6, vib: [5.2, 9], g: g * 0.6, hall: 0.25 });
  }

  kick(at: number, g = 0.8, f = 48) {
    this.s.tone({ t: at * this.beat, f: [f * 3.4, f], bend: 0.06, d: 0.26, g });
    this.s.noise({ t: at * this.beat, bp: 2200, d: 0.012, g: g * 0.3 });
  }
  snare(at: number, g = 0.5, wet = 0.3) {
    this.s.noise({ t: at * this.beat, bp: 1900, q: 0.5, d: 0.19, g, wet });
    this.s.tone({ t: at * this.beat, type: 'triangle', f: [260, 170], bend: 0.04, d: 0.12, g: g * 0.8 });
  }
  hat(at: number, g = 0.15, d = 0.04, pan = 0.2) {
    this.s.noise({ t: at * this.beat, hp: 7000, d, g, pan });
  }
  tom(at: number, f: number, g = 0.6) {
    this.s.tone({ t: at * this.beat, f: [f * 2, f], bend: 0.09, d: 0.32, g, wet: 0.3 });
    this.s.noise({ t: at * this.beat, kind: 'pink', bp: f * 6, d: 0.07, g: g * 0.5 });
  }
  clank(at: number, f: number, g: number, pan = 0) {
    this.s.ring({ t: at * this.beat, f, ratios: [1, 1.61, 2.74], d: 0.45, g, pan, hall: 0.3 });
  }
  /** Breathing, wind or machinery. */
  air(at: number, beats: number, o: Omit<Layer, 'd' | 't'>, kind: 'pink' | 'white' = 'pink') {
    this.s.noise({ kind, ...o, t: at * this.beat, d: beats * this.beat, a: beats * this.beat * 0.45 });
  }

  /** Runs over a pattern of x (hit), o (soft hit) and . (rest), spread evenly from one beat to another. */
  pattern(marks: string, from: number, to: number, step: number, hit: (at: number, strength: number, n: number) => void) {
    for (let n = 0, at = from; at < to - 1e-6; n++, at = from + n * step) {
      const mark = marks[n % marks.length];
      if (mark !== '.') hit(at, mark === 'x' ? 1 : 0.5, n);
    }
  }
}

const BEATS = 64;

function music(id: string, name: string, when: string, event: string, versions: Record<string, (b: Band) => void>, bpm = SHIP.bpm, beats = BEATS): Sound {
  const recipes = Object.fromEntries(Object.entries(versions).map(([label, write]) => [label, (s: Sketch) => write(new Band(s, bpm))]));
  return sound(id, name, when, event, 'music', recipes, { loop: (beats * 60) / bpm, bpm });
}

export const songs: Group = {
  id: 'music',
  name: 'Music',
  intro: 'Each piece repeats until you stop it, and takes a few seconds to get ready the first time. Start sneaking or fighting music while the other plays to hear one turn into the other.',
  sounds: [
    music('music-menu', 'Menu', 'On the start screen.', 'main.ts: the overlay is open', {
      'Drifting hull': (b) => {
        const chords = [[7, 11, 14, 16], [5, 9, 12, 14], [3, 7, 10, 14], [4, 8, 11, 13]];
        for (let bar = 0; bar < 16; bar += 2) {
          const chord = chords[(bar / 2) % 4]!;
          b.pad(bar * 4, 8, chord, 0.16, bar < 8 ? 800 : 1200);
          b.bass(bar * 4, 7.5, chord[0]! - 7, 0.2, 200, 'triangle');
          b.bell(bar * 4 + 2, chord[3]! + 7, 0.13, 6, -0.4);
          b.bell(bar * 4 + 5, chord[1]! + 14, 0.09, 6, 0.4);
          if (bar >= 8) b.bell(bar * 4 + 6.5, chord[2]! + 14, 0.07, 5, 0.1);
        }
      },
      'Signal in the dark': (b) => {
        const roots = [7, 7, 5, 5, 3, 3, 4, 4];
        for (let bar = 0; bar < 16; bar++) {
          const root = roots[bar % 8]!;
          const open = 700 + 1500 * Math.sin((bar / 16) * Math.PI);
          b.pattern('x.xox.xo', bar * 4, bar * 4 + 4, 0.5, (at, k, n) => b.pluck(at, root + [0, 0, 4, 7, 0, 0, 9, 4][n % 8]!, 0.34 * k, open * 1.3, 1, n % 2 ? 0.35 : -0.35));
          b.bass(bar * 4, 3.8, root - 7, 0.24, 260);
          if (bar % 4 === 3) b.lead(bar * 4, 3, root + 14, 0.05, 1500);
          if (bar >= 8) b.pattern('x.', bar * 4 + 1, bar * 4 + 4, 1, (at) => b.hat(at, 0.05));
        }
      },
      'Old machine hymn': (b) => {
        const tune = [[0, 14, 6], [6, 13, 2], [8, 11, 8], [16, 12, 6], [22, 14, 2], [24, 15, 8], [32, 16, 6], [38, 15, 2], [40, 14, 8], [48, 13, 4], [52, 11, 4], [56, 14, 8]] as const;
        for (const [at, step, beats] of tune) {
          b.pad(at, beats, [step, step - 3, step - 7], 0.14, 700, 'square');
          b.bass(at, beats, step - 14 < 0 ? step - 7 : step - 14, 0.22, 180, 'triangle');
        }
        for (let at = 0; at < BEATS; at += 8) {
          b.clank(at + 3, 233, 0.07, 0.5);
          b.tom(at, 55, 0.35);
          b.tom(at + 0.75, 55, 0.2);
        }
      },
    }, 100),
    music('music-calm', 'Calm exploring', 'The room is clear and you look around.', "state.status is 'exploring'", {
      'Empty corridors': (b) => {
        const chords = [[7, 11, 16], [5, 9, 14], [7, 11, 15], [3, 10, 14]];
        for (let bar = 0; bar < 16; bar += 4) b.pad(bar * 4, 16, chords[bar / 4]!, 0.2, 750);
        for (const [at, step] of [[4, 18], [6, 16], [7, 14], [20, 16], [23, 18], [37, 21], [39, 18], [40, 16], [54, 14], [55, 16], [58, 11]] as const) b.bell(at, step, 0.16, 6, (step % 3) / 3 - 0.3);
        for (let at = 0; at < BEATS; at += 16) b.bass(at, 12, chords[at / 16]![0]! - 7, 0.18, 160, 'triangle');
      },
      'Soft pulse': (b) => {
        const roots = [7, 5, 3, 4];
        for (let bar = 0; bar < 16; bar++) {
          const root = roots[Math.floor(bar / 2) % 4]!;
          b.pattern('xoooxooo', bar * 4, bar * 4 + 4, 0.5, (at, k, n) => b.mallet(at, root + [0, 4, 7, 9, 11, 9, 7, 4][n % 8]!, 0.3 * k, Math.sin(n) * 0.5));
          b.bass(bar * 4, 3.6, root - 7, 0.17, 260, 'triangle');
          if (bar % 2) b.pattern('.x.x', bar * 4, bar * 4 + 4, 1, (at) => b.hat(at, 0.06, 0.07));
          if (bar % 8 > 3) b.pad(bar * 4, 4, [root + 7, root + 11], 0.08, 1100);
        }
      },
      'Distant machinery': (b) => {
        for (let at = 0; at < BEATS; at += 8) {
          b.air(at, 13, { bp: b.s.between(140, 220), q: 1.5, h: 1, g: 0.7, hall: 0.2 });
          b.bass(at, 9, at % 32 === 24 ? 1 : 0, 0.2, 140);
          b.clank(at + 5, 311, 0.05, -0.6);
          b.clank(at + 5.5, 262, 0.035, -0.4);
        }
        for (const [at, step] of [[2, 14], [10, 15], [18, 14], [26, 11], [34, 14], [42, 16], [50, 15], [58, 13]] as const) b.pad(at, 4, [step, step + 4], 0.2, 1300, 'triangle');
      },
    }),
    music('music-sneak', 'Sneaking', 'Nobody has noticed you yet.', "state.status is 'fighting' and alertedAt is null", {
      'Held breath': (b) => {
        for (let bar = 0; bar < 16; bar++) {
          b.kick(bar * 4, 0.42, 50);
          b.kick(bar * 4 + 0.5, 0.26, 50);
          if (bar % 2 === 0) b.bass(bar * 4, 8, bar % 8 === 6 ? 5 : 7, 0.12, 150);
        }
        for (let at = 0; at < BEATS; at += 8) for (const [t, step] of [[1.5, 14], [2, 15], [3, 14], [5.5, 11]] as const) b.pluck(at + t, step + (at % 32 === 24 ? 2 : 0), 0.42, 2200, 0.6, t > 3 ? 0.4 : -0.3);
        for (let at = 0; at < BEATS; at += 16) b.pad(at + 4, 8, [21, 22], 0.05, 2600);
      },
      'Ticking clock': (b) => {
        b.pattern('xoxo', 0, BEATS, 0.5, (at, k, n) => b.s.noise({ t: at * b.beat, bp: n % 2 ? 3400 : 2600, q: 8, d: 0.035, g: 1.5 * k, pan: n % 2 ? 0.3 : -0.3 }));
        for (let bar = 0; bar < 16; bar++) {
          const low = [7, 7, 8, 7][Math.floor(bar / 2) % 4]!;
          b.pattern('x..x..x.', bar * 4, bar * 4 + 4, 0.5, (at) => b.bass(at, 0.5, low, 0.26, 700));
          if (bar % 4 === 2) b.lead(bar * 4, 7, 21 + (bar % 8 === 6 ? 1 : 0), 0.06, 3000);
        }
      },
      'Something below': (b) => {
        for (let at = 0; at < BEATS; at += 8) {
          b.pad(at, 8, at % 16 ? [0, 1, 7] : [0, 4, 7], 0.2, 420);
          b.air(at + 2, 7, { bp: [500, 900], q: 5, g: 0.35, hall: 0.3 });
          b.tom(at + 6, 46, 0.45);
          b.tom(at + 6.5, 43, 0.3);
        }
        for (let at = 0; at < BEATS; at += 16) {
          b.s.tone({ t: (at + 3) * b.beat, f: b.hz(21), d: 2.2, g: 0.13, hall: 0.9 });
          b.s.tone({ t: (at + 11) * b.beat, f: b.hz(22), d: 2.2, g: 0.09, hall: 0.9 });
        }
      },
    }),
    music('music-fight', 'Fighting', 'They know you are here.', "state.status is 'fighting' and alertedAt is set", {
      'Full drive': (b) => {
        const roots = [7, 7, 5, 5, 3, 3, 8, 8];
        for (let bar = 0; bar < 16; bar++) {
          const root = roots[bar % 8]!;
          b.pattern('x', bar * 4, bar * 4 + 4, 1, (at) => b.kick(at, 0.8));
          b.pattern('.x', bar * 4, bar * 4 + 4, 1, (at) => b.snare(at, 0.4));
          b.pattern('ox', bar * 4, bar * 4 + 4, 0.5, (at, k) => b.hat(at, 0.12 * k));
          b.pattern('xooxooxoxooxoxxo', bar * 4, bar * 4 + 4, 0.25, (at, k, n) => b.bass(at, 0.24, root + (n % 16 === 14 ? 7 : 0) - 7, 0.32 * (0.5 + k / 2), 650));
          if (bar % 2 === 0) b.pad(bar * 4, 7, [root + 7, root + 11, root + 14], 0.09, 1900);
          if (bar >= 8) for (const [t, step] of bar % 2 ? [[0, 18], [1.5, 16], [3, 15]] : [[0, 14], [1.5, 16]]) b.lead(bar * 4 + t!, 1.4, step!, 0.08);
          if (bar % 8 === 7) b.pattern('xxxx', bar * 4 + 3, bar * 4 + 4, 0.25, (at, _k, n) => b.tom(at, 150 - n * 25, 0.5));
        }
      },
      'Slow burn': (b) => {
        const roots = [0, 0, 1, 1, 5, 5, 3, 4];
        for (let bar = 0; bar < 16; bar += 2) {
          const root = roots[(bar / 2) % 8]!;
          for (const t of [0, 1.5, 5]) b.kick(bar * 4 + t, 0.95, 44);
          b.snare(bar * 4 + 2, 0.65, 0.6);
          b.snare(bar * 4 + 6, 0.65, 0.6);
          b.bass(bar * 4, 3.5, root, 0.42, 520);
          b.bass(bar * 4 + 4, 1.5, root, 0.42, 620);
          b.bass(bar * 4 + 6, 1.8, root + (bar % 4 ? 2 : 1), 0.42, 700);
          b.pattern('x.oox.o.', bar * 4, bar * 4 + 8, 0.5, (at, k) => b.hat(at, 0.13 * k, 0.05));
          b.pad(bar * 4 + 4, 4, [root + 14, root + 18], 0.1, 1700);
        }
        for (let at = 0; at < BEATS; at += 16) for (const t of [3, 3.5, 11, 11.75]) b.clank(at + t, 196, 0.13, t > 8 ? 0.4 : -0.4);
      },
      Breakout: (b) => {
        const roots = [7, 9, 5, 4];
        for (let bar = 0; bar < 16; bar++) {
          const root = roots[Math.floor(bar / 2) % 4]!;
          b.pattern('x.....x..x......', bar * 4, bar * 4 + 4, 0.25, (at) => b.kick(at, 0.8, 52));
          b.pattern('....x..o.o..x..o', bar * 4, bar * 4 + 4, 0.25, (at, k) => b.snare(at, 0.42 * k, 0.15));
          b.pattern('x.x.xox.', bar * 4, bar * 4 + 4, 0.25, (at, k) => b.hat(at, 0.1 * k, 0.03, -0.2));
          b.pattern('xoxoxxoxoxoxxoxo', bar * 4, bar * 4 + 4, 0.25, (at, k, n) => b.pluck(at, root + 7 + [0, 4, 7, 9, 11, 7, 4, 2][n % 8]!, 0.13 * k, 2600, 0.6, n % 2 ? 0.4 : -0.4));
          b.pattern('x..x..x.', bar * 4, bar * 4 + 4, 0.5, (at) => b.bass(at, 0.9, root - 7, 0.32, 420, 'square'));
        }
      },
    }),
    { ...music('music-boss', 'Boss fight', 'The Hive Queen.', 'planned: boss room', {
      'The hive wakes': (b) => {
        const roots = [7, 7, 8, 8, 7, 7, 5, 8];
        for (let bar = 0; bar < 16; bar++) {
          const root = roots[bar % 8]!;
          b.pattern('x..x..x.x..x..x.', bar * 4, bar * 4 + 4, 0.25, (at) => b.kick(at, 0.75, 50));
          b.pattern('..x.', bar * 4, bar * 4 + 4, 1, (at) => b.snare(at, 0.6, 0.5));
          b.pattern('xxoxxoxx', bar * 4, bar * 4 + 4, 0.25, (at, k) => b.bass(at, 0.25, root - 7, 0.32 * k, 900));
          if (bar % 2 === 0) b.pad(bar * 4, 6, [root + 7, root + 8, root + 14], 0.13, 2400);
          if (bar % 4 === 3) b.pattern('xxxxxxxx', bar * 4 + 2, bar * 4 + 4, 0.25, (at, _k, n) => b.tom(at, 85 + n * 9, 0.45));
          if (bar >= 8) b.pattern('x..x..o.', bar * 4, bar * 4 + 4, 0.5, (at, k, n) => b.lead(at, 0.9, 21 + [0, 1, 0, 1, 0, 0, 4, 0][n % 8]!, 0.08 * k, 3200));
        }
      },
      "Queen's march": (b) => {
        const roots = [0, 0, 1, 0, 5, 3, 1, 1];
        for (let bar = 0; bar < 16; bar++) {
          const root = roots[Math.floor(bar / 2)]!;
          b.kick(bar * 4, 1, 42);
          b.kick(bar * 4 + 2, 0.9, 42);
          b.pattern('....x.xx....x...', bar * 4, bar * 4 + 4, 0.25, (at, k) => b.snare(at, 0.35 * k, 0.6));
          for (const t of [0, 1.5, 2]) {
            b.lead(bar * 4 + t, t ? 0.5 : 1.4, root + 7, 0.24, 850);
            b.lead(bar * 4 + t, t ? 0.5 : 1.4, root, 0.24, 700);
          }
          if (bar % 2) b.lead(bar * 4 + 2.5, 1.3, root + 8, 0.2, 1100);
          if (bar % 4 === 2) b.pad(bar * 4, 8, [root + 14, root + 15, root + 18], 0.12, 1500);
          b.clank(bar * 4 + 3, 147, 0.12, bar % 2 ? 0.5 : -0.5);
        }
      },
      Swarm: (b) => {
        for (let bar = 0; bar < 16; bar++) {
          const root = [7, 7, 8, 5][Math.floor(bar / 2) % 4]!;
          b.pattern('x..x..x..x..x.x.', bar * 4, bar * 4 + 4, 0.25, (at, _k, n) => b.tom(at, n % 3 ? 95 : 65, 0.6));
          b.pattern('oxoxox', bar * 4, bar * 4 + 4, 1 / 3, (at, k) => b.hat(at, 0.1 * k, 0.03));
          b.s.tone({ t: bar * 4 * b.beat, type: 'sawtooth', f: [b.hz(root + 7), b.hz(root + 8), b.hz(root + 7)], d: 4.6 * b.beat, a: 0.4, h: 1, trem: [b.s.between(26, 34), 0.9], lp: [1200, 4200, 1200], g: 0.26, pan: bar % 2 ? 0.5 : -0.5 });
          b.bass(bar * 4, 2.8, root - 7, 0.36, 480);
          b.bass(bar * 4 + 3, 0.9, root - 6, 0.36, 600);
          if (bar % 4 === 1) b.pattern('xxxxxxxxxxxx', bar * 4, bar * 4 + 4, 1 / 3, (at, _k, n) => b.pluck(at, 21 + [0, 1, 0, 2, 0, 1, 0, 3, 0, 1, 0, 4][n]!, 0.13, 3600, 0.4, n % 2 ? 0.5 : -0.5));
        }
      },
    }, 150) },
  ],
};
