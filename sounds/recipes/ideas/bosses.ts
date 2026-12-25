/** Each boss has a tune. It is in the theme, the entrance, the change at half health and the death. */
import { hz, type Band } from '../../band';
import { anvil, bigDrum, choir, lowBrass, organ } from '../../instruments';
import type { Sketch } from '../../kit';
import { sound, under, type Sound } from '../../types';
import { CASTLE, FORGE, SHIP, type World } from '../../worlds';
import { music } from '../music';

const theme = (id: string, name: string, when: string, versions: Record<string, (b: Band) => void>, bpm: number, beats: number, world: World) =>
  music(`${id}-theme`, `${name}'s theme`, when, 'idea: boss room', versions, bpm, beats, { world });

/** Plays a tune: each note is [start in seconds, step, seconds]. */
function tune(s: Sketch, notes: [number, number, number][], play: (t: number, f: number, d: number, n: number) => void): void {
  notes.forEach(([t, step, d], n) => play(t, hz(s.world, step), d, n));
}

// Hive Queen: a half step up and back, faster and faster. Her theme, entrance, call and death are already on the list.

const queen = under('Hive Queen', [
  sound('queen-attack', 'Hive Queen spits acid', 'It lands a turn later.', 'planned: boss attack', 'big', {
    'Three throats at once': (s) => {
      for (const [f, t] of [[70, 0], [105, 0.04], [148, 0.08]] as const) s.growl({ t, f: [f, f * 1.5], throat: [[[450, 900], 1, 4], [1800, 0.6, 5]], rough: [f / 3, 0.8], breath: 0.6, d: 0.42, a: 0.3, g: 0.8 });
      for (const t of [0.4, 0.47, 0.54]) s.noise({ t, bp: [1000, 2900], q: 1.8, d: 0.22, g: 1, wet: 0.2 });
      s.noise({ t: 0.6, hp: 3500, d: 0.6, a: 0.1, trem: [33, 0.7], g: 0.35 });
    },
    'Swelling and bursting': (s) => {
      s.bubbles({ d: 0.5, n: 10, f: [180, 420], g: 0.8 });
      s.tone({ type: 'sawtooth', f: [90, 240], bp: [400, 1200], q: 2, d: 0.55, a: 0.48, trem: [29, 0.8], g: 1 });
      s.noise({ t: 0.54, kind: 'pink', bp: [2600, 500], q: 1.2, d: 0.55, g: 1.8, wet: 0.3 });
      s.tone({ t: 0.54, f: [330, 70], bend: 0.1, d: 0.3, g: 0.9 });
    },
  }),
  sound('queen-half', 'Hive Queen at half health', 'She stops waiting and comes for you.', 'planned: boss at half health', 'sting', {
    'Faster and faster': (s) => {
      let t = 0;
      for (let i = 0; i < 9; i++) {
        s.tone({ t, type: 'sawtooth', f: hz(s.world, i % 2 ? 12 : 11), bp: [900, 2400], q: 1.3, d: 0.2, h: 0.05, trem: [41, 0.7], g: 0.7, wet: 0.3 });
        t += 0.27 * 0.84 ** i;
      }
      s.growl({ t, f: [80, 150, 110], throat: [[[500, 1200, 700], 1, 3], [2300, 0.7, 4]], rough: [34, 0.8], breath: 0.5, d: 1, a: 0.08, h: 0.3, g: 1.3, hall: 0.2 });
    },
    'Tearing free': (s) => {
      s.noise({ kind: 'crackle', bp: [700, 2200], q: 0.8, d: 0.8, a: 0.5, g: 4 });
      s.noise({ t: 0.5, kind: 'pink', bp: [2200, 500], q: 2.5, d: 0.35, trem: [31, 0.8], g: 1.6 });
      s.thud({ t: 0.62, f: 50, d: 0.4, g: 0.9, slap: 900 });
      for (const [t, step] of [[0.85, 18], [1.05, 19], [1.2, 18], [1.3, 19]] as const) s.tone({ t, type: 'sawtooth', f: hz(s.world, step), lp: 3500, d: 0.5, a: 0.02, h: 0.08, trem: [37, 0.7], g: 0.35, hall: 0.3 });
    },
  }),
]);

// Commander: a four-note bugle call.

const CALL: [number, number, number][] = [[0, 11, 0.16], [0.18, 14, 0.16], [0.36, 16, 0.16], [0.54, 18, 0.7]];
/** Off by a half step, for when he is losing. */
const WRONG = 2 ** (-1 / 12);
function bugle(s: Sketch, t: number, f: number, d: number, g = 0.4): void {
  s.tone({ t, type: 'sawtooth', f: [f * 0.96, f], bend: 0.05, lp: [1200, 3400, 2200], d: d * 1.1, a: 0.02, h: d * 0.6, vib: [5.5, 10], g, hall: 0.2 });
}
/** An order barked through a loudspeaker. */
function order(s: Sketch, t: number, f: number[], d: number, g = 1): void {
  s.growl({ t, type: 'square', f, throat: [[[800, 600], 1, 7], [1500, 1, 8], [2700, 0.7, 8]], rough: [52, 0.3], d, a: 0.01, h: d * 0.5, drive: 4, g, wet: 0.5 });
}
/** Many boots landing nearly together. */
function boots(s: Sketch, t: number, g: number): void {
  for (let i = 0; i < 3; i++) s.noise({ t: t + i * 0.014, kind: 'pink', bp: 420 + i * 260, q: 1.2, d: 0.08, g });
  s.tone({ t, f: [140, 70], d: 0.12, g: g * 0.7 });
}

const commander = under('Commander', [
  theme('commander', 'Commander', 'The room of the Commander.', {
    'Parade ground': (b) => {
      const bars = [7, 7, 10, 11, 7, 5, 8, 7, 7, 10, 11, 7];
      bars.forEach((root, bar) => {
        const at = bar * 4;
        b.pattern('x.oox.xxx.ooxoxo', at, at + 4, 0.25, (t, k) => b.s.noise({ t: t * b.beat, bp: 2100, q: 0.7, d: 0.09, g: 0.3 * k, wet: 0.2 }));
        for (const t of [0, 1, 2, 3]) boots(b.s, (at + t) * b.beat, 0.4);
        for (const t of [0, 2]) b.bass(at + t, 0.9, root - 7, 0.35, 420);
        for (const t of [1, 3]) b.lead(at + t, 0.35, root, 0.1, 1200);
        if (bar % 4 === 0) CALL.forEach(([, step], i) => b.lead(at + [0, 0.5, 1, 1.5][i]!, [0.4, 0.4, 0.4, 2.2][i]!, step, 0.24, 3000));
        if (bar % 4 === 2) [[0, 18], [1, 16], [2, 15], [3, 14]].forEach(([t, step]) => b.lead(at + t!, 0.9, step!, 0.2, 2600));
      });
    },
    'Orders under fire': (b) => {
      for (let bar = 0; bar < 12; bar++) {
        const at = bar * 4;
        const root = [0, 0, 3, 1][Math.floor(bar / 3)]!;
        b.kick(at, 0.8, 50);
        b.kick(at + 2.5, 0.6, 50);
        b.pattern('....xooo....xoxx', at, at + 4, 0.25, (t, k) => b.snare(t, 0.4 * k, 0.4));
        b.pattern('x.xx.xx.', at, at + 4, 0.5, (t) => b.bass(t, 0.4, root, 0.4, 650));
        if (bar % 3 === 0) CALL.forEach(([, step], i) => b.lead(at + i * 0.75, i === 3 ? 3 : 0.6, step - 7, 0.26, 1700));
        if (bar % 3 === 1) for (const [t, f] of [[0, 170], [0.75, 150], [1.5, 190]] as const) order(b.s, (at + t) * b.beat, [f, f * 0.8], 0.22, 0.35);
        if (bar % 3 === 2) b.pad(at, 4, [root + 7, root + 11], 0.12, 1300);
      }
    },
  }, 112, 48, SHIP),
  sound('commander-entrance', 'Commander arrives', 'The boss appears.', 'idea: boss entrance', 'sting', {
    'Bugle call': (s) => {
      tune(s, CALL, (t, f, d) => bugle(s, t, f, d));
      for (const t of [0, 0.36, 0.9, 1.26]) boots(s, t, 0.6);
    },
    'Attention!': (s) => {
      order(s, 0, [150, 185], 0.3);
      order(s, 0.36, [240, 170], 0.5, 1.2);
      boots(s, 0.95, 1.6);
      tune(s, CALL, (t, f, d) => bugle(s, t * 0.7 + 1.15, f, d * 0.8, 0.25));
    },
  }),
  sound('commander-attack', 'Commander orders a volley', 'All his troopers fire.', 'idea: boss attack', 'big', {
    'Fire!': (s) => {
      order(s, 0, [210, 260, 170], 0.3, 1.1);
      for (let i = 0; i < 6; i++) {
        const t = 0.36 + i * 0.045 + s.between(0, 0.02);
        s.noise({ t, lp: [5500, 500], d: 0.22, g: 0.7, drive: 2, pan: (i % 3) * 0.6 - 0.6, wet: 0.2 });
        s.tone({ t, f: [260, 60], bend: 0.05, d: 0.14, g: 0.5 });
      }
    },
    'Artillery': (s) => {
      s.tone({ f: [1900, 620], d: 0.6, a: 0.1, vib: [9, 15], g: 0.3 });
      s.noise({ t: 0.6, lp: [3800, 220], d: 0.75, g: 1, drive: 2, wet: 0.4 });
      s.tone({ t: 0.6, f: [150, 40], bend: 0.2, d: 0.6, g: 1 });
    },
  }),
  sound('commander-half', 'Commander at half health', 'His call goes wrong.', 'idea: boss at half health', 'sting', {
    'Call in the wrong key': (s) => {
      tune(s, CALL, (t, f, d, n) => {
        bugle(s, t, f, d, 0.3);
        if (n > 1) bugle(s, t + 0.02, f * WRONG, d, 0.3);
      });
      s.noise({ t: 0.7, bp: 1900, q: 1.5, d: 0.6, trem: [31, 0.9], g: 0.4 });
      order(s, 1.25, [260, 330, 190], 0.45, 1);
    },
    'Loudspeaker screams': (s) => {
      order(s, 0, [190, 250], 0.28);
      s.tone({ t: 0.25, f: [1250, 2700], d: 0.6, a: 0.35, h: 0.1, vib: [13, 25], g: 0.3 });
      tune(s, CALL, (t, f, d) => bugle(s, t * 0.8 + 0.8, f * WRONG, d, 0.35));
      for (const t of [0.8, 1, 1.2, 1.4]) s.thud({ t, f: 62, d: 0.16, g: 0.6 });
    },
  }),
  sound('commander-death', 'Commander dies', 'The boss falls.', 'idea: boss death', 'sting', {
    'Last call, unfinished': (s) => {
      tune(s, CALL.slice(0, 3), (t, f) => bugle(s, t * 2, f * (1 - t * 0.12), 0.3, 0.35));
      s.tone({ t: 1.08, type: 'sawtooth', f: [560, 130], lp: [2400, 300], d: 1, h: 0.2, vib: [6, 40], g: 0.4 });
      boots(s, 1.9, 1);
    },
    'Radio goes quiet': (s) => {
      order(s, 0, [230, 260, 110], 0.55, 1);
      s.thud({ t: 0.5, f: 65, d: 0.3, g: 0.9 });
      s.noise({ t: 0.7, bp: 1900, q: 1.2, d: 1.2, h: 0.5, trem: [7, 0.8], g: 0.5 });
      s.tone({ t: 1.8, f: 440, d: 0.5, h: 0.2, g: 0.2, hall: 0.4 });
    },
  }),
]);

// Warden: a slow bell with one stroke missing.

const BELL = [1, 2, 2.4, 3, 4.05, 5.4];
function toll(s: Sketch, t: number, f: number, d: number, g: number): void {
  s.ring({ t, f, ratios: BELL, d, g, hall: 0.25 });
  s.noise({ t, kind: 'pink', bp: 900, d: 0.05, g });
}
const TOLL: [number, number, number][] = [[0, 7, 1.4], [0.55, 7, 1.2], [1.65, 5, 1.3]];

const warden = under('Warden', [
  theme('warden', 'Warden', 'The room of the Warden.', {
    'The missing stroke': (b) => {
      for (let bar = 0; bar < 8; bar++) {
        const at = bar * 4;
        const root = [7, 7, 5, 3, 7, 7, 8, 6][bar]!;
        for (const t of [0, 1, 3]) toll(b.s, (at + t) * b.beat, b.hz(root + (t === 3 ? -2 : 0)), 1.9, 0.2);
        organ(b, at, 4, root - 7, 0.16);
        choir(b, at, 4, root + 7, 0.5, -0.3);
        choir(b, at, 4, root + 9, 0.4, 0.3);
        b.tom(at + 2, 52, 0.5);
      }
    },
    'Locked gate': (b) => {
      for (let bar = 0; bar < 8; bar++) {
        const at = bar * 4;
        const root = [0, 0, 1, 0, 3, 3, 1, 0][bar]!;
        for (const t of [0, 1, 3]) {
          bigDrum(b, at + t, t ? 0.6 : 0.9);
          b.lead(at + t, 0.8, root + 7, 0.16, 900);
        }
        b.pattern('..x...xx', at, at + 4, 0.5, (t) => b.clank(t, 260, 0.14, 0.4));
        b.bass(at, 3.8, root, 0.3, 300);
        if (bar % 2) toll(b.s, (at + 2) * b.beat, b.hz(root + 14), 1.6, 0.16);
      }
    },
  }, 72, 32, CASTLE),
  sound('warden-entrance', 'Warden arrives', 'The boss appears.', 'idea: boss entrance', 'sting', {
    'Three tolls': (s) => tune(s, TOLL, (t, f, d) => toll(s, t, f, d, 0.45)),
    'Shield set down': (s) => {
      s.noise({ kind: 'pink', bp: [300, 520], q: 3, d: 0.6, a: 0.2, trem: [16, 0.7], g: 1.3 });
      s.thud({ t: 0.6, f: 48, d: 0.4, g: 1, slap: 800, wet: 0.3 });
      toll(s, 0.6, hz(s.world, 7), 1.8, 0.4);
      toll(s, 1.05, hz(s.world, 7), 1.3, 0.25);
    },
  }),
  sound('warden-attack', 'Warden slams the shield', 'Its main attack.', 'idea: boss attack', 'big', {
    'Bell slam': (s) => {
      s.noise({ kind: 'pink', bp: [200, 700], q: 1.5, d: 0.3, a: 0.24, g: 0.9 });
      toll(s, 0.28, 147, 1.1, 0.55);
      s.thud({ t: 0.28, f: 50, d: 0.4, g: 0.9, slap: 1300 });
    },
    'Edge of the shield': (s) => {
      s.noise({ bp: [500, 3200], q: 2.5, d: 0.32, a: 0.26, g: 0.8 });
      s.ring({ t: 0.3, f: 620, ratios: [1, 1.19, 2.4, 3.3], d: 0.9, g: 0.4, wet: 0.2 });
      s.tone({ t: 0.3, f: [240, 70], bend: 0.07, d: 0.24, g: 0.9 });
    },
  }),
  sound('warden-shield', 'Hitting the Warden', 'From the front it is dull. From behind the bell rings open.', 'idea: Hit on the Warden', 'effect', {
    'From the front, then behind': (s) => {
      s.tone({ type: 'triangle', f: [260, 190], bend: 0.03, d: 0.12, g: 0.9 });
      s.noise({ kind: 'pink', bp: 600, d: 0.07, g: 0.8 });
      s.ring({ t: 0.42, f: 392, ratios: BELL, d: 0.75, g: 0.4 });
    },
    'Dull, then cracked': (s) => {
      s.ring({ f: 196, ratios: BELL, d: 0.14, g: 0.5 });
      s.ring({ t: 0.42, f: 523, ratios: [1, 1.07, 2.3, 2.5, 3.6], d: 0.5, g: 0.4 });
      s.noise({ t: 0.42, bp: 2600, d: 0.05, g: 0.6 });
    },
  }),
  sound('warden-half', 'Warden at half health', 'The bell cracks.', 'idea: boss at half health', 'sting', {
    'Cracked bell': (s) => {
      s.noise({ bp: [2600, 1100], q: 0.8, d: 0.1, g: 1.2 });
      for (const [t] of TOLL) s.ring({ t: t * 0.75 + 0.1, f: 196, ratios: [1, 1.06, 2.4, 2.55, 4.05], d: 0.9, trem: [27, 0.6], g: 0.4, hall: 0.2 });
    },
    'The fourth stroke': (s) => {
      for (let i = 0; i < 4; i++) toll(s, i * 0.36, hz(s.world, i === 3 ? 8 : 7), i === 3 ? 1.4 : 0.6, 0.35 + i * 0.05);
      s.thud({ t: 1.08, f: 45, d: 0.5, g: 0.9, slap: 900 });
    },
  }),
  sound('warden-death', 'Warden dies', 'The boss falls.', 'idea: boss death', 'sting', {
    'The bell falls': (s) => {
      s.tone({ f: [420, 130], d: 0.6, a: 0.3, vib: [7, 60], g: 0.3 });
      for (const [t, d, g] of [[0.6, 0.9, 0.5], [1.02, 0.6, 0.32], [1.3, 0.5, 0.2], [1.48, 0.4, 0.13]] as const) {
        s.ring({ t, f: 165, ratios: BELL, d, g });
        s.thud({ t, f: 55, d: 0.2, g });
      }
    },
    'One last toll': (s) => {
      toll(s, 0, hz(s.world, 7), 1, 0.4);
      toll(s, 0.7, hz(s.world, 0), 2.1, 0.55);
      s.growl({ t: 0.7, f: [98, 49], throat: [[[500, 320], 1, 5], [950, 0.4, 6]], breath: 0.3, d: 1.5, a: 0.2, h: 0.3, g: 0.7, hall: 0.3 });
    },
  }),
]);

// The Twins: a question on the left and an answer on the right.

const ASK: [number, number, number][] = [[0, 7, 0.14], [0.16, 9, 0.14], [0.32, 8, 0.3]];
const ANSWER: [number, number, number][] = [[0, 9, 0.14], [0.16, 8, 0.14], [0.32, 7, 0.3]];
function twin(s: Sketch, t: number, f: number, d: number, pan: number, g = 1): void {
  s.growl({ t, f: [f * 0.9, f], throat: pan < 0 ? [[620, 1, 3], [1300, 0.6, 4]] : [[860, 1, 3], [1900, 0.6, 4]], rough: [pan < 0 ? 22 : 29, 0.6], breath: 0.2, d: d * 1.4, a: 0.02, h: d * 0.5, g: g * 3, pan, wet: 0.2 });
}

const twins = under('The Twins', [
  theme('twins', 'The Twins', 'The room of The Twins.', {
    'Question and answer': (b) => {
      for (let bar = 0; bar < 16; bar++) {
        const at = bar * 4;
        const side = bar % 2 ? 0.7 : -0.7;
        const root = [7, 7, 5, 8][Math.floor(bar / 2) % 4]!;
        const line = bar % 2 ? [[0, 4], [0.5, 2], [1, 1], [1.5, 0]] : [[0, 0], [0.5, 1], [1, 2], [1.5, 4]];
        for (const [t, step] of line) b.pluck(at + t!, root + 7 + step!, 0.5, 2600, 0.8, side);
        for (const t of [0, 0.75, 1.5]) b.tom(at + t + (bar % 2 ? 2 : 0), bar % 2 ? 105 : 78, 0.6);
        b.pattern('x...', at, at + 4, 1, (t) => b.kick(t, 0.7));
        b.pattern('x.xx.xx.', at, at + 4, 0.5, (t) => b.bass(t, 0.4, root - 7, 0.3, 480));
        b.snare(at + 2, 0.35);
      }
    },
    'Two drummers': (b) => {
      for (let bar = 0; bar < 16; bar++) {
        const at = bar * 4;
        const left = bar % 2 === 0;
        b.pattern(left ? 'x.xxx.x.' : 'xx.x.xxx', at, at + 4, 0.5, (t, _k, n) => {
          const f = (left ? 85 : 125) * (n % 3 ? 1 : 1.3);
          b.s.tone({ t: t * b.beat, f: [f * 2, f], bend: 0.06, d: 0.24, g: 0.7, pan: left ? -0.6 : 0.6, wet: 0.2 });
          b.s.noise({ t: t * b.beat, kind: 'pink', bp: f * 9, d: 0.05, g: 0.6, pan: left ? -0.6 : 0.6 });
        });
        b.bass(at, 3.5, bar % 8 > 5 ? 1 : 0, 0.3, 350);
        (left ? ASK : ANSWER).forEach(([, step], i) => b.lead(at + 2 + i * 0.5, i === 2 ? 1 : 0.4, step, 0.18, left ? 1100 : 2000));
      }
    },
  }, 140, 64, SHIP),
  sound('twins-entrance', 'The Twins arrive', 'The bosses appear.', 'idea: boss entrance', 'sting', {
    'One calls, one answers': (s) => {
      tune(s, ASK, (t, f, d) => twin(s, t, f, d, -0.7));
      tune(s, ANSWER, (t, f, d) => twin(s, t + 0.8, f * 1.5, d, 0.7));
      for (const f of [98, 147]) twin(s, 1.6, f, 0.5, f < 100 ? -0.7 : 0.7, 0.9);
    },
    'Footsteps on both sides': (s) => {
      for (let i = 0; i < 6; i++) s.thud({ t: i * 0.2, f: i % 2 ? 78 : 56, d: 0.2, g: 0.5 + i * 0.09, slap: i % 2 ? 1100 : 500, wet: 0.2 });
      twin(s, 1.2, 104, 0.45, -0.7, 0.9);
      twin(s, 1.35, 156, 0.5, 0.7, 0.9);
    },
  }),
  sound('twins-attack', 'The Twins strike', 'One smashes, then the other.', 'idea: boss attack', 'big', {
    'Left, right': (s) => {
      twin(s, 0, 95, 0.12, -0.7, 0.6);
      s.thud({ t: 0.18, f: 50, d: 0.3, g: 1, slap: 900, wet: 0.2 });
      twin(s, 0.4, 142, 0.12, 0.7, 0.6);
      s.thud({ t: 0.58, f: 74, d: 0.3, g: 1, slap: 2200, wet: 0.2 });
    },
    'Clap together': (s) => {
      for (const pan of [-0.8, 0.8]) s.noise({ kind: 'pink', bp: [250, 1000], q: 1.5, d: 0.3, a: 0.26, g: 1, pan });
      s.noise({ t: 0.3, bp: [1500, 500], q: 0.7, d: 0.22, g: 1.2, drive: 2 });
      s.tone({ t: 0.3, f: [230, 52], bend: 0.12, d: 0.45, g: 1 });
      s.noise({ t: 0.36, kind: 'pink', bp: 420, q: 1, d: 0.6, g: 0.6, wet: 0.5 });
    },
  }),
  sound('twins-half', 'One Twin is left', 'Nobody answers, and the other gets angry.', 'idea: one of the Twins dies', 'sting', {
    'No answer': (s) => {
      tune(s, ASK, (t, f, d) => twin(s, t, f, d, -0.7, 0.8));
      s.growl({ t: 1.35, f: [80, 175, 140], throat: [[[500, 1000, 700], 1, 3], [1900, 0.7, 4]], rough: [24, 0.8], breath: 0.5, d: 1.1, a: 0.12, h: 0.4, g: 1.3, wet: 0.3 });
    },
    'Calling the other name': (s) => {
      for (const [t, f, g] of [[0, 130, 0.6], [0.45, 120, 0.45]] as const) twin(s, t, f, 0.25, -0.7, g);
      for (let i = 0; i < 7; i++) s.thud({ t: 0.95 + 0.9 * (1 - 0.72 ** i), f: 80 + i * 6, d: 0.12, g: 0.2 + i * 0.05, slap: 1200 });
      twin(s, 1.75, 175, 0.4, -0.2, 1.3);
    },
  }),
  sound('twins-death', 'The last Twin dies', 'The boss falls.', 'idea: boss death', 'sting', {
    'Both fall silent': (s) => {
      tune(s, ANSWER, (t, f, d) => twin(s, t * 1.8, f * (1 - t * 0.3), d * 1.8, -0.4, 1.2));
      for (const [t, f] of [[1.15, 48], [1.4, 66]] as const) s.thud({ t, f: f * 1.5, d: 0.3, g: 0.6, slap: 1400, wet: 0.3 });
    },
    'Echo of an answer': (s) => {
      s.growl({ f: [150, 170, 55], throat: [[[800, 350], 1, 3], [1500, 0.5, 4]], rough: [20, 0.7], breath: 0.4, d: 0.9, a: 0.03, h: 0.2, g: 3 });
      s.thud({ t: 0.8, f: 60, d: 0.3, g: 0.5, slap: 900 });
      tune(s, ANSWER, (t, f) => s.tone({ t: t + 1.3, f: f * 2, d: 0.7, a: 0.03, g: 0.45, pan: 0.7, hall: 0.4 }));
    },
  }),
]);

// The Foreman: a work song on barrels, and a whistle.

function drum(s: Sketch, t: number, f: number, g: number): void {
  s.ring({ t, f, ratios: [1, 1.52, 2.36], d: 0.32, g: g * 0.6 });
  s.noise({ t, bp: f * 8, d: 0.03, g: g * 0.7 });
}
function whistle(s: Sketch, t: number, d: number, g: number): void {
  for (const f of [587, 740, 880]) s.tone({ t, f: [f * 0.8, f, f, f * 0.9], d, a: 0.06, h: d * 0.6, vib: [19, 20], g: g * 0.5 });
  s.noise({ t, bp: 2600, q: 0.8, d, a: 0.04, h: d * 0.6, g: g * 0.4 });
}
const SONG = [[0, 7], [0.75, 7], [1.5, 9], [2, 7], [3, 5]] as const;

const foreman = under('The Foreman', [
  theme('foreman', 'The Foreman', 'The room of The Foreman.', {
    'Work song': (b) => {
      for (let bar = 0; bar < 16; bar++) {
        const at = bar * 4;
        for (const [t, step] of SONG) {
          drum(b.s, (at + t) * b.beat, b.hz(step), 0.6);
          if (bar % 4 > 1) lowBrass(b, at + t, 0.7, step + (bar % 4 === 3 ? 8 : 7), 0.7, 1900);
        }
        bigDrum(b, at, 0.9);
        bigDrum(b, at + 2, 0.7);
        for (const t of [1, 3]) anvil(b, at + t, 820, 0.3, 0.4);
        if (bar % 8 === 7) whistle(b.s, (at + 2) * b.beat, 0.8, 0.3);
      }
    },
    'Double shift': (b) => {
      for (let bar = 0; bar < 16; bar++) {
        const at = bar * 4;
        const root = [0, 0, 1, 0, 3, 3, 1, 0][Math.floor(bar / 2)]!;
        b.pattern('x..x..x.x..x.x..', at, at + 4, 0.25, (t, _k, n) => drum(b.s, t * b.beat, n % 5 ? 175 : 131, 0.28));
        b.pattern('x...x...', at, at + 4, 0.5, (t) => b.kick(t, 0.8, 46));
        b.pattern('..x.', at, at + 4, 1, (t) => b.snare(t, 0.4));
        b.pattern('xx.xx.xx', at, at + 4, 0.5, (t) => b.bass(t, 0.4, root, 0.4, 900));
        if (bar % 4 === 2) for (const [t, step] of SONG) lowBrass(b, at + t, 0.8, step, 0.45, 1500);
      }
    },
  }, 126, 64, FORGE),
  sound('foreman-entrance', 'The Foreman arrives', 'The boss appears.', 'idea: boss entrance', 'sting', {
    'Start of the shift': (s) => {
      whistle(s, 0, 0.9, 0.8);
      for (const [t, step] of SONG) drum(s, 0.95 + t * 0.32, hz(s.world, step), 0.8);
    },
    'Hammer on barrels': (s) => {
      for (const [t, step] of SONG) drum(s, t * 0.4, hz(s.world, step), 1);
      s.growl({ t: 1.55, f: [90, 118, 84], throat: [[[520, 760, 500], 1, 4], [1250, 0.6, 5]], rough: [21, 0.5], breath: 0.3, d: 0.7, a: 0.05, h: 0.25, g: 1 });
    },
  }),
  sound('foreman-attack', 'The Foreman throws a barrel', 'Its note rises until it blows, or until you shoot it.', 'idea: boss attack', 'big', {
    'Rolling, rising, blowing': (s) => {
      for (let i = 0; i < 8; i++) drum(s, i * 0.11, 120 * 1.13 ** i, 0.5 + i * 0.05);
      s.noise({ t: 0.95, lp: [6000, 300], d: 0.5, g: 1.1, drive: 3, wet: 0.2 });
      s.tone({ t: 0.95, f: [190, 45], bend: 0.15, d: 0.5, g: 1 });
    },
    'Heave and crash': (s) => {
      s.growl({ f: [85, 130], throat: [[[480, 720], 1, 4], [1200, 0.6, 5]], rough: [21, 0.5], breath: 0.4, d: 0.3, a: 0.17, g: 0.8 });
      s.tone({ t: 0.28, type: 'triangle', f: [170, 420], d: 0.42, a: 0.1, trem: [15, 0.8], g: 0.5 });
      drum(s, 0.72, 150, 1.3);
      s.noise({ t: 0.74, bp: [2600, 600], q: 0.7, d: 0.4, g: 1, drive: 2 });
      s.tone({ t: 0.74, f: [160, 50], bend: 0.12, d: 0.4, g: 0.9 });
    },
  }),
  sound('foreman-half', 'The Foreman at half health', 'He speeds up the shift.', 'idea: boss at half health', 'sting', {
    'Double time': (s) => {
      for (const [t, step] of SONG) drum(s, t * 0.26, hz(s.world, step), 0.8);
      for (const [t, step] of SONG) drum(s, 1 + t * 0.16, hz(s.world, step + 1), 1);
      whistle(s, 1.6, 0.6, 0.7);
    },
    'Steam valve bursts': (s) => {
      s.ring({ f: 330, ratios: [1, 1.5, 2.3], d: 0.4, g: 0.6 });
      s.noise({ t: 0.05, hp: [1800, 4500], d: 1.3, a: 0.03, h: 0.5, g: 0.7 });
      whistle(s, 0.5, 1.1, 0.6);
    },
  }),
  sound('foreman-death', 'The Foreman dies', 'The boss falls.', 'idea: boss death', 'sting', {
    'End of the shift': (s) => {
      for (const [n, [t, step]] of SONG.entries()) drum(s, t * 0.35 * (1 + n * 0.12), hz(s.world, step) * (1 - n * 0.03), 0.9 - n * 0.1);
      s.tone({ t: 1.4, f: [780, 260], d: 1.1, a: 0.05, h: 0.3, vib: [17, 40], g: 0.35 });
      s.noise({ t: 1.4, bp: [2600, 900], q: 0.8, d: 1.1, h: 0.2, g: 0.35 });
    },
    'Buried in barrels': (s) => {
      s.growl({ f: [120, 60], throat: [[[700, 380], 1, 4], [1300, 0.5, 5]], rough: [19, 0.6], breath: 0.4, d: 0.6, a: 0.03, h: 0.15, g: 2 });
      for (let i = 0; i < 9; i++) drum(s, 0.4 + i * s.between(0.09, 0.13), s.between(95, 260), 0.8);
      s.thud({ t: 1.55, f: 60, d: 0.35, g: 0.7, slap: 1200, wet: 0.3 });
    },
  }),
]);

const inWorld = (sounds: Sound[], world: World) => sounds.map((s) => ({ ...s, world: s.world ?? world }));

export const bosses: Sound[] = [...queen, ...commander, ...inWorld(warden, CASTLE), ...twins, ...inWorld(foreman, FORGE)];
