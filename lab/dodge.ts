/** Shoots once, then walks as far from the bosses as it can, off the red tiles. Nothing cleverer: how much does that alone win? Usage: lab/run.sh dodge <fights> <boss...> */
import { GRID_W } from '../src/engine/balance';
import { applyAction, moveField, previewAttack } from '../src/engine/fight';
import { UNREACHED } from '../src/engine/grid';
import { mix } from '../src/engine/random';
import { makeTest } from '../src/engine/rooms';
import type { Action, BossKind, FightState } from '../src/engine/types';

const [n, ...bosses] = process.argv.slice(2);
const upgrades = JSON.parse(process.env.UP ?? '{}');
for (const boss of bosses as BossKind[]) {
  let [won, hurt, near, rounds, hits] = [0, 0, 0, 0, 0];
  for (let seed = 1; seed <= +n!; seed++) {
    let s: FightState = makeTest('plain', [], mix(seed, 3), { id: 'p', name: '', upgrades }, { boss, level: +(process.env.LEVEL ?? 1) });
    const act = (a: Action) => { const r = applyAction(s, 'p', a); if (r.ok) s = r.state; return r.ok; };
    const gap = (x: number, y: number) => s.enemies.reduce((m, e) => { const d = Math.max(Math.abs(e.x - x), Math.abs(e.y - y)); return Math.min(m, d); }, 99);
    while (s.status === 'fighting' && s.round < 60) {
      const me = () => s.players[0]!;
      const walk = () => {
        const field = moveField(s, me());
        const red = new Set(s.enemies.flatMap((e) => e.windup ?? []).map((t) => t.y * GRID_W + t.x));
        let [best, top] = [-1, -Infinity];
        field.forEach((d, i) => {
          if (d === UNREACHED) return;
          const [x, y] = [i % GRID_W, Math.floor(i / GRID_W)];
          // Not into a corner, and in range for the next shot.
          const g = gap(x, y);
          const v = Math.min(g, 5) * 10 - (red.has(i) ? 500 : 0) - (g > 6 ? 5 : 0) - (Math.abs(x - s.w / 2) + Math.abs(y - s.h / 2)) - d * 0.1 - (s.floor.some((f) => f.x === x && f.y === y) ? 60 : 0);
          if (v > top) [best, top] = [i, v];
        });
        if (best >= 0 && best !== me().y * GRID_W + me().x) act({ type: 'move', x: best % GRID_W, y: Math.floor(best / GRID_W) });
      };
      for (let k = 0; k < 4 && s.status === 'fighting' && me().ap > 1; k++) {
        const t = s.enemies.filter((e) => previewAttack(s, me(), e, 'gun').ok).sort((a, b) => a.hp - b.hp)[0];
        if (!(t && act({ type: 'attack', weapon: 'gun', target: t.id })) && !act({ type: 'reload' })) break;
      }
      if (s.status === 'fighting') walk();
      if (s.status !== 'fighting') break;
      const was = me().hp;
      act({ type: 'end' });
      if (me().hp < was) hits++;
      if (gap(me().x, me().y) <= 1) near++;
      rounds++;
    }
    if (s.status === 'exploring') won++;
    hurt += 1 - Math.max(0, s.players[0]!.hp) / s.players[0]!.maxHp;
  }
  console.log(boss.padEnd(10), `won ${Math.round((100 * won) / +n!)}%  health lost ${Math.round((100 * hurt) / +n!)}%  rounds ${(rounds / +n!).toFixed(1)}  hit in ${Math.round((100 * hits) / rounds)}% and beside you after ${Math.round((100 * near) / rounds)}% of rounds`);
}
