/** The floors of the frozen mine. The first six are the oldest; new ones go at the end, as rooms ask for them by number. */
import type { Floor, Ground } from '../ground';
import { blobs, blotches, bolts, cracks, cut, fill, groove, pebbles, planks, SIZE, specks, stones } from '../pens';


export const ground: Ground = { light: ['#a3b4c0', 0.9], dark: ['#16191d', 0.9], trim: ['#4c3a2a', 0.85, 0] };

export const floors: Floor[] = [
  {
    name: 'Trodden snow', metal: 0, stuff: 'ground', soft: true, seam: 0.3, beside: [3, 6, 4, 12],
    draw: (c, h, r, roll) => {
      fill(c, '#7d8e9b'); fill(h, '#909090'); fill(r, '#dcdcdc');
      blotches(c, h, roll, 14, ['rgba(158,176,189,.35)', 'rgba(84,101,116,.34)'], 20, 66, 0.12);
      blobs([[c, 'rgba(82,100,116,.4)'], [h, 'rgba(0,0,0,.4)']], roll, 8, 13, 0.45);
      specks(c, h, roll, 700, 'rgba(66,78,90,.3)', 'rgba(240,250,255,.35)'); 
    },
  },
  {
    name: 'Frozen lake', metal: 0.05, stuff: 'ground', soft: true, seam: 0.4, small: ['corner'],
    draw: (c, h, r, roll) => {
      fill(c, '#3c4f5b'); fill(h, '#a0a0a0'); fill(r, '#606060');
      blotches(c, h, roll, 9, ['rgba(24,38,50,.45)', 'rgba(104,130,144,.2)'], 26, 90);
      cracks([[c, 'rgba(150,178,190,.45)'], [h, '#d0d0d0'], [r, '#909090']], roll, 5, 1.3); blotches(c, r, roll, 4, ['rgba(150,170,182,.2)'], 30, 80, 0.2); 
    },
  },
  {
    name: 'Mine rails', metal: 0.1, stuff: 'ground', seam: 0.15, small: ['row'], fixed: true,
    draw: (c, h, r, roll) => {
      fill(c, '#474b50'); fill(h, '#606060'); fill(r, '#e8e8e8');
      blobs([[c, '#565b61'], [h, '#8c8c8c']], roll, 60, 8, 0.75); blobs([[c, '#383c41'], [h, '#404040']], roll, 40, 6, 0.75);
      for (const x of [16, 80, 144, 208]) for (const [pen, col] of [[c, '#4f3b2a'], [h, '#b0b0b0'], [r, '#c0c0c0']] as const) { pen.fillStyle = col; pen.fillRect(x, 22, 34, 212); }
      for (const y of [62, 180]) for (const [pen, col, top] of [[c, '#54483f', '#8f8881'], [h, '#d8d8d8', '#ffffff'], [r, '#808080', '#484848']] as const) { pen.fillStyle = col; pen.fillRect(0, y, SIZE, 15); pen.fillStyle = top; pen.fillRect(0, y + 4, SIZE, 7); }
      blotches(c, h, roll, 3, ['rgba(170,186,196,.2)'], 24, 70, 0.05); 
    },
  },
  { name: 'Bare rock', metal: 0, stuff: 'stone', seam: 0.6, beside: [0, 6, 9, 4], draw: (c, h, r, roll) => { stones(c, h, r, roll, [[0, 0, 7, 9], [7, 0, 9, 6], [7, 6, 5, 10], [12, 6, 4, 6], [0, 9, 7, 7], [12, 12, 4, 4]], ['#4d5661', '#454d58', '#565f69'], { gap: 1.5, round: 20, mortar: '#23282f' }); specks(c, h, roll, 900); cracks([[c, 'rgba(20,24,30,.8)'], [h, '#202020']], roll, 3, 1.6); blotches(c, h, roll, 4, ['rgba(170,186,198,.18)'], 20, 60, 0.05); } },
  { name: 'Walkway', metal: 0, stuff: 'wood', seam: 0.4, beside: [3, 6], as: ['path', 'door', 'half'], fixed: true, draw: (c, h, r, roll, base) => { planks(c, h, r, roll, 4, ['#57432f', '#4d3a2a', '#604a34'], base); blotches(c, h, roll, 3, ['rgba(170,186,196,.16)'], 30, 90, 0.05); } },
  {
    name: 'Crystal veins', metal: 0.05, stuff: 'ground', soft: true, seam: 0.5, small: ['corner', 'spots'],
    draw: (c, h, r, roll, _, veins) => { fill(c, '#333b47'); fill(h, '#808080'); fill(r, '#d0d0d0'); blotches(c, h, roll, 10, ['rgba(70,82,98,.5)', 'rgba(20,26,34,.5)'], 20, 60, 0.15); specks(c, h, roll, 700); cracks([[c, '#5fc9e6'], [h, '#ffffff'], [r, '#303030']], veins(), 5, 3, 0.35); },
    shine: (e, veins) => cracks([[e, '#0c4a5e']], veins(), 5, 3, 0.35),
  },
  { name: 'Packed gravel', metal: 0, stuff: 'ground', soft: true, seam: 0.45, beside: [3, 4, 10, 0], draw: (c, h, r, roll) => { fill(c, '#3f444a'); fill(h, '#606060'); fill(r, '#f0f0f0'); pebbles(c, h, r, roll, 420, 6, ['#4b5158', '#41464d', '#565d64', '#393e44']); blotches(c, h, roll, 6, ['rgba(28,31,36,.35)', 'rgba(120,132,142,.16)'], 24, 80); } },
  { name: 'Grey slush', metal: 0, stuff: 'ground', soft: true, seam: 0.4, beside: [6, 10, 3], draw: (c, h, r, roll) => { fill(c, '#69757f'); fill(h, '#808080'); fill(r, '#b8b8b8'); blotches(c, h, roll, 16, ['rgba(128,142,152,.32)', 'rgba(56,64,72,.4)'], 16, 62, 0.12); pebbles(c, h, r, roll, 40, 5, ['#4d545b', '#5b626a']); specks(c, h, roll, 600); } },
  { name: 'Coal dust', metal: 0, stuff: 'ground', soft: true, seam: 0.4, small: ['corner', 'spots'], draw: (c, h, r, roll) => { fill(c, '#25272b'); fill(h, '#707070'); fill(r, '#e0e0e0'); blotches(c, h, roll, 9, ['rgba(14,15,17,.45)', 'rgba(62,65,70,.3)'], 16, 60, 0.1); pebbles(c, h, r, roll, 80, 7, ['#17181b', '#202226', '#2b2e33'], 0.8); } },
  { name: 'Iron plates', metal: 0.55, stuff: 'metal', plates: 0.3, seam: 0.8, small: ['door', 'spots'], draw: (c, h, r, roll) => { fill(c, '#46423f'); fill(h, '#909090'); fill(r, '#a0a0a0'); blotches(c, r, roll, 10, ['rgba(112,62,32,.34)', 'rgba(26,24,23,.4)'], 14, 62); groove(c, h, 14, 3); specks(c, h, roll, 400); bolts(c, h); } },
  { name: 'Cut slabs', metal: 0, stuff: 'stone', plates: 0.5, seam: 0.7, beside: [6, 3, 7], draw: (c, h, r, roll) => { stones(c, h, r, roll, cut(roll, 6), ['#5b626b', '#525963', '#646b74'], { gap: 2.6, round: 6, mortar: '#262a30' }); for (let i = 0; i < 60; i++) { const [x, y] = [roll(SIZE), roll(SIZE)]; for (const [pen, col] of [[c, 'rgba(24,28,34,.3)'], [h, 'rgba(0,0,0,.3)']] as const) { pen.strokeStyle = col; pen.lineWidth = 1.6; pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x + 12, y + 5); pen.stroke(); } } specks(c, h, roll, 500); } },
  { name: 'Timber floor', metal: 0, stuff: 'wood', fixed: true, seam: 0.35, beside: [10, 6, 3], draw: (c, h, r, roll, base) => { planks(c, h, r, roll, 5, ['#4a3a2b', '#413225', '#544332'], base); specks(c, h, roll, 300); } },
  { name: 'Frosted slate', metal: 0, stuff: 'stone', seam: 0.6, beside: [0, 10, 7], draw: (c, h, r, roll) => { stones(c, h, r, roll, cut(roll, 4), ['#48525e', '#404a56', '#525c68', '#3b444f'], { gap: 2.4, round: 4, mortar: '#75828d' }); blotches(c, h, roll, 8, ['rgba(150,168,182,.2)', 'rgba(150,168,182,.12)'], 18, 70); specks(c, h, roll, 500, 'rgba(20,24,30,.3)', 'rgba(210,225,235,.25)'); } },
];
