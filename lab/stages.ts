/**
 * Whole runs, room by room: where lives are lost, what each room costs, and how often bonus goals come off.
 * Usage: lab/run.sh stages <seconds> <skill> <first seed>   prints one line of JSON per room played
 */
import { mix } from '../src/engine/random';
import { ROOMS } from '../src/engine/rooms';
import { behind, bossOf, enterRoom, isHarder, loseLife, nextRoom, offer, startRun } from '../src/engine/run';
import type { RoomKind } from '../src/engine/types';
import { fight, SKILLS, type SkillName, TOO_LONG } from './player';

const [secs, skill, first] = process.argv.slice(2) as [string, SkillName | 'gunner' | 'sworder', string];
const k = skill === 'gunner' ? { ...SKILLS.average, never: 'sword' as const } : skill === 'sworder' ? { ...SKILLS.average, never: 'gun' as const } : SKILLS[skill];
const end = Date.now() + +secs * 1000;
for (let n = +first; Date.now() < end; n++) {
  const seed = n * 7919;
  let run = startRun(seed, [{ id: 'p', name: '' }]);
  const known = new Map<RoomKind, boolean>();
  for (let tries = 0; run.status === 'playing'; tries++) {
    let s = enterRoom(run);
    const kind = run.path[run.room]!;
    const row: Record<string, unknown> = { run: n, skill, room: run.room, kind: kind === 'boss' ? bossOf(run) : kind };
    if (s.puzzle) s = { ...s, goal: { ...s.goal!, status: mix(seed, 700 + run.room) % 2 ? 'won' : 'failed' } };
    else {
      const before = s.players[0]!.hp;
      const goal = s.goal?.kind;
      s = fight(s, k, mix(seed, 500 + tries * 7));
      const won = s.status === 'exploring';
      Object.assign(row, { enemies: enterRoom(run).enemies.length, before, after: s.players[0]!.hp, won, rounds: s.round, goal, met: s.goal?.status === 'won', stuck: s.round > TOO_LONG });
      if (!won) {
        run = loseLife(run, s);
        console.log(JSON.stringify({ ...row, over: run.status === 'over' }));
        continue;
      }
    }
    known.set(kind, isHarder(kind));
    const special = run.room < ROOMS - 1 ? offer(seed, run.room).special : null;
    const doors = behind(seed, run.room);
    const go = special !== null && (known.has(special) ? !known.get(special) : mix(seed, 900 + run.room) % 2 === 0);
    const door = special && go ? doors.indexOf(special) : Math.max(0, doors.findIndex((d) => d !== special));
    run = nextRoom(run, { ...s, status: 'left', players: [{ ...s.players[0]!, leaving: s.exits[Math.min(door, s.exits.length - 1)]!.id }] });
    console.log(JSON.stringify({ ...row, cleared: run.status === 'cleared' }));
  }
}
