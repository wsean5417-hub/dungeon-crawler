import { patrol, runEnemies } from './ai';
import { BACKSTAB, blastOf, GRENADE, MELEE, PASSAGE, PLAYER, STEALTH } from './balance';
import { clearFallen, finalDamage, hurt } from './damage';
import { trackGoal } from './goals';
import { nextStep } from './hint';
import { boxedIn, closeOff, locked, solve, untilFree } from './puzzle';
import { burn, explode, fadeFires, flushOut, harmful, sinkAll, smash, soak, spill, touchFloor } from './hazards';
import { jolt, soften, untouchable } from './foes';
import { tidy } from './tricks';
import { gunOf, topUp } from './upgrades';
import { isBoss, isHeavy } from './worlds';
import { blockedTiles, covers, cratesOnly, distance, distanceField, ground, heading, inBounds, inCover, inRoom, noticed, pathTo, pinched, sees, SLOW, spotters, strikes, tileIndex, touching, unaware, UNREACHED } from './grid';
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
    const why = lunges(state, player, target) ? null : outOfReach(state, player, target);
    if (why) return { ok: false, reason: why };
    const damage = player.stats.damage[player.melee];
    const more = damage - MELEE[player.melee].damage;
    return { ok: true, damage: barrel ? blastOf(target) : soft(player.melee === 'dagger' && (unaware(state, target) || target.asleep) ? BACKSTAB + more : surprise(state, player, target, damage)), cover: false };
  }
  if (player.ammo < 1) return { ok: false, reason: 'Reload first' };
  const { range, damage } = gunOf(player);
  if (gap > range) return { ok: false, reason: `${gap} tiles away, reaches ${range}` };
  if (!sees(state, player, target)) return { ok: false, reason: 'No clear shot' };
  if (barrel) return { ok: true, damage: blastOf(target), cover: false };
  const cover = !player.stats.pierce && inCover(cratesOnly(state), player, target);
  return { ok: true, damage: finalDamage(soft(surprise(state, player, target, damage)), cover, false), cover };
}

/** Whoever has not noticed a player with good enough shoes takes double. */
const surprise = (state: FightState, { stats }: Player, target: Enemy, damage: number) => (unaware(state, target) ? Math.round(damage * (stats.ambush ? 2 : STEALTH.sneak)) : damage);

/** Whether a player with the upgrade for it can strike someone two tiles away: in a straight line, with nothing in between. */
export function lunges(state: FightState, player: Player, to: Vec, from: Vec = player): boolean {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  if (!player.stats.lunge || player.melee === 'axe' || Math.max(Math.abs(dx), Math.abs(dy)) !== 2 || dx % 2 || dy % 2) return false;
  const between = { x: from.x + dx / 2, y: from.y + dy / 2 };
  const tiles = ground(state);
  return blockedTiles(state, player)[tileIndex(between.x, between.y)] !== 1 && !pinched(tiles, from, between) && !pinched(tiles, between, to);
}

/** Why a melee attack cannot reach, or null if it can. */
function outOfReach(state: FightState, from: Vec, to: Vec): string | null {
  if (!touching(from, to)) return 'Too far';
  return strikes(ground(state), from, to) ? null : 'Crates in the way';
}

/** What is in a player's way. Some upgrades change what that is. */
function inWay(state: FightState, player: Player): Uint8Array {
  const tiles = blockedTiles(state, player);
  const { hazard, vault } = player.stats;
  if (hazard) for (const f of state.floor) if ((f.kind === 'ice' || f.kind === 'sand') && tiles[tileIndex(f.x, f.y)] === SLOW) tiles[tileIndex(f.x, f.y)] = 0;
  // Not in puzzle rooms, or they would be too easy.
  const stuck = boxedIn(state, player);
  if (stuck || (vault && !state.puzzle)) for (const c of state.crates) if (!c.tall) tiles[tileIndex(c.x, c.y)] = 0;
  if (!stuck) closeOff(state, player, tiles);
  return tiles;
}

/** Steps to every tile a player can get to and stop on. Nobody stops on top of a crate. */
function stops(state: FightState, player: Player, tiles: Uint8Array): Uint8Array {
  const field = distanceField(player, tiles, player.held ? 0 : player.stats.move);
  for (const c of state.crates) field[tileIndex(c.x, c.y)] = UNREACHED;
  return field;
}

/** Steps to every tile this player can move to with one action. */
export const moveField = (state: FightState, player: Player) => stops(state, player, inWay(state, player));

/**
 * The only way to change a fight. `action` is typed as unknown on purpose: once there is a server it
 * will come from other people's browsers, so nothing about it is trusted. `state` is never modified.
 */
export function applyAction(state: FightState, playerId: string, action: unknown): Result {
  const result = carryOut(state, playerId, action);
  if (result.ok) tidy(result.state, result.events);
  if (result.ok && result.state.status === 'fighting') settle(result.state, result.events);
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
    player.walked = (player.walked ?? 0) - last.path.length;
    if (!player.walked) delete player.walked;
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

  if (a.type === 'exit' && slips(next)) return slipOut(next, player, a, events);

  let free = false;
  switch (a.type) {
    case 'move': {
      const { x, y } = player;
      const reason = walk(next, player, a, events);
      if (reason) return fail(reason);
      // Using a med cell clears the list, because it cannot be put back.
      const path = (events[0] as { path: Vec[] }).path;
      player.walked = (player.walked ?? 0) + path.length;
      if (events.length === 1) next.undo.push({ id: player.id, x, y, path });
      else next.undo = [];
      // Being seen cannot be undone either, or players could peek.
      alert(next, events, spotters(next, player, path));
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
      // Worked out before anyone wakes up.
      const swing = new Map(next.enemies.map((e) => [e, surprise(next, player, e, player.stats.damage[player.melee])]));
      const shot = new Map(next.enemies.map((e) => [e, surprise(next, player, e, gunOf(player).damage)]));
      const silent = a.weapon === 'sword' && player.melee === 'dagger' && !('leaves' in target) && unaware(next, target) && preview.damage >= target.hp;
      const struck = 'leaves' in target ? [] : a.weapon === 'sword' ? (player.melee === 'axe' ? swept(next, player) : [target]) : player.gun === 'shotgun' ? sprayed(next, player, target) : [target];
      if (!silent) alert(next, events, [...struck, ...(a.weapon === 'gun' ? hearing(next, player, STEALTH.shot) : []), ...('leaves' in target ? hearing(next, target, STEALTH.blast) : [])]);
      if (a.weapon === 'gun' && --player.ammo === 0) player.aiming = null;
      if (a.weapon === 'sword') player.struck = true;
      if ('leaves' in target) {
        events.push({ type: 'burst', id: player.id, style: a.weapon, x: target.x, y: target.y });
        explode(next, target, events);
      } else if (a.weapon === 'sword' && player.melee === 'axe') {
        events.push({ type: 'sweep', id: player.id, hits: struck.map((e) => hurt(e, soften(e, player, swing.get(e)!), false)) });
      } else if (a.weapon === 'gun' && player.gun === 'shotgun') spray(next, player, target, struck, shot, events);
      else events.push({ type: 'attack', id: player.id, style: a.weapon, hit: hurt(target, a.weapon === 'sword' ? preview.damage : soften(target, player, shot.get(target)!), preview.cover) });
      // A free stab that kills has nothing to give back.
      if (free && next.enemies.some((e) => e.hp <= 0)) topUp(player);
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
      alert(next, events, [enemy]);
      knock(next, player, enemy, { x: enemy.x - player.x, y: enemy.y - player.y }, events);
      reward(next, player, events);
      next.undo = [];
      break;
    }
    case 'reload':
      if (player.ammo >= gunOf(player).clip) return fail('Already loaded');
      player.ammo = gunOf(player).clip;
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
      player.snaps = player.stats.readyShots;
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
      next.grenades.push({ ...at, damage: player.stats.damage.grenade, ...(player.stats.flash && { flash: true }), ...(player.stats.napalm && { napalm: true }) });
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
  if (state.enemies.length < before) topUp(player);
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
  for (const { x, y, ...thrown } of due) {
    if (state.players.every((p) => p.hp <= 0)) return;
    alert(state, events, hearing(state, { x, y }, STEALTH.blast));
    const near = [...state.players, ...state.enemies].filter((u) => u.hp > 0 && inBang({ x, y }, u));
    const hits = near.map((u) => hurt(u, thrown.damage, false, 'blast'));
    const broken = smash(state, (c) => inBang({ x, y }, c));
    events.push({ type: 'bang', x, y, hits, ...(broken && { broken: { crates: state.crates, wrecks: state.wrecks } }) });
    flushOut(state, events);
    if (thrown.flash) for (const u of near) if ('nature' in u) u.stunned = true;
    if (thrown.napalm) {
      spill(state, { x, y }, 'fire');
      events.push({ type: 'floor', floor: state.floor });
      for (const u of near) touchFloor(state, u, [u], events);
    }
    for (let barrel; (barrel = state.barrels.find((b) => inBang({ x, y }, b))); ) explode(state, barrel, events);
    clearFallen(state, events);
  }
}

/** Everyone an axe, or a shotgun, would hit. */
const swept = (state: FightState, player: Player) => state.enemies.filter((e) => outOfReach(state, player, e) === null && !untouchable(e));
const sprayed = (state: FightState, player: Player, target: Vec) => state.enemies.filter((e) => !untouchable(e) && covers(state, player, heading(player, target), e, gunOf(player).range));

/** A shotgun hits every enemy in a cone, and throws those still standing a tile back. */
function spray(state: FightState, player: Player, target: Vec, hit: Enemy[], damage: Map<Enemy, number>, events: GameEvent[]): void {
  const to = { x: target.x, y: target.y };
  const walls = cratesOnly(state);
  events.push({ type: 'spray', id: player.id, to, hits: hit.map((e) => hurt(e, soften(e, player, damage.get(e)!), !player.stats.pierce && inCover(walls, player, e))) });
  // The furthest first, so that they make room for each other.
  for (const e of hit.sort((a, b) => distance(player, b) - distance(player, a))) {
    if (e.hp <= 0 || isHeavy(e.kind)) continue;
    const [dx, dy] = [e.x - player.x, e.y - player.y];
    const long = Math.max(Math.abs(dx), Math.abs(dy));
    knock(state, player, e, { x: Math.round(dx / long), y: Math.round(dy / long) }, events, true);
  }
}

/** Whether an enemy pushed that way would just slide on. */
function free(state: FightState, enemy: Enemy, by: Vec): boolean {
  const to = { x: enemy.x + by.x, y: enemy.y + by.y };
  return inRoom(state, to.x, to.y) && blockedTiles(state, enemy)[tileIndex(to.x, to.y)] !== 1 && !pinched(ground(state), enemy, to);
}

/** Pushes an enemy one tile. Anything in the way hurts and stuns it, and so it does whoever stood there. */
function knock(state: FightState, player: Player, enemy: Enemy, by: Vec, events: GameEvent[], shot = false): void {
  if (enemy.kind === 'warden') return jolt(state, enemy, events);
  // A strong arm sends them further, as long as the way is free.
  const slid: Vec[] = [];
  for (let i = shot ? 1 : player.stats.throws; i > 1 && free(state, enemy, by); i--) {
    slid.push({ x: enemy.x + by.x, y: enemy.y + by.y });
    Object.assign(enemy, slid.at(-1));
  }
  const to = { x: enemy.x + by.x, y: enemy.y + by.y };
  const solid = !inRoom(state, to.x, to.y) || cratesOnly(state)[tileIndex(to.x, to.y)] === 1 || pinched(ground(state), enemy, to);
  // A downed player is still in the way, but an enemy the same blast has just finished is not.
  const other = [...state.players, ...state.enemies.filter((e) => e.hp > 0)].find((u) => u.x === to.x && u.y === to.y);
  const crash = other !== undefined && other.kind !== 'player';
  const hits: Hit[] = [];
  const barrel = state.barrels.find((b) => b.x === to.x && b.y === to.y);
  if (solid || other || barrel) hits.push(hurt(enemy, player.stats.shove, false));
  else Object.assign(enemy, to);
  if (crash) hits.push(hurt(other, player.stats.shove, false));
  if (solid || crash) enemy.stunned = true;
  if (crash && !isHeavy(other.kind)) (other as Enemy).stunned = true;
  events.push({ type: 'shove', id: player.id, target: enemy.id, to: { x: enemy.x, y: enemy.y }, hits, solid, stunned: (solid || crash) && enemy.hp > 0, ...(shot && { shot }) });
  if (slid.length) touchFloor(state, enemy, slid, events);
  if (barrel) explode(state, barrel, events);
  else if (!hits.length) touchFloor(state, enemy, [enemy], events);
  if (enemy.hp > 0) jolt(state, enemy, events);
}

const hearing = (state: FightState, from: Vec, far: number) => state.enemies.filter((e) => distance(e, from) <= far);

/** Wakes those of them who had not noticed anything, and whoever stands close enough to be warned. */
function alert(state: FightState, events: GameEvent[], who: Enemy[]): void {
  const woken = who.filter((e, i) => unaware(state, e) && who.indexOf(e) === i);
  if (!woken.length) return;
  for (const by of [...woken]) for (const e of state.enemies) if (unaware(state, e) && !woken.includes(e) && distance(e, by) <= STEALTH.call) woken.push(e);
  if (state.alertedAt === null) for (const e of state.enemies) e.unaware = true;
  for (const e of woken) delete e.unaware;
  state.alertedAt ??= state.round;
  state.undo = [];
  events.push({ type: 'alert', ids: woken.map((e) => e.id) });
}

/** Anyone hurt by something that made no sound wakes up. Once everyone who noticed the players is gone, nobody has. */
function settle(state: FightState, events: GameEvent[]): void {
  alert(state, events, state.enemies.filter((e) => e.hp > 0 && (e.hp < e.maxHp || e.stunned || e.burning > 0)));
  if (state.alertedAt === null || !state.enemies.length || !state.enemies.every((e) => e.unaware)) return;
  state.alertedAt = null;
  for (const e of state.enemies) delete e.unaware;
}

/** Whether a player can get out without a fight: alone, and with nobody left who has noticed them. */
export const slips = (state: FightState): boolean => state.status === 'fighting' && state.alertedAt === null && !state.enemies.some((e) => isBoss(e.kind)) && state.players.filter((p) => p.hp > 0).length === 1;

function clearRoom(state: FightState, events: GameEvent[]): void {
  // Whatever still has a burning fuse goes off at once, so it pays to stand clear before the last blow.
  for (let due; (due = state.barrels.find((b) => b.fuse !== undefined)); ) explode(state, due, events);
  if (state.players.every((p) => p.hp <= 0)) return lose(state, events);
  state.status = 'exploring';
  state.undo = [];
  state.grenades = [];
  events.push({ type: 'cleared' });
  fadeFires(state, events, true);
  for (const p of state.players) {
    p.burning = 0;
    delete p.rallied;
    p.defending = false;
    p.aiming = null;
    p.ended = false;
    p.struck = false;
    p.ammo = gunOf(p).clip;
    if (p.hp > 0) collect(state, p, [p], events);
  }
}

/** Moves a player up to 4 tiles. Returns why not, if they cannot. */
function walk(state: FightState, player: Player, a: Record<string, unknown>, events: GameEvent[]): string | null {
  const { x, y } = a;
  if (!Number.isInteger(x) || !Number.isInteger(y) || !inBounds(x as number, y as number)) return 'Not a tile';
  const to = { x: x as number, y: y as number };
  if (player.held) return 'Held fast. Damage it to get free';
  const field = moveField(state, player);
  const steps = field[tileIndex(to.x, to.y)]!;
  if (steps === UNREACHED || steps === 0) return 'Cannot reach that tile';
  const tiles = inWay(state, player);
  let path = pathTo(distanceField(player, tiles, player.stats.move), to, tiles);
  // Shortest way round trouble if there is one, otherwise straight through.
  if (state.enemies.some((e) => unaware(state, e)) || state.floor.some(harmful)) {
    const careful = carefulTiles(state, player);
    const safe = distanceField(player, careful, player.stats.move);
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
  const seen = noticed(state, player);
  const tiles = inWay(state, player).map((b, i) => (seen[i] ? 1 : b));
  if (!player.stats.hazard) for (const f of state.floor) if (harmful(f)) tiles[tileIndex(f.x, f.y)] = 1;
  return tiles;
}

/** Steps to every tile this player can move to without being noticed or burnt on the way. */
export const carefulField = (state: FightState, player: Player) => stops(state, player, carefulTiles(state, player));

/** Which tile of the doorway to go through for a row of the passage, and how many steps in all to the first tile there. */
function wayIn(state: FightState, player: Player, exit: Exit, row?: number): { door: Vec; steps: number } | null {
  const field = state.status === 'fighting' ? carefulField(state, player) : moveField(state, player);
  const y = row === undefined ? null : exit.tiles[row]!.y;
  let best: { door: Vec; steps: number; aside: number } | null = null;
  for (const door of exit.tiles) {
    const walked = field[tileIndex(door.x, door.y)]!;
    const aside = y === null ? 0 : Math.abs(door.y - y);
    const steps = walked + aside + 1;
    if (walked === UNREACHED || steps > player.stats.move) continue;
    if (!best || steps < best.steps || (steps === best.steps && aside < best.aside)) best = { door, steps, aside };
  }
  return best;
}

/** How far this player can get into the passage behind an exit in one move, in tiles, for each row of it. Walking there is walking on from the room. */
export const intoPassage = (state: FightState, player: Player, exit: Exit): number[] =>
  exit.tiles.map((_, row) => {
    const way = wayIn(state, player, exit, row);
    return way ? Math.min(PASSAGE, player.stats.move - way.steps + 1) : 0;
  });

/** Path to the doorway of an exit, or null if the passage behind it is more than one move away. */
export function pathToExit(state: FightState, player: Player, exit: Exit, row?: number): Vec[] | null {
  const way = wayIn(state, player, exit, row);
  const tiles = state.status === 'fighting' ? carefulTiles(state, player) : inWay(state, player);
  return way && pathTo(distanceField(player, tiles, player.stats.move), way.door, tiles);
}

/** Whether the way out stands open. */
export const doorsOpen = (state: FightState): boolean => (state.status === 'exploring' ? !locked(state) : slips(state));

/** Past everyone and out of the door. It leaves whoever is still there, and what they were worth. */
function slipOut(state: FightState, player: Player, a: Record<string, unknown>, events: GameEvent[]): Result {
  const exit = state.exits.find((e) => e.id === a.exit);
  if (!exit) return fail('Unknown exit');
  const { row } = a;
  if (row !== undefined && !(Number.isInteger(row) && exit.tiles[row as number])) return fail('Not a tile');
  if (!pathToExit(state, player, exit, row as number | undefined)) return fail('Get closer without being seen');
  player.ap--;
  state.undo = [];
  return goThrough(state, player, exit, row as number | undefined, events);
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
  if (a.type === 'hint') {
    if (!locked(state)) return fail('Nothing to solve here');
    const free = untilFree(state.puzzle!) === 0;
    if (player.hints < 1 && !free) return fail('No hints left in this room');
    const step = nextStep(state, player);
    if (!step) return fail('It cannot be solved from here. Reset the room');
    if (!free) player.hints--;
    events.push({ type: 'hint', id: player.id, ...step, left: player.hints });
    return { ok: true, state, events };
  }
  if (state.puzzle && (a.type === 'push' || a.type === 'turn' || a.type === 'step' || a.type === 'undo' || a.type === 'reset')) {
    const reason = solve(state, player, a, events);
    return reason ? fail(reason) : { ok: true, state, events };
  }
  if (a.type !== 'exit') return fail('The fight is over');
  const exit = state.exits.find((e) => e.id === a.exit);
  if (!exit) return fail('Unknown exit');
  if (locked(state)) return fail('The door is locked');
  const { row } = a;
  if (row !== undefined && !(Number.isInteger(row) && exit.tiles[row as number])) return fail('Not a tile');
  return goThrough(state, player, exit, row as number | undefined, events);
}

function goThrough(state: FightState, player: Player, exit: Exit, row: number | undefined, events: GameEvent[]): Result {
  const path = pathToExit(state, player, exit, row);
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
  const { magnet, medCell } = player.stats;
  for (const t of path) {
    for (const { x, y, count = 1 } of state.pickups.filter((p) => distance(p, t) <= magnet)) {
      if (player.hp >= player.maxHp) return;
      state.pickups = state.pickups.filter((p) => p.x !== x || p.y !== y);
      const amount = Math.min(medCell * count, player.maxHp - player.hp);
      player.hp += amount;
      events.push({ type: 'heal', id: player.id, x, y, amount, hp: player.hp });
    }
  }
}

function enemyPhase(state: FightState, events: GameEvent[]): void {
  events.push({ type: 'enemyPhase' });
  for (const p of state.players) soak(state, p, events);
  if (state.players.every((p) => p.hp <= 0)) return lose(state, events);
  runEnemies(state, events);
  patrol(state, events);
  // Walking into a player wakes them, but they act only after the player's next turn.
  alert(state, events, state.players.filter((p) => p.hp > 0).flatMap((p) => spotters(state, p, [p])));
  goOff(state, events);
  if (state.players.every((p) => p.hp <= 0)) return lose(state, events);
  sinkAll(state, events);
  clearFallen(state, events);
  if (state.players.every((p) => p.hp <= 0)) return lose(state, events);
  // The last enemy can walk into someone's line of fire.
  if (state.enemies.length === 0) return clearRoom(state, events);
  state.round++;
  for (const p of state.players) {
    p.ap = PLAYER.ap - (p.dazed === 2 ? 1 : 0);
    if (p.dazed === 2) p.dazed = 1;
    else delete p.dazed;
    p.struck = false;
    p.defending = false;
    p.aiming = null;
    p.ended = false;
    p.parried = null;
    p.from = { x: p.x, y: p.y };
    delete p.walked;
  }
  events.push({ type: 'round', round: state.round });
  // Anyone hurt while standing on a med cell gets it now, without stepping off and on again.
  for (const p of state.players) if (p.hp > 0) collect(state, p, [p], events);
  for (const p of state.players) burn(state, p, events);
  for (const p of state.players) delete p.rallied;
  fadeFires(state, events);
  if (state.players.every((p) => p.hp <= 0)) lose(state, events);
}

function lose(state: FightState, events: GameEvent[]): void {
  state.status = 'lost';
  events.push({ type: 'lost' });
}
