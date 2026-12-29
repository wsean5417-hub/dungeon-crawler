import { BufferGeometry, Matrix4, type Mesh, MeshBasicMaterial, Quaternion, Vector3 } from 'three';
import { expect, test } from 'vitest';
import type { Gear } from '../src/render/gear';
import { jointsOf, type Rig, rig, skeletonOf } from '../src/render/rig';
import { type Act, idles, type Kit } from '../src/ship/acts';
import { Mate } from '../src/ship/mate';
import type { PlaceId } from '../src/ship/plan';
import { deepest, skinOf, Solid } from './solid';

/** Everything they do aboard with a weapon in a hand, from the holder and all the way back into it. */
const KITS = (['sword', 'axe', 'dagger'] as const).flatMap((melee) => (['handgun', 'shotgun'] as const).map((gun): Kit => ({ melee, gun, grenades: true })));
const doings = (kit: Kit): Act[] => [...idles(null, kit), ...idles('spar', kit)].flatMap((a) => [a, ...(a.slips ? [a.slips] : [])]).filter((a, i, all) => a.uses && all.findIndex((b) => b.beats === a.beats) === i);
const SIDES = ['R', 'L'] as const;
/** What moves a hand, a forearm and an upper arm. */
const OWN = { R: { hand: 5, fore: 4, arm: 3 }, L: { hand: 8, fore: 7, arm: 6 } } as const;
interface Inside { place: PlaceId; waits: number; act: Act | null; arrive(): void; play(a: Act): void; send: Mate['send']; tick: Mate['tick']; gear: Gear; pose: { rig: Rig }; model: Mesh; palm: Mesh }

function stands(kit: Kit): Inside {
  rig.on = true;
  const m = new Mate(kit, new MeshBasicMaterial(), new BufferGeometry(), () => 0.5, false) as unknown as Inside;
  Object.assign(m, { place: 'floor', errand: 'waiting' });
  m.arrive();
  m.waits = 99;
  for (let i = 0; i < 12; i++) m.tick(1 / 24, []);
  return m;
}
/** One of them from beginning to end, or until they are sent somewhere else, and then until everything is put away. */
function through(m: Inside, act: Act, step: number, each: () => void, leaves = Infinity): void {
  m.play(act);
  let started = false;
  for (let t = step; t < 40; t += step) {
    if (t > leaves) {
      leaves = Infinity;
      void m.send('waiting', { has: (p: PlaceId) => p !== 'window' } as unknown as ReadonlySet<PlaceId>);
    }
    m.tick(step, []);
    m.waits = 99;
    each();
    if (m.act) started = true;
    else if (started && m.gear.still) return;
  }
  throw new Error('It never ends');
}
const bonesOf = (m: Inside, out: Matrix4[]): Matrix4[] => out.map((x, i) => {
  const [v, p] = [m.pose.rig.bones.value.subarray(i * 12, i * 12 + 12), m.model.position];
  return x.set(v[0]!, v[1]!, v[2]!, v[3]! + p.x, v[4]!, v[5]!, v[6]!, v[7]! + p.y, v[8]!, v[9]!, v[10]!, v[11]! + p.z, 0, 0, 0, 1);
});

test.each(KITS)('no weapon goes through whoever holds it: %o', (kit) => {
  const m = stands(kit);
  const { gear } = m;
  const body = new Solid(m.model.geometry, [15, 16]);
  const bones = Array.from({ length: 17 }, () => new Matrix4());
  for (const [n, act] of doings(kit).entries()) {
    const s = act.uses![0] ? 'R' : 'L';
    const [all, own] = [skinOf(gear.items[s].geometry), OWN[s]];
    // Right behind the hand is the end of the sleeve, which a handle and a guard may touch.
    const beyond = all.filter((p) => Math.abs(p.x) > 0.12);
    const most = { body: 0, fore: 0, arm: 0 };
    through(m, act, 1 / 24, () => {
      if (gear.where[s] === 'slung' && !gear.goes(s)) return;
      bonesOf(m, bones);
      const at = gear.items[s].matrix;
      most.body = Math.max(most.body, deepest(all, at, body, bones, (i) => i === own.hand || i === own.fore || i === own.arm).deep);
      most.fore = Math.max(most.fore, deepest(beyond, at, body, bones, (i) => i !== own.fore).deep);
      most.arm = Math.max(most.arm, deepest(all, at, body, bones, (i) => i !== own.arm).deep);
    });
    const what = `${n}: ${JSON.stringify(most)}`;
    expect(most.body, what).toBeLessThan(0.015);
    expect(most.fore, what).toBeLessThan(0.02);
    expect(most.arm, what).toBeLessThan(0.022);
  }
}, 60_000);

test.each(KITS)('no weapon is ever somewhere else, or turned another way, all at once: %o', (kit) => {
  const [p, q, one] = [new Vector3(), new Quaternion(), new Vector3()];
  // Sent away at any time as well: on the way to it, in the middle of it, and while it goes back.
  for (const [n, act] of doings(kit).entries()) for (const leaves of [Infinity, 0.7, 1.2, 1.6, 2.6, 4.3, 6, 7.5]) {
    const m = stands(kit);
    const last = { R: { p: new Vector3(), q: new Quaternion() }, L: { p: new Vector3(), q: new Quaternion() } };
    let [far, turn, seen] = [0, 0, false];
    through(m, act, 1 / 60, () => {
      for (const s of SIDES) {
        // As seen by whoever carries it, in tiles and in turns of one radian a second.
        m.gear.items[s].matrix.decompose(p, q, one);
        if (seen) [far, turn] = [Math.max(far, last[s].p.distanceTo(p) * 60), Math.max(turn, last[s].q.angleTo(q) * 60)];
        last[s].p.copy(p);
        last[s].q.copy(q);
      }
      seen = true;
    }, leaves);
    // The fastest there is on purpose is a swing at 6.6, and a blade that turns over on its way to the back at 14.
    expect(far, `${n}, leaves at ${leaves}`).toBeLessThan(8);
    expect(turn, `${n}, leaves at ${leaves}`).toBeLessThan(24);
  }
}, 60_000);

test.each(KITS.filter((k) => k.gun === 'shotgun'))('a shotgun that is out is in both hands: %o', (kit) => {
  const [was, now, qWas, qNow, v] = [new Vector3(), new Vector3(), new Quaternion(), new Quaternion(), new Vector3()];
  for (const [n, act] of doings(kit).filter((a) => a.uses![0]).entries()) for (const leaves of [Infinity, 4.3]) {
    const m = stands(kit);
    const { gear } = m;
    const bones = Array.from({ length: 17 }, () => new Matrix4());
    const [gun, skins, from] = [new Solid(gear.items.R.geometry), new Map<BufferGeometry, Vector3[]>(), new Matrix4()];
    const { arms } = skeletonOf(m.model.geometry)!;
    let [out, frames, fast, turns, first] = [0, 0, 0, 0, true];
    through(m, act, 1 / 60, () => {
      bonesOf(m, bones);
      now.copy(arms.L!.to).applyMatrix4(bones[8]!);
      qNow.setFromRotationMatrix(bones[8]!);
      if (!first) [fast, turns] = [Math.max(fast, now.distanceTo(was) * 60), Math.max(turns, qWas.angleTo(qNow) * 60)];
      first = false;
      was.copy(now);
      qWas.copy(qNow);
      out = gear.where.R === 'held' && !gear.goes('R') ? out + 1 / 60 : 0;
      // It takes the other hand a moment to get there.
      if (out < 0.35 || frames++ % 6) return;
      expect(m.palm.visible).toBe(true);
      const joints = jointsOf(m.pose.rig, skeletonOf(m.model.geometry)!);
      expect(joints.L!.bend).toBeLessThan(45);
      expect(joints.R!.bend).toBeLessThan(45);
      const { geometry } = m.palm;
      if (!skins.has(geometry)) skins.set(geometry, skinOf(geometry, 0.03));
      from.copy(gear.items.R.matrix).invert().multiply(bones[8]!);
      let [deep, touching] = [0, 0];
      for (const p of skins.get(geometry)!) {
        deep = Math.max(deep, gun.at(v.copy(p).applyMatrix4(from)));
        // Round the wood under the barrel, which is about 3.5 cm thick from the middle.
        if (v.x > 0.26 && v.x < 0.46 && Math.hypot(v.y - 0.004, v.z) < 0.04) touching++;
      }
      expect(deep).toBeLessThan(0.012);
      expect(touching).toBeGreaterThan(12);
    }, leaves);
    expect(frames, `${n}`).toBeGreaterThan(90);
    // On to it and off it again without a jerk.
    expect(fast, `${n}`).toBeLessThan(5);
    expect(turns, `${n}`).toBeLessThan(20);
  }
}, 60_000);
