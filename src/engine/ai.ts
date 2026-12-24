import { ENEMY, GRID_W, WEAPONS } from './balance';
import { blockedTiles, cratesOnly, distance, distanceField, inBounds, inCover, pathTo, tileIndex, UNREACHED } from './grid';
import { hurt } from './damage';
import type { Enemy, FightState, GameEvent, Player, Vec } from './types';

/** Rounds a flanker may spend circling before it has to close in. */
const PATIENCE = 4;

const standing = (state: FightState) => state.players.filter((p) => p.hp > 0);

/** Runs every enemy's turn, changing `state` in place. No randomness: the same state always plays out the same way. */
export function runEnemies(state: FightState, events: GameEvent[]): void {
  const crates = cratesOnly(state);
  for (const enemy of state.enemies) {
    if (standing(state).length === 0) return;
    if (enemy.kind === 'brute' && enemy.windup) smash(state, enemy, events);
    else act(state, enemy, crates, events);
  }
}

function act(state: FightState, enemy: Enemy, crates: Uint8Array, events: GameEvent[]): void {
  const stats = ENEMY[enemy.kind];
  const range = WEAPONS[stats.weapon].range;
  const targets = standing(state);

  // Walking distance to each player, ignoring other units so a queue of enemies still advances.
  let target = targets[0]!;
  let field = distanceField(target, crates);
  for (const other of targets.slice(1)) {
    const f = distanceField(other, crates);
    const at = tileIndex(enemy.x, enemy.y);
    if (f[at]! < field[at]! || (f[at] === field[at] && other.hp < target.hp)) {
      target = other;
      field = f;
    }
  }

  const reach = distanceField(enemy, blockedTiles(state, enemy), stats.move);
  const step = (score: (tile: Vec, walk: number) => number) => {
    const best = bestTile(reach, field, score);
    if (best.x === enemy.x && best.y === enemy.y) return;
    events.push({ type: 'move', id: enemy.id, path: pathTo(reach, best) });
    enemy.x = best.x;
    enemy.y = best.y;
  };

  if (stats.weapon === 'gun') {
    // Moving and shooting are separate actions, as they are for players, and a trooper gets one a turn.
    const inSight = targets.filter((p) => distance(enemy, p) <= range);
    const clear = inSight.filter((p) => !inCover(crates, enemy, p));
    const pool = enemy.nature === 'hunter' && clear.length ? clear : inSight;
    const victim = pool.length ? pool.reduce((a, b) => (distance(enemy, b) < distance(enemy, a) ? b : a)) : null;
    const canShoot = (t: Vec) => distance(t, target) <= range;
    const canSee = (t: Vec) => canShoot(t) && !inCover(crates, t, target);
    if (victim && enemy.nature === 'hunter' && !clear.length) {
      // Keep working round the cover, even if it takes several turns. Shoot only if there is no way.
      const walks = distanceField(enemy, crates);
      let goal = -1;
      walks.forEach((cost, i) => {
        if (cost !== UNREACHED && cost < (walks[goal] ?? UNREACHED) && canSee(tileAt(i))) goal = i;
      });
      if (goal >= 0) {
        const toGoal = distanceField(tileAt(goal), crates);
        const from = { x: enemy.x, y: enemy.y };
        step((tile) => -toGoal[tileIndex(tile.x, tile.y)]! * 10);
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
  const closerThan = state.round > PATIENCE ? field[tileIndex(enemy.x, enemy.y)]! : Infinity;
  // With nobody else to keep the player busy, circling only wastes time.
  if (enemy.nature === 'flanker' && allies.length) step(flank(enemy, target, closerThan, allies, crates, someTile(reach, (t) => distance(t, target) === 1)));
  else step((_tile, walk) => -walk * 10);

  // The intended target first, then whoever else is close enough.
  const victim = [target, ...targets].find((p) => distance(enemy, p) <= range);
  if (!victim) return;
  if (enemy.kind === 'brute') {
    enemy.windup = smashTiles(enemy, victim);
    events.push({ type: 'windup', id: enemy.id, tiles: enemy.windup });
    return;
  }
  events.push({ type: 'attack', id: enemy.id, style: 'bite', hit: hurt(victim, stats.damage, false) });
}

/** Scores tiles by how far round the target they are from the rest of the pack. */
function flank(enemy: Enemy, target: Player, closerThan: number, allies: Enemy[], crates: Uint8Array, canBite: boolean) {
  const px = allies.reduce((sum, e) => sum + e.x, 0) / allies.length - target.x;
  const py = allies.reduce((sum, e) => sum + e.y, 0) / allies.length - target.y;
  const length = Math.hypot(px, py) || 1;
  return (tile: Vec, walk: number): number => {
    const dx = tile.x - target.x;
    const dy = tile.y - target.y;
    if (canBite) return distance(tile, target) === 1 ? 1000 - ((dx * px + dy * py) / length) * 20 : 0;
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

/** The tile the brute faces and the two beside it. */
function smashTiles(brute: Vec, target: Vec): Vec[] {
  const dx = target.x - brute.x;
  const dy = target.y - brute.y;
  return [
    { x: target.x, y: target.y },
    { x: target.x + dy, y: target.y + dx },
    { x: target.x - dy, y: target.y - dx },
  ].filter((t) => inBounds(t.x, t.y));
}

function smash(state: FightState, brute: Enemy, events: GameEvent[]): void {
  const tiles = brute.windup!;
  brute.windup = null;
  const hits = standing(state)
    .filter((p) => tiles.some((t) => t.x === p.x && t.y === p.y))
    .map((p) => hurt(p, ENEMY.brute.damage, false));
  events.push({ type: 'smash', id: brute.id, tiles, hits });
}
