import { beforeAll, expect, test } from 'vitest';
import { isBlade, madeUp } from '../animations/armoury';
import { SCENES } from '../animations/scenes';
import { barrelOf } from '../src/render/moves/act';
import { picked } from '../src/render/moves/catalog';
import { jointsOf, rig, skeletonOf } from '../src/render/rig';
import { played } from './played';

beforeAll(() => { rig.on = true; });

test.each(['handgun', 'shotgun', 'ready', 'machinegun', 'laserrifle'])('%s: every shot leaves along the barrel, and no wrist is bent', async (id) => {
  const off: number[] = [];
  // A real one goes a good deal further, but a hand that carries a gun looks broken long before that.
  const bent = { R: 0, L: 0 };
  const scene = SCENES[id]!();
  const { weapon } = scene;
  await played(scene, picked(), {
    ready: (units) => {
      if (weapon) units.get('me')!.model.geometry = madeUp(weapon);
      if (weapon && !isBlade(weapon)) Object.assign(units.get('me')!.kit!, { gun: weapon });
    },
    each: (units) => {
      const me = units.get('me')!;
      if (me.pose.held) for (const [s, j] of Object.entries(jointsOf(me.pose.rig!, skeletonOf(me.model.geometry)!))) bent[s as 'R' | 'L'] = Math.max(bent[s as 'R' | 'L'], j.bend);
    },
    bullet: (from, at, units) => off.push((barrelOf(units.get('me')!).angleTo(at.clone().sub(from)) * 180) / Math.PI),
  });
  expect(bent.L).toBeLessThan(50);
  expect(bent.R).toBeLessThan(60);
  if (id !== 'laserrifle') expect(off.length).toBe(id === 'machinegun' ? 6 : 1);
  for (const degrees of off) expect(degrees).toBeLessThan(2);
});
