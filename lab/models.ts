/**
 * Looks at models outside the game: from the front, side and back, and as small as in a fight.
 * player:axe-shotgun-close is the player, and old:player the old one with sword and handgun.
 * trooper:0 to trooper:5 are the troopers, three marksmen first; trooper:0-close is what one looks like close by.
 * Close by: chest, left, behind, hands, feet, face.
 * models.html?show=queen,crab:1,old:charger&views=front,side,game&size=300&walk=1&t=4
 */
import { ACESFilmicToneMapping, BufferAttribute, Color, DirectionalLight, Group, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, Scene, Vector3, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { type Build, Pose } from '../src/render/pose';
import { playerModel, trooperSteps } from '../src/render/body';
import { atOnce } from '../src/render/steps';
import { forge, realMaterial, realUnit, spot, unitParts } from '../src/render/real';
import { buildOf, partsOf, realFoe, FOR_NOW, realMound, worldOf } from '../src/render/foes';
import { propOf } from '../src/render/theme';
import { ideas } from '../src/render/bosses';

for (const [k, f] of Object.entries(ideas)) FOR_NOW[k] = { ...f, world: 'castle' };
const ask = new URLSearchParams(location.search);
const size = Number(ask.get('size') ?? 300);
const views = (ask.get('views') ?? 'front,side,back,game').split(',');
const show = (ask.get('show') ?? 'spitter').split(',');
const time = Number(ask.get('t') ?? 3);
const across = Number(ask.get('across') ?? 1);
const FLOOR: Record<string, string> = { station: '#565d61', mine: '#b9cbd6', jungle: '#4d5b3a', volcano: '#1f1a18', castle: '#3b3836', pirate: '#5f4128', neon: '#1c1a26', tomb: '#7e6848' };
const LAMP: Record<string, string> = { station: '#ffd9a0', mine: '#ffd9a0', jungle: '#fff2c4', volcano: '#ff6a2d', castle: '#ffb060', pirate: '#ffd9a0', neon: '#ff3bbd', tomb: '#ffb468' };

const wide = views.reduce((n, v) => n + (v === 'game' ? size * 0.62 : size), 0);
const rows = Math.ceil(show.length / across);
const gl = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
gl.setPixelRatio(2);
gl.setSize(wide * across, rows * size);
gl.setScissorTest(true);
gl.shadowMap.enabled = true;
gl.shadowMap.type = PCFShadowMap;
gl.toneMapping = ACESFilmicToneMapping;
gl.toneMappingExposure = 1.2;
document.body.append(gl.domElement);

const scene = new Scene();
const maker = new PMREMGenerator(gl);
scene.environment = maker.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.4;
const sun = new DirectionalLight('#ffeedd', 1.9);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2.5, bottom: -2, near: 1, far: 20 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
const rim = new DirectionalLight(0xa9d4ff, 2.6);
const lamp = new PointLight('#ffd9a0', 9, 7, 1.7);
const floor = new Mesh(new PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial());
const shade = new Mesh(new PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2).translate(0, 0.01, 0), new MeshBasicMaterial({ map: spot('rgba(0,0,0,.85)'), transparent: true, depthWrite: false }));
const ground = realMaterial();
floor.material = ground as never;
{
  const n = floor.geometry.getAttribute('position').count;
  const fill = (k: string, v: number[]) => floor.geometry.setAttribute(k, new BufferAttribute(new Float32Array(Array.from({ length: n }, () => v).flat()), v.length));
  fill('color', [1, 1, 1]);
  fill('surface', [0.8, 0.1, 0, 0.4]);
}
floor.receiveShadow = true;
scene.add(sun, sun.target, rim, lamp, floor, shade);

const report: string[] = [];
show.forEach((name, i) => {
  const [kind, variant = '0'] = name.split(':') as [string, string?];
  const old = kind === 'old';
  const [melee = 'sword', gun = 'handgun', detail = 'room'] = kind === 'player' && variant !== '0' ? variant.split('-') : [];
  const geometry = kind === 'trooper' ? atOnce(trooperSteps(+variant[0]! < 3 ? 'marksman' : 'hunter', +variant[0]! % 3, variant.endsWith('close') ? 'close' : 'room')) : kind === 'player' ? playerModel(melee as 'sword', gun as 'handgun', detail as 'room') : old && variant === 'player' ? forge(unitParts('player')) : old ? realUnit(variant as 'charger') : kind === 'prop' ? ((w, k, s) => propOf(w as 'station', k as 'crate', +(s ?? 0)))(...(variant.split('-') as [string, string, string?])) : kind === 'mound' ? realMound() : realFoe(kind, Number(variant));
  const build: Build = kind === 'player' || kind === 'trooper' ? 'hero' : old ? (variant === 'smasher' ? 'brute' : variant === 'charger' || variant === 'flanker' ? 'crawler' : 'person') : kind === 'mound' || kind === 'prop' ? 'statue' : buildOf(kind, Number(variant));
  const pose = new Pose(build);
  (pose as unknown as { own: number }).own = i * 3.7;
  pose.update(time * 1000, 0, 0, 0, 0);
  if (ask.get('walk')) {
    let x = 0;
    for (let k = 0; k < 40; k++) pose.update(time * 1000, 0.05, (x += Number(ask.get('walk')) * 0.04), 0, 0);
  }
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const f = (n: number) => n.toFixed(2);
  report.push(`${name} ${build}: ${geometry.index!.count / 3} triangles, x ${f(min.x)}..${f(max.x)} y ${f(min.y)}..${f(max.y)} z ${f(min.z)}..${f(max.z)}`);
    if (ask.get('tally')) {
    const n = partsOf(kind, Number(variant)).map(([g, m]) => { g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new Vector3()); return [(g.index?.count ?? g.getAttribute('position').count) / 3, `${m[0]} at ${c.toArray().map(f)}`] as const; });
    report.push(...n.sort((a, b) => b[0] - a[0]).slice(0, 26).map(([k, w]) => `    ${k} ${w}`));
  }
  const mesh = new Mesh(geometry, pose.material);
  mesh.castShadow = mesh.receiveShadow = true;
  const body = new Group();
  body.add(mesh);
  scene.add(body);
  const world = ask.get('world') ?? (old || kind === 'player' || kind === 'trooper' ? 'station' : kind === 'mound' ? 'mine' : (kind === 'prop' ? variant.split('-')[0]! : worldOf(kind)));
  ground.color = new Color(FLOOR[world]!);
  lamp.color.set(LAMP[world]!);
  const tall = Math.max(1.1, max.y, (max.x - min.x) * 0.8, (max.z - min.z) * 0.8);
  let left = (i % across) * wide;
  const bottom = (rows - 1 - Math.floor(i / across)) * size;
  for (const v of views) {
    const w = v === 'game' ? size * 0.62 : size;
    const cam = new PerspectiveCamera(28, w / size, 0.1, 60);
    const spin = v === 'behind' ? 2.3 : v === 'left' ? Math.PI - 0.35 : v === 'chest' || v === 'hands' ? -1.05 : v === 'side' ? 0 : v === 'back' ? 2.4 : v === 'face' ? -1.35 : -0.75;
    body.rotation.y = v === 'game' ? Math.PI + 0.35 : spin;
    scene.background = new Color('#22282c').lerp(new Color(FLOOR[world]!), 0.3);
    if (v === 'game') {
      // 95 pixels to a tile, as on an ordinary screen.
      const far = Math.hypot(15, 13.5);
      cam.position.set(0, 15, 13.5);
      cam.fov = (2 * Math.atan(size / 95 / 2 / far) * 180) / Math.PI;
      cam.lookAt(0, 0.45, 0);
    } else if (v === 'behind' || v === 'left' || v === 'chest' || v === 'hands' || v === 'feet') {
      cam.fov = v === 'chest' || v === 'behind' || v === 'left' ? 9 : 7;
      const y = v === 'chest' || v === 'behind' || v === 'left' ? 1.08 : v === 'hands' ? 0.93 : 0.25;
      cam.position.set(0, y + 1.2, 6);
      cam.lookAt(0, y, 0);
    } else if (v === 'face') {
      cam.fov = 12;
      cam.position.set(0, max.y * 0.95, 6);
      cam.lookAt(new Vector3(0, max.y * 0.84, 0));
    } else {
      cam.position.set(0, tall * 0.55 + tall * 1.1, tall * 2.5);
      cam.lookAt(0, tall * 0.46, 0);
    }
    cam.updateProjectionMatrix();
    sun.position.set(-5, 9, 4);
    rim.position.set(5, 5, -7);
    lamp.position.set(1.2, 1.4, v === 'game' ? -1.6 : 1.6);
    gl.setViewport(left, bottom, w, size);
    gl.setScissor(left, bottom, w, size);
    gl.render(scene, cam);
    left += w;
  }
  scene.remove(body);
});
Object.assign(window, { report });
