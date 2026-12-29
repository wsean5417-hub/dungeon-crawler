/** Where XP is spent, between worlds and between runs. */
import { buy, buyItem, cannotBuy, carry, type Item, itemPrice, type Profile, upgradePrice, xpOf } from '../engine/profile';
import type { GunKind, MeleeKind } from '../engine/types';
import { suits, UPGRADES, type UpgradeId } from '../engine/upgrades';
import { kitOf } from '../engine/profile';
import { ABOUT, GUN_NAMES, MELEE_NAMES } from './testing';

const WEAPONS: { title: string; items: (Item | 'sword' | 'handgun')[] }[] = [
  { title: 'Melee', items: ['sword', 'dagger', 'axe'] },
  { title: 'Guns', items: ['handgun', 'shotgun'] },
  { title: 'Explosives', items: ['grenades'] },
];
const NAMES: Record<Item | 'sword' | 'handgun', string> = { ...MELEE_NAMES, ...GUN_NAMES, grenades: 'Grenades' };
/** Every upgrade is in one of these. */
export const GROUPS: { title: string; ids: UpgradeId[] }[] = [
  { title: 'Deal more damage', ids: ['sword', 'dagger', 'axe', 'handgun', 'shotgun', 'grenade', 'double', 'lunge', 'pierce', 'flash', 'napalm', 'shove'] },
  { title: 'Take less damage and heal more', ids: ['health', 'armour', 'parry', 'secondwind', 'cells', 'salvage', 'rest', 'dodge', 'hazard'] },
  { title: 'Get around', ids: ['move', 'range', 'clip', 'reload', 'pouch', 'vault', 'quiet', 'hint'] },
];

/** What can lie on the bench: a weapon, or the suit. */
export type Subject = MeleeKind | GunKind | 'grenades' | 'suit';
const [SWORDS, MELEES, GUNS] = [['lunge'], ['parry'], ['range', 'clip', 'reload', 'pierce', 'double']] as UpgradeId[][] as [UpgradeId[], UpgradeId[], UpgradeId[]];
/** What can be fitted to each. The first list is for that one alone, and the others say who shares them. */
export const FITTINGS: Record<Subject, { title: string; ids: UpgradeId[] }[]> = {
  sword: [{ title: 'Only for the sword', ids: ['sword'] }, { title: 'For the sword and the dagger', ids: SWORDS }, { title: 'For every melee weapon', ids: MELEES }],
  dagger: [{ title: 'Only for the dagger', ids: ['dagger'] }, { title: 'For the sword and the dagger', ids: SWORDS }, { title: 'For every melee weapon', ids: MELEES }],
  axe: [{ title: 'Only for the axe', ids: ['axe'] }, { title: 'For every melee weapon', ids: MELEES }],
  handgun: [{ title: 'Only for the handgun', ids: ['handgun'] }, { title: 'For every gun', ids: GUNS }],
  shotgun: [{ title: 'Only for the shotgun', ids: ['shotgun'] }, { title: 'For every gun', ids: GUNS }],
  grenades: [{ title: 'For grenades', ids: ['grenade', 'pouch', 'flash', 'napalm'] }],
  suit: [{ title: 'Stay alive', ids: ['health', 'armour', 'secondwind', 'cells', 'salvage', 'rest', 'dodge', 'hazard'] }, { title: 'Get around', ids: ['move', 'vault', 'quiet', 'shove', 'hint'] }],
};

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') => {
  const e = document.createElement(tag);
  e.className = className;
  e.textContent = text;
  return e;
};

export class Shop {
  /** What there was before each purchase, so that a slip costs nothing until the shop is left. */
  private past: Profile[] = [];
  constructor(
    private readonly box: HTMLElement,
    private profile: Profile,
    private readonly changed: (p: Profile) => void,
    private readonly leave: () => void,
  ) {}

  /** Only one half of it, or everything if this is null. */
  private part: 'weapons' | 'upgrades' | null = null;
  /** Why nothing can be changed now, or nothing if it can. */
  private shut = '';
  /** Goes to the other half. */
  turn: ((part: 'weapons' | 'upgrades') => void) | null = null;
  /** Puts something on the bench. */
  look: ((what: Subject) => void) | null = null;
  /** What lies on the bench. */
  subject: Subject = 'handgun';

  open(profile: Profile, part: 'weapons' | 'upgrades' | null = null, shut = ''): void {
    // Going from one half to the other does not end the visit, so there is still a way back.
    if (!part || !this.part || part === this.part) this.past = [];
    this.profile = profile;
    this.part = part;
    this.shut = shut;
    this.draw();
    this.box.querySelector('.goods')!.scrollTop = 0;
    this.box.querySelector<HTMLElement>('#shop-done')!.focus({ preventScroll: true });
  }

  private set(next: Profile, focus: string): void {
    if (next === this.profile) return;
    this.past.push(this.profile);
    this.show(next, focus);
  }
  private show(next: Profile, focus: string): void {
    this.profile = next;
    this.changed(next);
    this.draw();
    // Everything was drawn again, so the focus has to be put back.
    (this.box.querySelector<HTMLElement>(`#${focus}:enabled`) ?? this.box.querySelector<HTMLElement>('#shop-done')!).focus({ preventScroll: true });
  }

  private draw(): void {
    const { profile: p } = this;
    const top = this.box.querySelector('.goods')?.scrollTop ?? 0;
    const head = el('header');
    const title = el('h1', '', this.part ? 'Armoury' : 'Shop');
    const purse = el('b', 'xp', `${xpOf(p)} XP`);
    purse.setAttribute('role', 'status');
    const undo = this.button('shop-undo', 'Undo', () => this.show(this.past.pop()!, 'shop-undo'));
    undo.disabled = !this.past.length;
    const done = this.button('shop-done', 'Done', this.leave);
    done.classList.add('primary');
    head.append(title, purse, undo, done);

    const goods = el('div', 'goods');
    if (this.shut) goods.append(el('p', 'note', this.shut));
    if (this.part !== 'upgrades') goods.append(...WEAPONS.map(({ title, items }) => this.group(title, items.map((i) => this.item(i)))));
    if (this.part === 'upgrades') goods.append(...this.bench());
    if (!this.part) goods.append(
      el('p', 'note', `Each upgrade makes the next one 5 XP dearer. The next costs ${upgradePrice(p.upgrades)} XP.`),
      ...GROUPS.map(({ title, ids }) => this.group(title, ids.filter((id) => suits(id, kitOf(p)) || (p.upgrades[id] && !UPGRADES[id].needs)).map((id) => this.upgrade(id)))),
    );
    const tabs = el('div', 'tabs');
    if (this.part) for (const [part, name] of [['weapons', 'Weapons'], ['upgrades', 'Upgrades']] as const) {
      const b = this.button(`shop-${part}`, name, () => this.turn?.(part));
      b.setAttribute('aria-pressed', String(part === this.part));
      tabs.append(b);
    }
    this.box.replaceChildren(head, ...(this.part ? [tabs] : []), ...(this.part === 'upgrades' ? [this.rack()] : []), goods);
    goods.scrollTop = top;
    this.box.querySelector('.rack [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  /** Everything that can be laid on the bench. */
  private subjects(): Subject[] {
    const has = (i: Item) => this.profile.owned.includes(i);
    return ['sword', ...(['dagger', 'axe'] as const).filter(has), 'handgun', ...(['shotgun'] as const).filter(has), ...(has('grenades') || this.profile.upgrades.pouch ? (['grenades'] as const) : []), 'suit'];
  }
  private rack(): HTMLElement {
    const all = this.subjects();
    if (!all.includes(this.subject)) this.subject = 'handgun';
    const rack = el('div', 'rack');
    rack.append(...all.map((what) => {
      const b = this.button(`bench-${what}`, what === 'suit' ? 'Suit' : what === 'axe' ? 'Axe' : NAMES[what], () => {
        if (what === this.subject) return;
        this.subject = what;
        this.draw();
        this.box.querySelector('.goods')!.scrollTop = 0;
        this.box.querySelector<HTMLElement>(`#bench-${what}`)!.focus({ preventScroll: true });
        this.look?.(what);
      });
      b.setAttribute('aria-pressed', String(what === this.subject));
      return b;
    }));
    return rack;
  }
  /** What lies there, and what can be fitted to it. */
  private bench(): HTMLElement[] {
    const { profile: p, subject } = this;
    const lists = FITTINGS[subject].map(({ title, ids }) => ({ title, ids: [...ids, ...(subject === 'suit' && title === 'Get around' && !this.subjects().includes('grenades') ? (['pouch'] as const) : [])] }));
    return [
      ...(subject === 'suit' ? [] : [this.item(subject)]),
      ...lists.map(({ title, ids }) => this.group(title, ids.map((id) => this.upgrade(id)))),
      el('p', 'note', `The next upgrade costs ${upgradePrice(p.upgrades)} XP. Each one you buy makes the next 5 XP dearer.`),
    ];
  }

  private button(id: string, text: string, press: () => void): HTMLButtonElement {
    const b = el('button', '', text);
    b.type = 'button';
    b.id = id;
    b.onclick = press;
    return b;
  }

  /** What it costs, or that it is still too dear. */
  private price(id: string, xp: number, press: () => void): HTMLButtonElement {
    const b = this.button(id, xpOf(this.profile) < xp ? 'Needs ' : 'Buy ', press);
    b.append(el('small', '', `${xp} XP`));
    return b;
  }

  private group(title: string, rows: HTMLElement[]): HTMLElement {
    const box = el('section');
    box.append(el('h2', '', title), ...rows);
    return box;
  }

  private row(name: string, about: string, side: HTMLElement, levels?: [number, number]): HTMLElement {
    const row = el('div', 'good');
    const text = el('div');
    const line = el('b', '', name);
    if (levels) {
      const dots = el('span', 'pips');
      dots.append(...Array.from({ length: levels[1] }, (_, i) => el('i', i < levels[0] ? 'on' : '')));
      dots.setAttribute('role', 'img');
      dots.setAttribute('aria-label', `level ${levels[0]} of ${levels[1]}`);
      line.append(' ', dots);
    }
    text.append(line, el('p', '', about));
    row.append(text, side);
    return row;
  }

  private item(item: Item | 'sword' | 'handgun'): HTMLElement {
    const { profile: p } = this;
    const mine = item === 'sword' || item === 'handgun' || p.owned.includes(item);
    const held = item === 'grenades' ? p.grenades : p.melee === item || p.gun === item;
    const id = `buy-${item}`;
    const b = mine
      ? this.button(id, held ? 'Equipped' : this.shut ? 'Locked' : 'Equip', () => this.set(carry(this.profile, item), id))
      : this.price(id, itemPrice(item as Item), () => this.set(buyItem(this.profile, item as Item), id));
    if (mine) b.setAttribute('aria-pressed', String(held));
    // Only grenades can be left behind.
    b.disabled = !!this.shut || (mine ? held && item !== 'grenades' : xpOf(p) < itemPrice(item as Item));
    b.setAttribute('aria-label', `${NAMES[item]}: ${b.textContent}`);
    // Without the name, which is right above it.
    return this.row(NAMES[item], ABOUT[item === 'grenades' ? 'grenade' : item].replace(/^[^:]+: (.)/, (_, c: string) => c.toUpperCase()), b);
  }

  private upgrade(id: UpgradeId): HTMLElement {
    const { profile: p } = this;
    const { name, about, max } = UPGRADES[id];
    const has = p.upgrades[id] ?? 0;
    const why = cannotBuy(p, id);
    // Some are called the same as the weapon right above them.
    const key = id in NAMES ? `fit-${id}` : `buy-${id}`;
    const press = () => this.set(buy(this.profile, id), key);
    const b = why && why !== 'Not enough XP' ? this.button(key, why, press) : this.price(key, upgradePrice(p.upgrades), press);
    b.disabled = !!this.shut || why !== null;
    b.setAttribute('aria-label', `${name}: ${why === 'Not enough XP' ? `${upgradePrice(p.upgrades)} XP, not enough` : (why ?? `buy for ${upgradePrice(p.upgrades)} XP`)}`);
    return this.row(name, about, b, [has, max]);
  }
}
