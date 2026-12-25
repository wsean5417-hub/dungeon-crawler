import type { EnemyKind } from './types';

/** Everyday names, shared by every ordinary enemy so that no two in a fight match. Keep the count a prime, so any step visits them all. */
const EVERYDAY = [
  ...['George', 'Adam', 'Peter', 'Nicole', 'Sam', 'Tim', 'Hannah', 'Alex', 'Gerry', 'Brenda', 'Millie', 'Becky', 'David', 'Simon', 'Brad'],
  ...['Graham', 'Nathan', 'Sammy', 'Liam', 'Ed', 'Joe', 'Keith', 'Doris', 'Nigel', 'Susan', 'Barry', 'Pam', 'Colin', 'Janet', 'Trevor'],
  ...['Linda', 'Gary', 'Steven', 'Karen', 'Michelle', 'Kevin', 'Sandra', 'Phil', 'Tracy', 'Debbie', 'Ian', 'Carol', 'Martin'],
];

/** Absurd ones for bosses and specialised enemies. Also a prime count. */
const GRAND = [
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
];

const NAMES: Record<EnemyKind, { title: string; names: string[] }> = {
  crawler: { title: 'Crawler ', names: EVERYDAY },
  trooper: { title: 'Space trooper ', names: EVERYDAY },
  brute: { title: '', names: GRAND },
};

/** `nth` counts enemies through the whole fight, so names do not repeat within it. */
export function enemyName(kind: EnemyKind, nth: number, seed: number): string {
  const { title, names } = NAMES[kind];
  // The lowest bits of the seed decide natures, so they are left out: a name must not give a nature away.
  const roll = seed >>> 8;
  const step = 1 + (Math.floor(roll / names.length) % (names.length - 1));
  return title + names[(roll + nth * step) % names.length];
}
