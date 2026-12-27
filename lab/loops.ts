/**
 * Hunts for places to stand, or ways to go back and forth, where a boss never gets to attack while the player keeps hitting it. Looks two turns ahead at everything the player could do,
 * knowing exactly what the boss will do. Rounds count as idle if it neither hurt anyone nor got an attack ready. Usage: lab/run.sh loops <seconds> <boss...>
 */
import { GRID_W } from '../src/engine/balance';
import { applyAction, moveField, previewAttack } from '../src/engine/fight';
import { UNREACHED } from '../src/engine/grid';
import { mix } from '../src/engine/random';
import { makeTest } from '../src/engine/rooms';
import type { Action, BossKind, FightState, GameEvent } from '../src/engine/types';

const [secs, ...bosses] = process.argv.slice(2);
const kit = JSON.parse(process.env.KIT ?? '{}');
const hpOf = (s: FightState) => s.enemies.reduce((n, e) => n + e.hp, 0);

interface Way { acts: Action[]; s: FightState; events: GameEvent[]; score: number; idle: boolean; dealt: number }
/** Every attack before or after every walk, or two attacks, and what comes of it. */
function turns(s: FightState): Way[] {
  const out: Way[] = [];
  const act = (at: FightState, a: Action) => { const r = applyAction(at, 'p', a); return r.ok ? r.state : null; };
  const hits = (at: FightState): Action[] => at.players[0]!.ap < 1 || at.status !== 'fighting' ? [] : [
    ...at.enemies.flatMap((e) => (['sword', 'gun'] as const).filter((w) => previewAttack(at, at.players[0]!, e, w).ok).map((weapon): Action => ({ type: 'attack', weapon, target: e.id }))),
    ...(at.players[0]!.ammo < 1 ? [{ type: 'reload' } as Action] : [])];
  const walks = (at: FightState): Action[] => {
    if (at.players[0]!.ap < 1 || at.status !== 'fighting') return [];
    const list: Action[] = [];
    moveField(at, at.players[0]!).forEach((d, i) => { if (d && d !== UNREACHED) list.push({ type: 'move', x: i % GRID_W, y: Math.floor(i / GRID_W) }); });
    return list;
  };
  const done = (at: FightState, acts: Action[]) => {
    const dealt = hpOf(s) - hpOf(at);
    if (at.status !== 'fighting') return void out.push({ acts, s: at, events: [], score: 100, idle: true, dealt });
    const r = applyAction(at, 'p', { type: 'end' });
    if (!r.ok) return;
    const hurt = at.players[0]!.hp - r.state.players[0]!.hp;
    const idle = hurt <= 0 && !r.state.enemies.some((e) => e.windup) && !r.events.some((e) => e.type === 'attack' || e.type === 'strike' || e.type === 'lob');
    out.push({ acts, s: r.state, events: r.events, idle, dealt, score: (idle ? 20 : 0) - hurt * 4 + Math.min(12, dealt) + (r.state.status === 'lost' ? -200 : 0) });
  };
  const again = (at: FightState, acts: Action[], left: number) => {
    done(at, acts);
    if (!left) return;
    for (const h of hits(at)) { const n = act(at, h); if (n) again(n, [...acts, h], left - 1); }
  };
  again(s, [], 2);
  for (const w of walks(s)) { const n = act(s, w); if (n) again(n, [w], 1); }
  for (const h of hits(s)) { const n = act(s, h); if (n) for (const w of walks(n)) { const m = act(n, w); if (m) done(m, [h, w]); } }
  return out;
}

for (const boss of bosses as BossKind[]) {
  const until = Date.now() + (+secs! * 1000) / bosses.length;
  const sum = { n: 0, won: 0, rounds: 0, idle: 0, lost: 0, long: 0 };
  const worst: { streak: number; text: string }[] = [];
  for (let seed = 1; Date.now() < until; seed++) {
    let s: FightState = makeTest('plain', [], mix(seed, 3), { id: 'p', name: '', ...kit }, { boss, level: +(process.env.LEVEL ?? 1) });
    let [streak, best, dealt] = [0, 0, 0];
    let [log, keep]: [string[], string[]] = [[], []];
    let over = false;
    while (s.status === 'fighting' && s.round < 45) {
      if (Date.now() > until) { over = true; break; }
      const all = turns(s).sort((a, b) => b.score - a.score).slice(0, 7);
      let [pick, top] = [all[0]!, -Infinity];
      for (const w of all) {
        const v = w.s.status === 'fighting' ? w.score + 0.8 * Math.max(...turns(w.s).map((x) => x.score)) : w.score;
        if (v > top) [pick, top] = [w, v];
      }
      const was = s;
      s = pick.s;
      sum.rounds++;
      if (pick.idle && pick.dealt > 0) { sum.idle++; streak++; dealt += pick.dealt; log.push(`${s.players[0]!.x},${s.players[0]!.y} hit ${pick.dealt} | ${s.enemies.map((e) => `${e.kind}${e.angry ? '!' : ''} ${e.x},${e.y} f${e.facing ? `${e.facing.x},${e.facing.y}` : ''} ${e.hp}`).join(' ')} | ${pick.events.map((e) => e.type).filter((t) => !['enemyPhase', 'round'].includes(t)).join(' ')}`); }
      else { if (streak > best) [best, keep] = [streak, [`seed ${seed} round ${was.round} crates ${s.crates.map((c) => `${c.x},${c.y}`).join(' ')}`, ...log]]; streak = 0; dealt = 0; log = []; }
    }
    if (over) break;
    if (streak > best) [best, keep] = [streak, [`seed ${seed} crates ${s.crates.map((c) => `${c.x},${c.y}`).join(' ')}`, ...log]];
    sum.n++;
    if (s.status === 'exploring') sum.won++;
    sum.lost += 1 - Math.max(0, s.players[0]!.hp) / s.players[0]!.maxHp;
    sum.long += +(best >= 4);
    worst.push({ streak: best, text: keep.join('\n    ') });
  }
  worst.sort((a, b) => b.streak - a.streak);
  console.log(`${boss.padEnd(10)} fights ${sum.n}  won ${Math.round((100 * sum.won) / sum.n)}%  health lost ${Math.round((100 * sum.lost) / sum.n)}%  idle while hit ${Math.round((100 * sum.idle) / sum.rounds)}% of rounds  4 or more in a row in ${Math.round((100 * sum.long) / sum.n)}% of fights  longest ${worst.slice(0, 5).map((w) => w.streak).join(' ')}`);
  if (process.env.SHOW) for (const w of worst.slice(0, +process.env.SHOW)) console.log('  ', w.text);
}
