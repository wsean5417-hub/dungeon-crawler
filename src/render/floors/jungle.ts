/** The floors of the jungle temple. The first six are the oldest; new ones go at the end, as rooms ask for them by number. */
import type { Floor, Ground } from '../ground';
import { blobs, blotches, cracks, CUTS, cut, fill, pebbles, planks, SIZE, specks, stones } from '../pens';

/** Four signs, one on each stone. */
function glyphs(pen: CanvasRenderingContext2D, color: string) {
  pen.strokeStyle = color; pen.lineWidth = 6; pen.lineCap = pen.lineJoin = 'round';
  const line = (...points: number[]) => { pen.beginPath(); for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i]!, points[i + 1]!); pen.stroke(); };
  pen.beginPath(); pen.arc(64, 64, 26, 0, 7); pen.stroke(); line(64, 64, 64, 65);
  line(164, 92, 192, 36, 220, 92, 164, 92); line(180, 70, 204, 70);
  line(40, 170, 88, 170, 88, 212, 54, 212, 54, 190, 74, 190);
  line(166, 192, 180, 176, 194, 192, 208, 176, 222, 192); line(166, 212, 222, 212);
}

export const ground: Ground = { light: ['#4c6428', 0.97], dark: ['#2a2012', 0.8], trim: ['#4d4a38', 0.9, 0] };

export const floors: Floor[] = [
  { name: 'Mossy slabs', metal: 0, stuff: 'stone', seam: 0.6, plates: 0.35, beside: [6, 2, 4, 8], draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.mixed, ['#66634f', '#5b5946', '#716d57'], { gap: 4, round: 9, mortar: '#26301a' }); specks(c, h, roll, 600); blotches(c, h, roll, 7, ['rgba(70,96,36,.55)', 'rgba(48,74,26,.55)'], 12, 42, 0.12); } },
  {
    name: 'Sun carving', metal: 0, stuff: 'stone', seam: 0.6, small: ['spots', 'middle'],
    draw: (c, h, r, roll) => {
      stones(c, h, r, roll, CUTS.one, ['#736e58'], { gap: 5, round: 8, mortar: '#24281a' });
      for (const [pen, col, w] of [[c, 'rgba(36,34,22,.8)', 5], [h, '#282828', 6]] as const) {
        pen.strokeStyle = col; pen.lineWidth = w;
        for (const s of [94, 62, 26]) { pen.beginPath(); pen.arc(128, 128, s, 0, 7); pen.stroke(); }
        for (let i = 0; i < 12; i++) { const a = i * 0.5236; pen.beginPath(); pen.moveTo(128 + Math.cos(a) * 66, 128 + Math.sin(a) * 66); pen.lineTo(128 + Math.cos(a + 0.16) * 90, 128 + Math.sin(a + 0.16) * 90); pen.stroke(); }
      }
      specks(c, h, roll, 700); blotches(c, h, roll, 5, ['rgba(66,92,34,.5)'], 12, 40, 0.1);
    },
  },
  {
    name: 'Jungle floor', metal: 0, stuff: 'ground', soft: true, seam: 0.35, beside: [0, 4, 8, 6],
    draw: (c, h, r, roll) => {
      fill(c, '#40331f'); fill(h, '#707070'); fill(r, '#f0f0f0');
      blotches(c, h, roll, 14, ['rgba(64,84,30,.5)', 'rgba(28,22,12,.5)', 'rgba(86,70,42,.4)'], 16, 56, 0.12);
      for (const col of ['#5c4a1f', '#6a3f1c', '#46601f', '#3a5220']) blobs([[c, col], [h, 'rgba(255,255,255,.3)']], roll, 13, 9, 0.42);
      specks(c, h, roll, 700); 
    },
  },
  { name: 'Rope bridge', metal: 0, stuff: 'wood', seam: 0.4, small: ['path'], fixed: true, draw: (c, h, r, roll, base) => { planks(c, h, r, roll, 4, ['#6e5636', '#5f4a2e', '#7a613e'], base); for (const x of [26, 230]) for (const [pen, col] of [[c, '#a78a55'], [h, '#ffffff']] as const) { pen.strokeStyle = col; pen.lineWidth = 7; pen.setLineDash([9, 3]); pen.beginPath(); pen.moveTo(x, 0); pen.lineTo(x, SIZE); pen.stroke(); pen.setLineDash([]); } blotches(c, h, roll, 5, ['rgba(70,96,36,.45)'], 10, 34); } },
  { name: 'Old bricks', metal: 0, stuff: 'stone', seam: 0.55, beside: [0, 6, 2, 8], draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.bond, ['#6d5a40', '#60503a', '#786448', '#57533c'], { gap: 3, round: 6, mortar: '#28301c' }); specks(c, h, roll, 600); cracks([[c, 'rgba(24,22,14,.8)'], [h, '#282828']], roll, 2, 1.5); blotches(c, h, roll, 4, ['rgba(70,96,36,.5)'], 10, 30, 0.1); } },
  {
    name: 'Glowing glyphs', metal: 0, stuff: 'stone', seam: 0.6, small: ['wall', 'spots'],
    draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.four, ['#56564a', '#4c4d42', '#5f5e50'], { gap: 5, round: 6, mortar: '#1b2016' }); specks(c, h, roll, 600); glyphs(c, '#2f4a38'); glyphs(h, '#303030'); },
    shine: (e) => glyphs(e, '#0f5a36'),
  },
  { name: 'Packed earth', metal: 0, stuff: 'ground', soft: true, seam: 0.4, beside: [0, 4, 8, 10], draw: (c, h, r, roll) => { fill(c, '#5a4a32'); fill(h, '#808080'); fill(r, '#f0f0f0'); blotches(c, h, roll, 12, ['rgba(112,94,64,.3)', 'rgba(38,30,18,.32)'], 18, 74, 0.1); pebbles(c, h, r, roll, 16, 5, ['#625740', '#554b36', '#6a5e47']); cracks([[c, 'rgba(26,20,12,.4)'], [h, 'rgba(0,0,0,.4)']], roll, 3, 1.3); specks(c, h, roll, 800); } },
  { name: 'Grass', metal: 0, stuff: 'ground', soft: true, seam: 0.45, small: ['corner', 'spots'], draw: (c, h, r, roll) => { fill(c, '#2b3517'); fill(h, '#484848'); fill(r, '#f6f6f6'); blotches(c, h, roll, 9, ['rgba(24,30,12,.45)', 'rgba(66,70,32,.3)'], 20, 60, 0.1); for (let i = 0; i < 900; i++) { const [x, y, a, s] = [roll(SIZE), roll(SIZE), roll(628) / 100, 7 + roll(15)]; for (const [ox, oy] of [[0, 0], [x < 24 ? SIZE : x > 232 ? -SIZE : 0, 0], [0, y < 24 ? SIZE : y > 232 ? -SIZE : 0]] as const) for (const [pen, col] of [[c, ['#46552a', '#3a4a22', '#536030', '#303f1c'][i % 4]!], [h, `rgba(255,255,255,${0.15 + (i / 900) * 0.4})`]] as const) { pen.strokeStyle = col; pen.lineWidth = 2; pen.beginPath(); pen.moveTo(x + ox, y + oy); pen.quadraticCurveTo(x + ox + Math.cos(a) * s * 0.7, y + oy + Math.sin(a) * s * 0.4, x + ox + Math.cos(a) * s, y + oy + Math.sin(a) * s); pen.stroke(); } } } },
  { name: 'Temple blocks', metal: 0, stuff: 'stone', plates: 0.85, seam: 0.9, beside: [0, 2, 6, 4], draw: (c, h, r, roll) => { fill(c, '#66624f'); fill(h, '#a0a0a0'); fill(r, '#e4e4e4'); blotches(c, h, roll, 9, ['rgba(120,114,88,.24)', 'rgba(44,44,30,.3)', 'rgba(70,88,42,.22)'], 20, 84, 0.08); pebbles(h, h, r, roll, 26, 4, ['rgba(0,0,0,.4)']); specks(c, h, roll, 900); } },
  { name: 'River pebbles', metal: 0, stuff: 'ground', soft: true, seam: 0.45, small: ['path', 'corner'], draw: (c, h, r, roll) => { fill(c, '#2e2a1e'); fill(h, '#404040'); fill(r, '#e0e0e0'); pebbles(c, h, r, roll, 210, 14, ['#67655a', '#585a52', '#75705f', '#4b4d47', '#6b5d49'], 0.7); blotches(c, h, roll, 4, ['rgba(56,72,30,.35)'], 16, 50); } },
  { name: 'Root-bound stone', metal: 0, stuff: 'stone', seam: 0.5, beside: [2, 6, 0], draw: (c, h, r, roll) => { stones(c, h, r, roll, cut(roll, 5), ['#5a5744', '#504e3d', '#646049'], { gap: 5, round: 14, mortar: '#241f14' }); specks(c, h, roll, 500); for (let i = 0; i < 3; i++) { const [x, y, a] = [roll(SIZE), roll(SIZE), roll(628) / 100]; const bend = roll(120) - 60; for (const [pen, col, w] of [[c, 'rgba(10,8,5,.4)', 11], [h, 'rgba(255,255,255,.4)', 10], [c, '#4a3a25', 7], [c, 'rgba(130,104,70,.35)', 2.4]] as const) { pen.strokeStyle = col; pen.lineWidth = w * (1 - i * 0.2); pen.lineCap = 'round'; pen.beginPath(); pen.moveTo(x - Math.cos(a) * 60, y - Math.sin(a) * 60); pen.quadraticCurveTo(x + bend, y - bend, x + Math.cos(a) * 70, y + Math.sin(a) * 70); pen.stroke(); } } } },
  { name: 'Clay tiles', metal: 0, stuff: 'tile', seam: 0.5, beside: [4, 6, 8], draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.four, ['#6e5038', '#634732', '#785a40'], { gap: 2.4, round: 5, mortar: '#26251a' }); blotches(c, h, roll, 5, ['rgba(40,30,20,.3)', 'rgba(74,88,44,.25)'], 18, 60); specks(c, h, roll, 500); } },
  { name: 'Snake relief', metal: 0, stuff: 'stone', fixed: true, seam: 0.3, small: ['wall'], draw: (c, h, r, roll) => { fill(c, '#6a6550'); fill(h, '#707070'); fill(r, '#e8e8e8'); specks(c, h, roll, 700); const line = (pen: typeof c, col: string, w: number) => { pen.strokeStyle = col; pen.lineWidth = w; pen.beginPath(); for (let x = -8; x <= SIZE + 8; x += 8) pen.lineTo(x, 128 + Math.sin((x / SIZE) * 6.2832) * 46); pen.stroke(); }; line(c, 'rgba(26,24,16,.7)', 50); line(h, '#282828', 50); line(c, '#767059', 38); line(h, '#c0c0c0', 38); c.setLineDash([5, 11]); h.setLineDash([5, 11]); line(c, 'rgba(34,32,20,.6)', 26); line(h, '#606060', 26); c.setLineDash([]); h.setLineDash([]); for (const y of [16, 240]) for (const [pen, col] of [[c, 'rgba(26,24,16,.7)'], [h, '#303030']] as const) { pen.fillStyle = col; pen.fillRect(0, y - 3, SIZE, 6); } blotches(c, h, roll, 4, ['rgba(70,92,38,.35)'], 14, 46); } },
];
