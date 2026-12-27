/** How often each bonus goal comes off for someone who goes for it, and what trying costs. Usage: lab/run.sh goals <seconds> <skill> <first seed> <0 or 1: tries for it> */
import { mix } from '../src/engine/random';
import { makeRoom } from '../src/engine/rooms';
import type { RoomKind } from '../src/engine/types';
import { fight, SKILLS, type SkillName } from './player';

const [secs, skill, first, tries] = process.argv.slice(2) as [string, SkillName, string, string];
const k = { ...SKILLS[skill], keen: +tries === 1 };
const end = Date.now() + +secs * 1000;
for (let n = +first; Date.now() < end; n++) {
  const room = n % 6;
  const kind: RoomKind = room && n % 3 === 0 ? (['nest', 'guards', 'lair'] as const)[n % 9 / 3 | 0]! : 'plain';
  const s = makeRoom(room, kind, mix(n, 9), [{ id: 'p', name: '' }]);
  if (!s.goal) continue;
  const e = fight(s, k, mix(n, 500));
  console.log(JSON.stringify({ goal: s.goal.kind, room, met: e.goal?.status === 'won', won: e.status === 'exploring', cost: 20 - Math.max(0, e.players[0]!.hp) }));
}
