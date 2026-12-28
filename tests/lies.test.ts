import { beforeAll, expect, test, vi } from 'vitest';
import { SCENES } from '../animations/scenes';
import { picked } from '../src/render/moves/catalog';
import { rig } from '../src/render/rig';
import { played } from './played';

beforeAll(() => { rig.on = true; });

test.each([['die-you', 'me', 0.2], ['die-you', 'me', 0.8], ['die-people', 'enemy:0', 0.5], ['die-broad', 'enemy:0', 0.5]] as const)('%s, %s, %d: lies on the floor and not in it', async (id, who, chance) => {
  vi.spyOn(Math, 'random').mockReturnValue(chance);
  let [deepest, last] = [0, 0];
  await played(SCENES[id]!(), picked(), { each: (units) => {
    const u = units.get(who);
    if (!u?.pose.held) return;
    last = u.pose.rig!.lowest(u.model.geometry) + u.body.position.y;
    deepest = Math.min(deepest, last);
  } });
  vi.restoreAllMocks();
  // Feet and knees may press into it for a moment.
  expect(deepest).toBeGreaterThan(-0.04);
  expect(Math.abs(last)).toBeLessThan(0.03);
});
test('you go down on one knee when you are stunned', async () => {
  let held = false;
  const scene = SCENES['stunned-people']!();
  scene.events = [{ type: 'stunned', id: 'me' }];
  await played(scene, picked(), { each: (units) => { held ||= units.get('me')!.pose.held; } });
  expect(held).toBe(true);
});
