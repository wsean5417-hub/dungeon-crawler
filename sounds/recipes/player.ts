import { sound, type Group } from '../types';
import { pistol, plasma, rail } from './weapons';

export const player: Group = {
  id: 'player',
  name: 'You',
  sounds: [
    sound('step', 'Footsteps', 'Each tile you walk.', 'move, exit, left (player), once per tile', 'step', {
      'Boot on metal': (s) => s.strike(s.world.floor),
      'Soft suit step': (s) => {
        s.noise({ kind: 'pink', bp: [520, 240], d: 0.13, a: 0.014, g: 0.9 });
        s.noise({ t: 0.03, hp: 3800, d: 0.07, a: 0.02, g: 0.07 });
      },
      'Light tap': (s) => {
        s.tone({ type: 'triangle', f: [760, 380], bend: 0.03, d: 0.06, g: 0.4 });
        s.noise({ bp: 2600, q: 1.5, d: 0.03, g: 0.3 });
      },
    }),
    sound('sword-swing', 'Sword swing', 'You swing, just before it lands.', "attack (style 'sword'), at the lunge", 'effect', {
      'Heavy whoosh': (s) => {
        s.noise({ kind: 'pink', bp: [260, 1200, 340], q: 1.3, d: 0.34, a: 0.13, g: 1 });
        s.noise({ t: 0.05, hp: 3000, d: 0.2, a: 0.09, g: 0.09 });
      },
      'Shimmering edge': (s) => {
        s.tone({ f: [1450, 1900, 1650], d: 0.4, a: 0.1, fm: [1.41, 1.3], vib: [19, 25], g: 0.35, wet: 0.2 });
        s.noise({ bp: [900, 3400, 1200], q: 1.5, d: 0.3, a: 0.11, g: 0.45 });
      },
      'Quick slice': (s) => {
        s.noise({ bp: [2200, 7000], q: 2.5, d: 0.17, a: 0.06, g: 0.8 });
        s.tone({ t: 0.05, f: [3100, 3300], d: 0.22, a: 0.02, g: 0.05 });
      },
    }),
    sound('sword-hit', 'Sword hit', 'Your sword lands on an enemy.', "attack (style 'sword'), at the hit", 'effect', {
      'Meaty chop': (s) => {
        s.thud({ f: 66, d: 0.24, g: 0.9, slap: 1500 });
        s.noise({ t: 0.012, kind: 'crackle', bp: 1700, q: 0.6, d: 0.13, g: 1.8 });
        s.noise({ t: 0.03, kind: 'pink', bp: [900, 300], q: 2, d: 0.2, g: 0.6 });
      },
      'Tearing slice': (s) => {
        s.noise({ bp: [5500, 1100], q: 1.6, d: 0.3, a: 0.01, trem: [58, 0.8], g: 0.9 });
        s.tone({ f: [240, 58], bend: 0.08, d: 0.2, g: 0.8 });
        s.tone({ t: 0.02, f: [1900, 1650], d: 0.35, fm: [1.41, 1.3, 0.2], g: 0.13 });
      },
      'Ringing steel': (s) => {
        s.ring({ f: 1180, ratios: [1, 1.47, 2.09, 2.56, 3.41], d: 0.75, g: 0.24, wet: 0.2 });
        s.noise({ hp: 3500, d: 0.04, g: 0.6 });
        s.tone({ f: [260, 90], bend: 0.05, d: 0.12, g: 0.7 });
      },
    }),
    sound('gun-shot', 'Handgun shot', 'You fire.', "attack or burst (style 'gun')", 'effect', {
      'Cracking pistol': (s) => pistol(s),
      'Plasma bolt': (s) => plasma(s),
      'Rail snap': (s) => rail(s),
    }),
    sound('gun-cover', 'Shot hitting cover', 'A crate takes part of the shot.', 'attack (hit.cover is true)', 'effect', {
      'Dull crate thud': (s) => s.strike(s.world.crate),
      Ricochet: (s) => {
        s.noise({ hp: 2500, d: 0.03, g: 0.6 });
        s.tone({ t: 0.01, f: [3400, 2300, 1300], d: 0.42, vib: [28, 60], g: 0.22, wet: 0.5 });
        s.tone({ t: 0.01, f: [5100, 3300, 2000], d: 0.25, g: 0.08 });
        s.tone({ f: [420, 160], bend: 0.04, d: 0.08, g: 0.5 });
      },
      Splinters: (s) => {
        s.tone({ type: 'triangle', f: [620, 230], bend: 0.03, d: 0.07, g: 0.6 });
        s.noise({ kind: 'crackle', bp: [3200, 1400], q: 0.6, d: 0.45, g: 2.2, rate: 1.4 });
        s.noise({ kind: 'crackle', bp: 700, q: 1.5, t: 0.07, d: 0.3, g: 1.4, rate: 0.6 });
      },
    }),
    sound('reload', 'Reload', 'You reload the handgun.', 'reload', 'effect', {
      'Magazine click-clack': (s) => {
        for (const [t, f, g] of [[0, 1900, 0.5], [0.17, 1300, 0.7], [0.36, 2300, 0.8]] as const) {
          s.noise({ t, bp: f, q: 2, d: 0.045, g });
          s.ring({ t, f: f * 0.9, ratios: [1, 1.71], d: 0.07, g: g * 0.2 });
        }
        s.tone({ t: 0.36, f: [280, 120], d: 0.06, g: 0.5 });
      },
      'Power cell charging': (s) => {
        s.tone({ f: [210, 90], bend: 0.05, d: 0.09, g: 0.6 });
        s.noise({ bp: 1500, d: 0.05, g: 0.4 });
        s.tone({ t: 0.1, type: 'sawtooth', f: [160, 720], lp: [600, 3500], d: 0.5, a: 0.3, h: 0.08, g: 0.3 });
        s.tone({ t: 0.6, f: 1318, d: 0.16, g: 0.35 });
      },
      'Quick slide': (s) => {
        s.noise({ bp: [1200, 4200], q: 2, d: 0.1, a: 0.05, g: 0.6 });
        s.noise({ t: 0.12, bp: [4000, 1400], q: 2, d: 0.08, a: 0.03, g: 0.6 });
        s.tone({ t: 0.2, type: 'triangle', f: [900, 320], bend: 0.03, d: 0.08, g: 0.7 });
      },
    }),
    sound('defend', 'Defend', 'You brace for the next hit.', 'defend', 'effect', {
      'Bracing armour': (s) => {
        s.noise({ kind: 'pink', bp: [500, 900], d: 0.2, a: 0.08, g: 0.6 });
        s.thud({ t: 0.15, f: 95, d: 0.16, g: 0.7, slap: 700 });
        s.ring({ t: 0.15, f: 330, ratios: [1, 2.4, 3.9], d: 0.25, g: 0.12 });
      },
      'Shield hum': (s) => {
        s.tone({ type: 'sawtooth', f: [110, 165], bend: 0.2, lp: [300, 1800, 500], d: 0.75, a: 0.12, h: 0.1, g: 0.35 });
        s.tone({ f: [330, 495], bend: 0.2, d: 0.75, a: 0.12, h: 0.1, vib: [6, 12], g: 0.35, wet: 0.3 });
        s.tone({ f: [660, 990], bend: 0.2, d: 0.6, a: 0.12, g: 0.1 });
      },
      'Locking plates': (s) => {
        for (const [i, t] of [0, 0.07, 0.14].entries()) {
          s.noise({ t, bp: 1100 + i * 500, q: 3, d: 0.05, g: 0.8 });
          s.tone({ t, type: 'triangle', f: 230 + i * 80, d: 0.08, g: 0.5 });
        }
      },
    }),
    sound('block', 'Hit blocked', 'Defending takes the sting out of a hit.', 'attack, smash or charge (hit.defended is true)', 'effect', {
      'Deep clang': (s) => {
        s.strike(s.world.wall, { g: 0.9, wet: 0.15 });
        s.ring({ f: 520, ratios: [1, 1.61, 2.74], d: 0.5, g: 0.2 });
      },
      'Shield flare': (s) => {
        s.tone({ f: [880, 420], d: 0.45, fm: [2.01, 4, 0.2], g: 0.4, wet: 0.4 });
        s.noise({ bp: [5000, 1200], q: 0.8, d: 0.3, g: 0.35 });
        s.tone({ f: [170, 70], bend: 0.05, d: 0.14, g: 0.7 });
      },
      'Solid knock': (s) => {
        s.tone({ type: 'triangle', f: [540, 190], bend: 0.03, d: 0.13, g: 0.9 });
        s.noise({ kind: 'pink', bp: 700, d: 0.08, g: 0.7 });
        s.tone({ t: 0.05, f: 1240, d: 0.22, g: 0.3 });
      },
    }),
    sound('aim', 'Aim', 'You get ready to fire.', 'aim', 'effect', {
      'Cocking the hammer': (s) => {
        s.noise({ bp: 1500, q: 2, d: 0.035, g: 0.6 });
        s.noise({ t: 0.11, bp: 2600, q: 2, d: 0.045, g: 0.9 });
        s.tone({ t: 0.11, type: 'triangle', f: [520, 240], bend: 0.02, d: 0.06, g: 0.5 });
      },
      'Lock-on': (s) => {
        s.tone({ f: 740, d: 0.09, h: 0.04, g: 0.35 });
        s.tone({ t: 0.12, f: 740, d: 0.09, h: 0.04, g: 0.35 });
        s.tone({ t: 0.24, f: 1108, d: 0.26, h: 0.08, g: 0.45, wet: 0.2 });
      },
      'Steady breath': (s) => {
        s.noise({ kind: 'pink', bp: [900, 1700], q: 1.5, d: 0.38, a: 0.2, g: 0.45 });
        s.noise({ t: 0.4, bp: 3100, q: 3, d: 0.04, g: 0.7 });
        s.tone({ t: 0.4, f: [330, 180], d: 0.07, g: 0.5 });
      },
    }),
    sound('ready-shot', 'Ready shot goes off', 'An enemy walks into your aim and you fire.', 'snap', 'effect', {
      'Snap shot': (s) => {
        s.noise({ bp: 2600, q: 2, d: 0.03, g: 0.6 });
        pistol(s, 0.07);
        s.noise({ t: 0.09, kind: 'pink', bp: 500, d: 0.4, g: 0.5, wet: 0.5 });
      },
      'Locked plasma': (s) => {
        s.tone({ f: 1480, d: 0.06, h: 0.03, g: 0.35 });
        plasma(s, 0.08, 1.1);
        s.tone({ t: 0.1, f: [70, 48], d: 0.35, g: 0.7 });
      },
      'Rail strike': (s) => {
        s.tone({ type: 'square', f: [700, 2600], d: 0.07, a: 0.04, lp: 4000, g: 0.2 });
        rail(s, 0.07);
        s.ring({ t: 0.09, f: 1470, ratios: [1, 1.5], d: 0.5, g: 0.12, wet: 0.5 });
      },
    }),
    sound('shove', 'Shove', 'You push an enemy back a tile.', 'shove, when it had room', 'effect', {
      'Body check': (s) => {
        s.noise({ kind: 'pink', bp: [400, 800], d: 0.12, a: 0.06, g: 0.6 });
        s.thud({ t: 0.08, f: 72, d: 0.2, g: 0.9, slap: 600 });
        s.noise({ t: 0.15, kind: 'pink', bp: [1100, 500], q: 1.4, d: 0.28, a: 0.04, g: 0.35 });
      },
      'Pulse push': (s) => {
        s.tone({ f: [70, 260, 60], d: 0.38, a: 0.05, g: 0.45 });
        s.tone({ type: 'sawtooth', f: [140, 520, 110], lp: [800, 4000, 600], q: 4, d: 0.38, a: 0.05, g: 0.7, wet: 0.2 });
      },
      'Quick shove': (s) => {
        s.noise({ bp: [900, 2400, 800], q: 1.2, d: 0.18, a: 0.07, g: 0.6 });
        s.tone({ t: 0.09, type: 'triangle', f: [360, 140], bend: 0.04, d: 0.1, g: 0.8 });
      },
    }),
    sound('shove-wall', 'Shove into something solid', 'The enemy hits a crate or wall and is stunned.', 'shove (hits is not empty)', 'effect', {
      'Crunch into the crate': (s) => {
        s.strike(s.world.crate, { t: 0.05, size: 1.3 });
        for (const [t, f] of [[0.05, 340], [0.09, 505], [0.16, 265]] as const) s.tone({ t, type: 'triangle', f: [f, f * 0.8], d: 0.09, g: 0.5 });
        s.noise({ t: 0.1, kind: 'crackle', bp: [1800, 500], q: 0.7, d: 0.4, g: 3.5, rate: 0.7 });
      },
      'Metal wall slam': (s) => {
        s.strike(s.world.wall, { t: 0.04, wet: 0.3 });
        s.noise({ t: 0.16, kind: 'crackle', bp: 2600, q: 3, d: 0.35, g: 1.3 });
        s.ring({ t: 0.04, f: 350, ratios: [1, 1.61, 2.74, 4.2], d: 0.7, g: 0.35 });
      },
      'Thud and dazed ringing': (s) => {
        s.thud({ t: 0.03, f: 95, d: 0.12, g: 0.55 });
        s.tone({ t: 0.1, f: [1500, 1350], d: 0.85, a: 0.05, vib: [7, 90], g: 0.34, wet: 0.3 });
        s.tone({ t: 0.1, f: [1890, 1720], d: 0.6, a: 0.05, vib: [6, 90], g: 0.2 });
      },
    }),
    sound('hurt', 'You are hit', 'Anything that costs you health.', 'any Hit on the player', 'effect', {
      Grunt: (s) => {
        s.thud({ f: 80, d: 0.12, g: 0.5 });
        s.growl({ t: 0.02, f: [175, 150, 98], throat: [[[720, 560], 1, 5], [1150, 0.7, 7], [2500, 0.25, 8]], rough: [38, 0.3], breath: 0.25, d: 0.28, a: 0.015, h: 0.05, g: 1 });
      },
      'Suit alarm': (s) => {
        s.thud({ f: 85, d: 0.1, g: 0.6, slap: 1200 });
        s.tone({ t: 0.08, type: 'square', f: 920, lp: 3200, d: 0.11, h: 0.06, g: 0.4 });
        s.tone({ t: 0.21, type: 'square', f: 690, lp: 3200, d: 0.2, h: 0.09, g: 0.4 });
      },
      'Sharp sting': (s) => {
        s.noise({ hp: 1800, d: 0.09, g: 0.7, drive: 2 });
        s.tone({ type: 'triangle', f: [700, 150], d: 0.24, fm: [1.41, 1.5, 0.15], g: 0.7 });
      },
    }),
    sound('down', 'You go down', 'Your health runs out.', 'any Hit on the player with hp 0', 'sting', {
      Collapse: (s) => {
        s.growl({ f: [160, 140, 70], throat: [[[700, 420], 1, 5], [1080, 0.6, 7], [2400, 0.2, 8]], rough: [26, 0.5], breath: 0.4, d: 0.65, a: 0.03, h: 0.12, g: 1 });
        s.strike(s.world.floor, { t: 0.5, size: 2, g: 1, wet: 0.2 });
        s.strike(s.world.floor, { t: 0.74, size: 2.4, g: 1.1, wet: 0.3 });
        s.tone({ t: 0.7, f: [58, 40], d: 1.3, a: 0.1, g: 0.5 });
      },
      'Suit powering down': (s) => {
        s.tone({ type: 'sawtooth', f: [620, 300, 34], lp: [3500, 1200, 150], d: 1.5, h: 0.5, g: 0.45, trem: [9, 0.4], wet: 0.3 });
        s.tone({ t: 0.1, type: 'square', f: [310, 150, 30], lp: 900, d: 1.4, h: 0.4, g: 0.2 });
        s.noise({ t: 1.35, bp: 1800, q: 2, d: 0.05, g: 0.4 });
      },
      'Last heartbeats': (s) => {
        for (const [t, g] of [[0, 1], [0.24, 0.7], [0.85, 0.75], [1.12, 0.5]] as const) s.thud({ t, f: 52, d: 0.22, g, slap: 320 });
        s.tone({ t: 1.2, f: 440, d: 1.4, a: 0.2, h: 0.3, g: 0.16, hall: 0.5 });
        s.tone({ t: 1.2, f: 466, d: 1.3, a: 0.25, h: 0.2, g: 0.09, hall: 0.5 });
      },
    }),
    sound('catch-fire', 'Someone catches fire', 'You or an enemy starts burning.', 'burning (on is true)', 'effect', {
      'Whoosh of flame': (s) => {
        s.noise({ kind: 'pink', bp: [200, 1300, 500], q: 0.7, d: 0.65, a: 0.14, g: 1 });
        s.noise({ t: 0.12, kind: 'crackle', hp: 900, d: 0.6, g: 1.2 });
      },
      'Flash flare': (s) => {
        s.tone({ type: 'sawtooth', f: [120, 900, 260], lp: [500, 5000, 600], d: 0.4, a: 0.08, g: 0.3, trem: [31, 0.7] });
        s.noise({ hp: [6000, 1500], d: 0.45, a: 0.02, g: 0.35 });
      },
      'Struck match': (s) => {
        s.noise({ kind: 'crackle', bp: 4500, q: 0.8, rate: 2.2, d: 0.18, a: 0.04, g: 2 });
        s.noise({ t: 0.13, bp: [1500, 700], q: 0.8, d: 0.42, a: 0.05, g: 0.55 });
      },
    }),
    sound('burn', 'Burning hurts', 'You lose health while on fire.', 'burn', 'effect', {
      Sizzle: (s) => {
        s.noise({ hp: 3200, d: 0.55, a: 0.02, g: 0.4, trem: [43, 0.6] });
        s.noise({ kind: 'crackle', bp: 2400, d: 0.5, g: 1.4 });
        s.tone({ f: [190, 90], d: 0.12, g: 0.5 });
      },
      'Lick of flame': (s) => {
        s.noise({ kind: 'pink', bp: [350, 900, 280], q: 1, d: 0.36, a: 0.1, g: 1, trem: [17, 0.6] });
        s.tone({ f: [95, 140, 70], d: 0.3, a: 0.07, g: 0.5 });
      },
      Scorch: (s) => {
        s.tone({ type: 'sawtooth', f: [1300, 380], d: 0.26, lp: [4000, 800], trem: [55, 0.9], g: 0.4 });
        s.noise({ kind: 'crackle', hp: 4000, d: 0.3, g: 1.4, rate: 1.6 });
      },
    }),
    sound('heal', 'Healing', 'You pick up a med cell.', 'heal', 'effect', {
      'Med spray': (s) => {
        s.noise({ bp: [5200, 3600], q: 0.8, d: 0.42, a: 0.05, h: 0.12, g: 0.4 });
        s.noise({ kind: 'pink', bp: 700, d: 0.08, g: 0.6 });
        s.tone({ t: 0.36, f: [392, 523], bend: 0.12, d: 0.45, a: 0.06, g: 0.4, wet: 0.3 });
      },
      'Warm rise': (s) => {
        [392, 494, 587, 784].forEach((f, i) => s.tone({ t: i * 0.08, type: 'triangle', f, d: 0.5, a: 0.03, g: 0.28, hall: 0.15 }));
      },
      'Bubbling cell': (s) => {
        s.bubbles({ d: 0.42, n: 9, f: [420, 900], g: 0.45 });
        s.tone({ t: 0.42, f: 1175, d: 0.35, fm: [2, 0.6, 0.1], g: 0.3, wet: 0.3 });
      },
    }),
    sound('bonus', 'Bonus action', 'Finishing an enemy gives your action back.', 'momentum', 'effect', {
      Adrenaline: (s) => {
        s.thud({ f: 58, d: 0.18, g: 0.9, slap: 400 });
        s.thud({ t: 0.16, f: 64, d: 0.18, g: 0.8, slap: 500 });
        s.noise({ t: 0.1, kind: 'pink', bp: [500, 2600], q: 1.4, d: 0.42, a: 0.3, g: 0.6 });
        s.tone({ t: 0.48, type: 'triangle', f: 587, d: 0.28, g: 0.5, wet: 0.2 });
      },
      'Charged up': (s) => {
        s.tone({ type: 'sawtooth', f: [147, 587], bend: 0.22, lp: [500, 4200], d: 0.5, a: 0.18, h: 0.06, g: 0.35 });
        s.tone({ t: 0.22, type: 'square', f: 880, lp: 3500, d: 0.3, g: 0.18, wet: 0.3 });
      },
      'Bright double chime': (s) => {
        s.tone({ f: 880, d: 0.3, fm: [3, 0.8, 0.08], g: 0.4 });
        s.tone({ t: 0.09, f: 1319, d: 0.5, fm: [3, 0.8, 0.1], g: 0.45, wet: 0.3 });
      },
    }, { fixed: true }),
  ],
};
