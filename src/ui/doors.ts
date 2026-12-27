import type { Symbol } from '../render/emblem';
import type { Goal, GoalKind, MeleeKind, Puzzle, RoomKind, WorldId } from '../engine/types';

/** Drawn in the order the rules number them. The names never hint at what is behind a door. */
export const SIGNS: ({ name: string } & Symbol)[] = [
  { name: 'Sun', solid: true, path: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1' },
  { name: 'Moon', solid: true, path: 'M15 2a10 10 0 1 0 7 13A8.5 8.5 0 0 1 15 2z' },
  { name: 'Crown', solid: true, path: 'M3 19h18l1-12-6 5-4-8-4 8-6-5z' },
  { name: 'Key', path: 'M7 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM11 12h11M18 12v5M22 12v4' },
  { name: 'Anchor', path: 'M12 6v16M12 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM8 10h8M3 14c1 5 5 8 9 8s8-3 9-8' },
  { name: 'Leaf', path: 'M4 20C2 9 9 3 21 3c0 12-6 19-15 16M4 22c2-6 6-10 11-13' },
  // Only once the game is won, on the doors to what is there for fun.
  { name: 'Infinity', path: 'M12 12c-2-3-4-4.6-6.2-4.6a4.6 4.6 0 0 0 0 9.2c2.2 0 4.2-1.6 6.2-4.6s4-4.6 6.2-4.6a4.6 4.6 0 0 1 0 9.2c-2.2 0-4.2-1.6-6.2-4.6z' },
  { name: 'Crowned skull', path: 'M6 6.2 5 1.2l3.6 1.9L12 .8l3.4 2.3L19 1.2l-1 5zM8 22.5v-3c-2.4-1-4-2.9-4-5.5 0-1.7.6-3.2 1.6-4.4M16 22.5v-3c2.4-1 4-2.9 4-5.5 0-1.7-.6-3.2-1.6-4.4M8 22.5h8M8.1 14h2M13.9 14h2' },
];

/** Shown on entering, and never on a door. */
export const ROOM_NAMES: Record<RoomKind, string> = {
  plain: 'Cargo bay',
  quiet: 'Rest area',
  medbay: 'Med room',
  store: 'Storeroom',
  nest: 'Crawler nest',
  guards: 'Guard room',
  lair: 'Brute room',
  crates: 'Loading bay',
  mirrors: 'Laser lab',
  ice: 'Coolant leak',
  circuit: 'Power relay',
  lamps: 'Fuse room',
  boss: 'Boss room',
};
/** The same in other worlds. */
const ELSEWHERE: Record<Exclude<WorldId, 'station'>, Record<Exclude<RoomKind, 'boss'>, string>> = {
  pirate: { plain: 'Gun deck', quiet: 'Crew quarters', medbay: "Surgeon's cabin", store: 'Powder room', nest: 'Crab nest', guards: "Pirates' mess", lair: 'Cannon deck', crates: 'Cargo hold', mirrors: 'Lamp room', ice: 'Flooded hold', circuit: 'Rope loft', lamps: 'Lantern deck' },
  mine: { plain: 'Mine shaft', quiet: 'Frozen lake', medbay: 'First aid hut', store: 'Blasting store', nest: 'Burrows', guards: "Miners' camp", lair: 'Yeti den', crates: 'Ore depot', mirrors: 'Crystal cave', ice: 'Icy cavern', circuit: 'Minecart junction', lamps: 'Lamp store' },
  castle: { plain: 'Great hall', quiet: 'Dormitory', medbay: "Healer's room", store: 'Wine cellar', nest: 'Crypt', guards: "Knights' hall", lair: 'Armoury', crates: 'Pantry', mirrors: 'Hall of mirrors', ice: 'Frozen moat', circuit: 'Rune floor', lamps: 'Chandelier hall' },
  jungle: { plain: 'Overgrown court', quiet: 'Sleeping garden', medbay: 'Herb garden', store: 'Offering room', nest: 'Beetle nest', guards: 'Wasp nest', lair: 'Snapper pit', crates: 'Stone works', mirrors: 'Sun temple', ice: 'Slippery ruins', circuit: 'Stepping stones', lamps: 'Firefly shrine' },
  volcano: { plain: 'Furnace room', quiet: 'Cooling room', medbay: 'Burns ward', store: 'Fuel store', nest: 'Ember pit', guards: "Stokers' room", lair: 'Anvil hall', crates: 'Foundry', mirrors: 'Glassworks', ice: 'Glass lake', circuit: 'Ember path', lamps: 'Beacon hall' },
  neon: { plain: 'Dance floor', quiet: 'Chill-out room', medbay: 'First aid post', store: 'Bar cellar', nest: 'Back alley', guards: 'Drone bay', lair: 'VIP lounge', crates: 'Loading dock', mirrors: 'Light show', ice: 'Ice bar', circuit: 'Light-up floor', lamps: 'Sign workshop' },
  tomb: { plain: 'Hall of pillars', quiet: 'Moonlit court', medbay: "Embalmer's room", store: 'Jar cellar', nest: 'Scarab nest', guards: 'Burial chamber', lair: 'Statue hall', crates: 'Unfinished tomb', mirrors: 'Shafts of light', ice: 'Polished hall', circuit: 'Path of the sun', lamps: 'Hall of braziers' },
};
export const roomName = (world: WorldId, kind: RoomKind) => (world === 'station' || kind === 'boss' ? ROOM_NAMES[kind] : ELSEWHERE[world][kind]);

/** `short` goes with the count at the top, `long` in the line at the bottom. Both have to fit a small phone. */
const GOALS: Record<GoalKind, { short: string; long: string }> = {
  unhurt: { short: 'No damage', long: 'Take no damage' },
  barrel: { short: 'Barrel kill', long: 'Kill an enemy with a barrel' },
  turncoat: { short: 'Brute hits alien', long: 'Get the brute to hit an alien' },
  stun: { short: 'Shove stuns', long: 'Stun an enemy by shoving it into something' },
  sword: { short: 'Melee kills', long: 'Kill 2 enemies up close' },
  ready: { short: 'Aimed kill', long: 'Kill an enemy with an aimed shot' },
  pushes: { short: 'Pushes', long: 'pushes or fewer' },
  turns: { short: 'Turns', long: 'turns or fewer' },
  slides: { short: 'Slides', long: 'slides or fewer' },
  presses: { short: 'Presses', long: 'presses or fewer' },
  steps: { short: 'Steps', long: 'steps, with none taken back' },
};

export const goalText = (g: Goal) => `${GOALS[g.kind].short}${g.need > 1 ? ` ${g.done}/${g.need}` : ''}`;
export const goalHint = (g: Goal, melee: MeleeKind) => `☆ Bonus: ${GOALS[g.kind].long.replace('up close', melee === 'sword' ? 'by sword' : `with your ${melee}`)}`;
const PUZZLES: Record<Puzzle['kind'], string> = {
  crates: 'Push the blue crates onto the plates.',
  mirrors: 'Turn mirrors to send every beam to its lamp.',
  ice: 'You slide on ice until something stops you. Stop on every plate.',
  circuit: 'Walk over every plate in one unbroken line, each only once.',
  lamps: 'Turn every lamp on. Pressing one also switches those beside it.',
};
export const puzzleHint = (kind: Puzzle['kind'], g: Goal | null) => `${PUZZLES[kind]}${g ? ` ☆ ${g.need} ${GOALS[g.kind].long}` : ''}`;
