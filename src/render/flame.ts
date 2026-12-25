import { BoxGeometry, type BufferGeometry, CustomBlending, Data3DTexture, LinearFilter, OneFactor, OneMinusSrcAlphaFactor, RedFormat, RepeatWrapping, ShaderMaterial } from 'three';
import { dice } from '../engine/random';

/** Room for one fire. A little wider than its tile, so that neighbours run together. */
const WIDE = 1.36;
const TALL = 1.35;
/** The most looks each pixel takes into a fire. With many fires it takes fewer, because there is less time for each. */
const STEPS = 26;
export const stepsFor = (fires: number) => (fires > 24 ? 11 : fires > 6 ? 16 : STEPS);
const TONGUES = 7;

export const flameGeometry = (): BufferGeometry => new BoxGeometry(WIDE, TALL, WIDE).translate(0, TALL / 2 + 0.01, 0);

/**
 * Fire with real depth. Each pixel looks through the box in small steps and adds up the heat on the way, so every
 * side, and the view from above, shows different tongues in front of each other.
 */
export function flameMaterial(time: { value: number }, steps: { value: number }, cloud: Data3DTexture): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { time, steps, cloud: { value: cloud } },
    vertexShader: `
varying vec3 vAt;
flat varying vec3 vFoot;
// How strongly it burns, from 0 to 1, which is the size the instance was given.
flat varying float vLeft;
void main() {
  vFoot = instanceMatrix[3].xyz;
  vLeft = instanceMatrix[0][0];
  vAt = position + vFoot;
  gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.);
}`,
    fragmentShader: `
precision highp sampler3D;
uniform sampler3D cloud; uniform float time, steps;
varying vec3 vAt;
flat varying vec3 vFoot;
flat varying float vLeft;
float roll(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// Where each tongue stands, how tall it is just now, and how thick.
vec4 tongues[${TONGUES}];
float heat(vec3 p) {
  // Hot air climbs, and drags the flame about more the higher it gets.
  vec3 q = p + vFoot * 1.7;
  float up = time * 1.05;
  vec2 lean = vec2(texture(cloud, vec3(q.x, q.y - up, q.z) * .55).r, texture(cloud, vec3(q.z + 3.1, q.y - up, q.x + 1.7) * .55).r) - .5;
  vec2 at = p.xz + lean * (.12 + p.y * .85);
  float sum = 0.;
  for (int i = 0; i < ${TONGUES}; i++) {
    vec4 t = tongues[i];
    float k = p.y / t.z;
    if (k > 1. || t.w < .01) continue;
    // Narrow at the foot, widest low down, and drawn out to a point.
    float r = t.w * (1.05 + .55 * k) * pow(1. - k, .85) * 1.25;
    // Tongues bend in towards the middle, where the draught is.
    float d = length(at - t.xy * (1. - .55 * k)) / max(r, .01);
    // Added up, so that they are one fire at the foot and come apart higher up.
    float own = max(0., 1. - d) * (1.1 - .5 * k);
    sum += own * own;
  }
  if (sum <= .002) return 0.;
  sum = sqrt(sum);
  // Torn into licks, stretched upwards, with finer ones on top.
  float torn = texture(cloud, vec3(q.x + lean.x * .4, q.y * .42 - up * .75, q.z + lean.y * .4) * 2.3).r * .62
    + texture(cloud, vec3(q.x, q.y * .5 - up * 1.1, q.z) * 5.3).r * .38;
  return sum * 1.75 - (1. - vLeft) * .32 - smoothstep(.27, .68, torn) * (.8 + min(p.y, .35) * .75 + p.y * .7);
}
void main() {
  for (int i = 0; i < ${TONGUES}; i++) {
    float n = float(i);
    vec2 own = vFoot.xz + n * 7.3;
    float a = n * 2.4 + roll(own) * 1.6 + vFoot.x;
    // One big one in the middle, and the rest round about it.
    float far = i == 0 ? .05 : .17 + .2 * roll(own + 3.);
    float beat = sin(time * (2.1 + roll(own + 5.) * 2.3) + n * 2.) * .5 + .5;
    float tall = i == 0 ? 1.02 + .22 * beat : (.36 + .42 * roll(own + 9.)) * (.7 + .5 * beat);
    // A dying fire loses its tongues one by one, the middle one last, and what is left gutters.
    float goes = i == 0 ? 0. : .12 + .4 * roll(own + 11.);
    float alive = smoothstep(goes, goes + .48, vLeft);
    tall *= mix(.22, 1., alive) * (1. - (1. - alive) * .45 * (.5 + .5 * sin(time * (11. + n) + n * 4.)));
    tongues[i] = vec4(cos(a) * far, sin(a) * far, tall, (i == 0 ? .25 : .13 + .07 * roll(own + 1.)) * sqrt(alive));
  }
  vec3 ray = normalize(vAt - cameraPosition);
  vec3 low = vFoot + vec3(-${WIDE / 2}, .01, -${WIDE / 2}), high = low + vec3(${WIDE}, ${TALL}, ${WIDE});
  vec3 a = (low - cameraPosition) / ray, b = (high - cameraPosition) / ray;
  vec3 far3 = max(a, b), near3 = min(a, b);
  float near = max(max(near3.x, near3.y), max(near3.z, 0.)), far = min(far3.x, min(far3.y, far3.z));
  float step = (far - near) / steps;
  float t = near + step * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  vec3 color = vec3(0.);
  float through = 1.;
  for (int i = 0; i < int(steps) && through > .03; i++, t += step) {
    vec3 p = cameraPosition + ray * t - vFoot;
    float h = heat(p);
    if (h <= 0.) continue;
    h = min(h, 1.3);
    // Deep red at the edges, orange, and yellow only in the heart of it.
    vec3 hot = mix(vec3(.75, .05, .004), vec3(1.5, .2, .008), smoothstep(.05, .4, h));
    hot = mix(hot, vec3(2.1, .62, .04), smoothstep(.4, .9, h));
    hot = mix(hot, vec3(2.7, 1.35, .22), smoothstep(.95, 1.3, h) * (1. - .7 * p.y));
    float solid = 1. - exp(-smoothstep(0., .3, h) * (3.5 + 9. * h) * step);
    color += hot * solid * through;
    through *= 1. - solid;
  }
  float all = 1. - through;
  if (all < .01) discard;
  gl_FragColor = vec4(color / all, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * all, all * .9);
}`,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    transparent: true,
    depthWrite: false,
  });
}

/** Cloudy noise that repeats without a seam. */
export function cloudTexture(): Data3DTexture {
  const n = 32;
  const roll = dice(5);
  const out = new Float32Array(n ** 3);
  for (const [cells, much] of [[4, 0.55], [8, 0.3], [16, 0.15]] as const) {
    const grid = Float32Array.from({ length: cells ** 3 }, () => roll(1000) / 1000);
    const get = (x: number, y: number, z: number) => grid[(x % cells) + cells * ((y % cells) + cells * (z % cells))]!;
    for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
      const [a, b, c] = [(x / n) * cells, (y / n) * cells, (z / n) * cells];
      const [ix, iy, iz] = [a | 0, b | 0, c | 0];
      const [fx, fy, fz] = [a - ix, b - iy, c - iz].map((t) => t * t * (3 - 2 * t)) as [number, number, number];
      const row = (dy: number, dz: number) => get(ix, iy + dy, iz + dz) * (1 - fx) + get(ix + 1, iy + dy, iz + dz) * fx;
      out[i] = out[i]! + much * ((row(0, 0) * (1 - fy) + row(1, 0) * fy) * (1 - fz) + (row(0, 1) * (1 - fy) + row(1, 1) * fy) * fz);
    }
  }
  const t = new Data3DTexture(Uint8Array.from(out, (v) => v * 255), n, n, n);
  t.format = RedFormat;
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
