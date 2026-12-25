import type { EnemyKind } from './types';

/** Everyday names for the rank and file, and absurd ones for anything special. Each list has 13, a prime, so any step visits them all. */
const NAMES: Record<EnemyKind, { title: string; names: string[] }> = {
  crawler: {
    title: 'Crawler ',
    names: ['Joe', 'Brenda', 'Keith', 'Doris', 'Nigel', 'Susan', 'Barry', 'Pam', 'Colin', 'Janet', 'Trevor', 'Linda', 'Gary'],
  },
  trooper: {
    title: 'Space trooper ',
    names: ['Steven', 'Karen', 'Dave', 'Michelle', 'Kevin', 'Sandra', 'Phil', 'Tracy', 'Graham', 'Debbie', 'Ian', 'Carol', 'Martin'],
  },
  brute: {
    title: '',
    names: [
      'Jason the Bloodthirsty',
      'Malcolm, Eater of Moons',
      'Deirdre the Unforgivable',
      'Norman, Doom of Worlds',
      'Beryl the Bone Grinder',
      'Clive the Unspeakable',
      'Maureen, Bringer of Ruin',
      'Geoffrey the Merciless',
      'Agnes, Queen of Screams',
      'Kenneth the Star Crusher',
      'Hilda the Skull Collector',
      'Roger, Scourge of Galaxies',
      'Tim the Utterly Horrifying',
    ],
  },
};

/** Name for the nth enemy of its kind. The first 13 of a kind in a fight are all different. */
export function enemyName(kind: EnemyKind, nth: number, seed: number): string {
  const { title, names } = NAMES[kind];
  // The lowest bits of the seed decide natures, so they are left out: a name must not give a nature away.
  const roll = seed >>> 8;
  const step = 1 + (Math.floor(roll / names.length) % (names.length - 1));
  return title + names[(roll + nth * step) % names.length];
}
