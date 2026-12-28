import { expect, it } from 'vitest';
import { GOSSIP, gossip } from '../src/ui/gossip';

it('tells everything once before it repeats itself, and never the same twice in a row', () => {
  const told = Array.from({ length: GOSSIP.length * 6 }, () => gossip());
  expect(new Set(told.slice(0, GOSSIP.length)).size).toBe(GOSSIP.length);
  expect(told.some((l, i) => l === told[i - 1])).toBe(false);
  // Two lines on a phone.
  for (const line of GOSSIP) expect(line.length).toBeLessThan(90);
});
