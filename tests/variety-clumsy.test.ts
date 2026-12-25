import { expect, it } from 'vitest';
import { CLUMSY, GAMES, STYLES, wins } from './player';

it.each(Object.entries(STYLES))('hard: %s is not a sure win for a clumsy player', (_name, style) => {
  let won = 0;
  for (let seed = 1; seed <= GAMES; seed++) if (wins('hard', style, seed, CLUMSY)) won++;
  expect(won / GAMES).toBeLessThanOrEqual(0.9);
}, 60_000);
