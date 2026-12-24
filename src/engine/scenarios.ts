import { ENEMY, ENEMY_COUNT, GRID_H, GRID_W, MAX_PLAYERS, PLAYER, WEAPONS } from './balance';
import type { Enemy, EnemyKind, FightState, Player, ScenarioId, Vec } from './types';

interface Scenario {
  title: string;
  /** Solo line-up. Bigger teams repeat it from the start until the count is reached. */
  enemies: EnemyKind[];
  /** '#' crate, a-d player starts, 0-9 enemy starts in the order they are filled. */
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
    enemies: ['brute', 'crawler', 'crawler', 'trooper'],
    map: [
      '.....#..18',
      '.b.#....5.',
      '......#..4',
      'a...#...03',
      '..#....#.7',
      'c.......2.',
      '...#..#..6',
      '.d......9.',
    ],
  },
};

export function isScenarioId(value: unknown): value is ScenarioId {
  return typeof value === 'string' && Object.hasOwn(SCENARIOS, value);
}

export function createFight(scenario: ScenarioId, players: { id: string; name: string }[]): FightState {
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

  const count = Math.round(lineup.length * ENEMY_COUNT[players.length - 1]!);
  return {
    scenario,
    crates,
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
        ended: false,
      }),
    ),
    enemies: Array.from({ length: count }, (_, i): Enemy => {
      const kind = lineup[i % lineup.length]!;
      // The colon keeps enemy ids from ever matching a player id.
      return { id: `enemy:${i}`, kind, ...starts.get(String(i))!, hp: ENEMY[kind].hp, maxHp: ENEMY[kind].hp, windup: null };
    }),
    round: 1,
    status: 'fighting',
    undo: [],
  };
}
