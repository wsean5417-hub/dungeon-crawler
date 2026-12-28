/**
 * Whole careers: run after run by one player, who spends what they earn. Prints a line for every world played.
 * Usage: lab/run.sh career <seconds> <skill> <first seed> <runs each> [how they pick: best or any]
 */
import { mix } from '../src/engine/random';
import { ROOMS } from '../src/engine/rooms';
import { behind, enterRoom, isHarder, loseLife, nextRoom, nextWorld, offer, startCampaign } from '../src/engine/run';
import { buy, buyItem, cannotBuy, ITEMS, kitOf, newProfile, type Profile } from '../src/engine/profile';
import type { RoomKind } from '../src/engine/types';
import { LEVELS } from '../src/engine/scaling';
import { UPGRADE_IDS } from '../src/engine/upgrades';
import { WORLD_IDS } from '../src/engine/worlds';
import { value } from './builds';
import { fight, SKILLS, type SkillName, TOO_LONG } from './player';

const [secs, skill, first, runs, pick = 'best'] = process.argv.slice(2) as [string, SkillName, string, string, string?];
const MOST_WORLDS = WORLD_IDS.length;
/** GROW=0.35,1.2 tries another growth of health and damage for each world. */
const grow = process.env.GROW?.split(',').map(Number);
if (grow) LEVELS.forEach((l, i) => Object.assign(l, { hp: 1 + grow[0]! * i, might: Math.round(grow[1]! * i) }));

/** Buys something as long as there is anything to pay for. */
function shop(p: Profile, seed: number): Profile {
  for (let i = 0; ; i++) {
    const can = UPGRADE_IDS.filter((id) => id !== 'hint' && !cannotBuy(p, id));
    if (!can.length) return p;
    const roll = (n: number) => mix(seed, i * 50 + n) % 1000;
    const id = can.reduce((a, b, n) => (pick === 'any' ? roll(n) > roll(can.indexOf(a)) : value(b) / (1 + (p.upgrades[b] ?? 0) * 0.5) + roll(n) / 1500 > value(a) / (1 + (p.upgrades[a] ?? 0) * 0.5) + roll(can.indexOf(a)) / 1500) ? b : a);
    p = buy(p, id);
  }
}

const end = Date.now() + +secs * 1000;
for (let n = +first; Date.now() < end; n++) {
  let p = newProfile();
  for (let r = 0; r < +runs; r++) {
    const seed = mix(n, r);
    // Tries another weapon now and then.
    if (r > 1 && pick === 'any') p = buyItem(p, ITEMS[mix(seed, 1) % 2]!);
    p = shop(p, seed);
    const me = () => [{ id: 'p', name: '', ...kitOf(p) }];
    let run = startCampaign(seed, me());
    for (;;) {
      const known = new Map<RoomKind, boolean>();
      const row = { career: n, run: r, world: run.level, theme: run.world ?? 'station', threat: run.threat, upgrades: Object.values(p.upgrades).reduce((a, b) => a + b, 0), lost: 0, bossLost: 0, rounds: 0, stuck: 0, reached: 0, xp: 0 };
      const before = run.earned!;
      for (let tries = 0; run.status === 'playing'; tries++) {
        let s = enterRoom(run);
        const kind = run.path[run.room]!;
        row.reached = run.room;
        if (s.puzzle) s = { ...s, goal: { ...s.goal!, status: mix(run.seed, 700 + run.room) % 2 ? 'won' : 'failed' } };
        else {
          s = fight(s, SKILLS[skill], mix(run.seed, 500 + tries * 7));
          row.rounds += s.round;
          if (s.status !== 'exploring') {
            row.lost++;
            if (run.room === ROOMS) row.bossLost++;
            row.stuck += +(s.round > TOO_LONG);
            run = loseLife(run, s);
            continue;
          }
        }
        known.set(kind, isHarder(kind));
        const special = run.room < ROOMS - 1 ? offer(run.seed, run.room).special : null;
        const doors = behind(run.seed, run.room);
        const go = special !== null && (known.has(special) ? !known.get(special) : mix(run.seed, 900 + run.room) % 2 === 0);
        const door = special && go ? doors.indexOf(special) : Math.max(0, doors.findIndex((d) => d !== special));
        run = nextRoom(run, { ...s, status: 'left', players: [{ ...s.players[0]!, leaving: s.exits[Math.min(door, s.exits.length - 1)]!.id }] });
      }
      row.xp = run.earned! - before;
      p = { ...p, earned: p.earned + row.xp };
      const cleared = run.status === 'cleared';
      if (cleared) p = { ...p, best: Math.max(p.best, run.level!) };
      console.log(JSON.stringify({ ...row, cleared }));
      if (!cleared || run.level! >= MOST_WORLDS) break;
      p = shop(p, mix(seed, run.level!));
      run = nextWorld(run, me());
    }
  }
  console.log(JSON.stringify({ career: n, done: true }));
}
