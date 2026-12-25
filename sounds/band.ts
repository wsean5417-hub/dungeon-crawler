import type { Layer, Sketch, Tone } from './kit';
import type { World } from './worlds';

/** The pitch of a step in a world's scale. Step 0 is its lowest note. */
export function hz({ root, scale }: World, step: number): number {
  const octave = Math.floor(step / scale.length);
  return 440 * 2 ** ((root + octave * 12 + scale[step - octave * scale.length]! - 69) / 12);
}

/** Writes music in beats and scale steps instead of seconds and Hz. Step 0 is the world's lowest note, 7 is an octave up. */
export class Band {
  readonly s: Sketch;
  readonly beat: number;
  constructor(s: Sketch, bpm: number) {
    this.s = s;
    this.beat = 60 / bpm;
  }
  hz(step: number): number {
    return hz(this.s.world, step);
  }

  /** One note, `at` beats in. */
  play(at: number, beats: number, step: number, o: Omit<Tone, 'f' | 'd'>) {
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
