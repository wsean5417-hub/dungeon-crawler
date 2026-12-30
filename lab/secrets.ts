/** Mock-ups of secret rooms: `window.secret(world, 'faint' | 'clear' | 'hole' | 'room')`, where the first two are the wall before it breaks. See notes/secrets.md. */
import { BufferAttribute, BufferGeometry, Color, DirectionalLight, DodecahedronGeometry, Group, type Material, Matrix4, Mesh, PlaneGeometry, PointLight, Vector3 } from 'three';
import { setUp } from '../src/engine/scenarios';
import type { WorldId } from '../src/engine/worlds';
import '../src/render/body/chosen';
import { ball, forge, glow, move, type Part, plain, realMaterial, slab, type Stuff, taper, V } from '../src/render/real';
import { propOf } from '../src/render/theme';
import { litterOf } from '../src/render/works';
import { View } from '../src/render/view';

const noise = (x: number, y: number, z = 0): number => {
  const h = (a: number, b: number, c: number) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const f = (t: number) => t * t * (3 - 2 * t);
  const [u, v, w] = [f(x - i), f(y - j), f(z - k)];
  const m = (a: number, b: number, t: number) => a + (b - a) * t;
  return m(m(m(h(i, j, k), h(i + 1, j, k), u), m(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), m(m(h(i, j, k + 1), h(i + 1, j, k + 1), u), m(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w);
};
const rocky = (x: number, y: number, z = 0) => noise(x, y, z) * 0.55 + noise(x * 2.3, y * 2.3, z * 2.3) * 0.3 + noise(x * 5.1, y * 5.1, z * 5.1) * 0.15;
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

interface Place {
  what: string;
  /** Three layers of the wall from the bottom up, and the floor. */
  layers: [string, string, string];
  floor: string;
  lamp: string;
  /** Light that falls in through the hole. */
  day: string;
  own: () => Part[];
}
const lantern = (x: number, z: number, light: string): Part[] => [
  [slab(0.16, 0.04, 0.16, x, 0.02, z), ['#2a2622', 0.6, 0.7, 0, 0.3]], [ball(0.075, x, 0.14, z, [1, 1.3, 1], 12), glow(light, 5)], [slab(0.17, 0.04, 0.17, x, 0.27, z), ['#2a2622', 0.6, 0.7, 0, 0.3]],
  ...[-1, 1].flatMap((a) => [-1, 1].map((b): Part => [plain(0.014, 0.24, 0.014, x + a * 0.07, 0.14, z + b * 0.07), ['#2a2622', 0.6, 0.7, 0, 0.3]])),
];
const roots = (color: string, many: number): Part[] => Array.from({ length: many }, (_, i) => {
  const x = 0.5 + (i * 5.3) / many + noise(i, 3) * 0.5;
  const parts: Part[] = [];
  let a = V(x, 1.75, 0.02);
  for (let k = 0; k < 6; k++) {
    const b = a.clone().add(V((noise(i * 3, k * 2.1) - 0.5) * 0.36, -0.19 - noise(i, k) * 0.1, 0.05 + noise(k, i * 2) * 0.05));
    parts.push([taper(a, b, 0.05 - k * 0.007, 0.043 - k * 0.007, 7), [color, 0.9, 0, 0, 1.6]]);
    a = b;
  }
  return parts;
}).flat();
const stones = (many: number, at: (i: number) => [number, number, number, number], stuff: Stuff): Part[] => Array.from({ length: many }, (_, i) => {
  const [x, y, z, r] = at(i);
  const g = new DodecahedronGeometry(r, 1);
  const p = g.getAttribute('position');
  for (let n = 0; n < p.count; n++) { const s = 0.72 + noise(p.getX(n) * 6 / r * 0.2 + i * 7, p.getY(n) * 6 / r * 0.2, p.getZ(n) * 6 / r * 0.2) * 0.55; p.setXYZ(n, p.getX(n) * s, p.getY(n) * s * 0.72, p.getZ(n) * s); }
  g.computeVertexNormals();
  g.rotateY(i * 2.4).translate(x, y, z);
  return [g, stuff];
});
const pillars = (stuff: Stuff, at: [number, number][]): Part[] => at.flatMap(([x, z]): Part[] => [[slab(0.16, 1.6, 0.16, x, 0.8, z, 0.02), stuff], [slab(0.3, 0.12, 0.26, x, 1.6, z, 0.02), stuff]]);
const bones = (x: number, z: number): Part[] => {
  const b: Stuff = ['#b3a37e', 0.6, 0, 0, 1];
  return [[ball(0.1, x, 0.1, z, [1.1, 1, 0.9], 14), b], [ball(0.028, x - 0.035, 0.11, z + 0.08, [1, 1, 0.6], 8), ['#0a0806', 1, 0, 0, 0]], [ball(0.028, x + 0.035, 0.11, z + 0.08, [1, 1, 0.6], 8), ['#0a0806', 1, 0, 0, 0]],
    ...[0.2, 0.32, 0.43].map((d, i): Part => [taper(V(x + d, 0.03, z - 0.12 + i * 0.05), V(x + d + 0.05, 0.035, z + 0.18), 0.02, 0.016, 7), b])];
};
const crystals = (at: [number, number, number][], color: string): Part[] => at.flatMap(([x, z, s], n) => [0, 1, 2, 3].map((i): Part => {
  const a = i * 1.9 + n; return [taper(V(x, 0, z), V(x + Math.cos(a) * 0.18 * s, (0.62 - i * 0.12) * s, z + Math.sin(a) * 0.14 * s), 0.085 * s, 0.012, 6), [color, 0.12, 0.1, 0.12, 0.3]];
}));
const pipe = (points: Vector3[], r: number, stuff: Stuff): Part[] => points.slice(1).flatMap((p, i): Part[] => [[taper(points[i]!, p, r, r, 12), stuff], [ball(r * 1.25, p.x, p.y, p.z, [1, 1, 1], 12), stuff]]);
const cracks = (color: string, lines: [number, number, number, number][]): Part[] => lines.flatMap(([x, z, a, l], n) => {
  const parts: Part[] = [];
  let [from, turn] = [V(x, 0.05, z), a];
  for (let k = 0; k < 7; k++) {
    turn = a + (noise(n * 3 + k * 1.3, 5) - 0.5) * 2.4;
    const to = from.clone().add(V(Math.cos(turn), 0, Math.sin(turn)).multiplyScalar(l * 0.24));
    const wide = 0.016 * (1 - Math.abs(k - 3) / 4.5);
    parts.push([taper(from, to, wide, wide * 0.8, 5), glow(color, 2.2)]);
    from = to;
  }
  return parts;
});

const WOOD: Stuff = ['#5a3f27', 0.8, 0, 0, 1.2];
const PLACES: Record<WorldId, Place> = {
  station: { what: 'asteroid', layers: ['#3b3a40', '#4b4850', '#2f2e35'], floor: '#45434a', lamp: '#ffb468', day: '#a8d4ff', own: () => [
    ...pipe([V(0.1, 1.1, 0.22), V(3.6, 1.1, 0.2), V(3.6, 0.2, 0.25)], 0.06, ['#70492c', 0.5, 0.7, 0, 0.6]), ...pipe([V(4.3, 1.75, 0.15), V(4.4, 0.75, 0.2), V(5.9, 0.7, 0.3)], 0.045, ['#5c656b', 0.4, 0.85, 0, 0.4]), ...lantern(1.55, 1.05, '#ffb468'), ...lantern(5.1, 2.5, '#ffb468')] },
  pirate: { what: 'cave', layers: ['#4a4136', '#5d5142', '#3a332b'], floor: '#8a7450', lamp: '#ffae55', day: '#9fd8e8', own: () => [...pillars(WOOD, [[0.45, 0.35], [5.5, 0.35]]), [slab(5.4, 0.16, 0.2, 3, 1.62, 0.3, 0.02), WOOD], ...bones(4.6, 3.2), ...lantern(1.6, 1.0, '#ffae55'), ...lantern(4.9, 2.3, '#ffae55')] },
  mine: { what: 'ice cave', layers: ['#3c4c5c', '#6f8fa6', '#a9c4d3'], floor: '#64798a', lamp: '#ffbf70', day: '#c8e6ff', own: () => [...pillars(WOOD, [[0.45, 0.35], [5.5, 0.35]]), [slab(5.4, 0.16, 0.2, 3, 1.62, 0.3, 0.02), WOOD], ...crystals([[4.5, 0.6, 1.25], [0.6, 2.9, 0.8], [5.4, 3.0, 0.7]], '#1668c8'), ...lantern(1.6, 1.05, '#ffbf70')] },
  castle: { what: 'cellar', layers: ['#38333a', '#453b36', '#33291f'], floor: '#423a35', lamp: '#ff9a45', day: '#b9b4ff', own: () => [...roots('#3a2a1c', 7), ...bones(4.4, 3.3), ...lantern(1.55, 1.0, '#ff9a45'), ...lantern(5.1, 2.4, '#ff9a45')] },
  jungle: { what: 'root cellar', layers: ['#3f3a28', '#4a3c24', '#33421f'], floor: '#4b4129', lamp: '#ffc266', day: '#c4f0a0', own: () => [...roots('#5b4427', 12), ...lantern(1.6, 1.05, '#ffc266'), ...stones(9, (i) => [0.5 + i * 0.6, 1.66 + noise(i, 1) * 0.1, 0.05, 0.16], ['#40601f', 0.95, 0, 0, 2])] },
  volcano: { what: 'lava tube', layers: ['#2c2422', '#352a27', '#1f1a1a'], floor: '#2e2725', lamp: '#ff7a2a', day: '#ffb27a', own: () => [...cracks('#ff5a14', [[1.0, 2.6, 0.5, 0.7], [1.5, 2.75, -0.5, 0.5], [4.3, 3.4, 0.2, 0.8], [4.9, 3.2, -0.7, 0.5], [4.4, 1.5, 1.2, 0.6], [2.6, 1.0, 0.3, 0.7]]), ...lantern(1.6, 1.05, '#ff7a2a')] },
  neon: { what: 'old sewer', layers: ['#33313a', '#54352f', '#3b2a2c'], floor: '#35333b', lamp: '#ff4fc8', day: '#8f8bff', own: () => [
    ...pipe([V(0.1, 1.25, 0.2), V(5.9, 1.25, 0.2)], 0.09, ['#4b5560', 0.4, 0.8, 0, 0.5]), ...pipe([V(4.7, 1.7, 0.2), V(4.7, 0.1, 0.25)], 0.06, ['#70492c', 0.5, 0.7, 0, 0.6]), [plain(1.1, 0.035, 0.03, 2.9, 0.92, 0.2), glow('#ff4fc8', 5)], [plain(0.7, 0.035, 0.03, 2.9, 0.78, 0.2), glow('#38e0ff', 5)], ...lantern(1.55, 1.05, '#38e0ff')] },
  tomb: { what: 'buried chamber', layers: ['#7a5b38', '#8d6c45', '#a48255'], floor: '#96764c', lamp: '#ffb048', day: '#ffe2a8', own: () => [...pillars(['#a0814f', 0.85, 0, 0, 1], [[0.5, 0.4], [5.45, 0.4]]), ...bones(4.5, 3.2), ...lantern(1.6, 1.05, '#ffb048'), ...lantern(5.1, 2.4, '#ffb048')] },
};

const [W, H] = [6, 4.6];
/** Less than 0 inside the cave. */
const edge = (x: number, z: number) => {
  const [dx, dz] = [Math.abs(x - W / 2) - (W / 2 - 1), Math.abs(z - H / 2) - (H / 2 - 1)];
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0) - 1 + (rocky(x * 0.9, z * 0.9, 5) - 0.5) * 0.7;
};
function cave(p: Place): BufferGeometry {
  const [nx, nz] = [300, 260];
  const g = new PlaneGeometry(W + 8, H + 7, nx, nz).rotateX(-Math.PI / 2).translate(W / 2, 0, H / 2 - 0.4);
  const at = g.getAttribute('position');
  const color = new Float32Array(at.count * 3);
  const surface = new Float32Array(at.count * 4);
  const [c, d] = [new Color(), new Color()];
  for (let i = 0; i < at.count; i++) {
    let [x, z] = [at.getX(i), at.getZ(i)];
    const e = edge(x, z);
    // High at the back, low in front so that one can look in, and open where the hole is.
    const back = 1 - step(H * 0.35, H * 0.95, z);
    const open = step(0.95, 0.5, Math.abs(x - W / 2)) * step(H * 0.6, H * 0.85, z);
    const high = (0.22 + back * 1.65) * (1 - open * 0.95) + (rocky(x * 1.7, z * 1.7) - 0.5) * 0.34 * (1 - open);
    const rise = step(-0.05, 0.34, e);
    const y = rise * high + (1 - rise) * ((rocky(x * 2.2, z * 2.2, 9) - 0.5) * 0.1 + rocky(x * 9, z * 9, 2) * 0.03);
    // Ledges in the wall.
    const ledge = rise > 0.02 && rise < 0.98 ? (rocky(x * 3, y * 4.5, z * 3) - 0.5) * 0.34 : 0;
    x += ledge * Math.sign(x - W / 2) * step(0.4, 1, Math.abs(x - W / 2) / (W / 2)); z += ledge * (z < H / 2 ? -1 : 1) * 0.8;
    at.setXYZ(i, x, y, z);
    const t = y / 1.8 + (rocky(x * 1.4, y * 3, z * 1.4) - 0.5) * 0.5;
    c.set(p.layers[0]).lerp(d.set(p.layers[1]), step(0.18, 0.4, t)).lerp(d.set(p.layers[2]), step(0.6, 0.85, t));
    c.lerp(d.set(p.floor), 1 - step(0.02, 0.35, rise));
    c.multiplyScalar(0.75 + rocky(x * 6, y * 6, z * 6) * 0.55);
    // The ground around it goes dark.
    c.multiplyScalar(1 - 0.97 * step(0.3, 1.5, e));
    color.set([c.r, c.g, c.b], i * 3);
    surface.set([0.92, 0, 0, 0.39], i * 4);
  }
  g.setAttribute('color', new BufferAttribute(color, 3));
  g.setAttribute('surface', new BufferAttribute(surface, 4));
  g.computeVertexNormals();
  return g;
}

const view = new View(document.getElementById('view') as HTMLCanvasElement, document.getElementById('labels')!);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const inner = view as any;
const extra = new Group();
inner.scene.add(extra);
const put = (g: BufferGeometry, m: Material, x = 0, z = 0, turn = 0, by = 1): Mesh => {
  const o = new Mesh(g, m);
  o.position.set(x, 0, z); o.rotation.y = turn; o.scale.setScalar(by);
  o.castShadow = o.receiveShadow = true;
  extra.add(o);
  return o;
};
const lamp = (color: string, power: number, x: number, y: number, z: number, far = 7) => { const l = new PointLight(color, power, far, 1.6); l.position.set(x, y, z); extra.add(l); };

/** How far the hole reaches from its middle, at an angle. */
const jag = (a: number) => 0.56 + (noise(Math.cos(a) * 2.2 + 4, Math.sin(a) * 2.2 + 4) - 0.5) * 0.34 + (noise(Math.cos(a) * 6 + 9, Math.sin(a) * 6 + 3) - 0.5) * 0.16;
const CX = 3;
const CY = 0.56;

function load(world: WorldId, x: number, y: number, w: number, h: number) {
  const state = setUp({ w, h, crates: [], barrels: [], pickups: [], starts: [{ x, y }], enemies: [], doors: [{ id: 'door', tiles: [2, 3].map((t) => ({ x: w - 1, y: t })) }], quiet: false }, [{ id: 'me', name: 'You', melee: 'axe', gun: 'handgun' }], 0);
  view.load(state, { world, floor: 0, wall: 0, light: 0, seed: 3 } as never);
  extra.clear();
}
async function secret(world: WorldId, what: 'hole' | 'room' | 'faint' | 'clear'): Promise<void> {
  const p = PLACES[world];
  const { set } = inner;
  inner.scene.background = null;
  set.group.visible = true;
  if (what === 'faint' || what === 'clear') {
    load(world, 4, 2, 7, 5);
    const clear = what === 'clear';
    // Cracks that run out from the middle and branch.
    const lines: [number, number, number, number][] = [];
    const run = (x: number, y: number, a: number, left: number, wide: number) => {
      for (let k = 0; k < left && lines.length < 90; k++) {
        a += (noise(lines.length * 7.7, 3) - 0.5) * 2.3;
        const l = 0.06 + noise(lines.length, 8) * 0.07;
        const [u, v] = [x + Math.cos(a) * l, y + Math.sin(a) * l];
        lines.push([x, y, u, v]);
        [x, y] = [u, v];
        if (k > 0 && noise(lines.length * 2.9, 6) > 0.6) run(x, y, a + (noise(lines.length, 1) > 0.5 ? 0.9 : -0.9), Math.floor((left - k) / 2), wide * 0.7);
      }
    };
    for (let i = 0; i < (clear ? 9 : 6); i++) run(CX, CY + 0.04, (i / (clear ? 9 : 6)) * Math.PI * 2 + 0.3 + noise(i * 5, 2) * 0.4, clear ? 7 : 5, 1);
    const m = realMaterial();
    const usual = m.onBeforeCompile;
    const light = new Color(p.lamp);
    m.onBeforeCompile = (s, r) => {
      usual.call(m, s, r);
      s.fragmentShader = s.fragmentShader.replace('void main() {', `const vec4 CRACK[${lines.length}] = vec4[${lines.length}](${lines.map((l) => `vec4(${l.map((n) => n.toFixed(3)).join(',')})`).join(',')});
float crack() { float d = 9.; vec2 p = vSpot.xy + (vec2(grit(vSpot * 14.), grit(vSpot.yxz * 14.)) - .5) * .012;
  for (int i = 0; i < ${lines.length}; i++) { vec2 a = CRACK[i].xy, b = CRACK[i].zw - a; float t = clamp(dot(p - a, b) / dot(b, b), 0., 1.); d = min(d, length(p - a - b * t) + .012 * smoothstep(.1, .62, length(p - vec2(${CX.toFixed(2)}, ${CY})))); } return d; }
void main() {`)
        .replace('#include <roughnessmap_fragment>', `float split = vSpot.z < .4 ? crack() : 9.;
diffuseColor.rgb *= mix(1., 0., smoothstep(${clear ? '.022, .012' : '.016, .008'}, split)) * mix(1., .6, smoothstep(.05, .015, split));
#include <roughnessmap_fragment>`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (split < 9.) totalEmissiveRadiance = totalEmissiveRadiance * (1. - smoothstep(.02, .012, split)) + vec3(${light.r.toFixed(3)}, ${light.g.toFixed(3)}, ${light.b.toFixed(3)}) * smoothstep(${clear ? '.42' : '.1'}, .03, length(vSpot.xy - vec2(${CX.toFixed(2)}, ${CY}))) * smoothstep(.009, .002, split) * ${clear ? '5.' : '2.'};`);
    };
    m.customProgramCacheKey = () => `${world} ${what}`;
    set.room.material = m;
    // A little of it has crumbled off.
    put(forge(stones(clear ? 14 : 7, (i) => { const s = 0.018 + noise(i, 5) ** 2 * 0.035; return [CX + (noise(i * 3.7, 1) - 0.5) * 0.9, s * 0.4, 0.05 + noise(i * 2.3, 7) * 0.28, s]; }, [p.layers[1], 0.92, 0, 0, 1.6])), set.solid);
    const red = realMaterial({ color: 0xf0562e });
    put(propOf(world, 'barrel'), red, CX - 1, 0.55);
    view.aimCamera({ yaw: 0.18, pitch: 0.52, far: 7.6, x: CX + 0.3, y: 0.45, z: 0.9 } as never);
  } else if (what === 'hole') {
    load(world, 4, 2, 7, 5);
    const m = realMaterial();
    const usual = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      usual.call(m, s, r);
      const steps = Array.from({ length: 48 }, (_, i) => jag((i / 48) * Math.PI * 2).toFixed(3));
      s.fragmentShader = s.fragmentShader.replace('void main() {', `const float JAG[48] = float[48](${steps.join(',')});
void main() {
  if (vSpot.z < .3) { vec2 d = vSpot.xy - vec2(${CX.toFixed(2)}, ${CY}); float a = atan(d.y, d.x) / 6.2831853; a = (a < 0. ? a + 1. : a) * 48.; int i = int(a) % 48;
    if (length(d) < mix(JAG[i], JAG[(i + 1) % 48], fract(a)) * vec2(1., 1.12).x) discard; }`);
    };
    m.customProgramCacheKey = () => 'hole';
    set.room.material = m;
    const rock: Stuff = [p.layers[1], 0.92, 0, 0, 1.6];
    const main = new Color(p.layers[1]);
    // Broken edges all round, a passage that slopes away behind them, and rubble.
    const parts: Part[] = [];
    parts.push(...stones(40, (i) => { const a = (i / 40) * Math.PI * 2; const r = jag(a) + 0.03; return [CX + Math.cos(a) * r, Math.max(0.02, CY + Math.sin(a) * r), -0.1 - noise(i, 8) * 0.16, 0.055 + noise(i, 2) * 0.055]; }, rock));
    const inside: Part[] = [];
    const deep = (by: number): Stuff => [`#${main.clone().multiplyScalar(by).getHexString()}`, 0.95, 0, 0, 1.2];
    for (let k = 0; k < 6; k++) inside.push(...stones(26, (i) => { const a = (i / 26) * Math.PI * 1.36 - 0.56; const r = 0.86 - k * 0.075; return [CX + Math.cos(a) * r, Math.max(-0.05, CY - k * 0.1 + Math.sin(a) * r * 0.86), -0.45 - k * 0.2, 0.19]; }, deep(0.3 - k * 0.05)));
    inside.push([plain(1.5, 0.04, 1.8, CX, -0.02, -0.7), deep(0.2)], [plain(1.5, 1, 0.05, CX, 0.4, -1.55), ['#020202', 1, 0, 0, 0]]);
    parts.push(...inside);
    parts.push(...stones(44, (i) => { const [u, v] = [noise(i * 3.7, 1), noise(i * 2.3, 7)]; const s = 0.022 + noise(i, 5) ** 3 * 0.12; return [CX + (u - 0.5) * (1.3 + v), s * 0.35, 0.06 + v * v * 0.95, s]; }, rock));
    parts.push(...stones(9, (i) => [CX + (i % 2 ? 1 : -1) * (0.36 + noise(i, 4) * 0.22), 0.04 + (i > 6 ? 0.1 : 0), 0.1 + noise(i, 6) * 0.22, 0.08 + noise(i, 9) * 0.05], rock));
    put(forge(parts), set.solid);
    lamp(p.lamp, 0.8, CX + 0.1, 0.3, -1.25, 1.6);
    view.aimCamera({ yaw: 0.18, pitch: 0.52, far: 7.6, x: CX + 0.3, y: 0.45, z: 0.9 } as never);
  } else {
    load(world, 3, 3, 6, 5);
    set.group.visible = false;
    for (const o of inner.scene.children) if (o !== extra && o !== set.group && o.isMesh && !o.isInstancedMesh && o.position.x > 5.5) o.visible = false;
    inner.scene.background = new Color('#020203');
    inner.scene.environmentIntensity = 0.34;
    put(cave(p), realMaterial());
    put(forge(p.own()), set.solid);
    // Rocks sticking out of the walls, more and larger ones further down.
    const wall: Part[] = [];
    for (let i = 0; i < 210; i++) {
      const u = (i * 0.61803) % 1;
      const y = noise(i * 1.7, 4) ** 1.5 * 1.7;
      // Round the left, the back and the right.
      const l = u * (W + 2 * H - 1.6);
      let [x, z] = l < H - 0.8 ? [0, H - 0.8 - l] : l < H - 0.8 + W ? [l - H + 0.8, 0] : [W, l - W - H + 0.8];
      const [nx, nz] = [W / 2 - x, H / 2 - z];
      const n = Math.hypot(nx, nz);
      for (let k = 0; k < 60 && edge(x, z) > 0.1 + y * 0.09; k++) { x += (nx / n) * 0.03; z += (nz / n) * 0.03; }
      if (z > H - 1.1 || y > 0.35 + (1 - step(H * 0.35, H * 0.95, z)) * 1.4) continue;
      const s = 0.07 + noise(i, 11) ** 2 * 0.24 * (1 - y * 0.3);
      const c = new Color(p.layers[y < 0.5 ? 0 : y < 1.1 ? 1 : 2]).multiplyScalar(0.8 + noise(i, 13) * 0.6);
      wall.push(...stones(1, () => [x, y, z, s], [`#${c.getHexString()}`, 0.9, 0, 0, 1.2]));
    }
    put(forge(wall), set.solid);
    // The reward in the middle, on something that belongs there.
    put(propOf(world, 'crate', 1), set.solid, 1.15, 1.0, 0.25);
    put(propOf(world, 'tall', 1), set.solid, 4.75, 0.85, -0.2);
    const { small, large } = litterOf(world);
    large.slice(0, 2).forEach((g, i) => put(g, set.solid, [0.95, 5.05][i]!, [2.15, 1.95][i]!, i));
    small.slice(0, 7).forEach((g, i) => put(g, set.solid, [2.1, 3.9, 1.7, 5.0, 1.3, 4.1, 2.3][i]!, [0.75, 0.7, 3.5, 3.0, 3.2, 1.2, 1.4][i]!, i * 1.7));
    put(forge(stones(22, (i) => { const s = 0.04 + noise(i, 5) ** 2 * 0.14; return [W / 2 + (noise(i * 3.1, 2) - 0.5) * 1.9, s * 0.3, H - 0.55 + noise(i, 3) * 0.7, s]; }, [p.layers[1], 0.92, 0, 0, 1.6])), set.solid);
    put(propOf(world, 'stand'), set.solid, 3, 1.75);
    put(propOf(world, 'medCell'), set.solid, 3, 1.75, 0.3, 1.5).position.y = 0.12;
    lamp('#7dffb0', 1.1, 3, 0.7, 1.8, 2.2);
    lamp(p.lamp, 11, 1.6, 0.75, 1.25);
    lamp(p.lamp, 8, 4.8, 0.9, 2.2);
    lamp(p.day, 6, 3, 1.2, 4.9, 4.5);
    const day = new DirectionalLight(p.day, 0.55);
    day.position.set(1.5, 7, 8); day.target.position.set(3, 0, 2); day.castShadow = true;
    day.shadow.mapSize.set(2048, 2048); day.shadow.normalBias = 0.03;
    Object.assign(day.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, far: 20 });
    extra.add(day, day.target);
    view.aimCamera({ yaw: 0.22, pitch: 0.78, far: 11, x: 3, y: 0.35, z: 2 } as never);
  }
}
Object.assign(window, { secret, view, Matrix4, move });
