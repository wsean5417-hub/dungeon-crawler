/** The surface of the player: chipped and scratched paint with metal under it, woven cloth, rubber, wood, and a visor that mirrors the room. */
import type { Color, WebGLProgramParametersWithUniforms } from 'three';
import { KIND } from './kit';

/** Comes after what `realMaterial` and `Pose` put in, and leaves both as they are. `team` is how the paint differs from rust, for each player. */
export function worn(s: Pick<WebGLProgramParametersWithUniforms, 'uniforms' | 'vertexShader' | 'fragmentShader'>, team: { value: Color }): void {
  s.uniforms.team = team;
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 detail; varying vec4 vDetail; varying vec3 vRest;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDetail = detail; vRest = normal;');
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec4 vDetail; varying vec3 vRest; uniform vec3 team;')
    .replace('#include <roughnessmap_fragment>', `
float kind = floor(vDetail.x * 15.9375 + .5), edge = vDetail.y, crease = vDetail.z;
// How large a pixel is on the model. What is smaller than that fades out rather than sparkles.
float pixel = length(fwidth(vSpot)), near = 1. - smoothstep(.0016, .0065, pixel), nearer = 1. - smoothstep(.0007, .0024, pixel);
float bare = 0., high = 0., rougher = 0.;
bool painted = kind == ${KIND.paint}. || kind == ${KIND.suit}.;
if (kind == ${KIND.suit}.) diffuseColor.rgb *= team;
if (vSurface.z == 0.) {
  vec3 w = abs(normalize(vRest));
  // Laid out along the two directions the surface runs in.
  vec2 flatly = w.x > w.y && w.x > w.z ? vSpot.zy : w.y > w.z ? vSpot.xz : vSpot.xy;
  if (kind == ${KIND.camo}.) {
    // Printed in patches of a darker and a paler tone, washed out by now.
    float blot = noise3(vSpot * vec3(15., 21., 15.) + 5.) * .7 + noise3(vSpot * vec3(37., 45., 37.)) * .3;
    diffuseColor.rgb *= mix(1., .6, smoothstep(.54, .57, blot)) * mix(1., 1.35, smoothstep(.41, .38, blot));
    kind = ${KIND.cloth}.;
  }
  float speck = noise3(vSpot * 58.) * .62 + noise3(vSpot * 131. + 9.) * .38;
  if (painted) {
    float much = edge * .41 + dirt * .4 + speck * .62 - 1.;
    bare = smoothstep(0., .035, much);
    // Scratches, long and thin, most of them where it is worn anyway.
    if (near > 0.) {
      vec2 r = vec2(flatly.x * .82 + flatly.y * .57, flatly.y * .82 - flatly.x * .57);
      float bow = noise3(vSpot * 9.) * 5.;
      float a = noise3(vec3(flatly.x * 9., flatly.y * 260. + bow * 2., 3.)), b = noise3(vec3(r.x * 7., r.y * 300. + bow, 8.));
      float line = max(smoothstep(.87, .97, a), smoothstep(.88, .97, b)) * smoothstep(.5, .68, noise3(vSpot * 17. + 4.));
      bare = max(bare, line * .75 * near);
    }
    // From afar, chips would only be noise.
    bare *= mix(.3, 1., near);
    // The coat below shows round every chip.
    diffuseColor.rgb *= 1. - .5 * smoothstep(-.07, -.005, much) * (1. - bare);
    // Sun and dust take the colour out here and there.
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.4))) * vec3(1.1, 1., .88), .16 * smoothstep(.45, .75, wear));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .315, .3), bare * .85);
    high = -bare * .0012 + speck * .0005;
  } else if (kind == ${KIND.cloth}.) {
    vec2 thread = flatly / .0042;
    vec2 cell = abs(fract(thread) - .5) * 2.;
    float over = mod(floor(thread.x) + floor(thread.y), 2.);
    float weave = mix(1. - cell.x * cell.x, 1. - cell.y * cell.y, over);
    float shown = 1. - smoothstep(.0008, .0024, pixel);
    diffuseColor.rgb *= mix(1., .68 + .5 * weave, shown);
    // Where it rubs it is paler.
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.7 + .006, (edge * .5 + smoothstep(.55, .8, speck) * .3) * (1. - crease));
    high = weave * .0007 * shown + abs(noise3(vSpot * vec3(24., 40., 24.)) - .5) * .009;
    rougher = .1;
  } else if (kind == ${KIND.rubber}.) {
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + vec3(.012, .011, .01), edge * smoothstep(.35, .7, speck) + .25 * smoothstep(.5, .75, dirt));
    high = noise3(vSpot * 190.) * .0009 * near + abs(noise3(vSpot * 34.) - .5) * .004;
  } else if (kind == ${KIND.metal}.) {
    bare = smoothstep(.55, .95, edge * .8 + speck * .5) * mix(.25, 1., near);
    diffuseColor.rgb = mix(diffuseColor.rgb, max(diffuseColor.rgb * 1.6, vec3(.3, .305, .31)), bare * .65);
    float drawn = noise3(vec3(flatly.x * 16., flatly.y * 520., 1.));
    diffuseColor.rgb *= mix(1., .9 + .2 * drawn, nearer);
    rougher = (drawn - .5) * .1 * near - bare * .12;
    high = drawn * .0004 * nearer;
  } else if (kind == ${KIND.wood}.) {
    float ring = noise3(vSpot * vec3(9., 70., 70.)), pore = noise3(vSpot * vec3(40., 330., 330.));
    diffuseColor.rgb *= (.7 + .5 * ring) * mix(1., .7 + .5 * pore, near);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .085, .05), edge * smoothstep(.45, .75, speck) * .5);
    high = ring * .0015 + pore * .0008 * near;
  } else if (kind == ${KIND.glass}.) {
    diffuseColor.rgb = mix(vec3(.075, .09, .115), vec3(.012), smoothstep(.72, 1., edge));
  }
  // Dirt gathers in corners, and stays there.
  if (kind != ${KIND.glass}.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .024, .018), smoothstep(.2, .9, crease) * (.4 + .4 * speck) * mix(.6, 1., near));
}
#include <roughnessmap_fragment>`)
    .replace('#include <normal_fragment_begin>', `
if (kind == ${KIND.glass}.) { roughnessFactor = .045 + .1 * smoothstep(.55, .8, wear) + .3 * smoothstep(.85, 1., edge); metalnessFactor = 1.; }
else {
  roughnessFactor = clamp(mix(roughnessFactor, .34, painted ? bare : 0.) + rougher + crease * .3, .08, 1.);
  if (painted) metalnessFactor = mix(metalnessFactor, .85, bare);
}
#include <normal_fragment_begin>`)
    .replace('#include <emissivemap_fragment>', `
{
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float d = dot(sx, r1);
  normal = normalize(abs(d) * normal - sign(d) * (dFdx(high) * r1 + dFdy(high) * r2));
}
#include <emissivemap_fragment>`)
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
if (kind == ${KIND.glass}.) {
  // Lamps and a pale wall, as if there were always something to mirror.
  vec3 back = reflect(-normalize(vViewPosition), normal);
  float lamp = smoothstep(.3, .36, back.y) * smoothstep(.62, .56, back.y) * smoothstep(.62, .5, abs(back.x + .12)) * (1. - .75 * smoothstep(.045, .03, abs(back.x + .12)));
  float wall = smoothstep(-.12, .3, back.y) * .05 + smoothstep(-.2, -.75, back.y) * .035;
  float rim = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.);
  totalEmissiveRadiance += (vec3(.62, .8, .95) * (lamp * .3 + rim * .16) + vec3(.5, .62, .75) * wall) * (1. - smoothstep(.8, 1., edge));
}`);
}
