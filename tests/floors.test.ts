import { describe, expect, it } from 'vitest';
import type { RoomKind } from '../src/engine/types';
import type { WorldId } from '../src/engine/worlds';
import { area, lay, type Plan, type Way } from '../src/render/ground';
import { lookFor } from '../src/render/looks';
import { THEMES } from '../src/render/theme';
import { dice } from '../src/engine/random';

const PLAN: Plan = { w: 12, h: 8, doors: [6], entry: 2 };
const WORLDS = Object.keys(THEMES) as WorldId[];

describe('floors', () => {
  it('has at least four quiet floors in every world, and twice as many as there were', () => {
    for (const world of WORLDS) {
      const { floors } = THEMES[world];
      expect(floors.length, world).toBeGreaterThanOrEqual(12);
      expect(floors.filter((f) => !f.small).length, world).toBeGreaterThanOrEqual(4);
      expect(new Set(floors.map((f) => f.name)).size).toBe(floors.length);
      for (const f of floors) for (const i of f.beside ?? []) expect(floors[i], `${f.name} ${i}`).toBeTruthy();
    }
  });

  it('never fills a room with a bold one, and always lays the same room the same way', () => {
    for (const world of WORLDS) for (let room = 0; room < 60; room++) {
      const { floors } = THEMES[world];
      const kinds: RoomKind[] = ['plain', 'lair', 'nest', 'lamps', 'circuit'];
      const look = lookFor(world, 5, room, kinds[room % 5]!);
      const of = () => lay(floors, look.floor as number, look.seed, PLAN, look.also);
      const coats = of();
      expect(coats[0]!.floor.small).toBeUndefined();
      expect(coats.length).toBeLessThanOrEqual(3);
      expect(coats.slice(1).every((c) => c.at)).toBe(true);
      const print = (list: typeof coats) => list.map((c) => [c.floor.name, ...Array.from({ length: 96 }, (_, i) => (c.at ? c.at((i % 12) + 0.5, Math.floor(i / 12) + 0.5) : 0).toFixed(3))]);
      expect(print(of())).toEqual(print(coats));
    }
  });

  it('mixes most rooms, and most of any room is its main floor', () => {
    let [mixed, bold, all] = [0, 0, 0];
    for (const world of WORLDS) for (let room = 0; room < 40; room++) {
      const look = lookFor(world, 77 + room, room % 8, 'plain');
      const coats = lay(THEMES[world].floors, look.floor as number, look.seed, PLAN);
      all++;
      if (coats.length > 1) mixed++;
      if (coats.some((c) => c.floor.small)) bold++;
    }
    expect(mixed / all).toBeGreaterThan(0.75);
    expect(bold / all).toBeGreaterThan(0.2);
    expect(bold / all).toBeLessThan(0.7);
  });

  it('never cuts a room in two along its length', () => {
    for (const world of WORLDS) for (let room = 0; room < 60; room++) for (const y of [1, 2, 6, 7]) {
      const look = lookFor(world, 300 + room, room % 8, 'plain');
      for (const { floor, at } of lay(THEMES[world].floors, look.floor as number, look.seed, { w: 12, h: 8, doors: [y], entry: y }).slice(1)) {
        if (floor.soft || !at) continue;
        const full = Array.from({ length: 8 }, (_, r) => Array.from({ length: 12 }, (_, x) => at(x + 0.5, r + 0.5) > 0).every(Boolean)).filter(Boolean).length;
        expect(full, `${world} ${floor.name}`).toBeLessThan(2);
      }
    }
  });

  it('lays hard floors along the lines between tiles', () => {
    for (const way of ['door', 'path', 'wall', 'middle', 'spots', 'row'] as Way[]) for (let seed = 0; seed < 20; seed++) {
      const at = area(way, false, PLAN, dice(seed));
      for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) {
        const inside = [[0.05, 0.05], [0.95, 0.05], [0.5, 0.5], [0.05, 0.95], [0.95, 0.95]].map(([dx, dy]) => at(x + dx!, y + dy!) > 0);
        expect(new Set(inside).size, `${way} ${seed} ${x},${y}`).toBe(1);
      }
    }
  });
});
