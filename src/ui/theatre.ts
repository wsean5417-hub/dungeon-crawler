/** Plays anything's animations in the testing area, over and over. Only for testing: remove before release, with `testing.ts`. */
import { isBlade, madeUp } from '../../animations/armoury';
import { make, type Scene, SCENES } from '../../animations/scenes';
import { ENEMY } from '../engine/balance';
import { applyAction } from '../engine/fight';
import type { Action, Barrel, Crate, Enemy, EnemyKind, GameEvent, GunKind, Hit, MeleeKind, Nature, Pickup, Stance, Trick, Vec } from '../engine/types';
import { NATURES } from '../engine/scenarios';
import { BOSSES, isBoss, isPart, PARTS, WORLDS, type WorldId } from '../engine/worlds';
import { ENTRIES, type Entry, pick, PICK } from '../render/moves/catalog';
import type { Moves } from '../render/moves/types';
import { playEvents } from '../render/playback';
import type { Look } from '../render/theme';
import type { View } from '../render/view';
import { Score, voiced } from './cues';
import { button, copyBar, el, row } from './picking';
import { cue, fetchSounds, hush, type Playing, volume } from './sounds';

/** What was pressed in the showroom. */
export type Star =
  | { what: 'player'; melee: MeleeKind; gun: GunKind }
  | { what: 'enemy'; kind: EnemyKind; nature: Nature; shape: string }
  | { what: 'thing'; thing: string; style: number };
/** One thing it can do. */
interface Act {
  name: string;
  about: string;
  moves: Moves;
  scene: () => Scene;
}
/** Something it does, with every version there is of it. */
interface Turn {
  /** What its pick and note are kept under. */
  id: string;
  name: string;
  about: string;
  acts: Act[];
  /** The one that is in the game. Null if nobody has chosen yet, and undefined if there is nothing to choose. */
  chosen?: string | null;
}
interface Bill { title: string; note?: string; turns: Turn[] }

const STORE = 'dungeon-crawler-moves';
const NONE = 'none of these';
const [NEW, BEFORE] = ['New', 'Before'];
let picks: Record<string, { pick?: string; note?: string }> = {};
try {
  picks = (JSON.parse(localStorage.getItem(STORE) ?? 'null') as typeof picks | null) ?? {};
} catch {
  // Nothing saved, or not allowed.
}
const save = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify(picks));
  } catch {
    // They can still be copied.
  }
};
const pickOf = ({ id, chosen }: Pick<Turn, 'id' | 'chosen'>) => picks[id]?.pick ?? chosen ?? undefined;
const LATER = new Set(['energysword', 'machinegun', 'laserrifle', 'acidgun']);
const chosenOf = (e: Entry) => (e.versions.length > 2 ? null : NEW);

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

/** What some do to whoever is right beside them, besides everything they are known for. No animation of their own yet. */
const UP_CLOSE: Partial<Record<EnemyKind, [name: string, about: string]>> = {
  twin: ['Punches you', 'Harder if both of them reach you, or if only one is left.'],
  queen: ['Stings you', 'You are right beside her.'],
  beetle: ['Butts you with its horn', 'You are right beside it.'],
  miner: ['Hits you up close', 'You are right beside him.'],
  statue: ['Hits you up close', 'You are right beside it.'],
  spitter: ['Slaps you', 'You are right beside it.'],
};
/** Those who show what is coming without a movement made for it. */
const READIES: Partial<Record<EnemyKind, Trick>> = { stoker: 'flames', cinder: 'selfdestruct', burrower: 'burst', beetle: 'roll' };
/** What shows a sound best, where something else has it as well and would come first. */
const BEST: Record<string, string> = { 'twins-throw': 'twin-throw', 'twins-land': 'twin-throw', 'commander-attack': 'commander-order', 'yeti-attack': 'yeti' };

export function castOf(star: Star): Bill[] {
  if (star.what === 'thing') return thing(star.thing);
  const you = star.what === 'player';
  const id = you ? 'me' : FOE;
  const who: { kind: EnemyKind; nature?: Nature } = you ? { kind: 'trooper', nature: 'hunter' } : star;
  /** You, and it, and nothing else. */
  const pair = (far: number, events: GameEvent[], as: Partial<Enemy> = {}): Scene =>
    make({ me: HERE, foes: [{ kind: who.kind, ...(who.nature && { nature: who.nature }), asleep: false, x: far, y: 4, ...as }], ...(you && { melee: star.melee, gun: star.gun }) }, { x: far, y: 4 }, events);

  const names = you ? ['player'] : [star.shape, star.kind];
  const mine = ENTRIES.filter((e) => e.keys.some((k) => names.includes(k.split('/')[0]!)) && (you || !ONLY[e.id] || ONLY[e.id] === star.nature));
  const turn = (e: Entry): Turn => {
    const [, what] = e.keys[0]!.split('/');
    const shared = e.keys.length > 1 || you ? SHARED[what!] : undefined;
    const scene = () => {
      if (shared) return pair(shared[2], shared[1](id));
      const made = SCENES[e.id]!();
      const lead = made.state.enemies[0];
      // The other one of its kind may do the same.
      if (!you && lead?.kind === star.kind && lead.nature !== star.nature) {
        const twin = made.state.enemies.find((o) => o !== lead && o.nature === star.nature);
        if (twin) twin.nature = lead.nature;
        lead.nature = star.nature;
      }
      return made;
    };
    // The newest first, and how it used to be at the end.
    const versions = [...e.versions.filter((v) => v.move), ...e.versions.filter((v) => !v.move)];
    return {
      id: e.id,
      name: shared && !you ? shared[0] : e.name,
      about: e.when,
      chosen: chosenOf(e),
      acts: versions.map((v) => ({ name: !v.move ? BEFORE : v.name === PICK ? NEW : v.name, about: v.move ? v.about : '', moves: pick({ [e.id]: v.name }), scene })),
    };
  };
  const settled = mine.filter((e) => !LATER.has(e.id));

  const plain = (name: string, about: string, scene: () => Scene): Turn => ({ id: `${you ? 'player' : star.kind}: ${name}`, name, about, acts: [{ name: 'Play', about: '', moves: {}, scene }] });
  const stances = (...now: Stance[]) => now.map((s): GameEvent => ({ type: 'stance', id, now: s }));
  const rest: Turn[] = [];
  const walks = you || ENEMY[star.kind].move > 0;
  // Its walk may be among those with a new version.
  if (walks && !settled.some((e) => e.keys.some((k) => k.endsWith('/walk')))) {
    // Crabs go sideways.
    const path = you || star.kind !== 'crab' ? [{ x: 7, y: 4 }, { x: 6, y: 4 }, { x: 6, y: 5 }] : [{ x: 8, y: 3 }, { x: 8, y: 2 }];
    rest.push(plain('Walks', 'On its way somewhere.', () => (you ? pair(8, [{ type: 'move', id, path: [{ x: 5, y: 4 }, { x: 6, y: 4 }, { x: 6, y: 5 }] }]) : pair(8, [{ type: 'move', id, path }], star.kind === 'crab' ? { facing: { x: -1, y: 0 } } : {}))));
  }
  const close = you ? undefined : UP_CLOSE[star.kind];
  if (close) rest.push(plain(...close, () => pair(5, [{ type: 'attack', id, style: 'bite', hit: hit('me', 3, 6) }])));
  const readies = you ? undefined : READIES[star.kind];
  if (readies) rest.push(plain('Gets ready', 'What it does then comes on its next turn.', () => pair(6, [{ type: 'windup', id, tiles: [HERE], trick: readies }, { type: 'aim', id: 'me', dir: { x: 1, y: 0 } }], { burrowed: readies === 'burst' })));
  if (star.what === 'enemy' && star.kind === 'scarabs') for (const what of ['hurt', 'die']) rest.push(plain(SHARED[what]![0], 'You shoot at them.', () => pair(6, SHARED[what]![1](id))));
  if (!you && star.kind === 'twin') rest.push(plain('Dies', 'The other one is gone already.', () => pair(6, SHARED.die![1](id))));
  if (!you) rest.push(...(OWN[star.shape] ?? OWN[star.kind] ?? []).map(([name, about, ...now]) => plain(name, about, () => pair(7, stances(...now), { asleep: now[0] === 'wake', burrowed: now[0] === 'surface', inside: now[0] === 'appear' }))));
  if (!you && star.kind === 'crab') rest.push(plain('Turns round', 'It spends its whole turn on that.', () => pair(6, [{ type: 'stance', id, now: 'turn', facing: { x: 0, y: 1 } }], { facing: { x: -1, y: 0 } })));
  if (!you && isBoss(star.kind)) rest.push(plain('Loses its temper', 'Half its health is gone.', () => pair(7, stances('angry'))));
  if (!you && !isBoss(star.kind) && !isPart(star.kind)) rest.push(plain('Is shoved', 'You push it away.', () => pair(5, [{ type: 'shove', id: 'me', target: id, to: { x: 6, y: 4 }, hits: [], solid: false, stunned: false }])));
  if (you) rest.push(plain('Is thrown', 'A bouncer has got hold of you.', () => {
    const s = SCENES['bouncer']!();
    return s;
  }));
  rest.push(plain('Catches fire', 'And burns for a moment.', () => pair(6, [{ type: 'burning', target: id, on: true }, { type: 'burn', hit: hit(id, 2, 8) }, { type: 'floor', floor: [] }, { type: 'burning', target: id, on: false }])));

  return [
    { title: 'Attacks, being hit and dying', turns: settled.map(turn) },
    { title: 'The rest', note: 'These have only ever had one version. Leave a note if one should be made again.', turns: rest },
    { title: 'Weapons not in the game yet', turns: mine.filter((e) => LATER.has(e.id)).map(turn) },
  ].filter((b) => b.turns.length);
}
/** What only some of them do. */
const OWN: Record<string, [name: string, about: string, ...now: Stance[]][]> = {
  crab: [['Lands on its back', 'You shoved it.', 'flip', 'ready']],
  burrower: [['Digs in', 'Only grenades reach it there.', 'burrow']],
  'pirate 0': [['Draws a blade', 'His one shot is gone.', 'draw'], ['Is stunned', 'You defended against his blade.', 'dizzy']],
  'pirate 1': [['Draws a blade', 'His one shot is gone.', 'draw'], ['Is stunned', 'You defended against his blade.', 'dizzy']],
  'miner 0': [['Picks his pickaxe up', 'He only has the one.', 'dropped', 'fetched']],
  ghost: [['Hides, and comes out', 'In a coffin.', 'hide', 'appear']],
  knight: [['Shield knocked aside', 'You shoved him.', 'aside', 'ready']],
  armour: [['Wakes up', 'You came too close.', 'wake'], ['Dozes off', 'You went away again.', 'sleep']],
  beetle: [['Is stunned', 'It rolled into something.', 'dizzy']],
  thug: [['Gets angry', 'His friends are near.', 'angry'], ['Calms down', 'He is on his own.', 'calm']],
  mummy: [['Falls to pieces', 'Its health is gone, but somebody else is still up.', 'down'], ['Gets up again', 'Two turns later, unless you damage the remains.', 'down', 'stir', 'rise'], ['Crumbles', 'Nobody is left to get up for.', 'down', 'crumble']],
  statue: [['Its eyes light up', 'You hardly moved for two turns.', 'angry', 'calm']],
  commander: [['Reloads', 'The machine is out of shells.', 'reload'], ['Draws his sabre', 'In his second half.', 'draw']],
  headliner: [['Loses his protection', 'His last speaker stack is gone.', 'bare']],
  speaker: [['Falls apart', 'He is gone, and so is the music.', 'crumble']],
  vine: [['Withers', 'She is gone.', 'crumble']],
  warden: [['Shield knocked aside', 'It is worn out.', 'aside', 'ready']],
};

/** Weapons are shown in your hands. Barrels and crates do what they do in a fight, by the real rules. */
function thing(name: string): Bill[] {
  const own = ENTRIES.filter((e) => e.id === name || ((name === 'handgun' || name === 'shotgun') && e.id === 'ready'));
  if (own.length) return [{ title: 'What you do with it', turns: own.map((e) => {
    const scene = () => {
      const s = SCENES[e.id]!();
      if (e.id === 'ready' && name === 'shotgun') s.state.players[0]!.gun = 'shotgun';
      return s;
    };
    return { id: e.id, name: e.name, about: e.when, chosen: chosenOf(e), acts: [...e.versions].reverse().map((v) => ({ name: !v.move ? BEFORE : v.name === PICK ? NEW : v.name, about: v.move ? v.about : '', moves: pick({ [e.id]: v.name }), scene })) };
  }) }];
  const real = (title: string, about: string, action: Action, { barrels = [], crates = [], pickups = [], hp }: { barrels?: Barrel[]; crates?: Crate[]; pickups?: Pickup[]; hp?: number }): Bill[] => [{ title: 'What it does', turns: [{ id: `thing: ${name}`, name: title, about, acts: [{ name: 'Play', about: '', moves: {}, scene: () => {
      const s = make({ me: { x: 2, y: 4 }, foes: [{ kind: 'crawler', x: 9, y: 0 }], crates }, { x: 6, y: 4 }, [], { fresh: true, from: { x: 3, y: 4 } });
      Object.assign(s.state, { barrels, pickups, alertedAt: 1 });
      if (hp) s.state.players[0]!.hp = hp;
      const r = applyAction(s.state, 'me', action);
      return { ...s, events: r.ok ? r.events : [] };
    } }] }] }];
  const shoot: Action = { type: 'attack', weapon: 'gun', target: 'keg' };
  const keg = (leaves: Barrel['leaves']): Barrel => ({ id: 'keg', x: 5, y: 4, leaves });
  if (name === 'fire' || name === 'ice' || name === 'water') return real('Goes off', 'You shoot it.', shoot, { barrels: [keg(name)] });
  if (name === 'crate' || name === 'tall') return real('Is blown up', 'A fire barrel goes off beside it.', shoot, { barrels: [keg('fire')], crates: [{ x: 6, y: 4, ...(name === 'tall' && { tall: true }) }] });
  if (name === 'medCell') return real('Is picked up', 'You walk over it while hurt.', { type: 'move', x: 5, y: 4 }, { pickups: [{ x: 5, y: 4 }], hp: 8 });
  return [];
}

/** Everyone and everything that can be made to do something, by where they are found. */
interface Player { name: string; star: Star; world: WorldId | null }
const named = (kind: EnemyKind, i: number): string => `${kind === 'armour' ? 'Suit of armour' : kind === 'scarabs' ? 'Scarab swarm' : kind === 'twin' ? 'Twin' : BOSSES.find((b) => b.kind === kind)?.name ?? kind[0]!.toUpperCase() + kind.slice(1)}${i ? ` ${i + 1}` : ''}`;
const foesOf = (kind: EnemyKind, world: WorldId | null): Player[] => NATURES[kind].map((nature, i) => ({ name: named(kind, i), star: { what: 'enemy', kind, nature, shape: `${kind} ${i}` }, world }));
const THINGS: [thing: string, name: string][] = [['fire', 'Fuel barrel'], ['ice', 'Coolant barrel'], ['water', 'Water barrel'], ['crate', 'Crate'], ['tall', 'Tall crate'], ['medCell', 'Med cell']];
function everyone(you: Star): [title: string, who: Player[]][] {
  return [
    ['You', [{ name: 'You', star: you, world: null }]],
    ...(Object.keys(WORLDS) as WorldId[]).map((w): [string, Player[]] => [WORLDS[w].name, WORLDS[w].kinds.flatMap((k) => foesOf(k, w))]),
    ['Bosses', BOSSES.flatMap(({ kind, home }) => [...foesOf(kind, home), ...(PARTS[kind] ? foesOf(PARTS[kind].kind, home) : []), ...(kind === 'root' ? foesOf('vine', home) : [])])],
    ['Things', THINGS.map(([thing, name]) => ({ name, star: { what: 'thing', thing, style: 0 }, world: null }))],
  ];
}

export class Theatre {
  private turn = 0;
  private scene: Scene | null = null;
  private bills: Bill[] = [];
  private look: Look | null = null;
  private now: Act | null = null;
  /** The button of what is playing. */
  private lit: HTMLElement | null = null;
  private repeats = true;
  /** Off unless asked for, so that it can be watched in peace. */
  private loud = false;
  private slow = false;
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

  /** Everyone there is, to choose from. `lookOf` is where they are shown. */
  list(panel: HTMLElement, you: Star, lookOf: (world: WorldId | null) => Look, picked: (name: string) => void): void {
    this.stop();
    const all = el('div', '', 'picker-list');
    const back = () => this.list(panel, you, lookOf, picked);
    let left = 0;
    for (const [title, who] of everyone(you)) {
      const part = el('section');
      const chips = el('div', '', 'chips');
      chips.append(...who.map(({ name, star, world }, i) => {
        const open = castOf(star).flatMap((b) => b.turns).filter((t) => t.chosen !== undefined && !pickOf(t)).length;
        left += open;
        return button(`who-${title.split(' ')[0]}-${i}`, open ? `${name} (${open} to pick)` : name, () => {
          this.open(panel, name, star, lookOf(world), back);
          picked(name);
        });
      }));
      part.append(el('h3', title), chips);
      all.append(part);
    }
    const foot = el('div', '', 'picker-foot');
    foot.append(...copyBar('moves-copy', asText, panel), el('span', left ? `${left} still to pick` : 'All picked', 'picker-left'));
    all.prepend(el('p', 'Choose who to watch, or press anyone in the room.'));
    panel.replaceChildren(all, foot);
  }

  /** Lists what it can do. False if that is nothing. */
  open(panel: HTMLElement, name: string, star: Star, look: Look, back: () => void): boolean {
    this.stop();
    this.bills = castOf(star);
    this.look = star.what === 'thing' ? { ...look, cover: star.style } : look;
    if (!this.bills.length) return false;
    const list = el('div', '', 'picker-list');
    const quiet = [
      ...(this.view.reducedMotion ? ['Your device asks for less motion, so only the old ones play.'] : []),
      ...(star.what === 'enemy' && !voiced(star.kind) ? ['It has no sounds of its own yet.'] : []),
    ];
    list.append(...quiet.map((t) => el('p', t)));
    this.bills.forEach(({ title, note, turns }, b) => {
      const part = el('section');
      part.append(el('h3', title), ...(note ? [el('p', note)] : []));
      turns.forEach((t, i) => {
        const mine = () => (picks[t.id] ??= {});
        part.append(row({
          id: `act-${b}-${i}`, name: t.name, about: t.about,
          versions: t.acts.map((a) => ({ name: a.name, about: a.about })),
          ...(t.chosen !== undefined && { none: NONE }),
          picked: () => pickOf(t),
          play: (button, v) => void this.play(t.acts[v]!, button),
          pick: (v) => {
            mine().pick = v;
            save();
          },
          note: { text: picks[t.id]?.note ?? '', write: (text) => {
            mine().note = text;
            save();
          } },
        }).box);
      });
      list.append(part);
    });
    const top = el('div', '', 'picker-top');
    top.append(button('act-back', 'Everyone', back), el('b', name));
    const foot = el('div', '', 'picker-foot');
    const toggle = (id: string, text: string, now: () => boolean, flip: () => void) => {
      const b = button(id, text, () => {
        flip();
        b.setAttribute('aria-pressed', String(now()));
      });
      b.setAttribute('aria-pressed', String(now()));
      return b;
    };
    const loudness = volume();
    loudness.hidden = !this.loud;
    foot.append(
      toggle('act-repeat', 'Repeat', () => this.repeats, () => {
        this.repeats = !this.repeats;
        // Once more, if it had already come to its end.
        if (this.repeats && this.now && !this.lit) this.lastButton?.click();
      }),
      toggle('act-slow', 'Slow', () => this.slow, () => {
        this.slow = !this.slow;
        this.pace();
      }),
      toggle('act-sound', 'Sound', () => this.loud, () => {
        this.loud = !this.loud;
        loudness.hidden = !this.loud;
        if (!this.loud) hush();
      }),
      ...copyBar('moves-copy', asText, panel), loudness,
    );
    panel.replaceChildren(top, list, foot);
    return true;
  }

  /** Which sounds can be heard in an animation, and where. Worked out once, as it takes a moment. */
  private heard: Map<string, { who: Player; at: [bill: number, turn: number] }> | null = null;
  index(you: Star): NonNullable<Theatre['heard']> {
    if (this.heard) return this.heard;
    this.heard = new Map();
    const best = new Set<string>();
    const all = everyone(you).flatMap(([, who]) => who);
    const add = (who: Player, own: boolean) => castOf(who.star).forEach((b, i) => b.turns.forEach((t, j) => {
      const { world } = who;
      const scene = t.acts[0]!.scene();
      if (world) scene.look = { ...scene.look, world };
      for (const id of new Score(scene).all()) {
        // Everyone's own sounds are shown on them, and not on whoever happens to be hit in between.
        if (own && !(who.star.what === 'enemy' && id.startsWith(who.star.kind))) continue;
        if (this.heard!.has(id) && (BEST[id] !== t.id || best.has(id))) continue;
        if (BEST[id] === t.id) best.add(id);
        this.heard!.set(id, { who, at: [i, j] });
      }
    }));
    for (const own of [true, false]) for (const who of all) add(who, own);
    return this.heard;
  }
  shows(id: string, you: Star): boolean {
    return this.index(you).has(id);
  }
  /** Plays what a sound belongs to, once, and with its sounds. */
  see(id: string, panel: HTMLElement, you: Star, lookOf: (world: WorldId | null) => Look, back: () => void): string {
    const { who, at: [b, t] } = this.index(you).get(id)!;
    this.open(panel, who.name, who.star, lookOf(who.world), back);
    panel.querySelector('#act-back')!.textContent = 'Back to the sounds';
    const button = panel.querySelector<HTMLElement>(`#play-act-${b}-${t}-0`)!;
    button.closest('.choice')!.scrollIntoView({ block: 'center' });
    void this.play(this.bills[b]!.turns[t]!.acts[0]!, button, true);
    return who.name;
  }

  private lastButton: HTMLElement | null = null;
  private pace(): void {
    this.view.rate = this.slow ? 0.25 : 1;
    this.view.invalidate();
  }

  /** Plays it until something else is pressed, or only once. */
  private async play(act: Act, button: HTMLElement, heardOnce = false): Promise<void> {
    const { view } = this;
    const turn = ++this.turn;
    view.halt();
    hush();
    view.filming = true;
    this.pace();
    this.begins();
    this.lit?.classList.remove('on');
    this.lit = this.lastButton = button;
    button.classList.add('on');
    this.now = act;
    this.scene = act.scene();
    this.scene.look = this.look!;
    view.moves = act.moves;
    const old = act.name === BEFORE;
    this.set();
    this.aim();
    for (let first = true; turn === this.turn; first = false) {
      if (!first) this.reset();
      const { state, events } = this.scene!;
      const hp = new Map([...state.players, ...state.enemies].map((u) => [u.id, u.maxHp]));
      const score = new Score(this.scene!);
      // Slowed down the sounds would come far too early.
      const aloud = () => (heardOnce || this.loud) && !this.slow && turn === this.turn;
      if (aloud()) await fetchSounds(score.all());
      if (turn !== this.turn) return;
      let steps: Promise<Playing | undefined> | undefined;
      const still = () => void steps?.then((s) => s?.stop());
      const play = (ids: string[]) => (aloud() ? ids.map(cue) : []);
      view.fired = () => void play(score.shot());
      view.noise = (what) => void play(score.noise(what));
      const start = (e: GameEvent) => {
        still();
        const ids = score.begins(e);
        // These come just before it lands, and the new ones take longer to get there.
        if (!old && !view.reducedMotion && (e.type === 'sweep' || e.type === 'shove' || (e.type === 'attack' && ids.length))) {
          setTimeout(() => play(ids), (e.type !== 'shove' && state.players[0]!.melee === 'dagger' ? 40 : 190) / view.speed);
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
      if (turn !== this.turn) return;
      if (heardOnce || !this.repeats) {
        this.lit?.classList.remove('on');
        this.lit = null;
        return;
      }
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
    view.fired = view.noise = null;
    view.rate = 1;
    this.turn++;
    this.scene = null;
    this.now = this.lit = this.lastButton = null;
    view.filming = false;
    view.moves = this.usual;
  }
}

/** What was picked, to send on: every animation there is a choice in, also what was settled before, and every note. */
function asText(): string {
  const lines = ENTRIES.flatMap((e) => {
    const [now, note] = [pickOf({ id: e.id, chosen: chosenOf(e) }), picks[e.id]?.note?.trim()];
    return now || note ? [`- ${e.name}: ${now ?? 'not picked'}${note ? ` (note: ${note})` : ''}`] : [];
  });
  const ids = new Set(ENTRIES.map((e) => e.id));
  const others = Object.entries(picks).flatMap(([id, { note }]) => (!ids.has(id) && note?.trim() ? [`- ${id} (note: ${note.trim()})`] : []));
  const left = ENTRIES.filter((e) => !pickOf({ id: e.id, chosen: chosenOf(e) })).length;
  return ['My animation picks from the testing area', '', ...lines, ...others, '', `Still to pick: ${left}`].join('\n');
}
