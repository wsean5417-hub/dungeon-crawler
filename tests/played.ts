/** Plays the game's own animations with a clock of their own and nothing drawn, to see what happens on which frame. */
import { Mesh, Object3D, type Vector3 } from 'three';
import type { Scene } from '../animations/scenes';
import type { Enemy } from '../src/engine/types';
import { buildOf, FOE_KINDS, lookOf, realFoe } from '../src/render/foes';
import { playEvents } from '../src/render/playback';
import { PLAYER_BUILD, TROOPER_BUILD } from '../src/render/body';
import { Pose } from '../src/render/pose';
import { foeUnit, realUnit } from '../src/render/real';
import type { Moves } from '../src/render/moves/types';
import { type Noise, type UnitView, View } from '../src/render/view';

export const FRAME = 1000 / 12;
export interface Heard { at: number; what: string }

/** Gives what was heard and what was shown, each with its time. */
export async function played(scene: Scene, moves: Moves, { bullet = () => {}, ready, each, solids = [] }: { solids?: ReturnType<View['solids']>; bullet?: (from: Vector3, at: Vector3, units: Map<string, UnitView>) => void; ready?: (units: Map<string, UnitView>) => void; each?: (units: Map<string, UnitView>, at: number) => void } = {}): Promise<{ noises: Heard[]; shown: Heard[] }> {
  let now = 0;
  const noises: Heard[] = [];
  const shown: Heard[] = [];
  const tweens = new Set<{ start: number; ms: number; step: (t: number) => void; done: () => void }>();
  const quiet = (known: object): object => new Proxy(known, { get: (o, key) => (key in o ? Reflect.get(o, key) : key === 'then' ? undefined : () => undefined) });
  const units = new Map<string, UnitView>();
  for (const u of [...scene.state.players, ...scene.state.enemies]) {
    const own = FOE_KINDS.includes(u.kind) ? lookOf(u as Enemy) : null;
    const geometry = own !== null ? realFoe(u.kind, own) : u.kind === 'player' ? realUnit('player', u.melee, u.gun) : foeUnit((u as Enemy).nature, (u as Enemy).number);
    geometry.computeBoundingBox();
    const pose = new Pose(own !== null ? buildOf(u.kind, own) : u.kind === 'player' ? PLAYER_BUILD : u.kind === 'crawler' || u.kind === 'brute' ? u.kind : TROOPER_BUILD);
    const [body, model] = [new Object3D(), new Mesh(geometry, pose.material)];
    body.add(model);
    body.rotation.y = u.kind === 'player' ? 0 : Math.PI;
    body.position.set(u.x + 0.5, 0, u.y + 0.5);
    units.set(u.id, { id: u.id, kind: u.kind, body, model, shape: u.kind === 'player' ? '' : `${u.kind} ${lookOf(u as Enemy)}`, material: pose.material, shadow: new Mesh(), burning: false, raging: false, pose, height: geometry.boundingBox!.max.y,
      label: { classList: { toggle() {}, add() {}, remove() {} } }, ...(u.kind === 'player' && { kit: { melee: u.melee, gun: u.gun } }) } as unknown as UnitView);
  }
  const from = View.prototype as unknown as Record<string, unknown>;
  const view = quiet({
    units, moves, resume: new Map(), dying: new Set<string>(), reducedMotion: false, speed: 1, filming: true, leaving: undefined, camera: new Object3D(), scene: new Object3D(),
    fired: null, noise: (what: Noise) => noises.push({ at: now, what }),
    missile: new Mesh(), bolt: new Mesh(), plainMissile: { color: { set() {} } }, set: { solid: new Mesh().material }, grenadeList: [],
    grenades: { setMatrixAt() {}, instanceMatrix: {}, geometry: new Mesh().geometry }, setGrenades: () => shown.push({ at: now, what: 'grenades' }),
    effects: quiet(Object.fromEntries(['shell', 'clang', 'splash', 'dust', 'spray'].map((what) => [what, (...a: unknown[]) => { shown.push({ at: now, what: what === 'spray' ? `spray ${a[0] as string}` : what }); }]))),
    tween: (ms: number, step: (t: number) => void) => new Promise<void>((done) => tweens.add({ start: now, ms, step, done })),
    bullet: (from: Vector3, at: Vector3) => { bullet(from, at, units); return (view as View).tween(60, () => {}); },
    wait: (ms: number) => (view as View).tween(ms, () => {}),
    shake: (much: number) => { shown.push({ at: now, what: `shake ${much.toFixed(2)}` }); return Promise.resolve(); },
    roomFor: () => true, solids: () => solids, size: [9, 9], grenadeShape: new Mesh().geometry, solid: new Mesh().material, ledge: () => 0,
    place: (u: UnitView, x: number, y: number) => void u.body.position.set(x + 0.5, 0, y + 0.5),
    ...Object.fromEntries(['lob', 'fall', 'toss', 'ricochet', 'hop'].map((name) => [name, from[name]])),
  }) as View;
  ready?.(units);
  let over = false;
  const hp = new Map([...units.keys()].map((id) => [id, 30]));
  const nothing = () => {};
  const ends = playEvents(view, scene.events, [], hp, { hit: nothing, turn: nothing, mark: nothing, bonus: nothing, snap: nothing, goal: nothing, phase: nothing }).finally(() => (over = true));
  // A few steps of the clock to every frame, and whatever was waiting for one of them goes on before the next.
  for (let i = 0; i < 12000 && !(over && !tweens.size); i++) {
    for (let k = 0; k < 12; k++) await Promise.resolve();
    await new Promise((done) => setTimeout(done));
    now += FRAME / 10;
    for (const t of [...tweens]) {
      const k = Math.min(1, (now - t.start) / t.ms);
      t.step(k);
      if (k === 1) { tweens.delete(t); t.done(); }
    }
    each?.(units, now);
    if (over) break;
  }
  await ends;
  return { noises, shown };
}
