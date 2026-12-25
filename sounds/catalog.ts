/** Every sound there is. */
import { enemies } from './recipes/enemies';
import { floor } from './recipes/floor';
import { IDEAS } from './recipes/ideas';
import { later } from './recipes/later';
import { songs } from './recipes/music';
import { player } from './recipes/player';
import { rooms } from './recipes/rooms';
import type { Group, Sound, Version } from './types';

export const GROUPS: Group[] = [player, enemies, floor, rooms, songs, later, ...IDEAS];

/** A version's own name in code, such as `step/boot-on-metal`. */
export const keyOf = (s: Sound, v: Version) => `${s.id}/${v.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
