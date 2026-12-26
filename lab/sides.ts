/** How fights go by where the room is entered. Usage: lab/run.sh sides <games> <skill> <first seed> [boss] */
import { mix } from '../src/engine/random';
import { makeRoom, makeTest, ROOMS } from '../src/engine/rooms';
import type { BossKind, RoomKind } from '../src/engine/types';
import { fight, SKILLS } from './player';

const [games = '200', skill = 'average', first = '0', boss] = process.argv.slice(2);
const KINDS: RoomKind[] = ['plain', 'plain', 'quiet', 'nest', 'guards', 'lair'];
const me = { id: 'p', name: '' };
const out: Record<string, number[]> = { all: [0, 0, 0], top: [0, 0, 0], middle: [0, 0, 0], bottom: [0, 0, 0] };
for (let i = +first; i < +first + +games; i++) {
  const room = boss ? makeTest('plain', [], mix(i, 77), me, { boss: boss as BossKind }) : makeRoom(1 + (i % (ROOMS - 1)), KINDS[i % KINDS.length]!, mix(i, 77), [me]);
  const s = fight(room, SKILLS[skill as keyof typeof SKILLS], mix(i, 5));
  const { hp, maxHp } = s.players[0]!;
  for (const k of ['all', room.entry < 3.5 ? 'top' : room.entry > room.h - 3.5 ? 'bottom' : 'middle']) {
    out[k]![0]!++;
    out[k]![1]! += +(s.status === 'exploring');
    out[k]![2]! += 1 - hp / maxHp;
  }
}
console.log(boss ?? 'rooms', Object.entries(out).map(([k, [n, won, hurt]]) => `${k}: won ${Math.round((100 * won!) / n!)}% of ${n}, lost ${Math.round((100 * hurt!) / n!)}% health`).join(' | '));
