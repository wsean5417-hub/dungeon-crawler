/** Renders the edited sounds in a browser and hands back the samples. */
import { Mixer, seeded, Stage } from '../kit';
import { bake } from '../play';
import { SHIP } from '../worlds';
import { EDITS } from './edits';

const RATE = 44100;
export const list = () => EDITS.flatMap((s) => s.versions.map((v) => [s.id, v.name] as const));

export async function render(id: string, name: string): Promise<{ rate: number; sides: string[] }> {
  const s = EDITS.find((e) => e.id === id)!;
  const v = s.versions.find((x) => x.name === name)!;
  let buffer: AudioBuffer;
  if (s.loop) buffer = await bake(s, v);
  else {
    const ctx = new OfflineAudioContext(2, 5 * RATE, RATE);
    v.play(new Stage(new Mixer(ctx, { limit: false, world: SHIP }), 0, seeded(1), 1, 0));
    buffer = await ctx.startRendering();
  }
  const text = (x: Float32Array) => {
    const bytes = new Uint8Array(x.buffer);
    let out = '';
    for (let i = 0; i < bytes.length; i += 32768) out += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(out);
  };
  return { rate: buffer.sampleRate, sides: [0, 1].map((c) => text(buffer.getChannelData(c).slice())) };
}
