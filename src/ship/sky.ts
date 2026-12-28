/** What the ship hangs over: the world your run is in, seen from space. */
import { BackSide, Color, type IUniform, Mesh, Object3D, ShaderMaterial, SphereGeometry } from 'three';
import type { WorldId } from '../engine/worlds';
import { NOISE } from '../render/real';

/**
 * Two colours for the ground, one for what lies over it, and one for the edge of the air. Then how much cloud there is, how
 * bright cracks glow, how many lights of cities, and how fast it moves.
 */
interface Orb {
  low: string;
  high: string;
  cloud: string;
  air: string;
  much: [cloud: number, cracks: number, lights: number, waves: number];
  glow: string;
  /** How much of it is covered in long dunes. */
  dunes?: number;
  /** Seas, coasts, green and dry land, and weather, like the one we know. */
  earth?: number;
  /** The light of it aboard: from outside, and the lamps. */
  sun: string;
  lamp: string;
}
export const ORBS: Record<WorldId, Orb> = {
  station: { low: '#04163a', high: '#1c6f8e', cloud: '#f4f8ff', air: '#6fb4ff', much: [0.9, 0, 0.3, 0], earth: 1, glow: '#ffd9a0', sun: '#dfe9ff', lamp: '#ffd6a0' },
  pirate: { low: '#03202c', high: '#0f6472', cloud: '#dfeef0', air: '#58d6e6', much: [0.7, 0, 0, 1], glow: '#ffffff', sun: '#d6fbff', lamp: '#ffcf8a' },
  mine: { low: '#1f1a16', high: '#6a5a48', cloud: '#8a7a66', air: '#8fc4d8', much: [0.12, 0.35, 0, 0], glow: '#35c8e8', sun: '#ffe6c4', lamp: '#ffb866' },
  castle: { low: '#10141c', high: '#3c4438', cloud: '#a9b0c4', air: '#a78fe0', much: [0.75, 0, 0.12, 0], glow: '#ffb45a', sun: '#c9cdf4', lamp: '#ffb070' },
  jungle: { low: '#06180a', high: '#2f6a22', cloud: '#e0f0dc', air: '#8fe8a0', much: [0.6, 0, 0, 0.3], glow: '#c8ff7a', sun: '#e2ffd6', lamp: '#ffdca0' },
  volcano: { low: '#0c0706', high: '#3a221a', cloud: '#5a4038', air: '#ff7a3a', much: [0.45, 1, 0, 0], glow: '#ff5a14', sun: '#ffd0a8', lamp: '#ff9a50' },
  neon: { low: '#07060f', high: '#1c1530', cloud: '#6a4a90', air: '#e05aff', much: [0.3, 0, 1, 0], glow: '#ff5ad0', sun: '#d9c4ff', lamp: '#ff9ad8' },
  // Long ridges of sand from pole to pole.
  tomb: { low: '#4a2c14', high: '#c08a4c', cloud: '#e6cda0', air: '#ffcf8a', much: [0.14, 0, 0, 0], glow: '#ffb860', sun: '#ffe9c4', lamp: '#ffc07a', dunes: 1 },
};

export class Sky {
  readonly group = new Object3D();
  private readonly time: IUniform<number> = { value: 0 };
  private readonly orb: Mesh<SphereGeometry, ShaderMaterial>;
  private readonly air: Mesh<SphereGeometry, ShaderMaterial>;

  constructor(private readonly still: boolean) {
    const stars = new Mesh(new SphereGeometry(150, 24, 16), new ShaderMaterial({
      side: BackSide, depthWrite: false,
      vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 way; ${NOISE}
void main() {
  vec3 d = normalize(way) * 62.;
  vec3 c = vec3(.004, .006, .012) + vec3(.016, .02, .045) * smoothstep(.45, .85, noise3(d * .055 + 3.)) + vec3(.03, .012, .03) * smoothstep(.55, .9, noise3(d * .04 + 9.));
  for (int i = 0; i < 2; i++) {
    vec3 p = d * (i == 0 ? 1. : 1.9) + float(i) * 17.;
    vec3 cell = floor(p);
    float h = hash31(cell);
    vec3 at = fract(p) - .5 - (vec3(hash31(cell + 1.7), hash31(cell + 5.1), hash31(cell + 9.3)) - .5) * .6;
    c += step(.8, h) * smoothstep(.1, 0., length(at)) * mix(vec3(.6, .75, 1.), vec3(1., .85, .6), hash31(cell + 3.)) * (h - .72) * 3.2;
  }
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}` }));
    // Last, so that nothing is worked out for what the ship covers anyway.
    stars.renderOrder = 3;
    this.orb = new Mesh(new SphereGeometry(1, 96, 64), new ShaderMaterial({
      uniforms: { time: this.time, low: { value: new Color() }, high: { value: new Color() }, cloud: { value: new Color() }, air: { value: new Color() }, glow: { value: new Color() }, much: { value: [0, 0, 0, 0] }, dunes: { value: 0 }, earth: { value: 0 } },
      vertexShader: 'varying vec3 at, out_, see; void main() { at = position; out_ = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); see = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float time, dunes, earth; uniform vec3 low, high, cloud, air, glow; uniform vec4 much; varying vec3 at, out_, see; ${NOISE}
float rough(vec3 p) { return noise3(p) * .5 + noise3(p * 2.1 + 5.) * .25 + noise3(p * 4.3 + 11.) * .13 + noise3(p * 8.7 + 2.) * .08 + noise3(p * 17. + 7.) * .04; }
// Clouds in bands and swirls: the weather is pulled about by slower weather.
vec3 pulled(vec3 p) {
  p += vec3(time * .006, 0., 0.);
  return (p + (vec3(noise3(p * 1.6), noise3(p * 1.6 + 7.), noise3(p * 1.6 + 13.)) - .5) * 1.5) * vec3(1., 1., 1.7);
}
float plain(vec3 p) { return noise3(p) * .54 + noise3(p * 2.1 + 5.) * .28 + noise3(p * 4.3 + 11.) * .18; }
void main() {
  vec3 n = normalize(out_);
  float day = smoothstep(-.25, .75, dot(n, normalize(vec3(-.35, .75, .55))));
  float land = earth > 0. ? .5 : rough(at * 7.);
  float over = 0.;
  vec3 c = mix(low, high, smoothstep(.32, .68, land));
  if (dunes > 0.) {
    vec3 q = at + (vec3(noise3(at * 4.), noise3(at * 4. + 5.), noise3(at * 4. + 9.)) - .5) * .5;
    float crest = fract(q.y * 15. + noise3(at * 6. + 2.) * 2.4);
    float ridge = crest < .78 ? crest / .78 : (1. - crest) / .22;
    float fine = .5 + .5 * sin((q.y + q.x * .35) * 190. + noise3(at * 24.) * 7.);
    float bare = smoothstep(.62, .5, land);
    c *= mix(1., .45 + .8 * ridge + .16 * fine, bare * dunes);
  }
  float sea = 0.;
  if (earth > 0.) {
    // Continents first, and a ragged coast on them. How far north is measured sideways, so that no ice is in the middle of the picture.
    float ground = noise3(at * 3.1 + 1.7) * .6 + rough(at * 9.) * .4 + (noise3(at * 75.) - .5) * .035;
    float coast = .53;
    sea = smoothstep(coast + .004, coast - .004, ground);
    float deep = smoothstep(coast - .1, coast, ground);
    vec3 water = mix(low, high, deep * deep * deep);
    c = water;
    if (sea < 1.) {
      float hill = rough(at * 26. + 3.);
      float dry = smoothstep(.44, .64, noise3(at * 4.6 + 31.) + (hill - .5) * .3);
      vec3 soil = mix(mix(vec3(.018, .06, .014), vec3(.07, .13, .03), hill), mix(vec3(.26, .165, .075), vec3(.36, .27, .15), hill), dry);
      soil = mix(soil, vec3(.13, .1, .075), smoothstep(.56, .68, hill) * .75);
      float cold = smoothstep(.62, .74, abs(at.x) + (hill - .5) * .25);
      soil = mix(soil, vec3(.75, .8, .86), max(cold, smoothstep(.72, .78, hill) * .7));
      // Lit from the side, so that mountains stand up a little.
      soil *= .97 + clamp((hill - plain((at + vec3(-.0035, .002, .002)) * 26. + 3.)) * 5., -.3, .4);
      c = mix(soil, water, sea);
    }
    c = mix(c, vec3(.7, .78, .86), sea * smoothstep(.76, .8, abs(at.x)));
    // Clouds, and the shadow under them.
    vec3 q = pulled(at * 5.);
    float big = noise3(at * 2.7 + 4.) * .22;
    c *= 1. - .45 * smoothstep(.5, .66, plain(q + vec3(-.03, .02, .03)) * .82 + big);
    over = smoothstep(.51, .69, rough(q) * .75 + noise3(q * 34.) * .07 + big) * much.x;
  }
  c += much.w * high * .5 * smoothstep(.72, .9, noise3(at * 90. + vec3(time * .3, 0., time * .2)));
  c *= .16 + .95 * day;
  // The sun on the sea.
  c += earth * sea * vec3(1., .93, .8) * .16 * pow(max(0., dot(reflect(-normalize(vec3(-.35, .75, .55)), n), normalize(see))), 240.);
  if (much.y > 0.) {
  float vein = abs(noise3(at * 13. + 3.) - .5) + abs(noise3(at * 31. + 1.) - .5) * .45;
  c += glow * much.y * pow(max(0., 1. - vein * 7.), 3.) * (1.4 + .3 * sin(time * .6 + land * 20.));
  }
  // Cities: thick in places, with streets between.
  float town = smoothstep(.52, .7, noise3(at * 9. + 21.));
  vec3 grid = at * 420.;
  float near_ = smoothstep(.5, .08, length(fract(grid) - .5)) * step(.62, hash31(floor(grid))) + .10 * noise3(at * 60.);
  c += (1. - sea) * much.z * town * near_ * mix(glow, vec3(.35, .75, 1.), step(.6, hash31(floor(at * 40.)))) * (1.15 - day * .5);
  if (earth == 0.) over = smoothstep(.5, .72, rough(at * 5. + vec3(time * .006, 0., 0.)) + much.x * .1) * much.x * .85;
  c = mix(c, cloud * (.05 + .62 * day), over);
  float edge = 1. - max(0., dot(n, normalize(see)));
  c = mix(c, air * (.25 + .9 * day), pow(edge, 4.5) * .9);
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
    this.air = new Mesh(new SphereGeometry(1, 64, 48), new ShaderMaterial({
      side: BackSide, transparent: true, depthWrite: false, uniforms: { air: this.orb.material.uniforms.air! },
      vertexShader: 'varying vec3 out_, see; void main() { out_ = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); see = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform vec3 air; varying vec3 out_, see; void main() { float k = max(0., -dot(normalize(out_), normalize(see))); gl_FragColor = vec4(air * pow(k * 3.4, 2.6) * .55, pow(k * 3.4, 2.) * .6); }',
    }));
    // Far below and behind, so that its edge runs across the top of the picture.
    for (const [m, r] of [[this.orb, 60], [this.air, 63]] as const) {
      m.scale.setScalar(r);
      m.position.set(16, -66, -62);
      m.renderOrder = m === this.orb ? 2 : -2;
    }
    this.group.add(stars, this.orb, this.air);
  }

  show(world: WorldId): void {
    const { uniforms } = this.orb.material;
    const orb = ORBS[world];
    for (const key of ['low', 'high', 'cloud', 'air', 'glow'] as const) (uniforms[key]!.value as Color).set(orb[key]);
    uniforms.much!.value = [...orb.much];
    uniforms.dunes!.value = orb.dunes ?? 0;
    uniforms.earth!.value = orb.earth ?? 0;
  }
  tick(now: number): void {
    if (this.still) return;
    this.time.value = now % 3600;
    this.orb.rotation.y = now * 0.0012;
  }
}
