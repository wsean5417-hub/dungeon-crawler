/**
 * The building blocks every sound is made from. Nothing here is a recording: it is all oscillators, noise and filters.
 *
 * A recipe gets a Sketch and adds layers to it. Times are in seconds from the start of the sound, frequencies in Hz.
 */
import { SHIP, type Echo, type Material, type World } from './worlds';

/** One value, or several that it glides through at even spacing. */
export type Points = number | number[];
export type Random = () => number;
export type Recipe = (s: Sketch) => void;

export interface Layer {
  /** When it starts. */
  t?: number;
  /** How long until it has died away. */
  d: number;
  /** Loudness before the version is levelled. */
  g?: number;
  /** Time to fade in. */
  a?: number;
  /** Time to hold before fading. */
  h?: number;
  /** Low pass, high pass and band pass filters. */
  lp?: Points;
  hp?: Points;
  bp?: Points;
  q?: number;
  /** Time the glides take, if shorter than the sound. */
  bend?: number;
  /** Grit, from 1 (a little) up. */
  drive?: number;
  /** Wobble in loudness: times a second, and depth from 0 to 1. */
  trem?: [number, number];
  /** How much goes to the small room echo, and to the big hall echo. */
  wet?: number;
  hall?: number;
  /** -1 is left, 1 is right. */
  pan?: number;
}
export interface Tone extends Layer {
  f: Points;
  type?: OscillatorType;
  /** A second oscillator bends the first: its frequency as a multiple, strength, and seconds until it fades. */
  fm?: [number, number, number?];
  /** Wobble in pitch: times a second, and depth in cents. */
  vib?: [number, number];
  detune?: number;
}
export interface Noise extends Layer {
  /** Smooth hiss, softer hiss, or scattered pops. */
  kind?: 'white' | 'pink' | 'crackle';
  /** Playing speed. Lower is slower and deeper. */
  rate?: Points;
}
export interface Growl extends Omit<Layer, 'lp' | 'hp' | 'bp' | 'q'> {
  f: Points;
  /** The shape of the throat: frequency, loudness and sharpness of each resonance. */
  throat: [Points, number, number][];
  /** Rattle in the voice: times a second, and depth from 0 to 1. */
  rough?: [number, number];
  /** Air in the voice, from 0 to 1. */
  breath?: number;
  /** Wobble in pitch, as for a tone. */
  vib?: [number, number];
  type?: OscillatorType;
}

const first = (p: Points) => (typeof p === 'number' ? p : p[0]!);

/** Repeatable random numbers, for music and for tests. */
export function seeded(seed: number): Random {
  let n = seed | 0;
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type NoiseKind = NonNullable<Noise['kind']>;
const NOISE_SECONDS = 2;
/** Noise and echoes take a moment to make, so each is made once for each sample rate and shared by every sound. */
const buffers = new Map<string, AudioBuffer>();
function shared(ctx: BaseAudioContext, name: string, make: () => AudioBuffer): AudioBuffer {
  const key = `${ctx.sampleRate} ${name}`;
  const buffer = buffers.get(key) ?? make();
  buffers.set(key, buffer);
  return buffer;
}

function makeNoise(ctx: BaseAudioContext, kind: NoiseKind): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * NOISE_SECONDS, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const random = seeded(kind.length * 977);
  if (kind === 'white') for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
  else if (kind === 'pink') {
    let a = 0;
    let b = 0;
    let c = 0;
    for (let i = 0; i < data.length; i++) {
      const w = random() * 2 - 1;
      a = 0.997 * a + 0.03 * w;
      b = 0.963 * b + 0.09 * w;
      c = 0.57 * c + 0.3 * w;
      data[i] = (a + b + c + w * 0.05) * 1.4;
    }
  } else {
    for (let n = 0; n < 110; n++) {
      const start = Math.floor(random() * data.length * 0.99);
      const size = 0.15 + random() ** 3;
      const fade = ctx.sampleRate * (0.0006 + random() * 0.004);
      for (let i = 0; i < fade * 6 && start + i < data.length; i++) {
        data[start + i]! += (random() * 2 - 1) * size * Math.exp(-i / fade);
      }
    }
  }
  return buffer;
}

const curves = new Map<number, Float32Array<ArrayBuffer>>();
function driveCurve(amount: number) {
  let curve = curves.get(amount);
  if (!curve) {
    curve = new Float32Array(513);
    for (let i = 0; i < 513; i++) curve[i] = Math.tanh((i / 256 - 1) * amount * 2) / Math.tanh(amount * 2);
    curves.set(amount, curve);
  }
  return curve;
}

/** An echo made from fading noise that gets duller as it fades. */
function makeEcho(ctx: BaseAudioContext, { seconds, dull, gap }: Echo): AudioBuffer {
  const wait = Math.floor(ctx.sampleRate * gap);
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, wait + length, ctx.sampleRate);
  for (let side = 0; side < 2; side++) {
    const data = buffer.getChannelData(side);
    const random = seeded(31 + side);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const at = i / length;
      const open = (1 - at) ** 2 * (1 - dull) + 0.06;
      last += (random() * 2 - 1 - last) * open;
      data[wait + i] = last * Math.exp(-6.9 * at) * Math.min(1, i / (ctx.sampleRate * 0.004)) * (1 - at);
    }
  }
  return buffer;
}

/** Where a Stage sends its layers: straight on, or to an echo. */
export interface Desk {
  readonly ctx: BaseAudioContext;
  readonly world: World;
  readonly input: AudioNode;
  echo(which: 'room' | 'hall'): AudioNode;
}

/** Everything that plays goes through one of these, so the costly echoes exist only once. */
export class Mixer implements Desk {
  readonly input: GainNode;
  readonly volume: GainNode;
  readonly ctx: BaseAudioContext;
  readonly world: World;
  private readonly echoes: { room?: GainNode; hall?: GainNode } = {};

  /** `limit` keeps several loud sounds at once from distorting. */
  constructor(ctx: BaseAudioContext, { world = SHIP, limit = true } = {}) {
    this.ctx = ctx;
    this.world = world;
    this.input = ctx.createGain();
    this.volume = ctx.createGain();
    // Removes rumble no speaker can play, which would only eat up headroom.
    const rumble = ctx.createBiquadFilter();
    rumble.type = 'highpass';
    rumble.frequency.value = 32;
    this.input.connect(rumble).connect(this.volume);
    if (limit) {
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 4;
      limiter.ratio.value = 14;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.12;
      this.volume.connect(limiter).connect(ctx.destination);
    } else this.volume.connect(ctx.destination);
  }

  echo(which: 'room' | 'hall'): AudioNode {
    let input = this.echoes[which];
    if (!input) {
      const echo = this.world[which];
      const convolver = this.ctx.createConvolver();
      convolver.buffer = shared(this.ctx, JSON.stringify(echo), () => makeEcho(this.ctx, echo));
      input = this.ctx.createGain();
      input.connect(convolver).connect(this.input);
      this.echoes[which] = input;
    }
    return input;
  }
}

/** Records what would go to the echoes on channels of its own, so that the echoes can be added later in one go. */
export class Stems implements Desk {
  static readonly CHANNELS = 6;
  readonly ctx: BaseAudioContext;
  readonly world: World;
  readonly input: AudioNode;
  private readonly merger: ChannelMergerNode;
  private readonly echoes: { room?: AudioNode; hall?: AudioNode } = {};

  constructor(ctx: OfflineAudioContext, world: World) {
    this.ctx = ctx;
    this.world = world;
    ctx.destination.channelInterpretation = 'discrete';
    this.merger = ctx.createChannelMerger(Stems.CHANNELS);
    this.merger.connect(ctx.destination);
    this.input = this.stereo(0);
  }

  echo(which: 'room' | 'hall'): AudioNode {
    return (this.echoes[which] ??= this.stereo(which === 'room' ? 2 : 4));
  }

  private stereo(channel: number): AudioNode {
    const input = this.ctx.createGain();
    input.channelCount = 2;
    input.channelCountMode = 'explicit';
    const sides = this.ctx.createChannelSplitter(2);
    input.connect(sides);
    sides.connect(this.merger, 0, channel);
    sides.connect(this.merger, 1, channel + 1);
    return input;
  }
}

/** What a recipe draws on: three basic kinds of layer, and shapes built from them. */
export abstract class Sketch {
  readonly world: World;
  readonly random: Random;

  constructor(world: World, random: Random) {
    this.world = world;
    this.random = random;
  }

  abstract tone(o: Tone): void;
  abstract noise(o: Noise): void;
  /** A creature's voice: a buzz with a rattle in it, shaped by a throat. */
  abstract growl(o: Growl): void;

  /** A random number between the two. */
  between(low: number, high: number): number {
    return low + this.random() * (high - low);
  }

  /** Several pure tones that fade at their own speed, like something hard being struck. */
  ring(o: Omit<Tone, 'f'> & { f: number; ratios: number[] }): void {
    o.ratios.forEach((r, i) =>
      this.tone({ ...o, f: o.f * r * this.between(0.99, 1.01), d: o.d / (1 + i * 0.45), g: (o.g ?? 0.5) / (1 + i * 0.35) }),
    );
  }

  /** Hits something in the world. `size` stretches it: under 1 is a tap, over 1 is a body. */
  strike(m: Material, o: { t?: number; g?: number; size?: number; wet?: number } = {}): void {
    const { t = 0, g = 1, size = 1, wet = 0 } = o;
    this.thud({ t, f: m.knock.f / Math.sqrt(size), d: m.knock.d * size, g: m.knock.g * g, slap: m.grit.f * 0.6, wet });
    this.noise({ t, kind: m.grit.kind, bp: m.grit.f, q: m.grit.q, d: m.grit.d * size, g: m.grit.g * g, wet });
    if (m.ring) this.ring({ t, f: m.ring.f, ratios: m.ring.ratios, d: m.ring.d * size, g: m.ring.g * g, wet });
  }

  /** A heavy knock: a quick fall in pitch with a soft slap on top. */
  thud(o: { t?: number; f?: number; d?: number; g?: number; slap?: number; wet?: number }): void {
    const { t = 0, f = 60, d = 0.22, g = 0.8, slap = 900, wet = 0 } = o;
    this.tone({ t, f: [f * 3.2, f], bend: d * 0.35, d, g, wet });
    this.tone({ t, f: [f * 6, f * 2], bend: d * 0.25, d: d * 0.5, g: g * 0.35, type: 'triangle' });
    this.noise({ t, kind: 'pink', lp: [slap * 2.5, slap * 0.5], d: d * 0.55, g: g * 0.8, wet });
  }

  /** A few drops or bubbles: short tones that rise. */
  bubbles(o: { t?: number; d: number; n: number; f: [number, number]; g?: number; wet?: number }): void {
    for (let i = 0; i < o.n; i++) {
      const f = this.between(...o.f);
      const t = (o.t ?? 0) + ((i + this.random() * 0.8) / o.n) * o.d;
      this.tone({ t, f: [f, f * this.between(1.4, 2.1)], d: this.between(0.05, 0.11), g: (o.g ?? 0.3) * this.between(0.5, 1), wet: o.wet });
    }
  }
}

/** A layer written down for later. */
export type Note = { kind: 'tone'; o: Tone } | { kind: 'noise'; o: Noise } | { kind: 'growl'; o: Growl };

/** Writes the layers down instead of playing them. */
export class Score extends Sketch {
  readonly notes: Note[] = [];
  tone(o: Tone) {
    this.notes.push({ kind: 'tone', o });
  }
  noise(o: Noise) {
    this.notes.push({ kind: 'noise', o });
  }
  growl(o: Growl) {
    this.notes.push({ kind: 'growl', o });
  }
}

/** Plays the layers as they are added. */
export class Stage extends Sketch {
  /** Seconds until the last layer has faded, not counting echoes. */
  length = 0;
  /** How many audio nodes it uses. */
  nodes = 0;
  readonly ctx: BaseAudioContext;
  private readonly mixer: Desk;
  private readonly at: number;
  private readonly level: number;
  private readonly pitch: number;
  private readonly buses: Partial<Record<'dry' | 'room' | 'hall', GainNode>> = {};

  /** `loose` is how much the pitch may differ each time, so that repeated sounds do not grate. 0 for anything with a tune. */
  constructor(mixer: Desk, at: number, random: Random, level: number, loose: number) {
    super(mixer.world, random);
    this.mixer = mixer;
    this.ctx = mixer.ctx;
    this.at = at;
    this.pitch = 2 ** ((random() * 2 - 1) * loose);
    this.level = level * (loose ? 0.94 + random() * 0.12 : 1);
  }

  tone(o: Tone): void {
    const osc = this.osc(o.type ?? 'sine', o.f, o);
    if (o.detune) osc.detune.value = o.detune;
    if (o.fm) {
      const [ratio, strength, fade] = o.fm;
      const f = first(o.f) * ratio;
      const bend = f * this.pitch * strength;
      const depth = this.gain(0);
      const start = this.at + (o.t ?? 0);
      depth.gain.setValueAtTime(bend, start);
      depth.gain.exponentialRampToValueAtTime(bend * 0.01, start + (fade ?? o.d));
      this.osc('sine', f, o).connect(depth).connect(osc.frequency);
    }
    if (o.vib) this.osc('sine', o.vib[0], o, 1).connect(this.gain(o.vib[1])).connect(osc.detune);
    this.finish(osc, o);
  }

  noise(o: Noise): void {
    this.finish(this.noiseSource(o.kind ?? 'white', o.rate ?? 1, o), o);
  }

  growl(o: Growl): void {
    const mouth = this.gain(1);
    const osc = this.osc(o.type ?? 'sawtooth', o.f, o);
    if (o.vib) this.osc('sine', o.vib[0], o, 1).connect(this.gain(o.vib[1])).connect(osc.detune);
    osc.connect(mouth);
    if (o.breath) this.noiseSource('white', 1, o).connect(this.gain(o.breath)).connect(mouth);
    const voice = o.rough ? mouth.connect(this.wobble(o.rough, o)) : mouth;
    const throat = this.gain(1);
    for (const [f, g, q] of o.throat) voice.connect(this.filter('bandpass', f, q, o)).connect(this.gain(g)).connect(throat);
    this.finish(throat, o);
  }

  add(note: Note): void {
    if (note.kind === 'tone') this.tone(note.o);
    else if (note.kind === 'noise') this.noise(note.o);
    else this.growl(note.o);
  }

  private gain(value: number): GainNode {
    const node = this.ctx.createGain();
    node.gain.value = value;
    this.nodes++;
    return node;
  }

  /** Stops the source just after the layer has faded, which also lets the browser free it. */
  private run(node: OscillatorNode | AudioBufferSourceNode, o: Layer, offset = 0): void {
    const start = this.at + (o.t ?? 0);
    const end = start + o.d + 0.03;
    this.nodes++;
    if (node instanceof AudioBufferSourceNode) node.start(start, offset);
    else node.start(start);
    node.stop(end);
    this.length = Math.max(this.length, end - this.at);
  }

  /** `scale` is 1 for wobbles, whose speed should not follow the pitch. */
  private osc(type: OscillatorType, f: Points, o: Layer, scale = this.pitch): OscillatorNode {
    const osc = this.ctx.createOscillator();
    osc.type = type;
    this.glide(osc.frequency, f, o, scale);
    this.run(osc, o);
    return osc;
  }

  private noiseSource(kind: NoiseKind, rate: Points, o: Layer): AudioBufferSourceNode {
    const source = this.ctx.createBufferSource();
    source.buffer = shared(this.ctx, kind, () => makeNoise(this.ctx, kind));
    source.loop = true;
    this.glide(source.playbackRate, rate, o);
    this.run(source, o, this.random() * NOISE_SECONDS * 0.95);
    return source;
  }

  private glide(param: AudioParam, points: Points, o: Layer, scale = 1): void {
    const start = this.at + (o.t ?? 0);
    param.setValueAtTime(first(points) * scale, start);
    if (typeof points === 'number') return;
    const step = (o.bend ?? o.d) / (points.length - 1);
    for (let i = 1; i < points.length; i++) param.exponentialRampToValueAtTime(points[i]! * scale, start + step * i);
  }

  private filter(type: BiquadFilterType, f: Points, q: number, o: Layer): BiquadFilterNode {
    const node = this.ctx.createBiquadFilter();
    node.type = type;
    node.Q.value = q;
    // Filters that move are costly. In long sounds, nobody hears that they move in small steps.
    if (o.d > 0.6) node.frequency.automationRate = 'k-rate';
    this.nodes++;
    this.glide(node.frequency, f, o, this.pitch);
    return node;
  }

  private wobble([rate, depth]: [number, number], o: Layer): GainNode {
    const node = this.gain(1 - depth / 2);
    this.osc('sine', rate, o, 1).connect(this.gain(depth / 2)).connect(node.gain);
    return node;
  }

  /** Filters, grit, fading in and out, and where it goes. */
  private finish(source: AudioNode, o: Layer): void {
    let node = source;
    if (o.hp) node = node.connect(this.filter('highpass', o.hp, o.bp || o.lp ? 0.7 : (o.q ?? 0.7), o));
    if (o.bp) node = node.connect(this.filter('bandpass', o.bp, o.q ?? 1, o));
    if (o.lp) node = node.connect(this.filter('lowpass', o.lp, o.bp ? 0.7 : (o.q ?? 0.7), o));
    if (o.drive) {
      const shaper = this.ctx.createWaveShaper();
      shaper.curve = driveCurve(o.drive);
      this.nodes++;
      node = node.connect(shaper);
    }
    if (o.trem) node = node.connect(this.wobble(o.trem, o));
    const g = o.g ?? 0.5;
    const start = this.at + (o.t ?? 0);
    const attack = Math.min(o.a ?? 0.002, o.d * 0.9);
    const fade = this.gain(0);
    fade.gain.setValueAtTime(0, start);
    fade.gain.linearRampToValueAtTime(g, start + attack);
    if (o.h) fade.gain.setValueAtTime(g, start + Math.min(attack + o.h, o.d * 0.97));
    fade.gain.exponentialRampToValueAtTime(g * 0.001, start + o.d);
    fade.gain.linearRampToValueAtTime(0, start + o.d + 0.01);
    node = node.connect(fade);
    if (o.pan) {
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = o.pan;
      this.nodes++;
      node = node.connect(pan);
    }
    node.connect(this.bus('dry'));
    if (o.wet) node.connect(this.gain(o.wet)).connect(this.bus('room'));
    if (o.hall) node.connect(this.gain(o.hall)).connect(this.bus('hall'));
  }

  private bus(which: 'dry' | 'room' | 'hall'): GainNode {
    let bus = this.buses[which];
    if (!bus) {
      bus = this.gain(this.level);
      bus.connect(which === 'dry' ? this.mixer.input : this.mixer.echo(which));
      this.buses[which] = bus;
    }
    return bus;
  }

  /** Fades out quickly, for stopping early. */
  fade(now: number, seconds = 0.04): void {
    for (const bus of Object.values(this.buses)) {
      bus.gain.setValueAtTime(this.level, now);
      bus.gain.linearRampToValueAtTime(0, now + seconds);
    }
  }

  /** Lets everything go. Call it once the sound is over. */
  release(): void {
    for (const bus of Object.values(this.buses)) bus.disconnect();
  }
}
