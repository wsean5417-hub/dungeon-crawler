/**
 * Which attacks look different in the game. None yet: the user has still to choose, on the page in `animations/`.
 * To use one, import it and put it here under who does what, as in `catalog.ts`: `'trooper 0/gun': trooper.kneeling`.
 */
import { rig } from '../rig';
import type { Moves } from './types';

export const CHOSEN: Moves = {};

const KEY = 'dungeon-crawler-animations';
/** For testing only: whether to play everything the user picked, before any of it is in `CHOSEN`. */
export function trying(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}
/** False if the browser keeps nothing, and then it cannot be changed. */
export function tryOut(on: boolean): boolean {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
    return true;
  } catch {
    return false;
  }
}

/** Models get joints only if something needs them. Call it before the first one is made. */
export function prepare(moves: Moves): void {
  if (Object.keys(moves).length) rig.on = true;
}
