import type { Sketch } from '../../kit';
import { sound, under, type Sound } from '../../types';

function toss(s: Sketch, t: number, low = 700, g = 0.7): void {
  s.noise({ t, kind: 'pink', bp: [low, low * 2.6, low], q: 1.6, d: 0.24, a: 0.09, g });
}
/** Lands and bounces, faster and softer each time. `hit` makes one knock. */
function bounce(hit: (t: number, g: number) => void): void {
  for (const [t, g] of [[0, 1], [0.21, 0.6], [0.35, 0.38], [0.44, 0.22]] as const) hit(t, g);
}

const frag = under('Frag grenade', [
  sound('frag-throw', 'Frag grenade thrown', 'The pin comes out.', 'idea: grenade thrown', 'effect', {
    'Pin and toss': (s) => {
      s.ring({ f: 2600, ratios: [1, 1.45], d: 0.22, g: 0.3 });
      s.noise({ bp: 3200, q: 2, d: 0.03, g: 0.6 });
      toss(s, 0.18);
    },
    'Lever flies off': (s) => {
      for (const [t, f] of [[0, 1500], [0.07, 2050]] as const) s.ring({ t, f, ratios: [1, 2.3], d: 0.1, g: 0.4 });
      toss(s, 0.14, 450, 0.9);
    },
  }),
  sound('frag-bounce', 'Frag grenade bounces', 'Iron on the floor.', 'idea: grenade lands', 'effect', {
    'Iron clinks': (s) => bounce((t, g) => {
      s.ring({ t, f: 1350, ratios: [1, 1.47, 2.6], d: 0.1, g: 0.5 * g });
      s.strike(s.world.floor, { t, g: 0.7 * g });
    }),
    'Heavy roll': (s) => {
      s.strike(s.world.floor, { size: 1.4 });
      s.noise({ t: 0.12, kind: 'pink', bp: [900, 500], q: 3, d: 0.5, a: 0.05, h: 0.2, trem: [13, 0.95], g: 1.4 });
    },
  }),
  sound('frag-blast', 'Frag grenade goes off', 'A dry crack and flying metal. No fire.', 'idea: grenade goes off', 'blast', {
    'Crack and raining metal': (s) => {
      s.noise({ hp: 700, d: 0.14, g: 1, drive: 3 });
      s.tone({ f: [280, 62], bend: 0.05, d: 0.2, g: 1 });
      for (let i = 0; i < 9; i++) s.ring({ t: 0.22 + 0.75 * (i / 9) ** 0.8 * s.between(0.9, 1.1), f: s.between(1500, 3300), ratios: [1, 1.71], d: 0.12, g: 0.14 - i * 0.01, wet: 0.3 });
    },
    'Ripped steel': (s) => {
      s.noise({ bp: [6500, 1500], q: 1, d: 0.3, trem: [47, 0.8], g: 1.3, drive: 3 });
      s.tone({ type: 'triangle', f: [420, 85], bend: 0.05, d: 0.14, g: 0.6 });
      for (const [t, f] of [[0.05, 3300], [0.1, 2700], [0.16, 3900]] as const) s.tone({ t, f: [f, f * 0.55], d: 0.55, vib: [34, 60], g: 0.3, wet: 0.4 });
    },
  }),
]);

const stun = under('Stun grenade', [
  sound('stun-throw', 'Stun grenade thrown', 'It is set ticking.', 'idea: grenade thrown', 'effect', {
    'Set and toss': (s) => {
      for (const t of [0, 0.08]) s.tone({ t, type: 'square', f: 1760, lp: 5000, d: 0.04, h: 0.02, g: 0.25 });
      toss(s, 0.17, 800);
    },
    'Static toss': (s) => {
      s.noise({ hp: 2500, d: 0.12, trem: [90, 1], g: 0.6 });
      toss(s, 0.11, 600);
    },
  }),
  sound('stun-bounce', 'Stun grenade bounces', 'A light plastic shell.', 'idea: grenade lands', 'effect', {
    'Plastic taps': (s) => bounce((t, g) => {
      s.tone({ t, type: 'triangle', f: [820, 610], bend: 0.02, d: 0.05, g: 0.8 * g });
      s.noise({ t, bp: 1700, q: 2, d: 0.02, g: 0.5 * g });
    }),
    'Beeping faster': (s) => {
      for (const t of [0, 0.2, 0.34, 0.43, 0.49, 0.54]) s.tone({ t, type: 'square', f: 1480, lp: 4000, d: 0.035, h: 0.015, g: 0.3 });
    },
  }),
  sound('stun-blast', 'Stun grenade goes off', 'Everything goes dull and rings.', 'idea: grenade goes off', 'blast', {
    'Bang, then ringing ears': (s) => {
      s.noise({ hp: 2000, d: 0.08, g: 1, drive: 2 });
      s.tone({ f: [400, 90], bend: 0.04, d: 0.12, g: 0.7 });
      s.tone({ t: 0.05, f: 3150, d: 1.3, a: 0.05, h: 0.2, g: 0.18 });
      s.tone({ t: 0.05, f: 3164, d: 1.2, a: 0.05, h: 0.2, g: 0.14 });
      s.noise({ t: 0.08, kind: 'pink', lp: [350, 160], d: 0.8, a: 0.1, g: 0.6 });
    },
    'Static web': (s) => {
      s.tone({ type: 'sawtooth', f: [140, 60], hp: 400, d: 0.12, g: 0.8, drive: 4 });
      for (let i = 0; i < 11; i++) s.tone({ t: 0.08 + i * 0.075 * s.between(0.8, 1.2), type: 'sawtooth', f: s.between(70, 190), bp: s.between(1500, 4000), q: 1, d: 0.05, h: 0.02, g: 1 - i * 0.07, drive: 3 });
      s.noise({ t: 0.05, kind: 'crackle', hp: 4500, d: 0.9, g: 2 });
    },
  }),
]);

const cluster = under('Cluster grenade', [
  sound('cluster-throw', 'Cluster grenade thrown', 'Small things rattle inside.', 'idea: grenade thrown', 'effect', {
    'Rattling toss': (s) => {
      for (let i = 0; i < 6; i++) s.noise({ t: i * 0.035, bp: s.between(1600, 2800), q: 5, d: 0.025, g: 1.2 });
      toss(s, 0.14, 650);
    },
    'Shaken tin': (s) => {
      for (const t of [0, 0.12]) s.noise({ t, kind: 'crackle', bp: 2300, q: 2, d: 0.1, a: 0.03, g: 3, rate: 2 });
      toss(s, 0.2, 500);
    },
  }),
  sound('cluster-bounce', 'Cluster grenade bounces', 'It splits and scatters.', 'idea: grenade lands', 'effect', {
    'Splits open': (s) => {
      s.tone({ type: 'triangle', f: [700, 420], d: 0.07, g: 0.8 });
      for (let i = 0; i < 9; i++) s.tone({ t: 0.09 + i * s.between(0.035, 0.05), f: s.between(1100, 2100), d: 0.035, g: 0.5 - i * 0.03, pan: s.between(-0.7, 0.7) });
    },
    'Marbles': (s) => {
      for (const [k, start] of [0, 0.06, 0.13].entries()) {
        for (let i = 0; i < 4; i++) s.tone({ t: start + 0.45 * (1 - 0.6 ** i), f: 900 + k * 280, d: 0.04, fm: [2.4, 0.5, 0.02], g: 0.6 * 0.65 ** i, pan: k * 0.5 - 0.5 });
      }
    },
  }),
  sound('cluster-blast', 'Cluster grenade goes off', 'Many small pops all around.', 'idea: grenade goes off', 'blast', {
    'String of fireworks': (s) => {
      for (let i = 0; i < 8; i++) {
        const t = i * 0.115 + s.between(0, 0.05);
        const pan = s.between(-0.8, 0.8);
        s.noise({ t, bp: s.between(900, 2200), q: 0.7, d: 0.09, g: 1, pan });
        s.tone({ t, f: [s.between(260, 420), 95], bend: 0.04, d: 0.1, g: 0.8, pan });
      }
    },
    'Popping, then done': (s) => {
      for (let i = 0; i < 12; i++) {
        const t = 0.95 * (i / 12) ** 0.6;
        s.tone({ t, type: 'triangle', f: [620 - i * 22, 170], bend: 0.025, d: 0.06, g: 0.9 - i * 0.04, pan: (i % 3) * 0.6 - 0.6 });
        s.noise({ t, bp: 3000 - i * 120, q: 1.5, d: 0.03, g: 0.7, pan: (i % 3) * 0.6 - 0.6 });
      }
    },
  }),
]);

const shock = under('Shockwave grenade', [
  sound('shock-throw', 'Shockwave grenade thrown', 'It hums as it flies.', 'idea: grenade thrown', 'effect', {
    'Humming toss': (s) => {
      s.tone({ f: [130, 260, 195], d: 0.45, a: 0.12, trem: [18, 0.6], g: 0.6 });
      toss(s, 0.05, 380, 0.9);
    },
    'Winding up': (s) => {
      s.tone({ type: 'triangle', f: [90, 360], d: 0.42, a: 0.3, g: 0.7 });
      s.noise({ t: 0.05, kind: 'pink', bp: [300, 1100], q: 2, d: 0.35, a: 0.2, g: 0.8 });
    },
  }),
  sound('shock-bounce', 'Shockwave grenade lands', 'It sticks and draws breath.', 'idea: grenade lands', 'effect', {
    'Magnet clamp': (s) => {
      s.thud({ f: 120, d: 0.12, g: 0.8, slap: 1500 });
      s.tone({ t: 0.1, f: [180, 420], d: 0.4, a: 0.3, trem: [27, 0.6], g: 0.5 });
    },
    'Rubber thump': (s) => {
      for (const [t, g] of [[0, 0.9], [0.18, 0.5], [0.3, 0.28]] as const) s.tone({ t, f: [330, 150], bend: 0.05, d: 0.1, g });
    },
  }),
  sound('shock-blast', 'Shockwave grenade goes off', 'Sucks in, then pushes everyone away.', 'idea: grenade goes off', 'blast', {
    'Breath in, push out': (s) => {
      s.noise({ kind: 'pink', bp: [350, 1900], q: 1.8, d: 0.34, a: 0.31, g: 1 });
      s.tone({ t: 0.33, f: [60, 230, 48], d: 0.6, a: 0.03, g: 1 });
      s.noise({ t: 0.33, kind: 'pink', bp: [1500, 220], q: 0.9, d: 0.65, a: 0.03, g: 1.5, wet: 0.3 });
    },
    'Bass drop ring': (s) => {
      s.tone({ f: [480, 960], d: 0.26, a: 0.23, g: 0.35 });
      s.tone({ t: 0.27, type: 'sawtooth', f: [330, 44], bend: 0.45, lp: [2600, 200], q: 4, d: 0.85, g: 0.8, wet: 0.2 });
      s.tone({ t: 0.27, f: [165, 40], bend: 0.45, d: 0.85, g: 0.8 });
    },
  }),
]);

/** Voices under the fire spell, in a language nobody knows. */
function chant(s: Sketch, t: number, f: number, d: number, g: number): void {
  s.growl({ t, f: [f, f * 1.06], throat: [[[420, 700], 1, 6], [1050, 0.6, 7], [2500, 0.2, 8]], d, a: d * 0.35, h: d * 0.3, g, wet: 0.4 });
}

const fireball = under('Fireball', [
  sound('fireball-charge', 'Fireball gathers', 'Held in the hand, growing.', 'idea: spell starts', 'effect', {
    'Growing roar': (s) => {
      s.noise({ kind: 'pink', bp: [220, 950], q: 1, d: 0.85, a: 0.65, h: 0.08, trem: [15, 0.6], g: 1.2 });
      chant(s, 0, 98, 0.85, 0.8);
    },
    'Kindling': (s) => {
      s.noise({ kind: 'crackle', bp: [1200, 3200], q: 0.8, d: 0.8, a: 0.6, g: 3, rate: 1.4 });
      s.tone({ f: [147, 294], d: 0.8, a: 0.6, trem: [21, 0.6], g: 0.5 });
      s.tone({ f: [220, 440], d: 0.8, a: 0.65, g: 0.2 });
    },
  }),
  sound('fireball-cast', 'Fireball thrown', 'Let go, it roars away.', 'idea: spell cast', 'effect', {
    'Roaring away': (s) => {
      s.noise({ kind: 'pink', bp: [500, 1800, 350], q: 0.9, d: 0.65, a: 0.06, trem: [23, 0.5], g: 1.3 });
      s.tone({ f: [190, 85], d: 0.45, a: 0.03, g: 0.6 });
      chant(s, 0, 147, 0.32, 0.8);
    },
    'Whip of flame': (s) => {
      s.noise({ bp: [700, 4200, 900], q: 1.6, d: 0.42, a: 0.12, g: 1 });
      s.noise({ t: 0.12, kind: 'crackle', hp: 1500, d: 0.5, g: 1.8 });
      s.tone({ type: 'sawtooth', f: [110, 330, 150], lp: 1400, d: 0.4, a: 0.1, g: 0.35 });
    },
  }),
  sound('fireball-impact', 'Fireball lands', 'A soft burst that catches everything.', 'idea: spell lands', 'blast', {
    'Blooming flame': (s) => {
      s.tone({ f: [85, 150, 55], d: 0.5, a: 0.05, g: 0.9 });
      s.noise({ kind: 'pink', bp: [300, 1500, 420], q: 0.8, d: 1, a: 0.16, g: 1.6, trem: [9, 0.4] });
      s.noise({ t: 0.25, kind: 'crackle', bp: 1900, d: 0.9, a: 0.1, g: 1.6 });
      chant(s, 0.05, 110, 0.6, 0.5);
    },
    'Splash of embers': (s) => {
      s.noise({ bp: [1100, 480], q: 0.7, d: 0.35, a: 0.02, g: 1 });
      s.tone({ f: [240, 75], bend: 0.12, d: 0.3, g: 0.8 });
      for (let i = 0; i < 12; i++) s.noise({ t: 0.12 + i * s.between(0.05, 0.075), kind: 'pink', bp: s.between(900, 3200), q: 4, d: 0.06, g: 1.4 - i * 0.09 });
    },
  }),
]);

const iceball = under('Ice ball', [
  sound('iceball-charge', 'Ice ball gathers', 'Glass notes come together.', 'idea: spell starts', 'effect', {
    'Gathering glass': (s) => {
      for (let i = 0; i < 9; i++) s.tone({ t: 0.75 * (i / 9) ** 0.7, f: 1245 * [1, 1.335, 1.5, 1.78, 2][i % 5]!, d: 0.16, g: 0.2 + i * 0.03, wet: 0.3 });
    },
    'Frost creeping': (s) => {
      s.noise({ hp: [7500, 3500], d: 0.8, a: 0.6, g: 0.35 });
      s.tone({ f: [2100, 1400], d: 0.8, a: 0.55, vib: [37, 90], g: 0.35 });
      s.noise({ kind: 'crackle', bp: 4200, q: 1.5, d: 0.8, a: 0.5, g: 2 });
    },
  }),
  sound('iceball-cast', 'Ice ball thrown', 'One clean snap.', 'idea: spell cast', 'effect', {
    'Snap and streak': (s) => {
      s.noise({ bp: 3800, q: 1.5, d: 0.025, g: 1 });
      s.tone({ f: [2500, 1250], d: 0.4, a: 0.004, fm: [1.41, 0.8, 0.2], g: 0.45, wet: 0.3 });
    },
    'Cold rush': (s) => {
      s.noise({ bp: [2800, 7500, 4000], q: 2.2, d: 0.42, a: 0.1, g: 0.8 });
      s.tone({ t: 0.05, f: [880, 1760], d: 0.3, a: 0.1, g: 0.25 });
    },
  }),
  sound('iceball-impact', 'Ice ball lands', 'Small, tight and hard.', 'idea: spell lands', 'effect', {
    'Locks solid': (s) => {
      s.ring({ f: 1650, ratios: [1, 1.52, 2.76], d: 0.3, g: 0.4 });
      s.noise({ kind: 'crackle', bp: [2200, 5200], q: 1, d: 0.35, g: 3 });
      s.tone({ f: [330, 140], bend: 0.04, d: 0.12, g: 0.8 });
      for (const [t, f] of [[0.2, 2093], [0.27, 2489], [0.33, 3136]] as const) s.tone({ t, f, d: 0.12, g: 0.25 });
    },
    'Shard burst': (s) => {
      s.noise({ hp: 3500, d: 0.1, g: 0.8 });
      for (let i = 0; i < 7; i++) s.tone({ t: i * 0.028, f: [s.between(2600, 4600), s.between(1800, 2400)], d: 0.09, g: 0.35, pan: s.between(-0.6, 0.6) });
      s.tone({ f: [210, 110], d: 0.1, g: 0.6 });
    },
  }),
]);

export const thrown: Sound[] = [...frag, ...stun, ...cluster, ...shock, ...fireball, ...iceball];
