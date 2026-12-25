export interface Vec {
  x: number;
  y: number;
}

export interface Exit {
  id: string;
  /** Tiles you can step through it from. */
  tiles: Vec[];
}

export type EnemyKind = 'crawler' | 'trooper' | 'brute';
export type UnitKind = 'player' | EnemyKind;
/** How an enemy thinks. Two enemies of the same kind can behave quite differently. */
export type Nature =
  /** Takes the shortest way in and bites. */
  | 'charger'
  /** Circles round through cover, then attacks from the side its allies are not on. */
  | 'flanker'
  /** Holds a covered spot at long range. */
  | 'marksman'
  /** Closes in and moves round your cover rather than shooting into it. */
  | 'hunter'
  | 'smasher';
export type Weapon = 'sword' | 'gun';
export type Dir = 'up' | 'down' | 'left' | 'right';

export interface Unit {
  id: string;
  kind: UnitKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

export interface Player extends Unit {
  kind: 'player';
  name: string;
  ap: number;
  ammo: number;
  defending: boolean;
  /** Ready to fire this way until the next turn, or null. */
  aiming: Dir | null;
  /** True once this player has finished their part of the current round. */
  ended: boolean;
  /** The exit this player is waiting at, or null. The team leaves once everyone standing has picked the same one. */
  leaving: string | null;
}

export interface Enemy extends Unit {
  kind: EnemyKind;
  name: string;
  /** Its place in the turn order, fixed for the whole fight, which also tells apart enemies of the same kind. */
  number: number;
  nature: Nature;
  /** Tiles a brute will smash on the next enemy phase. Null when not winding up. */
  windup: Vec[] | null;
  /** True when the wind-up is a charge along those tiles rather than a smash on the spot. */
  charging: boolean;
}

/** Plain JSON, so it can be saved or sent over the network as is. */
export interface FightState {
  scenario: ScenarioId;
  crates: Vec[];
  /** Med cells dropped by fallen enemies. */
  pickups: Vec[];
  players: Player[];
  enemies: Enemy[];
  round: number;
  /** After the last enemy falls, players explore freely until they leave through an exit. */
  status: 'fighting' | 'exploring' | 'left' | 'lost';
  /** Ways out. Only one for now; secret doors can join the list later. */
  exits: Exit[];
  /** Moves that can still be undone, oldest first. Cleared by anything that is not a move. */
  undo: { id: string; x: number; y: number }[];
}

export type ScenarioId = 'standard' | 'hard';

export type Action =
  | { type: 'move'; x: number; y: number }
  | { type: 'attack'; weapon: Weapon; target: string }
  | { type: 'reload' }
  | { type: 'defend' }
  | { type: 'aim'; dir: Dir }
  | { type: 'undo' }
  | { type: 'end' }
  | { type: 'exit'; exit: string }
  /** Stop waiting at an exit. */
  | { type: 'stay' };

export interface Hit {
  target: string;
  damage: number;
  hp: number;
  cover: boolean;
  defended: boolean;
}

/** What happened, in order. The renderer plays these back; it never works out rules itself. */
export type GameEvent =
  | { type: 'move'; id: string; path: Vec[] }
  | { type: 'undo'; id: string; x: number; y: number }
  | { type: 'attack'; id: string; style: 'sword' | 'gun' | 'bite'; hit: Hit }
  | { type: 'reload'; id: string }
  | { type: 'defend'; id: string }
  | { type: 'aim'; id: string; dir: Dir }
  /** A player who was ready to fire shot an enemy that moved. */
  | { type: 'snap'; id: string; hit: Hit }
  | { type: 'windup'; id: string; tiles: Vec[] }
  | { type: 'smash'; id: string; tiles: Vec[]; hits: Hit[] }
  /** `done` is false for the part before a shot interrupts it. */
  | { type: 'charge'; id: string; path: Vec[]; hits: Hit[]; done: boolean }
  /** An enemy fell and left a med cell. */
  | { type: 'drop'; x: number; y: number }
  | { type: 'heal'; id: string; x: number; y: number; amount: number; hp: number }
  /** Finishing an enemy gave the action back. */
  | { type: 'momentum'; id: string }
  | { type: 'enemyPhase' }
  | { type: 'round'; round: number }
  | { type: 'cleared' }
  | { type: 'exit'; id: string; exit: string; path: Vec[] }
  | { type: 'stay'; id: string }
  /** Everyone is at the exit and walks out. */
  | { type: 'left'; ids: string[] }
  | { type: 'lost' };

export type Result =
  | { ok: true; state: FightState; events: GameEvent[] }
  | { ok: false; reason: string };
