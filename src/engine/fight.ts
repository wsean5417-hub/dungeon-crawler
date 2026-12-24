import { runEnemies } from './ai';
import { MED_CELL, PLAYER, WEAPONS } from './balance';
import { clearFallen, finalDamage, hurt } from './damage';
import { blockedTiles, cratesOnly, distance, distanceField, inBounds, inCover, pathTo, tileIndex, touching, UNREACHED } from './grid';
import type { Enemy, FightState, GameEvent, Player, Result, Vec, Weapon } from './types';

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
  if (state.status !== 'fighting') return fail('The fight is over');
  if (typeof action !== 'object' || action === null) return fail('Unknown action');
  const a = action as Record<string, unknown>;

  const next = cloneState(state);
  const player = next.players.find((p) => p.id === playerId);
  if (!player) return fail('Unknown player');
  if (player.hp <= 0) return fail('You are down');
  if (player.ended) return fail('You have ended your turn');

  const events: GameEvent[] = [];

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

  if (player.ap < 1) return fail('No actions left');

  switch (a.type) {
    case 'move': {
      const { x, y } = a;
      if (!Number.isInteger(x) || !Number.isInteger(y) || !inBounds(x as number, y as number)) return fail('Not a tile');
      const to = { x: x as number, y: y as number };
      const field = moveField(next, player);
      const steps = field[tileIndex(to.x, to.y)]!;
      if (steps === UNREACHED || steps === 0) return fail('Cannot reach that tile');
      next.undo.push({ id: player.id, x: player.x, y: player.y });
      const path = pathTo(field, to);
      events.push({ type: 'move', id: player.id, path });
      player.x = to.x;
      player.y = to.y;
      collect(next, player, path, events);
      break;
    }
    case 'attack': {
      if (a.weapon !== 'sword' && a.weapon !== 'gun') return fail('Unknown weapon');
      const enemy = next.enemies.find((e) => e.id === a.target);
      if (!enemy) return fail('Unknown target');
      const preview = previewAttack(next, player, enemy, a.weapon);
      if (!preview.ok) return preview;
      if (a.weapon === 'gun') player.ammo--;
      const hit = hurt(enemy, a.weapon === 'sword' ? PLAYER.swordDamage : WEAPONS.gun.damage, preview.cover);
      events.push({ type: 'attack', id: player.id, style: a.weapon, hit });
      if (enemy.hp <= 0) {
        clearFallen(next, events);
        // Finishing an enemy costs nothing, so good set-ups chain together.
        if (next.enemies.length) {
          player.ap++;
          events.push({ type: 'momentum', id: player.id });
        }
      }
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
    default:
      return fail('Unknown action');
  }

  player.ap--;
  if (next.enemies.length === 0) {
    next.status = 'won';
    events.push({ type: 'won' });
  }
  return { ok: true, state: next, events };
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
    // A used cell cannot be put back, so neither can the move.
    state.undo = [];
  }
}

function enemyPhase(state: FightState, events: GameEvent[]): void {
  events.push({ type: 'enemyPhase' });
  runEnemies(state, events);
  if (state.players.every((p) => p.hp <= 0)) {
    state.status = 'lost';
    events.push({ type: 'lost' });
    return;
  }
  state.round++;
  for (const p of state.players) {
    p.ap = PLAYER.ap;
    p.defending = false;
    p.ended = false;
  }
  events.push({ type: 'round', round: state.round });
}
