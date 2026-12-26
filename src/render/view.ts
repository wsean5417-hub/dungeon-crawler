import {
  ACESFilmicToneMapping,
  AmbientLight,
  BackSide,
  BoxGeometry,
  type BufferGeometry,
  CircleGeometry,
  Color,
  DataTexture,
  DirectionalLight,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  MeshToonMaterial,
  NearestFilter,
  NoToneMapping,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  RedFormat,
  Scene,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GRID_H, GRID_W } from '../engine/balance';
import { flipped, trace } from '../engine/puzzle';
import type { Barrel, Crate, Enemy, FightState, FloorKind, FloorTile, Player, Puzzle, Vec, Weapon } from '../engine/types';
import { barrelGeometry, crateGeometry, eyeGeometry, flameGeometry, tallCrateGeometry, doorGeometry, lampGeometry, looseCrateGeometry, mirrorGeometry, plateGeometry, HEIGHT, medCellGeometry, roomGeometry, unitGeometry } from './models';
import { Outline } from './outline';
import { type Build, Pose } from './pose';
import { type Look, realProp, realUnit } from './real';
import { type Exhibit, StageSet } from './set';

const TILES = GRID_W * GRID_H;
const FLOOR = [new Color(0x3f7276), new Color(0x386a6e)];
const DANGER = new Color(0xe5484d);
const RANGE = { gun: new Color(0xffd166), sword: new Color(0xff7a3d) };
const THREAT = new Color(0xb478f0);
const HOVER = new Color(0xf3efe2);
/** Tiles that give you away now, and those that might after the enemies' next step. */
const EYE = { now: new Color(0xf3efe2), soon: new Color(0x6f9a9b) };

const SPILL: Record<FloorKind, Color> = { fire: new Color(0x8a3a16), ice: new Color(0xcdeeff), water: new Color(0x2f7fd6), acid: new Color(0x9ccc2a) };
const BARREL: Record<FloorKind, Color> = { fire: new Color(0xf0562e), ice: new Color(0xd5f4ff), water: new Color(0x3f8df0), acid: new Color(0xa6d93a) };
const BARREL_HEIGHT = 0.8;
/** Tints a whole model: greyed out while it has not noticed anyone, orange while it burns. */
const MOOD = { normal: 0xffffff, unaware: 0x77779c, burning: 0xff9a5c };

/** What a plate or lamp looks like before and after it has what it needs. */
const WAITING = new Color(0xff9a3d);
const DONE = new Color(0x6fe08a);
const BEAM = new Color(0xff5a4d);
/** More than any puzzle uses. */
const PIECES = 12;

const matrix = new Matrix4();
const add = (to: Color, c: Color, much: number) => to.setRGB(to.r + c.r * much, to.g + c.g * much, to.b + c.b * much);
const v3 = new Vector3();

type Range = Weapon | 'threat' | 'aim' | 'blast' | null;

export interface UnitView {
  id: string;
  kind: Player['kind'] | Enemy['kind'];
  body: Object3D;
  material: MeshToonMaterial | MeshStandardMaterial;
  shadow: Mesh;
  label: HTMLElement;
  burning: boolean;
  /** How it breathes and walks, in the gritty look. */
  pose: Pose | null;
}

/** Two doors at most. The slab, the lit strip on the floor in front, and the sign above. */
interface DoorView {
  slab: Mesh;
  strip: Mesh<PlaneGeometry, MeshBasicMaterial>;
  label: HTMLElement;
  /** Which sign hangs there now, and its size once measured. */
  sign: number | null;
  size: { w: number; h: number } | null;
}

type Tween = { start: number; ms: number; step: (t: number) => void; done: () => void };

/**
 * Draws the fight. It renders only when something has changed, so a player who is thinking costs
 * no GPU time or battery.
 */
export class View {
  readonly units = new Map<string, UnitView>();
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(28, 1, 1, 60);
  private readonly baseProjection = new Matrix4();
  private readonly ray = new Raycaster();
  private readonly ground = new Plane(new Vector3(0, 1, 0), 0);
  private readonly floor: InstancedMesh;
  private room: Mesh | null = null;
  private readonly crates: InstancedMesh;
  private readonly tall: InstancedMesh;
  private readonly medCells: InstancedMesh;
  private readonly barrels: InstancedMesh;
  private readonly flames: InstancedMesh;
  private readonly eyes: InstancedMesh;
  private readonly boom = new Mesh(new SphereGeometry(1, 16, 10), new MeshBasicMaterial({ color: 0xffd166, transparent: true, depthWrite: false }));
  private readonly loose: InstancedMesh;
  private readonly mirrors: InstancedMesh;
  private readonly plates: InstancedMesh;
  private readonly beam: InstancedMesh;
  /** Where the beam comes in, and the lamp it has to reach. */
  private readonly lamps: InstancedMesh;
  /** Round the tiles that can be walked to. */
  private readonly outlined = new Outline(0x8fe8d6);
  private readonly grenades = new InstancedMesh(new SphereGeometry(0.11, 12, 8), new MeshBasicMaterial({ color: 0xff5a3c }), 8);
  private grenadeList: Vec[] = [];
  /** The gritty look, or null for the cartoon one. Its stage is made when first needed. */
  private look: Look | null = null;
  private set: StageSet | null = null;
  private readonly cartoonLights: Object3D[];
  /** What each mesh looks like in the cartoon, to go back to. */
  private readonly cartoon: { mesh: InstancedMesh | Mesh; geometry: BufferGeometry; material: Material | Material[]; prop: Parameters<typeof realProp>[0] }[];
  /** Where the camera is in the showroom: angles, how far, and what it looks at. Null in a fight. */
  orbit: { yaw: number; pitch: number; far: number; x: number; y: number; z: number } | null = null;
  private pins: { el: HTMLElement; x: number; y: number; up: number }[] = [];
  private puzzle: Puzzle | null = null;
  private crateList: Crate[] = [];
  private barrelList: Barrel[] = [];
  private readonly spills = new Map<number, FloorKind>();
  private readonly doors: DoorView[] = [];
  /** Where the middle of each door is along the right wall. */
  private doorAt: number[] = [];
  private readonly bolt = new Mesh(new BoxGeometry(0.4, 0.07, 0.07), new MeshBasicMaterial({ color: 0xffe27a }));
  private readonly toon: DataTexture;
  private readonly outline: MeshBasicMaterial;
  private readonly shadowGeometry = new CircleGeometry(0.36, 20).rotateX(-Math.PI / 2);
  private readonly shadowMaterial = new MeshBasicMaterial({ color: 0x0b181b, transparent: true, opacity: 0.35, depthWrite: false });
  private readonly tweens = new Set<Tween>();
  private frame = 0;
  /** Size of the current room in tiles. */
  private w = 0;
  private h = 0;
  /** On a tall, narrow screen the room is seen from the left, so that it runs up the screen and the tiles are bigger. */
  turned = false;
  /** Window size when `turned` was last decided. A longer hint also resizes the room, and must not swing it round. */
  private shape = '';
  private readonly sizes = new ResizeObserver(() => this.resize());
  private width = 1;
  private height = 1;
  private maxRatio = Math.min(window.devicePixelRatio || 1, 2);
  private lastFrame = 0;
  private slowFrames = 0;
  readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly labels: HTMLElement,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
    this.setBackground();
    this.toon = new DataTexture(new Uint8Array([120, 190, 255]), 3, 1, RedFormat);
    this.toon.minFilter = this.toon.magFilter = NearestFilter;
    this.toon.needsUpdate = true;

    // Cartoon outline: the same model again, pushed outwards and drawn inside out.
    this.outline = new MeshBasicMaterial({ color: 0x0b181b, side: BackSide });
    this.outline.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        'vec3 transformed = position + normal * 0.028;',
      );
    };

    const sun = new DirectionalLight(0xfff3dc, 2.2);
    sun.position.set(-3.5, 8, 6.5);
    this.cartoonLights = [new AmbientLight(0xbfe3e6, 1.5), sun];
    this.scene.add(...this.cartoonLights, this.grenades, this.outlined.mesh);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.grenades.frustumCulled = false;
    this.grenades.count = 0;

    this.floor = new InstancedMesh(new PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2), new MeshBasicMaterial(), TILES);
    for (let i = 0; i < TILES; i++) this.floor.setColorAt(i, FLOOR[0]!);
    this.floor.frustumCulled = false;
    this.crates = new InstancedMesh(crateGeometry(), this.toonMaterial(), TILES);
    this.crates.frustumCulled = false;
    const glassy = this.toonMaterial();
    glassy.transparent = true;
    glassy.opacity = 0.88;
    this.tall = new InstancedMesh(tallCrateGeometry(), glassy, TILES);
    this.tall.frustumCulled = false;
    this.medCells = new InstancedMesh(medCellGeometry(), this.toonMaterial(), TILES);
    this.medCells.frustumCulled = false;
    this.barrels = new InstancedMesh(barrelGeometry(), this.toonMaterial(), TILES);
    this.flames = new InstancedMesh(flameGeometry(), new MeshBasicMaterial({ vertexColors: true }), TILES);
    this.barrels.frustumCulled = this.flames.frustumCulled = false;
    this.boom.visible = false;
    this.eyes = new InstancedMesh(eyeGeometry(), new MeshBasicMaterial(), TILES);
    this.eyes.frustumCulled = false;
    this.eyes.visible = false;
    this.scene.add(this.barrels, this.flames, this.eyes, this.boom);
    this.scene.add(this.floor, this.crates, this.tall, this.medCells, this.bolt);
    this.bolt.visible = false;
    this.loose = new InstancedMesh(looseCrateGeometry(), this.toonMaterial(), PIECES);
    this.mirrors = new InstancedMesh(mirrorGeometry(), this.toonMaterial(), PIECES);
    this.plates = new InstancedMesh(plateGeometry(), new MeshBasicMaterial({ vertexColors: true }), PIECES);
    this.lamps = new InstancedMesh(lampGeometry(), new MeshBasicMaterial({ vertexColors: true }), 2);
    this.beam = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: 0xff5a4d }), 2 * TILES);
    for (const m of this.puzzleMeshes) {
      m.frustumCulled = false;
      this.scene.add(m);
    }
    const slab = doorGeometry();
    const strip = new PlaneGeometry(0.62, 1.96).rotateX(-Math.PI / 2);
    for (let i = 0; i < 2; i++) {
      const label = document.createElement('div');
      label.className = 'sign';
      labels.append(label);
      const door: DoorView = { slab: new Mesh(slab, this.toonMaterial()), strip: new Mesh(strip, new MeshBasicMaterial()), label, sign: null, size: null };
      this.scene.add(door.slab, door.strip);
      this.doors.push(door);
    }

    this.cartoon = ([[this.crates, 'crate'], [this.tall, 'tall'], [this.barrels, 'barrel'], [this.medCells, 'medCell'], ...this.doors.map((d) => [d.slab, 'door'] as const)] as const).map(([mesh, prop]) => ({ mesh, geometry: mesh.geometry, material: mesh.material, prop }));
    this.baseProjection.copy(this.camera.projectionMatrix);
    this.setRoom(10, 8, [4]);

    this.sizes.observe(canvas.parentElement!);
    canvas.addEventListener('webglcontextrestored', () => {
      this.setBackground();
      this.set?.surround(this.renderer);
      this.renderer.shadowMap.needsUpdate = true;
      this.invalidate();
    });
    this.resize();
  }

  private setBackground(): void {
    this.renderer.setClearColor(this.look ? 0x05080a : 0x14282c);
  }

  private toonMaterial() {
    return new MeshToonMaterial({ vertexColors: true, gradientMap: this.toon });
  }

  /** Builds the floor and walls, and points the camera at them. */
  private setRoom(w: number, h: number, doors: number[]): void {
    if (w === this.w && h === this.h && doors.join() === this.doorAt.join()) return;
    this.doorAt = doors;
    this.w = w;
    this.h = h;
    if (this.room) {
      this.scene.remove(this.room);
      this.room.geometry.dispose();
      (this.room.material as MeshToonMaterial).dispose();
    }
    this.room = new Mesh(roomGeometry(w, h, doors), this.toonMaterial());
    this.scene.add(this.room);
    for (let i = 0; i < TILES; i++) {
      const x = i % GRID_W;
      const y = Math.floor(i / GRID_W);
      // Tiles outside the room shrink to nothing.
      const size = x < w && y < h ? 1 : 0;
      this.floor.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(x + 0.5, 0, y + 0.5));
    }
    this.floor.instanceMatrix.needsUpdate = true;
    this.placeCamera();
  }

  private get effects() {
    return this.look && this.set ? this.set.effects : null;
  }

  /** Swaps between the cartoon and the gritty look. */
  private dress(state: FightState, exhibits: Exhibit[]): void {
    const { look } = this;
    if (look) this.set ??= new StageSet(this.scene, this.renderer, this.reducedMotion);
    for (const { mesh, geometry, material, prop } of this.cartoon) {
      mesh.geometry = look ? realProp(prop) : geometry;
      mesh.material = look ? (prop === 'tall' ? this.set!.glassy : this.set!.solid) : material;
      mesh.castShadow = mesh.receiveShadow = look !== null;
    }
    for (const l of this.cartoonLights) l.visible = !look;
    this.floor.visible = this.room!.visible = !look;
    this.renderer.toneMapping = look ? ACESFilmicToneMapping : NoToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.setBackground();
    if (look) this.set!.show(look, state.w, state.h, this.doorAt, [...state.crates.map((c) => ({ x: c.x, y: c.y, height: c.tall ? 1.4 : 0.75 })), ...state.barrels.map((b) => ({ x: b.x, y: b.y, height: BARREL_HEIGHT }))], exhibits);
    else this.set?.hide();
  }

  /** Moves the showroom's camera. */
  aimCamera(orbit: NonNullable<View['orbit']>): void {
    this.orbit = orbit;
    this.frameUp();
    this.invalidate();
  }

  private placeCamera(): void {
    const { w, h } = this;
    if (this.orbit) {
      const { yaw, pitch, far, x, y, z } = this.orbit;
      this.camera.position.set(x + Math.sin(yaw) * Math.cos(pitch) * far, y + Math.sin(pitch) * far, z + Math.cos(yaw) * Math.cos(pitch) * far);
      this.camera.lookAt(x, y, z);
      this.camera.updateMatrixWorld();
      return;
    }
    if (this.turned) this.camera.position.set(w / 2 - 8, 17, h / 2);
    else this.camera.position.set(w / 2, 15, h / 2 + 13.5);
    this.camera.lookAt(w / 2, 0, h / 2);
    this.camera.updateMatrixWorld();
  }

  /** Crops the camera so the room exactly fills the space available, whatever its shape. */
  private resize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement!;
    if (!w || !h) return;
    this.width = w;
    this.height = h;
    const shape = `${innerWidth}x${innerHeight}`;
    if (shape !== this.shape) {
      this.shape = shape;
      this.turned = w < h;
      this.placeCamera();
    }
    this.renderer.setPixelRatio(this.maxRatio);
    this.renderer.setSize(w, h, false);
    for (const d of this.doors) d.size = null;
    this.frameUp();
    // Resizing wipes the canvas, so waiting for the next frame would show a blank flash.
    this.draw();
  }

  /** Crops the picture to the room, or in the showroom just fits the screen. */
  private frameUp(): void {
    const { width: w, height: h } = this;
    if (this.orbit) {
      this.placeCamera();
      // As much is seen from side to side on a tall screen as on a wide one.
      const k = Math.min(1, w / h);
      matrix.makeScale((k * h) / w, k, 1);
      this.camera.projectionMatrix.multiplyMatrices(matrix, this.baseProjection);
      this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
      return;
    }
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const x of [-0.4, this.w + 0.45]) {
      for (const [y, z] of [[2.15, 0], [1.6, -0.4], [-0.4, -0.4], [-0.4, this.h + 0.4]] as const) {
        v3.set(x, y, z).applyMatrix4(this.camera.matrixWorldInverse).applyMatrix4(this.baseProjection);
        x0 = Math.min(x0, v3.x);
        x1 = Math.max(x1, v3.x);
        y0 = Math.min(y0, v3.y);
        y1 = Math.max(y1, v3.y);
      }
    }
    const aspect = w / h;
    const k = Math.min(1.96 / (y1 - y0), (1.96 * aspect) / (x1 - x0));
    const sx = k / aspect;
    matrix.makeScale(sx, k, 1).setPosition((-sx * (x0 + x1)) / 2, (-k * (y0 + y1)) / 2, 0);
    this.camera.projectionMatrix.multiplyMatrices(matrix, this.baseProjection);
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
  }

  private draw(): void {
    this.placeLabels();
    this.renderer.render(this.scene, this.camera);
  }

  invalidate(): void {
    this.stale = true;
    if (this.frame) return;
    clearTimeout(this.resting);
    this.frame = requestAnimationFrame(this.render);
  }

  /** Draws again once it has been calm for long enough. Sleeps until then, because waking up for every frame uses battery. */
  private rested(): void {
    clearTimeout(this.resting);
    const next = () => (this.frame ||= requestAnimationFrame(this.render));
    const wait = this.lastFrame + this.calm - performance.now() - 6;
    if (wait < 20) next();
    else this.resting = window.setTimeout(next, wait);
  }
  private resting = 0;

  /** Something other than fire, smoke and water is different, so draw as soon as possible and bring the shadows up to date. */
  private stale = true;
  /** Time between frames while nobody is doing anything, in ms. */
  private calm = 30;
  /** Only the playtest sets this, because without a graphics card every frame is slow. */
  rest = 0;
  private posed = 0;
  /** How long the last frame meant to wait for this one, in ms. */
  private wanted = 0;

  private readonly render = (now: number): void => {
    this.frame = 0;
    // When nobody is doing anything, far fewer frames are plenty.
    if (!this.stale && now - this.lastFrame < this.calm) return this.rested();
    for (const t of this.tweens) {
      // The first frame sets the start, so time spent idle never skips an animation.
      if (t.start < 0) t.start = now;
      const p = Math.min(1, (now - t.start) / t.ms);
      t.step(p);
      if (p === 1) {
        this.tweens.delete(t);
        t.done();
      }
    }
    const airy = this.effects?.tick(now, this.movers()) ?? false;
    const alive = airy || (this.look !== null && !this.reducedMotion && this.units.size > 0);
    // Enough for smoke, or just for the poses of those standing about.
    this.calm = Math.max(airy ? 30 : 78, this.rest);
    if (!this.reducedMotion) for (const { pose, body } of this.units.values()) pose?.update(now, Math.min(0.1, (now - this.posed) / 1000), body.position.x, body.position.z);
    this.posed = now;
    // Nobody moves in the showroom, so its shadows are drawn once instead of every time the camera moves.
    this.renderer.shadowMap.autoUpdate = this.stale && !this.orbit;
    this.draw();
    this.stale = false;
    if (this.tweens.size || alive) {
      // A frame that comes after a rest is not a slow one.
      this.watchSpeed(now, this.wanted ? this.wanted + 30 : 36);
      this.wanted = this.tweens.size ? 0 : this.calm;
      if (this.tweens.size) this.invalidate();
      else this.rested();
    } else {
      this.lastFrame = 0;
    }
  };

  /**
   * Draws at a lower resolution if this device cannot hold 30 frames a second. Phones in
   * low-power mode are capped at 30 whatever the resolution, so that must not count as slow.
   */
  private watchSpeed(now: number, slow: number): void {
    const gap = this.lastFrame ? now - this.lastFrame : 0;
    this.lastFrame = now;
    if (gap > 250) return;
    this.slowFrames = Math.max(0, this.slowFrames + (gap > slow ? 1 : -1));
    if (this.slowFrames > 20 && this.maxRatio > 0.75) {
      this.slowFrames = 0;
      this.maxRatio = Math.max(0.75, this.maxRatio * 0.75);
      this.resize();
    }
  }

  private *movers() {
    for (const { id, body, burning } of this.units.values()) yield { id, x: body.position.x, y: body.position.z, burning };
  }

  /** Only the playtest changes this, to get through fights it does nothing in. */
  speed = 1;

  /** Also only for the playtest: draws at a low resolution, for machines without a graphics card. */
  rough(): void {
    this.maxRatio = 0.4;
    this.resize();
  }

  tween(ms: number, step: (t: number) => void): Promise<void> {
    return new Promise((done) => {
      this.tweens.add({ start: -1, ms: (this.reducedMotion ? Math.min(ms, 80) : ms) / this.speed, step, done });
      this.invalidate();
    });
  }

  wait = (ms: number) => this.tween(ms, () => {});

  /** Clears the last fight and sets up a new one. */
  load(state: FightState, look: Look | null = null, exhibits: Exhibit[] = []): void {
    for (const id of [...this.units.keys()]) this.remove(id);
    this.look = look;
    if (!exhibits.length) {
      this.orbit = null;
      this.pin([]);
    }
    this.setRoom(state.w, state.h, state.exits.map((e) => e.tiles[0]!.y + 1));
    for (const [mesh, crates] of [[this.crates, state.crates.filter((c) => !c.tall && !c.loose && !c.mirror)], [this.tall, state.crates.filter((c) => c.tall)]] as const) {
      crates.forEach((c, i) => mesh.setMatrixAt(i, matrix.makeTranslation(c.x + 0.5, 0, c.y + 0.5)));
      mesh.count = crates.length;
      mesh.visible = crates.length > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.doors.forEach((d, i) => {
      const at = this.doorAt[i];
      d.slab.visible = at !== undefined;
      d.strip.visible = false;
      d.label.hidden = true;
      d.sign = null;
      d.slab.position.set(state.w + 0.25, 0, at ?? 0);
      d.strip.position.set(state.w + 0.33, 0.006, at ?? 0);
    });
    this.dress(state, exhibits);
    this.setGrenades(state.grenades);
    this.puzzle = state.puzzle;
    this.setPieces(state.crates);
    this.setMedCells(state.pickups);
    this.setBarrels(state.barrels);
    this.setFloor(state.floor);
    for (const u of [...state.players, ...state.enemies]) this.add(u);
    // Nobody is looking your way yet.
    if (state.alertedAt === null) for (const e of state.enemies) this.units.get(e.id)!.body.rotation.y = 0.5;
    this.renderer.shadowMap.needsUpdate = true;
    // The text around the room is about to change too, so measure once that has settled, before the next frame is
    // shown. Watching again is what asks for that, even if the size turns out the same.
    this.shape = '';
    this.sizes.unobserve(this.canvas.parentElement!);
    this.sizes.observe(this.canvas.parentElement!);
  }

  /** Poses of those who have left. */
  private readonly spare: Pose[] = [];
  private poseFor(build: Build): Pose {
    const i = this.spare.findIndex((p) => p.build === build);
    return i < 0 ? new Pose(build) : this.spare.splice(i, 1)[0]!;
  }

  private add(u: Player | Enemy): void {
    const shapeOf = this.look ? realUnit : unitGeometry;
    const geometry: BufferGeometry = u.kind === 'player' ? shapeOf('player', u.melee, u.gun) : shapeOf(u.nature);
    const pose = this.look ? this.poseFor(u.kind === 'crawler' || u.kind === 'brute' ? u.kind : 'person') : null;
    const material = pose?.material ?? this.toonMaterial();
    const body = new Object3D();
    const model = new Mesh(geometry, material);
    body.add(model);
    if (this.look) model.castShadow = model.receiveShadow = true;
    else body.add(new Mesh(geometry, this.outline));
    const shadow = this.look ? new Mesh(this.set!.shadeGeometry, this.set!.shade) : new Mesh(this.shadowGeometry, this.shadowMaterial);
    if (u.kind === 'brute') shadow.scale.setScalar(1.35);
    // Everyone starts turned towards the middle, and a little towards the camera.
    body.rotation.y = u.kind === 'player' ? -0.35 : Math.PI + 0.35;
    const label = document.createElement('div');
    label.className = `unit ${u.kind === 'player' ? 'player' : 'enemy'}`;
    const status = document.createElement('span');
    status.className = 'status';
    status.hidden = true;
    const hp = document.createElement('span');
    hp.className = 'hp';
    hp.append(document.createElement('i'));
    hp.style.setProperty('--max', String(u.maxHp));
    const row = document.createElement('span');
    row.className = 'row';
    if (u.kind !== 'player') {
      const tag = document.createElement('b');
      tag.className = `tag ${u.kind}`;
      tag.textContent = String(u.number);
      row.append(tag);
    }
    row.append(hp);
    label.append(status, row);
    this.labels.append(label);
    this.scene.add(body, shadow);
    const view: UnitView = { id: u.id, kind: u.kind, body, material, shadow, label, burning: false, pose };
    this.units.set(u.id, view);
    this.place(view, u.x, u.y);
    this.setHealth(u.id, u.hp / u.maxHp);
  }

  /** Someone who was not there when the room was loaded. */
  arrive(u: Enemy): void {
    if (!this.units.has(u.id)) this.add(u);
    this.renderer.shadowMap.needsUpdate = true;
    this.invalidate();
  }

  remove(id: string): void {
    const u = this.units.get(id);
    if (!u) return;
    this.scene.remove(u.body, u.shadow);
    if (u.pose) {
      u.pose.reset();
      this.spare.push(u.pose);
    } else u.material.dispose();
    u.label.remove();
    this.units.delete(id);
    this.invalidate();
  }

  place(u: UnitView, x: number, y: number): void {
    u.body.position.set(x + 0.5, 0, y + 0.5);
    u.shadow.position.set(x + 0.5, 0.012, y + 0.5);
    this.invalidate();
  }

  private get puzzleMeshes() {
    return [this.loose, this.mirrors, this.plates, this.beam, this.lamps];
  }

  /** Shows where the parts of the puzzle are, and what the beam and plates make of it. */
  setPieces(crates: Crate[]): void {
    this.crateList = crates;
    const { puzzle } = this;
    for (const m of this.puzzleMeshes) m.count = 0;
    if (puzzle) {
      const put = (m: InstancedMesh) => {
        m.setMatrixAt(m.count++, matrix);
        m.instanceMatrix.needsUpdate = true;
      };
      const tint = (m: InstancedMesh, i: number, color: Color) => {
        m.setColorAt(i, color);
        m.instanceColor!.needsUpdate = true;
      };
      for (const c of crates) {
        if (c.loose) put((matrix.makeTranslation(c.x + 0.5, 0, c.y + 0.5), this.loose));
        if (c.mirror) put((matrix.makeRotationY(c.mirror === '/' ? Math.PI / 4 : -Math.PI / 4).setPosition(c.x + 0.5, 0, c.y + 0.5), this.mirrors));
      }
      if (puzzle.kind === 'crates') {
        puzzle.plates.forEach((p, i) => {
          put((matrix.makeTranslation(p.x + 0.5, 0.01, p.y + 0.5), this.plates));
          tint(this.plates, i, crates.some((c) => c.loose && c.x === p.x && c.y === p.y) ? DONE : WAITING);
        });
      } else {
        const path = trace(crates, this.w, this.h, puzzle.from, puzzle.dir);
        // Points outside the room move to the wall.
        const spots = path.map((t) => ({ x: Math.max(-0.1, Math.min(this.w + 0.1, t.x + 0.5)), y: Math.max(0.06, Math.min(this.h + 0.1, t.y + 0.5)) }));
        for (let i = 1; i < spots.length; i++) {
          const [a, b] = [spots[i - 1]!, spots[i]!];
          const thick = 0.09;
          put((matrix.makeScale(Math.abs(b.x - a.x) + thick, thick, Math.abs(b.y - a.y) + thick).setPosition((a.x + b.x) / 2, 0.45, (a.y + b.y) / 2), this.beam));
        }
        const end = path.at(-1)!;
        [puzzle.from, puzzle.to].forEach((t, i) => {
          const across = t.x < 0 || t.x >= this.w;
          matrix.makeRotationY(across ? Math.PI / 2 : 0).setPosition(Math.max(-0.1, Math.min(this.w + 0.1, t.x + 0.5)), 0, Math.max(0.06, Math.min(this.h + 0.1, t.y + 0.5)));
          put(this.lamps);
          tint(this.lamps, i, i === 0 ? BEAM : end.x === t.x && end.y === t.y ? DONE : WAITING);
        });
      }
    }
    for (const m of this.puzzleMeshes) m.visible = m.count > 0;
    this.invalidate();
  }

  /** Slides a crate, one step at a time as the pusher walks. */
  async slide(index: number, to: Vec, ms: number): Promise<void> {
    const crate = this.crateList[index]!;
    const nth = this.crateList.slice(0, index).filter((c) => c.loose).length;
    await this.tween(ms, (t) => {
      this.loose.setMatrixAt(nth, matrix.makeTranslation(crate.x + (to.x - crate.x) * t + 0.5, 0, crate.y + (to.y - crate.y) * t + 0.5));
      this.loose.instanceMatrix.needsUpdate = true;
    });
    this.setPieces(this.crateList.map((c, i) => (i === index ? { ...c, x: to.x, y: to.y } : c)));
  }

  /** Swings a mirror round, and then shows where the beam goes. */
  async swing(index: number): Promise<void> {
    const crate = this.crateList[index]!;
    const nth = this.crateList.slice(0, index).filter((c) => c.mirror).length;
    const from = crate.mirror === '/' ? Math.PI / 4 : -Math.PI / 4;
    await this.tween(180, (t) => {
      this.mirrors.setMatrixAt(nth, matrix.makeRotationY(from + (t * Math.PI) / 2).setPosition(crate.x + 0.5, 0, crate.y + 0.5));
      this.mirrors.instanceMatrix.needsUpdate = true;
    });
    this.setPieces(this.crateList.map((c, i) => (i === index ? flipped(c) : c)));
  }

  setMedCells(cells: Vec[]): void {
    cells.forEach((c, i) => this.medCells.setMatrixAt(i, matrix.makeTranslation(c.x + 0.5, 0, c.y + 0.5)));
    this.medCells.count = cells.length;
    this.medCells.instanceMatrix.needsUpdate = true;
    this.invalidate();
  }

  setBarrels(barrels: Barrel[]): void {
    this.barrelList = barrels;
    barrels.forEach((b, i) => {
      this.barrels.setMatrixAt(i, matrix.makeTranslation(b.x + 0.5, 0, b.y + 0.5));
      this.barrels.setColorAt(i, BARREL[b.leaves]);
    });
    this.barrels.count = barrels.length;
    this.barrels.visible = barrels.length > 0;
    this.barrels.instanceMatrix.needsUpdate = true;
    if (this.barrels.instanceColor) this.barrels.instanceColor.needsUpdate = true;
    this.invalidate();
  }

  setFloor(floor: FloorTile[]): void {
    this.spills.clear();
    for (const f of floor) this.spills.set(f.y * GRID_W + f.x, f.kind);
    const fires = floor.filter((f) => f.kind === 'fire');
    fires.forEach((f, i) => this.flames.setMatrixAt(i, matrix.makeTranslation(f.x + 0.5, 0, f.y + 0.5)));
    this.flames.count = fires.length;
    this.flames.visible = fires.length > 0 && !this.look;
    this.effects?.setFloor(floor);
    this.flames.instanceMatrix.needsUpdate = true;
    this.repaint();
  }

  setGrenades(grenades: Vec[]): void {
    this.grenadeList = grenades;
    grenades.forEach((g, i) => this.grenades.setMatrixAt(i, matrix.makeTranslation(g.x + 0.5, 0.12, g.y + 0.5)));
    this.grenades.count = grenades.length;
    this.grenades.instanceMatrix.needsUpdate = true;
    this.invalidate();
  }

  /** A grenade in flight, and then on the floor. */
  async toss(from: UnitView, to: Vec): Promise<void> {
    const landed = [...this.grenadeList];
    const { x, z } = from.body.position;
    this.setGrenades([...landed, to]);
    await this.tween(420, (t) => {
      this.grenades.setMatrixAt(landed.length, matrix.makeTranslation(x + (to.x + 0.5 - x) * t, 0.7 + Math.sin(t * Math.PI) * 1.3 - 0.58 * t, z + (to.y + 0.5 - z) * t));
      this.grenades.instanceMatrix.needsUpdate = true;
    });
    this.setGrenades([...landed, to]);
  }

  /** Labels fixed to places in the room. */
  pin(pins: { text: string; x: number; y: number; up: number }[]): void {
    for (const p of this.pins) p.el.remove();
    this.pins = pins.map(({ text, ...where }) => {
      const el = document.createElement('div');
      el.className = 'pin';
      el.textContent = text;
      this.labels.append(el);
      return { el, ...where };
    });
    this.invalidate();
  }

  /** Shows where the player would be noticed. */
  setEyes(tiles: Map<number, 'now' | 'soon'>): void {
    let n = 0;
    for (const [i, when] of tiles) {
      this.eyes.setMatrixAt(n, matrix.makeTranslation((i % GRID_W) + 0.5, 0.01, Math.floor(i / GRID_W) + 0.5));
      this.eyes.setColorAt(n++, EYE[when]);
    }
    this.eyes.count = n;
    this.eyes.visible = n > 0;
    this.eyes.instanceMatrix.needsUpdate = true;
    if (this.eyes.instanceColor) this.eyes.instanceColor.needsUpdate = true;
    this.invalidate();
  }

  /** The bang, then what it leaves behind. */
  async blast(x: number, y: number, floor: FloorTile[]): Promise<void> {
    const leaves = this.barrelList.find((b) => b.x === x && b.y === y)?.leaves ?? 'fire';
    this.setBarrels(this.barrelList.filter((b) => b.x !== x || b.y !== y));
    this.effects?.unblock({ x, y });
    await this.bang(x, y, leaves);
    this.setFloor(floor);
  }

  async bang(x: number, y: number, leaves: FloorKind | null = null): Promise<void> {
    this.setGrenades(this.grenadeList.filter((g) => g.x !== x || g.y !== y));
    this.effects?.bang(x, y, leaves);
    this.boom.position.set(x + 0.5, 0.35, y + 0.5);
    // The gritty look has real flames and smoke instead.
    this.boom.visible = !this.look || this.reducedMotion;
    await this.tween(240, (t) => {
      this.boom.scale.setScalar(0.3 + 1.25 * t * (2 - t));
      (this.boom.material as MeshBasicMaterial).opacity = 0.85 * (1 - t);
    });
    this.boom.visible = false;
  }

  setMood(id: string, mood: keyof typeof MOOD): void {
    const u = this.units.get(id);
    u?.material.color.set(MOOD[mood]);
    if (u) u.burning = mood === 'burning';
    this.invalidate();
  }

  setHealth(id: string, fraction: number): void {
    const bar = this.units.get(id)?.label.querySelector<HTMLElement>('.hp i');
    if (bar) bar.style.transform = `scaleX(${fraction})`;
  }

  setStatus(id: string, text: string, unaware = false): void {
    const el = this.units.get(id)?.label.querySelector<HTMLElement>('.status');
    if (!el) return;
    el.hidden = !text;
    el.textContent = text;
    el.classList.toggle('unaware', unaware);
    el.style.translate = '';
    if (!text) return;
    // Long names stay on screen even when the enemy stands by a wall.
    const at = el.getBoundingClientRect();
    const stage = this.labels.getBoundingClientRect();
    const shift = Math.max(stage.left + 2 - at.left, Math.min(0, stage.right - 2 - at.right));
    if (shift) el.style.translate = `${shift}px`;
  }

  /** Colours the floor. Tiles can be reachable, in range of a weapon, about to be smashed, and hovered at once. */
  paint(...how: [reachable: (i: number) => boolean, inRange: (i: number) => Range, danger: Vec[], hover: number]): void {
    this.painted = how;
    this.repaint();
  }

  private painted: Parameters<View['paint']> | null = null;

  private repaint(): void {
    if (!this.painted) return;
    const [reachable, inRange, danger, hover] = this.painted;
    // Where someone who can move stands is not a hole in the outline.
    const own = new Set([...this.units.values()].filter((u) => u.kind === 'player').map((u) => Math.floor(u.body.position.z) * GRID_W + Math.floor(u.body.position.x)));
    let any = false;
    for (let i = 0; i < TILES && !any; i++) any = reachable(i);
    this.outlined.draw(this.w, this.h, (x, y) => any && (reachable(y * GRID_W + x) || own.has(y * GRID_W + x)));
    if (this.look) return this.relight();
    const color = new Color();
    for (let i = 0; i < TILES; i++) {
      color.copy(FLOOR[(i + Math.floor(i / GRID_W)) % 2]!);
      const spill = this.spills.get(i);
      if (spill) color.copy(SPILL[spill]);
      const weapon = inRange(i);
      if (weapon === 'threat') color.lerp(THREAT, 0.55);
      else if (weapon === 'blast') color.lerp(DANGER, 0.5);
      else if (weapon === 'aim') color.lerp(RANGE.gun, 0.65);
      else if (weapon) color.lerp(RANGE[weapon], weapon === 'sword' ? 0.7 : 0.4);
      if (danger.some((d) => d.y * GRID_W + d.x === i)) color.lerp(DANGER, 0.8);
      if (i === hover) color.lerp(HOVER, 0.55);
      this.floor.setColorAt(i, color);
    }
    this.floor.instanceColor!.needsUpdate = true;
    this.invalidate();
  }

  /** The same in the gritty look, where tiles glow instead of changing colour. */
  private relight(): void {
    const [, inRange, danger, hover] = this.painted!;
    this.set!.light(
      Array.from({ length: TILES }, (_, i) => {
        const color = new Color(0);
        if (i % GRID_W >= this.w || i >= this.h * GRID_W) return color;
        const range = inRange(i);
        const tint = range === 'threat' ? THREAT : range === 'blast' ? DANGER : range === 'aim' ? RANGE.gun : range ? RANGE[range] : null;
        if (tint) add(color, tint, range === 'gun' ? 0.32 : 0.6);
        if (danger.some((d) => d.y * GRID_W + d.x === i)) add(color, DANGER, 0.9);
        if (i === hover) add(color, HOVER, 0.55);
        return color;
      }),
    );
    this.invalidate();
  }

  openDoors = () => this.tween(600, (t) => this.doors.forEach((d) => (d.slab.position.y = -1.2 * t * t)));

  /** A glowing bolt that flies between two units. One mesh is reused for every shot. */
  async shot(from: UnitView, to: Vec): Promise<void> {
    const a = from.body.position.clone().setY(0.6);
    const b = new Vector3(to.x + 0.5, 0.55, to.y + 0.5);
    this.bolt.visible = true;
    this.bolt.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const [dx, dz] = [(b.x - a.x) / length, (b.z - a.z) / length];
    this.effects?.muzzle(a.x, a.y, a.z, dx, dz);
    await this.tween(60 + a.distanceTo(b) * 28, (t) => {
      const { x, y, z } = this.bolt.position.lerpVectors(a, b, t);
      this.effects?.whoosh(x, y, z, dx, dz);
    });
    this.bolt.visible = false;
  }

  /** Pixel position in the stage of a point above a tile. */
  toScreen(x: number, y: number, up: number): { x: number; y: number; behind: boolean } {
    v3.set(x + 0.5, up, y + 0.5).project(this.camera);
    return { x: ((v3.x + 1) / 2) * this.width, y: ((1 - v3.y) / 2) * this.height, behind: v3.z > 1 };
  }

  private placeLabels(): void {
    for (const { el, x, y, up } of this.pins) {
      const p = this.toScreen(x, y, up);
      el.hidden = p.behind;
      el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`;
    }
    for (const u of this.units.values()) {
      const p = this.toScreen(u.body.position.x - 0.5, u.body.position.z - 0.5, HEIGHT[u.kind] + 0.1);
      u.label.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translateY(-100%)`;
    }
    this.doorAt.forEach((at, i) => {
      const door = this.doors[i]!;
      const { label } = door;
      if (label.hidden) return;
      // Measured only when it changes, because doing it in every frame makes the browser lay out the page each time.
      const size = (door.size ??= { w: label.offsetWidth, h: label.offsetHeight });
      const p = this.toScreen(this.w - 0.25, at - 0.5, 1.2);
      // Kept inside the picture, because doors stand at its edge.
      const half = size.w / 2 + 2;
      const x = Math.max(half, Math.min(p.x, this.width - half));
      const y = Math.max(size.h + 2, p.y);
      label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    });
  }

  floatText(id: string, text: string, color: string): void {
    const u = this.units.get(id);
    if (!u) return;
    const p = this.toScreen(u.body.position.x - 0.5, u.body.position.z - 0.5, HEIGHT[u.kind] * 0.8);
    const el = document.createElement('div');
    el.className = 'float';
    el.style.transform = `translate(${p.x}px, ${p.y}px)`;
    el.style.color = color;
    const span = document.createElement('span');
    span.textContent = text;
    el.append(span);
    span.addEventListener('animationend', () => el.remove());
    this.labels.append(el);
  }

  /** Hangs a sign over a door, or takes it away. */
  setSign(i: number, sign: number | null, icon: (sign: number) => Element): void {
    const door = this.doors[i]!;
    if (door.sign === sign) return;
    door.sign = sign;
    door.size = null;
    door.label.hidden = sign === null;
    door.label.replaceChildren(...(sign === null ? [] : [icon(sign)]));
    this.invalidate();
  }

  /** Lights up the ways out: bright when close enough to use. */
  paintDoors(shown: boolean, usable: boolean[], hovered: number): void {
    this.doorAt.forEach((_, i) => {
      const door = this.doors[i]!;
      const { strip, label } = door;
      // The sign grows once the room is clear.
      if (strip.visible !== shown) door.size = null;
      strip.visible = shown;
      strip.material.color.set(usable[i] ? 0x79c7b8 : 0x4a7f7f);
      if (hovered === i) strip.material.color.lerp(HOVER, 0.55);
      label.classList.toggle('open', shown);
      label.classList.toggle('near', shown && hovered === i);
    });
    this.invalidate();
  }

  /** Which door's sign the pointer is on, or with `doorway` also which door, with some slack for fingers. -1 if none. */
  onDoor(clientX: number, clientY: number, doorway: boolean): number {
    // Signs first, because one door's can hang close to the other door.
    const sign = this.doorAt.findIndex((_, i) => {
      const { label } = this.doors[i]!;
      const b = label.hidden ? null : label.getBoundingClientRect();
      return b && clientX > b.left && clientX < b.right && clientY > b.top && clientY < b.bottom;
    });
    if (sign >= 0 || !doorway) return sign;
    const r = this.canvas.getBoundingClientRect();
    const px = clientX - r.left;
    const py = clientY - r.top;
    const slack = 10;
    return this.doorAt.findIndex((at) => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const x of [this.w, this.w + 0.5]) {
        for (const y of [at - 1, at + 1]) {
          for (const up of [0, 1.1]) {
            const p = this.toScreen(x - 0.5, y - 0.5, up);
            x0 = Math.min(x0, p.x);
            x1 = Math.max(x1, p.x);
            y0 = Math.min(y0, p.y);
            y1 = Math.max(y1, p.y);
          }
        }
      }
      // No slack on the side facing the room, where the nearest tiles are.
      return px > x0 - (this.turned ? slack : 0) && px < x1 + slack && py > y0 - slack && py < y1 + (this.turned ? 0 : slack);
    });
  }

  /** Works out what is under the pointer: something that can be attacked first, otherwise the tile. */
  pick<T extends Enemy | Barrel | Crate>(clientX: number, clientY: number, enemies: T[]): { tile: Vec | null; enemy: T | null } {
    const r = this.canvas.getBoundingClientRect();
    const px = clientX - r.left;
    const py = clientY - r.top;
    this.ray.setFromCamera(new Vector2((px / r.width) * 2 - 1, 1 - (py / r.height) * 2), this.camera);
    const at = this.ray.ray.intersectPlane(this.ground, v3);
    let tile: Vec | null = null;
    if (at && at.x >= 0 && at.z >= 0 && at.x < this.w && at.z < this.h) tile = { x: Math.floor(at.x), y: Math.floor(at.z) };

    // Bodies overlap on screen, so the one whose middle is nearest wins, wherever it stands.
    let enemy: T | null = null;
    let nearest = Infinity;
    for (const e of enemies) {
      const foot = this.toScreen(e.x, e.y, 0);
      const head = this.toScreen(e.x, e.y, ('kind' in e ? HEIGHT[e.kind] : BARREL_HEIGHT) * 0.75);
      const half = Math.max(...[[0.3, 0], [0, 0.3]].map(([dx, dy]) => Math.abs(this.toScreen(e.x + dx!, e.y + dy!, 0).x - foot.x)));
      const onBody = Math.abs(px - foot.x) < half && py > head.y && py < foot.y;
      if (!onBody && (e.x !== tile?.x || e.y !== tile.y)) continue;
      const gap = Math.hypot(px - foot.x, py - (head.y + foot.y) / 2);
      if (gap < nearest) [nearest, enemy] = [gap, e];
    }
    return { tile, enemy };
  }

  /** Draw calls and triangles in the last frame, for the performance check. */
  get stats() {
    return { ...this.renderer.info.render, ratio: this.maxRatio };
  }
}
