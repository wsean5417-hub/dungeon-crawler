import { describe, expect, it } from 'vitest';
import { layOut, THEMES } from '../src/render/theme';

describe('back walls', () => {
  it('have the chosen kind in them, and nothing one of a kind twice', () => {
    for (const { walls } of Object.values(THEMES)) {
      expect(walls.filter((w) => !w.once).length).toBeGreaterThan(1);
      walls.forEach((_, chosen) => {
        for (const count of [4, 5, 6]) {
          const { kinds } = layOut(walls, chosen, count);
          expect(kinds).toHaveLength(count);
          expect(kinds).toContain(chosen);
          expect(new Set(kinds).size).toBe(walls[chosen]!.once ? 3 : 2);
          const special = kinds.filter((k) => walls[k]!.once);
          expect(special).toEqual(walls[chosen]!.once ? [chosen] : []);
        }
      });
    }
  });
});
