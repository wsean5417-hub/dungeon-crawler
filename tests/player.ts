import { ENEMY, GRID_W, WEAPONS } from '../src/engine/balance';
import { finalDamage } from '../src/engine/damage';
import { applyAction, moveField } from '../src/engine/fight';
import { cone, cratesOnly, distance, inCover, sees, touching, UNREACHED } from '../src/engine/grid';
import { createFight } from '../src/engine/scenarios';
import type { Action, EnemyKind, FightState, ScenarioId } from '../src/engine/types';

/**
 * Guards against fights that only one plan can win. Simulated players with different habits, who
 * misjudge things now and then, must all have a fair chance.
 */
export interface Style {
  sword?: false;
  gun?: false;
  defend?: false;
  /** How much they mind taking damage. */
  care?: number;
  /** How keen they are on being ready to fire. */
  ambush?: number;
  /** The enemy they always go for first. */
  focus?: EnemyKind;
  /** Lowest acceptable share of fights won. */
  atLeast: number;
}

export const STYLES: Record<string, Style> = {
  balanced: { atLeast: 0.5 },
  aggressive: { defend: false, care: 0.7, atLeast: 0.5 },
  cautious: { care: 2.6, atLeast: 0.5 },
  'crawlers first': { focus: 'crawler', atLeast: 0.5 },
  'trooper first': { focus: 'trooper', atLeast: 0.5 },
  'brute first': { focus: 'brute', atLeast: 0.5 },
  ambusher: { ambush: 2, atLeast: 0.5 },
  // Ignoring half your kit should be hard, but possible.
  'handgun only': { sword: false, atLeast: 0.03 },
  'sword only': { gun: false, atLeast: 0.15 },
};
export const GAMES = 30;
/** Size of the misjudgements. 3 is roughly the cost of one bite. */
export const MISTAKES = 3;
/** A player who misjudges a lot. */
export const CLUMSY = 6;

export function random(seed: number) {
  const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  return () => Math.sqrt(-2 * Math.log(next() + 1e-9)) * Math.cos(2 * Math.PI * next());
}

/** Straight and diagonal. Players can aim at any angle, but these are enough to play well. */
const AIMS = [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]] as const;

export function options(s: FightState, style: Style): Action[] {
  const p = s.players[0]!;
  const list: Action[] = [{ type: 'reload' }];
  if (style.gun !== false) for (const [dx, dy] of AIMS) list.push({ type: 'aim', x: p.x + dx, y: p.y + dy });
  if (style.defend !== false) list.push({ type: 'defend' });
  for (const { id: target } of s.enemies) {
    if (style.sword !== false) list.push({ type: 'attack', weapon: 'sword', target }, { type: 'shove', target });
    if (style.gun !== false) list.push({ type: 'attack', weapon: 'gun', target });
  }
  for (const { id: target } of s.barrels) list.push({ type: 'attack', weapon: 'gun', target }, { type: 'attack', weapon: 'sword', target });
  moveField(s, s.players[0]!).forEach((steps, i) => {
    if (steps !== UNREACHED && steps > 0) list.push({ type: 'move', x: i % GRID_W, y: Math.floor(i / GRID_W) });
  });
  return list;
}

/** What a player can judge by eye, since the game does not say what enemies will do: who is close enough to hurt. */
function threat(s: FightState): number {
  const me = s.players[0]!;
  const crates = cratesOnly(s);
  let damage = 0;
  for (const e of s.enemies) {
    const { move, damage: base, weapon } = ENEMY[e.kind];
    const gap = distance(e, me);
    if (e.kind === 'brute') damage += e.windup?.some((t) => t.x === me.x && t.y === me.y) ? base : 0;
    else if (weapon === 'gun') damage += e.stunned ? 0 : gap <= WEAPONS.gun.range && sees(s, e, me) ? finalDamage(base, inCover(crates, e, me), false) : 0;
    else damage += gap <= move + 2 ? base : 0;
  }
  return me.defending ? damage / 2 : damage;
}

export function appeal(s: FightState, style: Style): number {
  if (s.status === 'exploring') return 1e6;
  if (s.status === 'lost') return -1e6;
  const me = s.players[0]!;
  const damage = threat(s) + me.burning * 2;
  let left = 0;
  let nearest = Infinity;
  for (const e of s.enemies) {
    const weight = e.kind === style.focus ? 1.6 : style.focus ? 0.7 : 1;
    left += (Math.max(1, e.hp - e.burning * 2) + 6) * weight;
    nearest = Math.min(nearest, distance(e, me) / weight);
  }
  const gun = style.gun !== false;
  // Aiming is worth it when something that has to come closer could walk into it.
  const tiles = me.aiming ? cone(s, me, me.aiming) : [];
  const catches = s.enemies.some((e) => e.kind !== 'trooper' && !touching(e, me) && distance(e, me) <= ENEMY[e.kind].move + 6 && tiles.some((t) => distance(t, e) <= 1));
  const ready = catches ? 6 * (style.ambush ?? 1) : 0;
  return me.hp * 0.8 - left * 1.2 - damage * (style.care ?? 1.5) - (damage >= me.hp ? 1000 : 0) + (gun ? me.ammo * 0.5 : 0) + ready - nearest * (gun ? 0.05 : 0.4);
}

export function wins(scenario: ScenarioId, style: Style, seed: number, mistakes: number): boolean {
  const gauss = random(seed * 7919 + 13);
  let s = createFight(scenario, [{ id: 'p', name: '' }], seed);
  while (s.status === 'fighting' && s.round < 30) {
    // Every different position reachable this turn.
    const seen = new Map<string, FightState>();
    const add = (state: FightState) => {
      const p = state.players[0]!;
      const key = [p.x, p.y, p.ammo, p.defending, p.aiming?.x, p.aiming?.y, p.ap, p.hp, p.burning, s.barrels.length, ...state.enemies.map((e) => [e.id, e.hp, e.x, e.y, e.stunned, e.burning])].join();
      if (!seen.has(key)) seen.set(key, state);
    };
    add(s);
    // The map grows as it is walked, so chains of bonus actions are followed to the end.
    for (const from of seen.values()) {
      if (from.status !== 'fighting' || from.players[0]!.ap < 1) continue;
      for (const action of options(from, style)) {
        const r = applyAction(from, 'p', action);
        if (r.ok) add(r.state);
      }
    }
    let best = -Infinity;
    for (const state of seen.values()) {
      const value = appeal(state, style) + gauss() * mistakes;
      if (value > best) [best, s] = [value, state];
    }
    const r = applyAction(s, 'p', { type: 'end' });
    if (r.ok) s = r.state;
  }
  return s.status === 'exploring';
}
