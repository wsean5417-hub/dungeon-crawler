import type { EnemyKind, GunKind, MeleeKind } from './types';

/** Every tuning number in one place. */
/** The biggest a room can be. Smaller rooms use the top left corner, so a tile has the same number in every room. */
export const GRID_W = 12;
export const GRID_H = 10;
export const MAX_PLAYERS = 4;

/**
 * Reach and gun damage belong to the weapon, so whoever holds it, player or enemy, gets the same.
 * Melee weapons reach the 8 squares around whoever holds them.
 */
export const WEAPONS = {
  sword: { melee: true },
  gun: { melee: false, range: 6, clip: 3, damage: 4 },
  claws: { melee: true },
  fists: { melee: true },
} as const;

export const PLAYER = {
  hp: 20,
  ap: 2,
  move: 4,
} as const;

/** What a player can fight with up close. Each reaches the 8 squares around. */
export const MELEE: Record<MeleeKind, { damage: number }> = {
  sword: { damage: 6 },
  /** The first stab each turn is free. Anyone who has not noticed you takes far more, and dies without a sound. */
  dagger: { damage: 3 },
  /** Hits every enemy around you, once a turn. */
  axe: { damage: 6 },
};
/** Damage of a dagger to someone who has not noticed you. */
export const BACKSTAB = 12;

export const GUNS: Record<GunKind, { range: number; clip: number; damage: number }> = {
  handgun: WEAPONS.gun,
  /** Hits every enemy in a cone, and throws them back a tile. */
  shotgun: { range: 3, clip: 2, damage: 6 },
};

/** Goes off after the enemies have moved, and hurts everyone within one tile of where it landed. */
export const GRENADE = { damage: 8, range: 5, count: 2 };

export interface EnemyStats {
  hp: number;
  move: number;
  damage: number;
  weapon: keyof typeof WEAPONS;
  /** How far it reaches without touching you, if it can. */
  range?: number;
  /** Cannot be shoved, and shots do not stop it. */
  heavy?: true;
  boss?: true;
  /** Belongs to a boss, comes only with that one, and goes when it does. */
  part?: true;
  /** Never touches the floor, whatever is on it. */
  flies?: true;
  fireproof?: true;
  /** What does far more to it than to others: see `WEAK`. */
  weak?: keyof typeof WEAK;
  /** Leaves a med cell. People who fight from afar do not, so going for them first removes a gun but wins no health. */
  loot?: true;
}

/** Hardly any enemy keeps up with the player, so keeping your distance and picking your ground pays off. */
export const ENEMY: Record<EnemyKind, EnemyStats> = {
  crawler: { hp: 8, move: 3, damage: 4, weapon: 'claws', loot: true },
  trooper: { hp: 12, move: 2, damage: WEAPONS.gun.damage, weapon: 'gun' },
  brute: { hp: 24, move: 2, damage: 7, weapon: 'fists', heavy: true, loot: true },
  spitter: { hp: 9, move: 2, damage: 3, range: 5, weapon: 'claws', loot: true },
  crab: { hp: 6, move: 3, damage: 4, weapon: 'claws', loot: true },
  pirate: { hp: 11, move: 3, damage: 6, range: 5, weapon: 'fists' },
  cannoneer: { hp: 20, move: 1, damage: 7, range: 8, weapon: 'fists', heavy: true, loot: true },
  burrower: { hp: 9, move: 5, damage: 6, weapon: 'claws', loot: true },
  miner: { hp: 10, move: 3, damage: 6, range: 5, weapon: 'fists' },
  yeti: { hp: 22, move: 2, damage: 7, range: 5, weapon: 'fists', heavy: true, loot: true },
  ghost: { hp: 8, move: 3, damage: 4, weapon: 'claws', loot: true, flies: true },
  knight: { hp: 9, move: 2, damage: 6, weapon: 'fists' },
  armour: { hp: 20, move: 2, damage: 7, weapon: 'fists', heavy: true, loot: true },
  beetle: { hp: 9, move: 3, damage: 7, weapon: 'claws', loot: true, weak: 'fire' },
  wasp: { hp: 8, move: 4, damage: 5, weapon: 'claws', loot: true, flies: true, weak: 'fire' },
  snapper: { hp: 12, move: 0, damage: 7, range: 6, weapon: 'claws', heavy: true, loot: true, weak: 'fire' },
  cinder: { hp: 7, move: 4, damage: 7, weapon: 'claws', fireproof: true, weak: 'water' },
  stoker: { hp: 14, move: 3, damage: 6, range: 4, weapon: 'fists', loot: true, fireproof: true, weak: 'water' },
  hammerer: { hp: 24, move: 3, damage: 7, weapon: 'fists', heavy: true, loot: true, fireproof: true, weak: 'water' },
  thug: { hp: 10, move: 3, damage: 5, range: 4, weapon: 'fists' },
  drone: { hp: 4, move: 3, damage: 1, range: 6, weapon: 'fists', flies: true },
  bouncer: { hp: 22, move: 2, damage: 3, weapon: 'fists', heavy: true, loot: true },
  mummy: { hp: 10, move: 2, damage: 5, range: 4, weapon: 'claws', loot: true, weak: 'ice' },
  scarabs: { hp: 9, move: 4, damage: 4, weapon: 'claws', loot: true, weak: 'ice' },
  statue: { hp: 24, move: 2, damage: 6, weapon: 'fists', heavy: true, loot: true, fireproof: true, weak: 'ice' },
  queen: { hp: 46, move: 3, damage: 5, range: 5, weapon: 'claws', heavy: true, boss: true, flies: true },
  commander: { hp: 30, move: 2, damage: 5, range: 6, weapon: 'gun', heavy: true, boss: true },
  warden: { hp: 32, move: 3, damage: 9, range: 5, weapon: 'fists', heavy: true, boss: true },
  twin: { hp: 25, move: 2, damage: 3, range: 5, weapon: 'fists', heavy: true, boss: true },
  foreman: { hp: 56, move: 2, damage: 6, range: 5, weapon: 'fists', heavy: true, boss: true, fireproof: true },
  captain: { hp: 48, move: 2, damage: 7, range: 6, weapon: 'fists', heavy: true, boss: true },
  headliner: { hp: 32, move: 3, damage: 6, range: 6, weapon: 'fists', heavy: true, boss: true },
  root: { hp: 32, move: 0, damage: 7, range: 7, weapon: 'claws', heavy: true, boss: true, weak: 'fire' },
  claude: { hp: 1, move: 5, damage: 0, weapon: 'fists', boss: true, flies: true },
  speaker: { hp: 8, move: 0, damage: 0, weapon: 'fists', heavy: true, part: true },
  vine: { hp: 7, move: 0, damage: 6, range: 4, weapon: 'claws', heavy: true, part: true, weak: 'fire' },
};

/** Damage of a shot fired when ready. More than a normal shot, as the reward for guessing right: it kills a healthy crawler. */
export const READY = { damage: 8 };

/** Damage from being shoved into something solid, or into someone else, who takes as much. Both lose their next turn. */
export const SHOVE = { damage: 4 };

/** Damage to whoever hits a defending player up close, who also loses their next turn. */
export const GUARD = { damage: 3 };

/** Hurts everyone within one tile of the barrel. Fuel explodes; the rest only burst. */
export const BARREL = { damage: 6, burst: 2 };
export const blastOf = ({ leaves }: { leaves: string }): number => (leaves === 'fire' ? BARREL.damage : BARREL.burst);
/**
 * What the jungle takes from fire, the volcano from water and the tomb from ice: `barrel` from one of those going off, and
 * `floor` a turn while they burn, or for standing in the water or on the ice, which do no damage to anyone else.
 */
export const WEAK = { fire: { barrel: 9, floor: 4 }, water: { barrel: 8, floor: 2 }, ice: { barrel: 9, floor: 2 } };
/** The same for somebody in particular. */
export const blastOn = (barrel: { leaves: string }, kind: EnemyKind | 'player'): number => (kind !== 'player' && ENEMY[kind].weak === barrel.leaves ? WEAK[ENEMY[kind].weak].barrel : blastOf(barrel));

/** Damage at the start of a burning unit's turn, and for how many turns. */
export const BURN = { damage: 2, turns: 2 };

/** Damage from stepping in acid, or from still standing in it when the enemies' turn comes. */
export const ACID = { damage: 2, rounds: 3 };
/** Damage in the middle of quicksand when a round ends. */
export const SAND = { damage: 2, pools: 2 };
/** Extra damage from every enemy to a player a drone has marked. */
export const MARKED = 2;
/** Damage from being thrown into something, to both. */
export const KNOCKED = { damage: 3 };
/** The furthest anyone can slide on ice after being thrown. */
export const SLIP = 8;

/** Rounds before a fire on the floor goes out. */
export const FIRE_ROUNDS = 3;

/** How close a player can come before enemies that have not noticed them do. */
export const NOTICE = 4;
/**
 * Enemies notice each for themselves, and not over a crate that covers the player. How far, in tiles: `call`: whoever notices something
 * warns those this close, who do not pass it on. `shot`: a gun is heard this far from whoever fires it. `blast`: anything exploding is.
 * `sneak`: hits on the unaware do this many times the damage. A quiet room has `more` enemies than others, in two groups at least `packs`
 * tiles apart, and in `open` of them nobody watches the way through: in the others somebody has to go first. They stand `door` tiles or more from the way out. Compare other numbers with lab/stealth.ts.
 */
export const STEALTH = { call: 3, shot: 5, blast: 5, sneak: 1.5, more: 1, packs: 5, door: 3, open: 0.2 };
/** How far an enemy who has noticed nobody wanders from its post, one tile a turn. */
export const PATROL = 2;

/** Lives at the start of each world. */
export const LIVES = 3;

/** Extra health for the next room, on top of full health, for reaching a room's goal. */
export const GOAL_HEALTH = 4;

/** What the first world pays, and how much more every world after it does, as a share. Kept whatever becomes of the run. */
export const XP = { room: 10, goal: 5, boss: 30, more: 0.2 };

/**
 * What there is to do for fun once every world is beaten. Toughness starts at `start` worlds and grows by `step` with every
 * round, `rest` is the share of missing health that comes back between fights, and `xp` is how much it pays next to the last world.
 */
export const EXTRAS = {
  endless: { start: 6, step: 1, rest: 1 / 3, xp: 0.5 },
  rush: { start: 4, step: 1, rest: 1 / 2, xp: 0.35 },
};

/** Steps in a puzzle room before hints are free, so that nobody stays stuck. Walking a circuit takes many more for one go. */
export const STUCK = { steps: 12, circuit: 40 };

/** Health it costs to start a puzzle over. It never puts anyone down. */
export const RESET_COST = 2;
/** How many tiles long the passage behind a door is. Stepping onto any of them leaves the room. */
export const PASSAGE = 4;

/** Health a med cell restores. */
export const MED_CELL = 3;

/** How far a brute can charge in a straight line. */
export const CHARGE = 5;

/** Boss health multiplier, in the same way. Nobody can shove or outnumber a boss, so it has to last longer against a team. */
export const BOSS_HEALTH = [1, 1.7, 2.3, 2.8] as const;

/** Enemy count multiplier, indexed by number of players minus one. */
export const ENEMY_COUNT = [1, 1.5, 2, 2.5] as const;
