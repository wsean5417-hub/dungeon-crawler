/** After a dive that missed: step out of dives, chase the Hive Queen and swing until she falls. Counts how much she gets done. Usage: lab/run.sh hug */
import { applyAction, moveField } from '../src/engine/fight';
import { GRID_W } from '../src/engine/balance';
import { distance, UNREACHED } from '../src/engine/grid';
import { makeTest } from '../src/engine/rooms';
import type { Action, FightState } from '../src/engine/types';

const N = 300;
const sum = { won: 0, turns: 0, hurt: 0, unhurt: 0, early: 0, down: 0 };
for (let seed = 1; seed <= N; seed++) {
  let s: FightState = makeTest('plain', [], seed, { id: 'p', name: '' }, { boss: 'queen' });
  const beside = [[-1, 0], [0, 1], [0, -1], [1, 0]].map(([x, y]) => ({ x: s.enemies[0]!.x + x!, y: s.enemies[0]!.y + y! })).find((t) => t.x >= 0 && t.y >= 0 && t.x < s.w && t.y < s.h && !s.crates.some((c) => c.x === t.x && c.y === t.y) && !s.barrels.some((c) => c.x === t.x && c.y === t.y));
  if (!beside) continue;
  Object.assign(s.players[0]!, beside);
  Object.assign(s.enemies[0]!, { clock: 1, stunned: true });
  for (let turn = 0; turn < 25 && s.status === 'fighting'; turn++) {
    const act = (a: Action) => { const r = applyAction(s, 'p', a); if (r.ok) s = r.state; return r.ok; };
    for (let tries = 0; tries < 6 && s.status === 'fighting' && s.players[0]!.ap > 0; tries++) {
      const red = s.enemies.flatMap((e) => e.windup ?? []);
      const bad = (x: number, y: number) => red.some((r) => r.x === x && r.y === y);
      const stuck = bad(s.players[0]!.x, s.players[0]!.y) && s.players[0]!.ap === 1;
      if (!stuck && act({ type: 'attack', weapon: 'sword', target: 'enemy:0' })) continue;
      const q = s.enemies.find((e) => e.id === 'enemy:0');
      if (!q) { if (!act({ type: 'attack', weapon: 'gun', target: s.enemies[0]!.id }) && !act({ type: 'reload' })) break; continue; }
      let to = -1; let top = Infinity;
      moveField(s, s.players[0]!).forEach((d, i) => { const far = distance({ x: i % GRID_W, y: Math.floor(i / GRID_W) }, q); if (d > 0 && d !== UNREACHED && far < top && !bad(i % GRID_W, Math.floor(i / GRID_W))) [to, top] = [i, far]; });
      if (to < 0 || !act({ type: 'move', x: to % GRID_W, y: Math.floor(to / GRID_W) })) break;
    }
    sum.turns++;
    if (turn === 3) { const left = s.enemies.find((e) => e.id === 'enemy:0')?.hp ?? 0; sum.early += 46 - left; if (!left) sum.down++; }
    if (turn < 3 && s.status !== 'fighting') { sum.early += s.players[0]!.hp > 0 ? 46 : 0; sum.down += +(s.players[0]!.hp > 0); }
    if (s.status === 'fighting') act({ type: 'end' });
  }
  if (s.status === 'exploring') sum.won++;
  const lost = 20 - s.players[0]!.hp;
  sum.hurt += lost;
  if (!lost) sum.unhurt++;
}
console.log(`beaten ${((100 * sum.won) / N).toFixed(0)}%, after ${(sum.turns / N).toFixed(1)} turns, ${(sum.hurt / N).toFixed(1)} health lost, she loses ${(sum.early / N).toFixed(0)} of 46 in the first 4 turns and is down in ${((100 * sum.down) / N).toFixed(0)}%, without a scratch ${((100 * sum.unhurt) / N).toFixed(0)}%`);
