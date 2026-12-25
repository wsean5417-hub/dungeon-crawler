import { sound, type Group } from '../types';

export const rooms: Group = {
  id: 'rooms',
  name: 'Rooms and menus',
  sounds: [
    sound('your-turn', 'Your turn', 'The enemies are done.', 'round', 'quiet', {
      'Low double knock': (s) => {
        s.tone({ type: 'triangle', f: 196, d: 0.2, g: 0.6 });
        s.tone({ t: 0.13, type: 'triangle', f: 294, d: 0.4, g: 0.7, wet: 0.2 });
        s.noise({ kind: 'pink', bp: 900, d: 0.03, g: 0.3 });
      },
      'Console wake-up': (s) => {
        s.tone({ type: 'square', f: 587, lp: 2400, d: 0.1, h: 0.05, g: 0.25 });
        s.tone({ t: 0.1, type: 'square', f: 880, lp: 3000, d: 0.3, h: 0.08, g: 0.25, wet: 0.3 });
      },
      'Soft bell': (s) => s.tone({ f: 740, d: 0.8, fm: [2.76, 0.9, 0.25], g: 0.5, hall: 0.2 }),
    }, { fixed: true }),
    sound('enemy-turn', 'Enemy turn', 'Your turn is over.', 'enemyPhase', 'quiet', {
      'Dark drum': (s) => {
        s.thud({ f: 58, d: 0.35, g: 0.9, slap: 350, wet: 0.3 });
        s.tone({ type: 'sawtooth', f: [98, 92], lp: 500, d: 0.6, a: 0.03, g: 0.4 });
      },
      'Falling signal': (s) => {
        s.tone({ type: 'square', f: 440, lp: 1800, d: 0.12, h: 0.05, g: 0.3 });
        s.tone({ t: 0.12, type: 'square', f: 311, lp: 1500, d: 0.35, h: 0.08, g: 0.3, wet: 0.3 });
      },
      'Muted gong': (s) => s.ring({ f: 146, ratios: [1, 1.48, 2.21, 2.93], d: 0.95, a: 0.012, g: 0.4 }),
    }, { fixed: true }),
    sound('press', 'Button press', 'Any button or tile you press.', 'main.ts: any click that does something', 'menu', {
      'Solid switch': (s) => {
        s.noise({ bp: 1700, q: 2, d: 0.025, g: 0.8 });
        s.tone({ f: [320, 190], d: 0.05, g: 0.5 });
      },
      'Soft blip': (s) => s.tone({ f: [660, 700], d: 0.08, a: 0.004, g: 0.5 }),
      'Tiny tick': (s) => {
        s.tone({ type: 'triangle', f: [1900, 1200], d: 0.03, g: 0.5 });
        s.noise({ hp: 4000, d: 0.012, g: 0.3 });
      },
    }, { fixed: true }),
    sound('invalid', 'Not allowed', 'You press something you cannot do.', 'main.ts: applyAction returns ok false', 'menu', {
      'Dead thunk': (s) => {
        s.tone({ type: 'triangle', f: [170, 110], d: 0.13, g: 0.9 });
        s.noise({ kind: 'pink', bp: 650, d: 0.08, g: 1.5 });
      },
      'Low buzz': (s) => {
        for (const t of [0, 0.11]) s.tone({ t, type: 'square', f: 131, lp: 1100, d: 0.09, h: 0.05, g: 0.4 });
      },
      'Falling boop': (s) => s.tone({ f: [440, 262], bend: 0.12, d: 0.2, h: 0.04, g: 0.5 }),
    }, { fixed: true }),
    sound('undo', 'Undo', 'You take a move back.', 'undo', 'menu', {
      'Rewind swish': (s) => s.noise({ kind: 'pink', bp: [600, 2600], q: 2.5, d: 0.24, a: 0.18, g: 1 }),
      'Tape flutter': (s) => s.tone({ type: 'sawtooth', f: [240, 900], lp: 2400, d: 0.2, a: 0.13, trem: [38, 0.9], g: 0.4 }),
      'Backwards blips': (s) => {
        s.tone({ f: 780, d: 0.09, a: 0.04, g: 0.4 });
        s.tone({ t: 0.09, f: 585, d: 0.13, a: 0.05, g: 0.45 });
      },
    }, { fixed: true }),
    sound('end-ask', 'End turn asks again', 'You press End turn with actions left.', 'main.ts: endTurn, first press', 'menu', {
      'Two dull knocks': (s) => {
        for (const t of [0, 0.15]) {
          s.tone({ t, type: 'triangle', f: [330, 262], bend: 0.03, d: 0.11, g: 0.7 });
          s.noise({ t, kind: 'pink', bp: 800, d: 0.04, g: 0.5 });
        }
      },
      'Question beeps': (s) => {
        s.tone({ type: 'square', f: 494, lp: 2000, d: 0.09, h: 0.04, g: 0.3 });
        s.tone({ t: 0.12, type: 'square', f: [554, 740], bend: 0.13, lp: 2400, d: 0.24, h: 0.08, g: 0.3 });
      },
      'Held chime': (s) => {
        s.tone({ f: 622, d: 0.42, fm: [2, 0.5, 0.1], g: 0.35 });
        s.tone({ f: 698, d: 0.42, fm: [2, 0.5, 0.1], g: 0.3 });
      },
    }, { fixed: true }),
    sound('door', 'Door opens', 'The way out unlocks.', 'cleared (view.openDoor)', 'effect', {
      'Heavy airlock': (s) => {
        s.strike(s.world.wall, { size: 0.6, g: 0.7 });
        s.noise({ t: 0.08, bp: [4500, 1500], q: 0.8, d: 0.5, a: 0.04, g: 0.5 });
        s.noise({ t: 0.2, kind: 'pink', bp: [180, 330], q: 2, d: 0.55, a: 0.2, h: 0.15, g: 1.3 });
        s.strike(s.world.wall, { t: 0.7, size: 0.5, g: 0.8, wet: 0.2 });
      },
      'Powered slide': (s) => {
        s.tone({ type: 'sawtooth', f: [90, 240, 200], lp: [500, 2200, 1300], d: 0.6, a: 0.12, h: 0.25, g: 0.35 });
        s.noise({ bp: [1200, 3000], q: 1.2, d: 0.55, a: 0.2, g: 0.35 });
        s.tone({ t: 0.56, f: [220, 100], d: 0.14, g: 0.8 });
      },
      'Quick swish': (s) => {
        s.noise({ bp: [900, 5200], q: 1.4, d: 0.24, a: 0.1, g: 0.8 });
        s.tone({ t: 0.18, type: 'triangle', f: [500, 260], d: 0.09, g: 0.4 });
      },
    }),
    sound('drop', 'Med cell drops', 'A fallen alien leaves a med cell.', 'drop', 'effect', {
      'Metal bounce': (s) => {
        for (const [t, g] of [[0, 0.5], [0.13, 0.3], [0.21, 0.18], [0.26, 0.1]] as const) s.ring({ t, f: 910, ratios: [1, 2.42], d: 0.14, g });
      },
      'Humming cell': (s) => {
        s.tone({ f: [262, 392], bend: 0.15, d: 0.55, a: 0.08, vib: [9, 30], g: 0.4, wet: 0.2 });
        s.tone({ f: [524, 784], bend: 0.15, d: 0.4, a: 0.08, g: 0.15 });
      },
      'Glass clink': (s) => {
        s.tone({ f: 2093, d: 0.35, fm: [1.41, 0.7, 0.05], g: 0.35, wet: 0.2 });
        s.tone({ t: 0.09, f: 2637, d: 0.35, fm: [1.41, 0.7, 0.05], g: 0.25, wet: 0.2 });
      },
    }),
    sound('cleared', 'Room cleared', 'The last enemy falls.', 'cleared', 'sting', {
      'Deep relief': (s) => {
        s.thud({ f: 50, d: 0.5, g: 0.8, wet: 0.4 });
        for (const [i, f] of [147, 220, 294, 370].entries()) s.tone({ t: i * 0.05, type: 'sawtooth', f, lp: [500, 1500, 400], d: 2, a: 0.12, h: 0.3, g: 0.2, hall: 0.4 });
      },
      'Systems green': (s) => {
        [440, 587, 740, 880].forEach((f, i) => s.tone({ t: i * 0.11, type: 'square', f, lp: 2800, d: i === 3 ? 0.5 : 0.12, h: 0.06, g: 0.22, wet: 0.3 }));
      },
      'Rising bells': (s) => {
        [587, 740, 880, 1175].forEach((f, i) => s.tone({ t: i * 0.13, f, d: 1.2, fm: [2.01, 1, 0.3], g: 0.3, hall: 0.25 }));
      },
    }, { fixed: true }),
    sound('run-start', 'Run starts', 'You start a new run.', 'main.ts: play-run', 'sting', {
      'Engines on': (s) => {
        s.tone({ type: 'sawtooth', f: [37, 73.4], bend: 1, lp: [150, 1400, 300], d: 2.1, a: 1, h: 0.2, g: 0.6, drive: 1.5 });
        s.thud({ t: 1, f: 52, d: 0.6, g: 1, slap: 1200, wet: 0.4 });
        s.tone({ t: 1, type: 'sawtooth', f: 146.8, lp: [2400, 300], d: 1.2, g: 0.35, hall: 0.4 });
      },
      'Launch sequence': (s) => {
        for (const t of [0, 0.25, 0.5]) s.tone({ t, type: 'square', f: 440, lp: 2400, d: 0.1, h: 0.05, g: 0.25 });
        s.tone({ t: 0.75, type: 'square', f: 880, lp: 3200, d: 0.9, h: 0.2, g: 0.28, hall: 0.3 });
        s.noise({ t: 0.75, bp: [500, 3000], q: 1, d: 0.8, a: 0.3, g: 0.3 });
      },
      'Call to adventure': (s) => {
        for (const [t, f, d] of [[0, 294, 0.3], [0.2, 440, 0.3], [0.4, 587, 1.3]] as const) {
          s.tone({ t, type: 'sawtooth', f, lp: [800, 2600, 700], d, a: 0.03, h: d * 0.3, g: 0.25, hall: 0.3 });
          s.tone({ t, type: 'triangle', f: f / 2, d, a: 0.02, h: d * 0.3, g: 0.35 });
        }
      },
    }, { fixed: true }),
    sound('life-lost', 'Life lost', 'You went down but have lives left.', 'lost, with lives left', 'sting', {
      'Hollow toll': (s) => {
        s.ring({ f: 110, ratios: [1, 2, 2.4, 3.01, 4.2], d: 2.2, g: 0.4, hall: 0.3 });
        s.thud({ f: 48, d: 0.4, g: 0.7, slap: 400 });
      },
      'System restart': (s) => {
        s.tone({ type: 'sawtooth', f: [440, 55], lp: [2500, 200], bend: 0.6, d: 0.7, h: 0.2, g: 0.4 });
        s.tone({ t: 0.95, type: 'square', f: 294, lp: 1800, d: 0.12, h: 0.06, g: 0.25 });
        s.tone({ t: 1.12, type: 'square', f: 440, lp: 2200, d: 0.45, h: 0.12, g: 0.25, wet: 0.3 });
      },
      'Falling notes': (s) => {
        [587, 466, 392, 294].forEach((f, i) => s.tone({ t: i * 0.19, type: 'triangle', f, d: i === 3 ? 1.3 : 0.4, g: 0.45, hall: 0.25 }));
      },
    }, { fixed: true }),
    sound('run-over', 'Run over', 'The last life is gone.', 'lost, with no lives left', 'sting', {
      'Into the dark': (s) => {
        for (const f of [73.4, 87.3, 110, 116.5]) s.tone({ type: 'sawtooth', f: [f, f * 0.94], lp: [1600, 180], d: 2.7, a: 0.05, h: 0.8, g: 0.3, hall: 0.4 });
        s.thud({ f: 40, d: 0.8, g: 1, slap: 900, wet: 0.4 });
      },
      'Signal lost': (s) => {
        s.tone({ type: 'square', f: 587, lp: 2200, d: 0.8, h: 0.4, trem: [16, 1], g: 0.25 });
        s.tone({ t: 0.7, type: 'square', f: [587, 73], lp: 1600, d: 1.1, h: 0.4, g: 0.25 });
        s.noise({ t: 1.3, bp: 1700, q: 0.8, d: 1.1, a: 0.3, h: 0.3, g: 0.3, trem: [27, 0.6] });
      },
      'Slow farewell': (s) => {
        for (const [t, f] of [[0, 440], [0.4, 392], [0.8, 349], [1.25, 294]] as const) {
          s.tone({ t, f, d: 1.5, a: 0.02, fm: [1, 0.8, 0.5], g: 0.35, hall: 0.3 });
          if (t > 1) s.tone({ t, f: f / 2, d: 1.6, a: 0.03, g: 0.4 });
        }
      },
    }, { fixed: true }),
    sound('run-won', 'Run won', 'You cleared the whole run.', 'main.ts: the last room is cleared', 'sting', {
      'Triumphant brass': (s) => {
        for (const [t, notes, d] of [[0, [294, 440], 0.35], [0.3, [330, 494], 0.35], [0.6, [294, 370, 440, 587], 2.1]] as const) {
          for (const f of notes) s.tone({ t, type: 'sawtooth', f, lp: [900, 3200, 800], d, a: 0.03, h: d * 0.35, g: 0.17, hall: 0.3 });
          s.thud({ t, f: 60, d: 0.4, g: 0.7, slap: 1200 });
        }
      },
      'Bright circuits': (s) => {
        [294, 440, 587, 740, 880, 1175, 1480].forEach((f, i) => s.tone({ t: i * 0.09, type: 'square', f, lp: 3600, d: i === 6 ? 1.4 : 0.16, h: 0.05, g: 0.2, hall: 0.25 }));
        s.tone({ t: 0.54, type: 'sawtooth', f: 147, lp: [2000, 400], d: 1.5, g: 0.3 });
      },
      'Bell celebration': (s) => {
        [587, 880, 740, 1175, 988, 1480].forEach((f, i) => s.tone({ t: i * 0.15, f, d: 1.4, fm: [3.5, 0.9, 0.2], g: 0.28, hall: 0.25 }));
        for (const f of [147, 220]) s.tone({ t: 0.75, type: 'triangle', f, d: 1.8, a: 0.05, g: 0.35 });
      },
    }, { fixed: true }),
  ],
};
