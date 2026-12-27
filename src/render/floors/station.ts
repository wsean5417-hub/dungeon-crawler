/** The floors of the space station. The first six are the oldest; new ones go at the end, as rooms ask for them by number. */
import type { Floor, Ground } from '../ground';
import { blobs, bolts, blotches, fill, groove, SIZE, specks, stripes } from '../pens';


export const ground: Ground = { light: ['#8b8272', 0.95], dark: ['#15130f', 0.5], trim: ['#43494c', 0.45, 0.7] };

export const floors: Floor[] = [
  {
    name: 'Deck plates', metal: 0.75, stuff: 'metal', plates: 0.55, seam: 0.8, beside: [2, 6, 7, 1],
    draw: (c, h, r) => {
      fill(c, '#4f5559'); fill(h, '#808080'); fill(r, '#8a8a8a');
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) for (const [pen, col] of [[c, '#666d71'], [h, '#d8d8d8'], [r, '#5c5c5c']] as const) {
        pen.save(); pen.translate(32 + x * 27.5, 32 + y * 27.5); pen.rotate((x + y) % 2 ? 0.785 : -0.785);
        pen.fillStyle = col; pen.beginPath(); pen.ellipse(0, 0, 10, 3.2, 0, 0, 7); pen.fill(); pen.restore();
      }
      bolts(c, h);
    },
  },
  {
    name: 'Grating', metal: 0.8, stuff: 'metal', seam: 0.5, small: ['wall', 'path', 'spots'], fixed: true,
    draw: (c, h, r) => {
      fill(c, '#0c0f10'); fill(h, '#101010'); fill(r, '#d0d0d0');
      for (const [pen, col, dark] of [[c, '#7b8387', '#596064'], [h, '#d0d0d0', '#a0a0a0'], [r, '#606060', '#707070']] as const) {
        pen.fillStyle = dark; for (let i = 0; i < 5; i++) pen.fillRect(0, 22 + i * 51, SIZE, 7);
        pen.fillStyle = col; for (let i = 0; i < 13; i++) pen.fillRect(4 + i * 20, 0, 7, SIZE);
        pen.strokeStyle = col; pen.lineWidth = 20; pen.strokeRect(0, 0, SIZE, SIZE);
      }
    },
  },
  {
    name: 'Rubber studs', metal: 0, stuff: 'cloth', seam: 0.55, beside: [6, 0, 11],
    draw: (c, h, r) => {
      fill(c, '#33373a'); fill(h, '#707070'); fill(r, '#c8c8c8');
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) for (const [pen, col] of [[c, '#454a4e'], [h, '#d0d0d0'], [r, '#9a9a9a']] as const) {
        pen.fillStyle = col; pen.beginPath(); pen.arc(26 + x * 41, 26 + y * 41, 13, 0, 7); pen.fill();
      }
    },
  },
  {
    name: 'Concrete', metal: 0, stuff: 'stone', seamless: true, plates: 0.8, seam: 0.75, beside: [8, 7, 0],
    draw: (c, h, r, roll) => {
      fill(c, '#5d5b56'); fill(h, '#909090'); fill(r, '#e0e0e0');
      for (let i = 0; i < 900; i++) {
        const [x, y, s] = [roll(SIZE), roll(SIZE), 0.5 + roll(20) / 10];
        const dark = roll(2);
        c.fillStyle = dark ? 'rgba(40,38,34,.28)' : 'rgba(210,205,190,.2)'; c.fillRect(x, y, s, s);
        h.fillStyle = dark ? 'rgba(0,0,0,.4)' : 'rgba(255,255,255,.2)'; h.fillRect(x, y, s, s);
      }
      for (const [pen, col] of [[c, 'rgba(25,23,20,.75)'], [h, '#202020']] as const) {
        pen.strokeStyle = col; pen.lineWidth = 1.6; pen.beginPath(); pen.moveTo(0, 90);
        for (const [x, y] of [[40, 104], [70, 92], [108, 128], [150, 120], [176, 160], [216, 158], [256, 186]] as const) pen.lineTo(x, y);
        pen.stroke();
      }
    },
  },
  {
    name: 'White tiles', metal: 0.05, stuff: 'tile', seam: 0.4, beside: [11, 2, 7],
    draw: (c, h, r) => {
      fill(c, '#33393a'); fill(h, '#404040'); fill(r, '#d0d0d0');
      for (const [pen, col] of [[c, '#8d9391'], [h, '#d0d0d0'], [r, '#484848']] as const) {
        pen.fillStyle = col;
        for (const x of [0, 1]) for (const y of [0, 1]) { pen.beginPath(); pen.roundRect(4 + x * 126, 4 + y * 126, 121, 121, 6); pen.fill(); }
      }
    },
  },
  {
    name: 'Rusted plates', metal: 0.4, stuff: 'metal', seam: 0.7, small: ['wall'], fixed: true,
    draw: (c, h, r, roll) => {
      fill(c, '#4c3b30'); fill(h, '#808080'); fill(r, '#d8d8d8');
      c.save(); c.beginPath(); c.rect(12, 212, 232, 26); c.clip(); c.lineWidth = 15;
      for (let i = -1; i < 9; i++) { c.strokeStyle = 'rgba(176,132,38,.75)'; c.beginPath(); c.moveTo(i * 32, 244); c.lineTo(i * 32 + 34, 206); c.stroke(); }
      c.restore();
      for (let i = 0; i < 70; i++) {
        const [x, y, s] = [roll(SIZE), roll(SIZE), 6 + roll(38)];
        const g = c.createRadialGradient(x, y, 0, x, y, s);
        g.addColorStop(0, ['rgba(126,58,22,.5)', 'rgba(50,28,18,.5)', 'rgba(150,84,36,.38)'][roll(3)]!); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(x - s, y - s, 2 * s, 2 * s);
        h.fillStyle = `rgba(${roll(2) ? '255,255,255' : '0,0,0'},.1)`; h.beginPath(); h.arc(x, y, s * 0.5, 0, 7); h.fill();
      }
      bolts(c, h);
    },
  },
  // Large panels of brushed metal.
  { name: 'Smooth plates', metal: 0.7, stuff: 'metal', plates: 0.85, seam: 0.8, beside: [0, 1, 7, 2], draw: (c, h, r, roll) => { fill(c, '#585e62'); fill(h, '#a0a0a0'); fill(r, '#787878'); for (let i = 0; i < 130; i++) { const y = roll(SIZE); c.fillStyle = roll(2) ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.07)'; c.fillRect(0, y, SIZE, 1 + roll(3)); r.fillStyle = roll(2) ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.08)'; r.fillRect(0, y, SIZE, 1 + roll(3)); } blotches(c, r, roll, 3, ['rgba(20,22,24,.2)'], 30, 90); } },
  // Pale panels with a line round them and a screw in each corner.
  { name: 'Hull panels', metal: 0.35, stuff: 'metal', seam: 0.7, beside: [6, 3, 1], draw: (c, h, r, roll) => { fill(c, '#767c7e'); fill(h, '#a0a0a0'); fill(r, '#9a9a9a'); blotches(c, r, roll, 6, ['rgba(40,42,44,.2)', 'rgba(170,175,175,.12)'], 24, 80); groove(c, h, 26, 3, 14); specks(c, h, roll, 160); for (const x of [13, 243]) for (const y of [13, 243]) for (const [pen, col] of [[c, '#3c4144'], [h, '#404040']] as const) { pen.fillStyle = col; pen.beginPath(); pen.arc(x, y, 3.6, 0, 7); pen.fill(); } } },
  // Painted long ago, and walked bare since.
  { name: 'Worn paint', metal: 0.45, stuff: 'metal', plates: 0.6, seam: 0.7, beside: [3, 0, 1], draw: (c, h, r, roll) => { fill(c, '#4d5a55'); fill(h, '#909090'); fill(r, '#a8a8a8'); blotches(c, h, roll, 5, ['rgba(38,46,44,.35)', 'rgba(98,110,102,.2)'], 24, 80); for (let i = 0; i < 26; i++) { const [x, y] = [roll(SIZE), roll(SIZE)]; for (let n = 0; n < 9; n++) { const [dx, dy, s] = [roll(34) - 17, roll(26) - 13, 1 + roll(5)]; for (const [pen, col] of [[c, '#6b7072'], [h, '#686868'], [r, '#5a5a5a']] as const) { pen.fillStyle = col; pen.fillRect(x + dx, y + dy, s * 1.6, s); } } } specks(c, h, roll, 300); } },
  // Cables under slats.
  { name: 'Cable trench', metal: 0.5, stuff: 'metal', fixed: true, seam: 0.4, small: ['path', 'wall'], draw: (c, h, r) => { fill(c, '#0b0d0e'); fill(h, '#141414'); fill(r, '#d0d0d0'); [['#3a3f42', 40, 16], ['#6a3a22', 70, 9], ['#2f4a55', 92, 11], ['#403f3c', 128, 20], ['#5c5330', 160, 9], ['#33383b', 190, 18]].forEach(([col, y, w]) => { for (const [pen, one] of [[c, col as string], [h, '#6a6a6a'], [r, '#707070']] as const) { pen.fillStyle = one; pen.fillRect(0, y as number, SIZE, w as number); } c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(0, (y as number) + 2, SIZE, 2); }); for (const x of [0, 128]) for (const [pen, col] of [[c, '#5d6468'], [h, '#d0d0d0'], [r, '#666666']] as const) { pen.fillStyle = col; pen.fillRect(x + 44, 0, 40, SIZE); } for (const y of [0, 228]) for (const [pen, col] of [[c, '#565d61'], [h, '#c8c8c8'], [r, '#686868']] as const) { pen.fillStyle = col; pen.fillRect(0, y, SIZE, 28); } } },
  // Slanting stripes, half worn off: for in front of doors.
  { name: 'Hazard stripes', metal: 0.4, stuff: 'metal', fixed: true, seam: 0.6, small: ['door'], draw: (c, h, r, roll) => { fill(c, '#35383a'); fill(h, '#909090'); fill(r, '#9a9a9a'); stripes([[c, '#8d6c25'], [r, '#8a8a8a']], 4, 0.5); for (let i = 0; i < 420; i++) { c.fillStyle = 'rgba(56,58,59,.5)'; c.fillRect(roll(SIZE), roll(SIZE), 2 + roll(20), 1 + roll(4)); } blotches(c, r, roll, 6, ['rgba(30,28,26,.45)', 'rgba(52,54,56,.5)'], 24, 74); specks(c, h, roll, 300); } },
  { name: 'Scuffed lino', metal: 0, stuff: 'cloth', seamless: true, plates: 0.9, seam: 0.5, beside: [4, 2, 6], draw: (c, h, r, roll) => { fill(c, '#4a5560'); fill(h, '#a0a0a0'); fill(r, '#7c7c7c'); blotches(c, r, roll, 9, ['rgba(92,106,118,.18)', 'rgba(24,30,36,.2)'], 20, 90); blobs([[c, 'rgba(116,130,142,.35)']], roll, 160, 2.4, 0.5); blobs([[c, 'rgba(22,27,32,.4)']], roll, 160, 2.4, 0.5); } },
  { name: 'Drain channel', metal: 0.6, stuff: 'metal', fixed: true, seam: 0.4, small: ['wall'], draw: (c, h, r, roll) => { fill(c, '#54524e'); fill(h, '#909090'); fill(r, '#d8d8d8'); specks(c, h, roll, 500); for (const [pen, col] of [[c, '#0b0d0d'], [h, '#101010'], [r, '#c0c0c0']] as const) { pen.fillStyle = col; pen.fillRect(0, 82, SIZE, 92); } for (const [pen, col] of [[c, '#6b7276'], [h, '#c8c8c8'], [r, '#606060']] as const) { pen.fillStyle = col; for (let i = 0; i < 8; i++) pen.fillRect(i * 32 + 8, 82, 17, 92); pen.fillRect(0, 76, SIZE, 9); pen.fillRect(0, 171, SIZE, 9); } blotches(c, r, roll, 5, ['rgba(24,22,18,.4)'], 18, 60); } },
];
