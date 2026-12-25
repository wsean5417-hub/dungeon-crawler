/** Is backing away and shooting the best way to play? A careful player who can foresee the next enemy turn, with parts of the kit taken away. */
import { mix } from '../src/engine/random';
import { makeRoom } from '../src/engine/rooms';
import type { Action, FightState } from '../src/engine/types';
import { botPlan, play } from '../tests/bot';

const KITS: Record<string, (a: Action) => boolean> = {
  everything: () => true,
  'handgun only': (a) => a.type !== 'shove' && !(a.type === 'attack' && a.weapon === 'sword'),
  'sword only': (a) => a.type !== 'reload' && !(a.type === 'attack' && a.weapon === 'gun'),
};
const kit = process.argv[2]!;
const end = Date.now() + +process.argv[3]! * 1000;
let n = 0, won = 0, hp = 0, rounds = 0;
for (let i = 1; Date.now() < end && n < 90; i++) {
  const seed = i * 31;
  const s = play(makeRoom(seed, 3 + (i % 3), mix(seed, 3 + (i % 3)), [{ id: 'p', name: '' }]), (t: FightState, id) => botPlan(t, id, KITS[kit]).state);
  n++;
  won += +(s.status === 'exploring');
  hp += s.players[0]!.hp;
  rounds += s.round;
}
console.log(`${kit.padEnd(13)} n ${n}  won ${Math.round((100 * won) / n)}%  health left ${Math.round((5 * hp) / n)}%  rounds ${(rounds / n).toFixed(1)}`);
