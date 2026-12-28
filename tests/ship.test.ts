import { describe, expect, it } from 'vitest';
import { BufferGeometry, MeshBasicMaterial } from 'three';
import { dice } from '../src/engine/random';
import type { Kit } from '../src/ship/acts';
import { Mate } from '../src/ship/mate';
import { allWays, DECKS, FURNITURE, floorAt, footing, IDLE, lengthOf, placeFor, placeOf, type PlaceId, PLACES, RAILS, STAIRS, stairsAt, wayTo } from '../src/ship/plan';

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
  it('keeps clear of every railing', () => {
    const rails = [...RAILS.map(([x1, z1, x2, z2]) => [x1, z1, x2, z2] as const), ...STAIRS.flatMap((s) => [[s.x0, s.z0, s.x1, s.z0], [s.x0, s.z1, s.x1, s.z1]] as const)];
    const wrong = new Set<string>();
    for (const [a, b] of allWays()) for (let k = 0; k <= 1; k += 0.01) {
      const [p, q] = [placeOf(a), placeOf(b)];
      const [x, z] = [p.x + (q.x - p.x) * k, p.z + (q.z - p.z) * k];
      for (const [x1, z1, x2, z2] of rails) {
        const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (z - z1) * (z2 - z1)) / ((x2 - x1) ** 2 + (z2 - z1) ** 2)));
        if (Math.hypot(x - x1 - (x2 - x1) * t, z - z1 - (z2 - z1) * t) < 0.27) wrong.add(`${a} to ${b}`);
      }
    }
    expect([...wrong]).toEqual([]);
  });
  it('has a step under every foot on the stairs, from the floor to the deck', () => {
    for (const s of STAIRS) {
      const z = (s.z0 + s.z1) / 2;
      const highs = new Set<number>();
      for (let k = 0.001; k < 1; k += 0.01) {
        const x = s.x0 + (s.x1 - s.x0) * k;
        const foot = footing(x, z);
        expect(stairsAt(foot.x, z)).toBe(s);
        expect(Math.abs(foot.y - floorAt(x, z))).toBeLessThan(0.28);
        highs.add(foot.y);
      }
      expect(highs.size).toBe(s.ups - 1);
      expect(floorAt(s.x1 + Math.sign(s.x1 - s.x0) * 0.01, z)).toBe(s.to);
      expect(floorAt(s.x0 - Math.sign(s.x1 - s.x0) * 0.01, z)).toBe(s.from);
    }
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

const board = (seed: number) => {
  const roll = dice(seed);
  return new Mate({ melee: 'sword', gun: 'handgun' } as Kit, new MeshBasicMaterial(), new BufferGeometry(), () => roll(1000) / 1000, false);
};
it('sits down on every seat, and gets up again from it at any moment', () => {
  for (const place of ALL.filter((p) => placeOf(p).seat)) for (const after of [0.2, 1, 3, 9, 16]) {
    const mate = board(3);
    Object.assign(mate, { place });
    mate.arrive();
    for (let t = 0; t < after; t += 0.05) mate.tick(0.05, []);
    const { seat } = placeOf(place);
    if (after === 1) expect([place, mate.body.position.x, mate.body.position.z].map((v) => (typeof v === 'number' ? +v.toFixed(2) : v))).toEqual([place, seat!.x, seat!.z]);
    void mate.send('door', new Set());
    for (let i = 0; i < 800 && mate.walking; i++) mate.tick(0.05, []);
    expect([place, after, mate.walking, +mate.body.position.x.toFixed(2)]).toEqual([place, after, false, placeOf('door').x]);
  }
});
it('keeps every seat within one step, and clear of whoever stands beside it', () => {
  for (const p of ALL) {
    const { seat, x, z } = placeOf(p);
    if (!seat) continue;
    const far = Math.hypot(seat.x - x, seat.z - z);
    expect(far, p).toBeGreaterThan(0.3);
    expect(far, p).toBeLessThan(0.5);
  }
});

it('takes weapons off the back once on the way to a seat or the armoury, and puts them back once on the way out', () => {
  const kit = { melee: 'axe', gun: 'shotgun', grenades: true } as Kit;
  for (const [errand, place] of [['waiting', 'sofa'], ['waiting', 'crate'], ['armoury', 'weapons']] as const) for (const from of ['floor', 'middle', 'window', 'bar'] as PlaceId[]) for (const speed of [1.25, 2.6]) {
    const m = new Mate(kit, new MeshBasicMaterial(), new BufferGeometry(), () => 0.5, false);
    const inside = m as unknown as { place: PlaceId; path: { x: number; z: number }[]; speed: number; arrive(): void; waits: number };
    inside.place = from;
    inside.arrive();
    inside.waits = 99;
    m.errand = errand;
    inside.place = place;
    inside.path = wayTo(placeOf(from), place);
    inside.speed = speed;
    const loads: string[] = [m.gear.where.R];
    const live = (seconds: number) => {
      for (let t = 0; t < seconds; t += 0.05) {
        m.tick(0.05, []);
        if (m.gear.where.R !== loads.at(-1)) loads.push(m.gear.where.R);
      }
    };
    live(25);
    expect(loads, `${from} to ${place}`).toEqual(errand === 'armoury' ? ['slung', 'held'] : ['slung', 'held', 'aside']);
    loads.splice(0, 9, m.gear.where.R);
    void m.send('waiting', { has: (p: PlaceId) => p !== 'window' } as unknown as ReadonlySet<PlaceId>);
    live(20);
    expect(loads, `away from ${place}`).toEqual(errand === 'armoury' ? ['held', 'slung'] : ['aside', 'held', 'slung']);
  }
});
