/** Somebody aboard. Goes where they are told, and finds something to do when nobody tells them anything. */
import { type BufferGeometry, Matrix4, Mesh, Object3D, Quaternion, type Material, Vector3 } from 'three';
import { PLAYER_BUILD } from '../render/body';
import { type Body, isLong, type Kind } from '../render/carry';
import { Gear, HUNG, type Spot as Put } from '../render/gear';
import { Pose } from '../render/pose';
import { realUnit } from '../render/real';
import { between, blend, fistOf, gone, type Numbers, restOf, type Side, skeletonOf, stand, type Stance } from '../render/rig';
import { type Act, ARMED, ARMS_OUT, type Beat, BUSY, CARRIED, DROPPED, EASY, type Hands, idles, type Kit, leansAt, leant, longOnes, SEATS, SHOWS, watch } from './acts';
import { DECKS, type Errand, floorAt, footing, lengthOf, placeFor, type PlaceId, placeOf, RACK, type Spot, behind, curved, stairsAt, wayTo } from './plan';

/** Tiles a second, just strolling. */
const STROLL = 1.25;
const soft = (k: number) => k * k * (3 - 2 * k);

interface Print extends Spot {
  y: number;
}
interface Foot {
  at: Print | null;
  to: Print | null;
  goal?: Print;
  up: boolean;
}
const SIDES = ['R', 'L'] as const;
const kindsOf = (kit: Kit): Record<Side, Kind> => ({ R: kit.gun, L: kit.melee });
/** On the way somewhere: takes everything off there, or puts it on again. */
type Stop = 'strip' | 'dress';
/** Bent over the shelf of the rack. For the right hand. */
const STOOPS: Body = [-0.1, 0.24, 0.05, 0.2, 0.15, 0, 0.03];
export class Mate {
  readonly body = new Object3D();
  readonly shadow: Mesh;
  private readonly model: Mesh;
  private readonly pose = new Pose(PLAYER_BUILD);
  /** What they carry about with them, and how it gets into their hands. */
  readonly gear: Gear;
  /** Where the body is, as `gear` wants to know. */
  private readonly here = new Matrix4();
  /** What has to be done at the rack before they go on, and where to from there. */
  private stop: Stop | null = null;
  /** How much of the way these steps are those of a staircase, from 0 to 1. */
  private steep = 0;
  /** Seconds since the last picture. */
  private dt = 0;
  x = -5.7;
  z = 0.35;
  yaw = SOUTH_WEST;
  errand: Errand = 'waiting';
  /** Where they stand, or are on their way to. */
  place: PlaceId = 'middle';
  private path: Spot[] = [];
  private speed = STROLL;
  private there: (() => void)[] = [];
  /** How far into a stride they are, from 0 to 1, and how long one is. */
  private stride = 0;
  private long = 1.05;
  /** How far past the nearest step the next foot would come down, had it not been moved there. */
  private early = 0;
  /** Where each foot was and where it is going, the right one first. */
  private readonly feet: [Foot, Foot] = [{ at: null, to: null, up: false }, { at: null, to: null, up: false }];
  /** How high they are: the floor, without its corners. */
  private high = floorAt(this.x, this.z);
  private held = 0;
  private act: Act | null = null;
  private since = 0;
  private last: Act | null = null;
  private waits = 0;
  private from: Numbers | null = null;
  private blend = 1;
  private shown: Numbers | null = null;
  private clock = 0;
  /** Another pose instead of everything else, such as arms out. */
  private hold: Stance | null = null;
  /** The seat they are on or about to take: how far it is from where they stand, and how much of the way they are, from 0 to 1. */
  private chair: { x: number; z: number; pose: Stance } | null = null;
  private sat = 0;
  /** Something to do as soon as they stand still. */
  private next: Act | null = null;

  constructor(private kit: Kit, shade: Material, shadeShape: BufferGeometry, private readonly dice: () => number, private readonly still: boolean) {
    this.model = new Mesh(realUnit('player', kit.melee, kit.gun), this.pose.material);
    this.model.receiveShadow = true;
    this.pose.held = true;
    this.shadow = new Mesh(shadeShape, shade);
    this.shadow.renderOrder = 1;
    this.gear = new Gear(kindsOf(kit));
    this.gear.grenades = kit.grenades;
    this.body.add(this.model, ...this.gear.meshes);
    this.put();
  }
  /** Its look, for what a hand holds. */
  set solid(m: Material) {
    this.gear.material = m;
  }
  get walking(): boolean {
    return this.path.length > 0 || !!this.stop;
  }
  get carried(): Kit {
    return this.kit;
  }

  /** One of the arms takes what is in that hand. It is full again as soon as something else is given. */
  lend(side: 'R' | 'L'): void {
    if (this.hold === ARMS_OUT) this.gear.lent[side] = true;
  }
  carry(kit: Kit): void {
    this.gear.lent.R = this.gear.lent.L = false;
    if (kit.melee !== this.kit.melee || kit.gun !== this.kit.gun) {
      this.model.geometry = realUnit('player', kit.melee, kit.gun);
      // Its joints may be elsewhere.
      this.from = this.shown = null;
      this.blend = 1;
    }
    this.kit = kit;
    this.gear.carry(kindsOf(kit));
    this.gear.grenades = kit.grenades;
  }

  /** Off they go. Done when they are there. `quick` is for somebody who is waiting to see it. */
  send(errand: Errand, taken: ReadonlySet<PlaceId>, quick = false): Promise<void> {
    if (errand === this.errand && errand !== 'waiting' && !this.walking) return Promise.resolve();
    this.errand = errand;
    this.place = placeFor(errand, taken, this.dice, this.place);
    // Off with one foot, and small steps at first.
    if (!this.path.length) [this.stride, this.long] = [0, 0.5];
    // Nobody goes to bed with all that on, or anywhere else without it.
    this.stop = this.errand === 'waiting' && this.place === 'bunk' ? 'strip' : this.bare ? 'dress' : null;
    this.head(this.stop ? 'rack' : this.place);
    this.pace = 0.35;
    this.ahead = null;
    const long = lengthOf(this, this.path) + (this.stop ? lengthOf(placeOf('rack'), wayTo(placeOf('rack'), this.place)) : 0);
    this.speed = quick ? Math.max(2.4, long / 2) : STROLL;
    this.gear.pace = quick ? 1.5 : 1;
    this.gear.lent.R = this.gear.lent.L = false;
    this.begin(null);
    this.hold = null;
    this.waits = 0;
    this.wandered = 0;
    for (const done of this.there.splice(0)) done();
    if (!long || (this.still && errand !== 'waiting')) this.arrive();
    if (!this.path.length) return Promise.resolve();
    return new Promise((done) => this.there.push(done));
  }
  private head(place: PlaceId): void {
    this.path = curved(this, this.yaw, wayTo(this, place), placeOf(place).yaw);
  }
  /** Something of theirs is at the rack. */
  private get bare(): boolean {
    return this.gear.belt === 'off' || SIDES.some((s) => this.racked[s]);
  }
  private readonly racked = { R: false, L: false };
  /** In through the airlock, which starts there, and on to wherever they like. */
  enter(x: number, z: number): Promise<void> {
    const errand = this.errand;
    this.errand = 'gone';
    Object.assign(this, { x, z, yaw: Math.PI });
    this.below = true;
    this.high = this.floor(x, z);
    this.chair = null;
    this.sat = 0;
    this.ahead = this.act = this.stop = null;
    this.slung();
    for (const f of this.feet) f.at = f.to = null;
    this.place = 'door';
    this.path = [];
    const there = this.send(errand === 'gone' ? 'waiting' : errand, new Set(), false);
    // Straight in first, whatever is next to the door or above it.
    this.path = [{ x: 3.1, z }, ...curved({ x: 3.1, z }, Math.PI, wayTo({ x: 3.1, z }, this.place), placeOf(this.place).yaw)];
    this.speed = 1.5;
    this.pace = 0.2;
    return there;
  }
  /** In the airlock, which is under the cockpit. */
  private below = false;
  private floor(x: number, z: number): number {
    return this.below && x > 3 ? DECKS.armoury : floorAt(x, z);
  }
  private step(x: number, z: number, down = false): { x: number; y: number } {
    return this.below && x > 3 ? { x, y: DECKS.armoury } : footing(x, z, down);
  }
  /** There at once. */
  arrive(): void {
    const { x, z, yaw } = placeOf(this.place);
    Object.assign(this, { x, z, yaw: yaw ?? this.yaw });
    this.path = [];
    this.below = false;
    this.high = floorAt(x, z);
    this.chair = null;
    this.settle();
    this.sat = this.chair ? 1 : 0;
    this.stop = null;
    if (leansAt(this.place)) this.place0 = this.place;
    this.put();
    this.slung();
    if (this.errand === 'waiting' && this.place === 'bunk') this.undressed();
    else for (const [i, s] of SIDES.entries()) if (this.wants?.[i]) this.gear.put(s, this.chair ? 'aside' : 'held', this.spot(s), this.here);
  }
  private slung(): void {
    for (const s of SIDES) {
      this.gear.put(s, 'slung', null, this.here);
      this.racked[s] = false;
    }
    this.gear.hang('on', RACK.hook, this.here);
  }
  /** Everything is at the rack. */
  private undressed(): void {
    const { x, z, yaw } = placeOf('rack');
    const there = new Matrix4().makeRotationY(yaw!).setPosition(x, floorAt(x, z), z);
    for (const s of SIDES) if (isLong(kindsOf(this.kit)[s])) {
      this.gear.put(s, 'aside', this.shelf(s), there);
      this.racked[s] = true;
    }
    this.gear.hang('off', RACK.hook, there);
  }
  /** On the shelf of the rack, point up. */
  private shelf(s: Side): Put {
    const m = s === 'R' ? 1 : -1;
    const tail = { sword: 0.182, axe: 0.34, shotgun: 0.32, dagger: 0, handgun: 0 }[kindsOf(this.kit)[s]];
    return { at: { p: [RACK.ahead, RACK.shelf + tail, RACK.aside * m], way: [0.05, 1, 0], edge: [-1, 0.05, 0] }, elbow: [-0.5, -0.8, 0.5], body: STOOPS, over: [-0.07, 0.08, 0], whole: true };
  }
  /** Beside the seat. */
  private spot(s: Side): Put | null {
    const at = leansAt(this.place0) ? leant(this.place0, kindsOf(this.kit)[s]) : null;
    return at && { at, elbow: [-0.4, 0.7, 0.6], body: [0, 0.2, 0.06, 0.25, 0.35, 0, 0], over: [0, 0.1, 0.02], whole: true };
  }
  private settle(): void {
    this.begin(this.ahead?.act ?? null);
    if (this.ahead) this.since = this.ahead.since;
    this.ahead = null;
    this.hold = this.errand === 'armoury' && this.place === 'weapons' ? ARMS_OUT : this.errand === 'door' ? ARMED : null;
    const { seat } = placeOf(this.place);
    const pose = SEATS[this.place];
    this.chair = seat && pose ? { x: seat.x - this.x, z: seat.z - this.z, pose } : null;
    for (const done of this.there.splice(0)) done();
  }
  /** What they need in their hands where they are going: to show it, or because they cannot sit with it on the back. */
  private get wants(): Hands | null {
    if ((this.errand === 'armoury' && this.place === 'weapons') || this.errand === 'door') return [true, true];
    const long = longOnes(this.kit);
    return this.errand === 'waiting' && leansAt(this.place) && (long[0] || long[1]) ? long : null;
  }
  /** At the rack. True once it is all done. */
  private attend(stop: Stop): boolean {
    const { gear } = this;
    const long = SIDES.filter((s) => isLong(gear.kinds[s]));
    if (stop === 'dress') {
      if (!gear.buckle('on', RACK.hook)) return false;
      const all = long.map((s) => gear.goal(s, 'slung', this.here));
      for (const [i, s] of long.entries()) if (all[i]) this.racked[s] = false;
      return all.every(Boolean);
    }
    const all = long.map((s) => {
      this.racked[s] = true;
      return gear.goal(s, 'aside', this.here, this.shelf(s));
    });
    return all.every(Boolean) && gear.buckle('off', RACK.hook);
  }
  /** Weapons off the back into the hands, down beside the seat, and all the way back. True while they are at it and have to stay as they are. */
  private shift(): boolean {
    const { gear, wants } = this;
    const seated = !!this.chair && this.sat === 1;
    const near = !this.stop && lengthOf(this, this.path) < this.speed * 1.3;
    let busy = false;
    for (const [i, s] of SIDES.entries()) {
      if (this.racked[s]) continue;
      const uses = (this.ahead?.act ?? this.act)?.uses?.[i];
      let where: 'slung' | 'held' | 'aside' = 'slung';
      if (this.walking && this.chair) where = gear.where[s] === 'slung' ? 'slung' : 'held';
      else if (wants?.[i] && near) where = this.chair && seated ? 'aside' : 'held';
      else if (uses && !this.over) where = 'held';
      // Nobody puts away what they need again in a moment, or swings it at a wall behind them.
      if (where === 'slung' && this.path.length && gear.where[s] === 'held' && (wants?.[i] || (this.stop === 'strip' && gear.whole[s]) || (isLong(gear.kinds[s]) && !this.roomy))) where = 'held';
      if (where === 'aside') this.place0 = this.place;
      // Whatever is put down goes with its holder, or that would be in the cushions.
      const done = gear.goal(s, where, this.here, where === 'aside' ? this.spot(s) : null, !!wants?.[i] && this.errand === 'waiting');
      // Nobody gets up or sits down before the hands are free for it.
      if (!done && (this.chair || wants?.[i]) && !(this.walking && !this.chair)) busy = true;
    }
    return busy;
  }
  /** Whether there is nothing behind them to swing anything at, here or where they get to meanwhile. */
  private get roomy(): boolean {
    let [x, z, yaw, left] = [this.x, this.z, this.yaw, this.speed * 1.3 / this.gear.pace];
    if (!behind(x, z, yaw)) return false;
    for (const p of this.path) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < 1e-3) continue;
      yaw = Math.atan2(z - p.z, p.x - x);
      for (let at = 0.3; at < Math.min(d, left); at += 0.3) if (!behind(x + ((p.x - x) * at) / d, z + ((p.z - z) * at) / d, yaw)) return false;
      if ((left -= d) < 0) break;
      [x, z] = [p.x, p.z];
    }
    return true;
  }
  /** Past the last beat of what they are doing, and only putting things away. */
  private get over(): boolean {
    return !!this.act && this.since > this.act.beats.at(-1)![0];
  }
  /** Where a dagger is that stands on a finger, falls off it, or lies there. False while it is in the hand or on the back. */
  private juggle({ balance }: Act, out: Matrix4): boolean {
    const t = this.since;
    const { from, to, falls } = balance!;
    if (t < from || t > (falls ? DROPPED.picked : to)) return false;
    const wobble = Math.min(1, (t - from) * 1.5) * (falls ? 1 + Math.max(0, t - to + 1) * 1.6 : 1);
    const lean = (at: number): [number, number] => [(Math.sin(at * 2.6) * 0.09 + Math.sin(at * 5.3) * 0.05) * wobble, (Math.cos(at * 2.1) * 0.08 + Math.sin(at * 4.4 + 1) * 0.05) * wobble];
    if (t <= to) {
      const [a, b] = lean(t);
      SPOT.set(...fistOf(this.shown!, 'R')).y += 0.045;
      this.stood.copy(SPOT);
      SPIN.setFromAxisAngle(AXIS.set(b, 0, -a).normalize(), Math.hypot(a, b)).multiply(UPWARDS);
      // The end of the handle is where it stands.
      SPOT.add(AXIS.set(0.11, 0, 0).applyQuaternion(SPIN));
      this.stands.copy(SPIN);
    } else {
      const fall = t - to;
      // Down on to the toe, a hop off it, and flat on the floor.
      const [toe, end] = [0.42, 0.75];
      if (fall < toe) {
        const k = fall / toe;
        SPOT.copy(this.stood).lerp(AXIS.set(0.2, 0.2, -0.12), k).setY(this.stood.y + 0.1 + (0.2 - this.stood.y - 0.1) * k * k);
      } else {
        const k = Math.min(1, (fall - toe) / (end - toe));
        SPOT.set(0.2 + 0.22 * k, 0.2 + (0.05 - 0.2) * k + Math.sin(k * Math.PI) * 0.1, -0.12 - 0.18 * k);
      }
      const k = Math.min(1, fall / end);
      FLAT.setFromAxisAngle(AXIS.set(0, 1, 0), 2.2).multiply(LYING);
      SPIN.copy(this.stands).slerp(FLAT, k);
    }
    out.compose(SPOT, SPIN, AXIS.set(1, 1, 1));
    return true;
  }
  private readonly stood = new Vector3();
  private readonly stands = new Quaternion();
  /** Up to speed in a moment, not at once. */
  private pace = 1;
  /** What they are going to do there. They know before they arrive, and the hands start a little early. */
  private ahead: { act: Act; since: number } | null = null;
  /** The seat they lean at, which is not where somebody is off to who has only just been told. */
  private place0: PlaceId = 'sofa';
  /** Something particular, now or once they are there. */
  play(act: Act): void {
    this.next = act;
  }
  /** Looks at their watch, if they are not in the middle of something. */
  wait(): boolean {
    if (this.errand !== 'waiting' || this.walking || this.act || (this.chair && this.sat < 1)) return false;
    this.play(watch(SEATS[this.place] ?? {}));
    return true;
  }
  private low = false;
  private begin(act: Act | null): void {
    this.low = !!this.act && !act && this.shown !== null && this.lying;
    this.act = act;
    this.since = begins(act);
    this.from = this.shown;
    this.blend = this.from ? 0 : 1;
  }

  /** `others` are the ones not to walk into. */
  tick(dt: number, others: Mate[]): void {
    const near = this.act?.wide ?? 0;
    this.crowd = others.map((o) => Math.hypot(o.x - this.x, o.z - this.z));
    // Somebody comes too close: down with it, at once.
    if (near && this.crowd.some((d) => d < near)) {
      this.begin(null);
    }
    this.dt = dt;
    this.clock += dt;
    // It only goes on once they have in their hands what they need for it.
    const { uses } = this.act ?? {};
    if (!uses || this.over || SIDES.every((s, i) => !uses[i] || this.gear.ready(s))) this.since += dt;
    // Nobody jumps out of bed.
    this.blend = Math.min(1, this.blend + dt * (this.low ? 1.4 : 4));
    if (this.blend === 1) this.low = false;
    const busy = !this.low && this.shift();
    if (this.stop && !this.path.length) {
      this.turn(placeOf('rack').yaw!, dt * 6);
      if (Math.cos(placeOf('rack').yaw! - this.yaw) > 0.97 && this.attend(this.stop)) {
        this.stop = null;
        [this.stride, this.long, this.pace] = [0, 0.5, 0.35];
        this.head(this.place);
        if (!this.path.length) this.settle();
      }
    } else if (this.path.length) {
      // First on their feet, then off.
      if (this.chair && !this.low && !busy) this.sat = Math.max(0, this.sat - dt * (this.speed > 1.8 ? 2.4 : 1.5));
      if (!this.sat) this.chair = null;
      if (!this.chair) this.walk(dt, others);
    } else {
      const { yaw } = placeOf(this.place);
      if (yaw !== null) this.turn(yaw, dt * 6);
      if (busy) {
        // One thing at a time.
      } else if (this.chair && this.sat < 1) {
        if (yaw === null || Math.cos(yaw - this.yaw) > 0.97) this.sat = Math.min(1, this.sat + dt * 1.5);
      } else this.pass(dt);
    }
    // On the way up the legs push one higher than the slope of the stairs.
    const s = this.path.length ? stairsAt(this.x, this.z) : undefined;
    if (this.x < 3) this.below = false;
    const goal = this.floor(this.x, this.z) + (s && Math.cos(this.yaw) * (s.x1 - s.x0) > 0 ? 0.14 * this.steep : 0);
    this.high += (goal - this.high) * (1 - Math.exp(-dt * 16));
    this.put();
    this.gear.tick(dt, this.here);
    this.show(dt);
    this.pose.update(this.clock * 1000, dt, this.x, this.z, this.yaw);
  }

  private walk(dt: number, others: Mate[]): void {
    const next = this.path[0]!;
    const off = Math.hypot(next.x - this.x, next.z - this.z) || 1;
    // Shorter steps already just before them.
    const stairs = stairsAt(this.x, this.z) ?? stairsAt(this.x + ((next.x - this.x) / off) * 0.45, this.z + ((next.z - this.z) / off) * 0.45);
    // One step of the stairs at a time, and no running there.
    const long = stairs ? (Math.abs(stairs.x1 - stairs.x0) / (stairs.ups - 1)) * 2 : this.speed > 1.8 ? 1.5 : 1.05;
    this.long += (long - this.long) * (1 - Math.exp(-dt * 12));
    this.steep += ((stairs ? 1 : 0) - this.steep) * (1 - Math.exp(-dt * 9));
    let go = Math.min(this.speed, stairs ? 1.9 : Infinity) * dt;
    const to = this.path[0]!;
    const heading = Math.atan2(to.z - this.z, to.x - this.x);
    // Lets somebody pass who is right in front, but not for ever.
    const blocked = others.some((o) => {
      const [x, z] = [o.x - this.x, o.z - this.z];
      const d = Math.hypot(x, z);
      return d < 0.62 && x * Math.cos(heading) + z * Math.sin(heading) > d * 0.5;
    });
    if (blocked && this.held < 1.2) {
      this.held += dt;
      return;
    }
    if (!blocked) this.held = Math.max(0, this.held - dt);
    // Turns round first and then goes, rather than backwards into what is behind.
    go *= Math.max(0.1, Math.min(1, Math.cos(-heading - this.yaw) * 1.3 + 0.1));
    // Off gently, and slower on the last bit.
    this.pace = Math.min(1, this.pace + dt * 2.5);
    const left = lengthOf(this, this.path);
    go *= this.pace * Math.min(1, 0.5 + left * 1.3);
    if (this.errand === 'waiting' && !this.still && !this.next) {
      if (!this.ahead && left < this.speed * 0.8 && !placeOf(this.place).seat && this.place !== 'weapons' && !this.stop && this.gear.still) {
        const act = this.idea();
        this.ahead = { act, since: begins(act) };
      } else if (this.ahead && !this.ahead.act.uses) this.ahead.since += dt;
    }
    while (go > 0 && this.path.length) {
      const p = this.path[0]!;
      const d = Math.hypot(p.x - this.x, p.z - this.z);
      // Already there counts as having got there, or this would never end.
      const k = d ? Math.min(1, go / d) : 1;
      this.x += (p.x - this.x) * k;
      this.z += (p.z - this.z) * k;
      // A little sooner or later, so that the feet come down where the steps are and not the other way round.
      this.stride = (this.stride + (Math.min(go, d) / this.long) * Math.max(0.65, Math.min(1.4, 1 - this.early * 3))) % 1;
      go -= d;
      if (k >= 1) this.path.shift();
    }
    this.turn(-heading, dt * 7);
    if (!this.path.length) {
      for (const f of this.feet) Object.assign(f, { at: null, up: false });
      if (!this.stop) this.settle();
    }
  }
  /** Flat on the bed, or nearly. */
  private get lying(): boolean {
    return !!this.act?.beats.some(([at, s], i, all) => s.fall && this.since > (all[i - 1]?.[0] ?? 0) && this.since < at + 0.6);
  }
  /** What they are doing that others have a part in, and for how long already. */
  doing(name: Act['name']): number | null {
    return !this.walking && this.act?.name === name ? this.since : null;
  }
  get prank(): number {
    return this.act?.prank ?? 0;
  }
  private turn(yaw: number, much: number): void {
    const by = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw));
    this.yaw += Math.sign(by) * Math.min(Math.abs(by), much * Math.max(0.25, Math.min(1, Math.abs(by) * 2)));
  }

  /** Finds something to do. */
  private pass(dt: number): void {
    if (this.next) {
      this.begin(this.next);
      this.next = null;
      return;
    }
    if (this.act) {
      if (this.over && this.gear.still && SIDES.every((s, i) => !this.act!.uses?.[i] || this.hold || this.gear.where[s] === 'slung')) {
        this.last = this.act;
        if (this.act.enough) this.wandered = 9;
        // Whatever comes next starts from here.
        this.begin(null);
        this.waits = 0.4 + this.dice() * 1.2;
      }
      return;
    }
    if ((this.hold && this.hold !== ARMS_OUT) || this.still) return;
    this.waits -= dt;
    if (this.waits > 0) return;
    this.begin(this.idea());
    this.wandered++;
  }
  private crowd: number[] = [];
  private idea(): Act {
    const busy = this.hold ? SHOWS : this.errand !== 'waiting' ? BUSY[this.place] : undefined;
    const all = busy ?? idles(this.errand === 'waiting' ? this.place : null, this.kit);
    // Never the same twice running.
    const fresh = all.filter((a) => a.beats !== this.last?.beats && !this.crowd.some((d) => d < (a.wide ?? 0)));
    const from = fresh.length ? fresh : all.filter((a) => !a.wide);
    const one = from[Math.floor(this.dice() * from.length)] ?? idles('hall', this.kit)[0]!;
    return one.slips && this.dice() < 0.22 ? one.slips : one;
  }
  /** How many things they have done since they got there. After a few they go somewhere else: see `ship.ts`. */
  wandered = 0;

  private put(): void {
    const over = this.chair ? soft(this.sat) : 0;
    const [x, z] = [this.x + (this.chair?.x ?? 0) * over, this.z + (this.chair?.z ?? 0) * over];
    this.body.position.set(x, this.high, z);
    this.body.rotation.y = this.yaw;
    this.here.makeRotationY(this.yaw).setPosition(x, this.high, z);
    // Small enough on the stairs to lie on one step.
    this.shadow.position.set(x, this.step(x, z).y + 0.02, z);
    this.shadow.scale.setScalar(stairsAt(this.x, this.z) ? 0.55 : 1);
  }

  private eyes = 0;
  /** Feet stay where they are put down, and on the stairs each goes on a step of its own. */
  private gait(): Stance {
    const { long } = this;
    const [fx, fz] = [Math.cos(this.yaw), -Math.sin(this.yaw)];
    const stairs = stairsAt(this.x, this.z);
    const down = !!stairs && fx * (stairs.x1 - stairs.x0) < 0;
    // So far along the way from here, round its corners and no further than its end.
    const along = (far: number): Spot => {
      let [at, to]: Spot[] = [this, this];
      for (const p of this.path) {
        [at, to] = [to!, p];
        const d = Math.hypot(to.x - at!.x, to.z - at!.z);
        if (d && d >= far) return { x: at!.x + ((to.x - at!.x) / d) * far, z: at!.z + ((to.z - at!.z) / d) * far };
        far -= d;
      }
      return to!;
    };
    const step = (i: 0 | 1): [number, number, number, number] => {
      const foot = this.feet[i];
      const p = (this.stride + i / 2) % 1;
      const up = p >= 0.5;
      const k = up ? (p - 0.5) * 2 : 1;
      const land = (much: number): Print => {
        const to = along(much);
        const [dx, dz] = [to.x - this.x, to.z - this.z];
        // Nothing is put down where they look while they still turn round.
        const ahead = Math.max(0, Math.min(1, 1.7 * Math.cos(Math.atan2(dz, dx) + this.yaw) - 0.5));
        const [x, z] = [this.x + dx * ahead, this.z + dz * ahead];
        const on = this.step(x, z, down);
        if (up) this.early = Math.abs(on.x - x) < 0.3 ? (on.x - x) * fx : 0;
        return { ...on, z };
      };
      // Sets off from where they stand.
      if (!foot.at) foot.at = foot.to = land(0);
      if (up) {
        const first = !foot.up;
        if (first) foot.at = foot.to!;
        const goal = k < 0.75 || first ? land((1.25 - p) * long) : foot.goal!;
        // It may change its mind on the way, but not all at once.
        const by = first ? 1 : 1 - Math.exp(-this.dt * 22);
        const was = foot.to!;
        foot.to = { x: was.x + (goal.x - was.x) * by, y: was.y + (goal.y - was.y) * by, z: was.z + (goal.z - was.z) * by };
        foot.goal = goal;
      }
      foot.up = up;
      const [a, b] = [foot.at, foot.to!];
      const on = soft(k);
      const [x, z] = [a.x + (b.x - a.x) * on - this.x, a.z + (b.z - a.z) * on - this.z];
      // Up a little sooner than forwards, over the edge of the step, and down a little later.
      const climb = soft(Math.max(0, Math.min(1, b.y > a.y ? k * 1.5 : k * 1.5 - 0.5)));
      const mix = (flat: number, steps: number) => flat + (steps - flat) * this.steep;
      const y = a.y + (b.y - a.y) * climb - this.high + (up ? Math.sin(k * Math.PI) * mix(0.13, 0.16) : 0);
      const much = mix(0.32, 0.6) * long;
      return [Math.max(-much, Math.min(much, x * fx + z * fz)), Math.max(mix(-0.2, -0.45), Math.min(mix(0.36, 0.5), y)), Math.max(-0.12, Math.min(0.12, z * fx - x * fz)), (up ? 0.5 * (1 - k) : Math.max(0, p - 0.34) * 3) * mix(1, 0.3)];
    };
    const [R, L] = [step(0), step(1)];
    const quick = this.speed > 1.8 && !stairsAt(this.x, this.z);
    const swing = (R[0] / long) * (this.speed > 1.8 ? 0.95 : 0.7);
    const bent = quick ? 0.13 : 0;
    const arm = (k: number, s: number): Stance['R'] => ({ p: [0.09 - k * 0.5, 0.68 + bent + Math.abs(k) * 0.12, 0.3 * s], way: [0.45 - k, -0.9 + bent * 4, 0], edge: [0.9, 0.45 - k, 0] });
    // Looks where they are about to go, before the rest of them turns there.
    const eyes = along(0.9);
    const off = Math.atan2(this.z - eyes.z, eyes.x - this.x) - this.yaw;
    this.eyes += (Math.max(-0.7, Math.min(0.7, -Math.atan2(Math.sin(off), Math.cos(off)))) - this.eyes) * (1 - Math.exp(-this.dt * 7));
    return { ...EASY, look: this.eyes, footR: R, footL: L, turn: (L[0] - R[0]) * 0.2, twist: (R[0] - L[0]) * 0.3, lean: quick ? 0.13 : 0.04, hip: [0, -0.02 - Math.abs(R[0]) * 0.12, 0], R: arm(swing, 1), L: arm(-swing, -1) };
  }

  /** On to the seat or off it, one foot after the other, and round the front of what is in the way. */
  private settling({ x, z, pose }: NonNullable<Mate['chair']>, stands: (s: Stance) => Numbers): Numbers {
    const [fx, fz] = [Math.cos(this.yaw), -Math.sin(this.yaw)];
    const [ahead, aside] = [x * fx + z * fz, z * fx - x * fz];
    const over = soft(this.sat);
    const foot = (end: Stance['footR'], from: number): NonNullable<Stance['footR']> => {
      const [ex = 0, ey = 0, ez = 0, toes = 0] = end ?? [];
      const k = soft(Math.max(0, Math.min(1, (this.sat - from) / 0.55)));
      const arc = Math.sin(k * Math.PI);
      return [(ahead + ex) * k - ahead * over + arc * Math.abs(aside) * 0.45, ey * k + arc * 0.09, (aside + ez) * k - aside * over, toes * k];
    };
    // The foot on the side of the seat goes first.
    const [r, l] = aside >= 0 ? [0, 0.45] : [0.45, 0];
    const feet = { footR: foot(pose.footR, r), footL: foot(pose.footL, l) };
    // Up over the edge first, if it is high.
    const [hx, hy, hz] = pose.hip ?? [0, 0, 0];
    const lift = Math.sin(this.sat * Math.PI) * Math.max(0, hy + 0.26) * 1.4;
    const [a, b] = [stands({ ...feet }), stands({ ...pose, ...feet, hip: [hx, hy + lift, hz] })];
    return between(a, b, soft(this.sat), new Float64Array(a));
  }

  private readonly slack = { R: 0, L: 0 };
  private show(dt: number): void {
    const sk = skeletonOf(this.model.geometry);
    const { rig } = this.pose;
    if (!sk || !rig) return;
    const rest = restOf(sk);
    const { gear } = this;
    const pose = (s: Stance) => stand(sk, rest, s === ARMED ? s : { ...EASY, ...elbows(s), ...s });
    const full = [gear.has('R'), gear.has('L')] as const;
    /** With both arms empty, and with them as they are when there is something in them: each arm is somewhere between the two. */
    const arms = (empty: Numbers, held: Numbers) => (full[0] || full[1] ? blend(empty, held, ...full) : empty);
    const dress = (s: Stance): Numbers => arms(pose(s), pose({ ...s, ...CARRIED, elbowR: undefined, elbowL: undefined }));
    let n: Numbers;
    const rests = this.chair?.pose ?? (this.errand === 'waiting' && !this.stop ? SEATS[this.place] : null) ?? EASY;
    const act = this.act;
    if (this.chair && (this.path.length || this.stop || this.sat < 1)) n = this.settling(this.chair, dress);
    else if (this.path.length && this.ahead && !this.ahead.act.uses) {
      const legs = this.gait();
      const { act, since } = this.ahead;
      // Only what does not get in the way of the legs.
      n = arms(sample(act.beats, since, (b) => pose({ ...legs, ...upper(b) }), pose(legs)), pose({ ...legs, ...CARRIED }));
    } else if (this.path.length) n = dress(this.gait());
    else if (act?.uses) n = arms(pose(this.hold ?? rests), sample(act.beats, this.since, pose, pose(act.beats[0]![1])));
    else if (act) n = sample(act.beats, this.since, pose, pose(this.hold ?? rests));
    else if (this.hold) n = arms(pose(EASY), pose(this.hold));
    else n = dress(rests);
    if (this.from && this.blend < 1) n = between(this.from, n, soft(this.blend), new Float64Array(n));
    n = gear.pose(sk, n, this.path.length ? 0.6 : 1);
    // Lets go of what is put away, and closes round it again just as it is drawn.
    const plays = act?.balance;
    const juggles = !!plays && this.since > plays.from && this.since < (plays.falls ? DROPPED.picked : plays.to);
    for (const s of SIDES) {
      const to = s === 'L' && juggles ? 1 : gear.loose(s);
      this.slack[s] += Math.max(-dt * 6, Math.min(dt * 6, to - this.slack[s]));
      rig.loose[s] = soft(this.slack[s]);
    }
    rig.calm = dt * 7;
    rig.set(sk, n);
    this.shown = new Float64Array(n);
    // What they hold is drawn by itself, wherever it is.
    for (const i of [15, 16]) rig.bones.value.fill(0, i * 12, i * 12 + 12);
    const off = gone(n);
    this.model.position.set(...off);
    gear.place(rig, off, this.here, plays ? (s, out) => s === 'L' && this.juggle(act!, out) : undefined);
    const [out, back] = (!this.walking && act?.grenade) || [0, 0];
    // Off the belt into the palm, and back on to it: always the same one.
    const k = back ? soft(Math.max(0, Math.min(1, (this.since - out) * 4, (back - this.since) * 4))) : 0;
    if (k > 0) {
      const [a, b] = [gear.bombs.R.matrix.elements, IN_HAND.copy(rig.holds.R).multiply(PALM).premultiply(OFF.makeTranslation(...off)).elements];
      for (let i = 0; i < 16; i++) a[i]! += (b[i]! - a[i]!) * k;
    }
  }

  dispose(): void {
    this.body.removeFromParent();
    this.shadow.removeFromParent();
    this.pose.material.dispose();
    this.pose.depth?.dispose();
  }
}
const SOUTH_WEST = -2.2;
const [AXIS, SPOT, SPIN, FLAT] = [new Vector3(), new Vector3(), new Quaternion(), new Quaternion()];
/** Flat on its side. */
const LYING = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
const UPWARDS = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2);
const upper = ({ R, L, elbowR, elbowL, empty, nod, look, tilt }: Stance): Stance => ({ ...(R && { R }), ...(L && { L }), ...(elbowR && { elbowR }), ...(elbowL && { elbowL }), ...(empty && { empty }), ...(nod && { nod }), ...(look && { look }), ...(tilt && { tilt }) });
const OFF = new Matrix4();
const IN_HAND = new Matrix4();
/** A grenade sits in the hand, not on it. */
const PALM = new Matrix4().makeScale(HUNG.size, HUNG.size, HUNG.size).multiply(new Matrix4().makeTranslation(0, -0.1, 0));
/** Where in an act they start: whoever has to fetch something for it first is ready for the first beat by then. */
const begins = (act: Act | null): number => (act?.uses ? act.beats[0]![0] - 0.4 : 0);
/** An arm that hangs has its elbow behind it, and one that is raised has it below. */
function elbows({ R, L }: Stance): Stance {
  const up = (y = 0) => soft(Math.max(0, Math.min(1, (y - 0.78) * 5)));
  const [r, l] = [up(R?.p?.[1]), up(L?.p?.[1])];
  return { elbowR: [-1 + 0.6 * r, -r, 0.35 + 0.15 * r], elbowL: [-1 + 0.6 * l, -l, -0.35 - 0.15 * l] };
}

function sample(beats: Beat[], t: number, pose: (s: Stance) => Numbers, first: Numbers): Numbers {
  const i = beats.findIndex(([at]) => at >= t);
  if (i < 0) return pose(beats.at(-1)![1]);
  const [at, s, flows] = beats[i]!;
  const [was, before] = i ? [beats[i - 1]![0], pose(beats[i - 1]![1])] : [0, first];
  const to = pose(s);
  const k = (t - was) / (at - was || 1);
  return between(before, to, flows ? k : soft(k), new Float64Array(to));
}
