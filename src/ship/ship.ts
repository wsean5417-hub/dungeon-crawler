/**
 * The ship you live on between runs, and the crew aboard. The menu is laid over it: see `ui/aboard.ts`. Drawn by the same
 * renderer as the rooms, which are not drawn meanwhile.
 */
import {
  AdditiveBlending, type BufferGeometry, Color, DirectionalLight, DoubleSide, Float32BufferAttribute, type Material, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PerspectiveCamera, PlaneGeometry,
  PointLight, Scene, Sprite, SpriteMaterial, type Texture, Vector3,
} from 'three';
import type { WorldId } from '../engine/worlds';
import { forge, realMaterial, realWeapon, spot } from '../render/real';
import { groundOf } from '../render/ground';
import { THEMES } from '../render/theme';
import { type Kit, puzzledBy } from './acts';
import { Armoury, type Piece } from './arms';
import { Mate } from './mate';
import { DECKS, type Errand, floorAt, type PlaceId } from './plan';
import { type Mark, Marks } from './marks';
import { benchArm, DOOR, doorShape, FLOORS, GLASS, glove, KIT_PARTS, lockRoom, PADS, padShape, robot, shipShape } from './set';
import { ORBS, Sky } from './sky';

type P = [x: number, y: number, z: number];
/** Where the camera is, what it looks at, how wide it sees, and what part of the screen its middle should be in: 0 is the middle, 1 the right or bottom edge. */
interface Shot {
  from: P;
  to: P;
  fov: number;
  /** On a wide screen, and on a tall one. */
  aim?: [x: number, y: number];
  tall?: [x: number, y: number];
  /** On a tall screen, how much further back. */
  back?: number;
}
const [L, A, C] = [DECKS.lounge, DECKS.armoury, DECKS.cockpit];
/** Seconds without a tap, a key or a move of the mouse before they look at their watch. After that it takes twice as long. */
const WAITS = 25;
type Scene_ = Exclude<Errand, 'waiting' | 'gone'> | 'home' | 'through';
const SHOTS: Record<Scene_, Shot> = {
  home: { from: [-4.6, 5.4, 11.6], to: [-0.1, -0.2, -0.4], fov: 42, aim: [0.03, 0.13], tall: [0, -0.1] },
  armoury: { from: [-1.7, A + 1.55, 2.55], to: [-2.1, A + 0.98, -1.2], fov: 44, aim: [-0.42, 0], tall: [0, -0.42], back: 0.8 },
  bench: { from: [0.0, A + 1.62, -1.02], to: [0.02, A + 0.78, -1.98], fov: 58, aim: [-0.4, 0], tall: [0, -0.45], back: 0.1 },
  friends: { from: [4.2, C + 1.75, 3.4], to: [6.0, C + 0.85, 0.7], fov: 40, aim: [-0.35, 0], tall: [0, -0.4], back: 0.6 },
  settings: { from: [4.7, C + 1.7, 1.6], to: [6.05, C + 0.85, -1.6], fov: 42, aim: [-0.5, 0], tall: [0, -0.4], back: 0.6 },
  stats: { from: [-3.5, L + 1.65, 1.2], to: [-5.2, L + 0.95, -1.9], fov: 44, aim: [-0.4, 0], tall: [0, -0.45], back: 0.7 },
  door: { from: [0.35, A + 1.75, 3.5], to: [3.2, A + 0.7, 0.95], fov: 42, aim: [0, 0], tall: [0, -0.05], back: 0.8 },
  through: { from: [4.5, A + 1.12, 0.95], to: [6.6, A + 0.86, 0.95], fov: 60 },
};
const white = new Color(0xffffff);

/** What an upgrade is fitted to, on the bench. */
export type Work = Piece | keyof typeof KIT_PARTS;

/** Where something to read lies over the lower part of a tall screen. It starts at this much of the height, or of the width if that is less: see aboard.css. */
const OPEN = new Set<Scene_>(['armoury', 'bench', 'friends', 'settings', 'stats']);
const SEEN = { most: 0.46, wide: 0.6, fits: 0.6 };
/** So much taller than a door in a room, so that nobody has to duck. */
const DOOR_TALL = 1.44;

/** The one behind the bar: where the glass sits in his left hand, and how he holds each arm. */
const GLASS_AT: [number, number, number] = [-0.03, -0.195, 0.455];
const HOLDS: [number, number, number] = [-0.12, -0.5, 0];
const WIPES: [number, number, number] = [-0.27, 0.6, 0];

export class Ship {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(42, 1, 0.08, 400);
  private readonly solid = realMaterial();
  private readonly sky: Sky;
  private readonly sun = new DirectionalLight(0xffffff, 1.9);
  private readonly lamps: { light: PointLight; base: number; own: string | null }[] = [];
  private readonly door: Mesh;
  /** What is behind it. Only drawn when it may open, as it has a lot of detail. */
  private readonly lock: Mesh;
  private readonly doorGlow: PointLight;
  /** What can be pressed, from the menu's own view of the ship. */
  readonly marks = new Marks();
  private readonly pads: Mesh<BufferGeometry, MeshStandardMaterial>[] = [];
  private readonly flames: Sprite[] = [];
  private readonly armoury: Armoury;
  private readonly crew = new Map<string, Mate>();
  private readonly me: Mate;
  private readonly keeper = { all: new Object3D(), head: new Object3D(), left: new Object3D(), right: new Object3D(), nod: 0, look: 0 };
  private readonly desk = { all: new Object3D(), hands: [] as Mesh[], thing: new Mesh<BufferGeometry, Material>(), what: '' as Work | '', shown: 0, flash: null as PointLight | null, lit: 0, tops: [0.035, 0.035] as [number, number], back: 0, grip: [0.21, 0.035] as [number, number],
    /** Taking one thing off the bench and laying down another. `lift` is 0 when it lies there and 1 when it is out of sight, and `reach` the same for the arm. */
    arm: new Mesh<BufferGeometry, Material>(), high: 0, lift: 0, reach: 1, byArm: false, next: null as Work | null,
    /** 1 before your hands are there, and 0 once they are. */
    come: 0,
    /** The same for the left one while something is on the move that would go right through it. */
    aside: 0 };
  private kit: Kit | null = null;
  private shot: Scene_ = 'home';
  private readonly eye = new Vector3();
  private readonly target = new Vector3();
  private readonly aim = { x: 0, y: 0, fov: 42 };
  private size = { w: 1, h: 1 };
  private cut = true;
  /** From 1 to 0 while the camera draws back on its way from one place to the next. */
  private hop = 0;
  private open = 0;
  /** The arms are busy with somebody who only looks around. */
  private muddled = false;
  private clock = 0;
  private waits: { left: number; done: () => void }[] = [];
  private seed = Math.floor(Math.random() * 1e9);
  private readonly dice = () => ((this.seed = (this.seed * 48271 + 11) % 2147483647) % 100000) / 100000;

  constructor(private readonly still: boolean, shade: Material, shadeShape: BufferGeometry) {
    const { scene, solid } = this;
    this.sky = new Sky(still);
    scene.environmentIntensity = 0.42;
    this.sun.position.set(-6, 14, 7);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow, { bias: -0.0004, normalBias: 0.03, radius: 3 });
    Object.assign(this.sun.shadow.camera, { left: -12, right: 12, top: 11, bottom: -11, near: 1, far: 34 });
    // Its shadows are drawn once: nothing that moves aboard throws one.
    const hull = new Mesh(forge(shipShape()), solid);
    hull.castShadow = hull.receiveShadow = true;
    scene.add(this.sky.group, this.sun, hull);
    this.layFloors();
    this.glaze();
    for (const [x, y, z, power, far, own] of [
      [-6.6, L + 1.75, 0.4, 9, 6, null], [-5.3, L + 1.5, -1.6, 5, 3, '#ffb45a'], [-0.9, A + 1.95, 0.5, 9, 6, null], [-2.1, A + 1.75, -1.2, 5, 3.4, '#a8f2ff'], [0.4, A + 1.45, -1.6, 4.5, 3, '#ffcf90'], [6.4, C + 1.8, 0, 6, 5, '#9fd8ff'],
    ] as const) {
      const light = new PointLight(0xffffff, power, far, 1.7);
      light.position.set(x, y, z);
      this.lamps.push({ light, base: power, own });
      scene.add(light);
    }
    this.doorGlow = new PointLight(0xffa050, 7, 4, 1.7);
    this.doorGlow.position.set(DOOR.x - 0.9, A + 1.2, DOOR.z);
    this.door = new Mesh(forge(doorShape()), solid);
    this.door.scale.set(1.05, DOOR_TALL, 1.05);
    this.door.position.set(DOOR.x, A, DOOR.z);
    this.door.receiveShadow = true;
    scene.add(this.doorGlow, this.door);
    this.lock = new Mesh(forge(lockRoom()), solid);
    this.lock.position.set(DOOR.x + 0.12, A, DOOR.z);
    this.lock.receiveShadow = true;
    this.lock.visible = false;
    scene.add(this.lock);
    const pad = forge(padShape());
    for (const [x, z] of PADS) {
      const m = new Mesh(pad, realMaterial({ color: 0x4a3a22 }));
      m.position.set(x, A, z);
      this.pads.push(m);
      scene.add(m);
    }
    scene.add(this.marks.all);
    const flare = spot('rgba(255,255,255,1)');
    for (const [y, z] of [[0.9, -1.4], [-0.1, 1.6]] as const) {
      const s = new Sprite(new SpriteMaterial({ map: flare, color: 0x6fd0ff, blending: AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.6 }));
      s.position.set(-11.1, y, z);
      s.scale.set(4, 2, 1);
      this.flames.push(s);
      scene.add(s);
    }
    this.armoury = new Armoury(solid);
    scene.add(this.armoury.group);
    this.makeKeeper();
    this.makeDesk();
    this.me = this.join('me', { melee: 'sword', gun: 'handgun', grenades: false }, shade, shadeShape);
    // Straight in, the first time.
    this.me.place = 'middle';
    this.me.arrive();
  }

  /** One floor for the whole ship, in as many pieces as there are decks. */
  private layFloors(): void {
    const { floors, ground } = THEMES.station;
    const [x0, z0] = [Math.min(...FLOORS.map((f) => f[0])), Math.min(...FLOORS.map((f) => f[1]))];
    const w = Math.ceil(Math.max(...FLOORS.map((f) => f[0] + f[2])) - x0);
    const h = Math.ceil(Math.max(...FLOORS.map((f) => f[1] + f[3])) - z0);
    const [main, ...others] = [...new Set(FLOORS.map((f) => f[4]))].sort((a, b) => a - b);
    const inside = (kind: number) => (x: number, y: number) => Math.max(...FLOORS.filter((f) => f[4] === kind).map(([a, b, wide, deep]) => Math.min(x + x0 - a, a + wide - x - x0, y + z0 - b + 1, b + deep + 1 - y - z0)));
    const coats = [{ floor: floors[main!]! }, ...others.map((kind) => ({ floor: floors[kind]!, at: inside(kind) }))];
    const mesh = groundOf(floors, ground, coats, { w, h, doors: [], entry: null }, 11, false, true);
    // Only where there is a deck, and as high as that is.
    const [at, up, index]: [number[], number[], number[]] = [[], [], []];
    for (const [x, z, wide, deep, , y] of FLOORS) {
      const n = at.length / 3;
      for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 1]] as const) { at.push(x - x0 + a * wide, y + 0.005, z - z0 + b * deep); up.push(0, 1, 0); }
      index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    }
    mesh.geometry.deleteAttribute('uv');
    mesh.geometry.setAttribute('position', new Float32BufferAttribute(at, 3)).setAttribute('normal', new Float32BufferAttribute(up, 3)).setIndex(index);
    mesh.geometry.computeBoundingSphere();
    mesh.position.set(x0, 0, z0);
    this.scene.add(mesh);
  }
  private glaze(): void {
    const glass = new MeshBasicMaterial({ color: 0x4f9fd8, transparent: true, opacity: 0.12, side: DoubleSide, depthWrite: false });
    for (const [x1, z1, x2, z2] of GLASS) {
      const w = Math.hypot(x2 - x1, z2 - z1);
      const m = new Mesh(new PlaneGeometry(w, 0.95).translate(w / 2, 0.93, 0), glass);
      m.position.set(x1, C, z1);
      m.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      this.scene.add(m);
    }
  }
  private makeKeeper(): void {
    const { all, head, left, right } = this.keeper;
    const part = (to: Object3D, parts: Parameters<typeof forge>[0]) => {
      const m = new Mesh(forge(parts), this.solid);
      m.receiveShadow = true;
      to.add(m);
      return m;
    };
    part(all, robot.body());
    part(head, robot.head());
    part(left, robot.left());
    part(right, robot.right());
    // A glass in one hand, a rag in the other.
    part(left, robot.glass()).position.set(...GLASS_AT);
    head.position.set(0.01, 1.24, 0.01);
    left.position.set(0.27, 1.08, 0);
    right.position.set(-0.27, 1.08, 0);
    all.add(head, left, right);
    // The cloth goes round the glass, on the side the hand with it comes from.
    left.rotation.set(...HOLDS);
    right.rotation.set(...WIPES);
    all.updateMatrixWorld(true);
    const rag = part(all, robot.rag());
    left.localToWorld(rag.position.set(GLASS_AT[0], GLASS_AT[1] + 0.082, GLASS_AT[2]));
    const tips = right.localToWorld(new Vector3(0, -0.16, 0.43)).sub(rag.position);
    rag.rotation.set(HOLDS[0], Math.atan2(-tips.x, -tips.z), 0);
    right.attach(rag);
    all.position.set(-5.35, L, -1.98);
    this.scene.add(all);
  }
  private makeDesk(): void {
    const { desk, solid } = this;
    for (const s of [1, -1]) {
      const m = new Mesh(forge(glove(s)), solid);
      desk.hands.push(m);
      desk.all.add(m);
    }
    desk.thing.material = solid;
    desk.flash = new PointLight(0xffc070, 0, 1.4, 1.5);
    desk.flash.position.set(0, 0.2, 0);
    desk.arm.material = solid;
    desk.arm.geometry = forge(benchArm());
    desk.all.add(desk.thing, desk.flash, desk.arm);
    desk.all.position.set(0, A + 0.79, -1.9);
    this.scene.add(desk.all);
    this.work('handgun');
  }

  /** Somebody else, once there are friends to play with. For now it is only you. */
  join(id: string, kit: Kit, shade: Material, shadeShape: BufferGeometry): Mate {
    const mate = new Mate(kit, shade, shadeShape, this.dice, this.still);
    mate.solid = this.solid;
    this.crew.set(id, mate);
    this.scene.add(mate.body, mate.shadow);
    return mate;
  }
  private taken(but: Mate): Set<PlaceId> {
    return new Set([...this.crew.values()].filter((m) => m !== but).map((m) => m.place));
  }
  /** How far the camera still has to go. */
  private away = 0;
  /** How long nobody has touched anything. */
  private quiet = 0;
  awake(): void {
    this.quiet = 0;
  }
  send(id: string, errand: Errand, quick = false): Promise<void> {
    this.awake();
    const mate = this.crew.get(id);
    return mate ? mate.send(errand, this.taken(mate), quick) : Promise.resolve();
  }

  /** The light aboard, and what is outside, go with the world. */
  show(world: WorldId, sky: Texture | null): void {
    const { sun, lamp } = ORBS[world];
    this.sky.show(world);
    this.sun.color.set(sun);
    for (const { light, own } of this.lamps) light.color.set(own ?? lamp);
    this.scene.environment = sky;
  }
  equip(kit: Kit, owned: ReadonlySet<Piece>): void {
    this.wants = null;
    this.kit = kit;
    this.armoury.stop();
    this.me.carry(kit);
    this.armoury.stock(kit, owned);
    if (this.shot === 'armoury') this.armoury.offer(!this.me.walking);
  }
  /** What the arms are at, and what comes after that. */
  private wants: { kit: Kit; owned: ReadonlySet<Piece>; fresh: Piece | null } | null = null;
  /** An arm brings it. If it is new, nobody has shown you which way up it goes. */
  async bring(what: Piece, kit: Kit, owned: ReadonlySet<Piece>, fresh: boolean): Promise<void> {
    if (this.still || this.me.walking || this.shot !== 'armoury' || !this.kit) return this.equip(kit, owned);
    const more = !!this.wants;
    const wants = (this.wants = { kit, owned, fresh: fresh ? what : null });
    // They finish what they are at first, and then see what else there is.
    if (more) return;
    let all = wants;
    while (all) {
      const [had, { kit: to }]: [Kit, typeof wants] = [this.kit, all];
      const piece: Piece | null = to.melee !== had.melee ? to.melee : to.gun !== had.gun ? to.gun : to.grenades && !had.grenades ? 'grenade' : null;
      // Something was left behind as well, or there is nothing more to do.
      if (!piece) return this.equip(to, all.owned);
      const next: Kit = piece === 'grenade' ? { ...had, grenades: true } : piece === to.melee ? { ...had, melee: to.melee } : { ...had, gun: to.gun };
      this.armoury.stock(had, all.owned);
      this.me.expect(next);
      const done = await this.armoury.bring(piece, next, {
        wait: (ms) => this.wait(ms), grip: (side) => this.me.grip(side), opens: (side) => this.me.release(side), takes: (side) => this.me.lend(side, next),
        closes: (side) => this.me.close(side), clear: (side) => this.me.clear(side),
        gives: () => (piece === 'grenade' ? this.me.carry(next) : this.me.give()),
      });
      // Called off: whoever did that has seen to the rest.
      if (!done || !this.wants) return;
      this.kit = next;
      all = this.wants;
      if (all.kit.melee !== next.melee || all.kit.gun !== next.gun || all.kit.grenades !== next.grenades) continue;
      this.wants = null;
      this.armoury.stock(next, all.owned);
      // The arms have already made enough of a grenade.
      if (all.fresh === piece && piece !== 'grenade') this.me.play(puzzledBy(piece));
      return;
    }
  }
  /** What lies in front of you on the bench. `fitted` is for a new upgrade. */
  work(what: Work, fitted = false): void {
    const { desk } = this;
    // Swapped by hand or by the arm if you are there to see it.
    if ((desk.next ?? desk.what) !== what) {
      if (!desk.all.visible || this.still || !desk.what) {
        this.lay(what);
        Object.assign(desk, { next: null, lift: 0, reach: 1 });
      } else {
        // Halfway down already: whoever holds it takes it up again.
        if (!desk.next && desk.lift === 0) desk.byArm = !this.mine(desk.what);
        desk.next = what;
      }
    }
    if (fitted) desk.lit = 1;
  }
  /** Whether you have it on you. Anything else is fetched by the arm. */
  private mine(what: Work): boolean {
    const { kit } = this;
    return !kit || what in KIT_PARTS || what === kit.melee || what === kit.gun || (what === 'grenade' && !!kit.grenades);
  }
  private lay(what: Work): void {
    const { desk } = this;
    desk.what = what;
    desk.shown = 0;
    const weapon = !(what in KIT_PARTS);
    desk.thing.geometry = weapon ? realWeapon(what as Piece) : kits(what as keyof typeof KIT_PARTS);
    // On its side, except what stands by itself, and the blade of an axe away from you.
    desk.thing.rotation.set(!weapon || what === 'grenade' ? 0 : what === 'axe' ? Math.PI / 2 : -Math.PI / 2, 0, 0);
    desk.thing.geometry.computeBoundingBox();
    const { min, max } = desk.thing.geometry.boundingBox!;
    desk.thing.userData.middle = weapon ? -(min.x + max.x) / 2 : 0;
    desk.thing.userData.size = weapon ? Math.min(1, 0.92 / (max.x - min.x)) : 1;
    this.desk.thing.scale.setScalar(desk.thing.userData.size as number);
    desk.thing.position.set((desk.thing.userData.middle as number) * (desk.thing.userData.size as number), 0.03, (desk.thing.userData.size as number) * (max.x - min.x) > 0.7 ? 0.09 : 0.02);
    desk.thing.updateMatrix();
    desk.high = Math.max(0.01, topOf(desk.thing, 0, -0.1, 0.12));
    desk.back = desk.thing.position.z;
    // Where the right hand takes hold of it on the way: well inside the end of it.
    const hold = Math.min(0.21, ((desk.thing.userData.size as number) * (max.x - min.x)) / 2 * 0.55);
    desk.grip = [hold, Math.max(0.007, topOf(desk.thing, hold)) + 0.03];
    desk.tops = [0.21, -0.24].map((x) => Math.max(0.007, topOf(desk.thing, x)) + 0.03) as [number, number];
  }

  /** The camera goes there and so do you. Done when you are there. */
  async go(to: Exclude<Scene_, 'through'>): Promise<void> {
    if (to !== this.shot) this.away = Infinity;
    if (to !== 'armoury') {
      // Nobody walks off with half of it.
      if (this.wants) this.equip(this.wants.kit, this.wants.owned);
      this.armoury.offer(false);
    }
    // From one close look to another it draws back a little on the way. The bench is right beside the armoury.
    const near = (s: Scene_) => s === 'armoury' || s === 'bench';
    if (to !== this.shot && to !== 'home' && this.shot !== 'home' && !(near(to) && near(this.shot))) this.hop = 1;
    this.shot = to;
    if (this.still) this.cut = true;
    await this.send('me', to === 'home' ? 'waiting' : to, to !== 'home');
    if (this.shot === to && to === 'armoury') this.armoury.offer(true);
  }
  /** Already there. */
  skip(): void {
    this.cut = true;
    this.me.arrive();
  }
  /** Out of the door, once you are at it. */
  async leave(): Promise<void> {
    this.keeper.nod = 1;
    this.shot = 'door';
    this.shut = false;
    this.open = 0.001;
    if (this.still) return;
    await this.wait(420);
    this.shot = 'through';
    await this.wait(560);
  }
  /** Back from a run: `leave` the other way round. Done when the camera is on its way home. */
  async enter(): Promise<void> {
    this.back();
    if (this.still) return;
    this.open = 1;
    this.shot = 'through';
    this.cut = true;
    void this.me.enter(DOOR.x + 1.95, DOOR.z);
    // Whoever picks something in the meantime is taken there instead.
    const on = (shot: Scene_) => this.shot === shot;
    // The camera goes first, or he would walk through it.
    await this.wait(150);
    if (on('through')) this.shot = 'door';
    await this.wait(2100);
    this.shut = true;
    if (!on('door')) return;
    await this.wait(350);
    if (on('door')) this.shot = 'home';
  }
  /** The door is on its way up again. */
  private shut = false;
  /** Back aboard, with the door shut. */
  back(): void {
    this.shut = false;
    this.open = 0;
    this.shot = 'home';
    this.cut = true;
    this.waits = [];
    this.keeper.nod = 1;
    void this.me.send('waiting', this.taken(this.me));
    this.me.arrive();
  }
  private wait(ms: number): Promise<void> {
    return new Promise((done) => this.waits.push({ left: ms / 1000, done }));
  }

  /** What there is to press at a place in the picture, in pixels from its top left corner. */
  under(x: number, y: number): Mark | null {
    return this.marks.pick((x / this.size.w) * 2 - 1, 1 - (y / this.size.h) * 2, this.camera);
  }
  resize(w: number, h: number): void {
    // A room that is made ready behind the ship asks for this as well.
    if (w === this.size.w && h === this.size.h) return;
    this.size = { w, h };
    this.cut = true;
  }

  /** True while something more than breathing is going on. */
  tick(now: number, dt: number): boolean {
    this.clock += dt;
    for (const w of [...this.waits]) if ((w.left -= dt) <= 0) {
      this.waits.splice(this.waits.indexOf(w), 1);
      w.done();
    }
    const all = [...this.crew.values()];
    for (const m of all) {
      m.tick(dt, all.filter((o) => o !== m));
      // Somewhere else after a while.
      if (m.errand === 'waiting' && !m.walking && m.wandered > 2 && !this.still) {
        m.wandered = 0;
        void m.send('waiting', this.taken(m));
      }
    }
    this.quiet += dt;
    if (this.quiet > WAITS && !this.still && this.shot === 'home' && this.me.wait()) this.quiet = -WAITS;
    // Your own hands are at the bench, and the rest of you would be in the way.
    // Not before the camera is nearly there: from anywhere else they would hang in the air.
    const inside = this.shot === 'bench' && !this.me.walking && (this.desk.all.visible || this.away < 0.4);
    // Nor just before that, when you would come right through the camera.
    const close = this.shot === 'bench' && this.away < 0.6 && Math.hypot(this.me.x - this.eye.x, this.me.z - this.eye.z) < 0.75;
    this.me.body.visible = this.me.shadow.visible = !inside && !close;
    if (inside && !this.desk.all.visible) this.sitDown();
    this.desk.all.visible = inside;
    if (inside) this.tickDesk(dt);
    const victim = all.find((m) => m.doing('muddle') !== null);
    const muddled = victim?.doing('muddle') ?? null;
    if (muddled !== null) this.armoury.muddle(muddled, victim!.prank);
    else if (this.muddled) this.armoury.offer(this.shot === 'armoury' && !this.me.walking);
    this.muddled = muddled !== null;
    const moving = this.armoury.tick(this.clock, dt);
    this.marks.tick(dt, this.still);
    this.tickKeeper(dt);
    this.sky.tick(now / 1000);
    this.flames.forEach((s, i) => s.scale.setScalar(1).multiply(new Vector3(4 + Math.sin(this.clock * 31 + i) * 0.25, 2 + Math.sin(this.clock * 23 + i) * 0.12, 1)));
    if (this.shut) this.shut = (this.open = Math.max(0, this.open - dt * 2.6)) > 0;
    else if (this.open && this.open < 1) this.open = Math.min(1, this.open + dt * 3.2);
    this.door.position.y = A - this.open * this.open * (DOOR_TALL * 1.12 + 0.03);
    const going = this.shot === 'door' || this.shot === 'through';
    this.lock.visible = going || this.open > 0;
    this.doorGlow.intensity += ((going ? 15 : 7) - this.doorGlow.intensity) * Math.min(1, dt * 5);
    this.pads.forEach((pad, i) => {
      const [x, z] = PADS[i]!;
      const on = all.some((m) => Math.hypot(m.x - x, m.z - z) < 0.3);
      pad.material.color.lerp(on ? white : dim, Math.min(1, dt * 8));
    });
    return this.film(dt) || moving || this.me.walking || !!this.waits.length;
  }

  private tickKeeper(dt: number): void {
    const { keeper: k } = this;
    k.nod = Math.max(0, k.nod - dt * 0.7);
    const t = this.clock;
    // Watches whoever is near, and otherwise the glass he is wiping. A little late and a little stiff.
    const [dx, dz] = [this.me.x - k.all.position.x, this.me.z - k.all.position.z];
    const near = Math.hypot(dx, dz) < 3.4 && floorAt(this.me.x, this.me.z) > -0.4;
    const goal = near ? Math.max(-1.1, Math.min(1.1, Math.atan2(dx, dz))) : Math.sin(t * 0.23) > 0.75 ? 0.6 : 0.12;
    k.look += Math.sign(goal - k.look) * Math.min(dt * 1.3, Math.abs(goal - k.look));
    k.head.rotation.set(near ? 0.04 : 0.3, k.look, 0.03 + Math.sin(t * 0.6) * 0.03);
    if (k.nod > 0) k.head.rotation.x += Math.max(0, Math.sin((1 - k.nod) * Math.PI * 3)) * 0.35;
    const wipe = this.still || Math.sin(t * 0.31) < -0.55 ? 0 : 1;
    // Small rounds, so that the cloth stays on the glass. Both arms sway as one.
    const sway = Math.sin(t * 0.8) * 0.03;
    k.right.rotation.set(WIPES[0] + sway + Math.sin(t * 5) * 0.018 * wipe, WIPES[1] + Math.cos(t * 5) * 0.022 * wipe, 0);
    k.left.rotation.set(HOLDS[0] + sway, HOLDS[1], 0);
    k.all.position.y = L + (this.still ? 0 : Math.sin(t * 1.1) * 0.006);
    k.all.rotation.y = k.look * 0.25;
  }

  /** The bench is still empty: you put down what you have on you, and the arm brings anything else. */
  private sitDown(): void {
    const { desk } = this;
    if (this.still || !desk.what) return;
    desk.byArm = !this.mine(desk.what);
    Object.assign(desk, { come: 1, aside: 1, lift: 1, reach: desk.byArm ? 0 : 1 });
  }
  /** Turns the thing over, thinks, and puts it down again. */
  private tickDesk(dt: number): void {
    const { desk } = this;
    desk.shown += dt;
    desk.lit = Math.max(0, desk.lit - dt * 0.8);
    const t = this.still ? 0 : this.clock;
    const step = (v: number, to: number, a: number) => v + Math.sign(to - v) * Math.min(Math.abs(to - v), dt * a);
    const first = desk.come > 0;
    desk.come = step(desk.come, 0, 1.5);
    // The left hand is out of the way before anything is taken up or put down, and comes back once it lies there.
    desk.aside = step(desk.aside, desk.next || desk.lift > 0.03 ? 1 : 0, desk.next ? 6 : 2.6);
    if (desk.next && desk.byArm && desk.reach > 0) desk.reach = step(desk.reach, 0, 2.6);
    else if (desk.next && desk.lift < 1) desk.lift = desk.aside < 0.8 ? desk.lift : step(desk.lift, 1, desk.byArm ? 3 : 4);
    else if (desk.next) {
      desk.byArm = !this.mine(desk.next);
      this.lay(desk.next);
      desk.next = null;
      desk.reach = desk.byArm ? 0 : 1;
    } else if (desk.lift > 0) desk.lift = desk.byArm && desk.aside < 0.8 ? desk.lift : step(desk.lift, 0, first ? 1.7 : 2.6);
    else desk.reach = step(desk.reach, 1, 2.2);
    const smooth = (v: number) => v * v * (3 - 2 * v);
    const up = smooth(desk.lift);
    const away = smooth(desk.reach);
    const [byArm, byHand] = desk.byArm ? [up, 0] : [0, up];
    const busy = desk.lit > 0 && !desk.next && desk.lift === 0 ? 1 : 0;
    // Every now and then one hand runs along it. Nothing leaves the bench.
    const k = this.still || busy || up || !away ? 0 : Math.max(0, Math.sin(t * 0.55)) ** 4 * away;
    // By hand it goes back to where you wear it, below and beside you. The arm takes it up.
    const [gx, gy, gz] = [byHand * 0.34, byHand * 0.1 + Math.sin(byHand * Math.PI) * 0.09 + byArm * 0.75, byHand * 0.62 - byArm * 0.2];
    const middle = (desk.thing.userData.middle as number) * (desk.thing.userData.size as number);
    desk.thing.position.set(middle + gx, 0.03 + gy, desk.back + gz);
    desk.arm.visible = desk.byArm && (away < 1 || up > 0);
    desk.arm.position.set(gx, 0.002 + desk.high + gy + away * 1.05, desk.back * 0.4 + gz - away * 0.22);
    // Out of the way while the arm is at it, and nothing to rest on while the bench is empty.
    const clear = desk.byArm ? 1 - away : 0;
    const low = (top: number) => 0.035 + (top - 0.035) * (1 - Math.max(clear, up));
    const [right, left] = desk.hands as [Mesh, Mesh];
    // From below and beside you.
    const [far, farR] = [smooth(desk.come), desk.byArm ? smooth(desk.come) : 0];
    // Around it while it is on the move, and beside it after that.
    const holds = Math.min(1, byHand * 12);
    const [hx, hy] = [0.24 + (desk.grip[0] + 0.03 - 0.24) * holds, desk.tops[0] + (desk.grip[1] - desk.tops[0]) * holds];
    const wasRight = spare.copy(right.position);
    right.position.set(hx - busy * 0.08 - k * 0.09 + gx + clear * 0.13, (desk.byArm ? low(desk.tops[0]) : hy + gy) + Math.abs(Math.sin(t * 22)) * 0.02 * busy, 0.14 + (desk.byArm ? 0 : gz) + clear * 0.1);
    // Out of the way of the arm as well, just as the other one.
    const offR = desk.byArm ? smooth(desk.aside) : 0;
    right.position.add(drift.set(farR * 0.2 + offR * 0.34, farR * 0.05 + Math.sin(offR * Math.PI) * 0.06, farR * 0.62 + offR * 0.2));
    if (desk.byArm && !first && dt < 0.2) right.position.lerpVectors(wasRight, drift.copy(right.position), 1 - Math.exp(-dt * 16));
    right.rotation.set(0, 0.35 + Math.sin(t * 1.7) * 0.04 + busy * Math.sin(t * 22) * 0.15 + k * 0.25, 0);
    left.position.set(-0.24 - clear * 0.13, low(desk.tops[1]), 0.15 + clear * 0.1);
    // Round the end of whatever lies there, and over it.
    const off = smooth(desk.aside);
    left.position.add(drift.set(-far * 0.2 - off * 0.36, far * 0.05 + Math.sin(off * Math.PI) * 0.06, far * 0.62 + off * 0.16));
    left.rotation.set(0, -0.35 + Math.sin(t * 1.3 + 1) * 0.04, 0);
    desk.flash!.intensity = busy ? (0.4 + 0.6 * Math.abs(Math.sin(t * 40))) * 5 * desk.lit : 0;
  }

  /** Moves the camera to where the shot wants it. */
  private film(dt: number): boolean {
    const { camera, eye, target, aim, size } = this;
    const shot = SHOTS[this.shot];
    const { w, h } = size;
    const wide = w / h;
    const tall = wide < 0.9;
    const [tx, ty, tz] = shot.to;
    goal.set(...shot.from);
    look.set(tx, ty, tz);
    if (this.hop > 0 && !this.cut) {
      const k = Math.min(1, this.hop * 1.6);
      const back = k * k * (3 - 2 * k) * 0.55;
      goal.lerp(drift.set(...SHOTS.home.from), back);
      look.lerp(drift.set(...SHOTS.home.to), back * 0.6);
      this.hop = Math.max(0, this.hop - dt / 1.1);
    }
    if (this.shot === 'home') {
      // On a tall screen the whole ship would be tiny, so it stays with you.
      if (tall) {
        look.set(this.me.x * 0.9, floorAt(this.me.x, this.me.z) + 0.55, this.me.z * 0.5);
        goal.set(look.x - 1.4, look.y + 3.3, look.z + 6.6);
      } else if (wide < 1.7) goal.sub(look).multiplyScalar(1.7 / Math.max(1.1, wide)).add(look);
      if (!this.still) goal.add(drift.set(Math.sin(this.clock * 0.11) * 0.7, Math.sin(this.clock * 0.17) * 0.2, Math.cos(this.clock * 0.13) * 0.35));
    } else {
      if (tall && shot.back) goal.sub(look).multiplyScalar(1 + shot.back).add(look);
      if (!this.still) goal.add(drift.set(Math.sin(this.clock * 0.3) * 0.03, Math.sin(this.clock * 0.41) * 0.02, 0));
    }
    let fov = tall ? shot.fov + 6 : shot.fov;
    let [ax, ay] = (tall ? shot.tall : shot.aim) ?? [0, 0];
    if (tall && OPEN.has(this.shot)) {
      // The narrower the screen, the higher whatever is open starts. The ship moves up with it, and gets smaller to fit in above it.
      const less = Math.max(1, SEEN.fits / wide);
      fov = (Math.atan(Math.tan((fov * Math.PI) / 360) * less) * 360) / Math.PI;
      const above = SEEN.most - (0.5 + ay / 2);
      ay = 2 * (Math.min(SEEN.most, SEEN.wide * wide) - above / less) - 1;
    }
    const k = this.cut ? 1 : 1 - Math.exp(-dt * (this.shot === 'through' ? 7 : 3.4));
    this.cut = false;
    const far = eye.distanceTo(goal);
    this.away = far * (1 - k);
    eye.lerp(goal, k);
    target.lerp(look, k);
    aim.fov += (fov - aim.fov) * k;
    aim.x += (ax - aim.x) * k;
    aim.y += (ay - aim.y) * k;
    camera.position.copy(eye);
    camera.fov = aim.fov;
    camera.aspect = wide;
    camera.setViewOffset(w, h, (-aim.x * w) / 2, (-aim.y * h) / 2, w, h);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    return far > 0.35 || k === 1;
  }
}
const [goal, look, drift, spare] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const dim = new Color(0x4a3a22);
const made = new Map<string, BufferGeometry>();
const kits = (what: keyof typeof KIT_PARTS): BufferGeometry => made.get(what) ?? made.set(what, forge(KIT_PARTS[what]())).get(what)!;
/** How high something on the bench is where a hand rests at `x`, so that the hand lies on it and not in it. */
function topOf(thing: Mesh<BufferGeometry, Material>, x: number, z1 = 0.01, z2 = 0.24): number {
  const [at, order] = [thing.geometry.getAttribute('position'), thing.geometry.index];
  const [a, b, c, v] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  let top = 0;
  for (let i = 0; i < (order ?? at).count; i += 3) {
    [a, b, c].forEach((p, k) => p.fromBufferAttribute(at, order ? order.getX(i + k) : i + k).applyMatrix4(thing.matrix));
    // Barrels are long and have corners only at their ends, so all along their sides.
    for (let j = 0; j <= 8; j++) for (let k = 0; k <= 8 - j; k++) {
      v.set(0, 0, 0).addScaledVector(a, j / 8).addScaledVector(b, k / 8).addScaledVector(c, 1 - (j + k) / 8);
      if (v.y > top && Math.abs(v.x - x) < 0.1 && v.z > z1 && v.z < z2) top = v.y;
    }
  }
  return top;
}
