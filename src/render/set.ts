/** The gritty look's stage: floor, walls, lamps, and everything lying on the ground. Built the first time it is used. */
import {
  AdditiveBlending,
  type BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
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
import type { FloorTile, GunKind, MeleeKind, Vec } from '../engine/types';
import { fireGeometry, fireMaterial, floorGeometry, floorMaterial, FLOORS, haloMaterial, lampsOf, type Look, moodOf, pick, type Prop, realMaterial, realProp, realRoom, realWeapon, SECTION, sectionsOf, shaftGeometry, spot } from './real';

const TILES = GRID_W * GRID_H;
const LAMPS = Math.ceil(GRID_W / SECTION);
const matrix = new Matrix4();
const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const POOL = { fire: new Color('#0a0605'), ice: new Color('#9fd0e6'), water: new Color('#123a5c') };

/** Something to look at in the showroom. */
export interface Exhibit extends Vec {
  what: Prop | MeleeKind | GunKind | 'grenade';
}
const isWeapon = (what: Exhibit['what']): what is MeleeKind | GunKind | 'grenade' => ['sword', 'dagger', 'axe', 'handgun', 'shotgun', 'grenade'].includes(what);

export class StageSet {
  readonly solid = realMaterial();
  /** Tall crates can hide someone, so they are a little see-through. */
  readonly glassy = realMaterial({ transparent: true, opacity: 0.9 });
  readonly shade = new MeshBasicMaterial({ map: spot('rgba(0,0,0,.85)'), transparent: true, depthWrite: false });
  readonly shadeGeometry = new PlaneGeometry(1.25, 1.25).rotateX(-Math.PI / 2);
  private readonly group = new Group();
  private readonly floors: InstancedMesh[];
  private readonly halo = this.many(new PlaneGeometry(0.96, 0.96).rotateX(-Math.PI / 2), haloMaterial(), TILES);
  private readonly contacts = this.many(flat, this.shade, 2 * TILES);
  private readonly pools = this.many(flat, new MeshStandardMaterial({ roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.72, depthWrite: false }), TILES);
  private readonly fires = this.many(fireGeometry(), fireMaterial(), TILES);
  private readonly embers = this.many(new PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: spot('rgba(255,110,30,.55)'), blending: AdditiveBlending, transparent: true, depthWrite: false }), TILES);
  private readonly shafts = this.many(shaftGeometry(), new MeshBasicMaterial({ vertexColors: true, blending: AdditiveBlending, transparent: true, opacity: 0.07, depthWrite: false, side: DoubleSide }), LAMPS);
  private readonly lamps = Array.from({ length: LAMPS }, () => new PointLight(0xffffff, 0, 6.5, 1.7));
  private readonly flares: Sprite[] = [];
  private readonly sun = new DirectionalLight();
  private readonly rim = new DirectionalLight(0xa9d4ff, 2.6);
  private environment!: WebGLRenderTarget;
  private readonly exhibits = new Group();
  private room: Mesh | null = null;
  private key = '';

  constructor(
    private readonly scene: Scene,
    renderer: WebGLRenderer,
  ) {
    this.surround(renderer);
    this.floors = FLOORS.map((_, i) => {
      const m = this.many(floorGeometry(i), floorMaterial(i), TILES);
      m.receiveShadow = true;
      return m;
    });
    const flare = spot('rgba(255,255,255,1)');
    for (let i = 0; i < LAMPS; i++) this.flares.push(new Sprite(new SpriteMaterial({ map: flare, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.5 })));
    this.pools.receiveShadow = true;
    const { shadow } = this.sun;
    this.sun.castShadow = true;
    shadow.mapSize.set(1536, 1536);
    shadow.radius = 4;
    shadow.bias = -0.0004;
    shadow.normalBias = 0.03;
    Object.assign(shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
    this.group.add(...this.floors, this.contacts, this.pools, this.embers, this.halo, this.fires, this.shafts, ...this.lamps, ...this.flares, this.sun, this.sun.target, this.rim, this.rim.target, this.exhibits);
  }

  /** Makes the light that comes from all sides. It only exists on the graphics card, so it is needed again if that forgets everything. */
  surround(renderer: WebGLRenderer): void {
    const maker = new PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    this.environment = maker.fromScene(room, 0.04);
    room.dispose();
    maker.dispose();
    if (this.scene.environment) this.scene.environment = this.environment.texture;
  }

  private many(geometry: BufferGeometry, material: Material, count: number): InstancedMesh {
    const m = new InstancedMesh(geometry, material, count);
    m.frustumCulled = false;
    m.count = 0;
    return m;
  }

  hide(): void {
    this.scene.remove(this.group);
    this.scene.environment = null;
  }

  /** `standing` is where crates and barrels are, for the dark patch under each. */
  show(look: Look, w: number, h: number, doors: number[], standing: Vec[], exhibits: Exhibit[]): void {
    this.scene.add(this.group);
    this.scene.environment = this.environment.texture;
    const key = JSON.stringify([look.wall, look.light, w, h, doors]);
    if (key !== this.key) {
      this.key = key;
      this.room?.geometry.dispose();
      if (this.room) this.group.remove(this.room);
      this.room = new Mesh(realRoom(w, h, doors, look), this.solid);
      this.room.castShadow = this.room.receiveShadow = true;
      this.group.add(this.room);
    }

    for (const f of this.floors) f.count = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const kind = pick(look.floor, Math.floor(x / SECTION), FLOORS.length);
        const f = this.floors[kind]!;
        // Turned at random, so that the same marks do not repeat in rows. Gratings and hazard stripes all lie one way.
        const quarter = kind === 1 || kind === 5 ? 0 : (x * 7 + y * 13 + x * y) % 4;
        f.setMatrixAt(f.count++, matrix.makeRotationY((quarter * Math.PI) / 2).setPosition(x + 0.5, 0, y + 0.5));
      }
    }
    for (const f of this.floors) {
      f.instanceMatrix.needsUpdate = true;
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
    this.shafts.instanceMatrix.needsUpdate = true;
    if (this.shafts.instanceColor) this.shafts.instanceColor.needsUpdate = true;
    this.sun.color.set(mood.sky);
    this.sun.intensity = mood.sun;
    this.sun.position.set(w / 2 - 5, 10, h / 2 + 4);
    this.sun.target.position.set(w / 2, 0, h / 2);
    this.rim.position.set(w / 2 + 5, 5, -7);
    this.rim.target.position.set(w / 2, 0, h / 2);
    this.scene.environmentIntensity = mood.air;

    this.contacts.count = 0;
    for (const t of [...standing, ...exhibits]) this.contacts.setMatrixAt(this.contacts.count++, matrix.makeScale(1.55, 1, 1.55).setPosition(t.x + 0.5, 0.006, t.y + 0.5));
    this.contacts.instanceMatrix.needsUpdate = true;

    this.exhibits.clear();
    for (const { what, x, y } of exhibits) {
      const o = new Mesh(isWeapon(what) ? realWeapon(what) : realProp(what), this.solid);
      o.position.set(x + 0.5, 0, y + 0.5);
      o.castShadow = o.receiveShadow = true;
      this.exhibits.add(o);
      if (what === 'mirror') o.rotation.y = -0.4;
      if (!isWeapon(what)) continue;
      // Held up over a stand, larger than life.
      const stand = new Mesh(realProp('stand'), this.solid);
      stand.position.copy(o.position);
      stand.receiveShadow = true;
      this.exhibits.add(stand);
      o.scale.setScalar(what === 'grenade' ? 2 : 1.45);
      const long = what === 'sword' || what === 'axe' || what === 'shotgun';
      o.position.add(new Vector3(what === 'grenade' ? 0 : what === 'handgun' ? -0.15 : what === 'axe' ? -0.05 : long ? -0.32 : -0.2, what === 'grenade' ? 0.14 : 0.42, 0));
      o.rotation.z = what === 'grenade' ? 0 : long ? 0.5 : 0.35;
    }
  }

  setFloor(floor: FloorTile[]): void {
    const { pools, fires, embers } = this;
    pools.count = fires.count = embers.count = 0;
    for (const { x, y, kind } of floor) {
      pools.setMatrixAt(pools.count, matrix.makeScale(0.98, 1, 0.98).setPosition(x + 0.5, 0.008, y + 0.5));
      pools.setColorAt(pools.count++, POOL[kind]);
      if (kind !== 'fire') continue;
      fires.setMatrixAt(fires.count++, matrix.makeRotationY((x * 5 + y * 3) % 6).setPosition(x + 0.5, 0, y + 0.5));
      embers.setMatrixAt(embers.count++, matrix.makeTranslation(x + 0.5, 0.012, y + 0.5));
    }
    for (const m of [pools, fires, embers]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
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
