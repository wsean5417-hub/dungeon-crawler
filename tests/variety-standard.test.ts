import { expect, it } from 'vitest';
import { GAMES, MISTAKES, STYLES, wins } from './player';

it.each(Object.entries(STYLES))('standard: %s can win', (_name, style) => {
  let won = 0;
  for (let seed = 1; seed <= GAMES; seed++) if (wins('standard', style, seed, MISTAKES)) won++;
  expect(won / GAMES).toBeGreaterThanOrEqual(style.atLeast);
}, 60_000);
