import type { Levels, Stats } from './upgrades';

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
export type PuzzleKind = 'crates' | 'mirrors' | 'ice' | 'circuit' | 'lamps';
export type RoomKind = 'plain' | 'quiet' | 'medbay' | 'store' | 'nest' | 'guards' | 'lair' | PuzzleKind | 'boss';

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
  | 'ready'
  /** Open the door in at most `need` pushes. */
  | 'pushes'
  /** The same with turned mirrors. */
  | 'turns'
  /** The same with slides over ice. */
  | 'slides'
  /** The same with lamps pressed. */
  | 'presses'
  /** Walk the circuit without taking a step back. */
  | 'steps';

/** Comes in at `from`, just outside the room, and has to leave it at `to`. */
export interface Beam {
  from: Vec;
  dir: Vec;
  to: Vec;
}

/** What keeps the door shut in a puzzle room. There are no enemies and no turns. */
export type Puzzle = {
  solved: boolean;
  /** The last step, with what was pushed or turned, or which plates were lit, and where the player stood. Empty once undone. */
  log: { crate: number; by: string; x: number; y: number; lit?: number[] }[];
  /** Steps that can no longer be undone, or were. They still count for the goal. */
  dropped: number;
  /** Every step ever taken in this room, resets or not. After enough of them hints are free. */
  tried?: number;
  /** How the room looked at first. */
  start: { crates: Crate[]; players: Vec[] };
} & (
  /** Every plate needs a crate on it. */
  | { kind: 'crates'; plates: Vec[] }
  /** Every beam has to leave the room at its own lamp. */
  | { kind: 'mirrors'; beams: Beam[] }
  /** Whoever steps on the ice slides until something stops them. Stopping on a plate lights it. */
  | { kind: 'ice'; plates: Vec[]; lit: number[] }
  /** Plates are lit by walking over them, each only once, in one unbroken line. `lit` is in the order they were walked. */
  | { kind: 'circuit'; plates: Vec[]; lit: number[] }
  /** Every lamp has to be on. Pressing one also switches the closest ones, two tiles away. */
  | { kind: 'lamps' }
);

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
  /** Was tall until something blew up beside it. */
  broken?: boolean;
  /** A ghost can hide in it. The room decides which are, and the drawing follows. */
  coffin?: true;
  /** Can be pushed, in puzzle rooms. */
  loose?: boolean;
  /** A mirror on a stand, and which way it leans seen from above. */
  mirror?: '/' | '\\';
  /** A lamp to press, and whether it is on. */
  lamp?: boolean;
}

/** Fire burns, ice takes two steps to cross, water puts out anyone burning, and acid hurts whoever steps in it or stays in it. Quicksand takes two steps as well, and drags whoever stays in it to its middle. */
export type FloorKind = 'fire' | 'ice' | 'water' | 'acid' | 'sand';

export interface FloorTile extends Vec {
  kind: FloorKind;
  /** Rounds until it is gone, or null if it stays. */
  left: number | null;
  /** The middle of the quicksand it belongs to. */
  mid?: Vec;
}

/** A med cell. When several enemies fall on one tile, theirs lie together and are picked up as one. */
export interface Pickup extends Vec {
  /** How many, if more than one. */
  count?: number;
}

export interface Barrel extends Vec {
  id: string;
  /** What it spills when it goes off. */
  leaves: FloorKind;
  /** Enemy phases left before it goes off by itself. Only thrown ones have a fuse, and anyone can set them off early. */
  fuse?: number;
}

export type WorldId = 'station' | 'pirate' | 'mine' | 'castle' | 'jungle' | 'volcano' | 'neon' | 'tomb';
export type BossKind = 'queen' | 'commander' | 'warden' | 'twin' | 'foreman' | 'captain' | 'headliner' | 'root' | 'claude';
/** Everyone who fights the players, by world. What each does is in foes.ts and bosses.ts. */
export type EnemyKind =
  | ('crawler' | 'trooper' | 'brute' | 'spitter')
  | ('crab' | 'pirate' | 'cannoneer')
  | ('burrower' | 'miner' | 'yeti')
  | ('ghost' | 'knight' | 'armour')
  | ('beetle' | 'wasp' | 'snapper')
  | ('cinder' | 'stoker' | 'hammerer')
  | ('thug' | 'drone' | 'bouncer')
  | ('mummy' | 'scarabs' | 'statue')
  /** What stands in the room with a boss. */
  | ('speaker' | 'vine')
  | BossKind;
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
  | 'smasher'
  /** Spitters: at you, or a wide puddle that blocks your way out. */
  | ('soaker' | 'herder')
  /** Crabs: straight at you, or waiting in line with where you will have to walk. */
  | ('pincher' | 'sidler')
  /** Pirates: fires at first sight, or saves the shot until you are out of cover. */
  | ('boarder' | 'duellist')
  /** Cannoneers: at where you are, or at the cover you are likely to run to. */
  | ('bombardier' | 'gambler')
  | 'digger'
  /** Miners: a pickaxe he has to fetch again, or dynamite that goes off in his hands if he falls. */
  | ('picker' | 'blaster')
  | 'leaper'
  /** Ghosts: hits once and hides, or keeps at it until it is hurt. */
  | ('haunter' | 'clinger')
  /** Knights: plods round behind his shield, or lunges two tiles. */
  | ('sentinel' | 'lancer')
  | 'sleeper'
  | 'roller'
  /** Wasps: stings whenever it can, or only while you are busy with someone else. */
  | ('darter' | 'pest')
  | 'grabber'
  /** Cinders: blows itself up beside you, or trails fire around you. */
  | ('sparker' | 'trailer')
  | 'burner'
  | 'pounder'
  /** Thugs: with a bat, or with bottles. */
  | ('batter' | 'bottler')
  | 'spotter'
  /** Bouncers: comes for you, or guards his patch until you come near. */
  | ('bruiser' | 'doorman')
  /** Mummies: walks up to you, or pulls you in with its bandages. */
  | ('shambler' | 'binder')
  | 'swarm'
  /** Statues: walks half as far as you do, or breaks through crates as well. */
  | ('marcher' | 'breaker')
  /** Bosses. The Twins are heads and tails, to tell their clothes apart. */
  | ('mother' | 'officer' | 'guardian' | 'heads' | 'tails' | 'gaffer' | 'skipper' | 'deejay' | 'stack' | 'granny' | 'creeper' | 'friend');
/** What an enemy with a wind-up is about to do to those tiles. Without one, it is a brute's smash or charge. */
export type Trick =
  /** Something lands there from afar: a cannonball, dynamite, or the Commander's guns. */
  | ('cannonball' | 'dynamite' | 'barrage')
  /** Comes up out of the ground there. */
  | 'burst'
  /** Jumps onto the first tile. For the queen it is a dive, and for the Twins one throws the other. */
  | ('leap' | 'dive' | 'fastball')
  /** Rolls along those tiles, in order. */
  | 'roll'
  /** Swings at them from where it stands. */
  | ('cleave' | 'thrust' | 'smash' | 'quake')
  /** Blows itself up. */
  | 'selfdestruct'
  | 'flames'
  /** The hammerer's two waves: close by, then further out. */
  | ('inner' | 'outer')
  /** Eggs, which hatch there unless someone is standing on them. */
  | 'eggs'
  /** A shield that bounces along those tiles and comes back. */
  | 'shield'
  | 'lunge'
  /** The Captain's anchor along a line, his ship's guns along whole rows, both at once, and tearing his chain loose from a crate. */
  | ('anchor' | 'broadside' | 'salvo' | 'yank')
  /** The dance floor lights up in a pattern. */
  | 'beat'
  /** Where Mother Root's vines are about to come up, and what she and they do: all round themselves, or along a line. */
  | ('sprout' | 'lash' | 'slam');
/** Which hand: the weapon for up close, or the one that shoots. What it is depends on the player. */
export type Weapon = 'sword' | 'gun';
export type MeleeKind = 'sword' | 'dagger' | 'axe';
export type GunKind = 'handgun' | 'shotgun';
/** Who is playing, and what they carry if it is not the usual sword and handgun. */
export interface Recruit {
  id: string;
  name: string;
  melee?: MeleeKind;
  gun?: GunKind;
  grenades?: number;
  /** How many levels of each upgrade. */
  upgrades?: Levels;
}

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
  melee: MeleeKind;
  gun: GunKind;
  /** Grenades left to throw. */
  grenades: number;
  /** Has attacked up close this turn. A dagger's first stab is free, and an axe swings once. */
  struck: boolean;
  defending: boolean;
  /** Ready to fire this way until the next turn, or null. Steps across and down, in lowest terms, so it can be any angle. */
  aiming: Vec | null;
  /** True once this player has finished their part of the current round. */
  ended: boolean;
  /** The exit this player is waiting at, or null. The team leaves once everyone standing has picked the same one. */
  leaving: string | null;
  stats: Stats;
  /** Shots left this turn for being ready to fire. */
  snaps: number;
  /** Damage their armour can still soak up in this room. */
  plates: number;
  /** The enemy they parried this round, or null while they still can. */
  parried: string | null;
  /** Their second wind has been used up. */
  saved: boolean;
  /** It has only just been used, so nothing hurts them until their next turn. */
  rallied?: true;
  /** Hints left to ask for in this room. */
  hints: number;
  /** Where they stood when their turn began. */
  from: Vec;
  /** Tiles walked this turn, half of which is how far a statue will come. */
  walked?: number;
  /** Stunned: 2 until their next turn starts with an action less, and 1 during it. */
  dazed?: 1 | 2;
  /** The enemy holding this player, who cannot walk until it is hurt or shoved. */
  held?: string;
  /** The drone that has marked this player. Every enemy hits harder until it falls or loses sight of them. */
  marked?: string;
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
  /** Others here have noticed the players, but this one has not. */
  unaware?: true;
  /** Got nowhere last turn, because of fire, a player's aim or its own side. It does not put up with that twice running. */
  waited: boolean;
  /** Its health on its last turn, to tell whether it has been hit since. Troopers only. */
  felt?: number;
  /** Turns left to get round the cover of whoever shot it in the open. Marksmen only. */
  pushing?: number;
  /** The defending player who will strike back at it once it has finished hitting them. */
  answered?: string;
  /** Added to all its damage. Only in later worlds. */
  might?: number;
  /** Everything below is only ever set for the kinds that use it. */
  /** What the wind-up is, for everyone but brutes. */
  trick?: Trick;
  /** Which way it faces, one step in any of the 8 directions. Matters for crabs, knights, stokers and the Warden. */
  facing?: Vec;
  /** Its guard is down until its next turn: a crab on its back, a knight whose shield is knocked aside, a boss worn out. */
  exposed?: boolean;
  /** Under the ground, where only explosions reach it. */
  burrowed?: boolean;
  /** Inside a crate, where nothing can hurt it. Ghosts only. */
  inside?: boolean;
  /** Lies in pieces, and gets up again after this many turns unless somebody damages it first. Mummies only. */
  down?: number;
  /** Burnt or blown up, so there is nothing left to get up. */
  ashes?: true;
  /** It has fallen to pieces before, so it has been counted as a kill already. */
  fell?: true;
  /** Stands still like furniture until someone comes close or hurts it. */
  asleep?: boolean;
  /** Angrier than usual: a thug among friends, or a boss in its second half. */
  /** The Hive Queen flew off to lay her eggs, and will be back from just as far. */
  fled?: boolean;
  angry?: boolean;
  /** Still has its one pistol shot or pickaxe, or a shield at all. False once it is gone. */
  armed?: boolean;
  /** Where its thrown pickaxe lies. */
  dropped?: Vec;
  /** Where the shield it is about to throw will bounce. */
  bounces?: Vec[];
  /** Something protects it, so it takes only half damage from attacks: the Headliner's speakers, or the cage round Mother Root's heart. */
  guarded?: boolean;
  /** How many vines were cut since her heart was last open, and for how many of her turns it still is. */
  cut?: number;
  open?: number;
  /** Which stripes of the Headliner's pattern stay dark. */
  dark?: number;
  /** The way the Captain's anchor is about to go, and the rows his ship is about to fire along. */
  line?: Vec[];
  rows?: number[];
  /** The crate his chain is wrapped round. */
  stuck?: Vec;
  /** The player it is holding, and the health it had when it took hold. */
  holding?: string;
  grip?: number;
  /** Turns since it last did its trick. */
  clock?: number;
  /** The Warden spent his last turn turning, so he will not fall for it twice running. The Captain has just swung his axe. */
  wary?: true;
  /** How many more helpers it can call. */
  calls?: number;
}

/** A grenade that has landed. */
export interface Thrown extends Vec {
  damage: number;
  flash?: true;
  napalm?: true;
}

/** Plain JSON, so it can be saved or sent over the network as is. */
export interface FightState {
  /** Size of the room in tiles. */
  w: number;
  h: number;
  crates: Crate[];
  barrels: Barrel[];
  /** Where a crate was blown to pieces. Only to be seen: anyone can stand there. */
  wrecks: Pick<Crate, 'x' | 'y' | 'coffin'>[];
  /** Tiles that are not plain floor. */
  floor: FloorTile[];
  /** Med cells dropped by fallen enemies. */
  pickups: Pickup[];
  /** Thrown grenades that have not gone off yet. */
  grenades: Thrown[];
  players: Player[];
  enemies: Enemy[];
  round: number;
  /** How many enemies the room began with. */
  foes?: number;
  /** The round the first of those who are left noticed the players, or null while none of them has. */
  alertedAt: number | null;
  /** After the last enemy falls, players explore freely until they leave through an exit. */
  status: 'fighting' | 'exploring' | 'left' | 'lost';
  /** The middle of the door in the left wall that the players came in by, from the top. */
  entry: number;
  /** Ways out: the ordinary door, sometimes a special one, and secret doors later. */
  exits: Exit[];
  /** The team's bonus goal, or null in rooms without one. */
  goal: Goal | null;
  /** What has to be solved to open the door, or null in rooms with a fight. */
  puzzle: Puzzle | null;
  /** Which world's enemies a boss calls. The space station if left out. */
  world?: WorldId;
  /** How many enemies there have been, once a boss has called any. */
  called?: number;
  /** Moves that can still be undone, oldest first. Cleared by anything that is not a move. */
  undo: { id: string; x: number; y: number; path: Vec[] }[];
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
  /** Throw a grenade onto a tile. */
  | { type: 'throw'; x: number; y: number }
  | { type: 'undo' }
  /** In puzzle rooms: push the crate, or turn the mirror or press the lamp, on a tile, or slide or step to it. */
  | { type: 'push'; x: number; y: number }
  | { type: 'turn'; x: number; y: number }
  | { type: 'step'; x: number; y: number }
  /** Put the puzzle back to how it was at first. */
  | { type: 'reset' }
  /** Ask what to do next in a puzzle room. */
  | { type: 'hint' }
  | { type: 'end' }
  /** `row` says which of the tiles of the exit to go through, if it matters. */
  | { type: 'exit'; exit: string; row?: number }
  /** Stop waiting at an exit. */
  | { type: 'stay' };

export interface Hit {
  target: string;
  damage: number;
  hp: number;
  cover: boolean;
  defended: boolean;
  /** Fire on something from the jungle, or water on something from the volcano. */
  weak?: true;
  /** A parry stopped it. */
  parried?: true;
  /** It would have put a player down, but for their second wind. */
  saved?: true;
}

/** How an enemy just changed. `aside` is a shield knocked away, `flip` a crab on its back, and `ready` either of them back to normal. */
export type Stance = 'turn' | 'burrow' | 'surface' | 'wake' | 'sleep' | 'angry' | 'calm' | 'flip' | 'aside' | 'ready' | 'hide' | 'appear' | 'draw' | 'dropped' | 'fetched' | 'dizzy' | 'reload' | 'down' | 'stir' | 'rise' | 'crumble' | 'stuck' | 'bare' | 'open' | 'shut';

/** What happened, in order. The renderer plays these back; it never works out rules itself. */
export type GameEvent =
  | { type: 'move'; id: string; path: Vec[] }
  | { type: 'undo'; id: string; x: number; y: number }
  /** `throw` is anything small sent through the air: acid, a pickaxe, a bottle. */
  /** `hip` is a shot fired on the move. Only for show. */
  | { type: 'attack'; id: string; style: 'sword' | 'gun' | 'bite' | 'throw'; hit: Hit; hip?: true }
  /** An axe going all the way round. */
  | { type: 'sweep'; id: string; hits: Hit[] }
  /** A shotgun, fired towards `to`. */
  | { type: 'spray'; id: string; to: Vec; hits: Hit[] }
  | { type: 'throw'; id: string; x: number; y: number }
  /** A grenade goes off. */
  | { type: 'bang'; x: number; y: number; hits: Hit[]; broken?: { crates: Crate[]; wrecks: FightState['wrecks'] } }
  /** `shot` if a shotgun did it from afar. `to` is where the target ends up. `hits` is empty when it had room to move. `solid` if it hit a crate or wall, even if that finished it. */
  | { type: 'shove'; id: string; target: string; to: Vec; hits: Hit[]; solid: boolean; stunned: boolean; shot?: true }
  /** A stunned enemy lost an action, or a player is about to. */
  | { type: 'stunned'; id: string }
  /** Enemies who have noticed nobody wander about, all at once. */
  | { type: 'patrol'; steps: { id: string; to: Vec }[] }
  /** The enemies have noticed the players. */
  | { type: 'alert'; ids: string[] }
  /** Someone hits a barrel. */
  | { type: 'burst'; id: string; style: Weapon; x: number; y: number }
  /** A barrel goes off. `floor` is the whole room's, afterwards. */
  | { type: 'blast'; x: number; y: number; hits: Hit[]; floor: FloorTile[]; broken?: { crates: Crate[]; wrecks: FightState['wrecks'] } }
  | { type: 'floor'; floor: FloorTile[] }
  /** Caught fire, or stopped burning. */
  | { type: 'burning'; target: string; on: boolean }
  /** Damage from burning. */
  /** Health lost without anyone attacking. */
  /** `torn` is not fire, but one of Mother Root's vines that was cut. */
  | { type: 'burn'; hit: Hit; torn?: true }
  | { type: 'reload'; id: string }
  | { type: 'defend'; id: string }
  | { type: 'aim'; id: string; dir: Vec }
  /** A player who was ready to fire shot an enemy that moved. */
  | { type: 'snap'; id: string; hit: Hit }
  | { type: 'windup'; id: string; tiles: Vec[]; trick?: Trick }
  | { type: 'smash'; id: string; tiles: Vec[]; hits: Hit[] }
  /** `done` is false for the part before a shot interrupts it. */
  | { type: 'charge'; id: string; path: Vec[]; hits: Hit[]; done: boolean }
  /** A wind-up of one of the newer kinds lands on those tiles. `to` is where the enemy ends up, and `floor` and `broken` the whole room's afterwards. `hook` is whom an anchor caught and where they end up, and `stuck` the crate it caught instead. */
  | { type: 'strike'; id: string; trick: Trick; tiles: Vec[]; hits: Hit[]; to: Vec; floor: FloorTile[]; broken?: { crates: Crate[]; wrecks: FightState['wrecks'] }; bounces?: Vec[]; hook?: { target: string; to: Vec }; stuck?: Vec }
  /** An enemy looks different from now on. `facing` is always the way it faces now, if it has one. `at` is where something of theirs landed. */
  | { type: 'stance'; id: string; now: Stance; facing?: Vec; at?: Vec }
  /** Someone is thrown, or pulled, to `to`. `hits` has what it did to them and anyone they landed against. */
  | { type: 'fling'; id: string; target: string; how: 'throw' | 'pull' | 'knock'; to: Vec; hits: Hit[] }
  /** An enemy takes hold of a player, or lets go. */
  | { type: 'hold'; id: string; target: string; on: boolean }
  /** A drone marks a player, or loses them. */
  | { type: 'mark'; id: string; target: string; on: boolean }
  /** Helpers arrive. */
  | { type: 'summon'; id: string; enemies: Enemy[] }
  /** A barrel lands, with a fuse. `barrels` is the whole room's, afterwards. */
  | { type: 'lob'; id: string; x: number; y: number; barrels: Barrel[] }
  /** A boss gives an order to its side. */
  | { type: 'order'; id: string; order: 'fire' | 'advance' | 'help' }
  /** An enemy fell and left a med cell. */
  | { type: 'drop'; x: number; y: number }
  | { type: 'say'; id: string; text: string }
  /** Goes away unharmed. */
  | { type: 'farewell'; id: string }
  | { type: 'heal'; id: string; x: number; y: number; amount: number; hp: number }
  /** Finishing an enemy gave the action back. */
  | { type: 'momentum'; id: string }
  /** A player steps to `x`, `y`, and the crate that stood there moves on. `crate` is its place in the list. */
  /** Stand there, and push or turn what is on that tile. */
  | { type: 'hint'; id: string; stand: Vec; at: Vec; left: number }
  | { type: 'push'; id: string; crate: number; x: number; y: number; to: Vec }
  | { type: 'turn'; id: string; crate: number; crates: Crate[] }
  | { type: 'step'; id: string; path: Vec[]; lit: number[] }
  /** Part or all of the puzzle was undone. */
  | { type: 'rewind'; id: string; crates: Crate[]; lit: number[]; players: { id: string; x: number; y: number }[] }
  /** Quicksand drags somebody to its middle, where it hurts. */
  | { type: 'sink'; id: string; to: Vec; hits: Hit[] }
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
