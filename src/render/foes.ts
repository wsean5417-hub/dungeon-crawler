/** Everyone from the other worlds, and the bosses. The same clay and grit as in `real.ts`. */
import { type BufferGeometry, Matrix4 } from 'three';
import { NATURES } from '../engine/scenarios';
import type { Enemy } from '../engine/types';
import { bosses, tombShield } from './bosses';
import { type Build, TALLER } from './pose';
import { forge, move, type Part, settle } from './real';
import { castle } from './foes-castle';
import { jungle } from './foes-jungle';
import { mine, mound } from './foes-mine';
import { neonRoofs } from './foes-neon';
import { pirates } from './foes-pirate';
import { station } from './foes-station';
import { tomb } from './foes-tomb';
import { volcano } from './foes-volcano';

export interface Foe {
  /** How it moves: the same for all looks, or one for each. */
  build: Build | Build[];
  /** How much larger than it was drawn, if not as `TALLER` says. */
  size?: number;
  /** One maker for each look. */
  looks: (() => Part[])[];
  /** Dark patch under it, compared with an ordinary one. */
  bulk?: number;
  world?: string;
}
const WORLDS: Record<string, Record<string, Foe>> = { station, castle, pirate: pirates, jungle, volcano, neon: neonRoofs, mine, tomb, bosses };
const FOES: Record<string, Foe & { world: string }> = Object.fromEntries(Object.entries(WORLDS).flatMap(([world, kinds]) => Object.entries(kinds).map(([k, f]) => [k, { ...f, world: f.world ?? (world === 'bosses' ? 'station' : world) }])));

/** For `lab`, where shapes nobody has chosen yet can be looked at. */
export const FOR_NOW = FOES;

const cache = new Map<string, BufferGeometry>();
/** Where a burrower is under the floor. */
export const realMound = () => cache.get('mound') ?? cache.set('mound', forge(mound())).get('mound')!;
/** What it is made of, before it is joined. */
export function partsOf(kind: string, variant = 0): Part[] {
  const by = scaleOf(kind, variant);
  return move(settle(FOES[kind]!.looks[variant]!(), buildOf(kind, variant), by, kind), new Matrix4().makeScale(by, by, by));
}
export const scaleOf = (kind: string, variant = 0): number => FOES[kind]!.size ?? TALLER[buildOf(kind, variant)] ?? 1;
export function realFoe(kind: string, variant = 0): BufferGeometry {
  const { looks } = FOES[kind]!;
  const n = variant % looks.length;
  const key = `${kind} ${n}`;
  let g = cache.get(key);
  if (!g) {
      cache.set(key, (g = forge(partsOf(kind, n))));
  }
  return g;
}
/** The Warden's shield by itself, lying flat. */
export function realShield(): BufferGeometry {
  let g = cache.get('shield');
  if (!g) cache.set('shield', (g = forge(tombShield()).translate(-0.44, -0.665, -0.14).rotateZ(Math.PI / 2).scale(1.7, 1.7, 1.7)));
  return g;
}
export const buildOf = (kind: string, variant = 0): Build => {
  const { build } = FOES[kind]!;
  return Array.isArray(build) ? build[variant % build.length]! : build;
};
export const looksOf = (kind: string): number => FOES[kind]?.looks.length ?? 1;
/** Which of its looks an enemy has: one for each nature, or else they take turns. Armour looks different once it wakes up, statues while they see you move, mummies in pieces, and the Warden without his shield. */
export function lookOf({ kind, nature, number, asleep, armed, angry, down }: Enemy): number {
  if (kind === 'warden') return armed === false ? 1 : 0;
  if (kind === 'armour') return asleep ? 0 : 1;
  const natures = NATURES[kind];
  if (kind === 'statue') return Math.max(0, natures.indexOf(nature)) * 2 + (angry ? 1 : 0);
  if (kind === 'mummy') return Math.max(0, natures.indexOf(nature)) + (down ? 2 : 0);
  return natures.length > 1 ? Math.max(0, natures.indexOf(nature)) : number % looksOf(kind);
}
export const bulkOf = (kind: string): number => FOES[kind]!.bulk ?? 1;
export const worldOf = (kind: string): string => FOES[kind]!.world;
export const FOE_KINDS = Object.keys(FOES);
