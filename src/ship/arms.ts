/** The weapon wall, and the two arms on a rail in front of it that bring what you pick and take back what you had. */
import { type Material, Mesh, type MeshStandardMaterial, Object3D, Quaternion, Vector3 } from 'three';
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
  private rail: number;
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
    this.goal.copy(this.home);
    this.at.copy(this.home);
  }
  /** Out of the way. */
  get home(): Vector3 {
    return new Vector3(WALL.x + this.side * 1.2, DECKS.armoury + 1.38, WALL.z + 0.95);
  }
  take(what: Piece | null): void {
    this.holds.visible = what !== null;
    if (what) this.holds.geometry = realWeapon(what);
  }
  tick(now: number, dt: number): boolean {
    const far = this.at.distanceTo(this.goal);
    this.at.lerp(this.goal, 1 - Math.exp(-dt * 9));
    // Never quite still, like anything held by motors.
    const hum = Math.sin(now * 1.3 + this.side) * 0.012;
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
    // The elbow goes outwards and up.
    const out = v[3]!.set(this.side, 0.5, 0.25);
    out.addScaledVector(way, -out.dot(way)).normalize();
    const elbow = v[4]!.copy(from).addScaledVector(way, x).addScaledVector(out, Math.sqrt(Math.max(0, a * a - x * x)));
    this.upper.position.copy(from);
    this.upper.quaternion.setFromUnitVectors(X, out.subVectors(elbow, from).normalize());
    this.lower.position.copy(elbow);
    this.lower.quaternion.setFromUnitVectors(X, out.copy(from).addScaledVector(way, d).sub(elbow).normalize());
    this.holds.position.copy(from).addScaledVector(way, d).y -= 0.03;
    this.holds.quaternion.setFromAxisAngle(v[2]!.set(0, 0, 1), this.side < 0 ? 0.5 : Math.PI - 0.35).premultiply(this.tilt.setFromAxisAngle(v[2]!.set(0, 1, 0), -0.25 * this.side + hum * 6));
    return far > 0.02;
  }
}

export class Armoury {
  readonly group = new Object3D();
  private readonly wall = new Map<Piece, Mesh[]>();
  private readonly arms: [RobotArm, RobotArm];
  private readonly dark: MeshStandardMaterial;
  private kit: Kit = { melee: 'sword', gun: 'handgun', grenades: false };
  private owned: ReadonlySet<Piece> = new Set();
  private busy = 0;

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
      const gone = piece !== 'grenade' && (piece === kit.melee || piece === kit.gun || held);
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
  /** One of the hands of whoever is on the platform. They face the camera, so their right is on its left. */
  private hand(side: 1 | -1): Vector3 {
    const { x, z } = placeOf('weapons');
    return new Vector3(x + side * 0.46, DECKS.armoury + 1.18, z + 0.3);
  }

  /** While somebody is there, the arms offer what they own and do not carry. */
  offer(on: boolean): void {
    if (this.busy) return;
    const spare = (['axe', 'dagger', 'sword', 'shotgun', 'handgun'] as const).filter((p) => this.owned.has(p) && p !== this.kit.melee && p !== this.kit.gun);
    const melee = spare.find((p) => SLOTS[p][0]![1] > 0.8);
    const gun = spare.find((p) => SLOTS[p][0]![1] < 0.8);
    this.arms.forEach((a, i) => {
      const what = on ? (i ? melee : gun) : undefined;
      a.take(what ?? null);
      a.goal.copy(on && what ? new Vector3(WALL.x + a.side * 1.0, DECKS.armoury + 1.42, WALL.z + 1.35) : a.home);
    });
    this.stock(this.kit, this.owned);
  }

  /** Brings it to the hand it goes in. `swap` is called as it arrives, and what was there goes back to the wall. */
  async bring(what: Piece, wait: (ms: number) => Promise<unknown>, takes: (side: 'R' | 'L') => void, swap: () => void): Promise<void> {
    if (what === 'grenade') return this.hang(wait, swap);
    const mine = ++this.busy;
    const old = SLOTS[what][0]![1] > 0.8 ? this.kit.melee : this.kit.gun;
    // The gun is in the right hand.
    const side = what === 'handgun' || what === 'shotgun' ? -1 : 1;
    const arm = this.arms[side < 0 ? 0 : 1];
    // One takes the old one away, the other gives the new one.
    const taker = this.arms[side < 0 ? 1 : 0];
    const late = () => mine !== this.busy;
    const swaps = old !== what;
    if (swaps) {
      taker.take(null);
      taker.open = 1;
      taker.goal.copy(this.hand(side));
    }
    if (!arm.holds.visible || arm.holds.geometry !== realWeapon(what)) {
      arm.take(null);
      arm.goal.copy(this.slot(what));
      await wait(380);
      if (late()) return swap();
      arm.take(what);
      this.stock(this.kit, this.owned);
    }
    // Holds it ready, out of the way of the other.
    arm.goal.copy(this.hand(side)).add(new Vector3(side * 0.42, 0.22, 0.05));
    await wait(420);
    if (late()) return swap();
    if (swaps) {
      taker.open = 0.1;
      await wait(160);
      if (late()) return swap();
      takes(side < 0 ? 'R' : 'L');
      taker.take(old);
      // Up and over the head with it.
      taker.goal.set(placeOf('weapons').x + taker.side * 0.5, DECKS.armoury + 1.72, WALL.z + 0.95);
      await wait(300);
      if (late()) return swap();
      taker.goal.copy(this.slot(old));
    }
    arm.goal.copy(this.hand(side));
    await wait(380);
    swap();
    if (late()) return;
    arm.take(null);
    arm.open = 1;
    await wait(140);
    if (late()) return;
    arm.goal.copy(arm.home);
    await wait(320);
    if (late()) return;
    taker.take(null);
    this.arms.forEach((a) => (a.open = 0.3));
    this.busy = 0;
    this.offer(true);
  }
  /** Grenades: each arm fetches one, hangs it on that side of the belt, and gives it a pat. */
  private async hang(wait: (ms: number) => Promise<unknown>, swap: () => void): Promise<void> {
    const mine = ++this.busy;
    const late = () => mine !== this.busy;
    const { x, z } = placeOf('weapons');
    const hip = (a: RobotArm, out = 0, up = 0) => a.goal.set(x + a.side * (0.27 + out), DECKS.armoury + 0.86 + up, z - 0.1);
    for (const a of this.arms) {
      a.take(null);
      a.open = 1;
      a.goal.copy(this.slot('grenade')).add(new Vector3(a.side * 0.12, 0, 0));
    }
    await wait(480);
    if (late()) return swap();
    for (const a of this.arms) {
      a.take('grenade');
      a.open = 0.4;
      hip(a, 0.3, 0.2);
    }
    this.stock(this.kit, this.owned);
    await wait(380);
    if (late()) return swap();
    for (const a of this.arms) hip(a);
    await wait(380);
    for (const a of this.arms) a.take(null);
    swap();
    for (const out of [0.12, 0.02, 0.12, 0.02]) {
      if (late()) return;
      for (const a of this.arms) hip(a, out);
      await wait(130);
    }
    if (late()) return;
    for (const a of this.arms) a.open = 0.3;
    this.busy = 0;
    this.offer(true);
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
  }
  tick(now: number, dt: number): boolean {
    const [a, b] = this.arms.map((arm) => arm.tick(now, dt));
    return !!a || !!b;
  }
}
