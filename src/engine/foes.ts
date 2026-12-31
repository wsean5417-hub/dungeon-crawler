import { ACID, ENEMY, FIRE_ROUNDS, GRID_H, GRID_W } from './balance';
import { caret } from './guest';
import { bossReach, BOSSES_ACT, bossFallen, bossStrikes, tearLoose, vine } from './bosses';
import { clearFallen } from './damage';
import { blockedTiles, covers, cratesOnly, distance, distanceField, ground, inBounds, inCover, inRoom, pathTo, sees, strikes, tileIndex, UNREACHED } from './grid';
import { ahead, allTiles, area, blast, calmDown, closeHit, cross, DIRS8, face, fling, go, has, hitPlayer, hurtAll, land, landing, letGo, prey, reaches, ready, rings, same, setOffAll, spread, stance, standing, stick, throwOff, towards, type Turn, walkTo, ways, wound } from './tricks';
import { flushOut, smash, touchFloor } from './hazards';
import { isBoss } from './worlds';
import type { Enemy, EnemyKind, FightState, GameEvent, Player, Vec } from './types';

/**
 * Everyone but crawlers, troopers and brutes. Each kind has one trick that can be learned, foreseen and
 * countered, written above it. No randomness: the same state always plays out the same way.
 */

/** Numbers that only matter to one kind. The rest are in ENEMY. */
export const FOE = {
  /** A crab's shell lets a third through. */
  shell: 3,
  spitter: { slap: 2, wide: 1 },
  snapper: { lash: 3, starves: 3, shuffle: 2 },
  cutlass: { damage: 4 },
  ramrod: { damage: 3 },
  burrower: { bite: 4 },
  miner: { fists: 2, swing: 5, dynamite: 6 },
  yeti: { swat: 5 },
  /** How many turns a knight walks after someone before he starts to run. */
  knight: { patience: 3 },
  lancer: { damage: 4 },
  /** How close is too close for a suit of armour, and how far off before it dozes off again. */
  armour: { wakes: 3, bored: 5 },
  beetle: { roll: 8, horn: 4 },
  cinder: { sear: 3 },
  hammerer: { outer: 5 },
  thug: { alone: 2, near: 3, bottle: 3, nerve: 3 },
  drone: { zap: 1 },
  bouncer: { far: 4, patch: 5 },
  /** Turns in pieces, turns between two bandages, and what one does. */
  mummy: { rests: 2, winds: 2, wrap: 2 },
  /** How many turns without being drawn closer before a statue comes anyway. */
  statue: { patience: 2 },
  fire: { cinder: FIRE_ROUNDS, trail: FIRE_ROUNDS, stoker: 2 },
} as const;

/** What each kind starts out with, on top of what every enemy has. */
export function newcomer(kind: EnemyKind, nth: number): Partial<Enemy> {
  const facing = { x: -1, y: 0 };
  if (kind === 'crab') return { facing: nth % 2 ? facing : { x: 0, y: 1 } };
  if (kind === 'knight' || kind === 'stoker') return { facing };
  if (kind === 'warden') return { facing, armed: true };
  if (kind === 'armour') return { asleep: true };
  if (kind === 'pirate' || kind === 'miner') return { armed: true };
  if (kind === 'queen' || kind === 'commander') return { clock: 0 };
  return {};
}

// ---- What players can do to them ----

/** What is left of a hit from `from` after a shell or shield. */
export function soften(e: Enemy, from: Vec, damage: number): number {
  if (e.exposed) return damage;
  if (e.guarded) return Math.ceil(damage / 2);
  if (e.kind === 'crab') return Math.ceil(damage / FOE.shell);
  if (e.kind === 'knight' || (e.kind === 'warden' && e.armed)) return ahead(e, e.facing!, from) ? 0 : damage;
  return damage;
}

/** Why nothing but an explosion can touch it, or null if it can be attacked. */
export const untouchable = (e: Enemy): string | null => (e.burrowed ? 'Under the ground' : e.inside ? 'Safe while it hides' : null);

/** What a shove does to it, besides moving it. */
export function jolt(state: FightState, me: Enemy, events: GameEvent[]): void {
  const turn = { state, me, events };
  if (me.kind === 'crab' || me.kind === 'knight' || me.kind === 'warden') {
    // A crab lands on its back and has to spend a turn getting up. A shield is only knocked aside.
    me.exposed = true;
    if (me.kind === 'crab') me.stunned = true;
    stance(turn, me.kind === 'crab' ? 'flip' : 'aside');
  }
  if (!me.windup || me.kind === 'warden') return;
  // A burning fuse or furnace does not stop for a shove, so it goes off wherever its owner ends up.
  if (me.trick === 'selfdestruct') ready(turn, 'selfdestruct', blast(state, me));
  else if (me.trick === 'dynamite') ready(turn, 'dynamite', stick(state, me));
  else if (me.trick === 'flames') ready(turn, 'flames', flames(state, me));
  else {
    calmDown(me);
    events.push({ type: 'windup', id: me.id, tiles: [] });
  }
}

/** Last words. Called once for every enemy that falls. */
export function fallen(state: FightState, me: Enemy, events: GameEvent[]): void {
  if (me.kind === 'cinder') spread(state, cross(state, me), 'fire', FOE.fire.cinder, events);
  // Its sacs burst. What lies there for good stays for good.
  if (me.kind === 'spitter' && !state.floor.some((f) => f.kind === 'acid' && f.left === null && f.x === me.x && f.y === me.y)) spread(state, [me], 'acid', ACID.rounds, events);
  if (me.kind === 'miner' && me.trick === 'dynamite') {
    // He drops the stick he was about to throw.
    const tiles = blast(state, me);
    const hits = hurtAll({ state, me, events }, tiles, FOE.miner.dynamite, 'blast');
    const broken = smash(state, (c) => tiles.some((t) => t.x === c.x && t.y === c.y));
    events.push({ type: 'bang', x: me.x, y: me.y, hits, ...(broken && { broken: { crates: state.crates, wrecks: state.wrecks } }) });
    flushOut(state, events);
    setOffAll(state, tiles, events);
  }
  bossFallen(state, me, events);
}

// ---- Their turn ----

export function foeTurn(turn: Turn): void {
  const { me, events } = turn;
  if (me.stunned) {
    me.stunned = false;
    events.push({ type: 'stunned', id: me.id });
    if (me.exposed) {
      delete me.exposed;
      stance(turn, 'ready');
    }
    if (me.windup && me.trick !== 'selfdestruct' && me.trick !== 'dynamite') calmDown(me);
    if (me.stuck) tearLoose(turn);
    if (!me.windup) return;
  }
  (FOES[me.kind] ?? (() => {}))(turn);
}

const stats = (me: Enemy) => ENEMY[me.kind];
/** Hits one player from up close or from afar. */
export function hit({ me, events }: Turn, victim: Player, damage: number, style: 'sword' | 'gun' | 'bite' | 'throw' = 'bite', cover = false): void {
  events.push({ type: 'attack', id: me.id, style, hit: style === 'bite' || style === 'sword' ? closeHit(me, victim, damage) : wound(me, victim, damage, cover, 'shot') });
}
/** Whoever is close enough to hit, the one it is after first. */
export const inReach = ({ state, me }: Turn, target: Player) => [target, ...standing(state)].find((p) => reaches(state, me, p));
export const inSight = ({ state, me }: Turn, target: Vec, range = stats(me).range!) => distance(me, target) <= range && sees(state, me, target);
const others = ({ state, me }: Turn) => state.enemies.filter((e) => e !== me && e.hp > 0);
/** Walks towards the target, stopping as soon as it is within reach. */
export function closeIn(turn: Turn, target: Player, move = stats(turn.me).move): boolean {
  const w = ways(turn, target, move);
  return walkTo(turn, w, (t, left) => (strikes(w.open, t, target) ? 0 : -left * 10));
}
/** Walks to somewhere `good`, or closer if there is no such tile in reach. */
export function seek(turn: Turn, target: Player, good: (t: Vec) => boolean, move = stats(turn.me).move): boolean {
  return walkTo(turn, ways(turn, target, move), (t, left) => (good(t) ? 500 : 0) - left * 10);
}

/** Tiles it could float to: over crates and everyone's heads, but not through tall crates, and only ending on a free one. A ghost, with `haunts`, goes through coffins and stops in them, but nothing else that stands in the way. */
export function flight({ state, me }: Turn, move: number, haunts = false): { tiles: Vec[]; path: (to: Vec) => Vec[]; air: Uint8Array } {
  const air = new Uint8Array(GRID_W * GRID_H);
  allTiles.forEach((t, i) => {
    if (!inRoom(state, t.x, t.y) || state.crates.some((c) => (haunts ? !c.coffin : c.tall) && same(c, t))) air[i] = 1;
  });
  const field = distanceField(me, air, move);
  const taken = blockedTiles(state, me);
  const free = (t: Vec, i: number) => taken[i] !== 1 || (haunts && state.crates.some((c) => c.coffin && same(c, t)) && !state.enemies.some((e) => e !== me && same(e, t)));
  return { tiles: allTiles.filter((t, i) => field[i] !== UNREACHED && free(t, i)), path: (to) => pathTo(field, to, air), air };
}
export const best = <T extends Vec>(tiles: T[], score: (t: T) => number): T | undefined => {
  let [top, found] = [-Infinity, undefined as T | undefined];
  for (const t of tiles) {
    const value = score(t);
    if (value > top) [top, found] = [value, t];
  }
  return found;
};

/** Spits acid over cover. The puddle hurts whoever is still in it when the enemies' turn comes. Counter: never stay put, and get close, where it only backs away. */
function spitter(turn: Turn): void {
  const { state, me, events } = turn;
  const target = prey(turn);
  if (standing(state).some((p) => rings(p, me) === 1)) {
    const gap = (t: Vec) => Math.min(...standing(state).map((p) => distance(p, t)));
    if (!walkTo(turn, ways(turn, target, stats(me).move), (t) => Math.min(4, gap(t)) * 10)) return;
    const near = inReach(turn, target);
    if (near) hit(turn, near, FOE.spitter.slap);
    return;
  }
  const victims = standing(state).filter((p) => inSight(turn, p));
  const victim = victims.includes(target) ? target : victims[0];
  if (!victim) return void seek(turn, target, (t) => distance(t, target) <= stats(me).range! && sees(state, t, target));
  const herd = me.nature === 'herder';
  hit(turn, victim, herd ? FOE.spitter.wide : stats(me).damage, 'throw');
  spread(state, herd ? cross(state, victim) : [victim], 'acid', ACID.rounds, events);
}

/** Scuttles in straight lines, sideways only, and needs a whole turn to turn round. Its shell lets little through. Counter: shove it onto its back, and keep off its line. */
function crab(turn: Turn): void {
  const { state, me } = turn;
  const target = prey(turn);
  const { move, damage } = stats(me);
  const taken = blockedTiles(state, me);
  const open = ground(state);
  const field = distanceField(target, open);
  /** Where it can get to without turning. */
  const line = (across: Vec): Vec[] => {
    const tiles: Vec[] = [{ x: me.x, y: me.y }];
    for (const by of [1, -1]) {
      for (let i = 1; i <= move; i++) {
        const t = { x: me.x + across.y * by * i, y: me.y + across.x * by * i };
        if (!inBounds(t.x, t.y) || taken[tileIndex(t.x, t.y)] === 1) break;
        tiles.push(t);
      }
    }
    return tiles;
  };
  const left = (t: Vec) => field[tileIndex(t.x, t.y)]!;
  const walk = (to: Vec) => {
    const path: Vec[] = [];
    for (let t: Vec = me; !same(t, to); ) path.push((t = { x: t.x + Math.sign(to.x - t.x), y: t.y + Math.sign(to.y - t.y) }));
    return go(turn, path);
  };
  const now = me.facing!;
  const tiles = line(now);
  const bite = best(tiles.filter((t) => strikes(open, t, target)), (t) => -distance(me, t));
  if (bite) {
    if (!walk(bite)) return;
    me.clock = 0;
    return hit(turn, target, damage);
  }
  const near = inReach(turn, target);
  if (near) return hit(turn, near, damage);
  const turned = { x: Math.abs(now.y), y: Math.abs(now.x) };
  // A sidler waits a couple of turns, side on to you, for you to cross its path.
  const inLine = (dir: Vec) => (dir.x ? Math.abs(me.x - target.x) : Math.abs(me.y - target.y)) <= 1;
  me.clock = (me.clock ?? 0) + 1;
  if (me.nature === 'sidler' && distance(me, target) <= move + 3 && inLine(now) && me.clock % 3) return;
  const to = best(tiles, (t) => -left(t) * 10 - distance(me, t))!;
  const other = best(line(turned), (t) => -left(t) * 10)!;
  if (left(to) >= left(me) || (left(other) < left(to) - 1 && inLine(now) === false)) return face(turn, turned);
  walk(to);
}

/** Has one pistol shot, then comes running with a cutlass. Counter: take the shot in cover, then defend against the blade, which leaves him off balance. */
function pirate(turn: Turn): void {
  const { state, me } = turn;
  const target = prey(turn);
  const { damage, range } = stats(me);
  if (me.armed) {
    const crates = cratesOnly(state);
    me.clock = (me.clock ?? 0) + 1;
    const covered = (t: Vec) => inCover(crates, t, target);
    const sight = (t: Vec) => distance(t, target) <= range! && sees(state, t, target);
    // The careful one looks for a clean shot, but not for ever.
    const picky = me.nature === 'duellist' && me.clock < 4 && rings(me, target) > 1;
    if (sight(me) && !(picky && covered(me))) {
      hit(turn, target, damage, 'gun', covered(me));
      me.armed = false;
      return stance(turn, 'draw');
    }
    return void seek(turn, target, (t) => sight(t) && !(picky && covered(t)));
  }
  if (!closeIn(turn, target)) return;
  const victim = inReach(turn, target);
  if (!victim) return;
  hit(turn, victim, FOE.cutlass.damage, 'sword');
  if (!victim.defending) return;
  me.stunned = true;
  stance(turn, 'dizzy');
}

/** Lobs a cannonball over everything, onto 9 tiles, one turn later. Counter: step out, or let it hit its own side. Useless up close. */
function cannoneer(turn: Turn): void {
  const { state, me } = turn;
  const { damage, range } = stats(me);
  if (me.windup) {
    // Reloading takes the rest of the turn.
    land(turn, damage);
    return;
  }
  const target = prey(turn);
  const near = inReach(turn, target);
  if (near) return fling(turn, near, towards(me, near), 1, FOE.ramrod.damage, 'knock');
  if (rings(me, target) < 2 || distance(me, target) > range!) return void closeIn(turn, target);
  let middle: Vec = target;
  if (me.nature === 'gambler') {
    // Leads the shot towards the nearest cover, or behind the target if there is none.
    const crate = best(state.crates.filter((c) => distance(c, target) < 5), (c) => -distance(c, target));
    const by = crate ? towards(target, crate) : towards(me, target);
    const lead = { x: target.x + by.x, y: target.y + by.y };
    if (inRoom(state, lead.x, lead.y) && rings(lead, me) > 1) middle = lead;
  }
  ready(turn, 'cannonball', blast(state, middle));
}

/** Tunnels under everything and bursts out beside you, one turn after the ground cracks. Counter: step off the cracks, then hit it before it digs in again. Anyone can walk over it, but whoever is still on top when it comes up is thrown off and stunned. */
function burrower(turn: Turn): void {
  const { state, me } = turn;
  const { move, damage } = stats(me);
  if (me.burrowed && me.windup) {
    delete me.burrowed;
    for (const p of state.players) if (same(p, me)) throwOff(turn, p);
    land(turn, damage);
    return;
  }
  const target = prey(turn);
  if (!me.burrowed) {
    const near = inReach(turn, target);
    if (near) hit(turn, near, FOE.burrower.bite);
    me.burrowed = true;
    me.burning = 0;
    stance(turn, 'burrow');
  }
  const taken = blockedTiles(state, me);
  const spots = allTiles.filter((t, i) => distance(t, me) <= move && (taken[i] !== 1 || same(t, me)));
  // As close as it can, from the side it is on.
  const to = best(spots, (t) => -Math.max(1, rings(t, target)) * 100 - distance(t, target) * 10 - distance(t, me))!;
  const path: Vec[] = [];
  for (let t: Vec = me; !same(t, to); ) {
    t = t.x !== to.x ? { x: t.x + Math.sign(to.x - t.x), y: t.y } : { x: t.x, y: t.y + Math.sign(to.y - t.y) };
    path.push(t);
  }
  go(turn, path);
  if (rings(me, target) <= 1) ready(turn, 'burst', area(state, me));
}

/** One throws his only pickaxe and has to fetch it. The other lights dynamite, and drops it at his own feet if he is felled or shoved. Counter: stand on the pickaxe; fell or shove him while the fuse burns. */
function miner(turn: Turn): void {
  const { state, me } = turn;
  const { damage, range, move } = stats(me);
  const target = prey(turn);
  if (me.nature === 'blaster') {
    if (me.windup) {
      land(turn, FOE.miner.dynamite);
      return;
    }
    const near = inReach(turn, target);
    if (near) return hit(turn, near, FOE.miner.fists);
    if (distance(me, target) > range!) seek(turn, target, (t) => distance(t, target) <= range! && rings(t, target) > 2);
    else if (rings(me, target) < 3) walkTo(turn, ways(turn, target, move), (t) => (distance(t, target) <= range! ? rings(t, target) * 10 : 0));
    if (me.hp > 0 && distance(me, target) <= range! && rings(me, target) > 1) ready(turn, 'dynamite', stick(state, target));
    return;
  }
  if (!me.armed && me.dropped) {
    // Back to where it fell, unless someone is standing on it.
    const guarded = standing(state).some((p) => same(p, me.dropped!));
    const near = inReach(turn, target);
    if (guarded && near) return hit(turn, near, FOE.miner.fists);
    const w = ways(turn, me.dropped, move + 1);
    if (!walkTo(turn, w, guarded ? (_, left) => -Math.abs(left - 1) * 10 : undefined)) return;
    if (!same(me, me.dropped)) return;
    me.armed = true;
    delete me.dropped;
    return stance(turn, 'fetched');
  }
  const near = inReach(turn, target);
  if (near) return hit(turn, near, FOE.miner.swing);
  if (!inSight(turn, target)) return void seek(turn, target, (t) => distance(t, target) <= range! && sees(state, t, target));
  hit(turn, target, damage, 'throw', inCover(cratesOnly(state), me, target));
  me.armed = false;
  me.dropped = { x: target.x, y: target.y };
  turn.events.push({ type: 'stance', id: me.id, now: 'dropped', at: me.dropped });
}

/** Leaps on you from afar, and leaves ice for good, which takes twice the steps to cross. Counter: be gone when it lands, and get off the ice. Up close it swats you across it. */
function yeti(turn: Turn): void {
  const { state, me } = turn;
  const { damage, range } = stats(me);
  if (me.windup) {
    land(turn, damage, { to: landing(turn, me.windup[0]!, me.windup), floor: 'ice', left: null });
    return;
  }
  const target = prey(turn);
  if (distance(me, target) > range!) closeIn(turn, target);
  if (me.hp <= 0) return;
  const near = inReach(turn, target);
  if (near) return fling(turn, near, towards(me, near), 1, FOE.yeti.swat, 'knock');
  if (distance(me, target) <= range!) ready(turn, 'leap', cross(state, target));
}

/** Drifts through coffins, and nothing can hurt it inside one. It goes round everything else. It has to come out to touch you. Counter: fight it in the open, or be ready where it comes out. */
function ghost(turn: Turn): void {
  const { state, me } = turn;
  const { move, damage } = stats(me);
  const target = prey(turn);
  const { tiles, path, air } = flight(turn, move, true);
  const coffin = (t: Vec) => state.crates.some((c) => c.coffin && same(c, t));
  const drift = (to: Vec) => {
    const fine = go(turn, path(to));
    if (me.hp > 0 && me.inside) stance(turn, 'hide');
    if (!me.inside) delete me.inside;
    return fine;
  };
  // The haunter hides after every touch, the clinger only once it has been hurt.
  const spooked = me.nature === 'clinger' ? me.hp < (me.grip ?? me.maxHp) : me.clock === 1;
  me.grip = me.hp;
  me.clock = 0;
  if (spooked && !me.inside) {
    const hide = best(tiles.filter(coffin), (t) => -distance(t, target) * 10 - distance(t, me));
    if (hide) return void drift(hide);
  }
  const spot = best(tiles.filter((t) => !coffin(t) && rings(t, target) === 1), (t) => -distance(t, me));
  if (spot) {
    if (!drift(spot)) return;
    hit(turn, target, damage);
    me.clock = 1;
    return;
  }
  // Closer every turn, inside something if possible. That may mean the long way round.
  const field = distanceField(target, air);
  const left = (t: Vec) => field[tileIndex(t.x, t.y)]!;
  const to = best(tiles.filter((t) => left(t) < left(me)), (t) => -left(t) * 10 + (coffin(t) ? 15 : 0));
  if (to) drift(to);
}

const behind = (me: Enemy, t: Vec) => (t.x - me.x) * me.facing!.x + (t.y - me.y) * me.facing!.y < 0;
/** Nothing gets past his shield from the front, but he cannot strike behind him, and goes on facing the way he last walked. Turning round on the spot takes his whole turn. Counter: get behind him, or shove the shield aside. */
function knight(turn: Turn): void {
  const { state, me } = turn;
  const target = prey(turn);
  const { move, damage } = stats(me);
  if (me.exposed) {
    delete me.exposed;
    stance(turn, 'ready');
  }
  const near = [target, ...standing(state)].find((p) => reaches(state, me, p) && !behind(me, p));
  if (near) {
    me.clock = 0;
    return hit(turn, near, damage, 'sword');
  }
  const lancer = me.nature === 'lancer';
  const lost = behind(me, target);
  // Tired of being led about, he runs, and his shield swings out of the way.
  me.clock = (me.clock ?? 0) + 1;
  const runs = me.clock > FOE.knight.patience;
  if (runs) {
    me.clock = 0;
    me.exposed = true;
    stance(turn, 'aside');
  }
  const [from, was] = [{ x: me.x, y: me.y }, me.facing!];
  const goes = closeIn(turn, target, runs ? move * 2 : lancer || lost ? move - 1 : move);
  if (me.hp > 0 && !same(was, me.facing!)) stance(turn, 'turn');
  if (!goes) return;
  if (same(from, me)) face(turn, towards(me, target));
  // Someone got round him.
  if (lost || behind(me, target)) return;
  if (reaches(state, me, target)) return hit(turn, target, damage, 'sword');
  if (!lancer) return;
  // Two tiles in a straight line, over nothing solid.
  const dir = towards(me, target);
  const [one, two] = [1, 2].map((i) => ({ x: me.x + dir.x * i, y: me.y + dir.y * i }));
  if (same(two!, target) && blockedTiles(state, me)[tileIndex(one!.x, one!.y)] !== 1) hit(turn, target, FOE.lancer.damage, 'sword');
}

/** Stands like furniture until someone comes near or hurts it, then swings at 6 tiles, one turn later. Counter: leave it for last, and step round behind its swing. It dozes off if you stay away. */
function armour(turn: Turn): void {
  const { state, me } = turn;
  const { damage } = stats(me);
  const gap = Math.min(...standing(state).map((p) => distance(p, me)));
  const hurtSince = me.hp < (me.grip ?? me.maxHp);
  me.grip = me.hp;
  if (me.asleep) {
    if (!hurtSince && gap > FOE.armour.wakes) return;
    delete me.asleep;
    stance(turn, 'wake');
    if (hurtSince) return;
  }
  if (me.windup) land(turn, damage);
  if (me.hp <= 0 || !standing(state).length) return;
  if (gap > FOE.armour.bored && !hurtSince) {
    me.asleep = true;
    return stance(turn, 'sleep');
  }
  const target = prey(turn);
  const crates = cratesOnly(state);
  const swing = (from: Vec) => {
    const [x, y] = [target.x - from.x, target.y - from.y];
    const dir = Math.abs(x) >= Math.abs(y) ? { x: Math.sign(x), y: 0 } : { x: 0, y: Math.sign(y) };
    return [1, 2].flatMap((i) => [0, -1, 1].map((s) => ({ x: from.x + dir.x * i + dir.y * s, y: from.y + dir.y * i + dir.x * s }))).filter((t) => inRoom(state, t.x, t.y) && !crates[tileIndex(t.x, t.y)]);
  };
  if (!has(swing(me), target) && !seek(turn, target, (t) => has(swing(t), target))) return;
  const tiles = swing(me);
  if (has(tiles, target)) ready(turn, 'cleave', tiles);
}

/** Rolls along diagonals, bouncing off crates and walls, one turn after curling up. Counter: step off the line. If it had to bounce and missed, it is left dizzy. */
function beetle(turn: Turn): void {
  const { state, me, events } = turn;
  const { damage, move } = stats(me);
  if (me.windup) {
    const path = me.windup;
    calmDown(me);
    const turned = path.some((t, i) => i > 1 && Math.abs(t.x - path[i - 2]!.x) + Math.abs(t.y - path[i - 2]!.y) < 4);
    const taken = blockedTiles(state, me);
    const hits = hurtAll(turn, path, damage);
    // Rolls past everyone and stops on the last free tile.
    const end = [...path].reverse().find((t) => taken[tileIndex(t.x, t.y)] !== 1);
    if (end) Object.assign(me, { x: end.x, y: end.y });
    events.push({ type: 'strike', id: me.id, trick: 'roll', tiles: path, hits, to: { x: me.x, y: me.y }, floor: state.floor });
    setOffAll(state, path, events);
    clearFallen(state, events);
    if (me.hp <= 0 || !standing(state).length) return;
    // A bump on the way makes its head spin.
    if (turned && !hitPlayer(state, hits)) {
      me.stunned = true;
      return stance(turn, 'dizzy');
    }
  }
  const target = prey(turn);
  const near = inReach(turn, target);
  if (near) hit(turn, near, FOE.beetle.horn);
  if (!standing(state).length) return;
  const solid = ground(state);
  const aim = (from: Vec) => DIRS8.filter((d) => d.x && d.y).map((d) => bounce(solid, from, d, FOE.beetle.roll)).find((p) => has(p, target));
  if (!aim(me) && !seek(turn, target, (t) => !!aim(t), move)) return;
  const path = aim(me);
  if (path) ready(turn, 'roll', path);
}

/** The tiles something rolls over from `from`, bouncing off whatever is in the way. */
function bounce(solid: Uint8Array, from: Vec, dir: Vec, length: number): Vec[] {
  const shut = (x: number, y: number) => !inBounds(x, y) || solid[tileIndex(x, y)] === 1;
  const tiles: Vec[] = [];
  let [{ x, y }, dx, dy] = [from, dir.x, dir.y];
  for (let i = 0; i < length; i++) {
    const [side, up] = [shut(x + dx, y), shut(x, y + dy)];
    // Straight into a corner sends it back the way it came.
    if (side && up) [dx, dy] = [-dx, -dy];
    else if (side) dx = -dx;
    else if (up) dy = -dy;
    else if (shut(x + dx, y + dy)) [dx, dy] = [-dx, -dy];
    if (shut(x + dx, y + dy) || (shut(x + dx, y) && shut(x, y + dy))) break;
    x += dx;
    y += dy;
    tiles.push({ x, y });
  }
  return tiles;
}

/** Darts in, stings, and is out of reach again before you can swing. Counter: be ready for it on its way in, or run after it: it never goes further than you can walk. */
function wasp(turn: Turn): void {
  const { state, me } = turn;
  const { move, damage } = stats(me);
  const target = prey(turn);
  const { tiles, path } = flight(turn, move);
  // The pest waits until somebody else is keeping you busy, though not for ever.
  me.clock = (me.clock ?? 0) + 1;
  const busy = me.clock > 4 || me.nature === 'darter' || !others(turn).some((e) => e.kind !== 'wasp') || others(turn).some((e) => rings(e, target) <= 2);
  const spot = busy ? best(tiles.filter((t) => rings(t, target) === 1), (t) => -distance(t, me)) : undefined;
  if (spot) {
    me.clock = 0;
    if (!go(turn, path(spot))) return;
    hit(turn, target, damage);
    const away = flight(turn, move);
    const to = best(away.tiles, (t) => Math.min(...standing(state).map((p) => distance(p, t)), 4) * 10 - distance(t, me));
    if (to) go(turn, away.path(to));
    return;
  }
  // Otherwise it hovers just out of a gun's reach, or behind something.
  const to = best(tiles, (t) => -Math.abs(distance(t, target) - (busy ? move + 1 : 7)) * 10 - (sees(state, target, t) ? 25 : 0) - distance(t, me));
  if (to) go(turn, path(to));
}

/** Lashes out six tiles, reels you in and bites a turn later. Counter: any hit makes it let go, and it cannot see round corners. Left alone for long, it shuffles closer. */
function snapper(turn: Turn): void {
  const { state, me, events } = turn;
  const { damage, range } = stats(me);
  const held = state.players.find((p) => p.id === me.holding);
  if (held) {
    hit(turn, held, damage);
    return letGo(state, held, events);
  }
  if (me.clock) return void me.clock--;
  const taken = blockedTiles(state, me);
  const beside = allTiles.filter((t, i) => taken[i] !== 1 && reaches(state, me, t));
  const victims = standing(state).filter((p) => !p.held && inSight(turn, p, range) && (reaches(state, me, p) || beside.length));
  const victim = best(victims, (p) => -distance(p, me));
  if (!victim) {
    // Starved for long enough, it pulls up its roots and shuffles closer.
    me.calls = (me.calls ?? 0) + 1;
    if (me.calls > FOE.snapper.starves) seek(turn, prey(turn), () => false, FOE.snapper.shuffle);
    return;
  }
  me.calls = 0;
  if (!reaches(state, me, victim)) {
    const to = best(beside, (t) => -distance(t, victim))!;
    Object.assign(victim, { x: to.x, y: to.y });
    events.push({ type: 'fling', id: me.id, target: victim.id, how: 'pull', to: { x: to.x, y: to.y }, hits: [wound(me, victim, FOE.snapper.lash)] });
    if (victim.hp <= 0) return;
  }
  victim.held = me.id;
  me.holding = victim.id;
  me.grip = me.hp;
  events.push({ type: 'hold', id: me.id, target: victim.id, on: true });
}

/** A little furnace that spills fire around it when it falls. One kind blows itself up beside you, the other draws lines of fire. Counter: shove it back to its friends, or fell it from afar or corner to corner. */
function cinder(turn: Turn): void {
  const { state, me, events } = turn;
  const { damage, move } = stats(me);
  if (me.windup) {
    land(turn, damage);
    me.hp = 0;
    return clearFallen(state, events);
  }
  const target = prey(turn);
  if (me.nature === 'trailer') {
    const near = inReach(turn, target);
    if (near) hit(turn, near, FOE.cinder.sear);
    const from = { x: me.x, y: me.y };
    const w = ways(turn, target, move);
    // Runs rings round you, two tiles away.
    const before = events.length;
    const fine = walkTo(turn, w, (t) => -Math.abs(rings(t, target) - 2) * 20 + distance(t, from) * 4);
    const path = [from, ...events.slice(before).flatMap((e) => (e.type === 'move' && e.id === me.id ? e.path : []))].slice(0, -1);
    if (path.length) spread(state, path.filter((t) => !standing(state).some((p) => same(p, t))), 'fire', FOE.fire.trail, events);
    return void fine;
  }
  if (!closeIn(turn, target)) return;
  if (reaches(state, me, target)) ready(turn, 'selfdestruct', blast(state, me));
}

/** The tiles a stoker would set alight, facing the way he does. */
const flames = (state: FightState, me: Enemy) => {
  const crates = cratesOnly(state);
  return allTiles.filter((t, i) => !crates[i] && covers(state, me, me.facing!, t, ENEMY.stoker.range));
};
/** Breathes in, then fills a cone with fire. He cannot turn while he breathes in. Counter: get beside or behind him, or shove him so it goes elsewhere. */
function stoker(turn: Turn): void {
  const { state, me } = turn;
  const { damage, range } = stats(me);
  if (me.windup) {
    land(turn, damage, { floor: 'fire', left: FOE.fire.stoker });
    if (me.hp <= 0 || !standing(state).length) return;
  }
  const target = prey(turn);
  const good = (t: Vec) => distance(t, target) <= range! && sees(state, t, target);
  if (!good(me) && !seek(turn, target, good)) return;
  if (!good(me)) return face(turn, towards(me, target));
  face(turn, towards(me, target));
  ready(turn, 'flames', flames(state, me));
}

/** Pounds the ground: first everything beside it, then a wave further out. Counter: out for the first, in for the second. */
function hammerer(turn: Turn): void {
  const { state, me } = turn;
  const { damage } = stats(me);
  if (me.trick === 'inner') {
    land(turn, damage);
    if (me.hp > 0) ready(turn, 'outer', area(state, me, 3, 2));
    return;
  }
  if (me.windup) land(turn, FOE.hammerer.outer);
  if (me.hp <= 0 || !standing(state).length) return;
  const target = prey(turn);
  if (rings(me, target) > 1 && !closeIn(turn, target)) return;
  if (rings(me, target) <= 2) ready(turn, 'inner', area(state, me));
}

/** Brave among friends and a coward alone. Counter: split them up, and he keeps his distance. */
function thug(turn: Turn): void {
  const { state, me } = turn;
  const { damage, move, range } = stats(me);
  const target = prey(turn);
  const pals = others(turn);
  me.clock = (me.clock ?? 0) + 1;
  // Nobody stays a coward for good, or the fight would never end.
  const bold = pals.some((e) => distance(e, me) <= FOE.thug.near) || me.clock > FOE.thug.nerve;
  if (bold !== (me.angry ?? false)) {
    if (bold) me.angry = true;
    else delete me.angry;
    stance(turn, bold ? 'angry' : 'calm');
  }
  if (pals.some((e) => distance(e, me) <= FOE.thug.near)) me.clock = 0;
  const bottles = me.nature === 'bottler';
  const toss = () => hit(turn, target, bold ? FOE.thug.bottle : FOE.thug.alone, 'throw', inCover(cratesOnly(state), me, target));
  if (!bold) {
    if (bottles && inSight(turn, target) && rings(me, target) > 1) return toss();
    // Off to his friends, or just off.
    const pal = best(pals, (e) => -distance(e, me));
    const gap = (t: Vec) => Math.min(...standing(state).map((p) => distance(p, t)));
    if (!walkTo(turn, ways(turn, target, move), (t) => Math.min(5, gap(t)) * 10 - (pal ? distance(t, pal) * 6 : 0))) return;
    const near = inReach(turn, target);
    if (near) hit(turn, near, FOE.thug.alone);
    return;
  }
  if (bottles && rings(me, target) > 1) {
    if (inSight(turn, target)) return toss();
    return void seek(turn, target, (t) => distance(t, target) <= range! && sees(state, t, target));
  }
  if (!closeIn(turn, target)) return;
  const near = inReach(turn, target);
  if (near) fling(turn, near, towards(me, near), 1, damage, 'knock');
}

/** Does nothing much itself, but whoever it marks takes more from everyone else. Counter: shoot it down first, or get out of its sight. */
function drone(turn: Turn): void {
  const { state, me, events } = turn;
  const { range, move } = stats(me);
  const target = best(standing(state), (p) => -p.hp - (p.marked && p.marked !== me.id ? 100 : 0))!;
  const { tiles, path } = flight(turn, move);
  const good = (t: Vec) => distance(t, target) <= range! && sees(state, t, target);
  // As far off as it can be and still see.
  const to = best(tiles, (t) => (good(t) ? 100 + Math.min(5, distance(t, target)) * 5 : -distance(t, target) * 10) - distance(t, me));
  if (to && !go(turn, path(to))) return;
  for (const p of state.players) {
    const on = p === target && good(me);
    if (p.marked === me.id && !on) {
      delete p.marked;
      events.push({ type: 'mark', id: me.id, target: p.id, on: false });
    } else if (on && !p.marked) {
      p.marked = me.id;
      events.push({ type: 'mark', id: me.id, target: p.id, on: true });
    }
  }
  if (good(me) && !others(turn).some((e) => e.kind !== 'drone')) hit(turn, target, FOE.drone.zap, 'gun');
}

/** Throws you straight away from him, across the room. Worst if something is behind you. Counter: mind what is at your back, or have his friends there. */
function bouncer(turn: Turn): void {
  const { me } = turn;
  const { damage } = stats(me);
  // Dusts off his hands after every throw.
  if (me.clock) return void (me.clock = 0);
  const target = prey(turn);
  const near = inReach(turn, target);
  const toss = (p: Player) => {
    fling(turn, p, towards(me, p), FOE.bouncer.far, damage);
    me.clock = 1;
  };
  if (near) return toss(near);
  if (me.nature === 'doorman' && others(turn).some((e) => e.kind !== 'bouncer') && distance(target, me.post) > FOE.bouncer.patch) {
    if (!same(me, me.post)) walkTo(turn, ways(turn, me.post, stats(me).move));
    return;
  }
  if (!closeIn(turn, target)) return;
  const now = inReach(turn, target);
  if (now) toss(now);
}

/** Falls to pieces, and is back on its feet two turns later with half its health. Counter: one more hit on the remains, or fire. */
function mummy(turn: Turn): void {
  const { state, me, events } = turn;
  if (me.down) {
    if (--me.down) return stance(turn, 'stir');
    delete me.down;
    me.hp = Math.ceil(me.maxHp / 2);
    return stance(turn, 'rise');
  }
  const target = prey(turn);
  const { damage, range } = stats(me);
  me.clock = (me.clock ?? FOE.mummy.winds) + 1;
  if (me.nature === 'binder' && me.clock > FOE.mummy.winds) {
    const taken = blockedTiles(state, me);
    const beside = allTiles.filter((t, i) => taken[i] !== 1 && reaches(state, me, t));
    const victim = best(standing(state).filter((p) => !p.held && rings(p, me) > 1 && inSight(turn, p, range)), (p) => -distance(p, me));
    const to = victim && best(beside, (t) => -distance(t, victim));
    if (to) {
      me.clock = 0;
      Object.assign(victim, { x: to.x, y: to.y });
      events.push({ type: 'fling', id: me.id, target: victim.id, how: 'pull', to: { x: to.x, y: to.y }, hits: [wound(me, victim, FOE.mummy.wrap)] });
      return touchFloor(state, victim, [to], events);
    }
  }
  if (!closeIn(turn, target)) return;
  const near = inReach(turn, target);
  if (near) hit(turn, near, damage);
}

/** What a swarm still has in it. */
const swarm = (me: Enemy) => Math.min(ENEMY.scarabs.damage, 1 + Math.floor((me.hp * 3) / me.maxHp));
/** Pours over low crates and bites everyone it gets beside. Counter: hit it once and it hardly bites any more, or burn it. */
function scarabs(turn: Turn): void {
  const { state, me } = turn;
  const target = prey(turn);
  const { tiles, path } = flight(turn, stats(me).move);
  const open = ground(state);
  if (!reaches(state, me, target)) {
    const field = distanceField(target, cratesOnly({ ...state, crates: state.crates.filter((c) => c.tall) }));
    const to = best([...tiles, me], (t) => (strikes(open, t, target) ? 500 : 0) - field[tileIndex(t.x, t.y)]! * 10 - distance(t, me));
    if (to && !same(to, me) && !go(turn, path(to))) return;
  }
  for (const p of standing(state)) if (me.hp > 0 && reaches(state, me, p)) hit(turn, p, swarm(me));
}

/** Half as far as whoever walked most, rounded down. */
const pulled = (state: FightState) => Math.floor(Math.max(0, ...state.players.map((p) => p.walked ?? 0)) / 2);
/** How far a statue comes. */
const strides = (state: FightState, me: Enemy) => Math.max(me.angry ? stats(me).move : 0, pulled(state));
/** Takes a step for every two you take. Counter: get your hits in from where you are, or let it come and step round it. Its eyes light up before it comes by itself, so nobody wins by never moving. */
function statue(turn: Turn): void {
  const { state, me, events } = turn;
  const steps = strides(state, me);
  // A single tile draws it no closer, so it counts as standing still, or one a turn would keep it away for good.
  const still = !pulled(state);
  me.clock = still ? (me.clock ?? 0) + 1 : 0;
  const target = prey(turn);
  const swing = () => {
    const near = inReach(turn, target);
    if (near) hit(turn, near, stats(me).damage);
    return near;
  };
  if (!swing() && steps) {
    const wall = me.nature === 'breaker' && breach(state, me, target, steps);
    if (wall) {
      if (wall.path.length && !go(turn, wall.path)) return;
      // Knocked flat at once, however tall.
      for (let i = 0; i < 2; i++) smash(state, (c) => same(c, wall.crate));
      events.push({ type: 'strike', id: me.id, trick: 'smash', tiles: [wall.crate], hits: [], to: { x: me.x, y: me.y }, floor: state.floor, broken: { crates: state.crates, wrecks: state.wrecks } });
      flushOut(state, events);
    } else {
      if (!closeIn(turn, target, steps)) return;
      swing();
    }
  }
  const angry = (me.clock ?? 0) >= FOE.statue.patience;
  if (angry === (me.angry ?? false)) return;
  if (angry) me.angry = true;
  else delete me.angry;
  stance(turn, angry ? 'angry' : 'calm');
}
/** The first crate on the straight way to somebody, if that way is shorter than the one round, and it can be got to. */
function breach(state: FightState, me: Enemy, target: Vec, steps: number): { crate: Vec; path: Vec[] } | null {
  const taken = blockedTiles(state, me);
  const through = taken.slice();
  for (const c of state.crates) through[tileIndex(c.x, c.y)] = 0;
  taken[tileIndex(target.x, target.y)] = through[tileIndex(target.x, target.y)] = 0;
  const [round, straight] = [distanceField(me, taken), distanceField(me, through)];
  const at = tileIndex(target.x, target.y);
  if (straight[at]! >= round[at]! || straight[at] === UNREACHED) return null;
  const path = pathTo(straight, target, through);
  const i = path.findIndex((t) => state.crates.some((c) => same(c, t)));
  return i < 0 || i >= steps ? null : { crate: path[i]!, path: path.slice(0, i) };
}

export const FOES: Partial<Record<EnemyKind, (turn: Turn) => void>> = {
  spitter, crab, pirate, cannoneer, burrower, miner, yeti, ghost, knight, armour, beetle, wasp, snapper, cinder, stoker, hammerer, thug, drone, bouncer, mummy, scarabs, statue,
  ...BOSSES_ACT(),
  caret: (turn) => caret(turn),
  speaker: () => {},
  vine,
};

// ---- What the game shows of their reach ----

/** Every tile one of the newer kinds could attack on its next turn, or ready an attack on. Null for the first three kinds. With `now`, a boss leaves out what it has to ready. */
export function foeReach(state: FightState, me: Enemy, now = false): Uint8Array | null {
  if (!FOES[me.kind]) return null;
  const { move, range = 0 } = stats(me);
  const zone = new Uint8Array(GRID_W * GRID_H);
  const crates = cratesOnly(state);
  const mark = (test: (t: Vec) => boolean) => allTiles.forEach((t, i) => void (!crates[i] && !same(t, me) && test(t) && (zone[i] = 1)));
  // Others are not treated as in the way: those that act first may move.
  const clear = { ...state, enemies: [], barrels: [] };
  const open = ground(clear);
  const walk = (steps: number) => {
    const field = distanceField(me, blockedTiles(clear), steps);
    return allTiles.filter((_, i) => field[i] !== UNREACHED);
  };
  const melee = (from: Vec[]) => mark((t) => from.some((f) => strikes(open, f, t)));
  const shot = (far = range) => mark((t) => distance(me, t) <= far && sees(state, me, t));
  const flown = (steps: number, inside = false) => {
    const { tiles } = flight({ state: clear, me, events: [] }, steps, inside);
    return tiles.filter((t) => !crates[tileIndex(t.x, t.y)]);
  };
  if (now && isBoss(me.kind)) {
    const from = (f: Vec, t: Vec) => sees(state, f, t);
    bossStrikes(me, { walk, melee, shot, mark, flown, sees: from });
    return zone;
  }
  if (bossReach(me, { walk, melee, shot, mark })) return zone;
  switch (me.kind) {
    case 'spitter':
      shot();
      break;
    case 'crab': {
      const along = me.facing!.x ? 'y' : 'x';
      const across = along === 'x' ? 'y' : 'x';
      const line: Vec[] = [{ x: me.x, y: me.y }];
      for (const by of [1, -1]) {
        for (let i = 1; i <= move; i++) {
          const t = { x: 0, y: 0, [across]: me[across], [along]: me[along] + by * i } as Vec;
          if (!inBounds(t.x, t.y) || open[tileIndex(t.x, t.y)] === 1) break;
          line.push(t);
        }
      }
      melee(line);
      break;
    }
    case 'pirate':
    case 'miner':
      if (me.armed && me.nature !== 'blaster') shot();
      else if (me.nature === 'blaster') mark((t) => distance(me, t) <= range + move + 1);
      else melee(walk(move));
      break;
    case 'cannoneer':
      mark((t) => distance(me, t) <= range + 2);
      break;
    case 'burrower':
      mark((t) => distance(me, t) <= move + 2);
      break;
    case 'yeti':
      mark((t) => distance(me, t) <= range + move + 1);
      break;
    case 'ghost':
    case 'wasp': {
      const spots = flown(move, me.kind === 'ghost');
      mark((t) => spots.some((s) => rings(s, t) === 1));
      break;
    }
    case 'knight': {
      // Tired of being led about, he comes twice as far.
      const steps = (me.clock ?? 0) >= FOE.knight.patience ? move * 2 : me.nature === 'lancer' ? move - 1 : move;
      const to = walk(steps);
      melee(to);
      // Behind him, he first has to turn.
      if (me.nature === 'lancer') mark((t) => to.some((f) => rings(f, t) === 2 && (f.x === t.x || f.y === t.y || Math.abs(f.x - t.x) === Math.abs(f.y - t.y))));
      allTiles.forEach((t, i) => void (behind(me, t) && (zone[i] = 0)));
      break;
    }
    case 'armour':
      if (me.asleep) mark((t) => distance(me, t) <= FOE.armour.wakes);
      else mark((t) => walk(move).some((f) => rings(f, t) <= 2));
      break;
    case 'beetle': {
      const paths = walk(move).flatMap((f) => DIRS8.filter((d) => d.x && d.y).flatMap((d) => bounce(open, f, d, FOE.beetle.roll)));
      mark((t) => has(paths, t));
      melee([me]);
      break;
    }
    case 'vine':
      mark((t) => rings(me, t) <= range);
      break;
    case 'snapper':
      shot();
      break;
    case 'drone': {
      const spots = flown(move);
      mark((t) => spots.some((f) => distance(f, t) <= range && sees(state, f, t)));
    }
      break;
    case 'stoker':
      mark((t) => walk(move).some((f) => distance(f, t) <= range && sees(state, f, t)));
      break;
    case 'hammerer':
      if (me.trick === 'inner') mark((t) => rings(me, t) <= 3);
      else mark((t) => walk(move).some((f) => rings(f, t) <= 1));
      break;
    case 'thug':
      if (me.nature === 'bottler') shot();
      else melee(walk(move));
      break;
    case 'mummy':
      if (me.down) break;
      melee(walk(move));
      if (me.nature === 'binder' && (me.clock ?? FOE.mummy.winds) >= FOE.mummy.winds) shot();
      break;
    case 'scarabs':
      melee([...flown(move), me]);
      break;
    case 'statue':
      melee(walk(strides(state, me)));
      break;
    default:
      melee(walk(move));
  }
  return zone;
}

/** Those that need a turn to get ready for what they do from afar, and can at most lash out at whoever is beside them until then. */
export const slow = (e: Enemy): 'never' | 'beside' | null =>
  e.kind === 'brute' || e.kind === 'hammerer' || e.kind === 'stoker' || e.kind === 'armour' || e.kind === 'vine' || (e.kind === 'cinder' && e.nature !== 'trailer') ? 'never'
  : e.kind === 'cannoneer' || e.kind === 'burrower' || e.kind === 'yeti' || e.kind === 'beetle' || e.kind === 'cinder' || (e.kind === 'miner' && e.nature === 'blaster') ? 'beside'
  : null;

/** Damage from one direct hit, for the simulated players in the tests to judge danger by. */
export const directDamage = (e: Enemy): number =>
  e.kind === 'pirate' && !e.armed ? FOE.cutlass.damage : e.kind === 'miner' && !e.armed ? FOE.miner.fists : ENEMY[e.kind].damage;
