import { beforeAll, expect, test } from 'vitest';
import { isBlade, madeUp } from '../animations/armoury';
import { SCENES } from '../animations/scenes';
import { barrelOf } from '../src/render/moves/act';
import { picked } from '../src/render/moves/catalog';
import { rig } from '../src/render/rig';
import { played } from './played';

beforeAll(() => { rig.on = true; });

test.each(['handgun', 'shotgun', 'ready', 'machinegun', 'laserrifle'])('%s: every shot leaves along the barrel', async (id) => {
  const off: number[] = [];
  const scene = SCENES[id]!();
  const { weapon } = scene;
  await played(scene, picked(), {
    ready: (units) => {
      if (weapon) units.get('me')!.model.geometry = madeUp(weapon);
      if (weapon && !isBlade(weapon)) Object.assign(units.get('me')!.kit!, { gun: weapon });
    },
    bullet: (from, at, units) => off.push((barrelOf(units.get('me')!).angleTo(at.clone().sub(from)) * 180) / Math.PI),
  });
  if (id !== 'laserrifle') expect(off.length).toBe(id === 'machinegun' ? 6 : 1);
  for (const degrees of off) expect(degrees).toBeLessThan(2);
});
