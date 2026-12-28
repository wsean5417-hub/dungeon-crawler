import { BufferGeometry, MeshBasicMaterial } from 'three';
import { expect, it } from 'vitest';
import { type Joints, jointsOf, rig, skeletonOf } from '../src/render/rig';
import { type Act, idles, type Kit, MOVES } from '../src/ship/acts';
import { Mate } from '../src/ship/mate';
import type { PlaceId } from '../src/ship/plan';

/** What a real arm can do. The gags with a weapon held wrong may go a little further. */
const LIMITS = { gap: 0.004, bend: 75, roll: 100, high: 0.3, inside: 0.06 };
const KITS: Kit[] = [{ melee: 'sword', gun: 'handgun', grenades: true }, { melee: 'axe', gun: 'shotgun', grenades: false }, { melee: 'dagger', gun: 'handgun', grenades: false }];
const PLACES: PlaceId[] = ['floor', 'bunk', 'bench', 'weapons', 'crate', 'sofa', 'bar', 'rail', 'spar'];

it('nobody aboard breaks a wrist or loses a hand', () => {
  rig.on = true;
  const wrong = new Map<string, string>();
  const watch = (m: Mate, name: string, seconds: number) => {
    const { pose, model } = m as unknown as { pose: { rig: Parameters<typeof jointsOf>[0] }; model: { geometry: BufferGeometry } };
    for (let t = 0; t < seconds; t += 0.05) {
      m.tick(0.05, []);
      for (const [side, j] of Object.entries(jointsOf(pose.rig, skeletonOf(model.geometry)!))) {
        for (const k of Object.keys(LIMITS) as (keyof Joints)[]) {
          const most = LIMITS[k] * (name.includes('held wrong') && k === 'bend' ? 1.45 : 1);
          if (j[k] > most) wrong.set(`${name} ${side} ${k}`, `${j[k].toFixed(3)} at ${t.toFixed(1)}`);
        }
      }
    }
  };
  for (const kit of KITS) {
    for (const place of PLACES) {
      const acts: [string, Act][] = idles(place, kit).map((a, i) => [`${place} ${i}`, a]);
      if (place === 'floor') acts.push(...Object.entries(MOVES).map(([n, a]): [string, Act] => [['axe', 'shotgun'].includes(n) ? `${n} held wrong` : n, a]));
      for (const [name, act] of acts) {
        const known = Object.entries(MOVES).find(([n, a]) => ['axe', 'shotgun'].includes(n) && a.beats === act.beats);
        const m = new Mate(kit, new MeshBasicMaterial(), new BufferGeometry(), () => 0.5, false);
        const inside = m as unknown as { place: PlaceId; arrive(): void; waits: number; play(a: Act): void };
        inside.place = place;
        inside.arrive();
        inside.waits = 99;
        watch(m, `${kit.melee}: ${place}, at rest`, 0.5);
        inside.play(act);
        // And for a while after it, since things are drawn before it and put away afterwards.
        watch(m, `${kit.melee}: ${known ? `${name} held wrong` : name}`, act.beats.at(-1)![0] + 5);
      }
    }
  }
  expect(Object.fromEntries(wrong)).toEqual({});
}, 60_000);
