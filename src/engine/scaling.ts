/** How much tougher a world is than the first. */
export interface Scale {
  /** Times the health of every enemy. */
  hp: number;
  /** Added to the damage of every enemy attack. */
  might: number;
  /** Rooms take their enemies from this many rooms further on, so the easy start gets shorter. */
  ahead: number;
  /** Enemies on top of that in every room. */
  extra: number;
}

/** Everyone gets tougher faster than upgrades alone can keep up with, so that a run comes to an end somewhere, further on the
 *  more a player owns: see "Balance" in the README. One line for each world of a run. After the last, every world adds what the last one added. */
export const LEVELS: Scale[] = [
  { hp: 1, might: 0, ahead: 0, extra: 0 },
  { hp: 1.5, might: 2, ahead: 0, extra: 0 },
  { hp: 2, might: 3, ahead: 0, extra: 0 },
  { hp: 2.5, might: 5, ahead: 0, extra: 0 },
  { hp: 3, might: 6, ahead: 0, extra: 0 },
];

/** How enemies grow from world to world. `level` counts the worlds of a run from 1, which is the game as it always was.
 *  Players with many upgrades meet enemies from part of the way to the next. */
export function scaleFor(level: number): Scale {
  if (!Number.isFinite(level) || level < 1) throw new Error('Worlds count from 1');
  const part = level % 1;
  if (part) {
    const [a, b] = [scaleFor(level - part), scaleFor(level - part + 1)];
    return { hp: a.hp + (b.hp - a.hp) * part, might: a.might + Math.round((b.might - a.might) * part), ahead: a.ahead, extra: a.extra };
  }
  const known = LEVELS[level - 1];
  if (known) return known;
  const [before, last] = LEVELS.slice(-2) as [Scale, Scale];
  const more = level - LEVELS.length;
  return { hp: last.hp + (last.hp - before.hp) * more, might: last.might + (last.might - before.might) * more, ahead: last.ahead, extra: last.extra };
}

/** Upgrades a player is expected to bring for each world already behind them. */
export const PER_WORLD = 3;
/** How much of any upgrades beyond that the enemies make up for. Less than all, so that upgrades always pay. */
export const CATCH_UP = 0.4;

/** How tough enemies are in a world, for a team with this many upgrades each. Never less than the world itself asks for. */
export function threatOf(world: number, upgrades: number): number {
  const ahead = Math.max(0, upgrades / PER_WORLD - (world - 1));
  return world + Math.floor(ahead * CATCH_UP * 4) / 4;
}
