/**
 * Quiet rooms under different rules about who wakes up. Usage: lab/run.sh stealth <seconds> <skill> <rule...>, where a rule is call:shot:blast:sneak:more:packs:door, or `plain` for ordinary rooms.
 * Also tries to slip through to the door, without a fight, over tiles where nobody would see it.
 */
import { GRID_W, STEALTH } from '../src/engine/balance';
import { applyAction, carefulField, pathToExit } from '../src/engine/fight';
import { distanceField, ground, risky, unaware, UNREACHED } from '../src/engine/grid';
import { mix } from '../src/engine/random';
import { makeRoom } from '../src/engine/rooms';
import type { FightState, Recruit } from '../src/engine/types';
import { WORLD_IDS } from '../src/engine/worlds';
import { gauss, luck, SKILLS, type SkillName, turn } from './player';

const [secs, skill, ...rules] = process.argv.slice(2);
const k = SKILLS[skill as SkillName];
const kits: Partial<Recruit>[] = [{}, { melee: 'dagger' }, { gun: 'shotgun', melee: 'axe' }];

/** Heads for the door and never fights. How it ended. */
function sneak(start: FightState): 'out' | 'seen' | 'stuck' {
  let s = start;
  const goal = s.exits[0]!.tiles[0]!;
  let waits = 0;
  for (let round = 0; round < 25; round++) {
    // Two moves ahead: the closest tile to the door by foot, out of sight now and after their next step.
    for (let ap = 0; ap < 2; ap++) {
      const p = s.players[0]!;
      const exit = s.exits.find((e) => pathToExit(s, p, e));
      if (exit) { const r = applyAction(s, p.id, { type: 'exit', exit: exit.id }); if (r.ok) return 'out'; }
      const [risk, foot] = [risky(s, p), distanceField(goal, ground(s))];
      const at = p.y * GRID_W + p.x;
      const cost = (i: number) => foot[i]! + (risk[i] ? (waits > 2 ? 2 : 100) : 0);
      let [best, top] = [at, cost(at)];
      const one = carefulField(s, p);
      one.forEach((d, i) => {
        if (d === UNREACHED || d === 0) return;
        let c = cost(i);
        if (!ap) carefulField(s, { ...p, x: i % GRID_W, y: Math.floor(i / GRID_W) }).forEach((e, j) => { if (e !== UNREACHED) c = Math.min(c, cost(j) + 0.1); });
        if (c < top) [best, top] = [i, c];
      });
      if (best === at) { waits++; break; }
      const r = applyAction(s, p.id, { type: 'move', x: best % GRID_W, y: Math.floor(best / GRID_W) });
      if (r.ok) s = r.state;
      if (s.alertedAt !== null) return 'seen';
    }
    const r = applyAction(s, s.players[0]!.id, { type: 'end' });
    if (r.ok) s = r.state;
    if (s.alertedAt !== null) return 'seen';
  }
  return 'stuck';
}

for (const rule of rules) {
  const quiet = rule !== 'plain';
  if (quiet) { const [call, shot, blast, sneak, more, packs, door] = rule.split(':').map(Number); Object.assign(STEALTH, { call, shot, blast, sneak, more, packs, door }); }
  const sum = { n: 0, won: 0, hurt: 0, rounds: 0, first: 0, most: 0, unseen: 0, out: 0, stuck: 0, foes: 0 };
  const until = Date.now() + (+secs! * 1000) / rules.length;
  for (let seed = 1; Date.now() < until; seed++) {
    const s0 = makeRoom(1 + (seed % 5), quiet ? 'quiet' : 'plain', mix(seed, 9), [{ id: 'p', name: '', ...kits[seed % 3] }], undefined, undefined, { world: WORLD_IDS[seed % WORLD_IDS.length]! });
    s0.goal = null;
    if (quiet) { const end = sneak(s0); if (end !== 'seen') sum[end]++; }
    const [noise, chance] = [gauss(luck(seed)), luck(seed + 99)];
    let s = s0;
    let [first, most, slain] = [-1, 0, 0];
    while (s.status === 'fighting' && s.round <= 40) {
      const before = s;
      s = turn(s, k, noise, chance);
      const awake = () => s.enemies.filter((e) => !unaware(s, e)).length;
      if (before.alertedAt === null && s.alertedAt === null) slain += before.enemies.length - s.enemies.length;
      if (first < 0 && s.alertedAt !== null) first = awake() / s.enemies.length;
      const r = applyAction(s, 'p', { type: 'end' });
      if (r.ok) s = r.state;
      if (s.status === 'fighting') { if (first < 0 && s.alertedAt !== null) first = awake() / s.enemies.length; most = Math.max(most, awake()); }
    }
    sum.n++;
    sum.foes += s0.enemies.length;
    sum.won += +(s.status === 'exploring');
    sum.hurt += 1 - Math.max(0, s.players[0]!.hp) / s.players[0]!.maxHp;
    sum.rounds += s.round;
    sum.first += first > 0 ? first : 0;
    sum.most += most / s0.enemies.length;
    sum.unseen += slain;
  }
  const pc = (x: number) => `${Math.round((100 * x) / sum.n)}%`.padStart(4);
  console.log(`${skill} ${rule}`.padEnd(24), `n ${sum.n}  foes ${(sum.foes / sum.n).toFixed(1)}  won ${pc(sum.won)}  health lost ${pc(sum.hurt)}  rounds ${(sum.rounds / sum.n).toFixed(1)}  awake at first ${pc(sum.first)}, at most ${pc(sum.most)}  slipped out ${pc(sum.out)} stuck ${pc(sum.stuck)}`);
}
