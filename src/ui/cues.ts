/** Which sounds go with what happens, and when. Used by the testing area, until there is sound in the game itself. */
import type { GameEvent, Hit, Trick } from '../engine/types';
import { SOUNDS } from './soundlist';
import type { Scene } from '../../animations/scenes';

/** Those of the desert tomb and the newest bosses have none of their own yet, and borrow the nearest there is. */
const LIKE: Partial<Record<string, string>> = { twin: 'twins', captain: 'foreman', mummy: 'ghost', scarabs: 'beetle', statue: 'armour' };
/** Sounds are named after who makes them. */
const nameOf = (kind: string) => LIKE[kind] ?? kind;
const there = (...ids: string[]) => ids.filter((id) => id in SOUNDS);
export const voiced = (kind: string) => kind === 'player' || `${nameOf(kind)}-hurt` in SOUNDS;
const ARMOURED = new Set(['trooper', 'knight', 'armour', 'warden', 'drone', 'statue']);
const WORLDLY = /-(floor|door|air)$/;
/** Everything that is named after these. */
export const soundsOf = (kinds: string | string[]) => [kinds].flat().flatMap((kind) => Object.keys(SOUNDS).filter((id) => (id === kind || id.startsWith(`${nameOf(kind)}-`)) && !WORLDLY.test(id) && !id.endsWith('-theme')));
export const WORLD_SOUNDS = Object.keys(SOUNDS).filter((id) => WORLDLY.test(id));
export const THEMES = Object.keys(SOUNDS).filter((id) => id.endsWith('-theme'));

/** What somebody does, where it is not simply called their attack. */
const STRIKES: Partial<Record<string, string>> = {
  'queen dive': 'queen-dive', 'commander barrage': 'commander-barrage', 'commander lunge': 'commander-lunge',
  'warden thrust': 'warden-thrust', 'warden lunge': 'warden-thrust', 'warden quake': 'warden-quake', 'warden shield': 'warden-throw',
  'twin leap': 'twins-throw', 'foreman smash': 'foreman-hammer', 'cannoneer cannonball': 'cannoneer-land',
  'captain anchor': 'warden-throw', 'captain broadside': 'cannoneer-land', 'captain yank': 'foreman-shoulder', 'captain cleave': 'axe-swing',
  'miner dynamite': 'miner-blast', 'yeti leap': 'yeti-land', 'beetle roll': 'beetle-roll',
};
const WINDUPS: Partial<Record<string, string>> = { 'queen eggs': 'queen-call', 'miner dynamite': 'miner-fuse', 'cannoneer cannonball': 'cannoneer-attack', 'yeti leap': 'yeti-attack', 'captain broadside': 'cannoneer-attack', 'captain salvo': 'cannoneer-attack' };
const FLINGS: Partial<Record<string, string>> = { 'foreman knock': 'foreman-shoulder', 'twin throw': 'twins-throw' };
const ATTACKS: Partial<Record<string, string>> = { 'pirate gun': 'pirate-shot', 'thug throw': 'thug-bottle', 'queen bite': 'queen-sting', 'commander sword': 'commander-sabre', 'captain sword': 'axe-swing', 'crawler throw': 'spit' };
/** For the test: all of these have to be there. */
export const NAMED = [STRIKES, WINDUPS, FLINGS, ATTACKS].flatMap((o) => Object.values(o) as string[]);
/** Those whose attack sounds are named in another way. */
const FIRST = new Set(['crawler', 'trooper', 'brute']);

export class Score {
  constructor(private readonly scene: Scene) {}

  private kind(id: string): string {
    return this.scene.state.enemies.find((e) => e.id === id)?.kind ?? (this.scene.state.players.some((p) => p.id === id) ? 'player' : 'barrel');
  }
  private get melee(): string {
    return this.scene.state.players[0]?.melee ?? 'sword';
  }
  private get gun(): string {
    return this.scene.state.players[0]?.gun ?? 'handgun';
  }
  private walk(id: string): string[] {
    const kind = this.kind(id);
    if (kind !== 'player') return there(`${nameOf(kind)}-step`);
    // The tomb has no floor of its own yet, but it is stone as well. On metal it is the same boot as a trooper's.
    const { world } = this.scene.look;
    const own = `${world === 'tomb' ? 'castle' : world}-floor`;
    return [own in SOUNDS ? own : 'trooper-step'];
  }
  /** Something of their own if there is, and else their attack. */
  private does(id: string, what: string, own: Partial<Record<string, string>>): string[] {
    const kind = this.kind(id);
    return there(own[`${kind} ${what}`] ?? (FIRST.has(kind) || own === WINDUPS ? '' : `${nameOf(kind)}-attack`));
  }
  /** As it begins. */
  begins(e: GameEvent): string[] {
    switch (e.type) {
      case 'move': return this.walk(e.id);
      case 'attack': return this.kind(e.id) !== 'player' ? this.does(e.id, e.style, ATTACKS) : e.style === 'sword' && !this.scene.weapon ? [`${this.melee}-swing`] : [];
      case 'sweep': return [`${this.melee}-swing`];
      case 'throw': return this.kind(e.id) === 'player' ? ['frag-throw'] : this.does(e.id, 'throw', ATTACKS);
      case 'bang': return ['frag-blast'];
      case 'windup': return this.kind(e.id) === 'brute' ? ['brute-windup'] : this.does(e.id, e.trick ?? '', WINDUPS);
      case 'strike': return this.does(e.id, e.trick satisfies Trick, STRIKES);
      case 'fling': return this.does(e.id, e.how, FLINGS);
      case 'lob': case 'order': return this.does(e.id, '', ATTACKS);
      case 'mark': return e.on ? this.does(e.id, '', ATTACKS) : [];
      case 'stance': return e.now === 'angry' ? there(`${nameOf(this.kind(e.id))}-half`) : [];
      case 'charge': return this.kind(e.id) === 'brute' ? ['brute-charge'] : [];
      case 'aim': return this.scene.weapon ? [] : ['aim'];
      case 'reload': return [this.gun === 'shotgun' ? 'shotgun-reload' : 'reload'];
      case 'shove': return this.kind(e.id) === 'player' ? ['shove', ...(e.solid ? ['shove-wall'] : [])] : [];
      case 'stunned': return ['stunned'];
      case 'burning': return [e.on ? 'catch-fire' : 'fire-out'];
      case 'burn': return ['burn'];
      case 'blast': return ['barrel-hit', `blast-${this.scene.state.barrels.find((b) => b.x === e.x && b.y === e.y)?.leaves ?? 'fire'}`];
      case 'heal': return ['heal'];
      default: return [];
    }
  }
  /** A gun goes off. */
  shot(): string[] {
    const { events, weapon } = this.scene;
    if (weapon) return [];
    if (events.some((e) => e.type === 'spray')) return ['shotgun-fire'];
    const shooter = events.find((e) => (e.type === 'attack' && e.style === 'gun' && ['trooper', 'player'].includes(this.kind(e.id))) || (e.type === 'burst' && e.style === 'gun') || e.type === 'snap');
    if (!shooter) return [];
    return ['id' in shooter && this.kind(shooter.id) === 'player' && this.gun === 'shotgun' ? 'shotgun-fire' : 'gun-shot'];
  }
  /** Somebody, or a barrel, is hit. */
  lands(h: Hit): string[] {
    const e = this.scene.events.find((o) => ('hit' in o && o.hit === h) || ('hits' in o && o.hits.includes(h)));
    const kind = this.kind(h.target);
    const by: string[] = [];
    if (e?.type === 'sweep' || (e?.type === 'attack' && e.style === 'sword' && this.kind(e.id) === 'player')) {
      if (this.scene.weapon) { /* Not made yet. */ }
      else if (this.melee !== 'sword') by.push(`${this.melee}-${h.hp <= 0 && kind !== 'barrel' ? 'finish' : 'hit'}`);
      else by.push(ARMOURED.has(kind) ? 'sword-hit-trooper' : 'sword-hit');
    } else if (e?.type === 'attack' && e.style === 'sword') by.push(ARMOURED.has(kind) ? 'sword-hit-trooper' : 'sword-hit');
    else if (e?.type === 'attack' && e.style === 'bite' && this.kind(e.id) === 'crawler') by.push('bite');
    else if (e?.type === 'attack' && e.style === 'throw' && ['crawler', 'queen'].includes(this.kind(e.id))) by.push('acid-land');
    else if (e?.type === 'spray') by.push('shotgun-impact');
    else if (e?.type === 'smash' && this.kind(e.id) === 'brute') by.push('brute-smash');
    if (h.cover) by.push('gun-cover');
    if (kind === 'barrel') return [...by.filter((s) => !/^(sword|dagger|axe)/.test(s)), 'barrel-hit'];
    if (e?.type === 'burn') return by;
    if (kind === 'player') return [...by, h.hp <= 0 ? 'down' : h.defended || !h.damage ? 'block' : 'hurt'];
    return [...by, ...there(...(kind === 'warden' && !h.damage ? ['warden-shield'] : []), `${nameOf(kind)}-${h.hp <= 0 ? 'death' : 'hurt'}`)];
  }
  /** All of them, in the order they come. */
  all(): string[] {
    return [...new Set(this.scene.events.flatMap((e) => [
      ...this.begins(e), ...(((e.type === 'attack' || e.type === 'burst') && e.style === 'gun') || e.type === 'snap' || e.type === 'spray' ? this.shot() : []),
      ...('hit' in e ? this.lands(e.hit) : 'hits' in e ? e.hits.flatMap((h) => this.lands(h)) : []),
    ]))].filter((id) => id in SOUNDS);
  }
}
