/** The floors of the neon city. The first six are the oldest; new ones go at the end, as rooms ask for them by number. */
import type { Floor, Ground } from '../ground';
import { bars, blobs, blotches, cracks, fill, pebbles, planks, type Pen, SIZE, specks, stripes, weave } from '../pens';

const squares = (pen: Pen, colors: string[]) => { colors.forEach((color, i) => { const [x, y] = [(i % 2) * 128, Math.floor(i / 2) * 128]; const g = pen.createRadialGradient(x + 64, y + 64, 8, x + 64, y + 64, 84); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,.25)'); pen.fillStyle = g; pen.beginPath(); pen.roundRect(x + 7, y + 7, 114, 114, 8); pen.fill(); }); };
function lines(pen: Pen, color: string) {
  pen.strokeStyle = color; pen.lineWidth = 3;
  for (const i of [0, 64, 128, 192, 256]) { pen.beginPath(); pen.moveTo(i, 0); pen.lineTo(i, SIZE); pen.moveTo(0, i); pen.lineTo(SIZE, i); pen.stroke(); }
}

export const ground: Ground = { light: ['#6a6478', 0.95], dark: ['#0a0810', 0.42], trim: ['#5d5a6a', 0.3, 0.8] };

export const floors: Floor[] = [
  {
    name: 'Dance floor', metal: 0.1, stuff: 'tile', seam: 0.6, small: ['middle'], tint: (x, y) => ['#ff5fa8', '#5fd0ff', '#a06bff', '#ff9a5f'][(x + y * 2 + (x * y) % 3) % 4]!,
    draw: (c, h, r) => { fill(c, '#0b0a10'); fill(h, '#505050'); fill(r, '#585858'); squares(c, Array(4).fill('#4a4a55')); squares(h, Array(4).fill('#d0d0d0')); },
    shine: (e) => squares(e, ['#4a4a4a', '#1c1c1c', '#222222', '#3a3a3a']),
  },
  { name: 'Roof gravel', metal: 0, stuff: 'ground', soft: true, seam: 0.4, beside: [7, 6, 5], draw: (c, h, r, roll) => { fill(c, '#34323b'); fill(h, '#707070'); fill(r, '#f0f0f0'); for (const col of ['#45434d', '#2a2831', '#54515c', '#3a3742']) blobs([[c, col], [h, 'rgba(255,255,255,.35)']], roll, 130, 5, 0.75); blotches(c, r, roll, 3, ['rgba(12,11,18,.6)'], 26, 70); } },
  { name: 'Diner tiles', metal: 0.05, stuff: 'tile', seam: 0.4, small: ['half', 'middle'], tint: (x, y) => ((x + y) % 2 ? '#8d8894' : '#2a2433'), draw: (c, h, r, roll) => { fill(c, '#e8e4ee'); fill(h, '#b0b0b0'); fill(r, '#3c3c3c'); blotches(c, r, roll, 5, ['rgba(60,50,70,.25)'], 20, 60); cracks([[c, 'rgba(40,34,50,.35)']], roll, 1, 1.2); } },
  {
    name: 'Laser grid', metal: 0.2, stuff: 'tile', seam: 0.3, small: ['middle', 'wall'], fixed: true,
    draw: (c, h, r) => { fill(c, '#0f0b1c'); fill(h, '#808080'); fill(r, '#4a4a4a'); lines(c, '#3a1c5a'); },
    shine: (e) => lines(e, '#7a1f86'),
  },
  { name: 'Club carpet', metal: 0, stuff: 'cloth', seam: 0.25, small: ['middle'], draw: (c, h, r, roll) => { fill(c, '#251d3a'); fill(h, '#909090'); fill(r, '#fafafa'); for (const col of ['#8a2a62', '#23708a', '#8a7a2a', '#5a2f8a']) { c.strokeStyle = c.fillStyle = col; c.lineWidth = 5; for (let i = 0; i < 4; i++) { const [x, y, a] = [20 + roll(216), 20 + roll(216), roll(6)]; c.beginPath(); if (i % 3 === 0) c.arc(x, y, 13, 0, 7); else if (i % 3 === 1) { c.moveTo(x - 18, y); c.lineTo(x - 6, y - 12); c.lineTo(x + 6, y + 6); c.lineTo(x + 18, y - 8); } else c.arc(x, y, 12, a, a + 3.2); c.stroke(); } } specks(c, h, roll, 1500, 'rgba(0,0,0,.3)', 'rgba(255,255,255,.05)'); } },
  { name: 'Pool deck', metal: 0, stuff: 'wood', seam: 0.3, beside: [6, 9, 7], fixed: true, draw: (c, h, r, roll, base) => { planks(c, h, r, roll, 5, ['#6b5560', '#5f4a56', '#75606a'], base); blotches(c, r, roll, 5, ['rgba(20,40,56,.5)'], 14, 46); } },
  { name: 'Polished concrete', metal: 0.05, stuff: 'stone', seamless: true, plates: 0.9, seam: 0.75, beside: [9, 13, 7], draw: (c, h, r, roll) => { fill(c, '#4a4753'); fill(h, '#a0a0a0'); fill(r, '#6a6a6a'); blotches(c, r, roll, 12, ['rgba(92,88,102,.24)', 'rgba(26,24,32,.28)'], 24, 96); specks(c, h, roll, 700); } },
  { name: 'Asphalt', metal: 0, stuff: 'stone', seamless: true, plates: 0.95, seam: 0.5, beside: [1, 6, 10], draw: (c, h, r, roll) => { fill(c, '#2b2932'); fill(h, '#686868'); fill(r, '#d8d8d8'); pebbles(c, h, r, roll, 700, 3, ['#36343e', '#3f3c47', '#25232b', '#2e2c35']); blotches(c, r, roll, 5, ['rgba(12,11,16,.35)'], 26, 80); } },
  { name: 'Terrazzo', metal: 0.05, stuff: 'tile', plates: 0.6, seam: 0.6, beside: [6, 13, 9], draw: (c, h, r, roll) => { fill(c, '#565262'); fill(h, '#a0a0a0'); fill(r, '#5c5c5c'); for (const col of ['#6d687a', '#474352', '#7d6f80', '#5b6a78']) blobs([[c, col]], roll, 60, 5, 0.6); blotches(c, r, roll, 5, ['rgba(26,22,34,.25)'], 24, 80); } },
  { name: 'Station tiles', metal: 0.05, stuff: 'tile', seam: 0.35, beside: [6, 8, 7], draw: (c, h, r, roll) => { fill(c, '#2c2936'); fill(h, '#8c8c8c'); fill(r, '#d8d8d8'); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const tone = roll(4); for (const [pen, col] of [[c, ['#575364', '#514d5e', '#5d596b', '#4c4858'][tone]!], [h, '#c8c8c8'], [r, '#585858']] as const) { pen.fillStyle = col; pen.beginPath(); pen.roundRect(x * 64 + 2, y * 64 + 2, 60, 60, 4); pen.fill(); } } blotches(c, r, roll, 4, ['rgba(18,14,26,.3)'], 20, 60); } },
  { name: 'Kerb stripes', metal: 0, stuff: 'stone', fixed: true, seam: 0.4, small: ['door'], draw: (c, h, r, roll) => { fill(c, '#2c2a33'); fill(h, '#707070'); fill(r, '#d0d0d0'); pebbles(c, h, r, roll, 360, 3, ['#37343f', '#25232b']); stripes([[c, 'rgba(146,140,158,.62)'], [r, '#a0a0a0']], 2, 0.42); for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(44,42,51,.6)'; c.fillRect(roll(SIZE), roll(SIZE), 2 + roll(12), 1 + roll(5)); } } },
  { name: 'Velvet carpet', metal: 0, stuff: 'cloth', seam: 0.25, fixed: true, small: ['middle', 'path'], draw: (c, h, r, roll) => { fill(c, '#3c1636'); fill(h, '#a0a0a0'); fill(r, '#fafafa'); c.strokeStyle = 'rgba(150,84,118,.55)'; c.lineWidth = 3.5; for (const x of [0, 128, 256]) for (const y of [0, 128, 256]) for (const s of [60, 40, 20]) { c.beginPath(); c.arc(x, y + 30, s, 3.1416, 0); c.stroke(); } weave(c, h, 6, 'rgba(0,0,0,.14)', 'rgba(255,200,240,.04)'); specks(c, h, roll, 400); } },
  { name: 'Alley grating', metal: 0.7, stuff: 'metal', fixed: true, seam: 0.4, small: ['wall', 'path', 'spots'], draw: (c, h, r) => { fill(c, '#08070b'); fill(h, '#101010'); fill(r, '#d0d0d0'); bars(c, h, r, 12, 0.42, '#5e5b69', 14); for (const y of [80, 168]) for (const [pen, col] of [[c, '#4b4855'], [h, '#a0a0a0'], [r, '#707070']] as const) { pen.fillStyle = col; pen.fillRect(0, y, SIZE, 9); } } },
  { name: 'Rubber tiles', metal: 0, stuff: 'cloth', plates: 0.3, seam: 0.6, beside: [6, 9, 8], draw: (c, h, r, roll) => { fill(c, '#33303b'); fill(h, '#909090'); fill(r, '#b4b4b4'); for (let i = 0; i < 8; i++) for (const [pen, col] of [[c, 'rgba(14,12,18,.4)'], [h, 'rgba(0,0,0,.45)']] as const) { pen.fillStyle = col; pen.fillRect(18, 22 + i * 28, 220, 7); } blotches(c, r, roll, 5, ['rgba(80,76,92,.2)', 'rgba(14,12,20,.3)'], 24, 80); specks(c, h, roll, 400); } },
];
