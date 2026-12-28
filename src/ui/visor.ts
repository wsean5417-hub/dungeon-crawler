/**
 * The fight screen as the inside of a helmet: the room fills the window, and everything else lies over it. The parts
 * that were there before (buttons, hint, turn, goal) stay the same elements, and visor.css gives them new places.
 */
import './visor.css';
import { unaware } from '../engine/grid';
import type { Enemy, FightState } from '../engine/types';
import { isBoss } from '../engine/worlds';
import { fillBars, healthBars, type Overlay, type View } from '../render/view';
import { damageAt, draw, Glass, type Zone, zoneOf } from './glass';

const KEY = 'dungeon-crawler-screen';
/** For testing only: the old fight screen can still be chosen. */
export function newScreen(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'old';
  } catch {
    return true;
  }
}
/** False if the browser keeps nothing, and then it cannot be changed. */
export function chooseScreen(fresh: boolean): boolean {
  try {
    localStorage.setItem(KEY, fresh ? 'new' : 'old');
    return true;
  } catch {
    return false;
  }
}

/** Health without upgrades and with all of them, for how long the bar is. */
const [LEAST, MOST] = [20, 38];
const WORDS = ['', '', '', ', low', ', failing'];

const make = (tag: string, name: string, ...inside: (Node | string)[]): HTMLElement => {
  const el = document.createElement(tag);
  el.className = name;
  el.append(...inside);
  return el;
};
const set = (el: HTMLElement, text: string) => {
  if (el.textContent !== text) el.textContent = text;
};

interface Face {
  el: HTMLElement;
  ring: HTMLElement;
  picture: HTMLElement;
  max: number;
  boss: boolean;
}

export class Visor implements Overlay {
  private readonly glass: Glass;
  private readonly bars = draw('svg', { id: 'v-bars', 'aria-hidden': 'true' });
  /** The part of the window that the room has to itself. Its place is in visor.css. */
  private readonly place = make('div', 'place');
  private readonly healthBox = make('div', 'gauge own', make('b', ''), make('span', ''));
  private readonly shotsBox = make('div', 'gauge shots', make('b', ''), make('span', ''));
  private readonly pulse = make('div', 'pulse', make('div', ''));
  private readonly bosses = make('div', 'bosses');
  private readonly info = make('div', 'info');
  private readonly news = make('div', 'news');
  /** Round whoever is being pointed at, and round whoever is acting. */
  private readonly aimed = make('div', 'bracket');
  private readonly busy = make('div', 'bracket acting');
  private readonly faces = new Map<string, Face>();
  /** Share of their health that everyone has left, as far as has been shown. */
  private readonly left = new Map<string, number>();
  private state: FightState | null = null;
  private own = { hp: LEAST, max: LEAST, plates: 0, armour: 0 };
  private clip = { shots: 0, of: 0 };
  private pointed = '';
  private acts = '';
  private slots: { health: Element[]; armour: Element[]; shots: Element[] } = { health: [], armour: [], shots: [] };
  private drawn = '';

  constructor(private readonly app: HTMLElement, private readonly view: View, private readonly me: string) {
    app.classList.add('visor');
    const stage = app.querySelector('#stage')!;
    // Over the room and the marks on it, but under everything there is to read or press.
    this.glass = new Glass(stage, (w, h) => this.keep(w, h));
    stage.append(this.place, this.aimed, this.busy);
    this.bosses.setAttribute('aria-hidden', 'true');
    this.news.setAttribute('role', 'log');
    this.bars.classList.add('bars');
    const hud = make('div', 'gauges', this.bars, this.healthBox, this.shotsBox, this.pulse, this.bosses, this.news, this.info);
    app.append(hud);
    new ResizeObserver(() => this.redraw(true)).observe(hud);
    this.aimed.hidden = this.busy.hidden = this.info.hidden = true;
    this.pulse.firstElementChild!.append(heartbeat());
  }

  /** Off while the testing area has the room to itself. */
  private get on(): boolean {
    return this.place.offsetWidth > 0;
  }

  insets(): [number, number, number, number] {
    if (!this.on) return [0, 0, 0, 0];
    const { offsetTop: top, offsetLeft: left, offsetWidth: w, offsetHeight: h, offsetParent: all } = this.place;
    return [top, all!.clientWidth - left - w, all!.clientHeight - top - h, left];
  }

  /** What no crack may cross: the room, whatever its shape, and everything to read or press. */
  private keep(w: number, h: number): Zone[] {
    const [top, right, bottom, left] = this.insets();
    const [x0, y0, tall, wide] = [left, top, h - top - bottom, w - left - right];
    const middle = x0 + wide / 2;
    // The widest room there is, narrower at the far end.
    const low = Math.min(wide, tall * (w < h ? 0.92 : 1.72)) / 2 + 6;
    const deep = Math.min(tall, (wide / (w < h ? 0.92 : 1.72)) * 1.06) / 2 + 4;
    const at = y0 + tall / 2;
    const room: Zone = [[middle - low * 0.76, at - deep], [middle + low * 0.76, at - deep], [middle + low, at + deep], [middle - low, at + deep]];
    // On a large screen the row of buttons gets shorter and longer in the middle, and the corners stay free.
    const wideRow = w > h && h > 520;
    const row: Zone[] = wideRow ? [zoneOf({ left: Math.max(160, w / 2 - 560), right: Math.min(w - 160, w / 2 + 560), top: h - bottom, bottom: h })] : [];
    const boxes = [this.healthBox, this.shotsBox, ...this.app.querySelectorAll<HTMLElement>(wideRow ? '#menu, #order' : '#actions, #menu, #order')].map((el) => el.getBoundingClientRect()).filter((r) => r.width);
    const from = this.app.getBoundingClientRect();
    return [room, ...row, ...boxes.map((r) => zoneOf({ left: r.left - from.left, right: r.right - from.left, top: r.top - from.top, bottom: r.bottom - from.top }))];
  }

  /** A room is about to come up. It stays the same size for as long as they are in it, whatever becomes of the boss or the goal. */
  enter(s: FightState): void {
    this.app.classList.toggle('goal', !!s.goal);
    this.app.classList.toggle('boss', s.enemies.some((e) => isBoss(e.kind)));
    if (this.on) this.view.insets = this.insets();
  }

  /** Everything as it is now. */
  refresh(s: FightState): void {
    this.state = s;
    this.app.classList.remove('theirs');
    const p = s.players.find((u) => u.id === this.me)!;
    this.own.armour = p.stats.armour;
    this.health(this.me, p.hp / p.maxHp);
    const units = [...s.players, ...s.enemies];
    for (const e of units) this.left.set(e.id, e.hp / e.maxHp);
    const bosses = s.enemies.filter((e) => isBoss(e.kind));
    // The next room uses the same ids for others.
    const ids = bosses.map(whoIs).join();
    if (this.bosses.dataset.ids !== ids) {
      this.bosses.dataset.ids = ids;
      this.bosses.replaceChildren(...bosses.map((e) => {
        const el = make('div', 'boss-bar', make('b', '', e.name), healthBars(e));
        el.dataset.id = e.id;
        return el;
      }));
    }
    for (const e of bosses) this.fillBoss(e.id, e.hp / e.maxHp);
    if (units.some((u) => u.id === this.pointed)) this.tell();
    else this.point('');
  }

  /** The turn order: you, then every enemy still standing, in the order they act. */
  order(s: FightState, list: HTMLElement): void {
    const units = [...s.players, ...s.enemies];
    const live = new Set(units.map((u) => u.id));
    for (const id of this.faces.keys()) if (!live.has(id)) this.faces.delete(id);
    list.style.setProperty('--n', String(units.length));
    const chips = units.map((u) => {
      const boss = u.kind !== 'player' && isBoss(u.kind);
      const old = this.faces.get(u.id);
      if (old && old.max === u.maxHp && old.el.dataset.name === u.name) {
        this.ring(u.id, u.hp / u.maxHp);
        this.portrait(u.id, old);
        return old.el;
      }
      const picture = make('span', 'picture');
      const ring = make('span', 'ring', picture);
      const el = make('li', `face ${u.kind === 'player' ? 'player' : boss ? 'enemy boss' : 'enemy'}`, ring);
      el.dataset.id = u.id;
      el.dataset.name = u.name;
      el.title = u.name;
      if (u.kind !== 'player') el.append(make('b', 'number', String(u.number)));
      // A screen reader hears the name as well as the number.
      el.append(make('span', 'spoken', ` ${u.name}`));
      const face: Face = { el, ring, picture, max: u.maxHp, boss };
      this.faces.set(u.id, face);
      this.ring(u.id, u.hp / u.maxHp);
      this.portrait(u.id, face);
      return el;
    });
    if (chips.length !== list.childElementCount || chips.some((c, i) => list.children[i] !== c)) list.replaceChildren(...chips);
    for (const c of chips) c.classList.remove('gone');
  }

  private portrait(id: string, { picture }: Face): void {
    if (picture.style.backgroundImage) return;
    const url = this.view.face(id);
    if (url) picture.style.backgroundImage = `url(${url})`;
  }

  /** Health as a ring, with one piece for each point, or for a few if there are a lot. A boss's second phase is another colour. */
  private ring(id: string, share: number): void {
    const face = this.faces.get(id);
    if (!face) return;
    const n = Math.ceil(face.max / Math.ceil(face.max / 28));
    const on = Math.ceil(share * n - 0.001);
    const key = `${on} of ${n}`;
    if (face.ring.dataset.shows === key) return;
    face.ring.dataset.shows = key;
    const turn = 360 / n;
    const gap = Math.min(7, turn * 0.26);
    const pieces = Array.from({ length: n }, (_, i) => {
      const color = i >= on ? 'var(--gone)' : face.boss && i < n / 2 ? 'var(--second)' : 'var(--ring)';
      return `${color} ${(i * turn).toFixed(1)}deg ${((i + 1) * turn - gap).toFixed(1)}deg, transparent ${((i + 1) * turn - gap).toFixed(1)}deg ${((i + 1) * turn).toFixed(1)}deg`;
    });
    face.ring.style.backgroundImage = `conic-gradient(${pieces.join(', ')})`;
  }

  private fillBoss(id: string, share: number): void {
    const bar = [...this.bosses.children].find((b) => (b as HTMLElement).dataset.id === id);
    if (bar) fillBars(bar, share);
  }

  /** Also called by the room while things happen, so that it all goes down together. */
  health(id: string, share: number): void {
    this.left.set(id, share);
    this.ring(id, share);
    this.fillBoss(id, share);
    if (id === this.pointed) this.tell();
    const p = this.state?.players.find((u) => u.id === id);
    if (id === this.me && p) this.gauge(Math.round(share * p.maxHp), p.maxHp, this.own.plates);
  }

  /** Your own health, and the armour that goes before it. */
  gauge(hp: number, max: number, plates: number): void {
    this.own = { ...this.own, hp, max, plates, armour: Math.max(this.own.armour, plates) };
    this.redraw();
  }

  shots(shots: number, of: number): void {
    this.clip = { shots, of };
    this.redraw();
  }

  private redraw(resized = false): void {
    const { hp, max, plates, armour } = this.own;
    const { shots, of } = this.clip;
    const level = damageAt(hp, max);
    this.app.dataset.level = String(level);
    this.glass.show(level);
    set(this.healthBox.firstElementChild as HTMLElement, String(hp));
    set(this.healthBox.lastElementChild as HTMLElement, plates ? (this.app.clientWidth > this.app.clientHeight ? `Health, ${plates} armour` : `+${plates} armour`) : `Health${WORDS[level]}`);
    set(this.shotsBox.firstElementChild as HTMLElement, String(shots));
    set(this.shotsBox.lastElementChild as HTMLElement, shots === 1 ? 'Shot' : 'Shots');
    const shape = [max, armour, of].join();
    if (resized || shape !== this.drawn) {
      this.drawn = shape;
      this.drawBars();
    }
    const light = (slots: Element[], n: number) => slots.forEach((el, i) => el.classList.toggle('on', i < n));
    light(this.slots.health, hp);
    light(this.slots.armour, plates);
    light(this.slots.shots, shots);
  }

  /** Bars along the edges, bent like the glass. On a phone held upright there is no room beside the floor, so there they lie flat. */
  private drawBars(): void {
    const { clientWidth: w, clientHeight: h } = this.bars.parentElement!;
    if (!w || !h) return;
    const { max, armour } = this.own;
    const { of } = this.clip;
    const longer = 0.62 + 0.38 * Math.min(1, Math.max(0, (max - LEAST) / (MOST - LEAST)));
    const f = (n: number) => n.toFixed(1);
    const slots = (name: string, n: number, thick: number, piece: (from: number, to: number) => string) =>
      Array.from({ length: n }, (_, i) => draw('path', { d: piece(i, i + 1), class: name, 'stroke-width': f(thick) }));
    const { shots, health, armour: plates } = this.slots;
    for (const el of [...shots, ...health, ...plates]) el.remove();
    if (w <= h) {
      const y = this.healthBox.offsetTop + 13;
      const [x0, x1] = [this.healthBox.offsetLeft + 74, this.shotsBox.offsetLeft - 12];
      const flat = (a: number, step: number, at: number, gap: number) => (i: number, j: number) => `M${f(a + i * step)} ${f(at)}H${f(a + j * step - gap)}`;
      const step = ((x1 - x0) * longer) / max;
      this.slots = {
        health: slots('own', max, 15, flat(x0, step, y, Math.max(1, step * 0.22))),
        armour: slots('armour', armour, 4, flat(x0, step, y - 12, Math.max(1, step * 0.22))),
        shots: slots('shots', of, 5, (i, j) => { const s = this.shotsBox.offsetWidth / of; const x = this.shotsBox.offsetLeft; return `M${f(x + i * s)} ${f(this.shotsBox.offsetTop - 5)}H${f(x + j * s - 4)}`; }),
      };
    } else {
      const short = h <= 520;
      const from = getComputedStyle(this.app);
      const [safeL, safeR] = [parseFloat(from.paddingLeft) || 0, parseFloat(from.paddingRight) || 0];
      const r = h * 0.944;
      const thick = Math.max(9, Math.min(22, h * 0.0245));
      const edge = Math.max(11, h * 0.052);
      /** Along the left edge, or the right one, from height `a` to height `b`. `out` is how far outside the bar itself. */
      const bent = (side: 1 | -1, a: number, b: number, out = 0) => {
        const point = (y: number) => {
          const angle = Math.asin((y - h / 2) / r);
          const x = edge + r - Math.cos(angle) * (r + out);
          return `${f(side > 0 ? safeL + x : w - safeR - x)} ${f(h / 2 + Math.sin(angle) * (r + out))}`;
        };
        return `M${point(a)}A${f(r + out)} ${f(r + out)} 0 0 ${side > 0 === a > b ? 1 : 0} ${point(b)}`;
      };
      // On a phone it ends above the room and the lives, which stand on the bottom edge however low the window is.
      const lives = short ? this.app.querySelector('.stat:has(#room)')!.getBoundingClientRect().top - this.app.getBoundingClientRect().top - 8 : h;
      const [top, bottom] = short ? [h * 0.36, Math.min(h * 0.765, lives)] : [Math.max(104, h * 0.14), h * 0.86];
      const step = ((bottom - top) * longer) / max;
      const gap = Math.max(1.2, step * 0.18);
      const each = Math.min(h * 0.115, (h * 0.5) / of);
      const first = h / 2 + (each * of) / 2;
      this.slots = {
        health: slots('own', max, thick, (i, j) => bent(1, bottom - i * step, bottom - j * step + gap)),
        armour: slots('armour', armour, Math.max(3, thick * 0.26), (i, j) => bent(1, bottom - i * step, bottom - j * step + gap, thick * 0.5 + Math.max(4, thick * 0.32))),
        shots: slots('shots', of, thick, (i, j) => bent(-1, first - i * each, first - j * each + Math.max(3, h * 0.012))),
      };
    }
    this.bars.replaceChildren(...this.slots.armour, ...this.slots.health, ...this.slots.shots);
  }

  /** Whose turn it is to act. Only while there is a fight. */
  acting(id: string): void {
    this.acts = this.state?.status === 'fighting' ? id : '';
    this.app.classList.toggle('theirs', !!this.acts && this.acts !== this.me);
    this.busy.classList.toggle('own', this.acts === this.me);
    this.placed();
  }

  /** The enemies' turn starts. */
  theirs(): void {
    this.app.classList.add('theirs');
  }

  /** Lights up the face of an enemy, frames it in the room and says who it is. */
  point(id: string): void {
    if (id === this.pointed) return;
    this.faces.get(this.pointed)?.el.classList.remove('lit');
    this.pointed = id;
    this.faces.get(id)?.el.classList.add('lit');
    this.tell();
    this.placed();
  }

  private tell(): void {
    const e = this.state?.enemies.find((u) => u.id === this.pointed);
    const seen = !this.info.hidden;
    this.info.hidden = !e;
    if (!e) return;
    const share = this.left.get(e.id) ?? 1;
    const hp = Math.max(0, Math.round(share * e.maxHp));
    if (this.info.dataset.who !== whoIs(e)) {
      this.info.dataset.who = whoIs(e);
      this.info.replaceChildren(make('b', '', `${e.number}. ${e.name}`), healthBars(e), make('span', 'much'));
    }
    fillBars(this.info, share, seen);
    set(this.info.lastElementChild as HTMLElement, `${hp} of ${e.maxHp} health${unaware(this.state!, e) ? ', unaware' : ''}`);
  }

  /** Keeps the frames and the box with whoever they belong to. Called whenever the room is drawn, so it does nothing if nobody moved. */
  placed(): void {
    const around = this.frame(this.aimed, this.pointed);
    this.frame(this.busy, this.acts === this.pointed ? '' : this.acts);
    if (!around || this.info.hidden) return;
    const { x, y, wide, tall } = around;
    const { offsetWidth: w, offsetHeight: h } = this.info;
    const [top, right, bottom] = this.view.insets;
    const { clientWidth, clientHeight } = this.app;
    const most = clientWidth - (clientHeight <= 520 ? right : right * 0.55);
    const into = (n: number, least: number, much: number) => Math.max(least, Math.min(n, much));
    const beside = [x + wide + 12, x - w - 12].find((l) => l >= 8 && l + w <= most);
    if (beside !== undefined) return move(this.info, beside, into(y, top + 4, clientHeight - bottom - h - 4));
    // No room beside it, so above it, or below it at the top.
    const above = y - h - 10;
    move(this.info, into(x + wide / 2 - w / 2, 8, clientWidth - w - 8), above > top - 40 ? above : y + tall + 10);
  }

  private frame(el: HTMLElement, id: string): { x: number; y: number; wide: number; tall: number } | null {
    const u = id && this.on ? this.view.units.get(id) : undefined;
    if (!u?.body.visible) {
      el.hidden = true;
      return null;
    }
    const { x, z } = u.body.position;
    const [foot, head] = [this.view.toScreen(x - 0.5, z - 0.5, 0), this.view.toScreen(x - 0.5, z - 0.5, u.height)];
    const tile = Math.hypot(this.view.toScreen(x + 0.5, z - 0.5, 0).x - foot.x, this.view.toScreen(x - 0.5, z + 0.5, 0).x - foot.x);
    const wide = Math.round(Math.max(26, tile * (u.kind !== 'player' && isBoss(u.kind as Enemy['kind']) ? 1.7 : 1.15)));
    const tall = Math.round(foot.y - head.y + tile * 0.42);
    const at = { x: Math.round((foot.x + head.x) / 2 - wide / 2), y: Math.round(head.y - tile * 0.08), wide, tall };
    if (el.dataset.size !== `${wide} ${tall}`) {
      el.dataset.size = `${wide} ${tall}`;
      el.style.width = `${wide}px`;
      el.style.height = `${tall}px`;
    }
    move(el, at.x, at.y);
    el.hidden = false;
    return at;
  }

  /** One line about what just happened, which goes away by itself. */
  tellNews(text: string): void {
    if (!text) return;
    const line = make('p', '', text);
    line.addEventListener('animationend', () => line.remove());
    this.news.append(line);
    while (this.news.childElementCount > 3) this.news.firstElementChild!.remove();
  }
}

const whoIs = (e: Enemy) => `${e.id} ${e.name} ${e.maxHp}`;

const move = (el: HTMLElement, x: number, y: number) => {
  const to = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  if (el.style.transform !== to) el.style.transform = to;
};

/** Two beats, one after the other, so that the second can take the place of the first without a jump. */
function heartbeat(): SVGElement {
  const beat = (x: number) => `H${x + 30}l5 -5l5 5h7l3 4l5 -22l6 28l4 -10h7q6 -9 12 0H${x + 120}`;
  return draw('svg', { viewBox: '0 0 240 40', 'aria-hidden': 'true' }, draw('path', { d: `M0 25${beat(0)}${beat(120)}`, fill: 'none', 'stroke-width': 1.8, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
}
