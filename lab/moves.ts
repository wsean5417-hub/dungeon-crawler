/**
 * What players spend their actions on, so that no move is left unused. Usage: lab/run.sh moves <seconds> <skill> <first seed> [without: aim, shove or defend]
 * Leaving a move out shows what it is worth: how much more is lost without it.
 */
import { mix } from '../src/engine/random';
import { applyAction } from '../src/engine/fight';
import { makeRoom, ROOMS } from '../src/engine/rooms';
import type { FightState } from '../src/engine/types';
import { gauss, luck, SKILLS, type SkillName, TOO_LONG, turn } from './player';

const [secs, skill, first, without] = process.argv.slice(2) as [string, SkillName, string, string?];
const k = { ...SKILLS[skill], ...(without && { without }) };
const used: Record<string, number> = {};
const out = { fights: 0, won: 0, hurt: 0, rounds: 0 };
const end = Date.now() + +secs * 1000;
for (let n = +first; Date.now() < end; n++) {
  const room = 1 + (n % (ROOMS - 1));
  let s: FightState = { ...makeRoom(room, (['plain', 'plain', 'guards', 'nest', 'lair'] as const)[n % 7 % 5]!, mix(n, 9), [{ id: 'p', name: '' }]), goal: null };
  const [noise, chance] = [gauss(luck(mix(n, 5))), luck(mix(n, 6))];
  while (s.status === 'fighting' && s.round <= TOO_LONG) {
    const did: string[] = [];
    s = turn(s, k, noise, chance, did);
    for (const d of did) used[d] = (used[d] ?? 0) + 1;
    const r = applyAction(s, 'p', { type: 'end' });
    if (r.ok) s = r.state;
  }
  out.fights++;
  out.rounds += s.round;
  out.won += +(s.status === 'exploring');
  out.hurt += 1 - Math.max(0, s.players[0]!.hp) / s.players[0]!.maxHp;
}
const all = Object.values(used).reduce((a, b) => a + b, 0);
console.log(`${skill}${without ? ` without ${without}` : ''}: ${out.fights} fights, won ${((100 * out.won) / out.fights).toFixed(0)}%, health lost ${((100 * out.hurt) / out.fights).toFixed(1)}%, rounds ${(out.rounds / out.fights).toFixed(1)} | ${Object.entries(used).sort((a, b) => b[1] - a[1]).map(([a, c]) => `${a} ${((100 * c) / all).toFixed(1)}%`).join(', ')}`);
