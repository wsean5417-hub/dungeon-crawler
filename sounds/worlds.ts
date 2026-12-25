/**
 * What makes one world sound different from another. Recipes ask the world for its floor, cover, doors and echo,
 * and music asks it for a scale and a tempo, so a new world is mostly a new entry here. PLAN.md has the ones to come.
 */

/** What something sounds like when it is hit, softly by a boot or hard by a body. */
export interface Material {
  /** The dull knock: Hz and seconds. */
  knock: { f: number; d: number; g: number };
  /** The scrape or crunch on top. */
  grit: { kind: 'white' | 'pink' | 'crackle'; f: number; q: number; d: number; g: number };
  /** The note it rings with, if any. Uneven ratios sound like metal, even ones like glass or bells. */
  ring?: { f: number; ratios: number[]; d: number; g: number };
}

/** An echo: how long, how muffled (0 to 1), and the gap before it is heard. */
export interface Echo {
  seconds: number;
  dull: number;
  gap: number;
}

export interface World {
  id: string;
  name: string;
  floor: Material;
  crate: Material;
  wall: Material;
  room: Echo;
  hall: Echo;
  /** Lowest note of the scale, as a MIDI number, and the steps above it. */
  root: number;
  scale: number[];
  /** Beats a minute for calm, sneaking and fighting music alike, so they can cross over in time. */
  bpm: number;
}

export const SHIP: World = {
  id: 'ship',
  name: 'Derelict ship',
  floor: {
    knock: { f: 105, d: 0.08, g: 0.35 },
    grit: { kind: 'pink', f: 850, q: 0.7, d: 0.06, g: 1 },
    ring: { f: 410, ratios: [1, 2.32, 3.87], d: 0.13, g: 0.26 },
  },
  crate: {
    knock: { f: 105, d: 0.15, g: 0.45 },
    grit: { kind: 'crackle', f: 1300, q: 0.6, d: 0.18, g: 3 },
  },
  wall: {
    knock: { f: 62, d: 0.26, g: 0.5 },
    grit: { kind: 'white', f: 1800, q: 0.6, d: 0.08, g: 0.5 },
    ring: { f: 175, ratios: [1, 1.61, 2.74, 4.17], d: 0.6, g: 0.42 },
  },
  room: { seconds: 0.7, dull: 0.35, gap: 0.004 },
  hall: { seconds: 2.6, dull: 0.6, gap: 0.02 },
  root: 38,
  scale: [0, 2, 3, 5, 7, 8, 10],
  bpm: 120,
};
