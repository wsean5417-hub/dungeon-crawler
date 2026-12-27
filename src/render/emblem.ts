/** The symbols on the doors, made the way each world would make them, and the light round an open door. */
import { AdditiveBlending, CanvasTexture, Color, ShaderMaterial, SRGBColorSpace, Vector2 } from 'three';
import type { WorldId } from '../engine/worlds';

/** Drawn on a 24 by 24 grid. `solid` ones are filled in. */
export interface Symbol {
  path: string;
  solid?: true;
}
interface Style {
  draw: (pen: Pen) => void;
  metalness?: number;
  roughness?: number;
  /** How much it shines by itself. Paint and stone do not. */
  glow?: number;
}
export interface Mark {
  map: CanvasTexture;
  metalness: number;
  roughness: number;
  glow: number;
}

const SIZE = 256;
const TAU = Math.PI * 2;

/** What the styles below have in common. */
class Pen {
  private n = 7;
  constructor(readonly c: CanvasRenderingContext2D, private readonly line: Path2D, private readonly solid: boolean) {}

  /** The same wear every time. */
  luck = () => (this.n = (this.n * 16807) % 2147483647) / 2147483647;

  /** Goes over the symbol once, this wide and a little to the side. Only the outline if `hollow`. */
  over(style: string, width: number, { x = 0, y = 0, blur = 0, hollow = false, cap = 'round' as CanvasLineCap } = {}): void {
    const { c } = this;
    c.save();
    c.scale(SIZE / 28, SIZE / 28);
    c.translate(2 + x, 2 + y);
    c.lineCap = cap;
    c.lineJoin = 'round';
    c.lineWidth = width;
    c.strokeStyle = c.fillStyle = c.shadowColor = style;
    c.shadowBlur = blur;
    c.stroke(this.line);
    if (this.solid && !hollow) c.fill(this.line);
    c.restore();
  }

  /** From here on, whatever is drawn stays within what is there, or takes it away. */
  only(how: 'inside' | 'away' | 'anywhere'): void {
    this.c.globalCompositeOperation = how === 'inside' ? 'source-atop' : how === 'away' ? 'destination-out' : 'source-over';
  }

  specks(count: number, big: number, style: () => string): void {
    const { c, luck } = this;
    for (let i = 0; i < count; i++) {
      c.fillStyle = style();
      c.beginPath();
      c.ellipse(luck() * SIZE, luck() * SIZE, 0.6 + luck() ** 3 * big, 0.6 + luck() ** 3 * big * 0.8, luck() * 3, 0, TAU);
      c.fill();
    }
  }

  scratches(count: number, much: number): void {
    const { c, luck } = this;
    for (let i = 0; i < count; i++) {
      c.strokeStyle = `rgba(0,0,0,${0.1 + luck() * much})`;
      c.lineWidth = 0.6 + luck() * 2.2;
      const [x, y, a, far] = [luck() * SIZE, luck() * SIZE, luck() * 0.9 - 0.2, 20 + luck() * 90];
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
      c.stroke();
    }
  }
}

const STYLES: Record<WorldId, Style> = {
  /** Stencil paint, scuffed by boots and crates. */
  station: {
    roughness: 0.75,
    draw: (p) => {
      p.over('#e9dcc0', 3.2, { cap: 'butt' });
      p.only('away');
      // The bridges that hold a stencil together.
      const k = SIZE / 28;
      p.c.fillStyle = '#000';
      p.c.fillRect(13.55 * k, 0, 0.9 * k, 7.5 * k);
      p.c.fillRect(13.55 * k, 20.5 * k, 0.9 * k, 8 * k);
      p.scratches(24, 0.35);
      p.specks(260, 6, () => `rgba(0,0,0,${0.3 + p.luck() * 0.7})`);
    },
  },
  /** Branded with a hot iron, on a patch where the wood was scraped clean. */
  pirate: {
    roughness: 0.9,
    draw: (p) => {
      for (const [width, much] of [[9, 0.3], [7, 0.45], [5.6, 0.6]] as const) p.over(`rgba(214,170,108,${much})`, width, { blur: 10 });
      for (let i = 0; i < 5; i++) p.over('rgba(92,44,14,.45)', 4 + p.luck(), { x: p.luck() * 0.7 - 0.35, y: p.luck() * 0.7 - 0.35, blur: 5 });
      for (let i = 0; i < 3; i++) p.over('rgba(18,9,5,.85)', 2.4 + p.luck() * 0.5, { x: p.luck() * 0.4 - 0.2, y: p.luck() * 0.4 - 0.2 });
      p.only('inside');
      // The grain shows through, and some of it is grey with ash.
      for (let y = 3; y < SIZE; y += 4 + p.luck() * 8) {
        p.c.fillStyle = p.luck() < 0.5 ? `rgba(20,10,4,${0.2 + p.luck() * 0.3})` : `rgba(150,92,46,${0.2 + p.luck() * 0.35})`;
        p.c.fillRect(0, y, SIZE, 1 + p.luck() * 2);
      }
      p.specks(200, 7, () => `rgba(168,136,106,${p.luck() * 0.4})`);
    },
  },
  /** Frost that grew along the lines. */
  mine: {
    roughness: 0.4,
    glow: 0.05,
    draw: (p) => {
      p.over('rgba(150,214,240,.35)', 5, { blur: 16 });
      p.over('rgba(96,164,200,.75)', 2.8);
      p.over('#e4f7ff', 0.9, { hollow: true });
      // Needles, out from wherever there is ice.
      const { data } = p.c.getImageData(0, 0, SIZE, SIZE);
      for (let i = 0; i < 2000; i++) {
        const [x, y] = [p.luck() * SIZE, p.luck() * SIZE];
        if (data[(Math.floor(y) * SIZE + Math.floor(x)) * 4 + 3]! < 200) continue;
        const [a, far] = [Math.floor(p.luck() * 6) * (Math.PI / 3) + 0.26, 5 + p.luck() * 13];
        p.c.strokeStyle = p.luck() < 0.6 ? `rgba(214,242,255,${0.15 + p.luck() * 0.55})` : `rgba(48,104,140,${0.15 + p.luck() * 0.35})`;
        p.c.lineWidth = 0.7 + p.luck();
        p.c.beginPath();
        p.c.moveTo(x, y);
        p.c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
        p.c.stroke();
      }
    },
  },
  /** Gold inlay with a dark seam round it, tarnished, and with some of it picked out. */
  castle: {
    metalness: 0.55,
    roughness: 0.38,
    glow: 0.06,
    draw: (p) => {
      p.over('rgba(8,6,5,.9)', 4.4, { blur: 6 });
      p.over('#7a5216', 3.2);
      p.over('#b07c22', 2.6, { x: -0.12, y: -0.14 });
      p.only('inside');
      p.specks(260, 22, () => (p.luck() < 0.65 ? `rgba(44,30,12,${p.luck() * 0.5})` : `rgba(240,196,96,${p.luck() * 0.35})`));
      p.scratches(30, 0.4);
      // A border engraved just inside the edge.
      p.over('rgba(30,19,7,.8)', 1.5, { hollow: true });
      p.over('#e9bd5c', 0.7, { x: -0.08, y: -0.08, hollow: true });
      p.specks(80, 5, () => 'rgba(12,9,8,.8)');
    },
  },
  /** Cut deep into the stone. Light catches the lower edge, and moss has found the rest. */
  jungle: {
    roughness: 0.95,
    draw: (p) => {
      p.over('rgba(226,222,190,.85)', 3.8, { x: 0.35, y: 0.42 });
      p.over('rgba(120,116,92,.9)', 3.8);
      p.over('#12140f', 3, { x: -0.05, y: -0.05 });
      p.over('rgba(52,54,42,.9)', 1.5, { x: 0.3, y: 0.35 });
      p.only('inside');
      p.specks(260, 9, () => `rgba(${70 + p.luck() * 60},${112 + p.luck() * 60},38,${0.35 + p.luck() * 0.55})`);
      p.only('away');
      p.specks(60, 4, () => 'rgba(0,0,0,.8)');
    },
  },
  /** A crack in the shape of the symbol, with what is under the crust showing. */
  volcano: {
    roughness: 0.9,
    glow: 0.85,
    draw: (p) => {
      p.over('rgba(200,50,10,.35)', 5.5, { blur: 18 });
      for (let i = 0; i < 4; i++) p.over('rgba(16,9,7,.75)', 4 + p.luck(), { x: p.luck() * 0.6 - 0.3, y: p.luck() * 0.6 - 0.3 });
      p.over('#c8330a', 2.5, { hollow: true });
      p.over('#ff7a1c', 1.6, { hollow: true });
      p.over('#ffd76a', 0.7, { hollow: true });
      p.only('inside');
      // Bits of crust that float on it.
      p.specks(150, 9, () => `rgba(24,11,8,${0.45 + p.luck() * 0.5})`);
    },
  },
  /** Bent glass tubes: pink outside, white where the gas burns. */
  neon: {
    roughness: 0.3,
    glow: 1.1,
    draw: (p) => {
      p.over('rgba(255,40,150,.28)', 4.5, { blur: 34, hollow: true });
      p.over('rgba(255,40,150,.55)', 2.8, { blur: 16, hollow: true });
      p.over('#ff4fae', 1.9, { hollow: true });
      p.over('#ffe3f3', 0.8, { hollow: true });
    },
  },
  /** Cut into the stone in a painted field. Most of the red has gone, and some of the blue in the cut. */
  tomb: {
    roughness: 0.9,
    draw: (p) => {
      p.over('rgba(150,58,30,.55)', 6.4, { blur: 7 });
      p.over('rgba(236,206,150,.9)', 3.7, { x: 0.3, y: 0.36 });
      p.over('rgba(168,126,66,.95)', 3.7);
      p.over('#1c1109', 3, { x: -0.06, y: -0.06 });
      p.over('#23607c', 2, { x: 0.18, y: 0.2 });
      p.only('inside');
      p.specks(420, 8, () => (p.luck() < 0.6 ? `rgba(166,126,74,${0.4 + p.luck() * 0.5})` : `rgba(30,18,10,${p.luck() * 0.6})`));
      p.only('away');
      p.specks(150, 5, () => 'rgba(0,0,0,.85)');
    },
  },
};

const made = new Map<string, Mark>();

/** A symbol as it looks in one world. */
export function markOf(world: WorldId, { path, solid }: Symbol): Mark {
  const key = world + path;
  const old = made.get(key);
  if (old) return old;
  const el = document.createElement('canvas');
  el.width = el.height = SIZE;
  const { draw, metalness = 0, roughness = 0.8, glow = 0 } = STYLES[world];
  draw(new Pen(el.getContext('2d')!, new Path2D(path), solid === true));
  const map = new CanvasTexture(el);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const mark = { map, metalness, roughness, glow };
  made.set(key, mark);
  return mark;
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

/** The floor of the passage behind an open door, four by two tiles that do not show: a soft light, stronger while it is out of reach, and a patch under the pointer. */
export const wayOut = (): ShaderMaterial =>
  new ShaderMaterial({
    uniforms: { near: { value: 0 }, colour: { value: new Color() }, spot: { value: new Vector2(-9, 0) } },
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: 'varying vec2 at; void main() { at = vec2(uv.x * 4., (1. - uv.y) * 2.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
varying vec2 at; uniform float near; uniform vec3 colour; uniform vec2 spot;
void main() {
  float room = smoothstep(.35, .6, at.x);
  float side = min(at.y, 2. - at.y);
  float wash = (.16 + .5 * (1. - smoothstep(.0, .5, side))) * (1. - smoothstep(1.8, 3.9, at.x));
  vec2 off = abs(at - spot - .5);
  float patch_ = 1. - smoothstep(.3, .5, max(off.x, off.y));
  gl_FragColor = vec4(colour * wash * mix(1., .45, near) * room + vec3(.62, .85, .74) * patch_ * .5, 1.);
}`,
  });
