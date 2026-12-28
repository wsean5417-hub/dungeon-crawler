import { BufferGeometry, MeshBasicMaterial, Vector3 } from 'three';
import { expect, it } from 'vitest';
import '../src/render/body';
import { type Rig, rig, skeletonOf } from '../src/render/rig';
import type { Kit } from '../src/ship/acts';
import { Mate } from '../src/ship/mate';
import { curved, floorAt, footing, type PlaceId, placeOf, PLACES, type Spot, STAIRS, stairsAt, wayTo } from '../src/ship/plan';

const DT = 1 / 40;
const LEGS = { R: 9, L: 12 };
/** Every way that leads to some stairs, on to them and off again: once for each stretch before, on and after them. */
function routes(): [PlaceId, PlaceId][] {
  const all = Object.keys(PLACES) as PlaceId[];
  const deck = (p: PlaceId) => floorAt(placeOf(p).x, placeOf(p).z);
  const seen = new Set<string>();
  return all.flatMap((a) => all.map((b): [PlaceId, PlaceId] => [a, b])).filter(([a, b]) => {
    if (Math.abs(deck(a) - deck(b)) < 0.5) return false;
    const way = [placeOf(a), ...wayTo(placeOf(a), b)];
    const i = way.findIndex((p, n) => n > 0 && stairsAt((p.x + way[n - 1]!.x) / 2, (p.z + way[n - 1]!.z) / 2));
    const key = way.slice(Math.max(0, i - 2), i + 2).map((p) => `${p.x},${p.z}`).join(' ');
    return !seen.has(key) && !!seen.add(key);
  });
}

// The hips once sank to a third of their height on the first step, because the foot behind was out of reach, and both knees folded right up.
it('goes up and down the stairs on legs that a person could have, wherever they come from', () => {
  rig.on = true;
  const worst = { bend: 0, back: 0, sinks: 0, speed: 0, slide: 0, inside: 0 };
  const where: Partial<Record<keyof typeof worst, string>> = {};
  const note = (k: keyof typeof worst, v: number, at: string) => { if (v > worst[k]) [worst[k], where[k]] = [v, at]; };
  const walk = (a: PlaceId, b: PlaceId, speed: number, on: number) => {
    const m = new Mate({ melee: 'sword', gun: 'handgun', grenades: true } as Kit, new MeshBasicMaterial(), new BufferGeometry(), () => 0.5, false);
    const inside = m as unknown as { place: PlaceId; arrive(): void; waits: number; path: Spot[]; speed: number; chair: unknown; sat: number; pose: { rig: Rig }; model: { geometry: BufferGeometry; position: Vector3 } };
    m.errand = 'bench';
    inside.place = a;
    inside.arrive();
    Object.assign(inside, { waits: 99, chair: null, sat: 0, place: b });
    inside.path = curved(m, m.yaw, wayTo(m, b), placeOf(b).yaw);
    // A little closer already, so that the stairs come at another moment in the stride.
    const p = inside.path[0]!;
    const far = Math.hypot(p.x - m.x, p.z - m.z);
    const [x, z] = [m.x + ((p.x - m.x) / far) * on, m.z + ((p.z - m.z) / far) * on];
    if (far > on + 0.1 && ![-0.3, 0, 0.3].some((d) => stairsAt(x + d, z))) Object.assign(m, { x, z });
    inside.speed = speed;
    const { legs } = skeletonOf(inside.model.geometry)!;
    const last: Partial<Record<'R' | 'L', { bend: number; at: Vector3; rests: boolean }>> = {};
    for (let i = 0; i < 900 && inside.path.length; i++) {
      m.tick(DT, []);
      const near = [-0.5, 0, 0.5].some((d) => stairsAt(m.x + d, m.z));
      const bones = inside.pose.rig.bones.value;
      const by = (bone: number, v: Vector3) => {
        const [k, { x, y, z }] = [bone * 12, v];
        return new Vector3(...([0, 4, 8].map((r) => bones[k + r]! * x + bones[k + r + 1]! * y + bones[k + r + 2]! * z + bones[k + r + 3]!) as [number, number, number]));
      };
      for (const s of ['R', 'L'] as const) {
        const { hip, knee, ankle } = legs[s];
        const [h, k, f] = [by(LEGS[s], hip), by(LEGS[s] + 1, knee), by(LEGS[s] + 2, ankle)];
        const name = `${a} to ${b} at ${speed}, ${on.toFixed(2)} on: ${s} at ${m.x.toFixed(2)} ${m.z.toFixed(2)}`;
        const bend = (k.clone().sub(h).angleTo(f.clone().sub(k)) * 180) / Math.PI;
        const line = f.clone().sub(h).normalize();
        const out = k.clone().sub(h);
        out.addScaledVector(line, -out.dot(line));
        // The ball of the foot, in the world.
        const toe = by(LEGS[s] + 2, new Vector3(ankle.x + 0.05, 0, ankle.z));
        const [c, n] = [Math.cos(m.yaw), Math.sin(m.yaw)];
        const at = new Vector3(m.body.position.x + toe.x * c + toe.z * n, m.body.position.y + toe.y, m.body.position.z - toe.x * n + toe.z * c);
        // What is under it: the floor, or a step.
        const st = stairsAt(at.x, at.z);
        const floor = st ? footing(at.x, at.z).y : floorAt(at.x, at.z);
        const low = st ? Math.min(...[-0.13, 0, 0.13].map((d) => (stairsAt(at.x + d, at.z) ? footing(at.x + d, at.z).y : floorAt(at.x + d, at.z)))) : floor;
        const rests = Math.abs(at.y - floor) < 0.012 || Math.abs(at.y - low) < 0.012;
        const was = last[s];
        if (near) {
          note('bend', bend, name);
          note('back', -out.x, name);
          note('sinks', 0.68 - by(0, new Vector3(0, 0.68, 0)).y, name);
          note('inside', low - at.y, name);
          if (was) note('speed', Math.abs(bend - was.bend) / DT, name);
          if (was?.rests && rests && Math.abs(at.y - was.at.y) < 0.002) note('slide', Math.hypot(at.x - was.at.x, at.z - was.at.z) / DT, name);
        }
        last[s] = { bend, at, rests };
      }
    }
  };
  routes().forEach(([a, b], i) => { for (const speed of [1.25, 2.6]) walk(a, b, speed, ((i % 16) / 16) * 0.55); });
  for (const [a, b] of [['floor', 'middle'], ['middle', 'floor'], ['hall', 'deck'], ['deck', 'hall']] as [PlaceId, PlaceId][]) for (const speed of [1.25, 2.6]) for (let n = 0; n < 16; n++) walk(a, b, speed, (n / 16) * 0.55);
  const most = { bend: 140, back: 0.004, sinks: 0.12, speed: 2100, slide: 0.55, inside: 0.03 };
  expect(Object.keys(worst).filter((k) => worst[k as 'bend'] > most[k as 'bend']).map((k) => `${k} ${worst[k as 'bend'].toFixed(3)}: ${where[k as 'bend']}`)).toEqual([]);
  if (process.env.SHOW) console.log(worst);
  expect(STAIRS.length).toBe(2);
}, 120_000);
