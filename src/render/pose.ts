import type { MeshStandardMaterial } from 'three';
import { NOISE, realMaterial } from './real';

/**
 * Makes one-piece models breathe, look about and walk, by bending them on the graphics card. Like clay figures
 * filmed frame by frame, they hold each pose for a moment.
 */
const POSES_A_SECOND = 12;

export type Build = 'person' | 'crawler' | 'brute';

/** Models face along x, with one side at positive z and the other at negative z. All sizes are in tiles. */
const BENDS: Record<Build, string> = {
  person: `
float top = smoothstep(.7, .95, p.y);
// Legs swing from the hip, and the knee bends as a foot comes forward.
if (p.y < .68 && abs(p.z) < .25) {
  float leg = sin(stride) * side;
  float knee = max(0., cos(stride) * side) * walk;
  if (p.y < .4) p.xy = turn(p.xy, vec2(.05, .4), -knee * .9);
  p.xy = turn(p.xy, vec2(0., .68), leg * .5 * walk);
}
// Weight shifts from foot to foot, the chest fills, and the arms follow a moment later.
p.y += top * (sin(beat * 1.9) * .013 + walk * abs(cos(stride)) * .03);
p.x += top * (p.y - .7) * (sin(beat * .8) * .035 + walk * .14);
p.z += smoothstep(.1, 1., p.y) * sin(beat * .55) * .022;
p.xz = turn(p.xz, vec2(0.), top * (sin(beat * .7) * .07 + walk * sin(stride) * .16));
float arms = smoothstep(.12, .3, max(p.x, abs(p.z) - .12)) * (1. - smoothstep(1.05, 1.2, p.y)) * top;
p.y += arms * sin(beat * 1.9 - 1.) * .016;
if (p.y > 1.19 && length(p.xz) < .3) p.xz = turn(p.xz, vec2(0.), glance * .75);`,
  crawler: `
float legs = smoothstep(.15, .34, abs(p.z)) * step(p.x, .34);
float when = stride + p.x * 9. + side * 1.57;
p.y += legs * walk * max(0., sin(when)) * .13;
p.x += legs * walk * cos(when) * .1;
// Now and then a foot taps.
p.y += legs * (1. - walk) * max(0., sin(beat * 7. + p.x * 9.)) * .035 * smoothstep(.55, .7, noise3(vec3(beat * .7, floor(p.x * 4.), side)));
float body = 1. - legs;
p.y += body * (sin(beat * 2.1) * .016 + walk * sin(stride * 2.) * .015);
if (p.x < .05) p.yz *= 1. + body * sin(beat * 2.1 + .8) * .035;
float head = smoothstep(.28, .6, p.x);
p.z += head * glance * .16;
p.y += head * sin(beat * 1.3) * .012;
if (p.x > .54) p.z += side * max(0., sin(beat * 5.)) * .035 * smoothstep(.54, .72, p.x);
float tail = step(p.x, -.42) * max(smoothstep(.5, .9, -p.x), smoothstep(.55, .85, p.y));
p.z += tail * sin(beat * 1.4 + p.y * 3.) * .11;
p.y += tail * sin(beat * 2.3) * .02;`,
  brute: `
float arm = smoothstep(.32, .42, abs(p.z)) * (1. - smoothstep(1., 1.15, p.y));
if (arm > 0.) p.xy = turn(p.xy, vec2(0., 1.12), arm * (-sin(stride) * side * .45 * walk + sin(beat * 1.2 + side * .4) * .05));
else if (p.y < .5) {
  float lift = max(0., cos(stride) * side) * walk;
  p.xy = turn(p.xy, vec2(0., .6), sin(stride) * side * .42 * walk);
  p.y += lift * .07;
}
float top = smoothstep(.45, .85, p.y);
p.y += top * (sin(beat * 1.2) * .022 + walk * abs(cos(stride)) * .04);
p.xz *= 1. + top * (1. - arm) * sin(beat * 1.2) * .022;
p.z += smoothstep(.1, 1.2, p.y) * (sin(beat * .6) * .025 + walk * sin(stride) * .06);
if (p.x > .12 && p.y > 1.02 && abs(p.z) < .3) p.xz = turn(p.xz, vec2(.05, 0.), glance * .5);`,
};

export class Pose {
  readonly material: MeshStandardMaterial = realMaterial();
  private readonly beat = { value: 0 };
  private readonly walk = { value: 0 };
  private readonly stride = { value: 0 };
  /** So that no two breathe together. */
  private readonly own = Math.random() * 60;
  private last: { x: number; z: number } | null = null;

  constructor(readonly build: Build) {
    const { material } = this;
    const before = material.onBeforeCompile;
    material.customProgramCacheKey = () => `pose ${build}`;
    material.onBeforeCompile = (s, renderer) => {
      before.call(material, s, renderer);
      Object.assign(s.uniforms, { beat: this.beat, walk: this.walk, stride: this.stride });
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>
uniform float beat, walk, stride;
${NOISE}
vec2 turn(vec2 p, vec2 about, float a) { p -= about; return about + vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); }
vec3 bend(vec3 p) {
  float side = p.z < 0. ? -1. : 1.;
  // Looks one way for a while, then another.
  float look = beat * .45;
  float glance = mix(hash31(vec3(floor(look), 3., 1.)), hash31(vec3(floor(look) + 1., 3., 1.)), smoothstep(.8, 1., fract(look))) * 2. - 1.;
  glance *= 1. - walk;
  ${BENDS[build]}
  return p;
}`)
        .replace('#include <begin_vertex>\n', '#include <begin_vertex>\ntransformed = bend(position);\n');
    };
  }

  /** Ready for someone else. Used again, because throwing the last one away means building its shader again. */
  reset(): void {
    this.last = null;
    this.walk.value = 0;
    this.material.color.set(0xffffff);
  }

  /** `x` and `z` are where it stands now. */
  update(now: number, dt: number, x: number, z: number): void {
    const far = this.last ? Math.hypot(x - this.last.x, z - this.last.z) : 0;
    this.last = { x, z };
    // A long jump is an undo or a shove, not a step.
    const walking = far > 0.001 && far < 0.8;
    if (walking) this.stride.value = (this.stride.value + far * Math.PI * (this.build === 'crawler' ? 3 : 1.15)) % (Math.PI * 2);
    this.walk.value += ((walking ? 1 : 0) - this.walk.value) * Math.min(1, dt * 14);
    this.beat.value = Math.floor((now / 1000 + this.own) * POSES_A_SECOND) / POSES_A_SECOND % 3600;
  }
}
