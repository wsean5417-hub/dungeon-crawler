/** Playing sounds. The game can use this as it is: nothing here knows about the listening page. */
import { keyOf } from './catalog';
import { Mixer, Score, seeded, Stage, Stems, type Note, type Random } from './kit';
import { LEVELS } from './levels';
import type { Sound, Version } from './types';
import { SHIP, type World } from './worlds';

/** Something that is playing and can be stopped. `ends` is in seconds from now, or Infinity for loops. */
export interface Playing {
  stop: (fade?: number) => void;
  ends: number;
}

const LOOP_RATE = 32000;
/** Pitch may differ this much, in octaves, each time an effect plays. Anything with a tune stays in tune. */
const LOOSE = { step: 0.07, effect: 0.045, blast: 0.04, big: 0.04, quiet: 0.03, menu: 0, sting: 0, bed: 0, music: 0 };

export const looseness = (sound: Sound) => (sound.fixed ? 0 : LOOSE[sound.kind]);
export const levelOf = (sound: Sound, version: Version) => LEVELS[keyOf(sound, version)] ?? 1;

/** Plays an effect. */
export function playOnce(mixer: Mixer, sound: Sound, version: Version, random: Random = Math.random): Playing {
  const { ctx } = mixer;
  const start = ctx.currentTime + 0.01;
  const stage = new Stage(mixer, start, random, levelOf(sound, version), looseness(sound));
  version.play(stage);
  const done = setTimeout(() => stage.release(), (stage.length + 0.3) * 1000);
  return {
    ends: stage.length,
    stop: (fade = 0.04) => {
      clearTimeout(done);
      stage.fade(ctx.currentTime, fade);
      setTimeout(() => stage.release(), fade * 1000 + 100);
    },
  };
}

/** Seconds of a loop that are finished and handed over first. Each block after that is twice as long as the one before. */
const BLOCK = 4;

/** A stretch of a loop. It rings on past its end, over the start of the next one. */
interface Block {
  from: number;
  audio: AudioBuffer;
}

/**
 * Works out one round of a loop ahead of time, so that playing it costs next to nothing. What rings on past the end is
 * added to the beginning, which is what makes the join impossible to hear.
 *
 * `onBlock` gets each stretch in order as soon as it is ready, long before the whole loop is.
 */
export async function bake(sound: Sound, version: Version, onBlock?: (block: Block) => void): Promise<AudioBuffer> {
  const world = sound.world ?? SHIP;
  const length = Math.round(sound.loop! * LOOP_RATE);
  const score = new Score(world, seeded(7));
  version.play(score);
  const end = Math.max(sound.loop!, ...score.notes.map(({ o }) => (o.t ?? 0) + o.d)) + 0.1;
  const stems = Array.from({ length: Stems.CHANNELS }, () => new Float32Array(Math.ceil(end * LOOP_RATE)));

  // The browser works on every note for as long as the recording lasts, even before it starts and after it ends. So
  // notes are recorded half a second at a time, without their echoes, which would make every recording longer.
  const parts = new Map<string, { from: number; notes: Note[]; done?: Promise<void> }>();
  for (const note of score.notes) {
    const size = note.o.d > 2 ? 2 : 0.5;
    const from = Math.floor((note.o.t ?? 0) / size) * size;
    const part = parts.get(`${size} ${from}`) ?? { from, notes: [] };
    part.notes.push(note);
    parts.set(`${size} ${from}`, part);
  }
  const record = async (from: number, notes: Note[]) => {
    const longest = Math.max(...notes.map(({ o }) => (o.t ?? 0) + o.d)) - from + 0.05;
    const ctx = new OfflineAudioContext(Stems.CHANNELS, Math.ceil(longest * LOOP_RATE), LOOP_RATE);
    const stage = new Stage(new Stems(ctx, world), 0, seeded(from * 2 + 1), levelOf(sound, version), 0);
    for (const note of notes) stage.add({ ...note, o: { ...note.o, t: (note.o.t ?? 0) - from } } as Note);
    const played = await ctx.startRendering();
    stems.forEach((stem, channel) => addTo(stem, played.getChannelData(channel), Math.round(from * LOOP_RATE)));
  };
  // Each recording has its own thread, so a few at once is faster still.
  const order = [...parts.values()].sort((a, b) => a.from - b.from);
  const lanes: Promise<void>[] = Array.from({ length: 4 }, () => Promise.resolve());
  order.forEach((part, i) => {
    part.done = lanes[i % 4] = lanes[i % 4]!.then(() => record(part.from, part.notes));
  });

  // Then the echoes, a block at a time. Adding up the blocks gives exactly what doing all of it at once would.
  const loop = new AudioBuffer({ numberOfChannels: 2, length, sampleRate: LOOP_RATE });
  const spans: [from: number, to: number][] = [];
  for (let from = 0, size = BLOCK; from < end; from += size, size *= 2) spans.push([from, Math.min(from + size, end)]);
  let previous = Promise.resolve();
  const blocks = spans.map(([from, to]) => {
    const before = previous;
    return (previous = (async () => {
      await Promise.all(order.filter((p) => p.from < to).map((p) => p.done));
      const audio = await addEchoes(stems, from, to, world);
      for (let side = 0; side < 2; side++) wrapTo(loop.getChannelData(side), audio.getChannelData(side), from * LOOP_RATE);
      await before;
      if (from < sound.loop!) onBlock?.({ from, audio });
    })());
  });
  await Promise.all(blocks);
  return loop;
}

function addTo(to: Float32Array, what: Float32Array, at: number) {
  const n = Math.min(what.length, to.length - at);
  for (let i = 0; i < n; i++) to[at + i]! += what[i]!;
}
function wrapTo(to: Float32Array, what: Float32Array, at: number) {
  for (let i = 0; i < what.length; i++) to[(at + i) % to.length]! += what[i]!;
}

/** Plays one block of the recorded notes through the mixer, echoes included. */
function addEchoes(stems: Float32Array<ArrayBuffer>[], from: number, to: number, world: World): Promise<AudioBuffer> {
  const start = from * LOOP_RATE;
  const length = Math.min(Math.ceil(to * LOOP_RATE), stems[0]!.length) - start;
  const cut = stems.map((stem) => stem.subarray(start, start + length));
  const heard = [0, 2, 4].map((c) => cut[c]!.some((v) => v !== 0) || cut[c + 1]!.some((v) => v !== 0));
  const tail = heard[2] ? world.hall.seconds + world.hall.gap : heard[1] ? world.room.seconds + world.room.gap : 0.2;
  const ctx = new OfflineAudioContext(2, length + Math.ceil((tail + 0.1) * LOOP_RATE), LOOP_RATE);
  const mixer = new Mixer(ctx, { world, limit: false });
  for (const i of [0, 1, 2]) {
    if (!heard[i]) continue;
    const buffer = new AudioBuffer({ numberOfChannels: 2, length, sampleRate: LOOP_RATE });
    buffer.copyToChannel(cut[i * 2]!, 0);
    buffer.copyToChannel(cut[i * 2 + 1]!, 1);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(i === 0 ? mixer.input : mixer.echo(i === 1 ? 'room' : 'hall'));
    source.start();
  }
  return ctx.startRendering();
}

export interface Looping extends Playing {
  /** Where it is in the loop, in seconds. */
  position: () => number;
}

/**
 * Plays a loop from its start while it is still being worked out, after a fraction of a second instead of all of it.
 * `ready` gets the finished loop, for keeping.
 */
export function playSoon(mixer: Mixer, sound: Sound, version: Version, ready: (loop: AudioBuffer) => void): Promise<Looping> {
  const { ctx } = mixer;
  const gain = ctx.createGain();
  gain.connect(mixer.input);
  const sources: AudioBufferSourceNode[] = [];
  let at = 0;
  let stopped = false;
  const looping: Looping = {
    ends: Infinity,
    position: () => (ctx.currentTime - at) % sound.loop!,
    stop: (out = 0.1) => {
      stopped = true;
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(1, now);
      gain.gain.linearRampToValueAtTime(0, now + out);
      for (const source of sources) source.stop(now + out + 0.02);
      setTimeout(() => gain.disconnect(), out * 1000 + 100);
    },
  };
  /** Starts `buffer` where it belongs, or part way through if it is late. */
  const place = (buffer: AudioBuffer, from: number, loop: boolean) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    source.connect(gain);
    const late = Math.max(0, ctx.currentTime + 0.01 - (at + from));
    source.start(at + from + late, loop ? late % buffer.duration : late);
    // The finished loop takes over at its end, and already holds everything that rings on.
    if (!loop) source.stop(at + sound.loop!);
    sources.push(source);
  };
  return new Promise((started) => {
    void bake(sound, version, ({ from, audio }) => {
      if (stopped) return;
      if (!from) {
        at = ctx.currentTime + 0.05;
        started(looping);
      }
      if (ctx.currentTime - at - from < audio.duration) place(audio, from, false);
    }).then((loop) => {
      ready(loop);
      if (!stopped) place(loop, sound.loop!, true);
    });
  });
}

/** Plays a baked loop from a place in it. */
export function playLoop(mixer: Mixer, buffer: AudioBuffer, { at = mixer.ctx.currentTime + 0.02, from = 0, fade = 0.02 } = {}): Looping {
  const { ctx } = mixer;
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  source.loop = true;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(1, at + fade);
  source.connect(gain).connect(mixer.input);
  source.start(at, from % buffer.duration);
  source.onended = () => gain.disconnect();
  return {
    ends: Infinity,
    position: () => (ctx.currentTime - at + from) % buffer.duration,
    stop: (out = 0.1) => {
      const now = Math.max(ctx.currentTime, at);
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(1, now);
      gain.gain.linearRampToValueAtTime(0, now + out);
      source.stop(now + out + 0.02);
    },
  };
}

/** Seconds until the next beat, so music can change over in time. */
export function toNextBeat(position: number, bpm: number, beats = 1): number {
  const beat = (60 / bpm) * beats;
  return beat - (position % beat);
}
