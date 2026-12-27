/** Patterns for drawing floor tiles: each goes into a picture of the colour, one of the height, and one of how rough it is. */
export const SIZE = 256;
export type Pen = CanvasRenderingContext2D;
export type Roll = (n: number) => number;

export function fill(pen: Pen, color: string) {
  pen.fillStyle = color;
  pen.fillRect(0, 0, SIZE, SIZE);
}
export function bolts(c: Pen, h: Pen) {
  for (const x of [16, 240]) for (const y of [16, 240]) for (const [pen, col] of [[c, '#9aa1a4'], [h, '#ffffff']] as const) {
    pen.fillStyle = col;
    pen.beginPath();
    pen.arc(x, y, 4.5, 0, 7);
    pen.fill();
  }
}

/** Small dark and light specks, like grit. */
export function specks(c: Pen, h: Pen, roll: Roll, many: number, dark = 'rgba(20,18,16,.3)', light = 'rgba(230,225,210,.16)') {
  for (let i = 0; i < many; i++) {
    const [x, y, s] = [roll(SIZE), roll(SIZE), 0.6 + roll(24) / 10];
    const down = roll(2);
    c.fillStyle = down ? dark : light; c.fillRect(x, y, s, s);
    h.fillStyle = down ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.2)'; h.fillRect(x, y, s, s);
  }
}
/** Where to draw something of size `s` as well, so that what runs off one side comes back in at the other. */
const around = (x: number, y: number, s: number): [number, number][] => {
  const over = (n: number) => [n, ...(n < s ? [n + SIZE] : []), ...(n > SIZE - s ? [n - SIZE] : [])];
  return over(x).flatMap((a) => over(y).map((b): [number, number] => [a, b]));
};
/** Soft stains. `lift` raises or lowers the ground under them. */
export function blotches(c: Pen, h: Pen, roll: Roll, many: number, colors: string[], from: number, to: number, lift = 0) {
  for (let i = 0; i < many; i++) {
    const [x, y, s] = [roll(SIZE), roll(SIZE), from + roll(to - from)];
    const soft = (pen: Pen, color: string) => {
      const none = color.replace(/[\d.]+\)$/, '0)');
      for (const [px, py] of around(x, y, s)) {
        const g = pen.createRadialGradient(px, py, 0, px, py, s);
        g.addColorStop(0, color); g.addColorStop(0.35, color); g.addColorStop(1, none);
        pen.fillStyle = g; pen.fillRect(px - s, py - s, 2 * s, 2 * s);
      }
    };
    soft(c, colors[roll(colors.length)]!);
    if (lift) soft(h, lift > 0 ? `rgba(255,255,255,${lift})` : `rgba(0,0,0,${-lift})`);
  }
}
/** Jagged lines from one place to another. The same `roll` gives the same lines, whatever they are drawn on. */
export function cracks(pens: [Pen, string][], roll: Roll, many: number, width: number, bend = 1) {
  for (let i = 0; i < many; i++) {
    let [x, y] = [roll(SIZE), roll(SIZE)];
    let way = roll(628) / 100;
    const points = Array.from({ length: 7 + roll(5) }, () => {
      way += ((roll(200) - 100) / 90) * bend;
      return [(x += Math.cos(way) * (10 + roll(22))), (y += Math.sin(way) * (10 + roll(22)))] as const;
    });
    const wide = width * (0.6 + roll(8) / 10);
    for (const [pen, color] of pens) {
      pen.strokeStyle = color; pen.lineWidth = wide; pen.lineJoin = 'round';
      pen.beginPath(); points.forEach((p, n) => (n ? pen.lineTo(...p) : pen.moveTo(...p))); pen.stroke();
    }
  }
}
/** Boards running from left to right, with grain, nails and here and there a piece let in. `base` gives every picture of a floor the same rows, so that they run on from tile to tile. */
export function planks(c: Pen, h: Pen, r: Pen, roll: Roll, many: number, colors: string[], base: Roll) {
  fill(c, '#0d0a07'); fill(h, '#181818'); fill(r, '#e6e6e6');
  const high = SIZE / many;
  for (let i = 0; i < many; i++) {
    const [usual, even] = [colors[base(colors.length)]!, 150 + base(70)];
    const whole = roll(4) > 0;
    const [from, to] = [30 + roll(70), 150 + roll(76)];
    for (const [x0, x1] of whole ? [[-6, SIZE + 6] as const] : ([[-6, from - 1.5], [from + 1.5, to - 1.5], [to + 1.5, SIZE + 6]] as const)) {
      const box = [x0, i * high + 1.6, x1 - x0, high - 3.2, 3] as const;
      const inset = x0 > 0 && x1 < SIZE;
      const level = inset ? 150 + roll(70) : even;
      for (const [pen, color] of [[c, inset ? colors[roll(colors.length)]! : usual], [h, `rgb(${level},${level},${level})`], [r, '#a4a4a4']] as const) {
        pen.fillStyle = color; pen.beginPath(); pen.roundRect(...box); pen.fill();
      }
      for (let n = 0; n < 9; n++) {
        const y = box[1] + 3 + roll(Math.max(1, high - 9));
        const bow = roll(9) - 4;
        for (const [pen, color] of [[c, roll(3) ? 'rgba(18,10,5,.32)' : 'rgba(235,200,150,.13)'], [h, 'rgba(0,0,0,.28)']] as const) {
          pen.strokeStyle = color; pen.lineWidth = 0.6 + roll(12) / 10;
          pen.beginPath(); pen.moveTo(x0, y); pen.quadraticCurveTo((x0 + x1) / 2, y + bow, x1, y + roll(5) - 2); pen.stroke();
        }
      }
      if (inset) for (const y of [box[1] + 6, box[1] + high - 10]) for (const [pen, color] of [[c, '#15110e'], [h, '#f0f0f0']] as const) {
        pen.fillStyle = color; pen.beginPath(); for (const x of [x0 + 7, x1 - 7]) pen.arc(x, y, 2.4, 0, 7); pen.fill();
      }
    }
  }
}
/** Cut stones, given as x, y, width and height in sixteenths of the tile, with dark gaps between them. */
export function stones(c: Pen, h: Pen, r: Pen, roll: Roll, list: [number, number, number, number][], colors: string[], { gap = 3, round = 8, mortar = '#14120f' } = {}) {
  fill(c, mortar); fill(h, '#1c1c1c'); fill(r, '#f0f0f0');
  for (const [x, y, w, d] of list) {
    const box = [x * 16 + gap, y * 16 + gap, w * 16 - 2 * gap, d * 16 - 2 * gap, round] as const;
    const level = 140 + roll(80);
    for (const [pen, color] of [[c, colors[roll(colors.length)]!], [h, `rgb(${level},${level},${level})`], [r, `rgb(${level + 20},${level + 20},${level + 20})`]] as const) {
      pen.fillStyle = color; pen.beginPath(); pen.roundRect(...box); pen.fill();
    }
    // Lit along two edges and dark along the others, as if a little rounded.
    for (const [color, dx, dy] of [['rgba(255,250,235,.12)', 2.5, 2.5], ['rgba(0,0,0,.3)', -2.5, -2.5]] as const) {
      c.save(); c.beginPath(); c.roundRect(...box); c.clip();
      c.strokeStyle = color; c.lineWidth = 5; c.beginPath(); c.roundRect(box[0] + dx, box[1] + dy, box[2], box[3], round); c.stroke(); c.restore();
    }
  }
}
/** Sixteenths of a tile, cut up in different ways. */
export const CUTS: Record<'one' | 'four' | 'bond' | 'mixed' | 'cobbles', [number, number, number, number][]> = {
  one: [[0, 0, 16, 16]],
  four: [[0, 0, 8, 8], [8, 0, 8, 8], [0, 8, 8, 8], [8, 8, 8, 8]],
  bond: [[0, 0, 10, 5], [10, 0, 6, 5], [0, 5, 5, 6], [5, 5, 11, 6], [0, 11, 8, 5], [8, 11, 8, 5]],
  mixed: [[0, 0, 9, 7], [9, 0, 7, 4], [9, 4, 7, 7], [0, 7, 4, 9], [4, 7, 5, 9], [9, 11, 7, 5]],
  cobbles: Array.from({ length: 16 }, (_, i): [number, number, number, number] => [(i % 4) * 4, Math.floor(i / 4) * 4, 4, 4]),
};
/** Closed shapes, such as leaves and chips. */
export function blobs(pens: [Pen, string][], roll: Roll, many: number, size: number, thin = 0.5) {
  for (let i = 0; i < many; i++) {
    const [x, y, a, s] = [roll(SIZE), roll(SIZE), roll(628) / 100, size * (0.5 + roll(100) / 100)];
    for (const [pen, color] of pens) for (const [px, py] of around(x, y, s)) { pen.fillStyle = color; pen.beginPath(); pen.ellipse(px, py, s, s * thin, a, 0, 7); pen.fill(); }
  }
}

/** Round stones and grit, each lit from one side. */
export function pebbles(c: Pen, h: Pen, r: Pen, roll: Roll, many: number, size: number, colors: string[], thin = 0.75) {
  for (let i = 0; i < many; i++) {
    const [x, y, a, s, color] = [roll(SIZE), roll(SIZE), roll(628) / 100, size * (0.45 + roll(100) / 90), colors[roll(colors.length)]!];
    for (const [px, py] of around(x, y, s + 4)) {
      const one = (pen: Pen, fillStyle: string, dx: number, much: number) => { pen.fillStyle = fillStyle; pen.beginPath(); pen.ellipse(px + dx, py + dx, s * much, s * thin * much, a, 0, 7); pen.fill(); };
      one(c, 'rgba(0,0,0,.35)', s * 0.18 + 0.6, 1.06); one(c, color, 0, 1); one(c, 'rgba(255,250,235,.1)', -s * 0.2, 0.55);
      one(h, 'rgba(255,255,255,.2)', 0, 1); one(h, 'rgba(255,255,255,.22)', 0, 0.6); one(r, 'rgba(150,150,150,.5)', 0, 1);
    }
  }
}
/** Cuts a tile into stones at random, none smaller than `least` sixteenths, all of them starting and ending at the edges of the tile. */
export function cut(roll: Roll, least: number, from: [number, number, number, number] = [0, 0, 16, 16]): [number, number, number, number][] {
  const [x, y, w, d] = from;
  const [wide, deep] = [w >= 2 * least, d >= 2 * least];
  if ((!wide && !deep) || (w * d < 90 && !roll(3))) return [from];
  const across = wide && (!deep || (w === d ? roll(2) === 0 : w > d));
  const at = least + roll((across ? w : d) - 2 * least + 1);
  return across ? [...cut(roll, least, [x, y, at, d]), ...cut(roll, least, [x + at, y, w - at, d])] : [...cut(roll, least, [x, y, w, at]), ...cut(roll, least, [x, y + at, w, d - at])];
}
/** Fine lines close together, as in cloth or brushed metal. */
export function weave(c: Pen, h: Pen, step: number, dark: string, light: string, both = true) {
  for (let i = 0; i < SIZE; i += step) for (const across of both ? [true, false] : [true]) {
    c.fillStyle = (i / step) % 2 < 1 ? dark : light;
    h.fillStyle = 'rgba(0,0,0,.16)';
    for (const pen of [c, h]) across ? pen.fillRect(0, i, SIZE, step / 2) : pen.fillRect(i, 0, step / 2, SIZE);
  }
}
/** A line that goes round inside the tile, pressed in, as on a plate or a panel. */
export function groove(c: Pen, h: Pen, inset: number, width: number, round = 0) {
  for (const [pen, color] of [[c, 'rgba(6,6,7,.6)'], [h, '#383838']] as const) {
    pen.strokeStyle = color; pen.lineWidth = width; pen.beginPath(); pen.roundRect(inset, inset, SIZE - 2 * inset, SIZE - 2 * inset, round); pen.stroke();
  }
  c.strokeStyle = 'rgba(255,250,240,.09)'; c.lineWidth = 1.4; c.beginPath(); c.roundRect(inset + width * 0.8, inset + width * 0.8, SIZE - 2 * inset - width * 1.6, SIZE - 2 * inset - width * 1.6, round); c.stroke();
}
/** Bars from left to right over a dark drop, with something running under them. */
export function bars(c: Pen, h: Pen, r: Pen, many: number, share: number, colour: string, edge: number) {
  for (const [pen, col] of [[c, colour], [h, '#d0d0d0'], [r, '#6a6a6a']] as const) {
    pen.fillStyle = col;
    for (let i = 0; i < many; i++) pen.fillRect(((i + (1 - share) / 2) * SIZE) / many, 0, (SIZE * share) / many, SIZE);
    if (edge) { pen.strokeStyle = col; pen.lineWidth = edge * 2; pen.strokeRect(0, 0, SIZE, SIZE); }
  }
}
/** Stripes at a slant, which fit against those of the next tile. */
export function stripes(pens: [Pen, string][], many: number, share: number, y = 0, high = SIZE) {
  const step = SIZE / many;
  for (const [pen, color] of pens) {
    pen.save(); pen.beginPath(); pen.rect(0, y, SIZE, high); pen.clip(); pen.fillStyle = color;
    for (let i = -1 - Math.ceil(high / step); i <= many; i++) { pen.beginPath(); pen.moveTo(i * step, y + high); pen.lineTo(i * step + high, y); pen.lineTo((i + share) * step + high, y); pen.lineTo((i + share) * step, y + high); pen.fill(); }
    pen.restore();
  }
}

export type Stuffing = 'metal' | 'stone' | 'tile' | 'wood' | 'cloth' | 'ground';
/** The state a tile is in. */
export const [CLEAN, WORN, BROKEN, STAINED] = [0, 1, 2, 3];
const dots = (roll: Roll, x: number, y: number, r: number, corners: number) => Array.from({ length: corners }, (_, i): [number, number] => { const [a, s] = [(i / corners) * 6.283, r * (0.6 + roll(60) / 100)]; return [x + Math.cos(a) * s, y + Math.sin(a) * s]; });
const shape = (pen: Pen, color: string, points: [number, number][]) => { pen.fillStyle = color; pen.beginPath(); for (const p of points) pen.lineTo(...p); pen.closePath(); pen.fill(); };
/** Makes a finished tile worn, broken or stained, in the way of what it is made of. */
export function age(c: Pen, h: Pen, r: Pen, roll: Roll, state: number, stuff: Stuffing) {
  if (stuff === 'ground') return;
  if (state !== CLEAN) {
    // Scratches where things were dragged, all roughly one way.
    const way = roll(314) / 100;
    for (let i = 0; i < (stuff === 'cloth' ? 0 : state === WORN ? 16 : 6); i++) {
      const [x, y, a, long] = [roll(SIZE), roll(SIZE), way + (roll(80) - 40) / 100, 12 + roll(70)];
      for (const [pen, col] of [[c, roll(2) ? 'rgba(235,235,230,.13)' : 'rgba(0,0,0,.2)'], [h, 'rgba(0,0,0,.2)']] as const) {
        pen.strokeStyle = col; pen.lineWidth = 0.7 + roll(10) / 10; pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); pen.stroke();
      }
    }
  }
  if (state === WORN) {
    // Trodden smooth and pale in the middle.
    const [x, y] = [80 + roll(96), 80 + roll(96)];
    for (const [pen, col] of [[c, stuff === 'cloth' ? 'rgba(150,135,120,' : 'rgba(225,215,200,'], [r, 'rgba(60,60,60,']] as const) {
      const g = pen.createRadialGradient(x, y, 10, x, y, 150);
      g.addColorStop(0, `${col}${pen === c ? 0.11 : 0.3})`); g.addColorStop(1, `${col}0)`); pen.fillStyle = g; pen.fillRect(0, 0, SIZE, SIZE);
    }
  }
  if (state === STAINED) {
    // Something spilt: many faint ones that run together, never one round spot.
    const [x, y, way] = [30 + roll(196), 30 + roll(196), roll(628) / 100];
    const color = stuff === 'metal' ? ['92,50,28', '20,18,18'][roll(2)]! : '18,14,11';
    for (let i = 0; i < 26; i++) {
      const [far, off, s] = [roll(110) - 30, roll(54) - 27, 9 + roll(30)];
      const [px, py] = [x + Math.cos(way) * far - Math.sin(way) * off, y + Math.sin(way) * far + Math.cos(way) * off];
      const g = c.createRadialGradient(px, py, 0, px, py, s);
      g.addColorStop(0, `rgba(${color},.075)`); g.addColorStop(0.7, `rgba(${color},.05)`); g.addColorStop(1, `rgba(${color},0)`);
      c.fillStyle = g; c.fillRect(px - s, py - s, 2 * s, 2 * s);
    }
  }
  if (state !== BROKEN) return;
  if (stuff === 'metal') {
    // A dent, and rust where the paint is off.
    const [x, y, s] = [50 + roll(156), 50 + roll(156), 30 + roll(30)];
    for (const [pen, col] of [[h, 'rgba(0,0,0,.4)'], [c, 'rgba(0,0,0,.1)']] as const) { const g = pen.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); pen.fillStyle = g; pen.fillRect(x - s, y - s, 2 * s, 2 * s); }
    blotches(c, r, roll, 12, ['rgba(120,62,30,.16)', 'rgba(66,38,24,.2)'], 6, 40);
  } else if (stuff === 'wood') {
    // A splintered hole.
    const [x, y] = [50 + roll(156), 40 + roll(176)];
    const hole = Array.from({ length: 14 }, (_, i): [number, number] => { const [a, s] = [(i / 14) * 6.283, 0.55 + roll(60) / 100]; return [x + Math.cos(a) * s * 46, y + Math.sin(a) * s * 13]; });
    shape(c, 'rgba(210,170,115,.3)', hole.map(([px, py]) => [px, py + 1.6])); shape(c, '#090605', hole); shape(h, '#101010', hole); shape(r, '#f0f0f0', hole);
  } else if (stuff === 'cloth') {
    for (let i = 0; i < 2; i++) { const bare = dots(roll, roll(SIZE), roll(SIZE), 14 + roll(20), 12); shape(c, 'rgba(38,31,26,.55)', bare); shape(h, 'rgba(0,0,0,.35)', bare); }
  } else {
    // Cracked right through, with a corner gone.
    const [x, y] = [roll(2) * SIZE, roll(2) * SIZE];
    const gone = dots(roll, x, y, 44 + roll(26), 13);
    shape(c, 'rgba(10,9,9,.72)', gone); shape(h, '#2a2a2a', gone); shape(r, '#f4f4f4', gone);
    cracks([[c, 'rgba(10,9,9,.8)'], [h, '#1c1c1c'], [r, '#f0f0f0']], roll, stuff === 'tile' ? 4 : 3, 2);
    pebbles(c, h, r, roll, 9, 4, ['#57534f', '#46423f']);
  }
}
