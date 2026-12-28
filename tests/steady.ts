import { BOSS } from '../src/engine/bosses';
import { directDamage, FOE } from '../src/engine/foes';
import { rings } from '../src/engine/tricks';
import { threatened } from '../src/engine/ai';
import { blastOf, ENEMY, GRENADE, GRID_W } from '../src/engine/balance';
import { finalDamage } from '../src/engine/damage';
import { applyAction, cannotThrow, inBang, moveField } from '../src/engine/fight';
import { cone, cratesOnly, distance, inCover, tileIndex, touching, UNREACHED } from '../src/engine/grid';
import type { Action, Enemy, FightState, GameEvent, Player, Trick } from '../src/engine/types';
import { gunOf } from '../src/engine/upgrades';
import { random } from './player';

/**
 * A simulated player for every kind of enemy, alone or in a team, with any weapons. It knows what players can
 * see: the tiles about to be hit, how far each enemy reaches, and what they do up close. It does not know what
 * they will choose, looks no further than this turn, and misjudges things a little.
 */
export interface Habits {
  mistakes?: number;
  care?: number;
  melee?: false;
  gun?: false;
  defend?: false;
  shove?: false;
  /** Stays on one tile the whole fight. */
  move?: false;
}
const AIMS = [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
const find = (s: FightState, id: string) => s.players.find((p) => p.id === id)!;

function options(s: FightState, p: Player, h: Habits): Action[] {
  const list: Action[] = [{ type: 'reload' }];
  if (h.gun !== false) for (const [dx, dy] of AIMS) list.push({ type: 'aim', x: p.x + dx, y: p.y + dy });
  if (h.defend !== false) list.push({ type: 'defend' });
  for (const { id: target } of s.enemies) {
    if (h.melee !== false) list.push({ type: 'attack', weapon: 'sword', target });
    if (h.shove !== false) list.push({ type: 'shove', target });
    if (h.gun !== false) list.push({ type: 'attack', weapon: 'gun', target });
  }
  for (const { id: target } of s.barrels) list.push({ type: 'attack', weapon: 'gun', target }, { type: 'attack', weapon: 'sword', target });
  if (p.grenades) for (const e of s.enemies) if (cannotThrow(s, p, e) === null) list.push({ type: 'throw', x: e.x, y: e.y });
  if (h.move !== false) moveField(s, p).forEach((steps, i) => {
    if (steps !== UNREACHED && steps > 0) list.push({ type: 'move', x: i % GRID_W, y: Math.floor(i / GRID_W) });
  });
  return list;
}

/** What a wind-up does to someone standing in it. */
const LANDS: Partial<Record<Trick, number>> = { outer: FOE.hammerer.outer, dynamite: FOE.miner.dynamite, eggs: 0, dive: BOSS.queen.dive, barrage: BOSS.commander.barrage, lunge: BOSS.commander.lunge, quake: BOSS.warden.quake, shield: BOSS.warden.thrown, fastball: BOSS.twin.fastball, anchor: BOSS.captain.anchor, broadside: BOSS.captain.guns, salvo: BOSS.captain.guns, beat: BOSS.headliner.beat, sprout: BOSS.root.sprout };
const heavy = (e: Enemy) => (e.kind === 'twin' ? BOSS.twin.fastball : LANDS[e.trick!] ?? ENEMY[e.kind].damage) + (e.might ?? 0);
/** Kinds that only ever hit tiles they have shown first. */
const SHOWS = new Set(['brute', 'cannoneer', 'armour', 'beetle', 'stoker', 'hammerer', 'cinder', 'burrower']);

type Zones = Map<string, Uint8Array>;
function threat(s: FightState, me: Player, zones: Zones): number {
  const crates = cratesOnly(s);
  let damage = 0;
  let strongest = 0;
  const add = (n: number) => {
    damage += n;
    strongest = Math.max(strongest, n);
  };
  for (const e of s.enemies) {
    if (e.windup?.some((t) => t.x === me.x && t.y === me.y)) {
      add(heavy(e));
      continue;
    }
    if (e.stunned || e.asleep || (e.windup && SHOWS.has(e.kind))) continue;
    if (me.held === e.id) {
      add(ENEMY[e.kind].damage);
      continue;
    }
    if (SHOWS.has(e.kind)) {
      // Not dangerous this turn, but being near still costs the next one.
      if (distance(e, me) <= 3) damage += 1;
      continue;
    }
    if (ENEMY[e.kind].boss) {
      // Bosses reach nearly everywhere, but what they do up close is the worst of it.
      if (rings(e, me) <= ENEMY[e.kind].move + 1) add((e.angry ? 5 : 3) + (e.might ?? 0));
      continue;
    }
    const key = [e.id, e.hp, e.x, e.y, e.facing?.x, e.facing?.y, e.armed, me.x, me.y].join();
    let zone = zones.get(key);
    if (!zone) zones.set(key, (zone = threatened(s, e)));
    if (!zone[tileIndex(me.x, me.y)]) continue;
    const gun = ENEMY[e.kind].weapon === 'gun' || (e.kind === 'pirate' && !!e.armed);
    // Being reeled in hurts less than the bite that follows.
    if (e.kind === 'snapper') {
      add(e.clock ? 0 : 3);
      continue;
    }
    add(finalDamage(directDamage(e), gun && inCover(crates, e, me), false) * 0.85);
  }
  for (const g of s.grenades) if (inBang(g, me)) add(GRENADE.damage);
  for (const b of s.barrels) if (b.fuse === 1 && (touching(b, me) || (b.x === me.x && b.y === me.y))) add(blastOf(b));
  const floor = s.floor.find((f) => f.x === me.x && f.y === me.y)?.kind;
  if (floor === 'acid') damage += 2;
  if (floor === 'fire') damage += 4;
  if (me.marked) damage += 1;
  return (me.defending ? damage / 2 : damage) + me.burning * 2;
}

export function appeal(s: FightState, id: string, h: Habits, zones: Zones): number {
  if (s.status === 'exploring') return 1e6;
  if (s.status === 'lost') return -1e6;
  const me = find(s, id);
  if (me.hp <= 0) return -1e5;
  const damage = threat(s, me, zones);
  let left = 0;
  let nearest = Infinity;
  for (const e of s.enemies) {
    const hit = s.grenades.some((g) => inBang(g, e)) ? GRENADE.damage * 0.6 : 0;
    // Standing on an egg is worth about as much as felling what comes out of it.
    if (e.trick === 'eggs' && e.windup!.some((t) => s.players.some((p) => p.hp > 0 && t.x === p.x && t.y === p.y))) left -= 9;
    left += Math.max(1, e.hp - e.burning * 2 - hit) + 6;
    // Being beside or behind a shield is worth having.
    if (e.stunned) left -= 2.5;
    nearest = Math.min(nearest, distance(e, me) + (e.burrowed || e.inside ? 2 : 0));
  }
  const gun = h.gun !== false;
  const tiles = me.aiming ? cone(s, me, me.aiming, gunOf(me).range) : [];
  const catches = s.enemies.some((e) => !e.windup && !e.burrowed && !e.asleep && ENEMY[e.kind].weapon !== 'gun' && ENEMY[e.kind].move > 1 && !touching(e, me) && distance(e, me) <= 9 && tiles.some((t) => distance(t, e) <= 1));
  const friends = s.players.reduce((n, p) => n + (p.id === id ? 0 : p.hp * 0.8), 0);
  return me.hp * 0.8 + friends - left * 1.2 - damage * (h.care ?? 1.5) - (damage >= me.hp ? 1000 : 0) + (gun ? me.ammo * 0.5 : 0) + me.grenades * 2 + (catches ? 5 : 0) - nearest * (gun ? 0.15 : 0.6) * (1 + s.round / 10);
}

/** Every different position this player can reach this turn, with its appeal, and picks the best. */
export function steadyTurn(s: FightState, id: string, h: Habits, gauss: () => number): FightState {
  const seen = new Map<string, FightState>();
  const add = (state: FightState) => {
    const p = find(state, id);
    const key = [p.x, p.y, p.ammo, p.defending, p.aiming?.x, p.aiming?.y, p.ap, p.hp, p.burning, p.held, p.struck, p.grenades, state.grenades.length, state.barrels.length, ...state.enemies.map((e) => [e.id, e.hp, e.x, e.y, e.stunned, e.exposed, e.burning])].join();
    if (!seen.has(key)) seen.set(key, state);
  };
  add(s);
  for (const from of seen.values()) {
    if (from.status !== 'fighting' || find(from, id).hp <= 0) continue;
    if (find(from, id).ap < 1 && !(find(from, id).melee === 'dagger' && !find(from, id).struck)) continue;
    for (const action of options(from, find(from, id), h)) {
      const r = applyAction(from, id, action);
      if (r.ok) add(r.state);
    }
  }
  const zones: Zones = new Map();
  let best = s;
  let top = -Infinity;
  for (const state of seen.values()) {
    const value = appeal(state, id, h, zones) + gauss() * (h.mistakes ?? 3);
    if (value > top) [top, best] = [value, state];
  }
  return best;
}

/** Plays a whole fight. `watch` sees the state after every round. */
export function playSteady(start: FightState, seed: number, h: Habits = {}, most = 50, watch?: (s: FightState, events: GameEvent[]) => void): FightState {
  const gauss = random(seed * 7919 + 13);
  let s = start;
  while (s.status === 'fighting' && s.round < most) {
    let events: GameEvent[] = [];
    for (const { id } of s.players) {
      if (s.status !== 'fighting' || find(s, id).hp <= 0) continue;
      s = steadyTurn(s, id, h, gauss);
      if (s.status !== 'fighting' || find(s, id).hp <= 0) continue;
      const r = applyAction(s, id, { type: 'end' });
      if (r.ok) [s, events] = [r.state, r.events];
    }
    watch?.(s, events);
  }
  return s;
}

export interface Tally {
  won: number;
  /** Share of health left in the fights that were won. */
  health: number;
  rounds: number;
  unfinished: number;
}
/** Plays many fights and adds them up. */
export function tally(start: (seed: number) => FightState, games: number, h: Habits = {}, most = 50, watch?: (s: FightState, events: GameEvent[]) => void): Tally {
  const t = { won: 0, health: 0, rounds: 0, unfinished: 0 };
  for (let seed = 1; seed <= games; seed++) {
    const s = playSteady(start(seed), seed, h, most, watch);
    t.rounds += s.round / games;
    if (s.status === 'fighting') t.unfinished += 1 / games;
    if (s.status !== 'exploring') continue;
    t.won += 1 / games;
    t.health += s.players.reduce((n, p) => n + p.hp, 0) / s.players.reduce((n, p) => n + p.maxHp, 0);
  }
  t.health /= Math.max(1, Math.round(t.won * games));
  return t;
}
