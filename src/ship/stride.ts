/**
 * Where the feet go on the way somewhere, all of it settled before the first step: evenly on the flat, the last of it so that a
 * foot comes down right in front of the stairs, one foot on every step, and both side by side at the end. The hips follow from
 * where the feet are, and never the other way round. Only numbers, so that it can be tested without drawing anything.
 */
import { smoothly, soft } from '../render/carry';
import { floorAt, type Spot, type Stairs, STAIRS, stairsAt } from './plan';

export interface Print extends Spot {
  y: number;
  /** How far along the way, and which foot: 0 is the right one. */
  s: number;
  side: 0 | 1;
  /** On the way to a lower or a higher one: when it starts to go down, or is up already, so that it stays clear of the edge between. */
  clear?: number;
}
/** Where a foot is, in the world, and how far its toes point down. */
export interface Tread extends Spot { y: number; toes: number; up: boolean }
/** How far apart the feet are, side to side, from the middle. */
const ASIDE = 0.1;
/** From the hip to the ankle, a little short of straight, and how high both are on somebody who stands. */
const [LEG, HIP, ANKLE] = [0.572, 0.66, 0.1];
/** The heel is off the floor by the time the other foot comes down. */
const [HEEL, LANDS] = [0.42, 0.28];
const SIDE = [1, -1] as const;
/** How much of the way one step takes that only turns them. */
const TURN = 0.3;
/** And how much it takes to put down a foot before that. */
const DOWN = 0.15;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export class Stride {
  readonly prints: Print[] = [];
  /** When each foot comes down, as far along the way as the body is then. */
  private readonly lands: number[] = [];
  private readonly rise: (s: number) => number;
  /** All of it, where turning on the spot takes up some as well. */
  readonly long: number;
  /** How far apart the feet come down on the flat. */
  readonly pace: number;
  /** The corners of the way: from when they are there until when they go on, and which way they face before and after. */
  private readonly nodes: { x: number; z: number; from: number; to: number; yaw: number; by: number; steps: number; nth: number; rest: number }[] = [];

  /** `way` starts where they are, and `end` is how they are going to stand there. `feet` are where the feet are if they are not side by side, the one in the air first. */
  constructor(way: Spot[], yaw: number, end: number | null, floor: (x: number, z: number) => number, high: number, quick: boolean, feet?: { print: Spot & { y: number }; side: 0 | 1 }[]) {
    this.pace = quick ? 0.66 : 0.52;
    const { nodes } = this;
    const corners = way.map((p, nth) => ({ ...p, nth })).filter((p, i) => i === way.length - 1 || Math.hypot(p.x - way[i + 1]!.x, p.z - way[i + 1]!.z) > 1e-4);
    let [facing, far] = [yaw, 0];
    corners.forEach((p, i) => {
      const [was, next] = [corners[i - 1], corners[i + 1]];
      if (was) far += Math.hypot(p.x - was.x, p.z - was.z);
      const to = next ? Math.atan2(p.z - next.z, next.x - p.x) : end ?? facing;
      let by = Math.atan2(Math.sin(to - facing), Math.cos(to - facing));
      // Whoever has to turn right round does it by the side that the way goes off to afterwards.
      if (!was && Math.abs(by) > 2.4) {
        const on = corners.find((q) => Math.hypot(q.x - p.x, q.z - p.z) > 1) ?? corners.at(-1)!;
        const then = Math.atan2(p.z - on.z, on.x - p.x);
        const all = Math.atan2(Math.sin(then - facing), Math.cos(then - facing));
        if (Math.abs(all) < 2.8 && all * by < 0) by -= Math.sign(by) * Math.PI * 2;
      }
      // Whoever has to turn round does it on their feet, a bit at a time. Round a corner they lean into it, unless it is a sharp one.
      const steps = Math.abs(by) > (!next ? 0.2 : was ? 1.15 : 0.7) && !stairsAt(p.x, p.z) ? Math.ceil(Math.abs(by) / 0.95) : 0;
      // Whoever is told in the middle of a step puts that foot down first.
      if (feet && !was && steps) far = DOWN;
      nodes.push({ x: p.x, z: p.z, from: far, to: far + steps * TURN, yaw: facing, by, steps, nth: p.nth, rest: far });
      far += steps * TURN;
      facing = to;
    });
    const [start, last] = [nodes[0]!, nodes.at(-1)!];
    this.long = last.to;
    const { long } = this;
    // The side they turn to goes first.
    let side: 0 | 1 = feet ? feet[0]!.side : start.by > 0 ? 1 : 0;
    const beside = (at: Spot, y: number, s: number, facing: number): Print => ({ x: at.x + Math.sin(facing) * ASIDE * SIDE[side], z: at.z + Math.cos(facing) * ASIDE * SIDE[side], y, s, side });
    const add = (p: Print) => { this.prints.push(p); side = side ? 0 : 1; };
    for (const n of [0, 1] as const) {
      const f = feet?.[n];
      // As far along as it is seen from the body.
      if (f) add({ ...f.print, side: f.side, s: start.steps ? 0 : (f.print.x - start.x) * Math.cos(yaw + start.by) - (f.print.z - start.z) * Math.sin(yaw + start.by) });
      else add(beside(start, floor(start.x, start.z), 0, yaw));
    }
    const from = () => this.prints.at(-1)!.s;
    const put = (s: number, y?: number) => {
      const p = this.place(s);
      add(beside(p, y ?? floor(p.x, p.z), s, p.yaw));
    };
    /** Evenly up to there. */
    const fill = (to: number) => {
      const s0 = from();
      const n = Math.max(1, Math.ceil((to - s0) / this.pace / 1.1));
      for (let i = 1; i < n; i++) put(s0 + ((to - s0) * i) / n);
    };
    /** And with one there. */
    const reach = (to: number, y?: number) => {
      if (to < from() + 0.1) return;
      fill(to);
      put(to, y);
    };
    const steps = this.stairs();
    nodes.forEach((node, i) => {
      for (const { s, y } of steps) if (i && s > nodes[i - 1]!.to && s <= node.from && s < long - 0.02) reach(s, y);
      if (!node.steps) return;
      reach(node.from);
      for (let n = 1; n <= node.steps; n++) put(node.from + (n - 0.02) * TURN);
    });
    if (!last.steps) reach(long);
    put(long);
    if (!last.steps && long - from() < 1e-6 && this.prints.at(-2)!.s < long - 1e-6) put(long);
    this.prints.forEach((p, i) => {
      const was = this.prints[i - 2];
      if (!was || Math.abs(p.y - was.y) < 0.1) return;
      const [falls, way] = [p.y < was.y, Math.sign(p.x - was.x)];
      const free = (clear: number) => Array.from({ length: 19 }, (_, n) => this.swing(was, p, (n + 1) / 20, clear)).every((f) => f.y > this.under(f.x, f.z, way) - 0.015);
      const tries = Array.from({ length: 10 }, (_, n) => (falls ? 0.15 + n * 0.06 : 0.75 - n * 0.06));
      p.clear = tries.find(free) ?? (falls ? 0.55 : 0.4);
    });
    // One foot comes down when the body is about halfway between the two.
    const { prints, lands } = this;
    prints.forEach((p, i) => lands.push(i < 2 ? 0 : Math.max(lands[i - 1]! + 0.02, i === prints.length - 1 ? long : mix(prints[i - 1]!.s, p.s, quick ? 0.55 : 0.5))));
    for (const n of nodes) if (n.steps) prints.forEach((p, i) => { if (p.s <= n.from + 1e-6) n.rest = lands[i]!; });
    const [at, hips] = [[0], [high + HIP]];
    const key = (s: number, y: number) => { if (s > at.at(-1)! + 0.03) { at.push(s); hips.push(y); } };
    for (let i = 1; i < prints.length - 1; i++) {
      const [a, b] = [prints[i]!, prints[i + 1]!];
      const [m, next] = [lands[i]!, lands[i + 1]!];
      const up = b.y - (prints[i - 1]?.y ?? a.y);
      // Over the foot they stand on, with a softer knee where it has something to do.
      if (i > 1) key(Math.max(m + 0.03, Math.min(next - 0.06, a.s)), a.y + HIP - (up > 0.1 ? 0.03 : up < -0.1 ? 0.045 : quick ? 0.03 : 0.005));
      // And between two of them no higher than both legs reach.
      const reach = (p: Print, off: number, more: number) => p.y + ANKLE + more + Math.sqrt(LEG ** 2 - Math.min(0.5, Math.max(0, Math.abs(p.s - next) - off)) ** 2);
      key(next, Math.min(reach(a, 0.02, Math.sin(HEEL) * 0.12), reach(b, 0, b.y < a.y - 0.1 ? Math.sin(LANDS) * 0.12 : 0), Math.max(a.y, b.y) + HIP));
    }
    hips[hips.length - 1] = floor(last.x, last.z) + HIP;
    this.rise = at.length > 1 ? smoothly(at, hips) : () => hips[0]!;
  }

  /** How high what is under a foot there is, from its heel to its toes. */
  private under(x: number, z: number, way: number): number {
    return Math.max(...[-0.09, 0.05, 0.15].map((d) => surface(x + d * way, z)));
  }
  /** Where a foot is on its way from one print to another. */
  private swing(was: Print, to: Print, k: number, clear = to.clear ?? 1): Spot & { y: number } {
    const [up, stays] = [to.y - was.y, Math.hypot(to.x - was.x, to.z - was.z)];
    // On the way up first up and then forwards, on the way down the other way round.
    const [climbs, falls] = [up > 0.1, up < -0.1];
    const far = climbs ? soft(0.12, 1, k) : falls ? soft(0, 0.88, k) : soft(0, 1, k);
    const high = climbs ? soft(0, clear, k) : falls ? soft(clear, 0.98, k) : soft(0, 1, k);
    // Whoever only shuffles their feet hardly lifts them.
    const lift = Math.sin(k * Math.PI) * Math.min(climbs ? 0.055 : falls ? 0.03 : 0.09, 0.03 + stays * 0.09);
    // Round the corners along with the body, or it would be left behind on the inside of them.
    const [a, b, at] = [this.place(was.s), this.place(to.s), this.place(mix(was.s, to.s, far))];
    return { x: at.x + mix(was.x - a.x, to.x - b.x, far), z: at.z + mix(was.z - a.z, to.z - b.z, far), y: mix(was.y, to.y, high) + lift };
  }
  /** Where on every flight of stairs that they take a foot goes, and just before and after it. */
  private stairs(): { s: number; y: number }[] {
    const out: { s: number; y: number }[] = [];
    this.nodes.forEach((b, i) => {
      const a = this.nodes[i - 1];
      if (!a || Math.abs(b.x - a.x) < 0.05) return;
      const dx = b.x - a.x;
      for (const st of STAIRS) {
        const k = (x: number) => (x - a.x) / dx;
        const mid = a.z + (b.z - a.z) * Math.max(0, Math.min(1, k((st.x0 + st.x1) / 2)));
        if (mid < st.z0 || mid > st.z1 || Math.max(a.x, b.x) < Math.min(st.x0, st.x1) - 0.3 || Math.min(a.x, b.x) > Math.max(st.x0, st.x1) + 0.3) continue;
        for (const [x, y] of treads(st, dx * (st.x1 - st.x0) > 0)) if (k(x) >= 0 && k(x) < 1) out.push({ s: mix(a.to, b.from, k(x)), y });
      }
    });
    return out.sort((p, q) => p.s - q.s);
  }
  /** Where the body is by then, the number of the last corner it has been at, and which way it faces. `turns` is while it does nothing but that. */
  place(s: number): Spot & { yaw: number; past: number; turns: boolean } {
    const { nodes } = this;
    let i = 0;
    while (i < nodes.length - 1 && s >= nodes[i + 1]!.from - 1e-9) i++;
    const [a, b] = [nodes[i]!, nodes[i + 1]];
    if (s < a.to || !b) return { x: a.x, z: a.z, yaw: a.yaw + a.by * (a.steps ? Math.max(0, Math.min(1, (s - a.from) / (a.to - a.from))) : 1), past: b || s >= a.to - 1e-9 ? a.nth : (nodes[i - 1]?.nth ?? 0), turns: a.steps > 0 };
    const k = (s - a.to) / (b.from - a.to);
    return { x: mix(a.x, b.x, k), z: mix(a.z, b.z, k), yaw: b.yaw, past: a.nth, turns: false };
  }

  /** Where both feet are down before the next turn on the spot, or the one they are in: Infinity if there is none any more. */
  turn(s: number): number {
    for (const n of this.nodes) if (n.steps && s < n.to - 1e-9) return n.rest;
    return Infinity;
  }
  /** Which way they face at the end of it. */
  get facing(): number {
    return this.place(this.long).yaw;
  }

  /** Which foot is in the air there: the number of its next print. */
  private next(s: number): number {
    let i = 2;
    while (i < this.prints.length - 1 && this.lands[i]! <= s) i++;
    return i;
  }
  /** How far the body goes from one foot coming down to the next. */
  step(s: number): number {
    const i = this.next(s);
    return this.lands[i]! - this.lands[i - 1]!;
  }
  /** How steep it is there: up is more than 0. */
  slope(s: number): number {
    const i = this.next(s);
    return Math.max(-1, Math.min(1, (this.prints[i]!.y - this.prints[i - 2]!.y) / 0.4));
  }
  /** How high the floor would be for somebody who stands with their hips there. */
  high(s: number): number {
    return this.rise(s) - HIP;
  }
  /** Both feet, the right one first. */
  feet(s: number): [Tread, Tread] {
    const i = this.next(s);
    const [was, on, to] = [this.prints[i - 2]!, this.prints[i - 1]!, this.prints[i]!];
    const k = Math.max(0, Math.min(1, (s - this.lands[i - 1]!) / (this.lands[i]! - this.lands[i - 1]!)));
    const falls = to.y - was.y < -0.1;
    const push = (p: Print, n: Print) => HEEL * Math.min(1, Math.abs(n.s - p.s) / 0.3);
    const left = i > 2 ? push(was, on) : 0;
    const air: Tread = { ...this.swing(was, to, k), toes: left * (1 - soft(0.1, 0.75, k)) + (falls ? LANDS * soft(0.4, 0.95, k) : 0), up: k < 1 };
    const fell = i > 2 && on.y < (this.prints[i - 3]?.y ?? on.y) - 0.1;
    const still: Tread = { x: on.x, z: on.z, y: on.y, toes: push(on, to) * soft(0.5, 1, k) + (fell ? LANDS * (1 - soft(0, 0.35, k)) : 0), up: false };
    return to.side ? [still, air] : [air, still];
  }
}
/** How high the steps are there, or the floor before and behind them. */
export function surface(x: number, z: number): number {
  for (const s of STAIRS) {
    const k = ((x - s.x0) / (s.x1 - s.x0)) * (s.ups - 1);
    if (z > s.z0 && z < s.z1 && k > 0 && k < s.ups - 1) return s.from + ((Math.floor(k) + 1) * (s.to - s.from)) / s.ups;
  }
  return floorAt(x, z);
}
/** One print on every step, from the floor in front of it to the edge of the deck: how far along x, and how high. */
export function treads(s: Stairs, up: boolean): [x: number, y: number][] {
  const [way, deep, high] = [Math.sign(s.x1 - s.x0), (s.x1 - s.x0) / (s.ups - 1), (s.to - s.from) / s.ups];
  // Near the edge on the way up, so that the leg stays clear of the next one, and further back on the way down, or the heel would be in the step behind.
  const on = (i: number): [number, number] => [s.x0 + (up ? i * deep + 0.05 * way : (i + 0.6) * deep), s.from + (i + 1) * high];
  return [[s.x0 - way * (up ? 0.2 : 0.17), s.from], ...Array.from({ length: s.ups - 1 }, (_, i) => on(i)), [s.x1 + way * (up ? 0.07 : 0.12), s.to]];
}
