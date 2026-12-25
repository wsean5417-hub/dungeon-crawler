import { CHARGE, ENEMY, GRID_H, GRID_W, READY, WEAPONS } from './balance';
import { blockedTiles, cone, cratesOnly, distance, distanceField, ground, inBounds, inCover, pathTo, patrolSteps, sees, tileIndex, touching, UNREACHED } from './grid';
import { dice, mix } from './random';
import { burn, caught, explode, touchFloor } from './hazards';
import { clearFallen, hurt } from './damage';
import type { Enemy, FightState, GameEvent, Player, Vec } from './types';

/** Rounds a flanker may spend circling before it has to close in. */
const PATIENCE = 4;

/** True for the first few rounds after the players were noticed. */
const patient = (state: FightState) => state.round - (state.alertedAt ?? 1) < PATIENCE;

const standing = (state: FightState) => state.players.filter((p) => p.hp > 0);

/** Runs every enemy's turn, changing `state` in place. No randomness: the same state always plays out the same way. */
export function runEnemies(state: FightState, events: GameEvent[]): void {
  const crates = cratesOnly(state);
  // A copy, because a brute can flatten its own side part-way through.
  for (const enemy of [...state.enemies]) {
    if (enemy.hp <= 0) continue;
    burn(state, enemy, events);
    clearFallen(state, events);
    if (enemy.hp <= 0) continue;
    if (enemy.windup) release(state, enemy, events);
    if (standing(state).length === 0) return;
    if (enemy.hp <= 0) continue;
    const gap = () => Math.min(...standing(state).map((p) => distance(enemy, p)));
    const before = gap();
    act(state, enemy, crates, events);
    // Pacing about out of reach is still holding back. Coming closer another way is not.
    if (gap() < before) enemy.waited = false;
  }
}

/** Enemies who have noticed nobody each take one step, never far from where they started. */
export function patrol(state: FightState, events: GameEvent[]): void {
  const steps: { id: string; to: Vec }[] = [];
  for (const enemy of state.enemies) {
    const open = patrolSteps(state, enemy);
    if (!open.length) continue;
    // Looks aimless, but the same fight always plays out the same way.
    const to = open[dice(mix(state.round * 97 + enemy.number, tileIndex(enemy.post.x, enemy.post.y)))(open.length)]!;
    Object.assign(enemy, to);
    steps.push({ id: enemy.id, to });
  }
  if (steps.length) events.push({ type: 'patrol', steps });
}

function act(state: FightState, enemy: Enemy, crates: Uint8Array, events: GameEvent[]): void {
  const stats = ENEMY[enemy.kind];
  const range = WEAPONS.gun.range;
  const targets = standing(state);
  const stunned = enemy.stunned;
  enemy.stunned = false;
  if (stunned) events.push({ type: 'stunned', id: enemy.id });

  // Walking distance to each player, ignoring other units so a queue of enemies still advances.
  const open = ground(state);
  let target = targets[0]!;
  let field = distanceField(target, open);
  for (const other of targets.slice(1)) {
    const f = distanceField(other, open);
    const at = tileIndex(enemy.x, enemy.y);
    if (f[at]! < field[at]! || (f[at] === field[at] && other.hp < target.hp)) {
      target = other;
      field = f;
    }
  }

  const blocked = blockedTiles(state, enemy);
  // Nobody walks into fire. It goes out soon enough.
  for (const f of state.floor) if (f.kind === 'fire') blocked[tileIndex(f.x, f.y)] = 1;
  let reach = distanceField(enemy, blocked, stats.move);
  const held = enemy.waited;
  enemy.waited = false;
  if ((enemy.nature === 'flanker' || enemy.nature === 'hunter') && targets.some((p) => p.aiming)) {
    // The clever ones go round anywhere a player is aiming. With no way round, they sometimes hang back
    // for a turn, but never two running, and some turns they simply risk it.
    const dodging = blocked.slice();
    for (const p of targets) if (p.aiming) for (const t of cone(state, p, p.aiming)) dodging[tileIndex(t.x, t.y)] = 1;
    const safe = distanceField(enemy, dodging, stats.move);
    const canAttack = (t: Vec) => (stats.weapon === 'gun' ? distance(t, target) <= range && sees(state, t, target) : touching(t, target));
    const careful = patient(state) && !held && (state.round + enemy.number) % 2 === 0;
    if (careful || someTile(safe, canAttack)) reach = safe;
    enemy.waited = careful;
  }
  /** Returns false if someone's shot stopped it, which ends its turn. */
  const step = (score: (tile: Vec, walk: number) => number): boolean => {
    const best = bestTile(reach, field, score);
    return (best.x === enemy.x && best.y === enemy.y) || travel(state, enemy, pathTo(reach, best, blocked), events);
  };

  if (stats.weapon === 'gun') {
    if (stunned) return;
    // Moving and shooting are separate actions, as they are for players, and a trooper gets one a turn.
    const inSight = targets.filter((p) => distance(enemy, p) <= range && sees(state, enemy, p));
    const clear = inSight.filter((p) => !inCover(crates, enemy, p));
    const pool = enemy.nature === 'hunter' && clear.length ? clear : inSight;
    const victim = pool.length ? pool.reduce((a, b) => (distance(enemy, b) < distance(enemy, a) ? b : a)) : null;
    // A barrel beside a player is the better shot, as long as no ally is beside it too.
    const barrel = state.barrels.find(
      (b) =>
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
    if (enemy.nature === 'hunter' && !clear.length && (victim || !someTile(reach, canSee))) {
      // Keep working round the cover, even if it takes several turns. Shoot only if there is no way.
      const walks = distanceField(enemy, open);
      let goal = -1;
      walks.forEach((cost, i) => {
        if (cost !== UNREACHED && cost < (walks[goal] ?? UNREACHED) && canSee(tileAt(i))) goal = i;
      });
      if (goal >= 0) {
        const toGoal = distanceField(tileAt(goal), open);
        const from = { x: enemy.x, y: enemy.y };
        if (!step((tile) => -toGoal[tileIndex(tile.x, tile.y)]! * 10)) return;
        if (enemy.x !== from.x || enemy.y !== from.y) return;
      }
    }
    if (victim) {
      const hit = hurt(victim, stats.damage, inCover(crates, enemy, victim));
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
  const closerThan = !patient(state) ? field[tileIndex(enemy.x, enemy.y)]! : Infinity;
  // With nobody else to keep the player busy, circling only wastes time.
  const from = { x: enemy.x, y: enemy.y };
  let going: boolean;
  // Stunned, it has one action instead of two: attack if it can, otherwise move.
  if (stunned && targets.some((p) => touching(enemy, p))) going = true;
  else if (enemy.nature === 'flanker' && allies.length) going = step(flank(enemy, target, closerThan, allies, crates, someTile(reach, (t) => touching(t, target))));
  else if (enemy.kind === 'brute') going = step((tile, walk) => -walk * 10 + (touching(tile, target) ? 30 : lane(tile, target, open) ? 25 : 0));
  else going = step((tile, walk) => (touching(tile, target) ? 0 : -walk * 10));
  if (!going) return;
  if (stunned && !(from.x === enemy.x && from.y === enemy.y)) return;

  // The intended target first, then whoever else is close enough.
  const victim = [target, ...targets].find((p) => touching(enemy, p));
  if (enemy.kind === 'brute') {
    const charge = victim ? null : lane(enemy, target, open);
    enemy.windup = victim ? smashTiles(enemy, victim) : charge;
    enemy.charging = charge !== null;
    if (enemy.windup) events.push({ type: 'windup', id: enemy.id, tiles: enemy.windup });
    return;
  }
  if (victim) events.push({ type: 'attack', id: enemy.id, style: 'bite', hit: hurt(victim, stats.damage, false) });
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
    if (enemy.hp <= 0 || enemy.kind !== 'brute') return false;
  }
  if (from < path.length) {
    events.push({ type: 'move', id: enemy.id, path: path.slice(from) });
    touchFloor(state, enemy, path.slice(from), events);
  }
  return true;
}

/** The first player ready to fire at this tile. */
const watcher = (state: FightState, tile: Vec) =>
  standing(state).find((p) => p.aiming && p.ammo > 0 && cone(state, p, p.aiming).some((t) => t.x === tile.x && t.y === tile.y));

/** One shot. Cover counts, as it does for any handgun. */
function snap(state: FightState, shooter: Player, enemy: Enemy, events: GameEvent[]): void {
  shooter.ammo--;
  shooter.aiming = null;
  events.push({ type: 'snap', id: shooter.id, hit: hurt(enemy, READY.damage, inCover(cratesOnly(state), shooter, enemy)) });
}

/** Scores tiles by how far round the target they are from the rest of the pack. */
function flank(enemy: Enemy, target: Player, closerThan: number, allies: Enemy[], crates: Uint8Array, canBite: boolean) {
  const px = allies.reduce((sum, e) => sum + e.x, 0) / allies.length - target.x;
  const py = allies.reduce((sum, e) => sum + e.y, 0) / allies.length - target.y;
  const length = Math.hypot(px, py) || 1;
  return (tile: Vec, walk: number): number => {
    const dx = tile.x - target.x;
    const dy = tile.y - target.y;
    if (canBite) return touching(tile, target) ? 1000 - ((dx * px + dy * py) / length) * 20 : 0;
    if (walk >= closerThan) return -1000 - walk * 10;
    const sideways = Math.min(4, Math.abs(dx * py - dy * px) / length);
    return -walk * 4 + sideways * 6 + (inCover(crates, target, tile) ? 12 : 0) + (tile.x === enemy.x && tile.y === enemy.y ? -8 : 0);
  };
}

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
  const inWay = [...state.players, ...state.enemies.filter((e) => e !== brute && e.hp > ENEMY.brute.damage)];
  const stop = tiles.findIndex((t) => inWay.some((u) => u.x === t.x && u.y === t.y));
  const path = stop < 0 ? tiles : tiles.slice(0, stop);
  const strike = (on: Vec[]) =>
    [...standing(state), ...state.enemies.filter((e) => e !== brute && e.hp > 0)]
      .filter((u) => on.some((t) => t.x === u.x && t.y === u.y))
      .map((u) => hurt(u, ENEMY.brute.damage, false));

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
 * Other enemies are not treated as in the way, because those that act first may move and open a path.
 */
export function threatened(state: FightState, enemy: Enemy): Uint8Array {
  const { move, weapon } = ENEMY[enemy.kind];
  const zone = new Uint8Array(GRID_W * GRID_H);
  const crates = cratesOnly(state);
  // Shooting takes the whole turn, so a gun reaches only from where it stands.
  const reach = WEAPONS[weapon].melee ? distanceField(enemy, blockedTiles({ ...state, enemies: [] }), move) : null;
  zone.forEach((_, i) => {
    const tile = tileAt(i);
    if (crates[i]) return;
    const hit = reach ? someTile(reach, (t) => touching(t, tile)) : distance(enemy, tile) <= WEAPONS.gun.range && sees(state, enemy, tile);
    if (hit) zone[i] = 1;
  });
  return zone;
}
