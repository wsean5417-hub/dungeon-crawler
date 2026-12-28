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
