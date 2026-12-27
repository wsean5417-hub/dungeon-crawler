/** Where XP is spent, between worlds and between runs. */
import { buy, buyItem, cannotBuy, carry, type Item, itemPrice, type Profile, upgradePrice, xpOf } from '../engine/profile';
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

  open(profile: Profile): void {
    this.profile = profile;
    this.past = [];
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
    const title = el('h1', '', 'Shop');
    const purse = el('b', 'xp', `${xpOf(p)} XP`);
    purse.setAttribute('role', 'status');
    const undo = this.button('shop-undo', 'Undo', () => this.show(this.past.pop()!, 'shop-undo'));
    undo.disabled = !this.past.length;
    const done = this.button('shop-done', 'Done', this.leave);
    done.classList.add('primary');
    head.append(title, purse, undo, done);

    const goods = el('div', 'goods');
    goods.append(
      ...WEAPONS.map(({ title, items }) => this.group(title, items.map((i) => this.item(i)))),
      el('p', 'note', `Each upgrade makes the next one 5 XP dearer. The next costs ${upgradePrice(p.upgrades)} XP.`),
      ...GROUPS.map(({ title, ids }) => this.group(title, ids.filter((id) => suits(id, kitOf(p)) || (p.upgrades[id] && !UPGRADES[id].needs)).map((id) => this.upgrade(id)))),
    );
    this.box.replaceChildren(head, goods);
    goods.scrollTop = top;
  }

  private button(id: string, text: string, press: () => void): HTMLButtonElement {
    const b = el('button', '', text);
    b.type = 'button';
    b.id = id;
    b.onclick = press;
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
      ? this.button(id, held ? 'Carrying' : 'Take', () => this.set(carry(this.profile, item), id))
      : this.button(id, `${itemPrice(item as Item)} XP`, () => this.set(buyItem(this.profile, item as Item), id));
    if (mine) b.setAttribute('aria-pressed', String(held));
    // Only grenades can be left behind.
    b.disabled = mine ? held && item !== 'grenades' : xpOf(p) < itemPrice(item as Item);
    b.setAttribute('aria-label', `${NAMES[item]}: ${b.textContent}`);
    // Without the name, which is right above it.
    return this.row(NAMES[item], ABOUT[item === 'grenades' ? 'grenade' : item].replace(/^[^:]+: (.)/, (_, c: string) => c.toUpperCase()), b);
  }

  private upgrade(id: UpgradeId): HTMLElement {
    const { profile: p } = this;
    const { name, about, max } = UPGRADES[id];
    const has = p.upgrades[id] ?? 0;
    const why = cannotBuy(p, id);
    const b = this.button(`buy-${id}`, why && why !== 'Not enough XP' ? why : `${upgradePrice(p.upgrades)} XP`, () => this.set(buy(this.profile, id), `buy-${id}`));
    b.disabled = why !== null;
    b.setAttribute('aria-label', `${name}: ${why === 'Not enough XP' ? `${upgradePrice(p.upgrades)} XP, not enough` : (why ?? `buy for ${upgradePrice(p.upgrades)} XP`)}`);
    return this.row(name, about, b, [has, max]);
  }
}
