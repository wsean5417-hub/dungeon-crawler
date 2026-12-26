import { CanvasTexture, SRGBColorSpace } from 'three';

const made = new Map<string, CanvasTexture>();

/** A round plate with a glowing symbol cut into it. `path` is drawn on a 24 by 24 grid. */
export function emblem(path: string): CanvasTexture {
  const old = made.get(path);
  if (old) return old;
  const size = 256;
  const el = document.createElement('canvas');
  el.width = el.height = size;
  const c = el.getContext('2d')!;
  const middle = size / 2;
  const ring = (radius: number, width: number, style: string) => {
    c.beginPath();
    c.arc(middle, middle, radius, 0, Math.PI * 2);
    c.lineWidth = width;
    c.strokeStyle = style;
    c.stroke();
  };
  const plate = c.createRadialGradient(middle, middle, 10, middle, middle, middle);
  plate.addColorStop(0, '#2b2217');
  plate.addColorStop(0.85, '#0d0c0c');
  plate.addColorStop(1, '#050505');
  c.beginPath();
  c.arc(middle, middle, middle - 4, 0, Math.PI * 2);
  c.fillStyle = plate;
  c.fill();
  ring(middle - 9, 9, '#5d5344');
  ring(middle - 13, 2, '#a8925f');
  // Bolts round the rim.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    c.beginPath();
    c.arc(middle + Math.cos(a) * (middle - 9), middle + Math.sin(a) * (middle - 9), 4, 0, Math.PI * 2);
    c.fillStyle = '#c9b98e';
    c.fill();
  }
  c.translate(middle, middle);
  c.scale(6.6, 6.6);
  c.translate(-12, -12);
  c.lineCap = c.lineJoin = 'round';
  const line = new Path2D(path);
  for (const [width, colour, glow] of [[3.6, '#ff9d2e55', 34], [2.5, '#ffb63f', 16], [1.3, '#fff1c4', 0]] as const) {
    c.lineWidth = width;
    c.strokeStyle = colour;
    c.shadowColor = '#ff9a2a';
    c.shadowBlur = glow;
    c.stroke(line);
  }
  const map = new CanvasTexture(el);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  made.set(path, map);
  return map;
}
