/** The heavy one of each world against one player, in fights of its own. Usage: lab/run.sh heavies <fights> <skill> <how many> <who...> */
import { mix } from '../src/engine/random';
import { makeTest } from '../src/engine/rooms';
import type { EnemyKind, WorldId } from '../src/engine/types';
import { WORLD_IDS, WORLDS } from '../src/engine/worlds';
import { fight, SKILLS, type SkillName, TOO_LONG } from './player';

const [n, skill, many, ...who] = process.argv.slice(2);
for (const kind of who as EnemyKind[]) {
  const world = WORLD_IDS.find((w) => WORLDS[w].kinds.includes(kind)) as WorldId;
  let [won, hurt, rounds, stuck] = [0, 0, 0, 0];
  for (let seed = 1; seed <= +n!; seed++) {
    const s = fight(makeTest('plain', Array<EnemyKind>(+many!).fill(kind), mix(seed, 3), { id: 'p', name: '' }, { world, level: 1 }), SKILLS[skill as SkillName], mix(seed, 500));
    won += +(s.status === 'exploring'); hurt += 1 - Math.max(0, s.players[0]!.hp) / s.players[0]!.maxHp; rounds += s.round; stuck += +(s.round > TOO_LONG);
  }
  const p = (x: number) => `${Math.round((x / +n!) * 100)}%`.padStart(4);
  console.log(`${kind.padEnd(10)} x${many} ${skill}  won ${p(won)}  health lost ${p(hurt)}  rounds ${(rounds / +n!).toFixed(1)}  stuck ${p(stuck)}`);
}
