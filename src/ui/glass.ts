/**
 * The glass of the helmet: its rim, a little shade round the edges, and the damage to it. Reusable: put it over
 * anything with `new Glass(parent)`, and tell it how broken it is with `show`.
 */
import './glass.css';

/** 0 is whole. Each step is worse than the one before, and shows everything that one did. */
export type Damage = 0 | 1 | 2 | 3 | 4;

/** By the share of full health and never by points, so that it still fits after upgrades. */
export const damageAt = (hp: number, max: number): Damage => (hp * 20 <= max * 3 ? 4 : hp * 3 <= max ? 3 : hp * 2 <= max ? 2 : hp * 4 <= max * 3 ? 1 : 0);

/** Corners of a part of the screen that no crack may cross, in pixels. */
export type Zone = [x: number, y: number][];
export const zoneOf = (r: { left: number; top: number; right: number; bottom: number }, slack = 4): Zone => [
  [r.left - slack, r.top - slack], [r.right + slack, r.top - slack], [r.right + slack, r.bottom + slack], [r.left - slack, r.bottom + slack],
];

/** Where something hit the glass, from 0 to 1 both ways, how far it goes, and from which damage on. */
type Impact = [x: number, y: number, size: number, rays: number, from: Damage];
const WIDE: Impact[] = [[0.905, 0.19, 0.8, 7, 1], [0.1, 0.23, 1.1, 9, 2], [0.93, 0.8, 1.15, 9, 3], [0.125, 0.885, 1, 8, 3], [0.6, 0, 0.8, 7, 4], [1, 0.42, 1.1, 9, 4], [0, 0.6, 1, 9, 4]];
const TALL: Impact[] = [[1, 0.2, 0.9, 8, 1], [0, 0.29, 1.15, 9, 2], [1, 0.34, 1.1, 9, 3], [0.02, 0.17, 0.9, 8, 3], [0.62, 0, 0.9, 8, 4], [0, 0.79, 1.1, 8, 4], [1, 0.77, 1, 8, 4]];

const inside = ([x, y]: readonly [number, number], zone: Zone): boolean => {
  let within = false;
  zone.forEach(([ax, ay], i) => {
    const [bx, by] = zone[(i + 1) % zone.length]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) within = !within;
  });
  return within;
};

const SVG = 'http://www.w3.org/2000/svg';
export const draw = (tag: string, attributes: Record<string, string | number> = {}, ...children: Element[]): SVGElement => {
  const el = document.createElementNS(SVG, tag) as SVGElement;
  for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, String(value));
  el.append(...children);
  return el;
};

/** How many pieces a crack has from the middle outwards, and how many come with each step of damage. */
const STEPS = 7;
const GROWS = 2;

/** What a crack looks like at each step: thick pieces near the middle, thin ones further out, and slivers of glass that catch the light. */
function crack([fx, fy, size, rays, from]: Impact, w: number, h: number, seed: number, keep: Zone[], groups: Element[]): void {
  const luck = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const free = (ax: number, ay: number, bx: number, by: number) => {
    for (let i = 1; i <= 4; i++) {
      const p = [ax + ((bx - ax) * i) / 4, ay + ((by - ay) * i) / 4] as const;
      if (keep.some((z) => inside(p, z))) return false;
    }
    return true;
  };
  const reach = Math.max(17, Math.min(46, Math.min(w, h) * 0.05)) * size;
  const [x0, y0] = [fx * w, fy * h];
  if (keep.some((z) => inside([x0, y0], z))) return;
  /** Pieces by step of damage, then by how thick they are. */
  const lines = Array.from({ length: 5 }, () => ['', '', '']);
  const slivers = Array<string>(5).fill('');
  const ways: { x: number; y: number }[][] = [];
  for (let i = 0; i < rays; i++) {
    let a = ((i + (luck() - 0.5) * 0.7) / rays) * Math.PI * 2;
    let [x, y] = [x0, y0];
    let stuck = false;
    const way = [{ x, y }];
    // Always as much luck used, so that one crack being in the way changes nothing about the next.
    for (let j = 0; j < STEPS; j++) {
      const [bend, long, side, twig, far] = [luck() - 0.5, luck(), luck(), luck(), luck()];
      a += bend * 0.75;
      const step = reach * (j ? 0.45 + long * 0.75 : 0.35 + long * 0.35);
      const turn = [0, 0.5, -0.5, 1, -1].find((t) => free(x, y, x + Math.cos(a + t) * step, y + Math.sin(a + t) * step));
      if (stuck || turn === undefined || j > 3 + side * 4) {
        stuck = true;
        continue;
      }
      a += turn;
      const [nx, ny] = [x + Math.cos(a) * step, y + Math.sin(a) * step];
      const level = Math.min(4, from + Math.floor(j / GROWS));
      lines[level]![Math.min(2, j >> 1)] += `M${x.toFixed(1)} ${y.toFixed(1)}L${nx.toFixed(1)} ${ny.toFixed(1)}`;
      if (j && twig > 0.45) {
        const b = a + (side > 0.5 ? 0.8 : -0.8) * (0.7 + far * 0.6);
        const [tx, ty] = [x + Math.cos(b) * step * (0.4 + far * 0.6), y + Math.sin(b) * step * (0.4 + far * 0.6)];
        if (free(x, y, tx, ty)) lines[Math.min(4, level + (j > 2 ? 1 : 0))]![2] += `M${x.toFixed(1)} ${y.toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}`;
      }
      [x, y] = [nx, ny];
      way.push({ x, y });
    }
    ways.push(way);
  }
  // Rings from one ray to the next, close to where it was hit.
  ways.forEach((way, i) => {
    const next = ways[(i + 1) % ways.length]!;
    for (const j of [1, 2]) {
      const [a, b, chance] = [way[j], next[j], luck()];
      if (!a || !b || chance < (j === 1 ? 0.25 : 0.55) || !free(a.x, a.y, b.x, b.y)) continue;
      const level = Math.min(4, from + (j === 1 ? 0 : 1));
      lines[level]![2] += `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      const c = way[j - 1]!;
      if (chance > 0.6) slivers[level] += `M${c.x.toFixed(1)} ${c.y.toFixed(1)}L${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}Z`;
    }
  });
  lines.forEach((thick, level) => {
    const all = thick.join('');
    if (!all) return;
    const g = groups[level]!;
    if (slivers[level]) g.append(draw('path', { d: slivers[level]!, fill: '#dffcff', opacity: 0.13 }));
    g.append(draw('path', { d: all, stroke: '#000', 'stroke-width': 1.6, opacity: 0.55, transform: 'translate(1.3 1.5)' }));
    thick.forEach((d, i) => d && g.append(draw('path', { d, stroke: '#eafffb', 'stroke-width': [1.9, 1.3, 0.8][i]!, opacity: [0.9, 0.75, 0.6][i]! })));
  });
}

export class Glass {
  readonly el = document.createElement('div');
  private readonly svg = draw('svg');
  private groups: Element[] = [];
  private level: Damage = 0;

  /** `keep` says which parts of the screen no crack may cross, for a screen of this size. */
  constructor(parent: Element, private readonly keep: (w: number, h: number) => Zone[] = () => []) {
    this.el.className = 'glass';
    this.el.setAttribute('aria-hidden', 'true');
    for (const layer of ['shade', 'heat', 'steam']) {
      const div = document.createElement('div');
      div.className = layer;
      this.el.append(div);
    }
    this.el.append(this.svg);
    parent.append(this.el);
    new ResizeObserver(() => this.fit()).observe(this.el);
  }

  /** How broken it is. Healing closes the cracks again. */
  show(level: Damage): void {
    this.level = level;
    this.el.dataset.level = String(level);
    this.groups.forEach((g, i) => g.classList.toggle('on', i <= level));
  }

  /** Draws everything for the size it has now. The cracks are the same ones every time. */
  fit(): void {
    const { offsetWidth: w, offsetHeight: h } = this.el;
    if (!w || !h) return;
    const [a, b, i] = [Math.min(w * 0.17, 260), Math.min(h * 0.24, 230), 5];
    const opening = `M${a} ${i}H${w - a}Q${w - i} ${i} ${w - i} ${b}V${h - b}Q${w - i} ${h - i} ${w - a} ${h - i}H${a}Q${i} ${h - i} ${i} ${h - b}V${b}Q${i} ${i} ${a} ${i}Z`;
    this.groups = [0, 1, 2, 3, 4].map(() => draw('g', { class: 'crack', fill: 'none', 'stroke-linecap': 'round' }));
    const keep = this.keep(w, h);
    (w > h ? WIDE : TALL).forEach((impact, n) => crack(impact, w, h, 4242 + n * 977, keep, this.groups));
    this.svg.replaceChildren(
      draw('path', { d: `M0 0H${w}V${h}H0Z${opening}`, 'fill-rule': 'evenodd', class: 'rim' }),
      draw('path', { d: opening, class: 'glow' }),
      draw('path', { d: opening, class: 'line' }),
      ...this.groups,
    );
    this.show(this.level);
  }
}
