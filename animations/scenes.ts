/** A small fight for each attack, in which only that happens. */
import { setUp } from '../src/engine/scenarios';
import type { Crate, Enemy, EnemyKind, FightState, GameEvent, GunKind, Hit, MeleeKind, Nature, Vec, WorldId } from '../src/engine/types';
import type { Look } from '../src/render/theme';

export interface Scene {
  look: Look;
  state: FightState;
  events: GameEvent[];
  /** Which two places a close-up should have in it. */
  from: Vec;
  to: Vec;
  /** A weapon that is not in the game yet, for the player to hold. */
  weapon?: string;
  /** Something breaks or burns, so the room is put back as it was every time. */
  fresh?: boolean;
}
type Foe = Vec & { kind: EnemyKind; nature?: Nature } & Partial<Enemy>;
interface Setting {
  world?: WorldId;
  me?: Vec;
  melee?: MeleeKind;
  gun?: GunKind;
  foes: Foe[];
  crates?: Crate[];
}
const LOOKS: Record<WorldId, [number, number, number]> = { station: [0, 0, 0], pirate: [0, 0, 0], mine: [0, 0, 0], castle: [0, 0, 0], jungle: [0, 0, 0], volcano: [0, 0, 0], neon: [0, 0, 0], tomb: [0, 0, 0] };
const CRATES: Crate[] = [{ x: 1, y: 1 }, { x: 8, y: 6 }, { x: 8, y: 1, tall: true }, { x: 2, y: 6 }];

function room({ world = 'station', me = { x: 3, y: 4 }, melee = 'sword', gun = 'handgun', foes, crates = [] }: Setting): Pick<Scene, 'look' | 'state'> {
  const state = setUp({
    w: 10, h: 8, crates: [...CRATES.filter((c) => !foes.some((f) => f.x === c.x && f.y === c.y)), ...crates], starts: [me], enemies: foes.map(({ kind, x, y }) => ({ kind, x, y })),
    doors: [{ id: 'door', tiles: [3, 4].map((y) => ({ x: 9, y })) }], quiet: false,
  }, [{ id: 'me', name: 'You', melee, gun, grenades: 2 }], 0);
  state.enemies.forEach((e, i) => Object.assign(e, foes[i]));
  const [floor, wall, light] = LOOKS[world];
  return { state, look: { world, floor, wall, light } };
}
const hit = (target: string, damage: number, hp: number, more: Partial<Hit> = {}): Hit => ({ target, damage, hp, cover: false, defended: false, ...more });
const E = (n = 0) => `enemy:${n}`;

export const make = (setting: Setting, to: Vec, events: GameEvent[], more: Partial<Scene> = {}): Scene => ({ ...room(setting), from: setting.me ?? { x: 3, y: 4 }, to, events, ...more });

/** You, and somebody right next to you. */
const close = (kind: EnemyKind, nature: Nature, setting: Partial<Setting>, events: (target: string) => GameEvent[]): Scene =>
  make({ me: { x: 4, y: 4 }, foes: [{ kind, nature, x: 5, y: 4 }], ...setting }, { x: 5, y: 4 }, events(E()));
/** You, and somebody to shoot at. */
const apart = (gun: GunKind, events: (target: string) => GameEvent[]): Scene =>
  make({ me: { x: 4, y: 4 }, gun, foes: [{ kind: 'trooper', nature: 'hunter', x: 7, y: 4 }] }, { x: 7, y: 4 }, events(E()));

/** One shot from close by, and what it does. */
const struck = (kind: EnemyKind, nature: Nature | undefined, who: 'you' | 'them' = 'them', left = 4, world: WorldId = 'station'): Scene =>
  make({ world, me: { x: 4, y: 4 }, foes: [{ kind, ...(nature && { nature }), x: 6, y: 4 }] }, { x: 6, y: 4 }, [{ type: 'attack', id: who === 'you' ? E() : 'me', style: 'gun', hit: hit(who === 'you' ? 'me' : E(), 5, left) }]);
type Strike = Extract<GameEvent, { type: 'strike' }>;
type Trick = Strike['trick'];
/** The tiles round one, itself last. */
const round = (x: number, y: number, far = 1): Vec[] => [-far, 0, far].flatMap((dy) => [-far, 0, far].map((dx) => ({ x: x + dx, y: y + dy }))).filter((t) => t.x !== x || t.y !== y);
/** Every other tile, but for his own. */
const CHEQUERS: Vec[] = Array.from({ length: 80 }, (_, i) => ({ x: i % 10, y: Math.floor(i / 10) })).filter((t) => (t.x + t.y) % 2 === 0);
const line = (from: number, to: number, y = 4): Vec[] => Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => ({ x: from + i * Math.sign(to - from || 1), y }));
/** What it does with those tiles, after it has said so if `ready`. */
const trick = (what: Trick, tiles: Vec[], { ready = true, to, hits = [hit('me', 5, 6)], more = [], broken }: { ready?: boolean; to?: Vec; broken?: { crates: Crate[]; wrecks: Vec[] }; hits?: Hit[]; more?: GameEvent[] } = {}): GameEvent[] => [
  ...(ready ? [{ type: 'windup', id: E(), tiles, trick: what } as GameEvent, { type: 'aim', id: 'me', dir: { x: 1, y: 0 } } as GameEvent] : []),
  { type: 'strike', id: E(), trick: what, tiles, hits, to: to ?? { x: 6, y: 4 }, floor: [], ...(broken && { broken }) }, ...more,
];
/** You at 4, and one of them at `x`. */
const versus = (world: WorldId, kind: EnemyKind, nature: Nature | undefined, x: number, events: GameEvent[], more: Partial<Scene> = {}): Scene =>
  make({ world, me: { x: 4, y: 4 }, foes: [{ kind, ...(nature && { nature }), x, y: 4 }] }, { x, y: 4 }, events, more);
const attack = (style: 'sword' | 'gun' | 'bite' | 'throw', damage = 4): GameEvent[] => [{ type: 'attack', id: E(), style, hit: hit('me', damage, 6) }];
const fling = (how: 'throw' | 'pull' | 'knock', to: number, damage = 3): GameEvent[] => [{ type: 'fling', id: E(), target: 'me', how, to: { x: to, y: 4 }, hits: [hit('me', damage, 6)] }];
export const lineUp = (foes: { kind: EnemyKind; nature?: Nature }[]): Scene =>
  make({ me: { x: 0, y: 7 }, foes: foes.map((f, i) => ({ ...f, x: 1 + i * 2, y: 4 })) }, { x: 5, y: 4 }, []);

export const SCENES: Record<string, () => Scene> = {
  'trooper-aimed': () => make({ foes: [{ kind: 'trooper', nature: 'marksman', x: 7, y: 4 }] }, { x: 7, y: 4 }, [{ type: 'attack', id: E(), style: 'gun', hit: hit('me', 4, 10) }], { from: { x: 4, y: 4 } }),
  'trooper-hip': () => make({ me: { x: 3, y: 4 }, foes: [{ kind: 'trooper', nature: 'marksman', x: 6, y: 5 }], crates: [{ x: 4, y: 4 }] }, { x: 6, y: 3 },
    [{ type: 'move', id: E(), path: [{ x: 6, y: 4 }, { x: 6, y: 3 }, { x: 5, y: 3 }] }, { type: 'attack', id: E(), style: 'gun', hit: hit('me', 2, 10), hip: true }]),
  'trooper-hunter': () => make({ me: { x: 4, y: 4 }, foes: [{ kind: 'trooper', nature: 'hunter', x: 7, y: 4 }] }, { x: 7, y: 4 }, [{ type: 'attack', id: E(), style: 'gun', hit: hit('me', 4, 10) }]),
  'trooper-walk': () => make({ foes: [{ kind: 'trooper', nature: 'marksman', x: 8, y: 3 }], crates: [{ x: 5, y: 5 }] }, { x: 7, y: 4 }, [{ type: 'move', id: E(), path: [{ x: 8, y: 4 }, { x: 7, y: 4 }, { x: 6, y: 4 }] }], { from: { x: 5, y: 4 } }),

  sword: () => close('crawler', 'charger', { melee: 'sword' }, (t) => [{ type: 'attack', id: 'me', style: 'sword', hit: hit(t, 5, 4) }]),
  dagger: () => close('trooper', 'hunter', { melee: 'dagger' }, (t) => [{ type: 'attack', id: 'me', style: 'sword', hit: hit(t, 5, 4) }]),
  axe: () => make({ me: { x: 4, y: 4 }, melee: 'axe', foes: [{ kind: 'trooper', nature: 'hunter', x: 5, y: 4 }, { kind: 'crawler', nature: 'charger', x: 5, y: 5 }] }, { x: 5, y: 4 }, [{ type: 'sweep', id: 'me', hits: [hit(E(0), 5, 4), hit(E(1), 5, 4)] }]),
  shove: () => close('trooper', 'hunter', {}, (t) => [{ type: 'shove', id: 'me', target: t, to: { x: 6, y: 4 }, hits: [], solid: false, stunned: false }]),
  grenade: () => make({ foes: [{ kind: 'crawler', nature: 'charger', x: 7, y: 3 }] }, { x: 7, y: 4 }, [{ type: 'throw', id: 'me', x: 7, y: 4 }], { from: { x: 3, y: 4 }, to: { x: 6, y: 4 } }),
  handgun: () => apart('handgun', (t) => [{ type: 'attack', id: 'me', style: 'gun', hit: hit(t, 4, 4) }]),
  shotgun: () => make({ me: { x: 4, y: 4 }, gun: 'shotgun', foes: [{ kind: 'crawler', nature: 'charger', x: 6, y: 4 }] }, { x: 6, y: 4 }, [{ type: 'spray', id: 'me', to: { x: 6, y: 4 }, hits: [hit(E(), 5, 3)] }]),
  ready: () => make({ me: { x: 3, y: 4 }, foes: [{ kind: 'crawler', nature: 'charger', x: 8, y: 4 }] }, { x: 6, y: 4 }, [{ type: 'aim', id: 'me', dir: { x: 1, y: -0.6 } }, { type: 'move', id: E(), path: [{ x: 7, y: 4 }, { x: 6, y: 4 }] }, { type: 'snap', id: 'me', hit: hit(E(), 4, 4) }]),
  energysword: () => ({ ...close('trooper', 'hunter', {}, (t) => [{ type: 'attack', id: 'me', style: 'sword', hit: hit(t, 5, 4) }]), weapon: 'energysword' }),
  machinegun: () => ({ ...apart('shotgun', (t) => [{ type: 'attack', id: 'me', style: 'gun', hit: hit(t, 4, 4) }]), weapon: 'machinegun' }),
  laserrifle: () => ({ ...apart('shotgun', (t) => [{ type: 'attack', id: 'me', style: 'gun', hit: hit(t, 4, 4) }]), weapon: 'laserrifle' }),
  acidgun: () => ({ ...apart('shotgun', (t) => [{ type: 'attack', id: 'me', style: 'gun', hit: hit(t, 4, 4) }]), weapon: 'acidgun' }),

  'hurt-you': () => struck('trooper', 'hunter', 'you'),
  blocked: () => make({ me: { x: 4, y: 4 }, foes: [{ kind: 'trooper', nature: 'hunter', x: 6, y: 4 }] }, { x: 6, y: 4 }, [{ type: 'attack', id: E(), style: 'gun', hit: hit('me', 2, 8, { defended: true }) }]),
  'hurt-people': () => struck('trooper', 'hunter'),
  'hurt-broad': () => struck('brute', 'smasher'),
  'hurt-crawling': () => struck('crawler', 'charger'),
  'stunned-people': () => make({ me: { x: 4, y: 4 }, foes: [{ kind: 'trooper', nature: 'hunter', x: 6, y: 4 }] }, { x: 6, y: 4 }, [{ type: 'stunned', id: E() }]),
  'stunned-crawling': () => make({ me: { x: 4, y: 4 }, foes: [{ kind: 'crawler', nature: 'charger', x: 6, y: 4 }] }, { x: 6, y: 4 }, [{ type: 'stunned', id: E() }]),
  'die-you': () => struck('trooper', 'hunter', 'you', 0),
  'die-people': () => struck('trooper', 'hunter', 'them', 0),
  'die-broad': () => struck('brute', 'smasher', 'them', 0),
  'die-armour': () => struck('knight', 'lancer', 'them', 0, 'castle'),
  'die-crawling': () => struck('crawler', 'charger', 'them', 0),
  'die-flying': () => struck('drone', 'spotter', 'them', 0, 'neon'),
  'die-ghost': () => struck('ghost', 'haunter', 'them', 0, 'castle'),
  'die-plant': () => struck('snapper', 'grabber', 'them', 0, 'jungle'),

  crawler: () => versus('station', 'crawler', 'charger', 5, attack('bite')),
  'brute-smash': () => versus('station', 'brute', 'smasher', 5, [{ type: 'windup', id: E(), tiles: [{ x: 4, y: 4 }] }, { type: 'aim', id: 'me', dir: { x: 1, y: 0 } }, { type: 'smash', id: E(), tiles: [{ x: 4, y: 4 }], hits: [hit('me', 7, 3)] }]),
  'brute-charge': () => make({ me: { x: 3, y: 4 }, foes: [{ kind: 'brute', nature: 'smasher', x: 8, y: 4 }] }, { x: 8, y: 4 }, [{ type: 'charge', id: E(), path: line(7, 4), hits: [hit('me', 6, 4)], done: true }]),
  spitter: () => versus('station', 'spitter', undefined, 7, attack('throw')),

  crab: () => versus('pirate', 'crab', 'pincher', 5, attack('bite')),
  'boarder-gun': () => versus('pirate', 'pirate', 'boarder', 7, attack('gun')),
  'boarder-knife': () => versus('pirate', 'pirate', 'boarder', 5, attack('sword')),
  'duellist-gun': () => versus('pirate', 'pirate', 'duellist', 7, attack('gun')),
  'duellist-sword': () => versus('pirate', 'pirate', 'duellist', 5, attack('sword')),
  cannoneer: () => versus('pirate', 'cannoneer', 'bombardier', 7, trick('cannonball', [{ x: 4, y: 4 }, ...round(4, 4)])),
  knock: () => versus('mine', 'yeti', undefined, 5, fling('knock', 3)),

  'burrower-burst': () => make({ world: 'mine', me: { x: 4, y: 4 }, foes: [{ kind: 'burrower', x: 7, y: 4, burrowed: true }] }, { x: 7, y: 4 }, trick('burst', [{ x: 5, y: 4 }, ...round(5, 4)], { ready: false, to: { x: 5, y: 4 } }), { to: { x: 6, y: 4 } }),
  'burrower-bite': () => versus('mine', 'burrower', undefined, 5, attack('bite')),
  pickaxe: () => versus('mine', 'miner', 'picker', 7, attack('throw')),
  dynamite: () => versus('mine', 'miner', 'blaster', 7, trick('dynamite', [{ x: 4, y: 4 }, ...round(4, 4)])),
  yeti: () => versus('mine', 'yeti', undefined, 8, trick('leap', [{ x: 5, y: 4 }, ...round(5, 4)], { to: { x: 5, y: 4 } })),

  ghost: () => versus('castle', 'ghost', 'haunter', 5, attack('bite')),
  sentinel: () => versus('castle', 'knight', 'sentinel', 5, attack('sword')),
  lancer: () => versus('castle', 'knight', 'lancer', 6, attack('sword')),
  armour: () => make({ world: 'castle', me: { x: 4, y: 4 }, foes: [{ kind: 'armour', x: 5, y: 4, asleep: false }] }, { x: 5, y: 4 }, trick('cleave', [{ x: 4, y: 4 }, { x: 4, y: 3 }, { x: 4, y: 5 }])),

  beetle: () => make({ world: 'jungle', me: { x: 3, y: 4 }, foes: [{ kind: 'beetle', x: 8, y: 4 }] }, { x: 8, y: 4 }, trick('roll', line(7, 4), { ready: false, to: { x: 4, y: 4 } })),
  wasp: () => versus('jungle', 'wasp', 'darter', 5, attack('bite')),
  'snapper-bite': () => versus('jungle', 'snapper', undefined, 5, attack('bite')),
  'snapper-pull': () => versus('jungle', 'snapper', undefined, 7, fling('pull', 6)),

  cinder: () => versus('volcano', 'cinder', undefined, 5, trick('selfdestruct', [{ x: 5, y: 4 }, ...round(5, 4)], { ready: false, to: { x: 5, y: 4 } })),
  stoker: () => versus('volcano', 'stoker', undefined, 6, trick('flames', [{ x: 5, y: 4 }, { x: 4, y: 4 }, { x: 4, y: 3 }, { x: 4, y: 5 }], { ready: false })),
  hammerer: () => versus('volcano', 'hammerer', undefined, 5, trick('inner', round(5, 4))),

  bat: () => versus('neon', 'thug', 'batter', 5, fling('knock', 3)),
  bottle: () => versus('neon', 'thug', 'bottler', 7, attack('throw')),
  drone: () => versus('neon', 'drone', undefined, 7, attack('gun')),
  bouncer: () => make({ world: 'neon', me: { x: 5, y: 4 }, foes: [{ kind: 'bouncer', nature: 'bruiser', x: 6, y: 4 }] }, { x: 5, y: 4 }, fling('throw', 2), { from: { x: 3, y: 4 }, to: { x: 6, y: 4 } }),

  mummy: () => versus('tomb', 'mummy', 'shambler', 5, attack('bite')),
  'mummy-pull': () => versus('tomb', 'mummy', 'binder', 7, fling('pull', 6, 2)),
  scarabs: () => versus('tomb', 'scarabs', undefined, 5, attack('bite')),
  statue: () => versus('tomb', 'statue', 'marcher', 5, attack('sword', 7)),
  'statue-smash': () => make({ world: 'tomb', me: { x: 3, y: 4 }, foes: [{ kind: 'statue', nature: 'breaker', x: 6, y: 4 }], crates: [{ x: 5, y: 4 }] }, { x: 6, y: 4 }, [{ type: 'strike', id: E(), trick: 'smash', tiles: [{ x: 5, y: 4 }], hits: [], to: { x: 6, y: 4 }, floor: [], broken: { crates: CRATES, wrecks: [{ x: 5, y: 4 }] } }], { fresh: true }),

  'queen-spit': () => versus('station', 'queen', undefined, 7, attack('throw')),
  'queen-dive': () => versus('station', 'queen', undefined, 8, trick('dive', [{ x: 5, y: 4 }, ...round(5, 4)], { to: { x: 5, y: 4 } })),
  'queen-eggs': () => make({ me: { x: 3, y: 4 }, foes: [{ kind: 'queen', x: 7, y: 4 }] }, { x: 7, y: 4 }, trick('eggs', [{ x: 6, y: 5 }, { x: 8, y: 5 }, { x: 6, y: 3 }], { ready: false, hits: [] }), { from: { x: 6, y: 4 } }),
  'queen-die': () => struck('queen', undefined, 'them', 0),

  'commander-gun': () => versus('station', 'commander', undefined, 7, attack('gun')),
  'commander-sword': () => versus('station', 'commander', undefined, 5, attack('sword')),
  'commander-barrage': () => make({ me: { x: 3, y: 4 }, foes: [{ kind: 'commander', x: 7, y: 4 }] }, { x: 7, y: 4 }, trick('barrage', [{ x: 3, y: 4 }, ...round(3, 4), ...round(3, 4, 2).filter((t) => t.x === 3 || t.y === 4)])),
  'commander-lunge': () => make({ me: { x: 3, y: 4 }, foes: [{ kind: 'commander', x: 8, y: 4 }] }, { x: 8, y: 4 }, trick('lunge', line(7, 3), { to: { x: 4, y: 4 } })),
  'commander-order': () => make({ me: { x: 2, y: 4 }, foes: [{ kind: 'commander', x: 5, y: 4 }, { kind: 'trooper', nature: 'hunter', x: 6, y: 3 }] }, { x: 5, y: 4 }, [{ type: 'order', id: E(), order: 'fire' }], { from: { x: 4, y: 4 } }),
  'commander-die': () => struck('commander', undefined, 'them', 0),

  'warden-thrust': () => versus('castle', 'warden', undefined, 5, trick('thrust', [{ x: 4, y: 4 }, { x: 3, y: 4 }])),
  'warden-quake': () => versus('castle', 'warden', undefined, 6, trick('quake', [...round(6, 4), ...round(6, 4, 2)])),
  'warden-lunge': () => make({ world: 'castle', me: { x: 3, y: 4 }, foes: [{ kind: 'warden', x: 8, y: 4 }] }, { x: 8, y: 4 }, trick('lunge', line(7, 3), { to: { x: 4, y: 4 } })),
  'warden-shield': () => make({ world: 'castle', me: { x: 3, y: 4 }, foes: [{ kind: 'warden', x: 7, y: 4, armed: true }] }, { x: 7, y: 4 }, trick('shield', line(6, 2))),

  'twin-leap': () => versus('neon', 'twin', 'heads', 8, trick('leap', [{ x: 5, y: 4 }, { x: 4, y: 4 }, { x: 6, y: 4 }, { x: 5, y: 3 }, { x: 5, y: 5 }], { to: { x: 5, y: 4 } })),
  'twin-throw': () => make({ world: 'neon', me: { x: 3, y: 4 }, foes: [{ kind: 'twin', nature: 'heads', x: 8, y: 4 }, { kind: 'twin', nature: 'tails', x: 8, y: 5 }] }, { x: 8, y: 4 }, [
    { type: 'windup', id: E(), tiles: [{ x: 3, y: 4 }], trick: 'fastball' }, { type: 'aim', id: 'me', dir: { x: 1, y: 0 } },
    { type: 'fling', id: E(), target: E(1), how: 'throw', to: { x: 4, y: 4 }, hits: [] },
    { type: 'strike', id: E(), trick: 'fastball', tiles: [{ x: 3, y: 4 }, ...round(3, 4)], hits: [hit('me', 6, 4)], to: { x: 8, y: 4 }, floor: [] },
  ]),

  'foreman-smash': () => versus('volcano', 'foreman', undefined, 5, trick('smash', round(5, 4))),
  'foreman-keg': () => make({ world: 'volcano', me: { x: 3, y: 4 }, foes: [{ kind: 'foreman', x: 7, y: 4 }] }, { x: 7, y: 4 }, [{ type: 'lob', id: E(), x: 4, y: 4, barrels: [{ id: 'keg', x: 4, y: 4, leaves: 'fire', fuse: 2 }] }]),
  'foreman-knock': () => versus('volcano', 'foreman', undefined, 5, fling('knock', 3)),

  // First he catches you, and then only a crate, which he has to pull apart.
  'captain-anchor': () => make({ world: 'pirate', me: { x: 3, y: 4 }, foes: [{ kind: 'captain', x: 7, y: 4 }], crates: [{ x: 5, y: 2 }] }, { x: 7, y: 4 }, [
    { type: 'windup', id: E(), tiles: line(6, 1), trick: 'anchor' }, { type: 'aim', id: 'me', dir: { x: 1, y: 0 } },
    { type: 'strike', id: E(), trick: 'anchor', tiles: line(6, 3), hits: [hit('me', 5, 6)], to: { x: 7, y: 4 }, floor: [], hook: { target: 'me', to: { x: 6, y: 4 } } },
    { type: 'aim', id: 'me', dir: { x: 1, y: 0 } },
    { type: 'strike', id: E(), trick: 'anchor', tiles: [{ x: 6, y: 3 }], hits: [], to: { x: 7, y: 4 }, floor: [], stuck: { x: 5, y: 2 } },
    { type: 'stance', id: E(), now: 'stuck' }, { type: 'aim', id: 'me', dir: { x: 1, y: 0 } },
    { type: 'strike', id: E(), trick: 'yank', tiles: [{ x: 5, y: 2 }], hits: [], to: { x: 7, y: 4 }, floor: [], broken: { crates: CRATES, wrecks: [{ x: 5, y: 2 }] } },
  ]),
  'captain-guns': () => make({ world: 'pirate', me: { x: 4, y: 4 }, foes: [{ kind: 'captain', x: 7, y: 2 }], crates: [{ x: 3, y: 5 }] }, { x: 7, y: 4 },
    trick('broadside', [...line(9, 0), ...line(9, 4, 5)], { to: { x: 7, y: 2 }, broken: { crates: CRATES, wrecks: [{ x: 3, y: 5 }] } })),
  'headliner-beat': () => versus('neon', 'headliner', undefined, 7, trick('beat', CHEQUERS, { to: { x: 7, y: 4 } })),
  'headliner-slap': () => versus('neon', 'headliner', undefined, 5, fling('knock', 3)),
  'headliner-record': () => versus('neon', 'headliner', undefined, 9, attack('throw')),
  'speaker-hurt': () => struck('speaker', undefined, 'them', 4, 'neon'),
  'speaker-die': () => struck('speaker', undefined, 'them', 0, 'neon'),
  'headliner-die': () => struck('headliner', undefined, 'them', 0, 'neon'),
  'root-sprout': () => versus('jungle', 'root', undefined, 8, trick('sprout', [...round(4, 4), { x: 4, y: 4 }].filter((t) => t.x === 4 || t.y === 4), { to: { x: 4, y: 4 } })),
  'root-lash': () => versus('jungle', 'root', undefined, 5, trick('lash', round(5, 4), { to: { x: 5, y: 4 } })),
  'root-seed': () => versus('jungle', 'root', undefined, 8, attack('throw')),
  'root-open': () => versus('jungle', 'root', undefined, 6, [{ type: 'stance', id: E(), now: 'open' }]),
  'root-shut': () => versus('jungle', 'root', undefined, 6, [{ type: 'stance', id: E(), now: 'shut' }]),
  'root-angry': () => versus('jungle', 'root', undefined, 6, [{ type: 'stance', id: E(), now: 'angry' }]),
  'root-hurt': () => struck('root', undefined, 'them', 8, 'jungle'),
  'root-stunned': () => versus('jungle', 'root', undefined, 6, [{ type: 'stunned', id: E() }]),
  'root-die': () => struck('root', undefined, 'them', 0, 'jungle'),
  'vine-grow': () => {
    const s = versus('jungle', 'root', undefined, 9, []);
    const enemy = { ...versus('jungle', 'vine', undefined, 6, []).state.enemies[0]!, id: 'enemy:7' };
    return { ...s, events: [{ type: 'summon', id: E(), enemies: [enemy] }] };
  },
  'vine-slam': () => versus('jungle', 'vine', undefined, 7, trick('slam', line(6, 3), { to: { x: 6, y: 4 } })),
  'vine-lash': () => versus('jungle', 'vine', undefined, 5, trick('lash', round(5, 4), { to: { x: 5, y: 4 } })),
  'vine-die': () => struck('vine', undefined, 'them', 0, 'jungle'),
  'vine-sink': () => make({ world: 'jungle', me: { x: 3, y: 4 }, foes: [{ kind: 'vine', x: 6, y: 4 }, { kind: 'root', x: 9, y: 4 }] }, { x: 6, y: 4 }, [{ type: 'stance', id: E(), now: 'crumble' }]),
  'captain-axe': () => versus('pirate', 'captain', undefined, 5, attack('sword')),
  'captain-round': () => versus('pirate', 'captain', undefined, 5, trick('cleave', round(5, 4), { to: { x: 5, y: 4 } })),
};
