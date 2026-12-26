/** How many hits each enemy takes, for every level of every weapon upgrade, world by world. Marks levels that change nothing. */
import { ENEMY } from '../src/engine/balance';
import { scaleFor } from '../src/engine/scaling';
import { SCALES } from './scales';
import { statsFor, UPGRADES, type UpgradeId } from '../src/engine/upgrades';
import type { EnemyKind } from '../src/engine/types';

if (process.env.SCALE) SCALES[process.env.SCALE]!();
const kinds = (process.argv[2]?.split(',') ?? ['crawler', 'trooper', 'brute']) as EnemyKind[];
const weapons = ['sword', 'dagger', 'axe', 'handgun', 'shotgun', 'grenade'] as const;
for (const level of [1, 2, 3, 4]) {
  const hp = kinds.map((k) => Math.round(ENEMY[k].hp * scaleFor(level).hp));
  console.log(`\nworld ${level}: ${kinds.map((k, i) => `${k} ${hp[i]}`).join(', ')}`);
  for (const w of [...weapons, 'ready'] as const) {
    const id: UpgradeId = w === 'ready' ? 'handgun' : w;
    const cells: string[] = [];
    let last = '';
    for (let n = 0; n <= UPGRADES[id].max; n++) {
      const stats = statsFor({ [id]: n });
      const damage = w === 'ready' ? stats.ready.handgun : stats.damage[w];
      const hits = hp.map((h) => Math.ceil(h / damage)).join('/');
      cells.push(`${damage}: ${hits}${hits === last ? ' (nothing)' : ''}`);
      last = hits;
    }
    console.log(`  ${w.padEnd(8)} ${cells.map((c) => c.padEnd(26)).join('')}`);
  }
}
