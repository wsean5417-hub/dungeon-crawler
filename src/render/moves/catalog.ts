/** Every attack with its versions. The first of each is how it is now. Only for the page in `animations/`: the game itself uses `chosen.ts`. */
import { trooper } from './trooper';
import type { Move, Moves } from './types';

export interface Version {
  name: string;
  /** What is different about it, in a few words. */
  about: string;
  /** Null is how it is now. */
  move: Move | null;
}
export interface Entry {
  id: string;
  name: string;
  /** When it happens, for a player. */
  when: string;
  /** Who and what it stands for, as `playback.ts` asks for it. */
  keys: string[];
  versions: Version[];
}
export interface Group { id: string; name: string; entries: Entry[] }

const NOW: Version = { name: 'As it is now', about: 'To compare with', move: null };
const entry = (id: string, name: string, when: string, keys: string | string[], ...versions: [name: string, about: string, move: Move][]): Entry => ({
  id, name, when, keys: [keys].flat(), versions: [NOW, ...versions.map(([name_, about, move]) => ({ name: name_, about, move }))],
});

export const GROUPS: Group[] = [
  {
    id: 'trooper', name: 'Trooper', entries: [
      entry('trooper-aimed', 'Aimed shot', 'He stands still and shoots.', 'trooper 0/gun',
        ['Into the shoulder', 'Braces, cheek on the stock, holds his breath, fires', trooper.shouldered],
        ['Down on one knee', 'Kneels to steady the rifle, then gets up again', trooper.kneeling],
        ['Heavy rifle', 'Side on and feet wide. The shot shoves him back a step', trooper.heavy]),
      entry('trooper-hip', 'Shot from the hip', 'You hit him in the open, so he comes round your cover and fires on the way.', 'trooper 0/hip',
        ['On the run', 'Crouched, gun at the waist, one shot in full stride', trooper.onTheRun],
        ['Three wild shots', 'Slower, gun low and shaking. The first two miss', trooper.spray],
        ['Sidestep', 'Faces you all the way and steps sideways', trooper.sidestep]),
      entry('trooper-hunter', 'The orange trooper shoots', 'He has a short gun and comes closer than the other one.', 'trooper 1/gun',
        ['Arms out', 'Shoves the gun out at you and fires', trooper.punched],
        ['Two quick shots', 'Leans in and fires twice. The second one hits', trooper.twice]),
      entry('trooper-walk', 'Carrying the gun', 'He walks, then brings the gun up when he stops.', 'trooper 0/walk',
        ['Muzzle down', 'Gun low across the body, then up to the shoulder', trooper.lowReady],
        ['Across the chest', 'Muzzle up while he jogs, then swings it down onto you', trooper.acrossChest]),
    ],
  },
];
export const ENTRIES = GROUPS.flatMap((g) => g.entries);
/** Turns names into something the game can play: which version of which entry. */
export function pick(choices: Record<string, string>): Moves {
  const moves: Moves = {};
  for (const { id, keys, versions } of ENTRIES) {
    const move = versions.find((v) => v.name === choices[id])?.move;
    if (move) for (const k of keys) moves[k] = move;
  }
  return moves;
}
