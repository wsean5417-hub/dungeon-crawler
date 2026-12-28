import { Box3, type BufferAttribute, BufferGeometry, Material, type Mesh, MeshBasicMaterial, Ray, Triangle, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { rig } from '../src/render/rig';
import { idles, type Kit } from '../src/ship/acts';
import { Mate } from '../src/ship/mate';
import { IDLE, type PlaceId, placeOf, wayTo, curved } from '../src/ship/plan';
import { shipShape } from '../src/ship/set';

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
/** One solid piece of the ship, as it is drawn. */
interface Piece { box: Box3; sides: Triangle[]; what: string; soft: boolean }
const PIECES = shipShape().map(([g, stuff], n): Piece => {
  g.computeBoundingBox();
  const [p, order] = [g.getAttribute('position'), g.index];
  const sides: Triangle[] = [];
  const at = (i: number) => new Vector3().fromBufferAttribute(p as BufferAttribute, order ? order.getX(i) : i);
  const box = g.boundingBox!;
  // Not the hull, which nobody gets near and which is large.
  for (let i = 0; i < (order ?? p).count; i += 3) sides.push(new Triangle(at(i), at(i + 1), at(i + 2)));
  const [a, b] = [box.min, box.max];
  // Seats give way a little.
  const soft = ['#5a2f22', '#3a2c20', '#2f4a52', '#b9b4a4'].includes(String((stuff as unknown[])[0]));
  return { box, sides, soft, what: `piece ${n} (${String(Array.isArray(stuff) ? stuff[0] : 'x')}) ${[a.x, b.x, a.y, b.y, a.z, b.z].map((v) => v.toFixed(2)).join(' ')}` };
}).filter(({ box }) => box.max.y - box.min.y > 0.045);
const [ray, hit, spot] = [new Ray(new Vector3(), new Vector3(0.36, 0.82, 0.44).normalize()), new Vector3(), new Vector3()];
/** How far inside a piece that is, or 0 outside it. */
function depth(v: Vector3, { box, sides }: Piece): number {
  if (!box.containsPoint(v)) return 0;
  const edge = Math.min(v.x - box.min.x, box.max.x - v.x, v.y - box.min.y, box.max.y - v.y, v.z - box.min.z, box.max.z - v.z);
  if (edge < DEEP) return 0;
  ray.origin.copy(v);
  let times = 0;
  let near = Infinity;
  for (const t of sides) {
    if (ray.intersectTriangle(t.a, t.b, t.c, false, hit)) times++;
    near = Math.min(near, t.closestPointToPoint(v, spot).distanceTo(v));
  }
  return times % 2 ? near : 0;
}
/** What nobody would see. */
const DEEP = 0.012;
interface Inside { path: { x: number; z: number }[]; place: PlaceId; arrive(): void; pose: { rig: typeof rigOf }; model: { geometry: BufferGeometry; matrixWorld: Vector3; position: Vector3 }; speed: number; waits: number; chair: unknown }
declare const rigOf: { bones: { value: Float32Array } };

/** Where in the world every point of somebody is, as the graphics card would put it. */
function* points(m: Mate, each: number): Generator<[Vector3, number]> {
  const { pose, model } = m as unknown as Inside;
  const [p, bone, b] = [model.geometry.getAttribute('position'), model.geometry.getAttribute('bone'), pose.rig.bones.value];
  const v = V(0, 0, 0);
  const [c, s] = [Math.cos(m.body.rotation.y), Math.sin(m.body.rotation.y)];
  const { x: ox, y: oy, z: oz } = m.body.position;
  const by = (i: number, row: number, x: number, y: number, z: number) => { const k = i * 12 + row * 4; return b[k]! * x + b[k + 1]! * y + b[k + 2]! * z + b[k + 3]!; };
  for (let i = 0; i < p.count; i += each) {
    const [x, y, z, a, d, w] = [p.getX(i), p.getY(i), p.getZ(i), Math.round(bone.getX(i)), Math.round(bone.getY(i)), bone.getZ(i)];
    // What they hold is drawn by itself: see below.
    if (a > 14) continue;
    const q = [0, 1, 2].map((r) => by(a, r, x, y, z) * (1 - w) + (w ? by(d, r, x, y, z) * w : 0)) as [number, number, number];
    const [lx, ly, lz] = [q[0] + model.position.x, q[1] + model.position.y, q[2] + model.position.z];
    v.set(ox + lx * c + lz * s, oy + ly, oz - lx * s + lz * c);
    yield [v, w > 0.5 ? d : a];
  }
  // And what they carry about with them, apart from what hangs at the rack: 20 on the right, 21 on the left, then the holders, then the grenades.
  const { racked } = m as unknown as { racked: Record<'R' | 'L', boolean> };
  for (const [n, [mesh, side]] of ([[m.gear.items.R, 'R'], [m.gear.items.L, 'L'], [m.gear.holders.R, 'R'], [m.gear.holders.L, 'L'], [m.gear.bombs.R, ''], [m.gear.bombs.L, '']] as [Mesh, 'R' | 'L' | ''][]).entries()) {
    if (!mesh.visible || (side ? racked[side] || (m.gear.belt === 'off' && n > 1) : m.gear.belt === 'off')) continue;
    const at = mesh.geometry.getAttribute('position') as BufferAttribute;
    for (let i = 0; i < at.count; i += each) {
      const q = spot.fromBufferAttribute(at, i).applyMatrix4(mesh.matrix);
      v.set(ox + q.x * c + q.z * s, oy + q.y, oz - q.x * s + q.z * c);
      yield [v, 20 + n];
    }
  }
}
const round = new Box3();
const about = (m: Mate) => { const { x, y, z } = m.body.position; round.set(V(x - 0.8, y + 0.02, z - 0.8), V(x + 0.8, y + 1.7, z + 0.8)); return PIECES.filter((p) => p.box.intersectsBox(round)); };

it('nothing of anybody goes through anything aboard, whichever way they walk', () => {
  rig.on = true;
  const wrong = new Map<string, [number, string]>();
  const done = new Set<string>();
  const kit = { melee: 'axe', gun: 'shotgun', grenades: true } as Kit;
  const m = new Mate(kit, new MeshBasicMaterial() as Material, new BufferGeometry(), () => 0.5, false);
  const inside = m as unknown as Inside;
  const ends: PlaceId[] = [...new Set<PlaceId>([...IDLE, 'radio', 'panel', 'door', 'weapons2', 'bench2', 'bar2', 'airlock', 'rack'])];
  for (const from of ends) for (const to of ends) for (const speed of [1.25, 2.6]) {
    // Every corner is seen once: what matters is the two stretches that meet there.
    const way = [placeOf(from), ...wayTo(placeOf(from), to)].map(({ x, z }) => `${x},${z}`);
    const news = way.some((_, i) => i > 1 && !done.has(`${speed} ${way.slice(i - 2, i + 1).join(' ')}`));
    way.forEach((_, i) => i > 1 && done.add(`${speed} ${way.slice(i - 2, i + 1).join(' ')}`));
    if (from === to || !news) continue;
    m.errand = 'waiting';
    inside.place = from;
    inside.arrive();
    inside.waits = 99;
    for (let i = 0; i < 40; i++) m.tick(0.05, []);
    inside.place = to;
    // Nobody passes the time there.
    m.errand = to === 'airlock' ? 'gone' : 'waiting';
    inside.path = curved(placeOf(from), placeOf(from).yaw ?? 0, wayTo(placeOf(from), to), placeOf(to).yaw);
    inside.speed = speed;
    m.gear.pace = speed > 2 ? 1.5 : 1;
    // Nobody goes there but to take things off, and then to bed.
    if (to === 'rack') Object.assign(inside, { stop: 'strip', place: 'bunk' });
    for (let i = 0; i < 900 && m.walking; i++) {
      m.tick(0.04, []);
      const bars = i % 2 ? [] : about(m);
      if (!bars.length) continue;
      for (const [v, bone] of points(m, 11)) for (const bar of bars) {
        const deep = depth(v, bar);
        // Thighs that slide off a seat may brush what it stands on.
        if (deep < (bar.soft ? 0.075 : [0, 9, 12].includes(bone) || bone > 14 ? 0.035 : 0.029)) continue;
        const key = `${bar.what} ${speed}`;
        if (deep > (wrong.get(key)?.[0] ?? 0)) wrong.set(key, [deep, `${from} to ${to}: ${deep.toFixed(3)} by bone ${bone}, ${v.toArray().map((n) => n.toFixed(2)).join(' ')} as he is at ${m.body.position.toArray().map((n) => n.toFixed(2)).join(' ')}`]);
      }
    }
  }
  expect(Object.fromEntries([...wrong].map(([k, [, s]]) => [k, s]))).toEqual({});
}, 120_000);

it('whoever sits down sits on it and not in it, and has their hands on top of things', () => {
  rig.on = true;
  const wrong = new Map<string, [number, string]>();
  for (const kit of [{ melee: 'axe', gun: 'shotgun', grenades: true }, { melee: 'sword', gun: 'handgun', grenades: false }, { melee: 'dagger', gun: 'handgun', grenades: false }] as Kit[]) for (const place of ['sofa', 'crate', 'bunk', 'bench', 'bar', 'rail', 'spar'] as PlaceId[]) {
    idles(place, kit).forEach((act, i) => {
      const m = new Mate(kit, new MeshBasicMaterial() as Material, new BufferGeometry(), () => 0.5, false);
      const inside = m as unknown as Inside;
      inside.place = place;
      inside.arrive();
      inside.waits = 99;
      m.play(act);
      for (let t = 0; t < act.beats.at(-1)![0]; t += 0.3) {
        for (let k = 0; k < 6; k++) m.tick(0.05, []);
        const bars = about(m);
        for (const [v, bone] of points(m, 9)) for (const bar of bars) {
          const deep = depth(v, bar);
          // Cushions and mattresses give way, wood does not.
          if (deep < (bone > 14 ? (bar.soft ? 0.075 : 0.04) : bar.soft && !place.startsWith('b') ? 0.075 : place === 'bunk' ? 0.09 : bar.soft || [9, 12].includes(bone) ? 0.037 : 0.029)) continue;
          const key = `${kit.melee} ${place} ${i} ${bar.what}`;
          if (deep > (wrong.get(key)?.[0] ?? 0)) wrong.set(key, [deep, `${deep.toFixed(3)} by bone ${bone} at ${t.toFixed(1)} s, ${v.toArray().map((n) => n.toFixed(2)).join(' ')}`]);
        }
      }
    });
  }
  expect(Object.fromEntries([...wrong].map(([k, [, v]]) => [k, v]))).toEqual({});
}, 120_000);
