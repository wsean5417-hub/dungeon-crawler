/** What check.mjs measures inside the browser. Not part of the listening page. */
import { GROUPS, keyOf } from './catalog';
import { Mixer, seeded, Stage } from './kit';
import { bake, levelOf, looseness } from './play';
import { KINDS, type Sound, type Version } from './types';

const RATE = 44100;
/** Room for the longest sound and its echo. */
const SECONDS = 6;
const BANDS = 18;

export interface Report {
  key: string;
  kind: string;
  target: number;
  longest: number;
  loop: boolean;
  loudness: number;
  /** Loudness on a small speaker that plays little below 350 Hz. */
  small: number;
  peak: number;
  length: number;
  offset: number;
  /** Largest sample at the very start and end, against the peak. */
  edges: number;
  nodes: number;
  /** How much the join of a loop stands out from the rest: 1 is not at all. */
  seam: number;
  bands: number[];
  shape: number[];
  /** From 0 for hiss to 1 for a clear note. */
  pitched: number;
  idea: boolean;
  /** Which group it is in. */
  group: string;
  /** Loudness from 300 to 3000 Hz, where warnings are heard: its height, and how it goes, every 50 ms. */
  middle: number;
  course: number[];
}

interface Biquad { b: [number, number, number]; a: [number, number] }

/** Standard filter formulas. */
function highpass(f: number, rate: number): Biquad {
  const w = (2 * Math.PI * f) / rate;
  const alpha = Math.sin(w) / Math.SQRT2;
  const c = Math.cos(w);
  const a0 = 1 + alpha;
  return { b: [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0], a: [(-2 * c) / a0, (1 - alpha) / a0] };
}
/** The ear hears high notes as louder: 4 dB above about 1500 Hz, as loudness meters assume. */
function shelf(rate: number): Biquad {
  const A = 10 ** (4 / 40);
  const w = (2 * Math.PI * 1500) / rate;
  const c = Math.cos(w);
  const k = 2 * Math.sqrt(A) * (Math.sin(w) / Math.SQRT2);
  const a0 = A + 1 - (A - 1) * c + k;
  return {
    b: [(A * (A + 1 + (A - 1) * c + k)) / a0, (-2 * A * (A - 1 + (A + 1) * c)) / a0, (A * (A + 1 + (A - 1) * c - k)) / a0],
    a: [(2 * (A - 1 - (A + 1) * c)) / a0, (A + 1 - (A - 1) * c - k) / a0],
  };
}
function run(x: Float32Array, { b, a }: Biquad): Float32Array {
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = b[0] * x[i]! + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2;
    x2 = x1; x1 = x[i]!; y2 = y1; y1 = v;
    y[i] = v;
  }
  return y;
}
const db = (power: number) => 10 * Math.log10(power + 1e-12);

/** Loudest stretch of `seconds`, or the average of everything if that is null. */
function loudness(sides: Float32Array[], rate: number, seconds: number | null, small = false): number {
  const power = new Float64Array(sides[0]!.length);
  for (const x of sides) {
    let y = run(run(x, shelf(rate)), highpass(38, rate));
    if (small) y = run(run(y, highpass(350, rate)), highpass(350, rate));
    for (let i = 0; i < y.length; i++) power[i]! += y[i]! * y[i]!;
  }
  if (seconds === null) return -0.7 + db(power.reduce((a, b) => a + b, 0) / power.length);
  const n = Math.floor(seconds * rate);
  let sum = 0;
  let best = 0;
  for (let i = 0; i < power.length; i++) {
    sum += power[i]! - (i >= n ? power[i - n]! : 0);
    best = Math.max(best, sum);
  }
  return -0.7 + db(best / n);
}

/** Strength in each of the bands from 60 Hz to 14 kHz, found with a bank of filters. */
function spectrum(x: Float32Array, rate: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < BANDS; i++) {
    const f = 60 * (14000 / 60) ** (i / (BANDS - 1));
    const w = (2 * Math.PI * f) / rate;
    const alpha = Math.sin(w) / 6;
    const a0 = 1 + alpha;
    const band: Biquad = { b: [alpha / a0, 0, -alpha / a0], a: [(-2 * Math.cos(w)) / a0, (1 - alpha) / a0] };
    const y = run(run(x, band), band);
    let sum = 0;
    for (const v of y) sum += v * v;
    out.push(sum);
  }
  const top = Math.max(...out);
  return out.map((v) => Math.max(-45, db(v / top)));
}

/** How closely the loudest moment repeats itself, which notes do and hiss does not. */
function pitched(x: Float32Array, middle: number, rate: number): number {
  const n = Math.floor(rate * 0.03);
  const start = Math.max(0, Math.min(x.length - 2 * n, middle));
  if (x.length < 2 * n) return 0;
  let best = 0;
  let low = false;
  for (let lag = Math.floor(rate / 5000); lag < n; lag++) {
    let xy = 0, xx = 0, yy = 0;
    for (let i = start; i < start + n; i++) {
      xy += x[i]! * x[i + lag]!;
      xx += x[i]! ** 2;
      yy += x[i + lag]! ** 2;
    }
    const match = xy / Math.sqrt(xx * yy + 1e-12);
    // Skips the first lags, where everything resembles itself.
    if (match < 0.3) low = true;
    if (low) best = Math.max(best, match);
  }
  return best;
}

function lowpass(f: number, rate: number): Biquad {
  const w = (2 * Math.PI * f) / rate;
  const alpha = Math.sin(w) / Math.SQRT2;
  const c = Math.cos(w);
  const a0 = 1 + alpha;
  return { b: [(1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0], a: [(-2 * c) / a0, (1 - alpha) / a0] };
}

function analyse(s: Sound, v: Version, sides: Float32Array[], rate: number, nodes: number): Report {
  const mono = sides[0]!.map((x, i) => (x + sides[1]![i]!) / 2);
  const step = Math.floor(rate * 0.005);
  let peak = 0;
  let sum = 0;
  for (const side of sides) for (const x of side) peak = Math.max(peak, Math.abs(x));
  for (const x of mono) sum += x;
  const env: number[] = [];
  for (let i = 0; i + step <= mono.length; i += step) {
    let p = 0;
    for (let j = i; j < i + step; j++) p += mono[j]! ** 2;
    env.push(Math.sqrt(p / step));
  }
  const loudest = Math.max(...env);
  let last = env.length - 1;
  while (last > 0 && env[last]! < loudest * 0.012) last--;
  const loop = s.loop !== undefined;
  // Silence after the end is not worth measuring.
  const ending = mono.length - 200;
  if (!loop) sides = sides.map((x) => x.subarray(0, Math.max(rate * 0.3, (last + 20) * step)));
  const heard = loop ? mono : mono.subarray(0, (last + 1) * step);
  // The first 100 slices of 10 ms for effects, or 100 even slices of a loop.
  const per = loop ? env.length / 100 : 2;
  const shape = Array.from({ length: 100 }, (_, i) => Math.max(0, ...env.slice(Math.floor(i * per), Math.max(Math.floor(i * per) + 1, Math.floor((i + 1) * per)))) / loudest);

  // The size of the jump over the join against the usual size of a jump, and the same for loudness on either side.
  let seam = 1;
  if (loop) {
    const jumps: number[] = [];
    for (let i = 1; i < mono.length; i += 7) jumps.push(Math.abs(mono[i]! - mono[i - 1]!));
    const near = [...mono.subarray(0, 400)].map((x, i) => (i ? Math.abs(x - mono[i - 1]!) : 0));
    jumps.sort((a, b) => a - b);
    const usual = Math.max(jumps[Math.floor(jumps.length * 0.99)]!, Math.max(...near), 1e-5);
    seam = Math.max(1, Math.abs(mono[0]! - mono.at(-1)!) / usual);
  }
  const middle = sides.map((x) => run(run(x, highpass(300, rate)), lowpass(3000, rate)));
  const group = GROUPS.find((g) => g.sounds.includes(s))!;
  return {
    idea: group.idea ?? false, group: group.id,
    middle: loop ? 0 : loudness(middle, rate, 0.2),
    course: loop ? [] : Array.from({ length: Math.floor(middle[0]!.length / rate / 0.05) }, (_, i) =>
      loudness(middle.map((x) => x.subarray(Math.floor(i * 0.05 * rate), Math.floor((i + 1) * 0.05 * rate))), rate, 0.05)),
    key: keyOf(s, v), kind: s.kind, target: KINDS[s.kind].loudness, longest: KINDS[s.kind].longest, loop,
    loudness: loudness(sides, rate, loop ? null : 0.2),
    small: loudness(sides, rate, loop ? null : 0.2, true),
    peak: 20 * Math.log10(peak + 1e-9),
    length: ((last + 1) * step) / rate,
    offset: Math.abs(sum / heard.length) / (peak + 1e-9),
    edges: loop ? 0 : Math.max(Math.abs(mono[0]!), ...mono.subarray(ending).map(Math.abs)) / (peak + 1e-9),
    nodes, seam, bands: spectrum(heard, rate), shape,
    pitched: pitched(mono, env.indexOf(loudest) * step, rate),
  };
}

export const list = () => GROUPS.flatMap((g) => g.sounds.flatMap((s) => s.versions.map((v) => ({ key: keyOf(s, v), loop: s.loop !== undefined }))));

const find = (key: string) => {
  for (const g of GROUPS) for (const s of g.sounds) for (const v of s.versions) if (keyOf(s, v) === key) return [s, v] as const;
  throw new Error(`No sound called ${key}`);
};

export async function effect(key: string, seed: number, levelled: boolean): Promise<Report> {
  const [s, v] = find(key);
  const ctx = new OfflineAudioContext(2, SECONDS * RATE, RATE);
  const stage = new Stage(new Mixer(ctx, { limit: false, world: s.world }), 0, seeded(seed), levelled ? levelOf(s, v) : 1, looseness(s));
  v.play(stage);
  const { nodes } = stage;
  const played = await ctx.startRendering();
  return analyse(s, v, [played.getChannelData(0), played.getChannelData(1)], RATE, nodes);
}

export async function loop(key: string): Promise<Report & { bakeMs: number; firstMs: number }> {
  const [s, v] = find(key);
  const start = performance.now();
  let firstMs = 0;
  const buffer = await bake(s, v, () => (firstMs ||= performance.now() - start));
  const bakeMs = performance.now() - start;
  return { firstMs, ...analyse(s, v, [buffer.getChannelData(0), buffer.getChannelData(1)], buffer.sampleRate, 0), bakeMs };
}


/** The full list for README.md. */
export const table = () =>
  GROUPS.map((g) => {
    const rows = g.sounds.map((s) => `| ${s.name}${s.fixed ? ' *' : ''} | \`${s.id}\` | ${s.event} | ${s.versions.map((v) => v.name).join(' / ')} |`);
    return [`### ${g.name}`, '', '| Sound | Id | Set off by | Versions |', '|---|---|---|---|', ...rows].join('\n');
  }).join('\n\n');
