export interface Vec {
  x: number;
  y: number;
}

export interface Exit {
  id: string;
  /** Tiles you can step through it from. */
  tiles: Vec[];
  /** Which sign hangs over it, if any. What signs mean is part of the run, not the fight. */
  sign?: number;
}

/** What a room is like. Three are safer than usual, and three are harder but come with a goal. */
export type RoomKind = 'plain' | 'quiet' | 'medbay' | 'store' | 'nest' | 'guards' | 'lair';

export type GoalKind =
  /** Clear the room without losing health. */
  | 'unhurt'
  /** Finish an enemy with a barrel. */
  | 'barrel'
  /** Get the brute to hit its own side. */
  | 'turncoat'
  /** Shove different enemies into a crate or wall. */
  | 'stun'
  /** Finish enemies with the sword. */
  | 'sword'
  /** Finish an enemy with the shot you get for aiming. */
  | 'ready';

/** Something extra to do in a room. It is never needed to get out. */
export interface Goal {
  kind: GoalKind;
  done: number;
  need: number;
  /** Ids of the enemies already counted, for goals where each one counts once. */
  counted?: string[];
  status: 'open' | 'won' | 'failed';
}

/** Low crates halve handgun damage. Tall ones stop shots, and hide you. */
export interface Crate extends Vec {
  tall?: boolean;
}

/** Fire burns, ice takes two steps to cross, and water puts out anyone burning. */
export type FloorKind = 'fire' | 'ice' | 'water';

export interface FloorTile extends Vec {
  kind: FloorKind;
  /** Rounds until it is gone, or null if it stays. */
  left: number | null;
}

export interface Barrel extends Vec {
  id: string;
  /** What it spills when it goes off. */
  leaves: FloorKind;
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

export interface Unit {
  id: string;
  kind: UnitKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  /** Turns of burning left. */
  burning: number;
}

export interface Player extends Unit {
  kind: 'player';
  name: string;
  ap: number;
  ammo: number;
  defending: boolean;
  /** Ready to fire this way until the next turn, or null. Steps across and down, in lowest terms, so it can be any angle. */
  aiming: Vec | null;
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
  /** Shoved into something solid: it has one action less on its next turn. */
  stunned: boolean;
  /** Where it stands guard. It wanders around here until it notices someone. */
  post: Vec;
  /** Got nowhere last turn, because of fire, a player's aim or its own side. It does not put up with that twice running. */
  waited: boolean;
}

/** Plain JSON, so it can be saved or sent over the network as is. */
export interface FightState {
  /** Size of the room in tiles. */
  w: number;
  h: number;
  crates: Crate[];
  barrels: Barrel[];
  /** Tiles that are not plain floor. */
  floor: FloorTile[];
  /** Med cells dropped by fallen enemies. */
  pickups: Vec[];
  players: Player[];
  enemies: Enemy[];
  round: number;
  /** The round the enemies noticed the players, or null while they have not. */
  alertedAt: number | null;
  /** After the last enemy falls, players explore freely until they leave through an exit. */
  status: 'fighting' | 'exploring' | 'left' | 'lost';
  /** Ways out. Only one for now; secret doors can join the list later. */
  exits: Exit[];
  /** The team's bonus goal, or null in rooms without one. */
  goal: Goal | null;
  /** Moves that can still be undone, oldest first. Cleared by anything that is not a move. */
  undo: { id: string; x: number; y: number }[];
}

export type ScenarioId = 'standard' | 'hard';

export type Action =
  | { type: 'move'; x: number; y: number }
  | { type: 'attack'; weapon: Weapon; target: string }
  | { type: 'shove'; target: string }
  | { type: 'reload' }
  | { type: 'defend' }
  /** Be ready to fire towards a tile. */
  | { type: 'aim'; x: number; y: number }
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
  /** `to` is where the target ends up. `hits` is empty when it had room to move. `solid` if it hit a crate or wall, even if that finished it. */
  | { type: 'shove'; id: string; target: string; to: Vec; hits: Hit[]; solid: boolean; stunned: boolean }
  /** A stunned enemy lost an action. */
  | { type: 'stunned'; id: string }
  /** Enemies who have noticed nobody wander about, all at once. */
  | { type: 'patrol'; steps: { id: string; to: Vec }[] }
  /** The enemies have noticed the players. */
  | { type: 'alert'; ids: string[] }
  /** Someone hits a barrel. */
  | { type: 'burst'; id: string; style: Weapon; x: number; y: number }
  /** A barrel goes off. `floor` is the whole room's, afterwards. */
  | { type: 'blast'; x: number; y: number; hits: Hit[]; floor: FloorTile[] }
  | { type: 'floor'; floor: FloorTile[] }
  /** Caught fire, or stopped burning. */
  | { type: 'burning'; target: string; on: boolean }
  /** Damage from burning. */
  | { type: 'burn'; hit: Hit }
  | { type: 'reload'; id: string }
  | { type: 'defend'; id: string }
  | { type: 'aim'; id: string; dir: Vec }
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
  | { type: 'left'; ids: string[]; exit: string }
  /** The bonus goal moved on, was reached, or cannot be reached any more. */
  | { type: 'goal'; goal: Goal }
  | { type: 'lost' };

export type Result =
  | { ok: true; state: FightState; events: GameEvent[] }
  | { ok: false; reason: string };
