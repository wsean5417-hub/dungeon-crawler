/** Things you use once, and the sound of choosing who to play as. */
import type { Sketch } from '../../kit';
import { sound, type Sound } from '../../types';

function ratchet(s: Sketch, t: number, n: number, gap: number, f: number, rise = 1): void {
  for (let i = 0; i < n; i++) {
    s.noise({ t: t + i * gap, bp: f * rise ** i, q: 4, d: 0.025, g: 1.2 });
    s.tone({ t: t + i * gap, type: 'triangle', f: f * 0.4 * rise ** i, d: 0.025, g: 0.4 });
  }
}

export const gadgets: Sound[] = [
  sound('flash', 'Flash', 'Light with no bang.', 'idea: gadget used', 'effect', {
    'Bulb pops': (s) => {
      s.tone({ f: [700, 5200], d: 0.22, a: 0.2, g: 0.25 });
      s.noise({ t: 0.22, hp: 4500, d: 0.06, g: 1 });
      s.tone({ t: 0.22, f: 3700, d: 0.55, a: 0.005, g: 0.25, wet: 0.2 });
    },
    'White-out': (s) => {
      s.noise({ hp: [3000, 7000], d: 0.7, a: 0.03, g: 0.7 });
      for (const f of [1568, 2349]) s.tone({ f, d: 0.7, a: 0.03, g: 0.25 });
    },
  }),
  sound('medkit', 'Medkit', 'You patch yourself up.', 'idea: gadget used', 'effect', {
    'Zip and spray': (s) => {
      s.noise({ bp: [900, 3400], q: 3, d: 0.2, a: 0.08, trem: [62, 0.9], g: 1.1 });
      s.noise({ t: 0.28, hp: 3200, d: 0.35, a: 0.02, h: 0.22, g: 0.5 });
      for (const [t, f] of [[0.6, 523], [0.7, 784]] as const) s.tone({ t, f, d: 0.25, a: 0.02, g: 0.35 });
    },
    'Tape and relief': (s) => {
      s.noise({ bp: [1500, 2400], q: 1, d: 0.26, a: 0.02, h: 0.2, trem: [95, 0.7], g: 0.8 });
      s.noise({ t: 0.36, kind: 'pink', bp: [1300, 600], q: 1, d: 0.5, a: 0.15, g: 1.3 });
      s.tone({ t: 0.36, f: [330, 392], d: 0.5, a: 0.15, g: 0.35 });
    },
  }),
  sound('grapple', 'Grapple', 'The hook bites and reels in.', 'idea: gadget used', 'effect', {
    'Hook and reel': (s) => {
      s.noise({ bp: [1200, 3800], q: 2, d: 0.16, a: 0.03, g: 0.7 });
      s.ring({ t: 0.17, f: 1150, ratios: [1, 1.62], d: 0.12, g: 0.4 });
      ratchet(s, 0.28, 12, 0.042, 1700, 1.04);
    },
    'Winch at full speed': (s) => {
      s.thud({ f: 140, d: 0.1, g: 0.7, slap: 2400 });
      s.tone({ t: 0.12, type: 'sawtooth', f: [140, 520], lp: 1800, d: 0.55, a: 0.3, trem: [30, 0.8], g: 0.5 });
      s.noise({ t: 0.66, kind: 'pink', bp: 700, d: 0.1, g: 1.5 });
    },
  }),
  sound('swap', 'Swap places', 'You and an enemy trade places.', 'idea: gadget used', 'effect', {
    'Two notes trading places': (s) => {
      s.tone({ f: [392, 784], d: 0.5, a: 0.03, h: 0.1, g: 0.4, pan: -0.7 });
      s.tone({ f: [784, 392], d: 0.5, a: 0.03, h: 0.1, g: 0.4, pan: 0.7 });
      s.noise({ t: 0.42, bp: 2600, q: 1.5, d: 0.05, g: 0.6 });
    },
    'Folded space': (s) => {
      for (const [t, up] of [[0, true], [0.3, false]] as const) {
        s.noise({ t, kind: 'pink', bp: up ? [400, 2600] : [2600, 400], q: 3, d: 0.28, a: up ? 0.25 : 0.01, g: 1.4, pan: up ? -0.6 : 0.6 });
        s.tone({ t, type: 'triangle', f: up ? [220, 660] : [660, 220], d: 0.28, a: up ? 0.25 : 0.01, g: 0.5, pan: up ? -0.6 : 0.6 });
      }
    },
  }),
  sound('frost', 'Frost', 'Ice spreads out from you.', 'idea: gadget used', 'effect', {
    'Ice running outward': (s) => {
      for (let i = 0; i < 10; i++) {
        const pan = (i % 2 ? 1 : -1) * (i / 11);
        s.noise({ t: 0.6 * (i / 10) ** 1.3, bp: 2400 + i * 330, q: 3, d: 0.05, g: 1.1 - i * 0.07, pan });
        s.tone({ t: 0.6 * (i / 10) ** 1.3, f: 1100 + i * 190, d: 0.07, g: 0.35 - i * 0.02, pan });
      }
    },
    'Cold breath': (s) => {
      s.noise({ kind: 'pink', bp: [3200, 1100], q: 1, d: 0.6, a: 0.08, g: 1.2 });
      s.noise({ t: 0.35, kind: 'crackle', bp: 4200, q: 1, d: 0.5, a: 0.1, g: 2.5 });
      s.tone({ t: 0.35, f: [1480, 1865], d: 0.4, a: 0.1, g: 0.2 });
    },
  }),
  sound('decoy', 'Decoy plays', 'A broken toy draws enemies to it.', 'idea: each turn while the decoy stands', 'effect', {
    'Broken toy tune': (s) => {
      for (const [t, f] of [[0, 1047], [0.13, 1319], [0.26, 1568], [0.43, 1245], [0.62, 1047]] as const) s.tone({ t, type: 'square', f: [f, f * 0.985], lp: 3500, d: 0.11, h: 0.05, g: 0.3 });
    },
    'Wind-up duck': (s) => {
      for (const t of [0, 0.24, 0.54]) s.growl({ t, f: [330, 410, 300], throat: [[1100, 1, 4], [2300, 0.7, 5]], d: 0.15, a: 0.01, h: 0.05, g: 0.8 });
      ratchet(s, 0.1, 9, 0.08, 2500);
    },
  }),
  sound('decoy-broken', 'Decoy is smashed', 'The tune winds down.', 'idea: the decoy breaks', 'effect', {
    'Tune sags and stops': (s) => {
      for (const [t, f] of [[0, 1047], [0.12, 1245], [0.27, 880], [0.48, 587]] as const) s.tone({ t, type: 'square', f: [f, f * 0.7], lp: 3000, d: 0.16, h: 0.06, g: 0.3 });
      s.noise({ bp: 1700, q: 1, d: 0.08, g: 0.8 });
    },
    'Spring pops out': (s) => {
      s.noise({ bp: 1300, q: 1, d: 0.07, g: 1 });
      s.tone({ t: 0.04, type: 'triangle', f: [240, 700, 300], d: 0.6, vib: [17, 220], g: 0.7 });
    },
  }),
];

export const classes: Sound[] = [
  sound('class-marine', 'Marine', 'Snare and boots.', 'idea: class chosen', 'sting', {
    'Roll and halt': (s) => {
      for (let i = 0; i < 12; i++) s.noise({ t: i * 0.07, bp: 1900, q: 0.6, d: 0.08, g: 0.3 + i * 0.04 });
      for (const t of [0.95, 1.3]) for (let i = 0; i < 3; i++) s.noise({ t: t + i * 0.013, kind: 'pink', bp: 450 + i * 250, d: 0.1, g: 1.2 });
      s.tone({ t: 1.3, type: 'sawtooth', f: 294, lp: [2200, 700], d: 0.7, a: 0.02, g: 0.4, wet: 0.3 });
    },
    'Rack and ready': (s) => {
      for (const t of [0, 0.3, 0.6, 0.9]) s.thud({ t, f: 85, d: 0.12, g: 0.6, slap: 900 });
      s.noise({ t: 0.75, bp: [1400, 2500], q: 2, d: 0.09, a: 0.03, g: 1 });
      s.noise({ t: 0.9, bp: 1800, q: 2, d: 0.05, g: 1.2 });
      for (const f of [147, 220, 294]) s.tone({ t: 1.05, type: 'sawtooth', f, lp: [1800, 500], d: 0.8, a: 0.02, h: 0.2, g: 0.3, wet: 0.3 });
    },
  }, { fixed: true }),
  sound('class-breaker', 'Breaker', 'Knuckles, then a door gives way.', 'idea: class chosen', 'sting', {
    'Knuckles and door': (s) => {
      for (const t of [0, 0.09, 0.15, 0.24]) s.noise({ t, bp: s.between(1300, 2100), q: 3, d: 0.03, g: 1 });
      s.thud({ t: 0.7, f: 60, d: 0.4, g: 1, slap: 1000, wet: 0.3 });
      s.noise({ t: 0.7, kind: 'pink', bp: [1500, 400], q: 0.8, d: 0.4, g: 1.6 });
      for (const t of [0.95, 1.08, 1.27]) s.tone({ t, type: 'triangle', f: s.between(250, 450), d: 0.08, g: 0.4 });
    },
    'Three hits, then through': (s) => {
      for (const [t, g] of [[0, 0.5], [0.3, 0.7], [0.6, 0.9]] as const) {
        s.strike(s.world.wall, { t, g });
        s.noise({ t, kind: 'pink', bp: 700, d: 0.09, g: 1.5 * g });
      }
      s.noise({ t: 1, bp: [2600, 500], q: 0.6, d: 0.7, g: 1.1, wet: 0.3 });
      s.tone({ t: 1, f: [200, 50], bend: 0.15, d: 0.5, g: 0.8 });
    },
  }, { fixed: true }),
  sound('class-sharpshooter', 'Sharpshooter', 'A breath, a click, one far shot.', 'idea: class chosen', 'sting', {
    'Breath, click, far shot': (s) => {
      s.noise({ kind: 'pink', bp: [900, 1900], q: 1.8, d: 0.6, a: 0.45, g: 0.8 });
      s.noise({ t: 0.8, bp: 2500, q: 3, d: 0.03, g: 0.8 });
      s.noise({ t: 1.05, bp: [1700, 500], q: 0.7, d: 0.16, g: 1, hall: 0.9 });
      s.tone({ t: 1.05, f: [320, 90], bend: 0.05, d: 0.14, g: 0.6 });
    },
    'Focus and ricochet': (s) => {
      for (const [t, f] of [[0, 880], [0.25, 988]] as const) s.tone({ t, f, d: 0.06, g: 0.3 });
      s.noise({ t: 0.6, hp: 1200, d: 0.08, g: 1, drive: 2 });
      s.tone({ t: 0.64, f: [3100, 1300], d: 0.8, a: 0.01, vib: [21, 40], g: 0.3, hall: 0.4 });
    },
  }, { fixed: true }),
  sound('class-scout', 'Scout', 'Three quick steps and a blade.', 'idea: class chosen', 'sting', {
    'Quick steps and blade': (s) => {
      for (const t of [0, 0.12, 0.24]) s.noise({ t, kind: 'pink', bp: 1500, q: 1.2, d: 0.05, g: 1 });
      s.noise({ t: 0.42, bp: [2500, 7000], q: 3, d: 0.2, a: 0.12, g: 0.9 });
      s.ring({ t: 0.55, f: 2350, ratios: [1, 1.5, 2.1], d: 0.8, g: 0.35, wet: 0.3 });
    },
    'Gone in a blink': (s) => {
      for (const [i, t] of [0, 0.1, 0.18, 0.24].entries()) s.tone({ t, type: 'triangle', f: [420 + i * 130, 300 + i * 90], d: 0.05, g: 0.7, pan: i * 0.4 - 0.6 });
      s.noise({ t: 0.3, kind: 'pink', bp: [600, 4000], q: 1.5, d: 0.35, a: 0.3, g: 1.2, pan: 0.6 });
      s.tone({ t: 0.72, f: 1760, d: 0.5, g: 0.2, hall: 0.4, pan: -0.6 });
    },
  }, { fixed: true }),
  sound('class-medic', 'Medic', 'A heartbeat that steadies.', 'idea: class chosen', 'sting', {
    'Heartbeat steadies': (s) => {
      for (const t of [0, 0.32, 0.55, 1.05, 1.55]) for (const late of [0, 0.13]) {
        s.tone({ t: t + late, f: [130, 62], bend: 0.05, d: 0.13, g: late ? 0.5 : 0.8 });
        s.noise({ t: t + late, kind: 'pink', bp: 380, d: 0.05, g: 0.9 });
      }
      for (const [i, f] of [349, 440, 523].entries()) s.tone({ t: 1.05 + i * 0.12, f, d: 0.8, a: 0.05, g: 0.25, hall: 0.2 });
    },
    'Back from the edge': (s) => {
      s.tone({ f: 988, d: 0.55, h: 0.5, a: 0.01, g: 0.22 });
      for (const t of [0.75, 1.1, 1.45]) s.tone({ t, f: 988, d: 0.08, h: 0.05, g: 0.35 });
      s.noise({ t: 0.7, kind: 'pink', bp: [700, 1300, 600], q: 1.2, d: 1.1, a: 0.5, g: 0.9 });
      for (const f of [330, 494]) s.tone({ t: 1.1, type: 'triangle', f, d: 0.9, a: 0.15, g: 0.25 });
    },
  }, { fixed: true }),
  sound('class-engineer', 'Engineer', 'A ratchet, and a machine starts.', 'idea: class chosen', 'sting', {
    'Ratchet and start-up': (s) => {
      ratchet(s, 0, 7, 0.05, 2100);
      ratchet(s, 0.48, 7, 0.05, 2100);
      s.tone({ t: 0.95, type: 'sawtooth', f: [55, 165], lp: [500, 1900], q: 2, d: 1, a: 0.3, h: 0.35, trem: [20, 0.4], g: 0.7 });
    },
    'Third try': (s) => {
      for (const [t, d] of [[0, 0.22], [0.35, 0.22]] as const) s.tone({ t, type: 'square', f: [70, 95, 60], lp: 1200, d, a: 0.02, trem: [18, 0.9], g: 0.6 });
      s.ring({ t: 0.68, f: 720, ratios: [1, 1.7, 2.6], d: 0.18, g: 0.5 });
      s.tone({ t: 0.76, type: 'square', f: [80, 220, 196], lp: 1600, d: 1, a: 0.1, h: 0.5, trem: [24, 0.4], g: 0.5 });
      s.tone({ t: 1.3, f: 1175, d: 0.3, g: 0.2 });
    },
  }, { fixed: true }),
  sound('class-demolitions', 'Demolitions', 'A fuse, and sparks that laugh.', 'idea: class chosen', 'sting', {
    'Fuse and laughing sparks': (s) => {
      s.noise({ kind: 'crackle', hp: 2200, d: 1.1, a: 0.1, h: 0.8, g: 2, rate: 1.5 });
      s.noise({ hp: 4500, d: 1.1, a: 0.2, h: 0.7, g: 0.2 });
      for (const [i, t] of [1.15, 1.27, 1.39, 1.55].entries()) {
        s.tone({ t, f: [520 + i * 110, 900 + i * 160], d: 0.08, g: 0.5 });
        s.noise({ t, bp: 2600, q: 1, d: 0.06, g: 0.8 });
      }
    },
    'Three, two, one': (s) => {
      for (const [i, t] of [0, 0.36, 0.72].entries()) s.tone({ t, type: 'square', f: 660 + i * 110, lp: 2600, d: 0.07, h: 0.04, g: 0.4 });
      s.noise({ t: 1.08, lp: [3000, 250], d: 0.6, g: 1, drive: 2, wet: 0.3 });
      s.tone({ t: 1.08, f: [170, 50], bend: 0.15, d: 0.5, g: 0.9 });
      for (let i = 0; i < 5; i++) s.tone({ t: 1.35 + i * 0.11, f: s.between(1500, 2900), d: 0.05, g: 0.2 });
    },
  }, { fixed: true }),
];
