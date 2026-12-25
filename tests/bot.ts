import { applyAction, cloneState, moveField } from '../src/engine/fight';
import { forecast } from './forecast';
import { GRID_W } from '../src/engine/balance';
import { UNREACHED } from '../src/engine/grid';
import type { Action, FightState } from '../src/engine/types';

function options(s: FightState, id: string): Action[] {
  const p = s.players.find((q) => q.id === id)!;
  const list: Action[] = [{ type: 'reload' }, { type: 'defend' }];
  for (const e of s.enemies) list.push({ type: 'attack', weapon: 'sword', target: e.id }, { type: 'attack', weapon: 'gun', target: e.id }, { type: 'shove', target: e.id });
  for (const b of s.barrels) list.push({ type: 'attack', weapon: 'gun', target: b.id });
  moveField(s, p).forEach((d, i) => {
    if (d !== UNREACHED && d > 0) list.push({ type: 'move', x: i % GRID_W, y: Math.floor(i / GRID_W) });
  });
  return list;
}

function score(s: FightState, id: string): number {
  if (s.status === 'exploring') return 1e6;
  const me = s.players.find((q) => q.id === id)!;
  const taken = forecast(s).get(id) ?? 0;
  const left = s.enemies.reduce((n, e) => n + Math.max(1, e.hp - e.burning * 2) + 6, 0);
  const near = Math.min(...s.enemies.map((e) => Math.abs(e.x - me.x) + Math.abs(e.y - me.y)));
  return -left * 1.2 - taken * 1.5 - (taken >= me.hp ? 1000 : 0) + me.ammo * 0.5 - near * 0.05 - me.burning * 3 + (me.hp <= 0 ? -1e6 : 0);
}

/** Looks one turn ahead: tries every pair of actions and keeps the best. A careful but not perfect player. */
export function botPlan(state: FightState, id: string, allow: (a: Action) => boolean = () => true): { state: FightState; actions: Action[] } {
  let best = state;
  let actions: Action[] = [];
  let bestScore = score(state, id);
  for (const a of options(state, id).filter(allow)) {
    const first = applyAction(state, id, a);
    if (!first.ok) continue;
    const consider = (s: FightState, plan: Action[]) => {
      const v = score(s, id);
      if (v > bestScore) [best, bestScore, actions] = [s, v, plan];
    };
    consider(first.state, [a]);
    if (first.state.status === 'exploring') continue;
    for (const b of options(first.state, id).filter(allow)) {
      const second = applyAction(first.state, id, b);
      if (second.ok) consider(second.state, [a, b]);
    }
  }
  return { state: best, actions };
}

export const botTurn = (state: FightState, id: string) => botPlan(state, id).state;

/** Walks up and swings, never defends or uses cover. Stands in for a careless player. */
export function carelessTurn(state: FightState, id: string): FightState {
  let s = state;
  for (let i = 0; i < 2 && s.status === 'fighting'; i++) {
    const me = s.players.find((p) => p.id === id)!;
    const gap = (e: { x: number; y: number }) => Math.abs(e.x - me.x) + Math.abs(e.y - me.y);
    const near = [...s.enemies].sort((a, b) => gap(a) - gap(b))[0]!;
    const steps = options(s, id)
      .filter((o) => o.type === 'move')
      .sort((a, b) => Math.abs(a.x - near.x) + Math.abs(a.y - near.y) - Math.abs(b.x - near.x) - Math.abs(b.y - near.y));
    for (const a of [{ type: 'attack', weapon: 'sword', target: near.id }, steps[0]]) {
      const r = applyAction(s, id, a);
      if (r.ok) {
        s = r.state;
        break;
      }
    }
  }
  return s;
}

export function play(start: FightState, turn: (s: FightState, id: string) => FightState, maxRounds = 40): FightState {
  let s = cloneState(start);
  while (s.status === 'fighting' && s.round <= maxRounds) {
    for (const { id } of s.players) {
      if (s.status !== 'fighting') break;
      if (s.players.find((p) => p.id === id)!.hp <= 0) continue;
      s = turn(s, id);
      if (s.status !== 'fighting') break;
      const r = applyAction(s, id, { type: 'end' });
      if (!r.ok) throw new Error(r.reason);
      s = r.state;
    }
  }
  return s;
}
