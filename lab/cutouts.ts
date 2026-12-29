/** Weapons and the player on nothing at all, for pictures of menus: `window.cut(kind, width, height, tilt, turn)` gives a PNG. */
import { ACESFilmicToneMapping, DirectionalLight, Group, Mesh, OrthographicCamera, PMREMGenerator, Scene, Vector3, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { playerModel } from '../src/render/body';
import '../src/render/body/chosen';
import { Pose } from '../src/render/pose';
import { realMaterial, realWeapon } from '../src/render/real';

const gl = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
gl.toneMapping = ACESFilmicToneMapping;
gl.toneMappingExposure = 1.25;
gl.setClearColor(0, 0);
const scene = new Scene();
scene.environment = new PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.75;
const [key, rim] = [new DirectionalLight('#fff1e0', 2.8), new DirectionalLight('#a9d4ff', 1.8)];
key.position.set(-3, 5, 5);
rim.position.set(5, 3, -3);
scene.add(key, rim);

function cut(kind: string, w: number, h: number, tilt = 0, turn = 0, melee = 'axe', gun = 'handgun'): string {
  const me = kind === 'player';
  const pose = me ? new Pose('hero') : null;
  pose?.update(3000, 0, 0, 0, 0);
  const g = me ? playerModel(melee as 'axe', gun as 'handgun') : realWeapon(kind as 'sword');
  const mesh = new Mesh(g, pose?.material ?? realMaterial());
  const box = new Group();
  box.add(mesh);
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const mid = new Vector3().addVectors(min, max).multiplyScalar(0.5);
  mesh.position.copy(mid).negate();
  box.rotation.set(0, turn, tilt, 'ZYX');
  scene.add(box);
  box.updateMatrixWorld(true);
  // As large as fits, whichever way it is turned.
  const at = g.getAttribute('position');
  const v = new Vector3();
  let [x0, x1, y0, y1] = [9, -9, 9, -9];
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld);
    [x0, x1, y0, y1] = [Math.min(x0, v.x), Math.max(x1, v.x), Math.min(y0, v.y), Math.max(y1, v.y)];
  }
  const s = Math.max((x1 - x0) / w, (y1 - y0) / h) * 1.04;
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const cam = new OrthographicCamera(cx - (s * w) / 2, cx + (s * w) / 2, cy + (s * h) / 2, cy - (s * h) / 2, 0.1, 20);
  cam.position.z = 10;
  gl.setSize(w, h);
  gl.render(scene, cam);
  const out = gl.domElement.toDataURL('image/png');
  scene.remove(box);
  return out;
}
Object.assign(window, { cut });
