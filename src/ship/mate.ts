/** Somebody aboard. Goes where they are told, and finds something to do when nobody tells them anything. */
import { type BufferGeometry, Matrix4, Mesh, Object3D, Quaternion, type Material, Vector3 } from 'three';
import { PLAYER_BUILD } from '../render/body';
import { Pose } from '../render/pose';
import { realUnit, realWeapon } from '../render/real';
import { between, emptied, fistOf, gone, type Numbers, restOf, skeletonOf, stand, type Stance } from '../render/rig';
import { type Act, ARMED, ARMS_OUT, BACK_L, BACK_R, type Beat, BUSY, carried, draw, DROPPED, EASY, FLIP, type Hands, HOLSTER, idles, type Kit, layDown, leansAt, leant, longOnes, pickUp, pull, putBack, SEATS, SHOWS, watch } from './acts';
import { holster, HUNG } from './set';
import { DECKS, type Errand, floorAt, footing, lengthOf, placeFor, type PlaceId, placeOf, type Spot, curved, stairsAt, wayTo } from './plan';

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
/** Weapons on the back or hip, in the hands, or leaning against a seat. */
type Load = 'slung' | 'held' | 'laid';
/** On the way from one of these to another. The hands change over at `flip`. */
interface Move { beats: Beat[]; since: number; flip: number; from: Load; to: Load }
export class Mate {
  readonly body = new Object3D();
  readonly shadow: Mesh;
  private readonly model: Mesh;
  private readonly pose = new Pose(PLAYER_BUILD);
  private readonly grenade: Mesh;
  /** What each hand holds, for while it is put away, and where that is as seen from the thigh or the chest. */
  private readonly worn: Record<'R' | 'L', { mesh: Mesh; bone: number; at: Matrix4 }>;
  private wornOn: BufferGeometry | null = null;
  /** Where they lean while somebody sits, as seen from the body. */
  private readonly laid = { R: new Matrix4(), L: new Matrix4(), gripR: new Matrix4(), gripL: new Matrix4(), on: '' };
  private readonly holster: Mesh;
  /** What hangs on the left of the belt. On the right it is `grenade`, which is also the one they take in their hand. */
  private readonly pouch: Mesh;
  private load: Load = 'slung';
  /** Which hands are full while the load is held or on its way. */
  private full: Hands = [false, false];
  private move: Move | null = null;
  /** A hand whose weapon is with one of the robot arms. */
  private readonly lent = { R: false, L: false };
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
    this.grenade = new Mesh(realWeapon('grenade'), undefined);
    this.grenade.matrixAutoUpdate = false;
    this.grenade.visible = false;
    const put = () => { const mesh = new Mesh(realWeapon('handgun'), undefined); mesh.matrixAutoUpdate = mesh.visible = false; return { mesh, bone: 1, at: new Matrix4() }; };
    this.worn = { R: put(), L: put() };
    [this.holster, this.pouch] = [new Mesh(holster(), undefined), new Mesh(realWeapon('grenade'), undefined)];
    this.holster.matrixAutoUpdate = this.pouch.matrixAutoUpdate = false;
    this.body.add(this.model, this.grenade, this.worn.R.mesh, this.worn.L.mesh, this.holster, this.pouch);
    this.put();
  }
  /** Its look, for what a hand holds. */
  set solid(m: Material) {
    this.grenade.material = this.holster.material = this.pouch.material = this.worn.R.mesh.material = this.worn.L.mesh.material = m;
  }
  get walking(): boolean {
    return this.path.length > 0;
  }
  get carried(): Kit {
    return this.kit;
  }

  /** One of the arms takes what is in that hand. It is full again as soon as something else is given. */
  lend(side: 'R' | 'L'): void {
    if (this.hold === ARMS_OUT) this.lent[side] = true;
  }
  carry(kit: Kit): void {
    this.lent.R = this.lent.L = false;
    if (kit.melee !== this.kit.melee || kit.gun !== this.kit.gun) {
      this.model.geometry = realUnit('player', kit.melee, kit.gun);
      // Its joints may be elsewhere.
      this.from = this.shown = null;
      this.blend = 1;
    }
    this.kit = kit;
  }

  /** Off they go. Done when they are there. `quick` is for somebody who is waiting to see it. */
  send(errand: Errand, taken: ReadonlySet<PlaceId>, quick = false): Promise<void> {
    if (errand === this.errand && errand !== 'waiting' && !this.walking) return Promise.resolve();
    this.errand = errand;
    this.place = placeFor(errand, taken, this.dice, this.place);
    // Off with one foot, and small steps at first.
    if (!this.path.length) [this.stride, this.long] = [0, 0.5];
    this.path = curved(this, this.yaw, wayTo(this, this.place), placeOf(this.place).yaw);
    this.pace = 0.35;
    this.ahead = null;
    const long = lengthOf(this, this.path);
    this.speed = quick ? Math.max(2.4, long / 2) : STROLL;
    // Whatever is in the hands goes back first, also in the middle of something.
    if (this.move) {
      this.load = this.move.since < this.move.flip ? this.move.from : this.move.to;
      this.move = null;
    } else if (this.load === 'slung' && this.shown) {
      const [r, l] = emptied(this.shown);
      this.full = [r === 0, l === 0];
      if (r === 0 || l === 0) this.load = 'held';
    }
    this.lent.R = this.lent.L = false;
    this.begin(null);
    this.hold = null;
    this.waits = 0;
    this.wandered = 0;
    for (const done of this.there.splice(0)) done();
    if (!long || (this.still && errand !== 'waiting')) this.arrive();
    if (!this.path.length) return Promise.resolve();
    return new Promise((done) => this.there.push(done));
  }
  /** In through the airlock, which starts there, and on to wherever they like. */
  enter(x: number, z: number): Promise<void> {
    const errand = this.errand;
    this.errand = 'gone';
    Object.assign(this, { x, z, yaw: Math.PI });
    this.below = true;
    this.high = this.floor(x, z);
    this.chair = null;
    this.sat = 0;
    this.move = this.ahead = this.act = null;
    this.full = [false, false];
    this.load = 'slung';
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
    this.move = null;
    this.full = this.wants ?? [false, false];
    this.load = !this.wants ? 'slung' : this.chair ? 'laid' : 'held';
  }
  private settle(): void {
    this.begin(this.ahead?.act ?? null);
    if (this.ahead) this.since = this.ahead.since;
    this.ahead = null;
    if (this.errand === 'door' && !this.still) this.next = draw(this.kit);
    this.hold = this.errand === 'armoury' && this.place === 'weapons' ? ARMS_OUT : this.errand === 'door' ? ARMED : null;
    const { seat } = placeOf(this.place);
    const pose = SEATS[this.place];
    this.chair = seat && pose ? { x: seat.x - this.x, z: seat.z - this.z, pose } : null;
    for (const done of this.there.splice(0)) done();
  }
  /** What they need in their hands where they are going: to show it, or because they cannot sit with it on the back. */
  private get wants(): Hands | null {
    if (this.errand === 'armoury' && this.place === 'weapons') return [true, true];
    const long = longOnes(this.kit);
    return this.errand === 'waiting' && leansAt(this.place) && (long[0] || long[1]) ? long : null;
  }
  private start(beats: Beat[], to: Load, flip = FLIP): void {
    this.move = { beats, since: 0, flip, from: this.load, to };
  }
  /** Weapons from the back into the hands, down beside the seat, and all the way back. True while they are at it and have to stay as they are. */
  private shift(dt: number): boolean {
    const { kit, wants, move } = this;
    if (move) {
      move.since += dt;
      if (move.since <= move.beats.at(-1)![0]) return !this.walking || this.sat > 0;
      this.load = move.to;
      this.move = null;
    }
    const seated = !!this.chair && this.sat === 1;
    // Nearly there with just what is needed there: it stays in the hands.
    const ready = !!wants && wants[0] === this.full[0] && wants[1] === this.full[1] && lengthOf(this, this.path) < this.speed * 1.6;
    if (this.walking) {
      if (seated && this.load === 'laid') this.start(pickUp(this.place0, kit, this.full), 'held', FLIP + 0.1);
      else if (!this.chair && this.load === 'held' && !ready) this.start(putBack(kit, this.full), 'slung');
    }
    if (!this.walking && !this.chair && !wants && this.load === 'held' && !this.move) this.start(putBack(kit, this.full), 'slung');
    if (this.load === 'slung' && !this.move && wants && this.sat === 0 && (!this.walking || !this.chair) && lengthOf(this, this.path) < this.speed * 0.95) {
      this.full = wants;
      this.start(pull(kit, wants, this.errand === 'armoury' ? ARMS_OUT : carried(wants)), 'held');
    }
    if (!this.walking && seated && this.load === 'held') {
      this.place0 = this.place;
      this.start(layDown(this.place, kit, this.full), 'laid', FLIP + 0.1);
    }
    return !!this.move && (!this.walking || this.sat > 0);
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
    this.since = 0;
    this.from = this.shown;
    this.blend = this.from ? 0 : 1;
  }

  /** `others` are the ones not to walk into. */
  tick(dt: number, others: Mate[]): void {
    const near = this.act?.wide ?? 0;
    this.crowd = others.map((o) => Math.hypot(o.x - this.x, o.z - this.z));
    // Somebody comes too close: down with it, at once.
    if (near && this.crowd.some((d) => d < near)) {
      const [, l] = this.shown ? emptied(this.shown) : [1, 1];
      this.begin(null);
      if (l === 0) [this.load, this.full] = ['held', [false, true]];
    }
    this.dt = dt;
    this.clock += dt;
    this.since += dt;
    // Nobody jumps out of bed.
    this.blend = Math.min(1, this.blend + dt * (this.low ? 1.4 : 4));
    if (this.blend === 1) this.low = false;
    const busy = !this.low && this.shift(dt);
    if (this.path.length) {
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
      if (!this.ahead && left < this.speed * 0.8 && !placeOf(this.place).seat && this.place !== 'weapons' && this.load === 'slung' && !this.move) this.ahead = { act: this.idea(), since: 0 };
      else if (this.ahead) this.ahead.since += dt;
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
      this.settle();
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
      if (this.since > this.act.beats.at(-1)![0]) {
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
    const { lent, move } = this;
    const full = (s: Stance): Stance => (lent.R || lent.L ? { ...s, empty: [lent.R ? 1 : s.empty?.[0] ?? 1, lent.L ? 1 : s.empty?.[1] ?? 1] } : s);
    const pose = (s: Stance) => stand(sk, rest, s === ARMED ? s : { ...EASY, ...elbows(s), ...full(s) });
    // Whatever the legs do, with the arms at something else.
    const dress = (s: Stance): Numbers => {
      const has = (load: Load): Stance => (load === 'held' ? { ...s, ...carried(this.full) } : s);
      return move ? sample(move.beats, move.since, (b) => pose({ ...s, ...b }), pose(has(move.from))) : pose(has(this.load));
    };
    let n: Numbers;
    const rests = this.hold ?? this.chair?.pose ?? (this.errand === 'waiting' ? SEATS[this.place] : null) ?? EASY;
    if (move && this.chair && this.sat === 1) n = sample(move.beats, move.since, pose, pose(move.from === 'held' ? { ...rests, ...carried(this.full) } : rests));
    else if (this.chair && (this.path.length || this.sat < 1)) n = this.settling(this.chair, dress);
    else if (this.path.length && this.ahead) {
      const legs = this.gait();
      const { act, since } = this.ahead;
      // Only what does not get in the way of the legs.
      n = sample(act.beats, since, (b) => pose({ ...legs, ...upper(b) }), pose(legs));
    } else if (this.path.length) n = dress(this.gait());
    else if (move) n = dress(EASY);
    else if (this.act) n = sample(this.act.beats, this.since, pose, pose(this.act.fresh ? EASY : rests));
    else n = pose(rests);
    if (this.from && this.blend < 1) n = between(this.from, n, soft(this.blend), new Float64Array(n));
    // Lets go of what is put away, and closes round it again just as it is drawn.
    const [r, l] = emptied(n);
    for (const [s, gone] of [['R', r], ['L', l]] as const) this.slack[s] = Math.max(0, Math.min(1, this.slack[s] + (gone === 1 ? dt : -dt) * 5));
    Object.assign(rig.loose, { R: soft(this.slack.R), L: soft(this.slack.L) });
    rig.calm = null;
    if (this.wornOn !== this.model.geometry) {
      // Just where the hands have them as they let go.
      this.wornOn = this.model.geometry;
      const loose = { ...rig.loose };
      Object.assign(rig.loose, { R: 0, L: 0 });
      const hip = this.kit.gun === 'handgun';
      rig.set(sk, pose({ ...BACK_L, ...(hip ? HOLSTER : BACK_R), empty: [0, 0] }));
      for (const s of ['R', 'L'] as const) {
        const it = this.worn[s];
        it.mesh.geometry = realWeapon(s === 'R' ? this.kit.gun : this.kit.melee);
        it.bone = s === 'R' && hip ? THIGH : CHEST;
        it.at.copy(boneOf(rig.bones.value, it.bone)).invert().multiply(rig.holds[s]);
        // Snug in the holster.
        if (it.bone === THIGH) it.at.elements[14]! -= 0.025;
      }
      Object.assign(rig.loose, loose);
    }
    const long = longOnes(this.kit);
    const down = this.load === 'laid' || (!!move && (move.from === 'laid' || move.to === 'laid'));
    if (down) {
      const spot = this.walking ? this.place0 : (this.place0 = this.place);
      const on = `${spot} ${this.kit.melee} ${this.kit.gun}`;
      if (this.laid.on !== on) {
        const loose = { ...rig.loose };
        Object.assign(rig.loose, { R: 0, L: 0 });
        const lies = leant(spot, this.kit, long);
        rig.set(sk, pose({ ...lies, empty: [0, 0] }));
        for (const s of ['R', 'L'] as const) {
          this.laid[`grip${s}`].copy(rig.holds[s]);
          const { p, way, edge } = lies[s] ?? {};
          if (!p || !way || !edge) continue;
          const [x, y] = [new Vector3(...way).normalize(), new Vector3(...edge).normalize()];
          this.laid[s].makeBasis(x, y, x.clone().cross(y)).setPosition(...p);
        }
        Object.assign(rig.loose, loose);
        this.laid.on = on;
      }
    }
    rig.calm = dt * 7;
    rig.set(sk, n);
    this.model.position.set(...gone(n));
    this.shown = new Float64Array(n);
    const [out, back] = (!this.walking && this.act?.grenade) || [0, 0];
    this.grenade.visible = this.kit.grenades;
    // Off the belt into the palm, and back on to it: always the same one.
    if (this.grenade.visible) {
      const k = soft(Math.max(0, Math.min(1, (this.since - out) * 4, (back - this.since) * 4)));
      const at = this.grenade.matrix.copy(boneOf(rig.bones.value, 0)).multiply(RIGHT_HIP);
      if (k > 0) {
        const [a, b] = [at.elements, IN_HAND.copy(rig.holds.R).multiply(PALM).elements];
        for (let i = 0; i < 16; i++) a[i]! += (b[i]! - a[i]!) * k;
      }
      at.premultiply(OFF.makeTranslation(...gone(n)));
    }
    for (const [s, gone1] of [['R', r], ['L', l]] as const) {
      const { mesh, bone, at } = this.worn[s];
      mesh.visible = gone1 === 1 && !lent[s];
      if (!mesh.visible) continue;
      if (s === 'L' && !this.walking && this.act?.balance && this.juggle(this.act, mesh.matrix)) continue;
      if (down && long[s === 'R' ? 0 : 1]) {
        // It settles as they let go, and tilts into the hand as they take it.
        const k = move ? soft(Math.max(0, Math.min(1, (move.to === 'laid' ? move.since - move.flip : move.flip - move.since) / 0.25))) : 1;
        const [a, b] = [this.laid[`grip${s}`].elements, this.laid[s].elements];
        for (let i = 0; i < 16; i++) mesh.matrix.elements[i] = a[i]! + (b[i]! - a[i]!) * k;
      }
      // Pulled up a little on the mattress, or it would be stuck in there.
      else mesh.matrix.copy(boneOf(rig.bones.value, bone)).multiply(OFF.makeTranslation(0, bone === CHEST && this.chair && SEATS.bunk === this.chair.pose ? 0.28 * soft(this.sat) : 0, 0)).multiply(at).premultiply(OFF.makeTranslation(...gone(n)));
    }
    this.holster.visible = this.kit.gun === 'handgun';
    this.holster.matrix.copy(boneOf(rig.bones.value, THIGH)).premultiply(OFF.makeTranslation(...gone(n)));
    this.pouch.visible = this.kit.grenades;
    this.pouch.matrix.copy(boneOf(rig.bones.value, 0)).multiply(LEFT_HIP).premultiply(OFF.makeTranslation(...gone(n)));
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
const [CHEST, THIGH] = [1, 9];
const [RIGHT_HIP, LEFT_HIP] = [1, -1].map((s) => new Matrix4().makeTranslation(HUNG.x, HUNG.y, HUNG.z * s).scale(new Vector3(HUNG.size, HUNG.size, HUNG.size))) as [Matrix4, Matrix4];
const IN_HAND = new Matrix4();
/** A grenade sits in the hand, not on it. */
const PALM = new Matrix4().makeScale(HUNG.size, HUNG.size, HUNG.size).multiply(new Matrix4().makeTranslation(0, -0.1, 0));
const boneOf = (b: Float32Array, i: number): Matrix4 => { const v = b.subarray(i * 12, i * 12 + 12); return new Matrix4().set(v[0]!, v[1]!, v[2]!, v[3]!, v[4]!, v[5]!, v[6]!, v[7]!, v[8]!, v[9]!, v[10]!, v[11]!, 0, 0, 0, 1); };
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
