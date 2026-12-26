/**
 * Whole worlds, many times over, kept in a file so that it can be stopped and carried on.
 * Usage: lab/run.sh sim <seconds> <file> <skill> <level>[,world or boss] <build...>   plays the next seeds, for the builds that have the fewest first
 *        MOST=300 stops at that many each, with exit code 9 once there is nothing left to do.
 *        lab/run.sh sim report <file> [compare]                      shows what is there. `compare` sorts by difference to `none`
 * A build is a list such as sword:2+health:1, with kit words first if wanted: axe+shotgun+grenades+armour:1. `none` has nothing.
 * Every build plays the same seeds, so that luck of the rooms is shared. ± is one standard error: twice that is noise.
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import type { BossKind, WorldId } from '../src/engine/types';
import { BOSSES } from '../src/engine/worlds';
import { SCALES } from './scales';
import { parse } from './builds';
import { SKILLS, type SkillName } from './player';
import { playBoss, playWorld, type WorldResult } from './world';

type Row = WorldResult & { key: string; seed: number };
const FIELDS = ['won', 'clean', 'lost', 'fights', 'rounds', 'hurt', 'stuck', 'hp'] as const;

const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
const error = (list: number[]) => { const m = mean(list); return Math.sqrt(mean(list.map((x) => (x - m) ** 2)) / Math.max(1, list.length - 1)); };
const pc = (x: number, e: number) => `${(100 * x).toFixed(0).padStart(3)}±${(100 * e).toFixed(0)}%`;

function load(file: string): Map<string, Map<number, Row>> {
  const all = new Map<string, Map<number, Row>>();
  if (!existsSync(file)) return all;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line) continue;
    const [key, seed, ...v] = JSON.parse(line) as [string, number, ...number[]];
    if (!all.has(key)) all.set(key, new Map());
    all.get(key)!.set(seed, { key, seed, ...Object.fromEntries(FIELDS.map((f, i) => [f, v[i]])) } as unknown as Row);
  }
  return all;
}

function report(file: string, compare: boolean) {
  const all = load(file);
  const lines = [...all].map(([key, rows]) => {
    const list = [...rows.values()];
    const won = list.map((r) => +r.won);
    const lost = list.map((r) => r.lost);
    const hurts = list.map((r) => r.hurt / r.fights);
    const fights = mean(list.map((r) => r.fights));
    // Paired: only seeds that both have played.
    const base = all.get(key.split(' ').slice(0, 2).join(' ') + ' ' + ((key.split(' ')[2]!.match(/^((axe|dagger|shotgun|grenades)\+)*/)![0].slice(0, -1)) || 'none'));
    const both = list.filter((r) => base?.has(r.seed));
    const less = both.map((r) => base!.get(r.seed)!.lost - r.lost);
    const more = both.map((r) => +r.won - +base!.get(r.seed)!.won);
    const text = `${key.padEnd(56)} n ${String(list.length).padStart(4)}  won ${pc(mean(won), error(won))}  clean ${pc(mean(list.map((r) => +r.clean)), error(list.map((r) => +r.clean)))}  lives lost ${mean(lost).toFixed(2)}±${error(lost).toFixed(2)}  hurt/fight ${pc(mean(hurts), error(hurts))}  rounds ${(mean(list.map((r) => r.rounds)) / fights).toFixed(1).padStart(4)}  stuck ${mean(list.map((r) => r.stuck)).toFixed(2)}${both.length > 1 ? `  | saves ${mean(less).toFixed(2)}±${error(less).toFixed(2)} lives, wins ${mean(more) >= 0 ? '+' : ''}${pc(mean(more), error(more)).trim()}` : ''}`;
    return { text, sort: compare && less.length ? mean(less) : 0, key };
  });
  lines.sort((a, b) => b.sort - a.sort || (a.key < b.key ? -1 : 1));
  for (const l of lines) console.log(l.text);
}

const [secs, file, ...rest] = process.argv.slice(2) as [string, string, ...string[]];
if (secs === 'report') report(file, rest[0] === 'compare');
else {
  let [skill, where, ...builds] = rest as [SkillName, string, ...string[]];
  const [level, world] = where.split(',') as [string, (WorldId | BossKind)?];
  const name = (b: string) => `${skill} w${where}${process.env.SCALE ? `/${process.env.SCALE}` : ''} ${b}`;
  if (process.env.SCALE) SCALES[process.env.SCALE]!();
  if (process.env.TWEAK) where += `/${process.env.TWEAK}`;
  const old = load(file);
  const at = new Map(builds.map((b) => [b, old.get(name(b))?.size ?? 0]));
  const end = Date.now() + +secs * 1000;
  const most = +(process.env.MOST ?? 1e9);
  while (Date.now() < end) {
    const b = builds.reduce((x, y) => (at.get(y)! < at.get(x)! ? y : x));
    const n = at.get(b)! + 1;
    if (n > most) process.exit(9);
    const kit = parse(b, n * 7919, +level);
    const r = BOSSES.some((o) => o.kind === world) ? playBoss(n * 7919, kit, SKILLS[skill], +level, world as BossKind) : playWorld(n * 7919, kit, SKILLS[skill], +level, world as WorldId | undefined);
    appendFileSync(file, JSON.stringify([name(b), n, ...FIELDS.map((f) => +(+r[f]).toFixed(3))]) + '\n');
    at.set(b, n);
  }
}
