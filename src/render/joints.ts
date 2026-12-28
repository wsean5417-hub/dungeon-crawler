import { Vector3 } from 'three';

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
/** Where everything about the Headliner turns, in the sizes it is drawn in. */
export const JOINTS = {
  hips: V(0, 1.02, 0),
  R: { shoulder: V(0.02, 2.24, 1.17), elbow: V(0.36, 2.06, 1.74), hand: V(0.98, 1.82, 1.2) },
  L: { shoulder: V(0.02, 2.2, -1.17), elbow: V(0.12, 2.12, -1.66), hand: V(0.2, 2.62, -1.7) },
  /** The middle of the record he throws. */
  disc: V(0.78, 1.225, 0.56),
};
/** He stands a little back on his tile, so that his decks leave room for whoever is in front of him. */
export const BACK = -0.17;
const back = (v: Vector3) => v.clone().setX(v.x + BACK);
/** The same as they are in the game. */
export const PLACES = { hips: back(JOINTS.hips), R: { shoulder: back(JOINTS.R.shoulder), elbow: back(JOINTS.R.elbow), hand: back(JOINTS.R.hand) }, L: { shoulder: back(JOINTS.L.shoulder), elbow: back(JOINTS.L.elbow), hand: back(JOINTS.L.hand) }, disc: back(JOINTS.disc) };

/** The same for Mother Root, in the sizes she is drawn in, and how her bars open: about hinges this far to each side, by this much. */
export const MOTHER = {
  size: 0.57, heart: V(0.86, 0.83, 0), neck: V(-0.12, 1.66, 0), bloom: V(0.42, 2.92, 0),
  armR: V(-0.05, 1.42, 0.24), armL: V(-0.05, 1.42, -0.24), guest: V(0.36, 1.86, -1.04), hinge: 0.36, wide: 1.9,
};
/** Where a vine is cut. */
export const STEM = { cut: V(-0.04, 0.58, 0) };
