/** Quicksand: dry sand that turns round and down towards its middle. One sheet for each pool, which runs out into the floor round it without an edge. */
import { InstancedBufferAttribute, InstancedMesh, type IUniform, Matrix4, MeshStandardMaterial, PlaneGeometry } from 'three';
import type { FloorTile } from '../engine/types';
import { NOISE } from './real';

const MOST = 12;
/** How wide a sheet is, in tiles: three of them, and room for the edge to run out. */
const WIDE = 4.2;
const matrix = new Matrix4();
/** The same edge as in the shader. */
const part = (d: number) => { const t = Math.min(1, Math.max(0, (0.74 - d) / 0.48)); return t * t * (3 - 2 * t); };

export class Quicksand {
  readonly mesh: InstancedMesh<PlaneGeometry, MeshStandardMaterial>;
  /** Which of the nine tiles round the middle are part of it, as bits. */
  private readonly which = new InstancedBufferAttribute(new Float32Array(MOST), 1);
  private readonly spin: IUniform<number> = { value: 0 };
  /** Turns faster for a moment while it has hold of somebody. */
  private hurry = 0;
  private pools: { x: number; y: number; bits: number }[] = [];

  constructor(private readonly edge: IUniform) {
    const g = new PlaneGeometry(WIDE, WIDE).rotateX(-Math.PI / 2);
    g.setAttribute('which', this.which);
    this.mesh = new InstancedMesh(g, this.material(), MOST);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.count = 0;
  }

  set(floor: FloorTile[]): void {
    const pools = new Map<string, { x: number; y: number; bits: number }>();
    for (const { x, y, kind, mid = { x, y } } of floor) {
      if (kind !== 'sand') continue;
      const key = `${mid.x} ${mid.y}`;
      const pool = pools.get(key) ?? pools.set(key, { ...mid, bits: 0 }).get(key)!;
      const [dx, dy] = [x - mid.x + 1, y - mid.y + 1];
      if (dx >= 0 && dy >= 0 && dx < 3 && dy < 3) pool.bits |= 1 << (dy * 3 + dx);
    }
    this.mesh.count = 0;
    this.pools = [...pools.values()].slice(0, MOST);
    for (const { x, y, bits } of this.pools) {
      this.which.setX(this.mesh.count, bits);
      this.mesh.setMatrixAt(this.mesh.count++, matrix.makeTranslation(x + 0.5, 0.008, y + 0.5));
    }
    this.which.needsUpdate = this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** How far somebody who stands there has gone in. In places, not tiles. */
  depth(x: number, z: number): number {
    let deep = 0;
    for (const p of this.pools) {
      const [dx, dz] = [x - p.x - 0.5, z - p.y - 0.5];
      let here = 0;
      for (let i = 0; i < 9; i++) if (p.bits & (1 << i)) here += part(Math.abs(dx - (i % 3) + 1)) * part(Math.abs(dz - Math.floor(i / 3) + 1));
      deep = Math.max(deep, Math.min(1, here) * (0.05 + 0.13 * Math.max(0, 1 - Math.hypot(dx, dz) / 1.5)));
    }
    return deep;
  }

  churn(): void {
    this.hurry = 1;
  }

  tick(dt: number): void {
    this.hurry = Math.max(0, this.hurry - dt * 0.9);
    this.spin.value += dt * (0.32 + 2.2 * this.hurry);
  }

  private material(): MeshStandardMaterial {
    const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    m.onBeforeCompile = (s) => {
      s.uniforms['spin'] = this.spin;
      s.uniforms['edge'] = this.edge;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float which; varying float vWhich; varying vec2 vIn, vOn;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWhich = which; vIn = position.xz; vOn = (instanceMatrix * vec4(position, 1.)).xz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>
varying float vWhich; varying vec2 vIn, vOn; uniform float spin; uniform vec2 edge;
${NOISE}
// How much of it is here: all of its tiles together, without lines between them.
float cover(vec2 p) {
  vec2 q = p + (vec2(noise3(vec3(vOn * 1.3, 3.)), noise3(vec3(vOn * 1.3, 8.))) - .5) * .62 + (vec2(noise3(vec3(vOn * 3.7, 5.)), noise3(vec3(vOn * 3.7, 1.))) - .5) * .22;
  float sum = 0.;
  for (int i = 0; i < 9; i++) {
    if (mod(floor((vWhich + .5) / exp2(float(i))), 2.) < .5) continue;
    vec2 d = abs(q - vec2(mod(float(i), 3.) - 1., floor(float(i) / 3.) - 1.));
    vec2 k = smoothstep(vec2(.74), vec2(.26), d);
    sum += k.x * k.y;
  }
  // Water and sand know no corners.
  return sum * smoothstep(2.12, 1.55, length(q));
}
// Furrows that wind in to the middle, and never wind up: the whole pattern turns as one.
float furrows(vec2 p) {
  float r = length(p);
  float a = atan(p.y, p.x) + 2.6 * log(r + .22) + spin;
  vec2 q = vec2(cos(a), sin(a)) * (r + .2);
  float wild = noise3(vec3(q * 2.3, 4.)) * 2.2 + noise3(vec3(q * 5.5, 1.)) * .7;
  float wide = sin(a * 5. + wild) * .5 + .5;
  float fine = sin(a * 13. + wild * 2.4 + r * 5.) * .5 + .5;
  // They lie flat where it is still, near the edge, and where they would be too thin to see.
  return (wide * wide * .030 + fine * .010) * smoothstep(1.75, .9, r) * smoothstep(.03, .34, r);
}
float bowl(vec2 p) { float r = length(p); return .34 * smoothstep(0., 1.55, r) + furrows(p); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
if (vOn.x < 0. || vOn.y < 0. || vOn.x > edge.x || vOn.y > edge.y) discard;
float here = cover(vIn);
float far = length(vIn);
float rise = furrows(vIn) / .04;
float grain = hash31(vec3(floor(vOn * 90.), 2.)) * .5 + hash31(vec3(floor(vOn * 47.), 5.)) * .5;
vec3 dry = mix(vec3(.30, .195, .092), vec3(.47, .325, .165), rise * .75 + .2);
vec3 deep = vec3(.075, .044, .020);
diffuseColor.rgb = mix(deep, dry, smoothstep(-.05, 1.15, far + (rise - .5) * .22)) * (.82 + .36 * grain);
// The very middle is a hole.
diffuseColor.rgb *= smoothstep(-.04, .26, far) * .75 + .25;
diffuseColor.a = smoothstep(.12, .78, here + (grain - .5) * .4 + (rise - .5) * .12);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec2 e = vec2(.022, 0.);
vec2 slope = vec2(bowl(vIn + e) - bowl(vIn - e), bowl(vIn + e.yx) - bowl(vIn - e.yx)) / .044;
normal = normalize((viewMatrix * vec4(-slope.x * 1.5, 1., -slope.y * 1.5, 0.)).xyz);`);
    };
    return m;
  }
}
