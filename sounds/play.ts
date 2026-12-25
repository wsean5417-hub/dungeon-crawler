/** Playing sounds. The game can use this as it is: nothing here knows about the listening page. */
import { keyOf } from './catalog';
import { Mixer, Score, seeded, Stage, type Note, type Random } from './kit';
import { LEVELS } from './levels';
import type { Sound, Version } from './types';
import { SHIP, type World } from './worlds';

/** Something that is playing and can be stopped. `ends` is in seconds from now, or Infinity for loops. */
export interface Playing {
  stop: (fade?: number) => void;
  ends: number;
}

/** Longest echo, which rings on after a sound is over. */
const TAIL = 2.7;
const LOOP_RATE = 32000;
/** Pitch may differ this much, in octaves, each time an effect plays. Anything with a tune stays in tune. */
const LOOSE = { step: 0.07, effect: 0.045, big: 0.04, quiet: 0.03, menu: 0, sting: 0, bed: 0, music: 0 };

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

/**
 * Works out one round of a loop ahead of time, so that playing it costs next to nothing. What rings on past the end is
 * added to the beginning, which is what makes the join impossible to hear.
 */
export async function bake(sound: Sound, version: Version, world: World = SHIP): Promise<AudioBuffer> {
  const length = Math.round(sound.loop! * LOOP_RATE);
  const loop = new AudioBuffer({ numberOfChannels: 2, length, sampleRate: LOOP_RATE });
  const score = new Score(world, seeded(7));
  version.play(score);

  // The browser works on every note for as long as the recording lasts, even before it starts and after it ends. So
  // they are done a few seconds at a time, long notes apart from short ones, which is many times faster than all at once.
  const parts = new Map<string, { from: number; notes: Note[] }>();
  for (const note of score.notes) {
    const size = note.o.d > 3 ? 6 : 2;
    const from = Math.floor((note.o.t ?? 0) / size) * size;
    const part = parts.get(`${size} ${from}`) ?? { from, notes: [] };
    part.notes.push(note);
    parts.set(`${size} ${from}`, part);
  }
  // Each recording has its own thread, so a few at once is faster still.
  const queue = [...parts.values()];
  const work = async () => {
    for (let part = queue.pop(); part; part = queue.pop()) await add(part.from, part.notes);
  };
  const add = async (from: number, notes: Note[]) => {
    const longest = Math.max(...notes.map(({ o }) => (o.t ?? 0) + o.d)) - from;
    const ctx = new OfflineAudioContext(2, Math.ceil((longest + TAIL) * LOOP_RATE), LOOP_RATE);
    const mixer = new Mixer(ctx, { world, limit: false });
    const stage = new Stage(mixer, 0, seeded(from), levelOf(sound, version), 0);
    for (const note of notes) stage.add({ ...note, o: { ...note.o, t: (note.o.t ?? 0) - from } } as Note);
    const played = await ctx.startRendering();
    for (let side = 0; side < 2; side++) {
      const to = loop.getChannelData(side);
      const start = Math.round(from * LOOP_RATE);
      played.getChannelData(side).forEach((v, i) => (to[(start + i) % length]! += v));
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  return loop;
}

export interface Looping extends Playing {
  /** Where it is in the loop, in seconds. */
  position: () => number;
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
