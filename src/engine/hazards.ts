import { ACID, SAND, blastOn, BURN, ENEMY, FIRE_ROUNDS, GRID_W, WEAK } from './balance';
import { hurt } from './damage';
import { blockedTiles, cratesOnly, distance, inRoom, tileIndex, touching } from './grid';
import { throwOff } from './tricks';
import type { Barrel, Enemy, FightState, FloorKind, FloorTile, GameEvent, Player, Unit, Vec } from './types';

type Fighter = Player | Enemy;
const same = (a: Vec, b: Vec) => a.x === b.x && a.y === b.y;
/** A hazard suit keeps whatever is on the floor from hurting whoever wears them. */
const suited = (unit: Fighter) => unit.kind === 'player' && unit.stats.hazard;
const fireproof = (unit: Fighter) => suited(unit) || (unit.kind !== 'player' && ENEMY[unit.kind].fireproof === true);
const weakTo = (unit: Fighter, what: string) => unit.kind !== 'player' && ENEMY[unit.kind].weak === what;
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

/** Covers a tile and the eight round it. */
export function spill(state: FightState, { x, y }: Vec, kind: FloorKind): void {
  const walls = cratesOnly(state);
  for (let i = 0; i < 9; i++) {
    const t = { x: x - 1 + (i % 3), y: y - 1 + Math.floor(i / 3) };
    if (!inRoom(state, t.x, t.y) || walls[tileIndex(t.x, t.y)]) continue;
    const old = state.floor.find((f) => same(f, t));
    // Nothing burns once the room is clear, because there are no turns for it to burn in.
    if (kind === 'fire' && (state.status === 'exploring' || old?.kind === 'water')) continue;
    state.floor = [...state.floor.filter((f) => f !== old), { ...t, kind, left: kind === 'fire' ? FIRE_ROUNDS : null }];
  }
}

/** Knocks tall crates down to low ones, and low ones to pieces. True if there were any. */
export function smash(state: FightState, struck: (c: Vec) => boolean): boolean {
  const near = state.crates.filter(struck);
  if (!near.length) return false;
  state.wrecks = [...state.wrecks, ...near.filter((c) => !c.tall).map(({ x, y, coffin }) => ({ x, y, ...(coffin && { coffin }) }))];
  state.crates = state.crates.filter((c) => c.tall || !near.includes(c)).map((c) => (near.includes(c) ? { x: c.x, y: c.y, broken: true } : c));
  return true;
}

/** Whoever hid inside a crate that is gone has nothing left to hide in. */
export function flushOut(state: FightState, events: GameEvent[]): void {
  for (const e of state.enemies) {
    if (!e.inside || state.crates.some((c) => same(c, e))) continue;
    delete e.inside;
    events.push({ type: 'stance', id: e.id, now: 'appear' });
  }
}

/** Fuel going off near something under the ground brings it up where it is, and throws off whoever stands on it. */
function digOut(state: FightState, barrel: Vec, events: GameEvent[]): void {
  for (const e of state.enemies) {
    if (!e.burrowed || e.hp <= 0 || !inBlast(barrel, e)) continue;
    delete e.burrowed;
    for (const p of state.players) if (same(p, e)) throwOff({ state, me: e, events }, p);
    events.push({ type: 'stance', id: e.id, now: 'surface' });
    if (!e.windup) continue;
    e.windup = null;
    delete e.trick;
    events.push({ type: 'windup', id: e.id, tiles: [] });
  }
}

/** Fuel going off beside a crate drives out whoever hides inside, even if the crate holds. They come out on the side of the blast. Ice and water do not bother them in there. */
function driveOut(state: FightState, barrel: Vec, events: GameEvent[]): void {
  for (const e of state.enemies) {
    if (!e.inside || e.hp <= 0 || !inBlast(barrel, e)) continue;
    const taken = blockedTiles(state, e);
    let to: Vec | null = null;
    for (let i = 0; i < taken.length; i++) {
      const t = { x: i % GRID_W, y: Math.floor(i / GRID_W) };
      if (taken[i] === 1 || !inRoom(state, t.x, t.y)) continue;
      // Right beside the crate if possible, and then as close to the blast as it gets.
      const far = (v: Vec) => (touching(v, e) ? 0 : 100 * distance(v, e)) + distance(v, barrel);
      if (!to || far(t) < far(to)) to = t;
    }
    if (!to) continue;
    delete e.inside;
    events.push({ type: 'stance', id: e.id, now: 'appear' }, { type: 'move', id: e.id, path: [to] });
    Object.assign(e, to);
  }
}

/** Sets off a barrel and any others in reach. Fuel breaks crates; the rest only burst. Everyone standing nearby is hurt, whichever side they are on, but not those who were hiding or under the ground when it started. */
export function explode(state: FightState, first: Barrel, events: GameEvent[]): void {
  const calm = state.status === 'exploring';
  const safe = new Set<Fighter>(state.enemies.filter((e) => e.inside || e.burrowed));
  for (const barrel of chain(state, first)) {
    const { x, y, leaves } = barrel;
    state.barrels = state.barrels.filter((b) => b !== barrel);
    const near = [...state.players, ...state.enemies].filter((u) => u.hp > 0 && !safe.has(u) && inBlast(barrel, u));
    const hits = near.map((u) => {
      const before = u.hp;
      // The Foreman never did read the label.
      const hit = hurt(u, blastOn(barrel, u.kind) * (u.kind === 'foreman' ? 2 : 1), false, 'blast');
      if (weakTo(u, leaves) && hit.damage) hit.weak = true;
      // Once the room is clear it can hurt, but never put anyone down.
      if (calm && hit.hp < 1) {
        u.hp = hit.hp = 1;
        hit.damage = before - 1;
      }
      return hit;
    });
    const broken = leaves === 'fire' && smash(state, (c) => touching(barrel, c));
    spill(state, barrel, leaves);
    events.push({ type: 'blast', x, y, hits, floor: state.floor, ...(broken && { broken: { crates: state.crates, wrecks: state.wrecks } }) });
    flushOut(state, events);
    if (leaves === 'fire') {
      driveOut(state, barrel, events);
      digOut(state, barrel, events);
    }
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
  let worse = false;
  for (const t of path) {
    const kind = state.floor.find((f) => same(f, t))?.kind;
    acid ||= kind === 'acid';
    worse ||= hated(unit, kind);
    if (kind === 'fire' && !fireproof(unit)) unit.burning = BURN.turns;
    else if (kind === 'water' && unit.burning) unit.burning = 0;
    else continue;
    changed = true;
  }
  if (changed) events.push({ type: 'burning', target: unit.id, on: unit.burning > 0 });
  // One dose, however many tiles of it were crossed.
  if (acid && !suited(unit)) events.push({ type: 'burn', hit: hurt(unit as Unit, ACID.damage, false, 'burn') });
  if (worse && unit.hp > 0) douse(unit, events);
}
/** Water under something from the volcano, or ice under something from the tomb. Fire has its own way of doing damage. */
const hated = (unit: Fighter, floor?: string) => (floor === 'water' || floor === 'ice') && weakTo(unit, floor);
const douse = (unit: Fighter, events: GameEvent[]) => void events.push({ type: 'burn', hit: { ...hurt(unit as Unit, WEAK[ENEMY[(unit as Enemy).kind].weak!].floor, false, 'burn'), weak: true } });

/** Fire and acid, which enemies walk round if they can. */
export const harmful = (f: FloorTile) => f.kind === 'fire' || f.kind === 'acid';
/** The same for one of them. */
export const harms = (f: FloorTile, kind: Enemy['kind']) => (f.kind === 'fire' ? !ENEMY[kind].fireproof : f.kind === 'acid' || f.kind === ENEMY[kind].weak);

/** What acid does to anyone still standing in it, water to those from the volcano, and ice to those from the tomb. */
export function soak(state: FightState, unit: Fighter, events: GameEvent[]): void {
  if (unit.hp > 0 && grounded(unit) && state.floor.some((f) => same(f, unit) && hated(unit, f.kind))) return douse(unit, events);
  if (unit.hp > 0 && grounded(unit) && !suited(unit) && state.floor.some((f) => f.kind === 'acid' && same(f, unit))) events.push({ type: 'burn', hit: hurt(unit as Unit, ACID.damage, false, 'burn') });
}

/** Quicksand drags everyone in it one tile to its middle, and hurts whoever is there. Scarabs run over it, and statues are not bothered. */
export function sinkAll(state: FightState, events: GameEvent[]): void {
  const pools = state.floor.filter((f) => f.kind === 'sand');
  if (!pools.length) return;
  for (const unit of [...state.players, ...state.enemies]) {
    const at = unit.hp > 0 && grounded(unit) && !suited(unit) && unit.kind !== 'scarabs' && unit.kind !== 'statue' && pools.find((f) => same(f, unit));
    if (!at || !at.mid) continue;
    const to = { x: unit.x + Math.sign(at.mid.x - unit.x), y: unit.y + Math.sign(at.mid.y - unit.y) };
    const free = same(to, unit) || (pools.some((f) => same(f, to)) && blockedTiles(state, unit)[tileIndex(to.x, to.y)] !== 1);
    if (free) Object.assign(unit, to);
    const hits = same(unit, at.mid) ? [hurt(unit as Unit, SAND.damage, false, 'burn')] : [];
    if (hits.length || !same(at, unit)) events.push({ type: 'sink', id: unit.id, to: { x: unit.x, y: unit.y }, hits });
  }
}

/** What fire does to a unit as its turn starts. */
export function burn(state: FightState, unit: Fighter, events: GameEvent[]): void {
  if (unit.hp > 0 && grounded(unit) && !fireproof(unit) && state.floor.some((f) => f.kind === 'fire' && same(f, unit))) unit.burning = BURN.turns;
  if (unit.hp <= 0 || !unit.burning) return;
  unit.burning--;
  const weak = weakTo(unit, 'fire');
  events.push({ type: 'burn', hit: { ...hurt(unit as Unit, weak ? WEAK.fire.floor : BURN.damage, false, 'burn'), ...(weak && { weak }) } });
  if (!unit.burning && unit.hp > 0) events.push({ type: 'burning', target: unit.id, on: false });
}

/** Fires, and anything else that does not last, fade by a round, or go at once. */
export function fadeFires(state: FightState, events: GameEvent[], out = false): void {
  if (!state.floor.some((f) => f.left !== null)) return;
  const before = state.floor.length;
  state.floor = state.floor.map((f) => (f.left === null ? f : { ...f, left: out ? 0 : f.left - 1 })).filter((f) => f.left !== 0);
  if (state.floor.length < before) events.push({ type: 'floor', floor: state.floor });
}
