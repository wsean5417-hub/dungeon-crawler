/** Which floor, walls and lights a room of a run gets, so that no two rooms in a row look alike. */
import { dice, mix } from '../engine/random';
import type { RoomKind } from '../engine/types';
import type { WorldId } from '../engine/worlds';
import { type Look, THEMES } from './theme';

/** Rooms on the space station that look like what they are: floor, wall and light. */
const STATION: Partial<Record<RoomKind, [number, number, number]>> = {
  medbay: [4, 4, 2],
  store: [3, 5, 1],
  nest: [5, 1, 4],
  guards: [0, 2, 3],
  lair: [1, 0, 0],
  crates: [3, 2, 1],
  mirrors: [2, 3, 5],
  ice: [4, 3, 2],
  circuit: [5, 2, 3],
  lamps: [2, 5, 5],
};

/** The same room of the same run always looks the same. */
export function lookFor(world: WorldId, seed: number, room: number, kind: RoomKind): Look {
  const own = world === 'station' && STATION[kind];
  if (own) return { world, floor: own[0], wall: own[1], light: own[2] };
  const { floors, walls, lights } = THEMES[world];
  const roll = dice(mix(seed, 301));
  // Each list is gone through in a shuffled order.
  const nth = (count: number) => {
    const left = Array.from({ length: count }, (_, i) => i);
    return Array.from({ length: count }, () => left.splice(roll(left.length), 1)[0]!)[room % count]!;
  };
  return { world, floor: nth(floors.length), wall: nth(walls.length), light: nth(lights.length) };
}
