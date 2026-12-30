/** Small pictures of everyone in the room, for the turn order. Each is drawn once, when somebody like that first turns up. */
import { type BufferGeometry, Color, DataUtils, DirectionalLight, HalfFloatType, Mesh, PerspectiveCamera, Scene, type Texture, Vector3, type WebGLRenderer, WebGLRenderTarget } from 'three';
import { realMaterial } from './real';

const SIZE = 112;
/** Where to look, as a share of its height, and how much of that height to show. People are shown from the chest up, everything else whole. */
const people = { at: 0.87, show: 0.33 };
const CLOSE: Record<string, { at: number; show: number }> = {
  player: people, trooper: people, pirate: people, cannoneer: people, miner: people, knight: people, armour: people, stoker: people, hammerer: people, thug: people, bouncer: people,
  claude: { at: 0.72, show: 0.62 }, commander: people, warden: people, twin: people, foreman: people, captain: { at: 0.74, show: 0.4 }, headliner: { at: 0.5, show: 0.62 }, root: { at: 0.8, show: 0.52 }, vine: { at: 0.74, show: 0.6 }, mummy: people, statue: people, ghost: { at: 0.8, show: 0.5 }, brute: { at: 0.72, show: 0.78 }, yeti: { at: 0.8, show: 0.55 },
};

const kept = new Map<string, string>();
let studio: { scene: Scene; camera: PerspectiveCamera; mesh: Mesh; target: WebGLRenderTarget } | null = null;
function open() {
  const scene = new Scene();
  const key = new DirectionalLight(0xfff0dc, 3.4);
  key.position.set(3, 4, 2.5);
  const edge = new DirectionalLight(0x7ff0d8, 3);
  edge.position.set(-3, 2, -3);
  const mesh = new Mesh(undefined, realMaterial());
  mesh.frustumCulled = false;
  scene.add(key, edge, mesh);
  return { scene, camera: new PerspectiveCamera(24, 1, 0.1, 40), mesh, target: new WebGLRenderTarget(SIZE, SIZE, { type: HalfFloatType, samples: 4 }) };
}

/** A picture as a data address. `air` is the light from all sides. */
export function faceOf(renderer: WebGLRenderer, key: string, kind: string, geometry: BufferGeometry, air: Texture | null): string {
  const old = kept.get(key);
  if (old) return old;
  studio ??= open();
  const { scene, camera, mesh, target } = studio;
  scene.environment = air;
  mesh.geometry = geometry;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const tall = max.y - min.y;
  const close = CLOSE[kind];
  const middle = new Vector3(close ? 0.05 : (min.x + max.x) / 2, min.y + tall * (close?.at ?? 0.5), close ? 0 : (min.z + max.z) / 2);
  const show = close ? tall * close.show : Math.max(tall, Math.hypot(max.x - min.x, max.z - min.z) * 0.74) * 0.98;
  const away = show / 2 / Math.tan((12 * Math.PI) / 180);
  camera.position.copy(middle).add(new Vector3(0.82, 0.24, 0.52).normalize().multiplyScalar(away + 0.35));
  camera.lookAt(middle);
  const [before, clear, much] = [renderer.getRenderTarget(), renderer.getClearColor(new Color()), renderer.getClearAlpha()];
  const raw = new Uint16Array(SIZE * SIZE * 4);
  renderer.setRenderTarget(target);
  renderer.setClearColor(0, 0);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, raw);
  renderer.setRenderTarget(before);
  renderer.setClearColor(clear, much);
  // Pictures from the graphics card are upside down, and without the last step that makes light look right on a screen.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d')!;
  const image = c.createImageData(SIZE, SIZE);
  let seen = false;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const [from, to] = [((SIZE - 1 - y) * SIZE + x) * 4, (y * SIZE + x) * 4];
      const alpha = Math.min(1, DataUtils.fromHalfFloat(raw[from + 3]!));
      if (alpha <= 0) continue;
      seen = true;
      for (let i = 0; i < 3; i++) {
        const light = Math.max(0, DataUtils.fromHalfFloat(raw[from + i]!) / alpha) * 1.25;
        image.data[to + i] = 255 * ((light * (1 + light * 0.12)) / (1 + light)) ** (1 / 2.2) * 1.12;
      }
      image.data[to + 3] = alpha * 255;
    }
  }
  c.putImageData(image, 0, 0);
  const url = canvas.toDataURL();
  // Nothing comes back while the graphics card is away. Try again next time.
  if (seen) kept.set(key, url);
  return url;
}
