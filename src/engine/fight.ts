import { patrol, runEnemies } from './ai';
import { BARREL, MED_CELL, PLAYER, SHOVE, WEAPONS } from './balance';
import { clearFallen, finalDamage, hurt } from './damage';
import { trackGoal } from './goals';
import { locked, solve } from './puzzle';
import { burn, explode, fadeFires, touchFloor } from './hazards';
import { blockedTiles, cratesOnly, distance, distanceField, ground, heading, inBounds, inCover, inRoom, noticed, pathTo, pinched, sees, strikes, tileIndex, touching, UNREACHED } from './grid';
import type { Barrel, Enemy, Exit, FightState, GameEvent, Hit, Player, Result, Vec, Weapon } from './types';

const fail = (reason: string): Result => ({ ok: false, reason });

/** Copies everything an action can change. Crates never change, and lists of barrels and floor are only ever replaced, so they are shared. */
export function cloneState(state: FightState): FightState {
  return {
    ...state,
    players: state.players.map((p) => ({ ...p })),
    enemies: state.enemies.map((e) => ({ ...e })),
    pickups: state.pickups.slice(),
    undo: state.undo.slice(),
  };
}

/** Damage an attack would do, or the reason it is not possible. */
export function previewAttack(
  state: FightState,
  player: Player,
  target: Enemy | Barrel,
  weapon: Weapon,
): { ok: true; damage: number; cover: boolean } | { ok: false; reason: string } {
  if (player.ap < 1 && state.status !== 'exploring') return { ok: false, reason: 'No actions left' };
  const gap = distance(player, target);
  const barrel = 'leaves' in target;
  if (weapon === 'sword') {
    const why = outOfReach(state, player, target);
    if (why) return { ok: false, reason: why };
    return { ok: true, damage: barrel ? BARREL.damage : PLAYER.swordDamage, cover: false };
  }
  if (player.ammo < 1) return { ok: false, reason: 'Reload first' };
  if (gap > WEAPONS.gun.range) return { ok: false, reason: `${gap} tiles away, reaches ${WEAPONS.gun.range}` };
  if (!sees(state, player, target)) return { ok: false, reason: 'No clear shot' };
  if (barrel) return { ok: true, damage: BARREL.damage, cover: false };
  const cover = inCover(cratesOnly(state), player, target);
  return { ok: true, damage: finalDamage(WEAPONS.gun.damage, cover, false), cover };
}

/** Why a melee attack cannot reach, or null if it can. */
function outOfReach(state: FightState, from: Vec, to: Vec): string | null {
  if (!touching(from, to)) return 'Too far';
  return strikes(ground(state), from, to) ? null : 'Crates in the way';
}

/** Steps to every tile this player can move to with one action. */
export function moveField(state: FightState, player: Player): Uint8Array {
  return distanceField(player, blockedTiles(state, player), PLAYER.move);
}

/**
 * The only way to change a fight. `action` is typed as unknown on purpose: once there is a server it
 * will come from other people's browsers, so nothing about it is trusted. `state` is never modified.
 */
export function applyAction(state: FightState, playerId: string, action: unknown): Result {
  const result = carryOut(state, playerId, action);
  if (result.ok && state.status === 'fighting') trackGoal(result.state, result.events);
  return result;
}

function carryOut(state: FightState, playerId: string, action: unknown): Result {
  if (state.status === 'left' || state.status === 'lost') return fail('The fight is over');
  if (typeof action !== 'object' || action === null) return fail('Unknown action');
  const a = action as Record<string, unknown>;

  const next = cloneState(state);
  const player = next.players.find((p) => p.id === playerId);
  if (!player) return fail('Unknown player');
  if (player.hp <= 0) return fail('You are down');
  if (player.ended) return fail('You have ended your turn');

  const events: GameEvent[] = [];
  if (state.status === 'exploring') return explore(next, player, a, events);

  if (a.type === 'undo') {
    const last = next.undo.at(-1);
    if (last?.id !== playerId) return fail('Nothing to undo');
    next.undo.pop();
    player.x = last.x;
    player.y = last.y;
    player.ap++;
    events.push({ type: 'undo', id: player.id, x: last.x, y: last.y });
    return { ok: true, state: next, events };
  }

  if (a.type === 'end') {
    player.ended = true;
    next.undo = [];
    if (next.players.every((p) => p.ended || p.hp <= 0)) enemyPhase(next, events);
    return { ok: true, state: next, events };
  }

  // Changing your mind about where to aim is free.
  if (player.ap < 1 && !(a.type === 'aim' && player.aiming)) return fail('No actions left');

  switch (a.type) {
    case 'move': {
      const { x, y } = player;
      const reason = walk(next, player, a, events);
      if (reason) return fail(reason);
      // Using a med cell clears the list, because it cannot be put back.
      if (events.length === 1) next.undo.push({ id: player.id, x, y });
      else next.undo = [];
      // Being seen cannot be undone either, or players could peek.
      const path = (events[0] as { path: Vec[] }).path;
      const seen = noticed(next);
      if (path.some((t) => seen[tileIndex(t.x, t.y)])) alert(next, events);
      break;
    }
    case 'attack': {
      if (a.weapon !== 'sword' && a.weapon !== 'gun') return fail('Unknown weapon');
      const target = [...next.enemies, ...next.barrels].find((t) => t.id === a.target);
      if (!target) return fail('Unknown target');
      const preview = previewAttack(next, player, target, a.weapon);
      if (!preview.ok) return preview;
      alert(next, events);
      if (a.weapon === 'gun' && --player.ammo === 0) player.aiming = null;
      if ('leaves' in target) {
        events.push({ type: 'burst', id: player.id, style: a.weapon, x: target.x, y: target.y });
        explode(next, target, events);
      } else {
        const hit = hurt(target, a.weapon === 'sword' ? PLAYER.swordDamage : WEAPONS.gun.damage, preview.cover);
        events.push({ type: 'attack', id: player.id, style: a.weapon, hit });
      }
      reward(next, player, events);
      next.undo = [];
      break;
    }
    case 'shove': {
      const enemy = next.enemies.find((e) => e.id === a.target);
      if (!enemy) return fail('Unknown target');
      const reason = cannotShove(next, player, enemy);
      if (reason) return fail(reason);
      alert(next, events);
      shove(next, player, enemy, events);
      reward(next, player, events);
      next.undo = [];
      break;
    }
    case 'reload':
      if (player.ammo >= WEAPONS.gun.clip) return fail('Already loaded');
      player.ammo = WEAPONS.gun.clip;
      events.push({ type: 'reload', id: player.id });
      next.undo = [];
      break;
    case 'defend':
      if (player.defending) return fail('Already defending');
      player.defending = true;
      events.push({ type: 'defend', id: player.id });
      next.undo = [];
      break;
    case 'aim': {
      const { x, y } = a;
      if (!Number.isInteger(x) || !Number.isInteger(y) || !inRoom(next, x as number, y as number)) return fail('Not a tile');
      const dir = heading(player, { x: x as number, y: y as number });
      if (!dir.x && !dir.y) return fail('Pick another tile');
      if (player.ammo < 1) return fail('Reload first');
      if (player.aiming?.x === dir.x && player.aiming.y === dir.y) return fail('Already aiming there');
      if (player.aiming) player.ap++;
      player.aiming = dir;
      events.push({ type: 'aim', id: player.id, dir });
      next.undo = [];
      break;
    }
    default:
      return fail('Unknown action');
  }

  player.ap--;
  // A barrel can take its own side down with it.
  if (next.players.every((p) => p.hp <= 0)) lose(next, events);
  else if (next.enemies.length === 0) clearRoom(next, events);
  else if (next.players.every((p) => p.ended || p.hp <= 0)) enemyPhase(next, events);
  return { ok: true, state: next, events };
}

/** Finishing an enemy costs nothing, so good set-ups chain together. One action never earns more than itself back. */
function reward(state: FightState, player: Player, events: GameEvent[]): void {
  const before = state.enemies.length;
  clearFallen(state, events);
  if (state.enemies.length === before || !state.enemies.length || player.hp <= 0) return;
  player.ap++;
  events.push({ type: 'momentum', id: player.id });
}

/** Why a shove is not possible, or null if it is. */
export function cannotShove(state: FightState, player: Player, enemy: Enemy): string | null {
  if (player.ap < 1) return 'No actions left';
  return outOfReach(state, player, enemy) ?? (enemy.kind === 'brute' ? 'Too heavy' : null);
}

/** Pushes an enemy one tile straight back. Anything in the way hurts it, and a crate or wall stuns it too. */
function shove(state: FightState, player: Player, enemy: Enemy, events: GameEvent[]): void {
  const to = { x: enemy.x * 2 - player.x, y: enemy.y * 2 - player.y };
  const solid = !inRoom(state, to.x, to.y) || cratesOnly(state)[tileIndex(to.x, to.y)] === 1 || pinched(ground(state), enemy, to);
  const other = [...state.players, ...state.enemies].find((u) => u.x === to.x && u.y === to.y);
  const hits: Hit[] = [];
  const barrel = state.barrels.find((b) => b.x === to.x && b.y === to.y);
  if (solid || other || barrel) hits.push(hurt(enemy, SHOVE.damage, false));
  else Object.assign(enemy, to);
  if (other && other.kind !== 'player') hits.push(hurt(other, SHOVE.damage, false));
  if (solid) enemy.stunned = true;
  events.push({ type: 'shove', id: player.id, target: enemy.id, to: { x: enemy.x, y: enemy.y }, hits, solid, stunned: solid && enemy.hp > 0 });
  if (barrel) explode(state, barrel, events);
  else if (!hits.length) touchFloor(state, enemy, [enemy], events);
}

/** Wakes every enemy, the first time a player attacks or comes too close. */
function alert(state: FightState, events: GameEvent[]): void {
  if (state.alertedAt !== null) return;
  state.alertedAt = state.round;
  state.undo = [];
  events.push({ type: 'alert', ids: state.enemies.map((e) => e.id) });
}

function clearRoom(state: FightState, events: GameEvent[]): void {
  state.status = 'exploring';
  state.undo = [];
  events.push({ type: 'cleared' });
  fadeFires(state, events, true);
  for (const p of state.players) {
    p.burning = 0;
    p.defending = false;
    p.aiming = null;
    p.ended = false;
    p.ammo = WEAPONS.gun.clip;
    if (p.hp > 0) collect(state, p, [p], events);
  }
}

/** Moves a player up to 4 tiles. Returns why not, if they cannot. */
function walk(state: FightState, player: Player, a: Record<string, unknown>, events: GameEvent[]): string | null {
  const { x, y } = a;
  if (!Number.isInteger(x) || !Number.isInteger(y) || !inBounds(x as number, y as number)) return 'Not a tile';
  const to = { x: x as number, y: y as number };
  const field = moveField(state, player);
  const steps = field[tileIndex(to.x, to.y)]!;
  if (steps === UNREACHED || steps === 0) return 'Cannot reach that tile';
  let path = pathTo(field, to, blockedTiles(state, player));
  // Shortest way round trouble if there is one, otherwise straight through.
  if (state.alertedAt === null || state.floor.some((f) => f.kind === 'fire')) {
    const careful = carefulTiles(state, player);
    const safe = distanceField(player, careful, PLAYER.move);
    if (safe[tileIndex(to.x, to.y)] !== UNREACHED) path = pathTo(safe, to, careful);
  }
  events.push({ type: 'move', id: player.id, path });
  player.x = to.x;
  player.y = to.y;
  touchFloor(state, player, path, events);
  collect(state, player, path, events);
  return null;
}

/** What a careful player walks round: everything that blocks them, fire, and tiles where they would be noticed. */
function carefulTiles(state: FightState, player: Player): Uint8Array {
  const seen = noticed(state);
  const tiles = blockedTiles(state, player).map((b, i) => (seen[i] ? 1 : b));
  for (const f of state.floor) if (f.kind === 'fire') tiles[tileIndex(f.x, f.y)] = 1;
  return tiles;
}

/** Steps to every tile this player can move to without being noticed or burnt on the way. */
export const carefulField = (state: FightState, player: Player) => distanceField(player, carefulTiles(state, player), PLAYER.move);

/** Path to the nearest tile of an exit, or null if it is more than one move away. */
export function pathToExit(state: FightState, player: Player, exit: Exit): Vec[] | null {
  const field = moveField(state, player);
  let best: Vec | null = null;
  for (const t of exit.tiles) {
    const steps = field[tileIndex(t.x, t.y)]!;
    if (steps !== UNREACHED && (!best || steps < field[tileIndex(best.x, best.y)]!)) best = t;
  }
  return best && pathTo(field, best, blockedTiles(state, player));
}

/** Once the room is clear there are no turns or actions: walk as often as you like, then leave. */
function explore(state: FightState, player: Player, a: Record<string, unknown>, events: GameEvent[]): Result {
  if (a.type === 'move') {
    const reason = walk(state, player, a, events);
    // Walking off means you are no longer waiting to leave.
    player.leaving = null;
    return reason ? fail(reason) : { ok: true, state, events };
  }
  if (a.type === 'stay') {
    if (!player.leaving) return fail('You are not leaving');
    player.leaving = null;
    events.push({ type: 'stay', id: player.id });
    return { ok: true, state, events };
  }
  if (a.type === 'attack') {
    // Barrels can still be set off, free of charge.
    const barrel = state.barrels.find((b) => b.id === a.target);
    if (!barrel || (a.weapon !== 'sword' && a.weapon !== 'gun')) return fail('Unknown target');
    const preview = previewAttack(state, player, barrel, a.weapon);
    if (!preview.ok) return preview;
    events.push({ type: 'burst', id: player.id, style: a.weapon, x: barrel.x, y: barrel.y });
    explode(state, barrel, events);
    return { ok: true, state, events };
  }
  if (state.puzzle && (a.type === 'push' || a.type === 'turn' || a.type === 'undo' || a.type === 'reset')) {
    const reason = solve(state, player, a, events);
    return reason ? fail(reason) : { ok: true, state, events };
  }
  if (a.type !== 'exit') return fail('The fight is over');
  const exit = state.exits.find((e) => e.id === a.exit);
  if (!exit) return fail('Unknown exit');
  if (locked(state)) return fail('The door is locked');
  const path = pathToExit(state, player, exit);
  if (!path) return fail('Move closer to the door');
  const end = path.at(-1) ?? player;
  events.push({ type: 'exit', id: player.id, exit: exit.id, path });
  player.x = end.x;
  player.y = end.y;
  collect(state, player, path, events);
  player.leaving = exit.id;
  const team = state.players.filter((p) => p.hp > 0);
  if (team.every((p) => p.leaving === exit.id)) {
    state.status = 'left';
    events.push({ type: 'left', ids: team.map((p) => p.id), exit: exit.id });
  }
  return { ok: true, state, events };
}

/** Picks up med cells along the way. They stay put for anyone already at full health. */
function collect(state: FightState, player: Player, path: Vec[], events: GameEvent[]): void {
  for (const { x, y } of path) {
    const at = state.pickups.findIndex((p) => p.x === x && p.y === y);
    if (at < 0 || player.hp >= player.maxHp) continue;
    state.pickups.splice(at, 1);
    const amount = Math.min(MED_CELL, player.maxHp - player.hp);
    player.hp += amount;
    events.push({ type: 'heal', id: player.id, x, y, amount, hp: player.hp });
  }
}

function enemyPhase(state: FightState, events: GameEvent[]): void {
  events.push({ type: 'enemyPhase' });
  if (state.alertedAt !== null) runEnemies(state, events);
  else {
    patrol(state, events);
    // Walking into a player wakes them, but they act only after the player's next turn.
    const seen = noticed(state);
    if (state.players.some((p) => p.hp > 0 && seen[tileIndex(p.x, p.y)])) alert(state, events);
  }
  if (state.players.every((p) => p.hp <= 0)) return lose(state, events);
  // The last enemy can walk into someone's line of fire.
  if (state.enemies.length === 0) return clearRoom(state, events);
  state.round++;
  for (const p of state.players) {
    p.ap = PLAYER.ap;
    p.defending = false;
    p.aiming = null;
    p.ended = false;
  }
  events.push({ type: 'round', round: state.round });
  // Anyone hurt while standing on a med cell gets it now, without stepping off and on again.
  for (const p of state.players) if (p.hp > 0) collect(state, p, [p], events);
  for (const p of state.players) burn(state, p, events);
  fadeFires(state, events);
  if (state.players.every((p) => p.hp <= 0)) lose(state, events);
}

function lose(state: FightState, events: GameEvent[]): void {
  state.status = 'lost';
  events.push({ type: 'lost' });
}
