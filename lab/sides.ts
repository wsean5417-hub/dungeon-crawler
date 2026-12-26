/** How fights go by where the room is entered. Usage: lab/run.sh sides <games> <skill> <top|bottom|middle> */
import { mix } from '../src/engine/random';
import { makeRoom, ROOMS } from '../src/engine/rooms';
import type { RoomKind } from '../src/engine/types';
import { fight, SKILLS } from './player';

const [games = '200', skill = 'average', side = 'middle'] = process.argv.slice(2);
const KINDS: RoomKind[] = ['plain', 'plain', 'quiet', 'nest', 'guards', 'lair'];
const out: Record<string, { n: number; won: number; hurt: number; rounds: number }> = {};
for (let i = 0; i < +games; i++) {
  const kind = KINDS[i % KINDS.length]!;
  const s = fight(makeRoom(1 + (i % (ROOMS - 1)), kind, mix(i, 77), [{ id: 'p', name: '' }], undefined, undefined, { side: side === 'top' || side === 'bottom' ? side : undefined }), SKILLS[skill as keyof typeof SKILLS], mix(i, 5));
  const { hp, maxHp } = s.players[0]!;
  for (const k of ['all', kind]) {
    const o = (out[k] ??= { n: 0, won: 0, hurt: 0, rounds: 0 });
    o.n++;
    o.won += +(s.status === 'exploring');
    o.hurt += 1 - hp / maxHp;
    o.rounds += s.round;
  }
}
console.log(side, Object.entries(out).map(([k, o]) => `${k}: won ${Math.round((100 * o.won) / o.n)}%, lost ${Math.round((100 * o.hurt) / o.n)}% health, ${(o.rounds / o.n).toFixed(1)} rounds`).join(' | '));
