import { describe, expect, it } from 'vitest';
import { BufferGeometry, MeshBasicMaterial } from 'three';
import { dice } from '../src/engine/random';
import type { Kit } from '../src/ship/acts';
import { Mate } from '../src/ship/mate';
import { allWays, DECKS, FURNITURE, floorAt, IDLE, lengthOf, placeFor, placeOf, type PlaceId, PLACES, wayTo } from '../src/ship/plan';

const ALL = Object.keys(PLACES) as PlaceId[];
describe('aboard the ship', () => {
  it('leads round the furniture', () => {
    const wrong: string[] = [];
    for (const [a, b] of allWays()) {
      const [p, q] = [placeOf(a), placeOf(b)];
      for (let k = 0; k <= 1; k += 0.02) {
        const [x, z] = [p.x + (q.x - p.x) * k, p.z + (q.z - p.z) * k];
        for (const [name, [mx, mz, w, d]] of Object.entries(FURNITURE)) {
          // Shoulders are half a tile wide, and those who sit are on the edge of what they sit on.
          const room = [a, b].some((n) => ['sofa', 'crate'].includes(n)) ? 0.08 : 0.18;
          if (Math.abs(x - mx) < w + room && Math.abs(z - mz) < d + room) wrong.push(`${a} to ${b}: ${name}`);
        }
      }
    }
    expect([...new Set(wrong)]).toEqual([]);
  });
  it('goes up and down only on the steps', () => {
    for (const [a, b] of allWays()) {
      const [p, q] = [placeOf(a), placeOf(b)];
      let last = floorAt(p.x, p.z);
      for (let k = 0; k <= 1; k += 0.01) {
        const y = floorAt(p.x + (q.x - p.x) * k, p.z + (q.z - p.z) * k);
        expect(Math.abs(y - last), `${a} to ${b}`).toBeLessThan(0.08);
        last = y;
      }
    }
    expect(floorAt(-6, 0)).toBe(DECKS.lounge);
    expect(floorAt(6, 0)).toBe(DECKS.cockpit);
  });
  it('gets everywhere from everywhere, also from halfway', () => {
    for (const a of ALL) for (const b of ALL) {
      const from = { x: placeOf(a).x + 0.1, z: placeOf(a).z };
      const path = wayTo(from, b);
      expect(path.at(-1)).toEqual({ x: placeOf(b).x, z: placeOf(b).z });
      expect(lengthOf(from, path)).toBeLessThan(24);
    }
  });
  it('has a place of their own for each of four', () => {
    for (const errand of ['armoury', 'bench', 'friends', 'settings', 'stats', 'door', 'waiting'] as const) {
      const taken = new Set<PlaceId>();
      for (let i = 0; i < 4; i++) {
        const p = placeFor(errand, taken, () => 0.5);
        for (const o of taken) expect(Math.hypot(placeOf(o).x - placeOf(p).x, placeOf(o).z - placeOf(p).z), `${o} and ${p}`).toBeGreaterThan(0.55);
        taken.add(p);
      }
      expect(taken.size).toBe(4);
    }
    expect(IDLE).not.toContain(placeFor('door', new Set(), Math.random));
  });
});

it('gets everywhere, also when already standing on the first point of the way', () => {
  const roll = dice(7);
  const mate = new Mate({ melee: 'sword', gun: 'handgun' } as Kit, new MeshBasicMaterial(), new BufferGeometry(), () => roll(1000) / 1000, false);
  for (const errand of ['armoury', 'door', 'waiting', 'bench', 'door', 'waiting'] as const) {
    void mate.send(errand, new Set(), true);
    const path = (mate as unknown as { path: { x: number; z: number }[] }).path;
    path.unshift({ x: mate.x, z: mate.z });
    for (let i = 0; i < 400 && mate.walking; i++) mate.tick(0.05, []);
    expect([errand, mate.walking]).toEqual([errand, false]);
  }
});
