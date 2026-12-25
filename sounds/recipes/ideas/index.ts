/** Sounds for things that may come later. Each belongs to batch 2 unless it says otherwise. */
import type { Group } from '../../types';
import { guns } from './guns';
import { melee } from './melee';
import { thrown } from './thrown';

const LIST: Omit<Group, 'idea'>[] = [
  {
    id: 'weapons', name: 'Weapons',
    intro: 'Each weapon has a rhythm of its own, so you can tell them apart without looking.',
    sounds: [...melee, ...guns, ...thrown],
  },
];

export const IDEAS: Group[] = LIST.map((g) => ({ ...g, idea: true, sounds: g.sounds.map((s) => ({ ...s, batch: 2 })) }));
