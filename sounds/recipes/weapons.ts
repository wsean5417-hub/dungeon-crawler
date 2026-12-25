/** Shots shared by more than one sound. */
import type { Sketch } from '../kit';

export function pistol(s: Sketch, t = 0, g = 1): void {
  s.noise({ t, hp: 3500, d: 0.03, g: 0.7 * g });
  s.noise({ t, lp: [9000, 600], d: 0.2, g: 0.9 * g, drive: 2, wet: 0.35 });
  s.tone({ t, f: [340, 55], bend: 0.07, d: 0.17, g: 0.9 * g });
}

export function plasma(s: Sketch, t = 0, g = 1): void {
  s.tone({ t, type: 'sawtooth', f: [2300, 160], bend: 0.16, lp: [7000, 700], d: 0.24, g: 0.5 * g, wet: 0.3 });
  s.tone({ t, f: [900, 90], bend: 0.12, d: 0.2, fm: [1.5, 3, 0.1], g: 0.45 * g });
  s.noise({ t, bp: 3000, d: 0.035, g: 0.5 * g });
}

export function rail(s: Sketch, t = 0, g = 1): void {
  s.tone({ t, type: 'square', f: [5200, 700], bend: 0.04, d: 0.06, lp: 6000, g: 0.4 * g });
  s.ring({ t, f: 980, ratios: [1, 1.52, 2.41], d: 0.28, g: 0.16 * g, wet: 0.3 });
  s.tone({ t, f: [190, 60], d: 0.2, g: 0.8 * g });
  s.noise({ t: t + 0.03, hp: 5000, d: 0.35, a: 0.03, g: 0.1 * g });
}
