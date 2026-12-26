/** How a boss fight goes by how it starts. Usage: lab/run.sh start <seconds> <boss> <skill>. Shelter: the player can reach cover from the boss with one move. */
import { moveField } from '../src/engine/fight';
import { cratesOnly, inCover, UNREACHED } from '../src/engine/grid';
import { GRID_W } from '../src/engine/balance';
import { mix } from '../src/engine/random';
import { makeTest } from '../src/engine/rooms';
import type { BossKind } from '../src/engine/types';
import { fight, SKILLS, type SkillName } from './player';

const [seconds, boss, skill] = process.argv.slice(2) as [string, BossKind, SkillName];
/** Health lost to each kind of thing, and the round it was lost in. */
const by = new Map<string, number>();
const sums: Record<string, { n: number; won: number; hurt: number; rounds: number }> = {};
const stop = Date.now() + +seconds * 1000;
for (let seed = 1; Date.now() < stop; seed++) {
  const s = makeTest('plain', [], mix(seed * 7919, 3), { id: 'p', name: '' }, { boss });
  const [me, him] = [s.players[0]!, s.enemies[0]!];
  const crates = cratesOnly(s);
  const shelter = [...moveField(s, me)].some((d, i) => d !== UNREACHED && inCover(crates, him, { x: i % GRID_W, y: Math.floor(i / GRID_W) }));
  const end = fight(s, SKILLS[skill], mix(seed * 7919, 500), (events, before) => {
    const add = (what: string, h: { target: string; damage: number }) => h.target === 'p' && by.set(what, (by.get(what) ?? 0) + h.damage);
    let sent = '';
    for (const e of events) {
      if (e.type === 'order') sent = e.order;
      const kind = 'id' in e ? (before.enemies.find((f) => f.id === e.id)?.kind ?? 'new') : '';
      if (e.type === 'attack') add(`${kind} ${e.style}${kind !== boss && sent === 'advance' ? ' (sent)' : ''}`, e.hit);
      else if (e.type === 'strike') e.hits.forEach((h) => add(`${kind} ${e.trick}`, h));
      else if ('hits' in e) e.hits.forEach((h) => add(e.type, h));
      else if ('hit' in e) add(e.type, e.hit);
      if (e.type === 'attack' && kind !== boss) sent = '';
    }
  });
  for (const key of ['all', `${shelter ? 'shelter' : 'NO shelter'}, ${inCover(crates, me, him) ? 'boss IN cover' : 'boss in the open'}`]) {
    const o = (sums[key] ??= { n: 0, won: 0, hurt: 0, rounds: 0 });
    o.n++; o.won += +(end.status === 'exploring'); o.hurt += 1 - Math.max(0, end.players[0]!.hp) / 20; o.rounds += end.round;
  }
}
for (const [key, o] of Object.entries(sums).sort()) console.log(`${boss} ${skill} ${key.padEnd(32)} n ${String(o.n).padStart(4)}  won ${((100 * o.won) / o.n).toFixed(0)}%  hurt ${((100 * o.hurt) / o.n).toFixed(0)}%  rounds ${(o.rounds / o.n).toFixed(1)}`);
const { n } = sums.all!;
console.log([...by].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / n).toFixed(1)}`).join(', '));
