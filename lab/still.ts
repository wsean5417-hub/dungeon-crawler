/** How often somebody sensible beats each boss without taking a single step. Usage: lab/run.sh still <games> */
import { makeTest } from '../src/engine/rooms';
import { BOSSES } from '../src/engine/worlds';
import { tally } from '../tests/steady';

const n = +(process.argv[2] ?? 60);
for (const { kind: boss } of BOSSES) {
  const start = (seed: number) => makeTest('plain', [], seed, { id: 'p', name: '' }, { boss });
  console.log(boss, 'moving', tally(start, n).won.toFixed(2), 'standing still', tally(start, n, { move: false }).won.toFixed(2));
}
