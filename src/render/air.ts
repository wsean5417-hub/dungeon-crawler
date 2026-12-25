/**
 * The air in the room, as a grid of small cubes. Each holds some smoke, mist and warmth, and knows which way
 * it is moving. Warm air rises, cold mist sinks, and anything moving through pushes it about. Only for show:
 * the rules never look at it.
 */
/** Cubes to a tile, along each side. */
const FINE = 4;
const CELL = 1 / FINE;
/** How high the air goes, in cubes. */
const TALL = 11;
/** Air never moves further than this many cubes in one step. */
const FASTEST = 2.5;

export class Air {
  readonly nx: number;
  readonly ny = TALL;
  readonly nz: number;
  readonly smoke: Float32Array;
  readonly mist: Float32Array;
  /** Above 0 is hot, below is cold. */
  readonly warmth: Float32Array;
  /** Speed in cubes a step. */
  private vx: Float32Array;
  private vy: Float32Array;
  private vz: Float32Array;
  private readonly push: Float32Array;
  private pressure: Float32Array;
  private readonly spare: Float32Array[];
  private readonly solid: Uint8Array;
  /** Room to work out how the air curls. */
  private readonly eddies: [Float64Array, Float64Array, Float64Array];
  /** Four numbers for each cube, for the graphics card: smoke, light from above, heat, mist. */
  readonly pixels: Uint8Array;
  /** The part of the room with anything in it, in cubes, or null when the air is clear. */
  box: { min: [number, number, number]; max: [number, number, number] } | null = null;
  private time = 0;

  constructor(w: number, h: number) {
    this.nx = w * FINE;
    this.nz = h * FINE;
    const n = this.nx * this.ny * this.nz;
    const grid = () => new Float32Array(n);
    [this.smoke, this.mist, this.warmth, this.vx, this.vy, this.vz, this.push, this.pressure] = [grid(), grid(), grid(), grid(), grid(), grid(), grid(), grid()];
    this.spare = [grid()];
    this.gas = grid();
    this.eddies = [new Float64Array(this.nx), new Float64Array(TALL), new Float64Array(TALL)];
    this.solid = new Uint8Array(n);
    this.pixels = new Uint8Array(n * 4);
  }

  /** Something air has to go round, in tiles. */
  block(x: number, z: number, height: number): void {
    this.around(x + 0.5, height / 2, z + 0.5, 0.42, (i, dx, _dy, dz) => {
      if (Math.abs(dx) < 0.42 && Math.abs(dz) < 0.42) this.solid[i] = 1;
    }, height / 2);
  }

  unblock(x: number, z: number): void {
    this.around(x + 0.5, 1, z + 0.5, 0.45, (i) => (this.solid[i] = 0), 2);
  }

  /** How fast the air moves at a point, in tiles a second. */
  flow(x: number, y: number, z: number, to: { x: number; y: number; z: number }): void {
    const [i, j, k] = [Math.floor(x * FINE), Math.floor(y * FINE), Math.floor(z * FINE)];
    const inside = this.awake && i >= 0 && j >= 0 && k >= 0 && i < this.nx && j < this.ny && k < this.nz;
    const at = i + this.nx * (j + this.ny * k);
    const speed = 30 / FINE;
    to.x = inside ? this.vx[at]! * speed : 0;
    to.y = inside ? this.vy[at]! * speed : 0;
    to.z = inside ? this.vz[at]! * speed : 0;
  }

  /** Runs `use` for every cube near a point. Positions are in tiles. */
  private around(x: number, y: number, z: number, r: number, use: (i: number, dx: number, dy: number, dz: number) => void, ry = r): void {
    const { nx, ny, nz } = this;
    const [x0, x1] = [Math.max(0, Math.floor((x - r) * FINE)), Math.min(nx - 1, Math.floor((x + r) * FINE))];
    const [y0, y1] = [Math.max(0, Math.floor((y - ry) * FINE)), Math.min(ny - 1, Math.floor((y + ry) * FINE))];
    const [z0, z1] = [Math.max(0, Math.floor((z - r) * FINE)), Math.min(nz - 1, Math.floor((z + r) * FINE))];
    for (let k = z0; k <= z1; k++) for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) use(i + nx * (j + ny * k), (i + 0.5) * CELL - x, (j + 0.5) * CELL - y, (k + 0.5) * CELL - z);
  }

  /** Lets out smoke or mist in a ball round a point. */
  puff(x: number, y: number, z: number, r: number, what: { smoke?: number; mist?: number; warmth?: number }): void {
    const lo = [x - r, y - r, z - r].map((v) => Math.floor(v * FINE));
    const hi = [x + r, y + r, z + r].map((v) => Math.floor(v * FINE));
    const most = [this.nx - 1, this.ny - 1, this.nz - 1];
    const { min, max } = (this.box ??= { min: [this.nx, this.ny, this.nz], max: [-1, -1, -1] });
    for (const a of [0, 1, 2] as const) {
      min[a] = Math.max(0, Math.min(min[a], lo[a]!));
      max[a] = Math.min(most[a]!, Math.max(max[a], hi[a]!));
    }
    this.around(x, y, z, r, (i, dx, dy, dz) => {
      const near = 1 - Math.hypot(dx, dy, dz) / r;
      if (near <= 0 || this.solid[i]) return;
      this.smoke[i] = Math.min(1.6, this.smoke[i]! + (what.smoke ?? 0) * near);
      this.mist[i] = Math.min(1, this.mist[i]! + (what.mist ?? 0) * near);
      if (what.warmth) this.warmth[i] = Math.max(-1, Math.min(2, this.warmth[i]! + what.warmth * near));
    });
    this.awake = true;
  }

  /** Pushes the air near a point one way. */
  stir(x: number, y: number, z: number, r: number, dx: number, dy: number, dz: number): void {
    if (!this.awake) return;
    this.around(x, y, z, r, (i, ax, ay, az) => {
      const near = Math.max(0, 1 - Math.hypot(ax, ay, az) / r);
      this.vx[i] = this.vx[i]! + dx * near;
      this.vy[i] = this.vy[i]! + dy * near;
      this.vz[i] = this.vz[i]! + dz * near;
    });
  }

  /** Blows the air away from a point. */
  burst(x: number, y: number, z: number, r: number, force: number): void {
    if (!this.awake) return;
    this.swelling = true;
    this.around(x, y, z, r, (i, ax, ay, az) => {
      const far = Math.hypot(ax, ay, az);
      const near = Math.max(0, 1 - far / r);
      const k = (force * near) / Math.max(far, 0.12);
      this.gas[i] = this.gas[i]! + force * near;
      this.vx[i] = this.vx[i]! + ax * k;
      this.vy[i] = this.vy[i]! + ay * k;
      this.vz[i] = this.vz[i]! + az * k;
    });
  }

  /** Air that is still swelling after a bang, in each cube. */
  private readonly gas: Float32Array;
  private swelling = false;
  awake = false;

  /** Moves the air on by a thirtieth of a second. */
  step(): void {
    if (!this.awake || !this.box) return;
    const { nx, ny, nz, smoke, mist, warmth, solid, push, gas } = this;
    const [sy, sz] = [nx, nx * ny];
    const [x0, x1, y1, z0, z1] = this.region();
    this.time += 1 / 30;
    const t = this.time;
    const { vx, vy, vz } = this;
    // Rising, sinking, and small eddies that make it curl. Those are the same along whole rows, and sines are slow.
    const swirl = 0.014;
    const [alongX, highX, highZ] = this.eddies;
    for (let x = x0; x <= x1; x++) alongX[x] = Math.sin(x * 0.8 - t * 1.1);
    for (let j = 0; j <= y1; j++) {
      highX[j] = Math.cos(j * 0.9 - t * 0.9);
      highZ[j] = Math.cos(j * 0.8 + t * 0.7);
    }
    for (let k = z0; k <= z1; k++) {
      const alongZ = Math.sin(k * 0.7 + t * 1.3);
      for (let j = 0; j <= y1; j++) for (let x = x0, i = x0 + sy * j + sz * k; x <= x1; x++, i++) {
        if (solid[i]) {
          vx[i] = vy[i] = vz[i] = 0;
          continue;
        }
        const stuff = smoke[i]! + mist[i]!;
        if (stuff > 0.004) {
          vy[i] = vy[i]! + Math.min(warmth[i]!, 0.55) * 0.13 - mist[i]! * 0.012 + smoke[i]! * 0.004;
          vx[i] = vx[i]! + alongZ * highX[j]! * swirl;
          vz[i] = vz[i]! + alongX[x]! * highZ[j]! * swirl;
        }
        vx[i] = Math.max(-FASTEST, Math.min(FASTEST, vx[i]! * 0.985));
        vy[i] = Math.max(-FASTEST, Math.min(FASTEST, vy[i]! * 0.985));
        vz[i] = Math.max(-FASTEST, Math.min(FASTEST, vz[i]! * 0.985));
      }
    }
    // Air cannot pile up, so where more flows in than out it pushes back. This is what makes smoke roll.
    for (let k = z0; k <= z1; k++) for (let j = 0; j <= y1; j++) for (let x = x0, i = x0 + sy * j + sz * k; x <= x1; x++, i++) {
      const l = x ? vx[i - 1]! : 0;
      const r = x < nx - 1 ? vx[i + 1]! : 0;
      const d = j ? vy[i - sy]! : 0;
      // It can leave through the top.
      const u = j < ny - 1 ? vy[i + sy]! : vy[i]!;
      const b = k ? vz[i - sz]! : 0;
      const f = k < nz - 1 ? vz[i + sz]! : 0;
      push[i] = (r - l + u - d + f - b) * 0.5 - gas[i]!;
    }
    if (this.swelling) {
      let much = 0;
      for (let i = 0; i < gas.length; i++) much = Math.max(much, (gas[i] = gas[i]! * 0.55));
      this.swelling = much > 0.01;
      if (!this.swelling) gas.fill(0);
    }
    let p = this.pressure;
    let q = this.spare[0]!;
    for (let n = 0; n < 8; n++) {
      for (let k = z0; k <= z1; k++) for (let j = 0; j <= y1; j++) {
        // This runs more often than anything else here, so what is the same along a row is worked out once.
        const row = sy * j + sz * k;
        const [down, up, back, front] = [j > 0 ? sy : 0, j < ny - 1, k > 0 ? sz : 0, k < nz - 1 ? sz : 0];
        for (let i = row + x0; i <= row + x1; i++) {
          const here = p[i]!;
          const sum =
            (i > row && !solid[i - 1] ? p[i - 1]! : here) + (i < row + nx - 1 && !solid[i + 1] ? p[i + 1]! : here) +
            (solid[i - down] ? here : p[i - down]!) + (up ? (solid[i + sy] ? here : p[i + sy]!) : 0) +
            (solid[i - back] ? here : p[i - back]!) + (solid[i + front] ? here : p[i + front]!);
          q[i] = (sum - push[i]!) / 6;
        }
      }
      [p, q] = [q, p];
    }
    this.pressure = p;
    this.spare[0] = q;
    for (let k = z0; k <= z1; k++) for (let j = 0; j <= y1; j++) for (let x = x0, i = x0 + sy * j + sz * k; x <= x1; x++, i++) {
      if (solid[i]) continue;
      const here = p[i]!;
      vx[i] = vx[i]! - ((x < nx - 1 ? p[i + 1]! : here) - (x ? p[i - 1]! : here)) * 0.5;
      vy[i] = vy[i]! - ((j < ny - 1 ? p[i + sy]! : 0) - (j ? p[i - sy]! : here)) * 0.5;
      vz[i] = vz[i]! - ((k < nz - 1 ? p[i + sz]! : here) - (k ? p[i - sz]! : here)) * 0.5;
    }
    this.carry();
    this.fill();
  }

  /** Everything in the air goes where the air goes. */
  private carry(): void {
    const { nx, ny, nz, smoke, mist, warmth, solid, vx, vy, vz } = this;
    const [sy, sz] = [nx, nx * ny];
    const [x0, x1, y1, z0, z1] = this.region();
    const from = [smoke, mist, warmth, vx, vy, vz];
    const to = (this.moved ??= from.map((f) => new Float32Array(f.length)));
    const [s0, m0, w0, a0, b0, d0] = from as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array];
    const [s1, m1, w1, a1, b1, d1] = to as typeof from as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array, Float32Array];
    for (let k = z0; k <= z1; k++) for (let j = 0; j <= y1; j++) for (let x = x0, i = x0 + sy * j + sz * k; x <= x1; x++, i++) {
      if (solid[i]) {
        s1[i] = m1[i] = w1[i] = a1[i] = b1[i] = d1[i] = 0;
        continue;
      }
      // Look back to where this cube's air came from, and mix the eight cubes around there.
      const px = Math.max(0, Math.min(nx - 1.001, x - vx[i]!));
      const py = Math.max(0, Math.min(ny - 1.001, j - vy[i]!));
      const pz = Math.max(0, Math.min(nz - 1.001, k - vz[i]!));
      const [ix, iy, iz] = [px | 0, py | 0, pz | 0];
      const [fx, fy, fz] = [px - ix, py - iy, pz - iz];
      const a = ix + nx * (iy + ny * iz);
      const [gx, gy, gz] = [1 - fx, 1 - fy, 1 - fz];
      const c0 = gx * gy * gz, c1 = fx * gy * gz, c2 = gx * fy * gz, c3 = fx * fy * gz, c4 = gx * gy * fz, c5 = fx * gy * fz, c6 = gx * fy * fz, c7 = fx * fy * fz;
      const b = a + sy, c = a + sz, d = b + sz;
      s1[i] = (s0[a]! * c0 + s0[a + 1]! * c1 + s0[b]! * c2 + s0[b + 1]! * c3 + s0[c]! * c4 + s0[c + 1]! * c5 + s0[d]! * c6 + s0[d + 1]! * c7) * 0.991;
      m1[i] = (m0[a]! * c0 + m0[a + 1]! * c1 + m0[b]! * c2 + m0[b + 1]! * c3 + m0[c]! * c4 + m0[c + 1]! * c5 + m0[d]! * c6 + m0[d + 1]! * c7) * 0.985;
      w1[i] = (w0[a]! * c0 + w0[a + 1]! * c1 + w0[b]! * c2 + w0[b + 1]! * c3 + w0[c]! * c4 + w0[c + 1]! * c5 + w0[d]! * c6 + w0[d + 1]! * c7) * 0.965;
      a1[i] = a0[a]! * c0 + a0[a + 1]! * c1 + a0[b]! * c2 + a0[b + 1]! * c3 + a0[c]! * c4 + a0[c + 1]! * c5 + a0[d]! * c6 + a0[d + 1]! * c7;
      b1[i] = b0[a]! * c0 + b0[a + 1]! * c1 + b0[b]! * c2 + b0[b + 1]! * c3 + b0[c]! * c4 + b0[c + 1]! * c5 + b0[d]! * c6 + b0[d + 1]! * c7;
      d1[i] = d0[a]! * c0 + d0[a + 1]! * c1 + d0[b]! * c2 + d0[b + 1]! * c3 + d0[c]! * c4 + d0[c + 1]! * c5 + d0[d]! * c6 + d0[d + 1]! * c7;
    }
    for (let k = z0; k <= z1; k++) for (let j = 0; j <= y1; j++) for (let i = sy * j + sz * k + x0, end = i + x1 - x0; i <= end; i++) {
      s0[i] = s1[i]!;
      m0[i] = m1[i]!;
      w0[i] = w1[i]!;
      a0[i] = a1[i]!;
      b0[i] = b1[i]!;
      d0[i] = d1[i]!;
    }
  }
  /** The part of the room worth working on: where there is something in the air, and a little round it. */
  private region(): [x0: number, x1: number, y1: number, z0: number, z1: number] {
    const { min, max } = this.box!;
    return [Math.max(0, min[0] - 5), Math.min(this.nx - 1, max[0] + 5), Math.min(this.ny - 1, max[1] + 5), Math.max(0, min[2] - 5), Math.min(this.nz - 1, max[2] + 5)];
  }
  private moved: Float32Array[] | null = null;

  /** Works out how much light reaches each cube, and where there is anything to draw. */
  private fill(): void {
    const { nx, ny, nz, smoke, mist, warmth, pixels } = this;
    const min: [number, number, number] = [nx, ny, nz];
    const max: [number, number, number] = [-1, -1, -1];
    const [x0, x1, y1, z0, z1] = this.region();
    for (let k = z0; k <= z1; k++) for (let x = x0; x <= x1; x++) {
      let light = 1;
      for (let j = y1; j >= 0; j--) {
        const i = x + nx * (j + ny * k);
        const [s, m] = [smoke[i]!, mist[i]!];
        const o = i * 4;
        pixels[o] = Math.min(255, s * 160);
        pixels[o + 1] = light * 255;
        pixels[o + 2] = Math.max(0, Math.min(255, warmth[i]! * 170));
        pixels[o + 3] = Math.min(255, m * 255);
        if (s || m) light *= Math.exp(-(s + m * 0.4) * 0.55);
        if (s + m < 0.012) continue;
        if (x < min[0]) min[0] = x;
        if (j < min[1]) min[1] = j;
        if (k < min[2]) min[2] = k;
        if (x > max[0]) max[0] = x;
        if (j > max[1]) max[1] = j;
        if (k > max[2]) max[2] = k;
      }
    }
    this.box = max[0] < 0 ? null : { min, max };
    if (this.box) return;
    // Nothing left: rest until the next puff.
    this.awake = false;
    for (const f of [smoke, mist, warmth, this.vx, this.vy, this.vz, this.pressure, this.gas]) f.fill(0);
  }
}
