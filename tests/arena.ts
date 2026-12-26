import { expect } from 'vitest';
import { applyAction } from '../src/engine/fight';
import { NATURES, setUp } from '../src/engine/scenarios';
import type { Crate, Enemy, EnemyKind, FightState, GameEvent, Nature, Recruit, WorldId } from '../src/engine/types';

/** Short words for the tests of the newer enemies and the bosses. */
export type Spot = [EnemyKind, number, number, Nature?];
/** An open 12 by 8 room with the player at 4, 4. Enemies have the first nature of their kind unless told otherwise. */
export function room(enemies: Spot[], { crates = [] as Crate[], kit = {} as Partial<Recruit>, at = [4, 4] as [number, number], world = undefined as WorldId | undefined } = {}): FightState {
  const s = setUp(
    { w: 12, h: 8, crates, starts: [{ x: at[0], y: at[1] }], enemies: enemies.map(([kind, x, y]) => ({ kind, x, y })), doors: [{ id: 'door', tiles: [{ x: 11, y: 3 }] }], quiet: false, ...(world && { world }) },
    [{ id: 'p0', name: 'A', ...kit }],
    1,
  );
  s.enemies.forEach((e, i) => (e.nature = enemies[i]![3] ?? (e.kind === 'twin' ? e.nature : NATURES[e.kind][0]!)));
  return s;
}
export function ok(s: FightState, a: unknown) {
  const before = JSON.stringify(s);
  const r = applyAction(s, 'p0', a);
  expect(JSON.stringify(s)).toBe(before);
  if (!r.ok) throw new Error(r.reason);
  return r;
}
export const end = (s: FightState) => ok(s, { type: 'end' });
export const slash = (n = 0) => ({ type: 'attack', weapon: 'sword', target: `enemy:${n}` });
export const fire = (n = 0) => ({ type: 'attack', weapon: 'gun', target: `enemy:${n}` });
export const shove = (n = 0) => ({ type: 'shove', target: `enemy:${n}` });
export const move = (x: number, y: number) => ({ type: 'move', x, y });
export const hp = (s: FightState) => s.players[0]!.hp;
export const foe = (s: FightState, n = 0): Enemy => s.enemies.find((e) => e.id === `enemy:${n}`)!;
/** These two change the state they are given. */
export const put = (s: FightState, n: number, more: Partial<Enemy>) => (Object.assign(foe(s, n), more), s);
export const stand = (s: FightState, x: number, y: number) => (Object.assign(s.players[0]!, { x, y }), s);
export const shown = (s: FightState, n = 0) => foe(s, n).windup?.map((t) => `${t.x},${t.y}`) ?? [];
export const of = <T extends GameEvent['type']>(events: GameEvent[], type: T) => events.filter((e) => e.type === type) as Extract<GameEvent, { type: T }>[];
export const crate = (x: number, y: number): Crate => ({ x, y });
