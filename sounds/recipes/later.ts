import { sound, type Group } from '../types';

export const later: Group = {
  id: 'later',
  name: 'Coming soon',
  idea: true,
  intro: 'Already planned for the current world.',
  sounds: [
    sound('spit', 'Spitter spits', 'It lobs acid at you.', 'planned: spitter attack', 'effect', {
      'Hacking spit': (s) => {
        s.growl({ f: [95, 150], throat: [[600, 1, 4], [1700, 0.5, 5]], rough: [31, 0.9], breath: 0.6, d: 0.24, a: 0.16, g: 0.8 });
        s.noise({ t: 0.22, bp: [1200, 3200], q: 1.6, d: 0.16, g: 1 });
        s.tone({ t: 0.22, f: [300, 780], d: 0.12, g: 0.5 });
      },
      'Pressure squirt': (s) => {
        s.tone({ type: 'sawtooth', f: [260, 1500, 600], bp: [700, 3000, 1200], q: 2, d: 0.3, a: 0.04, g: 0.8 });
        s.noise({ hp: 3000, d: 0.28, a: 0.03, g: 0.3 });
      },
    }),
    sound('acid-land', 'Acid lands', 'It splashes onto a tile.', 'planned: an acid tile appears', 'effect', {
      'Thick splat': (s) => {
        s.tone({ f: [330, 90], bend: 0.05, d: 0.13, g: 0.8 });
        s.noise({ kind: 'pink', bp: [1600, 380], q: 3, d: 0.3, trem: [29, 0.7], g: 1.4 });
        s.noise({ t: 0.1, hp: 4200, d: 0.9, a: 0.06, h: 0.15, g: 0.6, trem: [37, 0.6] });
      },
      'Bubbling spill': (s) => {
        s.noise({ bp: [2600, 900], q: 0.9, d: 0.22, g: 0.8 });
        s.bubbles({ t: 0.08, d: 0.6, n: 12, f: [260, 760], g: 0.5 });
      },
    }),
    sound('acid', 'Acid sizzling', 'While acid lies on a tile. Repeats.', "planned: loop while state.floor holds 'acid'", 'bed', {
      'Fizzing hiss': (s) => {
        for (let i = 0; i < 6; i++) s.noise({ t: i * 0.8, hp: s.between(3500, 5500), d: 2, a: 0.7, h: 0.3, g: 0.4, trem: [s.between(23, 41), 0.6] });
        for (let i = 0; i < 4; i++) s.noise({ t: i * 1.2, kind: 'crackle', bp: 3200, d: 2.2, a: 0.5, h: 0.6, g: 1, rate: 1.7 });
      },
      'Slow bubbling': (s) => {
        s.bubbles({ d: 4.8, n: 34, f: [170, 620], g: 0.6 });
        for (let i = 0; i < 5; i++) s.noise({ t: i * 0.96, kind: 'pink', bp: s.between(900, 1500), q: 1.5, d: 1.9, a: 0.7, g: 0.2 });
      },
    }, { loop: 4.8 }),
    sound('parry', 'Parry', 'You turn a hit back on its owner.', 'planned: parry', 'effect', {
      'Blade deflect': (s) => {
        s.noise({ hp: 4000, d: 0.03, g: 0.8 });
        s.ring({ f: 1560, ratios: [1, 1.34, 2.17, 2.9], d: 0.8, g: 0.26, wet: 0.4 });
        s.noise({ t: 0.02, bp: [3000, 7500], q: 3, d: 0.2, a: 0.05, g: 0.4 });
      },
      'Shield snap-back': (s) => {
        s.tone({ f: [420, 1680], bend: 0.09, d: 0.4, fm: [1.5, 2, 0.15], g: 0.5, wet: 0.3 });
        s.tone({ type: 'triangle', f: [190, 65], bend: 0.06, d: 0.2, g: 0.9 });
      },
    }, { fixed: true }),
    sound('puzzle-solved', 'Puzzle solved', 'A puzzle room gives way.', 'planned: puzzle solved', 'sting', {
      'Locks releasing': (s) => {
        for (const [i, t] of [0, 0.15, 0.3].entries()) {
          s.noise({ t, bp: 1300 + i * 400, q: 3, d: 0.05, g: 0.8 });
          s.ring({ t, f: 294 * [1, 1.26, 1.5][i]!, ratios: [1, 2.01], d: 0.5, g: 0.3 });
        }
        for (const f of [294, 440, 587]) s.tone({ t: 0.5, type: 'triangle', f, d: 1.6, a: 0.05, g: 0.3, hall: 0.35 });
      },
      'Power flows': (s) => {
        s.tone({ type: 'sawtooth', f: [73, 294], bend: 0.7, lp: [300, 3000], d: 1, a: 0.6, h: 0.1, g: 0.35 });
        [587, 880, 1175].forEach((f, i) => s.tone({ t: 0.7 + i * 0.07, f, d: 1.1, fm: [2, 0.5, 0.2], g: 0.3, hall: 0.3 }));
      },
    }, { fixed: true }),
    sound('puzzle-failed', 'Puzzle failed', 'Out of tries.', 'planned: puzzle failed', 'sting', {
      'Bolts slam shut': (s) => {
        for (const t of [0, 0.13]) s.strike(s.world.wall, { t, size: 0.8, g: 0.8, wet: 0.3 });
        s.tone({ t: 0.2, type: 'sawtooth', f: [116, 104], lp: 700, d: 0.9, a: 0.03, h: 0.2, g: 0.4 });
      },
      Refused: (s) => {
        for (const [t, f] of [[0, 233], [0.2, 220], [0.4, 156]] as const) s.tone({ t, type: 'square', f, lp: 1500, d: t > 0.3 ? 0.55 : 0.18, h: 0.1, g: 0.3, wet: 0.2 });
      },
    }, { fixed: true }),
    sound('secret', 'Secret found', 'You uncover something hidden.', 'planned: secret found', 'sting', {
      'Something shifts': (s) => {
        s.noise({ kind: 'pink', bp: [160, 420], q: 2, d: 0.9, a: 0.5, g: 1.2 });
        [440, 466, 659, 988].forEach((f, i) => s.tone({ t: 0.65 + i * 0.12, f, d: 1.4, a: 0.02, g: 0.25, vib: [5, 14], hall: 0.4 }));
      },
      'Curious sparkle': (s) => {
        [740, 831, 1109, 1245, 1661].forEach((f, i) => s.tone({ t: i * 0.09, f, d: 0.8, fm: [3, 0.6, 0.1], g: 0.28, hall: 0.35 }));
      },
    }, { fixed: true }),
    sound('xp', 'XP gained', 'You earn XP.', 'planned: XP gained', 'effect', {
      'Counting up': (s) => {
        for (let i = 0; i < 6; i++) s.tone({ t: i * 0.055, type: 'triangle', f: 587 * 2 ** (i / 12), d: 0.06, g: 0.45 });
        s.tone({ t: 0.36, type: 'triangle', f: 1175, d: 0.35, g: 0.5, wet: 0.2 });
      },
      'Warm absorb': (s) => {
        s.noise({ kind: 'pink', bp: [2600, 600], q: 2, d: 0.35, a: 0.2, g: 0.6 });
        s.tone({ t: 0.22, f: [294, 440], bend: 0.1, d: 0.5, a: 0.04, fm: [1, 1, 0.3], g: 0.5 });
      },
    }, { fixed: true }),
    sound('upgrade', 'Upgrade bought', 'You buy an upgrade.', 'planned: shop', 'sting', {
      'Bolted on': (s) => {
        for (const t of [0, 0.09, 0.18]) s.noise({ t, bp: 2100, q: 4, d: 0.05, g: 0.9 });
        s.thud({ t: 0.3, f: 70, d: 0.25, g: 0.8, slap: 900 });
        for (const f of [220, 330, 440]) s.tone({ t: 0.32, type: 'sawtooth', f, lp: [2600, 500], d: 1.1, a: 0.01, g: 0.2, wet: 0.3 });
      },
      'Power up': (s) => {
        [294, 370, 440, 587, 740].forEach((f, i) => s.tone({ t: i * 0.07, type: 'square', f, lp: [3500, 1200], d: i === 4 ? 0.9 : 0.13, h: 0.05, g: 0.25, wet: 0.3 }));
      },
    }, { fixed: true }),
    sound('queen-roar', 'Hive Queen roars', 'The boss appears.', 'planned: boss entrance', 'big', {
      'Thousand throats': (s) => {
        for (const [f, pan] of [[62, 0], [93, -0.5], [131, 0.5]] as const) s.growl({ f: [f, f * 1.6, f * 0.8], throat: [[[500, 1100, 420], 1, 3], [[1500, 2600, 1200], 0.7, 4], [3600, 0.25, 5]], rough: [f / 3, 0.7], breath: 0.5, d: 1.6, a: 0.25, h: 0.45, g: 0.8, pan, hall: 0.2 });
      },
      'Shrieking bellow': (s) => {
        s.tone({ type: 'sawtooth', f: [300, 1250, 420], bp: [700, 2400, 800], q: 1.2, d: 1.5, a: 0.2, h: 0.4, fm: [0.27, 1.2], trem: [44, 0.6], g: 0.8, hall: 0.2 });
        s.growl({ f: [52, 70, 45], throat: [[380, 1, 2], [900, 0.6, 3]], rough: [18, 0.7], breath: 0.6, d: 1.6, a: 0.2, h: 0.4, g: 0.9 });
      },
    }),
    sound('queen-call', 'Hive Queen calls her brood', 'More crawlers are coming.', 'planned: boss calls', 'sting', {
      'Clicking summons': (s) => {
        for (let i = 0; i < 14; i++) s.tone({ t: 0.9 * (i / 14) ** 0.65, f: [1500, 600], bend: 0.018, d: 0.04, g: 0.3 + i * 0.025, wet: 0.3 });
        s.growl({ t: 0.85, f: [140, 260, 200], throat: [[900, 1, 4], [2200, 0.7, 5]], rough: [33, 0.8], d: 0.8, a: 0.1, h: 0.2, g: 0.9, hall: 0.25 });
      },
      'Eerie song': (s) => {
        s.tone({ f: [440, 622, 587], d: 1.6, a: 0.25, h: 0.5, vib: [6, 45], g: 0.4, hall: 0.4 });
        s.tone({ f: [466, 659, 554], d: 1.6, a: 0.3, h: 0.5, vib: [7, 45], g: 0.3, hall: 0.4 });
      },
    }),
    sound('queen-death', 'Hive Queen dies', 'The boss falls.', 'planned: boss death', 'sting', {
      'Long collapse': (s) => {
        s.growl({ f: [180, 220, 38], throat: [[[1100, 300], 1, 3], [[2600, 700], 0.6, 4]], rough: [23, 0.8], breath: 0.5, d: 1.9, a: 0.03, h: 0.5, g: 1, hall: 0.2 });
        for (const [t, g] of [[1.15, 0.7], [1.5, 1.1]] as const) s.thud({ t, f: 42, d: 0.5, g, slap: 1000, wet: 0.4 });
        s.noise({ t: 1.5, kind: 'crackle', bp: 1000, d: 0.9, g: 1.6, rate: 0.8 });
      },
      'Bursting hive': (s) => {
        s.tone({ type: 'sawtooth', f: [500, 1600], bp: [900, 3000], q: 2, d: 0.75, a: 0.55, trem: [38, 0.7], g: 0.7 });
        s.noise({ t: 0.72, kind: 'pink', bp: [2200, 220], q: 0.8, d: 1.2, g: 1.4, hall: 0.3 });
        s.tone({ t: 0.72, f: [170, 38], bend: 0.25, d: 0.8, g: 1.1 });
        s.bubbles({ t: 0.95, d: 1, n: 12, f: [180, 600], g: 0.4 });
      },
    }),
  ],
};
