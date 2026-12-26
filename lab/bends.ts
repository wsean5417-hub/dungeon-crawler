/**
 * Looks for parts that tear, slide through each other or flicker, in every model and many poses.
 * bends.html?show=foreman,player  (everyone if left out)
 *
 * Tears: two ends of an edge move apart. Slips: two parts that touch at rest do not stay together.
 * Flicker: two surfaces lie so close that the graphics card cannot tell which is in front.
 */
import { BufferAttribute, type BufferGeometry, Color, Mesh, NoToneMapping, PerspectiveCamera, RawShaderMaterial, Scene, Vector3, WebGLRenderer, WebGLRenderTarget } from 'three';
import { bendCode, type Build } from '../src/render/pose';
import { forge, type Part, PROPS, unitParts } from '../src/render/real';
import { buildOf, FOE_KINDS, looksOf, partsOf, FOR_NOW, scaleOf } from '../src/render/foes';
import { THEMES } from '../src/render/theme';
import { ideas } from '../src/render/bosses';

for (const [k, f] of Object.entries(ideas)) FOR_NOW[k] = { ...f, world: 'castle' };
const ask = new URLSearchParams(location.search);
const still = (parts: Part[]) => { for (const [g] of parts) g.setAttribute('about', g.getAttribute('position').clone()); return parts; };
interface Model { name: string; build: Build; by: number; parts: () => Part[] }
const all: Model[] = [
  ...(['sword', 'dagger', 'axe'] as const).flatMap((m) => (['handgun', 'shotgun'] as const).map((g): Model => ({ name: `player ${m} ${g}`, build: 'person', by: 1, parts: () => unitParts('player', m, g) }))),
  ...(['rusher', 'marksman'] as const).map((n): Model => ({ name: n, build: 'person', by: 1, parts: () => unitParts(n as 'marksman') })),
  ...(['charger', 'flanker'] as const).map((n): Model => ({ name: n, build: 'crawler', by: 1, parts: () => unitParts(n) })),
  { name: 'smasher', build: 'brute', by: 1, parts: () => unitParts('smasher') },
  ...[...FOE_KINDS, ...Object.keys(ideas)].flatMap((k) => Array.from({ length: looksOf(k) }, (_, i): Model => ({ name: `${k}:${i}`, build: buildOf(k, i), by: scaleOf(k, i), parts: () => partsOf(k, i) }))),
  // Scenery does not move, but can flicker.
  ...Object.entries(THEMES).flatMap(([w, { props, walls }]) => [
    ...(Object.keys(PROPS) as (keyof typeof PROPS)[]).filter((k) => w === 'station' || props?.[k]).map((k): Model => ({ name: `prop ${w} ${k}`, build: 'statue', by: 1, parts: () => still(props?.[k]?.() ?? PROPS[k]()) })),
    ...walls.map((wall): Model => ({ name: `wall ${w} ${wall.name}`, build: 'statue', by: 1, parts: () => still(wall.parts(0, 2)) })),
  ]),
];
const wanted = ask.get('show')?.split(',');
const models = all.filter((m) => !wanted || wanted.some((w) => m.name.startsWith(w)));

const canvas = document.createElement('canvas');
const gl = canvas.getContext('webgl2')!;
function bender(build: Build) {
  const make = (type: number, code: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`${build}: ${gl.getShaderInfoLog(s)}`); return s; };
  const p = gl.createProgram()!;
  gl.attachShader(p, make(gl.VERTEX_SHADER, `#version 300 es\nprecision highp float;\n${bendCode(build).replace('attribute', 'in')}\nin vec3 position; in float loose; out vec3 bent; void main() { bent = bend(position, about, loose); gl_Position = vec4(0.); }`.replace('uniform float beat', `${''}uniform float beat`)));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; out vec4 c; void main() { c = vec4(1.); }'));
  gl.transformFeedbackVaryings(p, ['bent'], gl.SEPARATE_ATTRIBS);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)!);
  return p;
}
const programs = new Map<Build, WebGLProgram>();
const POSES = [[0, 0, 0], ...[3.1, 7.7, 12.4, 18.9, 23.3, 31.2, 44.8, 57.1].map((b) => [b, 0, 0]), ...[0.4, 1.2, 2, 2.8, 3.6, 4.4, 5.2, 6].map((s, i) => [5 + i * 1.7, 1, s])] as [number, number, number][];
function bent(build: Build, g: BufferGeometry): Float32Array[] {
  let p = programs.get(build);
  if (!p) programs.set(build, (p = bender(build)));
  gl.useProgram(p);
  const n = g.getAttribute('position').count;
  const surface = g.getAttribute('surface');
  const loose = Float32Array.from({ length: n }, (_, i) => (surface.getW(i) < 0 ? 1 : 0));
  for (const [name, data, size] of [['position', g.getAttribute('position').array, 3], ['about', g.getAttribute('about').array, 3], ['loose', loose, 1]] as const) {
    const at = gl.getAttribLocation(p, name);
    if (at < 0) continue;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data as Float32Array<ArrayBuffer>, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  gl.enable(gl.RASTERIZER_DISCARD);
  return POSES.map(([beat, walk, stride]) => {
    const out = gl.createBuffer();
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, out);
    gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, n * 12, gl.STATIC_READ);
    for (const [k, v] of Object.entries({ beat, walk, stride })) gl.uniform1f(gl.getUniformLocation(p, k), v);
    gl.uniform2f(gl.getUniformLocation(p, 'swing'), 0, 0);
    gl.beginTransformFeedback(gl.POINTS);
    gl.drawArrays(gl.POINTS, 0, n);
    gl.endTransformFeedback();
    const got = new Float32Array(n * 3);
    gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, got);
    gl.deleteBuffer(out);
    return got;
  });
}

const three = new WebGLRenderer();
three.toneMapping = NoToneMapping;
const SIDE = 700;
const target = new WebGLRenderTarget(SIDE, SIDE);
/** Pixels where a tiny push decides which part is seen. Thin lines, where two parts cross, do not count. */
function flicker(g: BufferGeometry, owner: Float32Array, names: string[]): [string, number][] {
  const n = owner.length;
  const near = new Map<string, number>();
  g.setAttribute('owner', new BufferAttribute(owner, 1));
  const scene = new Scene();
  scene.background = new Color(0);
  const m = new RawShaderMaterial({
    uniforms: { seed: { value: 0 } },
    vertexShader: `precision highp float; attribute vec3 position; attribute float owner; uniform mat4 projectionMatrix, modelViewMatrix; uniform float seed; varying float who;
void main() { who = owner; vec4 at = modelViewMatrix * vec4(position, 1.); at.xyz *= 1. - .0009 * (fract(sin(owner * 12.9898 + seed * 78.233) * 4375.5453) - .5) / length(at.xyz) * 2.; gl_Position = projectionMatrix * at; }`,
    fragmentShader: 'precision highp float; varying float who; void main() { float w = floor(who + 1.5); gl_FragColor = vec4(floor(w / 256.) / 255., mod(w, 256.) / 255., 0., 1.); }',
  });
  scene.add(new Mesh(g, m));
  g.computeBoundingSphere();
  const { center, radius } = g.boundingSphere!;
  const cam = new PerspectiveCamera(14, 1, 1, 60);
  const shot = (seed: number) => { m.uniforms.seed!.value = seed; three.setRenderTarget(target); three.render(scene, cam); const px = new Uint8Array(SIDE * SIDE * 4); three.readRenderTargetPixels(target, 0, 0, SIDE, SIDE, px); return Uint16Array.from({ length: SIDE * SIDE }, (_, i) => px[i * 4]! * 256 + px[i * 4 + 1]!); };
  for (const [turn, up] of [[0.4, 0.75], [1.9, 0.75], [3.5, 0.75], [5, 0.75], [0, 0.1], [3.1, 0.1]] as const) {
    cam.position.set(Math.cos(turn) * Math.cos(up), Math.sin(up), Math.sin(turn) * Math.cos(up)).multiplyScalar(radius / Math.sin(0.122)).add(center);
    cam.lookAt(center);
    cam.updateMatrixWorld();
    const [a, ...rest] = [1, 2, 3, 4].map(shot) as [Uint16Array, ...Uint16Array[]];
    for (const b of rest) for (let y = 2; y < SIDE - 2; y++) for (let x = 2; x < SIDE - 2; x++) {
      const i = y * SIDE + x;
      if (a[i] === b[i] || !a[i] || !b[i]) continue;
      let thick = true;
      for (const d of [1, -1, 2, -2, SIDE, -SIDE, 2 * SIDE, -2 * SIDE]) if (a[i + d] === b[i + d]) { thick = false; break; }
      if (!thick) continue;
      const pair = [a[i]! - 1, b[i]! - 1].sort((p, q) => p - q).map((k) => names[k]).join(' | ');
      near.set(pair, (near.get(pair) ?? 0) + 1);
    }
  }
  m.dispose();
  void n;
  return [...near].filter(([, k]) => k > 12).sort((p, q) => q[1] - p[1]);
}

const report: string[] = [];
async function check({ name, build, by, parts: make }: Model) {
  const parts = make();
  const names = parts.map(([g, m], i) => { g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new Vector3()).divideScalar(by); return `#${i} ${m[0]} at ${c.toArray().map((n) => n.toFixed(2))}`; });
  const owner = Float32Array.from(parts.flatMap(([g], i) => Array.from({ length: g.getAttribute('position').count }, () => i)));
  const g = forge(parts);
  const rest = g.getAttribute('position').array as Float32Array;
  const poses = bent(build, g);
  const far = (p: ArrayLike<number>, a: number, b: number) => Math.hypot(p[a * 3]! - p[b * 3]!, p[a * 3 + 1]! - p[b * 3 + 1]!, p[a * 3 + 2]! - p[b * 3 + 2]!);
  const surface = g.getAttribute('surface');
  // Tears.
  const tears = new Map<string, number>();
  const index = g.index!.array;
  for (let i = 0; i < index.length; i += 3) for (const [a, b] of [[index[i]!, index[i + 1]!], [index[i + 1]!, index[i + 2]!]] as const) {
    const was = far(rest, a, b);
    let worst = 0;
    for (const p of poses) worst = Math.max(worst, Math.abs(far(p, a, b) - was));
    if (worst > 0.03 + was * 0.6) { const k = names[owner[a]!]!; tears.set(k, Math.max(tears.get(k) ?? 0, worst)); }
  }
  // Slips.
  // Hair, beards and collars slide over each other as a head turns.
  const about = g.getAttribute('about');
  const onHead = (i: number) => Math.abs(about.getX(i) - 0.03 * by) < 1e-4 && Math.abs(about.getY(i) - 1.335 * by) < 1e-4;
  const CELL = 0.02;
  const cells = new Map<string, number[]>();
  const key = (i: number, dx = 0, dy = 0, dz = 0) => `${Math.floor(rest[i * 3]! / CELL) + dx},${Math.floor(rest[i * 3 + 1]! / CELL) + dy},${Math.floor(rest[i * 3 + 2]! / CELL) + dz}`;
  for (let i = 0; i < owner.length; i++) { const k = key(i); const c = cells.get(k); if (c) c.push(i); else cells.set(k, [i]); }
  const slips = new Map<string, number>();
  for (let i = 0; i < owner.length; i++) for (const dx of [0, 1]) for (const dy of [0, 1]) for (const dz of [0, 1]) for (const j of cells.get(key(i, dx, dy, dz)) ?? []) {
    if (owner[i] === owner[j] || onHead(i) !== onHead(j) || (surface.getW(i) < 0) !== (surface.getW(j) < 0)) continue;
    const was = far(rest, i, j);
    if (was > CELL) continue;
    const pair = [owner[i]!, owner[j]!].sort((a, b) => a - b).map((k) => names[k]).join(' | ');
    let worst = slips.get(pair) ?? 0;
    for (const p of poses) worst = Math.max(worst, far(p, i, j) - was);
    slips.set(pair, worst);
  }
  const bad = [...slips].filter(([, k]) => k > 0.05 * by).sort((a, b) => b[1] - a[1]);
  const torn = [...tears].sort((a, b) => b[1] - a[1]);
  const glint = flicker(g, owner, names);
  report.push(`${name} (${build}): ${torn.length} torn, ${bad.length} slip, ${glint.length} flicker`);
  const some = Number(ask.get('some') ?? 4);
  for (const [k, v] of torn.slice(0, some)) report.push(`   torn ${v.toFixed(3)} ${k}`);
  for (const [k, v] of bad.slice(0, some)) report.push(`   slip ${v.toFixed(3)} ${k}`);
  for (const [k, v] of glint.slice(0, some)) report.push(`   flicker ${v} ${k}`);
  g.dispose();
}
(async () => { for (const m of models) await check(m); Object.assign(window, { report }); })().catch((e) => { report.push(String(e?.stack ?? e)); Object.assign(window, { report }); });
