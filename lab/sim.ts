/** Plays draft ideas with the simulated player. Usage: node sim.mjs <seconds> <config>... */
import { ENEMY, PLAYER, READY, SHOVE, WEAPONS } from '../src/engine/balance';
import { applyAction } from '../src/engine/fight';
import { ground, distanceField, tileIndex, UNREACHED } from '../src/engine/grid';
import { dice, mix } from '../src/engine/random';
import { makeRoom } from '../src/engine/rooms';
import type { Enemy, FightState } from '../src/engine/types';
import { appeal, options, random, type Style } from '../tests/player';
import { endTurn, GADGETS, useGadget, type Gadget } from './gadgets';

interface Config {
  /** Changes to the numbers. */
  tune?: () => void;
  gadget?: Gadget;
  uses?: number;
  room?: (s: FightState, roll: (n: number) => number) => void;
  style?: Style;
  /** Calls help every so many rounds, and only so many times. */
  boss?: { hp: number; kind: 'queen' | 'commander'; every?: number; brood?: number; /** Hunts the player from the start, instead of sitting still first. */ hunts?: boolean };
}
const P = PLAYER as { hp: number; ap: number; move: number; swordDamage: number };
const G = WEAPONS.gun as { range: number; clip: number; damage: number };
const plan = (rows: string[]) => (s: FightState) => {
  s.crates = [];
  s.barrels = [];
  const y0 = Math.floor((s.h - rows.length) / 2);
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if ((c === '#' || c === 'T') && x < s.w - 1 && ![...s.players, ...s.enemies].some((u) => u.x === x && u.y === y + y0)) s.crates.push({ x, y: y + y0, ...(c === 'T' && { tall: true }) });
  }));
};
const spill = (kind: 'fire' | 'ice' | 'water', n: number, left: number | null) => (s: FightState, roll: (n: number) => number) => {
  for (let i = 0; i < n; i++) {
    const t = { x: 2 + roll(s.w - 3), y: roll(s.h) };
    if (![...s.crates, ...s.barrels, ...s.enemies, ...s.floor].some((c) => c.x === t.x && c.y === t.y)) s.floor = [...s.floor, { ...t, kind, left }];
  }
};
const C: Record<string, Config> = {
  base: {}, 'room:no barrels': { room: (s) => { s.barrels = []; } },
  // Upgrades, one step each
  'up:health+4': { tune: () => (P.hp += 4) }, 'up:sword+2': { tune: () => (P.swordDamage += 2) }, 'up:gun+1': { tune: () => (G.damage += 1) },
  'up:gun+2': { tune: () => (G.damage += 2) }, 'up:clip+1': { tune: () => (G.clip += 1) }, 'up:clip+2': { tune: () => (G.clip += 2) },
  'up:move+1': { tune: () => (P.move += 1) }, 'up:ready+4': { tune: () => ((READY as { damage: number }).damage += 4) },
  'up:shove+2': { tune: () => ((SHOVE as { damage: number }).damage += 2) }, 'up:action+1': { tune: () => (P.ap += 1) },
  'up:five': { tune: () => ((P.hp += 4), (P.swordDamage += 2), (G.damage += 1), (G.clip += 1), (P.move += 1)) },
  // Classes
  'class:breaker': { tune: () => ((P.hp = 24), (P.swordDamage = 8), (G.clip = 2), (G.damage = 3)) },
  'class:sharpshooter': { tune: () => ((P.hp = 16), (P.swordDamage = 4), (G.clip = 4), (G.damage = 5), ((READY as { damage: number }).damage = 10)) },
  'class:scout': { tune: () => ((P.hp = 16), (P.move = 6), (P.swordDamage = 7)) },
  'class:medic': { tune: () => (P.hp = 18), gadget: 'medkit', uses: 2 },
  'class:engineer': { tune: () => (P.hp = 16), gadget: 'decoy', uses: 2 },
  'class:demolitions': { tune: () => ((P.hp = 18), (P.swordDamage = 5)), gadget: 'grenade', uses: 2 },
  // Habits, to look for one right answer
  'habit:handgun only': { style: { sword: false, atLeast: 0 } }, 'habit:sword only': { style: { gun: false, atLeast: 0 } },
  'habit:no defend': { style: { defend: false, atLeast: 0 } }, 'habit:ambusher': { style: { ambush: 2, atLeast: 0 } },
  // Room shapes
  'room:open arena': { room: plan(['............', '............', '....#....#..', '............', '............', '..#....#....', '............', '............']) },
  'room:two lanes': { room: plan(['............', '............', '............', '...#TT#T#...', '...#T#TT#...', '............', '............', '............']) },
  'room:pillars': { room: plan(['............', '..T..T..T...', '............', '....#..#....', '....#..#....', '............', '..T..T..T...', '............']) },
  'room:ring': { room: plan(['............', '............', '...####.#...', '...#....#...', '........#...', '...#.####...', '............', '............']) },
  'room:trenches': { room: plan(['...#...#....', '...#...#....', '...#........', '.......#....', '...#...#....', '...#........', '...#...#....', '.......#....']) },
  'room:cluttered': { room: plan(['..#...#..#..', '....#...#...', '..#..#......', '...#...#..#.', '.....#...#..', '..#....#....', '...#.#...#..', '......#..#..']) },
  // World twists
  'world:frozen': { room: spill('ice', 18, null) }, 'world:volcanic': { room: spill('fire', 7, 99) }, 'world:flooded': { room: spill('water', 16, null) },
  // Enemies
  'enemy:tougher +25% health': { tune: () => { for (const e of Object.values(ENEMY)) (e as { hp: number }).hp = Math.round(e.hp * 1.25); } },
  'enemy:harder +1 damage': { tune: () => { for (const e of Object.values(ENEMY)) (e as { damage: number }).damage += 1; } },
  'boss:queen 40, endless brood': { boss: { hp: 40, kind: 'queen' } }, 'boss:queen 32, brood of 4': { boss: { hp: 32, kind: 'queen', every: 3, brood: 4 } },
  'boss:queen 40, brood of 4': { boss: { hp: 40, kind: 'queen', every: 3, brood: 4 } }, 'boss:queen 50, brood of 4': { boss: { hp: 50, kind: 'queen', every: 3, brood: 4 } }, 'boss:queen 40, brood of 6': { boss: { hp: 40, kind: 'queen', every: 2, brood: 6 } },
  'boss:hunting queen 32': { boss: { hp: 32, kind: 'queen', every: 3, brood: 4, hunts: true } }, 'boss:hunting queen 40': { boss: { hp: 40, kind: 'queen', every: 3, brood: 4, hunts: true } }, 'boss:hunting queen 50': { boss: { hp: 50, kind: 'queen', every: 3, brood: 4, hunts: true } },
  'boss:commander 24, 2 calls': { boss: { hp: 24, kind: 'commander', every: 3, brood: 2 } }, 'boss:commander 32, 3 calls': { boss: { hp: 32, kind: 'commander', every: 3, brood: 3 } },
};
// Combinations, and an upgraded character against a harder second world.
const both = (...names: string[]): Config => ({ tune: () => names.forEach((n) => C[n]!.tune?.()), gadget: names.map((n) => C[n]!.gadget).find(Boolean) });
C['stack:gun+2, clip+2'] = both('up:gun+2', 'up:clip+2');
C['stack:sword+2, action+1'] = both('up:sword+2', 'up:action+1');
C['stack:sharpshooter, five upgrades'] = both('class:sharpshooter', 'up:five');
C['stack:five upgrades, tougher enemies'] = both('up:five', 'enemy:tougher +25% health', 'enemy:harder +1 damage');
C['stack:five upgrades, enemies +50%, +2'] = both('up:five', 'enemy:tougher +25% health', 'enemy:tougher +25% health', 'enemy:harder +1 damage', 'enemy:harder +1 damage');
C['stack:nothing, tougher enemies'] = both('enemy:tougher +25% health', 'enemy:harder +1 damage');
for (const g of GADGETS) C[`gadget:${g}`] = { gadget: g };

const NAME = 'boss';
interface Extra { acid: number[]; nth: number }

/** While the boss holds back, it is scenery to the ordinary rules, and acts by its own. */
function bossTurn(s: FightState, x: Extra, { kind, every = 2, brood = 99, hunts = false }: NonNullable<Config['boss']>): FightState {
  const boss = s.enemies.find((e) => e.id === NAME);
  if (!boss || (!hunts && boss.hp <= boss.maxHp / 2)) return endTurn(s);
  const others = s.enemies.filter((e) => e !== boss);
  let next: FightState;
  if (hunts) next = endTurn(s);
  else if (others.length) {
    next = endTurn({ ...s, enemies: others, crates: [...s.crates, { x: boss.x, y: boss.y }] });
    next.crates = s.crates;
    if (next.status === 'exploring') next.status = 'fighting';
  } else {
    next = structuredClone(s);
    Object.assign(next.players[0]!, { ap: PLAYER.ap, defending: false, aiming: null, ended: false });
    next.round++;
  }
  if (next.status !== 'fighting') return next;
  if (!hunts) next.enemies.unshift({ ...boss });
  const now = next.enemies.find((e) => e.id === NAME);
  if (!now) return next;
  const me = next.players[0]!;
  // Acid lands where it was aimed last round.
  if (x.acid.includes(tileIndex(me.x, me.y))) me.hp = Math.max(0, me.hp - 4);
  if (me.hp <= 0) next.status = 'lost';
  x.acid = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => tileIndex(me.x + dx!, me.y + dy!));
  if (next.round % every === 0 && x.nth < brood && next.enemies.length < 4) {
    const minion = kind === 'queen' ? 'crawler' : 'trooper';
    const spot = [[-1, 0], [-1, 1], [-1, -1], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: now.x + dx!, y: now.y + dy! })).find((t) => t.x >= 0 && t.x < s.w && t.y >= 0 && t.y < s.h && ![...next.players, ...next.enemies, ...next.crates].some((u) => u.x === t.x && u.y === t.y));
    if (spot) next.enemies.push({ id: `m${x.nth}`, number: 9, name: '', kind: minion, nature: minion === 'crawler' ? (x.nth % 2 ? 'flanker' : 'charger') : x.nth % 2 ? 'hunter' : 'marksman', ...spot, hp: ENEMY[minion].hp, maxHp: ENEMY[minion].hp, burning: 0, windup: null, charging: false, stunned: false });
    x.nth++;
  }
  return next;
}

function play(cfg: Config, room: number, seed: number, mistakes: number) {
  const gauss = random(seed * 7919 + room);
  const roll = dice(mix(seed, 77));
  let s = makeRoom(seed, room, mix(seed, room), [{ id: 'p', name: '' }]);
  // Compared awake, unless the room itself is quiet in the base game too.
  cfg.room?.(s, roll);
  if (cfg.boss) {
    const { hp } = cfg.boss;
    const boss: Enemy = { ...s.enemies[0]!, id: NAME, kind: 'brute', nature: 'smasher', hp, maxHp: hp, x: s.w - 2, y: Math.floor(s.h / 2) };
    s.crates = s.crates.filter((c) => c.x !== boss.x || c.y !== boss.y);
    s.barrels = s.barrels.filter((c) => c.x !== boss.x || c.y !== boss.y);
    s.enemies = [boss, ...s.enemies.filter((e) => e.kind === 'crawler' && (e.x !== boss.x || e.y !== boss.y)).slice(0, 2)];
    s.alertedAt = 1;
  }
  const walks = distanceField(s.players[0]!, ground(s));
  if (s.enemies.some((e) => walks[tileIndex(e.x, e.y)] === UNREACHED)) return null;
  const extra: Extra = { acid: [], nth: 0 };
  let left = cfg.gadget ? (cfg.uses ?? 1) : 0;
  const style = cfg.style ?? { atLeast: 0 };
  while (s.status === 'fighting' && s.round < 40) {
    const seen = new Map<string, [FightState, number]>();
    const add = (state: FightState, uses: number) => {
      const p = state.players[0]!;
      const key = [uses, p.x, p.y, p.ammo, p.defending, p.aiming, p.ap, p.hp, p.burning, state.barrels.length, state.players.length, ...state.enemies.map((e) => [e.id, e.hp, e.x, e.y, e.stunned])].join();
      if (!seen.has(key)) seen.set(key, [state, uses]);
    };
    add(s, left);
    for (const [from, uses] of seen.values()) {
      if (from.status !== 'fighting' || from.players[0]!.ap < 1 || seen.size > 6000) continue;
      for (const a of options(from, style)) {
        const r = applyAction(from, 'p', a);
        if (r.ok) add(r.state, uses);
      }
      if (uses) for (const n of useGadget(from, cfg.gadget!)) add(n, uses - 1);
    }
    let best = -Infinity;
    for (const [state, uses] of seen.values()) {
      const p = state.players[0]!;
      const dodge = extra.acid.includes(tileIndex(p.x, p.y)) ? 6 : 0;
      // Stunned enemies and a decoy both save damage; the player knows it, and does not waste gadgets.
      const saved = state.enemies.filter((e) => e.stunned).length * 2.5 + (state.players.length > 1 ? 4 : 0);
      // Someone who wants to win walks up to a boss that will not come to them.
      const b = state.enemies.find((e) => e.id === NAME);
      const shy = b ? Math.max(0, Math.abs(b.x - p.x) + Math.abs(b.y - p.y) - 5) * 1.5 : 0;
      const v = appeal(state, style) + gauss() * mistakes - dodge - shy + saved + uses * 2;
      if (v > best) [best, s, left] = [v, state, uses];
    }
    if (s.status === 'fighting') s = cfg.boss ? bossTurn(s, extra, cfg.boss) : endTurn(s);
  }
  return { won: s.status === 'exploring', hp: s.players[0]!.hp, rounds: s.round, stuck: s.status === 'fighting' };
}

const [, , secs, ...names] = process.argv;
if (secs === 'list') console.log(Object.keys(C).join('\n'));
else for (const name of names) {
  const cfg = C[name]!;
  // One idea at a time: put every number back first.
  const keep = JSON.stringify([PLAYER, WEAPONS.gun, READY, SHOVE, ENEMY]);
  cfg.tune?.();
  const end = Date.now() + +secs! * 1000;
  let n = 0, won = 0, hp = 0, rounds = 0, stuck = 0, skipped = 0;
  for (let seed = 1; Date.now() < end && n < 240; seed++) for (const room of cfg.boss ? [4] : [3, 4, 5]) {
    const r = play(cfg, room, seed * 31, 5);
    if (!r) { skipped++; continue; }
    n++;
    won += +r.won;
    stuck += +r.stuck;
    hp += r.hp;
    rounds += r.rounds;
  }
  console.log(`${name.padEnd(28)} n ${String(n).padStart(3)}  won ${String(Math.round((100 * won) / n)).padStart(3)}% ±${Math.round(196 * Math.sqrt((won / n) * (1 - won / n) / n))}  health left ${((100 * hp) / n / PLAYER.hp).toFixed(0).padStart(3)}%  rounds ${(rounds / n).toFixed(1)}${stuck ? `  stuck ${stuck}` : ''}${skipped ? `  skipped ${skipped}` : ''}`);
  const old = JSON.parse(keep);
  [PLAYER, WEAPONS.gun, READY, SHOVE].forEach((o, i) => Object.assign(o, old[i]));
  for (const k of Object.keys(ENEMY) as (keyof typeof ENEMY)[]) Object.assign(ENEMY[k], old[4][k]);
}
