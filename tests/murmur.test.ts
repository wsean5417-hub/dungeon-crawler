import { expect, it, vi } from 'vitest';
import { LAST_WORDS, LINES } from '../src/engine/guest';
import { murmur } from '../src/ui/murmur';

/** Counts what is made, without any sound. */
function fake() {
  const param = () => new Proxy({ value: 0 }, { get: (o, k) => (k === 'value' ? o.value : () => {}), set: () => true });
  const node = () => ({ gain: param(), frequency: param(), Q: param(), connect: (to: unknown) => to, start: vi.fn(), stop: vi.fn() });
  const made: ReturnType<typeof node>[] = [];
  const make = () => (made.push(node()), made.at(-1)!);
  return { made, audio: { currentTime: 0, sampleRate: 100, createBuffer: () => ({ getChannelData: () => new Float32Array(130) }), createConvolver: make, createGain: make, createBiquadFilter: make, createOscillator: make } as unknown as BaseAudioContext };
}
it('hums every line within the time it can be read, and nothing else', () => {
  for (const line of [...LINES, LAST_WORDS, 'gift', 'farewell']) {
    const { audio, made } = fake();
    const long = murmur(audio, {} as AudioNode, line);
    expect(long, line).toBeGreaterThan(0.1);
    expect(long, line).toBeLessThan(2.3);
    expect(made.some((n) => n.start.mock.calls.length)).toBe(true);
  }
  const { audio, made } = fake();
  expect(murmur(audio, {} as AudioNode, 'nothing')).toBe(0);
  expect(made).toHaveLength(0);
});
