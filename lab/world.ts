import { mix } from '../src/engine/random';
import { makeTest, ROOMS } from '../src/engine/rooms';
import { behind, enterRoom, isHarder, loseLife, nextRoom, offer, startRun } from '../src/engine/run';
import type { BossKind, Recruit, RoomKind, WorldId } from '../src/engine/types';
import { statsFor } from '../src/engine/upgrades';
import { fight, type Skill, TOO_LONG } from './player';

export interface WorldResult {
  won: boolean;
  /** Tries at a room that ended badly, which is lives lost. */
  lost: number;
  /** Got through without losing a life. */
  clean: boolean;
  fights: number;
  rounds: number;
  /** Share of health lost, summed over fights. */
  hurt: number;
  stuck: number;
  /** Health at the end, as a share. */
  hp: number;
}

/** One try at a boss, at full health and with nobody else there at first. */
export function playBoss(seed: number, me: Omit<Recruit, 'id' | 'name'>, skill: Skill, level: number, boss: BossKind): WorldResult {
  const s = fight(makeTest('plain', [], mix(seed, 3), { id: 'p', name: '', ...me }, { boss, level }), skill, mix(seed, 500));
  const { hp, maxHp } = s.players[0]!;
  const won = s.status === 'exploring';
  return { won, lost: won ? 0 : 1, clean: won, fights: 1, rounds: s.round, hurt: 1 - hp / maxHp, stuck: +(s.round > TOO_LONG), hp: hp / maxHp };
}

const chance = (seed: number, n: number) => mix(seed, n) / 2 ** 32;

/** A whole world: six rooms and a boss on three lives, with healing, doors and bonus health for goals. Puzzles have no enemies, so they only pass the time. */
export function playWorld(seed: number, me: Omit<Recruit, 'id' | 'name'>, skill: Skill, level: number, world?: WorldId): WorldResult {
  let run = startRun(seed, [{ id: 'p', name: '', ...me }], level, world);
  const out: WorldResult = { won: false, lost: 0, clean: false, fights: 0, rounds: 0, hurt: 0, stuck: 0, hp: 0 };
  const known = new Map<RoomKind, boolean>();
  for (let tries = 0; run.status === 'playing'; tries++) {
    let s = enterRoom(run);
    const kind = run.path[run.room]!;
    if (s.puzzle) {
      const good = chance(seed, 700 + run.room) < (skill.mistakes > 4 ? 0.25 : 0.55);
      s = { ...s, goal: { ...s.goal!, status: good ? 'won' : 'failed' } };
    } else {
      const before = s.players[0]!.hp;
      s = fight(s, skill, mix(seed, 500 + tries * 7));
      const { hp, maxHp } = s.players[0]!;
      out.fights++;
      out.rounds += s.round;
      out.hurt += (before - hp) / maxHp;
      if (s.status !== 'exploring') {
        if (s.round > TOO_LONG) out.stuck++;
        out.lost++;
        run = loseLife(run, s);
        continue;
      }
    }
    known.set(kind, isHarder(kind));
    // Takes a sign it knows to be safe, passes one it knows to be bad, and tries a new one half the time.
    const special = run.room < ROOMS - 1 ? offer(seed, run.room).special : null;
    const doors = behind(seed, run.room);
    const go = special !== null && (known.has(special) ? !known.get(special) : chance(seed, 900 + run.room) < 0.5);
    const door = special && go ? doors.indexOf(special) : Math.max(0, doors.findIndex((d) => d !== special));
    s = { ...s, status: 'left', players: [{ ...s.players[0]!, leaving: s.exits[Math.min(door, s.exits.length - 1)]!.id }] };
    run = nextRoom(run, s);
  }
  out.won = run.status === 'cleared';
  out.clean = out.won && out.lost === 0;
  out.hp = out.won ? run.players[0]!.hp / statsFor(me.upgrades).hp : 0;
  return out;
}


