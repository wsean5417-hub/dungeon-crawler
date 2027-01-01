import {
  AdditiveBlending,
  ShaderMaterial,
  DoubleSide,
  ACESFilmicToneMapping,
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Group,
  GreaterDepth,
  InstancedBufferAttribute,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  RingGeometry,
  Scene,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { markOf, spill, type Symbol, wayOut } from './emblem';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GRID_H, GRID_W, PASSAGE } from '../engine/balance';
import { litOf, trace } from '../engine/puzzle';
import { doorsOpen } from '../engine/fight';
import type { Barrel, Crate, Enemy, EnemyKind, FightState, FloorKind, FloorTile, Nature, Pickup, Player, Puzzle, Stance, Vec, Weapon } from '../engine/types';
import { NATURES } from '../engine/scenarios';
import type { Moves } from './moves/types';
import { faceOf } from './faces';
import { Outline } from './outline';
import { PLAYER_BUILD, TROOPER_BUILD } from './body';
import { type Build, Pose } from './pose';
import { runsOut } from './moves/hits';
import { isBoss, type WorldId, WORLDS } from '../engine/worlds';
import { followChain, heldBy, loseChain } from './haul';
import { buildOf, bulkOf, FOE_KINDS, foeSteps, lookOf, looksOf, realFoe, realMound, realShield } from './foes';
import type { Steps } from './steps';
import { type Prop, foeUnit, realUnit, realWeapon, sizeAbove, unitSteps } from './real';
import { type Exhibit, StageSet } from './set';
import { coverIn, coverSteps, HALL, LEFT, type Look, propOf, RIGHT, type Style } from './theme';
import { complete, jobOf } from './works';

const TILES = GRID_W * GRID_H;
const DANGER = new Color(0xe5484d);
const RANGE = { gun: new Color(0xffd166), sword: new Color(0xff7a3d) };
const THREAT = new Color(0xb478f0);
/** Tiles that give you away now, and those that might after the enemies' next step. */
const EYE = { now: new Color(0xf3efe2), soon: new Color(0x6f9a9b) };

const BARREL: Record<FloorKind, Color> = { fire: new Color(0xf0562e), ice: new Color(0xd5f4ff), water: new Color(0x3f8df0), acid: new Color(0xa6d93a), sand: new Color(0xd8a860) };
const BARREL_HEIGHT = 0.8;
/** Tints a whole model: greyed out while it has not noticed anyone, orange while it burns. */
const MOOD = { normal: 0xffffff, unaware: 0x77779c, burning: 0xff9a5c };

/** What a plate or lamp looks like before and after it has what it needs. */
const WAITING = new Color(0xff9a3d);
const OFF = new Color(0x39424c);
/** A tile in the passage behind a door. */
export interface Spot {
  door: number;
  deep: number;
  row: number;
}
/** The light in an open doorway: out of reach, and close enough to use. */
const DOORWAY = { far: new Color(0x36a578), near: new Color(0x5ff0b0) };
const DONE = new Color(0x6fe08a);
/** One for each beam. What it still has to reach glows faintly in the same colour. */
const BEAMS = [new Color(0xff4a3d), new Color(0x3da5ff)];
const FAINT = BEAMS.map((c) => c.clone().multiplyScalar(0.45));
const LAST = new Color(0xffe066);
/** More than any puzzle uses. */
const PIECES = 64;

const matrix = new Matrix4();
const add = (to: Color, c: Color, much: number) => to.setRGB(to.r + c.r * much, to.g + c.g * much, to.b + c.b * much);
const v3 = new Vector3();

/** How far those reach behind the middle of their tile and in front of it who do not fit on one. */
const LONG: Partial<Record<EnemyKind, [back: number, front: number]>> = { queen: [-1, 0.8], foreman: [-1.2, 0.3], burrower: [-0.8, 0.6] };
type Range = Weapon | 'threat' | 'aim' | 'blast' | null;

/**
 * What is heard at a moment of its own, apart from anybody being hit: an egg comes out, a shell can be heard falling and then lands,
 * the Warden's shield meets a wall, or comes down on its edge and then flat when he dies, a grenade reaches the floor, a Twin comes down,
 * a cannonball or a yeti lands, crates break, or a shot hits nobody and goes into the floor or a wall.
 */
export type Noise = 'egg' | 'whistle' | 'shell' | 'ricochet' | 'edge' | 'flat' | 'grenade' | 'twin' | 'ball' | 'leap' | 'crate' | 'stray';
export interface UnitView {
  id: string;
  kind: Player['kind'] | Enemy['kind'];
  body: Object3D;
  model: Mesh<BufferGeometry, MeshStandardMaterial>;
  /** Which model it is, to notice when that changes. */
  shape: string;
  material: MeshStandardMaterial;
  shadow: Mesh;
  label: HTMLElement;
  burning: boolean;
  /** A boss in its second phase. */
  raging: boolean;
  /** How it breathes and walks. */
  pose: Pose;
  /** In tiles. */
  height: number;
  /** What a player carries. */
  kit?: { melee: string; gun: string };
}

/** Two doors at most. The slab, the light round an open one: in the lamps on its posts, and faintly on the floor, and its symbol in paint: on the door, and on the floor behind it. */
interface DoorView {
  slab: Mesh;
  strip: Mesh<PlaneGeometry, MeshBasicMaterial>;
  lamps: Mesh<BufferGeometry, MeshBasicMaterial>;
  /** The lit floor behind it, which says where to press. */
  way: Mesh<PlaneGeometry, ShaderMaterial>;
  usable: boolean;
  /** The colour that light is turning to. */
  light: Color;
  onDoor: Mesh<PlaneGeometry, MeshStandardMaterial>;
  onFloor: Mesh<PlaneGeometry, MeshStandardMaterial>;
  /** Which symbol is on it now. */
  sign: string | null;
  /** How much that symbol shines by itself. */
  glow: number;
}

type Tween = { start: number; ms: number; step: (t: number) => void; done: () => void };

/** Things that fly through the air, and their colours. */
export type Missile = 'acid' | 'cannonball' | 'dynamite' | 'pickaxe' | 'bottle' | 'shield' | 'egg' | 'keg';
const MISSILES: Record<Missile, number> = { acid: 0x9be01a, cannonball: 0x1c1d20, dynamite: 0xb3261c, pickaxe: 0x8a8f96, bottle: 0x2f8a4a, shield: 0x9aa6b4, egg: 0xd9c98f, keg: 0xa8401f };
const droppedMaterial = new MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.5, metalness: 0.3 });
const missiles = new Map<Missile, BufferGeometry>();
function missileShape(what: Missile): BufferGeometry {
  let g = missiles.get(what);
  if (!g) {
    g =
      what === 'dynamite' ? new CylinderGeometry(0.06, 0.06, 0.32, 10)
      : what === 'bottle' ? mergeGeometries([new CylinderGeometry(0.065, 0.065, 0.2, 10), new CylinderGeometry(0.025, 0.05, 0.13, 8).translate(0, 0.16, 0)])
      : what === 'shield' ? realShield()
      : what === 'pickaxe' ? mergeGeometries([new CylinderGeometry(0.025, 0.025, 0.55, 8), new BoxGeometry(0.44, 0.06, 0.05).translate(0, 0.25, 0)])
      : what === 'keg' ? new CylinderGeometry(0.27, 0.27, 0.7, 16)
      : what === 'egg' ? new SphereGeometry(0.16, 14, 10).scale(1, 1.3, 1)
      : new SphereGeometry(what === 'acid' ? 0.13 : 0.16, 14, 10);
    missiles.set(what, g);
  }
  return g;
}

/** One segment per point of health, or for every two or more if they would be too thin to see. A boss that changes halfway has two bars, one for each phase, and the first breaks when it is empty. */
export function healthBars(u: Player | Enemy): HTMLElement {
  const bar = (points: number, boss = false, wide = 150) => {
    const hp = document.createElement('span');
    hp.className = boss ? 'hp boss' : 'hp';
    hp.append(document.createElement('i'));
    // Never too wide for a phone: with a lot of health each segment is worth more.
    const each = Math.ceil(points / (boss ? 36 : 33));
    hp.style.setProperty('--max', String(Math.ceil(points / each)));
    if (boss) hp.style.setProperty('--step', `round(down, ${Math.min(8, Math.floor(wide / Math.ceil(points / each)))}px, var(--px, 1px))`);
    return hp;
  };
  if (u.kind === 'player' || !isBoss(u.kind)) return bar(u.maxHp);
  // The Twins change when one of them falls, not halfway.
  if (u.kind === 'twin') return bar(u.maxHp, true, 110);
  const half = Math.floor(u.maxHp / 2);
  const [first, second] = [bar(u.maxHp - half, true), bar(half, true)];
  first.dataset['from'] = second.dataset['to'] = String(half / u.maxHp);
  second.classList.add('second');
  const both = document.createElement('span');
  both.className = 'bars';
  both.append(first, second);
  return both;
}
/** Shows how much is left in bars made by `healthBars`, from 0 to 1. `seen` is false if they were not on screen until now, so that nothing breaks that broke long ago. */
export function fillBars(bars: Element, fraction: number, seen = true): void {
  for (const bar of bars.querySelectorAll<HTMLElement>('.hp')) {
    // Each bar has its own share of the health, from `from` up to `to`.
    const [from, to] = [Number(bar.dataset['from'] ?? 0), Number(bar.dataset['to'] ?? 1)];
    const left = Math.max(0, Math.min(1, (fraction - from) / (to - from)));
    (bar.firstElementChild as HTMLElement).style.transform = `scaleX(${left})`;
    if (from) {
      // Only as it runs out, and not again whenever it is shown.
      if (left || !seen) bar.classList.remove('breaks');
      else if (Number(bar.dataset.left ?? 0) > 0) {
        bar.classList.add('breaks');
        setTimeout(() => bar.classList.remove('breaks'), 700);
      }
      bar.classList.toggle('spent', left === 0);
      bar.dataset.left = String(left);
    }
  }
}

/** What lies over the room, if anything does. */
export interface Overlay {
  /** How much of the canvas to keep free on each side, in pixels: top, right, bottom, left. */
  insets(): [number, number, number, number];
  /** Someone has this share of their health left. */
  health(id: string, fraction: number): void;
  /** Everything has just been given its place on the screen. */
  placed(): void;
}

/**
 * Draws the fight. It renders only when something has changed, so a player who is thinking costs
 * no GPU time or battery.
 */
/** Something else that is drawn instead of a room: the ship. */
export interface Aboard {
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  /** `now` is in ms and `dt` in seconds. True while it needs every frame. */
  tick(now: number, dt: number): boolean;
  resize(w: number, h: number): void;
}

/** Those who fly, those who are too light for it, and those who do not care. */
const DRY_FEET = new Set<string>(['scarabs', 'statue', 'ghost', 'wasp', 'drone', 'queen', 'caret']);

export class View {
  readonly units = new Map<string, UnitView>();
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(28, 1, 1, 60);
  private readonly baseProjection = new Matrix4();
  private readonly ray = new Raycaster();
  private readonly ground = new Plane(new Vector3(0, 1, 0), 0);
  /** One for each kind of cover in the room. */
  private readonly crates: InstancedMesh[];
  private cover = coverIn({ world: 'station' });
  /** Tall ones blown in half, and what is left of low ones. */
  private readonly broken: InstancedMesh[];
  private readonly wrecks: InstancedMesh[];
  private readonly tall: InstancedMesh[];
  private readonly medCells: InstancedMesh;
  private readonly barrels: InstancedMesh;
  private readonly eyes: InstancedMesh;
  /** The same ones, faintly, where something stands in front of them. */
  private readonly hiddenEyes: InstancedMesh;
  private readonly boom = new Mesh(new SphereGeometry(1, 16, 10), new MeshBasicMaterial({ color: 0xffd166, transparent: true, depthWrite: false }));
  private readonly loose: InstancedMesh;
  private readonly mirrors: InstancedMesh;
  private readonly plates: InstancedMesh;
  private readonly beam: InstancedMesh;
  /** Where the beam comes in, and the lamp it has to reach. */
  private readonly lamps: InstancedMesh;
  /** Round the tiles that can be walked to. */
  private readonly outlined = new Outline(0x8fe8d6);
  /** Goes round the tile the pointer is on, in no colour that means anything else. */
  private readonly pointer = new Outline(0xffffff, true);
  private readonly grenades = new InstancedMesh<BufferGeometry>(new BufferGeometry(), new MeshBasicMaterial(), 8);
  private grenadeList: Vec[] = [];
  private readonly set: StageSet;
  /** Everything that looks different in every world. */
  private readonly props: { mesh: InstancedMesh | Mesh; prop: Prop }[];
  /** Where the camera is in the showroom: angles, how far, and what it looks at. Null in a fight. */
  orbit: { yaw: number; pitch: number; far: number; x: number; y: number; z: number } | null = null;
  private pins: { el: HTMLElement; x: number; y: number; up: number; size: { w: number; h: number } | null }[] = [];
  private puzzle: Puzzle | null = null;
  /** The plates that are lit, in the order they were. */
  private lit: number[] = [];
  private world: WorldId = 'station';
  private crateList: Crate[] = [];
  private cellList: Vec[] = [];
  private floorList: Vec[] = [];
  /** Tall crates in the order they are drawn, and how clear each is now. */
  private tallList: (Vec & { clear: InstancedBufferAttribute; i: number })[] = [];
  private readonly clear = [0, 1].map(() => new InstancedBufferAttribute(new Float32Array(TILES), 1));
  private barrelList: Barrel[] = [];
  private readonly spills = new Map<number, FloorKind>();
  private readonly doors: DoorView[] = [];
  /** Where the middle of each door is along the right wall. */
  private doorAt: number[] = [];
  private readonly dropped = new Group();
  private readonly trail = new Mesh(new RingGeometry(0.5, 1.12, 64, 1).rotateX(Math.PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: { span: { value: new Vector2() }, much: { value: 0 } },
    vertexShader: 'varying vec2 at; void main() { at = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec2 span; uniform float much; varying vec2 at;
void main() {
  float k = (atan(at.y, at.x) - span.x) / max(.01, span.y - span.x);
  if (k < 0. || k > 1.) discard;
  float out_ = smoothstep(.5, 1.05, length(at)) * smoothstep(1.12, 1.06, length(at));
  gl_FragColor = vec4(1., .95, .85, k * k * out_ * much * .8);
}`,
  }));
  private readonly plainMissile = new MeshStandardMaterial({ roughness: 0.55, metalness: 0.2 });
  private readonly missile = new Mesh<BufferGeometry, MeshStandardMaterial>(undefined, this.plainMissile);
  private readonly bolt = new Mesh(new BoxGeometry(0.4, 0.07, 0.07), new MeshBasicMaterial({ color: 0xffe27a }));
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
  /** One pixel of the screen. Zooming changes it, and fires `resize`. */
  private readonly pixel = () => document.documentElement.style.setProperty('--px', `${1 / (window.devicePixelRatio || 1)}px`);
  /** What lies over the room, and how much space it takes. */
  over: Overlay | null = null;
  insets: [number, number, number, number] = [0, 0, 0, 0];
  private lastFrame = 0;
  private slowFrames = 0;
  private simple = false;
  readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly labels: HTMLElement,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
    this.renderer.setClearColor(0x030406);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.set = new StageSet(this.scene, this.renderer, this.reducedMotion);
    this.pointer.mesh.renderOrder = 5.6;
    this.pixel();
    addEventListener('resize', this.pixel);
    this.grenades.geometry = realWeapon('grenade').clone().translate(0, -0.1, 0).scale(1.3, 1.3, 1.3);
    this.grenades.material = this.set.solid;
    this.scene.add(this.grenades, this.outlined.mesh, this.pointer.mesh);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.grenades.frustumCulled = false;
    this.grenades.count = 0;

    const { solid, glassy } = this.set;
    /** Its shape comes with the world. */
    const many = (count: number, material = solid) => {
      const m = new InstancedMesh(new BufferGeometry(), material, count);
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = true;
      this.scene.add(m);
      return m;
    };
    this.crates = [0, 1, 2].map(() => many(TILES));
    this.broken = [0, 1].map(() => many(TILES));
    this.wrecks = [0, 1, 2].map(() => many(TILES));
    this.tall = [0, 1].map(() => many(TILES, glassy));
    this.medCells = many(TILES);
    this.barrels = many(TILES);
    this.boom.visible = false;
    this.eyes = new InstancedMesh(mergeGeometries([new RingGeometry(0.15, 0.2, 20), new CircleGeometry(0.07, 12)].map((g) => g.scale(1.25, 0.85, 1).rotateX(-Math.PI / 2))), new MeshBasicMaterial({ toneMapped: false }), TILES);
    this.hiddenEyes = new InstancedMesh(this.eyes.geometry, new MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.6, depthFunc: GreaterDepth, depthWrite: false }), TILES);
    this.hiddenEyes.instanceMatrix = this.eyes.instanceMatrix;
    for (const eyes of [this.eyes, this.hiddenEyes]) {
      eyes.frustumCulled = false;
      eyes.visible = false;
    }
    this.scene.add(this.trail, this.eyes, this.hiddenEyes, this.boom, this.bolt, this.missile, this.dropped);
    this.missile.visible = false;
    this.trail.visible = false;
    this.missile.castShadow = true;
    this.bolt.visible = false;
    this.loose = many(PIECES);
    this.mirrors = many(PIECES);
    this.plates = many(PIECES);
    this.lamps = many(PIECES);
    this.beam = many(2 * TILES);
    this.beam.geometry = new BoxGeometry(1, 1, 1);
    this.beam.material = new MeshBasicMaterial();
    this.beam.castShadow = false;
    const strip = new PlaneGeometry(1.5, 1.98).rotateX(-Math.PI / 2);
    const glowing = spill();
    const way = new PlaneGeometry(PASSAGE, 2).rotateX(-Math.PI / 2);
    // Over the orange ones that are part of the walls, which show again when the door is shut.
    const lamps = mergeGeometries([-1.1, 1.1].map((z) => new BoxGeometry(0.035, 0.42, 0.07).translate(-0.195, 0.81, z)));
    for (let i = 0; i < 2; i++) {
      const paint = new MeshStandardMaterial({ transparent: true, depthWrite: false });
      const light = new MeshBasicMaterial({ map: glowing, blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false });
      const door: DoorView = { slab: new Mesh(new BufferGeometry(), solid), strip: new Mesh(strip, light), lamps: new Mesh(lamps, new MeshBasicMaterial({ toneMapped: false })), light: DOORWAY.far.clone(), onDoor: new Mesh(new PlaneGeometry(1, 1).rotateY(-Math.PI / 2), paint), onFloor: new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), paint.clone()), sign: null, glow: 0, usable: false, way: new Mesh(way, wayOut()) };
      // It sinks into the floor with the door.
      door.onDoor.position.set(-0.125, 0.77, 0);
      door.slab.add(door.onDoor);
      door.strip.add(door.lamps, door.way);
      door.way.position.set(PASSAGE / 2 - 0.25, -0.03, 0);
      door.onFloor.receiveShadow = true;
      door.onDoor.visible = door.onFloor.visible = false;
      door.slab.castShadow = door.slab.receiveShadow = true;
      this.scene.add(door.slab, door.strip, door.onFloor);
      this.doors.push(door);
    }

    // These come in colours. Said now, or what draws them would have to be made again in the middle of a game.
    for (const m of [this.barrels, this.plates, this.lamps, this.beam, this.eyes]) m.setColorAt(0, new Color(1, 1, 1));
    this.hiddenEyes.instanceColor = this.eyes.instanceColor;
    this.props = [
      ...([[this.barrels, 'barrel'], [this.medCells, 'medCell'], [this.loose, 'loose'], [this.mirrors, 'mirror'], [this.plates, 'plate'], [this.lamps, 'lamp']] as const).map(([mesh, prop]) => ({ mesh, prop })),
      ...this.doors.map((d) => ({ mesh: d.slab, prop: 'door' as const })),
    ];
    this.baseProjection.copy(this.camera.projectionMatrix);
    this.setRoom(10, 8, [4]);

    this.sizes.observe(canvas.parentElement!);
    canvas.addEventListener('webglcontextrestored', () => {
      this.set.surround(this.renderer);
      if (this.aboard) this.aboard.scene.environment = this.glow;
      this.renderer.shadowMap.needsUpdate = true;
      this.invalidate();
    });
    this.resize();
  }

  /** Points the camera at a room of this size. */
  private setRoom(w: number, h: number, doors: number[]): void {
    this.doorAt = doors;
    this.w = w;
    this.h = h;
    this.placeCamera();
  }

  get effects() {
    return this.set.effects;
  }

  /** Puts everything into the look of its world. */
  private dress(state: FightState, look: Look, exhibits: Exhibit[]): void {
    this.world = look.world;
    for (const { mesh, prop } of this.props) mesh.geometry = propOf(look.world, prop);
    // Some worlds have thicker doors than others.
    for (const { slab, onDoor } of this.doors) {
      slab.geometry.computeBoundingBox();
      onDoor.position.x = slab.geometry.boundingBox!.min.x - 0.015;
    }
    const standing = [...state.crates.map((c) => ({ x: c.x, y: c.y, height: c.tall ? 1.4 : 0.75 })), ...state.barrels.map((b) => ({ x: b.x, y: b.y, height: BARREL_HEIGHT }))];
    this.set.show(look, state.w, state.h, this.doorAt, exhibits.length ? null : state.entry, standing, exhibits, jobOf(state.puzzle, state.puzzle?.start.crates ?? [], state.floor));
  }

  /** Everybody but these is out of the picture. Only for the showroom. */
  hide(ids: Set<string>): void {
    for (const [id, u] of this.units) u.body.visible = u.shadow.visible = !ids.has(id);
    this.renderer.shadowMap.needsUpdate = true;
    this.invalidate();
  }

  /** Moves the showroom's camera. */
  aimCamera(orbit: NonNullable<View['orbit']>): void {
    this.orbit = orbit;
    this.frameUp();
    this.invalidate();
  }

  /** Back to the game's own camera. */
  /** Shows something else than the room, or the room again. */
  board(set: Aboard | null): void {
    if (this.aboard === set) return;
    this.aboard = set;
    set?.resize(this.width, this.height);
    this.renderer.shadowMap.needsUpdate = true;
    this.shape = '';
    this.resize();
    this.invalidate();
  }
  private aboard: Aboard | null = null;
  /** The light that comes from all sides, for whatever else is drawn here. */
  get glow() {
    return this.scene.environment;
  }
  /** The dark patch under somebody. */
  get shade(): [Material, BufferGeometry] {
    return [this.set.shade, this.set.shadeGeometry];
  }

  refit(): void {
    this.placeCamera();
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
    // From further off on a tall screen, or whoever is at the far end would be tiny.
    if (this.turned) this.camera.position.set(w / 2 - 12, 22, h / 2);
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
    this.insets = this.over?.insets() ?? [0, 0, 0, 0];
    const shape = `${innerWidth}x${innerHeight}`;
    if (shape !== this.shape) {
      this.shape = shape;
      this.turned = w < h;
      this.placeCamera();
    }
    this.renderer.setPixelRatio(this.aboard ? this.deck.ratio : this.maxRatio);
    this.renderer.setSize(w, h, false);
    this.aboard?.resize(w, h);
    for (const d of this.pins) d.size = null;
    this.frameUp();
    // Resizing wipes the canvas, so waiting for the next frame would show a blank flash.
    this.draw();
  }

  /** Crops the picture to the room, or in the showroom just fits the screen. */
  private frameUp(): void {
    const { width: w, height: h } = this;
    if (this.pan) this.placeCamera();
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
    // The room goes in the middle of what the overlay leaves free.
    const [top, right, bottom, left] = this.insets;
    const aspect = w / h;
    const k = Math.min((1.96 * (1 - (top + bottom) / h)) / (y1 - y0), (1.96 * aspect * (1 - (left + right) / w)) / (x1 - x0));
    const sx = k / aspect;
    matrix.makeScale(sx, k, 1).setPosition((left - right) / w - (sx * (x0 + x1)) / 2, (bottom - top) / h - (k * (y0 + y1)) / 2, 0);
    this.camera.projectionMatrix.multiplyMatrices(matrix, this.baseProjection);
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
    this.pan?.();
  }

  private draw(): void {
    if (this.aboard) return this.renderer.render(this.aboard.scene, this.aboard.camera);
    this.placeLabels();
    this.renderer.render(this.scene, this.camera);
  }

  invalidate(): void {
    this.stale = true;
    // Time stands still, and `step` draws when it is asked to.
    if (this.frame || !this.rate) return;
    clearTimeout(this.resting);
    this.frame = requestAnimationFrame(this.render);
  }

  /** Draws again once it has been calm for long enough. Sleeps until then, because waking up for every frame uses battery. */
  private rested(): void {
    clearTimeout(this.resting);
    if (!this.rate) return;
    const next = () => (this.frame ||= requestAnimationFrame(this.render));
    const wait = this.lastFrame + this.calm - performance.now() - this.shift - 6;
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
  /** A menu is in front, so there is no hurry. */
  covered = false;
  private posed = 0;
  /** How long the last frame meant to wait for this one, in ms. */
  private wanted = 0;

  /** Tall crates turn clear while something is behind them, and solid again afterwards. True while any is still changing. */
  private seeThrough(): boolean {
    if (!this.tallList.length) return false;
    const things: Vec[] = [...this.crateList, ...this.barrelList, ...this.cellList, ...this.floorList, ...this.grenadeList];
    for (const { body, model } of this.units.values()) if (model.visible) things.push({ x: body.position.x - 0.5, y: body.position.z - 0.5 });
    let busy = false;
    this.tallList.forEach((c) => {
      const { clear, i } = c;
      // How far behind it something is, seen from the camera, and how far to the side.
      const hidden = things.some((t) => {
        const [back, side] = this.turned ? [t.x - c.x, t.y - c.y] : [c.y - t.y, t.x - c.x];
        return back > 0.3 && back < 1.6 && Math.abs(side) < 0.8;
      });
      const now = clear.getX(i);
      const goal = hidden ? 1 : 0;
      if (now === goal) return;
      const next = this.reducedMotion ? goal : now + Math.sign(goal - now) * Math.min(Math.abs(goal - now), 0.12);
      clear.setX(i, next);
      clear.needsUpdate = true;
      busy ||= next !== goal;
    });
    return busy;
  }

  private readonly render = (real: number): void => {
    this.frame = 0;
    if (this.rate !== 1) this.shift += (real - this.drawn) * (this.rate - 1);
    this.drawn = real;
    const now = real + this.shift;
    // When nobody is doing anything, far fewer frames are plenty.
    if (!this.stale && now - this.lastFrame < this.calm) return this.rested();
    for (const t of this.tweens) {
      // The first frame sets the start, so time spent idle never skips an animation.
      if (t.start < 0) t.start = now;
      const p = Math.min(1, Math.max(0, now - t.start) / t.ms);
      t.step(p);
      if (p === 1) {
        this.tweens.delete(t);
        t.done();
      }
    }
    followChain(this);
    if (this.aboard) {
      const since = this.lastFrame ? now - this.lastFrame : 0;
      const busy = this.aboard.tick(now, Math.min(0.1, since / 1000)) || this.tweens.size > 0;
      this.renderer.shadowMap.autoUpdate = false;
      if (!this.blind) this.draw();
      // Somebody always moves and so does the camera, so every frame counts, but no more than some 60 a second.
      this.calm = Math.max(this.reducedMotion && !busy ? 80 : 12, this.rest);
      if (this.calm === 12) this.keepSmooth(since);
      this.lastFrame = now;
      this.stale = false;
      this.rested();
      return;
    }
    let fading = this.seeThrough();
    for (const { strip, light, lamps, way, usable } of this.doors) {
      const { color } = strip.material;
      if (strip.visible) {
        const { near, colour } = way.material.uniforms as { near: { value: number }; colour: { value: Color } };
        const goal = usable ? 1 : 0;
        const still = this.reducedMotion || Math.abs(goal - near.value) < 0.02;
        near.value = still ? goal : near.value + (goal - near.value) * 0.15;
        colour.value.copy(color);
        fading ||= !still;
      }
      // They switch over at once, like the lamp on a lock.
      lamps.visible = color.g > DOORWAY.far.g * 0.3;
      lamps.material.color.copy(light).multiplyScalar(2);
      if (!strip.visible || color.equals(light)) continue;
      const far = Math.abs(color.r - light.r) + Math.abs(color.g - light.g) + Math.abs(color.b - light.b);
      if (far < 0.02 || this.reducedMotion) color.copy(light);
      else color.lerp(light, 0.2);
      fading = true;
    }
    const airy = this.set.tick(now, this.movers()) || fading;
    const alive = airy || (!this.reducedMotion && this.units.size > 0);
    // Enough for smoke, or just for the poses of those standing about.
    this.calm = Math.max(this.covered ? 400 : airy ? 30 : 78, this.rest);
    if (!this.reducedMotion) for (const { pose, body } of this.units.values()) pose.update(now, Math.min(0.1, (now - this.posed) / 1000), body.position.x, body.position.z, body.rotation.y);
    this.posed = now;
    // Nobody moves in the showroom, so its shadows are drawn once instead of every time the camera moves.
    this.renderer.shadowMap.autoUpdate = this.stale && (!this.orbit || this.filming);
    if (!this.blind) this.draw();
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

  /** The ship is drawn at a resolution of its own, as far more frames are wanted there. */
  private readonly deck = { ratio: this.maxRatio, sum: 0, n: -40, tried: null as { ratio: number; gap: number; times: number } | null, settled: false };
  /**
   * Lowers it until some 60 frames a second come out. If that does not help, something else holds the frames back, such as a
   * phone saving power, and it goes back to what it was.
   */
  private keepSmooth(gap: number): void {
    const { deck } = this;
    if (deck.settled || !gap || gap > 250) return;
    // The first ones are always slow.
    if (++deck.n <= 0) return;
    deck.sum += gap;
    if (deck.n < 40) return;
    const mean = deck.sum / deck.n;
    deck.sum = deck.n = 0;
    let to = deck.ratio;
    if (deck.tried && mean < deck.tried.gap * 0.85) deck.tried = null;
    const least = mean > 36 ? 0.75 : 1;
    if (mean > 20 && deck.ratio > least && (deck.tried?.times ?? 0) < 2) {
      deck.tried = { ratio: deck.tried?.ratio ?? deck.ratio, gap: deck.tried?.gap ?? mean, times: (deck.tried?.times ?? 0) + 1 };
      to = Math.max(least, deck.ratio * 0.72);
    } else {
      deck.settled = true;
      if (deck.tried) to = deck.tried.ratio;
    }
    if (to === deck.ratio) return;
    deck.ratio = to;
    this.renderer.setPixelRatio(to);
    this.draw();
  }
  /** Gets the graphics card ready for the room while something else is shown, or the first picture of it would take a second or more. */
  async prepare(): Promise<void> {
    const late = new Promise((done) => setTimeout(done, 5000));
    await Promise.race([this.renderer.compileAsync(this.scene, this.camera).catch(() => {}), late]);
  }

  /**
   * Draws at a lower resolution if this device cannot hold 30 frames a second. Phones in
   * low-power mode are capped at 30 whatever the resolution, so that must not count as slow.
   */
  private watchSpeed(now: number, slow: number): void {
    const gap = this.lastFrame ? now - this.lastFrame : 0;
    this.lastFrame = now;
    // Very slow frames count for more, or it would take a weak phone half a minute to get going. One long gap, such as
    // coming back from another tab, is not enough to change anything.
    this.slowFrames = Math.max(0, this.slowFrames + (gap > slow * 3 ? 3 : gap > slow ? 1 : -1));
    if (this.slowFrames > 20 && this.maxRatio <= 0.75 && !this.simple) {
      this.slowFrames = 0;
      this.simple = true;
      this.set.simplify();
    }
    if (this.slowFrames > 20 && this.maxRatio > 0.75) {
      this.slowFrames = 0;
      this.maxRatio = Math.max(0.75, this.maxRatio * 0.75);
      this.resize();
    }
  }

  private *movers() {
    for (const { id, body, burning, raging } of this.units.values()) yield { id, x: body.position.x, y: body.position.z, burning, raging };
  }

  /** Only the page with the animations uses these: less than 1 is slow motion, and shadows that move although the camera is close. */
  rate = 1;
  filming = false;
  /** How far the clock is behind, and when the last frame was, in ms. */
  private shift = 0;
  private drawn = 0;
  /** Lets this much time pass at once and draws what it looks like then. For contact sheets, with `rate` at 0. */
  step(ms: number, blind = false): void {
    this.shift += ms;
    this.blind = blind;
    cancelAnimationFrame(this.frame);
    this.stale = true;
    this.render(performance.now());
    this.blind = false;
  }
  private blind = false;

  /** Stops everything that is going on, halfway. Whatever waits for it waits for ever. */
  halt(): void {
    this.tweens.clear();
    this.leaving = Promise.resolve();
    this.bolt.visible = this.missile.visible = this.trail.visible = this.boom.visible = false;
    this.canvas.style.translate = '';
    this.setGrenades([]);
    for (const el of this.labels.querySelectorAll('.float')) el.remove();
    for (const o of this.used) o.visible = false;
  }
  /** Done when the last of the dead is gone. The fight does not wait for that. */
  leaving: Promise<unknown> = Promise.resolve();
  private readonly used: Object3D[] = [];

  /** What attacks look like, for those that have been chosen to look different. */
  moves: Moves = {};
  /** Something an animation needs in the room. It is hidden while nobody uses it. */
  stageProp(o: Object3D): void {
    o.visible = false;
    this.used.push(o);
    this.scene.add(o);
  }

  /** Only the playtest changes this, to get through fights it does nothing in. */
  speed = 1;

  /** Also only for the playtest: draws at a low resolution, for machines without a graphics card. */
  rough(): void {
    this.maxRatio = this.deck.ratio = 0.25;
    this.set.simplify(true);
    this.resize();
  }

  tween(ms: number, step: (t: number) => void): Promise<void> {
    return new Promise((done) => {
      this.tweens.add({ start: -1, ms: (this.reducedMotion ? Math.min(ms, 80) : ms) / this.speed, step, done });
      this.invalidate();
    });
  }

  /** The mark a blade leaves in the air, from one angle to another, seen from whoever swings it. */
  streak(u: UnitView, from: number, to: number, much: number): void {
    const { trail } = this;
    trail.visible = much > 0;
    trail.position.set(u.body.position.x, 0.88, u.body.position.z);
    // The blade starts a little to the side of where the body faces.
    trail.rotation.y = u.body.rotation.y + 0.3;
    trail.material.uniforms.span!.value.set(from, to);
    trail.material.uniforms.much!.value = much;
  }

  /** How high someone's feet are there: on top of a low crate, for those who can climb. */
  ledge = (x: number, y: number): number => (this.low.has(Math.round(y) * GRID_W + Math.round(x)) ? 0.62 : 0);
  private low = new Set<number>();

  wait = (ms: number) => this.tween(ms, () => {});

  /** What the camera does on the way to the next room, on top of where it belongs. */
  private pan: (() => void) | null = null;

  /** Follows the players through a door into the next room, which is built at the far end of the way there. */
  async travel(state: FightState, look: Look, exit: number): Promise<void> {
    if (this.reducedMotion) return this.load(state, look);
    const { camera } = this;
    const door = this.doorAt[exit] ?? this.h / 2;
    const shift = new Vector3(-(this.w + RIGHT + HALL + LEFT), 0, state.entry - door);
    const from = camera.position.clone().add(shift);
    const lens = camera.projectionMatrix.clone();
    const walkers = new Map([...this.units.values()].filter((u) => u.kind === 'player').map((u) => [u.id, u.body.position.clone().add(shift)]));
    const glide = this.set.glide();
    const old = this.set.leave(exit);
    old.add(...[...this.props.map(({ mesh }) => mesh), ...this.crates, ...this.broken, ...this.wrecks, ...this.tall].flatMap((mesh) => (mesh instanceof InstancedMesh && mesh.count && mesh.visible ? [StageSet.copy(mesh)] : [])));
    old.position.copy(shift);
    this.load(state, look);
    this.scene.add(old);
    const lights = glide(shift);
    let t = 0;
    const [to, final] = [new Vector3(), new Matrix4()];
    this.pan = () => {
      const k = t * t * (3 - 2 * t);
      to.copy(camera.position);
      final.copy(camera.projectionMatrix);
      camera.position.lerpVectors(from, to, k);
      final.elements.forEach((n, i) => (camera.projectionMatrix.elements[i] = lens.elements[i]! + (n - lens.elements[i]!) * k));
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.updateMatrixWorld();
      lights(k);
    };
    const paths = [...walkers].flatMap(([id, a]) => {
      const u = this.units.get(id);
      return u ? [{ u, a, b: u.body.position.clone() }] : [];
    });
    const step = (now: number) => {
      t = now;
      const k = Math.min(1, t / 0.94);
      for (const { u, a, b } of paths) {
        // Straight along the way between the rooms first, and to their own place once inside.
        const x = a.x + (b.x - a.x) * k;
        const inside = Math.max(0, Math.min(1, (k - 0.6) / 0.4));
        u.body.rotation.y = 0;
        this.place(u, x - 0.5, a.z + (b.z - a.z) * inside - 0.5);
      }
      this.frameUp();
    };
    step(0);
    try {
      await this.tween(2600, step);
    } finally {
      t = 1;
      this.pan = null;
      lights(1);
      this.placeCamera();
      this.frameUp();
      this.scene.remove(old);
      old.traverse((o) => {
        if (o instanceof InstancedMesh) o.dispose();
        else if (o instanceof Mesh) o.geometry.dispose();
      });
      this.invalidate();
    }
  }

  /** On through the open door they stand in, with the camera close behind. */
  async walkOut(): Promise<void> {
    const players = [...this.units.values()].filter((u) => u.kind === 'player');
    if (this.reducedMotion || !players.length) return;
    const from = players.map((u) => u.body.position.clone());
    const { camera } = this;
    let t = 0;
    this.pan = () => {
      camera.position.x += t * t * 2.2;
      camera.updateMatrixWorld();
    };
    try {
      await this.tween(1150, (k) => {
        t = k;
        players.forEach((u, i) => {
          u.body.rotation.y = 0;
          this.place(u, from[i]!.x + 2.3 * k - 0.5, from[i]!.z - 0.5);
        });
        this.frameUp();
      });
    } finally {
      this.pan = null;
    }
  }

  /** Clears the last fight and sets up a new one. */
  load(state: FightState, look: Look, exhibits: Exhibit[] = []): void {
    for (const id of [...this.units.keys()]) this.remove(id);
    this.clearFallen();
    loseChain(this);
    if (!exhibits.length) {
      this.orbit = null;
      this.pin([]);
    }
    this.setRoom(state.w, state.h, state.exits.map((e) => e.tiles[0]!.y + 1));
    this.cover = coverIn(look);
    this.setCrates(state.crates, state.wrecks);
    this.doors.forEach((d, i) => {
      const at = this.doorAt[i];
      d.slab.visible = at !== undefined;
      d.onFloor.material.opacity = 1;
      d.strip.visible = false;
      d.onDoor.visible = d.onFloor.visible = false;
      d.sign = null;
      d.onFloor.position.set(state.w + 2, 0.012, at ?? 0);
      d.slab.position.set(state.w + 0.25, 0, at ?? 0);
      d.strip.position.set(state.w + 0.25, 0.04, at ?? 0);
    });
    // A room that is clear already, or that can be slipped through, stands open.
    if (doorsOpen(state)) for (const d of this.doors) this.sink(d, 1, 1);
    this.intoPassage = [];
    this.dress(state, look, exhibits);
    for (const c of this.clear) c.array.fill(0);
    this.setGrenades(state.grenades);
    this.puzzle = state.puzzle;
    this.setPieces(state.crates, litOf(state.puzzle));
    this.setMedCells(state.pickups);
    this.setDropped(state.enemies);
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

  /**
   * Builds the rooms that can come next while this one is still being played, so that nobody has to wait at the door. Each of
   * `rooms` is worked out when its turn comes. A little is done at a time, and nothing while something moves, unless that
   * goes on for long.
   */
  foresee(rooms: (() => { state: FightState; look: Look } | null)[]): void {
    clearTimeout(this.foreseeing);
    this.set.forget();
    const steps = this.building(rooms);
    let since = performance.now();
    const go = (): void => {
      const now = performance.now();
      if (!this.tweens.size || now - since > 2500) {
        since = now;
        do {
          let done: boolean | undefined = true;
          // It will be built at the door, then.
          try { ({ done } = steps.next()); } catch (e) { console.warn(e); }
          if (done) return;
        } while (performance.now() - now < 4);
      }
      this.foreseeing = window.setTimeout(go, 40);
    };
    this.foreseeing = window.setTimeout(go, 700);
  }
  private foreseeing = 0;
  private *building(rooms: (() => { state: FightState; look: Look } | null)[]): Steps {
    const later: [string, number][] = [];
    const called: Nature[] = [];
    // Whatever is in every room but not shown in this one, such as what lights up in a puzzle.
    void this.prepare();
    for (const room of rooms) {
      yield;
      const next = room();
      if (!next) continue;
      const { state, look } = next;
      yield;
      for (const e of state.enemies) {
        if (!FOE_KINDS.includes(e.kind)) yield* unitSteps(e.nature, e.number);
        else yield* this.meet(e.kind, lookOf(e));
        // Some look different later on, and bosses call others.
        if (['root', 'warden', 'captain', 'armour', 'mummy', 'statue', 'miner'].includes(e.kind)) for (let i = 0; i < looksOf(e.kind); i++) later.push([e.kind, i]);
        if (isBoss(e.kind) && WORLDS[look.world].kinds.includes('trooper')) called.push(...NATURES.trooper);
        if (e.kind === 'root') for (let i = 0; i < looksOf('vine'); i++) later.push(['vine', i]);
        if (isBoss(e.kind)) for (const kind of WORLDS[look.world].kinds) if (FOE_KINDS.includes(kind)) for (let i = 0; i < looksOf(kind); i++) later.push([kind, i]);
      }
      const cover = coverIn(look);
      for (const c of state.crates) {
        yield;
        yield* c.tall ? coverSteps(cover.tall(c), 'tall') : coverSteps(cover.low(c), 'crate');
      }
      yield* this.set.foresee(this.renderer, look, state.w, state.h, state.exits.map((e) => e.tiles[0]!.y + 1), state.entry, jobOf(state.puzzle, state.puzzle?.start.crates ?? [], state.floor));
    }
    for (const [kind, variant] of later) yield* this.meet(kind, variant);
    for (const nature of called) for (let i = 0; i < 6; i += 2) yield* unitSteps(nature, i);
  }
  /** Gets somebody ready who is not here yet: the model, what draws it, and the picture beside its name. */
  private *meet(kind: string, variant: number): Steps {
    const geometry = yield* foeSteps(kind, variant);
    yield;
    const build = buildOf(kind, variant);
    if (!this.spare.some((p) => p.build === build) && ![...this.units.values()].some((u) => u.pose.build === build)) {
      const pose = new Pose(build);
      const model = new Mesh(geometry, pose.material);
      model.castShadow = model.receiveShadow = true;
      this.spare.push(pose);
      // Goes on by itself, beside the game.
      void this.renderer.compileAsync(model, this.camera, this.scene).catch(() => {});
      yield;
    }
    if (this.over) faceOf(this.renderer, `${kind} ${variant}`, kind, geometry, this.scene.environment);
  }

  /** Poses of those who have left. */
  private readonly spare: Pose[] = [];
  private poseFor(build: Build): Pose {
    const i = this.spare.findIndex((p) => p.build === build);
    return i < 0 ? new Pose(build) : this.spare.splice(i, 1)[0]!;
  }

  private add(u: Player | Enemy): void {
    const own = FOE_KINDS.includes(u.kind);
    const variant = u.kind === 'player' ? 0 : lookOf(u);
    const old = u.kind === 'crawler' || u.kind === 'brute' ? u.kind : TROOPER_BUILD;
    // Those without a model yet are never put in a room.
    const geometry = own ? realFoe(u.kind, variant) : u.kind === 'player' ? realUnit('player', u.melee, u.gun) : foeUnit(u.nature, u.number);
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const height = geometry.boundingBox!.max.y;
    const pose = this.poseFor(own ? buildOf(u.kind, variant) : u.kind === 'player' ? PLAYER_BUILD : old);
    const { material } = pose;
    const body = new Object3D();
    const model = new Mesh(geometry, material);
    body.add(model);
    model.castShadow = model.receiveShadow = true;
    if (pose.depth) model.customDepthMaterial = pose.depth;
    const shadow = new Mesh(this.set.shadeGeometry, this.set.shade);
    shadow.scale.setScalar(own ? bulkOf(u.kind) : u.kind === 'brute' ? 1.35 : 1);
    // Everyone starts turned towards the middle, and a little towards the camera.
    body.rotation.y = u.kind === 'player' ? -0.35 : Math.PI + 0.35;
    const label = document.createElement('div');
    label.className = `unit ${u.kind === 'player' ? 'player' : 'enemy'}`;
    const status = document.createElement('span');
    status.className = 'status';
    status.hidden = true;
    const row = document.createElement('span');
    row.className = 'row';
    if (u.kind !== 'player') {
      const tag = document.createElement('b');
      tag.className = `tag ${u.kind}`;
      tag.textContent = String(u.number);
      row.append(tag);
    }
    row.append(healthBars(u));
    label.append(status, row);
    this.labels.append(label);
    this.scene.add(body, shadow);
    const view: UnitView = { id: u.id, kind: u.kind, body, model, shape: u.kind === 'player' ? '' : `${u.kind} ${variant}`, material, shadow, label, burning: false, raging: false, pose, height, ...(u.kind === 'player' && { kit: { melee: u.melee, gun: u.gun } }) };
    this.units.set(u.id, view);
    this.place(view, u.x, u.y);
    this.setHealth(u.id, u.hp / u.maxHp);
    if (u.kind !== 'player') this.update(u);
  }

  /** Someone who was not there when the room was loaded. */
  arrive(u: Enemy): void {
    if (!this.units.has(u.id)) this.add(u);
    this.renderer.shadowMap.needsUpdate = true;
    this.invalidate();
  }

  /** Pickaxes that miners have thrown and not fetched yet lie on the floor. */
  setDropped(enemies: Enemy[]): void {
    this.dropped.clear();
    for (const { id, dropped } of enemies) if (dropped) this.leave(id, dropped);
    this.renderer.shadowMap.needsUpdate = true;
    this.invalidate();
  }
  /** The pickaxe of this miner lies there from now on, or nowhere any more. */
  leave(id: string, at: Vec | null): void {
    for (const m of [...this.dropped.children]) if (m.name === id) this.dropped.remove(m);
    if (at) {
      const m = new Mesh(missileShape('pickaxe'), droppedMaterial);
      m.name = id;
      m.position.set(at.x + 0.5, 0.05, at.y + 0.5);
      m.rotation.set(Math.PI / 2, 0, 0.6);
      m.castShadow = true;
      this.dropped.add(m);
    }
    this.renderer.shadowMap.needsUpdate = true;
    this.invalidate();
  }

  /** Those who will be in pieces after this, and not dead. */
  restless = new Set<string>();
  /** Remembered from when it was last drawn, for stunts that change it halfway. */
  private readonly known = new Map<string, Enemy>();

  /** Draws an enemy as it is now: dug in, hidden, woken up, on its back, or facing another way. */
  update(e: Enemy): void {
    const u = this.units.get(e.id);
    if (!u) return;
    this.known.set(e.id, e);
    const shape = e.burrowed ? 'mound' : `${e.kind} ${lookOf(e)}`;
    if (shape !== u.shape) {
      u.shape = shape;
      this.spare.push(u.pose);
      const { color } = u.material;
      const pose = this.poseFor(e.burrowed ? 'statue' : FOE_KINDS.includes(e.kind) ? buildOf(e.kind, lookOf(e)) : e.kind === 'crawler' || e.kind === 'brute' ? e.kind : TROOPER_BUILD);
      pose.reset();
      pose.material.color.copy(color);
      u.model.geometry = e.burrowed ? realMound() : FOE_KINDS.includes(e.kind) ? realFoe(e.kind, lookOf(e)) : foeUnit(e.nature, e.number);
      Object.assign(u, { pose, material: (u.model.material = pose.material) });
      if (pose.depth) u.model.customDepthMaterial = pose.depth;
      this.renderer.shadowMap.needsUpdate = true;
    }
    if (u.model.visible === (e.inside === true)) {
      u.model.visible = u.shadow.visible = !e.inside;
      this.renderer.shadowMap.needsUpdate = true;
    }
    const over = e.kind === 'crab' && e.exposed === true;
    u.model.rotation.x = over ? Math.PI : 0;
    u.model.position.y = over ? u.height * 0.8 : -this.sunk(u);
    u.pose.rattle = e.down === 1 ? 1 : 0;
    if (e.kind === 'captain' && (e.stuck || e.armed !== false)) heldBy(this, u, e.stuck);
    if (e.angry && isBoss(e.kind) && !u.raging) this.rage(u);
    // While the Warden aims his shield he looks along its flight.
    const aim = e.trick === 'shield' ? e.bounces?.[0] : undefined;
    if (aim) u.body.rotation.y = -Math.atan2(aim.y - e.y, aim.x - e.x);
    else if (e.facing) u.body.rotation.y = -Math.atan2(e.facing.y, e.facing.x);
    this.invalidate();
  }

  /** From here on this boss is in its second phase. */
  rage(u: UnitView): void {
    u.raging = true;
    u.label.classList.add('raging');
    this.invalidate();
  }

  /** The same as `update`, for a change in the middle of a turn. */
  stance(id: string, now: Stance): void {
    const e = this.known.get(id);
    const change: Partial<Record<Stance, Partial<Enemy>>> = { burrow: { burrowed: true }, surface: { burrowed: false }, wake: { asleep: false }, sleep: { asleep: true }, flip: { exposed: true }, ready: { exposed: false }, hide: { inside: true }, appear: { inside: false }, dropped: { armed: false }, fetched: { armed: true }, stuck: { armed: false }, down: { down: 2 }, stir: { down: 1 }, rise: { down: 0 }, open: { open: 1 }, shut: {} };
    const u = this.units.get(id);
    // Only statues show it in their shape. For the others `rage` does.
    if (u?.kind === 'statue') Object.assign(change, { angry: { angry: true }, calm: { angry: false } });
    if (!e || !u || !change[now]) return;
    const { y } = u.body.rotation;
    const { stuck, open, ...free } = e;
    this.update({ ...(now === 'fetched' || now === 'shut' ? free : e), ...change[now] });
    u.body.rotation.y = y;
  }

  remove(id: string): void {
    const u = this.units.get(id);
    if (!u) return;
    if (u.kind === 'captain') loseChain(this);
    this.scene.remove(u.body, u.shadow);
    u.pose.reset();
    this.spare.push(u.pose);
    u.label.remove();
    this.units.delete(id);
    this.known.delete(id);
    if (this.dying.delete(id)) this.setMedCells(this.cellList);
    this.invalidate();
  }

  /** Those who have gone down lie where they fell until you leave the room. They are only for show. */
  private readonly fallen: { u: UnitView; since: number }[] = [];
  /** Whether something this far across can lie there without going into a wall, a crate, a barrel or somebody else. */
  roomFor(x: number, z: number, far: number, but: UnitView): boolean {
    if (Math.min(x, z, this.w - x, this.h - z) < far) return false;
    if ([...this.crateList, ...this.barrelList].some((c) => Math.hypot(c.x + 0.5 - x, c.y + 0.5 - z) < far + 0.4)) return false;
    return [...this.units.values()].every((u) => u === but || Math.hypot(u.body.position.x - x, u.body.position.z - z) > far + 0.2);
  }
  /** From now on it is a body. */
  bury(id: string): void {
    const u = this.units.get(id);
    if (!u) return;
    this.scene.remove(u.shadow);
    u.label.remove();
    u.material.emissive.setScalar(0);
    this.units.delete(id);
    this.known.delete(id);
    this.dying.delete(id);
    this.resume.delete(id);
    this.fallen.push({ u, since: this.effects.now - 1.2 });
    this.singe();
    this.steep();
    this.goesOut(u);
    this.spots.clear();
    this.setMedCells(this.cellList);
    this.renderer.shadowMap.needsUpdate = true;
    this.invalidate();
  }
  /** The colour and the light go out of it, and what was in it runs out. */
  private goesOut(u: UnitView): void {
    // Under the middle of it, which may be well away from where it stood.
    u.body.updateMatrixWorld(true);
    const points = this.outlineOf(u);
    const [x, z] = [0, 1].map((i) => points.reduce((sum, p) => sum + p[i]!, 0) / points.length) as [number, number];
    const color = runsOut(u.kind);
    const spreads = color && !this.spills.has(Math.floor(z) * GRID_W + Math.floor(x)) ? this.effects.stain(x, z, u.kind !== 'player' && isBoss(u.kind as EnemyKind) ? 2.2 : 1.5, color) : null;
    const { rig } = u.pose;
    void this.tween(1600, (t) => {
      // The room may be another one by now, and its joints somebody else's.
      if (!this.fallen.some((f) => f.u === u)) return;
      if (rig) rig.dead.value = Math.min(1, t * 2);
      spreads?.(1 - (1 - t) ** 3);
    });
  }
  /** A spitter settles into what ran out of it. */
  private steep(): void {
    for (const { u } of this.fallen) {
      const { x, y, z } = u.body.position;
      if (u.kind !== 'spitter' || y < 0 || this.spills.get(Math.floor(z) * GRID_W + Math.floor(x)) !== 'acid') continue;
      u.body.position.y = -0.001;
      void this.tween(1100, (t) => {
        u.body.position.y = -0.001 - 0.07 * t;
        this.renderer.shadowMap.needsUpdate = true;
      });
    }
  }
  /** Fire and explosions leave their mark on the dead as well. */
  private singe(): void {
    for (const { u, since } of this.fallen) {
      const { x, z } = u.body.position;
      if (u.pose.rig && this.effects.hot(x - 0.5, z - 0.5, since)) u.pose.rig.singed.value = 1;
    }
  }
  clearFallen(): void {
    this.effects.clearStains();
    this.dying.clear();
    this.spots.clear();
    this.hops.clear();
    this.airborne.clear();
    for (const { u } of this.fallen.splice(0)) {
      this.scene.remove(u.body);
      u.pose.reset();
      this.spare.push(u.pose);
    }
  }
  /** Those who are stunned or ready to fire, and how they go back to that after something else. */
  readonly resume = new Map<string, () => void>();

  place(u: UnitView, x: number, y: number): void {
    u.body.position.set(x + 0.5, 0, y + 0.5);
    u.shadow.position.set(x + 0.5, 0.012, y + 0.5);
    u.model.position.y = -this.sunk(u);
    this.invalidate();
  }
  /** Quicksand comes up over the feet of everyone it takes hold of. */
  private sunk(u: UnitView): number {
    return DRY_FEET.has(u.kind) ? 0 : this.effects.sunk(u.body.position.x, u.body.position.z);
  }

  private get puzzleMeshes() {
    return [this.loose, this.mirrors, this.plates, this.beam, this.lamps];
  }

  /** Shows where the parts of the puzzle are, and what the beam and plates make of it. */
  setPieces(crates: Crate[], lit = this.lit): void {
    this.crateList = crates;
    this.lit = lit;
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
      for (const c of crates) if (c.lamp !== undefined) {
        put((matrix.makeScale(1.35, 1.35, 1.35).setPosition(c.x + 0.5, 0, c.y + 0.5), this.lamps));
        tint(this.lamps, this.lamps.count - 1, c.lamp ? DONE : OFF);
      }
      if ('plates' in puzzle) {
        puzzle.plates.forEach((p, i) => {
          put((matrix.makeTranslation(p.x + 0.5, 0.01, p.y + 0.5), this.plates));
          // The end of a line stands out, as that is where it goes on.
          tint(this.plates, i, i === lit.at(-1) && puzzle.kind === 'circuit' && lit.length < puzzle.plates.length ? LAST : lit.includes(i) || crates.some((c) => c.loose && c.x === p.x && c.y === p.y) ? DONE : WAITING);
        });
      }
      for (const [nth, { from, dir, to }] of puzzle.kind === 'mirrors' ? puzzle.beams.entries() : []) {
        const path = trace(crates, this.w, this.h, from, dir);
        // Points outside the room move to the wall.
        const spots = path.map((t) => ({ x: Math.max(0.08, Math.min(this.w - 0.06, t.x + 0.5)), y: Math.max(0.06, Math.min(this.h + 0.1, t.y + 0.5)) }));
        for (let i = 1; i < spots.length; i++) {
          const [a, b] = [spots[i - 1]!, spots[i]!];
          const thick = 0.09;
          put((matrix.makeScale(Math.abs(b.x - a.x) + thick, thick, Math.abs(b.y - a.y) + thick).setPosition((a.x + b.x) / 2, 0.45, (a.y + b.y) / 2), this.beam));
          tint(this.beam, this.beam.count - 1, BEAMS[nth]!);
        }
        const end = path.at(-1)!;
        [from, to].forEach((t, i) => {
          const across = t.x < 0 || t.x >= this.w;
          matrix.makeRotationY(across ? Math.PI / 2 : 0).setPosition(Math.max(0.08, Math.min(this.w - 0.06, t.x + 0.5)), 0, Math.max(0.06, Math.min(this.h + 0.1, t.y + 0.5)));
          put(this.lamps);
          tint(this.lamps, this.lamps.count - 1, i === 0 ? BEAMS[nth]! : end.x === t.x && end.y === t.y ? DONE : FAINT[nth]!);
        });
      }
    }
    for (const m of this.puzzleMeshes) m.visible = m.count > 0;
    if (puzzle) this.set.run(complete(puzzle, crates, lit, this.w, this.h), puzzle.solved ? -1 : performance.now());
    this.invalidate();
  }

  /** Lights plates. */
  setLit(lit: number[]): void {
    this.setPieces(this.crateList, lit);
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

  /** Swings a mirror round, and then shows where the beam goes. Lamps just change. */
  async swing(index: number, after: Crate[]): Promise<void> {
    const crate = this.crateList[index]!;
    if (!crate.mirror) return this.setPieces(after);
    const nth = this.crateList.slice(0, index).filter((c) => c.mirror).length;
    const from = crate.mirror === '/' ? Math.PI / 4 : -Math.PI / 4;
    await this.tween(180, (t) => {
      this.mirrors.setMatrixAt(nth, matrix.makeRotationY(from + (t * Math.PI) / 2).setPosition(crate.x + 0.5, 0, crate.y + 0.5));
      this.mirrors.instanceMatrix.needsUpdate = true;
    });
    this.setPieces(after);
  }

  /** Those who are on their way down. What they drop is not there before they lie still. */
  readonly dying = new Set<string>();
  /** Where on its tile each med cell lies, so that it stays there. */
  private readonly spots = new Map<string, [x: number, z: number]>();
  /** Those that have only just been dropped, and have not been seen yet. */
  private readonly hops = new Set<number>();
  /** How far those are that are still in the air, from 0 to 1. */
  private readonly airborne = new Map<string, number>();
  tossed(x: number, y: number): void {
    this.hops.add(y * GRID_W + x);
  }
  /** Points all over somebody who lies there, and over what they held, as places on the floor. `hides` adds the floor behind them. */
  private outlineOf(u: UnitView, hides = false): [number, number][] {
    const g = u.model.geometry;
    const [p, v, { rig }] = [g.getAttribute('position'), new Vector3(), u.pose];
    const out: [number, number][] = [];
    for (let i = 0; i < p.count; i += 11) {
      if (!rig?.at(g, i, v)) v.fromBufferAttribute(p, i);
      v.applyMatrix4(u.model.matrixWorld);
      out.push([v.x, v.z]);
      // What is behind something this high cannot be seen from in front.
      if (hides && v.y > 0.12) for (let up = 0.12; up < v.y; up += 0.18) out.push([v.x, v.z - up * 0.75]);
    }
    return out;
  }
  /** Beside whoever lies there, not on them, and in front of them if there is a choice. */
  private beside(x: number, y: number, taken: [number, number][]): [number, number] {
    const points: [number, number][] = [];
    for (const { u } of this.fallen) {
      if (Math.hypot(u.body.position.x - x - 0.5, u.body.position.z - y - 0.5) > 2.2) continue;
      u.body.updateMatrixWorld(true);
      for (const p of this.outlineOf(u, true)) if (Math.abs(p[0] - x - 0.5) < 1 && Math.abs(p[1] - y - 0.5) < 1) points.push(p);
    }
    if (!points.length && !taken.length) return [x + 0.5, y + 0.5];
    let [best, most]: [[number, number], number] = [[x + 0.5, y + 0.5], -Infinity];
    // A little over the edge as well, where nothing stands beside it.
    const full = (a: number, b: number) => a < 0 || b < 0 || a >= this.w || b >= this.h || [...this.crateList, ...this.barrelList].some((c) => c.x === a && c.y === b);
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
      const [over, past] = [Math.abs(i) > 3 ? Math.sign(i) : 0, Math.abs(j) > 3 ? Math.sign(j) : 0];
      if ((over && full(x + over, y)) || (past && full(x, y + past)) || (over && past && full(x + over, y + past))) continue;
      const at: [number, number] = [x + 0.5 + i * 0.085, y + 0.5 + j * 0.085];
      let free = 0.32;
      for (const [a, b] of points) free = Math.min(free, Math.hypot(a - at[0], b - at[1]));
      for (const [a, b] of taken) free = Math.min(free, Math.hypot(a - at[0], b - at[1]) - 0.16);
      const good = free + j * 0.004 - Math.max(0, Math.hypot(i, j) - 3) * 0.012;
      if (good > most) [best, most] = [at, good];
    }
    return best;
  }

  setMedCells(cells: Pickup[]): void {
    let n = 0;
    const falls = [...this.dying].flatMap((id) => this.units.get(id) ?? []);
    for (const { x, y, count = 1 } of cells) {
      const tile = y * GRID_W + x;
      const fresh = this.hops.has(tile);
      if (fresh && falls.some((u) => Math.hypot(u.body.position.x - x - 0.5, u.body.position.z - y - 0.5) < 0.9)) continue;
      this.hops.delete(tile);
      const taken: [number, number][] = [];
      for (let i = 0; i < count && n < TILES; i++) {
        const key = `${tile} ${i}`;
        const [a, b] = this.spots.get(key) ?? this.spots.set(key, this.beside(x, y, taken)).get(key)!;
        taken.push([a, b]);
        if (fresh && i === count - 1) {
          this.airborne.set(key, 0);
          void this.tween(460, (t) => {
            if (t < 1) this.airborne.set(key, t);
            else this.airborne.delete(key);
            this.setMedCells(this.cellList);
            this.renderer.shadowMap.needsUpdate = true;
          });
        }
        // Rolls out of whoever had it, and comes to rest.
        const t = this.airborne.get(key) ?? 1;
        const k = 1 - (1 - t) ** 2;
        const up = t < 1 ? 0.3 * (1 - t) + 0.45 * Math.sin(Math.min(1, t / 0.7) * Math.PI) + (t > 0.7 ? 0.07 * Math.sin(((t - 0.7) / 0.3) * Math.PI) : 0) : 0;
        const turn = ((tile * 1.7 + i * 2.1) % 0.9) - 0.45 + (1 - k) * 2.5;
        this.medCells.setMatrixAt(n++, matrix.makeRotationY(turn).setPosition(x + 0.5 + (a - x - 0.5) * k, up, y + 0.5 + (b - y - 0.5) * k));
      }
    }
    this.cellList = cells;
    this.medCells.count = n;
    this.medCells.instanceMatrix.needsUpdate = true;
    this.invalidate();
  }

  private setCrates(crates: Crate[], wrecks: FightState['wrecks']): void {
    const { cover } = this;
    /** Each kind gets a mesh of its own. Tells where each one went. */
    const stand = <T extends Vec>(meshes: InstancedMesh[], prop: Prop, list: T[], styleOf: (c: T) => Style, turned = false) => {
      const used: string[] = [];
      for (const m of meshes) m.count = 0;
      const at = list.map((c) => {
        const { world, style } = styleOf(c);
        const key = `${world} ${style}`;
        if (!used.includes(key)) used.push(key);
        const n = used.indexOf(key);
        const mesh = meshes[n]!;
        if (!mesh.count) mesh.geometry = propOf(world, prop, style);
        mesh.setMatrixAt(mesh.count, matrix.makeRotationY(turned ? ((c.x + c.y * 3) % 4) * (Math.PI / 2) : 0).setPosition(c.x + 0.5, 0, c.y + 0.5));
        return { x: c.x, y: c.y, n, i: mesh.count++ };
      });
      for (const m of meshes) {
        m.visible = m.count > 0;
        m.instanceMatrix.needsUpdate = true;
      }
      return at;
    };
    const low = crates.filter((c) => !c.tall && !c.loose && !c.mirror && c.lamp === undefined);
    stand(this.crates, 'crate', low.filter((c) => !c.broken), cover.low);
    // What is broken is turned a different way each time.
    stand(this.broken, 'broken', low.filter((c) => c.broken), cover.tall, true);
    stand(this.wrecks, 'wreck', wrecks, cover.low, true);
    // Furthest first, because they can be see-through.
    const tall = crates.filter((c) => c.tall).sort(this.turned ? (a, b) => b.x - a.x : (a, b) => a.y - b.y);
    this.tallList = stand(this.tall, 'tall', tall, cover.tall).map(({ x, y, n, i }) => ({ x, y, clear: this.clear[n]!, i }));
    this.tall.forEach((m, n) => m.count && m.geometry.setAttribute('clear', this.clear[n]!));
    // The see-through half keeps its edges, so those have to be where these have them.
    if (this.tall[0]!.count) this.set.frame.copy(sizeAbove(this.tall[0]!.geometry, 0.72));
    this.low = new Set(low.map((c) => c.y * GRID_W + c.x));
    this.crateList = crates;
  }

  setBarrels(barrels: Barrel[]): void {
    this.barrelList = barrels;
    this.effects.fuses = barrels.filter((b) => b.fuse);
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

  /** `from` is the barrel that it came out of, if it did. */
  setFloor(floor: FloorTile[], from?: Vec): void {
    this.spills.clear();
    for (const f of floor) this.spills.set(f.y * GRID_W + f.x, f.kind);
    this.floorList = floor;
    this.effects.setFloor(floor, from);
    this.singe();
    this.steep();
    this.repaint();
  }

  /** Whether there is ice on it. */
  icy(x: number, y: number): boolean {
    return this.spills.get(y * GRID_W + x) === 'ice';
  }

  setGrenades(grenades: Vec[]): void {
    this.grenadeList = grenades;
    grenades.forEach((g, i) => this.grenades.setMatrixAt(i, matrix.makeTranslation(g.x + 0.5, 0.12, g.y + 0.5)));
    this.grenades.count = grenades.length;
    this.grenades.instanceMatrix.needsUpdate = true;
    this.invalidate();
  }

  /** A grenade in flight, and then on the floor. */
  async toss(from: UnitView, to: Vec, at?: Vector3): Promise<void> {
    const landed = [...this.grenadeList];
    const { x, z } = at ?? from.body.position;
    const up = at?.y ?? 0.7;
    this.setGrenades([...landed, to]);
    await this.tween(420, (t) => {
      this.grenades.setMatrixAt(landed.length, matrix.makeRotationZ(-t * 14).setPosition(x + (to.x + 0.5 - x) * t, up + Math.sin(t * Math.PI) * 1.3 + (0.12 - up) * t, z + (to.y + 0.5 - z) * t));
      this.grenades.instanceMatrix.needsUpdate = true;
    });
    this.setGrenades([...landed, to]);
    this.noise?.('grenade');
  }

  /** Labels fixed to places in the room. */
  pin(pins: { text: string; x: number; y: number; up: number }[]): void {
    for (const p of this.pins) p.el.remove();
    this.pins = pins.map(({ text, ...where }) => {
      const el = document.createElement('div');
      el.className = 'pin';
      el.textContent = text;
      this.labels.append(el);
      return { el, ...where, size: null };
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
    this.hiddenEyes.instanceColor = this.eyes.instanceColor;
    this.eyes.count = this.hiddenEyes.count = n;
    this.eyes.visible = this.hiddenEyes.visible = n > 0;
    this.eyes.instanceMatrix.needsUpdate = true;
    if (this.eyes.instanceColor) this.eyes.instanceColor.needsUpdate = true;
    this.invalidate();
  }

  /** Where crates are about to break. */
  changed(crates: Crate[]): Vec[] {
    return this.crateList.filter((c) => crates.find((b) => b.x === c.x && b.y === c.y)?.tall !== c.tall || !crates.some((b) => b.x === c.x && b.y === c.y));
  }

  /** Everything that something held could go into: its middle, half as wide as it is, and how high. */
  solids(): { x: number; z: number; half: number; top: number }[] {
    return [
      ...this.crateList.filter((c) => !c.loose).map((c) => ({ x: c.x + 0.5, z: c.y + 0.5, half: 0.42, top: c.tall ? 1.32 : 0.62 })),
      ...this.barrelList.map((b) => ({ x: b.x + 0.5, z: b.y + 0.5, half: 0.3, top: 0.8 })),
    ];
  }
  /** How wide and deep the room is. */
  get size(): [number, number] {
    return [this.w, this.h];
  }

  /** Shows the crates as they are now. Whatever is not as it was flies apart. */
  breakCrates({ crates, wrecks }: { crates: Crate[]; wrecks: Vec[] }): void {
    let broke = false;
    for (const c of this.crateList) {
      const now = crates.find((b) => b.x === c.x && b.y === c.y);
      if (now && now.tall === c.tall) continue;
      this.effects.splinter(c.x, c.y, now ? 0.7 : 0);
      broke = true;
    }
    if (broke) this.noise?.('crate');
    this.setCrates(crates, wrecks);
    this.renderer.shadowMap.needsUpdate = true;
  }

  /** The bang, then what it leaves behind. */
  async blast(x: number, y: number, floor: FloorTile[], broken?: { crates: Crate[]; wrecks: Vec[] }): Promise<void> {
    const leaves = this.barrelList.find((b) => b.x === x && b.y === y)?.leaves ?? 'fire';
    this.setBarrels(this.barrelList.filter((b) => b.x !== x || b.y !== y));
    this.effects.unblock({ x, y });
    if (broken) this.breakCrates(broken);
    // It pours out as the barrel bursts. Only fire comes after the bang.
    if (leaves !== 'fire') this.setFloor(floor, { x, y });
    await this.bang(x, y, leaves);
    if (leaves === 'fire') this.setFloor(floor);
  }

  async bang(x: number, y: number, leaves: FloorKind | null = null, tiles?: Vec[]): Promise<void> {
    this.setGrenades(this.grenadeList.filter((g) => g.x !== x || g.y !== y));
    this.effects.bang(x, y, leaves, tiles);
    this.singe();
    this.boom.position.set(x + 0.5, 0.35, y + 0.5);
    // Without moving smoke there has to be something else to see.
    this.boom.visible = this.reducedMotion;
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
    const u = this.units.get(id);
    // A swarm is as large as it has health left, but never quite nobody until it is over.
    if (u?.pose.build === 'swarm') u.pose.left.value = Math.max(0.1, fraction);
    if (u) fillBars(u.label, fraction);
    this.over?.health(id, fraction);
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

  /** Changes only which tiles are about to be hit. */
  mark(danger: Vec[]): void {
    if (!this.painted) return;
    this.painted[2] = danger;
    this.repaint();
  }

  /** The long ones turn on the spot until neither end is inside somebody, a crate or a wall. Only for show. */
  settle(): void {
    for (const u of this.units.values()) {
      const long = LONG[u.kind as EnemyKind];
      if (!long || u.shape === 'mound') continue;
      const { x, z } = u.body.position;
      const near: Vec[] = [...this.crateList, ...this.barrelList].map((c) => ({ x: c.x + 0.5, y: c.y + 0.5 }));
      for (const o of this.units.values()) if (o !== u) near.push({ x: o.body.position.x, y: o.body.position.z });
      const inside = (yaw: number) => {
        let deep = 0;
        for (const end of long) for (const far of [end * 0.7, end]) {
          const [px, pz] = [x + Math.cos(yaw) * far, z - Math.sin(yaw) * far];
          deep += Math.max(0, 0.15 - px, 0.15 - pz, px - this.w + 0.15, pz - this.h + 0.15);
          for (const n of near) deep += Math.max(0, 0.62 - Math.hypot(n.x - px, n.y - pz));
        }
        return deep;
      };
      const was = u.body.rotation.y;
      let [turn, least] = [0, inside(was)];
      if (least < 0.05) continue;
      for (let i = 1; i <= 16; i++) {
        const by = Math.ceil(i / 2) * (i % 2 ? 1 : -1) * (Math.PI / 8);
        const cost = inside(was + by) + Math.abs(by) * 0.04;
        if (cost < least - 0.05) [turn, least] = [by, cost];
      }
      if (turn) void this.tween(260, (t) => (u.body.rotation.y = was + turn * t * (2 - t)));
    }
  }

  private painted: Parameters<View['paint']> | null = null;
  /** How many tiles of each row of each passage can be walked to. */
  private intoPassage: number[][] = [];

  private repaint(): void {
    if (!this.painted) return;
    const [reachable, inRange, danger, hover] = this.painted;
    // Where someone who can move stands is not a hole in the outline.
    const own = new Set([...this.units.values()].filter((u) => u.kind === 'player').map((u) => Math.floor(u.body.position.z) * GRID_W + Math.floor(u.body.position.x)));
    let any = false;
    for (let i = 0; i < TILES && !any; i++) any = reachable(i);
    // It carries on into the passages, as if those were more of the same floor.
    const inPassage = (x: number, y: number) => this.doorAt.some((at, i) => y >= at - 1 && y <= at && x - this.w < (this.intoPassage[i]?.[y - at + 1] ?? 0));
    this.outlined.draw(this.w + PASSAGE, this.h, (x, y) => any && (x >= this.w ? inPassage(x, y) : reachable(y * GRID_W + x) || own.has(y * GRID_W + x)));
    this.pointer.draw(this.w, this.h, (x, y) => y * GRID_W + x === hover);
    this.set.light(
      Array.from({ length: TILES }, (_, i) => {
        const color = new Color(0);
        if (i % GRID_W >= this.w || i >= this.h * GRID_W) return color;
        const range = inRange(i);
        const tint = range === 'threat' ? THREAT : range === 'blast' ? DANGER : range === 'aim' ? RANGE.gun : range ? RANGE[range] : null;
        if (tint) add(color, tint, range === 'gun' ? 0.32 : 0.6);
        if (danger.some((d) => d.y * GRID_W + d.x === i)) add(color, DANGER, 0.9);
        return color;
      }),
    );
    this.invalidate();
  }

  /** The doors sink into their slots, and light comes up out of them. */
  async openDoors(): Promise<void> {
    const open = this.doors.filter((_, i) => this.doorAt[i] !== undefined);
    const dust = (much: number) => open.forEach(({ slab: { position: p } }) => [-0.7, 0, 0.7].forEach((z) => this.effects.dust(p.x - 0.5, p.z - 0.5 + z, much)));
    dust(0.3);
    void this.shake(0.25);
    for (const { strip } of open) strip.visible = true;
    await this.tween(850, (t) => {
      // A jolt as the locks let go, then steadily down.
      const down = t < 0.18 ? 0.05 * Math.sin((t / 0.18) * Math.PI * 0.5) : 0.05 + 0.95 * ((t - 0.18) / 0.82) ** 1.6;
      const lit = Math.max(0, (t - 0.45) / 0.55);
      for (const d of open) this.sink(d, down, lit);
    });
    dust(0.2);
  }

  /** They slam shut when somebody notices the player. */
  async shutDoors(): Promise<void> {
    if (!this.doorsUp) return;
    const shut = this.doors.filter((_, i) => this.doorAt[i] !== undefined);
    await this.tween(240, (t) => shut.forEach((d) => this.sink(d, 1 - t * t, 1 - t)));
    for (const { strip } of shut) strip.visible = false;
    void this.shake(0.2);
  }

  /** Whether the way out is open. */
  get doorsUp(): boolean {
    return this.doors.some((d, i) => this.doorAt[i] !== undefined && d.slab.position.y < -1);
  }

  private sink(d: DoorView, down: number, lit: number): void {
    d.slab.position.y = -1.2 * down;
    d.light.copy(d.strip.material.color.copy(DOORWAY.far).multiplyScalar(lit));
    // Seen from the front the door was hiding the symbol on the floor, so that comes up with the light.
    this.placeSign(d);
    d.onFloor.material.opacity = this.turned ? lit : 1;
  }

  /** Called whenever a gun goes off. */
  fired: (() => void) | null = null;
  /** Called whenever something else is heard at a moment only the animation knows. */
  noise: ((what: Noise) => void) | null = null;
  /** A glowing bolt that flies between two units. One mesh is reused for every shot. */
  async shot(from: UnitView, to: Vec): Promise<void> {
    const a = from.body.position.clone().setY(0.6);
    const b = new Vector3(to.x + 0.5, 0.55, to.y + 0.5);
    this.bolt.visible = true;
    this.bolt.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const [dx, dz] = [(b.x - a.x) / length, (b.z - a.z) / length];
    this.fired?.();
    this.effects.muzzle(a.x, a.y, a.z, dx, dz);
    await this.tween(60 + a.distanceTo(b) * 28, (t) => {
      const { x, y, z } = this.bolt.position.lerpVectors(a, b, t);
      this.effects.whoosh(x, y, z, dx, dz);
    });
    this.bolt.visible = false;
  }

  /** A bullet: a short streak of light from the end of the gun. */
  async bullet(a: Vector3, b: Vector3, { long = 1, thick = 0.5, ms = 40 + a.distanceTo(b) * 11 } = {}): Promise<void> {
    const { bolt } = this;
    bolt.lookAt(b.x - a.x + bolt.position.x, b.y - a.y + bolt.position.y, b.z - a.z + bolt.position.z);
    bolt.rotateY(-Math.PI / 2);
    const [dx, dz] = [(b.x - a.x) / (a.distanceTo(b) || 1), (b.z - a.z) / (a.distanceTo(b) || 1)];
    bolt.visible = true;
    bolt.scale.set(long * 2.5, thick, thick);
    const from = a.clone().lerp(b, Math.min(0.4, (long * 0.5) / (a.distanceTo(b) || 1)));
    await this.tween(ms, (t) => {
      const { x, y, z } = bolt.position.lerpVectors(from, b, t);
      this.effects.whoosh(x, y, z, dx, dz);
    });
    bolt.visible = false;
    bolt.scale.setScalar(1);
    bolt.rotation.set(0, 0, 0);
  }

  /** Something thrown in an arc, spinning on its way. */
  get grenadeShape(): BufferGeometry {
    return this.grenades.geometry;
  }
  /** The material of everything that is made of parts. */
  get solid(): MeshStandardMaterial {
    return this.set.solid;
  }
  /** `own` is what was in the hand, how it was turned when it left, and how high it ends. */
  async lob(from: UnitView, to: Vec, what: Missile, high = 1.2, at?: Vector3, own?: { shape: BufferGeometry; tilt: number; down?: number }): Promise<void> {
    const { x, z } = at ?? from.body.position;
    const { missile } = this;
    missile.geometry = own?.shape ?? missileShape(what);
    missile.material = own ? this.set.solid : this.plainMissile;
    this.plainMissile.color.set(MISSILES[what]);
    missile.visible = true;
    const far = Math.hypot(to.x + 0.5 - x, to.y + 0.5 - z);
    const up = at?.y ?? from.height * 0.7;
    await this.tween(220 + far * 45, (t) => {
      missile.position.set(x + (to.x + 0.5 - x) * t, up + Math.sin(t * Math.PI) * high + ((own?.down ?? 0.2) - up) * t, z + (to.y + 0.5 - z) * t);
      missile.rotation.set(0, -Math.atan2(to.y + 0.5 - z, to.x + 0.5 - x), (own?.tilt ?? 0) - t * far * 2.2);
    });
    missile.visible = false;
  }

  /** A shell drops out of nowhere onto a tile. */
  async fall(to: Vec): Promise<void> {
    const { missile } = this;
    missile.geometry = missileShape('cannonball');
    missile.material = this.plainMissile;
    this.plainMissile.color.set(MISSILES.cannonball);
    missile.visible = true;
    await this.tween(130, (t) => {
      missile.position.set(to.x + 0.5 - (1 - t) * 1.6, 0.2 + (1 - t) * 7, to.y + 0.5 - (1 - t) * 0.8);
      this.effects.whoosh(missile.position.x, Math.min(1.8, missile.position.y), missile.position.z, 0, 0);
    });
    missile.visible = false;
  }

  /** The shield spins flat through the room, off everything in `bounces`, and curves home. `pass` hears where it is all the way. */
  async ricochet(from: Vec, bounces: Vec[], pass: (at: Vector3) => void, hands?: { out: Vector3; back: () => Vector3; size: number }): Promise<void> {
    const { missile } = this;
    missile.geometry = missileShape('shield');
    missile.material = this.set.solid;
    missile.visible = true;
    // As large as it was in his hand.
    missile.scale.setScalar(hands?.size ?? 1);
    const stops = [from, ...bounces, from].map((t) => new Vector3(t.x + 0.5, 0.75, t.y + 0.5));
    // Its rim touches the wall, not its middle.
    for (let i = 1; i < stops.length - 1; i++) {
      const way = stops[i]!.clone().sub(stops[i - 1]!);
      stops[i]!.addScaledVector(way.normalize(), -Math.min(0.4, way.length() / 2));
    }
    // From one hand, and into the other.
    if (hands) stops[0]!.copy(hands.out);
    let spin = 0;
    // It cuts past those in its way, along their side, not through the middle of them.
    const others = [...this.units.values()].filter((u) => Math.hypot(u.body.position.x - from.x - 0.5, u.body.position.z - from.y - 0.5) > 0.6);
    const sides = new Map<string, number>();
    const past = (dx: number, dz: number) => {
      for (const u of others) {
        const [vx, vz] = [missile.position.x - u.body.position.x, missile.position.z - u.body.position.z];
        const along = Math.abs(vx * dx + vz * dz);
        if (along > 1.1) { if (along > 1.4) sides.delete(u.id); continue; }
        const beside = vz * dx - vx * dz;
        if (Math.abs(beside) > 0.55) continue;
        if (!sides.has(u.id)) sides.set(u.id, beside < -0.02 ? -1 : 1);
        const side = sides.get(u.id)!;
        const more = Math.max(0, 0.55 * (0.5 + 0.5 * Math.cos((along / 1.1) * Math.PI)) - beside * side) * side;
        missile.position.x -= dz * more;
        missile.position.z += dx * more;
      }
    };
    for (let i = 1; i < stops.length; i++) {
      if (hands && i === stops.length - 1) stops[i]!.copy(hands.back());
      const [a, b] = [stops[i - 1]!, stops[i]!];
      const long = a.distanceTo(b);
      const back = i === stops.length - 1;
      // Sideways, for the curve on the way home.
      const [sx, sz] = [-(b.z - a.z) / (long || 1), (b.x - a.x) / (long || 1)];
      const before = spin;
      await this.tween(60 + long * 52, (t) => {
        const bend = back ? Math.sin(t * Math.PI) * Math.min(0.7, long * 0.12) : 0;
        missile.position.lerpVectors(a, b, t).add({ x: sx * bend, y: back ? Math.sin(t * Math.PI) * 0.35 : 0, z: sz * bend });
        past((b.x - a.x) / (long || 1), (b.z - a.z) / (long || 1));
        spin = before + t * long * 3.2;
        // Tilts into the curve.
        missile.rotation.set(back ? Math.sin(t * Math.PI) * 0.4 : 0, spin, 0);
        this.effects.whoosh(missile.position.x, missile.position.y, missile.position.z, (b.x - a.x) / (long || 1), (b.z - a.z) / (long || 1));
        pass(missile.position);
      });
      if (back) break;
      this.effects.clang(b.x, b.y, b.z);
      this.noise?.('ricochet');
      void this.shake(0.5);
    }
    missile.visible = false;
    missile.scale.setScalar(1);
  }

  /** Jumps from where it stands to a tile. */
  async hop(u: UnitView, to: Vec, high: number, ms: number): Promise<void> {
    const from = { x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 };
    const wide = u.shadow.scale.x;
    await this.tween(ms, (t) => {
      this.place(u, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
      u.body.position.y = Math.sin(t * Math.PI) * high;
      u.shadow.scale.setScalar(wide * (1 - Math.sin(t * Math.PI) * Math.min(0.5, high * 0.3)));
    });
    this.place(u, to.x, to.y);
    u.shadow.scale.setScalar(wide);
  }

  /** The whole picture shakes for a moment. */
  async shake(much = 1): Promise<void> {
    if (this.reducedMotion) return;
    const { style } = this.canvas;
    await this.tween(260, (t) => (style.translate = t < 1 ? `${Math.sin(t * 40) * 5 * much * (1 - t)}px ${Math.cos(t * 33) * 4 * much * (1 - t)}px` : ''));
    style.translate = '';
  }

  /** Pixel position in the stage of a point above a tile. */
  toScreen(x: number, y: number, up: number): { x: number; y: number; behind: boolean } {
    v3.set(x + 0.5, up, y + 0.5).project(this.camera);
    return { x: ((v3.x + 1) / 2) * this.width, y: ((1 - v3.y) / 2) * this.height, behind: v3.z > 1 };
  }

  /** A mound sinks under whoever walks over it, so that their feet stay on top. */
  private tread(u: UnitView): void {
    let high = 1;
    if (u.shape === 'mound') for (const o of this.units.values()) {
      if (o.kind === 'player') high = Math.min(high, Math.max(0.12, Math.hypot(o.body.position.x - u.body.position.x, o.body.position.z - u.body.position.z) * 1.6 - 0.5));
    }
    if (Math.abs(u.model.scale.y - high) < 0.001) return;
    u.model.scale.y = high;
    this.renderer.shadowMap.needsUpdate = true;
  }

  private placeLabels(): void {
    // On small screens they would cover each other, so those with no room wait until the camera is closer.
    const shown: { x: number; y: number; w: number; h: number }[] = [];
    for (const pin of this.pins) if (!pin.size) pin.el.hidden = false;
    for (const pin of this.pins) pin.size ??= { w: pin.el.offsetWidth, h: pin.el.offsetHeight };
    for (const { el, x, y, up, size } of this.pins) {
      const p = this.toScreen(x, y, up);
      const { w, h } = size!;
      el.hidden = p.behind || shown.some((s) => Math.abs(s.x - p.x) < (s.w + w) / 2 && Math.abs(s.y - p.y) < (s.h + h) / 2);
      if (!el.hidden) shown.push({ x: p.x, y: p.y, w, h });
      el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`;
    }
    // Health bars stand on whole pixels of the screen, so that the lines between segments all show.
    const dots = window.devicePixelRatio || 1;
    for (const u of this.units.values()) {
      this.tread(u);
      // Whoever is under a player's feet has its health shown above theirs.
      const rider = u.shape === 'mound' ? [...this.units.values()].find((o) => o.kind === 'player' && Math.hypot(o.body.position.x - u.body.position.x, o.body.position.z - u.body.position.z) < 0.4) : undefined;
      const p = this.toScreen(u.body.position.x - 0.5, u.body.position.z - 0.5, (rider ?? u).height + 0.1);
      u.label.style.transform = `translate(${Math.round(p.x * dots) / dots}px, ${Math.round((p.y - (rider?.label.offsetHeight ?? 0)) * dots) / dots}px) translateY(-100%)`;
    }
    this.over?.placed();
  }

  /** A small picture of someone in the room. Empty while there is nothing to see of them. */
  face(id: string): string {
    const u = this.units.get(id);
    return u && u.shape !== 'mound' ? faceOf(this.renderer, u.shape || `player ${u.kit?.melee} ${u.kit?.gun}`, u.kind, u.model.geometry, this.scene.environment) : '';
  }

  floatText(id: string, text: string, color: string): void {
    const u = this.units.get(id);
    if (!u) return;
    const p = this.toScreen(u.body.position.x - 0.5, u.body.position.z - 0.5, u.height * 0.8);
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

  /** Called with what is said, or with what else somebody who talks is up to. */
  voice: (what: string) => void = () => {};
  /** A line of speech over someone's head. It stays long enough to read. */
  async say(id: string, text: string): Promise<void> {
    const u = this.units.get(id);
    if (!u) return;
    this.voice(text);
    const p = this.toScreen(u.body.position.x - 0.5, u.body.position.z - 0.5, u.height + 0.25);
    const el = document.createElement('div');
    el.className = 'said';
    el.textContent = text;
    this.labels.append(el);
    const half = el.offsetWidth / 2 + 8;
    el.style.left = `${Math.max(half, Math.min(this.labels.clientWidth - half, p.x))}px`;
    el.style.top = `${Math.max(el.offsetHeight + 60, p.y)}px`;
    await this.wait(2300);
    el.remove();
  }

  /** How many doors show a symbol. */
  get signs(): number {
    return this.doors.filter((d) => d.onDoor.visible).length;
  }

  /** Puts a symbol on a door, or takes it away. */
  setSign(i: number, symbol: Symbol | null): void {
    const path = symbol?.path ?? null;
    const door = this.doors[i]!;
    const { onDoor, onFloor } = door;
    if (door.sign !== path) {
      door.sign = path;
      onDoor.visible = path !== null;
      if (symbol) {
        const { map, metalness, roughness, glow } = markOf(this.world, symbol);
        for (const { material } of [onDoor, onFloor]) Object.assign(material, { map, emissiveMap: map, metalness, roughness });
        door.glow = glow;
      }
      onDoor.material.needsUpdate = onFloor.material.needsUpdate = true;
    }
    this.placeSign(door);
    this.invalidate();
  }

  private placeSign({ sign, slab, onDoor, onFloor }: DoorView): void {
    // Every door has a bar of light across it below the middle, so the symbol goes above that.
    // From the side the door is seen at a slant, so there its plate is wider. From the front the door hides the floor behind it.
    onFloor.visible = sign !== null && (!this.turned || slab.position.y < -0.25);
    onFloor.rotation.y = this.turned ? -Math.PI / 2 : 0;
    onFloor.position.x = this.w + (this.turned ? 1 : 2.62);
    onFloor.scale.setScalar(this.turned ? 1.2 : 1.4);
    onDoor.scale.set(1, 0.56, this.turned ? 0.8 : 1.2);
  }

  /** Lights up the ways out, brighter when close enough to use. Call it before `paint`, which draws the outline of the tiles `into` them that can be walked to. */
  paintDoors(shown: boolean, usable: boolean[], into: number[][], spot: Spot | null): void {
    this.intoPassage = into.map((rows, i) => (shown && this.doors[i]!.slab.position.y < -1 ? rows : []));
    this.doorAt.forEach((_, i) => {
      const door = this.doors[i]!;
      const { slab, strip, light, onDoor, onFloor } = door;
      // Only once the door is out of the way.
      strip.visible = shown && slab.position.y < -1;
      door.usable = usable[i] ?? false;
      light.copy(usable[i] ? DOORWAY.near : DOORWAY.far);
      const hovered = spot?.door === i;
      (door.way.material.uniforms.spot!.value as Vector2).set(hovered ? spot.deep : -9, hovered ? spot.row : 0);
      // Even paint catches some of the light of an open door.
      for (const { material } of [onDoor, onFloor]) material.emissive.setScalar(door.glow + (!shown ? 0.05 : hovered ? 0.4 : 0.16));
    });
    this.invalidate();
  }

  /** Which tile of which passage the pointer is on, with some slack for fingers. */
  onDoor(clientX: number, clientY: number): Spot | null {
    const r = this.canvas.getBoundingClientRect();
    const px = clientX - r.left;
    const py = clientY - r.top;
    const slack = 10;
    const door = this.doorAt.findIndex((at) => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const x of [this.w, this.w + PASSAGE + 0.4]) {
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
    if (door < 0) return null;
    // On the wall or the frame, the nearest tile counts.
    const at = this.onGround(px / r.width, py / r.height);
    const within = (n: number, count: number) => Math.max(0, Math.min(count - 1, Math.floor(n)));
    return { door, deep: at ? within(at.x - this.w, PASSAGE) : 0, row: at ? within(at.z - this.doorAt[door]! + 1, 2) : 0 };
  }

  /** Where on the floor something on the screen is, given from 0 to 1 both ways. */
  private onGround(x: number, y: number): Vector3 | null {
    this.ray.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), this.camera);
    return this.ray.ray.intersectPlane(this.ground, v3);
  }

  /** Works out what is under the pointer: something that can be attacked first, otherwise the tile. */
  pick<T extends Enemy | Barrel | Crate>(clientX: number, clientY: number, enemies: T[]): { tile: Vec | null; enemy: T | null } {
    const r = this.canvas.getBoundingClientRect();
    const px = clientX - r.left;
    const py = clientY - r.top;
    const at = this.onGround(px / r.width, py / r.height);
    let tile: Vec | null = null;
    if (at && at.x >= 0 && at.z >= 0 && at.x < this.w && at.z < this.h) tile = { x: Math.floor(at.x), y: Math.floor(at.z) };

    // Bodies overlap on screen, so the one whose middle is nearest wins, wherever it stands.
    let enemy: T | null = null;
    let nearest = Infinity;
    for (const e of enemies) {
      const foot = this.toScreen(e.x, e.y, 0);
      const head = this.toScreen(e.x, e.y, ('kind' in e ? (this.units.get(e.id)?.height ?? 1) : BARREL_HEIGHT) * 0.75);
      // A boss would hide most of the tile behind it, which is often the best place to go.
      const wide = 'kind' in e && isBoss(e.kind) ? 0.17 : 0.3;
      const half = Math.max(...[[wide, 0], [0, wide]].map(([dx, dy]) => Math.abs(this.toScreen(e.x + dx!, e.y + dy!, 0).x - foot.x)));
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
