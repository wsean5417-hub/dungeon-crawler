/** Patterns for drawing floor tiles: each goes into a picture of the colour, one of the height, and one of how rough it is. */
export const SIZE = 256;
export type Pen = CanvasRenderingContext2D;
export type Roll = (n: number) => number;

export function fill(pen: Pen, color: string) {
  pen.fillStyle = color;
  pen.fillRect(0, 0, SIZE, SIZE);
}
export function seams(c: Pen, h: Pen, width: number) {
  for (const [pen, col] of [[c, 'rgba(5,7,8,.92)'], [h, '#101010']] as const) {
    pen.strokeStyle = col;
    pen.lineWidth = width * 2;
    pen.strokeRect(0, 0, SIZE, SIZE);
  }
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
/** Soft stains. `lift` raises or lowers the ground under them. */
export function blotches(c: Pen, h: Pen, roll: Roll, many: number, colors: string[], from: number, to: number, lift = 0) {
  for (let i = 0; i < many; i++) {
    const [x, y, s] = [roll(SIZE), roll(SIZE), from + roll(to - from)];
    const soft = (pen: Pen, color: string) => {
      const g = pen.createRadialGradient(x, y, 0, x, y, s);
      g.addColorStop(0, color); g.addColorStop(0.6, color); g.addColorStop(1, 'rgba(0,0,0,0)');
      pen.fillStyle = g; pen.fillRect(x - s, y - s, 2 * s, 2 * s);
    };
    soft(c, colors[roll(colors.length)]!);
    if (lift) soft(h, lift > 0 ? `rgba(255,255,255,${lift})` : `rgba(0,0,0,${-lift})`);
  }
}
/** Jagged lines from one place to another. The same `roll` gives the same lines, whatever they are drawn on. */
export function cracks(pens: [Pen, string][], roll: Roll, many: number, width: number) {
  for (let i = 0; i < many; i++) {
    let [x, y] = [roll(SIZE), roll(SIZE)];
    let way = roll(628) / 100;
    const points = Array.from({ length: 7 + roll(5) }, () => {
      way += (roll(200) - 100) / 90;
      return [(x += Math.cos(way) * (10 + roll(22))), (y += Math.sin(way) * (10 + roll(22)))] as const;
    });
    const wide = width * (0.6 + roll(8) / 10);
    for (const [pen, color] of pens) {
      pen.strokeStyle = color; pen.lineWidth = wide; pen.lineJoin = 'round';
      pen.beginPath(); points.forEach((p, n) => (n ? pen.lineTo(...p) : pen.moveTo(...p))); pen.stroke();
    }
  }
}
/** Boards running from left to right, with grain, nails and here and there a joint. */
export function planks(c: Pen, h: Pen, r: Pen, roll: Roll, many: number, colors: string[]) {
  fill(c, '#0d0a07'); fill(h, '#181818'); fill(r, '#e6e6e6');
  const high = SIZE / many;
  for (let i = 0; i < many; i++) {
    const joint = roll(3) ? SIZE + 9 : 60 + roll(136);
    for (const [x0, x1] of [[-3, joint - 1.5], [joint + 1.5, SIZE + 3]] as const) {
      if (x1 - x0 < 6) continue;
      const box = [x0, i * high + 1.6, x1 - x0, high - 3.2, 3] as const;
      const level = 150 + roll(70);
      for (const [pen, color] of [[c, colors[roll(colors.length)]!], [h, `rgb(${level},${level},${level})`], [r, '#a4a4a4']] as const) {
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
      if (joint < SIZE) for (const y of [box[1] + 6, box[1] + high - 10]) for (const [pen, color] of [[c, '#15110e'], [h, '#f0f0f0']] as const) {
        pen.fillStyle = color; pen.beginPath(); pen.arc(x0 < 0 ? x1 - 7 : x0 + 7, y, 2.4, 0, 7); pen.fill();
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
    for (const [pen, color] of pens) { pen.fillStyle = color; pen.beginPath(); pen.ellipse(x, y, s, s * thin, a, 0, 7); pen.fill(); }
  }
}
