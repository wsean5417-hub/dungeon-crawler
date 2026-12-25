/**
 * The worlds that may come later. In each one the fight, calm and sneaking music share tempo, scale and length,
 * so they can change over on a beat. Steps and doors are mostly the materials in worlds.ts.
 */
import type { Band } from '../../band';
import {
  anvil, bellows, bigDrum, bowedGlass, choir, clayPot, electricPiano, fingerSnap, flute, gatedSnare, handDrum, harpsichord, lowBrass, musicBox,
  organ, rope, slapBass, woodBar,
} from '../../instruments';
import type { Sketch } from '../../kit';
import { sound, under, type Group, type Sound } from '../../types';
import { CASTLE, FORGE, JUNGLE, MINE, NEON, SHIP, type World } from '../../worlds';
import { music } from '../music';

type Versions<T> = Record<string, (x: T) => void>;

function scenery(world: World, beats: number, parts: { fight: Versions<Band>; calm: Versions<Band>; sneak: Versions<Band>; air: Versions<Sketch>; door: Versions<Sketch>; step: Versions<Sketch> }): Sound[] {
  const { id, name, bpm } = world;
  return [
    ...under('Music', [
      music(`${id}-fight`, `${name}: fight`, 'Enemies know you are there.', 'idea: fight in this world', parts.fight, bpm, beats),
      music(`${id}-calm`, `${name}: calm`, 'Between fights.', 'idea: room cleared in this world', parts.calm, bpm, beats),
      music(`${id}-sneak`, `${name}: sneaking`, 'Nobody has noticed you.', 'idea: nobody aware in this world', parts.sneak, bpm, beats),
    ]),
    ...under('Place', [
      ambience(world, parts.air),
      sound(`${id}-door`, `${name}: door`, 'The way out opens.', 'idea: cleared, in this world', 'effect', parts.door),
      sound(`step-${id}`, `${name}: footsteps`, 'Each tile you walk.', 'idea: move, in this world', 'step', parts.step),
    ]),
  ].map((s) => ({ ...s, world }));
}

const AIR = 10;
const ambience = (world: World, versions: Versions<Sketch>): Sound =>
  ({ ...sound(`${world.id}-air`, `${world.name}: background`, 'Always there, very quietly. Repeats.', 'idea: loop under everything', 'bed', versions, { loop: AIR }), world });

/** Wind or machinery that never stops: soft waves that overlap. `f` gives each wave its pitch. */
function waves(s: Sketch, f: number[], o: { q?: number; g?: number; pan?: number; kind?: 'pink' | 'white' } = {}): void {
  const each = AIR / f.length;
  f.forEach((bp, i) => s.noise({ t: i * each, kind: o.kind ?? 'pink', bp: [bp * 0.8, bp * 1.2, bp * 0.85], q: o.q ?? 1.2, d: each * 2.1, a: each, g: o.g ?? 0.5, pan: (o.pan ?? 0) * (i % 2 ? 1 : -1) }));
}
/** A steady tone made of overlapping parts, so it can repeat without a seam. */
function drone(s: Sketch, f: number, g: number, lp = 400): void {
  for (let i = 0; i < 4; i++) s.tone({ t: i * 2.5, type: 'sawtooth', f, detune: i % 2 ? 6 : -6, lp, d: 5, a: 2.4, g });
}

const creature = (world: World, part: string, sounds: Sound[]) => under(part, sounds).map((s) => ({ ...s, world }));

// Derelict ship

const ship: Sound[] = under('Place', [
  ambience(SHIP, {
    'Sleeping engines': (s) => {
      drone(s, 55, 0.5, 260);
      drone(s, 82.4, 0.25, 420);
      waves(s, [420, 300, 520, 360], { g: 0.7, pan: 0.4 });
      for (const [t, f] of [[2.3, 210], [7.1, 165]] as const) s.ring({ t, f, ratios: [1, 1.61, 2.74], d: 1.4, g: 0.12, hall: 0.5 });
    },
    'Drips and vents': (s) => {
      waves(s, [1300, 900, 1500, 1000, 1200], { q: 0.7, g: 0.4, pan: 0.6 });
      for (const t of [0.8, 3.1, 4.9, 8.2]) s.tone({ t, f: [900, 1700], bend: 0.05, d: 0.09, g: 0.25, hall: 0.6, pan: s.between(-0.6, 0.6) });
      drone(s, 110, 0.15);
    },
  }),
]);

// Frozen mine: bowed glass, music box, creaking rope. Long silences.

const mine: Sound[] = [
  ...scenery(MINE, 40, {
    fight: {
      'Cracking ice': (b) => {
        for (let bar = 0; bar < 10; bar++) {
          const at = bar * 4;
          const root = [0, 0, 1, 4, 0][bar % 5]!;
          b.pattern('x..x..x.', at, at + 4, 0.5, (t) => b.kick(t, 0.75, 52));
          b.pattern('..x...xo', at, at + 4, 0.5, (t, k) => b.s.noise({ t: t * b.beat, kind: 'crackle', bp: 2700, q: 0.7, d: 0.22, g: 3 * k, wet: 0.4 }));
          b.pattern('x.xx.x.x', at, at + 4, 0.5, (t) => b.bass(t, 0.45, root, 0.4, 700));
          bowedGlass(b, at, 4, root + 14, 0.13, -0.4);
          bowedGlass(b, at + 2, 2, root + 17, 0.11, 0.4);
          [0, 2, 3, 6].forEach((step, i) => musicBox(b, at + i * 0.5 + (bar % 2), root + 21 + step, 0.16, 0.3));
        }
      },
      'Runaway cart': (b) => {
        for (let bar = 0; bar < 10; bar++) {
          const at = bar * 4;
          const root = [0, 1, 0, 4, 3][Math.floor(bar / 2)]!;
          b.pattern('xoxoxoxo', at, at + 4, 0.5, (t, k) => {
            for (const late of [0, 0.09]) b.s.tone({ t: t * b.beat + late, type: 'triangle', f: [420, 260], bend: 0.02, d: 0.06, g: 0.55 * k, pan: late * 4 });
          });
          b.pattern('x.x.', at, at + 4, 1, (t) => b.tom(t, 70, 0.7));
          b.bass(at, 1.8, root, 0.4, 500);
          b.bass(at + 2, 1.8, root + 4, 0.35, 500);
          [14, 15, 17, 18].slice(bar % 2).forEach((step, i) => bowedGlass(b, at + i, 1, root + step, 0.2, i % 2 ? 0.4 : -0.4));
          if (bar % 2) rope(b, at + 3, 0.5);
        }
      },
    },
    calm: {
      'Music box in the snow': (b) => {
        const tune = [[0, 21], [1, 25], [1.5, 24], [3, 22], [10, 21], [11, 23], [12, 20], [20, 25], [21, 27], [21.5, 26], [23, 24], [30, 23], [31, 22], [32, 21]];
        for (const [at, step] of tune) {
          musicBox(b, at!, step!, 0.3);
          if (at! % 1 === 0) musicBox(b, at! + 0.02, step! - 7, 0.18, -0.3);
        }
        for (const [at, step] of [[0, 7], [10, 11], [20, 8], [30, 7]] as const) bowedGlass(b, at, 8, step + 7, 0.1);
      },
      'Lamps far below': (b) => {
        for (const [at, chord] of [[0, [7, 11, 16]], [10, [8, 12, 17]], [20, [7, 13, 18]], [30, [4, 11, 15]]] as const) {
          chord.forEach((step, i) => bowedGlass(b, at + i * 1.5, 5, step, 0.17, i * 0.4 - 0.4));
          b.play(at, 7, chord[0] - 7, { type: 'triangle', a: 0.8, h: 2, g: 0.25 });
          rope(b, at + 7, 0.16);
          musicBox(b, at + 5, chord[2] + 7, 0.14, 0.5);
        }
      },
    },
    sneak: {
      'Thin ice': (b) => {
        for (let bar = 0; bar < 10; bar++) {
          const at = bar * 4;
          for (const t of [0, 0.35]) b.tom(at + t, 58, t ? 0.3 : 0.5);
          if (bar % 2) musicBox(b, at + 2, [24, 25, 22, 24, 21][(bar - 1) / 2]!, 0.2, 0.4);
          else bowedGlass(b, at + 1, 3, bar % 4 ? 18 : 17, 0.12, -0.3);
          b.s.noise({ t: (at + 3) * b.beat, kind: 'crackle', bp: [3600, 1900], q: 1, d: 0.5, g: 0.9, wet: 0.5 });
        }
      },
      'Held breath': (b) => {
        for (let bar = 0; bar < 10; bar += 2) {
          const at = bar * 4;
          bowedGlass(b, at, 6, 10, 0.18, -0.5);
          bowedGlass(b, at + 1, 6, bar % 4 ? 11 : 14, 0.14, 0.5);
          rope(b, at + 5, 0.4);
          b.pattern('x...x...x...x.x.', at, at + 8, 0.5, (t) => b.play(t, 0.3, 7, { type: 'triangle', g: 0.35 }));
        }
      },
    },
    air: {
      'Wind through the shaft': (s) => {
        waves(s, [380, 620, 450, 700], { q: 4, g: 1, pan: 0.5 });
        for (const [t, f] of [[1.6, 1700], [6.4, 2100]] as const) s.ring({ t, f, ratios: [1, 1.52, 2.03], d: 0.5, g: 0.1, hall: 0.6 });
      },
      'Creaking supports': (s) => {
        waves(s, [1500, 1900, 1300, 2100], { g: 0.5, q: 2.5 });
        for (const t of [1, 4.2, 7.7]) s.tone({ t, type: 'sawtooth', f: [140, 190, 150], bp: 750, q: 5, d: 0.8, a: 0.3, trem: [17, 0.95], g: 0.3, wet: 0.5 });
        for (const t of [2.6, 6, 8.8]) s.noise({ t, kind: 'crackle', bp: 3200, d: 0.4, g: 0.6, hall: 0.4 });
      },
    },
    door: {
      'Breaking free of the ice': (s) => {
        s.strike(MINE.wall, { g: 0.9 });
        s.noise({ t: 0.08, kind: 'crackle', bp: [4500, 1800], q: 0.7, d: 0.6, g: 3 });
        s.tone({ t: 0.25, f: [90, 130], d: 0.6, a: 0.2, trem: [19, 0.7], g: 0.5 });
      },
      'Frozen gate': (s) => {
        for (const [t, f] of [[0, 1450], [0.1, 1900], [0.17, 2350]] as const) s.ring({ t, f, ratios: [1, 1.52], d: 0.3, g: 0.3 });
        s.noise({ t: 0.15, bp: [700, 2400], q: 2, d: 0.7, a: 0.3, trem: [13, 0.6], g: 1 });
      },
    },
    step: {
      'Crunching frost': (s) => s.strike(s.world.floor),
      'Squeaky snow': (s) => {
        s.noise({ kind: 'pink', bp: [900, 1500], q: 3, d: 0.13, a: 0.03, trem: [70, 0.7], g: 1 });
        s.tone({ f: 120, d: 0.06, g: 0.3 });
      },
    },
  }),
  ...creature(MINE, 'Burrowing beast', [
    sound('burrower-move', 'Beast digs closer', 'A rumble under the floor.', 'idea: enemy moves', 'quiet', {
      'Rumble under the floor': (s) => {
        s.noise({ kind: 'pink', bp: [180, 420], q: 1.5, d: 0.7, a: 0.4, trem: [23, 0.7], g: 1.4 });
        s.noise({ t: 0.1, kind: 'crackle', bp: 1100, d: 0.6, a: 0.35, g: 2 });
      },
      'Chewing stone': (s) => {
        for (let i = 0; i < 6; i++) s.noise({ t: i * 0.1, bp: s.between(1100, 1700), q: 4, d: 0.07, a: 0.03, g: 0.7 + i * 0.12 });
        s.tone({ type: 'sawtooth', f: [48, 62], lp: 420, d: 0.65, a: 0.4, trem: [10, 0.8], g: 0.7 });
      },
    }),
    sound('burrower-attack', 'Beast bursts out', 'It bites from below.', 'idea: enemy attacks', 'effect', {
      'Up through the floor': (s) => {
        s.noise({ kind: 'crackle', bp: [500, 1900], q: 0.6, d: 0.4, a: 0.12, g: 3 });
        s.growl({ t: 0.1, f: [70, 130, 80], throat: [[[500, 1100, 600], 1, 3], [2300, 0.6, 5]], rough: [39, 0.9], breath: 0.6, d: 0.5, a: 0.06, g: 2 });
      },
      'Grinding bite': (s) => {
        s.noise({ bp: [3200, 1200], q: 3, d: 0.4, a: 0.1, trem: [47, 0.95], g: 1.6 });
        s.thud({ t: 0.36, f: 85, d: 0.2, g: 0.8, slap: 2600 });
      },
    }),
    sound('burrower-death', 'Beast dies', 'It stops digging.', 'idea: enemy dies', 'effect', {
      'Teeth wind down': (s) => {
        for (let i = 0; i < 9; i++) s.noise({ t: 0.8 * (i / 9) ** 1.6, bp: 2200 - i * 170, q: 4, d: 0.06, g: 1.5 - i * 0.12 });
        s.growl({ f: [120, 42], throat: [[[800, 320], 1, 4], [1500, 0.5, 5]], rough: [31, 0.8], breath: 0.4, d: 0.8, g: 1.5 });
      },
      'Tunnel falls in': (s) => {
        s.growl({ f: [170, 70], throat: [[900, 1, 3], [2100, 0.5, 5]], rough: [45, 0.9], d: 0.3, g: 1.4 });
        s.noise({ t: 0.25, kind: 'pink', bp: [700, 260], q: 0.8, d: 0.6, a: 0.05, g: 2 });
        s.noise({ t: 0.25, kind: 'crackle', bp: [900, 350], q: 0.6, d: 0.65, a: 0.08, g: 2.2 });
      },
    }),
  ]),
];

// Haunted castle: pipe organ, harpsichord, choir. In three.

const castle: Sound[] = [
  ...scenery(CASTLE, 48, {
    fight: {
      'Danse macabre': (b) => {
        const roots = [7, 7, 10, 11, 8, 7, 11, 11, 7, 5, 8, 10, 11, 11, 7, 7];
        roots.forEach((root, bar) => {
          const at = bar * 3;
          b.kick(at, 0.8);
          for (const t of [1, 2]) b.s.noise({ t: (at + t) * b.beat, kind: 'pink', bp: 1500, q: 0.8, d: 0.1, g: 0.6, wet: 0.4 });
          b.bass(at, 0.9, root - 7, 0.4, 500);
          for (const t of [1, 2]) b.bass(at + t, 0.5, root - 3, 0.25, 500);
          [0, 2, 4, 7, 4, 2].forEach((step, i) => harpsichord(b, at + i / 2, root + 7 + step, 0.17, i % 2 ? 0.3 : -0.3));
          if (bar % 4 < 2) organ(b, at, 3, root + 7, 0.1);
        });
      },
      'Full organ': (b) => {
        const line = [14, 15, 14, 13, 11, 12, 13, 14, 16, 15, 14, 13, 12, 11, 13, 14];
        line.forEach((step, bar) => {
          const at = bar * 3;
          const root = [0, 0, 3, 4][Math.floor(bar / 2) % 4]!;
          organ(b, at, 3, root, 0.24);
          organ(b, at, 2, step, 0.16);
          organ(b, at + 2, 1, step + 1, 0.16);
          bigDrum(b, at, 0.7, 62);
          b.pattern('..oxxx', at, at + 3, 0.5, (t, k) => b.tom(t, 95, 0.4 * k));
        });
      },
    },
    calm: {
      'Empty chapel': (b) => {
        [[7, 11], [10, 12], [8, 13], [11, 13]].forEach((pair, i) => {
          pair.forEach((step, side) => choir(b, i * 12, 11, step, 0.8, side - 0.5));
          organ(b, i * 12, 11, pair[0]! - 7, 0.12);
          [18, 17, 16].forEach((step, n) => harpsichord(b, i * 12 + 6 + n, step - (i % 2), 0.1));
        });
      },
      'Old clock waltz': (b) => {
        for (let bar = 0; bar < 16; bar++) {
          const at = bar * 3;
          const root = [7, 7, 10, 10, 8, 8, 11, 7][bar % 8]!;
          b.play(at, 2.5, root, { type: 'triangle', g: 0.35, hall: 0.2 });
          for (const t of [1, 2]) harpsichord(b, at + t, root + (t === 1 ? 4 : 6), 0.1, 0.2);
          if (bar % 2 === 0) harpsichord(b, at, root + 14 - (bar % 3), 0.16, -0.3);
          for (const t of [0, 1.5]) b.s.noise({ t: (at + t) * b.beat, bp: t ? 1700 : 1300, q: 6, d: 0.025, g: 0.5, wet: 0.5 });
        }
      },
    },
    sneak: {
      'Behind the tapestry': (b) => {
        for (let bar = 0; bar < 16; bar++) {
          const at = bar * 3;
          b.play(at, 0.6, bar % 4 === 3 ? 6 : 7, { type: 'triangle', g: 0.45 });
          b.play(at + 1.5, 0.5, 4, { type: 'triangle', g: 0.25 });
          if (bar % 4 === 1) [14, 15, 13].forEach((step, i) => harpsichord(b, at + i, step, 0.12, 0.4));
          if (bar % 4 === 2) choir(b, at, 5, bar % 8 === 2 ? 11 : 12, 0.45, -0.4);
        }
      },
      'Whispering stairs': (b) => {
        for (let bar = 0; bar < 16; bar += 2) {
          const at = bar * 3;
          for (const [t, pan] of [[0, -0.6], [2.5, 0.6]] as const) b.s.noise({ t: (at + t) * b.beat, bp: [2400, 3600, 2000], q: 2, d: 0.8, a: 0.3, trem: [7, 0.8], g: 0.3, pan, hall: 0.4 });
          organ(b, at, 5.5, bar % 4 ? 8 : 7, 0.11);
          for (const t of [1, 3, 4]) b.s.tone({ t: (at + t) * b.beat, type: 'triangle', f: [520, 390], bend: 0.03, d: 0.07, g: 0.6, wet: 0.5 });
        }
      },
    },
    air: {
      'Draught and distant voices': (s) => {
        waves(s, [260, 340, 230, 300], { q: 2, g: 0.45 });
        for (const [t, f] of [[1, 196], [5.5, 233]] as const) s.growl({ t, f, throat: [[420, 1, 7], [900, 0.4, 8]], breath: 0.1, d: 3.5, a: 1.4, g: 1.3, hall: 0.5 });
      },
      'Candles and rattling windows': (s) => {
        for (let i = 0; i < 4; i++) s.noise({ t: i * 2.5, kind: 'crackle', bp: 2300, d: 4, a: 1.5, g: 0.7, rate: 0.5 });
        waves(s, [500, 650, 420, 560, 480], { q: 3, g: 0.6, pan: 0.5 });
        for (const t of [2.1, 2.3, 2.45, 7.4, 7.55]) s.tone({ t, type: 'triangle', f: 310, d: 0.05, g: 0.25, wet: 0.5 });
      },
    },
    door: {
      'Groaning hinge': (s) => {
        s.tone({ type: 'sawtooth', f: [95, 150, 118, 190], bp: [600, 1300, 800], q: 5, d: 0.75, a: 0.15, trem: [27, 0.9], g: 1.2 });
        s.thud({ t: 0.72, f: 85, d: 0.2, g: 0.7, slap: 800 });
      },
      'Bolt, then oak': (s) => {
        s.noise({ bp: [1000, 1500], q: 3, d: 0.13, a: 0.08, g: 1.4 });
        s.strike(CASTLE.crate, { t: 0.16, g: 1 });
        s.noise({ t: 0.3, kind: 'pink', bp: [280, 520], q: 3, d: 0.6, a: 0.25, trem: [12, 0.6], g: 1.5 });
      },
    },
    step: {
      'Dull stone': (s) => s.strike(s.world.floor),
      'Heel on flagstone': (s) => {
        s.tone({ type: 'triangle', f: [620, 480], bend: 0.01, d: 0.04, g: 0.6, wet: 0.08 });
        s.noise({ kind: 'pink', bp: 2300, d: 0.03, g: 0.7 });
        s.noise({ t: 0.05, kind: 'pink', bp: 700, d: 0.06, g: 0.5 });
      },
    },
  }),
  ...creature(CASTLE, 'Knight', [
    sound('knight-step', 'Knight walks', 'Empty armour, uneven steps.', 'idea: enemy moves', 'step', {
      'Clanking plates': (s) => {
        s.ring({ f: 520, ratios: [1, 1.37, 2.1], d: 0.1, g: 0.4 });
        s.ring({ t: 0.05, f: 830, ratios: [1, 1.44], d: 0.07, g: 0.25 });
        s.tone({ f: [130, 80], d: 0.09, g: 0.5 });
      },
      'Chain and boot': (s) => {
        s.tone({ f: [150, 85], d: 0.08, g: 0.7 });
        for (let i = 0; i < 4; i++) s.tone({ t: 0.03 + i * 0.022, f: s.between(2400, 3700), d: 0.03, g: 0.18 });
      },
    }),
    sound('knight-attack', 'Knight strikes', 'The armour moves, then the sword falls.', 'idea: enemy attacks', 'effect', {
      'Creak and cleave': (s) => {
        for (const [t, f] of [[0, 480], [0.08, 610]] as const) s.ring({ t, f, ratios: [1, 1.37, 2.1], d: 0.09, g: 0.3 });
        s.noise({ t: 0.14, kind: 'pink', bp: [500, 1700], q: 1.5, d: 0.2, a: 0.14, g: 1 });
        s.ring({ t: 0.34, f: 940, ratios: [1, 1.51, 2.62], d: 0.4, g: 0.45, wet: 0.2 });
        s.tone({ t: 0.34, f: [210, 80], d: 0.14, g: 0.8 });
      },
      'Whole suit swings': (s) => {
        for (let i = 0; i < 7; i++) s.ring({ t: i * 0.045, f: s.between(500, 1300), ratios: [1, 1.41], d: 0.07, g: 0.2 + i * 0.05 });
        s.thud({ t: 0.36, f: 90, d: 0.2, g: 0.8, slap: 3000 });
      },
    }),
    sound('knight-death', 'Knight falls apart', 'Nobody was inside.', 'idea: enemy dies', 'effect', {
      'Heap of armour': (s) => {
        for (let i = 0; i < 9; i++) s.ring({ t: 0.6 * (i / 9) ** 1.2, f: s.between(300, 1100), ratios: [1, 1.37, 2.1], d: 0.16, g: 0.45 - i * 0.025, pan: s.between(-0.4, 0.4) });
        s.thud({ t: 0.3, f: 80, d: 0.2, g: 0.6 });
      },
      'Helmet rolls away': (s) => {
        s.strike(CASTLE.floor, { size: 2 });
        s.ring({ f: 390, ratios: [1, 1.44, 2.3], d: 0.35, g: 0.5 });
        for (const [t, g] of [[0.3, 0.5], [0.5, 0.36], [0.64, 0.25], [0.74, 0.17], [0.81, 0.11]] as const) s.ring({ t, f: 690, ratios: [1, 1.7], d: 0.12, g });
      },
    }),
  ]),
  ...creature(CASTLE, 'Ghost', [
    sound('ghost-move', 'Ghost drifts', 'A sung note that slides. It has no steps.', 'idea: enemy moves', 'quiet', {
      'Sliding vowel': (s) => s.growl({ type: 'triangle', f: [440, 520, 392], throat: [[[450, 800, 500], 1, 4], [1100, 0.5, 6]], breath: 0.25, d: 0.8, a: 0.4, h: 0.1, vib: [5, 30], g: 1.2, wet: 0.12 }),
      'Breath on your neck': (s) => {
        s.noise({ bp: [900, 1900], q: 4, d: 0.6, a: 0.5, g: 1, wet: 0.1 });
        s.tone({ f: [330, 370], d: 0.7, a: 0.45, vib: [6, 25], g: 0.25, wet: 0.1 });
      },
    }),
    sound('ghost-attack', 'Ghost wails', 'It reaches through you.', 'idea: enemy attacks', 'effect', {
      'Breathed-in wail': (s) => {
        s.growl({ type: 'triangle', f: [350, 1050], throat: [[[600, 1300], 1, 3], [2600, 0.5, 5]], breath: 0.4, d: 0.55, a: 0.48, vib: [9, 40], g: 1.5, wet: 0.04 });
        s.tone({ t: 0.53, f: [160, 65], d: 0.2, g: 0.6 });
      },
      'Cold choir': (s) => {
        for (const f of [392, 415, 587]) s.growl({ type: 'triangle', f: [f, f * 1.12], throat: [[800, 1, 3], [1200, 0.8, 5]], d: 0.6, a: 0.28, h: 0.1, vib: [7, 25], g: 0.7, wet: 0.04 });
      },
    }),
    sound('ghost-death', 'Ghost fades', 'It lets go at last.', 'idea: enemy dies', 'effect', {
      'Falling sigh': (s) => s.growl({ type: 'triangle', f: [700, 180], throat: [[[1100, 400], 1, 3], [1900, 0.3, 5]], breath: 0.5, d: 0.95, a: 0.06, vib: [6, 50], g: 1.2, wet: 0.06 }),
      'Blown out like a candle': (s) => {
        s.tone({ f: [587, 622, 784], d: 0.6, a: 0.1, vib: [8, 30], g: 0.4, wet: 0.06 });
        s.noise({ t: 0.5, kind: 'pink', bp: [1500, 400], q: 1, d: 0.4, a: 0.05, g: 1.5 });
      },
    }),
  ]),
];

// Jungle temple: wooden bars, clay pots, flute, hand drums. In five, on a scale of five notes.

const jungle: Sound[] = [
  ...scenery(JUNGLE, 50, {
    fight: {
      'Five drums': (b) => {
        for (let bar = 0; bar < 10; bar++) {
          const at = bar * 5;
          const root = [0, 0, 3, 2, 0][Math.floor(bar / 2)]!;
          b.pattern('x.oxo.x.xo', at, at + 5, 0.5, (t, k, n) => handDrum(b, t, n % 3 === 0, 0.9 * k, n % 2 ? 0.4 : -0.4));
          for (const t of [0, 3]) b.kick(at + t, 0.7, 55);
          b.pattern('x.xx.x.xx.', at, at + 5, 0.5, (t, _k, n) => woodBar(b, t, root + 10 + [0, 2, 1, 3, 2][n % 5]!, 0.4, 0.3));
          b.bass(at, 2.5, root, 0.3, 380, 'triangle');
          b.bass(at + 3, 1.5, root + 2, 0.3, 380, 'triangle');
          if (bar % 4 === 2) [[0, 2, 13], [2, 1, 14], [3, 2, 12]].forEach(([t, d, step]) => flute(b, at + t!, d!, step!, 0.35));
        }
      },
      'Clay and bark': (b) => {
        for (let bar = 0; bar < 10; bar++) {
          const at = bar * 5;
          b.pattern('xoxxoxoxxo', at, at + 5, 0.5, (t, k, n) => clayPot(b, t, [150, 230, 180, 300, 230][n % 5]!, 0.7 * k, (n % 3) * 0.5 - 0.5));
          for (const t of [0, 1.5, 3]) b.tom(at + t, 62, 0.7);
          if (bar % 2) for (const [t, step] of [[0, 15], [0.5, 14], [1, 12], [3, 13], [3.5, 12], [4, 10]] as const) woodBar(b, at + t, step, 0.55);
          else for (const t of [0, 2.5]) b.s.growl({ t: (at + t) * b.beat, f: [110, 98], throat: [[650, 1, 4], [1100, 0.7, 5]], breath: 0.3, d: 0.25, g: 1.4, wet: 0.4 });
        }
      },
    },
    calm: {
      'Flute over the canopy': (b) => {
        const phrases = [[[0, 3, 12], [3, 2, 13]], [[0, 2, 14], [2, 3, 12]], [[0, 1.5, 11], [1.5, 3.5, 10]], [[0, 4, 12]], [[0, 2, 15], [2, 3, 13]]];
        phrases.forEach((phrase, i) => {
          for (const [t, d, step] of phrase) flute(b, i * 10 + t!, d!, step!, 0.4);
          for (const [t, step] of [[5, 5], [6.5, 7], [8, 8]] as const) woodBar(b, i * 10 + t, step + 5, 0.3, 0.4);
          handDrum(b, i * 10, true, 0.4);
          b.play(i * 10, 8, i % 2 ? 3 : 0, { type: 'triangle', a: 1, h: 2, g: 0.25 });
        });
      },
      'Rain on wooden bars': (b) => {
        for (let bar = 0; bar < 10; bar++) {
          const at = bar * 5;
          [0, 2, 4, 1, 3].forEach((step, i) => woodBar(b, at + i, step + 10 - (bar % 3), 0.4, i * 0.3 - 0.6));
          if (bar % 2 === 0) [17, 16].forEach((step, i) => woodBar(b, at + 1.5 + i * 1.5, step, 0.2, 0.5));
          clayPot(b, at + 2.5, 170, 0.25);
          b.air(at, 6, { hp: 4500, g: 0.05 }, 'white');
        }
      },
    },
    sneak: {
      'Eyes in the leaves': (b) => {
        for (let bar = 0; bar < 10; bar++) {
          const at = bar * 5;
          handDrum(b, at, true, 0.5);
          handDrum(b, at + 3, false, 0.3, 0.4);
          for (let i = 0; i < 5; i++) b.s.noise({ t: (at + 1 + i * 0.12) * b.beat, hp: 5500, d: 0.03, g: 0.18, pan: 0.6 });
          if (bar % 3 === 1) flute(b, at + 2, 2, 15, 0.13);
          if (bar % 2) woodBar(b, at + 4, 5, 0.35, -0.4);
        }
      },
      'Snake rattle': (b) => {
        for (let bar = 0; bar < 10; bar++) {
          const at = bar * 5;
          b.air(at, 2, { bp: 5200, q: 1.5, trem: [24, 0.9], g: 0.3 }, 'white');
          for (const [t, f] of [[2, 190], [2.5, 150], [4, 170]] as const) clayPot(b, at + t, f, 0.45);
          b.play(at, 4, bar % 4 > 1 ? 1 : 0, { type: 'triangle', a: 0.3, h: 1, g: 0.18 });
          b.play(at, 4, bar % 4 > 1 ? 11 : 10, { a: 0.3, h: 1, trem: [6, 0.4], g: 0.18 });
        }
      },
    },
    air: {
      'Insects at noon': (s) => {
        for (let i = 0; i < 4; i++) for (const [bp, rate, pan] of [[4300, 21, -0.6], [5600, 33, 0.6]] as const) s.noise({ t: i * 2.5, bp, q: 9, d: 5, a: 2.4, trem: [rate, 0.8], g: 0.6, pan });
        for (const [t, f] of [[1.7, 1900], [2, 2300], [6.6, 1500]] as const) s.tone({ t, f: [f, f * 1.3, f * 0.9], d: 0.16, a: 0.03, g: 0.14, hall: 0.4 });
      },
      'Night by the water': (s) => {
        waves(s, [900, 700, 1000, 800, 850], { q: 0.8, g: 0.6, pan: 0.5 });
        for (const t of [0.6, 1, 3.8, 5.9, 6.3, 6.7, 9]) s.tone({ t, type: 'sawtooth', f: [170, 210], bp: 900, q: 3, d: 0.2, a: 0.05, trem: [45, 0.9], g: 0.35, pan: t > 5 ? 0.6 : -0.6 });
      },
    },
    door: {
      'Stone slab grinding': (s) => {
        s.noise({ kind: 'pink', bp: [320, 500, 380], q: 1.8, d: 0.8, a: 0.1, h: 0.4, trem: [15, 0.6], g: 1.8 });
        s.noise({ kind: 'crackle', bp: 1500, d: 0.7, a: 0.1, g: 2 });
        s.thud({ t: 0.72, f: 70, d: 0.22, g: 0.8 });
      },
      'Vines snap': (s) => {
        for (const [t, f] of [[0, 480], [0.12, 390], [0.2, 560]] as const) {
          s.tone({ t, type: 'triangle', f: [f, f * 2, f * 0.7], d: 0.08, g: 0.6 });
          s.noise({ t: t + 0.05, bp: 2100, q: 1.5, d: 0.04, g: 0.9 });
        }
        s.noise({ t: 0.28, kind: 'pink', bp: [450, 280], q: 2, d: 0.6, a: 0.15, trem: [11, 0.6], g: 1.8 });
      },
    },
    step: {
      'Wet leaves': (s) => s.strike(s.world.floor),
      'Soft mud': (s) => {
        s.tone({ f: [100, 160], d: 0.09, a: 0.02, g: 0.6 });
        s.noise({ kind: 'pink', bp: [600, 1300], q: 2.5, d: 0.12, a: 0.03, g: 1 });
      },
    },
  }),
  ...creature(JUNGLE, 'Grabbing plant', [
    sound('plant-move', 'Plant stretches', 'It leans towards you.', 'idea: enemy turns or warns', 'quiet', {
      'Rubbery creak': (s) => s.tone({ type: 'sawtooth', f: [130, 260], bp: [700, 1600], q: 6, d: 0.6, a: 0.3, trem: [21, 0.95], g: 1 }),
      'Uncoiling': (s) => {
        for (let i = 0; i < 6; i++) s.tone({ t: i * 0.09, type: 'triangle', f: [260 + i * 30, 330 + i * 45], d: 0.08, a: 0.03, g: 0.5 });
        s.noise({ kind: 'pink', bp: 1900, q: 1, d: 0.6, a: 0.3, g: 0.6 });
      },
    }),
    sound('plant-attack', 'Plant grabs', 'It snaps out and pulls you in.', 'idea: enemy attacks', 'effect', {
      'Snap and pull': (s) => {
        s.noise({ bp: [900, 3800], q: 2, d: 0.09, a: 0.07, g: 1 });
        s.tone({ t: 0.09, type: 'triangle', f: [620, 240], bend: 0.03, d: 0.1, g: 0.9 });
        s.tone({ t: 0.16, type: 'sawtooth', f: [250, 120], bp: [1400, 600], q: 6, d: 0.5, a: 0.05, trem: [25, 0.95], g: 1.2 });
      },
      'Wrapped tight': (s) => {
        for (const t of [0, 0.08, 0.15, 0.21]) s.noise({ t, kind: 'pink', bp: [900, 1700], q: 3, d: 0.06, g: 1.6 });
        s.tone({ t: 0.24, type: 'sawtooth', f: [140, 310], bp: [600, 1500], q: 7, d: 0.4, a: 0.3, trem: [34, 0.9], g: 1.1 });
      },
    }),
    sound('plant-death', 'Plant withers', 'It dries out and drops.', 'idea: enemy dies', 'effect', {
      'Dry and brittle': (s) => {
        s.tone({ type: 'sawtooth', f: [320, 85], bp: [1700, 500], q: 5, d: 0.6, trem: [18, 0.95], g: 1 });
        for (let i = 0; i < 9; i++) s.noise({ t: 0.2 + i * s.between(0.05, 0.075), bp: s.between(1700, 3300), q: 3, d: 0.03, g: 0.9 - i * 0.06 });
      },
      'Burst pod': (s) => {
        s.tone({ f: [240, 480, 90], d: 0.16, g: 0.8 });
        s.noise({ t: 0.05, kind: 'pink', bp: [1800, 600], q: 1.5, d: 0.25, g: 1.6 });
        for (let i = 0; i < 6; i++) s.tone({ t: 0.25 + i * 0.09, type: 'triangle', f: s.between(700, 1100), d: 0.03, g: 0.4 - i * 0.05 });
      },
    }),
  ]),
];

// Volcano forge: anvils, bellows, low brass, big drums.

const forge: Sound[] = [
  ...scenery(FORGE, 64, {
    fight: {
      'Hammers in time': (b) => {
        for (let bar = 0; bar < 16; bar++) {
          const at = bar * 4;
          const root = [0, 0, 1, 0, 3, 3, 1, 0][Math.floor(bar / 2)]!;
          for (const t of [0, 1.5, 3]) bigDrum(b, at + t, t ? 0.6 : 0.9);
          b.pattern('..x...xo', at, at + 4, 0.5, (t, k, n) => anvil(b, t, n % 8 === 7 ? 980 : 740, 0.26 * k, 0.3));
          b.pattern('xxoxxoxo', at, at + 4, 0.5, (t, k) => b.bass(t, 0.4, root, 0.4 * k, 620));
          if (bar % 2) for (const [t, d, step] of [[0, 1.5, 7], [1.5, 1.5, 8], [3, 1, 9]] as const) lowBrass(b, at + t, d, root + step, 0.4, 1500);
        }
      },
      'River of fire': (b) => {
        for (let bar = 0; bar < 16; bar++) {
          const at = bar * 4;
          const root = [0, 1, 0, 6, 0, 1, 3, 1][Math.floor(bar / 2)]!;
          lowBrass(b, at, 3.6, root, 0.45, 900);
          if (bar % 4 === 3) lowBrass(b, at, 3.6, root + 9, 0.35, 1900);
          b.pattern('x.xx.xx.x.xx.xxx', at, at + 4, 0.25, (t, _k, n) => b.tom(t, n % 4 ? 88 : 62, n % 4 ? 0.35 : 0.7));
          bellows(b, at + 2, 2, 0.7);
          b.pattern('..x.', at, at + 4, 1, (t) => anvil(b, t, 1240, 0.18, -0.4));
        }
      },
    },
    calm: {
      'Banked fires': (b) => {
        for (let bar = 0; bar < 16; bar += 2) {
          const at = bar * 4;
          bellows(b, at, 4, 0.5);
          bellows(b, at + 4, 3, 0.35);
          lowBrass(b, at, 7, [7, 8, 7, 5][(bar / 2) % 4]!, 0.3, 700);
          lowBrass(b, at + 2, 5, [11, 10, 9, 8][(bar / 2) % 4]!, 0.22, 900);
          anvil(b, at + 6, 620, 0.1, 0.5);
        }
      },
      'Smith alone at work': (b) => {
        for (let bar = 0; bar < 16; bar++) {
          const at = bar * 4;
          anvil(b, at, 830, 0.22, 0.2);
          for (const t of [0.75, 1]) anvil(b, at + t, 1110, 0.08, 0.2);
          if (bar % 2 === 0) b.play(at, 7, [0, 3, 1, 0][(bar / 2) % 4]!, { type: 'sawtooth', lp: 600, a: 0.4, h: 2, g: 0.22 });
          if (bar % 4 > 1) [9, 8, 7].forEach((step, i) => b.pluck(at + 2 + i * 0.5, step + 7, 0.5, 1200, 1.5));
        }
      },
    },
    sneak: {
      'Under the grating': (b) => {
        for (let bar = 0; bar < 16; bar++) {
          const at = bar * 4;
          bellows(b, at, 2.5, 0.55);
          for (const t of [0, 2.5]) b.tom(at + t, 55, 0.45);
          b.play(at, 3, bar % 4 === 3 ? 8 : 7, { type: 'sawtooth', lp: 420, a: 0.5, h: 0.4, g: 0.35 });
          if (bar % 4 === 2) anvil(b, at + 3, 460, 0.12, 0.6);
        }
      },
      'Ticking hot metal': (b) => {
        b.pattern('x..x.x....x.x...', 0, 64, 0.5, (t, _k, n) => b.s.ring({ t: t * b.beat, f: n % 3 ? 1750 : 1320, ratios: [1, 1.41], d: 0.06, g: 0.25, wet: 0.5, pan: (n % 4) * 0.4 - 0.6 }));
        for (let bar = 0; bar < 16; bar += 2) lowBrass(b, bar * 4, 6, [0, 1, 0, 6][(bar / 2) % 4]!, 0.35, 520);
      },
    },
    air: {
      'Lava below': (s) => {
        waves(s, [160, 210, 150, 190], { g: 1.5 });
        s.bubbles({ d: 9.5, n: 20, f: [90, 210], g: 0.7 });
        for (let i = 0; i < 4; i++) s.noise({ t: i * 2.5, kind: 'crackle', bp: 1500, d: 4.5, a: 2, g: 0.8, rate: 0.6 });
      },
      'Great bellows': (s) => {
        for (let i = 0; i < 4; i++) {
          s.noise({ t: i * 2.5, kind: 'pink', bp: [280, 620, 260], q: 1.6, d: 2.3, a: 1.1, g: 1.2 });
          s.ring({ t: i * 2.5 + 1.9, f: i % 2 ? 420 : 350, ratios: [1, 1.41, 2.2], d: 0.6, g: 0.1, hall: 0.6 });
        }
        drone(s, 65.4, 0.4, 240);
      },
    },
    door: {
      'Chain hauls the gate up': (s) => {
        for (let i = 0; i < 8; i++) s.ring({ t: i * 0.085, f: i % 2 ? 640 : 520, ratios: [1, 1.41, 2.53], d: 0.07, g: 0.4 });
        s.noise({ kind: 'pink', bp: [180, 300], q: 2, d: 0.75, a: 0.2, h: 0.2, g: 1.4 });
        s.strike(FORGE.crate, { t: 0.74, g: 0.9 });
      },
      'Furnace hatch': (s) => {
        s.strike(FORGE.crate, { g: 1 });
        s.noise({ t: 0.12, kind: 'pink', bp: [300, 1100, 500], q: 1, d: 0.75, a: 0.25, g: 1.6 });
      },
    },
    step: {
      'Iron grating': (s) => s.strike(s.world.floor),
      'Hot cinders': (s) => {
        s.noise({ kind: 'crackle', bp: 1700, q: 0.8, d: 0.13, g: 4, rate: 1.5 });
        s.tone({ f: [95, 65], d: 0.09, g: 0.6 });
      },
    },
  }),
  ...creature(FORGE, 'Machine', [
    sound('machine-step', 'Machine walks', 'Piston, then steam. Always in time.', 'idea: enemy moves', 'step', {
      'Piston and hiss': (s) => {
        s.tone({ type: 'square', f: [120, 75], lp: 900, d: 0.07, g: 0.7 });
        s.noise({ t: 0.08, hp: 3000, d: 0.1, a: 0.01, g: 0.35 });
      },
      'Two iron feet': (s) => {
        for (const t of [0, 0.1]) {
          s.ring({ t, f: t ? 310 : 250, ratios: [1, 1.41, 2.2], d: 0.09, g: 0.5 });
          s.tone({ t, f: 80, d: 0.06, g: 0.5 });
        }
      },
    }),
    sound('machine-attack', 'Machine stamps', 'Steam builds, then the hammer drops.', 'idea: enemy attacks', 'effect', {
      'Steam hammer': (s) => {
        s.noise({ hp: [1500, 4500], d: 0.36, a: 0.33, g: 0.6 });
        s.thud({ t: 0.37, f: 60, d: 0.25, g: 0.9, slap: 1500 });
        s.ring({ t: 0.37, f: 280, ratios: [1, 1.41, 2.2, 3.7], d: 0.35, g: 0.4 });
      },
      'Three quick presses': (s) => {
        for (const t of [0, 0.16, 0.32]) {
          s.tone({ t, type: 'square', f: [190, 85], bend: 0.04, lp: 1300, d: 0.09, g: 0.8 });
          s.noise({ t: t + 0.07, hp: 3200, d: 0.07, g: 0.5 });
        }
        s.noise({ t: 0.42, hp: [4500, 2000], d: 0.4, g: 0.5 });
      },
    }),
    sound('machine-death', 'Machine breaks down', 'It loses its beat for the first time.', 'idea: enemy dies', 'effect', {
      'Losing the beat': (s) => {
        for (const [i, t] of [0, 0.12, 0.27, 0.47, 0.74].entries()) s.tone({ t, type: 'square', f: [170 - i * 18, 70], lp: 1200, d: 0.09, g: 0.8 - i * 0.1 });
        s.noise({ t: 0.05, hp: [4500, 1200], d: 0.85, g: 0.45 });
      },
      'Boiler bursts': (s) => {
        s.ring({ f: 210, ratios: [1, 1.41, 2.2, 3.7], d: 0.4, g: 0.6 });
        s.noise({ bp: [3800, 900], q: 0.6, d: 0.5, g: 1 });
        for (const t of [0.4, 0.52, 0.7]) s.ring({ t, f: s.between(500, 1200), ratios: [1, 1.61], d: 0.14, g: 0.3 });
      },
    }),
  ]),
];

// Neon rooftops: slap bass, gated snare, electric piano. Swung.

/** Moves every second quarter of a beat late, so it swings. */
const swing = (at: number) => at + (Math.round(at * 4) % 2 ? 0.08 : 0);

const neon: Sound[] = [
  ...scenery(NEON, 48, {
    fight: {
      'Rooftop chase': (b) => {
        for (let bar = 0; bar < 12; bar++) {
          const at = bar * 4;
          const root = [0, 0, 3, 4, 5, 4][Math.floor(bar / 2)]!;
          b.pattern('x..x..x.x.x..x..', at, at + 4, 0.25, (t, _k, n) => slapBass(b, swing(t), 0.4, root + ([0, 0, 0, 7, 0, 0, 4][n % 7] ?? 0), 0.4));
          b.pattern('x..x..x.', at, at + 4, 0.5, (t) => b.kick(t, 0.8, 50));
          for (const t of [1, 3]) gatedSnare(b, at + t, 0.45);
          b.pattern('xoxo', at, at + 4, 0.25, (t, k) => b.hat(swing(t), 0.13 * k));
          for (const t of [0.5, 2.25]) [7, 9, 11].forEach((step, i) => electricPiano(b, swing(at + t), 0.6, root + step, 0.12, i * 0.4 - 0.4));
          if (bar % 4 === 3) [18, 17, 16, 14].forEach((step, i) => b.lead(at + i * 0.75, 0.7, step, 0.15, 3000));
        }
      },
      'Blue lights below': (b) => {
        for (let bar = 0; bar < 12; bar++) {
          const at = bar * 4;
          const root = [0, 2, 3, 0, 5, 4][Math.floor(bar / 2)]!;
          b.pattern('xxxxxxxx', at, at + 4, 0.5, (t, _k, n) => b.bass(t, 0.4, root + (n % 2 ? 7 : 0), 0.35, 800));
          b.pattern('x...', at, at + 4, 0.5, (t) => b.kick(t, 0.85, 50));
          gatedSnare(b, at + 1, 0.4);
          gatedSnare(b, at + 3, 0.5);
          b.pad(at, 4, [root + 7, root + 11], 0.13, 1900);
          b.lead(at, 1.8, bar % 2 ? 15 : 14, 0.15, 2400);
          b.lead(at + 2, 1.8, bar % 2 ? 13 : 16, 0.15, 2400);
        }
      },
    },
    calm: {
      'Rain on neon': (b) => {
        [[0, 9, 11, 13], [3, 9, 12, 14], [5, 11, 12, 14], [4, 10, 13, 15], [0, 9, 11, 16], [4, 8, 11, 13]].forEach(([root, ...chord], i) => {
          const at = i * 8;
          chord.forEach((step, n) => electricPiano(b, at + n * 0.12, 6, step, 0.2, n * 0.4 - 0.4));
          chord.slice(1).forEach((step, n) => electricPiano(b, at + 4.5 + n * 0.75, 2, step + 7, 0.1, 0.4));
          slapBass(b, at, 2, root!, 0.22);
          fingerSnap(b, at + 3, 0.4, 0.3);
          fingerSnap(b, at + 7, 0.4, -0.3);
          b.air(at, 9, { hp: 4000, g: 0.05 }, 'white');
        });
      },
      'Last train home': (b) => {
        for (let bar = 0; bar < 12; bar++) {
          const at = bar * 4;
          const root = [0, 3, 5][Math.floor(bar / 4)]!;
          [7, 9, 11, 13, 11, 9].forEach((step, i) => b.pluck(at + i * 0.66, root + step, 0.32, 2000, 1.5, i % 2 ? 0.5 : -0.5));
          b.play(at, 3.8, root + 7, { type: 'triangle', a: 0.1, h: 1, g: 0.22 });
          b.pattern('o.x.', at, at + 4, 1, (t, k) => b.s.noise({ t: t * b.beat, kind: 'pink', bp: 1100, d: 0.12, g: 0.4 * k }));
          if (bar % 2) b.lead(at, 3, [14, 16, 15, 13, 16, 14][(bar - 1) / 2]!, 0.08, 1300);
        }
      },
    },
    sneak: {
      'Fingers snap in the dark': (b) => {
        for (let bar = 0; bar < 12; bar++) {
          const at = bar * 4;
          for (const t of [1, 3]) fingerSnap(b, at + t, 0.6, t === 1 ? -0.5 : 0.5);
          for (const [t, step] of [[0, 0], [1.58, 0], [2.58, bar % 4 === 3 ? 6 : 2]] as const) b.play(at + t, 0.6, step + 7, { type: 'triangle', g: 0.5 });
          if (bar % 4 === 2) [11, 13].forEach((step) => electricPiano(b, at + 2, 2.5, step, 0.1));
        }
      },
      'Security cameras': (b) => {
        for (let bar = 0; bar < 12; bar++) {
          const at = bar * 4;
          b.s.tone({ t: at * b.beat, type: 'triangle', f: bar % 2 ? [330, 262] : [262, 330], lp: 900, d: 1.6, a: 0.2, h: 1, g: 0.18, pan: bar % 2 ? 0.6 : -0.6 });
          b.pattern('x..x..x.x..x.x..', at, at + 4, 0.25, (t) => b.play(swing(t), 0.2, 0, { type: 'sawtooth', lp: 650, g: 0.45 }));
          b.hat(at + 2, 0.12, 0.15);
        }
      },
    },
    air: {
      'City far below': (s) => {
        waves(s, [320, 420, 280, 380], { g: 1, q: 0.8, pan: 0.5 });
        for (const [t, f] of [[1.5, 392], [5.8, 330]] as const) s.tone({ t, type: 'triangle', f: [f, f * 0.94], d: 1.3, a: 0.4, h: 0.3, g: 0.12, hall: 0.6, pan: t > 5 ? 0.7 : -0.7 });
      },
      'Buzzing sign in the rain': (s) => {
        for (let i = 0; i < 5; i++) s.noise({ t: i * 2, kind: 'white', hp: 3300, d: 4, a: 2, g: 0.35, pan: i % 2 ? 0.5 : -0.5 });
        for (const [t, d] of [[0.5, 0.9], [1.6, 0.12], [1.9, 2], [6.2, 0.3], [6.7, 1.6]] as const) s.tone({ t, type: 'square', f: 120, bp: 1100, q: 1, d, a: 0.01, h: d * 0.8, g: 0.22 });
      },
    },
    door: {
      'Buzz and click': (s) => {
        s.tone({ type: 'square', f: 110, lp: 2600, d: 0.42, a: 0.005, h: 0.36, g: 0.4 });
        s.noise({ t: 0.45, bp: 1900, q: 2, d: 0.04, g: 1 });
        s.tone({ t: 0.46, type: 'triangle', f: [320, 180], d: 0.09, g: 0.7 });
      },
      'Key card': (s) => {
        s.tone({ f: 1175, d: 0.08, h: 0.05, g: 0.4 });
        s.tone({ t: 0.1, f: 1568, d: 0.12, h: 0.07, g: 0.4 });
        s.noise({ t: 0.28, kind: 'pink', bp: [700, 1500, 900], q: 1.5, d: 0.4, a: 0.1, g: 1 });
        s.thud({ t: 0.66, f: 120, d: 0.12, g: 0.5 });
      },
    },
    step: {
      'Wet concrete': (s) => s.strike(s.world.floor),
      'Tin roof': (s) => {
        s.tone({ type: 'triangle', f: [290, 230], d: 0.08, g: 0.7 });
        s.noise({ bp: 1300, q: 4, d: 0.09, trem: [60, 0.8], g: 0.7 });
      },
    },
  }),
  ...creature(NEON, 'Gang', [
    sound('gang-step', 'Gang member runs', 'Light trainers.', 'idea: enemy moves', 'step', {
      'Light trainers': (s) => {
        s.noise({ kind: 'pink', bp: 1900, q: 1.2, d: 0.05, g: 1 });
        s.tone({ f: [210, 130], d: 0.05, g: 0.4 });
      },
      'Squeaking soles': (s) => {
        s.tone({ f: [1500, 2100], d: 0.05, a: 0.015, g: 0.25 });
        s.noise({ t: 0.03, kind: 'pink', bp: 900, d: 0.06, g: 1 });
      },
    }),
    sound('gang-attack', 'Gang attacks', 'A snap of the fingers, then a hit.', 'idea: enemy attacks', 'effect', {
      'Snap, then bat': (s) => {
        s.noise({ bp: 2300, q: 2.2, d: 0.05, g: 1 });
        s.noise({ t: 0.16, bp: [500, 1500], q: 1.5, d: 0.15, a: 0.11, g: 0.7 });
        s.tone({ t: 0.31, type: 'triangle', f: [540, 410], bend: 0.02, d: 0.14, g: 0.9 });
        s.noise({ t: 0.31, kind: 'pink', bp: 1200, d: 0.07, g: 1.2 });
      },
      'Whistle and rush': (s) => {
        s.tone({ f: [1500, 2300, 1700], d: 0.26, a: 0.03, g: 0.4 });
        for (const t of [0.24, 0.32, 0.4]) s.noise({ t, kind: 'pink', bp: 1500, d: 0.05, g: 1 });
        s.thud({ t: 0.48, f: 130, d: 0.14, g: 0.8, slap: 2000 });
      },
    }),
    sound('gang-death', 'Gang member is out', 'The whistle dies.', 'idea: enemy dies', 'effect', {
      'Falling whistle': (s) => {
        s.tone({ f: [2000, 700], d: 0.5, a: 0.02, vib: [8, 40], g: 0.4 });
        s.thud({ t: 0.42, f: 100, d: 0.2, g: 0.7, slap: 900 });
      },
      'Last snap': (s) => {
        s.growl({ f: [190, 120], throat: [[700, 1, 4], [1200, 0.6, 5]], breath: 0.4, d: 0.24, g: 1.2 });
        s.thud({ t: 0.2, f: 95, d: 0.18, g: 0.6, slap: 1000 });
        s.noise({ t: 0.6, bp: 2000, q: 2.2, d: 0.05, g: 0.6 });
      },
    }),
  ]),
  ...creature(NEON, 'Drone', [
    sound('drone-move', 'Drone flies', 'The whirr rises as it moves.', 'idea: enemy moves', 'quiet', {
      'Four thin rotors': (s) => {
        for (const f of [410, 419, 433, 446]) s.tone({ type: 'sawtooth', f: [f, f * 1.35, f * 1.05], lp: 2600, d: 0.55, a: 0.12, h: 0.15, g: 0.2 });
      },
      'Tiny helicopter': (s) => {
        s.noise({ bp: [1700, 2600, 1900], q: 3, d: 0.55, a: 0.12, h: 0.15, trem: [57, 0.95], g: 1 });
        for (const f of [220, 227]) s.tone({ type: 'square', f: [f, f * 1.3, f], lp: 1500, d: 0.55, a: 0.1, h: 0.15, g: 0.2 });
      },
    }),
    sound('drone-attack', 'Drone zaps', 'It dips, then fires.', 'idea: enemy attacks', 'effect', {
      'Dip and zap': (s) => {
        for (const f of [640, 655]) s.tone({ type: 'sawtooth', f: [f, f * 0.6], lp: 2600, d: 0.22, a: 0.03, g: 0.3 });
        s.tone({ t: 0.22, type: 'square', f: [2600, 500], lp: 6000, d: 0.12, g: 0.5 });
        s.noise({ t: 0.22, kind: 'crackle', hp: 3000, d: 0.3, g: 2 });
      },
      'Lock and pulse': (s) => {
        for (const t of [0, 0.09, 0.16]) s.tone({ t, f: 1975, d: 0.035, g: 0.35 });
        for (const t of [0.26, 0.36]) s.tone({ t, type: 'sawtooth', f: [900, 210], bend: 0.05, lp: 4000, d: 0.11, g: 0.6 });
      },
    }),
    sound('drone-death', 'Drone crashes', 'The rotors stall.', 'idea: enemy dies', 'effect', {
      'Stall and shatter': (s) => {
        for (const f of [460, 473, 490]) s.tone({ type: 'sawtooth', f: [f, f * 1.2, f * 0.25], lp: 2400, d: 0.55, a: 0.02, h: 0.2, vib: [13, 60], g: 0.25 });
        s.noise({ t: 0.52, bp: [3500, 1300], q: 0.8, d: 0.12, g: 1 });
        for (let i = 0; i < 4; i++) s.tone({ t: 0.56 + i * 0.07, type: 'triangle', f: s.between(900, 1700), d: 0.05, g: 0.4 });
      },
      'Error tone': (s) => {
        s.tone({ type: 'square', f: [880, 830, 220], lp: 3000, d: 0.6, h: 0.2, trem: [15, 0.8], g: 0.4 });
        s.thud({ t: 0.6, f: 120, d: 0.14, g: 0.7, slap: 2600 });
      },
    }),
  ]),
];

const intro = 'Start one piece of music while another plays to hear them change over in time.';

export const worlds: Omit<Group, 'idea'>[] = [
  { id: 'world-ship', name: 'World: Derelict ship', intro: 'The rest of this world is already in the lists above.', sounds: ship },
  { id: 'world-mine', name: 'World: Frozen mine', intro, sounds: mine },
  { id: 'world-castle', name: 'World: Haunted castle', intro, sounds: castle },
  { id: 'world-jungle', name: 'World: Jungle temple', intro, sounds: jungle },
  { id: 'world-forge', name: 'World: Volcano forge', intro, sounds: forge },
  { id: 'world-neon', name: 'World: Neon rooftops', intro, sounds: neon },
];
