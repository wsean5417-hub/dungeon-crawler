import { BufferGeometry, MeshBasicMaterial } from 'three';
import { expect, test } from 'vitest';
import type { Gear } from '../src/render/gear';
import { rig } from '../src/render/rig';
import { type Act, idles, type Kit } from '../src/ship/acts';
import { Mate } from '../src/ship/mate';
import { IDLE, PLACES, type PlaceId } from '../src/ship/plan';
import { type Stride, surface } from '../src/ship/stride';

const KITS: Kit[] = [{ melee: 'dagger', gun: 'handgun', grenades: true }, { melee: 'axe', gun: 'shotgun', grenades: true }, { melee: 'sword', gun: 'handgun', grenades: false }, { melee: 'dagger', gun: 'shotgun', grenades: true }];
interface Inside { gear: Gear; place: PlaceId; act: Act | null; chair: unknown; yaw: number; path: unknown[]; steps: { plan: Stride; at: number } | null; spins: boolean; wants: unknown }
const dice = (seed: number) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const only = (to: PlaceId) => ({ has: (p: PlaceId) => p !== to }) as unknown as ReadonlySet<PlaceId>;
const TICK = 1 / 30;
/** Looks at every frame of it: what turns while it must not, by how much. */
function watch(m: Mate, seconds: number, told: string, wrong: Map<string, number>): void {
  const inside = m as unknown as Inside;
  const { gear } = inside;
  for (let t = 0; t < seconds; t += TICK) {
    const [was, stood, moved] = [inside.yaw, !m.walking, !gear.still];
    m.tick(TICK, []);
    const by = Math.abs(Math.atan2(Math.sin(inside.yaw - was), Math.cos(inside.yaw - was)));
    if (by < 1e-3) continue;
    const say = (what: string) => wrong.set(`${told}: ${what}`, (wrong.get(`${told}: ${what}`) ?? 0) + by);
    // No move goes on while they turn, and nobody turns who stands, sits or lies.
    if (inside.act) say(`turns during a move at ${inside.place}`);
    if (stood) say(`turns on still feet at ${inside.place}`);
    // Nothing comes out or goes away while they turn on the spot. Only what they carry somewhere may be in the hand then.
    if (inside.spins && moved && !gear.still) say(`turns on the spot on the way to ${inside.place} and moves a weapon`);
  }
}
const show = (wrong: Map<string, number>) => Object.fromEntries([...wrong].filter(([, by]) => by > 0.02).map(([k, by]) => [k, Math.round(by * 57.3)]));

test.each(KITS)('nobody turns while a move plays or a weapon comes out, wherever they come from: %o', (kit) => {
  rig.on = true;
  const wrong = new Map<string, number>();
  for (const to of IDLE) for (const from of [...IDLE, 'door', 'radio', 'panel'] as PlaceId[]) {
    if (from === to) continue;
    const m = new Mate(kit, new MeshBasicMaterial(), new BufferGeometry(), dice(IDLE.indexOf(to) * 31 + 7), false);
    (m as unknown as Inside).place = from;
    m.arrive();
    void m.send('waiting', only(to), IDLE.indexOf(from) % 2 === 1);
    watch(m, 22, `${from} to ${to}`, wrong);
  }
  expect(show(wrong)).toEqual({});
}, 60_000);

test('turning right round takes four steps and no longer than a second and a half', () => {
  rig.on = true;
  for (const quick of [false, true]) {
    const m = new Mate(KITS[0]!, new MeshBasicMaterial(), new BufferGeometry(), dice(3), false);
    const inside = m as unknown as Inside;
    inside.place = 'window';
    m.arrive();
    void m.send('waiting', only('floor'), quick);
    let took = 0;
    for (let t = 0; t < 10; t += TICK) {
      m.tick(TICK, []);
      if (inside.spins) took += TICK;
    }
    expect(took).toBeGreaterThan(0.4);
    expect(took).toBeLessThan(1.5);
  }
});

test.each(KITS)('and nobody does who is sent away in the middle of any move: %o', (kit) => {
  rig.on = true;
  const wrong = new Map<string, number>();
  const others: PlaceId[] = ['middle', 'admire', 'hall', 'window', 'weapons'];
  for (const place of Object.keys(PLACES).filter((p) => IDLE.includes(p as PlaceId)) as PlaceId[]) idles(place, kit).forEach((act, i) => {
    for (const at of [0.4, 1.3, 3.1, 6]) {
      const m = new Mate(kit, new MeshBasicMaterial(), new BufferGeometry(), dice(i + 5), false);
      const inside = m as unknown as Inside & { waits: number };
      inside.place = place;
      m.arrive();
      m.play(act);
      const told = `move ${i} at ${place}, called off after ${at}`;
      watch(m, at, told, wrong);
      const [yaw, held] = [inside.yaw, !m.gear.still || m.gear.where.R === 'held' || m.gear.where.L === 'held'];
      const errand = (['waiting', 'waiting', 'bench', 'friends'] as const)[(i + Math.round(at)) % 4]!;
      void m.send(errand, errand === 'waiting' ? only(others.find((p, n) => p !== place && n >= i % 4)!) : new Set(), at > 2);
      // Away with it first. Only beside a seat there is no room for that.
      for (let t = 0; held && !inside.chair && t < 5 && (!m.gear.still || m.gear.where.R === 'held' || m.gear.where.L === 'held'); t += TICK) {
        m.tick(TICK, []);
        if (Math.abs(inside.yaw - yaw) > 1e-3) { wrong.set(`${told}: turns before it is away`, 1); break; }
      }
      watch(m, 9, told, wrong);
    }
  });
  expect(show(wrong)).toEqual({});
}, 60_000);

test.each(KITS)('and nobody does who is told something else on the way, and both feet are down while they wait for their hands: %o', (kit) => {
  rig.on = true;
  const wrong = new Map<string, number>();
  const ends: PlaceId[] = ['sofa', 'spar', 'outside', 'bench', 'bunk', 'window', 'weapons'];
  for (const [n, to] of ends.entries()) for (const [k, next] of ends.entries()) for (const at of [0.8, 2.1, 3.7, 6.2]) {
    if (to === next) continue;
    const m = new Mate(kit, new MeshBasicMaterial(), new BufferGeometry(), dice(n * 7 + k + 3), false);
    const inside = m as unknown as Inside;
    inside.place = n % 2 ? 'crate' : 'floor';
    m.arrive();
    void m.send('waiting', only(to), k % 2 === 1);
    const told = `to ${to}, and to ${next} after ${at}`;
    watch(m, at, told, wrong);
    void m.send('waiting', only(next), n % 2 === 1);
    let still = 0;
    for (let t = 0; t < 14; t += TICK) {
      const was = inside.steps?.at;
      watch(m, TICK / 2, told, wrong);
      still = inside.path.length && inside.steps && was === inside.steps.at ? still + 1 : 0;
      const up = inside.steps?.plan.feet(inside.steps.at).some((f) => f.y > surface(f.x, f.z) + 0.02);
      if (still > 5 && up) wrong.set(`${told}: waits on one foot`, 1);
    }
  }
  expect(show(wrong)).toEqual({});
}, 60_000);
