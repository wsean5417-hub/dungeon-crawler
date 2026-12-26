import { ACID, BARREL, BURN, ENEMY, FIRE_ROUNDS } from './balance';
import { hurt } from './damage';
import { cratesOnly, inRoom, tileIndex, touching } from './grid';
import type { Barrel, Enemy, FightState, FloorKind, FloorTile, GameEvent, Player, Unit, Vec } from './types';

type Fighter = Player | Enemy;
const same = (a: Vec, b: Vec) => a.x === b.x && a.y === b.y;
/** A hazard suit keeps whatever is on the floor from hurting whoever wears them. */
const suited = (unit: Fighter) => unit.kind === 'player' && unit.stats.hazard;
const fireproof = (unit: Fighter) => suited(unit) || (unit.kind !== 'player' && ENEMY[unit.kind].fireproof === true);
const inBlast = (barrel: Vec, tile: Vec) => same(barrel, tile) || touching(barrel, tile);

/** A barrel and every other one it would set off, in the order they go. */
function chain(state: FightState, first: Barrel): Barrel[] {
  const going = [first];
  // The list grows as it is walked, so chains are followed to the end.
  for (const b of going) for (const other of state.barrels) if (!going.includes(other) && touching(b, other)) going.push(other);
  return going;
}

/** Whether something on this tile would be hurt if the barrel went off. */
export function caught(state: FightState, barrel: Barrel, tile: Vec): boolean {
  return chain(state, barrel).some((b) => inBlast(b, tile));
}

/** Covers a tile and the four beside it. */
export function spill(state: FightState, { x, y }: Vec, kind: FloorKind): void {
  const walls = cratesOnly(state);
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const t = { x: x + dx, y: y + dy };
    if (!inRoom(state, t.x, t.y) || walls[tileIndex(t.x, t.y)]) continue;
    const old = state.floor.find((f) => same(f, t));
    // Nothing burns once the room is clear, because there are no turns for it to burn in.
    if (kind === 'fire' && (state.status === 'exploring' || old?.kind === 'water')) continue;
    state.floor = [...state.floor.filter((f) => f !== old), { ...t, kind, left: kind === 'fire' ? FIRE_ROUNDS : null }];
  }
}

/** Sets off a barrel and any others in reach. Everyone standing nearby is hurt, whichever side they are on. */
export function explode(state: FightState, first: Barrel, events: GameEvent[]): void {
  const calm = state.status === 'exploring';
  for (const barrel of chain(state, first)) {
    const { x, y, leaves } = barrel;
    state.barrels = state.barrels.filter((b) => b !== barrel);
    const near = [...state.players, ...state.enemies].filter((u) => u.hp > 0 && inBlast(barrel, u));
    const hits = near.map((u) => {
      const before = u.hp;
      // The Foreman never did read the label.
      const hit = hurt(u, BARREL.damage * (u.kind === 'foreman' ? 2 : 1), false, 'blast');
      // Once the room is clear it can hurt, but never put anyone down.
      if (calm && hit.hp < 1) {
        u.hp = hit.hp = 1;
        hit.damage = before - 1;
      }
      return hit;
    });
    spill(state, barrel, leaves);
    events.push({ type: 'blast', x, y, hits, floor: state.floor });
    for (const u of near) touchFloor(state, u, [u], events);
  }
}

/** False for anyone the floor cannot reach. */
const grounded = (unit: Fighter) => unit.kind === 'player' || !(ENEMY[unit.kind].flies || (unit as Enemy).burrowed);

/** Fire sets a unit alight and water puts it out, for each tile it steps on in turn. */
export function touchFloor(state: FightState, unit: Fighter, path: Vec[], events: GameEvent[]): void {
  if (unit.hp <= 0 || !grounded(unit)) return;
  let changed = false;
  let acid = false;
  for (const t of path) {
    const kind = state.floor.find((f) => same(f, t))?.kind;
    acid ||= kind === 'acid';
    if (kind === 'fire' && !fireproof(unit)) unit.burning = BURN.turns;
    else if (kind === 'water' && unit.burning) unit.burning = 0;
    else continue;
    changed = true;
  }
  if (changed) events.push({ type: 'burning', target: unit.id, on: unit.burning > 0 });
  // One dose, however many tiles of it were crossed.
  if (acid && !suited(unit)) events.push({ type: 'burn', hit: hurt(unit as Unit, ACID.damage, false, 'burn') });
}

/** Fire and acid, which enemies walk round if they can. */
export const harmful = (f: FloorTile) => f.kind === 'fire' || f.kind === 'acid';

/** What acid does to anyone still standing in it. */
export function soak(state: FightState, unit: Fighter, events: GameEvent[]): void {
  if (unit.hp > 0 && grounded(unit) && !suited(unit) && state.floor.some((f) => f.kind === 'acid' && same(f, unit))) events.push({ type: 'burn', hit: hurt(unit as Unit, ACID.damage, false, 'burn') });
}

/** What fire does to a unit as its turn starts. */
export function burn(state: FightState, unit: Fighter, events: GameEvent[]): void {
  if (unit.hp > 0 && grounded(unit) && !fireproof(unit) && state.floor.some((f) => f.kind === 'fire' && same(f, unit))) unit.burning = BURN.turns;
  if (unit.hp <= 0 || !unit.burning) return;
  unit.burning--;
  events.push({ type: 'burn', hit: hurt(unit as Unit, BURN.damage, false, 'burn') });
  if (!unit.burning && unit.hp > 0) events.push({ type: 'burning', target: unit.id, on: false });
}

/** Fires, and anything else that does not last, fade by a round, or go at once. */
export function fadeFires(state: FightState, events: GameEvent[], out = false): void {
  if (!state.floor.some((f) => f.left !== null)) return;
  const before = state.floor.length;
  state.floor = state.floor.map((f) => (f.left === null ? f : { ...f, left: out ? 0 : f.left - 1 })).filter((f) => f.left !== 0);
  if (state.floor.length < before) events.push({ type: 'floor', floor: state.floor });
}
