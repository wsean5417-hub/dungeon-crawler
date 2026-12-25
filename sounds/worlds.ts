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

// The worlds below are ideas. PLAN.md says what each is meant to be.

export const MINE: World = {
  id: 'mine',
  name: 'Frozen mine',
  floor: {
    knock: { f: 130, d: 0.05, g: 0.2 },
    grit: { kind: 'crackle', f: 2900, q: 0.7, d: 0.15, g: 3 },
    ring: { f: 1900, ratios: [1, 1.09], d: 0.07, g: 0.08 },
  },
  crate: { knock: { f: 160, d: 0.1, g: 0.5 }, grit: { kind: 'crackle', f: 900, q: 1, d: 0.2, g: 2.5 } },
  wall: {
    knock: { f: 85, d: 0.18, g: 0.5 },
    grit: { kind: 'crackle', f: 3800, q: 0.6, d: 0.4, g: 3 },
    ring: { f: 1450, ratios: [1, 1.52, 2.03], d: 0.5, g: 0.12 },
  },
  room: { seconds: 1.4, dull: 0.1, gap: 0.045 },
  hall: { seconds: 3, dull: 0.25, gap: 0.09 },
  root: 40,
  scale: [0, 2, 4, 6, 7, 9, 11],
  bpm: 90,
};

export const CASTLE: World = {
  id: 'castle',
  name: 'Haunted castle',
  floor: { knock: { f: 190, d: 0.06, g: 0.6 }, grit: { kind: 'pink', f: 1500, q: 1.2, d: 0.045, g: 1.2 } },
  crate: { knock: { f: 125, d: 0.16, g: 0.7 }, grit: { kind: 'crackle', f: 1000, q: 0.8, d: 0.16, g: 2 } },
  wall: { knock: { f: 70, d: 0.3, g: 0.8 }, grit: { kind: 'pink', f: 600, q: 0.7, d: 0.2, g: 1.2 } },
  room: { seconds: 1.6, dull: 0.6, gap: 0.03 },
  hall: { seconds: 4, dull: 0.75, gap: 0.05 },
  root: 43,
  scale: [0, 2, 3, 5, 7, 8, 11],
  bpm: 108,
};

export const JUNGLE: World = {
  id: 'jungle',
  name: 'Jungle temple',
  floor: { knock: { f: 80, d: 0.07, g: 0.4 }, grit: { kind: 'pink', f: 2300, q: 0.6, d: 0.14, g: 1.1 } },
  crate: { knock: { f: 220, d: 0.08, g: 0.7 }, grit: { kind: 'pink', f: 1200, q: 2, d: 0.08, g: 1 } },
  wall: { knock: { f: 75, d: 0.25, g: 0.8 }, grit: { kind: 'pink', f: 380, q: 1.5, d: 0.35, g: 2 } },
  room: { seconds: 0.25, dull: 0.75, gap: 0.002 },
  hall: { seconds: 0.9, dull: 0.7, gap: 0.01 },
  root: 45,
  scale: [0, 3, 5, 7, 10],
  bpm: 100,
};

export const FORGE: World = {
  id: 'forge',
  name: 'Volcano forge',
  floor: {
    knock: { f: 60, d: 0.13, g: 0.7 },
    grit: { kind: 'white', f: 2100, q: 3, d: 0.05, g: 0.7 },
    ring: { f: 760, ratios: [1, 1.19, 1.41, 2.53], d: 0.12, g: 0.22 },
  },
  crate: {
    knock: { f: 90, d: 0.2, g: 0.6 },
    grit: { kind: 'white', f: 1200, q: 1, d: 0.06, g: 0.7 },
    ring: { f: 230, ratios: [1, 1.5, 2.3], d: 0.35, g: 0.3 },
  },
  wall: {
    knock: { f: 48, d: 0.4, g: 1 },
    grit: { kind: 'crackle', f: 700, q: 0.6, d: 0.4, g: 2 },
    ring: { f: 120, ratios: [1, 1.41, 2.2], d: 0.8, g: 0.3 },
  },
  room: { seconds: 1, dull: 0.8, gap: 0.012 },
  hall: { seconds: 2.2, dull: 0.85, gap: 0.02 },
  root: 36,
  scale: [0, 1, 4, 5, 7, 8, 10],
  bpm: 132,
};

export const NEON: World = {
  id: 'neon',
  name: 'Neon rooftops',
  floor: { knock: { f: 150, d: 0.045, g: 0.5 }, grit: { kind: 'white', f: 3600, q: 0.8, d: 0.09, g: 0.5 } },
  crate: { knock: { f: 240, d: 0.09, g: 0.6 }, grit: { kind: 'white', f: 1700, q: 2, d: 0.05, g: 0.8 } },
  wall: { knock: { f: 100, d: 0.15, g: 0.9 }, grit: { kind: 'white', f: 900, q: 0.8, d: 0.07, g: 0.9 } },
  // One slap back from the building opposite.
  room: { seconds: 0.12, dull: 0.4, gap: 0.16 },
  hall: { seconds: 0.5, dull: 0.4, gap: 0.24 },
  root: 42,
  scale: [0, 2, 3, 5, 7, 9, 10],
  bpm: 112,
};
