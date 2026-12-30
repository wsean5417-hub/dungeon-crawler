/** Shows what has been counted: the stats page, the screen for winning, and a few lines when a run is over. */
import { dealt, kills, stat, type Tally, TOOLS, TRAPS, WAYS } from '../engine/stats';
import type { EnemyKind } from '../engine/types';
import { BOSSES, WORLD_IDS, WORLDS } from '../engine/worlds';

/** One of them, and any other number. */
export const KIND_NAMES: Record<EnemyKind, [string, string]> = {
  crawler: ['Crawler', 'Crawlers'], trooper: ['Space trooper', 'Space troopers'], spitter: ['Spitter', 'Spitters'], brute: ['Brute', 'Brutes'],
  crab: ['Crab', 'Crabs'], pirate: ['Pirate', 'Pirates'], cannoneer: ['Cannoneer', 'Cannoneers'],
  burrower: ['Burrower', 'Burrowers'], miner: ['Miner', 'Miners'], yeti: ['Yeti', 'Yetis'],
  ghost: ['Ghost', 'Ghosts'], knight: ['Knight', 'Knights'], armour: ['Suit of armour', 'Suits of armour'],
  beetle: ['Beetle', 'Beetles'], wasp: ['Wasp', 'Wasps'], snapper: ['Snapper', 'Snappers'],
  cinder: ['Cinder', 'Cinders'], stoker: ['Stoker', 'Stokers'], hammerer: ['Hammerer', 'Hammerers'],
  thug: ['Thug', 'Thugs'], drone: ['Drone', 'Drones'], bouncer: ['Bouncer', 'Bouncers'],
  scarabs: ['Swarm of scarabs', 'Swarms of scarabs'], mummy: ['Mummy', 'Mummies'], statue: ['Statue', 'Statues'],
  queen: ['Hive Queen', 'Hive Queens'], commander: ['Commander', 'Commanders'], warden: ['Warden', 'Wardens'], twin: ['Twin', 'Twins'], foreman: ['Foreman', 'Foremen'],
  captain: ['Captain', 'Captains'],
  root: ['Mother Root', 'Mother Roots'],
  vine: ['Vine', 'Vines'],
  headliner: ['Headliner', 'Headliners'],
  speaker: ['Speaker stack', 'Speaker stacks'],
  claude: ['Claude', 'Claudes'],
};
const TOOL_NAMES: Record<(typeof TOOLS)[number], string> = { sword: 'Sword', dagger: 'Dagger', axe: 'Battle axe', handgun: 'Handgun', shotgun: 'Shotgun', grenade: 'Grenades and dynamite', barrel: 'Barrels', shove: 'Shoves', hazard: 'Hazards', other: 'Other enemies' };
const WAY_NAMES: Record<(typeof WAYS)[number], string> = { melee: 'Melee', projectile: 'Projectiles', explosion: 'Explosions', hazard: 'Hazards', shove: 'Shoves into something', aimed: 'Aimed shots', unaware: 'While they were unaware', friendly: 'By another enemy' };
const TRAP_NAMES: Record<(typeof TRAPS)[number], string> = { explosion: 'Explosions', hazard: 'Hazards', puzzle: 'Starting puzzles over' };

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', ...inside: (Node | string)[]) => {
  const e = document.createElement(tag);
  e.className = className;
  e.append(...inside);
  return e;
};
const number = (n: number) => n.toLocaleString('en-GB');
/** Such as 1 h 20 min, or 45 s for the shortest. */
export const timeText = (seconds: number) => (seconds < 60 ? `${seconds} s` : seconds < 3600 ? `${Math.floor(seconds / 60)} min` : `${number(Math.floor(seconds / 3600))} h ${Math.floor((seconds % 3600) / 60)} min`);

/** Names with a number each. */
function list(rows: [string, number | string][]): HTMLElement {
  const dl = el('dl', 'tally');
  for (const [name, n] of rows) dl.append(el('div', '', el('dt', '', name), el('dd', '', typeof n === 'number' ? number(n) : n)));
  return dl;
}

/** The few numbers that matter most, large. */
export function headline(t: Tally | undefined): HTMLElement {
  const dl = list([['Enemies killed', kills(t)], ['Damage dealt', dealt(t)], ['Damage taken', stat(t, 'taken')], ['Rooms cleared', stat(t, 'rooms')], ['Time played', timeText(stat(t, 'seconds'))]]);
  dl.classList.add('large');
  return dl;
}

/** What to say about numbers that stand out, and how high each has to be for that. */
const ODD: [id: Parameters<typeof stat>[1], usual: number, name: string, remark: (n: number) => string][] = [
  ['boxes', 14, 'Boxes pushed', () => 'None of them thanked you.'],
  ['walked', 420, 'Tiles walked', (n) => `About ${number(Math.max(1, Math.round((n * 1.5) / 100) / 10))} km, mostly in circles.`],
  ['slid', 18, 'Tiles slid', () => 'Every one of them on purpose, of course.'],
  ['barrels', 7, 'Barrels blown up', () => 'Somebody had just stacked those.'],
  ['crates', 6, 'Crates broken', () => 'There was never anything in them.'],
  ['stuns', 7, 'Shoves into something', () => 'The furniture did most of the work.'],
  ['mirrors', 14, 'Mirrors turned', () => 'You looked great in all of them.'],
  ['lamps', 14, 'Lamps pressed', () => 'Somebody has to pay for that.'],
  ['by.unaware', 6, 'Killed while unaware', () => 'They never got to say hello.'],
  ['by.friendly', 2, 'Killed by their own side', () => 'You barely had to be there.'],
  ['by.hazard', 4, 'Killed by hazards', () => 'You only watched.'],
  ['cells', 14, 'Med cells picked up', () => 'Straight off the floor, too.'],
  ['downs', 3, 'Times you went down', () => 'The floor is getting to know you.'],
  ['idle', 5, 'Turns ended without doing anything', () => 'Very brave, or very lost.'],
  ['hints', 2, 'Hints asked for', () => 'Nobody saw. We counted.'],
  ['parries', 5, 'Parries', () => 'Rude, but effective.'],
  ['slipped', 2, 'Rooms slipped out of', () => 'They are still wondering who opened the door.'],
  ['from.puzzle', 4, 'Damage from starting puzzles over', () => 'The puzzle sends its regards.'],
  ['shots', 45, 'Shots fired', () => 'A few of them even needed to be.'],
];
/** Whatever stood out most, each with the number next to it. */
export function oddities(t: Tally | undefined, most: number): HTMLElement[] {
  // Longer runs have more of everything, so each counts next to the number of rooms.
  const rooms = Math.max(5, stat(t, 'rooms'));
  return ODD.map(([id, usual, name, remark]) => ({ n: stat(t, id), much: stat(t, id) / ((usual * rooms) / 7), name, remark }))
    .filter((o) => o.n > 0 && o.much >= 0.5)
    .sort((a, b) => b.much - a.much)
    .slice(0, most)
    .map((o) => el('p', 'odd', el('b', '', `${o.name}: ${number(o.n)}.`), ` ${o.remark(o.n)}`));
}

/** Every kind that was killed, most first. */
const killed = (t: Tally | undefined) => KINDS_IN_ORDER.map((k): [string, number] => [KIND_NAMES[k][stat(t, `kill.${k}`) === 1 ? 0 : 1], stat(t, `kill.${k}`)]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
const KINDS_IN_ORDER = Object.keys(KIND_NAMES) as EnemyKind[];

const group = (title: string, inside: HTMLElement) => el('section', '', el('h2', '', title), inside);

/** What happened in one run, below whatever the screen says itself. `short` for when it is over. */
export function runReport(t: Tally | undefined, short = false): HTMLElement[] {
  if (!stat(t, 'turns') && !stat(t, 'rooms')) return [];
  const odd = oddities(t, short ? 2 : 3);
  const all = killed(t);
  return [headline(t), ...odd, ...(all.length ? [short ? el('p', 'all', `Killed: ${all.map(([name, n]) => `${number(n)} ${name.toLowerCase()}`).join(', ')}.`) : group('Killed', list(all))] : [])];
}

/** Everything ever counted. Enemies nobody has met yet have no name, so that nothing is given away. */
export function statsPage(t: Tally | undefined, best: number): HTMLElement[] {
  const met = (k: EnemyKind) => stat(t, `kill.${k}`) > 0 || stat(t, `from.${k}`) > 0;
  const rows = (kinds: EnemyKind[]) => {
    const dl = list(kinds.map((k) => (met(k) ? [KIND_NAMES[k][stat(t, `kill.${k}`) === 1 ? 0 : 1], stat(t, `kill.${k}`)] : ['Not met yet', '?'])));
    [...dl.children].forEach((row, i) => row.classList.toggle('unmet', !met(kinds[i]!)));
    return dl;
  };
  const some = (list: [string, number][]) => list.filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
  const tables: [string, [string, number | string][]][] = [
    ['How they died', some(WAYS.map((w): [string, number] => [WAY_NAMES[w], stat(t, `by.${w}`)]))],
    ['Damage dealt', [...some(TOOLS.map((w): [string, number] => [TOOL_NAMES[w], stat(t, `dealt.${w}`)])), ['Most in one hit', stat(t, 'biggest')]]],
    ['Damage taken', some([...KINDS_IN_ORDER.map((k): [string, number] => [KIND_NAMES[k][1], stat(t, `from.${k}`)]), ...TRAPS.map((k): [string, number] => [TRAP_NAMES[k], stat(t, `from.${k}`)])])],
    ['You', [['Times you went down', stat(t, 'downs')], ['Health healed', stat(t, 'healed')], ['Med cells picked up', stat(t, 'cells')], ['Parries', stat(t, 'parries')], ['Shots fired', stat(t, 'shots')], ['Grenades thrown', stat(t, 'grenades')], ['Shoves', stat(t, 'shoves')], ['Barrels blown up', stat(t, 'barrels')], ['Crates broken', stat(t, 'crates')], ['Tiles walked', stat(t, 'walked')], ['Tiles slid', stat(t, 'slid')]]],
    ['Rooms', [['Cleared', stat(t, 'rooms')], ['Slipped out of unseen', stat(t, 'slipped')], ['Puzzles solved', stat(t, 'puzzles')], ['Boxes pushed', stat(t, 'boxes')], ['Mirrors turned', stat(t, 'mirrors')], ['Lamps pressed', stat(t, 'lamps')], ['Hints asked for', stat(t, 'hints')], ['Bonus goals', stat(t, 'goals')]]],
    ['Runs', [['Started', stat(t, 'runs')], ['Won', stat(t, 'wins')], ['Furthest world cleared', best || 'None yet'], ['Fastest win', t?.fastest ? timeText(t.fastest) : 'None yet'], ['XP earned', stat(t, 'xp')], ...(stat(t, 'wins') ? ([['Best in endless', count(stat(t, 'endless'), 'room')], ['Best in the boss rush', count(stat(t, 'rush'), 'boss', 'bosses')]] as [string, string][]) : [])]],
  ];
  const columns = el('div', 'columns');
  const been = WORLD_IDS.filter((w) => WORLDS[w].kinds.some(met));
  columns.append(...been.map((w) => group(WORLDS[w].name, rows(WORLDS[w].kinds))), ...(been.length < WORLD_IDS.length ? [el('p', 'note', `${count(WORLD_IDS.length - been.length, 'more world')} you have not been to yet.`)] : []), group('Bosses', rows([...BOSSES.map((b) => b.kind), ...(met('claude') ? ['claude' as const] : [])])), ...tables.filter(([, r]) => r.length).map(([title, r]) => group(title, list(r))));
  return [headline(t), ...oddities(t, 3), columns, el('p', 'note', 'Practice and the testing area do not count. Stats stay in this browser: the code under "Your progress" leaves them out.')];
}
export const count = (n: number, one: string, many = `${one}s`) => `${number(n)} ${n === 1 ? one : many}`;
