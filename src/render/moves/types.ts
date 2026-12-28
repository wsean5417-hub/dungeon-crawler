import type { Vector3 } from 'three';
import type { Crate, Hit, Vec } from '../../engine/types';
import type { UnitView, View } from '../view';

/** Everything an animation needs to know about what is happening. */
export interface Act {
  view: View;
  /** Who does it, or whom it is done to. */
  u: UnitView;
  /** The tile it is aimed at, or where it came from for somebody being hit. */
  to: Vec;
  /** Whoever stands there. */
  target?: UnitView;
  hits: Hit[];
  /** The way walked beforehand, for those who attack on the move. */
  path: Vec[];
  tiles: Vec[];
  /** Where something that is thrown touches the walls on its way. */
  bounces?: Vec[];
  /** Whom his anchor caught and where they end up, or the crate that caught the anchor. */
  hook?: { target: string; to: Vec };
  stuck?: Vec;
  /** What is left of the crates afterwards. */
  broken?: { crates: Crate[]; wrecks: Vec[] };
  /** Shows what the blow did to just one of them, for those that are hit one after another. The rest follows with `land`. */
  hurt?: (h: Hit) => Promise<unknown>;
  /** Whoever it is aimed at jerks back, and nothing else happens yet. */
  sting?: () => Promise<unknown>;
  /** Shows what the blow did. Call it when it lands. It is called at the end if nobody has. Something thrown sets off from `at`. */
  land: (at?: Vector3) => Promise<unknown>;
}
export type Move = (act: Act) => Promise<unknown>;
/** By who and what, such as `trooper 0/gun`, or `trooper/gun` for every trooper: see `key` in `playback.ts`. */
export type Moves = Record<string, Move | undefined>;
