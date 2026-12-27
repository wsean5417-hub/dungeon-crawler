/** Keeps progress in this browser. Everything read back is checked, because it may be old, damaged or from another version. */
import { LIVES } from '../engine/balance';
import { checkProfile, newProfile, type Profile } from '../engine/profile';
import { ROOMS } from '../engine/rooms';
import { bossHere, enterRoom, lastRoom, type Run } from '../engine/run';
import { checkTally } from '../engine/stats';
import type { FightState } from '../engine/types';
import { ROOM_NAMES } from './doors';

export interface Save {
  profile: Profile;
  /** The run in progress, or one whose boss has just been beaten. */
  run: Run | null;
  /** The room as it is right now, or null to begin it afresh. */
  fight: FightState | null;
}
/** Changes with every version of the game. A room half way through is only taken up again by the version that saved it. */
declare const __BUILD__: string;
const KEY = 'dungeon-crawler';

/** False where the browser keeps nothing, as in some private windows. */
export let keeps = true;

export function store(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ build: __BUILD__, ...save }));
    keeps = true;
  } catch {
    keeps = false;
  }
}

export function load(): Save {
  const nothing: Save = { profile: newProfile(), run: null, fight: null };
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY);
    // Reading can work where writing does not.
    localStorage.setItem(`${KEY}:test`, '1');
    localStorage.removeItem(`${KEY}:test`);
  } catch {
    keeps = false;
  }
  if (!text) return nothing;
  return parse(text, __BUILD__) ?? nothing;
}

/** Takes what still makes sense: always the profile, the run if it can be entered, and the room only from the same version. */
export function parse(text: string, build: string): Save | null {
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const profile = checkProfile(data?.profile);
  if (!profile) return null;
  const run = checkRun(data.run);
  return { profile, run, fight: run?.status === 'playing' && data.build === build ? checkFight(data.fight, run) : null };
}

const fine = (extra: Run['extra']) => extra === undefined || (['pick', 'endless', 'rush'].includes(extra.mode) && Number.isInteger(extra.round) && extra.round > 0 && Number.isInteger(extra.done) && extra.done >= 0);
function checkRun(value: unknown): Run | null {
  const run = value as Run | null;
  try {
    if (!run || (run.status !== 'playing' && run.status !== 'cleared')) return null;
    const whole = [run.room, run.lives, run.level, run.earned, run.seed].every((n) => Number.isInteger(n) && n! >= 0);
    if (!whole || run.room > lastRoom(run) || !fine(run.extra) || run.lives < 1 || run.lives > LIVES || run.path.length !== run.room + 1 || run.players.length !== 1) return null;
    if (!run.path.every((kind) => Object.hasOwn(ROOM_NAMES, kind)) || bossHere(run) !== (run.extra?.mode === 'rush' || run.room === ROOMS)) return null;
    // Throws if anything in it is unknown.
    return enterRoom(run).players[0]!.hp > 0 ? { ...run, ...(run.tally && { tally: checkTally(run.tally) }) } : null;
  } catch {
    return null;
  }
}

/** The room has to be the one the run is in, with the same player in it. */
function checkFight(value: unknown, run: Run): FightState | null {
  const fight = value as FightState | null;
  try {
    if (!fight || (fight.status !== 'fighting' && fight.status !== 'exploring')) return null;
    const fresh = enterRoom(run);
    const [a, b] = [Object.keys(fight).sort().join(), Object.keys(JSON.parse(JSON.stringify(fresh))).sort().join()];
    return a === b && fight.w === fresh.w && fight.h === fresh.h && fight.players.length === 1 && fight.players[0]!.id === run.players[0]!.id && fight.players[0]!.hp > 0 ? fight : null;
  } catch {
    return null;
  }
}

/** Calls back when another tab saves something, as two at once would undo each other's progress. */
export function watchOthers(changed: () => void): void {
  addEventListener('storage', (e) => e.key === KEY && changed());
}
