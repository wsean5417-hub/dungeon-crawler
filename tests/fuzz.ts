import { applyAction } from '../src/engine/fight';
import { GRID_W } from '../src/engine/balance';
import { inRoom, tileIndex, UNREACHED } from '../src/engine/grid';
import { moveField } from '../src/engine/fight';
import { dice } from '../src/engine/random';
import type { Action, FightState, GameEvent } from '../src/engine/types';

/** Something a player might press, sensible or not. */
export function randomAction(s: FightState, id: string, roll: (n: number) => number): Action {
  const p = s.players.find((q) => q.id === id)!;
  const targets = [...s.enemies, ...s.barrels].map((t) => t.id);
  const target = targets[roll(targets.length || 1)] ?? 'nobody';
  const near = [...s.enemies].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]?.id ?? target;
  const tile = { x: roll(s.w), y: roll(s.h) };
  switch (roll(12)) {
    case 0: case 1: {
      const tiles = [...moveField(s, p).keys()].filter((i) => moveField(s, p)[i] !== UNREACHED && i !== tileIndex(p.x, p.y));
      const i = tiles[roll(tiles.length || 1)] ?? 0;
      return { type: 'move', x: i % GRID_W, y: Math.floor(i / GRID_W) };
    }
    case 2: case 3: return { type: 'attack', weapon: 'sword', target: near };
    case 4: case 5: return { type: 'attack', weapon: 'gun', target: roll(2) ? near : target };
    case 6: return { type: 'shove', target: near };
    case 7: return { type: 'reload' };
    case 8: return { type: 'defend' };
    case 9: return { type: 'aim', ...tile };
    case 10: return { type: 'throw', ...tile };
    default: return { type: 'end' };
  }
}

/** Everything that must be true of any state. Returns what is wrong, or null. */
export function broken(s: FightState): string | null {
  if (JSON.stringify(JSON.parse(JSON.stringify(s))) !== JSON.stringify(s)) return 'not plain JSON';
  const seen = new Set<number>();
  for (const u of [...s.players, ...s.enemies]) {
    if (!inRoom(s, u.x, u.y)) return `${u.id} is outside`;
    if (!Number.isInteger(u.hp) || u.hp < 0 || u.hp > u.maxHp) return `${u.id} has ${u.hp} health`;
    const i = tileIndex(u.x, u.y);
    // Players can stand on something under the ground.
    if ('burrowed' in u && u.burrowed && s.players.some((p) => p.x === u.x && p.y === u.y)) continue;
    // The room is clear once everyone has gone, and then players can pass each other.
    if (seen.has(i) && s.status !== 'exploring') return `two on ${u.x},${u.y}`;
    seen.add(i);
    const crate = s.crates.some((c) => c.x === u.x && c.y === u.y);
    if (crate !== ('inside' in u && u.inside === true)) return `${u.id} (${u.kind}) in a crate`;
    if (s.barrels.some((b) => b.x === u.x && b.y === u.y)) return `${u.id} (${u.kind}) in a barrel`;
  }
  for (const p of s.players) {
    if (p.held && s.enemies.find((e) => e.id === p.held)?.holding !== p.id) return 'held by nobody';
    if (p.marked && !s.enemies.some((e) => e.id === p.marked)) return 'marked by nobody';
  }
  for (const e of s.enemies) {
    if (e.hp <= 0) return `${e.id} is still there`;
    if (e.holding && s.players.find((p) => p.id === e.holding)?.held !== e.id) return 'holding nobody';
    if (e.burrowed && e.kind !== 'burrower') return `${e.kind} under the ground`;
    // A brute can swing at the wall.
    if (e.kind !== 'brute' && e.windup?.some((t) => !inRoom(s, t.x, t.y))) return `${e.kind} aims outside`;
  }
  return null;
}

/** Big hits are always shown a turn before they land. Returns whose was not, or null. */
function unshown(before: FightState, events: GameEvent[]): string | null {
  const struck = new Set<string>();
  for (const e of events) {
    if (e.type !== 'strike' && e.type !== 'smash') continue;
    // A statue walks through crates without a warning, and the Captain tears one apart, but that hurts nobody.
    if (e.type === 'strike' && !e.hits.length && (e.trick === 'yank' || before.enemies.find((o) => o.id === e.id)?.kind === 'statue')) continue;
    // His ship and his anchor can come at once.
    const once = `${e.id} ${e.type === 'strike' && e.trick === 'broadside'}`;
    if (struck.has(once) || !before.enemies.find((o) => o.id === e.id)?.windup) return `${e.id} never showed its hit`;
    struck.add(once);
  }
  return null;
}

/** Plays random actions, checking everything after each one. Returns how it ended. */
export function fuzz(start: FightState, seed: number, rounds: number): FightState {
  const roll = dice(seed);
  let s = start;
  for (let tries = 0; s.status === 'fighting' && s.round < rounds && tries < rounds * 60; tries++) {
    const up = s.players.filter((p) => p.hp > 0 && !p.ended);
    const { id } = up[roll(up.length)]!;
    const action = randomAction(s, id, roll);
    const before = JSON.stringify(s);
    const r = applyAction(s, id, action);
    if (JSON.stringify(s) !== before) throw new Error(`${action.type} changed its input`);
    if (!r.ok) continue;
    const wrong = broken(r.state) ?? unshown(s, r.events);
    if (wrong) throw new Error(`${wrong} after ${JSON.stringify(action)} in round ${s.round}: ${JSON.stringify(r.events).slice(0, 1500)}`);
    s = r.state;
  }
  return s;
}
