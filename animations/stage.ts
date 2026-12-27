/** Plays one attack over and over, with the game's own renderer. */
import { ENTRIES, type Entry, pick } from '../src/render/moves/catalog';
import { faults, rig, skeletonOf } from '../src/render/rig';
import { playEvents } from '../src/render/playback';
import { View } from '../src/render/view';
import type { Enemy } from '../src/engine/types';
import { isBlade, madeUp } from './armoury';
import { lineUp, type Scene, SCENES } from './scenes';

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
      for (const side of ['R', 'L'] as const) {
        const hand = sk.arms[side];
        if (!hand) continue;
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
