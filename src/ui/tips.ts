import { ENEMY } from '../engine/balance';
import type { FightState } from '../engine/types';

interface Tip {
  /** Whether this room has what the tip is about. */
  fits: (s: FightState) => boolean;
  text: string;
}

/** Most useful first: something new in the room beats a general tip. */
const TIPS: Tip[] = [
  { fits: (s) => s.enemies.some((e) => e.kind === 'queen'), text: 'Stand on an egg to squash it before it hatches.' },
  { fits: (s) => s.alertedAt === null, text: 'They have not noticed you. Strike from hiding for extra damage, or slip past them to the open door.' },
  { fits: (s) => s.barrels.some((b) => b.leaves === 'fire') && s.enemies.some((e) => ENEMY[e.kind].weak === 'fire'), text: 'Everything in the jungle is weak to fire. It takes more damage from fuel barrels, and burns harder.' },
  { fits: (s) => s.barrels.some((b) => b.leaves === 'water') && s.enemies.some((e) => ENEMY[e.kind].weak === 'water'), text: 'Everything in the volcano is weak to water. Burst a water barrel beside it, or shove it into a puddle.' },
  { fits: (s) => s.barrels.length > 0 && s.enemies.some((e) => e.kind === 'trooper'), text: 'Barrels explode when hit, and fuel ones break crates. Troopers will shoot one beside you.' },
  { fits: (s) => s.barrels.length > 0 && s.enemies.every((e) => e.kind !== 'trooper'), text: 'Barrels explode when hit, and fuel ones break crates. Keep a tile away.' },
  { fits: (s) => s.enemies.some((e) => e.kind === 'brute'), text: 'Red tiles are where the brute will hit. Aliens take damage from it too, so lure them in.' },
  { fits: (s) => s.crates.some((c) => c.tall), text: 'Tall steel crates block all gunfire, both ways.' },
  { fits: () => true, text: 'Anyone behind a low crate takes half damage from shots across it, you included.' },
  { fits: () => true, text: 'Shove an enemy into a crate, a wall or another enemy: it takes 4 damage and is stunned, so it loses its next turn.' },
  { fits: (s) => s.enemies.length > 2, text: 'Surrounded? Defend: you take half damage, and most melee attackers take 3 back and are stunned.' },
  { fits: () => true, text: 'Aim, and the first enemy to step into the gold tiles takes an aimed shot for at least 8 damage.' },
  { fits: () => true, text: 'Kill an enemy for a bonus action. Fallen aliens drop med cells that heal 3 health.' },
];
const shown = new Set<Tip>();

/** One new thing to know for this room, or nothing. Each is shown once per visit. */
export function nextTip(s: FightState): string {
  const tip = TIPS.find((t) => !shown.has(t) && t.fits(s));
  if (!tip) return '';
  shown.add(tip);
  return `Tip: ${tip.text}`;
}
