import { BufferGeometry, MeshBasicMaterial } from 'three';
import { expect, test } from 'vitest';
import { isLong } from '../src/render/carry';
import type { Gear } from '../src/render/gear';
import { rig } from '../src/render/rig';
import type { Kit } from '../src/ship/acts';
import { Mate } from '../src/ship/mate';
import { type Errand, PLACES, type PlaceId } from '../src/ship/plan';

const KITS = (['sword', 'axe', 'dagger'] as const).flatMap((melee) => (['handgun', 'shotgun'] as const).map((gun): Kit => ({ melee, gun, grenades: true })));
const SIDES = ['R', 'L'] as const;
interface Inside { gear: Gear; place: PlaceId; errand: Errand; stop: 'strip' | 'dress' | null; act: unknown }
/** Always the same ones, so that whatever goes wrong goes wrong again. */
const dice = (seed: number) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const only = (to: PlaceId) => ({ has: (p: PlaceId) => p !== to }) as unknown as ReadonlySet<PlaceId>;
const SEATED: PlaceId[] = ['sofa', 'crate', 'bench', 'bunk', 'bunk', 'bunk', 'floor', 'window'].filter((p) => p in PLACES) as PlaceId[];

/** What is wrong with where the holders, the belt and the grenades are. */
function wrong({ gear, errand, stop }: Inside, walking: boolean): string | null {
  for (const s of SIDES) if (gear.whole[s] && gear.holds(s)) {
    // Those on a thigh stay there, always. One from the back comes along to a seat or the rack, and from there back on to it.
    if (!isLong(gear.kinds[s])) return `the holder of the ${gear.kinds[s]} is in the hand`;
    if (!walking && !gear.goes(s) && errand !== 'waiting') return `nobody puts back the holder of the ${gear.kinds[s]}`;
  }
  if (gear.unbelted && errand !== 'waiting' && stop !== 'dress') return 'the belt is off';
  return null;
}
const go = (m: Mate, seconds: number, step: () => void = () => {}) => {
  for (let t = 0; t < seconds; t += 0.05) {
    m.tick(0.05, []);
    step();
  }
};
/** Everything is where it belongs, once there has been time for it. */
function settled(m: Mate, told: string): void {
  const { gear, errand, stop } = m as unknown as Inside;
  expect(stop, told).toBe(null);
  expect(gear.unbelted, told).toBe(false);
  expect(gear.whole, told).toEqual({ R: false, L: false });
  if (errand === 'armoury' || errand === 'door') expect(gear.where, told).toEqual({ R: 'held', L: 'held' });
}

test.each(KITS)('from the bed straight to the armoury, called at any time, with other weapons on the way: %o', (kit) => {
  rig.on = true;
  const roll = dice(4711);
  // At every stage of taking it all off, and of putting it on again.
  for (let at = 1; at < 24; at += 0.7) {
    const [other, swap] = [KITS[Math.floor(roll() * KITS.length)]!, roll() * 16];
    const m = new Mate(kit, new MeshBasicMaterial(), new BufferGeometry(), dice(77), false);
    const inside = m as unknown as Inside;
    m.arrive();
    void m.send('waiting', only('bunk'), true);
    const told = `${other.melee} and ${other.gun}, up after ${at}, swapped after ${swap}`;
    const look = () => { const what = wrong(inside, m.walking); if (what) throw new Error(`${told}: ${what}`); };
    go(m, at, look);
    void m.send('armoury', new Set(), true);
    go(m, swap, look);
    m.carry(other);
    go(m, 25, look);
    settled(m, told);
  }
}, 60_000);

test.each(KITS)('a holder stays on the body, wherever they are sent and whatever they swap: %o', (first) => {
  rig.on = true;
  for (let seed = 1; seed <= 8; seed++) {
    const roll = dice(seed * 7919);
    const m = new Mate(first, new MeshBasicMaterial(), new BufferGeometry(), roll, false);
    const inside = m as unknown as Inside;
    m.arrive();
    const told: string[] = [`${seed}`];
    const look = () => { const what = wrong(inside, m.walking); if (what) throw new Error(`${told.join(', ')}: ${what}`); };
    for (let n = 0; n < 14; n++) {
      if (roll() < 0.25) {
        const kit = KITS[Math.floor(roll() * KITS.length)]!;
        m.carry(kit);
        told.push(`${kit.melee} and ${kit.gun}`);
      } else {
        const errand = (['waiting', 'waiting', 'armoury', 'armoury', 'door', 'bench'] as const)[Math.floor(roll() * 6)]!;
        void m.send(errand, errand === 'waiting' ? only(SEATED[Math.floor(roll() * SEATED.length)]!) : new Set(), roll() < 0.5);
        told.push(`${errand} at ${inside.place}`);
      }
      go(m, roll() < 0.4 ? roll() * 25 : roll() * 5, look);
    }
    void m.send((['armoury', 'door'] as const)[seed % 2]!, new Set(), true);
    go(m, 40, look);
    settled(m, told.join(', '));
  }
}, 60_000);
