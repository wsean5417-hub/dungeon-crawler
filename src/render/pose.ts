import { Color, MeshDepthMaterial, type MeshStandardMaterial, RGBADepthPacking, Vector2 } from 'three';
import { NOISE, realMaterial } from './real';
import { worn } from './body/skin';
import { CURL_CODE, Rig, RIG_CODE, rig } from './rig';

/**
 * Makes one-piece models breathe, look about and walk, by bending them on the graphics card. Like clay figures
 * filmed frame by frame, they hold each pose for a moment.
 */
const POSES_A_SECOND = 12;

/** A `hero` moves like a `person`, but has a surface of its own. */
export type Build = 'person' | 'hero' | 'crawler' | 'brute' | 'big' | 'huge' | 'bug' | 'crab' | 'queen' | 'wasp' | 'drone' | 'ghost' | 'plant' | 'statue' | 'egg' | 'stilts' | 'stone' | 'heap' | 'swarm' | 'boombox' | 'stack' | 'bloom' | 'creeper';
/** How many times larger than a person these are. They move the same way. */
export const TALLER: Partial<Record<Build, number>> = { big: 1.18, huge: 1.36, stone: 1.24 };

/** Models face along x, with one side at positive z and the other at negative z. All sizes are in tiles. */
const PERSON = `
// An axe held upright is laid flat, edge first, for a swing.
if (swing.y > 0. && distance(q, vec3(.32, .88, -.33)) < .02) {
  p.xy = turn(p.xy, vec2(.32, .88), -.9 * swing.y);
  p.yz = turn(p.yz, vec2(.88, -.33), -1.57 * swing.y);
}
float top = smoothstep(.7, .95, q.y);
// Legs swing from the hip, and the knee bends as a foot comes forward. Between the legs, neither side pulls.
float which = clamp(q.z / .05, -1., 1.);
float legs = 1. - smoothstep(.24, .34, abs(q.z));
float knee = max(0., cos(stride) * which) * walk * legs * (1. - smoothstep(.34, .46, q.y));
p.xy = turn(p.xy, vec2(.05, .4), -knee * .9);
p.xy = turn(p.xy, vec2(0., .68), sin(stride) * which * .5 * walk * legs * (1. - smoothstep(.56, .76, q.y)));
// Weight shifts from foot to foot, the chest fills, and the arms follow a moment later.
p.y += top * (sin(beat * 1.9) * .013 + walk * abs(cos(stride)) * .03);
p.x += top * (q.y - .7) * (sin(beat * .8) * .035 + walk * .14);
p.z += smoothstep(.1, 1., q.y) * sin(beat * .55) * .022;
p.xz = turn(p.xz, vec2(0.), top * (sin(beat * .7) * .07 + walk * sin(stride) * .16) + swing.x * smoothstep(.55, .85, q.y));
float arms = smoothstep(.12, .3, max(q.x, abs(q.z) - .12)) * (1. - smoothstep(1.05, 1.2, q.y)) * top;
p.y += arms * sin(beat * 1.9 - 1.) * .016;
p.xz = turn(p.xz, vec2(0.), glance * .5 * HEAD_TURNS);`;
const larger = (by: number) => `p /= ${by};\nq /= ${by};\n${PERSON}\np *= ${by};`;
/** Six or eight legs, marked as loose, and a body between them. */
const BUG = `
float body = 1. - loose;
float when = stride + q.x * 9. + side * 1.57;
float reach = smoothstep(.12, .3, abs(q.z)) * loose;
p.y += reach * walk * max(0., sin(when)) * .13;
p.x += reach * walk * cos(when) * .1;
p.y += reach * (1. - walk) * max(0., sin(beat * 7. + q.x * 9.)) * .03 * smoothstep(.55, .7, noise3(vec3(beat * .7, q.x * 5., side)));
p.y += body * (sin(beat * 2.1) * .014 + walk * sin(stride * 2.) * .015);
p.yz = vec2(.4, 0.) + (p.yz - vec2(.4, 0.)) * (1. + body * smoothstep(.12, -.12, q.x) * sin(beat * 2.1 + .8) * .03);
float head = body * smoothstep(.22, .55, q.x);
p.z += head * glance * .12;
p.y += head * sin(beat * 1.3) * .014;`;
const BENDS: Record<Build, string> = {
  person: PERSON,
  hero: PERSON,
  big: larger(TALLER.big!),
  huge: larger(TALLER.huge!),
  // Walks like the others, but between two steps nothing about it moves at all.
  stone: larger(TALLER.stone!).replace(/\b(beat|glance)\b/g, '0.'),
  // Bones and bandages: now and then one of them jumps, and all of them do when it is about to get up. That is what `walk` says here.
  heap: `
float own = hash31(q * 17.);
float often = smoothstep(.86 - .8 * walk, .96 - .8 * walk, noise3(vec3(beat * 1.3, own * 40., 2.)) );
float high = smoothstep(.03, .12, q.y);
p += high * often * (.008 + .016 * walk) * vec3(sin(beat * 43. + own * 60.), abs(sin(beat * 37. + own * 90.)) * 1.5, sin(beat * 51. + own * 30.));
p.xz = turn(p.xz, q.xz, high * often * sin(beat * 29. + own * 20.) * (.05 + .13 * walk));
p.y += high * walk * .035 * (1. + own);`,
  // Pinned to two numbers of its own, and how many have to be left for it to be there at all.
  swarm: `
float here = step(q.y, left);
float t = beat * (.35 + .75 * fract(q.x * 7.31)) * (fract(q.z * 5.17) < .5 ? 1. : -1.) + q.x * 40.;
float reach = .03 + .42 * sqrt(q.z);
vec2 at = reach * vec2(cos(t + .5 * sin(t * 2.3)), sin(t + .4 * sin(t * 1.7 + 2.)));
vec2 way = vec2(-sin(t), cos(t)) * (fract(q.z * 5.17) < .5 ? 1. : -1.);
// Going somewhere, they all turn that way and string out.
way = normalize(mix(way, vec2(1., .5 * sin(beat * 5. + q.x * 20.)), walk * .85) + vec2(.0001));
at = mix(at, vec2(at.x * 1.15 - .1, at.y * .8), walk);
float heap = (1. - smoothstep(.08, .4, length(at))) * (.35 + .65 * fract(q.x * 13.7)) * .17 * left;
vec3 small = p * here;
small.y += here * abs(sin(beat * 19. + q.x * 50.)) * .006;
if (left <= 0.) {
  // Nobody left but a few on their backs.
  small = q.y < .2 ? vec3(p.x, .075 - p.y, -p.z) : vec3(0.);
  heap = 0.;
}
p = vec3(at.x + small.x * way.x - small.z * way.y, heap + small.y, at.y + small.x * way.y + small.z * way.x);`,
  bug: BUG,
  // Its legs reach out to the sides, because that is where it goes. It snaps its claws.
  crab: `${BUG.replace('p.x += reach * walk', 'p.z += reach * walk')}
p.y += body * max(0., sin(beat * 3. + side)) * .05 * smoothstep(.45, .6, q.x) * smoothstep(.3, .4, q.y);`,
  // Stands on her legs. The swollen back swells and sinks, and the wings shiver.
  queen: `
p.yz = mix(p.yz, turn(p.yz, vec2(1.18, .1 * side), side * sin(beat * 23. + p.x * 2.) * (.1 + .3 * walk)), loose);
float back = smoothstep(-.12, -.4, q.x) * (1. - loose);
p.yz = vec2(.55, 0.) + (p.yz - vec2(.55, 0.)) * (1. + back * sin(beat * 1.5 + p.x * 7.) * .035);
float up = smoothstep(.45, .9, q.y) * (1. - back);
p.y += up * sin(beat * 1.5 + .8) * .02;
p.x += up * (sin(beat * .7) * .025 + walk * .06);
p.z += up * sin(beat * .5) * .025;
float legs = (1. - smoothstep(.3, .6, q.y)) * smoothstep(.2, .35, abs(q.z)) * (1. - back);
p.y += legs * walk * max(0., sin(stride + p.x * 6. + side * 1.57)) * .12;
float face = smoothstep(.22, .4, q.x) * smoothstep(1., 1.1, q.y);
p.z += face * glance * .1;`,
  wasp: `
p.zy = mix(p.zy, turn(p.zy, vec2(.05 * side, .92), side * (sin(beat * 31.) * .55 + .1)), loose);
float tail = smoothstep(0., -.35, q.x) * (1. - loose);
p.x += tail * sin(beat * 2.2) * .03;
p.z += tail * sin(beat * 1.3) * .04;
p.z += smoothstep(.15, .35, q.x) * glance * .06;
p.xy = turn(p.xy, vec2(0., .8), -walk * .28 + sin(beat * 1.1) * .05);
p += vec3(sin(beat * 1.7) * .02, sin(beat * 3.1) * .035, sin(beat * 1.25) * .045);`,
  // Four loose rotors turn about their hubs.
  drone: `
vec2 hub = vec2(q.x < 0. ? -.33 : .33, .33 * side);
p.xz = mix(p.xz, turn(p.xz, hub, beat * 17. * side), loose);
p.xz = turn(p.xz, vec2(0.), (1. - loose) * glance * .6 * (1. - smoothstep(.7, .82, q.y)));
p.xy = turn(p.xy, vec2(0., .9), -walk * .3 + sin(beat * 1.3) * .05);
p.yz = turn(p.yz, vec2(.9, 0.), sin(beat * .9) * .06);
p.y += sin(beat * 2.3) * .03;`,
  ghost: `
float low = 1. - smoothstep(.1, .85, q.y);
p.x += low * (sin(beat * 2. + p.z * 7. + p.y * 5.) * .05 - walk * .3);
p.z += low * sin(beat * 1.6 + p.x * 6. + p.y * 7.) * .06;
float hands = smoothstep(.25, .5, q.x) * smoothstep(.6, .8, q.y);
p.y += hands * sin(beat * 1.7 + side) * .05;
p.xz = turn(p.xz, vec2(0.), glance * .3 * HEAD_TURNS);
p.x += walk * (p.y - .5) * .18;
p.y += sin(beat * 1.4) * .04;`,
  // Held by its roots, so the higher the further.
  plant: `
float high = smoothstep(.08, 1.2, q.y);
float jaw = smoothstep(.12, .5, q.x) * smoothstep(.75, .95, q.y);
p.y += jaw * (q.y > 1.02 ? 1. : -1.) * (sin(beat * 1.1) * .5 + .5) * .05;
p.x += high * sin(beat * .9 + p.y) * .07;
p.z += high * (sin(beat * .7 + p.y * 1.5) * .07 + glance * .09);
float arms = smoothstep(.3, .5, length(q.xz)) * (1. - smoothstep(.7, .9, q.y));
p.y += arms * (sin(beat * 1.6 + p.x * 5. + p.z * 7.) * .5 + .5) * .05;`,
  statue: '',
  // A machine that stamps, a lift that creaks up and down, and somebody at the top trying to look steady.
  stilts: `
float legs = 1. - smoothstep(.8, .92, q.y);
float which = clamp(q.z / .06, -1., 1.);
float bent = max(0., cos(stride) * which) * walk * legs;
p.xy = turn(p.xy, vec2(0., .88), sin(stride) * which * .32 * walk * legs);
p.y += bent * .1 * (1. - smoothstep(.44, .84, q.y));
float top = smoothstep(.8, .92, q.y);
p.y += top * walk * abs(cos(stride)) * .03;
float lift = smoothstep(1.02, 1.21, q.y);
p.y += lift * (sin(beat * .8) * .5 + .5) * .05;
float man = smoothstep(1.21, 1.3, q.y);
p.yz = turn(p.yz, vec2(1.235, 0.), man * (sin(beat * 1.3) * .03 + walk * sin(stride) * .1));
p.xy = turn(p.xy, vec2(0., 1.235), man * (sin(beat * .9) * .025 + walk * .05));
p.xz = turn(p.xz, vec2(0.), man * sin(beat * .7) * .08);
p.xz = turn(p.xz, vec2(0.), glance * .5 * smoothstep(1.71, 1.8, q.y) * (1. - smoothstep(.12, .22, length(q.xz))));`,
  // Too round to walk, so it rocks from one short leg to the other. The face is the body, so all of it looks about.
  egg: `
float foot = (1. - smoothstep(.27, .44, q.y)) * (1. - smoothstep(.33, .42, abs(q.z))) * clamp(q.z / .06, -1., 1.);
p.xy = turn(p.xy, vec2(0., .4), sin(stride) * foot * .6 * walk);
p.y += max(0., cos(stride) * foot) * walk * .09;
float top = smoothstep(.28, .5, q.y);
float tip = sin(beat * 1.1) * .035 + walk * sin(stride) * .17;
p.yz = turn(p.yz, vec2(.2, 0.), top * tip);
p.xy = turn(p.xy, vec2(0., .2), top * (sin(beat * .8) * .03 - walk * .07));
p.y += top * (sin(beat * 1.9) * .012 + walk * abs(cos(stride)) * .04);
p.xz = turn(p.xz, vec2(0.), top * (glance * .3 + walk * sin(stride) * .12));
float arms = smoothstep(.5, .6, abs(q.z)) * (1. - smoothstep(1.3, 1.5, q.y));
p.y += arms * sin(beat * 1.9 - 1.) * .025;`,
  // A box on two hoses. It nods to the music, and so does the foam finger. Each arm is known by a number of its own.
  boombox: `
p /= .68;
q /= .68;
float up = smoothstep(.45, 1., q.y);
float foot = (1. - up) * clamp(q.z / .06, -1., 1.);
p.xy = turn(p.xy, vec2(-.17, 1.02), sin(stride) * foot * .5 * walk);
p.y += max(0., cos(stride) * foot) * walk * .13;
float nods = abs(sin(beat * 2.6));
if (q.z < -2.) p.yz = turn(p.yz, vec2(2.2, -1.17), sin(beat * 2.6) * .09);
if (q.z > 2.) p.yz = turn(p.yz, vec2(2.24, 1.17), sin(beat * 1.3) * .03);
p.y -= up * (1. - walk) * nods * .035;
p.yz = turn(p.yz, vec2(.6, 0.), up * (sin(beat * 1.3) * .02 + walk * sin(stride) * .09));
p.xy = turn(p.xy, vec2(0., 1.), up * (nods * .018 - walk * .05));
p.y += up * walk * abs(cos(stride)) * .05;
p.xz = turn(p.xz, vec2(0.), up * (glance * .16 + walk * sin(stride) * .08));
p *= .68;`,
  // A bulb that stays where it is, a flower on a long neck, two tendrils, and a heart that beats. Known by numbers of their own as well.
  bloom: `
p /= .57;
q /= .57;
float beats = max(pow(max(0., sin(beat * 3.)), 6.), .6 * pow(max(0., sin(beat * 3. - .9)), 6.));
if (q.x > 8.) p = vec3(.86, .83, 0.) + (p - vec3(.86, .83, 0.)) * (1. + .13 * beats);
float reach = abs(q.z) > 2. ? smoothstep(.3, 1.3, abs(p.z)) : 0.;
p.y += reach * sin(beat * .9 + sign(p.z)) * .07;
p.x += reach * sin(beat * .7 + sign(p.z) * 2.) * .06;
float high = abs(q.z) > 2. ? 0. : q.y > 2.95 && q.y < 3.05 && q.z == 0. ? 1. : smoothstep(1.7, 2.7, q.y);
p.xy = turn(p.xy, vec2(-.12, 1.7), high * sin(beat * .8) * .035);
p.yz = turn(p.yz, vec2(1.7, 0.), high * sin(beat * .55) * .05);
p.xz = turn(p.xz, vec2(-.1, 0.), high * glance * .22);
p *= .57;`,
  creeper: `
float high = smoothstep(.1, 1.4, p.y);
p.x += high * sin(beat * 1.1 + p.y * 1.6) * .07;
p.z += high * (sin(beat * .8 + p.y * 1.8) * .07 + glance * .07);`,
  // Nothing moves but the paper of the cones.
  stack: `
if (q.x > 2.) p.x += .02 * max(0., sin(beat * 5.2));`,
  crawler: `
float legs = smoothstep(.15, .34, abs(q.z)) * (1. - smoothstep(.3, .38, q.x) * (1. - smoothstep(.22, .34, abs(q.z))));
float when = stride + q.x * 9. + side * 1.57;
p.y += legs * walk * max(0., sin(when)) * .13;
p.x += legs * walk * cos(when) * .1;
// Now and then a foot taps.
p.y += legs * (1. - walk) * max(0., sin(beat * 7. + q.x * 9.)) * .035 * smoothstep(.55, .7, noise3(vec3(beat * .7, q.x * 4., side)));
float body = 1. - legs;
p.y += body * (sin(beat * 2.1) * .016 + walk * sin(stride * 2.) * .015);
p.yz *= 1. + body * smoothstep(.12, -.12, q.x) * sin(beat * 2.1 + .8) * .035;
float head = smoothstep(.28, .6, q.x);
p.z += head * glance * .16;
p.y += head * sin(beat * 1.3) * .012;
p.z += side * max(0., sin(beat * 5.)) * .035 * smoothstep(.54, .72, q.x);
float tail = smoothstep(-.34, -.46, q.x) * max(smoothstep(.5, .9, -q.x), smoothstep(.55, .85, q.y));
p.z += tail * sin(beat * 1.4 + q.y * 3.) * .11;
p.y += tail * sin(beat * 2.3) * .02;`,
  brute: `
float arm = smoothstep(.34, .43, abs(q.z)) * (1. - smoothstep(1., 1.15, q.y));
p.xy = turn(p.xy, vec2(0., 1.12), arm * (-sin(stride) * side * .45 * walk + sin(beat * 1.2 + side * .4) * .05));
float leg = (1. - arm) * (1. - smoothstep(.4, .62, q.y)) * clamp(q.z / .06, -1., 1.);
p.xy = turn(p.xy, vec2(0., .6), sin(stride) * leg * .42 * walk);
p.y += max(0., cos(stride) * leg) * walk * .07;
float top = smoothstep(.45, .85, q.y);
p.y += top * (sin(beat * 1.2) * .022 + walk * abs(cos(stride)) * .04);
p.xz *= 1. + top * (1. - arm) * sin(beat * 1.2) * .022;
p.z += smoothstep(.1, 1.2, q.y) * (sin(beat * .6) * .025 + walk * sin(stride) * .06);
float face = smoothstep(.1, .24, q.x) * smoothstep(1., 1.12, q.y) * (1. - smoothstep(.24, .32, abs(q.z)));
p.xz = turn(p.xz, vec2(.05, 0.), glance * .4 * face);`,
};

/** The code that bends a model, by itself, so that `lab/bends.ts` can measure what it does. */
export const bendCode = (build: Build): string => `uniform float beat, walk, stride, left;
uniform vec2 swing;
attribute vec3 about;
${NOISE}
vec2 turn(vec2 p, vec2 about, float a) { p -= about; return about + vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a)); }
// Roots stay where they are in the floor, however the rest turns round.
vec3 rooted(vec3 p) {
  ${build === 'bloom' || build === 'creeper' ? 'if (dot(about, about) < 1e-6) p.xz = turn(p.xz, vec2(0.), stride);' : ''}
  return p;
}
#define HEAD_TURNS smoothstep(1.17, 1.29, q.y) * (1. - smoothstep(.2, .3, length(q.xz)))
// q says whom a point goes along with: itself if it is soft, or the middle or grip of something solid.
vec3 bend(vec3 p, vec3 q, float loose) {
  float side = q.z < 0. ? -1. : 1.;
  // Looks one way for a while, then another.
  float look = beat * .45;
  float glance = mix(hash31(vec3(floor(look), 3., 1.)), hash31(vec3(floor(look) + 1., 3., 1.)), smoothstep(.8, 1., fract(look))) * 2. - 1.;
  glance *= 1. - walk;
  ${BENDS[build]}
  return p;
}`;

/** Wings hang down from where they grow once there is nobody left to hold them up. */
const DROOP = (build: Build) => `uniform float limp;
vec2 hang(vec2 v, vec2 at, float a) { v -= at; return at + vec2(cos(a) * v.x - sin(a) * v.y, sin(a) * v.x + cos(a) * v.y); }
vec3 droop(vec3 p, float much) {
  if (much <= 0.) return p;
  float side = p.z < 0. ? -1. : 1.;
  ${build === 'queen' ? 'p.yz = hang(p.yz, vec2(1.18, .1 * side), side * much * 1.25);' : build === 'wasp' ? 'p.zy = hang(p.zy, vec2(.05 * side, .92), -side * much * .9);' : ''}
  return p;
}`;

export class Pose {
  readonly material: MeshStandardMaterial = realMaterial();
  private readonly beat = { value: 0 };
  private readonly walk = { value: 0 };
  /** How much of a swarm there is, from 0 to 1. */
  readonly left = { value: 1 };
  /** From 0 to 1, how much a heap of bones is rattling. */
  rattle = 0;
  private readonly stride = { value: 0 };
  /** How far the waist is turned, and from 0 to 1 how flat an axe is held. */
  readonly swing = { value: new Vector2() };
  /** Where every joint is while something is acted out, or null if nothing ever is. */
  readonly rig: Rig | null = rig.on ? new Rig() : null;
  /** Its shadow, bent the same way. */
  readonly depth: MeshDepthMaterial | null = null;
  /** What the paint of a `hero` is multiplied with: see `paintOf` in `body/index.ts`. White is the first player's. */
  readonly team = { value: new Color(0xffffff) };
  /** Its feet are somebody else's business for now. */
  held = false;
  /** So that no two breathe together. */
  private readonly own = Math.random() * 60;
  /** Which way it faced when it took root. */
  private set: number | null = null;
  private last: { x: number; z: number; yaw: number } | null = null;

  constructor(readonly build: Build) {
    const { material } = this;
    const before = material.onBeforeCompile;
    material.customProgramCacheKey = () => `pose ${build}`;
    material.onBeforeCompile = (s, renderer) => {
      before.call(material, s, renderer);
      Object.assign(s.uniforms, { beat: this.beat, walk: this.walk, stride: this.stride, swing: this.swing, left: this.left });
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>
${bendCode(build)}`)
        .replace('#include <begin_vertex>\n', '#include <begin_vertex>\ntransformed = bend(position, about, surface.w < 0. ? 1. : 0.);\n');

      if (build === 'hero') worn(s, this.team);
      // Light falls on it the way it is turned.
      if (this.rig) {
        Object.assign(s.uniforms, { bones: this.rig.bones, rigged: this.rig.rigged, limp: this.rig.limp, curl: this.rig.curl });
        s.vertexShader = s.vertexShader
          .replace('#include <common>', `#include <common>\n${RIG_CODE}\n${CURL_CODE}\n${DROOP(build)}`)
          .replace('glance *= 1. - walk;', 'glance *= (1. - walk) * (1. - rigged);')
          .replace('transformed = bend(position, about, surface.w < 0. ? 1. : 0.);', `float loosely = surface.w < 0. ? 1. : 0.;
vec3 drawn = curled(droop(rooted(position), loosely * limp));
transformed = mix(bend(rigTurn(drawn, 1.), about, loosely), rigTurn(drawn, 1.), limp);`)
          .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = rigTurn(rooted(curledNormal(objectNormal)), 0.);');
        // The dead smoulder away in patches.
        Object.assign(s.uniforms, { fade: this.rig.fade, ember: this.rig.ember, singed: this.rig.singed, dead: this.rig.dead });
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float fade, singed, dead; uniform vec3 ember;')
          .replace('#include <color_fragment>', `#include <color_fragment>
// Burnt black, with a little of what it was still showing.
if (singed > 0.) { float soot = singed * (.72 + .28 * smoothstep(.2, .6, noise3(vSpot * 6.))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018, .015, .013), soot); }`)
          .replace('#include <roughnessmap_fragment>', `// Grey and dull, and darker towards the floor: nobody is at home.
if (dead > 0.) { float grey = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(grey), diffuseColor.rgb, .2) * vec3(.36, .39, .44), dead); }
#include <roughnessmap_fragment>`)
          // Eyes, lamps and whatever else shone.
          .replace('#include <lights_physical_fragment>', 'totalEmissiveRadiance *= 1. - dead;\n#include <lights_physical_fragment>')
          .replace('#include <emissivemap_fragment>', `float left = 1.;
if (fade > 0.) { left = noise3(vSpot * 9.) * .7 + noise3(vSpot * 27.) * .3 - fade * 1.02 + .02; if (left < 0.) discard; }
#include <emissivemap_fragment>`)
          .replace('#include <opaque_fragment>', 'if (fade > 0.) outgoingLight = outgoingLight * (1. - fade * .7) + ember * smoothstep(.055, 0., left);\n#include <opaque_fragment>');
      }
    };
    if (!this.rig) return;
    const { bones, rigged, curl } = this.rig;
    this.depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    this.depth.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { bones, rigged, curl });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${RIG_CODE}\n${CURL_CODE}`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = rigTurn(curled(position), 1.);');
    };
  }

  /** Ready for someone else. Used again, because throwing the last one away means building its shader again. */
  reset(): void {
    this.last = null;
    this.set = null;
    this.walk.value = 0;
    this.left.value = 1;
    this.rattle = 0;
    this.swing.value.set(0, 0);
    this.material.color.set(0xffffff);
    this.team.value.set(0xffffff);
    this.held = false;
    this.rig?.rest();
  }

  /** `x` and `z` are where it stands now, and `yaw` which way it faces. */
  update(now: number, dt: number, x: number, z: number, yaw: number): void {
    if (this.build === 'bloom' || this.build === 'creeper') {
      this.beat.value = Math.floor((now / 1000 + this.own) * POSES_A_SECOND) / POSES_A_SECOND % 3600;
      this.set ??= yaw;
      this.stride.value = yaw - this.set;
      return;
    }
    // A crab's feet have to patter round when it turns on the spot.
    const round = this.last && this.build === 'crab' ? Math.abs(yaw - this.last.yaw) : 0;
    const far = this.last ? Math.hypot(x - this.last.x, z - this.last.z) + (round < 0.6 ? round * 1.3 : 0) : 0;
    this.last = { x, z, yaw };
    // A long jump is an undo or a shove, not a step.
    const walking = far > 0.001 && far < 0.8 && !this.held;
    if (walking) this.stride.value = (this.stride.value + far * Math.PI * (this.build === 'crawler' || this.build === 'bug' || this.build === 'crab' ? 3 : this.build === 'egg' ? 2 : this.build === 'stilts' || this.build === 'boombox' ? 1.3 : 1.15 / (TALLER[this.build] ?? 1))) % (Math.PI * 2);
    this.walk.value += ((this.build === 'heap' ? this.rattle : walking ? 1 : 0) - this.walk.value) * Math.min(1, dt * 14);
    this.beat.value = Math.floor((now / 1000 + this.own) * POSES_A_SECOND) / POSES_A_SECOND % 3600;
  }
}
