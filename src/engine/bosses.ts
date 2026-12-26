import type { Turn } from './tricks';
import type { BossKind, Enemy, FightState, GameEvent, Vec } from './types';

export function BOSSES_ACT(): Partial<Record<BossKind, (turn: Turn) => void>> {
  return {};
}
export function bossFallen(_state: FightState, _me: Enemy, _events: GameEvent[]): void {}
export interface Reach {
  walk: (steps: number) => Vec[];
  melee: (from: Vec[]) => void;
  shot: (far?: number) => void;
  mark: (test: (t: Vec) => boolean) => void;
}
export function bossReach(_state: FightState, _me: Enemy, _reach: Reach): boolean {
  return false;
}
