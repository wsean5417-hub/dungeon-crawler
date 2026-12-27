/** One line about each enemy that dies, in the corner of the screen. What it says has to be what happened. */
import type { FightState, GameEvent, Hit, MeleeKind } from '../engine/types';

type Lines = ((name: string, by: string) => string)[];
const BLADE: Record<MeleeKind, Lines> = {
  sword: [(n) => `You sliced ${n} down the middle`, (n) => `${n} met your sword, point first`, (n) => `You took ${n} apart, neatly`],
  dagger: [(n) => `You stabbed ${n}. It was enough`, (n) => `${n} found your dagger`, (n) => `Small knife, big problem for ${n}`],
  axe: [(n) => `You felled ${n} like a tree`, (n) => `${n} did not duck the axe`, (n) => `Your axe says goodbye to ${n}`],
};
const SHOT: Lines = [(n) => `You shot ${n}`, (n) => `${n} stopped your shot, and everything else`, (n) => `Good shot. Bad day for ${n}`];
const AIMED: Lines = [(n) => `${n} walked right into it`, (n) => `You were waiting for ${n}`];
const BARREL: Lines = [(n) => `${n} forgot what barrels do`, (n) => `${n} stood too close to a barrel`, (n) => `One barrel fewer, and one ${n}`];
const GRENADE: Lines = [(n) => `${n} did not see the grenade`, (n) => `Your grenade found ${n}`];
const SHOVE: Lines = [(n) => `You shoved ${n} a little too hard`, (n) => `${n} had nowhere left to go`];
const SHOVED_AT: Lines = [(n) => `${n} was standing in the way`];
/** Fire, acid or water, and nothing says which. */
const HAZARD: Lines = [(n) => `${n} did not make it`, (n) => `That was the end of ${n}`];
const BANG: Lines = [(n) => `${n} was far too close to that`];
const FRIEND: Lines = [(n, by) => `${by} got ${n} by mistake`, (n, by) => `${n} was in ${by}’s way`];
const SELF: Lines = [(n) => `${n} did it to themselves`, (n) => `Nobody else to blame, ${n}`];

/** What became of `target`, whose last hit is somewhere in `events`. Empty if nothing is known. */
export function newsOf(before: FightState, events: GameEvent[], target: string): string {
  const names = new Map(before.enemies.map((e) => [e.id, e.name]));
  for (const e of events) if (e.type === 'summon') for (const s of e.enemies) names.set(s.id, s.name);
  const name = names.get(target);
  if (!name) return '';
  const luck = [...target].reduce((n, c) => n + c.charCodeAt(0), before.round * 7 + name.length);
  const pick = (lines: Lines, by = '') => lines[luck % lines.length]!(name, by);
  const fatal = (hits: Hit[]) => hits.some((h) => h.target === target && h.hp <= 0);
  /** By a player, by another enemy, or by its own hand. */
  const by = (id: string, lines: Lines) => (id === target ? pick(SELF) : names.has(id) ? pick(FRIEND, names.get(id)!) : pick(lines));
  const [me] = before.players;
  const blade = BLADE[me!.melee];
  for (const e of events) {
    switch (e.type) {
      case 'attack': if (fatal([e.hit])) return by(e.id, e.style === 'gun' ? SHOT : blade); break;
      case 'sweep': if (fatal(e.hits)) return by(e.id, blade); break;
      case 'spray': if (fatal(e.hits)) return by(e.id, SHOT); break;
      case 'snap': if (fatal([e.hit])) return by(e.id, AIMED); break;
      case 'blast': if (fatal(e.hits)) return pick(BARREL); break;
      case 'bang': if (fatal(e.hits)) return pick(before.grenades.some((g) => g.x === e.x && g.y === e.y) ? GRENADE : BANG); break;
      case 'shove': if (fatal(e.hits)) return by(e.id, e.target !== target ? SHOVED_AT : e.shot ? SHOT : SHOVE); break;
      case 'burn': if (fatal([e.hit])) return pick(HAZARD); break;
      case 'smash': case 'charge': case 'strike': case 'fling': if (fatal(e.hits)) return by(e.id, HAZARD); break;
    }
  }
  return `${name} is no more`;
}
