/** Where everything is aboard the ship, and how to walk there. Only numbers, so that it can be tested without drawing anything. */
export interface Spot {
  x: number;
  z: number;
}
/** The lounge at the tail, the armoury a few steps down, and the cockpit above the door to the run. */
export const DECKS = { lounge: 0, armoury: -0.9, cockpit: 0.9 };
/** Stairs go up along x, from the lower floor to the edge of the deck above. The last step up is the deck itself. */
export interface Stairs {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  from: number;
  to: number;
  /** How many times one steps up. */
  ups: number;
}
export const STAIRS: Stairs[] = [
  { x0: -2.5, x1: -3.75, z0: 0.85, z1: 2.15, from: DECKS.armoury, to: DECKS.lounge, ups: 4 },
  { x0: 2, x1: 3.82, z0: -2.17, z1: -1.07, from: DECKS.armoury, to: DECKS.cockpit, ups: 8 },
];
export const stairsAt = (x: number, z: number): Stairs | undefined => STAIRS.find((s) => z > s.z0 && z < s.z1 && (x - s.x0) * (x - s.x1) <= 0);
/** Low platforms, all a little higher than the floor round them: middle, half as wide and half as deep, and how much higher. */
const RAISED: [x: number, z: number, w: number, d: number, up: number][] = [[-2.1, -1.05, 0.9, 0.9, 0.055], [2.7, 0.95, 0.96, 1.26, 0.035]];
const deckAt = (x: number, z: number): number => (x < -3.75 ? DECKS.lounge : x >= 3.82 ? DECKS.cockpit : DECKS.armoury + (RAISED.find(([mx, mz, w, d]) => Math.abs(x - mx) < w && Math.abs(z - mz) < d)?.[4] ?? 0));
/** How high somebody walks there: evenly up the stairs. */
export function floorAt(x: number, z: number): number {
  const s = stairsAt(x, z);
  return s ? s.from + ((s.to - s.from) * (x - s.x0)) / (s.x1 - s.x0) : deckAt(x, z);
}
/**
 * Where a foot goes that is put down about there. On the stairs that is on a step: near its edge on the way up, so that
 * the leg stays clear of the next one, and further back on the way `down`, or the heel would be in the step behind.
 */
export function footing(x: number, z: number, down = false): { x: number; y: number } {
  const s = stairsAt(x, z);
  if (!s) {
    // Right in front of the lowest step there is no room for a heel or a shin.
    const front = STAIRS.find((o) => z > o.z0 && z < o.z1 && Math.abs(o.x0 - x) < 0.2);
    return { x: front ? front.x0 - Math.sign(front.x1 - front.x0) * 0.2 : x, y: deckAt(x, z) };
  }
  const deep = (s.x1 - s.x0) / (s.ups - 1);
  // The nearest one, as measured from where on it the foot goes.
  const on = down ? 0.6 : 0.05 / Math.abs(deep);
  const i = Math.max(0, Math.min(s.ups - 2, Math.round((x - s.x0) / deep - on)));
  return { x: s.x0 + (i + on) * deep, y: s.from + ((i + 1) * (s.to - s.from)) / s.ups };
}
/** Railings along the edges of the decks. Those of the stairs run along both sides of them. */
export const RAILS: [x1: number, z1: number, x2: number, z2: number, y: number][] = [[-3.85, -2.3, -3.85, 0.85, DECKS.lounge], [3.95, -1.07, 3.95, 2.35, DECKS.cockpit]];

/** What nobody can walk through: middle, half as wide and half as deep. */
export const FURNITURE: Record<string, [x: number, z: number, w: number, d: number]> = {
  bar: [-5.25, -1.35, 0.95, 0.3],
  robot: [-5.25, -2.05, 0.95, 0.35],
  sofa: [-7.75, -1.98, 0.85, 0.32],
  table: [-8.2, -0.95, 0.36, 0.36],
  bed: [-7.75, 2.02, 0.88, 0.36],
  rack: [-6.55, 1.96, 0.28, 0.08],
  lockers: [-5.5, 2.1, 0.6, 0.24],
  guns: [-2.1, -2.3, 1.5, 0.15],
  bench: [0.3, -2.05, 0.9, 0.4],
  stools: [-5.4, -0.73, 0.16, 0.16],
  stool2: [-4.7, -0.73, 0.16, 0.16],
  stool3: [-6.1, -0.73, 0.16, 0.16],
  stool4: [0, -1.3, 0.16, 0.16],
  stool5: [0.7, -1.3, 0.16, 0.16],
  crate: [1.45, 2.02, 0.38, 0.38],
  crates: [-3.2, -0.55, 0.38, 0.38],
  radio: [6.35, 0.8, 0.52, 0.52],
  panel: [6.05, -1.85, 0.45, 0.12],
  console: [8.15, 0, 0.3, 1],
  seats: [7.15, 0, 0.35, 0.8],
};

/** Places to stand, and which way to look there: an angle, 0 along x and growing to the left. */
export const SOUTH = -Math.PI / 2;
export const NORTH = Math.PI / 2;
interface Place extends Spot {
  /** Which way to face, or null for whichever way they came. */
  yaw: number | null;
  /** Where one can go straight on to. */
  to: string[];
  /** What there is to sit on, one step away, and how high it is. */
  seat?: Seat;
}
export interface Seat extends Spot {
  high: number;
}
const at = (x: number, z: number, yaw: number | null, ...to: string[]): Place => ({ x, z, yaw, to });
const seat = (place: Place, x: number, z: number, high: number): Place => ({ ...place, seat: { x, z, high } });
/** The names with a number are the same place for a second, third and fourth player. */
export const PLACES = {
  tail: at(-7.6, 0.4, null, 'middle', 'airlock'),
  middle: at(-5.7, 0.35, null, 'top'),
  top: at(-4.3, 1.5, null, 'foot'),
  foot: at(-1.92, 1.5, null, 'floor'),
  floor: at(-1.3, 0.6, null, 'hall'),
  hall: at(1.05, 0.55, null, 'below', 'ready'),
  below: at(1.57, -0.9, null, 'step'),
  step: at(1.58, -1.62, null, 'landing'),
  landing: at(4.5, -1.62, null, 'deck'),
  deck: at(5.1, -0.75, null),
  ready: at(2.3, 0.95, 0),

  airlock: at(-8.35, 0.4, 0),
  door: at(2.75, 0.95, 0, 'ready'),
  door2: at(2.35, 0.3, 0, 'hall'),
  door3: at(2.35, 1.6, 0, 'hall'),
  door4: at(3.0, 1.65, 0, 'ready'),
  weapons: at(-2.1, -1.05, SOUTH, 'foot', 'floor'),
  weapons2: at(-1.05, -1.3, NORTH, 'floor'),
  weapons3: at(-3.05, -1.45, NORTH, 'weapons'),
  weapons4: at(-0.75, -0.75, 2.2, 'floor'),
  bench: seat(at(0.35, -1.09, NORTH, 'behind'), 0, -1.3, 0.56),
  bench2: seat(at(1.06, -1.09, NORTH, 'hall', 'below'), 0.7, -1.3, 0.56),
  bench3: at(-0.6, -1.3, NORTH, 'floor'),
  bench4: at(1.55, -0.6, 2.2, 'hall'),
  bar: seat(at(-5.05, -0.61, NORTH, 'aisle'), -5.4, -0.73, 0.62),
  bar2: seat(at(-4.35, -0.61, NORTH, 'aisle2'), -4.7, -0.73, 0.62),
  bar3: seat(at(-6.45, -0.61, NORTH, 'aisle3'), -6.1, -0.73, 0.62),
  bar4: at(-4.6, 0.05, NORTH, 'middle'),
  radio: at(5.46, 0.8, 0, 'deck'),
  radio2: at(6.35, 1.55, NORTH, 'aft'),
  radio3: at(6.35, 0.05, SOUTH, 'deck'),
  radio4: at(5.55, 1.45, 0.4, 'radio', 'aft'),
  rail: at(4.32, 0.3, Math.PI, 'deck', 'aft'),
  aft: at(5.1, 1.55, null, 'deck', 'radio'),
  panel: at(6.05, -1.3, NORTH, 'deck'),
  panel2: at(5.35, -1.35, 0.9, 'deck', 'landing'),
  panel3: at(6.75, -1.1, 2.4, 'deck'),
  panel4: at(5.35, -0.55, 0.6, 'deck'),

  // Up to a seat from behind, as the next one is close by.
  aisle: at(-5.05, -0.2, null, 'middle'),
  aisle2: at(-4.35, -0.2, null, 'middle'),
  aisle3: at(-6.45, -0.2, null, 'middle'),
  behind: at(0.35, -0.7, null, 'floor', 'hall'),

  // Only for passing the time.
  sofa: seat(at(-7.75, -1.42, SOUTH, 'couch'), -7.75, -1.78, 0.38),
  couch: at(-6.85, -0.6, null, 'tail', 'sofa', 'aisle3'),
  crate: seat(at(1.45, 1.22, NORTH, 'hall'), 1.45, 1.7, 0.64),
  window: at(4.75, 1.66, SOUTH, 'aft'),
  spar: at(-0.6, 0.7, -1.2, 'floor', 'hall'),
  admire: at(-1.35, -0.55, 2.1, 'floor'),
  outside: at(-4.7, 0.95, -0.35, 'middle', 'top'),
  bunk: seat(at(-7.75, 1.38, NORTH, 'tail', 'middle', 'rack'), -7.75, 1.84, 0.42),
  /** At the head of the bed, for whatever nobody lies down with. */
  rack: at(-6.55, 1.38, SOUTH, 'middle', 'bunk'),
} satisfies Record<string, Place>;
export type PlaceId = keyof typeof PLACES;
/** How high the shelf of the rack is that things stand on, how far from the middle on either side, and the hook between them. From where one stands at it. */
export const RACK = { shelf: 0.5, ahead: 0.56, aside: 0.17, hook: [0.49, 1.2, 0] as [number, number, number] };
export const placeOf = (id: PlaceId): Place => PLACES[id];

const ways = new Map<PlaceId, Set<PlaceId>>();
for (const [a, { to }] of Object.entries(PLACES) as [PlaceId, Place][]) for (const b of to as PlaceId[]) for (const [x, y] of [[a, b], [b, a]] as const) (ways.get(x) ?? ways.set(x, new Set()).get(x)!).add(y);
const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export const allWays = (): [PlaceId, PlaceId][] => [...ways].flatMap(([a, to]) => [...to].filter((b) => a < b).map((b): [PlaceId, PlaceId] => [a, b]));

/** How much room there is somewhere: less than nothing is too little. */
export function room(x: number, z: number): number {
  let near = Infinity;
  for (const [mx, mz, w, d] of Object.values(FURNITURE)) near = Math.min(near, Math.hypot(Math.max(0, Math.abs(x - mx) - w), Math.max(0, Math.abs(z - mz) - d)) - 0.36);
  for (const [x1, z1, x2, z2] of FENCES) {
    const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (z - z1) * (z2 - z1)) / ((x2 - x1) ** 2 + (z2 - z1) ** 2)));
    near = Math.min(near, Math.hypot(x - x1 - (x2 - x1) * t, z - z1 - (z2 - z1) * t) - 0.42);
  }
  return near;
}
/** What is as high as somebody's shoulders. */
const TALL = ['robot', 'rack', 'lockers', 'guns', 'radio', 'console'].map((id) => FURNITURE[id]!);
/** Whether there is room behind somebody for what they swing over their shoulder. */
export function behind(x: number, z: number, yaw: number): boolean {
  return [0.5, 0.75, 1].every((far) => [-0.3, 0, 0.3].every((aside) => {
    const [px, pz] = [x - Math.cos(yaw) * far + Math.sin(yaw) * aside, z + Math.sin(yaw) * far + Math.cos(yaw) * aside];
    return Math.abs(pz) < 2.25 && px > -8.75 && px < 8.4 && !TALL.some(([mx, mz, w, d]) => Math.abs(px - mx) < w && Math.abs(pz - mz) < d);
  }));
}
/** Whether they are past the bar and the workbench, which the end of an axe would hit on its way round. */
export const past = (x: number, z: number, by = 0.95): boolean => (['bar', 'bench'] as const).every((id) => { const [mx, mz, w, d] = FURNITURE[id]!; return Math.hypot(Math.max(0, Math.abs(x - mx) - w), Math.max(0, Math.abs(z - mz) - d)) > by; });
/** Whether somebody can go straight from one to the other without brushing against anything. Stairs are for walking up the middle of. */
export function direct(a: Spot, b: Spot): boolean {
  const long = far(a, b);
  const y = level(a.x, a.z);
  // Closer than that only to what they are standing next to anyway, and never closer still.
  const [first, last] = [Math.min(0, room(a.x, a.z)), Math.min(0, room(b.x, b.z))];
  for (let at = 0; at <= long; at += 0.06) {
    const [x, z] = [a.x + ((b.x - a.x) * at) / (long || 1), a.z + ((b.z - a.z) * at) / (long || 1)];
    if (stairsAt(x, z) || level(x, z) !== y || room(x, z) < Math.min(at < 0.3 ? first : 0, long - at < 0.3 ? last : 0) - 1e-6) return false;
  }
  return true;
}
/**
 * The same way without its corners: off in the direction they are looking, round every bend, and in facing the way they
 * are going to stand. Wherever there is no room for that it stays as it was.
 */
export function curved(from: Spot, yaw: number, way: Spot[], end: number | null): Spot[] {
  const all = [{ x: from.x, z: from.z }, ...way.map(({ x, z }) => ({ x, z }))];
  const ahead = (p: Spot, angle: number, much: number): Spot => ({ x: p.x + Math.cos(angle) * much, z: p.z - Math.sin(angle) * much });
  const angle = (a: Spot, b: Spot) => Math.atan2(a.z - b.z, b.x - a.x);
  const flat = (a: Spot, b: Spot) => !stairsAt(a.x, a.z) && !stairsAt(b.x, b.z);
  // Up from a seat, and off to where the way goes, instead of a few steps straight back first.
  if (all.length > 2 && far(all[0]!, all[1]!) < 0.6 && Math.cos(angle(all[0]!, all[1]!) - yaw) < -0.2 && flat(all[0]!, all[1]!)) {
    const [a, b, c] = [all[0]!, all[1]!, all[2]!];
    const tight = Math.min(0, room(a.x, a.z));
    const clear = (q: Spot) => {
      const long = far(a, q);
      for (let at = 0; at <= long; at += 0.04) {
        const [x, z] = [a.x + ((q.x - a.x) * at) / long, a.z + ((q.z - a.z) * at) / long];
        if (stairsAt(x, z) || level(x, z) !== level(a.x, a.z) || room(x, z) < Math.min(0, (tight - 0.03) * (1 - Math.max(0, at - 0.15) / 0.55)) - 1e-6) return false;
      }
      return true;
    };
    for (let much = Math.min(1, far(b, c) * 0.5); much > 0.1; much -= 0.05) {
      const q = { x: b.x + ((c.x - b.x) * much) / far(b, c), z: b.z + ((c.z - b.z) * much) / far(b, c) };
      if (!clear(q)) continue;
      all[1] = q;
      break;
    }
  }
  if (all.length > 1 && end !== null) {
    const [b, a] = [all.at(-1)!, all.at(-2)!];
    const much = Math.min(0.55, far(a, b) * 0.4);
    const p = ahead(b, end, -much);
    if (much > 0.12 && Math.cos(angle(a, b) - end) > -0.2 && Math.cos(angle(a, b) - end) < 0.98 && flat(a, b) && direct(a, p) && direct(p, b)) all.splice(-1, 0, p);
  }
  if (all.length > 1) {
    const [a, b] = [all[0]!, all[1]!];
    const much = Math.min(0.5, far(a, b) * 0.35);
    const p = ahead(a, yaw, much);
    if (much > 0.12 && Math.cos(angle(a, b) - yaw) > -0.2 && Math.cos(angle(a, b) - yaw) < 0.98 && flat(a, b) && direct(a, p) && direct(p, b)) all.splice(1, 0, p);
  }
  const out: Spot[] = [];
  for (let i = 1; i < all.length - 1; i++) {
    const [a, b, c] = [all[i - 1]!, all[i]!, all[i + 1]!];
    const [u, v] = [far(a, b), far(b, c)];
    let bend: Spot[] = [b];
    for (let r = Math.min(0.9, u * 0.5, v * 0.5); r > 0.06; r *= 0.7) {
      const p = { x: b.x + ((a.x - b.x) * r) / u, z: b.z + ((a.z - b.z) * r) / u };
      const q = { x: b.x + ((c.x - b.x) * r) / v, z: b.z + ((c.z - b.z) * r) / v };
      const round = Array.from({ length: 9 }, (_, k): Spot => {
        const t = k / 8;
        return { x: p.x * (1 - t) ** 2 + 2 * b.x * t * (1 - t) + q.x * t * t, z: p.z * (1 - t) ** 2 + 2 * b.z * t * (1 - t) + q.z * t * t };
      });
      // No closer to anything than the corner itself was.
      const least = Math.min(0, room(b.x, b.z)) - 1e-6;
      if (round.every((s) => !stairsAt(s.x, s.z) && level(s.x, s.z) === level(b.x, b.z) && room(s.x, s.z) >= least)) {
        bend = round;
        break;
      }
    }
    out.push(...bend);
  }
  return [...out, all.at(-1)!];
}
const level = (x: number, _z: number): number => (x < -3.75 ? DECKS.lounge : x >= 3.82 ? DECKS.cockpit : DECKS.armoury);
/** Everything with a railing on it. */
const FENCES = [...RAILS.map(([a, b, c, d]) => [a, b, c, d] as const), ...STAIRS.flatMap((s) => [[s.x0, s.z0, s.x1, s.z0], [s.x0, s.z1, s.x1, s.z1]] as const)];

/** The shortest way from where somebody is to one of the places, without the place they are at. */
export function wayTo(from: Spot, goal: PlaceId): Spot[] {
  // They may be between two places, so they start from either end of the nearest stretch.
  let start: PlaceId[] = [];
  let near = Infinity;
  for (const [a, b] of allWays()) {
    const [p, q] = [placeOf(a), placeOf(b)];
    const long = far(p, q) || 1;
    const k = Math.max(0, Math.min(1, ((from.x - p.x) * (q.x - p.x) + (from.z - p.z) * (q.z - p.z)) / (long * long)));
    const d = far(from, { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k });
    if (d < near - 1e-6) [near, start] = [d, [a, b]];
  }
  const cost = new Map<PlaceId, number>(start.map((s) => [s, far(from, placeOf(s))]));
  const back = new Map<PlaceId, PlaceId>();
  const open = new Set(start);
  while (open.size) {
    const now = [...open].reduce((a, b) => (cost.get(a)! <= cost.get(b)! ? a : b));
    open.delete(now);
    if (now === goal) break;
    for (const next of ways.get(now) ?? []) {
      const c = cost.get(now)! + far(placeOf(now), placeOf(next));
      if (c >= (cost.get(next) ?? Infinity) - 1e-9) continue;
      cost.set(next, c);
      back.set(next, now);
      open.add(next);
    }
  }
  const out: Spot[] = [];
  for (let p: PlaceId | undefined = goal; p; p = back.get(p)) out.unshift({ x: placeOf(p).x, z: placeOf(p).z });
  if (out.length > 1 && far(from, out[0]!) < 0.05) out.shift();
  // Straight across, wherever there is room.
  const way: Spot[] = [];
  for (let now = from, i = 0; i < out.length; i++) {
    for (let j = out.length - 1; j > i; j--) if (direct(now, out[j]!)) { i = j; break; }
    way.push((now = out[i]!));
  }
  return way;
}
export const lengthOf = (from: Spot, path: Spot[]): number => path.reduce((sum, p, i) => sum + far(i ? path[i - 1]! : from, p), 0);

/** Where somebody is off to. This is all that has to be known about another player. */
export type Errand = 'waiting' | 'armoury' | 'bench' | 'friends' | 'settings' | 'stats' | 'door' | 'gone';
const FOR: Record<Exclude<Errand, 'waiting'>, PlaceId[]> = {
  armoury: ['weapons', 'weapons2', 'weapons3', 'weapons4'],
  bench: ['bench', 'bench2', 'bench3', 'bench4'],
  friends: ['radio', 'radio2', 'radio3', 'radio4'],
  settings: ['panel', 'panel2', 'panel3', 'panel4'],
  stats: ['bar', 'bar2', 'bar3', 'bar4'],
  door: ['door', 'door2', 'door3', 'door4'],
  gone: ['airlock'],
};
export const IDLE: PlaceId[] = ['sofa', 'crate', 'window', 'rail', 'spar', 'admire', 'outside', 'floor', 'hall', 'bar', 'bunk', 'middle', 'weapons', 'bench'];
/** Where to go for that: the first place nobody else has. */
export function placeFor(errand: Errand, taken: ReadonlySet<PlaceId>, dice: () => number, not?: PlaceId): PlaceId {
  if (errand !== 'waiting') return FOR[errand].find((p) => !taken.has(p)) ?? FOR[errand][0]!;
  const free = IDLE.filter((p) => !taken.has(p) && p !== not);
  return free[Math.floor(dice() * free.length)] ?? 'floor';
}
