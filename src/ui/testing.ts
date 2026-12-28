/** The testing area: a showroom of everything in the game, and a panel to set up a fight. Only for testing: remove before release. */
import { GRENADE } from '../engine/balance';
import { MOST } from '../engine/rooms';
import { NATURES, setUp } from '../engine/scenarios';
import type { BossKind, EnemyKind, FightState, FloorTile, GunKind, MeleeKind } from '../engine/types';
import { type Levels, suits, UPGRADE_IDS, UPGRADES } from '../engine/upgrades';
import { ABOUT as ABOUT_FOE, BOSSES, PARTS, WORLDS, type WorldId } from '../engine/worlds';
import { type Body, body, wear } from '../render/body/chosen';
import { looksOf } from '../render/foes';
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
/** Whoever lives here comes first. There is only room for six of them. */
const bossesOf = (world: WorldId) => [...BOSSES].sort((a, b) => +(b.home === world) - +(a.home === world));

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

interface Pin {
  text: string;
  x: number;
  y: number;
  up: number;
  /** Which side to look from, for things that face left. */
  yaw?: number;
  /** Who or what it is, so that it can be made to do things. */
  star?: 'player' | { enemy: string } | { thing: string; style?: number };
}
/** One column of things for each of the six sections of floor and wall. */
const column = (i: number) => i * 2 + 0.5;
const EXHIBITS: [Exhibit['what'], string][][] = [
  [['crate', 'Crate'], ['tall', 'Tall crate'], ['loose', 'Puzzle crate'], ['mirror', 'Mirror'], ['lamp', 'Puzzle lamp'], ['plate', 'Pressure plate']],
  [],
  [],
  [['sword', 'Sword'], ['dagger', 'Dagger'], ['axe', 'Battle axe'], ['handgun', 'Handgun'], ['shotgun', 'Shotgun'], ['grenade', 'Grenade']],
];
/** What a fuel barrel leaves of the first two, standing beside them. */
const BLOWN = [{ what: 'wreck', text: 'Blown up', x: 1.5, up: 0.4 }, { what: 'broken', text: 'Blown in half', x: 3.5, up: 1 }] as const;
const ROWS = [0.6, 2.7, 4.9, 9.8];
const COVER_ROW = 11.7;
const BOSS_ROW = 7.3;
/** One of each look a kind comes in. */
const each = (kind: EnemyKind) => Array<EnemyKind>(kind === 'warden' || kind === 'captain' ? 1 : kind === 'miner' ? NATURES.miner.length : Math.max(NATURES[kind].length, looksOf(kind))).fill(kind);

const LOW = new Set<EnemyKind>(['crawler', 'spitter', 'crab', 'burrower', 'beetle', 'cinder', 'scarabs']);
/** Everything there is, in rows. It is a fight in which nobody moves, so that the game itself draws it. */
export function showroom(setup: Setup): { state: FightState; exhibits: Exhibit[]; pins: Pin[] } {
  const { world } = setup.look;
  const crowd = WORLDS[world].kinds.flatMap(each);
  const bosses = bossesOf(world).flatMap(({ kind }) => [kind, ...(PARTS[kind] ? [PARTS[kind].kind] : []), ...(kind === 'root' ? ['vine' as const] : [])].flatMap(each)).slice(0, 6);
  const spot = (i: number) => ({ x: (i * 11.4) / (crowd.length + 1) + 0.2, y: ROWS[2]! });
  const everyone = [...crowd.map((kind, i) => ({ kind, ...spot(i + 1) })), ...bosses.map((kind, i) => ({ kind, x: column(i), y: BOSS_ROW }))];
  const state = setUp(
    {
      w: 12,
      h: 13,
      crates: [],
      barrels: (['fire', 'ice', 'water'] as const).map((leaves, i) => ({ id: `barrel:${i}`, leaves, x: column(i), y: ROWS[1]! })),
      pickups: [{ x: column(3), y: ROWS[1]! }],
      starts: [spot(0)],
      enemies: everyone,
      doors: [{ id: 'door', tiles: [4, 5].map((t) => ({ x: 11, y: t })) }],
      quiet: false,
    },
    [{ id: 'me', name: 'You', melee: setup.melee, gun: setup.gun }],
    0,
  );
  // The second suit of armour has woken up, two mummies lie in pieces, and two statues have their eyes lit.
  state.enemies.forEach((e, i, all) => {
    if (e.kind === 'armour' && all.findIndex((o) => o.kind === 'armour') !== i) e.asleep = false;
    const nth = all.slice(0, i).filter((o) => o.kind === e.kind).length;
    const natures = NATURES[e.kind];
    if (e.kind === 'mummy' || e.kind === 'statue') e.nature = natures[nth % natures.length]!;
    if (e.kind === 'mummy' && nth >= natures.length) e.down = 1;
    if (e.kind === 'statue' && nth >= natures.length) e.angry = true;
  });
  state.floor = [{ x: column(4), y: ROWS[1]!, kind: 'fire', left: null }, { x: 10, y: 3, kind: 'ice', left: null }, { x: 11, y: 3, kind: 'water', left: null }];
  // Quicksand is only found here.
  if (world === 'tomb') state.floor.splice(1, 2, ...[2, 3].flatMap((y) => [10, 11].map((x): FloorTile => ({ x, y, kind: 'sand', left: null, mid: { x: 10, y: 3 } }))));
  const { names = {} } = THEMES[setup.look.world];
  const called = (what: string, text: string) => names[what as keyof typeof names] ?? text;
  const exhibits = [...BLOWN.map(({ what, x }): Exhibit => ({ what, x, y: ROWS[0]! })), ...EXHIBITS.flatMap((row, r) => row.map(([what], i): Exhibit => ({ what, x: column(i), y: ROWS[r]! })))];
  // The other kinds of cover this world has, along the front.
  const covers = (['crate', 'tall'] as const).flatMap((what) => Array.from({ length: kindsOf(world, what === 'tall') - 1 }, (_, i) => ({ what, style: i + 1 })));
  exhibits.push(...covers.map((c, i): Exhibit => ({ ...c, x: column(i), y: COVER_ROW })));
  const pins: Pin[] = [
    ...covers.map(({ what, style }, i): Pin => ({ text: coverName({ world, style }, what === 'tall'), x: column(i), y: COVER_ROW, up: what === 'tall' ? 1.6 : 1, star: { thing: what, style } })),
    ...BLOWN.map(({ x, text, up }): Pin => ({ text, x, y: ROWS[0]!, up })),
    ...EXHIBITS.flatMap((row, r) => row.map(([what, text], i): Pin => ({ text: called(what, text), x: column(i), y: ROWS[r]!, up: what === 'tall' ? 1.6 : r ? 1.15 : 1, star: { thing: what } }))),
    ...[...(['fire', 'ice', 'water'] as const).map((leaves) => barrelName(setup.look.world, leaves)), 'Med cell', 'Fire', world === 'tomb' ? 'Quicksand' : 'Ice and water'].map((text, i): Pin => ({ text, x: column(i), y: ROWS[1]!, up: i < 3 ? 1.05 : i === 4 ? 1.15 : 0.5, star: { thing: ['fire', 'ice', 'water', 'medCell', 'flames', 'puddles'][i]! } })),
    { text: 'You', ...spot(0), up: 1.75, star: 'player' },
    ...everyone.map(({ kind, x, y }, i): Pin => {
      const nth = everyone.slice(0, i).filter((e) => e.kind === kind).length;
      return { text: `${nameOf(kind)}${nth ? ` ${nth + 1}` : ''}`, x, y, up: LOW.has(kind) ? 1.05 : y === BOSS_ROW ? 2.2 : 1.75, yaw: -0.6, star: { enemy: state.enemies[i]!.id } };
    }),
  ];
  return { state, exhibits, pins };
}

const button = (text: string, press: () => void, className = '') => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.className = className;
  b.onclick = press;
  return b;
};

/** The panel beside the showroom. `changed` is called after every choice. */
export function fillPanel(el: HTMLElement, setup: Setup, changed: (what: 'look' | 'kit' | 'fight') => void): void {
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
          fillPanel(el, setup, changed);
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
        fillPanel(el, setup, changed);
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
      fillPanel(el, setup, changed);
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
    group(
      'World',
      choice('world', (Object.keys(THEMES) as WorldId[]).map((w): [WorldId, string] => [w, THEMES[w].name]), look.world, (world) => {
        Object.assign(look, { world, floor: 'all', wall: 'all', light: 'all' });
        setup.enemies = usual(world);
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
      choice<BossKind | null>('boss', [[null, 'No boss'], ...bossesOf(look.world).map((b): [BossKind, string] => [b.kind, b.name])], setup.boss, (v) => {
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
  /** True until the camera is moved away from the view of the whole room. */
  private all = false;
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
      const gaps = this.pins.map((p) => {
        const s = view.toScreen(p.x, p.y, p.up / 2);
        return s.behind ? Infinity : Math.hypot(s.x - x, s.y - y);
      });
      const nearest = gaps.indexOf(Math.min(...gaps));
      if (gaps[nearest]! < 90) this.goTo(this.pins[nearest]!);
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
    if (orbit) this.look({ ...orbit, far: clamp(orbit.far * by, 3, 34) });
  }

  private look(orbit: NonNullable<View['orbit']>): void {
    this.all = false;
    this.view.aimCamera(orbit);
  }

  /** The screen was turned: the whole room has to fit again, unless something else is being looked at. */
  resized(): void {
    if (this.open && this.all) this.seeAll();
  }

  private goTo({ text, x, y, up, yaw = 0.55, star }: Pin): void {
    this.all = false;
    this.view.aimCamera({ yaw, pitch: 0.42, far: up > 2 ? 6.4 : up > 1.5 ? 5.2 : 4.2, x: x + 0.5, y: up * 0.42, z: y + 0.5 });
    this.closer(text, star);
  }

  /** Steps back until the whole room is in the picture. */
  seeAll(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement!;
    this.all = true;
    this.view.aimCamera({ yaw: 0, pitch: 0.82, far: Math.max(22.5, 27 * Math.min(1, h / w)), x: 6, y: 0.2, z: 5.7 });
    this.closer('');
  }

  start(pins: Pin[]): void {
    this.pins = pins;
    this.open = true;
    this.view.pin(pins);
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
