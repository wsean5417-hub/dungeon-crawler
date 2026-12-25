/** Draft gadgets, each usable once a room for one action. Not part of the game. */
import { applyAction, cloneState } from '../src/engine/fight';
import { clearFallen, hurt } from '../src/engine/damage';
import { blockedTiles, distance, inRoom, sees, tileIndex, touching } from '../src/engine/grid';
import type { FightState, GameEvent, Vec } from '../src/engine/types';

export type Gadget = 'grenade' | 'flash' | 'medkit' | 'grapple' | 'swap' | 'frost' | 'decoy';
export const GADGETS: Gadget[] = ['grenade', 'flash', 'medkit', 'grapple', 'swap', 'frost', 'decoy'];
export const DECOY = 'decoy';
const RANGE = 5;

const near = (a: Vec, b: Vec) => (a.x === b.x && a.y === b.y) || touching(a, b);
const free = (s: FightState, t: Vec) => inRoom(s, t.x, t.y) && !blockedTiles(s)[tileIndex(t.x, t.y)];

/** Every state one use of a gadget could lead to. */
export function useGadget(from: FightState, gadget: Gadget): FightState[] {
  const out: FightState[] = [];
  const attempt = (change: (s: FightState) => boolean) => {
    const s = cloneState(from);
    const me = s.players[0]!;
    if (me.ap < 1 || !change(s)) return;
    s.alertedAt ??= s.round;
    me.ap--;
    s.undo = [];
    const before = s.enemies.length;
    clearFallen(s, [] as GameEvent[]);
    if (s.enemies.length < before) me.ap++;
    if (me.hp <= 0) s.status = 'lost';
    else if (!s.enemies.length) {
      s.status = 'exploring';
      me.burning = 0;
    }
    out.push(s);
  };
  const me = from.players[0]!;
  const inReach = from.enemies.filter((e) => distance(me, e) <= RANGE && sees(from, me, e));
  if (gadget === 'medkit' && me.hp < me.maxHp) attempt((s) => ((s.players[0]!.hp = Math.min(me.maxHp, me.hp + 5)), true));
  for (const target of inReach) {
    if (gadget === 'grenade') attempt((s) => ([...s.enemies, s.players[0]!].forEach((u) => near(u, target) && hurt(u, 4, false)), true));
    if (gadget === 'flash') attempt((s) => (s.enemies.forEach((e) => near(e, target) && (e.stunned = true)), true));
    if (gadget === 'frost') attempt((s) => {
      s.floor = [...s.floor];
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const t = { x: target.x + dx, y: target.y + dy };
        if (inRoom(s, t.x, t.y) && !s.floor.some((f) => f.x === t.x && f.y === t.y)) s.floor.push({ ...t, kind: 'ice', left: null });
      }
      return true;
    });
    if (gadget === 'swap') attempt((s) => {
      const e = s.enemies.find((u) => u.id === target.id)!;
      const p = s.players[0]!;
      [e.x, e.y, p.x, p.y] = [p.x, p.y, e.x, e.y];
      e.windup = null;
      return true;
    });
    if (gadget === 'grapple' && target.kind !== 'brute' && !touching(me, target)) attempt((s) => {
      const e = s.enemies.find((u) => u.id === target.id)!;
      const spots = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ x: me.x + dx, y: me.y + dy }))).filter((t) => free(s, t));
      spots.sort((a, b) => distance(a, target) - distance(b, target));
      if (!spots[0]) return false;
      Object.assign(e, spots[0], { stunned: true });
      return true;
    });
  }
  if (gadget === 'decoy') for (let dx = -3; dx <= 3; dx += 3) for (let dy = -3; dy <= 3; dy += 3) {
    const t = { x: me.x + dx, y: me.y + dy };
    if ((dx || dy) && free(from, t)) attempt((s) => (s.players.push({ ...s.players[0]!, id: DECOY, ...t, hp: 4, maxHp: 4, ap: 0, ended: true, aiming: null, defending: false, burning: 0 }), true));
  }
  return out;
}

/** Ends the turn, keeping a decoy from ever taking one. */
export function endTurn(s: FightState): FightState {
  const r = applyAction(s, s.players[0]!.id, { type: 'end' });
  if (!r.ok) return s;
  const next = r.state;
  next.players = next.players.filter((p) => p.id !== DECOY || p.hp > 0);
  for (const p of next.players) if (p.id === DECOY) Object.assign(p, { ap: 0, ended: true });
  if (next.players[0]!.hp <= 0) next.status = 'lost';
  return next;
}
