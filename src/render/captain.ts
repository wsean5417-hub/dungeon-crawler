/** The Captain: he went down with his ship, and neither of them stayed down. The bow is his chest, the sail his cape, and one arm hauls the anchor. */
import { Matrix4, Quaternion, TorusGeometry, Vector3 } from 'three';
import { both, loft, paint, range, type Ring, sheet, slab, step, tube } from './clay';
import type { Foe } from './foes';
import { fist, HEAD, head, mop, neck, sleeve } from './folk';
import { ball, forge, glow, held, move, type Part, pin, type Stuff, taper, V } from './real';

const IRON: Stuff = ['#34363a', 0.45, 0.85, 0, 0.5];
const BRASS: Stuff = ['#c08c3c', 0.3, 0.95, 0, 0.3];
const RUST: Stuff = ['#fff', 0.55, 0.75, 0, 0.9];
const OAK: Stuff = ['#6b4526', 0.72, 0, 0, 1];
const DARK_OAK: Stuff = ['#3a261a', 0.72, 0, 0, 1];
const ROPE: Stuff = ['#a3834f', 0.9, 0, 0, 1];
const BLADE: Stuff = ['#9aa0a4', 0.32, 0.9, 0, 0.3];
/** Everything on the ship was drawn larger. */
const K = 0.54;

const rusty = (g: ReturnType<typeof tube>) => paint(g, '#4a4d52', ['#7a3d1e', (p) => 0.9 * step(0.1, 0.8, Math.sin(p.x * 9 + 1) * Math.sin(p.y * 7) * Math.sin(p.z * 8 + 2) + 0.2)]);
const grow = (parts: Part[], by: number) => move(parts, new Matrix4().makeScale(by, by, by));
const along = (at: Vector3, way: Vector3): Matrix4 => {
  const x = way.clone().normalize();
  const y = V(0, 1, 0).addScaledVector(x, -x.y).normalize();
  return new Matrix4().makeBasis(x, y, x.clone().cross(y)).setPosition(at);
};
const hoop = (x: number, y: number, z: number, r: number, tall: number, sides = 14): Part => [loft([[x, y - tall / 2, z, r], [x, y + tall / 2, z, r]], { sides, fine: 1, ends: 'flat' }), IRON];

/** One link, lying along x: `r` is half as wide as it is. */
export const link = (r: number, sides = 8) => new TorusGeometry(r, r * 0.32, 5, sides).scale(1.45, 1, 1);
/** How far apart they are. */
export const LINK = 2 * (1.45 - 0.32) * 0.98;
const turnTo = (way: Vector3, i: number) => new Quaternion().setFromUnitVectors(V(1, 0, 0), way).multiply(new Quaternion().setFromAxisAngle(V(1, 0, 0), i % 2 ? Math.PI / 2 + 0.25 : 0.25));
export const linkAt = (a: Vector3, b: Vector3, i: number, size = 1) => new Matrix4().compose(a.clone().lerp(b, 0.5), turnTo(b.clone().sub(a).normalize(), i), V(size, size, size));
const chain = (points: Vector3[], r: number): Part[] => {
  // Evenly spaced along the line.
  const spots = [points[0]!.clone()];
  let left = LINK * r;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!.clone(), points[i]!];
    let far = a.distanceTo(b);
    while (far >= left) { a.lerp(b, left / far); spots.push(a.clone()); far = a.distanceTo(b); left = LINK * r; }
    left -= far;
  }
  return spots.slice(1).map((b, i): Part => [link(r).applyMatrix4(linkAt(spots[i]!, b, i)), IRON]);
};

/** Stands on its crown with the ring on top, arms along z. 1.56 high. */
const RING = 1.56;
const anchor = (): Part[] => [
  [rusty(loft([[0, 0.06, 0, 0.1, 0.085], [0, 0.2, 0, 0.085, 0.075], [0, 0.7, 0, 0.062, 0.058], [0, 1.24, 0, 0.056, 0.052], [0, 1.4, 0, 0.066, 0.05]], { sides: 9, fine: 3 })), RUST],
  ...both((s): Part[] => [
    [rusty(loft([[0, 0.085, 0, 0.09, 0.08], [0, 0.1, 0.18 * s, 0.088, 0.075], [0, 0.21, 0.4 * s, 0.07, 0.062], [0, 0.4, 0.55 * s, 0.05, 0.045], [0, 0.6, 0.6 * s, 0.012, 0.012]], { sides: 9, fine: 3 })), RUST],
    // The palms, which are what goes round you.
    [rusty(sheet((u, v) => { const k = (v - 0.5) * 2; const w = 0.17 * Math.sin(Math.PI * (0.12 + 0.88 * u)) ** 0.7; return V(k * w, 0.27 + u * 0.36, (0.39 + 0.17 * Math.sin(u * 1.7) - 0.03 * (1 - k * k)) * s); }, 6, 3, 0.035)), RUST],
  ]),
  // The stock, of oak with iron hoops.
  [loft([[-0.46, 1.2, 0, 0.045], [-0.2, 1.2, 0, 0.072], [0, 1.2, 0, 0.085], [0.2, 1.2, 0, 0.072], [0.46, 1.2, 0, 0.045]], { sides: 9, fine: 3, ends: 'flat' }), OAK],
  ...[-0.36, -0.13, 0.13, 0.36].map((x): Part => [loft([[x - 0.022, 1.2, 0, 0.088 - Math.abs(x) * 0.07], [x + 0.022, 1.2, 0, 0.088 - Math.abs(x) * 0.07]], { sides: 10, fine: 1, ends: 'flat' }), IRON]),
  [new TorusGeometry(0.105, 0.028, 6, 16).translate(0, 1.47, 0), IRON],
];

/** Where the hand of the winch arm is, and the axe. */
export const WINCH = V(0.13, 0.75, 0.47);
const AXE = V(0.2, 0.68, -0.5);
/** From the hand to the wheel at the end of the boom. */
export const BOOM = V(0.44, 0.035, 0);
export const ANCHOR = 0.33;

const once = <T>(make: () => T) => { let made: T | undefined; return () => (made ??= make()); };
/** By themselves, for when he throws them: the anchor with its ring in the middle, a link, and what his ship fires. */
export const anchorShape = once(() => forge(move(anchor(), new Matrix4().makeTranslation(0, -RING, 0))));
export const linkShape = once(() => forge([[link(1, 10), IRON]]));
export const shotShape = once(() => forge([[ball(0.15, 0, 0, 0, [1, 1, 1], 14), IRON]]));

/** Without his anchor while it is out. */
function captain(armed: boolean): Part[] {
  // The bows: a keel in front, boards lapped over each other, and a rail round the top.
  const [low, high] = [0.41, 1.04];
  const half = (y: number, a: number) => {
    const t = (y - low) / (high - low);
    const wide = 0.195 + 0.215 * Math.sin(Math.min(1, t * 1.05) * 1.45);
    const deep = 0.16 + 0.19 * t;
    const c = Math.cos(a);
    return V(c > 0 ? deep * c ** 0.75 * 1.05 + 0.05 * t * c ** 6 : -0.195 * Math.abs(c) ** 0.7, y, Math.sin(a) * wide * (c > 0 ? 1 - 0.22 * c : 1));
  };
  const lap = 8;
  const hull = sheet((u, v) => { const p = half(low + v * (high - low), u * Math.PI * 2); const k = 1 + 0.05 * (1 - ((v * lap) % 1)); return V(p.x * k, p.y, p.z * k); }, 24, 32, 0.018);
  paint(hull, '#6f4a2b', ['#4a2f1c', (p) => (Math.floor(((p.y - low) / (high - low)) * lap) % 2 ? 0.75 : 0)], ['#2f5a4c', (p) => 0.8 * step(0.7, 0.44, p.y)], ['#9a2a1e', (p) => (p.y > 0.9 && p.y < 0.975 ? 0.9 : 0)]);
  const out = (y: number, a: number, more: number, drop = -0.15) => { const n = V(Math.cos(a), drop, Math.sin(a)).normalize(); return along(half(y, a).addScaledVector(n, more), n); };
  const ship: Part[] = [
    [hull, ['#fff', 0.75, 0, 0, 1]],
    [loft([[0, low, 0, 0.195, 0.16], [0, low + 0.02, 0, 0.2, 0.17]], { sides: 18, fine: 1, ends: 'flat' }), DARK_OAK],
    [loft([[0.01, 0.985, 0, 0.385, 0.25], [0.01, 1.0, 0, 0.385, 0.25]], { sides: 20, fine: 1, ends: 'flat' }), OAK],
    [tube([V(0.15, 0.39, 0), V(0.235, 0.52, 0), V(0.32, 0.72, 0), V(0.405, 0.94, 0), V(0.455, 1.07, 0), V(0.445, 1.14, 0), V(0.39, 1.13, 0)], 0.032, 0.024, 9), DARK_OAK],
    [tube(range(29).map((i) => { const p = half(high, (i / 28) * Math.PI * 2); return V(p.x * 1.04, 1.045, p.z * 1.04); }), 0.026, 0.026, 7, 1), DARK_OAK],
    // Shot away on one side, and the lamp is still lit in there.
    ...move(grow([[ball(0.17, 0, 0, 0, [0.22, 1, 1.15], 14), ['#090504', 1, 0, 0, 0]], [ball(0.075, 0.03, -0.02, 0, [0.6, 1.2, 1], 10), glow('#1fd88c', 3)],
      ...range(9).map((i): Part => { const b = i * 0.698 + 0.2; return [slab(0.05, 0.13 + 0.06 * ((i * 7) % 5) / 5, 0.055, 0.02, 0, 0, 0.008).rotateX(-b + 0.35 * Math.sin(i * 5)).translate(0, Math.cos(b) * 0.185, Math.sin(b) * 0.21), i % 2 ? OAK : DARK_OAK]; })], K * 0.86), out(0.72, -0.66, 0.012)),
    // A patch, nailed on by somebody in a hurry.
    ...move(grow([-1, 0, 1].flatMap((i): Part[] => [[slab(0.04, 0.09, 0.4 - Math.abs(i) * 0.05, 0, i * 0.098, i * 0.02, 0.01).rotateX(0.18), ['#9a7142', 0.75, 0, 0, 0.9]], ...both((s): Part[] => [[ball(0.016, 0.022, i * 0.098 - 0.028 * s, 0.14 * s, [1, 1, 1], 6), IRON]])]), K * 0.8), out(0.74, 0.72, 0.03, -0.2)),
    ...range(13).map((i): Part => { const a = -2.4 + ((i * 1.93) % 4.8); const y = 0.45 + ((i * 0.37) % 1) * 0.2; const p = half(y, a); const r = 0.012 + ((i * 5) % 7) * 0.0018; return [taper(p.clone(), p.clone().addScaledVector(V(Math.cos(a), 0, Math.sin(a)), 0.024 + r), r * 1.35, r * 0.6, 6), ['#c9c2a8', 0.8, 0, 0, 1]]; }),
    ...both((s): Part[] => [[ball(0.12, 0, 1.055, 0.375 * s, [1.05, 0.75, 1], 14), DARK_OAK]]),
    // The collar of his coat comes up out of the deck, lace and all.
    [loft([[0.01, 0.97, 0, 0.29, 0.2], [0.03, 1.07, 0, 0.25, 0.185], [0.07, 1.15, 0, 0.16, 0.14], [0.08, 1.2, 0, 0.125, 0.115]], { sides: 18, fine: 3, ends: 'flat', shape: (a, t) => 1 + 0.03 * Math.sin(a * 7 + t * 4) }), ['#2a4a50', 0.85, 0, 0, 1]],
    [loft(range(17).map((i): Ring => { const a = (i / 16) * Math.PI * 2; return [0.08 + Math.cos(a) * 0.115, 1.185 + 0.01 * Math.sin(a * 9), Math.sin(a) * 0.125, 0.026, 0.028]; }), { sides: 7, fine: 2 }), ['#c9c3a4', 0.9, 0, 0, 1]],
  ];
  // The mast grows out of his back, and what is left of the sail is his cape.
  const mast = (t: number) => V(-0.15 - 0.15 * t, 0.86 + 1.06 * t, 0);
  const yard = mast(0.72).add(V(0.05, 0, 0));
  const sail = sheet((u, v) => {
    const k = (u - 0.5) * 2;
    const tear = 0.055 * Math.sin(u * 37) * Math.cos(u * 17) + 0.05 * Math.abs(Math.sin(u * 9 + 1));
    return V(yard.x - 0.035 - 0.085 * Math.sin(v * 2.6) * (1 - 0.4 * k * k) + 0.022 * Math.sin(u * 19) * v + 0.03 * v, yard.y - 0.015 - v * (0.86 - 0.05 * Math.abs(k) - tear), k * (0.47 - 0.05 * v) + 0.014 * Math.sin(v * 9));
  }, 26, 11, 0.012);
  ship.push([taper(mast(0), mast(1), 0.05, 0.03, 10), OAK], [ball(0.042, ...(mast(1.01).toArray() as [number, number, number]), [1, 1, 1], 10), BRASS],
    [taper(V(yard.x, yard.y, -0.52), V(yard.x, yard.y, 0.52), 0.026, 0.026, 8), DARK_OAK],
    ...[-0.03, 0.03].map((z): Part => [tube(range(9).map((i) => { const a = (i / 8) * Math.PI * 2; return V(yard.x - 0.025 + Math.cos(a) * 0.066, yard.y + Math.sin(a) * 0.046, z); }), 0.01, 0.01, 5, 1), ROPE]),
    [paint(sail, '#c4b797', ['#6d6249', (p) => 0.6 * step(1.0, 0.62, p.y) + 0.35 * Math.max(0, Math.sin(p.z * 18))], ['#8a2a22', (p) => (Math.abs(((p.z + 3) % 0.27) - 0.135) < 0.04 ? 0.8 : 0)]), ['#fff', 0.92, 0, 0, 0.7]],
    ...both((s): Part[] => [[taper(V(yard.x, yard.y, 0.5 * s), V(-0.03, 1.13, 0.4 * s), 0.007, 0.007, 5), ROPE], [taper(V(yard.x, yard.y, 0.5 * s), mast(0.97), 0.006, 0.006, 5), ROPE]]));
  pin(ship, V(0, 0.95, 0));

  // Two thick timbers with iron boots.
  const legs = both((s): Part[] => [
    [loft([[-0.005, 0.66, 0.095 * s, 0.085], [0.02, 0.5, 0.115 * s, 0.084], [0.035, 0.4, 0.125 * s, 0.078], [0.012, 0.25, 0.135 * s, 0.068], [-0.01, 0.1, 0.14 * s, 0.062]], { sides: 11, fine: 3, shape: (a) => 1 + 0.05 * Math.sin(a * 6) }), DARK_OAK],
    hoop(0.022, 0.285, 0.133 * s, 0.079, 0.026),
    [loft([[-0.01, 0.02, 0.142 * s, 0.075], [-0.01, 0.1, 0.142 * s, 0.07], [-0.005, 0.175, 0.14 * s, 0.08]], { sides: 13, fine: 2, ends: 'flat' }), ['#241c18', 0.45, 0, 0, 0.6]],
    [loft([[-0.05, 0.036, 0.142 * s, 0.052, 0.036], [0.05, 0.052, 0.148 * s, 0.066, 0.05], [0.14, 0.04, 0.156 * s, 0.062, 0.039], [0.185, 0.032, 0.16 * s, 0.036, 0.028]], { sides: 12, fine: 3 }), ['#241c18', 0.45, 0, 0, 0.6]],
    [slab(0.06, 0.018, 0.088, 0.078, 0.1, 0.15 * s, 0.006), BRASS],
  ]);

  // His own old head, with a beard of rope and a green light behind the eyes.
  const hair = '#6f7f6a';
  const felt: Stuff = ['#1f2a2c', 0.85, 0, 0, 1.1];
  const brim = (a: number, v: number) => { const c = Math.abs(Math.sin(a)); return V(Math.cos(a) * (0.125 + 0.035 * v), 1.41 + v * (0.115 + 0.05 * (1 - c)) - 0.09 * v * c ** 6, Math.sin(a) * (0.13 + v * 0.25)); };
  const face: Part[] = [
    ...head({ skin: '#93a38c', hair, jaw: 1.35, nose: 2.0, gaunt: 1.5, angry: 1.7, eyes: '#22d884', lids: '#2c3a30', snarl: true }), mop(hair, 0.08, 2),
    ...range(11).map((i): Part => { const k = (i - 5) / 5; const long = 0.25 - 0.09 * Math.abs(k) + 0.05 * Math.sin(i * 5); const z = k * 0.085; const x = 0.115 - 0.06 * k * k; return [loft([[x, 1.262 + 0.03 * k * k, z, 0.023], [x + 0.045, 1.2, z * 1.15, 0.022], [x + 0.055, 1.2 - long * 0.5, z * 1.4, 0.019], [x + 0.04 + 0.02 * Math.sin(i * 3), 1.2 - long, z * 1.5 + 0.02 * Math.sin(i * 7), 0.015]], { sides: 7, fine: 4, shape: (a, t) => 1 + 0.18 * Math.sin(t * 50 + a) }), i % 3 ? ['#a08a5c', 0.9, 0, 0, 0.8] : ['#7d7a50', 0.9, 0, 0, 0.8]]; }),
    // A hat that has been to the bottom, worn broadside on, with a starfish where the feather was.
    [sheet((u, v) => brim(u * Math.PI * 2, v), 34, 4, 0.018), felt],
    [tube(range(33).map((i) => brim((i / 32) * Math.PI * 2, 1)), 0.0125, 0.0125, 5, 1), ['#8a8a5a', 0.5, 0.7, 0, 0.8]],
    [loft([[0, 1.4, 0, 0.12, 0.12], [0, 1.5, 0, 0.12, 0.115], [0, 1.57, 0, 0.05, 0.05]], { sides: 15, fine: 3 }), felt],
    ...range(5).map((i): Part => [taper(V(0.158, 1.49, 0), V(0.162, 1.49 + Math.cos(i * 1.257) * 0.055, Math.sin(i * 1.257) * 0.055), 0.024, 0.007, 6), ['#c4552e', 0.7, 0, 0, 1]]),
  ];
  const by = 1.14;
  const skull = pin(move(face, new Matrix4().makeScale(by, by, by).setPosition(0.08 - HEAD.x * (by - 1), 0.03 - HEAD.y * (by - 1), 0)), HEAD);

  // One arm is a crane: a drum full of chain on the back of the hand, a boom, and the anchor hanging from it.
  const green: Stuff = ['#93a38c', 0.55, 0, 0, 0.8];
  const cloth: Stuff = ['#2a4a50', 0.85, 0, 0, 1];
  const [elbowR, elbowL] = [V(-0.04, 0.86, 0.545), V(0.02, 0.84, -0.56)];
  const drum = V(WINCH.x + 0.05, WINCH.y + 0.115, WINCH.z);
  const tip = WINCH.clone().add(BOOM);
  const crane = pin([
    [slab(0.52, 0.062, 0.06, WINCH.x + 0.2, WINCH.y - 0.005, WINCH.z, 0.014), OAK],
    ...[-0.02, 0.21, 0.39].map((x): Part => [slab(0.03, 0.074, 0.072, WINCH.x + x, WINCH.y - 0.005, WINCH.z, 0.008), IRON]),
    // Its cuff, which goes over his whole hand.
    [loft([[WINCH.x - 0.1, WINCH.y + 0.012, WINCH.z + 0.006, 0.058], [WINCH.x - 0.06, WINCH.y + 0.006, WINCH.z + 0.003, 0.066], [WINCH.x + 0.01, WINCH.y, WINCH.z, 0.06]], { sides: 12, fine: 2, ends: 'flat' }), IRON],
    ...both((s): Part[] => [[slab(0.075, 0.13, 0.018, drum.x, drum.y - 0.06, drum.z + 0.075 * s, 0.008), IRON], [new TorusGeometry(0.094, 0.0125, 6, 18).translate(drum.x, drum.y, drum.z + 0.06 * s), IRON]]),
    [taper(V(drum.x, drum.y, drum.z - 0.1), V(drum.x, drum.y, drum.z + 0.12), 0.017, 0.017, 8), IRON], [taper(V(drum.x, drum.y, drum.z - 0.055), V(drum.x, drum.y, drum.z + 0.055), 0.058, 0.058, 12), OAK],
    ...chain(range(22).map((i) => { const a = i * 0.62; return V(drum.x + Math.cos(a) * 0.08, drum.y + Math.sin(a) * 0.08, drum.z - 0.04 + (i / 21) * 0.08); }), 0.024),
    // The crank turns on the outside.
    [taper(V(drum.x, drum.y, drum.z + 0.115), V(drum.x - 0.05, drum.y + 0.085, drum.z + 0.115), 0.013, 0.012, 7), IRON],
    [taper(V(drum.x - 0.05, drum.y + 0.085, drum.z + 0.105), V(drum.x - 0.05, drum.y + 0.085, drum.z + 0.18), 0.016, 0.016, 7), OAK],
    [new TorusGeometry(0.042, 0.015, 6, 16).translate(tip.x, tip.y, tip.z), IRON], [taper(V(tip.x, tip.y, tip.z - 0.034), V(tip.x, tip.y, tip.z + 0.034), 0.016, 0.016, 8), BRASS],
    ...chain([V(drum.x + 0.02, drum.y + 0.09, drum.z), V(drum.x + 0.19, drum.y + 0.02, drum.z), V(tip.x - 0.03, tip.y + 0.052, tip.z), V(tip.x + 0.02, tip.y + 0.05, tip.z)], 0.024),
  ], WINCH);
  // The last links go where the anchor goes.
  const hung = held(!armed ? [[ball(0.01, 0, 0, 0, [1, 1, 1], 5), IRON]] : move([
    ...chain([V(BOOM.x + 0.02, BOOM.y + 0.05, 0), V(BOOM.x + 0.055, BOOM.y + 0.01, 0), V(BOOM.x + 0.058, BOOM.y - 0.1, 0)], 0.024),
    ...move(anchor(), new Matrix4().makeRotationY(1.2).scale(V(ANCHOR, ANCHOR, ANCHOR)).setPosition(BOOM.x + 0.058, BOOM.y - 0.09 - RING * ANCHOR, 0)),
  ], new Matrix4()), new Matrix4().setPosition(WINCH));

  const axe = held([
    [taper(V(-0.36, 0, 0), V(0.56, 0, 0), 0.021, 0.0185, 8), OAK],
    [slab(0.12, 0.076, 0.065, 0.43, 0, 0, 0.01), IRON],
    [loft([[0.43, -0.027, 0, 0.05, 0.024], [0.42, -0.11, 0, 0.066, 0.016], [0.4, -0.195, 0, 0.12, 0.003]], { sides: 10, fine: 3 }), BLADE],
    [taper(V(0.43, 0.03, 0), V(0.445, 0.13, 0), 0.025, 0.004, 6), BLADE],
  ], new Matrix4().makeRotationZ(Math.PI / 2 - 0.1).setPosition(AXE), 'Captain’s axe');
  return [
    ...ship, ...legs, ...skull, pin([neck('#8a9a86', 1.7)], V(0.05, 1.1, 0))[0]!,
    ...sleeve(V(0, 1.03, 0.385), elbowR, V(WINCH.x - 0.09, WINCH.y + 0.012, WINCH.z + 0.006), cloth, { size: 1.12 }), ...crane, ...hung,
    ...sleeve(V(0, 1.03, -0.385), elbowL, V(AXE.x - 0.075, AXE.y + 0.03, AXE.z - 0.005), cloth, { size: 1.12 }), ...fist(AXE, V(-0.1, 1, 0), elbowL, green, 1.3), ...axe,
  ];
}

export const captains: Record<string, Foe> = { captain: { build: 'huge', size: 1.5, bulk: 1.6, looks: [() => captain(true), () => captain(false)] } };
