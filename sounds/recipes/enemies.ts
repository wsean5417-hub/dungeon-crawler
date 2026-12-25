import type { Sketch } from '../kit';
import { sound, type Group } from '../types';

/** Claws on a hard floor: several quick clicks, since a crawler has six legs. */
function skitter(s: Sketch, clicks: number, d: number, f: number, g: number): void {
  for (let i = 0; i < clicks; i++) s.noise({ t: (i / clicks) * d * s.between(0.85, 1.15), bp: f * s.between(0.8, 1.25), q: 3, d: 0.022, g });
}

/** A trooper's voice over a helmet radio. */
function radio(s: Sketch, t: number, f: number[], d: number, g = 1): void {
  s.noise({ t, bp: 2400, q: 1.5, d: d + 0.04, a: 0.004, h: d * 0.8, g: 0.1 * g });
  s.growl({ t: t + 0.01, type: 'square', f, throat: [[[760, 560], 1, 6], [1500, 0.8, 7], [2300, 0.4, 7]], rough: [47, 0.35], breath: 0.2, d, a: 0.01, h: d * 0.45, g: 0.9 * g, drive: 3 });
}

export const enemies: Group = {
  id: 'enemies',
  name: 'Enemies',
  sounds: [
    sound('notice', 'They notice you', 'Every enemy in the room turns on you.', 'alert', 'sting', {
      'Low brass and drum': (s) => {
        for (const f of [73.4, 110, 155.6]) s.tone({ type: 'sawtooth', f, lp: [300, 2600, 500], d: 1.1, a: 0.03, h: 0.25, g: 0.3, hall: 0.25 });
        s.thud({ f: 55, d: 0.4, g: 1, slap: 1400 });
      },
      'Alarm jolt': (s) => {
        s.tone({ type: 'square', f: [622, 880], bend: 0.05, lp: 3200, d: 0.24, h: 0.12, g: 0.3, wet: 0.3 });
        s.tone({ t: 0.22, type: 'square', f: [622, 880], bend: 0.05, lp: 3200, d: 0.4, h: 0.14, g: 0.3, wet: 0.4 });
        s.tone({ f: [160, 46], bend: 0.2, d: 0.6, g: 0.8 });
      },
      'String stab': (s) => {
        for (const f of [587, 622, 880, 932]) s.tone({ type: 'sawtooth', f, detune: s.between(-8, 8), lp: 4200, d: 0.75, a: 0.012, h: 0.1, vib: [7, 14], g: 0.16, hall: 0.35 });
        s.tone({ f: 73.4, type: 'triangle', d: 0.6, g: 0.5 });
      },
    }, { fixed: true }),
    sound('idle-crawler', 'Crawler, unaware', 'It has not noticed you.', 'patrol (crawler)', 'quiet', {
      'Clicking to itself': (s) => {
        for (let i = 0; i < 6; i++) s.tone({ t: i * s.between(0.06, 0.085), f: [1300, 700], bend: 0.015, d: 0.03, g: 0.4 });
        s.growl({ t: 0.5, f: [85, 70], throat: [[600, 1, 4], [1400, 0.4, 6]], rough: [24, 0.9], d: 0.4, a: 0.1, g: 0.5 });
      },
      'Wet snuffling': (s) => {
        s.noise({ kind: 'pink', bp: [600, 1300], q: 3, d: 0.16, a: 0.07, g: 0.8 });
        s.noise({ t: 0.22, kind: 'pink', bp: [650, 1500], q: 3, d: 0.16, a: 0.07, g: 0.8 });
        s.noise({ t: 0.5, kind: 'pink', bp: [1100, 420], q: 3, d: 0.35, a: 0.05, g: 0.8, trem: [28, 0.7] });
      },
      'Curious chirp': (s) => {
        s.tone({ f: [620, 980, 760], d: 0.16, a: 0.02, vib: [40, 80], g: 0.4 });
        s.tone({ t: 0.26, f: [700, 1250], d: 0.18, a: 0.02, vib: [40, 80], g: 0.4 });
      },
    }),
    sound('idle-trooper', 'Trooper, unaware', 'It has not noticed you.', 'patrol (trooper)', 'quiet', {
      'Radio chatter': (s) => {
        radio(s, 0, [118, 130, 112], 0.2, 0.8);
        radio(s, 0.24, [125, 105], 0.14, 0.8);
        radio(s, 0.46, [132, 118, 96], 0.3, 0.8);
      },
      'Suit breathing': (s) => {
        s.noise({ bp: [1000, 1700], q: 2.5, d: 0.42, a: 0.25, g: 0.6 });
        s.noise({ t: 0.5, bp: [800, 480], q: 2.5, d: 0.6, a: 0.12, g: 0.8 });
      },
      'Bored whistle': (s) => {
        s.tone({ f: [880, 988], bend: 0.05, d: 0.24, a: 0.03, h: 0.1, vib: [6, 20], g: 0.35, wet: 0.3 });
        s.tone({ t: 0.26, f: [784, 740], d: 0.2, a: 0.03, h: 0.08, g: 0.35, wet: 0.3 });
        s.tone({ t: 0.5, f: [660, 587], bend: 0.1, d: 0.5, a: 0.03, h: 0.12, vib: [5, 25], g: 0.35, wet: 0.3 });
      },
    }),
    sound('idle-brute', 'Brute, unaware', 'It has not noticed you.', 'patrol (brute)', 'quiet', {
      'Slow heavy breath': (s) => {
        s.growl({ f: [48, 55, 42], throat: [[[260, 420], 1, 3], [900, 0.3, 4]], rough: [17, 0.7], breath: 0.7, d: 0.7, a: 0.3, g: 0.8 });
        s.noise({ t: 0.7, kind: 'pink', bp: [480, 230], q: 1.5, d: 0.45, a: 0.12, g: 0.8 });
      },
      'Rumbling belly': (s) => {
        s.tone({ type: 'triangle', f: [95, 150, 80, 125, 70], d: 0.9, a: 0.1, h: 0.4, trem: [13, 0.9], g: 0.4 });
        s.growl({ f: [95, 150, 80, 125, 70], throat: [[[420, 700, 380], 1, 5]], rough: [13, 0.9], d: 0.9, a: 0.1, h: 0.4, g: 0.9 });
        s.bubbles({ t: 0.2, d: 0.6, n: 6, f: [300, 560], g: 0.5 });
      },
      'Grumbling mutter': (s) => {
        for (const [t, f] of [[0, 74], [0.24, 66], [0.5, 82]] as const) {
          s.growl({ t, f: [f, f * 0.85], throat: [[[380, 620], 1, 5], [1050, 0.5, 6]], rough: [23, 0.6], d: 0.26, a: 0.04, h: 0.05, g: 0.8 });
        }
      },
    }),
    sound('crawler-step', 'Crawler steps', 'Each tile a crawler moves.', 'move or patrol (crawler), once per tile', 'step', {
      'Claw skitter': (s) => skitter(s, 5, 0.14, 3300, 0.8),
      'Chitin rattle': (s) => {
        s.noise({ kind: 'crackle', bp: 1900, q: 2, rate: 1.5, d: 0.16, a: 0.01, g: 2 });
        s.tone({ f: [210, 150], d: 0.05, g: 0.25 });
      },
      'Pattering feet': (s) => {
        for (let i = 0; i < 3; i++) s.tone({ t: i * 0.045, type: 'triangle', f: [520 + i * 60, 300], bend: 0.02, d: 0.04, g: 0.5 });
      },
    }),
    sound('bite', 'Crawler bite', 'A crawler bites.', "attack (style 'bite')", 'effect', {
      'Snap of jaws': (s) => {
        s.growl({ f: [130, 190], throat: [[900, 1, 4], [2100, 0.6, 5]], rough: [45, 0.8], d: 0.13, a: 0.05, g: 0.6 });
        s.noise({ t: 0.11, bp: 2100, q: 1.2, d: 0.04, g: 1 });
        s.tone({ t: 0.11, type: 'triangle', f: [480, 150], bend: 0.03, d: 0.09, g: 0.8 });
        s.noise({ t: 0.13, kind: 'crackle', bp: 1300, d: 0.14, g: 1.5 });
      },
      'Wet chomp': (s) => {
        for (const t of [0, 0.17]) {
          s.noise({ t, kind: 'pink', bp: [500, 1700], q: 3, d: 0.08, a: 0.05, g: 0.7 });
          s.thud({ t: t + 0.06, f: 110, d: 0.09, g: 0.5 });
          s.noise({ t: t + 0.07, kind: 'pink', bp: [1700, 480], q: 4, d: 0.13, trem: [38, 0.7], g: 1.5 });
        }
      },
      'Needle strike': (s) => {
        s.tone({ type: 'sawtooth', f: [2600, 900], d: 0.08, hp: 800, g: 0.35 });
        s.noise({ t: 0.05, hp: 4500, d: 0.05, g: 0.8 });
        s.tone({ t: 0.05, f: [1100, 420], d: 0.14, fm: [2.7, 2, 0.06], g: 0.5 });
      },
    }),
    sound('crawler-hurt', 'Crawler hurt', 'A crawler is hit and lives.', 'any Hit on a crawler', 'effect', {
      'Raspy shriek': (s) => s.growl({ f: [420, 640, 380], throat: [[1300, 1, 3], [[2600, 3200], 0.8, 4], [4200, 0.3, 5]], rough: [61, 0.8], breath: 0.4, d: 0.3, a: 0.01, h: 0.06, g: 0.9 }),
      'Gurgling squeal': (s) => {
        s.tone({ type: 'sawtooth', f: [900, 1500, 700], bp: [1500, 2600, 1100], q: 2, d: 0.3, a: 0.02, trem: [33, 0.9], g: 0.8 });
        s.bubbles({ t: 0.05, d: 0.2, n: 5, f: [500, 900], g: 0.3 });
      },
      'Sharp yelp': (s) => {
        s.tone({ type: 'triangle', f: [780, 1750, 900], d: 0.17, a: 0.01, fm: [1.5, 0.6], g: 0.6 });
        s.noise({ bp: 3000, d: 0.07, g: 0.25 });
      },
    }),
    sound('crawler-death', 'Crawler dies', 'A crawler falls.', 'any Hit on a crawler with hp 0', 'effect', {
      'Screech and crack': (s) => {
        s.growl({ f: [560, 720, 160], throat: [[1400, 1, 3], [[3000, 1700], 0.8, 4]], rough: [52, 0.9], breath: 0.5, d: 0.6, a: 0.01, h: 0.12, g: 0.9 });
        s.noise({ t: 0.36, kind: 'crackle', bp: 1500, q: 0.8, d: 0.34, g: 2.2 });
        s.thud({ t: 0.42, f: 80, d: 0.18, g: 0.6 });
      },
      'Splat and hiss': (s) => {
        s.thud({ f: 78, d: 0.16, g: 0.8 });
        s.noise({ kind: 'pink', bp: [1800, 260], q: 2.5, d: 0.35, g: 1.3, trem: [26, 0.5] });
        s.noise({ t: 0.15, hp: [5000, 2200], d: 0.7, a: 0.08, g: 0.2 });
      },
      'Winding-down chitter': (s) => {
        for (let i = 0; i < 8; i++) s.tone({ t: 0.65 * (i / 8) ** 0.7, f: [1900 - i * 170, 900 - i * 80], bend: 0.03, d: 0.05, g: 0.5 });
        s.tone({ t: 0.62, f: [240, 90], d: 0.2, g: 0.6 });
      },
    }),
    sound('trooper-step', 'Trooper steps', 'Each tile a trooper moves.', 'move or patrol (trooper), once per tile', 'step', {
      'Armoured boot': (s) => {
        s.strike(s.world.floor, { size: 1.3, g: 0.6 });
        for (const t of [0.05, 0.085]) s.noise({ t, bp: 3100, q: 5, d: 0.045, g: 2 });
      },
      'Servo step': (s) => {
        s.tone({ type: 'sawtooth', f: [310, 460], lp: 1600, d: 0.09, a: 0.03, g: 0.2 });
        s.tone({ t: 0.08, f: [190, 80], d: 0.1, g: 0.7 });
        s.noise({ t: 0.08, bp: 1100, d: 0.04, g: 0.4 });
      },
      'Marching tick': (s) => {
        s.noise({ bp: 1500, q: 2.5, d: 0.04, g: 0.8 });
        s.noise({ t: 0.075, bp: 1000, q: 2.5, d: 0.04, g: 0.6 });
      },
    }),
    sound('trooper-shot', 'Trooper shot', 'A trooper fires.', "attack or burst (style 'gun', enemy)", 'effect', {
      'Rough rifle': (s) => {
        s.noise({ lp: [5000, 350], d: 0.28, g: 1, drive: 3, wet: 0.4 });
        s.tone({ type: 'triangle', f: [230, 44], bend: 0.09, d: 0.22, g: 0.9 });
        s.noise({ t: 0.09, bp: 1700, q: 3, d: 0.05, g: 0.35 });
      },
      'Buzzing bolt': (s) => {
        s.tone({ type: 'square', f: [1100, 260], lp: [6000, 2500], d: 0.26, a: 0.004, vib: [50, 250], g: 0.5, wet: 0.35 });
        s.tone({ f: [300, 80], d: 0.1, g: 0.4 });
      },
      'Hollow bark': (s) => {
        s.noise({ bp: 620, q: 5, d: 0.2, g: 2.4, drive: 2, wet: 0.3 });
        s.noise({ bp: 1650, q: 6, d: 0.1, g: 1.2 });
        s.tone({ f: [410, 120], bend: 0.04, d: 0.12, g: 0.7 });
      },
    }),
    sound('trooper-hurt', 'Trooper hurt', 'A trooper is hit and lives.', 'any Hit on a trooper', 'effect', {
      'Radio grunt': (s) => radio(s, 0, [190, 150, 105], 0.24),
      'Armour crack': (s) => {
        s.strike(s.world.wall, { size: 0.35, g: 0.8 });
        s.noise({ t: 0.03, kind: 'crackle', bp: 2200, d: 0.22, g: 1.7 });
      },
      'Static burst': (s) => {
        s.noise({ bp: [1500, 3200, 1100], q: 2, d: 0.24, trem: [71, 1], g: 0.9, drive: 2 });
        s.tone({ type: 'square', f: [440, 210], lp: 2200, d: 0.2, g: 0.25 });
      },
    }),
    sound('trooper-death', 'Trooper dies', 'A trooper falls.', 'any Hit on a trooper with hp 0', 'effect', {
      'Cut-off cry': (s) => {
        radio(s, 0, [210, 230, 120], 0.36);
        s.noise({ t: 0.4, hp: 2500, d: 0.08, h: 0.03, g: 0.35 });
        s.strike(s.world.floor, { t: 0.5, size: 2.2, g: 1.1 });
      },
      'Suit failing': (s) => {
        s.tone({ type: 'square', f: [720, 90], lp: [3000, 400], d: 0.6, trem: [21, 0.9], g: 0.35 });
        s.noise({ t: 0.25, bp: [4200, 1500], q: 1.2, d: 0.6, a: 0.05, g: 0.35 });
        s.thud({ t: 0.5, f: 70, d: 0.2, g: 0.7 });
      },
      'Armour clatter': (s) => {
        for (const [i, t] of [0.02, 0.16, 0.27, 0.35, 0.41].entries()) {
          s.ring({ t, f: 380 + s.between(0, 300), ratios: [1, 2.31], d: 0.16, g: 0.32 - i * 0.045 });
          s.noise({ t, bp: 1400, d: 0.04, g: 0.6 - i * 0.09 });
        }
      },
    }),
    sound('brute-step', 'Brute steps', 'Each tile a brute moves.', 'move or patrol (brute), once per tile', 'step', {
      'Ground shaker': (s) => {
        s.thud({ f: 48, d: 0.23, g: 1, slap: 420 });
        s.noise({ t: 0.03, kind: 'crackle', bp: 900, d: 0.12, g: 0.7 });
      },
      'Iron stomp': (s) => {
        s.strike(s.world.floor, { size: 1.6, g: 0.5 });
        s.ring({ f: 165, ratios: [1, 1.83, 2.6, 5.3, 8.1], d: 0.26, g: 0.5 });
      },
      'Padded thump': (s) => {
        s.tone({ type: 'triangle', f: [260, 75], bend: 0.08, d: 0.18, a: 0.008, g: 0.8 });
        s.noise({ kind: 'pink', bp: 520, q: 1, d: 0.12, a: 0.01, g: 0.9 });
      },
    }),
    sound('brute-windup', 'Brute wind-up warning', 'Red tiles appear: get out of the way.', 'windup', 'sting', {
      'Rising roar': (s) => {
        s.growl({ f: [58, 74, 120], throat: [[[320, 700], 1, 3], [[900, 1500], 0.6, 4], [2400, 0.2, 5]], rough: [27, 0.7], breath: 0.5, d: 1.15, a: 0.75, h: 0.15, g: 1, wet: 0.25 });
        s.tone({ f: [44, 70], d: 1.1, a: 0.7, g: 0.5 });
      },
      'Charging siren': (s) => {
        s.tone({ type: 'sawtooth', f: [98, 392], lp: [400, 3200], q: 4, d: 1.05, a: 0.6, h: 0.25, trem: [12, 0.6], g: 0.4, wet: 0.2 });
        s.tone({ type: 'sawtooth', f: [104, 415], lp: [400, 2600], d: 1.05, a: 0.6, h: 0.25, g: 0.25 });
      },
      'Three war drums': (s) => {
        for (const [i, t] of [0, 0.27, 0.54].entries()) {
          s.thud({ t, f: 66 + i * 10, d: 0.32, g: 0.7 + i * 0.15, slap: 900, wet: 0.3 });
          s.tone({ t, type: 'sawtooth', f: 98 * 1.06 ** i, lp: 900, d: 0.24, g: 0.2 + i * 0.06 });
        }
      },
    }, { fixed: true }),
    sound('brute-smash', 'Brute smash', 'Its fists land.', 'smash', 'big', {
      'Floor breaker': (s) => {
        s.thud({ f: 44, d: 0.45, g: 0.8, slap: 1500, wet: 0.35 });
        s.strike(s.world.wall, { t: 0.01, size: 1.2, g: 0.6 });
        s.noise({ t: 0.05, kind: 'crackle', bp: [1500, 500], q: 0.5, d: 0.9, g: 5, rate: 0.7 });
      },
      Shockwave: (s) => {
        s.tone({ f: [240, 38], bend: 0.35, d: 0.75, g: 1, drive: 1.5 });
        s.noise({ kind: 'pink', bp: [1800, 150], q: 1.2, d: 0.9, a: 0.06, g: 1.6, wet: 0.5 });
      },
      'Hammer blow': (s) => {
        s.tone({ type: 'triangle', f: [420, 70], bend: 0.06, d: 0.3, g: 1, drive: 2 });
        s.noise({ lp: [4500, 300], d: 0.18, g: 0.9 });
        s.ring({ f: 260, ratios: [1, 1.61, 2.7], d: 0.7, g: 0.5, wet: 0.3 });
      },
    }),
    sound('brute-charge', 'Brute charge', 'It rushes down the red tiles.', 'charge', 'big', {
      Stampede: (s) => {
        for (let i = 0; i < 5; i++) s.thud({ t: i * 0.1, f: 52 + i * 3, d: 0.17, g: 0.6 + i * 0.1, slap: 600 });
        s.growl({ f: [70, 105], throat: [[[400, 800], 1, 3], [1600, 0.4, 4]], rough: [29, 0.7], breath: 0.4, d: 0.62, a: 0.3, h: 0.1, g: 0.7 });
      },
      'Rocket rush': (s) => {
        s.noise({ kind: 'pink', bp: [250, 1900, 500], q: 0.8, d: 0.75, a: 0.35, g: 1.1 });
        s.tone({ type: 'sawtooth', f: [55, 150, 70], lp: [300, 1500, 300], d: 0.75, a: 0.35, g: 0.5, drive: 2 });
      },
      'Bull snort and gallop': (s) => {
        s.noise({ bp: [900, 1800], q: 1.6, d: 0.17, a: 0.04, g: 0.7 });
        for (const [t, g] of [[0.2, 0.6], [0.27, 0.8], [0.4, 0.7], [0.47, 0.95]] as const) s.tone({ t, type: 'triangle', f: [260, 75], bend: 0.05, d: 0.11, g });
      },
    }),
    sound('brute-hurt', 'Brute hurt', 'A brute is hit and lives.', 'any Hit on a brute', 'effect', {
      'Deep bellow': (s) => s.growl({ f: [92, 110, 62], throat: [[[480, 340], 1, 3], [1000, 0.6, 4], [2100, 0.25, 5]], rough: [24, 0.6], breath: 0.4, d: 0.42, a: 0.02, h: 0.1, g: 1 }),
      'Thick hide slap': (s) => {
        s.noise({ kind: 'pink', bp: [2000, 700], q: 1, d: 0.13, g: 2 });
        s.tone({ f: [240, 85], bend: 0.05, d: 0.15, g: 0.6 });
        s.growl({ t: 0.1, f: [66, 54], throat: [[350, 1, 3], [800, 0.4, 4]], rough: [19, 0.7], d: 0.34, a: 0.05, g: 1.4 });
      },
      'Annoyed huff': (s) => {
        for (const [t, g] of [[0, 1.3], [0.2, 0.8]] as const) s.noise({ t, kind: 'pink', bp: [1500, 520], q: 1.8, d: 0.19, a: 0.03, g });
        s.tone({ type: 'sawtooth', f: [120, 80], lp: 700, d: 0.36, a: 0.03, trem: [31, 0.8], g: 0.4 });
      },
    }),
    sound('brute-death', 'Brute dies', 'A brute falls.', 'any Hit on a brute with hp 0', 'big', {
      'Last roar and fall': (s) => {
        s.growl({ f: [100, 125, 46], throat: [[[560, 280], 1, 3], [[1300, 800], 0.6, 4], [2300, 0.2, 5]], rough: [21, 0.7], breath: 0.5, d: 0.95, a: 0.03, h: 0.25, g: 1, wet: 0.3 });
        s.thud({ t: 0.8, f: 42, d: 0.5, g: 1.1, slap: 1000, wet: 0.4 });
        s.noise({ t: 0.86, kind: 'crackle', bp: 800, d: 0.4, g: 1.5, rate: 0.7 });
      },
      'Slow collapse': (s) => {
        s.tone({ type: 'sawtooth', f: [150, 32], lp: [1400, 200], d: 1.1, h: 0.3, trem: [15, 0.7], g: 0.6 });
        for (const [t, g] of [[0.35, 0.6], [0.62, 0.8], [0.95, 1.1]] as const) s.thud({ t, f: 50, d: 0.3, g, slap: 700 });
      },
      'Toppling tower': (s) => {
        s.noise({ kind: 'pink', bp: [900, 160], q: 1.5, d: 0.5, a: 0.35, g: 1.2 });
        s.tone({ t: 0.45, f: [130, 45], bend: 0.12, d: 0.35, g: 0.8, drive: 1.5 });
        for (const [t, size] of [[0.45, 2], [0.75, 1.2], [0.92, 0.7]] as const) s.strike(s.world.wall, { t, size, g: 0.5 * size, wet: 0.2 });
      },
    }),
    sound('stunned', 'Stunned enemy loses its turn', 'A dazed enemy can do less.', 'stunned', 'effect', {
      'Groggy groan': (s) => s.growl({ f: [120, 100, 130, 82], throat: [[[500, 700, 400], 1, 4], [1200, 0.4, 5]], rough: [14, 0.6], breath: 0.3, d: 0.6, a: 0.1, h: 0.1, g: 0.9 }),
      'Short circuit': (s) => {
        for (const t of [0, 0.09, 0.14, 0.3]) s.tone({ t, type: 'sawtooth', f: s.between(90, 130), hp: 600, d: 0.06, h: 0.03, g: 0.5, drive: 3 });
        s.noise({ kind: 'crackle', hp: 3500, d: 0.4, g: 1.8 });
      },
      'Spinning head': (s) => {
        s.tone({ f: [900, 560], d: 0.6, a: 0.05, h: 0.2, vib: [5.5, 160], g: 0.4 });
        s.tone({ f: [1350, 840], d: 0.5, a: 0.05, vib: [7.5, 160], g: 0.15 });
      },
    }, { fixed: true }),
  ],
};
