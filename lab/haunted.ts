/** Rooms of the haunted castle against one player, and how often ghosts hide. Usage: lab/run.sh haunted <fights> <skill> <world number> */
import { mix } from '../src/engine/random';
import { makeRoom } from '../src/engine/rooms';
import { fight, SKILLS, type SkillName } from './player';

const [n, skill, level] = process.argv.slice(2);
let [won, hurt, rounds, ghosts, hid, many] = [0, 0, 0, 0, 0, 0];
for (let seed = 1; many < +n!; seed++) {
  const room = makeRoom(2 + (seed % 4), 'plain', mix(seed, 3), [{ id: 'p', name: '', upgrades: +level! > 1 ? { health: 1, armour: 1, handgun: 1, sword: 1 } : {} }], undefined, undefined, { world: 'castle', level: +level! });
  const haunts = room.enemies.filter((e) => e.kind === 'ghost').length;
  if (haunts < 2) continue;
  many++;
  ghosts += haunts;
  let left = room.players[0]!.hp;
  const s = fight(room, SKILLS[skill as SkillName], mix(seed, 500), (_, before) => {
    hid += before.enemies.filter((e) => e.inside).length;
    left = before.players[0]!.hp;
  });
  won += +(s.status === 'exploring'); hurt += 1 - (s.status === 'exploring' ? left : 0) / s.players[0]!.maxHp; rounds += s.round;
}
console.log(`castle ${level} ${skill}  won ${((won / many) * 100).toFixed(1)}%  health lost ${((hurt / many) * 100).toFixed(1)}%  rounds ${(rounds / many).toFixed(2)}  ghosts ${(ghosts / many).toFixed(1)}  rounds hidden per ghost ${(hid / ghosts).toFixed(2)}`);
