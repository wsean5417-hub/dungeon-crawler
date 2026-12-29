/** The testing area: a showroom of everything in the game, and a panel to set up a fight. Only for testing: remove before release. */
import { GRENADE } from '../engine/balance';
import { MOST } from '../engine/rooms';
import { NATURES, setUp } from '../engine/scenarios';
import type { BossKind, Enemy, EnemyKind, FightState, FloorTile, GunKind, MeleeKind } from '../engine/types';
import { type Levels, suits, UPGRADE_IDS, UPGRADES } from '../engine/upgrades';
import type { BufferGeometry } from 'three';
import { byItself } from '../../animations/armoury';
import { ABOUT as ABOUT_FOE, BOSSES, isPart, PARTS, WORLDS, type WorldId } from '../engine/worlds';
import { type Body, body, wear } from '../render/body/chosen';
import { armsIn, IDEAS, shown } from '../render/arsenal';
import { looksOf } from '../render/foes';
import { samplesOf } from '../render/ground';
import { realWeapon } from '../render/real';
import { litterOf, machineOf } from '../render/works';
import type { Exhibit } from '../render/set';
import { barrelName, coverName, type Look, THEMES } from '../render/theme';
import type { View } from '../render/view';
import { kindsOf } from '../render/worlds/covers';
import { ROOM_NAMES } from './doors';
import type { Star } from './theatre';

export type TestRoom = 'plain' | 'store' | 'quiet' | 'medbay';
export interface Setup {
  melee: MeleeKind;
  gun: GunKind;
  grenades: number;
  enemies: Partial<Record<EnemyKind, number>>;
  boss: BossKind | null;
  upgrades: Levels;
  /** How tough everyone is: as in the first world, the second, and so on. */
  level: number;
  room: TestRoom;
  look: Look;
}
export const MELEE_NAMES: Record<MeleeKind, string> = { sword: 'Sword', dagger: 'Dagger', axe: 'Battle axe' };
export const GUN_NAMES: Record<GunKind, string> = { handgun: 'Handgun', shotgun: 'Shotgun' };
export const ABOUT: Record<MeleeKind | GunKind | 'grenade', string> = {
  sword: 'Sword: melee. Deals 6 damage to one enemy beside you.',
  dagger: 'Dagger: melee. Deals 3 damage, and the first stab each turn is free. Unaware enemies take 12, and nobody notices if it kills.',
  axe: 'Battle axe: melee. Deals 6 damage to every enemy around you, but only one swing a turn.',
  handgun: 'Handgun: deals 4 damage from up to 6 tiles away. Holds 3 shots.',
  shotgun: 'Shotgun: deals 6 damage to every enemy in a cone 3 tiles long, and knocks them back a tile. Holds 2 shots.',
  grenade: `Grenades: throw one up to ${GRENADE.range} tiles, over anything. It explodes after the enemies move, and deals ${GRENADE.damage} damage to everyone within a tile, you included. Breaks crates.`,
};
const ROOMS: Record<TestRoom, string> = { plain: 'Usual mix.', store: 'Barrels everywhere.', quiet: 'They have not noticed you yet.', medbay: 'With extra health lying about.' };
const NAMES: Partial<Record<EnemyKind, string>> = { armour: 'Suit of armour', twin: 'Twin', scarabs: 'Scarab swarm' };
const nameOf = (kind: EnemyKind) => NAMES[kind] ?? BOSSES.find((b) => b.kind === kind)?.name ?? kind[0]!.toUpperCase() + kind.slice(1);
const pluralOf = (kind: EnemyKind) => (kind === 'armour' ? 'Suits of armour' : `${nameOf(kind)}s`);
/** A few of the world's first two kinds. */
const usual = (world: WorldId): Setup['enemies'] => ({ [WORLDS[world].kinds[0]!]: 2, [WORLDS[world].kinds[1]!]: 1 });

export const newSetup = (): Setup => ({
  melee: 'axe',
  gun: 'shotgun',
  grenades: GRENADE.count,
  enemies: usual('station'),
  boss: null,
  upgrades: {},
  level: 1,
  room: 'plain',
  look: { world: 'station', floor: 'all', wall: 'all', light: 'all' },
});
export const lineupOf = ({ enemies, look }: Setup): EnemyKind[] => {
  const { kinds } = WORLDS[look.world];
  // Mixed up, because they act in this order.
  return Array.from({ length: MOST }, (_, i) => kinds.filter((k) => (enemies[k] ?? 0) > i)).flat();
};
/** A fight needs one floor, one kind of wall and one light, so where all are shown it picks one at random. */
export const settle = ({ world, floor, wall, light }: Look): Look => {
  const { floors, walls, lights } = THEMES[world];
  const one = (choice: number | 'all', of: unknown[]) => (choice === 'all' ? Math.floor(Math.random() * of.length) : choice);
  return { world, floor: one(floor, floors), wall: one(wall, walls), light: one(light, lights), seed: Math.floor(Math.random() * 2 ** 31) };
};

/** The parts of the hall that the camera can go to. */
export const AREAS = { all: 'Everything', floors: 'Floors', props: 'Props', weapons: 'Weapons', enemies: 'Enemies', boss: 'Boss' } as const;
export type Area = keyof typeof AREAS;
interface Pin {
  text: string;
  x: number;
  y: number;
  up: number;
  area: Exclude<Area, 'all'>;
  /** Too many of them to have a name as long as everything is in the picture. */
  minor?: true;
  /** Which side to look from, for things that face left. */
  yaw?: number;
  /** Who or what it is, so that it can be made to do things. */
  star?: 'player' | { enemy: string } | { thing: string; style?: number };
}
const WIDE = 16;
/** How far from the back wall everything is. */
const ROWS = { cover: 0.6, puzzle: 2.3, spills: 4, litter: 5.7, mine: 7.6, theirs: 9.4, enemies: 11.5, boss: 14 } as const;
/** From where to where, for the camera. The floors are whatever is in front of the last one. */
const SPAN: Record<Exclude<Area, 'all' | 'floors'>, [from: number, to: number]> = { props: [0, 7], weapons: [7.4, 10.8], enemies: [11.2, 13.2], boss: [13.6, 16.2] };
const FLOORS_AT = 16.4;
/** `many` things evenly along a row from `from` to `to`, but not so far apart that they get lost in it. */
const spots = (many: number, from = 0, to = WIDE, most = 2.4) => {
  const gap = Math.min(most, (to - from) / many);
  return Array.from({ length: many }, (_, i) => (from + to) / 2 + (i - (many - 1) / 2) * gap - 0.5);
};
const CARRIED: [MeleeKind | GunKind | 'grenade', string][] = [...(Object.entries(MELEE_NAMES) as [MeleeKind, string][]), ...(Object.entries(GUN_NAMES) as [GunKind, string][]), ['grenade', 'Grenade']];
/** The floor under everything, which should not draw the eye. */
const QUIET: Record<WorldId, number> = { station: 6, pirate: 3, mine: 3, castle: 6, jungle: 8, volcano: 9, neon: 6, tomb: 6 };
const LOW = new Set<EnemyKind>(['crawler', 'spitter', 'crab', 'burrower', 'beetle', 'cinder', 'scarabs']);

/** Everybody there is in a world, with every look they have. What makes them look different is set afterwards, as in a fight. */
type Guise = [kind: EnemyKind, text?: string, as?: Partial<Enemy>];
const guises = (kind: EnemyKind): Guise[] => {
  const each = NATURES[kind].map((nature): Guise => [kind, undefined, { nature }]);
  switch (kind) {
    case 'miner': return [...each, [kind, 'Miner without his pickaxe', { nature: 'picker', armed: false }]];
    case 'armour': return [[kind], [kind, 'Suit of armour, awake', { asleep: false }]];
    case 'mummy': return [...each, ...NATURES.mummy.map((nature, i): Guise => [kind, `Mummy ${i + 1} in pieces`, { nature, down: 1 }])];
    case 'statue': return NATURES.statue.flatMap((nature, i): Guise[] => [[kind, `Statue ${i + 1}`, { nature }], [kind, `Statue ${i + 1}, awake`, { nature, angry: true }]]);
    case 'warden': return [[kind], [kind, 'Warden without his shield', { armed: false }]];
    case 'captain': return [[kind], [kind, 'The Captain without his anchor', { armed: false }]];
    case 'root': return [[kind], [kind, 'Her heart open', { open: 1 }]];
    default: return each.length > 1 || looksOf(kind) < 2 ? each : Array.from({ length: looksOf(kind) }, (): Guise => [kind]);
  }
};
const bossOf = (world: WorldId) => BOSSES.find((b) => b.home === world)!;

/** Everything there is in a world, in rows. It is a fight in which nobody moves, so that the game itself draws it. */
export function showroom(setup: Setup): { state: FightState; exhibits: Exhibit[]; pins: Pin[]; look: Look; high: number } {
  const { world, floor } = setup.look;
  const { floors, names = {} } = THEMES[world];
  const called = (what: string, text: string) => names[what as keyof typeof names] ?? text;
  const high = Math.ceil(FLOORS_AT) + Math.ceil(floors.length / (WIDE / 2)) * 2;
  const pins: Pin[] = [];
  const exhibits: Exhibit[] = [];

  samplesOf(floors.length, WIDE, high).forEach(({ x, y }, i) => pins.push({ text: `${i + 1} ${floors[i]!.name}`, x: x + 0.5, y: y + ((x / 2) % 2 ? 0.35 : 1.15), up: 0.05, area: 'floors' }));

  // The boss first, so that nothing else takes the place of its name.
  const boss = bossOf(world);
  const bosses = [boss.kind, ...(PARTS[boss.kind] ? [PARTS[boss.kind]!.kind] : []), ...(boss.kind === 'root' ? ['vine' as const] : [])].flatMap(guises);
  const crowd = WORLDS[world].kinds.flatMap(guises);
  const bossAt = spots(bosses.length, 0, WIDE, 3.4);
  const [me, ...crowdAt] = spots(crowd.length + 1, 0, WIDE, 2) as [number, ...number[]];
  const everyone = [...bosses.map((g, i) => ({ g, x: bossAt[i]!, y: ROWS.boss, area: 'boss' as const })), ...crowd.map((g, i) => ({ g, x: crowdAt[i]!, y: ROWS.enemies, area: 'enemies' as const }))];

  // Puzzle rooms bring their own things, and any barrel can be there.
  const barrels = (['fire', 'ice', 'water'] as const).map((leaves) => ({ id: `barrel:${leaves}`, leaves }));
  const small = [...barrels, 'medCell', 'loose', 'mirror', 'lamp', 'plate'] as const;
  const smallAt = spots(small.length);
  const TEXT = { medCell: 'Med cell', loose: 'Puzzle crate', mirror: 'Mirror', lamp: 'Puzzle lamp', plate: 'Pressure plate' };
  small.forEach((what, i) => {
    const at = { x: smallAt[i]!, y: ROWS.puzzle };
    if (typeof what !== 'string') return void pins.push({ text: barrelName(world, what.leaves), ...at, up: 1.05, area: 'props', star: { thing: what.leaves } });
    if (what !== 'medCell') exhibits.push({ what, ...at });
    pins.push({ text: called(what, TEXT[what]), ...at, up: what === 'medCell' || what === 'plate' ? 0.4 : 1, area: 'props', star: { thing: what } });
  });
  const state = setUp(
    {
      w: WIDE,
      h: high,
      crates: [],
      barrels: barrels.map((b, i) => ({ ...b, x: smallAt[i]!, y: ROWS.puzzle })),
      pickups: [{ x: smallAt[barrels.length]!, y: ROWS.puzzle }],
      starts: [{ x: me, y: ROWS.enemies }],
      enemies: everyone.map(({ g: [kind], x, y }) => ({ kind, x, y })),
      doors: [{ id: 'door', tiles: [4, 5].map((t) => ({ x: WIDE - 1, y: t })) }],
      quiet: false,
    },
    [{ id: 'me', name: 'You', melee: setup.melee, gun: setup.gun }],
    0,
  );
  state.enemies.forEach((e, i) => Object.assign(e, everyone[i]!.g[2]));
  everyone.forEach(({ g: [kind, text], x, y, area }, i) => {
    const same = everyone.filter((o) => o.g[0] === kind);
    const nth = same.findIndex((o) => o.x === x) + 1;
    pins.push({ text: text ?? `${kind === 'speaker' ? 'His speaker' : nameOf(kind)}${same.length > 1 && nth > 1 ? ` ${nth}` : ''}`, x, y, up: area === 'boss' ? (isPart(kind) ? 1.9 : 2.4) : LOW.has(kind) ? 1.05 : 1.8, area, yaw: -0.6, star: { enemy: state.enemies[i]!.id } });
  });
  pins.push({ text: 'You', x: me, y: ROWS.enemies, up: 1.8, area: 'enemies', star: 'player' });

  // Every kind of cover, and what an explosion leaves of it. The puzzle machine takes the end of the wall.
  const covers = [
    ...(['crate', 'tall'] as const).flatMap((what) => Array.from({ length: kindsOf(world, what === 'tall') }, (_, style) => ({ what, style, text: coverName({ world, style }, what === 'tall') }))),
    { what: 'wreck' as const, style: 0, text: 'Blown up' },
    { what: 'broken' as const, style: 0, text: 'Blown in half' },
  ];
  const coverAt = spots(covers.length, 0, 11.4, 1.8);
  covers.forEach(({ what, style, text }, i) => {
    const at = { x: coverAt[i]!, y: ROWS.cover };
    exhibits.push({ what, style, ...at });
    pins.push({ text, ...at, up: what === 'tall' ? 1.6 : what === 'broken' ? 1.1 : what === 'wreck' ? 0.5 : 1, area: 'props', ...((what === 'crate' || what === 'tall') && { star: { thing: what, style } }) });
  });
  exhibits.push({ what: 'other', shape: machineOf(world), x: 13.3, y: -0.45, small: true });
  pins.push({ text: 'Puzzle machine', x: 13.3, y: 0, up: 1.75, area: 'props' });

  const spill = (kind: FloorTile['kind'], x: number, text: string) => {
    state.floor.push({ x, y: ROWS.spills, kind, left: null });
    pins.push({ text, x, y: ROWS.spills, up: kind === 'fire' ? 0.95 : 0.25, area: 'props' });
  };
  spill('fire', 0, 'Fire');
  spill('ice', 2, 'Ice');
  spill('water', 4, 'Water');
  spill('acid', 6, 'Acid');
  // Quicksand is only found here.
  if (world === 'tomb') {
    state.floor.push(...[ROWS.spills, ROWS.spills + 1].flatMap((y) => [8, 9].map((x): FloorTile => ({ x, y, kind: 'sand', left: null, mid: { x: 8, y: ROWS.spills } }))));
    pins.push({ text: 'Quicksand', x: 8.5, y: ROWS.spills + 0.5, up: 0.3, area: 'props' });
  }
  const litter = litterOf(world);
  spots(litter.large.length, 10, 15.6).forEach((x, i) => {
    exhibits.push({ what: 'other', shape: litter.large[i]!, x, y: ROWS.spills });
    pins.push({ text: `Puzzle room ${i + 1}`, x, y: ROWS.spills, up: 0.9, area: 'props', minor: true });
  });
  spots(litter.small.length).forEach((x, i) => {
    exhibits.push({ what: 'other', shape: litter.small[i]!, x, y: ROWS.litter, small: true });
    pins.push({ text: `Puzzle room ${litter.large.length + i + 1}`, x, y: ROWS.litter, up: 0.7, area: 'props', minor: true });
  });

  const rack = (arms: { text: string; shape: BufferGeometry; thing?: string }[], y: number) => {
    const at = spots(arms.length);
    arms.forEach(({ text, shape, thing }, i) => {
      exhibits.push({ what: 'other', shape, how: shown(shape), stand: true, x: at[i]!, y });
      pins.push({ text, x: at[i]!, y, up: 1.2, area: 'weapons', ...(thing && { star: { thing } }) });
    });
  };
  rack([
    ...CARRIED.map(([kind, text]) => ({ text, shape: realWeapon(kind), thing: kind })),
    ...Object.entries(IDEAS).map(([thing, text]) => ({ text, shape: byItself(thing), thing })),
  ], ROWS.mine);
  rack(armsIn(world).map(({ name, shape }) => ({ text: name, shape })), ROWS.theirs);

  return { state, exhibits, pins, high, look: { ...setup.look, floor: floor === 'all' ? QUIET[world] : floor, samples: true } };
}

const button = (text: string, press: () => void, className = '') => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.className = className;
  b.onclick = press;
  return b;
};

type Change = 'look' | 'kit' | 'fight' | { area: Area };
/** The panel beside the showroom. `area` is what is being looked at. `changed` is called after every choice. */
export function fillPanel(el: HTMLElement, setup: Setup, changed: (what: Change) => void, area: Area = 'all'): void {
  const again = () => fillPanel(el, setup, changed, area);
  const group = (title: string, ...inside: (HTMLElement | string)[]) => {
    const box = document.createElement('fieldset');
    const name = document.createElement('legend');
    name.textContent = title;
    box.append(name, ...inside);
    return box;
  };
  const row = (...inside: HTMLElement[]) => {
    const r = document.createElement('div');
    r.className = 'chips';
    r.append(...inside);
    return r;
  };
  const note = (text: string) => {
    const p = document.createElement('p');
    p.textContent = text;
    return p;
  };
  /** Buttons of which one is chosen. Everything is drawn again after a choice, so the focus has to be put back. */
  const choice = <T,>(name: string, options: [T, string][], now: T, pick: (v: T) => void, what: 'look' | 'kit' | 'fight') =>
    row(
      ...options.map(([value, text], i) => {
        const b = button(text, () => {
          pick(value);
          again();
          el.querySelector<HTMLElement>(`#${name}-${i}`)?.focus({ preventScroll: true });
          changed(what);
        });
        b.id = `${name}-${i}`;
        b.setAttribute('aria-pressed', String(value === now));
        return b;
      }),
    );
  const total = lineupOf(setup).length;
  const counter = (kind: EnemyKind) => {
    const text = pluralOf(kind);
    const now = setup.enemies[kind] ?? 0;
    const line = document.createElement('div');
    line.className = 'counter';
    const name = document.createElement('span');
    name.textContent = text;
    const n = document.createElement('b');
    n.textContent = String(now);
    const change = (by: number, sign: string, says: string) => {
      const b = button(sign, () => {
        setup.enemies[kind] = now + by;
        again();
        el.querySelector<HTMLElement>(`#${kind}${by}:enabled`)?.focus({ preventScroll: true });
        changed('fight');
      });
      b.id = `${kind}${by}`;
      b.setAttribute('aria-label', `${says} ${text.toLowerCase()}`);
      // At least one enemy or a boss, or there is no fight.
      b.disabled = by > 0 ? total >= MOST : !now || (total <= 1 && !setup.boss);
      return b;
    };
    line.append(name, change(-1, '−', 'Fewer'), n, change(1, '+', 'More'));
    return line;
  };
  const numbered = (names: { name: string }[]): [number | 'all', string][] => [['all', 'All'], ...names.map(({ name: n }, i): [number, string] => [i, `${i + 1} ${n}`])];
  const { look } = setup;
  const kit = { melee: setup.melee, gun: setup.gun, grenades: setup.grenades, upgrades: setup.upgrades };
  /** Every press is one level more, and after the last it starts again from none. */
  const upgrades = UPGRADE_IDS.filter((id) => suits(id, kit)).map((id) => {
    const { name, max } = UPGRADES[id];
    const level = setup.upgrades[id] ?? 0;
    const b = button(max > 1 && level ? `${name} ${level}/${max}` : name, () => {
      setup.upgrades[id] = (level + 1) % (max + 1);
      if (!setup.upgrades[id]) delete setup.upgrades[id];
      again();
      el.querySelector<HTMLElement>(`#upgrade-${id}`)?.focus({ preventScroll: true });
      changed('fight');
    });
    b.id = `upgrade-${id}`;
    b.title = UPGRADES[id].about;
    b.setAttribute('aria-pressed', String(level > 0));
    return b;
  });
  const chosen = UPGRADE_IDS.filter((id) => setup.upgrades[id] && suits(id, kit));
  const { floors, walls, lights } = THEMES[look.world];
  const top = el.scrollTop;
  el.replaceChildren(
    group('Look at', row(...(Object.entries(AREAS) as [Area, string][]).map(([to, text]) => {
      const b = button(text, () => changed({ area: to }));
      b.id = `area-${to}`;
      b.setAttribute('aria-pressed', String(to === area));
      return b;
    }))),
    group(
      'World',
      choice('world', (Object.keys(THEMES) as WorldId[]).map((w): [WorldId, string] => [w, THEMES[w].name]), look.world, (world) => {
        Object.assign(look, { world, floor: 'all', wall: 'all', light: 'all' });
        setup.enemies = usual(world);
        // Bosses belong to one world each.
        if (setup.boss) setup.boss = bossOf(world).kind;
      }, 'look'),
    ),
    group(
      'Player model',
      // Models are made once, so the page has to start again. The run is kept.
      row(...([['new', 'New'], ['old', 'Old']] as [Body, string][]).map(([which, text]) => {
        const b = button(text, () => {
          if (which === body()) return;
          if (wear(which)) location.reload();
          else b.textContent = 'This browser keeps nothing';
        });
        b.id = `body-${which}`;
        b.setAttribute('aria-pressed', String(which === body()));
        return b;
      })),
    ),
    group(
      'Trooper model',
      row(...([['new', 'New'], ['old', 'Old']] as [Body, string][]).map(([which, text]) => {
        const b = button(text, () => {
          if (which === body('trooper')) return;
          if (wear(which, 'trooper')) location.reload();
          else b.textContent = 'This browser keeps nothing';
        });
        b.id = `troopers-${which}`;
        b.setAttribute('aria-pressed', String(which === body('trooper')));
        return b;
      })),
    ),
    group(
      'Weapons',
      choice('melee', Object.entries(MELEE_NAMES) as [MeleeKind, string][], setup.melee, (v) => (setup.melee = v), 'kit'),
      note(ABOUT[setup.melee]),
      choice('gun', Object.entries(GUN_NAMES) as [GunKind, string][], setup.gun, (v) => (setup.gun = v), 'kit'),
      note(ABOUT[setup.gun]),
      choice('grenades', [[0, 'No grenades'], [GRENADE.count, `${GRENADE.count} grenades`]], setup.grenades, (v) => (setup.grenades = v), 'kit'),
      ...(setup.grenades ? [note(ABOUT.grenade)] : []),
    ),
    group(
      'Upgrades',
      note('Press for one level more. After the last level it goes back to none.'),
      row(...upgrades),
      ...chosen.map((id) => note(`${UPGRADES[id].name}: ${UPGRADES[id].about}${UPGRADES[id].max > 1 ? `, ${setup.upgrades[id]} ${setup.upgrades[id] === 1 ? 'time' : 'times'}` : ''}.`)),
    ),
    group(`Enemies, ${MOST} at most`, ...WORLDS[look.world].kinds.flatMap((k) => [counter(k), note(ABOUT_FOE[k])])),
    group(
      'Boss',
      choice<BossKind | null>('boss', [[null, 'No boss'], [bossOf(look.world).kind, bossOf(look.world).name]], setup.boss, (v) => {
        setup.boss = v;
        if (!v && !total) setup.enemies = usual(look.world);
      }, 'fight'),
      ...(setup.boss ? [note(ABOUT_FOE[setup.boss])] : []),
    ),
    group('How tough', choice('level', [1, 2, 3, 4].map((n): [number, string] => [n, `World ${n}`]), setup.level, (v) => (setup.level = v), 'fight'), note('Enemies get tougher in every world. Compare with and without upgrades.')),
    group('Room', choice('room', (Object.keys(ROOMS) as TestRoom[]).map((r): [TestRoom, string] => [r, ROOM_NAMES[r]]), setup.room, (v) => (setup.room = v), 'fight'), note(ROOMS[setup.room])),
    group('Floor', choice('floor', numbered(floors.map(({ name, small }) => ({ name: small ? `${name} (patches)` : name }))), look.floor, (v) => (look.floor = v), 'look')),
    group('Walls', choice('wall', numbered(walls), look.wall, (v) => (look.wall = v), 'look')),
    group('Lights', choice('light', numbered(lights), look.light, (v) => (look.light = v), 'look')),
    note('The fight uses these too. Anything left on All is picked at random.'),
  );
  el.scrollTop = top;
}

/** Who was pressed, with everything needed to put them on a stage. */
export function starOf(star: NonNullable<Pin['star']>, setup: Setup, state: FightState, view: View): Star {
  if (star === 'player') return { what: 'player', melee: setup.melee, gun: setup.gun };
  if ('thing' in star) return { what: 'thing', thing: star.thing, style: star.style ?? 0 };
  const { kind, nature } = state.enemies.find((e) => e.id === star.enemy)!;
  return { what: 'enemy', kind, nature, shape: view.units.get(star.enemy)!.shape };
}

/** Looking round the showroom: drag to turn, pinch or scroll to come closer, press something to go up to it. */
export class Tour {
  private pins: Pin[] = [];
  private readonly fingers = new Map<number, { x: number; y: number }>();
  private moved = 0;
  /** True until the camera is moved away from the view of the whole area. */
  private all = false;
  area: Area = 'all';
  private high = 1;
  open = false;

  constructor(
    private readonly view: View,
    private readonly canvas: HTMLElement,
    private readonly closer: (name: string, star?: Pin['star']) => void,
  ) {
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.open) return;
      if (!this.fingers.size) this.moved = 0;
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      const from = this.fingers.get(e.pointerId);
      if (!this.open || !from || !view.orbit) return;
      const [dx, dy] = [e.clientX - from.x, e.clientY - from.y];
      this.moved += Math.abs(dx) + Math.abs(dy);
      const other = [...this.fingers].find(([id]) => id !== e.pointerId)?.[1];
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (other) this.zoom(Math.hypot(from.x - other.x, from.y - other.y) / Math.max(1, Math.hypot(e.clientX - other.x, e.clientY - other.y)));
      else if (this.moved > 6) this.look({ ...view.orbit, yaw: view.orbit.yaw - dx * 0.008, pitch: clamp(view.orbit.pitch + dy * 0.006, 0.12, 1.45) });
    });
    const up = (e: PointerEvent) => {
      if (!this.fingers.delete(e.pointerId) || !this.open || e.type !== 'pointerup' || this.moved > 6) return;
      const r = canvas.getBoundingClientRect();
      const [x, y] = [e.clientX - r.left, e.clientY - r.top];
      const pins = this.visible();
      const gaps = pins.map((p) => {
        const s = view.toScreen(p.x, p.y, p.up / 2);
        return s.behind ? Infinity : Math.hypot(s.x - x, s.y - y);
      });
      const nearest = gaps.indexOf(Math.min(...gaps));
      if (gaps[nearest]! < 90) this.goTo(pins[nearest]!);
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', (e) => {
      if (!this.open) return;
      e.preventDefault();
      this.zoom(Math.exp(clamp(e.deltaY, -60, 60) * 0.0025));
    }, { passive: false });
  }

  private zoom(by: number): void {
    const { orbit } = this.view;
    if (orbit) this.look({ ...orbit, far: clamp(orbit.far * by, 3, 46) });
  }

  private look(orbit: NonNullable<View['orbit']>): void {
    this.all = false;
    this.view.aimCamera(orbit);
  }

  /** The screen was turned: the whole area has to fit again, unless something else is being looked at. */
  resized(): void {
    if (this.open && this.all) this.see(this.area);
  }

  private goTo({ text, x, y, up, yaw = 0.55, star }: Pin): void {
    this.all = false;
    this.view.aimCamera({ yaw, pitch: 0.42, far: up > 2 ? 6.4 : up > 1.5 ? 5.2 : 4.2, x: x + 0.5, y: up * 0.42, z: y + 0.5 });
    this.closer(text, star);
  }

  /** Those with a name in the picture now. */
  private visible(): Pin[] {
    return this.pins.filter((p) => (this.area === 'all' ? !p.minor : p.area === this.area));
  }

  /** Goes to one part of the hall, or steps back until all of it is in the picture. */
  see(area: Area): void {
    this.area = area;
    this.all = true;
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement!;
    const [from, to] = area === 'all' ? [0, this.high] : area === 'floors' ? [FLOORS_AT, this.high] : SPAN[area];
    const mine = this.visible();
    // As wide as what is there, with room for the names at the ends.
    const [left, right] = area === 'all' ? [0, WIDE] : [Math.min(...mine.map((p) => p.x)) - 0.6, Math.max(...mine.map((p) => p.x)) + 1.6];
    const pitch = area === 'floors' ? 1.2 : area === 'all' ? 0.86 : area === 'props' ? 0.7 : 0.5;
    const tall = area === 'boss' ? 2.7 : area === 'floors' ? 0.2 : area === 'enemies' ? 2.1 : 1.6;
    const half = Math.tan((14 * Math.PI) / 180);
    const [across, upright] = [half * Math.max(1, w / h), half * Math.max(1, h / w)];
    // The front edge is closest, so that has to fit as well.
    const near = ((to - from) / 2) * Math.cos(pitch);
    const far = Math.max((right - left) / 2 / across + near, (((to - from) / 2) * Math.sin(pitch) + (tall / 2) * Math.cos(pitch) + 0.15) / upright + near * 0.7);
    this.view.pin(mine);
    // Whoever stands closer to the camera than what is being looked at would only be in the way.
    const inWay = area === 'props' || area === 'weapons' ? ['enemies', 'boss'] : area === 'enemies' ? ['boss'] : [];
    this.view.hide(new Set(this.pins.flatMap(({ area: a, star }) => (!inWay.includes(a) ? [] : star === 'player' ? ['me'] : star && 'enemy' in star ? [star.enemy] : []))));
    this.view.aimCamera({ yaw: 0, pitch, far: Math.max(4, far * 1.02), x: (left + right) / 2, y: tall / 2 - 0.1, z: (from + to) / 2 });
    this.closer('');
  }

  start(pins: Pin[], high: number): void {
    this.pins = pins;
    this.high = high;
    this.open = true;
    this.view.pin(this.visible());
  }

  /** Where something is that has this name, for the playtest. */
  find(text: string): Pin | undefined {
    return this.pins.find((p) => p.text === text);
  }

  /** The showroom is cleared away for something else, but can still be looked round in. */
  clear(): void {
    this.all = false;
    this.pins = [];
  }

  stop(): void {
    this.open = false;
    this.fingers.clear();
  }
}
const clamp = (n: number, least: number, most: number) => Math.max(least, Math.min(most, n));
