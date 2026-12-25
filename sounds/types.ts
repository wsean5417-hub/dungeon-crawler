import type { Recipe } from './kit';
import type { World } from './worlds';

/** How loud a sound should be next to the others, and how long it may last. See `KINDS`. */
export type Kind = 'step' | 'menu' | 'quiet' | 'effect' | 'blast' | 'big' | 'sting' | 'bed' | 'music';

export interface Version {
  name: string;
  play: Recipe;
  /** The batch it was last changed in, if that is later than the sound's. */
  changed?: number;
}

export interface Sound {
  id: string;
  /** Plain name, shown on the listening page. */
  name: string;
  /** When the player hears it, in plain words. */
  when: string;
  /** What sets it off in the code. */
  event: string;
  kind: Kind;
  /** The batch it first appeared in. */
  batch: number;
  versions: Version[];
  /** Seconds, for sounds that repeat without a gap. */
  loop?: number;
  /** Beats a minute, for music. */
  bpm?: number;
  /** Means the same in every world, so it must not change with the world. */
  fixed?: boolean;
  /** A heading to list it under, within its group. */
  part?: string;
  /** The world it belongs to, if not the ship. */
  world?: World;
}

export interface Group {
  id: string;
  name: string;
  intro?: string;
  /** Not for the game as it is now. Folded away on the listening page, and counted separately. */
  idea?: boolean;
  sounds: Sound[];
}

/** Loudness to aim for, in LUFS, and the longest it may be heard, in seconds. */
export const KINDS: Record<Kind, { loudness: number; longest: number }> = {
  step: { loudness: -31, longest: 0.25 },
  menu: { loudness: -28, longest: 0.5 },
  quiet: { loudness: -28, longest: 1.2 },
  effect: { loudness: -22, longest: 1 },
  /** Loud weapons: always a little under barrels and bosses. */
  blast: { loudness: -20, longest: 1.5 },
  big: { loudness: -18, longest: 1.8 },
  sting: { loudness: -22, longest: 3 },
  bed: { loudness: -32, longest: Infinity },
  music: { loudness: -26, longest: Infinity },
};

/** Goes up by one each time new or changed sounds are handed over. */
export const BATCH = 2;

/** Shorthand for the lists in `recipes/`. */
export function sound(
  id: string,
  name: string,
  when: string,
  event: string,
  kind: Kind,
  versions: Record<string, Recipe>,
  more: Partial<Pick<Sound, 'batch' | 'loop' | 'bpm' | 'fixed' | 'world'>> = {},
): Sound {
  return {
    id, name, when, event, kind, batch: 1, ...more,
    versions: Object.entries(versions).map(([name, play]) => ({ name, play })),
  };
}

/** Marks a list of sounds as belonging together. */
export const under = (part: string, sounds: Sound[], more: Partial<Sound> = {}): Sound[] => sounds.map((s) => ({ ...s, part, ...more }));
