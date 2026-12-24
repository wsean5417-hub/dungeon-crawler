import type { Hit, Unit } from './types';

/** Cover and defending each halve damage. Halves round up, so every hit does at least 1. */
export function finalDamage(base: number, cover: boolean, defended: boolean): number {
  return Math.ceil(base / ((cover ? 2 : 1) * (defended ? 2 : 1)));
}

export function hurt(target: Unit, base: number, cover: boolean): Hit {
  const defended = 'defending' in target && target.defending === true;
  const damage = finalDamage(base, cover, defended);
  target.hp = Math.max(0, target.hp - damage);
  return { target: target.id, damage, hp: target.hp, cover, defended };
}
