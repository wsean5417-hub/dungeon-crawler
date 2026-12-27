import { expect, it } from 'vitest';
import { CLUMSY, STYLES, wins } from './player';

/**
 * Over hundreds of games the best styles win about 95%, and the first 60 are luckier than most, so the limit
 * only catches a fight that has become a near certainty.
 */
const GAMES = 120;

/** Checks every second style, so that two files can share the work and run side by side. */
export const notASureWin = (half: 0 | 1) =>
  it.each(Object.entries(STYLES).filter((_, i) => i % 2 === half))('hard: %s is not a sure win for a clumsy player', (_name, style) => {
    let won = 0;
    for (let seed = 1; seed <= GAMES; seed++) if (wins('hard', style, seed, CLUMSY)) won++;
    expect(won / GAMES).toBeLessThanOrEqual(0.97);
  }, 60_000);
