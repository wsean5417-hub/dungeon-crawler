/** Everything there is to hold in a world, each by itself. Only for the testing area. */
import { type BufferGeometry, Matrix4, Vector3 } from 'three';
import { BOSSES, WORLDS, type WorldId } from '../engine/worlds';
import { anchorShape } from './captain';
import { build, STRAP } from './body/kit';
import { carbine, rifle } from './body/rifles';
import { FOR_NOW } from './foes';
import { micShape, recordShape } from './headliner';
import { seedShape } from './mother';
import { forge, move, type Part } from './real';

export interface Arm { name: string; shape: BufferGeometry }
const cache = new Map<WorldId, Arm[]>();

/** Not held in a hand while everybody stands still, so they are not found by looking there. */
const OTHERS: Partial<Record<WorldId, () => Arm[]>> = {
  station: () => [{ name: 'Marksman’s rifle', shape: build(rifle(1, STRAP, '#ff5a3a')) }, { name: 'Hunter’s carbine', shape: build(carbine(1, STRAP, '#ffb04a')) }],
  pirate: () => [{ name: 'Captain’s anchor', shape: anchorShape() }],
  neon: () => [{ name: 'Record', shape: recordShape() }, { name: 'Microphone', shape: micShape() }],
  jungle: () => [{ name: 'Mother Root’s seed', shape: seedShape() }],
};

/** What the enemies of a world and its boss carry. */
export function armsIn(world: WorldId): Arm[] {
  let all = cache.get(world);
  if (all) return all;
  const found = new Map<string, Part[]>();
  for (const kind of [...WORLDS[world].kinds, ...BOSSES.filter((b) => b.home === world).map((b) => b.kind)]) for (const look of FOR_NOW[kind]?.looks ?? []) {
    const mine = new Map<string, Part[]>();
    for (const part of look()) {
      const name = part[0].userData.weapon as string | undefined;
      if (!name || found.has(name)) part[0].dispose();
      else mine.set(name, [...(mine.get(name) ?? []), part]);
    }
    for (const [name, parts] of mine) found.set(name, parts);
  }
  all = [
    ...[...found].map(([name, parts]): Arm => ({ name, shape: forge(move(parts, (parts[0]![0].userData.grip as Matrix4).clone().invert())) })),
    ...(OTHERS[world]?.() ?? []),
  ];
  cache.set(world, all);
  return all;
}

/** Those that are only ideas so far. */
export const IDEAS = { energysword: 'Energy sword', machinegun: 'Machine gun', laserrifle: 'Laser rifle', acidgun: 'Acid gun' } as const;

const [least, most] = [new Vector3(), new Vector3()];
/** Puts something in the middle over a stand, tilted, and as large as fits there. */
export function shown(shape: BufferGeometry): Matrix4 {
  shape.computeBoundingBox();
  least.copy(shape.boundingBox!.min);
  most.copy(shape.boundingBox!.max);
  const size = most.clone().sub(least);
  // Something broad and thin is turned to face whoever looks at it.
  const turned = size.z > size.x * 1.5;
  if (turned) [size.x, size.z] = [size.z, size.x];
  const flat = size.x >= size.y;
  const by = Math.min(1.45, 1.15 / Math.max(size.x, size.y * (flat ? 1.5 : 1), size.z));
  const middle = least.clone().add(most).multiplyScalar(0.5);
  const tilt = flat && size.x > 0.3 ? 0.42 : 0;
  const m = new Matrix4().makeRotationZ(tilt).multiply(new Matrix4().makeScale(by, by, by)).multiply(new Matrix4().makeRotationY(turned ? -Math.PI / 2 + 0.25 : 0)).multiply(new Matrix4().makeTranslation(-middle.x, -middle.y, -middle.z));
  // Its lowest point is a little above the stand.
  const half = (Math.abs(Math.sin(tilt)) * size.x + Math.abs(Math.cos(tilt)) * size.y) * by * 0.5;
  return m.premultiply(new Matrix4().makeTranslation(0, Math.max(0.42, half + 0.16), 0));
}
