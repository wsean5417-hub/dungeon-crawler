import { Box3, BufferAttribute, BufferGeometry, type Camera, type CanvasTexture, Color, Mesh, MeshBasicMaterial, Object3D, Raycaster, Vector2, Vector3 } from 'three';
import { lineMap } from '../render/outline';
import { DECKS, type Errand } from './plan';

export type Mark = Exclude<Errand, 'waiting' | 'gone'>;
type XZ = [x: number, z: number];

const ring = (x: number, z: number, r: number): XZ[] => Array.from({ length: 40 }, (_, i) => [x + Math.cos((i / 40) * 2 * Math.PI) * r, z + Math.sin((i / 40) * 2 * Math.PI) * r]);
const block = (x: number, z: number, w: number, d: number, turn = 0): XZ[] =>
  ([[-w, -d], [w, -d], [w, d], [-w, d]] as XZ[]).map(([a, b]) => [x + (a * Math.cos(turn) + b * Math.sin(turn)) / 2, z + (b * Math.cos(turn) - a * Math.sin(turn)) / 2]);
/** What can be pressed aboard: the line round it on the floor, how high that lies, and how tall the thing is. */
const PLACES: Record<Mark, { round: XZ[]; y: number; tall: number }> = {
  armoury: { round: ring(-2.1, -1.05, 0.68), y: DECKS.armoury, tall: 1.75 },
  bench: { round: block(0.3, -1.98, 2.0, 0.96), y: DECKS.armoury, tall: 1.1 },
  friends: { round: ring(6.35, 0.8, 0.5), y: DECKS.cockpit, tall: 1.4 },
  settings: { round: block(6.05, -1.8, 1.3, 0.8, -0.2), y: DECKS.cockpit, tall: 1.5 },
  stats: { round: block(-5.25, -1.35, 2.3, 0.8), y: DECKS.lounge, tall: 1.3 },
  door: { round: block(2.75, 0.95, 1.9, 2.4), y: DECKS.armoury, tall: 1.6 },
};
const DEEP = 0.3;

/** A band along the inside of a closed line. */
function band(round: XZ[], y: number): BufferGeometry {
  const n = round.length;
  const [cx, cz] = [round.reduce((s, p) => s + p[0], 0) / n, round.reduce((s, p) => s + p[1], 0) / n];
  const side = (i: number): XZ => {
    const [a, b] = [round[i % n]!, round[(i + 1) % n]!];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const s: XZ = [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
    return s[0] * (cx - a[0]) + s[1] * (cz - a[1]) > 0 ? s : [-s[0], -s[1]];
  };
  const at: number[] = [];
  const uv: number[] = [];
  const faces: number[] = [];
  round.forEach(([x, z], i) => {
    const [p, q] = [side(i + n - 1), side(i)];
    const k = DEEP / (1 + p[0] * q[0] + p[1] * q[1]);
    at.push(x, y, z, x + (p[0] + q[0]) * k, y, z + (p[1] + q[1]) * k);
    uv.push(0, 1, 0, 0);
    const [a, b] = [i * 2, ((i + 1) % n) * 2];
    faces.push(a, b, a + 1, b, b + 1, a + 1);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(faces);
  return g;
}

/** A line round what the mouse is on, if it can be pressed. The rest have none: the user, 28 December. The same as round the tiles you can move to in a room. */
export class Marks {
  readonly all = new Object3D();
  /** Whether any can be pressed now, which ones cannot, and which one has the line: what the mouse is on, or where you are going. */
  on = false;
  without = new Set<Mark>();
  over: Mark | null = null;
  private readonly lines: { id: Mark; mesh: Mesh<BufferGeometry, MeshBasicMaterial>; box: Box3 }[];
  private readonly ray = new Raycaster();
  private readonly hit = new Vector3();

  constructor() {
    const map: CanvasTexture = lineMap();
    this.lines = (Object.keys(PLACES) as Mark[]).map((id) => {
      const { round, y, tall } = PLACES[id];
      const mesh = new Mesh(band(round, y + 0.045), new MeshBasicMaterial({ map, color: new Color(0xe6fffa), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: 2 }));
      mesh.renderOrder = 5;
      mesh.visible = false;
      this.all.add(mesh);
      return { id, mesh, box: new Box3().setFromPoints(round.flatMap(([x, z]) => [new Vector3(x, y, z), new Vector3(x, y + tall, z)])) };
    });
  }

  /** What is under a point of the picture, from -1 to 1 both ways. */
  pick(x: number, y: number, camera: Camera): Mark | null {
    if (!this.on) return null;
    this.ray.setFromCamera(new Vector2(x, y), camera);
    let best: Mark | null = null;
    let near = Infinity;
    for (const { id, box } of this.lines) {
      if (this.without.has(id) || !this.ray.ray.intersectBox(box, this.hit)) continue;
      const d = this.hit.distanceTo(this.ray.ray.origin);
      if (d < near) [best, near] = [id, d];
    }
    return best;
  }
  /** Comes and goes slowly. `still` for people who want no movement. */
  tick(dt: number, still: boolean): void {
    for (const { id, mesh } of this.lines) {
      const to = this.over === id && !this.without.has(id) ? 1 : 0;
      const m = mesh.material;
      m.opacity = still ? to : m.opacity + (to - m.opacity) * Math.min(1, dt * (this.on ? 7 : 14));
      mesh.visible = m.opacity > 0.01;
    }
  }
}
