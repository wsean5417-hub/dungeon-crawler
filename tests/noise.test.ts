import { Mesh, Object3D } from 'three';
import { beforeAll, expect, test } from 'vitest';
import { SCENES, type Scene } from '../animations/scenes';
import type { Enemy, GameEvent } from '../src/engine/types';
import { buildOf, FOE_KINDS, lookOf, realFoe } from '../src/render/foes';
import { picked } from '../src/render/moves/catalog';
import { playEvents } from '../src/render/playback';
import { PLAYER_BUILD } from '../src/render/body';
import { Pose } from '../src/render/pose';
import { rig } from '../src/render/rig';
import { realUnit } from '../src/render/real';
import type { Moves } from '../src/render/moves/types';
import { type Noise, type UnitView, View } from '../src/render/view';
import { Score } from '../src/ui/cues';
import { SOUNDS } from '../src/ui/soundlist';

const FRAME = 1000 / 12;
interface Heard { at: number; what: string }

/** The game's own animations with a clock of their own and nothing drawn. Gives what was heard and what was shown, each with its time. */
async function played(scene: Scene, moves: Moves): Promise<{ noises: Heard[]; shown: Heard[] }> {
  let now = 0;
  const noises: Heard[] = [];
  const shown: Heard[] = [];
  const tweens = new Set<{ start: number; ms: number; step: (t: number) => void; done: () => void }>();
  const quiet = (known: object): object => new Proxy(known, { get: (o, key) => (key in o ? Reflect.get(o, key) : key === 'then' ? undefined : () => undefined) });
  const units = new Map<string, UnitView>();
  for (const u of [...scene.state.players, ...scene.state.enemies]) {
    const own = FOE_KINDS.includes(u.kind) ? lookOf(u as Enemy) : null;
    const geometry = own !== null ? realFoe(u.kind, own) : u.kind === 'player' ? realUnit('player', u.melee, u.gun) : realUnit((u as Enemy).nature);
    geometry.computeBoundingBox();
    const pose = new Pose(own !== null ? buildOf(u.kind, own) : u.kind === 'player' ? PLAYER_BUILD : u.kind === 'crawler' || u.kind === 'brute' ? u.kind : 'person');
    const [body, model] = [new Object3D(), new Mesh(geometry, pose.material)];
    body.add(model);
    body.rotation.y = u.kind === 'player' ? 0 : Math.PI;
    body.position.set(u.x + 0.5, 0, u.y + 0.5);
    units.set(u.id, { id: u.id, kind: u.kind, body, model, shape: u.kind === 'player' ? '' : `${u.kind} ${lookOf(u as Enemy)}`, material: pose.material, shadow: new Mesh(), burning: false, raging: false, pose, height: geometry.boundingBox!.max.y,
      label: { classList: { toggle() {}, add() {}, remove() {} } }, ...(u.kind === 'player' && { kit: { melee: u.melee, gun: u.gun } }) } as unknown as UnitView);
  }
  const from = View.prototype as unknown as Record<string, unknown>;
  const view = quiet({
    units, moves, resume: new Map(), reducedMotion: false, speed: 1, filming: true, leaving: undefined, camera: new Object3D(), scene: new Object3D(),
    fired: null, noise: (what: Noise) => noises.push({ at: now, what }),
    missile: new Mesh(), bolt: new Mesh(), plainMissile: { color: { set() {} } }, set: { solid: new Mesh().material }, grenadeList: [],
    grenades: { setMatrixAt() {}, instanceMatrix: {}, geometry: new Mesh().geometry }, setGrenades: () => shown.push({ at: now, what: 'grenades' }),
    effects: quiet(Object.fromEntries(['shell', 'clang', 'splash', 'dust', 'spray'].map((what) => [what, (...a: unknown[]) => { shown.push({ at: now, what: what === 'spray' ? `spray ${a[0] as string}` : what }); }]))),
    tween: (ms: number, step: (t: number) => void) => new Promise<void>((done) => tweens.add({ start: now, ms, step, done })),
    wait: (ms: number) => (view as View).tween(ms, () => {}),
    shake: (much: number) => { shown.push({ at: now, what: `shake ${much.toFixed(2)}` }); return Promise.resolve(); },
    roomFor: () => true, solids: () => [], size: [9, 9], grenadeShape: new Mesh().geometry, solid: new Mesh().material, ledge: () => 0,
    place: (u: UnitView, x: number, y: number) => void u.body.position.set(x + 0.5, 0, y + 0.5),
    ...Object.fromEntries(['lob', 'fall', 'toss', 'ricochet', 'hop'].map((name) => [name, from[name]])),
  }) as View;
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
    if (over) break;
  }
  await ends;
  return { noises, shown };
}
const times = (list: Heard[], what: string) => list.filter((h) => h.what === what).map((h) => h.at);
const near = (a: number[], b: number[]) => { expect(a).toHaveLength(b.length); a.forEach((t, i) => expect(Math.abs(t - b[i]!)).toBeLessThan(FRAME / 2)); };
const old: Moves = {};
const MOVES = picked();

beforeAll(() => { rig.on = true; });

test('each egg is heard as it comes out', async () => {
  const { noises, shown } = await played(SCENES['queen-eggs']!(), MOVES);
  expect(times(noises, 'egg')).toHaveLength(3);
  near(times(noises, 'egg'), times(shown, 'spray ichor').slice(0, 3));
  const gaps = times(noises, 'egg').map((t, i, all) => t - (all[i - 1] ?? 0));
  expect(Math.min(...gaps.slice(1))).toBeGreaterThan(FRAME * 2);
});
test('each shell whistles first, for as long as the whistle is, and is heard as it lands', async () => {
  const { noises, shown } = await played(SCENES['commander-barrage']!(), MOVES);
  expect(times(noises, 'shell')).toHaveLength(6);
  expect(times(noises, 'shell')).toEqual(times(shown, 'shell'));
  const lead = times(noises, 'shell').map((t, i) => t - times(noises, 'whistle')[i]!);
  expect(times(noises, 'whistle')).toHaveLength(6);
  for (const ms of lead) expect(Math.abs(ms - 340)).toBeLessThan(FRAME / 2);
  const before = await played(SCENES['commander-barrage']!(), old);
  expect(times(before.noises, 'shell')).toEqual(times(before.shown, 'shell'));
});
test("the Warden's shield rings at every wall it meets", async () => {
  const scene = SCENES['warden-shield']!();
  const strike = scene.events.find((e) => e.type === 'strike') as GameEvent & { type: 'strike' };
  for (const bounces of [[{ x: 1, y: 4 }], [{ x: 1, y: 4 }, { x: 4, y: 1 }, { x: 7, y: 2 }]]) {
    strike.bounces = bounces;
    const { noises, shown } = await played(scene, MOVES);
    expect(times(noises, 'ricochet')).toHaveLength(bounces.length);
    expect(times(noises, 'ricochet')).toEqual(times(shown, 'clang'));
  }
});
test('it comes down on its edge when he dies, and then flat', async () => {
  const scene = SCENES['die-armour']!();
  const warden = SCENES['warden-thrust']!().state.enemies[0]!;
  const was = scene.state.enemies[0]!;
  scene.state.enemies = [{ ...warden, id: was.id, x: was.x, y: was.y, armed: true }];
  const { noises, shown } = await played(scene, MOVES);
  expect(noises.map((n) => n.what)).toEqual(['edge', 'flat']);
  const [edge, flat] = noises.map((n) => n.at);
  // Two clangs, 420 ms apart: the time it takes to tip over.
  expect(Math.abs(flat! - edge! - 420)).toBeLessThan(FRAME / 2);
  const sparks = times(shown, 'spray spark');
  expect(sparks).toContain(edge!);
  expect(sparks).toContain(flat!);
});
test('a grenade is heard as it reaches the floor, whatever that is made of', async () => {
  const scene = SCENES.grenade!();
  const { noises, shown } = await played(scene, MOVES);
  expect(times(noises, 'grenade')).toHaveLength(1);
  expect(times(shown, 'grenades')).toContain(times(noises, 'grenade')[0]);
  const on = (world: string) => new Score({ ...scene, look: { ...scene.look, world } as Scene['look'] }).noise('grenade');
  expect(['station', 'mine', 'pirate', 'jungle'].map((w) => on(w)[0])).toEqual(['frag-bounce', 'frag-bounce-stone', 'frag-bounce-wood', 'frag-bounce-earth']);
});
test('a Twin that was thrown is heard once, as it comes down', async () => {
  for (const moves of [MOVES, old]) {
    const { noises, shown } = await played(SCENES['twin-throw']!(), moves);
    const [at] = times(noises, 'twin');
    expect(at).toBeGreaterThan(0);
    // The one who threw it slams nothing here, so there is one landing.
    expect(times(noises, 'twin')).toHaveLength(1);
    if (moves === MOVES) expect(times(shown, 'shake 1.40')).toContain(at);
  }
});
test('shots that hit nobody are heard in the floor', async () => {
  const { noises, shown } = await played(SCENES['trooper-hip']!(), MOVES);
  expect(times(noises, 'stray').length).toBeGreaterThan(0);
  for (const at of times(noises, 'stray')) expect(times(shown, 'spray spark')).toContain(at);
});
test('whatever can come is fetched beforehand', () => {
  const all: [string, string[]][] = [
    ['queen-eggs', ['queen-egg']], ['commander-barrage', ['commander-whistle', 'commander-barrage']], ['warden-shield', ['warden-throw', 'warden-bounce']], ['twin-throw', ['twins-land']], ['grenade', ['frag-bounce']],
  ];
  for (const [id, ids] of all) {
    const score = new Score(SCENES[id]!()).all();
    for (const s of ids) { expect(score).toContain(s); expect(s in SOUNDS).toBe(true); }
  }
});
