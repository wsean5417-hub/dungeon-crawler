import { BufferGeometry, Line3, Matrix4, type Mesh, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { expect, test } from 'vitest';
import type { Gear } from '../src/render/gear';
import { realWeapon } from '../src/render/real';
import { type Rig, rig, skeletonOf } from '../src/render/rig';
import type { Kit } from '../src/ship/acts';
import { Armoury, type Piece } from '../src/ship/arms';
import { Mate } from '../src/ship/mate';

const DT = 1 / 60;
const LONG: Record<Piece, number> = { sword: 0.82, dagger: 0.4, axe: 0.56, handgun: 0.27, shotgun: 0.67, grenade: 0 };
const START: Kit = { melee: 'sword', gun: 'handgun', grenades: false };
const ALL = new Set<Piece>(['sword', 'dagger', 'axe', 'handgun', 'shotgun', 'grenade']);

function platform(kit: Kit) {
  rig.on = true;
  const mate = new Mate(kit, new MeshBasicMaterial(), new BufferGeometry(), () => 0.5, false);
  void mate.send('armoury', new Set());
  mate.arrive();
  const armoury = new Armoury(new MeshStandardMaterial());
  armoury.stock(kit, ALL);
  let [clock, waits]: [number, { left: number; done: () => void }[]] = [0, []];
  const tick = async () => {
    clock += DT;
    for (const w of waits) w.left -= DT;
    const due = waits.filter((w) => w.left <= 0);
    waits = waits.filter((w) => w.left > 0);
    for (const w of due) w.done();
    await new Promise((r) => setTimeout(r));
    mate.tick(DT, []);
    armoury.tick(clock, DT);
  };
  const wait = (ms: number) => new Promise<void>((done) => waits.push({ left: ms / 1000, done }));
  const gear = (mate as unknown as { gear: Gear }).gear;
  /** Every place where that weapon is drawn. */
  const drawn = (what: Piece): Matrix4[] => {
    const out: Matrix4[] = [];
    armoury.group.traverseVisible((o) => {
      const m = o as Mesh;
      if (m.geometry !== realWeapon(what)) return;
      m.updateMatrix();
      out.push(m.matrix.clone());
    });
    for (const s of ['R', 'L'] as const) if (gear.items[s].visible && gear.items[s].geometry === realWeapon(what)) out.push(mate.grip(s));
    return out;
  };
  return { mate, armoury, tick, wait, drawn };
}

for (const [what, from] of [['axe', START], ['dagger', START], ['shotgun', START], ['sword', { ...START, melee: 'axe' }], ['handgun', { ...START, gun: 'shotgun' }], ['axe', { ...START, melee: 'dagger' }]] as [Piece, Kit][]) {
  test(`the arms hand over a ${what} for a ${what === 'shotgun' || what === 'handgun' ? from.gun : from.melee} without a jump`, async () => {
    const { mate, armoury, tick, wait, drawn } = platform(from);
    const right = what === 'shotgun' || what === 'handgun';
    const old: Piece = right ? from.gun : from.melee;
    const to = { ...from, [right ? 'gun' : 'melee']: what } as Kit;
    for (let i = 0; i < 60; i++) await tick();
    let given = false;
    let over = false;
    const bring = armoury.bring(what, to, { wait, grip: (s) => mate.grip(s), opens: (s) => mate.release(s), takes: (s) => mate.lend(s, to), closes: (s) => mate.close(s), clear: (s) => mate.clear(s), gives: () => { given = true; mate.give(); } });
    void bring.then((done) => (over = done));
    const last = new Map<Piece, Matrix4>();
    const arms = (armoury as unknown as { arms: { upper: Mesh; lower: Mesh }[] }).arms;
    const [head, far, line, end] = [new Vector3(), new Vector3(), new Line3(), new Vector3()];
    let near = Infinity;
    const clear = (a: Vector3, b: Vector3) => { near = Math.min(near, line.set(a, b).closestPointToPoint(head, true, end).distanceTo(head)); };
    const [p, q, turn, was, size] = [new Vector3(), new Vector3(), new Quaternion(), new Quaternion(), new Vector3()];
    for (let i = 0; i < 420; i++) {
      const before = given;
      await tick();
      // Neither the arms nor what they carry goes through a head.
      head.copy((mate as unknown as { pose: { rig: { head: Vector3 } } }).pose.rig.head).applyMatrix4((mate as unknown as { here: Matrix4 }).here);
      for (const { upper, lower } of arms) {
        clear(upper.position, lower.position);
        clear(lower.position, far.set(0.5, 0, 0).applyQuaternion(lower.quaternion).add(lower.position));
      }
      for (const piece of [what, old]) for (const m of drawn(piece)) clear(new Vector3(-0.1, 0, 0).applyMatrix4(m), far.set(LONG[piece], 0, 0).applyMatrix4(m));
      for (const piece of [what, old]) {
        const all = drawn(piece);
        // Always there, and never twice.
        expect(all.length, `${piece} at ${i}`).toBe(1);
        const [now, then] = [all[0]!, last.get(piece)];
        last.set(piece, now);
        if (!then) continue;
        now.decompose(p, turn, size);
        then.decompose(q, was, size);
        // Nothing moves faster than an arm does, and it is as good as still when the hand closes round it.
        const still = piece === what && given && !before;
        expect(p.distanceTo(q), `${piece} at ${i}`).toBeLessThan(still ? 0.02 : 0.19);
        expect(turn.angleTo(was), `${piece} turns at ${i}`).toBeLessThan(still ? 0.08 : 0.45);
      }
    }
    expect(near).toBeGreaterThan(0.24);
    expect(given && over).toBe(true);
    expect(mate.carried).toEqual(to);
  });
}

test.each([['shotgun', START], ['handgun', { ...START, gun: 'shotgun' }], ['dagger', START], ['axe', { ...START, melee: 'dagger' }]] as [Piece, Kit][])('nobody jolts when their %s and its holder come', async (what, from) => {
  const { mate, armoury, tick, wait } = platform(from);
  const to = { ...from, [what === 'shotgun' || what === 'handgun' ? 'gun' : 'melee']: what } as Kit;
  for (let i = 0; i < 90; i++) await tick();
  const inside = mate as unknown as { model: Mesh; pose: { rig: Rig } };
  const joints = () => {
    const { arms } = skeletonOf(inside.model.geometry)!;
    const at = (v: Vector3, i: number) => new Vector3().copy(v).applyMatrix4(inside.pose.rig.bone(i)).add(inside.model.position);
    return { chest: at(new Vector3(0, 1.1, 0), 1), head: at(new Vector3(0.1, 1.3, 0), 2), elbowR: at(arms.R!.elbow, 3), elbowL: at(arms.L!.elbow, 6), wristR: at(arms.R!.to, 4), wristL: at(arms.L!.to, 7) };
  };
  void armoury.bring(what, to, { wait, grip: (s) => mate.grip(s), opens: (s) => mate.release(s), takes: (s) => mate.lend(s, to), closes: (s) => mate.close(s), clear: (s) => mate.clear(s), gives: () => mate.give() });
  let was = joints();
  for (let i = 0; i < 330; i++) {
    await tick();
    const now = joints();
    for (const k of Object.keys(now) as (keyof typeof now)[]) expect(now[k].distanceTo(was[k]), `${k} at ${i}`).toBeLessThan(k === 'chest' || k === 'head' ? 0.004 : 0.022);
    was = now;
  }
});
