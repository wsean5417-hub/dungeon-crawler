/**
 * Pictures of bosses that do not exist yet: only models and pictures, nothing of it is in the game.
 * boss-ideas.html?shot=captain-a, or -b, or -fight; the same with headliner and root. See boss-ideas.mjs.
 */
import { AdditiveBlending, CanvasTexture, Matrix4, Mesh, type PerspectiveCamera, PointLight, type Scene, Sprite, SpriteMaterial, SRGBColorSpace } from 'three';
import '../src/render/body';
import { setUp } from '../src/engine/scenarios';
import type { Barrel, Crate, Vec, WorldId } from '../src/engine/types';
import { strike } from '../src/render/moves/act';
import { forge, move, type Part, realMaterial, spot, V } from '../src/render/real';
import { range } from '../src/render/clay';
import { rig } from '../src/render/rig';
import { type UnitView, View } from '../src/render/view';
import { anchor, captainA, captainB, haulFrom, RING, ship } from './boss-ideas/captain';
import { cable, city, danceFloor, headlinerA, headlinerB, speaker } from './boss-ideas/headliner';
import { foliage, rootA, rootB, vine } from './boss-ideas/root';
import { chain, put, some } from './boss-ideas/tools';

// Before any model is made.
rig.on = true;
const ask = new URLSearchParams(location.search);
const canvas = document.querySelector('canvas')!;
const view = new View(canvas, document.querySelector<HTMLElement>('#labels')!);
view.rate = 0;
view.filming = true;
const inner = view as unknown as { scene: Scene; camera: PerspectiveCamera; set: { backdrop: { mesh: Mesh } }; maxRatio: number; resize(): void; insets: number[] };
const report: string[] = [];
const solid = realMaterial();

interface Room { world: WorldId; look: [floor: number, wall: number, light: number, seed?: number, also?: number]; w: number; h: number; me: Vec; melee?: 'sword' | 'axe' | 'dagger'; gun?: 'handgun' | 'shotgun'; crates?: Crate[]; barrels?: Barrel[]; doors?: number[]; entry?: number }
function room({ world, look: [floor, wall, light, seed, also], w, h, me, melee = 'sword', gun = 'handgun', crates = [], barrels = [], doors = [], entry }: Room): UnitView {
  const state = setUp({ w, h, crates, barrels, starts: [me], enemies: [], doors: doors.map((y, i) => ({ id: `d${i}`, tiles: [y - 1, y].map((t) => ({ x: w - 1, y: t })) })), quiet: false, ...(entry !== undefined && { entry }) }, [{ id: 'me', name: 'You', melee, gun, grenades: 2 }], 0);
  state.status = 'fighting';
  view.load(state, { world, floor, wall, light, ...(seed !== undefined && { seed }), ...(also !== undefined && { also }) });
  return view.units.get('me')!;
}
/** Puts a model into the room, facing `yaw`, on tiles counted from the middle of their corner. */
function show(name: string, parts: Part[], x: number, z: number, yaw = 0, shade = 0, y = 0): Mesh {
  const g = forge(parts);
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  report.push(`${name}: ${g.index!.count / 3} triangles, x ${min.x.toFixed(2)}..${max.x.toFixed(2)} y ${min.y.toFixed(2)}..${max.y.toFixed(2)} z ${min.z.toFixed(2)}..${max.z.toFixed(2)}`);
  const m = new Mesh(g, solid);
  m.castShadow = name !== 'outside';
  m.receiveShadow = true;
  m.position.set(x, y, z);
  m.rotation.y = yaw;
  inner.scene.add(m);
  if (shade) {
    const [material, geometry] = view.shade;
    const s = new Mesh(geometry, material);
    s.position.set(x, 0.011, z);
    s.scale.setScalar(shade);
    s.renderOrder = 1;
    inner.scene.add(s);
  }
  return m;
}
/** A dark patch where a foot stands. */
function patch(x: number, z: number, size: number): void {
  const [material, geometry] = view.shade;
  const s = new Mesh(geometry, material);
  s.position.set(x, 0.0125, z);
  s.scale.setScalar(size);
  s.renderOrder = 1;
  inner.scene.add(s);
}
function lamp(color: string, power: number, x: number, y: number, z: number, far = 7): void {
  const l = new PointLight(color, power, far, 1.7);
  l.position.set(x, y, z);
  inner.scene.add(l);
}
const bright = spot('rgba(255,255,255,1)');
function shine(color: string, x: number, y: number, z: number, size: number, much = 0.6, tall = size): void {
  const s = new Sprite(new SpriteMaterial({ map: bright, color, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: much }));
  s.position.set(x, y, z);
  s.scale.set(size, tall, 1);
  s.renderOrder = 7;
  inner.scene.add(s);
}
const danger = (tiles: Vec[]) => view.paint(() => false, () => null, tiles, -1);
const row = (y: number, w: number): Vec[] => Array.from({ length: w }, (_, x) => ({ x, y }));
/** Lets this many seconds pass, a bit at a time, for smoke and splashes. */
const pass = (seconds: number) => { for (let t = 0; t < seconds; t += 0.05) view.step(50, true); };

interface Eye { yaw: number; pitch: number; far: number; x: number; y: number; z: number }
const from = (eye: Eye) => {
  const n = (k: string, d: number) => Number(ask.get(k) ?? d);
  view.aimCamera({ yaw: n('yaw', eye.yaw), pitch: n('pitch', eye.pitch), far: n('far', eye.far), x: n('x', eye.x), y: n('y', eye.y), z: n('z', eye.z) });
};

const SHOTS: Record<string, () => void> = {
  'captain-a': () => {
    const me = room({ world: 'pirate', look: [0, 0, 0, 5], w: 10, h: 8, me: { x: 6, y: 3 }, crates: [{ x: 2, y: 1 }, { x: 8, y: 1, tall: true }], barrels: [{ id: 'b', x: 1, y: 2, leaves: 'fire' }] });
    show('captain', captainA('stand'), 4.1, 3.5, -0.85, 2.4);
    me.body.position.set(6.15, 0, 4.5);
    me.shadow.position.set(6.15, 0.012, 4.5);
    me.body.rotation.y = -2.3;
    behind();
    lamp('#ffd9a8', 16, 6.2, 3.2, 7.2, 9);
    from({ yaw: 0.12, pitch: 0.24, far: 8, x: 4.7, y: 1.5, z: 3.5 });
  },
  'captain-b': () => {
    const me = room({ world: 'pirate', look: [0, 0, 0, 5], w: 10, h: 8, me: { x: 6, y: 3 }, crates: [{ x: 1, y: 1 }, { x: 8, y: 1, tall: true }], barrels: [{ id: 'b', x: 7, y: 1, leaves: 'fire' }] });
    show('captain', captainB(), 4.2, 3.2, -0.98, 2.4);
    me.body.position.set(6.6, 0, 4.0);
    me.shadow.position.set(6.6, 0.012, 4.0);
    me.body.rotation.y = -2.3;
    behind();
    lamp('#ffd9a8', 16, 6.2, 3.2, 7.2, 9);
    from({ yaw: 0.12, pitch: 0.24, far: 8.9, x: 4.75, y: 1.62, z: 3.5 });
  },
  'captain-fight': () => {
    const me = room({ world: 'pirate', look: [0, 0, 0, 5], w: 12, h: 8, me: { x: 3, y: 5 }, crates: [{ x: 5, y: 2 }, { x: 6, y: 5 }, { x: 2, y: 2, tall: true }, { x: 9, y: 6 }, { x: 1, y: 6 }, { x: 10, y: 2, tall: true }], barrels: [{ id: 'b', x: 7, y: 6, leaves: 'fire' }], entry: 4 });
    const boss = { x: 8.55, z: 3.45 };
    const yaw = Math.PI + 0.36;
    show('captain', captainA('haul'), boss.x, boss.z, yaw, 2.4);
    // Hooked round the waist: the shank passes in front of him, and one arm goes round his back.
    const hook = { x: 3.45, y: 0.98, z: 5.3 };
    me.body.position.set(hook.x, 0, hook.z);
    me.shadow.position.set(hook.x, 0.012, hook.z);
    me.body.rotation.y = 0.3;
    strike(me, { fall: [-0.42], lean: 0.25, nod: 0.25, footR: [0.2, 0.02, 0.03, -0.35], footL: [0.05, 0.0, -0.04, -0.3], R: { p: [0.2, 1.42, 0.52], way: [0.2, 0.9, 0.3], free: true }, L: { p: [0.35, 1.25, -0.55], way: [0.5, 0.85, -0.2], free: true } }, true);
    const hand = haulFrom().applyAxisAngle(V(0, 1, 0), yaw).add(V(boss.x, 0, boss.z));
    const crown = V(hook.x - 0.5, hook.y - 0.06, hook.z + 0.5);
    const to = hand.clone().sub(crown).normalize();
    const y = to; const z = V(0, 0, 1).addScaledVector(y, -y.z).normalize();
    show('anchor', move(anchor(), new Matrix4().makeBasis(y.clone().cross(z), y, z).setPosition(crown)), 0, 0);
    const ring = crown.clone().addScaledVector(to, RING);
    show('chain', chain([hand, hand.clone().lerp(ring, 0.33).add(V(0, -0.05, 0)), hand.clone().lerp(ring, 0.66).add(V(0, -0.05, 0)), crown.clone().addScaledVector(to, RING - 0.09)], 0.062), 0, 0);
    // His ship has two rows in its sights.
    show('ship', ship([-5.5, -2.5, -0.5, 2.5, 5.5], 15, [-2.5, 2.5]), 13.45, 4, 0, 0, 0.35);
    for (const at of [1.5, 6.5]) { shine('#ff9a3a', 12.85, 0.56, at, 1.1, 0.8); lamp('#ff8a2a', 6, 12.4, 0.8, at, 4); }
    lamp('#ffb45a', 26, 12.2, 3.4, 4, 8);
    danger([...row(1, 12), ...row(6, 12)]);
    for (const [dx, dz] of [[-0.3, 0.15], [-0.6, -0.1], [-0.9, 0.1]] as const) view.effects.dust(hook.x + 0.1 + dx, hook.z - 0.5 + dz, 0.5);
    pass(0.2);
    lamp('#ffd9a8', 7, 7.2, 2.6, 5.6, 6);
    lamp('#ffd9a8', 5, 3.6, 2.4, 6.6, 5);
    fit(10, 330, 20, 10);
  },
  'headliner-a': () => {
    const me = club({ x: 7, y: 4 });
    show('headliner', headlinerA(), 4.1, 2.9, -1.12, 2.6);
    stand(me, 6.95, 4.9, -2.2);
    from({ yaw: 0.1, pitch: 0.24, far: 8.9, x: 4.9, y: 1.4, z: 3.5 });
  },
  'headliner-b': () => {
    const me = club({ x: 7, y: 4 });
    show('headliner', headlinerB(), 4.0, 3.0, -1.1, 2.8);
    for (const s of [-0.42, 0.42]) patch(4.0 + Math.cos(1.1) * 0.16 - Math.sin(1.1) * s, 3.0 + Math.sin(1.1) * 0.16 + Math.cos(1.1) * s, 1.05);
    stand(me, 7.1, 4.6, -2.3);
    from({ yaw: 0.1, pitch: 0.24, far: 9.2, x: 4.9, y: 1.52, z: 3.5 });
  },
  'headliner-fight': () => {
    const me = room({ world: 'neon', look: [6, 2, 0, 5], w: 12, h: 8, me: { x: 9, y: 6 }, melee: 'axe', crates: [{ x: 3, y: 5 }, { x: 0, y: 4, tall: true }, { x: 7, y: 7, tall: true }, { x: 7, y: 4 }], barrels: [{ id: 'b', x: 3, y: 2, leaves: 'fire' }, { id: 'c', x: 5, y: 7, leaves: 'ice' }], entry: 6 });
    show('headliner', ask.get('who') === 'a' ? headlinerA() : headlinerB(), 6, 1.25, -Math.PI / 2, 2.4);
    // Diagonals light up red, and everything else is only pretty.
    const hot = (x: number, y: number) => (x - y + 32) % 4 < 2;
    const tiles = range(40).map((i) => ({ x: 1 + (i % 10), y: 3 + Math.floor(i / 10) }));
    show('floor', danceFloor(tiles.map(({ x, y }) => ({ x, y, ...(hot(x, y) ? { color: '#7a1428', much: 0.1 } : { color: (x + y) % 2 ? '#1f8ec8' : '#6a35d0', much: 0.5 }) }))), 0, 0);
    danger(tiles.filter(({ x, y }) => hot(x, y)));
    show('speaker', speaker(), 1.5, 1.5, -0.95, 1.5);
    show('speaker', speaker(), 10.5, 1.5, -2.2, 1.5);
    show('speaker', speaker(), 10.62, 6.5, -2.75, 1.5);
    show('speaker', speaker(true), 1.5, 6.5, -0.5, 1.5);
    show('cables', [cable([[1.6, 1.2], [2.6, 0.6], [3.6, 1.1], [4.9, 0.9]]), cable([[10.4, 1.2], [9.2, 0.7], [8.2, 1.2], [7.1, 0.9]])], 0, 0);
    stand(me, 9.38, 6.55, 0.08);
    strike(me, { hip: [0.06, -0.1, 0], lean: 0.22, twist: 0.35, footL: [0.22, 0, 0], footR: [-0.16, 0, 0.04, 0.3], L: { p: [0.36, 1.1, -0.18], way: [0.9, 0.12, 0.3], edge: [0.2, 0.9, 0], free: true }, R: { p: [0.05, 0.9, 0.42], way: [0.6, -0.5, 0.4], free: true } }, true);
    for (const [y, n] of [[1.15, 26], [1.05, 18]] as const) view.effects.spray('spark', n, 10.15, y, 6.75, -1, 1.1, 0.5, 2.6, 0.5);
    view.effects.puff(1.6, 1.5, 6.4, 0.5, 5, 0.1);
    shine('#ffd08a', 10.16, 1.12, 6.8, 0.8, 0.8);
    lamp('#ffe2f2', 8, 6, 3.4, 4.6, 7);
    lamp('#ffc890', 3, 9.9, 1.6, 7.3, 3);
    pass(0.12);
    fit(105, 20, 15, 10);
  },
  'root-a': () => {
    const me = temple({ x: 7, y: 4 });
    show('root', rootA(false), 4.3, 3.0, -1.12, 4.2);
    stand(me, 7.25, 4.75, -2.35);
    show('vine', vine(3, 1.9, false), 1.35, 4.5, -0.5, 1.3);
    from({ yaw: 0.1, pitch: 0.24, far: 9.7, x: 4.75, y: 1.62, z: 3.4 });
  },
  'root-b': () => {
    const me = temple({ x: 7, y: 4 });
    show('root', rootB(false), 4.2, 2.9, -1.12, 4.0);
    stand(me, 7.25, 4.75, -2.35);
    show('vine', vine(5, 1.7, false, '#a8327a'), 1.35, 4.5, -0.5, 1.3);
    from({ yaw: 0.1, pitch: 0.24, far: 10.2, x: 4.75, y: 1.75, z: 3.4 });
  },
  'root-fight': () => {
    const me = room({ world: 'jungle', look: [0, 2, 0, 5], w: 12, h: 8, me: { x: 4, y: 5 }, melee: 'axe', crates: [{ x: 2, y: 6 }, { x: 8, y: 4 }, { x: 10, y: 7, tall: true }, { x: 1, y: 2, tall: true }], barrels: [{ id: 'b', x: 10, y: 1, leaves: 'acid' }, { id: 'c', x: 5, y: 7, leaves: 'fire' }], entry: 5 });
    show('root', ask.get('who') === 'a' ? rootA(true) : rootB(true), 6, 2.1, -Math.PI / 2, 4);
    // One is down, one has just lost its top, and two are about to slam.
    show('vine', vine(3, 2.0, false), 9.5, 6.5, Math.PI, 1.4);
    show('vine', vine(8, 1.9, false), 1.5, 4.5, 0, 1.4);
    show('stump', vine(4, 2, true), 3.5, 5.5, -1.3, 1.3);
    show('stump', vine(6, 2, true), 9.5, 3.5, 2.4, 1.3);
    show('vine', vine(5, 1.8, false), 3.5, 1.5, -Math.PI / 2, 1.4);
    danger([...[6, 7, 8, 9].map((x) => ({ x, y: 6 })), ...[1, 2, 3, 4].map((x) => ({ x, y: 4 })), ...[1, 2, 3].map((y) => ({ x: 3, y }))]);
    shine('#ff7a30', 6, 0.95, 3.35, 0.8, 0.25);
    stand(me, 4.55, 5.75, 2.7);
    strike(me, { hip: [0.06, -0.1, 0], lean: 0.25, twist: 0.4, footL: [0.22, 0, 0], footR: [-0.16, 0, 0.04, 0.3], L: { p: [0.42, 0.95, -0.05], way: [0.85, -0.1, 0.5], edge: [0.2, 0.2, -0.9], free: true }, R: { p: [0.05, 0.9, 0.42], way: [0.6, -0.5, 0.4], free: true } }, true);
    lamp('#ffe0b0', 14, 6, 3.6, 5.8, 9);
    pass(0.1);
    fit(70, 10, 10, 10);
  },
};
/** The temple, for portraits. */
function temple(me: Vec): UnitView {
  const u = room({ world: 'jungle', look: [0, 2, 0, 5], w: 10, h: 8, me, melee: 'axe', crates: [{ x: 1, y: 1 }, { x: 8, y: 1, tall: true }], barrels: [{ id: 'b', x: 7, y: 1, leaves: 'fire' }] });
  show('outside', foliage(), 5, 0);
  sky('#07130f', '#17382c', '#3d5a34');
  lamp('#fff0cc', 17, 6.6, 3.4, 7.6, 10);
  lamp('#b8ffa0', 26, 5, 3.6, -1.2, 9);
  return u;
}
/** The roof with the dance floor, for portraits. */
function club(me: Vec): UnitView {
  const u = room({ world: 'neon', look: [6, 2, 0, 5], w: 10, h: 8, me, melee: 'axe' });
  show('speaker', speaker(), 0.95, 1.0, -1.0, 1.5);
  show('speaker', speaker(), 8.7, 1.0, -2.1, 1.5);
  const roll = some(12);
  show('floor', danceFloor(range(40).map((i) => ({ x: 1 + (i % 8), y: 3 + Math.floor(i / 8), color: ['#1b6f9a', '#5a2fa8', '#a8286a', '#1d2b6a'][Math.floor(roll(0, 3.99))]!, much: roll(0.05, 0.6) }))), 0, 0);
  show('outside', city(), 5, 0);
  sky('#080618', '#2a1450', '#7a2468');
  lamp('#ffe2f2', 14, 6.4, 3.2, 7.4, 9);
  lamp('#6fd0ff', 9, 1.6, 2.6, 5.4, 7);
  return u;
}
function stand(u: UnitView, x: number, z: number, yaw: number): void {
  u.body.position.set(x, 0, z);
  u.shadow.position.set(x, 0.012, z);
  u.body.rotation.y = yaw;
}
/** The game's own camera, with this much kept free on each side. */
const fit = (...insets: [number, number, number, number]) => { view.over = { insets: () => insets, health() {}, placed() {} }; };
/** A sky, for pictures from low enough to see one. */
function sky(top: string, middle: string, low: string, moon = false): void {
  const el = document.createElement('canvas');
  [el.width, el.height] = [1600, 900];
  const c = el.getContext('2d')!;
  const g = c.createLinearGradient(0, 0, 0, 520);
  // The far end of what lies below is black, so the sky gets there first.
  g.addColorStop(0, top); g.addColorStop(0.32, middle); g.addColorStop(0.42, low); g.addColorStop(0.6, '#04090c'); g.addColorStop(1, '#030507');
  inner.set.backdrop.mesh.visible = false;
  c.fillStyle = g; c.fillRect(0, 0, 1600, 900);
  const roll = some(5);
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,248,230,${roll(0.15, 0.8) * (1 - i / 300)})`; const r = roll(0.6, 1.9); c.beginPath(); c.arc(roll(0, 1600), roll(0, 260), r, 0, 7); c.fill(); }
  if (moon) { const m = c.createRadialGradient(1080, 70, 20, 1080, 70, 220); m.addColorStop(0, 'rgba(255,246,220,.55)'); m.addColorStop(1, 'rgba(255,246,220,0)'); c.fillStyle = m; c.fillRect(800, 0, 560, 400); c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(1080, 70, 34, 0, 7); c.fill(); }
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  inner.scene.background = t;
}
/** His ship lies behind the back wall. */
function behind(): void {
  show('outside', put(ship([-4.5, -2.7, -0.9, 0.9, 2.7, 4.5], 14), 0, 0, 0, Math.PI / 2), 5, -2.6, 0, 0, 1.5);
  sky('#0a1226', '#1d3a5c', '#2f5a72', true);
  lamp('#ffb45a', 34, 3, 3.6, -1.4, 10);
  lamp('#ffb45a', 34, 8, 3.6, -1.4, 10);
}



const shot = SHOTS[ask.get('shot') ?? 'captain-a']!;
view.step(16, true);
shot();
inner.maxRatio = Number(ask.get('ratio') ?? 2);
inner.resize();
view.step(40, true);
view.step(40);
Object.assign(window, { report });
