/** The floors of the desert tomb. New ones go at the end, as rooms ask for them by number. */
import type { Floor, Ground } from '../ground';
import { blotches, cracks, CUTS, cut, fill, pebbles, type Pen, planks, SIZE, specks, stones, weave } from '../pens';

/** Low ridges that the wind left, lined up from tile to tile. */
function ripples(c: Pen, h: Pen, many: number, much: number) {
  const step = SIZE / many;
  for (let i = -1; i <= many; i++) for (const [pen, col, dy, wide] of [[c, `rgba(74,50,26,${0.2 * much})`, 0, 0.42], [c, `rgba(255,226,170,${0.13 * much})`, -0.4, 0.3], [h, `rgba(255,255,255,${0.34 * much})`, -0.3, 0.44], [h, `rgba(0,0,0,${0.3 * much})`, 0.14, 0.34]] as const) {
    pen.strokeStyle = col; pen.lineWidth = step * wide; pen.beginPath();
    // Whole waves only, so that it meets the next tile.
    for (let x = -8; x <= SIZE + 8; x += 8) pen.lineTo(x, (i + 0.5 + dy) * step + Math.sin((x / SIZE) * 6.2832 + 0.6) * step * 0.3 + Math.sin((x / SIZE) * 12.566 + i * 6.2832) * step * 0.14);
    pen.stroke();
  }
}
/** Sand that lies in the joints and has run out over the stone. */
const blown = (c: Pen, h: Pen, r: Pen, roll: (n: number) => number, many: number) => { blotches(c, h, roll, many, ['rgba(176,136,84,.42)', 'rgba(158,120,74,.4)'], 12, 46, 0.08); blotches(r, r, roll, 3, ['rgba(250,250,250,.4)'], 20, 60); };

/** Signs carved in rows: a bird, a reed, water, an eye, a loaf, a staff. */
function writing(pen: Pen, color: string, wide: number, signs: number[]) {
  pen.strokeStyle = pen.fillStyle = color; pen.lineWidth = wide; pen.lineCap = pen.lineJoin = 'round';
  const line = (x: number, y: number, ...p: number[]) => { pen.beginPath(); for (let i = 0; i < p.length; i += 2) pen.lineTo(x + p[i]!, y + p[i + 1]!); pen.stroke(); };
  for (let row = 0; row < 4; row++) for (let n = 0; n < 4; n++) {
    const [x, y] = [32 + n * 64, 32 + row * 64];
    switch (signs[row * 4 + n]) {
      case 0: line(x, y, -16, 8, -6, -4, 4, -14, 12, -12, 8, -4, 14, 8, -16, 8); line(x, y, 2, 8, 2, 18, 8, 18); break;
      case 1: line(x, y, 0, 18, 0, -18, 9, -10, 9, 4, 0, 10); break;
      case 2: for (const d of [-8, 0, 8]) line(x, y + d, -18, 3, -12, -3, -6, 3, 0, -3, 6, 3, 12, -3, 18, 3); break;
      case 3: line(x, y, -18, 0, -8, -8, 8, -8, 18, 0, 6, 7, -8, 7, -18, 0); pen.beginPath(); pen.arc(x, y, 3.5, 0, 7); pen.fill(); line(x, y, 2, 8, 4, 18); break;
      case 4: pen.beginPath(); pen.arc(x, y + 6, 14, Math.PI, 0); pen.closePath(); pen.stroke(); break;
      default: line(x, y, 0, 18, 0, -8); pen.beginPath(); pen.ellipse(x, y - 12, 5, 8, 0, 0, 7); pen.stroke(); line(x, y, -10, -2, 10, -2);
    }
  }
}

export const ground: Ground = { light: ['#a07c4c', 0.97], dark: ['#32261a', 0.85], trim: ['#6b5638', 0.88, 0] };

export const floors: Floor[] = [
  { name: 'Sandstone flags', metal: 0, stuff: 'stone', seam: 0.6, plates: 0.4, beside: [2, 3, 6, 8], draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.mixed, ['#8b7350', '#7e6848', '#957c58', '#766143'], { gap: 3, round: 6, mortar: '#4c3b25' }); specks(c, h, roll, 600); blown(c, h, r, roll, 4); cracks([[c, 'rgba(50,36,20,.6)'], [h, '#383838']], roll, 2, 1.3); } },
  { name: 'Great paving', metal: 0, stuff: 'stone', plates: 0.9, seam: 0.95, beside: [2, 0, 6], draw: (c, h, r, roll) => { fill(c, '#83704f'); fill(h, '#a4a4a4'); fill(r, '#dcdcdc'); blotches(c, h, roll, 9, ['rgba(150,128,94,.24)', 'rgba(66,50,32,.28)'], 24, 90, 0.07); specks(c, h, roll, 900); blown(c, h, r, roll, 2); } },
  {
    name: 'Blown sand', metal: 0, stuff: 'ground', soft: true, fixed: true, seam: 0.12, beside: [0, 1, 3, 8],
    draw: (c, h, r, roll) => { fill(c, '#98774a'); fill(h, '#808080'); fill(r, '#fafafa'); ripples(c, h, 9, 0.3); blotches(c, h, roll, 9, ['rgba(186,146,92,.24)', 'rgba(84,60,34,.2)'], 26, 90, 0.09); specks(c, h, roll, 1500, 'rgba(60,42,24,.22)', 'rgba(255,230,180,.2)'); },
  },
  { name: 'Worn bricks', metal: 0, stuff: 'stone', seam: 0.45, beside: [0, 2, 8], draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.bond, ['#7f6444', '#75593b', '#8a6e4d', '#6c5338'], { gap: 2.6, round: 7, mortar: '#46341f' }); specks(c, h, roll, 600); blown(c, h, r, roll, 5); } },
  {
    name: 'Royal carpet', metal: 0, stuff: 'cloth', seam: 0.2, fixed: true, small: ['path', 'middle'],
    draw: (c, h, r, roll) => {
      fill(c, '#5d1f1a'); fill(h, '#a0a0a0'); fill(r, '#f6f6f6');
      // Chevrons, with a lotus in every other row.
      for (let y = -1; y < 5; y++) for (const [col, d, w] of [['#b08a42', 0, 7], ['#1f4a5e', 11, 9]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(i * 32, y * 64 + d + (i % 2 ? 26 : 0) + 8); c.stroke(); }
      weave(c, h, 5, 'rgba(0,0,0,.15)', 'rgba(255,226,180,.04)'); blotches(c, h, roll, 6, ['rgba(150,116,72,.3)', 'rgba(24,10,8,.35)'], 20, 64);
    },
  },
  { name: 'Carved writing', metal: 0, stuff: 'stone', seam: 0.55, small: ['wall', 'row', 'spots'], draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.one, ['#87704d'], { gap: 4, round: 6, mortar: '#46351f' }); specks(c, h, roll, 700); const signs = Array.from({ length: 16 }, () => roll(6)); for (const [pen, ink, wide] of [[c, 'rgba(56,38,22,.8)', 4.5], [h, '#343434', 5]] as const) writing(pen, ink, wide, signs); blown(c, h, r, roll, 4); } },
  { name: 'Packed floor', metal: 0, stuff: 'ground', soft: true, seam: 0.35, beside: [0, 1, 3], draw: (c, h, r, roll) => { fill(c, '#715636'); fill(h, '#7c7c7c'); fill(r, '#f4f4f4'); blotches(c, h, roll, 12, ['rgba(146,112,70,.32)', 'rgba(48,34,20,.32)'], 18, 74, 0.1); pebbles(c, h, r, roll, 14, 5, ['#7d6445', '#6b5338', '#8b7250']); cracks([[c, 'rgba(40,27,14,.4)'], [h, 'rgba(0,0,0,.4)']], roll, 3, 1.2); specks(c, h, roll, 1000); } },
  {
    name: 'Painted tiles', metal: 0.02, stuff: 'tile', seam: 0.35, small: ['middle', 'spots', 'door'], fixed: true,
    draw: (c, h, r, roll) => {
      stones(c, h, r, roll, CUTS.one, ['#a08a63'], { gap: 3, round: 4, mortar: '#3e2f1e' });
      // A lotus seen from above, in what is left of the paint.
      for (const [many, far, long, wide, col] of [[8, 66, 46, 19, 'rgba(34,82,104,.8)'], [8, 46, 32, 13, 'rgba(146,62,38,.8)'], [8, 24, 18, 8, 'rgba(192,148,70,.85)']] as const) for (let i = 0; i < many; i++) { const a = (i / many) * 6.2832 + (far === 46 ? 0.393 : 0); for (const [pen, ink] of [[c, col], [h, 'rgba(0,0,0,.16)']] as const) { pen.fillStyle = ink; pen.beginPath(); pen.ellipse(128 + Math.cos(a) * far, 128 + Math.sin(a) * far, long * 0.75, wide, a, 0, 7); pen.fill(); } }
      for (const s of [110, 100]) { c.strokeStyle = s > 105 ? 'rgba(146,62,38,.75)' : 'rgba(34,82,104,.7)'; c.lineWidth = 5; c.strokeRect(128 - s, 128 - s, s * 2, s * 2); }
      blotches(c, h, roll, 16, ['rgba(160,138,100,.6)', 'rgba(138,112,74,.5)'], 8, 34); specks(c, h, roll, 1100, 'rgba(50,36,22,.35)', 'rgba(214,190,146,.4)');
    },
  },
  { name: 'Broken paving', metal: 0, stuff: 'stone', seam: 0.4, beside: [2, 0, 3], draw: (c, h, r, roll) => { stones(c, h, r, roll, cut(roll, 5), ['#80694a', '#735d40', '#8d7655'], { gap: 5, round: 12, mortar: '#6d5232' }); specks(c, h, roll, 600); blown(c, h, r, roll, 6); cracks([[c, 'rgba(46,32,18,.65)'], [h, '#303030']], roll, 3, 1.4); } },
  { name: 'Cedar boards', metal: 0, stuff: 'wood', seam: 0.35, small: ['path', 'door'], fixed: true, draw: (c, h, r, roll, base) => { planks(c, h, r, roll, 5, ['#5c3f26', '#523721', '#67492d'], base); blotches(c, h, roll, 7, ['rgba(168,130,80,.34)'], 12, 44); } },
  { name: 'Dark basalt', metal: 0.04, stuff: 'tile', plates: 0.4, seam: 0.6, small: ['middle', 'half'], draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.four, ['#38342f', '#322e2a', '#403b35'], { gap: 2.4, round: 4, mortar: '#5a442a' }); fill(r, 'rgba(120,120,120,.5)'); blotches(c, h, roll, 6, ['rgba(128,98,60,.24)', 'rgba(20,18,16,.3)'], 18, 66); specks(c, h, roll, 700); } },
  { name: 'Drifts', metal: 0, stuff: 'ground', soft: true, fixed: true, seam: 0.05, small: ['corner', 'wall'], draw: (c, h, r, roll) => { fill(c, '#a88453'); fill(h, '#909090'); fill(r, '#fefefe'); ripples(c, h, 6, 0.42); specks(c, h, roll, 1700, 'rgba(70,48,26,.2)', 'rgba(255,234,190,.22)'); } },
  { name: 'Pale limestone', metal: 0, stuff: 'stone', plates: 0.55, seam: 0.65, beside: [2, 0, 1], draw: (c, h, r, roll) => { stones(c, h, r, roll, [[0, 0, 16, 9], [0, 9, 9, 7], [9, 9, 7, 7]], ['#968568', '#8c7b5f', '#9f8e71'], { gap: 2.2, round: 4, mortar: '#54432c' }); blotches(c, h, roll, 5, ['rgba(88,68,44,.26)', 'rgba(178,160,126,.2)'], 20, 74); specks(c, h, roll, 700); blown(c, h, r, roll, 3); } },
];
