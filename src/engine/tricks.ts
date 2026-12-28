import { snap, watcher } from './ai';
import { ENEMY, FIRE_ROUNDS, GRID_H, GRID_W, KNOCKED, MARKED, SLIP } from './balance';
import { clearFallen, hurt, type Harm } from './damage';
import { blockedTiles, cratesOnly, distance, distanceField, ground, inRoom, pathTo, pinched, strikes, tileIndex, UNREACHED } from './grid';
import { explode, flushOut, harms, smash, touchFloor } from './hazards';
import { dice, mix } from './random';
import type { Enemy, EnemyKind, FightState, FloorKind, GameEvent, Hit, Player, Stance, Trick, Unit, Vec } from './types';
import { isBoss, isHeavy } from './worlds';

/** What the newer enemies and the bosses have in common. */

export const tileAt = (i: number): Vec => ({ x: i % GRID_W, y: Math.floor(i / GRID_W) });
export const same = (a: Vec, b: Vec) => a.x === b.x && a.y === b.y;
export const has = (tiles: Vec[] | null | undefined, t: Vec) => tiles?.some((o) => same(o, t)) ?? false;
export const standing = (state: FightState) => state.players.filter((p) => p.hp > 0);
/** Squares apart, counting diagonals as one. */
export const rings = (a: Vec, b: Vec) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export const allTiles: Vec[] = Array.from({ length: GRID_W * GRID_H }, (_, i) => tileAt(i));
export const DIRS8: Vec[] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]].map(([x, y]) => ({ x: x!, y: y! }));

const flies = (kind: EnemyKind) => ENEMY[kind].flies === true;

/** The nearest of the 8 directions from one tile to another. */
export function towards(from: Vec, to: Vec): Vec {
  const [x, y] = [to.x - from.x, to.y - from.y];
  const [a, b] = [Math.abs(x), Math.abs(y)];
  return { x: a * 2 > b ? Math.sign(x) : 0, y: b * 2 > a ? Math.sign(y) : 0 };
}

/** Whether a tile is in front of something facing `dir`: within 45 degrees, so 3 of the 8 squares around it. */
export function ahead(from: Vec, dir: Vec, tile: Vec): boolean {
  const [x, y] = [tile.x - from.x, tile.y - from.y];
  const along = x * dir.x + y * dir.y;
  return along > 0 && 2 * along * along >= (x * x + y * y) * (dir.x * dir.x + dir.y * dir.y);
}

/** Every tile within `far` squares that something could stand on. */
export function area(state: FightState, middle: Vec, far = 1, near = 0): Vec[] {
  const crates = cratesOnly(state);
  const tiles = allTiles.filter((t) => rings(t, middle) <= far && rings(t, middle) >= near && !crates[tileIndex(t.x, t.y)]);
  // The middle first, because that is where things land.
  return tiles.sort((a, b) => Number(same(b, middle)) - Number(same(a, middle)));
}
/** What an explosion reaches: the 9 tiles round where it lands, crates included, because it breaks those. The middle always comes first. */
export const blast = (state: FightState, middle: Vec) =>
  allTiles.filter((t) => inRoom(state, t.x, t.y) && rings(t, middle) <= 1).sort((a, b) => Number(same(b, middle)) - Number(same(a, middle)));
/** The middle of that and the four tiles beside it. */
export const stick = (state: FightState, middle: Vec) => blast(state, middle).filter((t) => distance(t, middle) <= 1);
/** A tile and the four beside it, middle first. */
export const cross = (state: FightState, middle: Vec) => area(state, middle).filter((t) => distance(t, middle) <= 1);

/** Everything one enemy needs to take its turn. */
export interface Turn {
  state: FightState;
  me: Enemy;
  events: GameEvent[];
}

/** One enemy hurts a player. Later worlds and drones add to it, and the player's upgrades take off again. */
export const wound = (me: Enemy, p: Player, damage: number, cover = false, harm: Harm = 'close'): Hit => hurt(p, damage + (me.might ?? 0) + (p.marked ? MARKED : 0), cover, harm);

/** The same up close. A defending player hits back, and one who knows how to parry is not hurt by the first one at all. */
export function closeHit(me: Enemy, p: Player, damage: number): Hit {
  if (!p.defending) return wound(me, p, damage);
  // Bosses shrug off all but a parry, or defending on the spot would beat them.
  if (!isBoss(me.kind)) me.answered = p.id;
  if (!isHeavy(me.kind)) me.stunned = true;
  if (!p.stats.parry || p.parried) return wound(me, p, damage);
  me.answered = p.id;
  p.parried = me.id;
  me.stunned = true;
  return { target: p.id, damage: 0, hp: p.hp, cover: false, defended: true, parried: true };
}

/** Hurts everyone on those tiles, whichever side they are on, except whoever did it. */
export function hurtAll({ state, me }: Turn, tiles: Vec[], damage: number, harm: Harm = 'close'): Hit[] {
  const there = (u: Unit) => u.hp > 0 && has(tiles, u);
  return [...state.players.filter(there).map((p) => wound(me, p, damage, false, harm)), ...state.enemies.filter((e) => e !== me && !e.inside && there(e)).map((e) => hurt(e, damage + (me.might ?? 0), false))];
}

/** Shows which tiles are about to be hit, for the players' next turn. */
export function ready({ me, events }: Turn, trick: Trick, tiles: Vec[]): void {
  me.windup = tiles;
  me.trick = trick;
  events.push({ type: 'windup', id: me.id, tiles, trick });
}
export function calmDown(me: Enemy): void {
  me.windup = null;
  delete me.trick;
  delete me.line;
  delete me.rows;
}

export function stance({ me, events }: Turn, now: Stance, target: Enemy = me): void {
  events.push({ type: 'stance', id: target.id, now, ...(target.facing && { facing: target.facing }) });
}

export function face(turn: Turn, dir: Vec): void {
  if (turn.me.facing && same(turn.me.facing, dir)) return;
  turn.me.facing = dir;
  stance(turn, 'turn');
}

/** Lays something on the floor. Water washes acid and fire away. Whoever stands there feels it. */
export function spread(state: FightState, tiles: Vec[], kind: FloorKind, left: number | null, events: GameEvent[], quiet = false): void {
  const walls = cratesOnly(state);
  const wet = (t: Vec) => state.floor.some((f) => f.kind === 'water' && same(f, t));
  const dry = tiles.filter((t) => inRoom(state, t.x, t.y) && !walls[tileIndex(t.x, t.y)] && (kind === 'ice' || !wet(t)));
  if (!dry.length) return;
  state.floor = [...state.floor.filter((f) => !has(dry, f)), ...dry.map((t) => ({ x: t.x, y: t.y, kind, left }))];
  if (!quiet) events.push({ type: 'floor', floor: state.floor });
  // Acid takes a moment: it hurts whoever is still in it later, or steps in.
  if (kind === 'fire') for (const u of [...state.players, ...state.enemies]) if (u.hp > 0 && has(dry, u)) touchFloor(state, u, [u], events);
}

/** Blows up any barrel on those tiles. */
export function setOffAll(state: FightState, tiles: Vec[], events: GameEvent[]): void {
  for (let b; (b = state.barrels.find((o) => has(tiles, o))); ) explode(state, b, events);
}

const BLASTS = new Set<Trick>(['cannonball', 'dynamite', 'barrage', 'selfdestruct']);
/** Starts fires here and there where shells came down, but never under anybody. One that lands on a crate breaks it instead. True if any did. */
function ignite(state: FightState, tiles: Vec[], fires: number, events: GameEvent[]): boolean {
  const middle = tiles[0]!;
  const crates = state.crates.filter((c) => rings(c, middle) <= 2 && distance(c, middle) < 4);
  const taken = [...state.barrels, ...[...state.players, ...state.enemies].filter((u) => u.hp > 0)];
  // Crates count twice, because there are so few of them.
  const spots = [...tiles.filter((t) => !has(taken, t)), ...crates, ...crates];
  const roll = dice(mix(state.round * 97 + tileIndex(middle.x, middle.y), 41));
  const lit: Vec[] = [];
  while (lit.length < fires) {
    const left = spots.filter((t) => !has(lit, t));
    if (!left.length) break;
    lit.push(left[roll(left.length)]!);
  }
  const broken = smash(state, (c) => has(lit, c));
  spread(state, lit.filter((t) => !has(crates, t)), 'fire', FIRE_ROUNDS, events, true);
  return broken;
}

/** Lands a wind-up where the enemy stands, or moves it to `to` first. */
export function land(turn: Turn, damage: number, { to, floor, left = 3, fires = 0, bounces, breaks }: { to?: Vec; floor?: FloorKind; left?: number | null; fires?: number; bounces?: Vec[]; breaks?: Vec[] } = {}): Hit[] {
  const { state, me, events } = turn;
  const tiles = me.windup!;
  const trick = me.trick!;
  calmDown(me);
  const hits = hurtAll(turn, tiles, damage, BLASTS.has(trick) ? 'blast' : trick === 'shield' || trick === 'broadside' ? 'shot' : 'close');
  // Dropped at his own feet.
  if (trick === 'dynamite' && has(tiles, me)) hits.push(hurt(me, damage, false));
  if (to) Object.assign(me, { x: to.x, y: to.y });
  const after: GameEvent[] = [];
  if (floor) spread(state, tiles, floor, left, after, true);
  // The guns only break what a shell comes down on. Anything else that explodes breaks every crate it reaches.
  const broken = trick === 'barrage' ? ignite(state, tiles, fires, after) : (breaks || BLASTS.has(trick)) && smash(state, (c) => has(breaks ?? tiles, c));
  events.push({ type: 'strike', id: me.id, trick, tiles, hits, to: { x: me.x, y: me.y }, floor: state.floor, ...(bounces && { bounces }), ...(broken && { broken: { crates: state.crates, wrecks: state.wrecks } }) }, ...after);
  if (broken) flushOut(state, events);
  setOffAll(state, tiles, events);
  clearFallen(state, events);
  return hits;
}
export const hitPlayer = (state: FightState, hits: Hit[]) => hits.some((h) => state.players.some((p) => p.id === h.target));

/** The nearest free tile to `spot` among `tiles`, for landing on. Stays put if there is none. */
export function landing({ state, me }: Turn, spot: Vec, tiles: Vec[]): Vec {
  const taken = blockedTiles(state, me);
  const free = tiles.filter((t) => taken[tileIndex(t.x, t.y)] !== 1).sort((a, b) => distance(a, spot) - distance(b, spot));
  return free[0] ?? me;
}

/**
 * Walks, flies or rolls along a path, one tile at a time, past anyone who is ready to fire. Returns false if
 * a shot ended its turn.
 */
export function go(turn: Turn, path: Vec[]): boolean {
  const { state, me, events } = turn;
  let from = 0;
  const show = (to: number) => {
    const part = path.slice(from, to);
    if (!part.length) return;
    events.push({ type: 'move', id: me.id, path: part });
    touchFloor(state, me, part, events);
    from = to;
  };
  const coffins = me.kind === 'ghost' ? state.crates.filter((c) => c.coffin) : null;
  let hidden = me.inside;
  // Nobody can shoot down what is right above a crate or someone's head, because it could not land there.
  const taken = flies(me.kind) || me.kind === 'scarabs' ? blockedTiles(state, me) : null;
  for (let i = 0; i < path.length && me.hp > 0; i++) {
    if (me.kind === 'knight') me.facing = { x: path[i]!.x - me.x, y: path[i]!.y - me.y };
    me.x = path[i]!.x;
    me.y = path[i]!.y;
    if (coffins) {
      me.inside = coffins.some((c) => same(c, me));
      // Seen from its first step into the open, which is also where it can be shot.
      if (hidden && !me.inside) {
        show(i);
        stance(turn, 'appear');
        hidden = false;
      }
    }
    const shooter = me.inside || me.burrowed || taken?.[tileIndex(me.x, me.y)] === 1 ? undefined : watcher(state, me);
    if (!shooter) continue;
    show(i + 1);
    if (me.hp <= 0) break;
    const before = me.hp;
    snap(state, shooter, me, events);
    // A shield keeps coming, as anything heavy does.
    if (me.hp <= 0 || (!isHeavy(me.kind) && me.hp < before)) {
      clearFallen(state, events);
      return false;
    }
  }
  show(path.length);
  if (me.hp > 0) return true;
  clearFallen(state, events);
  return false;
}

/** Where an enemy that walks could go, and how far each tile is from a target. */
export interface Ways {
  /** Steps to every tile it could end this turn on. */
  reach: Uint8Array;
  blocked: Uint8Array;
  /** Walking distance to the target from every tile. */
  field: Uint8Array;
  open: Uint8Array;
}

/** Works out the ways to a target: round fire and acid if possible, and round its own side if it got nowhere last turn. */
export function ways({ state, me }: Turn, target: Vec, move: number): Ways {
  const open = ground(state);
  const here = tileIndex(me.x, me.y);
  const blocked = blockedTiles(state, me);
  const bad = state.floor.filter((f) => harms(f, me.kind)).map((f) => tileIndex(f.x, f.y));
  const allies = state.enemies.filter((e) => e !== me).map((e) => tileIndex(e.x, e.y));
  const without = (avoid: number[]) => {
    const tiles = open.slice();
    for (const i of avoid) if (i !== here) tiles[i] = 1;
    return distanceField(target, tiles);
  };
  let field = distanceField(target, open);
  let careful = true;
  for (const [avoid, mind] of me.waited ? ([[[...allies, ...bad], true], [allies, false], [bad, true]] as const) : ([[bad, true]] as const)) {
    const f = without([...avoid]);
    if (f[here] === UNREACHED) continue;
    field = f;
    careful = mind;
    break;
  }
  if (careful) for (const i of bad) blocked[i] = 1;
  return { reach: distanceField(me, blocked, move), blocked, field, open };
}

/** Walks to the best tile it can reach. Without a score, that is the one closest to the target. Returns false if a shot stopped it. */
export function walkTo(turn: Turn, w: Ways, score: (tile: Vec, left: number) => number = (_, left) => -left * 10): boolean {
  const { me } = turn;
  const here = tileIndex(me.x, me.y);
  let best = here;
  let top = -Infinity;
  w.reach.forEach((cost, i) => {
    if (cost === UNREACHED) return;
    const value = score(tileAt(i), w.field[i]!) - cost;
    if (value > top) [best, top] = [i, value];
  });
  me.waited = best === here;
  return best === here || go(turn, pathTo(w.reach, tileAt(best), w.blocked));
}

/** Whoever is the shortest walk away. */
export function prey({ state, me }: Turn): Player {
  const open = flies(me.kind) ? new Uint8Array(GRID_W * GRID_H) : ground(state);
  const field = distanceField(me, open);
  const far = (p: Player) => field[tileIndex(p.x, p.y)]!;
  return standing(state).reduce((a, b) => (far(b) < far(a) || (far(b) === far(a) && b.hp < a.hp) ? b : a));
}

export const reaches = (state: FightState, a: Vec, b: Vec) => strikes(ground(state), a, b);

/**
 * Throws a player up to `far` tiles in a straight line. Hitting something solid hurts, and hurts anyone they
 * hit too. On ice they slide on until it ends.
 */
export function fling(turn: Turn, target: Player, dir: Vec, far: number, damage: number, how: 'throw' | 'knock' = 'throw'): void {
  const { state, me, events } = turn;
  const first = closeHit(me, target, damage);
  // Parried, so they stay where they are.
  if (first.parried) return void events.push({ type: 'attack', id: me.id, style: 'bite', hit: first });
  const hits: Hit[] = [first];
  letGo(state, target, events);
  const walls = cratesOnly(state);
  let at: Vec = { x: target.x, y: target.y };
  let into: Vec | null = null;
  const icy = (t: Vec) => state.floor.some((f) => f.kind === 'ice' && same(f, t));
  for (let i = 0; i < far || (icy(at) && i < SLIP); i++) {
    const next = { x: at.x + dir.x, y: at.y + dir.y };
    const there = [...state.players, ...state.enemies].find((u) => u !== target && u.hp > 0 && same(u, next) && !('burrowed' in u && u.burrowed));
    const solid = !inRoom(state, next.x, next.y) || walls[tileIndex(next.x, next.y)] === 1 || pinched(walls, at, next) || state.players.some((p) => p !== target && same(p, next));
    if (solid || there || state.barrels.some((b) => same(b, next))) {
      into = next;
      if (target.hp > 0) hits.push(wound(me, target, KNOCKED.damage));
      if (there && there !== me) hits.push(there.kind === 'player' ? wound(me, there, KNOCKED.damage) : hurt(there, KNOCKED.damage, false));
      break;
    }
    at = next;
  }
  Object.assign(target, at);
  events.push({ type: 'fling', id: me.id, target: target.id, how, to: at, hits });
  touchFloor(state, target, [target], events);
  if (into) setOffAll(state, [into], events);
  clearFallen(state, events);
}

/** Coming up under a player: they are thrown to a free tile beside it, nobody can tell which, and are stunned. */
export function throwOff(turn: Turn, player: Player): void {
  const { state, me, events } = turn;
  const taken = blockedTiles(state, player);
  taken[tileIndex(me.x, me.y)] = 1;
  const free = allTiles.filter((_, i) => taken[i] !== 1);
  const beside = free.filter((t) => reaches(state, me, t));
  const to = beside.length ? beside[dice(mix(state.round * 97 + me.number, tileIndex(me.x, me.y)))(beside.length)]! : free.sort((a, b) => distance(a, me) - distance(b, me))[0];
  if (!to) return;
  letGo(state, player, events);
  Object.assign(player, { x: to.x, y: to.y });
  events.push({ type: 'fling', id: me.id, target: player.id, how: 'throw', to: { x: to.x, y: to.y }, hits: [] });
  if (player.hp <= 0) return;
  player.dazed = 2;
  events.push({ type: 'stunned', id: player.id });
  touchFloor(state, player, [player], events);
}

/** Frees a player from whoever is holding them. */
export function letGo(state: FightState, player: Player, events: GameEvent[]): void {
  if (!player.held) return;
  const holder = state.enemies.find((e) => e.id === player.held);
  if (holder) {
    delete holder.holding;
    delete holder.grip;
    // It needs a turn to recover before it can grab again.
    holder.clock = 1;
  }
  events.push({ type: 'hold', id: player.held, target: player.id, on: false });
  delete player.held;
}

/** Ends holds and marks that nobody is keeping up any more. */
export function tidy(state: FightState, events: GameEvent[]): void {
  for (const p of state.players) {
    if (p.held) {
      const by = state.enemies.find((e) => e.id === p.held);
      if (!by || by.hp < by.grip! || p.hp <= 0) letGo(state, p, events);
    }
    if (p.marked && (p.hp <= 0 || !state.enemies.some((e) => e.id === p.marked && e.hp > 0))) {
      events.push({ type: 'mark', id: p.marked, target: p.id, on: false });
      delete p.marked;
    }
  }
}
