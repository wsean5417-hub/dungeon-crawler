/** The weapon wall, and the two arms on a rail in front of it that bring what you pick and take back what you had. */
import { type Material, Matrix4, Mesh, type MeshStandardMaterial, Object3D, Quaternion, Vector3 } from 'three';
import { forge, realWeapon } from '../render/real';
import { DECKS, placeOf } from './plan';
import { robotArm } from './set';
import type { Kit } from './acts';

export type Piece = 'sword' | 'dagger' | 'axe' | 'handgun' | 'shotgun' | 'grenade';
const WALL = { x: -2.1, y: DECKS.armoury, z: -2.3 };
/** Where each hangs: along the wall, how high, how it is tilted and how large. */
const SLOTS: Record<Piece, [x: number, y: number, tilt: number, size: number][]> = {
  axe: [[-1.22, 1.05, 0.1, 0.72]], sword: [[-0.38, 1.05, 0.1, 0.7]], dagger: [[0.72, 1.07, 0.15, 0.85]],
  handgun: [[-1.2, 0.6, 0, 0.95]], shotgun: [[-0.4, 0.6, 0, 0.8]], grenade: [[0.72, 0.52, 0, 1.1], [0.94, 0.52, 0, 1.1], [1.16, 0.52, 0, 1.1]],
};
const RAIL = { y: DECKS.armoury + 1.86, z: WALL.z + 0.75 };
const X = new Vector3(1, 0, 0);
const [NONE, UPRIGHT] = [new Vector3(), new Vector3(0, 0, 1)];
/** Where a claw takes hold of each: well clear of the handle, which is for the hand. */
const GRASPS: Record<Piece, Vector3> = {
  sword: new Vector3(0.34, 0, 0), dagger: new Vector3(0.2, 0, 0), axe: new Vector3(0.3, 0, 0), handgun: new Vector3(0.15, 0.06, 0), shotgun: new Vector3(0.27, 0.04, 0), grenade: new Vector3(),
};
const [spot, size, facing] = [new Vector3(), new Vector3(), new Quaternion()];
const v = Array.from({ length: 5 }, () => new Vector3());

class RobotArm {
  readonly group = new Object3D();
  private readonly base: Mesh;
  private readonly upper: Mesh;
  private readonly lower: Mesh;
  private readonly pole: Mesh;
  private readonly fingers: Mesh[];
  readonly holds: Mesh;
  /** How far open its claw is: 0 closed, 1 wide. */
  open = 0.3;
  private wide = 0.3;
  private drop = 0;
  /** Where its claw is, and where it is going. */
  readonly at = new Vector3();
  readonly goal = new Vector3();
  /** Where what it holds, or is about to take hold of, has to end up. It may be on the move, as hands are. `beside` is how far from there it still waits. */
  to: (() => Matrix4) | null = null;
  readonly beside = new Vector3();
  /** How fast it gets there. */
  haste = 9;
  /** What it holds: how that is turned, how large it is, and where the claw has hold of it. It was not quite there when it closed, which goes away on the way. */
  private readonly turn = new Quaternion();
  private large = 1;
  private grasp = NONE;
  private readonly slip = new Vector3();
  private calm = 0;
  /** How long ago it closed round something: it sets off gently with that. */
  private since = 9;
  private rail: number;
  /** Which way its elbow points, along the wall. */
  private leans: number;
  private readonly tilt = new Quaternion();

  constructor(readonly side: 1 | -1, solid: Material) {
    const piece = (parts: Parameters<typeof forge>[0]) => {
      const m = new Mesh(forge(parts), solid);
      m.receiveShadow = true;
      this.group.add(m);
      return m;
    };
    this.base = piece(robotArm.base());
    this.upper = piece(robotArm.upper());
    this.lower = piece(robotArm.lower());
    this.pole = piece(robotArm.pole());
    this.fingers = [-1, 1].map((s) => {
      const m = piece(robotArm.finger());
      m.position.set(0.44, 0, s * 0.045);
      this.lower.add(m);
      return m;
    });
    this.holds = new Mesh(undefined, solid);
    this.holds.visible = false;
    this.group.add(this.holds);
    this.rail = WALL.x + side * 1.15;
    this.leans = side;
    this.goal.copy(this.home);
    this.at.copy(this.home);
  }
  /** Out of the way. */
  get home(): Vector3 {
    return new Vector3(WALL.x + this.side * 1.2, DECKS.armoury + 1.38, WALL.z + 0.95);
  }
  /** Closes round something, which is at `from` in the world, or lets go. */
  take(what: Piece | null, from?: Matrix4): void {
    this.holds.visible = what !== null;
    this.to = null;
    this.haste = 11;
    if (!what) return;
    this.holds.geometry = realWeapon(what);
    this.grasp = GRASPS[what];
    this.slip.set(0, 0, 0);
    this.since = 0;
    this.large = 1;
    this.hang(0, this.turn);
    if (!from) return;
    from.decompose(spot, this.turn, size);
    this.large = size.x;
    this.slip.copy(this.grasp).multiplyScalar(size.x).applyQuaternion(this.turn).add(spot).sub(this.at);
  }
  /** Goes to where this piece is, or belongs. */
  reach(what: Piece, to: () => Matrix4, beside: Vector3 = NONE): void {
    this.grasp = GRASPS[what];
    this.to = to;
    this.beside.copy(beside);
  }
  /** How far it still has to go. */
  get left(): number {
    return this.at.distanceTo(this.goal);
  }
  /** How things hang from the claw on the way. */
  private hang(hum: number, out: Quaternion): Quaternion {
    return out.setFromAxisAngle(UPRIGHT, this.side < 0 ? 0.5 : Math.PI - 0.35).premultiply(this.tilt.setFromAxisAngle(v[2]!.set(0, 1, 0), -0.25 * this.side + hum * 6));
  }
  tick(now: number, dt: number): boolean {
    this.since += dt;
    const k = 1 - Math.exp(-dt * this.haste * (this.holds.visible ? Math.min(1, 0.2 + this.since * 5) : 1));
    this.calm += ((this.to ? 1 : 0) - this.calm) * k;
    // Never quite still, like anything held by motors, but steady while it hands something over.
    const hum = Math.sin(now * 1.3 + this.side) * 0.012 * (1 - this.calm);
    if (this.to) {
      this.to().decompose(spot, facing, size);
      this.goal.copy(this.grasp).multiplyScalar(size.x).applyQuaternion(facing).add(spot).add(this.beside);
    } else this.hang(hum, facing);
    // No faster than something with a weight to it would.
    this.turn.rotateTowards(facing, Math.min(this.turn.angleTo(facing) * k, dt * 10));
    this.large += ((this.to ? size.x : 1) - this.large) * k;
    this.slip.multiplyScalar(1 - k);
    const far = this.at.distanceTo(this.goal);
    this.at.lerp(this.goal, Math.min(k, (dt * 6) / (far || 1)));
    const end = v[0]!.copy(this.at).setY(this.at.y + hum);
    this.rail += (Math.max(WALL.x - 1.45, Math.min(WALL.x + 1.45, end.x + this.side * 0.16)) - this.rail) * (1 - Math.exp(-dt * 7));
    // Down on a pole for what is near the floor.
    const across = (end.x - this.rail) ** 2 + (end.z - RAIL.z) ** 2;
    this.drop += (Math.max(0, RAIL.y - 0.08 - end.y - Math.sqrt(Math.max(0.03, 0.96 - across))) - this.drop) * (1 - Math.exp(-dt * 12));
    this.wide += (this.open - this.wide) * (1 - Math.exp(-dt * 18));
    this.fingers.forEach((f, i) => (f.rotation.y = (i ? -1 : 1) * (this.wide * 0.9 - 0.12)));
    this.pole.visible = this.drop > 0.03;
    this.pole.position.set(this.rail, RAIL.y, RAIL.z);
    this.pole.scale.y = Math.max(0.01, this.drop);
    this.base.position.set(this.rail, RAIL.y - this.drop, RAIL.z);
    const from = v[1]!.set(this.rail, RAIL.y - this.drop - 0.08, RAIL.z);
    const [a, b] = robotArm.long;
    const way = v[2]!.subVectors(end, from);
    const d = Math.max(0.12, Math.min(way.length(), (a + b) * 0.995));
    way.normalize();
    const x = (a * a - b * b + d * d) / (2 * d);
    // The elbow goes outwards and up: away from the head of whoever stands there, on whichever side of it the claw is.
    const aside = (end.x - WALL.x) * this.side < -0.15 ? -this.side : this.side;
    this.leans += (aside - this.leans) * (1 - Math.exp(-dt * 8));
    const out = v[3]!.set(this.leans, 0.5, end.z < RAIL.z ? -0.1 : 0.1);
    out.addScaledVector(way, -out.dot(way)).normalize();
    const elbow = v[4]!.copy(from).addScaledVector(way, x).addScaledVector(out, Math.sqrt(Math.max(0, a * a - x * x)));
    this.upper.position.copy(from);
    this.upper.quaternion.setFromUnitVectors(X, out.subVectors(elbow, from).normalize());
    this.lower.position.copy(elbow);
    this.lower.quaternion.setFromUnitVectors(X, out.copy(from).addScaledVector(way, d).sub(elbow).normalize());
    this.holds.quaternion.copy(this.turn);
    this.holds.scale.setScalar(this.large);
    this.holds.position.copy(from).addScaledVector(way, d).add(this.slip).sub(spot.copy(this.grasp).multiplyScalar(this.large).applyQuaternion(this.turn));
    return far > 0.02;
  }
}

/** What the arms have to know of whoever stands there, and tell them. */
export interface Hands {
  wait: (ms: number) => Promise<unknown>;
  /** Where that hand holds something, in the world. */
  grip: (side: 'R' | 'L') => Matrix4;
  /** That hand lets go, is empty and may get ready for the next, closes round what lies in it, and has it. */
  opens: (side: 'R' | 'L') => void;
  takes: (side: 'R' | 'L') => void;
  closes: (side: 'R' | 'L') => void;
  /** Which way things go out of it while it is open. */
  clear: (side: 'R' | 'L') => Vector3;
  gives: () => void;
}

export class Armoury {
  readonly group = new Object3D();
  private readonly wall = new Map<Piece, Mesh[]>();
  private readonly arms: [RobotArm, RobotArm];
  private readonly dark: MeshStandardMaterial;
  private kit: Kit = { melee: 'sword', gun: 'handgun', grenades: false };
  private owned: ReadonlySet<Piece> = new Set();
  /** Which of all the things they were ever asked for they are at, or 0. */
  private busy = 0;
  /** This is still on the wall, although it is meant for somebody's hands already. */
  private due: Piece | null = null;
  private turns = 0;

  constructor(private readonly solid: MeshStandardMaterial) {
    this.dark = solid.clone();
    this.dark.onBeforeCompile = solid.onBeforeCompile;
    this.dark.color.set(0x2a3440);
    for (const [piece, slots] of Object.entries(SLOTS) as [Piece, (typeof SLOTS)[Piece]][]) {
      this.wall.set(piece, slots.map(([x, y, tilt, size]) => {
        const m = new Mesh(realWeapon(piece), solid);
        m.position.set(WALL.x + x, WALL.y + y, WALL.z + 0.12);
        m.rotation.z = tilt;
        m.scale.setScalar(size);
        m.receiveShadow = true;
        this.group.add(m);
        return m;
      }));
    }
    this.arms = [new RobotArm(-1, solid), new RobotArm(1, solid)];
    this.group.add(...this.arms.map((a) => a.group));
  }

  /** What is on the wall: yours, not bought yet, or an empty place because it is in somebody's hands. */
  stock(kit: Kit, owned: ReadonlySet<Piece>): void {
    this.kit = kit;
    this.owned = owned;
    for (const [piece, meshes] of this.wall) {
      const held = this.arms.some((a) => a.holds.visible && a.holds.geometry === realWeapon(piece));
      const gone = piece !== 'grenade' && piece !== this.due && (piece === kit.melee || piece === kit.gun || held);
      meshes.forEach((m, i) => {
        m.visible = !gone && !(piece === 'grenade' && kit.grenades && i < 2);
        m.material = owned.has(piece) ? this.solid : this.dark;
      });
    }
  }
  private slot(piece: Piece): Vector3 {
    const [x, y] = SLOTS[piece][0]!;
    return new Vector3(WALL.x + x, WALL.y + y + 0.12, WALL.z + 0.4);
  }
  /** Where one hangs on the wall. */
  private hook(piece: Piece): Matrix4 {
    const m = this.wall.get(piece)![0]!;
    m.updateMatrix();
    return m.matrix;
  }

  /** The arms wait up there with empty claws, and everything that is not carried hangs on the wall. They fetch it when it is asked for. `on` is for somebody being there: then they look on from a little nearer. */
  offer(on: boolean): void {
    if (this.busy) return;
    this.due = null;
    this.arms.forEach((a) => {
      a.take(null);
      a.goal.copy(on ? new Vector3(WALL.x + a.side * 1.0, DECKS.armoury + 1.42, WALL.z + 1.35) : a.home);
    });
    this.stock(this.kit, this.owned);
  }

  /**
   * Brings a weapon to the hand it goes in, and takes what was there back to the wall. The arm on that side does both, and always goes
   * round the outside of the shoulder: nothing comes near a head. It arrives the way it will be held, handle first, and the hand
   * closes round it there. False if something else came in between.
   */
  async bring(what: Piece, kit: Kit, { wait, grip, opens, takes, closes, gives, clear }: Hands): Promise<boolean> {
    const mine = (this.busy = ++this.turns);
    const late = () => mine !== this.busy;
    this.due = null;
    if (what === 'grenade') return this.hang(wait, gives, late);
    // The gun is in the right hand, and they face the camera, so that is on its left.
    const right = what === 'handgun' || what === 'shotgun';
    const hand = right ? 'R' : 'L';
    const old: Piece = right ? this.kit.gun : this.kit.melee;
    const out = right ? -1 : 1;
    const [arm, other] = right ? this.arms : [this.arms[1], this.arms[0]];
    const { x, z } = placeOf('weapons');
    /** Until it is that near, or as good as. */
    const near = async (much: number, most = 900): Promise<boolean> => {
      for (let t = 0; t < most; t += 30) {
        await wait(30);
        if (late()) return false;
        if (arm.left < much) return true;
      }
      return true;
    };
    /** Turned the way the hand has it, but out there beside the shoulder, or behind it. */
    const beside = (ahead: number, up = 0) => () => {
      const m = grip(hand);
      return m.setPosition(x + out * 0.82, DECKS.armoury + 1.08 + up, z + ahead);
    };
    /** The stock of a long gun goes over the wrist, and not through it. */
    const over = (piece: Piece) => (piece === 'shotgun' ? 0.25 : 0);
    // The other one makes room, and looks on.
    other.take(null);
    other.goal.set(x - out * 1.3, DECKS.armoury + 1.45, z + 0.05);
    arm.take(null);
    arm.open = 1;
    // Round to the hand, and not over the shoulder.
    arm.reach(old, beside(0.1));
    if (!(await near(0.3))) return false;
    arm.reach(old, () => grip(hand));
    if (!(await near(0.02))) return false;
    arm.open = 0.1;
    await wait(110);
    if (late()) return false;
    // The fingers open, and only then it goes, out past the ends of them.
    const held = grip(hand).clone();
    arm.take(old, held);
    arm.reach(old, () => held);
    opens(hand);
    await wait(150);
    if (late()) return false;
    arm.reach(old, () => held, clear(hand).multiplyScalar(0.24));
    if (!(await near(0.07))) return false;
    this.kit = kit;
    this.due = what;
    takes(hand);
    this.stock(kit, this.owned);
    arm.reach(old, beside(0.5, over(old)));
    if (!(await near(0.22))) return false;
    arm.reach(old, beside(-0.75));
    if (!(await near(0.25))) return false;
    arm.reach(old, () => this.hook(old));
    if (!(await near(0.012))) return false;
    arm.take(null);
    arm.open = 1;
    this.stock(kit, this.owned);
    arm.reach(what, () => this.hook(what));
    if (!(await near(0.02))) return false;
    arm.open = 0.1;
    await wait(90);
    if (late()) return false;
    this.due = null;
    arm.take(what, this.hook(what));
    this.stock(kit, this.owned);
    arm.reach(what, beside(-0.75));
    if (!(await near(0.3))) return false;
    arm.reach(what, beside(0.5, over(what)));
    if (!(await near(0.2))) return false;
    // Round in front of the open hand, and then the handle comes into the palm.
    arm.reach(what, () => grip(hand), clear(hand).multiplyScalar(0.2));
    if (!(await near(0.05))) return false;
    arm.beside.set(0, 0, 0);
    arm.haste = 17;
    if (!(await near(0.006, 600))) return false;
    closes(hand);
    await wait(170);
    if (late()) return false;
    // Both have it for a moment.
    gives();
    arm.take(null);
    arm.open = 1;
    await wait(140);
    if (late()) return false;
    arm.goal.copy(arm.at).add(new Vector3(out * 0.25, 0.1, 0));
    if (!(await near(0.08))) return false;
    return this.done();
  }
  private done(): true {
    this.arms.forEach((a) => (a.open = 0.3));
    this.busy = 0;
    this.offer(true);
    return true;
  }
  /** Grenades: each arm fetches one, hangs it on that side of the belt, and gives it a pat. */
  private async hang(wait: Hands['wait'], gives: () => void, late: () => boolean): Promise<boolean> {
    const { x, z } = placeOf('weapons');
    const hip = (a: RobotArm, out = 0, up = 0) => a.goal.set(x + a.side * (0.27 + out), DECKS.armoury + 0.86 + up, z - 0.1);
    for (const a of this.arms) {
      a.take(null);
      a.open = 1;
      a.goal.copy(this.slot('grenade')).add(new Vector3(a.side * 0.12, 0, 0));
    }
    await wait(480);
    if (late()) return false;
    for (const a of this.arms) {
      a.take('grenade');
      a.open = 0.4;
      hip(a, 0.3, 0.2);
    }
    this.stock(this.kit, this.owned);
    await wait(380);
    if (late()) return false;
    for (const a of this.arms) hip(a);
    await wait(380);
    if (late()) return false;
    for (const a of this.arms) a.take(null);
    gives();
    for (const out of [0.12, 0.02, 0.12, 0.02]) {
      if (late()) return false;
      for (const a of this.arms) hip(a, out);
      await wait(130);
    }
    if (late()) return false;
    return this.done();
  }
  /** Somebody stands there who wants nothing. The arms come down, look them over, look at each other, and give up. */
  muddle(t: number, prank = 0): void {
    if (this.busy) return;
    const { x, z } = placeOf('weapons');
    const floor = DECKS.armoury;
    if (prank) return this.play(t, prank, x, floor, z);
    for (const arm of this.arms) {
      const { side: s, goal } = arm;
      arm.take(null);
      const bob = Math.sin(t * 5 + s) * 0.03;
      // Beside the head, then nose to nose above it, then one of them taps the helmet.
      if (t < 1 || t > 11.4) goal.copy(arm.home);
      else if (t < 5) goal.set(x + s * 0.62, floor + 1.3 + bob, z - 0.02);
      else if (t < 6.6) goal.set(x + s * 0.2, floor + 1.72 + Math.abs(bob), z + 0.05);
      else if (t < 7.9 && s > 0) goal.set(x + (t > 6.95 && t < 7.45 ? 0.13 : 0.42), floor + (t > 6.95 && t < 7.45 ? 1.47 : 1.66), z);
      else if (t < 9) goal.set(x + s * 0.75, floor + 1.5, z - 0.1);
      // A shrug, as far as an arm without shoulders can.
      else goal.set(x + s * 0.68, floor + 1.25 + (t > 9.5 && t < 10.3 ? 0.2 : 0), z - 0.02);
    }
  }
  /** The other things they get up to. The first arm is on the right of whoever stands there, the second on the left. */
  private play(t: number, prank: number, x: number, floor: number, z: number): void {
    const [a, b] = this.arms;
    for (const arm of this.arms) {
      arm.take(null);
      arm.goal.copy(arm.home);
      arm.open = 0.3;
    }
    if (prank === 1) {
      // Round behind an ankle, a tug, and back up there as if nothing had happened.
      const [arm, s] = t < 4.9 ? [b, 1] as const : [a, -1] as const;
      const since = t < 4.9 ? t - 0.9 : t - 5.1;
      if (since > 0 && since < 2) {
        const tug = since > 1.4 ? Math.sin(since * 24) * 0.02 - 0.05 : 0;
        arm.goal.set(x + s * 0.2, floor + 0.2, z - 0.08 + tug);
        if (since < 0.5) arm.goal.set(x + s * 0.55, floor + 0.7, z - 0.25);
        arm.open = since < 1.2 ? 1 : 0;
      } else if (t > 7.6 && t < 10) for (const one of this.arms) one.goal.y += Math.abs(Math.sin(t * 9 + one.side)) * 0.09;
    } else if (prank === 2) {
      const offers = t > 0.5 && t < 2.45 || t > 4.2 && t < 7.9;
      if (offers) {
        const shake = t > 6.2 && t < 7.7 ? Math.sin(((t - 6.2) / 0.5) * Math.PI * 2 - 0.6) * 0.045 : 0;
        a.goal.set(x - 0.2, floor + 1.03 + shake, z + 0.42);
        a.open = t > 6 && t < 7.8 ? 0.1 : 0.7;
      } else if (t > 2.4 && t < 4.2) {
        // Too slow! And it waves from up there.
        a.goal.set(x - 0.5 + Math.sin(t * 13) * 0.07, floor + 1.72, z + 0.1);
        a.open = Math.sin(t * 20) > 0 ? 1 : 0.2;
      }
    } else {
      const since = t < 5.1 ? t - 1.2 : t - 5.2;
      if (t > 0.5 && since < 2.6) {
        const beat = since > 0 && since < 1.5 ? Math.max(0, Math.sin(((since - 0.05) / 0.5) * Math.PI * 2)) * 0.13 : 0;
        a.goal.set(x - 0.4, floor + 1.06 + beat, z + 0.42);
        // Scissors. Snip, snip.
        a.open = since < 1.5 ? 0 : 0.55 + Math.sin(since * 16) * 0.45;
        b.goal.set(x + 0.55, floor + 1.5, z + 0.05);
      } else if (t > 1) for (const one of this.arms) {
        one.goal.set(x + one.side * 0.55, floor + 1.55 + Math.abs(Math.sin(t * 8)) * 0.14, z);
        one.open = 1;
      }
    }
  }
  /** Whatever they were at is done. */
  stop(): void {
    this.busy = 0;
    this.due = null;
  }
  tick(now: number, dt: number): boolean {
    const [a, b] = this.arms.map((arm) => arm.tick(now, dt));
    return !!a || !!b;
  }
}
