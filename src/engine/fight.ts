import { runEnemies } from './ai';
import { MED_CELL, PLAYER, SHOVE, WEAPONS } from './balance';
import { clearFallen, finalDamage, hurt } from './damage';
import { blockedTiles, cratesOnly, distance, distanceField, FACING, inBounds, inCover, inRoom, noticed, pathTo, sees, tileIndex, touching, UNREACHED } from './grid';
import type { Dir, Enemy, Exit, FightState, GameEvent, Hit, Player, Result, Vec, Weapon } from './types';

const fail = (reason: string): Result => ({ ok: false, reason });

/** Copies everything an action can change. Crates never change, so they are shared. */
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
  enemy: Enemy,
  weapon: Weapon,
): { ok: true; damage: number; cover: boolean } | { ok: false; reason: string } {
  if (player.ap < 1) return { ok: false, reason: 'No actions left' };
  const gap = distance(player, enemy);
  if (weapon === 'sword') {
    if (!touching(player, enemy)) return { ok: false, reason: 'Too far' };
    return { ok: true, damage: PLAYER.swordDamage, cover: false };
  }
  if (player.ammo < 1) return { ok: false, reason: 'Reload first' };
  if (gap > WEAPONS.gun.range) return { ok: false, reason: `${gap} tiles away, reaches ${WEAPONS.gun.range}` };
  if (!sees(state, player, enemy)) return { ok: false, reason: 'No clear shot' };
  const cover = inCover(cratesOnly(state), player, enemy);
  return { ok: true, damage: finalDamage(WEAPONS.gun.damage, cover, false), cover };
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
      const enemy = next.enemies.find((e) => e.id === a.target);
      if (!enemy) return fail('Unknown target');
      const preview = previewAttack(next, player, enemy, a.weapon);
      if (!preview.ok) return preview;
      alert(next, events);
      if (a.weapon === 'gun' && --player.ammo === 0) player.aiming = null;
      const hit = hurt(enemy, a.weapon === 'sword' ? PLAYER.swordDamage : WEAPONS.gun.damage, preview.cover);
      events.push({ type: 'attack', id: player.id, style: a.weapon, hit });
      reward(next, player, events);
      next.undo = [];
      break;
    }
    case 'shove': {
      const enemy = next.enemies.find((e) => e.id === a.target);
      if (!enemy) return fail('Unknown target');
      const reason = cannotShove(player, enemy);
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
    case 'aim':
      if (typeof a.dir !== 'string' || !Object.hasOwn(FACING, a.dir)) return fail('Unknown direction');
      if (player.ammo < 1) return fail('Reload first');
      if (player.aiming === a.dir) return fail('Already aiming there');
      if (player.aiming) player.ap++;
      player.aiming = a.dir as Dir;
      events.push({ type: 'aim', id: player.id, dir: player.aiming });
      next.undo = [];
      break;
    default:
      return fail('Unknown action');
  }

  player.ap--;
  if (next.enemies.length === 0) clearRoom(next, events);
  return { ok: true, state: next, events };
}

/** Finishing an enemy costs nothing, so good set-ups chain together. One action never earns more than itself back. */
function reward(state: FightState, player: Player, events: GameEvent[]): void {
  const before = state.enemies.length;
  clearFallen(state, events);
  if (state.enemies.length === before || !state.enemies.length) return;
  player.ap++;
  events.push({ type: 'momentum', id: player.id });
}

/** Why a shove is not possible, or null if it is. */
export function cannotShove(player: Player, enemy: Enemy): string | null {
  if (player.ap < 1) return 'No actions left';
  if (!touching(player, enemy)) return 'Too far';
  return enemy.kind === 'brute' ? 'Too heavy' : null;
}

/** Pushes an enemy one tile straight back. Anything in the way hurts it, and a crate or wall stuns it too. */
function shove(state: FightState, player: Player, enemy: Enemy, events: GameEvent[]): void {
  const to = { x: enemy.x * 2 - player.x, y: enemy.y * 2 - player.y };
  const solid = !inRoom(state, to.x, to.y) || cratesOnly(state)[tileIndex(to.x, to.y)] === 1;
  const other = [...state.players, ...state.enemies].find((u) => u.x === to.x && u.y === to.y);
  const hits: Hit[] = [];
  if (solid || other) hits.push(hurt(enemy, SHOVE.damage, false));
  else Object.assign(enemy, to);
  if (other && other.kind !== 'player') hits.push(hurt(other, SHOVE.damage, false));
  if (solid) enemy.stunned = true;
  events.push({ type: 'shove', id: player.id, target: enemy.id, to: { x: enemy.x, y: enemy.y }, hits, stunned: solid && enemy.hp > 0 });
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
  for (const p of state.players) {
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
  const path = pathTo(quietField(state, player, to) ?? field, to);
  events.push({ type: 'move', id: player.id, path });
  player.x = to.x;
  player.y = to.y;
  collect(state, player, path, events);
  return null;
}

/** Before anyone has noticed, a way to `to` in one move that keeps it so, or null if there is none. */
function quietField(state: FightState, player: Player, to: Vec): Uint8Array | null {
  if (state.alertedAt !== null) return null;
  const seen = noticed(state);
  const field = distanceField(player, blockedTiles(state, player).map((b, i) => b || seen[i]!), PLAYER.move);
  return field[tileIndex(to.x, to.y)] === UNREACHED ? null : field;
}

/** Path to the nearest tile of an exit, or null if it is more than one move away. */
export function pathToExit(state: FightState, player: Player, exit: Exit): Vec[] | null {
  const field = moveField(state, player);
  let best: Vec | null = null;
  for (const t of exit.tiles) {
    const steps = field[tileIndex(t.x, t.y)]!;
    if (steps !== UNREACHED && (!best || steps < field[tileIndex(best.x, best.y)]!)) best = t;
  }
  return best && pathTo(field, best);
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
  if (a.type !== 'exit') return fail('The fight is over');
  const exit = state.exits.find((e) => e.id === a.exit);
  if (!exit) return fail('Unknown exit');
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
    events.push({ type: 'left', ids: team.map((p) => p.id) });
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
  if (state.players.every((p) => p.hp <= 0)) {
    state.status = 'lost';
    events.push({ type: 'lost' });
    return;
  }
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
}
