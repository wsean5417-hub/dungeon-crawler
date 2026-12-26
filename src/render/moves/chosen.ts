/**
 * Which attacks look different in the game. None yet: the user has still to choose, on the page in `animations/`.
 * To use one, import it and put it here under who does what, as in `catalog.ts`: `'trooper 0/gun': trooper.kneeling`.
 */
import { rig } from '../rig';
import type { Moves } from './types';

export const CHOSEN: Moves = {};

/** Models get joints only if something needs them. Call it before the first one is made. */
export function prepare(moves: Moves): void {
  if (Object.keys(moves).length) rig.on = true;
}
