import { CanvasTexture, SRGBColorSpace } from 'three';

const made = new Map<string, CanvasTexture>();
const SIZE = 256;

/** A symbol in stencil paint: soft-edged, scuffed, and worn through in places. `path` is drawn on a 24 by 24 grid. */
export function stencil(path: string, solid: boolean): CanvasTexture {
  const old = made.get(path);
  if (old) return old;
  const el = document.createElement('canvas');
  el.width = el.height = SIZE;
  const c = el.getContext('2d')!;
  // The same wear every time.
  let n = 7;
  const luck = () => (n = (n * 16807) % 2147483647) / 2147483647;
  c.save();
  c.scale(SIZE / 28, SIZE / 28);
  c.translate(2, 2);
  c.lineCap = 'butt';
  c.lineJoin = 'round';
  c.lineWidth = 3.2;
  c.strokeStyle = c.fillStyle = '#fff';
  const line = new Path2D(path);
  c.stroke(line);
  if (solid) c.fill(line);
  // The bridges that hold a stencil together.
  c.globalCompositeOperation = 'destination-out';
  c.fillRect(11.55, -2, 0.9, 7.5);
  c.fillRect(11.55, 18.5, 0.9, 8);
  c.restore();
  c.globalCompositeOperation = 'destination-out';
  // Scuffs from boots and crates, then chips.
  for (let i = 0; i < 24; i++) {
    c.strokeStyle = `rgba(0,0,0,${0.1 + luck() * 0.35})`;
    c.lineWidth = 0.6 + luck() * 2.2;
    const [x, y, a, far] = [luck() * SIZE, luck() * SIZE, luck() * 0.9 - 0.2, 20 + luck() * 90];
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
    c.stroke();
  }
  for (let i = 0; i < 260; i++) {
    c.fillStyle = `rgba(0,0,0,${0.3 + luck() * 0.7})`;
    c.beginPath();
    c.ellipse(luck() * SIZE, luck() * SIZE, 0.6 + luck() ** 3 * 6, 0.6 + luck() ** 3 * 5, luck() * 3, 0, 7);
    c.fill();
  }
  // Thinner in some places than in others.
  for (let i = 0; i < 6; i++) {
    const [x, y, r] = [luck() * SIZE, luck() * SIZE, 30 + luck() * 45];
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,.3)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, SIZE, SIZE);
  }
  const map = new CanvasTexture(el);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  made.set(path, map);
  return map;
}

/** Light that rises out of the slot an open door sank into, and spills over the floor on both sides. The slot itself stays dark. */
export function spill(): CanvasTexture {
  const el = document.createElement('canvas');
  el.width = 128;
  el.height = 64;
  const c = el.getContext('2d')!;
  const across = c.createLinearGradient(0, 0, 128, 0);
  for (const [at, much] of [[0, 0], [0.2, 0.05], [0.36, 0.17], [0.41, 0.26], [0.43, 0.05], [0.57, 0.05], [0.59, 0.26], [0.64, 0.17], [0.8, 0.05], [1, 0]] as const) across.addColorStop(at, `rgba(255,255,255,${much})`);
  c.fillStyle = across;
  c.fillRect(0, 0, 128, 64);
  // Fades towards the door posts.
  c.globalCompositeOperation = 'destination-in';
  const along = c.createLinearGradient(0, 0, 0, 64);
  for (const [at, much] of [[0, 0], [0.12, 0.8], [0.3, 1], [0.7, 1], [0.88, 0.8], [1, 0]] as const) along.addColorStop(at, `rgba(0,0,0,${much})`);
  c.fillStyle = along;
  c.fillRect(0, 0, 128, 64);
  return new CanvasTexture(el);
}
