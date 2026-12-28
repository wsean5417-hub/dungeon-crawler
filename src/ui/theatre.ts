/** Plays anything's animations in the testing area, over and over. Only for testing: remove before release, with `testing.ts`. */
import { isBlade, madeUp } from '../../animations/armoury';
import { make, type Scene, SCENES } from '../../animations/scenes';
import { ENEMY } from '../engine/balance';
import { applyAction } from '../engine/fight';
import type { Action, Barrel, Crate, Enemy, EnemyKind, GameEvent, GunKind, Hit, MeleeKind, Nature, Pickup, Stance, Vec } from '../engine/types';
import { isBoss } from '../engine/worlds';
import { ENTRIES, type Entry, pick, PICK } from '../render/moves/catalog';
import type { Moves } from '../render/moves/types';
import { playEvents } from '../render/playback';
import type { Look } from '../render/theme';
import type { View } from '../render/view';
import { cue, fetchSounds, hush, type Playing, soundBar, soundCredits, soundRows } from './sounds';

/** What was pressed in the showroom. */
export type Star =
  | { what: 'player'; melee: MeleeKind; gun: GunKind }
  | { what: 'enemy'; kind: EnemyKind; nature: Nature; shape: string }
  | { what: 'thing'; thing: string };
/** One thing it can do. */
interface Act {
  id: string;
  name: string;
  about: string;
  moves: Moves;
  scene: () => Scene;
}
interface Bill { title: string; note?: string; acts: Act[]; sounds?: string[] }

const HERE: Vec = { x: 4, y: 4 };
const FOE = 'enemy:0';
const hit = (target: string, damage: number, hp: number): Hit => ({ target, damage, hp, cover: false, defended: false });
/** What only one of the two does. */
const ONLY: Record<string, Nature> = { pickaxe: 'picker', dynamite: 'blaster', bat: 'batter', bottle: 'bottler' };
/** Animations that many share are shown on one of them, so whoever was pressed takes the part. */
const SHARED: Record<string, [name: string, events: (id: string) => GameEvent[], far: number]> = {
  hurt: ['Gets hurt', (id) => [{ type: 'attack', id: id === 'me' ? FOE : 'me', style: 'gun', hit: hit(id, 5, 4) }], 6],
  die: ['Dies', (id) => [{ type: 'attack', id: id === 'me' ? FOE : 'me', style: 'gun', hit: hit(id, 5, 0) }], 6],
  stunned: ['Is stunned', (id) => [{ type: 'stunned', id }], 6],
  knock: ['Knocks you back', () => [{ type: 'fling', id: FOE, target: 'me', how: 'knock', to: { x: 3, y: 4 }, hits: [hit('me', 3, 6)] }], 5],
};

function castOf(star: Star): Bill[] {
  if (star.what === 'thing') return thing(star.thing);
  const you = star.what === 'player';
  const id = you ? 'me' : FOE;
  const who: { kind: EnemyKind; nature?: Nature } = you ? { kind: 'trooper', nature: 'hunter' } : star;
  /** You, and it, and nothing else. */
  const pair = (far: number, events: GameEvent[], as: Partial<Enemy> = {}): Scene =>
    make({ me: HERE, foes: [{ kind: who.kind, ...(who.nature && { nature: who.nature }), asleep: false, x: far, y: 4, ...as }], ...(you && { melee: star.melee, gun: star.gun }) }, { x: far, y: 4 }, events);

  const names = you ? ['player'] : [star.shape, star.kind];
  const mine = ENTRIES.filter((e) => e.keys.some((k) => names.includes(k.split('/')[0]!)) && (you || !ONLY[e.id] || ONLY[e.id] === star.nature));
  const act = (e: Entry, version: string, name = e.name, about = e.when): Act => {
    const [, what] = e.keys[0]!.split('/');
    const shared = e.keys.length > 1 || you ? SHARED[what!] : undefined;
    return {
      id: `${e.id}:${version}`,
      name: shared && !you ? shared[0] : name,
      about: shared && !you ? e.versions[1]!.about : about,
      moves: pick({ [e.id]: version }),
      scene: () => {
        if (shared) return pair(shared[2], shared[1](id));
        const scene = SCENES[e.id]!();
        const lead = scene.state.enemies[0];
        // The other one of its kind may do the same.
        if (!you && lead?.kind === star.kind && lead.nature !== star.nature) {
          const twin = scene.state.enemies.find((o) => o !== lead && o.nature === star.nature);
          if (twin) twin.nature = lead.nature;
          lead.nature = star.nature;
        }
        return scene;
      },
    };
  };
  const later = new Set(['energysword', 'machinegun', 'laserrifle', 'acidgun']);
  const open = mine.filter((e) => e.versions.length > 2);
  const settled = mine.filter((e) => !open.includes(e) && !later.has(e.id));

  const plain = (name: string, about: string, scene: () => Scene): Act => ({ id: `plain:${name}`, name, about, moves: {}, scene });
  const stances = (...now: Stance[]) => now.map((s): GameEvent => ({ type: 'stance', id, now: s }));
  const rest: Act[] = [];
  const walks = you || ENEMY[star.kind].move > 0;
  // Its walk may be among those with a new version.
  if (walks && !settled.some((e) => e.keys.some((k) => k.endsWith('/walk')))) {
    // Crabs go sideways.
    const path = you || star.kind !== 'crab' ? [{ x: 7, y: 4 }, { x: 6, y: 4 }, { x: 6, y: 5 }] : [{ x: 8, y: 3 }, { x: 8, y: 2 }];
    rest.push(plain('Walks', 'On its way somewhere.', () => (you ? pair(8, [{ type: 'move', id, path: [{ x: 5, y: 4 }, { x: 6, y: 4 }, { x: 6, y: 5 }] }]) : pair(8, [{ type: 'move', id, path }], star.kind === 'crab' ? { facing: { x: -1, y: 0 } } : {}))));
  }
  if (!you) rest.push(...(OWN[star.shape] ?? OWN[star.kind] ?? []).map(([name, about, ...now]) => plain(name, about, () => pair(7, stances(...now), { asleep: now[0] === 'wake', burrowed: now[0] === 'surface', inside: now[0] === 'appear' }))));
  if (!you && star.kind === 'crab') rest.push(plain('Turns round', 'It spends its whole turn on that.', () => pair(6, [{ type: 'stance', id, now: 'turn', facing: { x: 0, y: 1 } }], { facing: { x: -1, y: 0 } })));
  if (!you && isBoss(star.kind)) rest.push(plain('Loses its temper', 'Half its health is gone.', () => pair(7, stances('angry'))));
  if (!you && !isBoss(star.kind)) rest.push(plain('Is shoved', 'You push it away.', () => pair(5, [{ type: 'shove', id: 'me', target: id, to: { x: 6, y: 4 }, hits: [], solid: false, stunned: false }])));
  if (you) rest.push(plain('Is thrown', 'A bouncer has got hold of you.', () => {
    const s = SCENES['bouncer']!();
    return s;
  }));
  rest.push(plain('Catches fire', 'And burns for a moment.', () => pair(6, [{ type: 'burning', target: id, on: true }, { type: 'burn', hit: hit(id, 2, 8) }, { type: 'floor', floor: [] }, { type: 'burning', target: id, on: false }])));

  return [
    { title: 'Your picks', acts: settled.map((e) => act(e, PICK)) },
    { title: 'You have not picked yet', note: 'Press each one, then tell me which you want.', acts: open.flatMap((e) => e.versions.filter((v) => v.move).map((v) => act(e, v.name, `${e.name}: ${v.name === PICK ? 'one at a time' : v.name.toLowerCase()}`, v.about))) },
    { title: 'No new version', note: 'These have never been redone. This is how they look now.', acts: rest },
    { title: 'Weapons not in the game yet', acts: mine.filter((e) => later.has(e.id)).map((e) => act(e, PICK)) },
  ].filter((b) => b.acts.length);
}
/** What only some of them do. */
const OWN: Record<string, [name: string, about: string, ...now: Stance[]][]> = {
  crab: [['Lands on its back', 'You shoved it.', 'flip', 'ready']],
  burrower: [['Digs in', 'Only grenades reach it there.', 'burrow']],
  'pirate 0': [['Draws a blade', 'His one shot is gone.', 'draw'], ['Is stunned', 'You defended against his blade.', 'dizzy']],
  'pirate 1': [['Draws a blade', 'His one shot is gone.', 'draw'], ['Is stunned', 'You defended against his blade.', 'dizzy']],
  'miner 0': [['Picks his pickaxe up', 'He only has the one.', 'dropped', 'fetched']],
  ghost: [['Hides, and comes out', 'In a crate.', 'hide', 'appear']],
  knight: [['Shield knocked aside', 'You shoved him.', 'aside', 'ready']],
  armour: [['Wakes up', 'You came too close.', 'wake'], ['Dozes off', 'You went away again.', 'sleep']],
  beetle: [['Is stunned', 'It rolled into something.', 'dizzy']],
  thug: [['Gets angry', 'His friends are near.', 'angry'], ['Calms down', 'He is on his own.', 'calm']],
  mummy: [['Falls to pieces', 'Its health is gone, but somebody else is still up.', 'down'], ['Gets up again', 'Two turns later, unless you damage the remains.', 'down', 'stir', 'rise'], ['Crumbles', 'Nobody is left to get up for.', 'down', 'crumble']],
  statue: [['Its eyes light up', 'You stood still for two turns.', 'angry', 'calm']],
  commander: [['Reloads', 'The machine is out of shells.', 'reload'], ['Draws his sabre', 'In his second half.', 'draw']],
  warden: [['Shield knocked aside', 'It is worn out.', 'aside', 'ready']],
};

/** Weapons are shown in your hands. Barrels and crates do what they do in a fight, by the real rules. */
function thing(name: string): Bill[] {
  const own = ENTRIES.filter((e) => e.id === name || ((name === 'handgun' || name === 'shotgun') && e.id === 'ready'));
  if (own.length) return [{ title: 'Your picks', acts: own.map((e) => ({ id: e.id, name: e.name, about: e.when, moves: pick({ [e.id]: PICK }), scene: () => {
    const s = SCENES[e.id]!();
    if (e.id === 'ready' && name === 'shotgun') s.state.players[0]!.gun = 'shotgun';
    return s;
  } })) }];
  const real = (title: string, about: string, action: Action, { barrels = [], crates = [], pickups = [], hp }: { barrels?: Barrel[]; crates?: Crate[]; pickups?: Pickup[]; hp?: number }): Bill[] => [{ title: 'What it does', acts: [{
    id: `thing:${name}`, name: title, about, moves: {}, scene: () => {
      const s = make({ me: { x: 2, y: 4 }, foes: [{ kind: 'crawler', x: 9, y: 0 }], crates }, { x: 6, y: 4 }, [], { fresh: true, from: { x: 3, y: 4 } });
      Object.assign(s.state, { barrels, pickups, alertedAt: 1 });
      if (hp) s.state.players[0]!.hp = hp;
      const r = applyAction(s.state, 'me', action);
      return { ...s, events: r.ok ? r.events : [] };
    },
  }] }];
  const shoot: Action = { type: 'attack', weapon: 'gun', target: 'keg' };
  const keg = (leaves: Barrel['leaves']): Barrel => ({ id: 'keg', x: 5, y: 4, leaves });
  if (name === 'fire' || name === 'ice' || name === 'water') return real('Goes off', 'You shoot it.', shoot, { barrels: [keg(name)] });
  if (name === 'crate' || name === 'tall') return real('Is blown up', 'A fire barrel goes off beside it.', shoot, { barrels: [keg('fire')], crates: [{ x: 6, y: 4, ...(name === 'tall' && { tall: true }) }] });
  if (name === 'medCell') return real('Is picked up', 'You walk over it while hurt.', { type: 'move', x: 5, y: 4 }, { pickups: [{ x: 5, y: 4 }], hp: 8 });
  return [];
}

/** What belongs to it but is not heard in any of its animations. */
const MORE: Record<string, string[]> = {
  player: ['reload', 'defend', 'block', 'bonus'], crawler: ['idle-crawler', 'notice'], trooper: ['idle-trooper', 'notice'], brute: ['idle-brute', 'notice'],
  medCell: ['drop'], flames: ['fire', 'fire-out'], puddles: ['step-ice', 'step-water'],
};
const ROOMS = ['door', 'cleared', 'your-turn', 'enemy-turn', 'press', 'invalid', 'undo', 'end-ask', 'run-start', 'life-lost', 'run-over', 'run-won'];
const MUSIC = ['music-menu', 'music-calm', 'music-sneak', 'music-fight', 'music-boss'];
const VOICED = new Set(['player', 'crawler', 'trooper', 'brute']);
const ARMOURED = new Set(['trooper', 'knight', 'armour', 'warden', 'drone', 'statue']);

/** Which sounds go with a scene, and when. */
class Score {
  constructor(private readonly scene: Scene) {}

  private kind(id: string): string {
    return this.scene.state.enemies.find((e) => e.id === id)?.kind ?? (this.scene.state.players.some((p) => p.id === id) ? 'player' : 'barrel');
  }
  private walk(id: string): string[] {
    const kind = this.kind(id);
    return kind === 'player' ? ['step'] : VOICED.has(kind) ? [`${kind}-step`] : [];
  }
  /** As it begins. */
  begins(e: GameEvent): string[] {
    switch (e.type) {
      case 'move': return this.walk(e.id);
      case 'attack': return e.style === 'sword' && this.kind(e.id) === 'player' && !this.scene.weapon ? ['sword-swing'] : [];
      case 'sweep': return ['sword-swing'];
      case 'windup': return this.kind(e.id) === 'brute' ? ['brute-windup'] : [];
      case 'charge': return this.kind(e.id) === 'brute' ? ['brute-charge'] : [];
      case 'aim': return this.scene.weapon ? [] : ['aim'];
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
    const gun = this.scene.events.some((e) => (e.type === 'attack' && e.style === 'gun' && (this.kind(e.id) === 'trooper' || this.kind(e.id) === 'player')) || e.type === 'burst' && e.style === 'gun' || e.type === 'snap');
    return gun && !this.scene.weapon ? ['gun-shot'] : [];
  }
  /** Somebody, or a barrel, is hit. */
  lands(h: Hit): string[] {
    const e = this.scene.events.find((o) => ('hit' in o && o.hit === h) || ('hits' in o && o.hits.includes(h)));
    const kind = this.kind(h.target);
    const by: string[] = [];
    if (e?.type === 'sweep' || (e?.type === 'attack' && e.style === 'sword')) {
      if (!this.scene.weapon) by.push(ARMOURED.has(kind) ? 'sword-hit-trooper' : 'sword-hit');
    } else if (e?.type === 'attack' && e.style === 'bite' && this.kind(e.id) === 'crawler') by.push('bite');
    else if (e?.type === 'smash' && this.kind(e.id) === 'brute') by.push('brute-smash');
    if (h.cover) by.push('gun-cover');
    if (kind === 'barrel') return [...by.filter((s) => !s.startsWith('sword')), 'barrel-hit'];
    if (e?.type === 'burn') return by;
    if (kind === 'player') return [...by, h.hp <= 0 ? 'down' : h.defended || !h.damage ? 'block' : 'hurt'];
    return VOICED.has(kind) ? [...by, `${kind}-${h.hp <= 0 ? 'death' : 'hurt'}`] : by;
  }
  /** All of them, in the order they come. */
  all(): string[] {
    return [...new Set(this.scene.events.flatMap((e) => [
      ...this.begins(e), ...(((e.type === 'attack' || e.type === 'burst') && e.style === 'gun') || e.type === 'snap' ? this.shot() : []),
      ...('hit' in e ? this.lands(e.hit) : 'hits' in e ? e.hits.flatMap((h) => this.lands(h)) : []),
    ]))];
  }
}

export class Theatre {
  private turn = 0;
  private scene: Scene | null = null;
  private bills: Bill[] = [];
  private look: Look | null = null;
  private old = false;
  private now = '';
  private voiced = true;
  /** What the game itself uses, to put back afterwards. */
  private readonly usual: Moves;

  constructor(
    private readonly view: View,
    private readonly box: HTMLElement,
    /** Called the first time something plays, when the showroom is cleared away. */
    private readonly begins: () => void,
  ) {
    this.usual = view.moves;
  }

  /** Lists what it can do. False if that is nothing. */
  open(panel: HTMLElement, name: string, star: Star, look: Look, back: () => void): boolean {
    this.stop();
    this.bills = castOf(star);
    const more = MORE[star.what === 'player' ? 'player' : star.what === 'enemy' ? star.kind : star.thing];
    if (more) this.bills.push({ title: this.bills.length ? 'More sounds' : 'Sounds', note: 'Press one to hear it and pick it.', acts: [], sounds: more });
    this.voiced = star.what !== 'enemy' || VOICED.has(star.kind);
    this.look = look;
    if (!this.bills.length) return false;
    this.draw(panel, name, back);
    panel.scrollTop = 0;
    return true;
  }

  /** The sounds that belong to nobody in the showroom. */
  openSounds(panel: HTMLElement, back: () => void): void {
    this.stop();
    this.voiced = true;
    this.bills = [{ title: 'Rooms and menus', note: 'Press one to hear it and pick it.', acts: [], sounds: ROOMS }, { title: 'Music', note: 'Press again to stop.', acts: [], sounds: MUSIC }];
    this.draw(panel, 'Room and music sounds', back);
    panel.append(soundCredits());
    panel.scrollTop = 0;
  }

  private draw(panel: HTMLElement, name: string, back: () => void): void {
    const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') => {
      const e = document.createElement(tag);
      e.textContent = text;
      e.className = className;
      return e;
    };
    const button = (id: string, text: string, press: () => void) => {
      const b = el('button', text);
      b.type = 'button';
      b.id = id;
      b.onclick = press;
      return b;
    };
    const every = this.bills.flatMap((b) => b.acts);
    const again = () => this.draw(panel, name, back);
    const start = (act: Act, all = false) => {
      void this.play(act, all ? every : null, again);
    };
    const top = panel.scrollTop;
    const focus = document.activeElement?.id;
    const chips = el('div', '', 'chips');
    const all = button('act-all', 'Play them all', () => start(every[0]!, true));
    const versions = ([['act-new', 'New', false], ['act-old', 'Old', true]] as const).map(([id, text, old]) => {
      const b = button(id, text, () => {
        this.old = old;
        const act = every.find((a) => a.id === this.now);
        if (act) start(act);
        else again();
      });
      b.setAttribute('aria-pressed', String(this.old === old));
      return b;
    });
    chips.append(button('act-back', 'Back to the showroom', back), ...(every.length ? [all, ...versions] : []));
    const note = !every.length ? '' : this.view.reducedMotion ? 'Your device asks for less motion, so only the old ones play.' : 'Press one to play it over and over. New and Old switches between your pick and how it was before.';
    const quiet = this.voiced ? '' : 'It has no sounds of its own yet. Only you, crawlers, troopers and brutes do.';
    panel.replaceChildren(el('h2', name), chips, soundBar(), ...[note, quiet].filter(Boolean).map((t) => el('p', t)), ...this.bills.map(({ title, note: says, acts, sounds = [] }) => {
      const group = el('fieldset', '', 'acts');
      group.append(el('legend', title), ...(says ? [el('p', says)] : []), ...acts.flatMap((act) => {
        const b = button(`act-${every.indexOf(act)}`, '', () => start(act));
        b.append(el('b', act.name), el('span', act.about));
        b.setAttribute('aria-pressed', String(act.id === this.now));
        const heard = act.id === this.now && this.scene ? new Score(this.scene).all() : [];
        return [b, ...soundRows(heard), ...(act.id === this.now && !heard.length ? [el('p', 'No sounds made for this yet.')] : [])];
      }), ...soundRows(sounds));
      return group;
    }));
    panel.scrollTop = top;
    if (focus) panel.querySelector<HTMLElement>(`#${CSS.escape(focus)}`)?.focus({ preventScroll: true });
  }

  /** Plays it until something else is pressed, or once, and then the next, if there is a list. */
  private async play(first: Act, list: Act[] | null, drawn: () => void): Promise<void> {
    const { view } = this;
    const turn = ++this.turn;
    view.halt();
    hush();
    view.filming = true;
    this.begins();
    for (let act = first, i = 0, shown = ''; turn === this.turn; ) {
      this.now = act.id;
      if (shown !== act.id) {
        shown = act.id;
        this.scene = act.scene();
        this.scene.look = this.look!;
        view.moves = this.old ? {} : act.moves;
        this.set();
        this.aim();
        drawn();
      } else this.reset();
      const { state, events } = this.scene!;
      const hp = new Map([...state.players, ...state.enemies].map((u) => [u.id, u.maxHp]));
      const score = new Score(this.scene!);
      await fetchSounds(score.all());
      if (turn !== this.turn) return;
      let steps: Promise<Playing | undefined> | undefined;
      const still = () => void steps?.then((s) => s?.stop());
      const play = (ids: string[]) => ids.map(cue);
      view.fired = () => void play(score.shot());
      const start = (e: GameEvent) => {
        still();
        const ids = score.begins(e);
        // These come just before it lands, and the new ones take longer to get there.
        if (!this.old && !view.reducedMotion && (e.type === 'sweep' || e.type === 'shove' || (e.type === 'attack' && ids.length))) {
          setTimeout(() => turn === this.turn && play(ids), (e.type !== 'shove' && state.players[0]!.melee === 'dagger' ? 40 : 190) / view.speed);
          return;
        }
        const [first] = play(ids);
        // The file has several steps in it, for as long as the walk takes.
        steps = e.type === 'move' ? first : undefined;
      };
      await view.wait(350);
      await playEvents(view, events, state.pickups, hp, { start, hit: (h) => void play(score.lands(h)), turn() {}, mark() {}, bonus() {}, snap() {}, goal() {}, phase() {} });
      still();
      await view.leaving;
      await view.wait(800);
      if (list) act = list[++i % list.length]!;
    }
  }

  private set(): void {
    const { view, scene } = this;
    const { orbit } = view;
    view.load(scene!.state, scene!.look);
    // The camera stays where it was dragged to.
    if (orbit) view.aimCamera(orbit);
    this.arm();
  }
  /** Everyone back to where they were. */
  private reset(): void {
    const { view, scene } = this;
    if (scene!.fresh) return this.set();
    view.clearFallen();
    for (const id of [...view.units.keys()]) view.remove(id);
    for (const u of [...scene!.state.players, ...scene!.state.enemies]) view.arrive(u as Enemy);
    this.arm();
    view.setBarrels(scene!.state.barrels);
    view.setDropped(scene!.state.enemies);
  }
  private arm(): void {
    const what = this.scene?.weapon;
    const me = this.view.units.get('me');
    if (!what || !me) return;
    me.model.geometry = madeUp(what);
    Object.assign(me.kit!, isBlade(what) ? { melee: what } : { gun: what });
  }

  /** Close enough to see it well, with both of them in the picture. */
  private aim(): void {
    const { view, scene } = this;
    const { from, to } = scene!;
    // Bosses are taller than you.
    const tall = Math.max(0, ...[...view.units.values()].map((u) => u.height - 1.65));
    const { clientWidth: wide, clientHeight: high } = this.box;
    const apart = Math.hypot(from.x - to.x, from.y - to.y);
    view.aimCamera({ yaw: 0, pitch: 0.4, far: Math.max(4.6, (apart + 2.2) / (0.5 * Math.max(1, wide / high))) * (1 + tall * 0.45), x: (from.x + to.x) / 2 + 0.5, y: 0.75 + tall * 0.45, z: (from.y + to.y) / 2 + 0.5 });
  }

  /** Ends whatever is playing. The room has to be put back by whoever asks. */
  stop(): void {
    const { view } = this;
    if (this.scene) view.halt();
    hush();
    view.fired = null;
    this.turn++;
    this.scene = null;
    this.now = '';
    view.filming = false;
    view.moves = this.usual;
  }
}
