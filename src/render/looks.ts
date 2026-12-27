/** Which floor, walls and lights a room of a run gets, so that no two rooms in a row look alike. */
import { dice, mix } from '../engine/random';
import type { RoomKind } from '../engine/types';
import type { WorldId } from '../engine/worlds';
import { type Look, THEMES } from './theme';

/** Rooms on the space station that look like what they are: floor, wall and light, and a bold floor laid into it. */
const STATION: Partial<Record<RoomKind, [floor: number, wall: number, light: number, also?: number]>> = {
  medbay: [4, 4, 2],
  store: [3, 5, 1],
  nest: [8, 1, 4, 5],
  guards: [0, 2, 3],
  lair: [6, 0, 0, 1],
  crates: [3, 2, 1],
  mirrors: [2, 3, 5],
  ice: [4, 3, 2],
  circuit: [0, 2, 3, 9],
  lamps: [6, 5, 5, 9],
};

/** The same room of the same run always looks the same. */
export function lookFor(world: WorldId, seed: number, room: number, kind: RoomKind): Look {
  const own = world === 'station' && STATION[kind];
  if (own) return { world, floor: own[0], wall: own[1], light: own[2], seed: mix(seed, 640 + room), ...(own[3] !== undefined && { also: own[3] }) };
  const { floors, walls, lights } = THEMES[world];
  // Bold ones are only ever laid into these.
  const mains = floors.flatMap((f, i) => (f.small ? [] : [i]));
  const roll = dice(mix(seed, 301));
  // Each list is gone through in a shuffled order.
  const nth = (count: number) => {
    const left = Array.from({ length: count }, (_, i) => i);
    return Array.from({ length: count }, () => left.splice(roll(left.length), 1)[0]!)[room % count]!;
  };
  return { world, floor: mains[nth(mains.length)]!, wall: nth(walls.length), light: nth(lights.length), seed: mix(seed, 640 + room) };
}
