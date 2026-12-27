/** What is all around the room: the sea, a cavern, the city far below. One flat picture, worked out on the graphics card. */
import { type IUniform, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { NOISE } from './real';

/** Each works out `c` from the spot on the ground `p`, in tiles, and the `time` in seconds. */
const VIEWS = {
  stars: `
  vec2 cell = floor(p * 2.2);
  float h = hash31(vec3(cell, 1.));
  vec2 at = fract(p * 2.2) - .5 - (vec2(hash31(vec3(cell, 2.)), hash31(vec3(cell, 3.))) - .5) * .7;
  c = vec3(.006, .009, .016) + vec3(.02, .03, .06) * smoothstep(.45, .8, noise3(vec3(p * .12, 4.)));
  c += step(.62, h) * smoothstep(.09, .0, length(at)) * mix(vec3(.6, .75, 1.), vec3(1., .85, .6), hash31(vec3(cell, 5.))) * (.25 + .75 * h * h);`,
  sea: `
  vec2 q = p * vec2(.55, .95);
  float a = noise3(vec3(q + vec2(time * .10, time * .05), time * .16));
  float b = noise3(vec3(q * 2.7 - vec2(time * .16, -time * .07), time * .24 + 9.));
  float wave = a * .68 + b * .32;
  float crest = pow(1. - abs(wave * 2. - 1.), 5.);
  c = mix(vec3(.004, .022, .034), vec3(.018, .10, .125), wave);
  c += vec3(.05, .11, .125) * crest * (.25 + b * .6);
  c += vec3(.5, .56, .56) * smoothstep(.8, .97, crest * (.5 + b * .62)) * .3;`,
  cavern: `
  float n = grit(vec3(p * .55, 2.));
  float ridge = 1. - abs(noise3(vec3(p * .28, 7.)) * 2. - 1.);
  c = mix(vec3(.016, .026, .042), vec3(.12, .165, .22), smoothstep(.45, .7, n));
  c = mix(c, vec3(.17, .22, .28), smoothstep(.6, .8, noise3(vec3(p * .7, 1.))) * (.4 + n * .6));
  c += vec3(.012, .06, .09) * pow(ridge, 18.);`,
  night: `
  float woods = noise3(vec3(p * 1.7, 3.)) * noise3(vec3(p * .3, 8.));
  c = mix(vec3(.006, .009, .013), vec3(.02, .032, .034), woods * 2.);
  float mist = noise3(vec3(p * .22 + vec2(time * .035, 0.), time * .03)) * .6 + noise3(vec3(p * .6 - vec2(time * .05, 0.), 5.)) * .4;
  c = mix(c, vec3(.10, .115, .15), smoothstep(.42, .85, mist) * .8);`,
  canopy: `
  float big = noise3(vec3(p * .7, 1.));
  float leaf = noise3(vec3(p * 3.4 + sin(time * .5 + p.x) * .05, 2.));
  c = mix(vec3(.004, .012, .006), vec3(.035, .085, .022), leaf * smoothstep(.25, .75, big));
  c = mix(c, vec3(.13, .17, .04), pow(leaf, 3.) * smoothstep(.6, .85, big));
  float mist = noise3(vec3(p * .25 + vec2(time * .03, 0.), 6.));
  c = mix(c, vec3(.07, .11, .09), smoothstep(.5, .9, mist) * .7);`,
  lava: `
  vec2 q = p * .62 + vec2(time * .015, time * .008);
  float a = noise3(vec3(q, 1.)), b = noise3(vec3(q * 2.6 + 4., 2.));
  float crust = abs(a - .5) * 1.5 + abs(b - .5) * .55;
  float pulse = .8 + .2 * sin(time * .7 + a * 9.);
  c = mix(vec3(.012, .007, .006), vec3(.045, .026, .022), b);
  c += vec3(.75, .15, .018) * pow(max(0., 1. - crust * 5.5), 2.) * pulse;
  c += vec3(.14, .018, .003) * pow(max(0., 1. - crust * 2.1), 2.) * pulse;`,
  city: `
  vec2 q = p * .42;
  vec2 block = floor(q), in_ = fract(q);
  float tall = hash31(vec3(block, 1.));
  float street = 1. - step(.12, min(in_.x, in_.y));
  vec2 roof = floor(in_ * 9.);
  float lit = step(.78, hash31(vec3(block * 9. + roof, 2.)));
  vec3 sign = mix(vec3(1., .12, .55), vec3(.1, .75, 1.), step(.5, hash31(vec3(block, 6.))));
  c = mix(vec3(.012, .009, .022), vec3(.03, .02, .05), tall);
  vec2 win = abs(fract(in_ * 9.) - .5);
  c += lit * step(max(win.x, win.y), .28) * mix(vec3(.5, .35, .15), sign, step(.6, tall)) * .35;
  float along = in_.x < in_.y ? p.y : p.x;
  float car = smoothstep(.93, 1., fract(along * .35 + time * (tall > .5 ? .12 : -.1) + tall * 7.));
  c = mix(c, vec3(.02, .012, .03) + sign * .05 + car * mix(vec3(1., .8, .5), vec3(1., .1, .06), step(.5, tall)) * .8, street);`,
  dunes: `
  // Seen as far as the sky: long crests, lit by the moon on one side, and what the wind carries over them.
  vec2 q = p + vec2(noise3(vec3(p * .13, 2.)), noise3(vec3(p * .11, 5.))) * 5.;
  float a = fract(q.y * .17 + q.x * .05 + noise3(vec3(q * .16, 9.)) * .8);
  float slope = a < .74 ? a / .74 : (1. - a) / .26;
  float lit = a < .74 ? .35 + .65 * a : .12;
  float fine = sin((p.y * 1.0 + p.x * .35) * 15. + noise3(vec3(p * .8, 1.)) * 9.) * (1. - smoothstep(.6, .74, a)) * smoothstep(0., .2, a);
  c = mix(vec3(.020, .019, .030), vec3(.105, .088, .082), lit * slope);
  c += vec3(.03, .026, .022) * fine * .35 * lit;
  c += vec3(.12, .11, .105) * smoothstep(.70, .74, a) * (1. - smoothstep(.74, .78, a)) * .5;
  float gust = noise3(vec3(p * vec2(.35, .9) - vec2(time * .5, time * .12), time * .1));
  c += vec3(.07, .06, .05) * smoothstep(.55, .9, gust) * smoothstep(.5, .74, a) * .7;
  // The sky begins behind the last of them.
  float sky = smoothstep(-6.4, -7.4, p.y + noise3(vec3(p.x * .22, 1., 3.)) * 1.6);
  vec2 cell = floor(p * 2.4);
  float h = hash31(vec3(cell, 1.));
  vec2 at = fract(p * 2.4) - .5 - (vec2(hash31(vec3(cell, 2.)), hash31(vec3(cell, 3.))) - .5) * .7;
  vec3 night = vec3(.010, .014, .032) + vec3(.03, .035, .06) * smoothstep(.4, .8, noise3(vec3(p * .16 + p.yx * .1, 4.)));
  night += step(.5, h) * smoothstep(.1, .0, length(at)) * mix(vec3(.7, .8, 1.), vec3(1., .88, .65), hash31(vec3(cell, 5.))) * (.3 + .9 * h * h) * (.85 + .15 * sin(time * 2. + h * 60.));
  c = mix(c, night, sky);`,
};
export type Outside = keyof typeof VIEWS;

export class Backdrop {
  private readonly time: IUniform<number> = { value: 0 };
  private readonly made = new Map<Outside, ShaderMaterial>();
  readonly mesh = new Mesh(new PlaneGeometry(90, 90).rotateX(-Math.PI / 2));

  /** `still` is for people who asked for less movement. */
  constructor(private readonly still: boolean) {
    this.mesh.position.set(6, -2.2, 5);
    // After everything solid, so that nothing is worked out for the parts hidden behind the room.
    this.mesh.renderOrder = 0.5;
  }

  show(kind: Outside): void {
    let m = this.made.get(kind);
    if (!m) {
      m = new ShaderMaterial({
        uniforms: { time: this.time },
        vertexShader: 'varying vec2 p; void main() { p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform float time; varying vec2 p;
${NOISE}
void main() {
  vec3 c;
  ${VIEWS[kind]}
  // Darker further off.
  c *= 1. - smoothstep(9., 30., length(p));
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
      });
      this.made.set(kind, m);
    }
    this.mesh.material = m;
  }

  tick(now: number): void {
    if (!this.still) this.time.value = (now / 1000) % 3600;
  }
}
