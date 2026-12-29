/** The testing area has one of everything, and nothing stands in anything else. */
import { expect, test, vi } from 'vitest';
import { NATURES } from '../src/engine/scenarios';
import { BOSSES, WORLD_IDS, WORLDS } from '../src/engine/worlds';
import { armsIn } from '../src/render/arsenal';
import { THEMES } from '../src/render/theme';
import { kindsOf } from '../src/render/worlds/covers';
import { newSetup, showroom } from '../src/ui/testing';

vi.setConfig({ testTimeout: 60_000 });

test.each(WORLD_IDS)('the hall of %s has one of everything', (world) => {
  const setup = newSetup();
  setup.look.world = world;
  const { state, exhibits, pins, high } = showroom(setup);
  const kinds = new Set(state.enemies.map((e) => e.kind));
  for (const kind of WORLDS[world].kinds) for (const nature of NATURES[kind]) expect(state.enemies.some((e) => e.kind === kind && e.nature === nature), `${kind} ${nature}`).toBe(true);
  // Its own boss, and nobody else's.
  for (const { kind, home } of BOSSES) expect(kinds.has(kind), kind).toBe(home === world);
  for (const { name } of THEMES[world].floors) expect(pins.some((p) => p.area === 'floors' && p.text.endsWith(name)), name).toBe(true);
  expect(exhibits.filter((e) => e.what === 'crate')).toHaveLength(kindsOf(world, false));
  expect(exhibits.filter((e) => e.what === 'tall')).toHaveLength(kindsOf(world, true));
  const weapons = pins.filter((p) => p.area === 'weapons').map((p) => p.text);
  expect(weapons).toEqual(expect.arrayContaining(['Sword', 'Dagger', 'Battle axe', 'Handgun', 'Shotgun', 'Grenade', 'Energy sword', ...armsIn(world).map((a) => a.name)]));
  for (const { name, shape } of armsIn(world)) expect(shape.getAttribute('position').count, name).toBeGreaterThan(10);
  expect(new Set(pins.map((p) => p.text)).size, 'two things have the same name').toBe(pins.length);
  // Everything is inside, and nobody stands in the samples of the floors.
  for (const p of pins) {
    expect(p.x, p.text).toBeGreaterThan(-0.3);
    expect(p.x, p.text).toBeLessThan(state.w - 0.7);
    if (p.area !== 'floors') expect(p.y, p.text).toBeLessThan(high - 4.5);
  }
  const placed = pins.filter((p) => p.area !== 'floors');
  for (const [i, a] of placed.entries()) for (const b of placed.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.text} and ${b.text}`).toBeGreaterThan(0.95);
});
