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

/** Health grows as fast as one more damage upgrade can keep up with, so that whoever buys it needs as many hits as before.
 *  One line for each world of a run. After the last, every world adds what the last one added. */
export const LEVELS: Scale[] = [
  { hp: 1, might: 0, ahead: 0, extra: 0 },
  { hp: 1.25, might: 1, ahead: 0, extra: 0 },
  { hp: 1.5, might: 2, ahead: 0, extra: 0 },
  { hp: 1.75, might: 3, ahead: 0, extra: 0 },
  { hp: 2, might: 4, ahead: 0, extra: 0 },
];

/** How enemies grow from world to world. `level` counts the worlds of a run from 1, which is the game as it always was. */
export function scaleFor(level: number): Scale {
  if (!Number.isInteger(level) || level < 1) throw new Error('Worlds count from 1');
  const known = LEVELS[level - 1];
  if (known) return known;
  const [before, last] = LEVELS.slice(-2) as [Scale, Scale];
  const more = level - LEVELS.length;
  return { hp: last.hp + (last.hp - before.hp) * more, might: last.might + (last.might - before.might) * more, ahead: last.ahead, extra: last.extra };
}
