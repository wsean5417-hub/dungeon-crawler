/** What more than one of them does the same way. */
import { type Key, mirror } from './act';

/** Overarm, from the hand that is still low: wound up on frame `at`, and let go two frames later. For the right hand. */
export const hurled = (at: number, low = 0): Key[] => [
  { at, hip: [-0.08, -0.08, 0], turn: 0.45, twist: 0.5, lean: -0.16, footL: [0.14, 0.08, 0], footR: [-0.1, 0, 0.03], R: { p: [-0.3, 1.34, 0.32], way: [-0.6, 0.75, 0.2], free: true }, L: { p: [0.36, 1.1, -0.24], way: [0.75, 0.6, -0.4], free: true }, elbowR: [-0.4, 0, 1], elbowL: [0.1, -1, -0.4], ease: 'out' },
  { at: at + 1, hip: [-0.02, -0.09, 0], turn: 0.15, twist: 0.25, lean: 0, footL: [0.26, 0, 0], footR: [-0.1, 0, 0.03, 0.3], R: { p: [-0.02, 1.52 - low, 0.32], way: [0, 1, 0.1], free: true }, L: { p: [0.16, 0.95, -0.38], way: [0.7, 0, -0.5], free: true }, ease: 'in' },
  { at: at + 2, go: 0.08, hip: [0.05, -0.11, 0], turn: -0.12, twist: -0.25, lean: 0.24, footR: [-0.08, 0, 0.03, 0.5], R: { p: [0.42, 1.36 - low, 0.17], way: [0.85, 0.5, -0.05], free: true }, L: { p: [-0.04, 0.84, -0.42], way: [0.7, -0.4, -0.4], free: true }, elbowL: [-0.8, -0.2, -0.6], ease: 'line' },
  { at: at + 3, go: 0.1, twist: -0.45, lean: 0.36, R: { p: [0.42, 0.9, -0.02], way: [0.7, -0.65, -0.3], free: true }, ease: 'line' },
  { at: at + 4, lean: 0.38, R: { p: [0.34, 0.78, -0.06], way: [0.6, -0.75, -0.35], free: true } },
];
export const hurledLeft = (at: number, low = 0): Key[] => hurled(at, low).map(mirror);
