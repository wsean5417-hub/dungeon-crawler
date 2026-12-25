import { describe, expect, it } from 'vitest';
import { Air } from '../src/render/air';

const sum = (f: Float32Array) => f.reduce((a, b) => a + b, 0);
/** The average height of the smoke, in cubes. */
function height(air: Air, f: Float32Array) {
  let much = 0;
  f.forEach((v, i) => (much += v * (Math.floor(i / air.nx) % air.ny)));
  return much / sum(f);
}
const middle = (air: Air) => {
  let much = 0;
  air.smoke.forEach((v, i) => (much += v * (i % air.nx)));
  return much / sum(air.smoke);
};
const run = (air: Air, steps: number) => {
  for (let i = 0; i < steps; i++) air.step();
};

describe('the air', () => {
  it('lets hot smoke rise and cold mist lie low', () => {
    const [hot, cold] = [new Air(6, 6), new Air(6, 6)];
    hot.puff(3, 0.5, 3, 0.5, { smoke: 1, warmth: 1 });
    cold.puff(3, 0.8, 3, 0.5, { mist: 1, warmth: -0.5 });
    const [a, b] = [height(hot, hot.smoke), height(cold, cold.mist)];
    run(hot, 25);
    run(cold, 25);
    expect(height(hot, hot.smoke)).toBeGreaterThan(a + 1);
    expect(height(cold, cold.mist)).toBeLessThan(b);
  });

  it('is pushed along, and goes round crates', () => {
    const air = new Air(8, 6);
    air.block(5, 2, 1.3);
    air.puff(3, 0.6, 3, 0.7, { smoke: 1 });
    const before = middle(air);
    for (let i = 0; i < 15; i++) {
      air.stir(3 + i * 0.1, 0.6, 3, 0.8, 0.5, 0, 0);
      air.step();
    }
    expect(middle(air)).toBeGreaterThan(before + 1);
    const inside = 5.5 * 4 + air.nx * (2 + air.ny * 2.5 * 4);
    expect(air.smoke[Math.floor(inside)]).toBe(0);
  });

  it('clears by itself, and then costs nothing', () => {
    const air = new Air(6, 6);
    air.puff(3, 0.5, 3, 0.6, { smoke: 1.5, warmth: 1 });
    air.burst(3, 0.3, 3, 2, 3);
    run(air, 900);
    expect([air.awake, air.box]).toEqual([false, null]);
  });

  it('never blows up, however hard it is pushed', () => {
    const air = new Air(12, 10);
    for (let i = 0; i < 120; i++) {
      air.puff((i * 7) % 12, 0.5, (i * 3) % 10, 1, { smoke: 2, warmth: 2 });
      air.burst((i * 5) % 12, 0.3, (i * 11) % 10, 3, 50);
      air.step();
    }
    expect([air.smoke, air.mist, air.warmth].every((f) => f.every((v) => Number.isFinite(v) && Math.abs(v) < 3))).toBe(true);
  });
});
