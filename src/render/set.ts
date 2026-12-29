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
import { Beams } from './beams';
import { clearTop, haloMaterial, kept, type Prop, realMaterial, shaftGeometry, spot } from './real';
import { type Drawn, groundSteps, lay, type Plan, leaner, spread } from './ground';
import { atOnce, type Steps } from './steps';
import { lockHall } from '../ship/set';
import { HALL, lampsOf, LEFT, type Look, moodOf, propOf, realHall, RIGHT, roomSteps, SECTION, sectionsOf, THEMES } from './theme';
import { furnish, type Job, middleOf, shining, WHEELS, wheelOf } from './works';

const TILES = GRID_W * GRID_H;
const LAMPS = Math.ceil(GRID_W / SECTION);
const matrix = new Matrix4();
const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

/** Something to look at in the showroom. */
export interface Exhibit extends Vec {
  what: Prop | MeleeKind | GunKind | 'grenade' | 'other';
  /** Which of the world's kinds of cover. */
  style?: number;
  /** Something made for the occasion, and how it stands there. On a stand if `stand`. */
  shape?: BufferGeometry;
  how?: Matrix4;
  stand?: boolean;
  small?: boolean;
}

const lockOf = (out: boolean): BufferGeometry => kept(`airlock ${out}`, () => lockHall(HALL, out));
const groundKey = (look: Look, plan: Plan) => JSON.stringify([{ ...look, ship: undefined }, plan]);
const roomKey = (look: Look, { w, h, doors, entry }: Plan, job: Job | null) => JSON.stringify([look.world, look.wall, look.light, w, h, doors, entry, job]);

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
  private ground: Mesh | null = null;
  private groundKey = '';
  private readonly backdrop: Backdrop;
  private readonly halo = this.many(new PlaneGeometry(0.96, 0.96).rotateX(-Math.PI / 2), haloMaterial(), TILES);
  private readonly contacts = this.many(flat, this.shade, 2 * TILES);
  private readonly shafts = this.many(shaftGeometry(), new MeshBasicMaterial({ vertexColors: true, blending: AdditiveBlending, transparent: true, opacity: 0.07, depthWrite: false, side: DoubleSide }), LAMPS);
  /** What falls in from above, in the worlds that have it. */
  private readonly beams = new Beams();
  private readonly lamps = Array.from({ length: LAMPS }, () => new PointLight(0xffffff, 0, 6.5, 1.7));
  private readonly flares: Sprite[] = [];
  private readonly sun = new DirectionalLight();
  private readonly rim = new DirectionalLight(0xa9d4ff, 2.6);
  private environment!: WebGLRenderTarget;
  private readonly exhibits = new Group();
  /** The ways in and out, what closes them at the far end, and the door that shut behind the players. */
  private readonly halls = this.many(new BufferGeometry(), this.solid, 3);
  /** Where the ship is moored: the way in from it, and the way out to it. */
  private readonly locks = [this.many(new BufferGeometry(), this.solid, 1), this.many(new BufferGeometry(), this.solid, 1)] as const;
  private readonly ends = this.many(new BufferGeometry(), this.solid, 3);
  readonly gate = new Mesh(new BufferGeometry(), this.solid);
  /** In puzzle rooms: what lights up and what turns once it is solved. */
  private readonly glows = this.many(new BufferGeometry(), this.solid, 1);
  private readonly wheels = this.many(new BufferGeometry(), this.solid, WHEELS.length);
  private works: { on: boolean; since: number; turned: number; middle: number } | null = null;
  private powers: number[] = [];
  private room: Mesh | null = null;
  private key = '';
  private world: WorldId | null = null;

  constructor(
    private readonly scene: Scene,
    renderer: WebGLRenderer,
    private readonly still: boolean,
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
    this.group.add(...this.locks, this.backdrop.mesh, this.contacts, this.halo, this.effects.group, this.shafts, this.beams.mesh, ...this.lamps, ...this.flares, this.sun, this.sun.target, this.rim, this.rim.target, this.exhibits, this.halls, this.ends, this.gate, this.glows, this.wheels);
    for (const m of [this.halls, this.ends, this.gate, ...this.locks]) m.castShadow = m.receiveShadow = true;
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

  /** Lays the floor, unless this very one is there already. */
  private pave(look: Look, plan: Plan): void {
    const key = JSON.stringify([look, plan]);
    if (key === this.groundKey) return;
    this.groundKey = key;
    this.ground?.geometry.dispose();
    if (this.ground) this.group.remove(this.ground);
    const drawn = this.laid.get(key) ?? atOnce(this.draw(look, plan));
    this.laid.delete(key);
    this.group.add((this.ground = spread(drawn)));
  }
  private draw(look: Look, plan: Plan): Steps<Drawn> {
    const { floors, ground } = THEMES[look.world];
    const all = look.samples ? (look.floor as number) : null;
    const coats = all !== null ? [{ floor: floors[all]! }] : lay(floors, look.floor as number, look.seed, plan, look.also);
    return groundSteps(floors, ground, coats, plan, look.seed ?? 0, all);
  }

  /** Floors and walls of rooms that nobody has entered yet. */
  private readonly laid = new Map<string, Drawn>();
  private readonly built = new Map<string, BufferGeometry>();
  /** Builds a room without showing it, bit by bit. */
  *foresee(renderer: WebGLRenderer, look: Look, w: number, h: number, doors: number[], entry: number, job: Job | null): Steps {
    const plan = { w, h, doors, entry };
    const ground = groundKey(look, plan);
    if (!this.laid.has(ground)) {
      const drawn = yield* this.draw(look, plan);
      this.laid.set(ground, drawn);
      for (const t of drawn.textures) {
        yield;
        renderer.initTexture(t);
      }
    }
    yield;
    if (look.ship?.to) lockOf(true);
    yield;
    const key = roomKey(look, plan, job);
    if (!this.built.has(key)) this.built.set(key, yield* this.build(look, plan, job));
  }
  private build(look: Look, { w, h, doors, entry }: Plan, job: Job | null): Steps<BufferGeometry> {
    const { lip, posts } = THEMES[look.world];
    return roomSteps(w, h, doors, look, entry, job ? furnish(look.world, job, { w, h, doors, entry }, lip, posts, look.seed ?? 0) : []);
  }
  /** Lets go of rooms that were built and are not going to be entered. */
  forget(): void {
    for (const { textures } of this.laid.values()) for (const t of textures) t.dispose();
    for (const g of this.built.values()) g.dispose();
    this.laid.clear();
    this.built.clear();
  }

  /** `standing` is where crates and barrels are, for the dark patch under each. */
  show(look: Look, w: number, h: number, doors: number[], entry: number | null, standing: (Vec & { height: number })[], exhibits: Exhibit[], job: Job | null = null): void {
    if (look.world !== this.world) this.backdrop.show(THEMES[(this.world = look.world)].outside);
    this.pave(look, { w, h, doors, entry });
    const plan = { w, h, doors, entry };
    const key = roomKey(look, plan, job);
    if (key !== this.key) {
      this.key = key;
      this.room?.geometry.dispose();
      if (this.room) this.group.remove(this.room);
      this.room = new Mesh(this.built.get(key) ?? atOnce(this.build(look, plan, job)), this.solid);
      this.built.delete(key);
      const glows = job && shining(look.world, job, plan);
      if (glows) {
        this.glows.geometry = glows;
        this.wheels.geometry = wheelOf(look.world);
        this.room.geometry.addEventListener('dispose', () => glows.dispose());
      }
      this.room.castShadow = this.room.receiveShadow = true;
      this.group.add(this.room);
    }

    this.glows.count = job ? 1 : 0;
    this.wheels.count = job ? WHEELS.length : 0;
    this.works = job && { on: false, since: -1, turned: 0, middle: middleOf(w) };

    this.halls.geometry = realHall(look.world);
    this.ends.geometry = this.gate.geometry = propOf(look.world, 'door');
    this.halls.count = this.ends.count = this.locks[0].count = this.locks[1].count = 0;
    const hall = (x: number, z: number, end: number) => {
      const out = end > 0;
      if (look.ship?.[out ? 'to' : 'from']) {
        const lock = this.locks[out ? 1 : 0];
        lock.geometry = lockOf(out);
        lock.count = 1;
        lock.setMatrixAt(0, matrix.makeTranslation(x, 0, z));
        lock.instanceMatrix.needsUpdate = true;
        return;
      }
      this.halls.setMatrixAt(this.halls.count++, matrix.makeTranslation(x, 0, z));
      this.ends.setMatrixAt(this.ends.count++, matrix.makeTranslation(end, 0, z));
    };
    for (const d of doors) hall(w + RIGHT, d, w + RIGHT + HALL);
    // Last, so that it can be left out while the players are still on their way.
    if (entry !== null) hall(-LEFT - HALL, entry, -LEFT - HALL);
    this.halls.instanceMatrix.needsUpdate = this.ends.instanceMatrix.needsUpdate = true;
    this.gate.visible = entry !== null;
    this.gate.position.set(-0.22, 0, entry ?? 0);

    const mood = moodOf(look);
    const sections = sectionsOf(w);
    const colours = lampsOf(look, sections);
    this.beams.show(THEMES[look.world].beams ? w : 0, h, look.seed ?? 0, mood.sky);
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
    this.powers = this.lamps.map((l) => l.intensity);
    this.power(0);
    this.shafts.instanceMatrix.needsUpdate = true;
    if (this.shafts.instanceColor) this.shafts.instanceColor.needsUpdate = true;
    this.sun.color.set(mood.sky);
    this.sun.intensity = mood.sun;
    this.sun.position.set(w / 2 - 5, 10, h / 2 + 4);
    this.sun.target.position.set(w / 2, 0, h / 2);
    // The testing area is far larger than a room.
    const reach = Math.max(9, Math.hypot(w, h) / 2 + 1);
    const { shadow } = this.sun;
    if (shadow.camera.right !== reach) {
      Object.assign(shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach });
      shadow.camera.updateProjectionMatrix();
    }
    this.rim.position.set(w / 2 + 5, 5, -7);
    this.rim.target.position.set(w / 2, 0, h / 2);
    this.scene.environmentIntensity = mood.air;

    this.effects.reset(w, h, standing, colours.map((c) => new Color(c.lamp).multiplyScalar(c.power * 0.12)));

    this.contacts.count = 0;
    for (const t of [...standing, ...exhibits]) this.contacts.setMatrixAt(this.contacts.count++, matrix.makeScale(('small' in t && t.small ? 0.8 : 1.55), 1, ('small' in t && t.small ? 0.8 : 1.55)).setPosition(t.x + 0.5, 0.006, t.y + 0.5));
    this.contacts.instanceMatrix.needsUpdate = true;

    for (const o of this.exhibits.children) if (o instanceof InstancedMesh) o.dispose();
    this.exhibits.clear();
    for (const { what, x, y, style, shape, how, stand } of exhibits) {
      const o = new InstancedMesh(shape ?? propOf(look.world, what as Prop, style), this.solid, 1);
      o.setMatrixAt(0, how ?? matrix.identity());
      o.setColorAt(0, new Color(what === 'plate' || what === 'lamp' ? 0xff9a3d : 0xffffff));
      o.position.set(x + 0.5, 0, y + 0.5);
      o.castShadow = o.receiveShadow = true;
      this.exhibits.add(o);
      if (what === 'mirror') o.rotation.y = -0.4;
      if (!stand) continue;
      const under = new Mesh(propOf(look.world, 'stand'), this.solid);
      under.position.copy(o.position);
      under.receiveShadow = true;
      this.exhibits.add(under);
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
    old.add(halls, ends, ...[...this.locks, this.contacts, this.shafts, this.glows, this.wheels, ...this.effects.marks()].filter((m) => m.count).map(StageSet.copy));
    for (const f of this.flares) if (f.visible) old.add(f.clone());
    for (const m of [this.room, this.ground]) if (m) old.add(m);
    this.room = this.ground = null;
    this.key = this.groundKey = '';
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

  /** Starts the machine of a puzzle room, or stops it. What was solved before anybody came in is running already. */
  run(on: boolean, now: number): void {
    const { works } = this;
    if (!works || works.on === on) return;
    works.on = on;
    works.since = now;
    if (!on || this.still || now < 0) this.power(on ? 1 : 0);
  }
  /** Lights and wheels, from 0 for dead to 1 for running. */
  private power(t: number): void {
    const { works } = this;
    if (!works) return;
    // It coughs twice before it catches.
    const lit = t <= 0 || t >= 1 ? t : t < 0.34 ? (Math.sin(t * 74) > 0.35 ? 0.55 : 0.08) : 0.45 + 0.55 * ((t - 0.34) / 0.66);
    this.glows.setMatrixAt(0, matrix.identity());
    this.glows.setColorAt(0, new Color().setScalar(0.05 + 0.95 * lit));
    this.glows.instanceColor!.needsUpdate = this.glows.instanceMatrix.needsUpdate = true;
    this.lamps.forEach((l, i) => (l.intensity = this.powers[i]! * (0.86 + 0.34 * lit)));
    this.turn(works);
  }
  private turn({ turned, middle }: { turned: number; middle: number }): void {
    WHEELS.forEach(({ x, y, size, way }, i) => this.wheels.setMatrixAt(i, matrix.makeRotationZ(-turned * way).scale(new Vector3(size, size, 1)).setPosition(middle + x, y, 0.13)));
    this.wheels.instanceMatrix.needsUpdate = true;
  }
  private last = 0;
  /** Returns true while it is starting up. After that it turns slowly enough for fewer pictures. */
  private work(now: number): boolean {
    const { works } = this;
    const gap = Math.min(0.12, (now - this.last) / 1000);
    this.last = now;
    if (!works?.on || this.still) return false;
    const t = works.since < 0 ? 1 : Math.min(1, (now - works.since) / 2800);
    works.turned += gap * 0.75 * t * t;
    if (t < 1 || works.since > 0) this.power(t);
    else this.turn(works);
    if (t >= 1) works.since = -1;
    return t < 1;
  }

  /** For devices that cannot keep up even at the lowest resolution: no shadows, and one lamp in two. `dark` is only for the playtest: no lamps at all. */
  simplify(dark = false): void {
    this.sun.castShadow = false;
    this.simple = true;
    leaner();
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
    if (!this.still) this.beams.tick(now);
    const starting = this.work(now);
    return this.effects.tick(now, movers) || starting;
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
