/** Somebody aboard. Goes where they are told, and finds something to do when nobody tells them anything. */
import { type BufferGeometry, Matrix4, Mesh, Object3D, type Material } from 'three';
import { PLAYER_BUILD } from '../render/body';
import { Pose } from '../render/pose';
import { realUnit, realWeapon } from '../render/real';
import { between, emptied, gone, type Numbers, restOf, skeletonOf, stand, type Stance } from '../render/rig';
import { type Act, ARMED, ARMS_OUT, BACK_L, BACK_R, type Beat, BUSY, draw, EASY, HOLSTER, idles, type Kit, SEATS, SHOWS, watch } from './acts';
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
  goal?: Print;
  up: boolean;
}
export class Mate {
  readonly body = new Object3D();
  readonly shadow: Mesh;
  private readonly model: Mesh;
  private readonly pose = new Pose(PLAYER_BUILD);
  private readonly grenade: Mesh;
  /** What each hand holds, for while it is put away, and where that is as seen from the thigh or the chest. */
  private readonly worn: Record<'R' | 'L', { mesh: Mesh; bone: number; at: Matrix4 }>;
  private wornOn: BufferGeometry | null = null;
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
    this.body.add(this.model, this.grenade, this.worn.R.mesh, this.worn.L.mesh);
    this.put();
  }
  /** Its look, for what a hand holds. */
  set solid(m: Material) {
    this.grenade.material = this.worn.R.mesh.material = this.worn.L.mesh.material = m;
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
    if (this.errand === 'door' && !this.still) this.next = draw(this.kit);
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
    this.dt = dt;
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
    const goal = floorAt(this.x, this.z) + (s && Math.cos(this.yaw) * (s.x1 - s.x0) > 0 ? 0.14 * this.steep : 0);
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
    this.turn(-heading, dt * 10);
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
    const busy = this.hold ? SHOWS : this.errand !== 'waiting' ? BUSY[this.place] : undefined;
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
        const on = footing(x, z, down);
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
    const pose = (s: Stance) => stand(sk, rest, s === ARMED ? s : { ...EASY, ...elbows(s), ...s });
    let n: Numbers;
    const rests = this.hold ?? this.chair?.pose ?? (this.errand === 'waiting' ? SEATS[this.place] : null) ?? EASY;
    if (this.chair && (this.path.length || this.sat < 1)) n = this.settling(this.chair, pose);
    else if (this.path.length) n = pose(this.gait());
    else if (this.act) n = sample(this.act.beats, this.since, pose, pose(this.act.fresh ? EASY : rests));
    else n = pose(rests);
    if (this.from && this.blend < 1) n = between(this.from, n, soft(this.blend), new Float64Array(n));
    // Lets go of what is put away, and closes round it again just as it is drawn.
    const [r, l] = emptied(n);
    for (const [s, gone] of [['R', r], ['L', l]] as const) this.slack[s] = Math.max(0, Math.min(1, this.slack[s] + (gone === 1 ? dt : -dt) * 5));
    Object.assign(rig.loose, { R: soft(this.slack.R), L: soft(this.slack.L) });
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
      }
      Object.assign(rig.loose, loose);
    }
    rig.set(sk, n);
    this.model.position.set(...gone(n));
    this.shown = new Float64Array(n);
    const [out, back] = (!this.walking && this.act?.grenade) || [0, 0];
    this.grenade.visible = this.since > out && this.since < back;
    // Out of its pouch, and back in.
    const big = soft(Math.max(0.01, Math.min(1, (this.since - out) * 5, (back - this.since) * 5)));
    if (this.grenade.visible) this.grenade.matrix.copy(rig.holds.R).multiply(PALM).multiply(SIZE.makeScale(big, big, big)).premultiply(OFF.makeTranslation(...gone(n)));
    for (const [s, gone1] of [['R', r], ['L', l]] as const) {
      const { mesh, bone, at } = this.worn[s];
      mesh.visible = gone1 === 1;
      if (mesh.visible) mesh.matrix.copy(boneOf(rig.bones.value, bone)).multiply(at).premultiply(OFF.makeTranslation(...gone(n)));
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
const OFF = new Matrix4();
const [CHEST, THIGH] = [1, 9];
const SIZE = new Matrix4();
/** A grenade sits in the hand, not on it. */
const PALM = new Matrix4().makeTranslation(0, -0.1, 0);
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
