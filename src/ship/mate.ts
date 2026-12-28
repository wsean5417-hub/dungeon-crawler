/** Somebody aboard. Goes where they are told, and finds something to do when nobody tells them anything. */
import { type BufferGeometry, Mesh, Object3D, type Material } from 'three';
import { PLAYER_BUILD } from '../render/body';
import { Pose } from '../render/pose';
import { realUnit, realWeapon } from '../render/real';
import { between, emptied, gone, type Numbers, restOf, skeletonOf, stand, type Stance } from '../render/rig';
import { type Act, ARMED, ARMS_OUT, type Beat, BUSY, EASY, idles, type Kit, SEATS, watch } from './acts';
import { type Errand, floorAt, footing, lengthOf, placeFor, type PlaceId, placeOf, type Spot, stairsAt, wayTo } from './plan';

/** Tiles a second, just strolling. */
const STROLL = 1.25;
const soft = (k: number) => k * k * (3 - 2 * k);

interface Print extends Spot {
  y: number;
}
interface Foot {
  at: Print | null;
  to: Print | null;
  up: boolean;
}
export class Mate {
  readonly body = new Object3D();
  readonly shadow: Mesh;
  private readonly model: Mesh;
  private readonly pose = new Pose(PLAYER_BUILD);
  private readonly grenade: Mesh;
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
    this.body.add(this.model, this.grenade);
    this.put();
  }
  /** Its look, for what a hand holds. */
  set solid(m: Material) {
    this.grenade.material = m;
  }
  get walking(): boolean {
    return this.path.length > 0;
  }
  get carried(): Kit {
    return this.kit;
  }

  carry(kit: Kit): void {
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
    this.path = wayTo(this, this.place);
    const long = lengthOf(this, this.path);
    this.speed = quick ? Math.max(2.4, long / 2) : STROLL;
    this.begin(null);
    this.hold = null;
    this.waits = 0;
    this.wandered = 0;
    for (const done of this.there.splice(0)) done();
    if (!long || (this.still && errand !== 'waiting')) this.arrive();
    if (!this.path.length) return Promise.resolve();
    return new Promise((done) => this.there.push(done));
  }
  /** There at once. */
  arrive(): void {
    const { x, z, yaw } = placeOf(this.place);
    Object.assign(this, { x, z, yaw: yaw ?? this.yaw });
    this.path = [];
    this.high = floorAt(x, z);
    this.chair = null;
    this.settle();
    this.sat = this.chair ? 1 : 0;
  }
  private settle(): void {
    this.begin(null);
    this.hold = this.errand === 'armoury' && this.place === 'weapons' ? ARMS_OUT : this.errand === 'door' ? ARMED : null;
    const { seat } = placeOf(this.place);
    const pose = SEATS[this.place];
    this.chair = seat && pose ? { x: seat.x - this.x, z: seat.z - this.z, pose } : null;
    for (const done of this.there.splice(0)) done();
  }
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
    this.clock += dt;
    this.since += dt;
    // Nobody jumps out of bed.
    this.blend = Math.min(1, this.blend + dt * (this.low ? 1.4 : 4));
    if (this.blend === 1) this.low = false;
    if (this.path.length) {
      // First on their feet, then off.
      if (this.chair && !this.low) this.sat = Math.max(0, this.sat - dt * (this.speed > 1.8 ? 2.4 : 1.5));
      if (!this.sat) this.chair = null;
      if (!this.chair) this.walk(dt, others);
    } else {
      const { yaw } = placeOf(this.place);
      if (yaw !== null) this.turn(yaw, dt * 6);
      if (this.chair && this.sat < 1) {
        if (yaw === null || Math.cos(yaw - this.yaw) > 0.97) this.sat = Math.min(1, this.sat + dt * 1.5);
      } else this.pass(dt);
    }
    // On the way up the legs push one higher than the slope of the stairs.
    const s = this.path.length ? stairsAt(this.x, this.z) : undefined;
    const goal = floorAt(this.x, this.z) + (s && Math.cos(this.yaw) * (s.x1 - s.x0) > 0 ? 0.14 : 0);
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
    while (go > 0 && this.path.length) {
      const p = this.path[0]!;
      const d = Math.hypot(p.x - this.x, p.z - this.z);
      // Already there counts as having got there, or this would never end.
      const k = d ? Math.min(1, go / d) : 1;
      this.x += (p.x - this.x) * k;
      this.z += (p.z - this.z) * k;
      this.stride = (this.stride + Math.min(go, d) / this.long) % 1;
      go -= d;
      if (k >= 1) this.path.shift();
    }
    this.turn(-heading, dt * 10);
    if (!this.path.length) {
      for (const f of this.feet) f.at = null;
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
    if (this.hold || this.still) return;
    this.waits -= dt;
    if (this.waits > 0) return;
    const busy = this.errand !== 'waiting' ? BUSY[this.place] : undefined;
    const all = busy ?? idles(this.errand === 'waiting' ? this.place : null, this.kit);
    // Never the same twice running.
    const fresh = all.filter((a) => a.beats !== this.last?.beats);
    const from = fresh.length ? fresh : all;
    this.begin(from[Math.floor(this.dice() * from.length)]!);
    this.wandered++;
  }
  /** How many things they have done since they got there. After a few they go somewhere else: see `ship.ts`. */
  wandered = 0;

  private put(): void {
    const over = this.chair ? soft(this.sat) : 0;
    const [x, z] = [this.x + (this.chair?.x ?? 0) * over, this.z + (this.chair?.z ?? 0) * over];
    this.body.position.set(x, this.high, z);
    this.body.rotation.y = this.yaw;
    // Small enough on the stairs to lie on one step.
    this.shadow.position.set(x, footing(x, z).y + 0.02, z);
    this.shadow.scale.setScalar(stairsAt(this.x, this.z) ? 0.55 : 1);
  }

  /** Feet stay where they are put down, and on the stairs each goes on a step of its own. */
  private gait(): Stance {
    const { long } = this;
    const [fx, fz] = [Math.cos(this.yaw), -Math.sin(this.yaw)];
    const stairs = stairsAt(this.x, this.z);
    const down = !!stairs && fx * (stairs.x1 - stairs.x0) < 0;
    const left = lengthOf(this, this.path);
    // Nothing is put down where they look while they still turn round.
    const next = this.path[0];
    const ahead = next ? Math.max(0, Math.min(1, 1.2 * Math.cos(Math.atan2(next.z - this.z, next.x - this.x) + this.yaw))) : 1;
    const step = (i: 0 | 1): [number, number, number, number] => {
      const foot = this.feet[i];
      const p = (this.stride + i / 2) % 1;
      const up = p >= 0.5;
      const land = (much: number): Print => {
        // Not past where they are going to stand.
        const far = Math.min(much, left) * ahead;
        const z = this.z + fz * far;
        return { ...footing(this.x + fx * far, z, down), z };
      };
      // Sets off from where they stand.
      if (!foot.at) foot.at = foot.to = land(0);
      if (up) {
        if (!foot.up) foot.at = foot.to!;
        foot.to = land((1.25 - p) * long);
      }
      foot.up = up;
      const [k, a, b] = [up ? (p - 0.5) * 2 : 1, foot.at, foot.to!];
      // Up and then forward to a higher step, and the other way round to a lower one.
      const on = !stairs || Math.abs(b.y - a.y) < 0.05 ? k : b.y > a.y ? soft(Math.max(0, (k - 0.35) / 0.65)) : soft(Math.min(1, k / 0.7));
      const [x, z] = [a.x + (b.x - a.x) * on - this.x, a.z + (b.z - a.z) * on - this.z];
      // Up first and then over the edge of the step, or over the edge and then down.
      const climb = soft(Math.max(0, Math.min(1, b.y > a.y ? k * 2.8 : k * 1.8 - 0.8)));
      const y = a.y + (b.y - a.y) * climb - this.high + (up ? Math.sin(k * Math.PI) * (stairs ? 0.2 : 0.13) : 0);
      const much = (stairs ? 0.6 : 0.32) * long;
      return [Math.max(-much, Math.min(much, x * fx + z * fz)), Math.max(stairs ? -0.34 : -0.2, Math.min(stairs ? 0.5 : 0.36, y)), Math.max(-0.12, Math.min(0.12, z * fx - x * fz)), (up ? 0.5 * (1 - k) : Math.max(0, p - 0.34) * 3) * (stairs ? 0.3 : 1)];
    };
    const [R, L] = [step(0), step(1)];
    const quick = this.speed > 1.8 && !stairsAt(this.x, this.z);
    const swing = (R[0] / long) * (this.speed > 1.8 ? 0.95 : 0.7);
    const bent = quick ? 0.13 : 0;
    const arm = (k: number, s: number): Stance['R'] => ({ p: [0.09 - k * 0.5, 0.68 + bent + Math.abs(k) * 0.12, 0.3 * s], way: [0.45 - k, -0.9 + bent * 4, 0], edge: [0.9, 0.45 - k, 0] });
    return { ...EASY, footR: R, footL: L, turn: (L[0] - R[0]) * 0.2, twist: (R[0] - L[0]) * 0.3, lean: quick ? 0.13 : 0.04, hip: [0, -0.02 - Math.abs(R[0]) * 0.12, 0], R: arm(swing, 1), L: arm(-swing, -1) };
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
      return [(ahead + ex) * k - ahead * over + arc * Math.abs(aside) * 0.25, ey * k + arc * 0.09, (aside + ez) * k - aside * over, toes * k];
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
    const pose = (s: Stance) => stand(sk, rest, s === ARMED ? s : { ...EASY, ...elbows(s), ...s });
    let n: Numbers;
    const rests = this.hold ?? this.chair?.pose ?? EASY;
    if (this.chair && (this.path.length || this.sat < 1)) n = this.settling(this.chair, pose);
    else if (this.path.length) n = pose(this.gait());
    else if (this.act) n = sample(this.act.beats, this.since, pose, pose(rests));
    else n = pose(rests);
    if (this.from && this.blend < 1) n = between(this.from, n, soft(this.blend), new Float64Array(n));
    // Lets go of what is put away, and closes round it again just as it is drawn.
    const [r, l] = emptied(n);
    for (const [s, gone] of [['R', r], ['L', l]] as const) this.slack[s] = Math.max(0, Math.min(1, this.slack[s] + (gone === 1 ? dt : -dt) * 5));
    Object.assign(rig.loose, { R: soft(this.slack.R), L: soft(this.slack.L) });
    rig.set(sk, n);
    this.model.position.set(...gone(n));
    this.shown = new Float64Array(n);
    this.grenade.visible = !!this.act?.grenade && this.since > 0.3 && this.since < 4.9;
    if (this.grenade.visible) this.grenade.matrix.copy(rig.holds.R);
  }

  dispose(): void {
    this.body.removeFromParent();
    this.shadow.removeFromParent();
    this.pose.material.dispose();
    this.pose.depth?.dispose();
  }
}
const SOUTH_WEST = -2.2;
/** An arm that hangs has its elbow behind it, and one that is raised has it below. */
function elbows({ R, L }: Stance): Stance {
  const up = (y = 0) => soft(Math.max(0, Math.min(1, (y - 0.78) * 5)));
  const [r, l] = [up(R?.p?.[1]), up(L?.p?.[1])];
  return { elbowR: [-1 + 0.6 * r, -r, 0.35 + 0.15 * r], elbowL: [-1 + 0.6 * l, -l, -0.35 - 0.15 * l] };
}

function sample(beats: Beat[], t: number, pose: (s: Stance) => Numbers, first: Numbers): Numbers {
  const i = beats.findIndex(([at]) => at >= t);
  if (i < 0) return pose(beats.at(-1)![1]);
  const [at, s] = beats[i]!;
  const [was, before] = i ? [beats[i - 1]![0], pose(beats[i - 1]![1])] : [0, first];
  const to = pose(s);
  return between(before, to, soft((t - was) / (at - was || 1)), new Float64Array(to));
}
