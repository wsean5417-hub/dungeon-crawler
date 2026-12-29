/**
 * Everything somebody carries about: two weapons in their holders, grenades, and the belt. Moves it from the body into the hands,
 * from there to wherever else it is put, and back, and takes the arms and the trunk along. Whoever has a body says where
 * things should be, and when: see `goal`.
 */
import { type BufferGeometry, BufferAttribute, type Material, Matrix4, Mesh, Vector3 } from 'three';
import { palmIn } from './body';
import { beltAt, holderOf } from './body/holders';
import { STRAP } from './body/kit';
import { strap } from './body/mesh';
import { build, piece } from './body/kit';
import { BELT, type Body, boneOf, drawing, gripAt, type Hang, HANGS, isLong, type Kind, laying, lifting, type Reach, soft, stowing, type Sway, type Track, unbuckling } from './carry';
import type { GunKind, MeleeKind } from '../engine/types';
import { realWeapon } from './real';
import { lead, nudge, type Numbers, type P3, Rig, type Side, type Skeleton, sway } from './rig';

/** In its holder, in the hand, or put down somewhere. */
export type Where = 'slung' | 'held' | 'aside';
type What = 'out' | 'in' | 'lay' | 'lift';
interface Move { what: What; track: Track; since: number; to: Where; /** Less than 1 once it was called off. */ much: number; off: boolean }
/** Where something is put down, as seen from the body, and how they stand or sit meanwhile. `whole`: in its holder. */
export interface Spot { at: Hang; elbow: P3; body: Body; over?: P3; whole?: true }
const SIDES = ['R', 'L'] as const;
/** Where grenades hang: one on either side of the belt, towards the back, and so much smaller than on a table. */
export const HUNG = { size: 0.72, x: -0.115, y: 0.62, z: 0.225 };
const mirror = (s: Side) => (s === 'R' ? 1 : -1);
const [tmp, tmp2, IN, ONE] = [new Matrix4(), new Matrix4(), new Matrix4(), new Vector3(1, 1, 1)];
void ONE;
const toward = (out: Matrix4, to: Matrix4, k: number): Matrix4 => {
  const [a, b] = [out.elements, to.elements];
  for (let i = 0; i < 16; i++) a[i]! += (b[i]! - a[i]!) * k;
  return out;
};
const boneAt = (r: Rig, i: number, out: Matrix4): Matrix4 => {
  const v = r.bones.value.subarray(i * 12, i * 12 + 12);
  return out.set(v[0]!, v[1]!, v[2]!, v[3]!, v[4]!, v[5]!, v[6]!, v[7]!, v[8]!, v[9]!, v[10]!, v[11]!, 0, 0, 0, 1);
};
/** A band that changes its shape. */
const LINKS = 40;
const loop = (at: (k: number, p: Vector3, out: Vector3) => void) => Array.from({ length: LINKS + 1 }, (_, i) => { const [p, out] = [new Vector3(), new Vector3()]; at((i / LINKS) * 2 - 1, p, out); return { p, out }; });

export class Gear {
  readonly meshes: Mesh[] = [];
  readonly where: Record<Side, Where> = { R: 'slung', L: 'slung' };
  private readonly moves: Record<Side, Move | null> = { R: null, L: null };
  kinds: Record<Side, Kind>;
  grenades = false;
  /** A hand whose weapon somebody else has, and which is not to be drawn. */
  readonly lent = { R: false, L: false };
  /** The weapons, for who wants to show them elsewhere: `free` is asked where one is instead of in the hand. */
  readonly items: Record<Side, Mesh>;
  readonly holders: Record<Side, Mesh>;
  readonly bombs: Record<Side, Mesh>;
  /** Which holder is on the body, and how much of it: from 0 to 1, when it comes or goes together with what one of the arms has. */
  private readonly worn: Record<Side, Kind>;
  private readonly wears = { R: 1, L: 1 };
  private readonly band: Mesh;
  /** 1 while the belt is off, and on its way in between. */
  belt: 'on' | 'off' = 'on';
  private beltMove: { track: Record<Side, Track>; since: number; to: 'on' | 'off'; hook: P3 } | null = null;
  /** Where the belt hangs, and where weapons are that were put down, all as seen from the world. */
  private readonly peg = new Matrix4();
  private readonly laid = { R: new Matrix4(), L: new Matrix4() };
  /** Which came off together with their holders. */
  readonly whole = { R: false, L: false };
  private readonly spots: Record<Side, Spot | null> = { R: null, L: null };
  private readonly ghost = new Rig();
  /** How fast all of it goes. */
  pace = 1;

  constructor(kinds: Record<Side, Kind>) {
    this.kinds = kinds;
    this.worn = { ...kinds };
    const mesh = (g: BufferGeometry) => { const m = new Mesh(g, undefined); m.matrixAutoUpdate = false; m.frustumCulled = false; this.meshes.push(m); return m; };
    this.items = { R: mesh(realWeapon(kinds.R)), L: mesh(realWeapon(kinds.L)) };
    this.holders = { R: mesh(holderOf(kinds.R)), L: mesh(holderOf(kinds.L)) };
    this.bombs = { R: mesh(realWeapon('grenade')), L: mesh(realWeapon('grenade')) };
    this.band = mesh(build([piece(strap(loop(beltAt), 0.034, 0.007), STRAP)]));
  }
  /** `gently`: the old holder goes first, and the new one comes with what is given. */
  carry(kinds: Record<Side, Kind>, gently = false): void {
    for (const s of SIDES) {
      if (kinds[s] === this.kinds[s]) continue;
      this.items[s].geometry = realWeapon(kinds[s]);
      if (!gently) this.wear(s, kinds[s]);
      // That one has not been off with its holder.
      this.whole[s] = false;
    }
    this.kinds = kinds;
  }
  private wear(s: Side, kind: Kind): void {
    this.worn[s] = kind;
    this.holders[s].geometry = holderOf(kind);
  }
  /** Everything there at once. */
  put(s: Side, where: Where, spot: Spot | null, body: Matrix4): void {
    this.moves[s] = null;
    this.where[s] = where;
    this.whole[s] = where === 'aside' && !!spot?.whole;
    this.spots[s] = spot;
    if (where === 'aside' && spot) this.laid[s].copy(body).multiply(gripAt(spot.at));
  }
  hang(to: 'on' | 'off', hook: P3, body: Matrix4): void {
    this.beltMove = null;
    this.belt = to;
    this.peg.copy(body).multiply(tmp.makeTranslation(...hook));
  }

  /** Whether it is in the hand by now. */
  holds(s: Side): boolean {
    const m = this.moves[s];
    if (!m) return this.where[s] === 'held';
    return m.since >= m.track.grips ? m.to === 'held' : this.where[s] === 'held';
  }
  /** From 0 to 1, how much an arm does what one does with something in it. */
  has(s: Side): number {
    const m = this.moves[s];
    return m && !m.off ? (m.what === 'out' || m.what === 'lift' ? m.track.at(m.since).has : m.track.at(m.since).has) : this.where[s] === 'held' ? 1 : 0;
  }
  /** Something is on its way into a hand, or there already. */
  get takes(): boolean {
    return SIDES.some((s) => (this.moves[s]?.to ?? this.where[s]) === 'held');
  }
  /** This one is on its way somewhere. */
  goes(s: Side): boolean {
    return !!this.moves[s];
  }
  /** Nothing is on its way. */
  get still(): boolean {
    return !this.moves.R && !this.moves.L && !this.beltMove;
  }
  /** The belt is off, or will be in a moment. */
  get unbelted(): boolean {
    return this.belt === 'off' || this.beltMove?.to === 'off';
  }
  /** Whether it is on its way to its holder, and the hand not there yet. */
  stows(s: Side): boolean {
    const m = this.moves[s];
    return m?.what === 'in' && m.since < m.track.grips;
  }
  /** How long it takes until both hands have what they are to hold, or nearly. */
  get needs(): number {
    let all = 0;
    for (const s of SIDES) {
      const m = this.moves[s];
      if (m) all = Math.max(all, m.track.long - m.since);
    }
    for (const s of SIDES) if (!this.moves[s] && this.where[s] !== 'held') all = Math.max(all, all * 0.58) + drawing(this.kinds[s]).long * (all ? 0.5 : 1);
    return all / this.pace;
  }
  /** The arm has done with it, although it may not be where it is going yet. */
  ready(s: Side): boolean {
    const m = this.moves[s];
    return this.where[s] === 'held' ? !m : !!m && !m.off && m.to === 'held' && m.since > m.track.long * 0.72;
  }
  /** Sees to it that this weapon gets there, one step after the other. True once it is there. `whole` is for a holder that may come along into the hand. */
  goal(s: Side, where: Where, body: Matrix4, spot: Spot | null = null, whole = where === 'aside' && !!spot?.whole): boolean {
    const m = this.moves[s];
    if (m) {
      // Not in the hand yet, so it need not be.
      m.off = where === 'slung' && m.what === 'out' && m.since < m.track.grips * 0.9 && !this.whole[s];
      // Nothing has moved yet, so the holder can stay where it is.
      if (m.what === 'out' && m.since < m.track.grips * 0.9 && !whole && where === 'held') this.whole[s] = false;
      if (!m.off && m.to === where) return false;
      // Straight on to the next thing.
      if (!(where === 'aside' && m.what === 'out' && m.since > m.track.long * 0.8)) return false;
      this.where[s] = m.to;
      this.moves[s] = null;
    }
    // A weapon that was lifted together with its holder goes on to the body first, and is drawn out of it there.
    if (this.where[s] === where && !(where === 'held' && this.whole[s] && !whole)) return true;
    const other = this.moves[s === 'R' ? 'L' : 'R'];
    if (this.beltMove || (other && other.since < other.track.long * 0.42)) return false;
    const kind = this.kinds[s];
    if (where === 'aside') this.spots[s] = spot;
    const at = this.spots[s];
    const go = (what: What, track: Track, to: Where) => { this.moves[s] = { what, track, since: 0, to, much: 1, off: false }; };
    if (this.where[s] === 'slung') {
      this.whole[s] = whole;
      go('out', drawing(kind), 'held');
    } else if (this.where[s] === 'held' && where === 'aside' && at) go('lay', laying(kind, at.at, at.elbow, at.body, at.over), 'aside');
    else if (this.where[s] === 'aside' && at) {
      // From wherever they are standing now.
      const e = tmp.copy(body).invert().multiply(this.laid[s]).elements;
      go('lift', lifting(kind, { p: [e[12]!, e[13]!, e[14]!], way: [e[0]!, e[1]!, e[2]!], edge: [e[4]!, e[5]!, e[6]!] }, at.elbow, at.body, at.over), 'held');
    } else if (this.where[s] === 'held') go('in', stowing(kind), 'slung');
    return false;
  }
  /** The same for the belt, with everything on it. Both hands have to be free. */
  buckle(to: 'on' | 'off', hook: P3): boolean {
    if (this.beltMove) return false;
    if (this.belt === to) return true;
    if (this.moves.R || this.moves.L || this.where.R === 'held' || this.where.L === 'held') return false;
    this.beltMove = { track: { R: unbuckling('R', hook), L: unbuckling('L', hook) }, since: 0, to, hook };
    return false;
  }

  /** How far open a hand is, from 0 to 1, for what it is just about to take, has just let go of, or turns over. */
  opens(s: Side): number {
    const m = this.moves[s];
    if (!m || m.off) return 0;
    const { grips, flips } = m.track;
    const t = m.since - grips;
    const free = m.what === 'out' || m.what === 'lift' ? soft(-0.3, -0.16, t) - soft(-0.05, 0.05, t) : soft(-0.02, 0.1, t) - soft(0.22, 0.4, t);
    return Math.max(free, 0.75 * Math.sin(flips?.(m.since) ?? 0));
  }
  tick(dt: number, body: Matrix4): void {
    for (const s of SIDES) {
      this.wears[s] = Math.max(0, Math.min(1, this.wears[s] + (this.lent[s] ? -dt : dt) / 0.24));
      if (this.worn[s] !== this.kinds[s] && (!this.wears[s] || !this.lent[s])) this.wear(s, this.kinds[s]);
    }
    dt *= this.pace;
    for (const s of SIDES) {
      const m = this.moves[s];
      if (!m) continue;
      const before = m.since;
      if (!m.off) m.since += dt;
      m.much = Math.max(0, Math.min(1, m.much + (m.off ? -dt : dt) * 4));
      if (m.what === 'lay' && before < m.track.grips && m.since >= m.track.grips) this.laid[s].copy(body).multiply(gripAt(this.spots[s]!.at, tmp));
      if (m.off && !m.much) this.moves[s] = null;
      else if (m.since >= m.track.long) {
        this.where[s] = m.to;
        if (m.to === 'slung') this.whole[s] = false;
        this.moves[s] = null;
      }
    }
    const b = this.beltMove;
    if (!b) return;
    b.since += dt;
    this.peg.copy(body).multiply(tmp.makeTranslation(...b.hook));
    if (b.since >= BELT.long) [this.belt, this.beltMove] = [b.to, null];
  }

  private readonly sum: Sway = { twist: 0, lean: 0, side: 0, nod: 0, look: 0, tilt: 0, low: 0 };
  /** What the arms and the trunk do for all this, on top of whatever else they are at. `calm` is less on the way somewhere. */
  pose(sk: Skeleton, n: Numbers, calm = 1): Numbers {
    const doing: [Side, Track, number, number][] = [];
    for (const s of SIDES) {
      const m = this.moves[s];
      if (m) doing.push([s, m.track, m.since, m.much]);
      const b = this.beltMove;
      if (b) doing.push([s, b.track[s], b.to === 'off' ? b.since : BELT.long - b.since, 1]);
    }
    if (!doing.length) return n;
    const { sum, ghost } = this;
    for (const k of Object.keys(sum) as (keyof Sway)[]) sum[k] = 0;
    for (const [, track, t, much] of doing) {
      const { body } = track.at(t);
      for (const k of Object.keys(sum) as (keyof Sway)[]) sum[k] += body[k] * much * (k === 'look' || k === 'nod' ? 1 : calm);
    }
    n = sway(sk, n, sum);
    ghost.set(sk, n);
    const chest = new Matrix4().copy(ghost.chestTurn);
    chest.elements[13]! += ghost.sunk;
    for (const [s, track, t, much] of doing) {
      const r: Reach = track.at(t);
      const to = new Matrix4();
      if (track.free) to.makeTranslation(0, ghost.sunk, 0).multiply(r.hand);
      else {
        to.copy(chest).multiply(r.hand);
        if (r.thigh) {
          tmp.copy(ghost.bone(boneOf(this.kinds[s])));
          tmp.elements[13]! += ghost.sunk;
          // As far as the leg swings, that much later the hand gets there.
          toward(to, tmp.multiply(r.hand), r.thigh);
        }
        r.elbow.transformDirection(chest);
      }
      lead(n, s, to, r.elbow, r.much * much);
    }
    // The other arm swings out a little, as it does by itself when one reaches far over the shoulder.
    const [one] = doing;
    if (doing.length === 1 && one && isLong(this.kinds[one[0]]) && !one[1].free) {
      const other: Side = one[0] === 'R' ? 'L' : 'R';
      const { twist } = one[1].at(one[2]).body;
      const k = Math.max(-0.6, (twist * mirror(one[0])) / 0.32) * one[3] * calm;
      if (this.where[other] === 'slung') nudge(n, other, [0.09 * k, 0.05 * Math.abs(k), 0.07 * Math.abs(k) * mirror(other)]);
    }
    return n;
  }
  /** From 0 to 1, how little each hand cares about what it would hold. Null: just as before. */
  loose(s: Side): number {
    const m = this.moves[s];
    if (this.beltMove) return 1;
    return m ? m.track.at(m.since).loose : this.where[s] === 'held' ? 0 : 1;
  }

  /** Puts everything where it belongs, once the body is where it is: `off` is how far the model stands from its middle, and `body` where that is in the world. */
  place(r: Rig, off: P3, body: Matrix4, free?: (s: Side, out: Matrix4) => boolean): void {
    const world = IN.copy(body).invert();
    const to = (m: Matrix4) => m.premultiply(tmp2.makeTranslation(...off));
    const b = this.beltMove;
    const t = b ? (b.to === 'off' ? b.since : BELT.long - b.since) : this.belt === 'off' ? BELT.long : 0;
    // From round the waist into the hands, and from there on to the hook.
    const [slides, falls] = [soft(BELT.opens - 0.02, BELT.opens + 0.34, t), soft(BELT.opens + 0.06, BELT.opens + 0.56, t)];
    const mid = new Matrix4().copy(world).multiply(this.peg);
    if (b && t < BELT.hung) {
      const [p, q] = [b.track.R.at(t).hand.elements, 0];
      void q;
      mid.makeTranslation(p[12]! + 0.02, p[13]! - 0.015, 0);
    }
    const hips = to(boneAt(r, 0, new Matrix4()));
    const hung = (out: Matrix4, s: Side, from: P3, at: P3, scale = 1): Matrix4 => {
      if (!falls && !slides) return out;
      tmp.makeTranslation(at[0], at[1], at[2] * mirror(s)).scale(tmpV.set(scale, scale, scale)).multiply(tmp2.makeTranslation(-from[0], -from[1], -from[2] * mirror(s))).premultiply(mid);
      const k = (slides + falls) / 2;
      toward(out, tmp, k);
      out.elements[14]! += Math.sin(k * Math.PI) * 0.1 * mirror(s);
      return out;
    };
    for (const s of SIDES) {
      const [kind, item, holder, bomb, m] = [this.kinds[s], this.items[s], this.holders[s], this.bombs[s], this.moves[s]];
      const bone = to(boneAt(r, boneOf(kind), new Matrix4()));
      if (!isLong(kind)) hung(bone, s, [0.05, 0.725, 0.205], [0, -0.25, 0.04]);
      const inHolder = new Matrix4().copy(bone).multiply(gripAt(HANGS[kind], tmp));
      const inHand = to(new Matrix4().copy(r.holds[s]));
      const flip = m?.track.flips?.(m.since);
      if (flip) this.turnOver(r, s, flip, inHand);
      else this.rolls[s] = null;
      const there = new Matrix4().copy(world).multiply(this.laid[s]);
      const place = (w: Where) => (w === 'slung' ? inHolder : w === 'held' ? inHand : there);
      item.matrix.copy(place(this.where[s]));
      // It is where it was until the hand has closed, and settles in there.
      if (m) toward(item.matrix, place(m.to), soft(m.track.grips - 0.05, m.track.grips + 0.08, m.since));
      if (free && this.holds(s)) free(s, item.matrix);
      item.visible = !(this.lent[s] && this.holds(s));
      holder.matrix.copy(this.whole[s] ? tmp.copy(item.matrix).multiply(tmp2.copy(gripAt(HANGS[kind], new Matrix4())).invert()) : this.worn[s] === kind ? bone : to(boneAt(r, boneOf(this.worn[s]), new Matrix4())));
      this.slim(holder, isLong(this.worn[s]), s);
      bomb.visible = this.grenades;
      bomb.matrix.copy(hips).multiply(tmp.makeTranslation(HUNG.x, HUNG.y, HUNG.z * mirror(s)).scale(tmpV.set(HUNG.size, HUNG.size, HUNG.size)));
      hung(bomb.matrix, s, [0, 0.2, 0], [0.01, -0.05, 0.07], HUNG.size);
    }
    const girds = this.grenades ? 1 : Math.max(...SIDES.map((s) => (isLong(this.worn[s]) ? 0 : this.wears[s])));
    this.band.visible = girds > 0;
    if (!this.band.visible) return;
    this.bend(hips, mid, slides, falls);
    if (girds < 1) { const k = 0.65 + 0.35 * soft(0, 1, girds); this.band.matrix.multiply(tmp.makeScale(k, 1, k)); }
  }
  /** A holder that comes or goes does so out of, or into, what it is strapped to. */
  private slim(holder: Mesh, long: boolean, s: Side): void {
    const much = soft(0, 1, this.wears[s]);
    holder.visible = much > 0;
    if (much === 1) return;
    const [k, x, y, z] = long ? [0.25 + 0.75 * much, -0.1, 1, 0] : [0.42 + 0.58 * much, 0.045, 0.5, 0.115 * mirror(s)];
    holder.matrix.multiply(tmp.makeTranslation(x, y, z)).multiply(tmp.makeScale(k, long ? k : 1, k)).multiply(tmp.makeTranslation(-x, -y, -z));
  }
  /** How far a handle has rolled so far. */
  private readonly rolls: Record<Side, number | null> = { R: null, L: null };
  /**
   * Over in the open hand, about what the palm faces: the blade goes round by where the fingers point, away from the arm, and the
   * handle rolls over the fingers meanwhile, so that its edge ends up on the right side.
   */
  private turnOver(r: Rig, s: Side, by: number, out: Matrix4): void {
    const inPalm = new Matrix4().copy(r.holds[s]).invert().multiply(r.bone(s === 'R' ? 5 : 8)).multiply(palmIn(s, this.kinds.L as MeleeKind, this.kinds.R as GunKind)).setPosition(0, 0, 0);
    const back = new Matrix4().copy(inPalm).invert();
    const about = (a: number) => new Matrix4().copy(inPalm).multiply(tmp.makeRotationZ(a)).multiply(back);
    // What is left to get to the other way round, all of it about the handle.
    const e = about(Math.PI).invert().multiply(tmp.makeRotationY(Math.PI)).elements;
    // The hand slides about the handle meanwhile, so it goes on from what it was, and never the other way round all at once.
    const left = Math.atan2(e[6]!, e[5]!);
    const roll = (this.rolls[s] = left + Math.PI * 2 * Math.round(((this.rolls[s] ?? 1.7) - left) / (Math.PI * 2)));
    const high = Math.sin(by);
    const off = new Vector3(0, 0.012 * high, 0.03 * high).applyMatrix4(inPalm);
    out.multiply(tmp.makeTranslation(off.x, off.y, off.z)).multiply(about(by)).multiply(tmp.makeRotationX((roll * by) / Math.PI));
  }
  private bent = -1;
  private bend(hips: Matrix4, mid: Matrix4, slides: number, falls: number): void {
    // Only drawn anew while it changes its shape.
    if (!slides && !falls) {
      if (this.bent) this.shape(loop(beltAt));
      this.bent = 0;
      this.band.matrix.copy(hips);
      return;
    }
    const all = slides === 1 && falls === 1;
    if (!(all && this.bent === 2)) {
      const back = tmp.copy(mid).invert().multiply(hips).clone();
      this.shape(loop((k, p, out) => {
        const a = k * Math.PI * (1 - 0.93 * slides);
        const [rx, rz] = [0.137 + 0.09 * Math.sin(slides * Math.PI * 0.5), 0.187 + 0.05 * Math.sin(slides * Math.PI)];
        p.set(Math.cos(a) * rx, 0.703 + 0.012 * Math.cos(a), Math.sin(a) * rz).applyMatrix4(back);
        out.set(Math.cos(a) / rx, 0, Math.sin(a) / rz).transformDirection(back);
        const [s, low] = [Math.sign(k) || 1, Math.abs(k)];
        const hangs = tmpV.set(0, 0.012 - 0.5 * low + 0.02 * low ** 8, 0.034 * s * Math.sin(Math.min(1, low * 9) * Math.PI * 0.5) * (1 - 0.85 * soft(0.86, 1, low)));
        p.lerp(hangs, falls);
        out.lerp(tmpV.set(0, low < 0.04 ? 1 : 0, low < 0.04 ? 0 : s), falls).normalize();
      }));
      this.bent = all ? 2 : 1;
    }
    this.band.matrix.copy(mid);
  }
  private shape(path: { p: Vector3; out: Vector3 }[]): void {
    const s = strap(path, 0.034, 0.007);
    for (const [name, from] of [['position', s.p], ['normal', s.n]] as const) {
      const a = this.band.geometry.getAttribute(name) as BufferAttribute;
      a.array.set(from.length === a.array.length ? from : a.array);
      a.needsUpdate = true;
    }
  }
  set material(m: Material) {
    for (const mesh of this.meshes) mesh.material = m;
  }
  dispose(): void {
    this.band.geometry.dispose();
  }
}
const tmpV = new Vector3();
