/**
 * Whether the game plays the attacks, falls and stuns the user picked, as listed in `catalog.ts`. It does, unless they
 * are switched off under "For testing".
 */
import { rig } from '../rig';
import type { Moves } from './types';

/** What is played instead with the switch off: how it was before there was anything to pick. */
export const CHOSEN: Moves = {};

// Not the name it had while it was off to begin with, so that nobody is left without them by an old setting.
const KEY = 'dungeon-crawler-new-animations';
export function trying(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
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
