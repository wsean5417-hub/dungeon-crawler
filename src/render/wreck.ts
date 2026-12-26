/** What an explosion leaves of things: the same shape, broken off along a ragged line, black round the break. */
import { BufferAttribute, BufferGeometry, Color } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dice } from '../engine/random';
import { forge, type Part, plain } from './real';

type Point = { p: number[]; n: number[]; c: number[]; s: number[]; over: number };
const SIDES = 40;
const CHAR = new Color('#0e0b09');
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i]! - v) * t);

/** `line` is how high it still stands at a point, and `soot` how far down from there it is black. A heap has no sides left. */
export function brokenOff(whole: BufferGeometry, line: (x: number, z: number) => number, soot: number, seed: number, bits: number, heap = false): BufferGeometry {
  const roll = dice(seed);
  const get = (name: string) => whole.getAttribute(name);
  const [position, normal, color, surface] = ['position', 'normal', 'color', 'surface'].map(get) as [BufferAttribute, BufferAttribute, BufferAttribute, BufferAttribute];
  const read = (a: BufferAttribute, i: number) => Array.from({ length: a.itemSize }, (_, k) => a.array[i * a.itemSize + k]!);
  const point = (i: number): Point => {
    const p = read(position, i);
    return { p, n: read(normal, i), c: read(color, i), s: read(surface, i), over: p[1]! - line(p[0]!, p[2]!) };
  };
  const kept: Point[] = [];
  const colours: string[] = [];
  /** How far out it is broken, all the way round. */
  const rim = new Float32Array(SIDES);
  const index = whole.index!;
  for (let i = 0; i < index.count; i += 3) {
    const corners = [0, 1, 2].map((k) => point(index.getX(i + k)));
    if (corners.every((c) => c.over > 0)) {
      if (i % 5 === 0 && corners[0]!.s[2]! === 0) colours.push(`#${new Color().fromArray(corners[0]!.c).getHexString()}`);
      continue;
    }
    if (corners.every((c) => c.over <= 0)) {
      kept.push(...corners);
      continue;
    }
    // Cut across: keep what is under the line.
    const under: Point[] = [];
    const cut: Point[] = [];
    corners.forEach((a, k) => {
      const b = corners[(k + 1) % 3]!;
      if (a.over <= 0) under.push(a);
      if (a.over > 0 === b.over > 0) return;
      const t = a.over / (a.over - b.over);
      const at: Point = { p: mix(a.p, b.p, t), n: mix(a.n, b.n, t), c: mix(a.c, b.c, t), s: mix(a.s, b.s, t), over: 0 };
      under.push(at);
      cut.push(at);
    });
    for (let k = 2; k < under.length; k++) kept.push(under[0]!, under[k - 1]!, under[k]!);
    for (let t = 0; t <= 8; t++) {
      const [x, , z] = mix(cut[0]!.p, cut[1]!.p, t / 8) as [number, number, number];
      const side = Math.round((Math.atan2(z, x) / (Math.PI * 2) + 1) * SIDES) % SIDES;
      rim[side] = Math.max(rim[side]!, Math.hypot(x, z));
    }
  }
  const shell = new BufferGeometry();
  const put = (name: string, size: number, of: (p: Point) => number[]) => shell.setAttribute(name, new BufferAttribute(new Float32Array(kept.flatMap(of)), size));
  /** Black at the break, and in blotches further down. */
  const burnt = ({ p: [x, y, z], over }: Point) => {
    const blotch = 0.5 + 0.5 * Math.sin(x! * 13 + seed) * Math.sin(z! * 11 + y! * 9);
    return Math.min(0.94, Math.max(0, 1.05 + over / (soot * (0.55 + blotch * 0.9))) + 0.25 * blotch);
  };
  put('position', 3, (p) => p.p);
  put('normal', 3, (p) => p.n);
  put('color', 3, (p) => mix(p.c, CHAR.toArray(), burnt(p)));
  // Nothing on it is lit any more.
  put('surface', 4, (p) => [Math.max(p.s[0]!, 0.35 + 0.6 * burnt(p)), p.s[1]! * (1 - burnt(p)), 0, p.s[3]! + burnt(p)]);
  shell.setIndex([...Array(kept.length).keys()]);

  // The inside: a burnt-out hollow behind the edge.
  const spread = Math.max(...rim);
  for (let i = 0; i < SIDES; i++) if (!rim[i]) rim[i] = rim[(i + SIDES - 1) % SIDES] || spread * 0.8;
  const [spots, faces]: [number[], number[]] = [[], []];
  if (heap) rim.forEach((_, i) => (rim[i] = 0.3 + 0.045 * Math.sin(i * 0.8 + seed) + 0.04 * Math.sin(i * 1.9) + roll(5) / 100));
  const RINGS = 6;
  for (let r = 0; r <= RINGS; r++) {
    for (let i = 0; i < SIDES; i++) {
      const a = (i / SIDES) * Math.PI * 2;
      const out = (r / RINGS) * rim[i]! * 0.985;
      const [x, z] = [Math.cos(a) * out, Math.sin(a) * out];
      const low = r === RINGS ? 0.004 : (0.05 + 0.03 * Math.sin(x * 23 + seed) * Math.sin(z * 19)) * Math.min(1, line(x, z) * 2.4);
      spots.push(x, heap ? 0.004 + line(x, z) * (1 - (r / RINGS) ** 2) : Math.max(0.012, line(x, z) - low), z);
      if (r < RINGS) faces.push(r * SIDES + i, r * SIDES + ((i + 1) % SIDES), (r + 1) * SIDES + i, r * SIDES + ((i + 1) % SIDES), (r + 1) * SIDES + ((i + 1) % SIDES), (r + 1) * SIDES + i);
    }
  }
  const hollow = new BufferGeometry();
  hollow.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3));
  hollow.setIndex(faces);
  hollow.computeVertexNormals();
  const parts: Part[] = [[hollow, ['#15100d', 0.95, 0, 0, 2]]];
  // Pieces of what stood above, lying about.
  for (let i = 0; i < bits; i++) {
    const a = (i / bits) * Math.PI * 2 + roll(40) / 100;
    const outside = heap ? i % 2 > 0 : i % 3 > 0;
    const far = outside ? Math.min(0.6, (heap ? 0.3 : spread * 0.95) + 0.02 + roll(heap ? 14 : 9) / 100) : roll(22) / 100;
    const [x, z] = [Math.cos(a) * far, Math.sin(a) * far];
    const [long, wide, thick] = [(heap ? 0.14 : 0.08) + roll(heap ? 24 : 16) / 100, 0.035 + roll(6) / 100, 0.014 + roll(16) / 1000];
    const rest = (outside ? 0 : Math.max(0.02, line(x, z) - 0.03)) + thick / 2 + 0.004;
    const hex = roll(3) ? colours[roll(colours.length || 1)] ?? '#3a3430' : '#17110e';
    const c = new Color(hex).lerp(CHAR, (heap ? 0.1 : 0.35) + roll(heap ? 50 : 35) / 100);
    parts.push([plain(long, thick, wide, 0, 0, 0).rotateZ(outside ? 0.05 : (roll(60) - 30) / 100).rotateY(roll(628) / 100).translate(x, rest + (outside ? 0.006 : 0), z), [`#${c.getHexString()}`, 0.85, 0.1, 0, 1.2]]);
  }
  const made = mergeGeometries(heap ? [forge(parts)] : [shell, forge(parts)]);
  shell.dispose();
  return made;
}

const jag = (x: number, z: number, k: number) => Math.sin(x * 9 + k) * 0.5 + Math.sin(z * 11 + k * 2) * 0.5 + 0.45 * Math.sin(x * 31 + z * 7) + 0.4 * Math.sin(z * 37 - x * 5);
/** A tall one blown down to half its height. */
export const halved = (tall: BufferGeometry) => brokenOff(tall, (x, z) => 0.66 + 0.1 * jag(x, z, 1) + 0.12 * x - 0.06 * z, 0.26, 3, 16);
/** What is left of a low one: hardly anything, so it can be walked over. */
export const flattened = (crate: BufferGeometry) => brokenOff(crate, (x, z) => 0.06 + 0.02 * jag(x, z, 4), 0.12, 8, 34, true);
