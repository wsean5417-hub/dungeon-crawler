import { expect, it } from 'vitest';
import { applyAction } from '../src/engine/fight';
import { solution } from '../src/engine/hint';
import { buy, buyItem, cannotBuy, fromCode, ITEMS, kitOf, newProfile, type Profile, toCode, xpOf } from '../src/engine/profile';
import { boxedIn, locked, ways } from '../src/engine/puzzle';
import { dice, mix } from '../src/engine/random';
import { enterRoom, loseLife, nextRoom, nextWorld, type Run, startCampaign } from '../src/engine/run';
import type { Action, FightState } from '../src/engine/types';
import { UPGRADE_IDS } from '../src/engine/upgrades';
import { parse } from '../src/ui/save';
import { broken, randomAction } from './fuzz';
import { nextStep } from './solver';

const CAREERS = +(process.env.CAREERS ?? 1);
type Roll = (n: number) => number;
const team = (p: Profile) => [{ id: 'me', name: 'You', ...kitOf(p) }];

function shop(p: Profile, roll: Roll): Profile {
  for (let i = 0; i < 25; i++) {
    const can = UPGRADE_IDS.filter((id) => !cannotBuy(p, id));
    const next = roll(4) || !can.length ? buyItem(p, ITEMS[roll(ITEMS.length)]!) : buy(p, can[roll(can.length)]!);
    if (xpOf(next) < 0) throw new Error('spent more than there was');
    p = next;
  }
  if (JSON.stringify(sorted(fromCode(toCode(p))!)) !== JSON.stringify(sorted(p))) throw new Error(`${toCode(p)} is not ${JSON.stringify(p)}`);
  return p;
}
const sorted = (p: Profile) => ({ ...p, upgrades: Object.entries(p.upgrades).sort() });

/** In the state it is in, would closing the page and coming back lose anything? */
function check(profile: Profile, run: Run, s: FightState, what: string, save = true) {
  const wrong = broken(s);
  if (wrong) throw new Error(`${wrong} after ${what}, seed ${run.seed} room ${run.room} with ${JSON.stringify(profile.upgrades)}`);
  if (!save || (s.status !== 'fighting' && s.status !== 'exploring')) return;
  const text = JSON.stringify({ build: 'a', profile, run, fight: s });
  if (text.length > 60_000) throw new Error(`${text.length} to save`);
  if (JSON.stringify(parse(text, 'a')?.fight) !== JSON.stringify(s)) throw new Error(`the ${run.path[run.room]} room is lost when saved after ${what}, seed ${run.seed} room ${run.room}`);
}

function press(s: FightState, roll: Roll, turn: number): Action {
  if (locked(s)) {
    const at = { x: roll(s.w), y: roll(s.h) };
    const wild = ([{ type: 'hint' }, { type: 'reset' }, { type: 'undo' }, { type: 'step', ...at }, { type: 'turn', ...at }, { type: 'push', ...at }, { type: 'move', ...at }] as Action[])[roll(7)]!;
    // Leaves off playing about after a while, as every start over would undo all of it.
    if (turn < 60 && roll(2)) return wild;
    return solution(s, s.players[0]!)?.length ? nextStep(s) : { type: roll(2) ? 'undo' : 'reset' };
  }
  // Off the ice again, one way or another.
  const slides = ways(s, s.players[0]!);
  if (slides.length && roll(2)) return { type: 'step', ...slides[roll(slides.length)]!.at(-1)! };
  if (s.status === 'exploring' && roll(3)) return { type: 'exit', exit: s.exits[roll(s.exits.length)]!.id };
  return roll(12) ? randomAction(s, 'me', roll) : { type: 'undo' };
}

/** Whole careers of somebody who presses anything, with everything they can afford. */
it.each([1, 2, 3, 4])('random careers never break anything: %i', (part) => {
  const [seen, ends] = [new Set<string>(), { left: 0, lost: 0 }];
  for (let n = part * 1000; n < part * 1000 + CAREERS; n++) {
    const roll = dice(mix(n, 1));
    let p = shop({ ...newProfile(), earned: roll(4) * 400, best: roll(5) }, roll);
    let run = startCampaign(n, team(p));
    for (let rooms = 0; rooms < 24 && run.status !== 'over'; rooms++) {
      if (run.status === 'cleared') {
        p = shop({ ...p, earned: p.earned + 200, best: Math.max(p.best, run.level!) }, roll);
        run = nextWorld(run, team(p));
      }
      let s = enterRoom(run);
      seen.add(run.path[run.room]!);
      check(p, run, s, 'entering');
      // Pressing anything wins nothing, so everyone is easily beaten in most rooms.
      if (roll(5)) s = { ...s, enemies: s.enemies.map((e) => ({ ...e, hp: 1 })) };
      for (let i = 0; i < 4000 && (s.status === 'fighting' || s.status === 'exploring'); i++) {
        const a = press(s, roll, i);
        const r = applyAction(s, 'me', a);
        if (!r.ok) continue;
        s = r.state;
        check(p, run, s, JSON.stringify(a), i % 9 === 0);
      }
      // Somebody who presses anything does not always find the way out, but there has to be one.
      if (s.status === 'exploring' && !locked(s) && !boxedIn(s, s.players[0]!)) s = { ...s, status: 'left' };
      if (s.status !== 'left' && s.status !== 'lost') throw new Error(`stuck in ${run.path[run.room]}, seed ${run.seed} room ${run.room}`);
      if (s.status === 'left') ends.left++;
      if (s.status === 'lost') ends.lost++;
      // Pressing anything mostly loses, so half of the time the next room is reached all the same.
      const helped: FightState = { ...s, status: 'left', players: [{ ...s.players[0]!, hp: 9, leaving: s.exits[roll(s.exits.length)]!.id }] };
      run = s.status === 'left' || roll(2) ? nextRoom(run, s.status === 'left' ? s : helped) : { ...loseLife(run), lives: 3 - roll(3), status: 'playing' };
    }
  }
  console.log(ends, [...seen].join(' '));
  expect(ends.left).toBeGreaterThan(3);
}, 60_000);
