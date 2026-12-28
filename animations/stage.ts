/** Plays one attack over and over, with the game's own renderer. */
import { type BufferGeometry, Vector3 } from 'three';
import { ENTRIES, type Entry, pick } from '../src/render/moves/catalog';
import { faults, heldShape, jointsOf, rig, skeletonOf } from '../src/render/rig';
import { playEvents } from '../src/render/playback';
import { View } from '../src/render/view';
import type { Enemy } from '../src/engine/types';
import { isBlade, madeUp } from './armoury';
import { lineUp, type Scene, SCENES } from './scenes';

/** Some points all over what a hand holds, along its own sides. */
const samples = new WeakMap<BufferGeometry, Vector3[]>();
function pointsOf(g: BufferGeometry): Vector3[] {
  const known = samples.get(g);
  if (known) return known;
  const at = g.getAttribute('position');
  const step = Math.max(1, Math.floor(at.count / 60));
  const out = Array.from({ length: Math.floor(at.count / step) }, (_, i) => new Vector3().fromBufferAttribute(at, i * step));
  samples.set(g, out);
  return out;
}

// Before any model is made.
rig.on = true;

export class Stage {
  readonly view: View;
  private scene: Scene | null = null;
  private turn = 0;
  private shown = '';
  /** Only for `probe.mjs`: called every time it has been played. */
  finished: (() => void) | null = null;
  close = false;
  /** Where the close camera is: turned round, and how high. */
  yaw = 0;
  pitch = 0.36;
  far = 1;

  /** Only for the contact sheets: looks at one end of the scene. */
  on: 'from' | 'to' | null = null;
  private readonly box: HTMLElement;

  constructor(canvas: HTMLCanvasElement, labels: HTMLElement) {
    this.box = canvas.parentElement!;
    this.view = new View(canvas, labels);
    this.view.filming = true;
  }

  /** Shows an attack in one of its versions. */
  play(entry: Entry, version: string, pause = 700): void {
    const { view } = this;
    const turn = ++this.turn;
    view.halt();
    if (this.shown !== entry.id || !this.scene) {
      this.shown = entry.id;
      this.scene = SCENES[entry.id]!();
      if (this.crowded) this.crowd(this.scene);
      view.load(this.scene.state, this.scene.look);
      this.arm();
      this.yaw = 0;
      this.aim();
    } else this.reset();
    view.moves = pick({ [entry.id]: version });
    const scene = this.scene;
    const hp = new Map([...scene.state.players, ...scene.state.enemies].map((u) => [u.id, u.maxHp]));
    void (async () => {
      for (let first = true; turn === this.turn; first = false) {
        if (!first) this.reset();
        await view.wait(first ? 250 : 350);
        await playEvents(view, scene.events, scene.state.pickups, hp, { hit() {}, turn() {}, mark() {}, bonus() {}, snap() {}, goal() {}, phase() {} });
        await view.leaving;
        this.finished?.();
        await view.wait(pause);
      }
    })();
  }

  /** Only for `probe.mjs`: crates all round both of them, except between them. */
  crowded = false;
  private crowd({ state, from, to }: Scene): void {
    const taken = [...state.players, ...state.enemies, ...state.crates, ...state.barrels];
    const between = (x: number, y: number) => {
      const [dx, dy] = [to.x - from.x, to.y - from.y];
      const long = Math.hypot(dx, dy) || 1;
      const along = ((x - from.x) * dx + (y - from.y) * dy) / long;
      return along > 0.1 && along < long + 1.5 && Math.abs((x - from.x) * dy - (y - from.y) * dx) / long < 0.75;
    };
    for (const at of [from, to]) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const [x, y] = [Math.round(at.x) + dx, Math.round(at.y) + dy];
      if (x < 0 || y < 0 || x >= state.w || y >= state.h || taken.some((o) => o.x === x && o.y === y) || between(x, y)) continue;
      const crate = { x, y, tall: true } as (typeof state.crates)[number];
      state.crates.push(crate);
      taken.push(crate);
    }
  }

  /** Only for looking at models: puts these next to each other, all facing right. */
  lineUp(foes: Parameters<typeof lineUp>[0]): void {
    this.turn++;
    this.view.halt();
    this.shown = '';
    this.scene = lineUp(foes);
    this.view.load(this.scene.state, this.scene.look);
    for (const u of this.view.units.values()) u.body.rotation.y = 0;
  }

  /** What passes through what right now. Only for `probe.mjs`. */
  faults(): Record<string, number> {
    const found: Record<string, number> = {};
    const add = (what: string, deep: number) => deep > 0.012 && (found[what] = Math.max(found[what] ?? 0, deep));
    const { view, scene } = this;
    for (const u of view.units.values()) {
      const sk = skeletonOf(u.model.geometry);
      const { rig } = u.pose;
      if (!sk || !rig?.rigged.value) continue;
      const who = u.kind;
      const f = faults(rig, sk);
      add(`${who}: weapon in own head`, f.head);
      add(`${who}: weapon in own chest`, f.chest - 0.05);
      add(`${who}: out of reach`, f.strain - 0.02);
      u.body.updateMatrixWorld(true);
      for (const [side, j] of Object.entries(jointsOf(rig, sk))) {
        // As parts of a tile, so that everything can be told by one measure: 10 degrees too far are 0.1.
        add(`${who}: hand ${side} off its arm`, j.gap * 5);
        add(`${who}: wrist ${side} bent`, (j.bend - 93) / 100);
        add(`${who}: wrist ${side} rolled`, (j.roll - 111) / 100);
        add(`${who}: elbow ${side} above the shoulder`, (j.high - 0.14) * (sk.neck.y / 1.4));
        add(`${who}: elbow ${side} in the chest`, j.inside - 0.03);
      }
      const others = [...view.units.values()].filter((o) => o !== u && o.kind !== 'player' || (o !== u && u.kind !== 'player'));
      for (const o of others) {
        const [thick, theirs] = [u.height * 0.11, o.height * 0.11];
        const apart = Math.hypot(u.body.position.x - o.body.position.x, u.body.position.z - o.body.position.z);
        if (Math.abs(u.body.position.y - o.body.position.y) < 0.5) add(`${who}: body in ${o.kind}`, thick + theirs - apart);
      }
      for (const side of ['R', 'L'] as const) {
        const hand = sk.arms[side];
        if (!hand) continue;
        const held = hand.grip && heldShape(u.model.geometry, side);
        if (held) {
          const place = u.model.matrixWorld.clone().scale(new Vector3(sk.by, sk.by, sk.by)).multiply(rig.holds[side]);
          for (const point of pointsOf(held)) {
            const p = point.clone().divideScalar(sk.by).applyMatrix4(place);
            add(`${who}: held in the floor`, -p.y - 0.02);
            if (p.y < 1.9) add(`${who}: held in the back wall`, 0.02 - p.z);
            for (const o of others) if (p.y < o.body.position.y + o.height && p.y > o.body.position.y) add(`${who}: held in ${o.kind}`, o.height * 0.1 - Math.hypot(p.x - o.body.position.x, p.z - o.body.position.z));
            for (const c of scene?.state.crates ?? []) if (p.y < (c.tall ? 1.32 : 0.62)) add(`${who}: held in a crate`, 0.42 - Math.max(Math.abs(p.x - c.x - 0.5), Math.abs(p.z - c.y - 0.5)));
            for (const c of scene?.state.barrels ?? []) if (p.y < 0.8) add(`${who}: held in a barrel`, 0.3 - Math.hypot(p.x - c.x - 0.5, p.z - c.y - 0.5));
          }
        }
        for (const k of hand.grip ? [0.5, 0.75, 1] : [0]) {
          const p = rig.tip(sk, side, k).applyMatrix4(u.model.matrixWorld);
          add(`${who}: ${hand.grip ? 'weapon' : 'hand'} in the floor`, -p.y);
          if (p.y < 1.9) add(`${who}: in the back wall`, 0.02 - p.z);
          for (const c of scene?.state.crates ?? []) if (p.y < (c.tall ? 1.32 : 0.62)) add(`${who}: in a crate`, 0.44 - Math.max(Math.abs(p.x - c.x - 0.5), Math.abs(p.z - c.y - 0.5)));
        }
      }
    }
    return found;
  }

  /** Everyone back to where they were. */
  private reset(): void {
    const { view, scene } = this;
    if (!scene) return;
    if (scene.fresh) {
      view.load(scene.state, scene.look);
      this.arm();
      this.aim();
      return;
    }
    view.clearFallen();
    for (const id of [...view.units.keys()]) view.remove(id);
    for (const u of [...scene.state.players, ...scene.state.enemies]) view.arrive(u as Enemy);
    this.arm();
    view.setBarrels(scene.state.barrels);
    view.setDropped(scene.state.enemies);
  }

  private arm(): void {
    const what = this.scene?.weapon;
    const me = this.view.units.get('me');
    if (!what || !me) return;
    me.model.geometry = madeUp(what);
    Object.assign(me.kit!, isBlade(what) ? { melee: what } : { gun: what });
  }

  /** Points the camera: the game's own, or close by. */
  aim(): void {
    const { view, scene } = this;
    if (!scene) return;
    if (!this.close) {
      view.orbit = null;
      view.refit();
      return;
    }
    // Bosses are taller than you.
    const tall = Math.max(0, ...[...view.units.values()].map((u) => u.height - 1.65));
    const y = 0.75 + tall * 0.45;
    if (this.on) {
      const t = scene[this.on];
      view.aimCamera({ yaw: this.yaw, pitch: this.pitch, far: 4.4 * this.far, x: t.x + 0.5, y: 0.75, z: t.y + 0.5 });
      return;
    }
    const [x, z] = [(scene.from.x + scene.to.x) / 2 + 0.5, (scene.from.y + scene.to.y) / 2 + 0.5];
    const apart = Math.hypot(scene.from.x - scene.to.x, scene.from.y - scene.to.y);
    const { clientWidth: wide, clientHeight: high } = this.box;
    view.aimCamera({ yaw: this.yaw, pitch: this.pitch, far: Math.max(4.2, (apart + 1.9) / (0.5 * Math.max(1, wide / high))) * (1 + tall * 0.45) * this.far, x, y, z });
  }
}
export { ENTRIES };
