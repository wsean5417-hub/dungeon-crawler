import { patrol, runEnemies } from './ai';
import { BACKSTAB, BARREL, GRENADE, GUNS, MED_CELL, MELEE, PLAYER, SHOVE } from './balance';
import { clearFallen, finalDamage, hurt } from './damage';
import { trackGoal } from './goals';
import { locked, solve } from './puzzle';
import { burn, explode, fadeFires, harmful, soak, touchFloor } from './hazards';
import { jolt, soften, untouchable } from './foes';
import { tidy } from './tricks';
import { isHeavy } from './worlds';
import { blockedTiles, covers, cratesOnly, distance, distanceField, ground, heading, inBounds, inCover, inRoom, noticed, pathTo, pinched, sees, strikes, tileIndex, touching, UNREACHED } from './grid';
import type { Barrel, Enemy, Exit, FightState, GameEvent, Hit, Player, Result, Vec, Weapon } from './types';

const fail = (reason: string): Result => ({ ok: false, reason });

/** Copies everything an action can change. Crates never change, and lists of barrels and floor are only ever replaced, so they are shared. */
export function cloneState(state: FightState): FightState {
  return {
    ...state,
    players: state.players.map((p) => ({ ...p })),
    enemies: state.enemies.map((e) => ({ ...e })),
    pickups: state.pickups.slice(),
    grenades: state.grenades.slice(),
    undo: state.undo.slice(),
  };
}

/** A dagger's first stab in a turn costs nothing. */
export const quickStab = (player: Player) => player.melee === 'dagger' && !player.struck;

/** Damage an attack would do, or the reason it is not possible. */
export function previewAttack(
  state: FightState,
  player: Player,
  target: Enemy | Barrel,
  weapon: Weapon,
): { ok: true; damage: number; cover: boolean } | { ok: false; reason: string } {
  if (state.status !== 'exploring') {
    if (player.ap < 1 && !(weapon === 'sword' && quickStab(player))) return { ok: false, reason: 'No actions left' };
    if (weapon === 'sword' && player.melee === 'axe' && player.struck) return { ok: false, reason: 'Once a turn' };
  }
  const gap = distance(player, target);
  const barrel = 'leaves' in target;
  const hidden = barrel ? null : untouchable(target);
  if (hidden) return { ok: false, reason: hidden };
  /** What gets past a shell or shield. */
  const soft = (base: number) => (barrel ? base : soften(target, player, base));
  if (weapon === 'sword') {
    const why = outOfReach(state, player, target);
    if (why) return { ok: false, reason: why };
    return { ok: true, damage: barrel ? BARREL.damage : soft(player.melee === 'dagger' && (state.alertedAt === null || target.asleep) ? BACKSTAB : MELEE[player.melee].damage), cover: false };
  }
  if (player.ammo < 1) return { ok: false, reason: 'Reload first' };
  const { range, damage } = GUNS[player.gun];
  if (gap > range) return { ok: false, reason: `${gap} tiles away, reaches ${range}` };
  if (!sees(state, player, target)) return { ok: false, reason: 'No clear shot' };
  if (barrel) return { ok: true, damage: BARREL.damage, cover: false };
  const cover = inCover(cratesOnly(state), player, target);
  return { ok: true, damage: finalDamage(soft(damage), cover, false), cover };
}

/** Why a melee attack cannot reach, or null if it can. */
function outOfReach(state: FightState, from: Vec, to: Vec): string | null {
  if (!touching(from, to)) return 'Too far';
  return strikes(ground(state), from, to) ? null : 'Crates in the way';
}

/** Steps to every tile this player can move to with one action. */
export function moveField(state: FightState, player: Player): Uint8Array {
  return distanceField(player, blockedTiles(state, player), player.held ? 0 : PLAYER.move);
}

/**
 * The only way to change a fight. `action` is typed as unknown on purpose: once there is a server it
 * will come from other people's browsers, so nothing about it is trusted. `state` is never modified.
 */
export function applyAction(state: FightState, playerId: string, action: unknown): Result {
  const result = carryOut(state, playerId, action);
  if (result.ok) tidy(result.state, result.events);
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
  if (player.ap < 1 && !(a.type === 'aim' && player.aiming) && !(a.type === 'attack' && a.weapon === 'sword' && quickStab(player))) return fail('No actions left');

  let free = false;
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
      free = a.weapon === 'sword' && quickStab(player);
      // Someone who dies by the dagger before noticing anything does not get to warn the others.
      const silent = a.weapon === 'sword' && player.melee === 'dagger' && next.alertedAt === null && !('leaves' in target) && preview.damage >= target.hp;
      if (!silent) alert(next, events);
      if (a.weapon === 'gun' && --player.ammo === 0) player.aiming = null;
      if (a.weapon === 'sword') player.struck = true;
      if ('leaves' in target) {
        events.push({ type: 'burst', id: player.id, style: a.weapon, x: target.x, y: target.y });
        explode(next, target, events);
      } else if (a.weapon === 'sword' && player.melee === 'axe') {
        const near = next.enemies.filter((e) => outOfReach(next, player, e) === null && !untouchable(e));
        events.push({ type: 'sweep', id: player.id, hits: near.map((e) => hurt(e, soften(e, player, MELEE.axe.damage), false)) });
      } else if (a.weapon === 'gun' && player.gun === 'shotgun') spray(next, player, target, events);
      else events.push({ type: 'attack', id: player.id, style: a.weapon, hit: hurt(target, a.weapon === 'sword' ? preview.damage : soften(target, player, GUNS[player.gun].damage), preview.cover) });
      // A free stab that kills has nothing to give back.
      if (free) clearFallen(next, events);
      else reward(next, player, events);
      next.undo = [];
      break;
    }
    case 'shove': {
      const enemy = next.enemies.find((e) => e.id === a.target);
      if (!enemy) return fail('Unknown target');
      const reason = cannotShove(next, player, enemy);
      if (reason) return fail(reason);
      alert(next, events);
      knock(next, player, enemy, { x: enemy.x - player.x, y: enemy.y - player.y }, events);
      reward(next, player, events);
      next.undo = [];
      break;
    }
    case 'reload':
      if (player.ammo >= GUNS[player.gun].clip) return fail('Already loaded');
      player.ammo = GUNS[player.gun].clip;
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
    case 'throw': {
      const { x, y } = a;
      if (!Number.isInteger(x) || !Number.isInteger(y) || !inRoom(next, x as number, y as number)) return fail('Not a tile');
      const at = { x: x as number, y: y as number };
      const reason = cannotThrow(next, player, at);
      if (reason) return fail(reason);
      player.grenades--;
      next.grenades.push(at);
      events.push({ type: 'throw', id: player.id, ...at });
      next.undo = [];
      break;
    }
    default:
      return fail('Unknown action');
  }

  if (!free) player.ap--;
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
  // The Warden does not budge either, but his shield does.
  return outOfReach(state, player, enemy) ?? untouchable(enemy) ?? (isHeavy(enemy.kind) && !(enemy.kind === 'warden' && enemy.armed) ? 'Too heavy' : null);
}

/** Why a grenade cannot be thrown there, or null if it can. It goes over anything in the way. */
export function cannotThrow(state: FightState, player: Player, tile: Vec): string | null {
  if (player.ap < 1) return 'No actions left';
  if (player.grenades < 1) return 'No grenades left';
  if (distance(player, tile) > GRENADE.range) return `Too far, reaches ${GRENADE.range}`;
  return cratesOnly(state)[tileIndex(tile.x, tile.y)] ? 'It would land on a crate' : null;
}

/** Whether a grenade on one tile would hurt someone on another. */
export const inBang = (grenade: Vec, tile: Vec) => (grenade.x === tile.x && grenade.y === tile.y) || touching(grenade, tile);

/** Thrown barrels go off by themselves once their fuse has burnt down. */
function burnFuses(state: FightState, events: GameEvent[]): void {
  if (!state.barrels.some((b) => b.fuse)) return;
  state.barrels = state.barrels.map((b) => (b.fuse ? { ...b, fuse: b.fuse - 1 } : b));
  for (let due; (due = state.barrels.find((b) => b.fuse === 0)); ) explode(state, due, events);
  clearFallen(state, events);
}

/** Every grenade lying about goes off, and hurts whoever is near, whichever side they are on. */
function goOff(state: FightState, events: GameEvent[]): void {
  burnFuses(state, events);
  const due = state.grenades;
  state.grenades = [];
  for (const { x, y } of due) {
    if (state.players.every((p) => p.hp <= 0)) return;
    alert(state, events);
    const near = [...state.players, ...state.enemies].filter((u) => u.hp > 0 && inBang({ x, y }, u));
    events.push({ type: 'bang', x, y, hits: near.map((u) => hurt(u, GRENADE.damage, false)) });
    for (let barrel; (barrel = state.barrels.find((b) => inBang({ x, y }, b))); ) explode(state, barrel, events);
    clearFallen(state, events);
  }
}

/** A shotgun hits every enemy in a cone, and throws those still standing a tile back. */
function spray(state: FightState, player: Player, target: Vec, events: GameEvent[]): void {
  const { range, damage } = GUNS[player.gun];
  const to = { x: target.x, y: target.y };
  const dir = heading(player, to);
  const walls = cratesOnly(state);
  const hit = state.enemies.filter((e) => !untouchable(e) && covers(state, player, dir, e, range));
  events.push({ type: 'spray', id: player.id, to, hits: hit.map((e) => hurt(e, soften(e, player, damage), inCover(walls, player, e))) });
  // The furthest first, so that they make room for each other.
  for (const e of hit.sort((a, b) => distance(player, b) - distance(player, a))) {
    if (e.hp <= 0 || isHeavy(e.kind)) continue;
    const [dx, dy] = [e.x - player.x, e.y - player.y];
    const long = Math.max(Math.abs(dx), Math.abs(dy));
    knock(state, player, e, { x: Math.round(dx / long), y: Math.round(dy / long) }, events, true);
  }
}

/** Pushes an enemy one tile. Anything in the way hurts it, and a crate or wall stuns it too. */
function knock(state: FightState, player: Player, enemy: Enemy, by: Vec, events: GameEvent[], shot = false): void {
  if (enemy.kind === 'warden') return jolt(state, enemy, events);
  const to = { x: enemy.x + by.x, y: enemy.y + by.y };
  const solid = !inRoom(state, to.x, to.y) || cratesOnly(state)[tileIndex(to.x, to.y)] === 1 || pinched(ground(state), enemy, to);
  // A downed player is still in the way, but an enemy the same blast has just finished is not.
  const other = [...state.players, ...state.enemies.filter((e) => e.hp > 0)].find((u) => u.x === to.x && u.y === to.y);
  const hits: Hit[] = [];
  const barrel = state.barrels.find((b) => b.x === to.x && b.y === to.y);
  if (solid || other || barrel) hits.push(hurt(enemy, SHOVE.damage, false));
  else Object.assign(enemy, to);
  if (other && other.kind !== 'player') hits.push(hurt(other, SHOVE.damage, false));
  if (solid) enemy.stunned = true;
  events.push({ type: 'shove', id: player.id, target: enemy.id, to: { x: enemy.x, y: enemy.y }, hits, solid, stunned: solid && enemy.hp > 0, ...(shot && { shot }) });
  if (barrel) explode(state, barrel, events);
  else if (!hits.length) touchFloor(state, enemy, [enemy], events);
  if (enemy.hp > 0) jolt(state, enemy, events);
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
  state.grenades = [];
  events.push({ type: 'cleared' });
  fadeFires(state, events, true);
  for (const p of state.players) {
    p.burning = 0;
    p.defending = false;
    p.aiming = null;
    p.ended = false;
    p.struck = false;
    p.ammo = GUNS[p.gun].clip;
    if (p.hp > 0) collect(state, p, [p], events);
  }
}

/** Moves a player up to 4 tiles. Returns why not, if they cannot. */
function walk(state: FightState, player: Player, a: Record<string, unknown>, events: GameEvent[]): string | null {
  const { x, y } = a;
  if (!Number.isInteger(x) || !Number.isInteger(y) || !inBounds(x as number, y as number)) return 'Not a tile';
  const to = { x: x as number, y: y as number };
  if (player.held) return 'Held fast. Hurt it to get free';
  const field = moveField(state, player);
  const steps = field[tileIndex(to.x, to.y)]!;
  if (steps === UNREACHED || steps === 0) return 'Cannot reach that tile';
  let path = pathTo(field, to, blockedTiles(state, player));
  // Shortest way round trouble if there is one, otherwise straight through.
  if (state.alertedAt === null || state.floor.some(harmful)) {
    const careful = carefulTiles(state, player);
    const safe = distanceField(player, careful, PLAYER.move);
    if (safe[tileIndex(to.x, to.y)] !== UNREACHED) path = pathTo(safe, to, careful);
  }
  events.push({ type: 'move', id: player.id, path });
  player.x = to.x;
  player.y = to.y;
  touchFloor(state, player, path, events);
  if (player.hp > 0) collect(state, player, path, events);
  return null;
}

/** What a careful player walks round: everything that blocks them, fire, and tiles where they would be noticed. */
function carefulTiles(state: FightState, player: Player): Uint8Array {
  const seen = noticed(state);
  const tiles = blockedTiles(state, player).map((b, i) => (seen[i] ? 1 : b));
  for (const f of state.floor) if (harmful(f)) tiles[tileIndex(f.x, f.y)] = 1;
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
  for (const p of state.players) soak(state, p, events);
  if (state.players.every((p) => p.hp <= 0)) return lose(state, events);
  if (state.alertedAt !== null) runEnemies(state, events);
  else {
    patrol(state, events);
    // Walking into a player wakes them, but they act only after the player's next turn.
    const seen = noticed(state);
    if (state.players.some((p) => p.hp > 0 && seen[tileIndex(p.x, p.y)])) alert(state, events);
  }
  goOff(state, events);
  if (state.players.every((p) => p.hp <= 0)) return lose(state, events);
  // The last enemy can walk into someone's line of fire.
  if (state.enemies.length === 0) return clearRoom(state, events);
  state.round++;
  for (const p of state.players) {
    p.ap = PLAYER.ap;
    p.struck = false;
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
