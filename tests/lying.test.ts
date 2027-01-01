/** Nobody is left lying on their side: whoever goes down ends up on their back, or on their face if they were hit from behind. */
import { Vector3 } from 'three';
import { beforeAll, expect, test, vi } from 'vitest';
import { make } from '../animations/scenes';
import type { EnemyKind } from '../src/engine/types';
import { NATURES } from '../src/engine/scenarios';
import { picked } from '../src/render/moves/catalog';
import { rig } from '../src/render/rig';
import { played } from './played';

beforeAll(() => { rig.on = true; vi.spyOn(Math, 'random').mockReturnValue(0.5); });

const ALL: EnemyKind[] = ['trooper', 'pirate', 'miner', 'stoker', 'thug', 'brute', 'yeti', 'hammerer', 'cannoneer', 'bouncer', 'warden', 'foreman', 'captain', 'statue', 'headliner'];
const CHEST = 1;
const HALF = 0.42;
const quarter = Math.PI / 4;

/** How far the chest is from facing straight up or down, and its spine from lying flat, in degrees. */
async function lies(kind: EnemyKind, look: number, turned: number, crates: [x: number, y: number][] = []): Promise<{ off: number; steep: number; up: boolean; into: number; high: number }> {
  const nature = NATURES[kind]?.[look % (NATURES[kind]?.length ?? 1)];
  const scene = make({ me: { x: 4, y: 4 }, foes: [{ kind, x: 5, y: 4, number: look, ...(nature && { nature }) } as never] }, { x: 5, y: 4 }, [{ type: 'attack', id: 'me', style: 'gun', hit: { target: 'enemy:0', damage: 9, hp: 0, cover: false, defended: false } }]);
  let found = { off: 90, steep: 90, up: false, into: 0, high: 9 };
  const v = new Vector3();
  const solids = crates.map(([x, y]) => ({ x: x + 0.5, z: y + 0.5, half: HALF, top: 0.95 }));
  await played(scene, picked(), {
    solids,
    ready: (units) => { units.get('enemy:0')!.body.rotation.y = turned; },
    each: (units) => {
      const u = units.get('enemy:0');
      if (!u?.pose.held) return;
      const m = u.pose.rig!.bone(CHEST);
      const [front, spine] = [new Vector3().setFromMatrixColumn(m, 0).normalize(), new Vector3().setFromMatrixColumn(m, 1).normalize()];
      found = { off: (Math.acos(Math.min(1, Math.abs(front.y))) * 180) / Math.PI, steep: (Math.asin(Math.abs(spine.y)) * 180) / Math.PI, up: front.y > 0, into: 0, high: u.pose.rig!.lowest(u.model.geometry) * u.model.getWorldScale(v).y + u.body.position.y };
      // How much of the body, without what it holds, is inside something, and how deep.
      const g = u.model.geometry;
      const bone = g.getAttribute('bone');
      u.body.updateMatrixWorld(true);
      if (solids.length) for (let i = 0; i < bone.count; i += 9) {
        if (Math.round(bone.getX(i)) >= 15 || !u.pose.rig!.at(g, i, v)) continue;
        v.applyMatrix4(u.model.matrixWorld);
        for (const c of solids) if (v.y < c.top) found.into = Math.max(found.into, c.half - Math.max(Math.abs(v.x - c.x), Math.abs(v.z - c.z)));
      }
    },
  });
  return found;
}

test.each(ALL)('%s: on their back or face, whichever way they were hit', async (kind) => {
  const bad: string[] = [];
  const looks = Math.max(1, Math.min(3, NATURES[kind]?.length ?? 1));
  await Promise.all(Array.from({ length: looks * 8 }, async (_, i) => {
    const turn = i % 8;
    const { off, steep, high } = await lies(kind, Math.floor(i / 8), turn * quarter);
    if (Math.abs(high) > 0.05) bad.push(`look ${Math.floor(i / 8)} turned ${turn * 45}: ${high.toFixed(2)} off the floor`);
    if (off > 25 || steep > 25) bad.push(`look ${Math.floor(i / 8)} turned ${turn * 45}: ${off.toFixed(0)} off, ${steep.toFixed(0)} steep`);
  }));
  expect(bad).toEqual([]);
});

/** Crates around [5, 4], where they die. You are at [4, 4]. */
const AROUND: [string, [number, number][]][] = [['behind', [[6, 4]]], ['behind and below', [[6, 4], [5, 5]]], ['behind and above', [[6, 4], [6, 3], [5, 3]]], ['below', [[5, 5]]], ['corner', [[6, 5]]], ['both corners', [[6, 5], [6, 3]]]];
test.each(ALL)('%s: does not land in a crate', async (kind) => {
  const bad: string[] = [];
  await Promise.all(AROUND.flatMap(([name, crates]) => [0, 2, 4, 5].map(async (turn) => {
    const { into } = await lies(kind, 0, turn * quarter, crates);
    if (into > 0.1) bad.push(`crate ${name}, turned ${turn * 45}: ${into.toFixed(2)} deep`);
  })));
  expect(bad).toEqual([]);
});
