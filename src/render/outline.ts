import { CanvasTexture, Color, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three';
import { GRID_H, GRID_W } from '../engine/balance';

const DEEP = 0.3;
const matrix = new Matrix4();

/** The line, seen across: the line itself on the outside, then a faint glow going inwards. */
export function lineMap(bold = false): CanvasTexture {
  const el = document.createElement('canvas');
  el.width = 1;
  el.height = 64;
  const c = el.getContext('2d')!;
  // Dark on both sides of it, so that it shows on ice and white tiles too.
  c.fillStyle = bold ? 'rgba(4,12,14,.92)' : 'rgba(0,16,18,.75)';
  c.fillRect(0, 0, 1, bold ? 32 : 18);
  c.fillStyle = '#fff';
  c.fillRect(0, bold ? 9 : 4, 1, bold ? 13 : 10);
  if (!bold) {
    const g = c.createLinearGradient(0, 18, 0, 64);
    g.addColorStop(0, 'rgba(255,255,255,.34)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 18, 1, 46);
  }
  return new CanvasTexture(el);
}

/** A line round a group of tiles, bright at the edge and fading inwards. */
export class Outline {
  readonly mesh: InstancedMesh<PlaneGeometry, MeshBasicMaterial>;

  /** A `bold` one is thicker, with heavy dark edges and no glow, so that it stands out on top of any colour and any floor. */
  constructor(color: number, bold = false) {
    const map = lineMap(bold);
    // Lies along the top side of a tile, so turning it about the middle of the tile gives the other sides.
    const strip = new PlaneGeometry(1, DEEP).rotateX(-Math.PI / 2).translate(0, 0, DEEP / 2 - 0.5);
    this.mesh = new InstancedMesh(strip, new MeshBasicMaterial({ map, color: new Color(color), transparent: true, depthWrite: false, toneMapped: false }), GRID_W * GRID_H * 4);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5.5;
    this.mesh.count = 0;
  }

  /** Goes round every tile that is `inside`, whatever shape they make together. */
  draw(w: number, h: number, inside: (x: number, y: number) => boolean): void {
    const { mesh } = this;
    const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && inside(x, y);
    mesh.count = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!on(x, y)) continue;
        [on(x, y - 1), on(x - 1, y), on(x, y + 1), on(x + 1, y)].forEach((same, side) => {
          if (!same) mesh.setMatrixAt(mesh.count++, matrix.makeRotationY((side * Math.PI) / 2).setPosition(x + 0.5, 0.017, y + 0.5));
        });
      }
    }
    mesh.visible = mesh.count > 0;
    mesh.instanceMatrix.needsUpdate = true;
  }
}
