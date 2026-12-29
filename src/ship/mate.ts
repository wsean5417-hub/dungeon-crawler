/** Somebody aboard. Goes where they are told, and finds something to do when nobody tells them anything. */
import { type BufferGeometry, Matrix4, Mesh, Object3D, Quaternion, type Material, Vector3 } from 'three';
import { type Handed, handless, openHanded, palmIn, PLAYER_BUILD, spread, spreading } from '../render/body';
import { atOnce, type Steps } from '../render/steps';
import { type Body, isLong, type Kind } from '../render/carry';
import { Gear, HUNG, type Spot as Put } from '../render/gear';
import { Pose } from '../render/pose';
import { realUnit } from '../render/real';
import { AT, between, blend, fistOf, gone, nudge, type Numbers, restOf, type Side, skeletonOf, type Skeleton, stand, type Stance, still, sway } from '../render/rig';
import { type Act, ARMED, ARMS_OUT, type Beat, BUSY, CARRIED, DROPPED, EASY, fits, type Hands, idles, type Kit, leansAt, leant, longOnes, SEATS, SHOWS, watch } from './acts';
import { Stride } from './stride';
import { DECKS, type Errand, floorAt, footing, lengthOf, placeFor, type PlaceId, placeOf, RACK, type Spot, behind, past, curved, stairsAt, wayTo } from './plan';

/** Tiles a second, just strolling. */
const STROLL = 1.25;
const soft = (k: number) => k * k * (3 - 2 * k);

const SIDES = ['R', 'L'] as const;
const kindsOf = (kit: Kit): Record<Side, Kind> => ({ R: kit.gun, L: kit.melee });
/** On the way somewhere: takes everything off there, or puts it on again. */
type Stop = 'strip' | 'dress';
/** Bent over the shelf of the rack. For the right hand. */
const STOOPS: Body = [-0.1, 0.24, 0.05, 0.2, 0.15, 0, 0.03];
/** How far ahead of the body a foot may be, at most, for that. */
const LEG_BACK = -0.12;
export class Mate {
  readonly body = new Object3D();
  readonly shadow: Mesh;
  private readonly model: Mesh;
  /** The left hand, while it is open or on the barrel of a gun, and the body without it. */
  private readonly palm: Mesh;
  private handed: Handed | null = null;
  /** Hands that let go of something, or are about to take it, and how far open they are. */
  private readonly fingers: Record<Side, Mesh>;
  private readonly open = { R: 0, L: 0 };
  /** Has what it is given, and closes round it. */
  private readonly shuts = { R: false, L: false };
  /** Hands that are still to be made, a little at a time. */
  private making: Steps | null = null;
  /** What came is not what went, and the hands go over to it in their own time. */
  private swaps = false;
  private readonly slips = { R: new Vector3(), L: new Vector3() };
  /** From 0 to 1, how far the left hand is on what the right one holds. */
  private helps = 0;
  private readonly pose = new Pose(PLAYER_BUILD);
  /** Where their feet go on the way they are on, and how far along it they are. */
  private steps: { way: Spot[]; plan: Stride; at: number; past: number } | null = null;
  /** Tiles a second just now. */
  private going = 0;
  /** What they carry about with them, and how it gets into their hands. */
  readonly gear: Gear;
  /** Where the body is, as `gear` wants to know. */
  private readonly here = new Matrix4();
  /** What has to be done at the rack before they go on, and where to from there. */
  private stop: Stop | null = null;
  /** How steep it is where they walk: 1 is up the stairs and -1 down them. */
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
  /** The same without what they do to get at their things, which goes on whatever else they are at. */
  private plain: Numbers | null = null;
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
    this.palm = new Mesh(undefined, this.pose.material);
    this.palm.receiveShadow = true;
    this.palm.frustumCulled = false;
    this.palm.visible = false;
    const finger = () => { const m = new Mesh(undefined, this.pose.material); m.receiveShadow = true; m.frustumCulled = m.visible = false; return m; };
    this.fingers = { R: finger(), L: finger() };
    this.pose.held = true;
    this.shadow = new Mesh(shadeShape, shade);
    this.shadow.renderOrder = 1;
    this.gear = new Gear(kindsOf(kit));
    this.gear.grenades = kit.grenades;
    this.body.add(this.model, this.palm, this.fingers.R, this.fingers.L, ...this.gear.meshes);
    this.unfold();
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

  /** One of the arms is off to fetch something: the hands for that are needed first, and soon. */
  expect(kit: Kit): void {
    this.making = this.hands(kit);
    this.hurry = true;
  }
  private hurry = false;
  /** One of the arms has what is in that hand, which opens. */
  release(side: Side): void {
    this.gear.lent[side] = this.hold === ARMS_OUT;
    this.shuts[side] = false;
  }
  /** That is gone, and the hand gets ready for what comes instead, the way it will hold that: `give` puts it there. */
  lend(side: Side, kit: Kit): void {
    const from = this.plain && new Float64Array(this.plain);
    const [old, had] = [this.kit, skeletonOf(this.model.geometry)!.arms];
    this.carry(kit, this.hold === ARMS_OUT);
    if (this.hold !== ARMS_OUT) return;
    this.gear.lent[side] = true;
    if (!this.still) for (const s of SIDES) atOnce(spreading(s, kit.melee, kit.gun));
    this.hurry = false;
    if (!from) return;
    // They stay where they are, although the new thing lies in them in another way.
    const { arms } = skeletonOf(this.model.geometry)!;
    for (const s of SIDES) {
      const at = new Matrix4().copy(had[s]!.grip!).invert().multiply(palmIn(s, old.melee, old.gun)).multiply(new Matrix4().copy(palmIn(s, kit.melee, kit.gun)).invert()).multiply(arms[s]!.grip!);
      const n = s === 'R' ? AT.R : AT.L;
      at.premultiply(new Matrix4().compose(HELD.fromArray(from, n), HELD_TURN.fromArray(from, n + 3), ONE)).decompose(HELD, HELD_TURN, SIZE);
      // The end of the arm is elsewhere in this hand: the arm stays, and the hand goes over to it.
      const end = (arm: NonNullable<typeof had.R>, hold: Matrix4) => new Vector3().copy(arm.to).applyMatrix4(new Matrix4().copy(arm.grip!).invert()).applyMatrix4(hold);
      const was = end(had[s]!, new Matrix4().compose(FROM.fromArray(from, n), FROM_TURN.fromArray(from, n + 3), ONE));
      const off = end(arms[s]!, at).sub(was);
      HELD.sub(off);
      this.slips[s].copy(off).applyQuaternion(FROM_TURN.copy(HELD_TURN).invert());
      HELD.toArray(from, n);
      HELD_TURN.toArray(from, n + 3);
    }
    [this.from, this.blend, this.swaps] = [from, 0, true];
  }
  /** It lies in that hand now, which closes round it. */
  close(side: Side): void {
    this.shuts[side] = true;
  }
  /** Which way things go out of that hand while it is open, in the world: past the ends of the fingers, on the side of the palm. */
  clear(side: Side): Vector3 {
    const { melee, gun } = this.kit;
    const palm = new Matrix4().copy(this.here).multiply(this.pose.rig!.bone(side === 'R' ? 5 : 8)).multiply(palmIn(side, melee, gun));
    // The stock of a long gun would come over the wrist.
    return (side === 'R' && gun === 'shotgun' ? new Vector3(0, 0.5, 0.86) : new Vector3(0, 0.85, 0.53)).transformDirection(palm);
  }
  give(): void {
    this.gear.lent.R = this.gear.lent.L = false;
  }
  /** Where that hand has what it holds, or where it would have what it waits for. */
  grip(side: Side): Matrix4 {
    return new Matrix4().copy(this.here).multiply(this.gear.items[side].matrix);
  }
  carry(kit: Kit, gently = false): void {
    this.gear.lent.R = this.gear.lent.L = this.shuts.R = this.shuts.L = false;
    if (kit.melee !== this.kit.melee || kit.gun !== this.kit.gun) {
      this.model.geometry = realUnit('player', kit.melee, kit.gun);
      this.palm.visible = false;
      this.helps = 0;
      this.unfold(kit);
      // What was at the rack was the other one, and this one comes with a holder on the body.
      for (const s of SIDES) if (kindsOf(kit)[s] !== kindsOf(this.kit)[s] && this.racked[s]) {
        this.racked[s] = false;
        this.gear.put(s, 'slung', null, this.here);
      }
      // Its joints may be elsewhere.
      this.from = this.shown = this.plain = this.lately = this.off = null;
      this.blend = 1;
    }
    this.kit = kit;
    this.gear.carry(kindsOf(kit), gently);
    this.making = null;
    this.gear.grenades = kit.grenades;
  }

  /** Off they go. Done when they are there. `quick` is for somebody who is waiting to see it. */
  send(errand: Errand, taken: ReadonlySet<PlaceId>, quick = false): Promise<void> {
    if (errand === this.errand && errand !== 'waiting' && !this.walking) return Promise.resolve();
    if (errand === 'armoury') this.making = null;
    this.errand = errand;
    this.place = placeFor(errand, taken, this.dice, this.place);
    // Off with one foot, and small steps at first.
    // Off gently.
    if (!this.path.length) this.going = 0;
    this.leaving ||= !this.path.length;
    // Nobody goes to bed with all that on, or anywhere else without it.
    this.stop = this.errand === 'waiting' && this.place === 'bunk' ? 'strip' : this.bare ? 'dress' : null;
    this.head(this.stop ? 'rack' : this.place);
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
  /** They have been told to go, but put away first what they have in their hands, and only then turn round. */
  private leaving = false;
  /** Something of theirs is at the rack. */
  private get bare(): boolean {
    return this.gear.unbelted || SIDES.some((s) => this.racked[s]);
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
    this.steps = null;
    this.place = 'door';
    this.path = [];
    this.leaving = false;
    const there = this.send(errand === 'gone' ? 'waiting' : errand, new Set(), false);
    // Straight in first, whatever is next to the door or above it.
    this.path = [{ x: 3.1, z }, ...curved({ x: 3.1, z }, Math.PI, wayTo({ x: 3.1, z }, this.place), placeOf(this.place).yaw)];
    this.speed = 1.5;
    this.going = 0;
    this.leaving = false;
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
    // Their feet are here as well, and not still where they came from.
    this.steps = null;
    this.leaving = false;
    this.below = false;
    this.high = floorAt(x, z);
    this.chair = null;
    this.settle();
    this.sat = this.chair ? 1 : 0;
    // And as they stand there: nothing swings up into it.
    this.from = this.plain = this.shown = this.off = this.lately = null;
    this.blend = 1;
    this.pose.rig?.forget();
    this.eyes = this.steep = 0;
    this.stop = null;
    if (leansAt(this.place)) this.place0 = this.place;
    this.put();
    this.slung();
    if (this.errand === 'waiting' && this.place === 'bunk') this.undressed();
    else for (const [i, s] of SIDES.entries()) if (this.wants?.[i]) this.gear.put(s, this.chair ? 'aside' : 'held', this.spot(s), this.here);
    for (const s of SIDES) this.slack[s] = this.gear.loose(s);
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
    // Whoever puts down a blade comes from outside and above with the elbow behind them, past the knees and the table.
    const how: Pick<Put, 'elbow' | 'over'> = s === 'R' ? { elbow: [0, 0.72, 0.12], over: [0, 0.1, 0.08] } : { elbow: [-1, 0, 0.3], over: [0.02, 0.18, -0.2] };
    return at && { at, ...how, body: [0, 0.2, 0.06, 0.25, 0.35, 0, 0], whole: true };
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
    const seated = !!this.chair && this.sat > 0.75;
    // Two of them take longer, and should be out before there is a seat right behind. Nothing starts next to the bar.
    const left = lengthOf(this, this.path) / this.speed;
    const clear = past(this.x, this.z, this.errand === 'armoury' ? 0.85 : 0.95);
    const soon = !clear ? 0.5 : wants?.[0] && wants[1] && this.roomy ? 2.2 : 1.3;
    const near = !this.stop && (left < soon || (left < 2.2 && gear.takes && (!this.path.length || clear)));
    let [busy, away] = [false, false];
    const spins = this.spins;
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
      // Nothing is taken or put away while they turn round.
      if (spins && where !== 'aside' && !gear.goes(s) && gear.where[s] !== 'aside') where = gear.where[s] as 'slung' | 'held';
      if (where === 'held' && gear.where[s] === 'slung' && !this.handy(s)) where = 'slung';
      // Whatever is put down goes with its holder, or that would be in the cushions.
      // It takes its holder along where both are put down, and else only until there is room to put it back.
      const whole = (!!wants?.[i] && this.errand === 'waiting') || this.stop === 'strip' || (isLong(gear.kinds[s]) && !!this.path.length && (!!this.chair || spins || !this.roomy));
      const done = gear.goal(s, where, this.here, where === 'aside' ? this.spot(s) : null, whole);
      if (!done && where === 'slung') away = true;
      // Nobody gets up or sits down before the hands are free for it.
      // Once it is nearly where they carry it, the legs begin, and so does the hand while they still settle.
      if (!done && (this.chair || wants?.[i]) && !(this.walking && !this.chair) && !(where === 'held' && gear.ready(s)) && !(this.sat < 1 && where === 'aside')) busy = true;
    }
    if (!away && !this.chair) this.leaving = false;
    return busy;
  }
  /** A dagger comes off the thigh as that leg goes back: while it swings forward, the wrist would have to fold up for it. */
  private handy(s: Side): boolean {
    const { gear, steps } = this;
    if (gear.kinds[s] !== 'dagger' || gear.goes(s) || !this.path.length || steps?.way !== this.path) return true;
    // Where that foot will be when the hand gets there.
    const at = steps.at + (this.going * 0.45) / gear.pace;
    if (at >= steps.plan.long) return true;
    const [{ x, z, yaw }, foot] = [steps.plan.place(at), steps.plan.feet(at)[1]!];
    return (foot.x - x) * Math.cos(yaw) - (foot.z - z) * Math.sin(yaw) < LEG_BACK;
  }
  /** Whether they are turning on the spot, on the way somewhere. */
  private get spins(): boolean {
    const { steps } = this;
    return !!this.path.length && steps?.way === this.path && steps.at > steps.plan.turn(steps.at) + 1e-6;
  }
  /** Whether there is nothing behind them to swing anything at, here or where they get to meanwhile. */
  private get roomy(): boolean {
    let [x, z, yaw, left] = [this.x, this.z, this.yaw, this.speed * 1.3 / this.gear.pace];
    if (!behind(x, z, yaw)) return false;
    if (this.leaving) return true;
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
    const end = falls ? DROPPED.picked : to;
    this.flies = false;
    if (t < from || t > end) return false;
    // Both hands have it for a moment, at either end of this.
    const own = soft(Math.min(1, (t - from) / BOTH_HOLD, (end - t) / BOTH_HOLD));
    out.decompose(HELD, HELD_TURN, AXIS);
    const wobble = Math.min(1, (t - from) * 1.5, falls ? 1 : (end - t) * 1.5) * (falls ? 1 + Math.max(0, t - to + 1) * 1.6 : 1);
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
      const [toe, rests] = [0.42, 0.75];
      if (fall < toe) {
        const k = fall / toe;
        SPOT.copy(this.stood).lerp(AXIS.set(0.26, 0.2, -0.13), k).setY(this.stood.y + 0.1 + (0.2 - this.stood.y - 0.1) * k * k);
      } else {
        const k = Math.min(1, (fall - toe) / (rests - toe));
        SPOT.set(0.26 + 0.16 * k, 0.2 + (0.05 - 0.2) * k + Math.sin(k * Math.PI) * 0.1, -0.13 - 0.17 * k);
      }
      const k = Math.min(1, fall / rests);
      FLAT.setFromAxisAngle(AXIS.set(0, 1, 0), 1).multiply(LYING);
      SPIN.copy(this.stands).slerp(FLAT, k);
    }
    this.flown.compose(HELD.lerp(SPOT, own), HELD_TURN.slerp(SPIN, own), AXIS.set(1, 1, 1));
    out.copy(this.flown);
    return (this.flies = true);
  }
  private readonly stood = new Vector3();
  private readonly stands = new Quaternion();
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
  /** How they stood when they were called off, and for how long they have been. */
  private off: Numbers | null = null;
  private offFor = 0;
  /** What stands on a finger or falls off it: whether there is something, where it was last, and how far that still is from the hand. */
  private flies = false;
  private readonly flown = new Matrix4();
  private catches = 0;
  /** Out of the air and into the hand: every time a bit of what is left of the way, wherever the hand is by now. */
  private catch(out: Matrix4): boolean {
    const [was, now] = [soft(1 - this.catches), soft(1 - Math.max(0, this.catches - this.dt / 0.4))];
    const k = was < 1 ? Math.min(1, (now - was) / (1 - was)) : 1;
    out.decompose(HELD, HELD_TURN, AXIS);
    this.flown.decompose(SPOT, SPIN, AXIS);
    this.flown.compose(SPOT.lerp(HELD, k), SPIN.slerp(HELD_TURN, k), AXIS.set(1, 1, 1));
    out.copy(this.flown);
    return true;
  }
  private begin(act: Act | null): void {
    this.low = !!this.act && !act && this.shown !== null && this.lying;
    // Called off in the middle of it: something in the air is caught first.
    this.catches = this.flies && this.shown ? 1 : 0;
    this.flies = false;
    this.off = act ? null : this.plain;
    if (this.off) this.lately = this.off;
    this.keeps.R = this.keeps.L = 0;
    this.offFor = 0;
    this.act = act;
    this.since = begins(act);
    // What a hand has just fetched it brings along.
    this.from = this.plain;
    if (this.from && this.shown) for (const s of SIDES) if (this.gear.goes(s) && !this.gear.stows(s)) this.from = still(this.from, this.shown, s);
    this.blend = this.from ? 0 : 1;
    this.swaps = false;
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
    this.blend = Math.min(1, this.blend + dt * (this.low ? 1.4 : this.swaps ? 2.2 : 4));
    if (this.blend === 1) this.low = false;
    const busy = !this.low && this.shift();
    if (this.stop && !this.path.length) {
      this.turn(placeOf('rack').yaw!, dt * 6);
      if (Math.cos(placeOf('rack').yaw! - this.yaw) > 0.97 && this.attend(this.stop)) {
        this.stop = null;
        this.going = 0;
        this.head(this.place);
        if (!this.path.length) this.settle();
      }
    } else if (this.path.length) {
      // First on their feet, then off.
      if (this.chair && !this.low && !busy) this.sat = Math.max(0, this.sat - dt * (this.speed > 1.8 ? 2.4 : 1.5));
      if (!this.sat) this.chair = null;
      if (!this.chair && !this.leaving) this.walk(dt, others);
    } else {
      const { yaw } = placeOf(this.place);
      if (yaw !== null) this.turn(yaw, dt * 6);
      if (busy) {
        // One thing at a time.
      } else if (this.chair && this.sat < 1) {
        if (yaw === null || Math.cos(yaw - this.yaw) > 0.97) this.sat = Math.min(1, this.sat + dt * 1.5);
      } else this.pass(dt);
    }
    if (this.x < 3) this.below = false;
    // As high as the legs hold them, and on the floor once they stand.
    if (!this.steps || !this.path.length) this.high += (this.floor(this.x, this.z) - this.high) * (1 - Math.exp(-dt * 16));
    this.put();
    this.gear.tick(dt, this.here);
    this.show(dt);
    this.pose.update(this.clock * 1000, dt, this.x, this.z, this.yaw);
  }

  private walk(dt: number, others: Mate[]): void {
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
    const steps = this.stepping();
    const { plan } = steps;
    const quick = this.speed > 1.8;
    const left = lengthOf(this, this.path);
    // Never more steps in a second than legs can do, up to speed in a moment, and slower on the last bit.
    const slope = plan.slope(steps.at);
    const round = plan.place(steps.at).turns;
    const most = round ? plan.step(steps.at) * (quick ? 5 : 4) : Math.abs(slope) > 0.2 ? plan.step(steps.at) * (quick ? 4 : 2.5) : Infinity;
    let want = Math.min(this.speed, most) * (round ? 1 : Math.min(1, 0.5 + left * 1.3));
    // Rather a little slower than standing there afterwards until the hands are done.
    if (quick && !round && this.errand === 'armoury' && this.gear.takes) want = Math.min(want, Math.max(0.75, left / Math.max(0.1, this.gear.needs)));
    // Both hands are done before they turn on the spot.
    const turn = plan.turn(steps.at);
    const waits = turn >= steps.at && !this.gear.still;
    if (waits) want = Math.min(want, (turn - steps.at) * 4);
    this.going += (want - this.going) * (1 - Math.exp(-dt * (want < this.going ? 14 : 7)));
    const go = this.going * dt;
    this.steep += (slope - this.steep) * (1 - Math.exp(-dt * 7));
    if (this.errand === 'waiting' && !this.still && !this.next) {
      if (!this.ahead && left < this.speed * 0.8 && !placeOf(this.place).seat && this.place !== 'weapons' && !this.stop && this.gear.still && turn === Infinity && Math.abs(Math.sin((plan.facing - this.yaw) / 2)) < 1e-4) {
        const act = this.idea();
        this.ahead = { act, since: begins(act) };
      } else if (this.ahead && !this.ahead.act.uses) this.ahead.since += dt;
    }
    steps.at = Math.min(waits ? turn : plan.long, steps.at + go);
    const { x, z, yaw, past, turns } = plan.place(steps.at);
    this.x = x;
    this.z = z;
    this.turn(yaw, turns ? dt * 14 : dt * 7);
    this.high = plan.high(steps.at);
    // They are not there before they face the right way, so nothing else begins until then.
    if (steps.at === plan.long && Math.abs(Math.sin((yaw - this.yaw) / 2)) > 1e-4) return;
    this.path.splice(0, past - steps.past);
    steps.past = past;
    if (!this.path.length) {
      this.steps = null;
      if (!this.stop) this.settle();
    }
  }
  /** The steps of the way they are on. Anew as soon as it is another one, from wherever the feet are. */
  private stepping(): NonNullable<Mate['steps']> {
    const { steps } = this;
    if (steps?.way === this.path) return steps;
    const feet = steps?.plan.feet(steps.at).map((f, i) => ({ print: { x: f.x, y: f.y, z: f.z }, side: i as 0 | 1, up: f.up }));
    // The one in the air goes on.
    feet?.sort((a, b) => +b.up - +a.up);
    const way = [{ x: this.x, z: this.z }, ...this.path];
    const plan = new Stride(way, this.yaw, placeOf(this.stop ? 'rack' : this.place).yaw, (x, z) => this.floor(x, z), this.high, this.speed > 1.8, feet);
    return (this.steps = { way: this.path, plan, at: 0, past: 0 });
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
  /** Feet stay where they are put down: see `stride.ts`. */
  private gait(): Stance {
    const [fx, fz] = [Math.cos(this.yaw), -Math.sin(this.yaw)];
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
    const steps = this.stepping();
    const [R, L] = steps.plan.feet(steps.at).map((f, i): [number, number, number, number] => {
      const [x, z] = [f.x - this.x, f.z - this.z];
      return [x * fx + z * fz, f.y - this.high, z * fx - x * fz - (i ? -0.1 : 0.1), f.toes];
    }) as [[number, number, number, number], [number, number, number, number]];
    const quick = this.speed > 1.8 && Math.abs(this.steep) < 0.3;
    const swing = ((R[0] - L[0]) / 4 / steps.plan.pace) * (quick ? 0.95 : 0.7);
    const bent = quick ? 0.13 : 0;
    const arm = (k: number, s: number): Stance['R'] => ({ p: [0.09 - k * 0.5, 0.68 + bent + Math.abs(k) * 0.12, 0.3 * s], way: [0.45 - k, -0.9 + bent * 4, 0], edge: [0.9, 0.45 - k, 0] });
    // Looks where they are about to go, before the rest of them turns there.
    const eyes = along(0.9);
    const off = Math.atan2(this.z - eyes.z, eyes.x - this.x) - this.yaw;
    this.eyes += (Math.max(-0.7, Math.min(0.7, -Math.atan2(Math.sin(off), Math.cos(off)))) - this.eyes) * (1 - Math.exp(-this.dt * 7));
    // Into the stairs on the way up, and a glance at them on the way down.
    const lean = (quick ? 0.13 : 0.04) + Math.max(0, this.steep) * 0.1 + Math.min(0, this.steep) * 0.02;
    return { ...EASY, look: this.eyes, nod: Math.abs(this.steep) * 0.16, footR: R, footL: L, turn: (L[0] - R[0]) * 0.2, twist: (R[0] - L[0]) * 0.3, lean, hip: [0, -0.02, 0], R: arm(swing, 1), L: arm(-swing, -1) };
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

  /** From 0 to 1, how far the arms are on their way to `ARMS_OUT` while the legs still walk. */
  private offers = 0;
  /** Where the hands were when they were told to put things away, and how much each of them still is. */
  private lately: Numbers | null = null;
  private readonly keeps = { R: 0, L: 0 };
  /** From 0 to 1, how much of its own the body does by itself. */
  private lives = 0;
  /**
   * The chest fills, and the weight shifts from foot to foot. Not in the drawing of the body, as with everybody else (see `pose.ts`):
   * what they hold and what hangs on them is drawn by itself, and would stay behind.
   */
  private breathe(sk: Skeleton, n: Numbers): Numbers {
    const t = this.clock;
    const moves = this.path.length > 0 || (!!this.chair && this.sat < 1);
    this.lives += ((moves || this.stop || (this.act?.uses && !this.hold) ? 0.1 : 1) - this.lives) * (1 - Math.exp(-this.dt * 3));
    const k = this.lives;
    // Hands that rest on something stay there.
    const rests = !!this.chair || this.errand === 'friends' || this.errand === 'settings' || this.errand === 'stats' || (!this.path.length && !!SEATS[this.place]);
    const lies = this.lying ? 0.3 : this.chair ? 0.6 : 1;
    const out = sway(sk, n, { lean: Math.sin(t * 0.8) * 0.022 * k * lies, side: Math.sin(t * 0.55) * 0.018 * k * lies, twist: Math.sin(t * 0.7) * 0.05 * k * lies, low: rests ? 0 : (1 - Math.sin(t * 1.9)) * 0.005 * k });
    for (const s of SIDES) {
      if (rests) out.set(still(out, n, s));
      else nudge(out, s, [0, Math.sin(t * 1.9 - 1) * 0.009 * k, 0]);
    }
    return out;
  }

  private readonly slack = { R: 0, L: 0 };
  /** How much the trunk goes along with a hand that gets at something: less on the way somewhere. */
  private sways = 1;
  private show(dt: number): void {
    const sk = skeletonOf(this.model.geometry);
    const { rig } = this.pose;
    if (!sk || !rig) return;
    const rest = restOf(sk);
    const { gear } = this;
    const pose = (s: Stance) => stand(sk, rest, s === ARMED ? fits(s, this.kit) : { ...EASY, ...elbows(s), ...fits(s, this.kit) });
    const full = [gear.has('R'), gear.has('L')] as const;
    /** With both arms empty, and with them as they are when there is something in them: each arm is somewhere between the two. */
    const arms = (empty: Numbers, held: Numbers, [r, l]: readonly [number, number] = full) => (r || l ? blend(empty, held, r, l) : empty);
    const dress = (s: Stance): Numbers => arms(pose(s), pose({ ...s, ...CARRIED, elbowR: undefined, elbowL: undefined }));
    let n: Numbers;
    const rests = this.chair?.pose ?? (this.errand === 'waiting' && !this.stop ? SEATS[this.place] : null) ?? EASY;
    const act = this.act;
    if (!this.path.length) this.offers = 0;
    if (this.chair && (this.path.length || this.stop || this.sat < 1)) n = this.settling(this.chair, dress);
    else if (this.path.length && this.ahead && !this.ahead.act.uses) {
      const legs = this.gait();
      const { act, since } = this.ahead;
      // Only what does not get in the way of the legs.
      n = arms(sample(act.beats, since, (b) => pose({ ...legs, ...upper(b) }), pose(legs)), pose({ ...legs, ...CARRIED }));
    } else if (this.path.length) {
      const legs = this.gait();
      n = dress(legs);
      // Holds everything out already on the last bit of the way to where it is shown.
      const near = this.errand === 'armoury' && this.place === 'weapons' && gear.ready('R') && gear.ready('L') && lengthOf(this, this.path) < 0.6;
      this.offers = Math.max(0, Math.min(1, this.offers + (near ? dt : -dt) * 2.2));
      if (this.offers) {
        const { R, L, elbowR, elbowL } = ARMS_OUT;
        n = between(n, pose({ ...legs, R, L, elbowR, elbowL }), soft(this.offers), new Float64Array(n));
      }
    }
    else if (act?.uses) {
      // A hand that has nothing to fetch joins in as soon as the other one is ready.
      const both = Math.max(...full.map((k, i) => (act.uses![i] ? k : 0)));
      n = arms(pose(this.hold ?? rests), sample(act.beats, this.since, pose, pose(act.beats[0]![1])), full.map((k, i) => (act.uses![i] ? k : Math.max(k, both))) as [number, number]);
    }
    else if (act) n = sample(act.beats, this.since, pose, pose(this.hold ?? rests));
    else if (this.hold) n = arms(pose(EASY), pose(this.hold));
    else n = dress(rests);
    if (this.from && this.blend < 1) n = between(this.from, n, soft(this.blend), new Float64Array(n));
    // An arm goes from where it was straight to where it puts things away, and does not begin to hang first: that would be the other way round the wrist.
    this.offFor += dt;
    if (this.offFor > 0.8 || (this.offFor > 0.1 && !SIDES.some((s) => gear.stows(s)))) this.off = null;
    // And if one hand is before the other, that one waits as it is.
    const kept = SIDES.map((s) => {
      const stays = !!this.off && (gear.stows(s) || (this.leaving && gear.where[s] === 'held' && !gear.goes(s)));
      return (this.keeps[s] = stays ? 1 : Math.max(0, this.keeps[s] - dt * 5));
    });
    if (this.lately && (kept[0] || kept[1])) n = blend(n, still(still(n, this.lately, 'R'), this.lately, 'L'), soft(kept[0]!), soft(kept[1]!));
    this.plain = n;
    this.sways += Math.max(-dt, Math.min(dt, (this.path.length ? 0.6 : 1) - this.sways));
    n = gear.pose(sk, this.breathe(sk, n), this.sways);
    // Lets go of what is put away, and closes round it again just as it is drawn.
    const plays = act?.balance;
    const juggles = !!plays && this.since > plays.from + BOTH_HOLD && this.since < (plays.falls ? DROPPED.picked : plays.to) - BOTH_HOLD * 1.5;
    for (const s of SIDES) {
      const to = s === 'L' && juggles ? 1 : gear.loose(s);
      this.slack[s] += Math.max(-dt * 6, Math.min(dt * 6, to - this.slack[s]));
      rig.loose[s] = soft(this.slack[s]);
    }
    const swaps = this.swaps && this.blend < 1;
    for (const s of SIDES) rig.slips[s].copy(this.slips[s]).multiplyScalar(swaps ? 1 - soft(this.blend) : 0);
    rig.calm = dt * (this.swaps ? 3.5 : 7);
    rig.limp.value = 1;
    this.help(dt);
    this.spreads(dt);
    rig.set(sk, n);
    this.shown = new Float64Array(n);
    // What they hold is drawn by itself, wherever it is.
    for (const i of [15, 16]) rig.bones.value.fill(0, i * 12, i * 12 + 12);
    const off = gone(n);
    this.model.position.set(...off);
    for (const hand of [this.palm, this.fingers.R, this.fingers.L]) hand.position.copy(this.model.position);
    gear.place(rig, off, this.here, plays ? (s, out) => s === 'L' && this.juggle(act!, out) : this.catches ? (s, out) => s === 'L' && this.catch(out) : undefined);
    if (this.catches) this.catches = Math.max(0, this.catches - dt / 0.4);
    const [out, back] = (!this.walking && act?.grenade) || [0, 0];
    // Off the belt into the palm, and back on to it: always the same one.
    const k = back ? soft(Math.max(0, Math.min(1, (this.since - out) * 4, (back - this.since) * 4))) : 0;
    if (k > 0) {
      const [a, b] = [gear.bombs.R.matrix.elements, IN_HAND.copy(rig.holds.R).multiply(PALM).premultiply(OFF.makeTranslation(...off)).elements];
      for (let i = 0; i < 16; i++) a[i]! += (b[i]! - a[i]!) * k;
    }
  }

  /** The hand that goes under a long gun, made together with everything else, so that nothing stops when it is needed. */
  private unfold({ melee, gun } = this.kit): void {
    this.handed = gun === 'shotgun' && !this.still ? openHanded(melee, gun) : null;
  }
  /** A long gun is for two hands, whenever the left one has nothing else to do. */
  private help(dt: number): void {
    const { gear, act, kit } = this;
    const { helps } = this.pose.rig!;
    const holds = kit.gun === 'shotgun' && !!act?.uses?.[0] && !act.uses[1] && !this.over && gear.ready('R') && gear.where.L === 'slung' && !gear.goes('L');
    this.helps = Math.max(0, Math.min(1, this.helps + (holds ? dt : -dt) / 0.5));
    const { handed } = this;
    helps.much = handed ? soft(this.helps) : 0;
    this.palm.visible = false;
    if (!handed) return;
    helps.at.copy(handed.at);
    // It opens on the way there, and is right round it when it gets there.
    const open = Math.round(Math.min(1, helps.much * 1.3) * handed.hands.length);
    this.palm.visible = open > 0;
    if (open) this.palm.geometry = handed.hands[open - 1]!;
  }
  /** Fingers open for whatever comes into a hand or leaves it, and close round it. */
  private spreads(dt: number): void {
    const { kit: { melee, gun }, gear } = this;
    if (!this.still) this.make();
    let without = this.palm.visible ? 'L' : '';
    for (const s of SIDES) {
      const to = gear.lent[s] ? (this.shuts[s] ? 0 : 1) : gear.opens(s);
      this.open[s] += Math.max(-dt * 8, Math.min(dt * 8, to - this.open[s]));
      const hands = spread(s, melee, gun);
      const k = hands ? Math.round(this.open[s] * hands.length) : 0;
      const shown = k > 0 && !(s === 'L' && this.palm.visible);
      this.fingers[s].visible = shown;
      if (!shown) continue;
      this.fingers[s].geometry = hands![k - 1]!;
      without = s + without;
    }
    this.model.geometry = without ? handless(melee, gun, without === 'LR' ? 'RL' : (without as 'R' | 'L')) : realUnit('player', melee, gun);
  }
  /** The hands for what they have, and then, for whoever is at the armoury, those for everything else. */
  private make(): void {
    this.making ??= this.hands();
    const until = performance.now() + (this.hurry ? 5 : 1.5);
    while (performance.now() < until) if (this.making.next().done) return;
  }
  private *hands({ melee, gun } = this.kit): Steps {
    yield* spreading('L', melee, gun);
    yield* spreading('R', melee, gun);
    if (this.errand !== 'armoury') return;
    for (const kind of ['sword', 'dagger', 'axe'] as const) yield* spreading('L', kind, gun);
    for (const kind of ['handgun', 'shotgun'] as const) yield* spreading('R', melee, kind);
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
/** Where the hand has what it is about to let go of, or has just taken. */
const [HELD, HELD_TURN] = [new Vector3(), new Quaternion()];
const [FROM, FROM_TURN] = [new Vector3(), new Quaternion()];
const [ONE, SIZE] = [new Vector3(1, 1, 1), new Vector3()];
/** How long something is in one hand and on the other at once, in seconds. */
const BOTH_HOLD = 0.28;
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
