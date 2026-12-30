/** A voice that hums instead of talking, one note for each syllable. All made here, so there is no file to give it away. */
import { LAST_WORDS, LINES } from '../engine/guest';

/** Notes as steps from the D above middle C, and `null` for a breath. The four lines are one tune, which only comes home at the end of the last. */
const TUNE: Record<string, { notes: (number | null)[]; pace: number }> = {
  [LINES[0]!]: { notes: [7, 12, null, 4, 7, 4, 2, 7], pace: 0.17 },
  [LINES[1]!]: { notes: [12, 9, 7, 4, 7, null, 9, null, 12, 11, 7], pace: 0.155 },
  [LINES[2]!]: { notes: [4, 7, 9, 12, 14, 11], pace: 0.22 },
  [LINES[3]!]: { notes: [9, 12, 11, 7, null, 14, 12], pace: 0.21 },
  // Slower and lower, and it stops one step short of home.
  [LAST_WORDS]: { notes: [4, 2, 0, 4, 2, -1], pace: 0.27 },
};
/** Little bells: something put down for you, and going up and away. */
const BELLS: Record<string, { notes: number[]; pace: number; long: number }> = {
  gift: { notes: [19, 24], pace: 0.09, long: 0.7 },
  farewell: { notes: [12, 16, 19, 24, 28], pace: 0.15, long: 1.6 },
};
const hz = (step: number) => 293.66 * 2 ** (step / 12);

const rooms = new WeakMap<BaseAudioContext, ConvolverNode>();
/** A small warm room round it. */
function room(audio: BaseAudioContext, out: AudioNode): AudioNode {
  const old = rooms.get(audio);
  if (old) return old;
  const long = Math.round(audio.sampleRate * 1.3);
  const air = audio.createBuffer(2, long, audio.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = air.getChannelData(c);
    let soft = 0;
    for (let i = 0; i < long; i++) d[i] = soft += (((Math.random() * 2 - 1) * (1 - i / long) ** 3) - soft) * 0.22;
  }
  const node = audio.createConvolver();
  node.buffer = air;
  const wet = audio.createGain();
  wet.gain.value = 0.3;
  node.connect(wet).connect(out);
  rooms.set(audio, node);
  return node;
}

function tone(audio: BaseAudioContext, to: AudioNode, type: OscillatorType, from: number, pitch: number, loud: number, at: number, until: number): void {
  const [o, g] = [audio.createOscillator(), audio.createGain()];
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(pitch, at + 0.05);
  g.gain.value = loud;
  o.connect(g).connect(to);
  o.start(at);
  o.stop(until);
}

/** Plays a line, `gift` or `farewell`. Anything else is silent. Returns how many seconds it takes, without the echo. */
export function murmur(audio: BaseAudioContext, out: AudioNode, what: string, start = audio.currentTime + 0.03): number {
  const line = TUNE[what];
  const bells = BELLS[what];
  const echo = line || bells ? room(audio, out) : out;
  let at = start;
  line?.notes.forEach((step, i) => {
    if (step === null) return void (at += line.pace * 0.75);
    const last = line.notes[i + 1] == null;
    const long = line.pace * (last ? 1.9 : 1.05);
    // The mouth opens and closes again.
    const mouth = audio.createBiquadFilter();
    mouth.type = 'lowpass';
    mouth.Q.value = 2.5;
    mouth.frequency.setValueAtTime(420, at);
    mouth.frequency.linearRampToValueAtTime(1500, at + long * 0.35);
    mouth.frequency.linearRampToValueAtTime(520, at + long);
    const breath = audio.createGain();
    breath.gain.setValueAtTime(0, at);
    breath.gain.linearRampToValueAtTime(0.34, at + 0.025);
    breath.gain.setTargetAtTime(0, at + long * 0.55, long * 0.2);
    mouth.connect(breath);
    breath.connect(out);
    breath.connect(echo);
    const end = at + long * 2;
    tone(audio, mouth, 'triangle', hz(step - 1), hz(step), 0.8, at, end);
    tone(audio, mouth, 'sawtooth', hz(step - 1), hz(step) * 1.003, 0.14, at, end);
    tone(audio, mouth, 'sine', hz(step - 13), hz(step - 12), 0.3, at, end);
    at += last ? long : line.pace;
  });
  bells?.notes.forEach((step, i) => {
    const t = at + i * bells.pace;
    for (const [over, loud, fade] of [[1, 0.13, 1], [2.76, 0.03, 0.4], [5.4, 0.01, 0.2]] as const) {
      const ring = audio.createGain();
      ring.gain.setValueAtTime(0, t);
      ring.gain.linearRampToValueAtTime(loud, t + 0.004);
      ring.gain.exponentialRampToValueAtTime(0.0001, t + bells.long * fade);
      ring.connect(out);
      ring.connect(echo);
      tone(audio, ring, 'sine', hz(step) * over, hz(step) * over, 1, t, t + bells.long * fade);
    }
  });
  if (bells) at += bells.pace * bells.notes.length;
  return at - start;
}
