import { ENEMY, GRID_H, GRID_W, WEAPONS } from './balance';
import { blockedTiles, cratesOnly, distance, distanceField, inBounds, inCover, pathTo, tileIndex, UNREACHED } from './grid';
import { hurt } from './damage';
import type { Enemy, FightState, GameEvent, Player, Vec } from './types';

const standing = (state: FightState) => state.players.filter((p) => p.hp > 0);

/** Runs every enemy's turn, changing `state` in place. No randomness, so it can also be used to preview. */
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
  const shooter = stats.weapon === 'gun';

  // Moving and shooting are separate actions, as they are for players. A trooper gets one a turn, so
  // stepping out of its range always buys a turn and it never has to be the first target.
  if (shooter && targets.some((p) => distance(enemy, p) <= range)) {
    const victim = targets.reduce((a, b) => (distance(enemy, b) < distance(enemy, a) ? b : a));
    const hit = hurt(victim, stats.damage, inCover(crates, enemy, victim));
    events.push({ type: 'attack', id: enemy.id, style: 'gun', hit });
    return;
  }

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
  let best: Vec = { x: enemy.x, y: enemy.y };
  let bestScore = -Infinity;
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const i = tileIndex(x, y);
      const cost = reach[i]!;
      if (cost === UNREACHED) continue;
      const tile = { x, y };
      const score =
        enemy.kind === 'trooper'
          ? trooperScore(tile, target, targets, field[i]!, crates, range)
          : -field[i]! * 10;
      if (score - cost > bestScore) {
        bestScore = score - cost;
        best = tile;
      }
    }
  }

  if (best.x !== enemy.x || best.y !== enemy.y) {
    events.push({ type: 'move', id: enemy.id, path: pathTo(reach, best) });
    enemy.x = best.x;
    enemy.y = best.y;
  }

  if (shooter) return;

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

function trooperScore(
  tile: Vec,
  target: Player,
  players: Player[],
  walk: number,
  crates: Uint8Array,
  range: number,
): number {
  const gap = distance(tile, target);
  if (gap > range) return -walk * 10;
  const nearest = Math.min(...players.map((p) => distance(tile, p)));
  return 1000 + (inCover(crates, target, tile) ? 30 : 0) - Math.max(0, 5 - nearest) * 12;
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
