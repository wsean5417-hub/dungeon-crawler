import { ENEMY, ENEMY_COUNT, GRID_H, GRID_W, MAX_PLAYERS, PLAYER, WEAPONS } from './balance';
import { enemyName } from './names';
import type { Enemy, EnemyKind, FightState, Nature, Player, ScenarioId, Vec } from './types';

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

/** The two tiles in front of the main door, half-way up the right wall. */
export const DOOR_TILES = [GRID_H / 2 - 1, GRID_H / 2].map((y) => ({ x: GRID_W - 1, y }));

const STARTS = '0123456789ABCDE';
const KINDS: EnemyKind[] = ['crawler', 'trooper', 'brute'];
const NATURES: Record<EnemyKind, Nature[]> = {
  crawler: ['charger', 'flanker'],
  trooper: ['marksman', 'hunter'],
  brute: ['smasher'],
};

export function isScenarioId(value: unknown): value is ScenarioId {
  return typeof value === 'string' && Object.hasOwn(SCENARIOS, value);
}

/**
 * `seed` decides which enemies get which nature, so replaying a fight is not a repeat of the last
 * one. Enemies of the same kind take turns through the natures, so a pair always differs.
 */
export function createFight(scenario: ScenarioId, players: { id: string; name: string }[], seed: number): FightState {
  if (players.length < 1 || players.length > MAX_PLAYERS) throw new Error('A fight needs 1 to 4 players');
  if (new Set(players.map((p) => p.id)).size !== players.length) throw new Error('Player ids must be unique');

  const { map, enemies: lineup } = SCENARIOS[scenario];
  const crates: Vec[] = [];
  const starts = new Map<string, Vec>();
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const cell = map[y]![x]!;
      if (cell === '#') crates.push({ x, y });
      else if (cell !== '.') starts.set(cell, { x, y });
    }
  }

  const made: Record<EnemyKind, number> = { crawler: 0, trooper: 0, brute: 0 };
  const count = Math.round(lineup.length * ENEMY_COUNT[players.length - 1]!);
  return {
    scenario,
    crates,
    pickups: [],
    players: players.map(
      (p, i): Player => ({
        id: p.id,
        name: p.name,
        kind: 'player',
        ...starts.get('abcd'[i]!)!,
        hp: PLAYER.hp,
        maxHp: PLAYER.hp,
        ap: PLAYER.ap,
        ammo: WEAPONS.gun.clip,
        defending: false,
        aiming: null,
        ended: false,
        leaving: null,
      }),
    ),
    enemies: Array.from({ length: count }, (_, i): Enemy => {
      const kind = lineup[i % lineup.length]!;
      const nth = made[kind]++;
      const nature = NATURES[kind][((seed >>> KINDS.indexOf(kind)) + nth) % NATURES[kind].length]!;
      // The colon keeps enemy ids from ever matching a player id.
      return { id: `enemy:${i}`, number: i + 1, name: enemyName(kind, i, seed), kind, nature, ...starts.get(STARTS[i]!)!, hp: ENEMY[kind].hp, maxHp: ENEMY[kind].hp, windup: null, charging: false };
    }),
    round: 1,
    status: 'fighting',
    exits: [{ id: 'door', tiles: DOOR_TILES }],
    undo: [],
  };
}
