/** Draws one room in several draft art styles, chosen with ?style=. Not part of the game. */
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { barrelGeometry, crateGeometry, doorGeometry, flameGeometry, roomGeometry, tallCrateGeometry, unitGeometry } from '../src/render/models';

type Look = 'cartoon' | 'comic' | 'stylised' | 'miniature' | 'pixel' | 'gritty' | 'realistic';
const q = new URLSearchParams(location.search);
const look = (q.get('style') ?? 'cartoon') as Look;
const theme = q.get('theme');
/** Outlines round people, as an extra on the styles that have none. */
const edged = q.has('edges');
const W = innerWidth, H = innerHeight;
const real = look === 'gritty' || look === 'realistic';
const flat = look === 'cartoon' || look === 'comic' || look === 'pixel';

const renderer = new T.WebGLRenderer({ antialias: look !== 'pixel', preserveDrawingBuffer: true });
renderer.setPixelRatio(look === 'pixel' ? 0.28 : devicePixelRatio);
renderer.setSize(W, H);
if (look === 'pixel') renderer.domElement.style.imageRendering = 'pixelated';
renderer.shadowMap.enabled = !flat;
renderer.shadowMap.type = T.PCFShadowMap;
document.body.append(renderer.domElement);
const scene = new T.Scene();

/** Tints for the draft worlds: floor, walls, trim, background. */
const THEMES: Record<string, [string, string, string, string]> = {
  ship: ['#3f7276', '#4d8f89', '#ff7a3d', '#14282c'],
  ice: ['#9cc9dc', '#5f93b5', '#dff6ff', '#10202e'],
  castle: ['#7d6f63', '#5f544d', '#c23b3b', '#1b1512'],
  jungle: ['#5f7a45', '#4b5f3a', '#e0b84c', '#121c10'],
  volcano: ['#4a3b3b', '#5b3030', '#ff7a1f', '#170c0a'],
  neon: ['#2c2850', '#3b2f73', '#ff4fc3', '#0b0918'],
};
const [floorC, wallC, trimC, backC] = THEMES[theme ?? 'ship']!;
const dim = look === 'realistic' ? 0.35 : look === 'gritty' ? 0.45 : 1;
scene.background = new T.Color(real ? '#04090b' : backC);
void dim;

/** Worn metal, drawn once: scratches, grime and panel seams, plus the bumps to match. */
function worn(size: number, base: string, seams: boolean, seed: number) {
  let s = seed;
  const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) >>> 8) / 2 ** 24;
  const make = () => { const c = document.createElement('canvas'); c.width = c.height = size; return [c, c.getContext('2d')!] as const; };
  const [cc, c] = make(), [bc, b] = make(), [rc, ro] = make();
  c.fillStyle = base; c.fillRect(0, 0, size, size); b.fillStyle = '#808080'; b.fillRect(0, 0, size, size); ro.fillStyle = '#7a7a7a'; ro.fillRect(0, 0, size, size);
  for (let i = 0; i < 260; i++) { const x = r() * size, y = r() * size, w = 10 + r() * 90; const g = c.createRadialGradient(x, y, 0, x, y, w); const dark = r() < 0.65; g.addColorStop(0, dark ? 'rgba(0,0,0,.13)' : 'rgba(190,170,140,.07)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - w, y - w, w * 2, w * 2); ro.fillStyle = `rgba(${dark ? '230,230,230' : '40,40,40'},.06)`; ro.beginPath(); ro.arc(x, y, w * 0.6, 0, 7); ro.fill(); }
  for (let i = 0; i < 240; i++) { const x = r() * size, y = r() * size, a = r() * 7, l = 6 + r() * 60; for (const [g, col] of [[c, 'rgba(255,255,255,.10)'], [b, 'rgba(40,40,40,.5)'], [ro, 'rgba(20,20,20,.35)']] as const) { g.strokeStyle = col; g.lineWidth = 0.6 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
  if (seams) { for (const g of [c, b]) { g.strokeStyle = 'rgba(0,0,0,.85)'; g.lineWidth = size * 0.022; g.strokeRect(0, 0, size, size); g.lineWidth = size * 0.006; g.strokeRect(size * 0.09, size * 0.09, size * 0.82, size * 0.82); g.fillStyle = 'rgba(0,0,0,.7)'; for (const x of [0.06, 0.94]) for (const y of [0.06, 0.94]) { g.beginPath(); g.arc(x * size, y * size, size * 0.013, 0, 7); g.fill(); } } }
  const tex = (e: HTMLCanvasElement, srgb = false) => { const t = new T.CanvasTexture(e); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
  return { map: tex(cc, true), bumpMap: tex(bc), roughnessMap: tex(rc) };
}
const ramp = new T.DataTexture(new Uint8Array(look === 'comic' ? [70, 255] : [120, 190, 255]), look === 'comic' ? 2 : 3, 1, T.RedFormat);
ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;

type Stuff = 'metal' | 'skin' | 'cloth' | 'plain';
function material(kind: Stuff, opts: { color?: string; opacity?: number } = {}): T.Material {
  const color = opts.color ?? '#ffffff';
  const vertexColors = !opts.color;
  const see = opts.opacity ? { transparent: true, opacity: opts.opacity } : {};
  if (flat) return new T.MeshToonMaterial({ vertexColors, color, gradientMap: ramp, ...see });
  if (look === 'stylised') return new T.MeshStandardMaterial({ vertexColors, color, roughness: kind === 'metal' ? 0.45 : 0.75, metalness: 0.05, ...see });
  if (look === 'miniature') return new T.MeshPhysicalMaterial({ vertexColors, color, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35, ...see });
  if (kind === 'skin') return new T.MeshPhysicalMaterial({ vertexColors, color, roughness: 0.45, clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0.4, ...see });
  return new T.MeshStandardMaterial({ vertexColors, color, roughness: kind === 'metal' ? 0.42 : 0.8, metalness: kind === 'metal' ? 0.65 : 0.05, ...see });
}
const ink = new T.MeshBasicMaterial({ color: look === 'comic' ? 0x000000 : 0x0b181b, side: T.BackSide });
ink.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normal * ${look === 'comic' ? '0.05' : '0.028'};`); };
function put(g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, turn = 0, outline = false) {
  const o = new T.Group(), mesh = new T.Mesh(g, m);
  mesh.castShadow = mesh.receiveShadow = true; o.add(mesh);
  if (outline && (look === 'cartoon' || look === 'comic' || edged)) o.add(new T.Mesh(g, ink));
  o.position.set(x, y, z); o.rotation.y = turn; scene.add(o); return o;
}
/** Mutes the toy colours for the serious styles. */
function mute(g: T.BufferGeometry, amount: number, light: number) {
  g = g.clone(); const a = g.getAttribute('color'), c = new T.Color(), hsl = { h: 0, s: 0, l: 0 };
  for (let i = 0; i < a.count; i++) { c.fromBufferAttribute(a, i).getHSL(hsl); c.setHSL(hsl.h, hsl.s * amount, hsl.l * light); a.setXYZ(i, c.r, c.g, c.b); }
  return g;
}
const w = 10, h = 8;

// Floor
if (real) {
  const m = worn(512, '#' + new T.Color(floorC).lerp(new T.Color('#5a5d5e'), look === 'realistic' ? 0.75 : 0.45).getHexString(), true, 9);
  for (const t of Object.values(m)) t.repeat.set(w, h);
  const f = new T.Mesh(new T.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ ...m, bumpScale: 2.2, metalness: 0.55, roughness: 0.8 }));
  f.position.set(w / 2, 0, h / 2); f.receiveShadow = true; scene.add(f);
} else for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const c = new T.Color(floorC).multiplyScalar((x + y) % 2 ? 0.9 : 1);
  const g = look === 'miniature' ? new T.BoxGeometry(0.95, 0.12, 0.95).translate(0, -0.06, 0) : new T.PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2);
  const f = new T.Mesh(g, flat ? new T.MeshBasicMaterial({ color: c }) : material('plain', { color: '#' + c.getHexString() }));
  f.position.set(x + 0.5, 0, y + 0.5); f.receiveShadow = true; scene.add(f);
}
// Walls
if (real) {
  const m = worn(512, '#' + new T.Color(wallC).lerp(new T.Color('#4a4f52'), 0.7).getHexString(), true, 4);
  const wall = (ww: number, hh: number, d: number, x: number, y: number, z: number) => { const mm = Object.fromEntries(Object.entries(m).map(([k, t]) => { const c = t.clone(); c.repeat.set(Math.max(ww, d) / 1.6, hh / 1.6); return [k, c]; })); const o = new T.Mesh(new T.BoxGeometry(ww, hh, d), new T.MeshStandardMaterial({ ...mm, bumpScale: 2, metalness: 0.6, roughness: 0.75 })); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); };
  wall(w + 0.8, 1.9, 0.4, w / 2, 0.95, -0.2); wall(0.4, 0.7, h + 0.4, -0.2, 0.35, h / 2); wall(0.4, 0.7, 3, w + 0.2, 0.35, 1.5); wall(0.4, 0.7, 3, w + 0.2, 0.35, h - 1.5); wall(w + 0.8, 0.3, 0.4, w / 2, 0, h + 0.2);
  for (let i = 0; i < 6; i++) { const p = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, w, 10).rotateZ(Math.PI / 2), new T.MeshStandardMaterial({ color: i % 2 ? '#5b4a3a' : '#33383b', metalness: 0.8, roughness: 0.4 })); if (i < 3) { p.position.set(w / 2, 1.5 + i * 0.13, 0.08); p.castShadow = true; scene.add(p); } }
  for (const x of [0.15, 0.5, 0.85]) { const l = new T.Mesh(new T.BoxGeometry(1.1, 0.08, 0.05), new T.MeshStandardMaterial({ color: '#000', emissive: look === 'realistic' ? '#ffe2b8' : trimC, emissiveIntensity: 5 })); l.position.set(x * w, 1.2, 0.03); scene.add(l); const p = new T.PointLight(look === 'realistic' ? '#ffd9a8' : trimC, 9, 6); p.position.set(x * w, 1.3, 0.7); scene.add(p); }
} else {
  const g = roomGeometry(w, h).clone(), a = g.getAttribute('color'), c = new T.Color(), hsl = { h: 0, s: 0, l: 0 }, to = { h: 0, s: 0, l: 0 }, tr = new T.Color(trimC);
  new T.Color(wallC).getHSL(to);
  if (theme && theme !== 'ship') for (let i = 0; i < a.count; i++) { c.fromBufferAttribute(a, i).getHSL(hsl); if (hsl.s > 0.8 && hsl.l < 0.7) c.copy(tr); else if (hsl.l < 0.75) c.setHSL(to.h, to.s, hsl.l); a.setXYZ(i, c.r, c.g, c.b); }
  put(g, material('metal'));
}
put(real ? mute(doorGeometry(), 0.55, 0.45) : doorGeometry(), material('metal'), w + 0.25, 0, h / 2);

// Furniture and people
const fix = (g: T.BufferGeometry) => (look === 'realistic' ? mute(g, 0.5, 0.42) : look === 'gritty' ? mute(g, 0.7, 0.6) : g);
const crate = fix(crateGeometry()), tall = fix(tallCrateGeometry());
if (real) {
  // Bolted cases with proper panels, instead of toy boxes.
  const m = worn(256, look === 'realistic' ? '#5b5a45' : '#6b5a3a', true, 21), mat = new T.MeshStandardMaterial({ ...m, bumpScale: 3, metalness: 0.45, roughness: 0.75 });
  const edge = new T.MeshStandardMaterial({ color: '#23272a', metalness: 0.8, roughness: 0.4 });
  const box = (x: number, z: number, hh: number) => { const o = new T.Mesh(new T.BoxGeometry(0.82, hh, 0.82), mat); o.position.set(x + 0.5, hh / 2, z + 0.5); o.castShadow = o.receiveShadow = true; scene.add(o); for (const dx of [-0.41, 0.41]) for (const dz of [-0.41, 0.41]) { const e = new T.Mesh(new T.BoxGeometry(0.07, hh + 0.03, 0.07), edge); e.position.set(x + 0.5 + dx, hh / 2, z + 0.5 + dz); e.castShadow = true; scene.add(e); } for (const y of [0.04, hh]) for (const [a, b, dx, dz] of [[0.9, 0.07, 0, 0.41], [0.9, 0.07, 0, -0.41], [0.07, 0.9, 0.41, 0], [0.07, 0.9, -0.41, 0]] as const) { const e = new T.Mesh(new T.BoxGeometry(a, 0.07, b), edge); e.position.set(x + 0.5 + dx, y, z + 0.5 + dz); scene.add(e); } };
  for (const [x, y] of [[2, 2], [4, 5], [5, 1], [6, 6]] as const) box(x, y, 0.62);
  for (const [x, y] of [[4, 3], [7, 4]] as const) box(x, y, 1.35);
} else {
  for (const [x, y] of [[2, 2], [4, 5], [5, 1], [6, 6]] as const) put(crate, material('metal'), x + 0.5, 0, y + 0.5);
  for (const [x, y] of [[4, 3], [7, 4]] as const) put(tall, material('metal', flat ? {} : {}), x + 0.5, 0, y + 0.5);
}
const barrel = fix(barrelGeometry());
put(barrel, new (flat ? T.MeshToonMaterial : T.MeshStandardMaterial)({ vertexColors: true, color: real ? 0x9a2f1a : 0xf0562e, ...(flat ? { gradientMap: ramp } : { metalness: real ? 0.6 : 0.1, roughness: 0.45 }) } as object), 6.5, 0, 3.5);
const fire = new T.MeshBasicMaterial({ vertexColors: true, ...(real && { color: new T.Color(3, 2, 1.4) }) });
for (const [x, y] of [[8, 1], [8, 2]] as const) { put(flameGeometry(), fire, x + 0.5, 0, y + 0.5); if (!flat) { const p = new T.PointLight('#ff7a1f', 14, 4); p.position.set(x + 0.5, 0.6, y + 0.5); scene.add(p); } }

/** Lumpy living tissue: the same shapes with more points, pushed about by noise. */
function organic(kind: 'charger' | 'flanker' | 'smasher') {
  const o = new T.Group();
  const noise = (v: T.Vector3) => Math.sin(v.x * 21 + v.y * 7) * Math.sin(v.y * 19 + v.z * 5) * Math.sin(v.z * 23 + v.x * 3);
  const skin = { charger: '#4f5d2c', flanker: '#24443f', smasher: '#5c2b38' }[kind];
  const m = new T.MeshPhysicalMaterial({ ...worn(256, skin, false, 33), bumpScale: 5, roughness: 0.6, clearcoat: 0.55, clearcoatRoughness: 0.3 });
  const bone = new T.MeshStandardMaterial({ color: '#b3a688', roughness: 0.55 });
  const blob = (r: number, x: number, y: number, z: number, s: [number, number, number] = [1, 1, 1], mat: T.Material = m) => { const g = new T.SphereGeometry(r, 48, 32); g.scale(...s); const p = g.getAttribute('position'), n = g.getAttribute('normal'), v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = noise(v) * 0.028 + Math.max(0, Math.sin(v.x * 26)) * 0.012; p.setXYZ(i, v.x + n.getX(i) * k, v.y + n.getY(i) * k, v.z + n.getZ(i) * k); } g.computeVertexNormals(); const b = new T.Mesh(g, mat); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; o.add(b); return b; };
  const bar = (a: T.Vector3, b: T.Vector3, r1: number, r2: number, mat: T.Material) => { const g = new T.CylinderGeometry(r2, r1, a.distanceTo(b), 10); const c = new T.Mesh(g, mat); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); c.castShadow = true; o.add(c); };
  const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  const eye = new T.MeshStandardMaterial({ color: '#200', emissive: '#ffb02e', emissiveIntensity: 3 });
  if (kind === 'smasher') {
    blob(0.42, 0, 0.82, 0, [0.95, 1.05, 1.1]); blob(0.3, 0.12, 1.08, 0.25); blob(0.3, 0.12, 1.08, -0.25); blob(0.19, 0.36, 1.14, 0, [1.2, 1, 0.9]);
    for (const z of [0.5, -0.5]) { bar(V(0.1, 1.05, z * 0.8), V(0.3, 0.62, z * 1.15), 0.14, 0.12, m); blob(0.2, 0.36, 0.45, z * 1.1, [1.1, 1, 1]); bar(V(0, 0.55, z * 0.45), V(0.02, 0.05, z * 0.5), 0.19, 0.13, m); bar(V(0.45, 1.24, z * 0.25), V(0.72, 1.5, z * 0.55), 0.06, 0.005, bone); }
    for (const z of [0.07, -0.07]) { const e = new T.Mesh(new T.SphereGeometry(0.03, 12, 8), eye); e.position.set(0.57, 1.2, z); o.add(e); }
    for (let i = 0; i < 5; i++) bar(V(-0.25 - i * 0.03, 1.2 - i * 0.16, 0), V(-0.48 - i * 0.02, 1.32 - i * 0.18, 0), 0.05, 0.004, bone);
  } else {
    const low = kind === 'flanker' ? 0.8 : 1;
    blob(0.27, -0.15, 0.34 * low, 0, [1.4, 0.8, 0.95]); blob(0.22, 0.18, 0.36 * low, 0, [1.1, 0.8, 0.95]); blob(0.15, 0.46, 0.36 * low, 0, [1.3, 0.8, 0.95]);
    for (const x of [-0.32, -0.05, 0.2]) for (const z of [1, -1]) { const k = V(x + 0.03, 0.42 * low, 0.46 * z); bar(V(x, 0.32 * low, 0.17 * z), k, 0.05, 0.035, m); bar(k, V(x + 0.06, 0, 0.6 * z), 0.035, 0.008, bone); }
    for (const z of [0.07, -0.07]) { bar(V(0.6, 0.32 * low, z), V(0.76, 0.24 * low, z * 0.4), 0.03, 0.004, bone); for (const y of [0.4, 0.45]) { const e = new T.Mesh(new T.SphereGeometry(0.022, 12, 8), eye); e.position.set(0.56, y * low, z * 1.4); o.add(e); } }
    if (kind === 'charger') for (const z of [0.1, -0.1]) bar(V(0.42, 0.45, z), V(0.72, 0.68, z * 1.7), 0.045, 0.004, bone); else { bar(V(-0.45, 0.3, 0), V(-0.8, 0.42, 0.05), 0.1, 0.05, m); bar(V(-0.8, 0.42, 0.05), V(-1.02, 0.68, 0.02), 0.05, 0.004, bone); }
    for (let i = 0; i < 4; i++) bar(V(-0.38 + i * 0.15, 0.5 * low, 0), V(-0.46 + i * 0.15, 0.68 * low, 0), 0.035, 0.004, bone);
  }
  return o;
}
/** A person in armour, with believable proportions. */
function trooper(suit: string, plate: string, glow: string, blade: boolean) {
  const o = new T.Group(), cloth = new T.MeshStandardMaterial({ color: suit, roughness: 0.85 }), armour = new T.MeshStandardMaterial({ ...worn(256, plate, false, 12), bumpScale: 2, metalness: 0.45, roughness: 0.75 }), gun = new T.MeshStandardMaterial({ color: '#1c1f22', metalness: 0.75, roughness: 0.35 }), lit = new T.MeshStandardMaterial({ color: '#000', emissive: glow, emissiveIntensity: 3 });
  const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  const limb = (a: T.Vector3, b: T.Vector3, r: number, m: T.Material) => { const c = new T.Mesh(new T.CapsuleGeometry(r, a.distanceTo(b), 6, 16), m); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); c.castShadow = c.receiveShadow = true; o.add(c); };
  const slab = (ww: number, hh: number, d: number, x: number, y: number, z: number, m: T.Material, tilt = 0) => { const c = new T.Mesh(new T.CapsuleGeometry(0.5, 0.35, 6, 20), m); c.scale.set(ww, hh / 1.35, d); c.position.set(x, y, z); c.rotation.z = tilt; c.castShadow = c.receiveShadow = true; o.add(c); };
  for (const z of [1, -1]) { limb(V(0, 0.68, 0.09 * z), V(0.07, 0.38, 0.13 * z), 0.075, cloth); limb(V(0.07, 0.38, 0.13 * z), V(-0.03, 0.09, 0.14 * z), 0.06, armour); slab(0.24, 0.1, 0.12, 0.02, 0.05, 0.14 * z, gun); slab(0.18, 0.17, 0.19, 0, 1.12, 0.23 * z, armour); }
  slab(0.3, 0.5, 0.42, 0, 0.95, 0, armour, -0.08); slab(0.24, 0.2, 0.32, 0, 0.7, 0, cloth); slab(0.18, 0.4, 0.3, -0.2, 0.98, 0, gun);
  const head = new T.Mesh(new T.SphereGeometry(0.13, 32, 24), armour); head.scale.set(1.1, 1.15, 1); head.position.set(0.04, 1.35, 0); head.castShadow = true; o.add(head);
  const visor = new T.Mesh(new T.SphereGeometry(0.115, 32, 24), new T.MeshPhysicalMaterial({ color: '#0a0d10', roughness: 0.08, metalness: 0.4, clearcoat: 1 })); visor.position.set(0.085, 1.345, 0); o.add(visor);
  limb(V(0, 1.1, 0.24), V(0.12, 0.88, 0.27), 0.05, cloth); limb(V(0.12, 0.88, 0.27), V(0.34, 0.93, 0.16), 0.045, armour);
  limb(V(0, 1.1, -0.24), V(0.14, 0.86, -0.25), 0.05, cloth); limb(V(0.14, 0.86, -0.25), V(0.34, 0.92, blade ? -0.3 : 0.04), 0.045, armour);
  const bit = (ww: number, hh: number, d: number, x: number, y: number, z: number, m: T.Material) => { const c = new T.Mesh(new T.BoxGeometry(ww, hh, d), m); c.position.set(x, y, z); c.castShadow = true; o.add(c); };
  if (blade) { bit(0.22, 0.07, 0.05, 0.45, 0.97, 0.16, gun); bit(0.1, 0.05, 0.05, 0.36, 0.93, -0.3, gun); bit(0.62, 0.045, 0.012, 0.72, 0.96, -0.3, lit); } else { bit(0.62, 0.08, 0.06, 0.42, 0.98, 0.12, gun); bit(0.1, 0.15, 0.05, 0.36, 0.88, 0.12, gun); bit(0.16, 0.05, 0.045, 0.36, 1.05, 0.12, gun); }
  bit(0.012, 0.03, 0.12, 0.155, 1.02, 0, lit);
  return o;
}
const people: [('player' | 'charger' | 'flanker' | 'marksman' | 'hunter' | 'smasher'), number, number, number][] = [['player', 1, 4, -0.3], ['charger', 5, 6, 3.0], ['flanker', 3, 1, 2.2], ['marksman', 8, 3, 3.3], ['hunter', 8, 6, 3.4], ['smasher', 6, 2, 2.8]];
for (const [who, x, y, turn] of people) {
  if (look === 'realistic' || look === 'gritty') {
    const o = who === 'player' ? trooper('#3a3630', look === 'realistic' ? '#a4552b' : '#c9622c', '#7fe9ff', true) : who === 'marksman' ? trooper('#23272d', '#4c5a70', '#ff3b46', false) : who === 'hunter' ? trooper('#1f2124', '#3b3f45', '#ff9a2e', false) : organic(who);
    if (edged) {
      const glow = new T.MeshBasicMaterial({ color: who === 'player' ? '#58d8ff' : { charger: '#9be24a', flanker: '#35d6b4', marksman: '#ff4d5a', hunter: '#ff9a2e', smasher: '#ff5fa8' }[who], side: T.BackSide });
      glow.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.03;'); };
      const parts: T.Mesh[] = []; o.traverse((m) => { if (m instanceof T.Mesh) parts.push(m); });
      for (const m of parts) { const g = m.clone(); g.material = glow; g.castShadow = false; m.parent!.add(g); }
    }
    o.position.set(x + 0.5, 0, y + 0.5); o.rotation.y = turn; scene.add(o);
  } else put(unitGeometry(who), material(who === 'player' || who === 'marksman' || who === 'hunter' ? 'cloth' : 'skin'), x + 0.5, 0, y + 0.5, turn, true);
}

// Light
const sun = new T.DirectionalLight(real ? (look === 'realistic' ? '#ffe9cf' : '#9fc4ff') : '#fff3dc', real ? (look === 'realistic' ? 1.9 : 1.3) : flat ? 2.2 : 2.6);
sun.position.set(w / 2 - 4, 9, h / 2 + 5); sun.target.position.set(w / 2, 0, h / 2); scene.add(sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
scene.add(new T.AmbientLight('#bfe3e6', flat ? 1.5 : real ? 0.12 : 0.35));
if (!flat) { const p = new T.PMREMGenerator(renderer); scene.environment = p.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = look === 'realistic' ? 0.4 : look === 'gritty' ? 0.25 : 0.2; renderer.toneMapping = real ? T.ACESFilmicToneMapping : T.NeutralToneMapping; renderer.toneMappingExposure = real ? 1.2 : 0.82; }
// A light from behind picks people out from the floor.
if (real) { const rim = new T.DirectionalLight('#a9d4ff', 2.6); rim.position.set(w / 2 + 3, 5, -8); rim.target.position.set(w / 2, 0, h / 2); scene.add(rim, rim.target); const front = new T.DirectionalLight('#ffffff', 0.9); front.position.set(w / 2, 6, h + 8); front.target.position.set(w / 2, 0.5, h / 2); scene.add(front, front.target); }

const camera = new T.PerspectiveCamera(28, W / H, 1, 60);
camera.position.set(w / 2, 15, h / 2 + 13.5); camera.lookAt(w / 2, 0.2, h / 2 + 0.2); camera.zoom = Math.min(1.15, (W / H) / 1.35); camera.updateProjectionMatrix();
if (!flat) {
  // Soft darkening where things meet the floor.
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const m = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, opacity: real ? 0.9 : 0.45 });
  for (const [x, y, s] of [...people.map((p) => [p[1], p[2], 1.25]), [2, 2, 1.5], [4, 5, 1.5], [5, 1, 1.5], [6, 6, 1.5], [4, 3, 1.5], [7, 4, 1.5], [6, 3, 1.1]] as const) { const o = new T.Mesh(new T.PlaneGeometry(s!, s!).rotateX(-Math.PI / 2), m); o.position.set(x! + 0.5, 0.008, y! + 0.5); scene.add(o); }
}
let draw = () => renderer.render(scene, camera);
if (real) {
  const c = new EffectComposer(renderer, new T.WebGLRenderTarget(W * devicePixelRatio, H * devicePixelRatio, { type: T.HalfFloatType, samples: 4 }));
  c.addPass(new RenderPass(scene, camera));
  c.addPass(new UnrealBloomPass(new T.Vector2(W, H), look === 'gritty' ? 0.55 : 0.3, 0.5, 0.95)); c.addPass(new OutputPass());
  draw = () => c.render();
}
draw(); draw();
renderer.info.autoReset = false; renderer.info.reset(); draw();
Object.assign(window, { done: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles } });
