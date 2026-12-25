/** Instruments that belong to one world or boss each. PLAN.md says which. `at` and `beats` are in beats. */
import type { Band } from './band';

// Frozen mine.

export function bowedGlass(b: Band, at: number, beats: number, step: number, g: number, pan = 0): void {
  const d = beats * b.beat * 1.3;
  b.play(at, beats * 1.3, step, { a: d * 0.35, h: d * 0.2, vib: [4.5, 6], g, pan, hall: 0.3 });
  b.play(at, beats * 1.2, step, { type: 'triangle', detune: 1205, a: d * 0.4, h: d * 0.15, trem: [5.5, 0.4], g: g * 0.3, pan });
}
export function musicBox(b: Band, at: number, step: number, g: number, pan = 0): void {
  b.play(at, 1.6, step, { fm: [5.4, 0.5, 0.05], g, pan, wet: 0.35 });
}
export function rope(b: Band, at: number, g: number): void {
  b.s.tone({ t: at * b.beat, type: 'sawtooth', f: [170, 240, 190], bp: [600, 900], q: 5, d: 0.7, a: 0.2, trem: [23, 0.95], g, wet: 0.4 });
}

// Haunted castle.

export function organ(b: Band, at: number, beats: number, step: number, g: number): void {
  const long = beats * b.beat;
  for (const [ratio, part] of [[1, 1], [2, 0.6], [3, 0.35], [4, 0.3]] as const) {
    b.s.tone({ t: at * b.beat, f: b.hz(step) * ratio, d: long * 1.15, a: 0.05, h: long * 0.85, g: g * part, hall: 0.25 });
  }
}
export function harpsichord(b: Band, at: number, step: number, g: number, pan = 0): void {
  b.play(at, 1.5, step, { type: 'sawtooth', hp: 700, g, pan, hall: 0.12 });
  b.play(at, 0.9, step + b.s.world.scale.length, { type: 'square', hp: 1500, g: g * 0.35, pan });
}
/** An 'ooh' with nobody singing it. */
export function choir(b: Band, at: number, beats: number, step: number, g: number, pan = 0): void {
  const d = beats * b.beat * 1.2;
  const f = b.hz(step);
  b.s.growl({ t: at * b.beat, f, throat: [[[380, 600, 400], 1, 6], [900, 0.6, 7], [2600, 0.12, 8]], breath: 0.08, d, a: d * 0.35, h: d * 0.3, g, pan, hall: 0.3 });
}

// Jungle temple.

export function woodBar(b: Band, at: number, step: number, g: number, pan = 0): void {
  b.play(at, 0.75, step, { fm: [3.93, 1.1, 0.035], g, pan, wet: 0.3 });
}
export function clayPot(b: Band, at: number, f: number, g: number, pan = 0): void {
  b.s.tone({ t: at * b.beat, f: [f * 1.5, f, f * 1.12], bend: 0.12, d: 0.24, g, pan });
  b.s.noise({ t: at * b.beat, bp: f * 5, q: 3, d: 0.025, g: g * 0.6, pan });
}
export function flute(b: Band, at: number, beats: number, step: number, g: number): void {
  const d = beats * b.beat * 1.1;
  const f = b.hz(step);
  b.s.tone({ t: at * b.beat, f: [f * 0.97, f], bend: 0.08, d, a: 0.07, h: d * 0.5, vib: [5, 22], g, hall: 0.4 });
  b.s.noise({ t: at * b.beat, bp: f * 2, q: 2.5, d, a: 0.05, h: d * 0.4, g: g * 0.45, hall: 0.3 });
}
export function handDrum(b: Band, at: number, open: boolean, g: number, pan = 0): void {
  b.s.tone({ t: at * b.beat, f: open ? [210, 125] : [380, 260], bend: 0.05, d: open ? 0.3 : 0.08, g, pan });
  b.s.noise({ t: at * b.beat, kind: 'pink', bp: open ? 500 : 1800, q: 1, d: 0.05, g: g * 0.9, pan });
}

// Volcano forge.

export function anvil(b: Band, at: number, f: number, g: number, pan = 0): void {
  b.s.ring({ t: at * b.beat, f, ratios: [1, 2.41, 3.9, 5.6], d: 0.55, g, pan, wet: 0.35 });
  b.s.noise({ t: at * b.beat, hp: 3000, d: 0.02, g });
}
export function bellows(b: Band, at: number, beats: number, g: number): void {
  const d = beats * b.beat;
  b.s.noise({ t: at * b.beat, kind: 'pink', bp: [260, 700, 240], q: 1.8, d, a: d * 0.45, g });
}
export function lowBrass(b: Band, at: number, beats: number, step: number, g: number, bright = 1100): void {
  const d = beats * b.beat;
  for (const detune of [-8, 6]) b.play(at, beats, step, { type: 'sawtooth', detune, lp: [bright * 0.35, bright, bright * 0.6], a: 0.05, h: d * 0.55, g: g * 0.6, wet: 0.2 });
}
export function bigDrum(b: Band, at: number, g: number, f = 58): void {
  b.s.thud({ t: at * b.beat, f, d: 0.45, g, slap: 700, wet: 0.3 });
}

// Neon rooftops.

export function slapBass(b: Band, at: number, beats: number, step: number, g: number): void {
  b.play(at, beats, step, { type: 'sawtooth', lp: [3200, 380], bend: 0.09, q: 5, h: beats * b.beat * 0.3, g });
  b.play(at, beats, step, { h: beats * b.beat * 0.3, g: g * 0.5 });
}
export function gatedSnare(b: Band, at: number, g: number): void {
  b.s.noise({ t: at * b.beat, bp: 1500, q: 0.4, d: 0.24, h: 0.17, g });
  b.s.tone({ t: at * b.beat, type: 'triangle', f: [240, 185], bend: 0.05, d: 0.16, g: g * 0.9 });
}
export function electricPiano(b: Band, at: number, beats: number, step: number, g: number, pan = 0): void {
  b.play(at, beats, step, { fm: [1, 0.9, 0.5], trem: [4.6, 0.3], g, pan, hall: 0.3 });
  b.play(at, 0.5, step, { fm: [7, 0.4, 0.05], g: g * 0.3, pan });
}
export function fingerSnap(b: Band, at: number, g: number, pan = 0): void {
  b.s.noise({ t: at * b.beat, bp: 2300, q: 2.2, d: 0.05, g, pan, wet: 0.4 });
}
