import type { Goal, GoalKind, RoomKind } from '../engine/types';

/** Drawn in the order the rules number them. The names never hint at what is behind a door. */
export const SIGNS = [
  { name: 'Sun', path: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1' },
  { name: 'Moon', path: 'M15 2a10 10 0 1 0 7 13A8.5 8.5 0 0 1 15 2z' },
  { name: 'Crown', path: 'M3 19h18l1-12-6 5-4-8-4 8-6-5z' },
  { name: 'Key', path: 'M7 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM11 12h11M18 12v5M22 12v4' },
  { name: 'Anchor', path: 'M12 6v16M12 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM8 10h8M3 14c1 5 5 8 9 8s8-3 9-8' },
  { name: 'Leaf', path: 'M4 20C2 9 9 3 21 3c0 12-6 19-15 16M4 22c2-6 6-10 11-13' },
];

/** Shown on entering, and never on a door. These suit the space ship; other worlds need their own. */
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
  boss: 'Boss room',
};

export function signIcon(sign: number): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', SIGNS[sign]!.path);
  svg.append(path);
  return svg;
}

/** `short` goes with the count at the top, `long` in the line at the bottom. Both have to fit a small phone. */
const GOALS: Record<GoalKind, { short: string; long: string }> = {
  unhurt: { short: 'No damage', long: 'Lose no health' },
  barrel: { short: 'Barrel kill', long: 'Kill an enemy with a barrel' },
  turncoat: { short: 'Brute hits alien', long: 'Get the brute to hit an alien' },
  stun: { short: 'Shove stuns', long: 'Shove 2 enemies into something solid' },
  sword: { short: 'Sword kills', long: 'Kill 2 enemies by sword' },
  ready: { short: 'Aimed kill', long: 'Kill an enemy with an aimed shot' },
  pushes: { short: 'Pushes', long: 'pushes or fewer' },
  turns: { short: 'Turns', long: 'turns or fewer' },
};

export const goalText = (g: Goal) => `${GOALS[g.kind].short}${g.need > 1 ? ` ${g.done}/${g.need}` : ''}`;
export const goalHint = (g: Goal, reward: number) => {
  const { long } = GOALS[g.kind];
  if (g.kind === 'pushes') return `Push the blue crates onto the plates. ☆ ${g.need} ${long}: +${reward} health`;
  if (g.kind === 'turns') return `Turn mirrors to light the lamp. ☆ ${g.need} ${long}: +${reward} health`;
  return `☆ ${long}: +${reward} health`;
};
