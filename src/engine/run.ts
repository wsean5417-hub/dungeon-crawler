import { LIVES, PLAYER } from './balance';
import { mix } from './random';
import { makeRoom, ROOMS } from './rooms';
import type { FightState } from './types';

/** One attempt at a world. Plain JSON, so it can be saved or sent as is. */
export interface Run {
  seed: number;
  /** Counts from 0. */
  room: number;
  lives: number;
  players: { id: string; name: string; hp: number }[];
  status: 'playing' | 'cleared' | 'over';
}

export const startRun = (seed: number, players: { id: string; name: string }[]): Run => ({
  seed,
  room: 0,
  lives: LIVES,
  players: players.map(({ id, name }) => ({ id, name, hp: PLAYER.hp })),
  status: 'playing',
});

/** Sets up the room the run has reached. Trying a room again gives the same layout. */
export function enterRoom(run: Run): FightState {
  const state = makeRoom(run.seed, run.room, mix(run.seed, run.room), run.players);
  state.players.forEach((p, i) => (p.hp = run.players[i]!.hp));
  return state;
}

/** Moves on after leaving a cleared room, healing a third of whatever health is missing. */
export function nextRoom(run: Run, fight: FightState): Run {
  if (run.status !== 'playing' || fight.status !== 'left') return run;
  const players = run.players.map((p) => {
    const hp = fight.players.find((q) => q.id === p.id)?.hp ?? p.hp;
    return { ...p, hp: hp + Math.ceil((PLAYER.hp - hp) / 3) };
  });
  const last = run.room === ROOMS - 1;
  return { ...run, players, room: last ? run.room : run.room + 1, status: last ? 'cleared' : 'playing' };
}

/** Costs a life. The room starts again at the health it was entered with, or half if that is more, so that losing never pays. */
export function loseLife(run: Run): Run {
  if (run.status !== 'playing') return run;
  const lives = run.lives - 1;
  const half = Math.ceil(PLAYER.hp / 2);
  return { ...run, lives, players: run.players.map((p) => ({ ...p, hp: Math.max(p.hp, half) })), status: lives > 0 ? 'playing' : 'over' };
}
