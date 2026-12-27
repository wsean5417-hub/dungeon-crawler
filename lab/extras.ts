/**
 * How far simulated players get in endless and the boss rush, with what someone who has just beaten every world might own.
 * Usage: lab/run.sh extras <seconds> <endless or rush> <skill> <build> [first seed]
 */
import { mix } from '../src/engine/random';
import { bossOf, enterRoom, loseLife, nextRoom, nextWorld, xpFor, type Run } from '../src/engine/run';
import { WORLD_IDS } from '../src/engine/worlds';
import { parse } from './builds';
import { fight, SKILLS, type SkillName, TOO_LONG } from './player';

const [secs, mode, skill, build, first = '1'] = process.argv.slice(2) as [string, 'endless' | 'rush', SkillName, string, string?];
const end = Date.now() + +secs * 1000;
const all: number[] = [];
let [xp, rounds, stuck] = [0, 0, 0];
for (let n = +first; Date.now() < end; n++) {
  const me = [{ id: 'p', name: '', ...parse(build, n * 7919) }];
  let run = nextWorld({ seed: n, room: 6, path: [], lives: 3, players: [], level: WORLD_IDS.length, status: 'cleared' } as Run, me);
  const go = (s = enterRoom(run), door = 0) => (run = nextRoom(run, { ...s, status: 'left', players: [{ ...s.players[0]!, leaving: s.exits[Math.min(door, s.exits.length - 1)]!.id }] }));
  go(undefined, mode === 'rush' ? 1 : 0);
  for (let tries = 0; run.status !== 'over' && run.extra!.done < 100; tries++) {
    if (run.status === 'cleared') run = nextWorld(run, me);
    let s = enterRoom(run);
    if (!s.puzzle) {
      s = fight(s, SKILLS[skill], mix(run.seed, 500 + tries * 7));
      rounds += s.round;
      stuck += +(s.round > TOO_LONG);
      if (s.status !== 'exploring') {
        if (process.env.WHO && run.path[run.room] === 'boss') console.log(run.extra!.round, bossOf(run));
        run = loseLife(run, s);
        continue;
      }
    }
    xp += xpFor(run, s);
    go(s, mix(run.seed, 900 + run.room) % 2);
  }
  all.push(run.extra!.done);
}
all.sort((a, b) => a - b);
const at = (q: number) => all[Math.floor(q * (all.length - 1))];
console.log(`${mode} ${skill} ${build}: ${all.length} games, done ${(all.reduce((a, b) => a + b, 0) / all.length).toFixed(1)} on average, ${at(0.1)}/${at(0.5)}/${at(0.9)} at 10/50/90%, ${(xp / all.length).toFixed(0)} XP and ${(rounds / all.length).toFixed(0)} rounds each, ${stuck} stuck`);
