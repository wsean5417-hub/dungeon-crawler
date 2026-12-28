import { ACID, blastOf, blastOn, ENEMY, GRID_W, GUARD, MARKED, WEAPONS } from '../src/engine/balance';
import { directDamage } from '../src/engine/foes';
import { dodging } from '../src/engine/damage';
import { applyAction, cannotShove, cannotThrow, carefulField, inBang, moveField, previewAttack } from '../src/engine/fight';
import { covers, cratesOnly, distance, inCover, sees, touching, unaware, UNREACHED } from '../src/engine/grid';
import { gunOf } from '../src/engine/upgrades';
import type { GameEvent, Action, Enemy, EnemyKind, FightState, Player, Vec } from '../src/engine/types';

/** A stand-in for a person. It judges by eye, as the game never says what enemies will do. */
export interface Skill {
  /** Size of its misjudgements. 3 is roughly the cost of one bite. */
  mistakes: number;
  care: number;
  /** Plays this many of its best ideas forward by one enemy turn before choosing. 0 for people, more for a machine that sees the future. */
  foresight: number;
  /** How often it overlooks what one enemy could do to it, each turn. */
  blind: number;
  /** Parts of the kit it leaves alone. */
  never?: 'sword' | 'gun';
  /** Would rather stay out of reach. */
  kite?: boolean;
  /** A move it never makes, to see what that move is worth. */
  without?: string;
  /** Goes for the room's bonus goal. */
  keen?: boolean;
}
export const SKILLS = {
  careful: { mistakes: 3, care: 1.5, foresight: 0, blind: 0.05 },
  average: { mistakes: 4.5, care: 1.35, foresight: 0, blind: 0.2 },
  sloppy: { mistakes: 6, care: 1.2, foresight: 0, blind: 0.35 },
  seer: { mistakes: 0, care: 1.5, foresight: 14, blind: 0 },
  kiter: { mistakes: 3, care: 2.2, foresight: 0, blind: 0.05, never: 'sword', kite: true },
} satisfies Record<string, Skill>;
export type SkillName = keyof typeof SKILLS;

export function luck(seed: number) {
  let s = seed >>> 0;
  const next = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  for (let i = 0; i < 4; i++) next();
  return next;
}
export const gauss = (next: () => number) => () => Math.sqrt(-2 * Math.log(next() + 1e-9)) * Math.cos(2 * Math.PI * next());

const AIMS = [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
const NEXT = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const isHeavy = (e: Enemy) => ENEMY[e.kind].heavy === true;
/** Those who show a turn ahead where they will hit, and do little otherwise. */
const SLOW = new Set<EnemyKind>(['brute', 'cannoneer', 'yeti', 'armour', 'beetle', 'stoker', 'hammerer', 'burrower', 'warden', 'foreman', 'captain', 'headliner', 'speaker', 'root', 'vine']);
const shows = (e: Enemy) => SLOW.has(e.kind) || (e.kind === 'miner' && e.nature === 'blaster') || (e.kind === 'cinder' && e.nature === 'sparker');
/** Those who hit from afar without warning. */
const shoots = (e: Enemy) => ['trooper', 'spitter', 'drone'].includes(e.kind) || (e.kind === 'commander' && !e.angry) || ((e.kind === 'pirate' || e.kind === 'miner') && e.armed === true) || (e.kind === 'thug' && e.nature === 'bottler');
const rangeOf = (e: Enemy) => ENEMY[e.kind].range ?? WEAPONS.gun.range;

/** Whether being ready to fire that way could catch this enemy as it comes closer. */
const catches = (s: FightState, me: Player, dir: Vec, range: number, e: Enemy) =>
  !shoots(e) && !touching(e, me) && distance(e, me) <= ENEMY[e.kind].move + range && NEXT.some(([dx, dy]) => covers(s, me, dir, { x: e.x + dx, y: e.y + dy }, range));

/** Everything worth considering, leaving out what is bound to be refused or pointless. */
function* options(s: FightState, k: Skill): Generator<Action> {
  const p = s.players[0]!;
  const { range, clip } = gunOf(p);
  if (p.ap > 0) {
    if (p.ammo < clip && k.never !== 'gun') yield { type: 'reload' };
    if (!p.defending) yield { type: 'defend' };
    if (k.never !== 'gun' && p.ammo) {
      for (const [x, y] of AIMS) if (s.enemies.some((e) => catches(s, p, { x, y }, range, e))) yield { type: 'aim', x: p.x + x, y: p.y + y };
    }
  }
  for (const t of [...s.enemies, ...s.barrels]) {
    if (k.never !== 'sword' && previewAttack(s, p, t, 'sword').ok) yield { type: 'attack', weapon: 'sword', target: t.id };
    if (k.never !== 'gun' && previewAttack(s, p, t, 'gun').ok) yield { type: 'attack', weapon: 'gun', target: t.id };
  }
  if (p.ap < 1) return;
  for (const e of s.enemies) if (!cannotShove(s, p, e)) yield { type: 'shove', target: e.id };
  if (p.grenades) {
    const done = new Set<string>();
    for (const e of s.enemies) {
      for (const at of [e, guess(e, p)]) for (let x = at.x - 1; x <= at.x + 1; x++) for (let y = at.y - 1; y <= at.y + 1; y++) {
        if (x < 0 || y < 0 || x >= s.w || y >= s.h || done.has(`${x} ${y}`)) continue;
        done.add(`${x} ${y}`);
        if (!cannotThrow(s, p, { x, y })) yield { type: 'throw', x, y };
      }
    }
  }
}

/** Every place to walk to. Where nothing can happen on the way it leaves out the rules of the game, which take far longer to ask. */
function* walks(s: FightState): Generator<FightState> {
  const p = s.players[0]!;
  if (p.ap < 1) return;
  const field = moveField(s, p);
  const cells = p.hp < p.maxHp ? s.pickups : [];
  const calm = !cells.length && s.alertedAt !== null && !s.floor.some((f) => f.left !== null);
  // Med cells count as in the way here, as walking over one changes things.
  const safe = p.burning ? null : calm ? field : carefulField(cells.length ? { ...s, crates: [...s.crates, ...cells.map(({ x, y }) => ({ x, y, tall: true }))] } : s, p);
  if (safe === field) {
    // Walking twice in a row was already covered from where the first walk began.
    if (s.undo.length) return;
    if (p.ap === 2) {
      const far = moveField(s, { ...p, stats: { ...p.stats, move: p.stats.move * 2 } });
      for (let i = 0; i < far.length; i++) if (far[i] !== UNREACHED && far[i]! > p.stats.move) yield { ...s, players: [{ ...p, x: i % GRID_W, y: Math.floor(i / GRID_W), ap: 0 }] };
    }
  }
  for (let i = 0; i < field.length; i++) {
    if (field[i] === UNREACHED || field[i] === 0) continue;
    const to = { x: i % GRID_W, y: Math.floor(i / GRID_W) };
    if (safe && safe[i] !== UNREACHED) yield { ...s, players: [{ ...p, ...to, ap: p.ap - 1 }], undo: [...s.undo, { id: p.id, x: p.x, y: p.y, path: [] }] };
    else {
      const r = applyAction(s, p.id, { type: 'move', ...to });
      if (r.ok) yield r.state;
    }
  }
}

/** Where a close fighter will probably be after its next turn. */
function guess(e: Enemy, me: Vec): Vec {
  if (shoots(e) || touching(e, me)) return e;
  const { move } = ENEMY[e.kind];
  const gap = distance(e, me);
  const t = gap <= move + 2 ? 1 / Math.max(Math.abs(e.x - me.x), Math.abs(e.y - me.y)) : (gap - move) / gap;
  return { x: Math.round(me.x + (e.x - me.x) * t), y: Math.round(me.y + (e.y - me.y) * t) };
}

/** Health it expects to lose before its next turn: everyone close enough to hurt it does. */
function threat(s: FightState, crates: Uint8Array, unseen: Set<string>): number {
  const me = s.players[0]!;
  const { stats } = me;
  let total = 0;
  let sure = 1;
  let parry = me.defending && stats.parry;
  const hit = (base: number, cover: boolean, shot: boolean) => {
    if (!shot && parry) return void (parry = false);
    let d = base / ((cover ? 2 : 1) * (me.defending ? 2 : 1));
    if (shot && dodging(me)) d /= 2;
    total += Math.max(1, d) * sure;
  };
  for (const e of s.enemies) {
    if (unseen.has(e.id)) continue;
    sure = unaware(s, e) ? 0.2 : 1;
    const { move } = ENEMY[e.kind];
    const gap = distance(e, me);
    const might = directDamage(e) + (e.might ?? 0) + (me.marked ? MARKED : 0);
    if (e.windup && e.trick !== 'eggs') {
      if (e.windup.some((t) => t.x === me.x && t.y === me.y)) hit(might, false, true);
    } else if (e.asleep || shows(e)) continue;
    else if (shoots(e)) {
      if (!e.stunned && gap <= rangeOf(e) && sees(s, e, me)) hit(might, inCover(crates, e, me), true);
    } else if (e.stunned ? isHeavy(e) && touching(e, me) : gap <= move + 2) hit(might, false, false);
  }
  return Math.max(0, total - me.plates);
}

export function appeal(s: FightState, k: Skill, unseen = new Set<string>()): number {
  if (s.status === 'exploring') return 1e6 + (k.keen && s.goal?.status === 'won' ? 1e5 : 0);
  if (s.status === 'lost') return -1e6;
  const me = s.players[0]!;
  const crates = cratesOnly(s);
  const goal = !k.keen || !s.goal ? 0 : s.goal.status === 'failed' ? -12 : 12 * (s.goal.done / s.goal.need);
  let damage = threat(s, crates, unseen) + me.burning * 2 + (!me.stats.hazard && s.floor.some((f) => f.kind === 'acid' && f.x === me.x && f.y === me.y) ? ACID.damage : 0) + (me.held ? 3 : 0);
  let left = 0;
  let nearest = Infinity;
  for (const e of s.enemies) {
    left += Math.max(1, e.hp - e.burning * 2) + 6 - (e.exposed ? 3 : 0) + (e.guarded ? e.hp * 0.6 : 0);
    nearest = Math.min(nearest, distance(e, me));
    // It will not stay open for long.
    if (e.open) left += Math.max(0, distance(e, me) - (k.never === 'sword' ? 5 : 1));
  }
  for (const g of s.grenades) {
    if (inBang(g, me)) damage += g.damage / (me.stats.hazard ? 2 : 1);
    for (const e of s.enemies) if (inBang(g, guess(e, me))) left -= 0.6 * (Math.min(g.damage, e.hp) + (g.damage >= e.hp ? 6 : 0) + (g.flash ? 3 : 0) + (g.napalm ? 2 : 0));
  }
  for (const b of s.barrels) if (b.fuse !== undefined) {
    if (inBang(b, me)) damage += blastOf(b);
    for (const e of s.enemies) if (inBang(b, e)) left -= 0.5 * blastOn(b, e.kind);
  }
  const gun = k.never !== 'gun';
  let ready = 0;
  if (me.aiming) {
    const { range } = gunOf(me);
    const caught = s.enemies.filter((e) => catches(s, me, me.aiming!, range, e)).length;
    ready = caught ? 6 + 4 * (Math.min(caught + s.enemies.filter(isHeavy).length, me.snaps, me.ammo) > 1 ? 1 : 0) : 0;
  }
  // A parry is worth more than the health it saves.
  if (me.defending && me.stats.parry && !me.parried) {
    const near = s.enemies.filter((e) => !shoots(e) && !shows(e) && !e.stunned && distance(e, me) <= ENEMY[e.kind].move + 2);
    const back = me.stats.damage[me.melee];
    if (near.length) ready += 3 + 1.2 * Math.min(...near.map((e) => Math.min(back, e.hp) + (back >= e.hp ? 6 : 0)));
  }
  if (me.defending && !me.stats.parry) for (const e of s.enemies) if (!shoots(e) && !shows(e) && !e.stunned && distance(e, me) <= ENEMY[e.kind].move + 2) ready += 2 + 1.2 * (Math.min(GUARD.damage, e.hp) + (GUARD.damage >= e.hp ? 6 : 0));
  const deadly = damage >= me.hp ? (me.stats.secondWind && !me.saved ? 12 : 1000) : 0;
  return goal + me.hp * 0.8 - left * 1.2 - damage * k.care - deadly + (gun ? me.ammo * 0.5 : 0) + me.grenades * 5 + ready - nearest * (k.kite ? -0.3 : gun ? 0.05 : 0.4);
}

/** Everywhere a turn can end up, chains of bonus actions included. */
function outcomes(start: FightState, k: Skill, came?: Map<FightState, [FightState, string]>): FightState[] {
  const id = start.players[0]!.id;
  const seen = new Set<string>();
  const all: FightState[] = [];
  const add = (s: FightState, from?: FightState, by = 'move') => {
    const p = s.players[0]!;
    let key = `${p.x},${p.y},${p.ammo},${p.defending},${p.aiming?.x},${p.aiming?.y},${p.ap},${p.hp},${p.burning},${p.struck},${s.barrels.length},${s.alertedAt}`;
    for (const e of s.enemies) key += `|${e.number},${e.hp},${e.x},${e.y},${e.stunned},${e.burning},${e.unaware}`;
    for (const g of s.grenades) key += `/${g.x},${g.y}`;
    if (seen.has(key)) return;
    seen.add(key);
    if (from) came?.set(s, [from, by]);
    all.push(s);
  };
  add(start);
  // The list grows as it is walked.
  for (const s of all) {
    if (s.status !== 'fighting') continue;
    for (const w of walks(s)) add(w, s);
    for (const a of options(s, k)) {
      if (a.type === k.without) continue;
      const r = applyAction(s, id, a);
      if (r.ok) add(r.state, s, a.type === 'attack' ? a.weapon : a.type);
    }
  }
  return all;
}

/** Plays one turn, up to but not including ending it. */
export function turn(s: FightState, k: Skill, noise: () => number, chance: () => number, did?: string[]): FightState {
  const came = did && new Map<FightState, [FightState, string]>();
  const all = outcomes(s, k, came);
  // More to choose from should not mean more mistakes, so the more there is, the smaller each one.
  const size = k.mistakes * Math.min(1, 3 / Math.sqrt(2 * Math.log(all.length + 1)));
  const unseen = new Set(s.enemies.filter(() => k.blind && chance() < k.blind).map((e) => e.id));
  const scored = all.map((state) => ({ state, value: appeal(state, k, unseen) + (size ? noise() * size : 0) }));
  if (k.foresight) {
    scored.sort((a, b) => b.value - a.value);
    for (const o of scored.slice(k.foresight)) o.value = -Infinity;
    for (const o of scored.slice(0, k.foresight)) {
      if (o.state.status !== 'fighting') continue;
      const r = applyAction(o.state, s.players[0]!.id, { type: 'end' });
      if (r.ok) o.value = appeal(r.state, k) + r.state.players[0]!.hp * 1.5;
    }
  }
  const best = scored.reduce((a, b) => (b.value > a.value ? b : a)).state;
  // Back along the way that led there.
  for (let at = came?.get(best); at; at = came!.get(at[0])) did!.unshift(at[1]);
  return best;
}

export const TOO_LONG = 40;
/** Plays a fight to its end, and then picks up whatever med cells are left. */
/** `watch` sees what every enemy turn did. */
export function fight(s: FightState, k: Skill, seed: number, watch?: (events: GameEvent[], before: FightState) => void): FightState {
  const [noise, chance] = [gauss(luck(seed)), luck(seed + 99)];
  while (s.status === 'fighting' && s.round <= TOO_LONG) {
    s = turn(s, k, noise, chance);
    const r = applyAction(s, s.players[0]!.id, { type: 'end' });
    if (r.ok) {
      watch?.(r.events, s);
      s = r.state;
    }
  }
  if (s.status !== 'exploring') return s;
  const p = s.players[0]!;
  return { ...s, pickups: [], players: [{ ...p, hp: Math.min(p.maxHp, p.hp + s.pickups.length * p.stats.medCell) }] };
}
