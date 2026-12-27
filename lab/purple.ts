/**
 * What the purple tiles promise and what comes of it. For every enemy alone, at the end of every turn of a player: was the player
 * on one of its tiles, how far away, and did it hit, get ready, or only come closer? Usage: lab/run.sh purple <seconds> <skill> <first seed>
 */
import { strikesNow, threatened } from '../src/engine/ai';
import { applyAction } from '../src/engine/fight';
import { unaware } from '../src/engine/grid';
import { mix } from '../src/engine/random';
import { makeRoom, ROOMS } from '../src/engine/rooms';
import type { FightState, WorldId } from '../src/engine/types';
import { GRID_W } from '../src/engine/balance';
import { gauss, luck, SKILLS, type SkillName, TOO_LONG, turn } from './player';

const [secs, skill, first] = process.argv.slice(2) as [string, SkillName, string];
const worlds: WorldId[] = ['station', 'pirate', 'mine', 'castle', 'jungle', 'volcano', 'neon', 'tomb'];
type Row = { n: number; hit: number; ready: number; near: number; none: number; steps: number };
const rows = new Map<string, Row>();
const add = (key: string, what: 'hit' | 'ready' | 'near' | 'none', steps: number) => {
  const r = rows.get(key) ?? rows.set(key, { n: 0, hit: 0, ready: 0, near: 0, none: 0, steps: 0 }).get(key)!;
  r.n++;
  r[what]++;
  r.steps += steps;
};
const end = Date.now() + +secs * 1000;
let fights = 0;
for (let n = +first; Date.now() < end; n++, fights++) {
  const world = worlds[n % 7]!;
  let s: FightState = { ...makeRoom(1 + (n % (ROOMS - 1)), (['plain', 'guards', 'plain', 'nest', 'lair'] as const)[n % 5]!, mix(n, 9), [{ id: 'p', name: '' }], undefined, undefined, { level: 1 + (n % 7), world }), goal: null };
  const [noise, chance] = [gauss(luck(mix(n, 5))), luck(mix(n, 6))];
  while (s.status === 'fighting' && s.round <= TOO_LONG) {
    s = turn(s, SKILLS[skill], noise, chance, []);
    if (s.status !== 'fighting') break;
    const me = s.players[0]!;
    for (const e of s.enemies) {
      if (unaware(s, e)) continue;
      const at = me.y * GRID_W + me.x;
      const on = threatened(s, e)[at] ? (strikesNow(s, e)[at] ? 2 : 1) : 0;
      const gap = Math.max(Math.abs(e.x - me.x), Math.abs(e.y - me.y));
      const alone = applyAction({ ...s, enemies: [e] }, 'p', { type: 'end' });
      if (!alone.ok) continue;
      let what: 'hit' | 'ready' | 'near' | 'none' = 'none';
      let steps = 0;
      let how = '';
      for (const v of alone.events as { type: string; id?: string; path?: unknown[]; hits?: { target: string }[]; hit?: { target: string } }[]) {
        if (v.id !== e.id) continue;
        if (v.hits?.some((h) => h.target === 'p') || v.hit?.target === 'p') { what = 'hit'; how = `${v.type}${'trick' in v ? `:${(v as { trick?: string }).trick}` : ''}`; }
        else if (what !== 'hit' && ['windup', 'aim', 'stance', 'throw', 'mark', 'burst'].includes(v.type)) what = 'ready';
        else if (v.type === 'move') {
          steps += v.path!.length;
          if (what === 'none') what = 'near';
        }
      }
      if (what === 'hit') add(`HOW ${e.kind}${e.nature ? `/${e.nature}` : ''} ${['CLEAR ', 'FAINT ', 'strong'][on]} ${how} ${e.windup ? 'was ready' : 'at once'} ${gap <= 1 ? 'beside' : 'from afar'}`, what, steps);
      add(`${e.kind}${e.nature ? `/${e.nature}` : ''} ${['clear ', 'faint ', 'STRONG'][on]} ${gap <= 1 ? 'beside' : gap}`, what, steps);
      add(`${e.kind} all ${['clear ', 'faint ', 'STRONG'][on]}`, what, steps);
      add(`ALL ${['clear ', 'faint ', 'STRONG'][on]} ${gap <= 1 ? 1 : gap}`, what, steps);
    }
    const r = applyAction(s, 'p', { type: 'end' });
    if (r.ok) s = r.state;
  }
}
console.log(fights, 'fights');
for (const [k, r] of [...rows].sort((a, b) => (a[0] < b[0] ? -1 : 1))) if ((r.n > 15 || k.includes('CLEAR') || k.includes('FAINT')) && (k.includes('all') || k.startsWith('HOW') || k.startsWith('ALL') || process.argv[5])) console.log(`${k.padEnd(34)} n ${String(r.n).padStart(5)}  hits ${pc(r.hit / r.n)}  gets ready ${pc(r.ready / r.n)}  only comes closer ${pc(r.near / r.n)}  neither ${pc(r.none / r.n)}  tiles moved ${(r.steps / r.n).toFixed(1)}`);
function pc(x: number) {
  return `${(100 * x).toFixed(0)}%`.padStart(4);
}
