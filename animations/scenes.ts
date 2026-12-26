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
const LOOKS: Record<WorldId, [number, number, number]> = { station: [0, 0, 0], pirate: [0, 0, 0], mine: [0, 0, 0], castle: [0, 0, 0], jungle: [0, 0, 0], volcano: [0, 0, 0], neon: [0, 0, 0] };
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

const make = (setting: Setting, to: Vec, events: GameEvent[], more: Partial<Scene> = {}): Scene => ({ ...room(setting), from: setting.me ?? { x: 3, y: 4 }, to, events, ...more });

/** You, and somebody right next to you. */
const close = (kind: EnemyKind, nature: Nature, setting: Partial<Setting>, events: (target: string) => GameEvent[]): Scene =>
  make({ me: { x: 4, y: 4 }, foes: [{ kind, nature, x: 5, y: 4 }], ...setting }, { x: 5, y: 4 }, events(E()));
/** You, and somebody to shoot at. */
const apart = (gun: GunKind, events: (target: string) => GameEvent[]): Scene =>
  make({ me: { x: 4, y: 4 }, gun, foes: [{ kind: 'trooper', nature: 'hunter', x: 7, y: 4 }] }, { x: 7, y: 4 }, events(E()));

/** One shot from close by, and what it does. */
const struck = (kind: EnemyKind, nature: Nature, who: 'you' | 'them' = 'them', left = 4, world: WorldId = 'station'): Scene =>
  make({ world, me: { x: 4, y: 4 }, foes: [{ kind, nature, x: 6, y: 4 }] }, { x: 6, y: 4 }, [{ type: 'attack', id: who === 'you' ? E() : 'me', style: 'gun', hit: hit(who === 'you' ? 'me' : E(), 5, left) }]);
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
  ready: () => make({ me: { x: 3, y: 4 }, foes: [{ kind: 'crawler', nature: 'charger', x: 8, y: 4 }] }, { x: 6, y: 4 }, [{ type: 'move', id: E(), path: [{ x: 7, y: 4 }, { x: 6, y: 4 }] }, { type: 'snap', id: 'me', hit: hit(E(), 4, 4) }]),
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
};
