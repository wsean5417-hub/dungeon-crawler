/**
 * Whole worlds, many times over. Usage: lab/run.sh sim <seconds> <skill> <world> <build...>
 * A build is a list such as sword:2+health:1, with kit words first if wanted: axe+shotgun+grenades+armour:1. `none` has nothing.
 * Every build plays the same seeds in turn, so that luck of the rooms is shared. ± is one standard error.
 */
import type { Recruit } from '../src/engine/types';
import type { UpgradeId } from '../src/engine/upgrades';
import { SKILLS, type SkillName } from './player';
import { playWorld, type WorldResult } from './world';

export type Kit = Omit<Recruit, 'id' | 'name'>;
export function parse(build: string): Kit {
  const kit: Kit = { upgrades: {} };
  for (const part of build.split('+')) {
    const [id, level] = part.split(':') as [string, string?];
    if (level) kit.upgrades![id as UpgradeId] = +level;
    else if (id === 'grenades') kit.grenades = 2;
    else if (id === 'dagger' || id === 'axe') kit.melee = id;
    else if (id === 'shotgun') kit.gun = id;
  }
  return kit;
}

export function summary(list: WorldResult[]) {
  const n = list.length;
  const mean = (f: (r: WorldResult) => number) => list.reduce((a, r) => a + f(r), 0) / n;
  const se = (f: (r: WorldResult) => number) => { const m = mean(f); return Math.sqrt(mean((r) => (f(r) - m) ** 2) / Math.max(1, n - 1)); };
  const fights = list.reduce((a, r) => a + r.fights, 0);
  return { n, won: mean((r) => +r.won), wonE: se((r) => +r.won), clean: mean((r) => +r.clean), cleanE: se((r) => +r.clean), lost: mean((r) => r.lost), lostE: se((r) => r.lost), hurt: list.reduce((a, r) => a + r.hurt, 0) / fights, rounds: list.reduce((a, r) => a + r.rounds, 0) / fights, stuck: list.reduce((a, r) => a + r.stuck, 0) };
}
const pc = (x: number) => (100 * x).toFixed(0).padStart(3);
export const line = (name: string, r: WorldResult[]) => {
  const s = summary(r);
  return `${name.padEnd(44)} n ${String(s.n).padStart(4)}  won ${pc(s.won)}±${(100 * s.wonE).toFixed(1)}%  clean ${pc(s.clean)}±${(100 * s.cleanE).toFixed(1)}%  lives lost ${s.lost.toFixed(2)}±${s.lostE.toFixed(2)}  hurt/fight ${pc(s.hurt)}%  rounds ${s.rounds.toFixed(1)}${s.stuck ? `  stuck ${s.stuck}` : ''}`;
};

const [secs, skill, world, ...builds] = process.argv.slice(2) as [string, SkillName, string, ...string[]];
if (builds.length) {
  const kits = builds.map((b) => ({ b, kit: parse(b), r: [] as WorldResult[] }));
  const end = Date.now() + +secs * 1000;
  for (let seed = 1; Date.now() < end; seed++) for (const k of kits) k.r.push(playWorld(seed * 7919, k.kit, SKILLS[skill], +world));
  for (const { b, r } of kits) console.log(line(`w${world} ${skill} ${b}`, r));
}
