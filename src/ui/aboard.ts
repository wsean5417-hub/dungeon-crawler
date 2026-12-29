/** The menu aboard the ship, on the inside of your visor. Whatever is picked, you walk there first: `ship/ship.ts` shows that. */
import { type Profile, xpOf } from '../engine/profile';
import { UPGRADES, type UpgradeId } from '../engine/upgrades';
import type { WorldId } from '../engine/worlds';
import type { Piece } from '../ship/arms';
import type { Mark } from '../ship/marks';
import type { Ship, Work } from '../ship/ship';
import { gossip } from './gossip';
import { beatPath } from './pulse';
import type { Shop, Subject } from './shop';
import { GUN_NAMES, MELEE_NAMES } from './testing';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
type Page = 'home' | 'armoury' | 'bench' | 'friends' | 'settings' | 'stats' | 'door';

/** What stands on the visor: all of it is worked out by the game. */
export interface Greeting {
  kicker: string;
  /** Empty for whatever is being said on the ship. */
  says: string;
  /** Straight from a room, in through the airlock. */
  returning: boolean;
  /** What the first choice is called. */
  run: string;
  /** Whether there is a run to end. */
  going: boolean;
  /** From 0 to 1: how much health is left in it. */
  health: number;
  world: WorldId;
  reads: [label: string, value: string][];
  /** Why nothing can be bought just now. */
  shut: string;
  profile: Profile;
}

const piecesOf = (p: Profile): Set<Piece> => new Set<Piece>(['sword', 'handgun', ...p.owned.map((i): Piece => (i === 'grenades' ? 'grenade' : i))]);
const kitFor = ({ melee, gun, grenades }: Profile) => ({ melee, gun, grenades });
/** What lies on the bench for it. The suit is in parts, depending on what was fitted. */
function workOf(what: Subject, id?: UpgradeId): Work {
  if (what !== 'suit') return what === 'grenades' ? 'grenade' : what;
  if (!id) return 'plate';
  if (['health', 'secondwind', 'cells', 'rest'].includes(id)) return 'injector';
  if (['armour', 'dodge', 'hazard', 'salvage'].includes(id)) return 'plate';
  if (['move', 'vault', 'quiet', 'shove'].includes(id)) return 'boot';
  return id === 'pouch' ? 'grenade' : 'book';
}

export class Home {
  private page: Page = 'home';
  private going = false;
  private greeting: Greeting | null = null;
  private seen: Profile | null = null;
  private talk?: ReturnType<typeof setTimeout>;
  open = false;
  /** Whether the mouse is on the ship itself, or the last tap was, and which of the two it is. */
  private pointed = false;
  private touch = false;

  constructor(
    private readonly ship: Ship,
    private readonly shop: Shop,
    private readonly calls: { run: () => void; ready: () => Promise<void>; stats: () => void },
  ) {
    const on = (id: string, press: () => void) => ($<HTMLButtonElement>(id).onclick = press);
    on('ab-run', () => void this.run());
    on('ab-armoury', () => void this.visit('armoury'));
    on('ab-friends', () => void this.visit('friends'));
    on('ab-settings', () => void this.visit('settings'));
    on('ab-stats', () => void this.visit('stats'));
    on('ab-back', () => this.back());
    $('ab-more').append($('howto'), $('progress'), $('for-testing'));
    shop.look = (what) => ship.work(workOf(what));
    shop.turn = (part) => void this.visit(part === 'weapons' ? 'armoury' : 'bench');
    // The places themselves can be pressed too. Only where nothing of the menu is.
    const at = $('aboard');
    const spot = (e: MouseEvent) => {
      if (e.target !== at) return null;
      const { left, top } = at.getBoundingClientRect();
      return ship.under(e.clientX - left, e.clientY - top);
    };
    const look = (e: PointerEvent, on = true) => {
      this.pointed = on && e.target === at;
      this.touch = e.pointerType === 'touch';
      this.line(on ? spot(e) : null);
    };
    at.addEventListener('pointermove', (e) => look(e));
    at.addEventListener('pointerdown', (e) => look(e));
    at.addEventListener('pointerup', (e) => e.pointerType === 'touch' && look(e, false));
    at.addEventListener('pointercancel', (e) => look(e, false));
    at.addEventListener('pointerleave', (e) => look(e, false));
    // Twice is at once, as with the choices. The view is on its way by then, so it does not matter what lies under the second press.
    at.addEventListener('click', (e) => {
      if (e.target !== at) return;
      const place = this.going && this.page !== 'home' ? this.page : spot(e);
      this.pointed = true;
      if (place) void (place === 'door' ? this.run() : this.visit(place));
    });
    // Left and right go along the choices, as in any film menu.
    $('ab-choices').addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const all = [...$('ab-choices').querySelectorAll<HTMLElement>('button:not([hidden])')];
      all[(all.indexOf(document.activeElement as HTMLElement) + step + all.length) % all.length]?.focus();
    });
    addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !this.open || this.page === 'home' || this.page === 'door') return;
      e.preventDefault();
      this.back();
    });
  }

  show(greeting: Greeting): void {
    const first = !this.open;
    this.greeting = greeting;
    this.open = true;
    const { profile: p } = greeting;
    $('ab-kicker').textContent = greeting.kicker;
    $('ab-kicker').hidden = !greeting.kicker;
    this.say(greeting.says || (greeting.going ? '' : gossip()));
    $('ab-run').textContent = greeting.run;
    $('ab-end').hidden = !greeting.going;
    $('ab-stats').hidden = !p.tally;
    $('ab-xp').textContent = p.earned ? `${xpOf(p)} XP` : '';
    $('ab-reads').replaceChildren(...greeting.reads.map(([label, value]) => {
      const row = document.createElement('div');
      const [dt, dd] = [document.createElement('dt'), document.createElement('dd')];
      dt.textContent = label;
      dd.textContent = value;
      row.append(dt, dd);
      return row;
    }));
    $('ab-pulse').querySelector('path')!.setAttribute('d', beatPath(greeting.health));
    $('ab-pulse').style.setProperty('--sweep', `${(3.4 + (1 - greeting.health) * 3).toFixed(2)}s`);
    $('ab-pulse').style.setProperty('--faint', String(0.45 + greeting.health * 0.55));
    $('aboard').hidden = false;
    $('panel').hidden = true;
    $('overlay').classList.add('aboard');
    $('aboard').classList.toggle('arriving', !!greeting.returning);
    this.ship.marks.without = new Set(p.tally ? [] : ['stats']);
    if (greeting.returning) {
      void this.ship.enter().then(() => {
        $('aboard').classList.remove('arriving');
        this.markUp();
      });
    }
    else if (first) this.ship.back();
    // The light that runs along it starts again after exactly one length.
    $('ab-pulse').style.setProperty('--long', `${$('ab-pulse').clientWidth || $('ab-title').clientWidth}px`);
    this.turn('home');
    this.seen = p;
    this.ship.equip(kitFor(p), piecesOf(p));
  }
  /** Puts a line under the pulse. With no run to talk about, another comes along every now and then. */
  private say(line: string): void {
    clearTimeout(this.talk);
    $('ab-says').textContent = line;
    $('ab-says').classList.remove('gone');
    if (this.greeting?.going) return;
    this.talk = setTimeout(() => {
      // Not while something else is open or nobody is looking: it would be wasted.
      if (this.page !== 'home' || document.hidden) return this.say(line);
      $('ab-says').classList.add('gone');
      this.talk = setTimeout(() => this.say(gossip()), 450);
    }, 11000);
  }
  /** The lines round the places show while there is nothing else to look at. */
  private markUp(): void {
    const { marks } = this.ship;
    marks.on = this.open && this.page === 'home' && !$('aboard').classList.contains('arriving');
    if (!marks.on) this.line(null);
  }
  /** Draws the line round one place. On the way it is round where you are going, as another press on the ship takes you there at once. */
  private line(over: Mark | null): void {
    const { marks } = this.ship;
    if (this.going && this.page !== 'home') over = this.pointed ? this.page : null;
    marks.over = over;
    $('aboard').style.cursor = over && !this.touch ? 'pointer' : '';
  }
  hide(): void {
    this.open = false;
    this.ship.marks.on = false;
    this.ship.marks.over = null;
    clearTimeout(this.talk);
    this.going = false;
    this.page = 'home';
    $('aboard').hidden = true;
    $('aboard').classList.remove('dark', 'arriving');
    $('overlay').classList.remove('aboard');
  }

  /** Shows one screen instead of the others. */
  private turn(page: Page): void {
    this.page = page;
    const { greeting: g } = this;
    const at = $('aboard');
    at.dataset.page = page;
    const side = page === 'friends' || page === 'settings';
    $('ab-side').hidden = !side;
    $('ab-friends-page').hidden = page !== 'friends';
    $('ab-more').hidden = page !== 'settings';
    if (side) {
      $('ab-side-title').textContent = page === 'friends' ? 'Friends' : 'Settings';
      $(page === 'friends' ? 'ab-friends-page' : 'ab-more').scrollTop = 0;
    }
    $('shop').hidden = !(page === 'armoury' || page === 'bench');
    if (page !== 'stats') $('stats').hidden = true;
    for (const [id, on] of [['ab-armoury', page === 'armoury' || page === 'bench'], ['ab-friends', page === 'friends'], ['ab-settings', page === 'settings'], ['ab-stats', page === 'stats'], ['ab-run', page === 'door']] as const)
      $(id).setAttribute('aria-current', String(on));
    if (g && (page === 'armoury' || page === 'bench')) this.shop.open(g.profile, page === 'armoury' ? 'weapons' : 'upgrades', g.shut);
    if (page === 'stats') this.calls.stats();
    if (side) $('ab-back').focus({ preventScroll: true });
    this.markUp();
  }

  /** Walks there and opens it. Pressed again on the way, it is there at once. */
  async visit(page: Exclude<Page, 'home' | 'door'>): Promise<void> {
    if (this.page === page) {
      if (this.going) this.ship.skip();
      return;
    }
    if (page === 'bench') this.ship.work(workOf(this.shop.subject));
    this.going = true;
    // What is open closes at once, and the choice is marked.
    this.turn('home');
    this.page = page;
    $('aboard').dataset.page = 'way';
    this.markUp();
    const id = page === 'bench' ? 'ab-armoury' : `ab-${page}`;
    for (const b of $('ab-choices').querySelectorAll('button')) b.setAttribute('aria-current', String(b.id === id));
    await this.ship.go(page);
    if (this.page !== page || !this.open) return;
    this.going = false;
    this.turn(page);
  }
  back(): void {
    const from = this.page;
    this.going = false;
    this.turn('home');
    void this.ship.go('home');
    $(from === 'home' || from === 'door' ? 'ab-run' : from === 'bench' ? 'ab-armoury' : `ab-${from}`).focus({ preventScroll: true });
  }

  /** To the door and through it. Again, and it is skipped. */
  private async run(): Promise<void> {
    // Somebody may have gone back in the meantime.
    const on = () => (this.page as Page) === 'door';
    if (on()) {
      this.page = 'home';
      return this.calls.run();
    }
    this.turn('home');
    this.going = true;
    this.turn('door');
    const ready = this.calls.ready();
    await this.ship.go('door');
    await ready;
    if (!on()) return;
    await this.ship.leave();
    if (!on()) return;
    $('aboard').classList.add('dark');
    await new Promise((done) => setTimeout(done, 200));
    if (!on()) return;
    this.page = 'home';
    this.calls.run();
  }

  /** Something was bought, taken along or left behind. */
  changed(next: Profile): void {
    const was = this.seen;
    this.seen = next;
    if (!this.open || !was || !this.greeting) return;
    this.greeting = { ...this.greeting, profile: next };
    $('ab-xp').textContent = `${xpOf(next)} XP`;
    const kit = kitFor(next);
    const owned = piecesOf(next);
    const taken: Piece | null = next.melee !== was.melee ? next.melee : next.gun !== was.gun ? next.gun : next.grenades && !was.grenades ? 'grenade' : null;
    if (taken) void this.ship.bring(taken, kit, owned, !piecesOf(was).has(taken));
    else this.ship.equip(kit, owned);
    const better = (Object.keys(UPGRADES) as UpgradeId[]).find((id) => (next.upgrades[id] ?? 0) > (was.upgrades[id] ?? 0));
    if (better) this.ship.work(workOf(this.shop.subject, better), true);
  }
}
export const kitText = ({ melee, gun, grenades }: Profile): string => [MELEE_NAMES[melee], GUN_NAMES[gun], ...(grenades ? ['Grenades'] : [])].join(', ');
