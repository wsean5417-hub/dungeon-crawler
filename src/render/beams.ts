/** Light that falls into a room through holes above it, with dust adrift in it. One draw call for all of it. */
import { AdditiveBlending, Color, DoubleSide, InstancedBufferAttribute, InstancedMesh, type IUniform, Matrix4, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import { dice, mix } from '../engine/random';
import { NOISE } from './real';

const MOST = 4;
/** Sheets of light in each, side by side, and the patch of floor it falls on. */
const SHEETS = 3;
/** The way it comes down: from the left, a little from behind. */
const FALL = new Vector3(0.62, -1.5, 0.42);

export class Beams {
  readonly mesh: InstancedMesh<PlaneGeometry, ShaderMaterial>;
  private readonly time: IUniform<number> = { value: 0 };
  private readonly kind = new InstancedBufferAttribute(new Float32Array(MOST * (SHEETS + 1) * 2), 2);

  constructor() {
    const g = new PlaneGeometry(1, 1);
    g.setAttribute('kind', this.kind);
    this.mesh = new InstancedMesh(g, new ShaderMaterial({
      blending: AdditiveBlending, transparent: true, depthWrite: false, side: DoubleSide,
      uniforms: { time: this.time, tint: { value: new Color() } },
      // `kind` says whether it is the patch on the floor, and which one it belongs to.
      vertexShader: `attribute vec2 kind; varying vec2 at; varying vec2 vKind; varying vec3 spot;
void main() { at = uv; vKind = kind; vec4 w = instanceMatrix * vec4(position, 1.); spot = w.xyz; gl_Position = projectionMatrix * modelViewMatrix * w; }`,
      fragmentShader: `uniform float time; uniform vec3 tint; varying vec2 at; varying vec2 vKind; varying vec3 spot;
${NOISE}
void main() {
  float much;
  if (vKind.x > .5) {
    vec2 p = (at - .5) * 2.;
    float r = length(p) + (noise3(vec3(spot.xz * 3., vKind.y)) - .5) * .35;
    much = smoothstep(1., .35, r) * .13;
  } else {
    float side = 1. - abs(at.x - .5) * 2.;
    float soft = smoothstep(0., .75, side);
    // Streaks along it, that come and go as slowly as smoke.
    float smoke = .55 + .75 * noise3(vec3(at.x * 9. + vKind.y * 7., at.y * 1.6 + time * .05, time * .08));
    much = soft * smoke * smoothstep(0., .2, at.y) * smoothstep(1., .55, at.y) * .055;
    // Specks that turn in the light.
    vec3 p = spot * 9. + vec3(time * .13, -time * .1, time * .07);
    vec3 cell = floor(p);
    float h = hash31(cell + vKind.y);
    vec3 off = fract(p) - .5 - (vec3(h, hash31(cell + 4.), hash31(cell + 8.)) - .5) * .6;
    much += step(.86, h) * smoothstep(.13, .02, length(off)) * soft * smoothstep(0., .3, at.y) * smoothstep(1., .7, at.y) * (.25 + .25 * sin(time * 1.3 + h * 90.));
  }
  gl_FragColor = vec4(tint * much, 1.);
}`,
    }), MOST * (SHEETS + 1));
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.renderOrder = 7;
  }

  /** `w` is 0 where there are none. The same room always has them in the same places. */
  show(w: number, h: number, seed: number, sky: string): void {
    this.mesh.count = 0;
    if (!w) return;
    const roll = dice(mix(seed, 77));
    const many = w > 9 ? 3 : 2;
    const m = new Matrix4();
    (this.mesh.material.uniforms.tint!.value as Color).set(sky);
    const add = (floor: number, own: number) => {
      this.kind.setXY(this.mesh.count, floor, own);
      this.mesh.setMatrixAt(this.mesh.count++, m);
    };
    for (let i = 0; i < many; i++) {
      const [x, z] = [((i + 0.25 + roll(50) / 100) / many) * w, 1.4 + (roll(100) / 100) * (h - 3.4)];
      const wide = 0.7 + roll(50) / 100;
      const foot = new Vector3(x, 0.02, z);
      const long = 2.3;
      for (let k = 0; k < SHEETS; k++) {
        // Across the way we look, one behind the other.
        const off = (k - 1) * wide * 0.28;
        const middle = foot.clone().addScaledVector(FALL, -long / 2 / 1.5).add(new Vector3(off * 0.4, 0, off));
        m.makeBasis(new Vector3(wide * (k === 1 ? 1 : 0.75), 0, 0), FALL.clone().multiplyScalar(-long / 1.5), new Vector3(0, 0, 1)).setPosition(middle);
        add(0, i + k * 0.3);
      }
      m.makeBasis(new Vector3(wide * 1.35, 0, 0), new Vector3(wide * 0.2, 0, -wide), new Vector3(0, 1, 0)).setPosition(foot);
      add(1, i);
    }
    this.kind.needsUpdate = this.mesh.instanceMatrix.needsUpdate = true;
  }

  tick(now: number): void {
    this.time.value = (now / 1000) % 3600;
  }
}
