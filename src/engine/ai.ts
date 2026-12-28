import { CHARGE, ENEMY, GUARD, GRID_H, GRID_W, WEAPONS } from './balance';
import { blockedTiles, covers, cratesOnly, distance, distanceField, ground, inBounds, inCover, pathTo, patrolSteps, sees, strikes, tileIndex, unaware, UNREACHED } from './grid';
import { dice, mix } from './random';
import { burn, caught, explode, harmful, soak, touchFloor } from './hazards';
import { clearFallen, hurt } from './damage';
import { FOES, foeReach, slow, foeTurn, soften } from './foes';
import { closeHit, tidy, wound } from './tricks';
import { gunOf, topUp } from './upgrades';
import { isBoss, isHeavy } from './worlds';
import type { Enemy, FightState, GameEvent, Player, Vec } from './types';

/** Rounds a flanker may spend circling before it has to close in. */
const PATIENCE = 4;

/** Turns a marksman who was hit in the open spends on getting round the player's cover. */
const PUSH = 3;

/** True for the first few rounds after the players were noticed. */
const patient = (state: FightState) => state.round - (state.alertedAt ?? 1) < PATIENCE;

const standing = (state: FightState) => state.players.filter((p) => p.hp > 0);

/** Runs every enemy's turn, changing `state` in place. No randomness: the same state always plays out the same way. */
export function runEnemies(state: FightState, events: GameEvent[]): void {
  // A copy, because a brute can flatten its own side part-way through.
  for (const enemy of [...state.enemies]) {
    if (enemy.hp <= 0 || unaware(state, enemy)) continue;
    burn(state, enemy, events);
    soak(state, enemy, events);
    clearFallen(state, events);
    if (enemy.hp <= 0) continue;
    // The Commander sent it ahead of its turn, and the players have yet to see what it is about to do.
    if (enemy.windup && events.some((e) => e.type === 'windup' && e.id === enemy.id)) continue;
    takeTurn(state, enemy, events);
    if (standing(state).length === 0) return;
  }
}

/** What one enemy does with its turn. */
export function takeTurn(state: FightState, enemy: Enemy, events: GameEvent[]): void {
  if (FOES[enemy.kind]) {
    foeTurn({ state, me: enemy, events });
    strikeBack(state, enemy, events);
    return tidy(state, events);
  }
  if (enemy.windup) release(state, enemy, events);
  if (standing(state).length === 0 || enemy.hp <= 0) return;
  act(state, enemy, cratesOnly(state), events);
  strikeBack(state, enemy, events);
}

/** Enemies who have noticed nobody each take one step, never far from where they started. */
export function patrol(state: FightState, events: GameEvent[]): void {
  const steps: { id: string; to: Vec }[] = [];
  for (const enemy of state.enemies.filter((e) => unaware(state, e))) {
    const open = patrolSteps(state, enemy);
    if (!open.length) continue;
    // Looks aimless, but the same fight always plays out the same way.
    const to = open[dice(mix(state.round * 97 + enemy.number, tileIndex(enemy.post.x, enemy.post.y)))(open.length)]!;
    Object.assign(enemy, to);
    steps.push({ id: enemy.id, to });
  }
  if (steps.length) events.push({ type: 'patrol', steps });
}

/** Who an enemy is after, and how it means to get there. */
interface Plan {
  targets: Player[];
  target: Player;
  stunned: boolean;
  /** Everything solid, and ice. */
  open: Uint8Array;
  /** The same, plus whatever it has decided to walk round. */
  ways: Uint8Array;
  /** Walking distance to the target along those ways. */
  field: Uint8Array;
  blocked: Uint8Array;
  /** Tiles it is willing to end this turn on. */
  reach: Uint8Array;
  /** It got nowhere last turn, so now it has to. */
  bold: boolean;
}

function act(state: FightState, enemy: Enemy, crates: Uint8Array, events: GameEvent[]): void {
  const stats = ENEMY[enemy.kind];
  const targets = standing(state);
  const stunned = enemy.stunned;
  enemy.stunned = false;
  if (stunned) events.push({ type: 'stunned', id: enemy.id });
  // Only a brute, which cannot be shoved, gets up in time to do half of what it wanted.
  if (stunned && !stats.heavy) return;

  // Walking distance to each player, ignoring other units so a queue of enemies still advances.
  const open = ground(state);
  const at = tileIndex(enemy.x, enemy.y);
  let target = targets[0]!;
  let field = distanceField(target, open);
  for (const other of targets.slice(1)) {
    const f = distanceField(other, open);
    if (f[at]! < field[at]! || (f[at] === field[at] && other.hp < target.hp)) {
      target = other;
      field = f;
    }
  }

  const bold = enemy.waited;
  const blocked = blockedTiles(state, enemy);
  let ways = open;
  let cutOff = false;
  const fire = state.floor.filter(harmful).map((f) => tileIndex(f.x, f.y));
  /** Tries to find a way that avoids these tiles as well. */
  const round = (avoid: number[]): boolean => {
    const tiles = open.slice();
    for (const i of avoid) if (i !== at) tiles[i] = 1;
    const f = distanceField(target, tiles);
    if (f[at] === UNREACHED) return false;
    ways = tiles;
    field = f;
    return true;
  };
  const block = (tiles: number[]) => tiles.forEach((i) => (blocked[i] = 1));
  if (bold) {
    // Round everything if it can. If not, through the fire rather than waiting any longer.
    const allies = state.enemies.filter((e) => e !== enemy).map((e) => tileIndex(e.x, e.y));
    if (round([...allies, ...fire])) block(fire);
    else if (!round(allies) && round(fire)) block(fire);
  } else if (fire.length) {
    // With no way round, it stays out of the fire for one turn.
    cutOff = !round(fire);
    block(fire);
  }

  let reach = distanceField(enemy, blocked, stats.move);
  let careful = false;
  if ((enemy.nature === 'flanker' || enemy.nature === 'hunter') && targets.some((p) => p.aiming)) {
    // The clever ones go round anywhere a player is aiming. With no way round, they sometimes hang back
    // for a turn, but never two running, and some turns they simply risk it.
    const aimed = [...blocked.keys()].filter((i) => targets.some((p) => p.aiming && covers(state, p, p.aiming, tileAt(i), gunOf(p).range)));
    const dodging = blocked.slice();
    for (const i of aimed) dodging[i] = 1;
    const safe = distanceField(enemy, dodging, stats.move);
    const canAttack = (t: Vec) => (stats.weapon === 'gun' ? distance(t, target) <= WEAPONS.gun.range && sees(state, t, target) : strikes(open, t, target));
    careful = patient(state) && !bold && (state.round + enemy.number) % 2 === 0;
    if (careful || someTile(safe, canAttack)) reach = safe;
    if (careful) round([...aimed, ...fire]);
  }

  const before = field[at]!;
  const done = events.length;
  carryOut(state, enemy, crates, { targets, target, stunned, open, ways, field, blocked, reach, bold }, events);
  const acted = events.slice(done).some((e) => (e.type === 'attack' || e.type === 'windup' || e.type === 'burst') && e.id === enemy.id);
  const closer = field[tileIndex(enemy.x, enemy.y)]! < before;
  // Circling or working round cover is not being stuck, unless it had no choice, or has had long enough and still stood there.
  const clever = enemy.nature === 'flanker' || enemy.nature === 'hunter';
  const stood = !patient(state) && tileIndex(enemy.x, enemy.y) === at;
  enemy.waited = !stunned && !acted && !closer && (!clever || careful || cutOff || stood);
}

function carryOut(state: FightState, enemy: Enemy, crates: Uint8Array, plan: Plan, events: GameEvent[]): void {
  const { targets, target, stunned, open, ways, field, blocked, reach, bold } = plan;
  const stats = ENEMY[enemy.kind];
  const range = WEAPONS.gun.range;
  /** Returns false if someone's shot stopped it, which ends its turn. */
  const step = (score: (tile: Vec, walk: number) => number): boolean => {
    const best = bestTile(reach, field, score);
    return (best.x === enemy.x && best.y === enemy.y) || travel(state, enemy, pathTo(reach, best, blocked), events);
  };

  if (stats.weapon === 'gun') {
    if (stunned) return;
    // Moving and shooting are separate actions, as they are for players, and a trooper gets one a turn, except as below.
    const inSight = targets.filter((p) => distance(enemy, p) <= range && sees(state, enemy, p));
    const clear = inSight.filter((p) => !inCover(crates, enemy, p));
    const pool = enemy.nature === 'hunter' && clear.length ? clear : inSight;
    const victim = pool.length ? pool.reduce((a, b) => (distance(enemy, b) < distance(enemy, a) ? b : a)) : null;
    // A barrel beside a player is the better shot, as long as no ally is beside it too. One that only bursts is worth it if there is no clear shot.
    const barrel = state.barrels.find(
      (b) =>
        (b.leaves === 'fire' || !clear.length) &&
        distance(enemy, b) <= range &&
        sees(state, enemy, b) &&
        targets.some((p) => caught(state, b, p)) &&
        !state.enemies.some((e) => caught(state, b, e)),
    );
    if (barrel) {
      events.push({ type: 'burst', id: enemy.id, style: 'gun', x: barrel.x, y: barrel.y });
      explode(state, barrel, events);
      return;
    }
    const canShoot = (t: Vec) => distance(t, target) <= range && sees(state, t, target);
    const canSee = (t: Vec) => canShoot(t) && !inCover(crates, t, target);
    // Hit in the open by someone behind cover, a marksman is losing. Rather than trading shots he goes round that cover, firing as he moves.
    if (enemy.nature === 'marksman') {
      if (clear.length) delete enemy.pushing;
      else if (!enemy.pushing && isHit(enemy) && victim && !inCover(crates, victim, enemy)) enemy.pushing = PUSH;
      enemy.felt = enemy.hp;
    }
    const pushing = (enemy.pushing ?? 0) > 0;
    if (pushing && !--enemy.pushing!) delete enemy.pushing;
    if ((enemy.nature === 'hunter' || pushing) && !clear.length && (victim || !someTile(reach, canSee))) {
      // Keep working round the cover, even if it takes several turns. Shoot only if there is no way.
      const walks = distanceField(enemy, ways);
      let goal = -1;
      walks.forEach((cost, i) => {
        if (cost !== UNREACHED && cost < (walks[goal] ?? UNREACHED) && canSee(tileAt(i))) goal = i;
      });
      if (goal >= 0) {
        const toGoal = distanceField(tileAt(goal), ways);
        const from = { x: enemy.x, y: enemy.y };
        if (!step((tile) => -toGoal[tileIndex(tile.x, tile.y)]! * 10)) return;
        if (enemy.x !== from.x || enemy.y !== from.y) {
          // A shot from the hip does half damage, whether or not there is cover in the way.
          const seen = pushing && targets.find((p) => distance(enemy, p) <= range && sees(state, enemy, p));
          if (seen) events.push({ type: 'attack', id: enemy.id, style: 'gun', hit: wound(enemy, seen, stats.damage, true, 'shot'), hip: true });
          return;
        }
      }
    }
    if (victim) {
      const hit = wound(enemy, victim, stats.damage, inCover(crates, enemy, victim), 'shot');
      events.push({ type: 'attack', id: enemy.id, style: 'gun', hit });
      return;
    }
    step((tile, walk) => {
      if (!canShoot(tile)) return -walk * 10;
      const gap = Math.min(...targets.map((p) => distance(tile, p)));
      const covered = inCover(crates, target, tile) ? 30 : 0;
      if (enemy.nature === 'hunter') return 1000 + (canSee(tile) ? 100 : 0) + covered / 3 - Math.abs(gap - 3) * 6;
      return 1000 + covered - Math.max(0, 5 - gap) * 12;
    });
    return;
  }

  const allies = state.enemies.filter((e) => e !== enemy);
  // Circling is free for the first few rounds. After that every step must also close in, or a flanker could stay away for good.
  const closerThan = bold || !patient(state) ? field[tileIndex(enemy.x, enemy.y)]! : Infinity;
  // With nobody else to keep the player busy, circling only wastes time.
  const from = { x: enemy.x, y: enemy.y };
  let going: boolean;
  // Stunned, it has one action instead of two: attack if it can, otherwise move.
  if (stunned && targets.some((p) => strikes(open, enemy, p))) going = true;
  else if (enemy.nature === 'flanker' && allies.length) going = step(flank(enemy, target, closerThan, allies, crates, open, someTile(reach, (t) => strikes(open, t, target))));
  else if (enemy.kind === 'brute') going = step((tile, walk) => -walk * 10 + (strikes(open, tile, target) ? 30 : lane(tile, target, open) ? 25 : 0));
  else going = step((tile, walk) => (strikes(open, tile, target) ? 0 : -walk * 10));
  if (!going) return;
  if (stunned && !(from.x === enemy.x && from.y === enemy.y)) return;

  // The intended target first, then whoever else is close enough.
  const victim = [target, ...targets].find((p) => strikes(open, enemy, p));
  if (enemy.kind === 'brute') {
    const charge = victim ? null : lane(enemy, target, open);
    enemy.windup = victim ? smashTiles(enemy, victim) : charge;
    enemy.charging = charge !== null;
    if (enemy.windup) events.push({ type: 'windup', id: enemy.id, tiles: enemy.windup });
    return;
  }
  if (victim) events.push({ type: 'attack', id: enemy.id, style: 'bite', hit: closeHit(enemy, victim, stats.damage) });
}

/** Damage an enemy does. More in later worlds. */
export const mightOf = (enemy: Enemy) => ENEMY[enemy.kind].damage + (enemy.might ?? 0);

/** Whoever defends strikes back, if the attacker is still beside them, and with everything they have after a parry. */
function strikeBack(state: FightState, enemy: Enemy, events: GameEvent[]): void {
  const p = standing(state).find((q) => q.id === enemy.answered);
  delete enemy.answered;
  if (!p || enemy.hp <= 0 || enemy.burrowed || enemy.inside || !strikes(ground(state), p, enemy)) return;
  events.push({ type: 'attack', id: p.id, style: 'sword', hit: hurt(enemy, soften(enemy, p, p.parried === enemy.id ? p.stats.damage[p.melee] : GUARD.damage), false) });
  if (enemy.hp <= 0) topUp(p);
  clearFallen(state, events);
}

/** Walks a path one tile at a time, past anyone who is ready to fire. Returns false if a shot ended the enemy's turn. */
function travel(state: FightState, enemy: Enemy, path: Vec[], events: GameEvent[]): boolean {
  let from = 0;
  for (let i = 0; i < path.length; i++) {
    enemy.x = path[i]!.x;
    enemy.y = path[i]!.y;
    const shooter = watcher(state, enemy);
    if (!shooter) continue;
    events.push({ type: 'move', id: enemy.id, path: path.slice(from, i + 1) });
    touchFloor(state, enemy, path.slice(from, i + 1), events);
    from = i + 1;
    snap(state, shooter, enemy, events);
    clearFallen(state, events);
    // A brute shrugs it off and keeps coming.
    if (enemy.hp <= 0 || !isHeavy(enemy.kind)) return false;
  }
  if (from < path.length) {
    events.push({ type: 'move', id: enemy.id, path: path.slice(from) });
    touchFloor(state, enemy, path.slice(from), events);
  }
  if (enemy.hp <= 0) clearFallen(state, events);
  return enemy.hp > 0;
}

/** The first player ready to fire at this tile. */
export const watcher = (state: FightState, tile: Vec) =>
  standing(state).find((p) => p.aiming && p.ammo > 0 && covers(state, p, p.aiming, tile, gunOf(p).range));

/** One shot. Cover counts, as it does for any handgun. */
export function snap(state: FightState, shooter: Player, enemy: Enemy, events: GameEvent[]): void {
  shooter.ammo--;
  if (--shooter.snaps < 1 || !shooter.ammo) shooter.aiming = null;
  const { stats } = shooter;
  events.push({ type: 'snap', id: shooter.id, hit: hurt(enemy, soften(enemy, shooter, stats.ready[shooter.gun]), !stats.pierce && inCover(cratesOnly(state), shooter, enemy)) });
  if (enemy.hp <= 0) topUp(shooter);
}

/** Scores tiles by how far round the target they are from the rest of the pack. */
function flank(enemy: Enemy, target: Player, closerThan: number, allies: Enemy[], crates: Uint8Array, open: Uint8Array, canBite: boolean) {
  const px = allies.reduce((sum, e) => sum + e.x, 0) / allies.length - target.x;
  const py = allies.reduce((sum, e) => sum + e.y, 0) / allies.length - target.y;
  const length = Math.hypot(px, py) || 1;
  return (tile: Vec, walk: number): number => {
    const dx = tile.x - target.x;
    const dy = tile.y - target.y;
    if (canBite) return strikes(open, tile, target) ? 1000 - ((dx * px + dy * py) / length) * 20 : 0;
    if (walk >= closerThan) return -1000 - walk * 10;
    const sideways = Math.min(4, Math.abs(dx * py - dy * px) / length);
    return -walk * 4 + sideways * 6 + (inCover(crates, target, tile) ? 12 : 0) + (tile.x === enemy.x && tile.y === enemy.y ? -8 : 0);
  };
}

const isHit = (enemy: Enemy) => enemy.hp < (enemy.felt ?? enemy.maxHp);

const tileAt = (i: number): Vec => ({ x: i % GRID_W, y: Math.floor(i / GRID_W) });

function someTile(reach: Uint8Array, test: (tile: Vec) => boolean): boolean {
  return reach.some((cost, i) => cost !== UNREACHED && test(tileAt(i)));
}

/** The reachable tile with the highest score. Shorter walks win ties. */
function bestTile(reach: Uint8Array, field: Uint8Array, score: (tile: Vec, walk: number) => number): Vec {
  let best: Vec = { x: 0, y: 0 };
  let bestScore = -Infinity;
  reach.forEach((cost, i) => {
    if (cost === UNREACHED) return;
    const tile = tileAt(i);
    const value = score(tile, field[i]!) - cost;
    if (value > bestScore) {
      bestScore = value;
      best = tile;
    }
  });
  return best;
}

/** The tile the brute faces and the two beside it. On a diagonal, that wraps round its corner. */
function smashTiles(brute: Vec, target: Vec): Vec[] {
  const dx = target.x - brute.x;
  const dy = target.y - brute.y;
  const sides =
    dx && dy
      ? [{ x: target.x, y: brute.y }, { x: brute.x, y: target.y }]
      : [{ x: target.x + dy, y: target.y + dx }, { x: target.x - dy, y: target.y - dx }];
  return [{ x: target.x, y: target.y }, ...sides].filter((t) => inBounds(t.x, t.y));
}

/** The straight line a brute would charge down to reach `target`, or null if there is none. */
function lane(from: Vec, target: Vec, open: Uint8Array): Vec[] | null {
  const gap = distance(from, target);
  if (gap < 2 || gap > CHARGE || (from.x !== target.x && from.y !== target.y)) return null;
  const dx = Math.sign(target.x - from.x);
  const dy = Math.sign(target.y - from.y);
  const tiles: Vec[] = [];
  // The line runs on past the target, so backing straight away is no escape.
  for (let i = 1; i <= CHARGE; i++) {
    const t = { x: from.x + dx * i, y: from.y + dy * i };
    if (!inBounds(t.x, t.y) || open[tileIndex(t.x, t.y)] === 1) break;
    tiles.push(t);
  }
  return tiles.length >= gap ? tiles : null;
}

/** Lands the smash or charge from last turn. It hits everyone on those tiles, other enemies included. */
function release(state: FightState, brute: Enemy, events: GameEvent[]): void {
  const tiles = brute.windup!;
  brute.windup = null;
  // Anyone who will still be there after the hit stops a charge.
  const inWay = [...state.players, ...state.enemies.filter((e) => e !== brute && e.hp > mightOf(brute))];
  const stop = tiles.findIndex((t) => inWay.some((u) => u.x === t.x && u.y === t.y));
  const path = stop < 0 ? tiles : tiles.slice(0, stop);
  const strike = (on: Vec[]) =>
    [...standing(state), ...state.enemies.filter((e) => e !== brute && e.hp > 0)]
      .filter((u) => on.some((t) => t.x === u.x && t.y === u.y))
      .map((u) => (u.kind === 'player' ? wound(brute, u, ENEMY.brute.damage) : hurt(u, mightOf(brute), false)));

  if (!brute.charging) {
    events.push({ type: 'smash', id: brute.id, tiles, hits: strike(tiles) });
    for (const t of tiles) setOff(state, t, events);
  } else {
    // Read before it moves: what the charge runs into, if the lane was cut short and nobody stops it.
    const far = tiles.length + 1;
    const next = { x: brute.x + (tiles[0]!.x - brute.x) * far, y: brute.y + (tiles[0]!.y - brute.y) * far };
    brute.charging = false;
    let from = 0;
    for (let i = 0; i < path.length; i++) {
      brute.x = path[i]!.x;
      brute.y = path[i]!.y;
      // Shot as it enters someone's line of fire, the same as when it walks. Only dying stops it.
      const shooter = watcher(state, brute);
      if (!shooter) continue;
      const run = path.slice(from, i + 1);
      events.push({ type: 'charge', id: brute.id, path: run, hits: strike(run), done: false });
      touchFloor(state, brute, run, events);
      from = i + 1;
      snap(state, shooter, brute, events);
      if (brute.hp <= 0) return clearFallen(state, events);
    }
    // Everyone in the rest of the lane is hit, including those behind whoever stopped it.
    events.push({ type: 'charge', id: brute.id, path: path.slice(from), hits: strike(tiles.slice(from)), done: true });
    touchFloor(state, brute, path.slice(from), events);
    if (stop < 0 && tiles.length < CHARGE) setOff(state, next, events);
  }
  clearFallen(state, events);
}

/** Whatever a brute runs into or lands on, it hits hard enough to set off a barrel. */
function setOff(state: FightState, tile: Vec, events: GameEvent[]): void {
  const barrel = state.barrels.find((b) => b.x === tile.x && b.y === tile.y);
  if (barrel) explode(state, barrel, events);
}

/**
 * Every tile an enemy could attack on its next turn, whatever it decides to do. This is only its reach:
 * it says nothing about its plans. For a brute, these are the tiles it could ready a smash on.
 * Other enemies and barrels are not treated as in the way: those that act first may move, or blow one up.
 */
export function threatened(state: FightState, enemy: Enemy): Uint8Array {
  const zone = reachOf(state, enemy);
  // What it is ready for already.
  for (const t of enemy.windup ?? []) zone[tileIndex(t.x, t.y)] = 1;
  return zone;
}
function reachOf(state: FightState, enemy: Enemy): Uint8Array {
  const special = foeReach(state, enemy);
  if (special) return special;
  const { move, weapon } = ENEMY[enemy.kind];
  const zone = new Uint8Array(GRID_W * GRID_H);
  const crates = cratesOnly(state);
  const cleared = { ...state, enemies: [], barrels: [] };
  const open = ground(cleared);
  // Shooting takes the whole turn, so a gun reaches only from where it stands, unless its owner may fire as he moves.
  const mobile = enemy.nature === 'marksman' && !enemy.stunned && (isHit(enemy) || enemy.pushing || enemy.burning);
  const reach = WEAPONS[weapon].melee || mobile ? distanceField(enemy, blockedTiles(cleared), move) : null;
  zone.forEach((_, i) => {
    const tile = tileAt(i);
    if (crates[i]) return;
    const hit = mobile ? someTile(reach!, (t) => distance(t, tile) <= WEAPONS.gun.range && sees(state, t, tile)) : reach ? someTile(reach, (t) => strikes(open, t, tile)) : distance(enemy, tile) <= WEAPONS.gun.range && sees(state, enemy, tile);
    if (hit) zone[i] = 1;
  });
  return zone;
}

/**
 * Of those tiles, the ones where it could hit somebody on its very next turn. On the others it can only get ready to, which
 * leaves a turn to get away. Like the rest this is about what it is able to do, and never about what it will do.
 */
export function strikesNow(state: FightState, enemy: Enemy): Uint8Array {
  const zone = threatened(state, enemy);
  const how = slow(enemy);
  if (!how && !isBoss(enemy.kind)) return zone;
  const now = how ? new Uint8Array(zone.length) : foeReach(state, enemy, true)!;
  const open = ground({ ...state, enemies: [], barrels: [] });
  // A beetle ends its roll somewhere else, and can still use its horn there.
  const from = enemy.kind === 'beetle' && enemy.windup ? [enemy, ...enemy.windup] : [enemy];
  if (how === 'beside' && !enemy.burrowed) zone.forEach((_, i) => from.some((f) => strikes(open, f, tileAt(i))) && (now[i] = 1));
  for (const t of enemy.windup ?? []) now[tileIndex(t.x, t.y)] = 1;
  return now;
}
