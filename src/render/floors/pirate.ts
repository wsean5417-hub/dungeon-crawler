/** The floors of the pirate ship. The first six are the oldest; new ones go at the end, as rooms ask for them by number. */
import type { Floor, Ground } from '../ground';
import { blobs, blotches, CUTS, fill, pebbles, planks, SIZE, specks, stones, weave } from '../pens';


export const ground: Ground = { light: ['#9a845c', 0.97], dark: ['#1c140d', 0.6], trim: ['#38251a', 0.75, 0] };

export const floors: Floor[] = [
  { name: 'Deck boards', metal: 0, stuff: 'wood', seam: 0.3, beside: [3, 6, 5], fixed: true, draw: (c, h, r, roll, base) => { planks(c, h, r, roll, 5, ['#6b4a2c', '#5f4127', '#755334', '#573b24'], base); } },
  {
    name: 'Wet boards', metal: 0, stuff: 'wood', seam: 0.3, beside: [0, 3, 6], fixed: true,
    draw: (c, h, r, roll, base) => {
      planks(c, h, r, roll, 5, ['#46301f', '#3d2a1c', '#4e3724'], base);
      blotches(c, h, roll, 5, ['rgba(22,34,36,.55)'], 30, 80);
      blotches(r, r, roll, 6, ['rgba(60,60,60,.3)'], 50, 120);
    },
  },
  {
    name: 'Hatch grating', metal: 0, stuff: 'wood', seam: 0.6, small: ['middle', 'spots'], fixed: true,
    draw: (c, h, r, roll) => {
      fill(c, '#0b0806'); fill(h, '#0c0c0c'); fill(r, '#e8e8e8');
      for (const [pen, one, two] of [[c, '#6a492b', '#7a5736'], [h, '#b0b0b0', '#dcdcdc'], [r, '#a8a8a8', '#989898']] as const) {
        pen.fillStyle = one; for (let i = 0; i < 6; i++) pen.fillRect(0, 12 + i * 42, SIZE, 20);
        pen.fillStyle = two; for (let i = 0; i < 6; i++) pen.fillRect(12 + i * 42, 0, 20, SIZE);
      }
      specks(c, h, roll, 500); 
    },
  },
  { name: 'Hold planks', metal: 0, stuff: 'wood', seam: 0.3, beside: [0, 10, 4], fixed: true, draw: (c, h, r, roll, base) => { planks(c, h, r, roll, 3, ['#4a3323', '#54392a', '#3f2b1f'], base); blotches(c, h, roll, 9, ['rgba(74,92,58,.32)', 'rgba(20,14,10,.4)'], 14, 50); specks(c, h, roll, 300); } },
  {
    name: 'Beach sand', metal: 0, stuff: 'ground', soft: true, seam: 0.32, beside: [6, 8, 0], as: ['corner', 'path', 'spots'],
    draw: (c, h, r, roll) => {
      fill(c, '#a08a62'); fill(h, '#808080'); fill(r, '#f4f4f4');
      blotches(c, h, roll, 14, ['rgba(210,186,138,.3)', 'rgba(96,76,48,.3)'], 20, 70, 0.12);
      specks(c, h, roll, 1500, 'rgba(70,52,34,.35)', 'rgba(255,245,220,.3)');
      blobs([[c, 'rgba(214,198,168,.6)'], [h, '#d0d0d0']], roll, 2, 4, 0.7);
    },
  },
  { name: 'Captain’s parquet', metal: 0.05, stuff: 'wood', seam: 0.3, beside: [0, 10], draw: (c, h, r, roll) => { stones(c, h, r, roll, [[0, 0, 4, 12], [4, 0, 12, 4], [4, 4, 4, 12], [8, 4, 8, 4], [8, 8, 4, 8], [12, 8, 4, 8], [0, 12, 4, 4]], ['#7a3f22', '#6a3520', '#8a4c2a', '#5b2c1b'], { gap: 1.6, round: 2, mortar: '#1a0e08' }); fill(r, '#707070'); } },
  { name: 'Weathered planks', metal: 0, stuff: 'wood', fixed: true, seam: 0.3, beside: [4, 0, 8], draw: (c, h, r, roll, base) => { planks(c, h, r, roll, 5, ['#6e675c', '#625b50', '#787064', '#5a5449'], base); specks(c, h, roll, 260); } },
  { name: 'Pebbles and shells', metal: 0, stuff: 'ground', soft: true, seam: 0.4, small: ['corner', 'path'], draw: (c, h, r, roll) => { fill(c, '#7d6c4e'); fill(h, '#606060'); fill(r, '#f0f0f0'); specks(c, h, roll, 700); pebbles(c, h, r, roll, 190, 11, ['#6b6458', '#7c7365', '#585349', '#8f8470', '#5c4f40']); pebbles(c, h, r, roll, 9, 8, ['#c2b49a', '#a98f80'], 0.6); } },
  { name: 'Quay stones', metal: 0, stuff: 'stone', seam: 0.45, beside: [4, 6, 3], draw: (c, h, r, roll) => { stones(c, h, r, roll, CUTS.cobbles.map(([x, y, w, d]): [number, number, number, number] => [x, y, w, d]), ['#5f594f', '#554f46', '#696256', '#4d4a43'], { gap: 3.4, round: 17, mortar: '#231d16' }); blotches(c, h, roll, 5, ['rgba(60,70,46,.3)', 'rgba(20,16,12,.3)'], 16, 60); specks(c, h, roll, 500); } },
  { name: 'Captain’s rug', metal: 0, stuff: 'cloth', fixed: true, seam: 0.25, small: ['middle'], draw: (c, h, r, roll) => { fill(c, '#1f4548'); fill(h, '#a0a0a0'); fill(r, '#f6f6f6'); c.strokeStyle = '#8e6c35'; c.fillStyle = '#7a2f22'; c.lineWidth = 4; for (const [x, y] of [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]] as const) { c.beginPath(); for (let i = 0; i < 8; i++) { const [a, s] = [i * 0.7854, i % 2 ? 26 : 58]; c.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); } c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(x, y, 10, 0, 7); c.stroke(); } weave(c, h, 6, 'rgba(0,0,0,.13)', 'rgba(255,220,170,.05)'); specks(c, h, roll, 400); } },
  { name: 'Tarred boards', metal: 0, stuff: 'wood', fixed: true, seam: 0.35, beside: [3, 0, 8], draw: (c, h, r, roll, base) => { planks(c, h, r, roll, 4, ['#332a24', '#3b3029', '#2c2420'], base); blotches(c, r, roll, 4, ['rgba(12,10,9,.4)', 'rgba(92,74,54,.2)'], 20, 70); } },
  { name: 'Rope mats', metal: 0, stuff: 'cloth', fixed: true, seam: 0.5, small: ['door', 'spots'], draw: (c, h, r, roll) => { fill(c, '#2a2016'); fill(h, '#303030'); fill(r, '#f8f8f8'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const over = (x + y) % 2; for (const [pen, one, two] of [[c, ['#8a6f45', '#7c6340', '#94784c'][roll(3)]!, 'rgba(40,28,16,.5)'], [h, '#d0d0d0', 'rgba(0,0,0,.4)']] as const) { pen.save(); pen.translate(x * 32 + 16, y * 32 + 16); if (over) pen.rotate(1.5708); pen.fillStyle = one; pen.beginPath(); pen.roundRect(-18, -12, 36, 24, 9); pen.fill(); pen.strokeStyle = two; pen.lineWidth = 2; for (let i = -14; i < 18; i += 6) { pen.beginPath(); pen.moveTo(i, -11); pen.lineTo(i - 5, 11); pen.stroke(); } pen.restore(); } } } },
  { name: 'Narrow planks', metal: 0, stuff: 'wood', fixed: true, seam: 0.3, beside: [5, 1, 10], draw: (c, h, r, roll, base) => { planks(c, h, r, roll, 8, ['#7a5a38', '#6d4f31', '#846440', '#61452b'], base); } },
];
