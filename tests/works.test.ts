import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { applyAction } from '../src/engine/fight';
import { readLayout } from '../src/engine/boards';
import { cratesOnly, distanceField, tileIndex, UNREACHED } from '../src/engine/grid';
import { LAYOUTS } from '../src/engine/layouts';
import { isPuzzle, PUZZLES, wired } from '../src/engine/puzzle';
import { makeRoom } from '../src/engine/rooms';
import type { WorldId } from '../src/engine/worlds';
import { complete, feeds, FLAT, furnish, jobOf, links, middleOf, OUT, shining, WORKS } from '../src/render/works';
import type { Part } from '../src/render/real';
import { nextStep } from './solver';

const WORLDS = Object.keys(WORKS) as WorldId[];
const MIRRORS = [[false, false], [true, false], [false, true], [true, true]] as const;
const [w, h] = [12, 10];
const lip = ['#333333', 0.5, 0.5, 0, 0.5] as Part[1];
/** Everything that stands up where somebody can walk: more than flat, and not close against the back wall or outside the room. */
function inTheWay(parts: Part[]): string[] {
  const [v, bad] = [new Vector3(), [] as string[]];
  for (const [g] of parts) {
    const at = g.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i);
      if (v.y > FLAT && v.z > OUT && v.x > -0.2 && v.x < w + 0.2 && v.z < h) { bad.push(`${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`); break; }
    }
    g.dispose();
  }
  return bad;
}

describe('what fills the puzzle rooms', () => {
  it('joins exactly the lamps that switch each other, in every layout and mirror image, and lies flat', () => {
    let n = 0;
    for (const when of ['early', 'late'] as const) for (const layout of LAYOUTS.lamps[when]) for (const [x, y] of MIRRORS) {
      const { crates } = readLayout('lamps', layout, x, y);
      const lamps = crates.filter((c) => c.lamp !== undefined);
      const drawn = new Set(links(lamps).map(([a, b]) => `${lamps.indexOf(a as never)}-${lamps.indexOf(b as never)}`));
      const real = new Set(lamps.flatMap((a, i) => lamps.flatMap((b, j) => (i < j && wired(a, b) ? [`${i}-${j}`] : []))));
      expect(drawn).toEqual(real);
      // What feeds a group of lamps runs past no other lamp, or it would look like one more pair.
      for (const f of feeds(lamps, middleOf(w))) expect(lamps.some((l) => l.x === f.x && l.y < f.y)).toBe(false);
      const world = WORLDS[n++ % WORLDS.length]!;
      const job = { kind: 'lamps' as const, lamps, busy: [] };
      expect(inTheWay(furnish(world, job, { w, h, doors: [2 + (n % 3), 6 + (n % 3)], entry: 2 + (n % 7) }, lip, lip, n)), world).toEqual([]);
    }
  });

  it('puts nothing solid where anybody walks, in any world, wherever the doors are', () => {
    for (const world of WORLDS) for (const entry of [2, 5, 8]) for (const doors of [[2], [5], [8], [2, 6], [4, 8]]) for (const seed of [1, 2]) {
      const parts = furnish(world, { kind: 'mirrors', lamps: [], busy: [] }, { w, h, doors, entry }, lip, lip, seed + entry);
      expect(inTheWay(parts), `${world} ${entry} ${doors.join()}`).toEqual([]);
    }
  });

  it('only draws: every lamp, plate and door can still be reached in every layout and mirror image', () => {
    for (const kind of PUZZLES) for (const when of ['early', 'late'] as const) for (const layout of LAYOUTS[kind][when]) for (const [x, y] of MIRRORS) {
      const s = { ...makeRoom(1, kind, 1, [{ id: 'p0', name: 'P0' }]), ...((b) => ({ crates: b.crates, floor: b.floor }))(readLayout(kind, layout, x, y)) };
      const before = JSON.stringify([...cratesOnly(s)]);
      const job = jobOf({ ...s.puzzle!, kind } as never, s.crates, s.floor)!;
      feeds(job.lamps, 6); links(job.lamps);
      expect(JSON.stringify([...cratesOnly(s)])).toBe(before);
      const walks = distanceField(s.players[0]!, cratesOnly(s));
      for (const e of s.exits) for (const t of e.tiles) expect(walks[tileIndex(t.x, t.y)]).not.toBe(UNREACHED);
      for (const l of job.lamps) expect([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => walks[tileIndex(l.x + dx!, l.y + dy!)] !== UNREACHED)).toBe(true);
    }
  });

  it('starts the machine at the very step that opens the door', () => {
    for (const kind of PUZZLES) for (const seed of [1, 2, 3]) {
      expect(isPuzzle(kind)).toBe(true);
      let s = makeRoom(1, kind, seed, [{ id: 'p0', name: 'P0' }]);
      const runs = () => complete({ ...s.puzzle!, solved: false }, s.crates, 'lit' in s.puzzle! ? s.puzzle.lit : [], s.w, s.h);
      for (let i = 0; i < 200 && !s.puzzle!.solved; i++) {
        expect(runs(), `${kind} ${seed}`).toBe(false);
        const r = applyAction(s, 'p0', nextStep(s));
        if (!r.ok) throw new Error(r.reason);
        s = r.state;
      }
      expect(s.puzzle!.solved).toBe(true);
      expect(runs(), `${kind} ${seed}`).toBe(true);
    }
  });

  it('has lights for every world', () => {
    for (const world of WORLDS) expect(shining(world, { kind: 'lamps', lamps: [{ x: 2, y: 1 }, { x: 4, y: 1 }], busy: [] }, { w, h, doors: [4], entry: 4 }).getAttribute('position').count).toBeGreaterThan(50);
  });
});
