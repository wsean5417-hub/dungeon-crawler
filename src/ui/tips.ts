import type { FightState } from '../engine/types';

interface Tip {
  /** Whether this room has what the tip is about. */
  fits: (s: FightState) => boolean;
  text: string;
}

/** Most useful first: something new in the room beats a general tip. */
const TIPS: Tip[] = [
  { fits: (s) => s.enemies.some((e) => e.kind === 'queen'), text: 'Stand on an egg to squash it before it hatches.' },
  { fits: (s) => s.enemies.some((e) => e.kind === 'commander'), text: 'Leave the Commander without troops, and he has to fight you himself.' },
  { fits: (s) => s.alertedAt === null, text: 'They have not noticed you. Keep off the eyes, and get into position before you strike.' },
  { fits: (s) => s.barrels.length > 0, text: 'Fuel barrels blow up and break crates. Ice and water ones only sting. Troopers will shoot one beside you.' },
  { fits: (s) => s.enemies.some((e) => e.kind === 'brute'), text: 'Red tiles are where the brute will hit. It hurts aliens too, so lure them in.' },
  { fits: (s) => s.crates.some((c) => c.tall), text: 'Tall steel crates stop every shot, both ways.' },
  { fits: () => true, text: 'Crates halve handgun damage from the far side, for you and for them.' },
  { fits: () => true, text: 'Shove an enemy into a crate, a wall or another enemy: 4 damage, and they lose their next turn.' },
  { fits: (s) => s.enemies.length > 2, text: 'Surrounded? Defend. Whoever hits you up close takes 3 back and loses their next turn.' },
  { fits: () => true, text: 'Aim, and the first enemy to step into the gold tiles takes an aimed shot, for double damage.' },
  { fits: () => true, text: 'Finish an enemy for a bonus action. Fallen aliens drop med cells that heal 3.' },
];
const shown = new Set<Tip>();

/** One new thing to know for this room, or nothing. Each is shown once per visit. */
export function nextTip(s: FightState): string {
  const tip = TIPS.find((t) => !shown.has(t) && t.fits(s));
  if (!tip) return '';
  shown.add(tip);
  return `Tip: ${tip.text}`;
}
