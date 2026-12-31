/** Which sounds go with what happens, and when. Used by the testing area, until there is sound in the game itself. */
import type { EnemyKind, GameEvent, Hit, Stance, Trick, WorldId } from '../engine/types';
import { SOUNDS } from './soundlist';
import type { Scene } from '../../animations/scenes';
import type { Noise } from '../render/view';

/** Sounds are named after who makes them, and the Twins have theirs together. */
const nameOf = (kind: string) => (kind === 'twin' ? 'twins' : kind);
const there = (...ids: string[]) => ids.filter((id) => id in SOUNDS);
export const voiced = (kind: string) => kind === 'player' || `${nameOf(kind)}-hurt` in SOUNDS;
/** What a blow lands on. Each has a sound `on-...`, which is played together with that of the weapon. */
export type Stuff = 'shell' | 'armour' | 'hollow' | 'flesh' | 'hide' | 'machine' | 'stone' | 'ember' | 'bandage' | 'leaf' | 'eggshell' | 'ghost' | 'suit' | 'plates' | 'wood' | 'steel';
export const MADE_OF: Record<EnemyKind, Stuff> = {
  crawler: 'shell', spitter: 'shell', queen: 'shell', crab: 'shell', beetle: 'shell', wasp: 'shell', scarabs: 'shell',
  trooper: 'armour', knight: 'armour', warden: 'armour', armour: 'hollow',
  pirate: 'flesh', cannoneer: 'flesh', miner: 'flesh', stoker: 'flesh', hammerer: 'flesh', thug: 'flesh', bouncer: 'flesh', commander: 'flesh', foreman: 'flesh', captain: 'flesh',
  brute: 'hide', yeti: 'hide', burrower: 'hide',
  drone: 'machine', headliner: 'machine', speaker: 'machine', statue: 'stone', cinder: 'ember', mummy: 'bandage', snapper: 'leaf', root: 'leaf', vine: 'leaf', twin: 'eggshell', ghost: 'ghost', caret: 'ghost',
};
/** Nothing here bleeds, so a blade does not sound wet in it. */
const DRY = new Set<Stuff>(['hollow', 'machine', 'stone', 'ember', 'bandage', 'leaf', 'ghost']);
/** Crates are something else in every world, and so are the walls and the barrels. */
export const CRATES: Record<WorldId, Stuff> = { station: 'steel', pirate: 'wood', mine: 'wood', castle: 'wood', jungle: 'stone', volcano: 'steel', neon: 'wood', tomb: 'stone' };
export const WALLS: Record<WorldId, Stuff> = { station: 'steel', pirate: 'wood', mine: 'stone', castle: 'stone', jungle: 'stone', volcano: 'stone', neon: 'steel', tomb: 'stone' };
export const BARRELS: Record<WorldId, string> = { station: 'barrel-hit', pirate: 'on-wood', mine: 'barrel-hit', castle: 'on-wood', jungle: 'on-clay', volcano: 'barrel-hit', neon: 'barrel-hit', tomb: 'on-clay' };
/** Those of the two layers, for the testing area. */
export const HITS = Object.keys(SOUNDS).filter((id) => /^on-/.test(id) || id === 'bullet-hit' || id === 'blade-dry');
/** Whatever breaks a crate, it sounds the same. Being hit and staying whole is `on-...`. */
export const BREAKS = [...new Set(Object.values(CRATES))].map((stuff) => `break-${stuff}`);
const VARIED = new Set([...HITS, ...BREAKS, 'sword-hit', 'sword-hit-trooper', 'dagger-hit', 'axe-hit', 'shotgun-impact', 'gun-cover', 'barrel-hit', 'warden-shield', 'warden-bounce']);
/** How much faster and louder to play it this time, so that the same hit never sounds the same twice: within a semitone, and 2 dB. */
export const vary = (id: string, chance: () => number = Math.random): { rate: number; gain: number } =>
  VARIED.has(id) ? { rate: 2 ** ((chance() * 2 - 1) / 12), gain: 10 ** (-(chance() * 2) / 20) } : { rate: 1, gain: 1 };
const WORLDLY = /-(floor|door|air)$/;
/** Everything that is named after these. */
export const soundsOf = (kinds: string | string[]) => [kinds].flat().flatMap((kind) => Object.keys(SOUNDS).filter((id) => (id === kind || id.startsWith(`${nameOf(kind)}-`)) && !WORLDLY.test(id) && !id.endsWith('-theme')).concat(there(`on-${MADE_OF[kind as EnemyKind]}`)));
export const WORLD_SOUNDS = Object.keys(SOUNDS).filter((id) => WORLDLY.test(id));
export const THEMES = Object.keys(SOUNDS).filter((id) => id.endsWith('-theme'));

/** What somebody does, where it is not simply called their attack. */
const STRIKES: Partial<Record<string, string>> = {
  // Heard as each egg and each shell comes, and not all at once: see `noise`.
  'queen eggs': '', 'commander barrage': '',
  'queen dive': 'queen-dive', 'commander lunge': 'commander-lunge',
  'warden thrust': 'warden-thrust', 'warden lunge': 'warden-thrust', 'warden quake': 'warden-quake', 'warden shield': 'warden-throw',
  // The throw itself is a fling, and the landing a noise.
  'twin fastball': '',
  'twin leap': 'twins-leap', 'foreman smash': 'foreman-hammer',
  // Where the ball and the yeti come down is a noise.
  'cannoneer cannonball': 'cannoneer-attack', 'yeti leap': 'yeti-attack', 'miner dynamite': 'miner-blast', 'beetle roll': 'beetle-roll',
  'captain anchor': 'captain-anchor', 'captain broadside': 'captain-guns', 'captain salvo': 'captain-guns', 'captain yank': 'captain-yank', 'captain cleave': 'captain-round',
  'headliner beat': 'headliner-beat', 'root sprout': 'root-sprout', 'root lash': 'root-lash', 'vine slam': 'vine-slam', 'vine lash': 'vine-lash', 'statue smash': 'statue-smash',
};
/** The turn before: what gets it ready, and is the reason for the wait. */
const WINDUPS: Partial<Record<string, string>> = {
  'queen eggs': 'queen-call', 'queen dive': 'queen-ready', 'commander lunge': 'commander-ready', 'twin fastball': 'twins-ready', 'foreman smash': 'foreman-ready',
  'warden thrust': 'warden-ready', 'warden quake': 'warden-ready', 'warden lunge': 'warden-ready', 'warden shield': 'warden-ready',
  'captain anchor': 'captain-ready', 'captain broadside': 'captain-ready', 'captain salvo': 'captain-ready', 'captain cleave': 'captain-ready',
  'headliner beat': 'headliner-ready', 'root sprout': 'root-ready', 'root lash': 'root-ready', 'vine slam': 'root-ready', 'vine lash': 'root-ready',
  'miner dynamite': 'miner-fuse', 'cannoneer cannonball': 'cannoneer-fuse', 'yeti leap': 'yeti-ready', 'burrower burst': 'burrower-ready', 'armour cleave': 'armour-ready', 'beetle roll': 'beetle-ready',
  'hammerer inner': 'hammerer-ready', 'hammerer outer': 'hammerer-ready', 'stoker flames': 'stoker-ready', 'cinder selfdestruct': 'cinder-ready',
};
const FLINGS: Partial<Record<string, string>> = { 'foreman knock': 'foreman-shoulder', 'headliner knock': 'headliner-slap', 'twin throw': 'twins-throw', 'mummy pull': 'mummy-pull' };
const ATTACKS: Partial<Record<string, string>> = {
  'pirate gun': 'pirate-shot', 'thug throw': 'thug-bottle', 'queen bite': 'queen-sting', 'commander sword': 'commander-sabre', 'commander gun': 'commander-gun',
  'captain sword': 'captain-axe', 'headliner throw': 'headliner-record', 'root throw': 'root-seed', 'spitter throw': 'spit', 'spitter bite': 'spitter-bite',
};
/** What they turn into, and what that is called. The eyes of a statue light up when it is angry. */
const STANCES: Partial<Record<Stance, string>> = { angry: 'half', wake: 'wake', sleep: 'doze', down: 'death', rise: 'rise', crumble: 'death', open: 'open', shut: 'shut', draw: 'ready' };
const OWN_STANCES: Partial<Record<string, string>> = { 'statue angry': 'statue-wake', 'statue calm': 'statue-doze', 'mummy crumble': '' };
/** For the test: all of these have to be there. */
export const NAMED = [STRIKES, WINDUPS, FLINGS, ATTACKS, OWN_STANCES].flatMap((o) => Object.values(o) as string[]).filter(Boolean);
/** What is heard at a moment of its own, where the world makes no difference. */
const NOISES: Partial<Record<Noise, string>> = {
  egg: 'queen-egg', whistle: 'commander-whistle', shell: 'commander-barrage', ricochet: 'warden-bounce', edge: 'warden-edge', flat: 'warden-flat', grenade: 'frag-bounce', twin: 'twins-land', ball: 'cannoneer-land', leap: 'yeti-land',
};
/** What a grenade bounces on. Metal is the usual one. */
const FLOORS: Record<WorldId, 'metal' | 'stone' | 'wood' | 'earth'> = {
  station: 'metal', pirate: 'wood', mine: 'stone', castle: 'stone', jungle: 'earth', volcano: 'stone', neon: 'metal', tomb: 'stone',
};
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
    // On metal it is the same boot as a trooper's.
    const own = `${this.scene.look.world}-floor`;
    return [own in SOUNDS ? own : 'trooper-step'];
  }
  /** Something of their own if there is, and else their attack. */
  private does(id: string, what: string, own: Partial<Record<string, string>>): string[] {
    const kind = this.kind(id);
    return there(own[`${kind} ${what}`] ?? (FIRST.has(kind) || own === WINDUPS ? '' : `${nameOf(kind)}-attack`));
  }
  /** What somebody is shoved into: the crate behind them, or else the wall. */
  private solid(id: string): string[] {
    const { state, look } = this.scene;
    const [me, u] = [state.players[0]!, state.enemies.find((e) => e.id === id)];
    const crate = u && state.crates.some((c) => c.x === u.x + Math.sign(u.x - me.x) && c.y === u.y + Math.sign(u.y - me.y));
    return there(`on-${(crate ? CRATES : WALLS)[look.world]}`);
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
      case 'stance': {
        // Whoever was hit is heard already.
        if (e.now === 'down' && this.scene.events.some((o) => ('hit' in o ? [o.hit] : 'hits' in o ? o.hits : []).some((h) => h.target === e.id && h.hp <= 0))) return [];
        const kind = this.kind(e.id);
        return there(OWN_STANCES[`${kind} ${e.now}`] ?? `${nameOf(kind)}-${STANCES[e.now] ?? ''}`);
      }
      case 'charge': return this.kind(e.id) === 'brute' ? ['brute-charge'] : [];
      case 'aim': return this.scene.weapon ? [] : ['aim'];
      case 'reload': return [this.gun === 'shotgun' ? 'shotgun-reload' : 'reload'];
      case 'shove': return this.kind(e.id) === 'player' ? ['shove', ...(e.solid ? ['shove-wall', ...this.solid(e.target)] : [])] : [];
      case 'stunned': return ['stunned'];
      case 'burning': return [e.on ? 'catch-fire' : 'fire-out'];
      case 'burn': return e.torn ? [`${nameOf(this.kind(e.hit.target))}-hurt`] : ['burn'];
      case 'blast': return [BARRELS[this.scene.look.world].replace('on-wood', 'break-wood'), `blast-${this.scene.state.barrels.find((b) => b.x === e.x && b.y === e.y)?.leaves ?? 'fire'}`];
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
  /** Something lands, bounces or falls. */
  noise(what: Noise): string[] {
    const floor = FLOORS[this.scene.look.world];
    const { world } = this.scene.look;
    if (what === 'crate') return there(`break-${CRATES[world]}`);
    if (what === 'stray') return there(`on-${WALLS[world]}`);
    return there(what === 'grenade' && floor !== 'metal' ? `frag-bounce-${floor}` : NOISES[what] ?? '');
  }
  /** Those that can come, so that they are there in time. */
  private noises(e: GameEvent): string[] {
    return [...this.others(e), ...('broken' in e && e.broken ? this.noise('crate') : []), ...((e.type === 'attack' && e.hip) || (e.type === 'spray' && !e.hits.length) ? this.noise('stray') : [])];
  }
  private others(e: GameEvent): string[] {
    const kind = 'id' in e ? this.kind(e.id) : '';
    const of = (...all: Noise[]) => all.flatMap((what) => this.noise(what));
    if (e.type === 'throw' && kind === 'player') return of('grenade');
    if (e.type === 'strike' && e.trick === 'eggs') return of('egg');
    if (e.type === 'strike' && e.trick === 'barrage') return of('whistle', 'shell');
    if (e.type === 'strike' && e.trick === 'shield') return of('ricochet');
    if (e.type === 'strike' && e.trick === 'cannonball') return of('ball');
    if (e.type === 'strike' && e.trick === 'leap' && kind === 'yeti') return of('leap');
    if (kind === 'twin' && ((e.type === 'strike' && e.trick === 'leap') || (e.type === 'fling' && e.how === 'throw'))) return of('twin');
    const hits = 'hit' in e ? [e.hit] : 'hits' in e ? e.hits : [];
    return hits.some((h) => h.hp <= 0 && this.kind(h.target) === 'warden') ? of('edge', 'flat') : [];
  }
  /** What somebody is made of, or what they wear. */
  private stuff(id: string): Stuff | undefined {
    const kind = this.kind(id);
    if (kind === 'player') return (this.scene.state.players.find((p) => p.id === id)?.plates ?? 0) > 0 ? 'plates' : 'suit';
    return MADE_OF[kind as EnemyKind];
  }
  /** Somebody, or a barrel, is hit: what the weapon does, what it lands on, and the voice of whoever feels it. */
  lands(h: Hit): string[] {
    const e = this.scene.events.find((o) => ('hit' in o && o.hit === h) || ('hits' in o && o.hits.includes(h)));
    const kind = this.kind(h.target);
    if (kind === 'barrel') return there(BARRELS[this.scene.look.world]);
    const voice = kind === 'player' ? [h.parried ? 'on-parry' : h.hp <= 0 ? 'down' : h.defended || !h.damage ? 'block' : 'hurt'] : there(`${nameOf(kind)}-${h.hp <= 0 ? 'death' : 'hurt'}`);
    // Nobody lands these.
    if (!e || e.type === 'burn' || e.type === 'sink') return voice;
    if (h.parried) return there(...voice);
    // Off the Warden's shield, which has its own.
    const shield = kind === 'warden' && !h.damage;
    const stuff = this.stuff(h.target)!;
    const dry = shield || DRY.has(stuff);
    const by: string[] = [];
    const mine = 'id' in e && this.kind(e.id) === 'player';
    if (e.type === 'sweep' || (e.type === 'attack' && e.style === 'sword')) {
      if (mine && this.scene.weapon) { /* Not made yet. */ }
      else if (dry) by.push('blade-dry');
      else if (mine && this.melee !== 'sword') by.push(`${this.melee}-${h.hp <= 0 ? 'finish' : 'hit'}`);
      else by.push(stuff === 'armour' || stuff === 'plates' ? 'sword-hit-trooper' : 'sword-hit');
    } else if (e.type === 'attack' && e.style === 'bite' && this.kind(e.id) === 'crawler') by.push('bite');
    else if (e.type === 'attack' && e.style === 'throw' && ['spitter', 'queen'].includes(this.kind(e.id))) by.push('acid-land');
    else if ((e.type === 'attack' && e.style === 'gun') || e.type === 'snap') {
      // The crate in between takes some of it.
      if (h.cover) by.push('gun-cover', `on-${CRATES[this.scene.look.world]}`);
      else by.push('bullet-hit');
    } else if (e.type === 'spray') by.push(dry ? 'bullet-hit' : 'shotgun-impact');
    else if (e.type === 'smash' && this.kind(e.id) === 'brute') by.push('brute-smash');
    // Nothing gets hold of a ghost.
    if (stuff === 'ghost') return there('on-ghost', ...voice);
    // The same as any other hit, only heavier.
    return there(...by, shield ? 'warden-shield' : `on-${stuff}`, ...(h.hp <= 0 ? ['on-finish'] : []), ...voice);
  }
  /** All of them, in the order they come. */
  all(): string[] {
    return [...new Set(this.scene.events.flatMap((e) => [
      ...this.begins(e), ...this.noises(e), ...(((e.type === 'attack' || e.type === 'burst') && e.style === 'gun') || e.type === 'snap' || e.type === 'spray' ? this.shot() : []),
      ...('hit' in e ? this.lands(e.hit) : 'hits' in e ? e.hits.flatMap((h) => this.lands(h)) : []),
    ]))].filter((id) => id in SOUNDS);
  }
}
