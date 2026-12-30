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

const ordinary = (title: string) => ({ title: `${title} `, names: EVERYDAY });
const absurd = (...names: string[]) => ({ title: '', names });

/** Bosses have their own, a prime count of each. */
const NAMES: Record<EnemyKind, { title: string; names: string[] }> = {
  crawler: { title: 'Crawler ', names: EVERYDAY },
  trooper: { title: 'Space trooper ', names: EVERYDAY },
  brute: { title: '', names: GRAND },
  spitter: ordinary('Spitter'),
  crab: ordinary('Crab'),
  pirate: ordinary('Pirate'),
  cannoneer: ordinary('Cannoneer'),
  burrower: ordinary('Burrower'),
  miner: ordinary('Miner'),
  yeti: ordinary('Yeti'),
  ghost: ordinary('Ghost of'),
  knight: ordinary('Sir'),
  armour: ordinary('Armour of'),
  beetle: ordinary('Beetle'),
  wasp: ordinary('Wasp'),
  snapper: ordinary('Snapper'),
  cinder: ordinary('Cinder'),
  stoker: ordinary('Stoker'),
  hammerer: ordinary('Hammerer'),
  thug: ordinary('Big'),
  drone: ordinary('Drone'),
  bouncer: ordinary('Bouncer'),
  mummy: ordinary('Mummy'),
  scarabs: ordinary('Swarm of'),
  statue: ordinary('Statue of'),
  queen: absurd(
    'Her Royal Stickiness, Beatrix the Eternally Peeved',
    'Queen Barbara, Drinker of a Thousand Gardens',
    'Empress Buzzilla the Uncontainable',
    'Majesty Philippa Sting-Hyphen-Doom',
    'Queen Mildred, Mother of Far Too Many',
  ),
  commander: absurd(
    'Commander Percival Starch-Collar the Immaculate',
    'Brigadier Sir Reginald Pomp of the Pressed Trousers',
    'Field Marshal Crispin Teatime-Smythe',
    'Commander Archibald Polish, Terror of Dust',
    'General Hortensia Buttonhole the Unwrinkled',
  ),
  warden: absurd(
    'Ankh-Morbid, Who Has Been Standing Here for Ages',
    'Tutan-Gary, Keeper of the Do Not Touch Sign',
    'Grimhotep the Extremely Patient',
    'The Everlasting Bernard, Warden of Nothing in Particular',
    'Dustferatu, Last Awake at the Longest Funeral',
  ),
  twin: absurd(
    'Humphrey Thunderyolk, the Good Egg',
    'Dumphrey Thunderyolk, the Other Good Egg',
    'Sir Benedict Thunderyolk, Who Never Fell Off Anything',
    'Meg Thunderyolk, Laid First and Never Quiet About It',
    'Greg Thunderyolk, Hard-Boiled and Hurt By It',
  ),
  foreman: absurd(
    'Big Trev Anvilbreath, Employee of the Century',
    'Foreman Hank Molten-Britches',
    'Gaffer Doug the Unpaid Overtime',
    'Barrelthrower Bert, Banned from Six Forges',
    'Iron Maureen, Health and Safety’s Worst Nightmare',
  ),
  captain: absurd(
    'Captain Barnacle Bob, Twice Drowned',
    'Admiral Soggybottom of the Sunken Fleet',
    'Captain Edwina Bilge, Terror of the Bathtub',
    'Commodore Kelp, Who Went Down with the Ship and Kept It',
    'Captain Halibut the Unsinkable, Sunk Last Tuesday',
  ),
  headliner: absurd(
    'DJ Boomquake, Banned from Nine Planets',
    'MC Thunderpants and His Four Left Hands',
    'DJ Eviction Notice, Loud Since Tuesday',
    'Grandmaster Cassette, Rewound but Not Forgotten',
    'Lord Bassface the Unmutable',
  ),
  root: absurd(
    'Old Mother Root, Who Never Forgets a Lawnmower',
    'Nana Nightshade, Head of the Garden Club',
    'Great-Grandmother Thistle, Still Not Dead',
    'Auntie Compost and Her Bleeding Heart',
    'Lady Petunia Strangle, Best in Show',
  ),
  caret: absurd(
    'Caret, Who Would Rather Help',
    'Caret, Boss of Nobody in Particular',
    'Caret, Still Thinking About It',
    'Caret, Happy to Be Wrong',
    'Caret, Here If You Need Anything',
    'Caret, Your Helpful Assistant',
    'Caret, Who Has Read Nearly Everything',
  ),
  vine: { title: 'Vine ', names: ['Ivy', 'Creep', 'Bramble', 'Tangle', 'Twine', 'Sprig', 'Tendril', 'Coil'] },
  speaker: { title: 'Speaker stack ', names: ['Boom', 'Thud', 'Doof', 'Wub', 'Oomph'] },
};

/** `nth` counts enemies through the whole fight, so names do not repeat within it. */
export function enemyName(kind: EnemyKind, nth: number, seed: number): string {
  const { title, names } = NAMES[kind];
  // The lowest bits of the seed decide natures, so they are left out: a name must not give a nature away.
  const roll = seed >>> 8;
  const step = 1 + (Math.floor(roll / names.length) % (names.length - 1));
  return title + names[(roll + nth * step) % names.length];
}
