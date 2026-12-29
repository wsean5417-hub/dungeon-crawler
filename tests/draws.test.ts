import { BufferGeometry, Matrix4, type Mesh, MeshBasicMaterial, Triangle, Vector3, Ray } from 'three';
import { expect, test } from 'vitest';
import { jointsOf, rig, skeletonOf } from '../src/render/rig';
import { type Kit, MOVES } from '../src/ship/acts';
import { Mate } from '../src/ship/mate';
import type { PlaceId } from '../src/ship/plan';

/** Everything they do with a weapon in one hand, and which hand that is. */
const DOES = { sword: ['blade', 'L'], axe: ['axe', 'L'], dagger: ['balance', 'L'], handgun: ['gun', 'R'], shotgun: ['shotgun', 'R'] } as const;
const KITS = (['sword', 'axe', 'dagger'] as const).flatMap((melee) => (['handgun', 'shotgun'] as const).flatMap((gun) => [melee, gun].map((what) => [what, { melee, gun, grenades: true } as Kit] as const)));
const DIRECTIONS = [[0.36, 0.82, 0.44], [-0.7, 0.1, 0.7], [0.2, -0.6, -0.75]].map((d) => new Vector3(...(d as [number, number, number])).normalize());
const [ray, hit, near] = [new Ray(), new Vector3(), new Vector3()];
const known = new WeakMap<BufferGeometry, Triangle[]>();
const sidesOf = (g: BufferGeometry): Triangle[] => {
  if (!known.has(g)) {
    const [p, order] = [g.getAttribute('position'), g.index];
    const at = (i: number) => new Vector3().fromBufferAttribute(p, order ? order.getX(i) : i);
    known.set(g, Array.from({ length: (order ?? p).count / 3 }, (_, i) => new Triangle(at(i * 3), at(i * 3 + 1), at(i * 3 + 2))));
    g.computeBoundingBox();
  }
  return known.get(g)!;
};
/** How deep in it that is. It is made of many pieces that overlap, so ways in and out are counted. */
function depth(v: Vector3, g: BufferGeometry): number {
  const sides = sidesOf(g);
  if (!g.boundingBox!.containsPoint(v)) return 0;
  ray.origin.copy(v);
  for (const d of DIRECTIONS) {
    ray.direction.copy(d);
    let times = 0;
    for (const t of sides) times += ray.intersectTriangle(t.a, t.b, t.c, true, hit) ? 1 : ray.intersectTriangle(t.a, t.c, t.b, true, hit) ? -1 : 0;
    if (!times) return 0;
  }
  return Math.min(...sides.map((t) => t.closestPointToPoint(v, near).distanceTo(v)));
}
const deepest = (one: Mesh, other: Mesh): number => {
  const [p, to, v] = [other.geometry.getAttribute('position'), new Matrix4().copy(one.matrix).invert().multiply(other.matrix), new Vector3()];
  let most = 0;
  for (let i = 0; i < p.count; i += 7) most = Math.max(most, depth(v.fromBufferAttribute(p, i).applyMatrix4(to), one.geometry));
  return most;
};

test.each(KITS)('takes out and puts away the %s with a straight wrist and past everything else: %o', (what, kit) => {
  rig.on = true;
  const [move, side] = DOES[what];
  // Once in their own time, and once called off for a walk as soon as it is out.
  for (const leaves of [false, true]) {
    const m = new Mate(kit, new MeshBasicMaterial(), new BufferGeometry(), () => 0.5, false);
    const inside = m as unknown as { place: PlaceId; waits: number; arrive(): void; play(a: unknown): void; pose: { rig: Parameters<typeof jointsOf>[0] }; model: Mesh };
    Object.assign(inside, { place: 'floor', errand: 'waiting' });
    inside.arrive();
    inside.waits = 99;
    for (let i = 0; i < 12; i++) m.tick(0.05, []);
    inside.play(MOVES[move]);
    const { gear } = m;
    let [bend, deep, out] = [0, 0, false];
    for (let i = 0; i < 700; i++) {
      m.tick(0.05, []);
      const goes = !gear.still;
      if (gear.still && gear.where[side] === 'held' && !out) {
        out = true;
        if (leaves) void m.send('waiting', { has: (p: PlaceId) => p !== 'hall' } as unknown as ReadonlySet<PlaceId>, false);
      }
      if (gear.still && out && gear.where[side] === 'slung') break;
      bend = Math.max(bend, jointsOf(inside.pose.rig, skeletonOf(inside.model.geometry)!)[side]!.bend);
      if (!goes || leaves || i % 2) continue;
      const other = side === 'R' ? 'L' : 'R';
      for (const thing of [gear.items[other], gear.holders[other], gear.holders[side], gear.bombs.R, gear.bombs.L]) deep = Math.max(deep, deepest(gear.items[side], thing));
    }
    expect([out, gear.where[side]]).toEqual([true, 'slung']);
    expect(bend).toBeLessThan(50);
    expect(deep).toBeLessThan(0.02);
  }
}, 60_000);

test.each(KITS.filter((_, i) => i % 2 === 0).map(([, kit]) => kit))('sits down with it, gets up, and carries it about without bending a wrist: %o', (kit) => {
  rig.on = true;
  for (const [place, errand] of [['sofa', 'waiting'], ['crate', 'waiting'], ['weapons', 'armoury'], ['door', 'door']] as const) {
    const m = new Mate(kit, new MeshBasicMaterial(), new BufferGeometry(), () => 0.5, false);
    const inside = m as unknown as { place: PlaceId; waits: number; act: unknown; blend: number; arrive(): void; pose: { rig: Parameters<typeof jointsOf>[0] }; model: Mesh; gear: { moves: Record<'R' | 'L', unknown> } };
    Object.assign(inside, { place: 'floor', errand: 'waiting' });
    inside.arrive();
    const { gear } = m;
    let [passing, held, still] = [0, 0, 0];
    const live = (steps: number) => {
      for (let i = 0; i < steps; i++) {
        inside.waits = 99;
        m.tick(0.05, []);
        const joints = jointsOf(inside.pose.rig, skeletonOf(inside.model.geometry)!);
        for (const s of ['R', 'L'] as const) {
          const { bend } = joints[s]!;
          passing = Math.max(passing, bend);
          if (gear.where[s] === 'held' && !inside.gear.moves[s] && !inside.act && inside.blend === 1) held = Math.max(held, bend);
        }
      }
    };
    const only = (to: PlaceId) => ({ has: (p: PlaceId) => p !== to }) as unknown as ReadonlySet<PlaceId>;
    live(12);
    [passing, held] = [0, 0];
    void m.send(errand, only(place), false);
    live(420);
    still = +gear.still;
    if (errand === 'waiting') { void m.send('waiting', only('floor'), false); live(420); }
    expect([place, still]).toEqual([place, 1]);
    expect(passing, place).toBeLessThan(50);
    expect(held, place).toBeLessThan(28);
  }
}, 60_000);
