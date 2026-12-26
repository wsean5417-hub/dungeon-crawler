/** Checks that a player without upgrades plays exactly as before they existed: same random actions, old engine and new, same outcome. */
import { applyAction } from '../src/engine/fight';
import { makeRoom, makeTest } from '../src/engine/rooms';
import { dice } from '../src/engine/random';
// @ts-ignore: the old engine is unpacked beside the lab only for this check
import * as oldFight from 'old/fight';
// @ts-ignore
import * as oldRooms from 'old/rooms';

const NEW = new Set(['stats', 'snaps', 'plates', 'hit', 'parried', 'saved', 'from', 'damage']);
const tidy = (s: any) => JSON.stringify({ ...s, players: s.players.map((p: any) => Object.fromEntries(Object.entries(p).filter(([k]) => !NEW.has(k)))), grenades: s.grenades.map(({ x, y }: any) => ({ x, y })) });
let steps = 0;
const kits = [{}, { melee: 'dagger', gun: 'shotgun', grenades: 2 }, { melee: 'axe', grenades: 2 }] as const;
const KINDS = ['plain', 'quiet', 'medbay', 'store', 'nest', 'guards', 'lair'] as const;
const end = Date.now() + 60_000;
let seed = 0;
while (Date.now() < end) {
  const roll = dice(++seed);
  const team = Array.from({ length: 1 + (seed % 3 === 0 ? 1 : 0) }, (_, i) => ({ id: `p${i}`, name: 'x', ...kits[(seed + i) % 3] }));
  const args = seed % 4 === 0 ? null : ([seed % 6, seed % 6 ? KINDS[seed % 7] : 'plain', seed, team] as any);
  let a: any = args ? (makeRoom as any)(...args) : makeTest('store', ['brute', 'crawler', 'trooper'], seed, team[0] as any);
  let b: any = args ? oldRooms.makeRoom(...args) : oldRooms.makeTest('store', ['brute', 'crawler', 'trooper'], seed, team[0]);
  for (let i = 0; i < 400 && a.status !== 'lost' && a.status !== 'left'; i++) {
    const p = a.players[roll(a.players.length)];
    const near = [...a.enemies, ...a.barrels];
    const t = near[roll(near.length || 1)] ?? { id: 'none', x: 0, y: 0 };
    const xy = { x: roll(a.w), y: roll(a.h) };
    const to = { x: p.x + roll(9) - 4, y: p.y + roll(5) - 2 };
    const act = [{ type: 'move', ...to }, { type: 'move', ...to }, { type: 'attack', weapon: 'sword', target: t.id }, { type: 'attack', weapon: 'gun', target: t.id }, { type: 'shove', target: t.id }, { type: 'aim', ...xy }, { type: 'throw', x: t.x, y: t.y }, { type: 'defend' }, { type: 'reload' }, { type: 'undo' }, { type: 'end' }][roll(11)];
    const [ra, rb] = [applyAction(a, p.id, act) as any, oldFight.applyAction(b, p.id, act)];
    // Once everyone is down the last enemies no longer finish their turns, which changes nothing for anyone.
    if (ra.ok && rb.ok && ra.state.status === 'lost' && rb.state.status === 'lost') break;
    if (ra.ok !== rb.ok || ra.reason !== rb.reason || JSON.stringify(ra.events) !== JSON.stringify(rb.events) || (ra.ok && tidy(ra.state) !== tidy(rb.state))) {
      console.log('DIFFERENT', seed, i, act, JSON.stringify(ra).slice(0, 600), JSON.stringify(rb).slice(0, 600));
      process.exit(1);
    }
    if (ra.ok) [a, b, steps] = [ra.state, rb.state, steps + 1];
  }
}
console.log(`the same: ${seed} rooms, ${steps} actions`);
