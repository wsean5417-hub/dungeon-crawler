/** The gritty look's stage: floor, walls, lamps, and everything lying on the ground. Built the first time it is used. */
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  type Object3D,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Quaternion,
  type Scene,
  Sprite,
  SpriteMaterial,
  Vector3,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GRID_H, GRID_W } from '../engine/balance';
import type { GunKind, MeleeKind, Vec } from '../engine/types';
import type { WorldId } from '../engine/worlds';
import { Effects } from './effects';
import { Backdrop } from './outside';
import { clearTop, haloMaterial, type Prop, realMaterial, realWeapon, shaftGeometry, spot } from './real';
import { type Floor, floorGeometry, floorMaterial, HALL, lampsOf, LEFT, type Look, moodOf, pick, propOf, realHall, realRoom, RIGHT, SECTION, sectionsOf, THEMES } from './theme';

const TILES = GRID_W * GRID_H;
const LAMPS = Math.ceil(GRID_W / SECTION);
const matrix = new Matrix4();
const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

/** Something to look at in the showroom. */
export interface Exhibit extends Vec {
  what: Prop | MeleeKind | GunKind | 'grenade';
}
const isWeapon = (what: Exhibit['what']): what is MeleeKind | GunKind | 'grenade' => ['sword', 'dagger', 'axe', 'handgun', 'shotgun', 'grenade'].includes(what);

const WHITE = new Color(1, 1, 1);
interface Bearing {
  o: Object3D | PointLight | DirectionalLight;
  at: Vector3;
  power?: number;
  color?: Color;
}

export class StageSet {
  readonly solid = realMaterial();
  /** The top half of a tall crate hides the tile behind it, so it turns clear, but for its frame, while something is there. */
  readonly frame = new Vector3(0.44, 1.34, 0.44);
  readonly glassy = clearTop(realMaterial({ transparent: true }), this.frame);
  readonly shade = new MeshBasicMaterial({ map: spot('rgba(0,0,0,.85)'), transparent: true, depthWrite: false });
  readonly shadeGeometry = new PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2);
  /** Fire, smoke, water and ice. */
  readonly effects: Effects;
  private readonly group = new Group();
  /** One for each kind of floor in this world, made when it is first walked on. */
  private readonly floors = new Map<Floor, InstancedMesh<BufferGeometry, MeshStandardMaterial>>();
  private readonly backdrop: Backdrop;
  private readonly halo = this.many(new PlaneGeometry(0.96, 0.96).rotateX(-Math.PI / 2), haloMaterial(), TILES);
  private readonly contacts = this.many(flat, this.shade, 2 * TILES);
  private readonly shafts = this.many(shaftGeometry(), new MeshBasicMaterial({ vertexColors: true, blending: AdditiveBlending, transparent: true, opacity: 0.07, depthWrite: false, side: DoubleSide }), LAMPS);
  private readonly lamps = Array.from({ length: LAMPS }, () => new PointLight(0xffffff, 0, 6.5, 1.7));
  private readonly flares: Sprite[] = [];
  private readonly sun = new DirectionalLight();
  private readonly rim = new DirectionalLight(0xa9d4ff, 2.6);
  private environment!: WebGLRenderTarget;
  private readonly exhibits = new Group();
  /** The ways in and out, what closes them at the far end, and the door that shut behind the players. */
  private readonly halls = this.many(new BufferGeometry(), this.solid, 3);
  private readonly ends = this.many(new BufferGeometry(), this.solid, 3);
  readonly gate = new Mesh(new BufferGeometry(), this.solid);
  private room: Mesh | null = null;
  private key = '';
  private world: WorldId | null = null;

  constructor(
    private readonly scene: Scene,
    renderer: WebGLRenderer,
    still: boolean,
  ) {
    this.effects = new Effects(still);
    this.backdrop = new Backdrop(still);
    this.surround(renderer);
    const flare = spot('rgba(255,255,255,1)');
    for (let i = 0; i < LAMPS; i++) this.flares.push(new Sprite(new SpriteMaterial({ map: flare, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.5 })));
    const { shadow } = this.sun;
    this.sun.castShadow = true;
    shadow.mapSize.set(1536, 1536);
    shadow.radius = 4;
    shadow.bias = -0.0004;
    shadow.normalBias = 0.03;
    Object.assign(shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
    this.contacts.renderOrder = 1;
    this.halo.renderOrder = 5;
    this.shafts.renderOrder = 6;
    this.group.add(this.backdrop.mesh, this.contacts, this.halo, this.effects.group, this.shafts, ...this.lamps, ...this.flares, this.sun, this.sun.target, this.rim, this.rim.target, this.exhibits, this.halls, this.ends, this.gate);
    for (const m of [this.halls, this.ends, this.gate]) m.castShadow = m.receiveShadow = true;
    scene.add(this.group);
    scene.environment = this.environment.texture;
  }

  /** Makes the light that comes from all sides. It only exists on the graphics card, so it is needed again if that forgets everything. */
  surround(renderer: WebGLRenderer): void {
    const maker = new PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    this.environment = maker.fromScene(room, 0.04);
    room.dispose();
    maker.dispose();
    this.scene.environment = this.environment.texture;
  }

  private many(geometry: BufferGeometry, material: Material, count: number): InstancedMesh {
    const m = new InstancedMesh(geometry, material, count);
    m.frustumCulled = false;
    m.count = 0;
    return m;
  }

  private floorOf(floor: Floor): InstancedMesh {
    let m = this.floors.get(floor);
    if (!m) {
      const { floors } = THEMES[this.world!];
      m = new InstancedMesh(floorGeometry(floor), floorMaterial(floor, floors.indexOf(floor)), TILES);
      m.frustumCulled = false;
      m.receiveShadow = true;
      m.count = 0;
      this.floors.set(floor, m);
      this.group.add(m);
    }
    return m;
  }

  /** Lets go of the last world's floors, whose pictures take up memory. */
  private enter(world: WorldId): void {
    if (world === this.world) return;
    this.world = world;
    for (const m of this.floors.values()) {
      this.group.remove(m);
      const { map, bumpMap, roughnessMap, emissiveMap } = m.material;
      for (const t of [map, bumpMap, roughnessMap, emissiveMap]) t?.dispose();
      m.material.dispose();
      m.geometry.dispose();
      m.dispose();
    }
    this.floors.clear();
    this.backdrop.show(THEMES[world].outside);
  }

  /** `standing` is where crates and barrels are, for the dark patch under each. */
  show(look: Look, w: number, h: number, doors: number[], entry: number | null, standing: (Vec & { height: number })[], exhibits: Exhibit[]): void {
    this.enter(look.world);
    const key = JSON.stringify([look.world, look.wall, look.light, w, h, doors, entry]);
    if (key !== this.key) {
      this.key = key;
      this.room?.geometry.dispose();
      if (this.room) this.group.remove(this.room);
      this.room = new Mesh(realRoom(w, h, doors, look, entry), this.solid);
      this.room.castShadow = this.room.receiveShadow = true;
      this.group.add(this.room);
    }

    this.halls.geometry = realHall(look.world);
    this.ends.geometry = this.gate.geometry = propOf(look.world, 'door');
    this.halls.count = this.ends.count = 0;
    const hall = (x: number, z: number, end: number) => {
      this.halls.setMatrixAt(this.halls.count++, matrix.makeTranslation(x, 0, z));
      this.ends.setMatrixAt(this.ends.count++, matrix.makeTranslation(end, 0, z));
    };
    for (const d of doors) hall(w + RIGHT, d, w + RIGHT + HALL);
    // Last, so that it can be left out while the players are still on their way.
    if (entry !== null) hall(-LEFT - HALL, entry, -LEFT - HALL);
    this.halls.instanceMatrix.needsUpdate = this.ends.instanceMatrix.needsUpdate = true;
    this.gate.visible = entry !== null;
    this.gate.position.set(-0.22, 0, entry ?? 0);

    const { floors } = THEMES[look.world];
    for (const f of this.floors.values()) f.count = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const kind = pick(look.floor, Math.floor(x / SECTION), floors);
        const f = this.floorOf(kind);
        // Turned at random, so that the same marks do not repeat in rows.
        const quarter = kind.fixed ? 0 : (x * 7 + y * 13 + x * y) % 4;
        const much = 0.86 + ((x * 31 + y * 17 + x * y * 7) % 9) * 0.025;
        f.setColorAt(f.count, kind.tint ? new Color(kind.tint(x, y)) : new Color(much, much, much));
        f.setMatrixAt(f.count++, matrix.makeRotationY((quarter * Math.PI) / 2).setPosition(x + 0.5, 0, y + 0.5));
      }
    }
    for (const f of this.floors.values()) {
      f.instanceMatrix.needsUpdate = true;
      if (f.instanceColor) f.instanceColor.needsUpdate = true;
      f.visible = f.count > 0;
    }

    const mood = moodOf(look);
    const sections = sectionsOf(w);
    const colours = lampsOf(look, sections);
    this.shafts.count = 0;
    this.lamps.forEach((l, i) => {
      const lit = i < sections;
      const m = colours[i];
      const x = Math.min(i * SECTION + SECTION / 2, w - 0.5);
      l.intensity = lit ? m!.power * (6 / sections) * 0.62 : 0;
      this.flares[i]!.visible = lit;
      if (!lit) return;
      l.color.set(m!.lamp);
      l.position.set(x, 1.05, 0.75);
      this.flares[i]!.position.set(x, 1.1, 0.12);
      this.flares[i]!.scale.set(1.9, 0.8, 1);
      this.flares[i]!.material.color.set(m!.lamp);
      const n = this.shafts.count++;
      // Leaning out from the wall, wide along the lamp.
      this.shafts.setMatrixAt(n, matrix.compose(new Vector3(x, 1.12, 0.05), new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.75), new Vector3(0.95, 1.5, 0.45)));
      this.shafts.setColorAt(n, new Color(m!.lamp));
    });
    this.dim();
    this.shafts.instanceMatrix.needsUpdate = true;
    if (this.shafts.instanceColor) this.shafts.instanceColor.needsUpdate = true;
    this.sun.color.set(mood.sky);
    this.sun.intensity = mood.sun;
    this.sun.position.set(w / 2 - 5, 10, h / 2 + 4);
    this.sun.target.position.set(w / 2, 0, h / 2);
    this.rim.position.set(w / 2 + 5, 5, -7);
    this.rim.target.position.set(w / 2, 0, h / 2);
    this.scene.environmentIntensity = mood.air;

    this.effects.reset(w, h, standing, colours.map((c) => new Color(c.lamp).multiplyScalar(c.power * 0.12)));

    this.contacts.count = 0;
    for (const t of [...standing, ...exhibits]) this.contacts.setMatrixAt(this.contacts.count++, matrix.makeScale(1.55, 1, 1.55).setPosition(t.x + 0.5, 0.006, t.y + 0.5));
    this.contacts.instanceMatrix.needsUpdate = true;

    for (const o of this.exhibits.children) if (o instanceof InstancedMesh) o.dispose();
    this.exhibits.clear();
    for (const { what, x, y } of exhibits) {
      const o = new InstancedMesh(isWeapon(what) ? realWeapon(what) : propOf(look.world, what), this.solid, 1);
      o.setMatrixAt(0, matrix.identity());
      o.setColorAt(0, new Color(what === 'plate' || what === 'lamp' ? 0xff9a3d : 0xffffff));
      o.position.set(x + 0.5, 0, y + 0.5);
      o.castShadow = o.receiveShadow = true;
      this.exhibits.add(o);
      if (what === 'mirror') o.rotation.y = -0.4;
      if (!isWeapon(what)) continue;
      // Held up over a stand, larger than life.
      const stand = new Mesh(propOf(look.world, 'stand'), this.solid);
      stand.position.copy(o.position);
      stand.receiveShadow = true;
      this.exhibits.add(stand);
      o.scale.setScalar(what === 'grenade' ? 2 : 1.45);
      const long = what === 'sword' || what === 'axe' || what === 'shotgun';
      o.position.add(new Vector3(what === 'grenade' ? 0 : what === 'handgun' ? -0.15 : what === 'axe' ? -0.05 : long ? -0.32 : -0.2, what === 'grenade' ? 0.14 : 0.42, 0));
      o.rotation.z = what === 'grenade' ? 0 : long ? 0.5 : 0.35;
    }
  }

  /** A copy that stays as it is while the real one is used for the next room. */
  static copy(m: InstancedMesh): InstancedMesh {
    const c = new InstancedMesh(m.geometry, m.material, Math.max(1, m.count));
    c.count = m.count;
    c.instanceMatrix.array.set(m.instanceMatrix.array.subarray(0, m.count * 16));
    if (m.instanceColor) {
      for (let i = 0; i < m.count; i++) c.setColorAt(i, WHITE);
      c.instanceColor?.array.set(m.instanceColor.array.subarray(0, m.count * 3));
    }
    [c.castShadow, c.receiveShadow, c.renderOrder, c.frustumCulled] = [m.castShadow, m.receiveShadow, m.renderOrder, false];
    return c;
  }

  /** Hands over the room as it stands, without the way out that was taken: `load` makes a new one. */
  leave(exit: number): Group {
    const old = new Group();
    const halls = StageSet.copy(this.halls);
    const ends = StageSet.copy(this.ends);
    for (const m of [halls, ends]) m.setMatrixAt(exit, matrix.makeScale(0, 0, 0));
    old.add(halls, ends, ...[...this.floors.values(), this.contacts, this.shafts, ...this.effects.marks()].filter((m) => m.count).map(StageSet.copy));
    for (const f of this.flares) if (f.visible) old.add(f.clone());
    if (this.room) old.add(this.room);
    this.room = null;
    this.key = '';
    return old;
  }

  private bearings(): Bearing[] {
    const lights = [...this.lamps, this.sun, this.rim];
    return [
      ...lights.map((o) => ({ o, at: o.position.clone(), power: o.intensity, color: o.color.clone() })),
      ...[this.sun.target, this.rim.target, this.backdrop.mesh].map((o) => ({ o, at: o.position.clone() })),
    ];
  }

  /** Notes where the lights are now. The function it returns, once the next room is there, takes them from here to there. */
  glide(): (shift: Vector3) => (t: number) => void {
    const from = this.bearings();
    const air = this.scene.environmentIntensity;
    return (shift) => {
      const to = this.bearings();
      const calm = this.scene.environmentIntensity;
      const ends = this.ends.count;
      const start = from.map((f) => f.at.clone().add(shift));
      return (t) => {
        to.forEach(({ o, at, power, color }, i) => {
          o.position.lerpVectors(start[i]!, at, t);
          if (!('intensity' in o)) return;
          o.intensity = from[i]!.power! + (power! - from[i]!.power!) * t;
          o.color.lerpColors(from[i]!.color!, color!, t);
        });
        this.scene.environmentIntensity = air + (calm - air) * t;
        // The far end of the way in is open until they are through.
        this.ends.count = t < 1 ? ends - 1 : ends;
        this.gate.position.y = -1.2 * Math.min(1, (1 - t) * 6);
      };
    };
  }

  /** For devices that cannot keep up even at the lowest resolution: no shadows, and one lamp in two. `dark` is only for the playtest: no lamps at all. */
  simplify(dark = false): void {
    this.sun.castShadow = false;
    this.simple = true;
    if (dark) for (const l of this.lamps) l.visible = false;
    this.dim();
  }
  private simple = false;
  private dim(): void {
    if (this.simple) this.lamps.forEach((l, i) => (i % 2 ? (l.visible = false) : (l.intensity *= 1.7)));
  }

  /** Whatever moves by itself. */
  tick(now: number, movers: Parameters<Effects['tick']>[1]): boolean {
    this.backdrop.tick(now);
    return this.effects.tick(now, movers);
  }

  /** Lights up the tiles that are not black in `colours`. */
  light(colours: Color[]): void {
    this.halo.count = 0;
    colours.forEach((c, i) => {
      if (c.r + c.g + c.b < 0.01) return;
      this.halo.setMatrixAt(this.halo.count, matrix.makeTranslation((i % GRID_W) + 0.5, 0.014, Math.floor(i / GRID_W) + 0.5));
      this.halo.setColorAt(this.halo.count++, c);
    });
    this.halo.instanceMatrix.needsUpdate = true;
    if (this.halo.instanceColor) this.halo.instanceColor.needsUpdate = true;
  }
}
