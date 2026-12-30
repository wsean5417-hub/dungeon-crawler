import { BOSS_HEALTH, ENEMY, ENEMY_COUNT, GRENADE, GUNS, MAX_PLAYERS, MELEE, PLAYER } from './balance';
import { newcomer } from './foes';
import type { Scale } from './scaling';
import { statsFor } from './upgrades';
import { enemyName } from './names';
import { isBoss } from './worlds';
import type { Barrel, Crate, Enemy, EnemyKind, Exit, FightState, Nature, Player, Recruit, ScenarioId, Vec, WorldId } from './types';

interface Scenario {
  title: string;
  /** Solo line-up. Bigger teams repeat it from the start until the count is reached. */
  enemies: EnemyKind[];
  /** '#' crate, a-d player starts, 0-9 then A-E enemy starts in the order they are filled. */
  map: string[];
}

export const SCENARIOS: Record<ScenarioId, Scenario> = {
  standard: {
    title: 'Standard fight',
    enemies: ['crawler', 'crawler', 'trooper'],
    map: [
      '......#..5',
      '.b..#...0.',
      '..........',
      'a..#...#.2',
      '......#..4',
      'c..#....1.',
      '.....#...3',
      '.d......76',
    ],
  },
  hard: {
    title: 'Harder fight',
    enemies: ['brute', 'crawler', 'trooper', 'crawler', 'trooper', 'crawler'],
    map: [
      '.....#..18',
      '.b.#...5.4',
      '......#..A',
      'a...#..0DB',
      '..#....#E7',
      'c.......3.',
      '...#..#..2',
      '.d.....C96',
    ],
  },
};

const STARTS = '0123456789ABCDE';
export const NATURES: Record<EnemyKind, Nature[]> = {
  crawler: ['charger', 'flanker'],
  trooper: ['marksman', 'hunter'],
  brute: ['smasher'],
  spitter: ['soaker', 'herder'],
  crab: ['pincher', 'sidler'],
  pirate: ['boarder', 'duellist'],
  cannoneer: ['bombardier', 'gambler'],
  burrower: ['digger'],
  miner: ['picker', 'blaster'],
  yeti: ['leaper'],
  ghost: ['haunter', 'clinger'],
  knight: ['sentinel', 'lancer'],
  armour: ['sleeper'],
  beetle: ['roller'],
  wasp: ['darter', 'pest'],
  snapper: ['grabber'],
  cinder: ['sparker', 'trailer'],
  stoker: ['burner'],
  hammerer: ['pounder'],
  thug: ['batter', 'bottler'],
  drone: ['spotter'],
  bouncer: ['bruiser', 'doorman'],
  queen: ['mother'],
  commander: ['officer'],
  warden: ['guardian'],
  twin: ['heads', 'tails'],
  foreman: ['gaffer'],
  // At the end, because the order decides who gets which nature.
  mummy: ['shambler', 'binder'],
  scarabs: ['swarm'],
  statue: ['marcher', 'breaker'],
  captain: ['skipper'],
  headliner: ['deejay'],
  speaker: ['stack'],
  root: ['granny'],
  vine: ['creeper'],
  claude: ['friend'],
};
/** The order decides which bit of the seed picks each kind's natures. */
const KINDS = Object.keys(NATURES) as EnemyKind[];

export function isScenarioId(value: unknown): value is ScenarioId {
  return typeof value === 'string' && Object.hasOwn(SCENARIOS, value);
}

/** Sets up one of the hand-made fights, which are for testing and practice. */
export function createFight(scenario: ScenarioId, players: Recruit[], seed: number): FightState {
  if (players.length < 1 || players.length > MAX_PLAYERS) throw new Error('A fight needs 1 to 4 players');
  const { map, enemies: lineup } = SCENARIOS[scenario];
  const w = map[0]!.length;
  const h = map.length;
  const crates: Vec[] = [];
  const found = new Map<string, Vec>();
  map.forEach((row, y) =>
    [...row].forEach((cell, x) => {
      if (cell === '#') crates.push({ x, y });
      else if (cell !== '.') found.set(cell, { x, y });
    }),
  );
  const count = Math.round(lineup.length * ENEMY_COUNT[players.length - 1]!);
  return setUp(
    {
      w,
      h,
      crates,
      starts: players.map((_, i) => found.get('abcd'[i]!)!),
      enemies: Array.from({ length: count }, (_, i) => ({ ...found.get(STARTS[i]!)!, kind: lineup[i % lineup.length]! })),
      doors: [{ id: 'door', tiles: [h / 2 - 1, h / 2].map((y) => ({ x: w - 1, y })) }],
      quiet: false,
    },
    players,
    seed,
  );
}

/** Why someone cannot join with what they carry, or null if they can. It may come from someone else's browser. */
function wrongKit({ melee = 'sword', gun = 'handgun', grenades = 0 }: Recruit): string | null {
  if (typeof melee !== 'string' || !Object.hasOwn(MELEE, melee) || typeof gun !== 'string' || !Object.hasOwn(GUNS, gun)) return 'Unknown weapon';
  return Number.isInteger(grenades) && grenades >= 0 && grenades <= GRENADE.count ? null : 'Not a number of grenades';
}

export interface Layout {
  w: number;
  h: number;
  crates: Crate[];
  barrels?: Barrel[];
  starts: Vec[];
  /** In the order they act. */
  enemies: (Vec & { kind: EnemyKind })[];
  doors: Exit[];
  /** The middle of the door everyone came in by. Halfway down if left out. */
  entry?: number;
  pickups?: Vec[];
  /** True if the enemies have not noticed the players yet. */
  quiet: boolean;
  /** Whose enemies a boss calls. */
  world?: WorldId;
}

/** One enemy. `i` is its place among everyone there has been in the fight, and `nth` among its own kind, which decides its nature. */
export function makeEnemy(kind: EnemyKind, { x, y }: Vec, i: number, nth: number, seed: number, might = 0, hp = Math.round(ENEMY[kind].hp * (1 + might / 4))): Enemy {
  const nature = NATURES[kind][((seed >>> KINDS.indexOf(kind)) + nth) % NATURES[kind].length]!;
  // The colon keeps enemy ids from ever matching a player id.
  return { id: `enemy:${i}`, number: i + 1, name: enemyName(kind, i, seed), kind, nature, x, y, hp, maxHp: hp, burning: 0, windup: null, charging: false, stunned: false, post: { x, y }, waited: false, ...newcomer(kind, nth), ...(might && { might }) };
}

/**
 * Puts everyone in place. `seed` decides which enemies get which nature and name. Enemies of the same
 * kind take turns through the natures, so a pair always differs.
 */
export function setUp(layout: Layout, players: Recruit[], seed: number, scale?: Scale): FightState {
  if (new Set(players.map((p) => p.id)).size !== players.length) throw new Error('Player ids must be unique');
  const sneaking = players.some((p) => p.upgrades?.quiet) && !layout.enemies.some((e) => isBoss(e.kind));
  for (const p of players) {
    const wrong = wrongKit(p);
    if (wrong) throw new Error(wrong);
  }
  const made = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<EnemyKind, number>;
  return {
    w: layout.w,
    h: layout.h,
    crates: layout.crates,
    wrecks: [],
    barrels: layout.barrels ?? [],
    floor: [],
    pickups: layout.pickups ?? [],
    grenades: [],
    players: players.map((p, i): Player => {
      const stats = statsFor(p.upgrades);
      return {
        id: p.id,
        name: p.name,
        kind: 'player',
        ...layout.starts[i]!,
        hp: stats.hp,
        maxHp: stats.hp,
        burning: 0,
        ap: PLAYER.ap,
        ammo: GUNS[p.gun ?? 'handgun'].clip + stats.clip,
        melee: p.melee ?? 'sword',
        gun: p.gun ?? 'handgun',
        grenades: (p.grenades ?? 0) + stats.grenades,
        struck: false,
        defending: false,
        aiming: null,
        ended: false,
        leaving: null,
        stats,
        snaps: 0,
        plates: stats.armour,
        parried: null,
        saved: false,
        hints: stats.hints,
        from: { ...layout.starts[i]! },
      };
    }),
    enemies: layout.enemies.map(({ kind, x, y }, i) => {
      const enemy = makeEnemy(kind, { x, y }, i, made[kind]++, seed, scale?.might, scale && Math.round(ENEMY[kind].hp * scale.hp));
      if (isBoss(kind)) {
        enemy.hp = enemy.maxHp = Math.round(enemy.hp * BOSS_HEALTH[players.length - 1]!);
        // More players also share out the blows, so those are heavier.
        const might = (enemy.might ?? 0) + Math.floor(players.length / 2);
        if (might) enemy.might = might;
        if (kind === 'claude') enemy.hp = enemy.maxHp = 1;
      }
      if (kind === 'headliner' && layout.enemies.some((e) => e.kind === 'speaker')) enemy.guarded = true;
      if (kind === 'root') enemy.guarded = true;
      return enemy;
    }),
    round: 1,
    foes: layout.enemies.length,
    alertedAt: layout.quiet || sneaking ? null : 1,
    status: 'fighting',
    entry: layout.entry ?? layout.h / 2,
    exits: layout.doors,
    goal: null,
    puzzle: null,
    undo: [],
    ...(layout.world && { world: layout.world }),
    ...(layout.enemies.some((e) => isBoss(e.kind)) && { called: layout.enemies.length }),
  };
}
