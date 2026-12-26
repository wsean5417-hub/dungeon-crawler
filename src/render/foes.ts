/** Everyone from the other worlds, and the bosses. The same clay and grit as in `real.ts`. */
import { type BufferGeometry, Matrix4 } from 'three';
import { bosses } from './bosses';
import { type Build, TALLER } from './pose';
import { forge, move, type Part } from './real';
import { mine, mound } from './foes-mine';
import { station } from './foes-station';

export interface Foe {
  build: Build;
  /** One maker for each look. */
  looks: (() => Part[])[];
  /** Dark patch under it, compared with an ordinary one. */
  bulk?: number;
  world?: string;
}
const WORLDS: Record<string, Record<string, Foe>> = { station, mine, bosses };
const FOES: Record<string, Foe & { world: string }> = Object.fromEntries(Object.entries(WORLDS).flatMap(([world, kinds]) => Object.entries(kinds).map(([k, f]) => [k, { ...f, world: f.world ?? (world === 'bosses' ? 'station' : world) }])));

const cache = new Map<string, BufferGeometry>();
/** Where a burrower is under the floor. */
export const realMound = () => cache.get('mound') ?? cache.set('mound', forge(mound())).get('mound')!;
export function realFoe(kind: string, variant = 0): BufferGeometry {
  const { looks, build } = FOES[kind]!;
  const n = variant % looks.length;
  const key = `${kind} ${n}`;
  let g = cache.get(key);
  if (!g) {
    const by = TALLER[build] ?? 1;
    cache.set(key, (g = forge(move(looks[n]!(), new Matrix4().makeScale(by, by, by)))));
  }
  return g;
}
export const buildOf = (kind: string): Build => FOES[kind]!.build;
export const looksOf = (kind: string): number => FOES[kind]!.looks.length;
export const bulkOf = (kind: string): number => FOES[kind]!.bulk ?? 1;
export const worldOf = (kind: string): string => FOES[kind]!.world;
export const FOE_KINDS = Object.keys(FOES);
