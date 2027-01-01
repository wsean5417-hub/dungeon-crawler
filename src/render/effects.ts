/** Fire, smoke, mist, splashes and scorch marks in the gritty look. Only for show. */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CustomBlending,
  Data3DTexture,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LinearFilter,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  type PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  type WebGLRenderer,
} from 'three';
import { GRID_H, GRID_W } from '../engine/balance';
import { dice } from '../engine/random';
import type { FloorKind, FloorTile, Vec } from '../engine/types';
import { Air } from './air';
import { cloudTexture, flameGeometry, flameMaterial, stepsFor } from './flame';
import { Quicksand } from './quicksand';
import { NOISE, spot } from './real';

const TILES = GRID_W * GRID_H;
/** See-through sheets the smoke is drawn on, from back to front. */
const SHEETS = 30;
/** How wide an explosion's mark is, in tiles: three across, and some soot past the edge. */
const BLAST = 3.3;
const LAMPS = 6;
const RIPPLES = 10;
const SPECKS = 420;
/** How long a tile goes on smoking after its fire is out, in seconds. */
const SMOULDER = 9;
/** How long acid takes to cover its tile, in seconds. */
const OOZE = 0.8;
/** And how long whatever was in a barrel takes to run as far as it goes. */
const FLOOD = 2.2;
/** The tiles around one: its sides, and then its corners. */
const AROUND = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
/** How long the cloud from an ice barrel hides what runs out of it, in seconds. */
const CLOUD = 0.3;
const POOL = { ice: new Color('#6fa9c4'), water: new Color('#0a2740'), acid: new Color('#7fae1c') };
const matrix = new Matrix4();
const corner = new Vector3();
const shade = new Color();
const some = (much: number) => (Math.random() * 2 - 1) * much;

type SpeckKind = 'spark' | 'ash' | 'drop' | 'chip' | 'frost' | 'acid' | 'dirt' | 'shell' | 'yolk' | 'brass' | 'gore' | 'ichor' | 'sand' | 'dust';
/** Colour, how solid, size in tiles, seconds it lasts, how hard it falls, and how much the air carries it. */
const SPECK: Record<SpeckKind, { color: [number, number, number]; solid: number; size: number; life: number; falls: number; drifts: number }> = {
  spark: { color: [2.6, 0.62, 0.06], solid: 0, size: 0.045, life: 1.5, falls: -0.5, drifts: 0.9 },
  ash: { color: [0.05, 0.045, 0.04], solid: 0.8, size: 0.04, life: 2.6, falls: 0.12, drifts: 1 },
  drop: { color: [0.55, 0.78, 0.95], solid: 0.55, size: 0.06, life: 0.9, falls: 7, drifts: 0 },
  chip: { color: [0.85, 1, 1.1], solid: 0.85, size: 0.065, life: 0.9, falls: 6, drifts: 0 },
  acid: { color: [0.55, 1.15, 0.08], solid: 0.7, size: 0.06, life: 0.9, falls: 6, drifts: 0 },
  dirt: { color: [0.2, 0.15, 0.11], solid: 0.95, size: 0.07, life: 0.9, falls: 7, drifts: 0 },
  shell: { color: [0.8, 0.72, 0.6], solid: 1, size: 0.12, life: 2.2, falls: 7, drifts: 0 },
  yolk: { color: [1.3, 0.62, 0.05], solid: 0.9, size: 0.09, life: 1.4, falls: 7, drifts: 0 },
  brass: { color: [0.95, 0.62, 0.2], solid: 1, size: 0.035, life: 1.6, falls: 7, drifts: 0 },
  gore: { color: [0.2, 0.008, 0.006], solid: 1, size: 0.05, life: 1.3, falls: 7, drifts: 0 },
  ichor: { color: [0.2, 0.26, 0.03], solid: 1, size: 0.055, life: 1.4, falls: 7, drifts: 0 },
  sand: { color: [0.42, 0.28, 0.13], solid: 0.95, size: 0.04, life: 0.9, falls: 6, drifts: 0 },
  dust: { color: [0.34, 0.27, 0.18], solid: 0.7, size: 0.045, life: 1.6, falls: 1.2, drifts: 0.6 },
  frost: { color: [1.1, 1.5, 1.8], solid: 0.1, size: 0.035, life: 2.4, falls: 0.1, drifts: 0.8 },
};

interface Mover extends Vec {
  id: string;
  burning: boolean;
  /** A boss past halfway glows and gives off embers. */
  raging: boolean;
}

export class Effects {
  readonly group = new Group();
  private readonly time = { value: 0 };
  private readonly ripples = Array.from({ length: RIPPLES }, () => new Vector4(0, 0, -100, 0));
  private nextRipple = 0;
  private readonly lampColours = Array.from({ length: LAMPS }, () => new Color());

  private readonly steps = { value: 1 };
  private readonly cloud = cloudTexture();
  private readonly pools: InstancedMesh;
  /** Whether it is ice, and which of the eight tiles around it have none of the same. */
  private readonly icy = new InstancedBufferAttribute(new Float32Array(TILES * 2), 2);
  /** Where what is on each tile runs from, and how far it has got. Nothing, once it is there. */
  private readonly runs = new InstancedBufferAttribute(new Float32Array(TILES * 3), 3);
  private readonly scorch: InstancedMesh;
  /** One big mark for each explosion, over every tile where it hurt people. */
  private readonly blasted: InstancedMesh;
  /** What has run out of the dead. */
  private readonly stains: InstancedMesh;
  private readonly blasts = new Map<number, { x: number; y: number; at: number }>();
  private readonly edge = { value: new Vector2() };
  private readonly sands = new Quicksand(this.edge);
  private readonly glow: InstancedMesh;
  private readonly fires: InstancedMesh;
  private readonly blaze = new PointLight(0xff7a2a, 0, 5, 1.6);
  private readonly smoke: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly specks: Points<BufferGeometry, ShaderMaterial>;

  /** Barrels about to go off. */
  fuses: Vec[] = [];
  private raging: Mover[] = [];
  private air = new Air(1, 1);
  private floor: FloorTile[] = [];
  /** Every fire to be seen, with how strongly it burns. Those that are out linger here until they have died down. */
  private readonly flames = new Map<number, { x: number; y: number; left: number; lit: boolean; dies: number }>();
  /** Nothing has been shown in this room yet, so what burns has been burning for a while. */
  private fresh = true;
  /** Tiles with a scorch mark, and when their fire went out. */
  private readonly burnt = new Map<number, { x: number; y: number; out: number }>();
  private readonly kinds = new Map<number, FloorKind>();
  private readonly seen = new Map<string, { x: number; y: number; far: number }>();

  private readonly at = new Float32Array(SPECKS * 3);
  private readonly tint = new Float32Array(SPECKS * 4);
  private readonly size = new Float32Array(SPECKS);
  private readonly speed = new Float32Array(SPECKS * 3);
  private readonly left = new Float32Array(SPECKS);
  private readonly kind: SpeckKind[] = Array.from({ length: SPECKS }, () => 'spark');
  private nextSpeck = 0;
  private flying = 0;

  private last = 0;
  private owed = 0;
  /** What a step of the air costs on this device, in ms. */
  private cost = 0;

  constructor(private readonly still: boolean) {
    const flat = () => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const many = (geometry: BufferGeometry, material: Material) => {
      const m = new InstancedMesh(geometry, material, TILES);
      m.frustumCulled = false;
      m.count = 0;
      return m;
    };
    const pool = flat();
    pool.setAttribute('icy', this.icy);
    pool.setAttribute('runs', this.runs);
    this.pools = many(pool, this.poolMaterial());
    this.pools.receiveShadow = true;
    this.scorch = many(flat(), this.markMaterial(scorchMark()));
    this.blasted = many(new PlaneGeometry(BLAST, BLAST).rotateX(-Math.PI / 2), this.markMaterial(blastMark()));
    this.stains = many(flat(), this.markMaterial(puddle(), 'diffuseColor.a = smoothstep(.3, .55, diffuseColor.a) * .86;'));
    this.glow = many(new PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: spot('rgba(255,90,20,.28)'), blending: AdditiveBlending, transparent: true, depthWrite: false }));
    // Both come in colours: said now, so that nothing has to be made again once there are some.
    for (const m of [this.pools, this.glow, this.stains]) m.setColorAt(0, new Color(1, 1, 1));
    this.fires = many(flameGeometry(), flameMaterial(this.time, this.steps, this.cloud));
    this.blaze.position.y = 0.7;

    this.smoke = new Mesh(sheets(), this.smokeMaterial());
    this.smoke.frustumCulled = false;
    this.smoke.visible = false;
    this.smoke.onBeforeRender = (_r, _s, camera) => this.fitSheets(camera as PerspectiveCamera);

    const g = new BufferGeometry();
    for (const [name, data, n] of [['position', this.at, 3], ['tint', this.tint, 4], ['size', this.size, 1]] as const) g.setAttribute(name, new BufferAttribute(data, n).setUsage(DynamicDrawUsage));
    this.specks = new Points(g, speckMaterial());
    this.specks.frustumCulled = false;
    this.specks.visible = false;
    const buffer = new Vector2();
    this.specks.onBeforeRender = (r: WebGLRenderer) => {
      this.specks.material.uniforms['tall']!.value = r.getDrawingBufferSize(buffer).y;
      this.specks.material.uniformsNeedUpdate = true;
    };

    // What lies flat on the floor is drawn in this order, then flames, then smoke, whichever way the camera looks.
    [this.sands.mesh, this.blasted, this.scorch, this.stains, this.pools, this.glow].forEach((m, i) => (m.renderOrder = 2 + i * 0.1));
    this.fires.renderOrder = 10;
    this.smoke.renderOrder = 11;
    this.specks.renderOrder = 12;
    this.group.add(this.sands.mesh, this.pools, this.blasted, this.scorch, this.stains, this.glow, this.fires, this.blaze, this.smoke, this.specks);
  }

  /** What is on the floor and stays there. */
  marks(): InstancedMesh[] {
    return [this.blasted, this.scorch, this.stains];
  }

  /** A new room: clear air, and nothing scorched. `standing` is what the air has to go round. */
  reset(w: number, h: number, standing: (Vec & { height: number })[], lamps: Color[]): void {
    this.air = new Air(w, h);
    for (const s of standing) this.air.block(s.x, s.y, s.height);
    const { uniforms } = this.smoke.material;
    (uniforms['air']!.value as Data3DTexture).dispose();
    uniforms['air']!.value = this.airTexture();
    (uniforms['room']!.value as Vector3).set(this.air.nx, this.air.ny, this.air.nz).divideScalar(4);
    this.lampColours.forEach((c, i) => c.copy(lamps[Math.min(i, lamps.length - 1)]!));
    this.smoke.visible = false;
    for (const r of this.ripples) r.z = -100;
    this.burnt.clear();
    this.blasts.clear();
    this.edge.value.set(w, h);
    this.seen.clear();
    this.left.fill(0);
    this.size.fill(0);
    this.flying = 0;
    this.flames.clear();
    this.fresh = true;
  }

  /** A crate or barrel is gone, so air can go through there. */
  unblock(t: Vec): void {
    this.air.unblock(t.x, t.y);
  }

  /** `from` is the barrel it all came out of. */
  setFloor(floor: FloorTile[], from?: Vec): void {
    // It runs out from there, or from the middle of its own tile, instead of being there all at once.
    if (!this.fresh && !this.still) for (const { x, y, kind } of floor) {
      if (kind === 'fire' || kind === 'sand' || !(from || kind === 'acid') || this.kinds.get(y * GRID_W + x) === kind) continue;
      this.oozing.set(y * GRID_W + x, { at: this.time.value + (from && kind === 'ice' ? CLOUD : 0), x: (from?.x ?? x) + 0.5, y: (from?.y ?? y) + 0.5, far: from ? 2.4 : 0.95, takes: from ? FLOOD : OOZE });
    }
    this.floor = floor;
    this.kinds.clear();
    for (const f of floor) this.kinds.set(f.y * GRID_W + f.x, f.kind);
    for (const { x, y, kind } of floor) {
      if (kind !== 'fire') continue;
      const i = y * GRID_W + x;
      this.burnt.set(i, { x, y, out: Infinity });
      const flame = this.flames.get(i);
      if (flame) flame.lit = true;
      else this.flames.set(i, { x, y, left: this.fresh || this.still ? 1 : 0.15, lit: true, dies: 0 });
    }
    for (const [i, f] of this.flames) {
      if (!f.lit || this.kinds.get(i) === 'fire') continue;
      f.lit = false;
      // Not all at the same moment, and at once when something wet lands on it.
      f.dies = this.kinds.has(i) ? 0.35 : 0.9 + ((f.x * 5 + f.y * 3) % 5) * 0.1;
      if (this.still) this.flames.delete(i);
    }
    this.fresh = false;
    for (const [i, b] of this.burnt) if (b.out === Infinity && this.kinds.get(i) !== 'fire') b.out = this.time.value;

    this.sands.set(floor);
    this.fill();
    this.flicker(0);
    this.mark();
  }
  /** Tiles that are still filling up: since when, from where, how far it goes and how long that takes. */
  private readonly oozing = new Map<number, Vec & { at: number; far: number; takes: number }>();
  private fill(): void {
    const { pools } = this;
    pools.count = 0;
    for (const { x, y, kind } of this.floor) {
      if (kind === 'fire' || kind === 'sand') continue;
      const i = y * GRID_W + x;
      const run = this.oozing.get(i);
      // Nothing at all until it starts, instead of a small puddle that waits.
      if (run && this.time.value < run.at) continue;
      const since = run ? (this.time.value - run.at) / run.takes : 1;
      if (since >= 1) this.oozing.delete(i);
      const open = AROUND.reduce((sum, [dx, dy], n) => sum + (x + dx! >= 0 && x + dx! < GRID_W && this.kinds.get((y + dy!) * GRID_W + x + dx!) === kind ? 0 : 1 << n), 0);
      this.icy.setXY(pools.count, kind === 'ice' ? 1 : 0, open);
      // Fast at first, and slower the further it gets.
      if (run && since < 1) this.runs.setXYZ(pools.count, run.x, run.y, run.far * (0.12 + 0.88 * (1 - (1 - since) ** 1.5)));
      else this.runs.setXYZ(pools.count, 0, 0, 0);
      pools.setMatrixAt(pools.count, matrix.makeTranslation(x + 0.5, 0.009, y + 0.5));
      pools.setColorAt(pools.count++, POOL[kind]);
    }
    this.icy.needsUpdate = this.runs.needsUpdate = true;
    pools.instanceMatrix.needsUpdate = true;
    if (pools.instanceColor) pools.instanceColor.needsUpdate = true;
  }

  /** Draws the scorch marks. Each is turned and sized differently, so that a row of them is not a pattern. */
  private mark(): void {
    let n = 0;
    for (const { x, y } of this.burnt.values()) {
      const s = 1.7 + ((x * 5 + y * 3) % 4) * 0.12;
      this.scorch.setMatrixAt(n++, matrix.makeRotationY((x * 7 + y * 11) % 6).scale(corner.set(s, 1, s)).setPosition(x + 0.5, 0.007, y + 0.5));
    }
    this.scorch.count = n;
    this.scorch.instanceMatrix.needsUpdate = true;
    n = 0;
    for (const { x, y } of this.blasts.values()) this.blasted.setMatrixAt(n++, matrix.makeRotationY((((x * 7 + y * 11) % 4) * Math.PI) / 2).setPosition(x + 0.5, 0.0065, y + 0.5));
    this.blasted.count = n;
    this.blasted.instanceMatrix.needsUpdate = true;
  }

  /** Marks on the floor stop at the walls. */
  /** What runs out of somebody who lies there. What this returns spreads it, from 0 to 1. */
  stain(x: number, z: number, wide: number, color: readonly [number, number, number]): (t: number) => void {
    const { stains } = this;
    if (stains.count >= TILES) return () => {};
    const [n, turn] = [stains.count++, (x * 7.3 + z * 11.9) % 6.28];
    stains.setColorAt(n, new Color(...color));
    stains.instanceColor!.needsUpdate = true;
    const grow = (t: number) => {
      const s = wide * (0.25 + 0.75 * t);
      stains.setMatrixAt(n, matrix.makeRotationY(turn).scale(corner.set(s, 1, s)).setPosition(x, 0.0075 + n * 2e-5, z));
      stains.instanceMatrix.needsUpdate = true;
    };
    grow(0);
    return grow;
  }
  clearStains(): void {
    this.stains.count = 0;
  }

  private markMaterial(map: CanvasTexture, more = ''): MeshBasicMaterial {
    const m = new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
    m.customProgramCacheKey = () => `mark ${more}`;
    m.onBeforeCompile = (s) => {
      s.uniforms['edge'] = this.edge;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = (instanceMatrix * vec4(position, 1.)).xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vOn; uniform vec2 edge;').replace('#include <map_fragment>', '#include <map_fragment>\nif (vOn.x < 0. || vOn.y < 0. || vOn.x > edge.x || vOn.y > edge.y) discard;\n' + more);
      
    };
    return m;
  }

  /** Fires catch, burn and die down, and their light with them. */
  private flicker(dt: number): void {
    const t = this.time.value;
    const wave = 1 + Math.sin(t * 11) * 0.09 + Math.sin(t * 17.3 + 1) * 0.07 + Math.sin(t * 5.1) * 0.06;
    const { fires, glow, blaze, flames } = this;
    fires.count = glow.count = 0;
    let [all, x, z] = [0, 0, 0];
    for (const [i, f] of flames) {
      f.left = Math.min(1, f.left + (f.lit ? dt / 0.45 : -dt / f.dies));
      if (f.left <= 0) {
        flames.delete(i);
        continue;
      }
      fires.setMatrixAt(fires.count++, matrix.makeScale(f.left, f.left, f.left).setPosition(f.x + 0.5, 0, f.y + 0.5));
      glow.setMatrixAt(glow.count, matrix.makeTranslation(f.x + 0.5, 0.012, f.y + 0.5));
      glow.setColorAt(glow.count++, shade.setScalar(f.left * wave));
      all += f.left;
      x += f.left * (f.x + 0.5);
      z += f.left * (f.y + 0.5);
    }
    for (const m of this.raging) {
      glow.setMatrixAt(glow.count, matrix.makeTranslation(m.x + 0.5, 0.012, m.y + 0.5));
      glow.setColorAt(glow.count++, shade.setRGB(1.5, 0.35, 0.3).multiplyScalar(1 + Math.sin(t * 5) * 0.35));
    }
    this.steps.value = stepsFor(flames.size);
    fires.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true;
    if (glow.instanceColor) glow.instanceColor.needsUpdate = true;
    blaze.intensity = (5 + Math.min(4, all)) * Math.min(1, all) * wave;
    if (all) [blaze.position.x, blaze.position.z] = [x / all, z / all];
  }

  /** Something goes up: a barrel, or a grenade when `leaves` is null. */
  /** One that reaches fewer than the 9 `tiles` around it blackens only those. */
  bang(x: number, y: number, leaves: FloorKind | null, tiles?: Vec[]): void {
    if (tiles && !tiles.some((t) => t.x !== x && t.y !== y)) this.char(tiles);
    else if (leaves === null || leaves === 'fire') {
      this.blasts.set(y * GRID_W + x, { x, y, at: this.time.value });
      this.mark();
    }
    if (this.still) return;
    const [cx, cz] = [x + 0.5, y + 0.5];
    const { air } = this;
    if (leaves === 'ice') {
      air.puff(cx, 0.45, cz, 1.3, { mist: 1.6, warmth: -0.5 });
      this.throwUp('chip', 60, cx, 0.4, cz, 3.2, 3.4);
      this.throwUp('frost', 50, cx, 0.6, cz, 1.6, 1);
    } else if (leaves === 'acid') {
      air.puff(cx, 0.45, cz, 1, { mist: 0.7 });
      this.throwUp('acid', 110, cx, 0.4, cz, 2.8, 4.2);
    } else if (leaves === 'water') {
      air.puff(cx, 0.45, cz, 1, { mist: 0.7 });
      this.throwUp('drop', 110, cx, 0.4, cz, 2.8, 4.2);
      for (let i = 0; i < 4; i++) this.ripple(cx + some(1), cz + some(1), 1.4);
    } else {
      // Lumps of different heat, because one round ball does not look like fire.
      air.puff(cx, 0.4, cz, 0.7, { smoke: 1.4, warmth: 2.4 });
      for (let i = 0; i < 9; i++) air.puff(cx + some(0.65), 0.3 + Math.random() * 0.8, cz + some(0.65), 0.3 + Math.random() * 0.25, { smoke: 1.5, warmth: Math.random() * 3 });
      // Smoke that hangs about afterwards.
      for (let i = 0; i < 8; i++) air.puff(cx + some(1), 0.3 + Math.random() * 0.6, cz + some(1), 0.5, { smoke: 0.9 });
      this.throwUp('spark', 90, cx, 0.4, cz, 3.4, 3.2);
      this.throwUp('ash', 30, cx, 0.5, cz, 2, 2.4);
    }
    air.burst(cx, 0.3, cz, 1.1, 0.7);
  }

  /** A shell from far away comes down: smaller than a barrel, but there are many. */
  shell(x: number, y: number): void {
    this.char([{ x, y }]);
    if (this.still) return;
    const [cx, cz] = [x + 0.5, y + 0.5];
    const { air } = this;
    air.puff(cx, 0.35, cz, 0.55, { smoke: 1.3, warmth: 3 });
    for (let i = 0; i < 5; i++) air.puff(cx + some(0.5), 0.3 + Math.random() * 0.9, cz + some(0.5), 0.3, { smoke: 1.4, warmth: 1 + Math.random() * 2.4 });
    for (let i = 0; i < 4; i++) air.puff(cx + some(0.8), 0.4 + Math.random() * 0.6, cz + some(0.8), 0.45, { smoke: 0.8 });
    this.throwUp('spark', 40, cx, 0.3, cz, 3, 3.8);
    this.throwUp('dirt', 18, cx, 0.2, cz, 2.6, 4);
    air.burst(cx, 0.25, cz, 1, 0.6);
  }

  /** Leaves tiles black and smouldering. */
  /** Seconds, on its own clock. */
  get now(): number {
    return this.time.value;
  }
  /** Whether it has burnt there, or gone off close by, from then on. */
  hot(x: number, y: number, since: number): boolean {
    const mark = this.burnt.get(Math.round(y) * GRID_W + Math.round(x));
    return (!!mark && mark.out >= since) || [...this.blasts.values()].some((b) => b.at >= since && Math.max(Math.abs(b.x - x), Math.abs(b.y - y)) < 1.4);
  }
  char(tiles: Vec[]): void {
    for (const { x, y } of tiles) this.burnt.set(y * GRID_W + x, { x, y, out: this.kinds.get(y * GRID_W + x) === 'fire' ? Infinity : this.time.value });
    this.mark();
  }

  /** A crate comes apart, down to `height`. */
  splinter(x: number, y: number, height: number): void {
    this.air.unblock(x, y);
    if (height) this.air.block(x, y, height);
    if (this.still) return;
    this.dust(x, y, 0.6);
    this.throwUp('dirt', 26, x + 0.5, 0.6, y + 0.5, 2.6, 3);
    this.throwUp('ash', 10, x + 0.5, 0.7, y + 0.5, 1.6, 2.2);
  }

  /** Something heavy lands: dust rolls out along the floor, and grit flies up. */
  dust(x: number, y: number, much = 1): void {
    if (this.still) return;
    const [cx, cz] = [x + 0.5, y + 0.5];
    for (let i = 0; i < 6 * much; i++) this.air.puff(cx + some(0.5), 0.14, cz + some(0.5), 0.4, { smoke: 0.35 });
    this.air.burst(cx, 0.15, cz, 0.9, 0.45 * much);
    this.throwUp('dirt', Math.round(16 * much), cx, 0.1, cz, 1.9 * much, 2.2);
  }

  /** A short lick of flame over a tile, which does not set the floor alight. */
  lick(x: number, y: number): void {
    if (this.still) return;
    for (let i = 0; i < 4; i++) this.air.puff(x + 0.5 + some(0.35), 0.3 + Math.random() * 0.4, y + 0.5 + some(0.35), 0.35, { smoke: 0.5, warmth: 2.2 });
    this.throwUp('spark', 14, x + 0.5, 0.4, y + 0.5, 1.4, 1.6);
  }

  /** An egg the size of a wardrobe breaks. In places, not tiles. */
  crack(x: number, z: number): void {
    if (this.still) return;
    this.throwUp('shell', 70, x, 0.35, z, 2.4, 3);
    this.throwUp('yolk', 80, x, 0.3, z, 1.7, 2.2);
    this.air.puff(x, 0.3, z, 0.6, { mist: 0.4 });
  }

  splash(x: number, y: number, kind: 'acid' | 'drop'): void {
    if (this.still) return;
    this.throwUp(kind, 45, x + 0.5, 0.2, y + 0.5, 2, 2.6);
    this.air.puff(x + 0.5, 0.3, y + 0.5, 0.5, { mist: 0.35 });
  }

  /** The flash and smoke at the end of a gun. `dx` and `dz` say which way it points. */
  muzzle(x: number, up: number, z: number, dx: number, dz: number): void {
    if (this.still) return;
    this.air.puff(x + dx * 0.55, up, z + dz * 0.55, 0.36, { smoke: 0.75, warmth: 0.9 });
    this.air.stir(x + dx * 0.55, up, z + dz * 0.55, 0.6, dx * 1.6, 0.1, dz * 1.6);
    for (let i = 0; i < 9; i++) this.speck('spark', x + dx * 0.6, up, z + dz * 0.6, dx * 4 + some(1.2), some(1), dz * 4 + some(1.2), 0.25);
  }

  /** Bits thrown one way, in a cone: blood, sparks off armour, an empty cartridge. In places, not tiles. */
  spray(kind: 'gore' | 'ichor' | 'spark' | 'brass' | 'dirt' | 'acid' | 'chip' | 'ash' | 'sand' | 'dust', count: number, x: number, up: number, z: number, dx: number, dy: number, dz: number, spread = 0.5, life = 1): void {
    if (this.still) return;
    for (let i = 0; i < count; i++) {
      const fast = 0.4 + Math.random() * 0.8;
      this.speck(kind, x + some(0.03), up + some(0.03), z + some(0.03), dx * fast + some(spread), dy * fast + some(spread), dz * fast + some(spread), life);
    }
  }

  /** A puff of smoke or dust just there. */
  puff(x: number, up: number, z: number, wide: number, smoke: number, warmth = 0): void {
    if (!this.still) this.air.puff(x, up, z, wide, { smoke, warmth });
  }

  /** How far in the quicksand somebody stands there. In places. */
  sunk(x: number, z: number): number {
    return this.sands.depth(x, z);
  }

  /** The sand has hold of somebody: it turns faster, and flies up round their legs. In places. */
  swallow(x: number, z: number): void {
    if (this.still) return;
    this.sands.churn();
    this.throwUp('sand', 26, x, 0.05, z, 1.5, 1.9);
    for (let i = 0; i < 3; i++) this.air.puff(x + some(0.3), 0.1, z + some(0.3), 0.35, { smoke: 0.16 });
  }

  /** Metal hits something hard and bounces off. */
  clang(x: number, up: number, z: number): void {
    if (this.still) return;
    this.air.stir(x, up, z, 0.5, 0, 0.3, 0);
    for (let i = 0; i < 14; i++) this.speck('spark', x, up, z, some(3), 0.6 + some(1.4), some(3), 0.3);
  }

  /** Something small and fast went past. */
  whoosh(x: number, up: number, z: number, dx: number, dz: number): void {
    this.air.stir(x, up, z, 0.5, dx, 0, dz);
  }

  /** Moves everything on. Returns whether anything will be different in the next frame. */
  tick(now: number, movers: Iterable<Mover>): boolean {
    if (this.still) return false;
    // Coming back after a rest is not one long step.
    const gap = (now - this.last) / 1000;
    const dt = gap > 0.25 || gap < 0 ? 1 / 60 : gap;
    this.last = now;
    this.time.value += dt;
    this.sands.tick(dt);
    this.raging = [];
    for (const m of movers) {
      this.passBy(m, dt);
      if (m.raging) this.raging.push(m);
    }

    // At most about a quarter of the time goes to the air. On a slow phone it moves in slow motion instead.
    const each = Math.max(1 / 30, (this.cost * 4) / 1000);
    // Never capped below one step, or smoke would stop for good after a single slow one.
    this.owed = Math.min(this.owed + dt, Math.max(0.08, each));
    let stepped = false;
    while (this.owed >= each) {
      this.owed -= each;
      this.feed();
      if (!this.air.awake) continue;
      const from = performance.now();
      this.air.step();
      this.cost += (performance.now() - from - this.cost) * 0.1;
      stepped = true;
    }
    if (stepped) {
      (this.smoke.material.uniforms['air']!.value as Data3DTexture).needsUpdate = true;
      this.smoke.visible = this.air.box !== null;
    }
    this.fly(dt);
    this.flicker(dt);
    if (this.oozing.size) this.fill();
    return this.floor.length > 0 || this.fuses.length > 0 || this.raging.length > 0 || this.flames.size > 0 || this.air.awake || this.flying > 0 || this.time.value - Math.max(...this.ripples.map((r) => r.z)) < 3;
  }

  /** What fires, embers, ice and water give off all the time. */
  private feed(): void {
    const { air } = this;
    const t = this.time.value;
    for (const { x, y, left } of this.flames.values()) {
      air.puff(x + 0.5 + some(0.12), 1.0, y + 0.5 + some(0.12), 0.42, { smoke: 0.085 * left, warmth: 0.17 * left });
      if (Math.random() < 0.2 * left) this.speck('spark', x + 0.5 + some(0.28), 0.25 + Math.random() * 0.4, y + 0.5 + some(0.28), some(0.35), 0.9 + Math.random() * 0.9, some(0.35));
      if (Math.random() < 0.05) this.speck('ash', x + 0.5 + some(0.2), 0.7, y + 0.5 + some(0.2), some(0.3), 0.7, some(0.3));
    }
    for (const { x, y } of this.raging) {
      air.puff(x + 0.5 + some(0.3), 0.9, y + 0.5 + some(0.3), 0.35, { smoke: 0.07, warmth: 0.07 });
      if (Math.random() < 0.35) this.speck('spark', x + 0.5 + some(0.45), 0.1 + Math.random() * 0.6, y + 0.5 + some(0.45), some(0.3), 0.8 + Math.random() * 0.8, some(0.3));
    }
    for (const { x, y } of this.fuses) {
      air.puff(x + 0.5, 1, y + 0.5, 0.2, { smoke: 0.1, warmth: 0.2 });
      if (Math.random() < 0.7) this.speck('spark', x + 0.5, 0.88, y + 0.5, some(0.9), 0.8 + Math.random(), some(0.9));
    }
    for (const { x, y, out } of this.burnt.values()) {
      const since = t - out;
      if (since < 0 || since > SMOULDER) continue;
      // Thick at first, then thin wisps.
      const much = (1 - since / SMOULDER) ** 1.5;
      const sway = Math.sin(t * 0.9 + x * 2 + y) * 0.16;
      air.puff(x + 0.5 + sway, 0.16, y + 0.5 - sway * 0.6, 0.27, { smoke: 0.03 + 0.09 * much, warmth: 0.09 + 0.1 * much });
      if (Math.random() < 0.09 * much) this.speck('spark', x + 0.5 + some(0.35), 0.03, y + 0.5 + some(0.35), some(0.1), 0.5, some(0.1));
    }
    for (const { x, y, at } of this.blasts.values()) {
      const since = t - at;
      if (since > SMOULDER || Math.random() > 0.5) continue;
      // Wisps from anywhere in the burnt area.
      air.puff(x + 0.5 + some(1.3), 0.14, y + 0.5 + some(1.3), 0.3, { smoke: 0.17 * (1 - since / SMOULDER) ** 1.4, warmth: 0.14 });
    }
    for (const { x, y, kind } of this.floor) {
      if (kind === 'ice') {
        if (Math.random() < 0.3) air.puff(x + 0.5 + some(0.4), 0.12, y + 0.5 + some(0.4), 0.4, { mist: 0.085, warmth: -0.03 });
        if (Math.random() < 0.035) this.speck('frost', x + 0.5 + some(0.45), 0.1 + Math.random() * 0.45, y + 0.5 + some(0.45), some(0.08), some(0.05), some(0.08));
      } else if (kind === 'acid') {
        // It bubbles and steams.
        if (Math.random() < 0.05) this.ripple(x + 0.5 + some(0.4), y + 0.5 + some(0.4), 0.5);
        if (Math.random() < 0.06) this.speck('acid', x + 0.5 + some(0.4), 0.03, y + 0.5 + some(0.4), some(0.2), 0.9 + Math.random() * 0.6, some(0.2));
        // Most of all along the edge, where nothing that lies in it hides them.
        if (Math.random() < 0.12) {
          const [along, side] = [some(0.45), Math.random() < 0.5 ? -0.42 : 0.42];
          const [ax, az] = Math.random() < 0.5 ? [along, side] : [side, along];
          this.speck('acid', x + 0.5 + ax, 0.03, y + 0.5 + az, some(0.1), 0.7 + Math.random() * 0.5, some(0.1));
        }
        if (Math.random() < 0.2) air.puff(x + 0.5 + some(0.3), 0.12, y + 0.5 + some(0.3), 0.3, { mist: 0.05, warmth: 0.05 });
      } else if (kind === 'sand') {
        // Grains jump on their way in.
        if (Math.random() < 0.035) this.speck('sand', x + 0.5 + some(0.45), 0.03, y + 0.5 + some(0.45), some(0.25), 0.5 + Math.random() * 0.5, some(0.25), 0.6);
      } else if (kind === 'water' && Math.random() < 0.012) this.ripple(x + 0.5 + some(0.4), y + 0.5 + some(0.4), 0.45);
    }
  }

  /** Whoever walks pushes the air along, and splashes through what is on the floor. */
  private passBy({ id, x, y, burning }: Mover, dt: number): void {
    const { air } = this;
    const was = this.seen.get(id);
    if (burning) {
      if (Math.random() < dt * 30) air.puff(x, 0.75, y, 0.4, { smoke: 0.16, warmth: 0.3 });
      if (Math.random() < dt * 14) this.speck('spark', x + some(0.25), 0.4 + Math.random() * 0.5, y + some(0.25), some(0.5), 1.2, some(0.5));
    }
    if (!was) return void this.seen.set(id, { x, y, far: 0 });
    const [dx, dy] = [x - was.x, y - was.y];
    const far = Math.hypot(dx, dy);
    [was.x, was.y] = [x, y];
    // Undoing a move is not walking.
    if (far < 0.001 || far > 0.8) return;
    const [ux, uy] = [dx / far, dy / far];
    const push = Math.min(1.1, far * 7);
    air.stir(x + ux * 0.2, 0.45, y + uy * 0.2, 0.75, ux * push, push * 0.12, uy * push);

    was.far += far;
    if (was.far < 0.16) return;
    was.far = 0;
    const kind = this.kinds.get(Math.floor(y) * GRID_W + Math.floor(x));
    if (kind === 'water' || kind === 'acid') {
      this.ripple(x, y, 1);
      for (let i = 0; i < 9; i++) this.speck(kind === 'acid' ? 'acid' : 'drop', x + some(0.2), 0.05, y + some(0.2), ux * 0.9 + some(1.2), 1.3 + Math.random() * 1.7, uy * 0.9 + some(1.2));
      air.puff(x, 0.12, y, 0.35, { mist: 0.12 });
    } else if (kind === 'ice') {
      for (let i = 0; i < 4; i++) this.speck('chip', x + some(0.2), 0.04, y + some(0.2), ux * 0.9 + some(0.9), 0.8 + Math.random() * 1.2, uy * 0.9 + some(0.9));
      for (let i = 0; i < 4; i++) this.speck('frost', x + some(0.3), 0.15 + Math.random() * 0.3, y + some(0.3), ux * 0.4 + some(0.4), 0.3 + some(0.3), uy * 0.4 + some(0.4));
      air.puff(x, 0.15, y, 0.45, { mist: 0.17, warmth: -0.05 });
    } else if (kind === 'sand') {
      for (let i = 0; i < 7; i++) this.speck('sand', x + some(0.2), 0.05, y + some(0.2), -ux * 0.7 + some(0.8), 0.9 + Math.random() * 1.1, -uy * 0.7 + some(0.8));
    } else if (kind === 'fire') {
      for (let i = 0; i < 8; i++) this.speck('spark', x + some(0.25), 0.2, y + some(0.25), ux + some(0.9), 1.3 + Math.random() * 1.4, uy + some(0.9));
    } else if (this.burnt.has(Math.floor(y) * GRID_W + Math.floor(x)) || [...this.blasts.values()].some((b) => Math.abs(x - b.x - 0.5) < 1.5 && Math.abs(y - b.y - 0.5) < 1.5)) {
      for (let i = 0; i < 3; i++) this.speck('ash', x + some(0.2), 0.05, y + some(0.2), ux * 0.4 + some(0.4), 0.5, uy * 0.4 + some(0.4));
    }
  }

  private ripple(x: number, z: number, strength: number): void {
    this.ripples[this.nextRipple]!.set(x, z, this.time.value, strength);
    this.nextRipple = (this.nextRipple + 1) % RIPPLES;
  }

  private throwUp(kind: SpeckKind, count: number, x: number, up: number, z: number, out: number, high: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = out * (0.25 + Math.random() * 0.75);
      this.speck(kind, x + some(0.25), up, z + some(0.25), Math.cos(a) * r, high * (0.25 + Math.random() * 0.75), Math.sin(a) * r);
    }
  }

  private speck(kind: SpeckKind, x: number, up: number, z: number, vx: number, vy: number, vz: number, life = 1): void {
    const i = this.nextSpeck;
    this.nextSpeck = (i + 1) % SPECKS;
    this.kind[i] = kind;
    this.at.set([x, up, z], i * 3);
    this.speed.set([vx, vy, vz], i * 3);
    this.left[i] = SPECK[kind].life * life * (0.6 + Math.random() * 0.4);
  }

  private fly(dt: number): void {
    const { at, speed, left, tint, size } = this;
    const flow = corner;
    let alive = 0;
    for (let i = 0; i < SPECKS; i++) {
      if (left[i]! <= 0) {
        size[i] = 0;
        continue;
      }
      alive++;
      left[i] = left[i]! - dt;
      const how = SPECK[this.kind[i]!];
      const [x, y, z] = [i * 3, i * 3 + 1, i * 3 + 2];
      if (how.drifts) {
        this.air.flow(at[x]!, at[y]!, at[z]!, flow);
        const k = Math.min(1, dt * 3 * how.drifts);
        speed[x] = speed[x]! + (flow.x - speed[x]!) * k + some(dt * 5);
        speed[y] = speed[y]! + (flow.y - speed[y]!) * k * 0.6;
        speed[z] = speed[z]! + (flow.z - speed[z]!) * k + some(dt * 5);
      }
      speed[y] = speed[y]! - how.falls * dt;
      at[x] = at[x]! + speed[x]! * dt;
      at[y] = at[y]! + speed[y]! * dt;
      at[z] = at[z]! + speed[z]! * dt;
      if (at[y]! < 0.02) {
        at[y] = 0.02;
        // Drops are gone when they land. Chips skid to a stop.
        if (this.kind[i] === 'drop') left[i] = 0;
        for (const a of [x, z]) speed[a] = speed[a]! * 0.7;
        speed[y] = Math.abs(speed[y]!) * 0.3;
      }
      const shown = Math.min(1, left[i]! / (how.life * 0.45)) * (this.kind[i] === 'frost' ? 0.4 + 0.6 * Math.abs(Math.sin(left[i]! * 9 + i)) : 1);
      // Sparks go from yellow to red as they cool.
      tint.set([how.color[0] * shown, how.color[1] * shown * (how.falls < 0 ? 0.35 + shown * 0.65 : 1), how.color[2] * shown, how.solid * shown], i * 4);
      size[i] = how.size * (0.7 + ((i * 7) % 10) * 0.07);
    }
    this.flying = alive;
    this.specks.visible = alive > 0;
    if (alive) for (const name of ['position', 'tint', 'size']) this.specks.geometry.getAttribute(name).needsUpdate = true;
  }

  private airTexture(): Data3DTexture {
    const t = new Data3DTexture(this.air.pixels as Uint8Array<ArrayBuffer>, this.air.nx, this.air.ny, this.air.nz);
    t.minFilter = t.magFilter = LinearFilter;
    t.needsUpdate = true;
    return t;
  }

  /** Lays the sheets across just the part of the room with something in the air, facing the camera. */
  private fitSheets(camera: PerspectiveCamera): void {
    const { box } = this.air;
    if (!box) return;
    const u = this.smoke.material.uniforms;
    const low = (u['low']!.value as Vector3).fromArray(box.min).subScalar(1).divideScalar(4).max(corner.set(0, 0, 0));
    const high = (u['high']!.value as Vector3).fromArray(box.max).addScalar(2).divideScalar(4).min(u['room']!.value as Vector3);
    const rect = (u['rect']!.value as Vector4).set(Infinity, Infinity, -Infinity, -Infinity);
    let [far, near] = [Infinity, -Infinity];
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? high.x : low.x, i & 2 ? high.y : low.y, i & 4 ? high.z : low.z).applyMatrix4(camera.matrixWorldInverse);
      rect.set(Math.min(rect.x, corner.x), Math.min(rect.y, corner.y), Math.max(rect.z, corner.x), Math.max(rect.w, corner.y));
      far = Math.min(far, corner.z);
      near = Math.max(near, corner.z);
    }
    (u['depth']!.value as Vector2).set(far, Math.min(near, -camera.near));
    (u['back']!.value as Matrix4).copy(camera.matrixWorld);
    this.smoke.material.uniformsNeedUpdate = true;
  }

  private smokeMaterial(): ShaderMaterial {
    return new ShaderMaterial({
      uniforms: {
        air: { value: this.airTexture() },
        cloud: { value: this.cloud },
        lamps: { value: this.lampColours },
        time: this.time,
        room: { value: new Vector3(1, 1, 1) },
        low: { value: new Vector3() },
        high: { value: new Vector3() },
        rect: { value: new Vector4() },
        depth: { value: new Vector2() },
        back: { value: new Matrix4() },
      },
      vertexShader: `
uniform vec4 rect; uniform vec2 depth; uniform mat4 back;
varying vec3 vAt;
void main() {
  vec3 p = vec3(mix(rect.xy, rect.zw, position.xy), mix(depth.x, depth.y, position.z));
  vAt = (back * vec4(p, 1.)).xyz;
  gl_Position = projectionMatrix * vec4(p, 1.);
}`,
      fragmentShader: `
precision highp sampler3D;
uniform sampler3D air, cloud;
uniform vec3 lamps[${LAMPS}];
uniform vec3 room, low, high; uniform vec2 depth; uniform float time;
varying vec3 vAt;
void main() {
  float gap = (depth.y - depth.x) / ${SHEETS}.;
  // Each point looks a little in front of or behind its sheet, which hides that there are sheets.
  vec3 look = normalize(vAt - cameraPosition);
  float h = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  vec3 p = vAt + look * (h - .5) * gap;
  if (any(lessThan(p, low)) || any(greaterThan(p, high))) discard;
  vec4 a = texture(air, p / room);
  if (a.r + a.a < .004) discard;
  // Finer curls than the cubes can hold, that drift upwards.
  vec3 q = p + vec3(0., -time * .22, 0.);
  float curl = texture(cloud, q * .42 + a.r * .2).r * .6 + texture(cloud, q * 1.15 - time * .02).r * .4;
  float smoke = max(0., a.r * 1.6 * (.12 + 2. * smoothstep(.34, .68, curl)) - .3 * (1. - smoothstep(.3, .6, curl)) * smoothstep(0., .5, a.r));
  float mist = a.a * (.35 + 1.4 * smoothstep(.3, .7, curl));
  // Mist thins out above the floor, and nothing ends in a hard edge at the top.
  float top = 1. - smoothstep(room.y * .6, room.y, p.y);
  smoke *= top;
  float thick = (smoke * 7. + mist * 4.) * gap;
  float solid = 1. - exp(-thick);
  // Lit by the lamps on the back wall and dim light from above.
  float lamp = clamp(p.x / room.x * ${LAMPS}. - .5, 0., ${LAMPS - 1}.);
  int i = int(lamp);
  vec3 lit = mix(lamps[i], lamps[min(i + 1, ${LAMPS - 1})], fract(lamp)) / (1. + p.z * p.z * .22);
  vec3 light = vec3(.42, .45, .5) * (.25 + .75 * a.g) + lit * .55 * (.4 + .6 * a.g);
  vec3 color = mix(vec3(.21, .2, .195), vec3(.82, .93, 1.), mist / max(smoke + mist, .001)) * light;
  // Fire lights up its own smoke from inside.
  float hot = smoothstep(.12, .95, a.b * (.55 + .9 * curl));
  color += mix(vec3(1.5, .16, .01), vec3(2.8, 1., .16), hot) * hot * 1.35;
  gl_FragColor = vec4(color, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * solid, solid);
}`,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      transparent: true,
      depthWrite: false,
    });
  }

  /** Water moves and ripples. Ice is still, cracked, and frosted over in places. */
  private poolMaterial(): MeshStandardMaterial {
    const m = new MeshStandardMaterial({ roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.74, depthWrite: false });
    m.onBeforeCompile = (s) => {
      s.uniforms['time'] = this.time;
      s.uniforms['ripples'] = { value: this.ripples };
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 icy; attribute vec3 runs; varying float vIcy; varying float vOpen; varying vec2 vIn; varying vec2 vOn; varying vec3 vRuns;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIcy = icy.x; vOpen = icy.y; vIn = position.xz; vRuns = runs; vOn = (instanceMatrix * vec4(position, 1.)).xz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
varying float vIcy; varying float vOpen; varying vec2 vIn; varying vec2 vOn; varying vec3 vRuns;
uniform float time; uniform vec4 ripples[${RIPPLES}];
${NOISE}
float open(float n) { return step(.5, mod(floor((vOpen + .5) / n), 2.)); }
// How far it is to the edge of the puddle near one corner of the tile: round where it ends both ways, and round an inner corner.
float near(vec2 to, float across, float along, float corner) {
  if (across + along < .5) return corner > .5 ? length(to) : .4;
  vec2 d = max(.4 - to - vec2(1. - across, 1. - along) * 9., 0.);
  return .4 - length(d);
}
// The same for all of them, on a wavy line that goes on from tile to tile.
float shore() {
  vec2 a = .5 + vIn, b = .5 - vIn;
  float l = open(1.), r = open(2.), u = open(4.), d = open(8.);
  float far = min(min(near(a, l, u, open(16.)), near(vec2(b.x, a.y), r, u, open(32.))), min(near(vec2(a.x, b.y), l, d, open(64.)), near(b, r, d, open(128.))));
  return far - .02 - .11 * smoothstep(.25, .75, noise3(vec3(vOn * 2.6, 9.))) - .015 * noise3(vec3(vOn * 9., 4.));
}
float frost(vec2 p) { return grit(vec3(p * 3.4, 2.)); }
float crack(vec2 p) {
  p += (grit(vec3(p * 2.2, 5.)) - .5) * .5;
  return smoothstep(.035, 0., abs(noise3(vec3(p * 2.1, 1.)) - .5)) * .8 + smoothstep(.02, 0., abs(noise3(vec3(p * 4.3, 8.)) - .5)) * .45;
}
float swell(vec2 p) {
  float h = (noise3(vec3(p * 3.2, time * .55)) + .5 * noise3(vec3(p * 7.1 + 3., time * .9))) * .02;
  for (int i = 0; i < ${RIPPLES}; i++) {
    float age = time - ripples[i].z;
    float d = distance(p, ripples[i].xy) - age * .75;
    h += ripples[i].w * .03 * sin(d * 34.) * exp(-d * d * 60. - age * 1.7) * step(0., age);
  }
  return h;
}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
float rim = vOpen > .5 ? shore() : .4;
if (vRuns.z > 0.) rim = min(rim, vRuns.z + (noise3(vec3(vOn * 3.4, 3.)) - .5) * .4 - distance(vOn, vRuns.xy));
if (rim < 0.) discard;
float whole = smoothstep(0., .035, rim);
// The edge is thicker, and catches the light.
diffuseColor.rgb += .16 * smoothstep(.1, .02, rim);
float white = vIcy * smoothstep(.5, .74, frost(vOn));
float split = vIcy * crack(vOn);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .9, .97), clamp(white * .5 + split * .8, 0., 1.));
diffuseColor.a = clamp(diffuseColor.a + white * .2 + split * .2, 0., 1.) * whole;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .55, clamp(white + split, 0., 1.));')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec2 e = vec2(.02, 0.);
vec2 slope;
if (vIcy > .5) slope = vec2(frost(vOn + e) - frost(vOn - e), frost(vOn + e.yx) - frost(vOn - e.yx)) * .9;
else slope = vec2(swell(vOn + e) - swell(vOn - e), swell(vOn + e.yx) - swell(vOn - e.yx)) / .04 * 1.6;
normal = normalize((viewMatrix * vec4(-slope.x, 1., -slope.y, 0.)).xyz);`);
    };
    return m;
  }
}

/** All the sheets as one shape. Where each corner goes is worked out on the graphics card. */
function sheets(): BufferGeometry {
  const at: number[] = [];
  const index: number[] = [];
  for (let i = 0; i < SHEETS; i++) {
    const z = (i + 0.5) / SHEETS;
    at.push(0, 0, z, 1, 0, z, 1, 1, z, 0, 1, z);
    index.push(...[0, 1, 2, 0, 2, 3].map((n) => n + i * 4));
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.setIndex(index);
  return g;
}

function speckMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { tall: { value: 1 } },
    vertexShader: `
attribute vec4 tint; attribute float size;
uniform float tall;
varying vec4 vTint;
void main() {
  vTint = tint;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  gl_PointSize = size > 0. ? max(1.5, size * projectionMatrix[1][1] * tall * .5 / gl_Position.w) : 0.;
}`,
    fragmentShader: `
varying vec4 vTint;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  float k = smoothstep(1., .25, d);
  gl_FragColor = vec4(vTint.rgb, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * k * max(vTint.a, step(vTint.a, .2)), k * vTint.a);
}`,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    transparent: true,
    depthWrite: false,
  });
}

type Blot = (x: number, y: number, r: number, much: number, color?: string) => void;
/** Draws soot on an empty square. */
function soot(size: number, draw: (blot: Blot, roll: (n: number) => number) => void, seed: number): CanvasTexture {
  const el = document.createElement('canvas');
  el.width = el.height = size;
  const c = el.getContext('2d')!;
  draw((x, y, r, much, color = '7,5,4') => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${color},${Math.abs(much)})`);
    g.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = g;
    // Less than nothing wipes some away again.
    c.globalCompositeOperation = much < 0 ? 'destination-out' : 'source-over';
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }, dice(seed));
  return new CanvasTexture(el);
}

/** Burnt floor: black in the middle, with soot blown outwards. */
const scorchMark = () =>
  soot(256, (blot, roll) => {
    for (let i = 0; i < 150; i++) {
      const a = roll(628) / 100;
      const far = (roll(100) / 100) ** 0.8 * 62;
      blot(128 + Math.cos(a) * far, 128 + Math.sin(a) * far, 14 + roll(24), 0.17);
    }
    for (let i = 0; i < 46; i++) {
      const a = roll(628) / 100;
      const long = 62 + roll(50);
      for (let r = 45; r < long; r += 4) blot(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 9 * (1 - r / 135), 0.16);
    }
  }, 21);

/** A puddle with lobes, and a few drops beside it. White, so that it can be any colour. */
const puddle = () =>
  soot(256, (blot, roll) => {
    const white = '255,255,255';
    for (let i = 0; i < 60; i++) {
      const a = roll(628) / 100;
      const far = (roll(100) / 100) ** 0.7 * 50;
      blot(128 + Math.cos(a) * far, 128 + Math.sin(a) * far * 0.8, 20 + roll(22), 0.4, white);
    }
    for (let i = 0; i < 9; i++) {
      const a = roll(628) / 100;
      blot(128 + Math.cos(a) * (84 + roll(28)), 128 + Math.sin(a) * (80 + roll(28)), 5 + roll(7), 1, white);
    }
  }, 33);

/** What an explosion leaves: all three by three tiles burnt out to their edges, and blackest in the middle. */
const blastMark = () =>
  soot(512, (blot, roll) => {
    const tile = 512 / BLAST;
    const half = tile * 1.5;
    for (let i = 0; i < 620; i++) {
      const r = 18 + roll(34);
      const reach = half - r * 0.42;
      blot(256 + ((roll(2001) - 1000) / 1000) * reach, 256 + ((roll(2001) - 1000) / 1000) * reach, r, 0.13);
    }
    for (let i = 0; i < 90; i++) blot(256 + ((roll(2001) - 1000) / 1000) * half, 256 + ((roll(2001) - 1000) / 1000) * half, 5 + roll(13), -0.22);
    for (let i = 0; i < 80; i++) {
      const a = roll(628) / 100;
      const far = (roll(100) / 100) * tile * 0.75;
      blot(256 + Math.cos(a) * far, 256 + Math.sin(a) * far, 22 + roll(40), 0.15);
    }
    // Streaks thrown out from the middle.
    for (let i = 0; i < 70; i++) {
      const a = roll(628) / 100;
      const side = half / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      const long = side * (0.7 + roll(32) / 100);
      for (let r = tile * 0.5; r < long; r += 5) blot(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 11 * (1.1 - r / side), 0.15);
    }
    // Pale ash blown up against the edge, so that how far it reached shows on a dark floor too.
    for (let i = 0; i < 420; i++) {
      const along = ((roll(2001) - 1000) / 1000) * half;
      const out = half - 5 - (roll(100) / 100) ** 2 * 26;
      const [x, y] = [[along, out], [along, -out], [out, along], [-out, along]][i % 4]!;
      blot(256 + x!, 256 + y!, 4 + roll(10), 0.2, '138,128,116');
    }
    for (let i = 0; i < 160; i++) blot(256 + ((roll(2001) - 1000) / 1000) * half * 0.95, 256 + ((roll(2001) - 1000) / 1000) * half * 0.95, 2 + roll(5), 0.22, '120,112,102');
  }, 34);
