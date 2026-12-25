/** Sounds for things that may come later. Each belongs to batch 2 unless it says otherwise. */
import type { Group } from '../../types';
import { bosses } from './bosses';
import { guns } from './guns';
import { classes, gadgets } from './gear';
import { melee } from './melee';
import { thrown } from './thrown';
import { worlds } from './worlds';

const LIST: Omit<Group, 'idea'>[] = [
  {
    id: 'weapons', name: 'Weapons',
    intro: 'Each weapon has a rhythm of its own, so you can tell them apart without looking.',
    sounds: [...melee, ...guns, ...thrown],
  },
  {
    id: 'bosses', name: 'Bosses',
    intro: 'Each boss has a tune of its own. It comes back when it arrives, when it is half beaten and when it dies.',
    sounds: bosses,
  },
  ...worlds,
  { id: 'gadgets', name: 'Gadgets', intro: 'Grenades are with the weapons.', sounds: gadgets },
  { id: 'classes', name: 'Classes', intro: 'Heard when you choose who to play as.', sounds: classes },
];

export const IDEAS: Group[] = LIST.map((g) => ({ ...g, idea: true, sounds: g.sounds.map((s) => ({ ...s, batch: 2 })) }));
