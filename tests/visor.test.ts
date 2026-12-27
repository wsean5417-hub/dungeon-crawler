import { describe, expect, it } from 'vitest';
import { applyAction } from '../src/engine/fight';
import { dice, mix } from '../src/engine/random';
import { makeTest } from '../src/engine/rooms';
import { WORLD_IDS, WORLDS } from '../src/engine/worlds';
import { damageAt } from '../src/ui/glass';
import { newsOf } from '../src/ui/news';
import { randomAction } from './fuzz';

describe('the glass', () => {
  it('breaks by the share of full health, whatever that is', () => {
    for (const max of [20, 26, 32, 38]) {
      for (let hp = 0; hp <= max; hp++) {
        const left = hp / max;
        expect(damageAt(hp, max), `${hp} of ${max}`).toBe(left > 0.75 ? 0 : left > 0.5 ? 1 : left > 1 / 3 ? 2 : left > 0.15 ? 3 : 4);
      }
    }
  });
});

describe('what the corner says', () => {
  it('knows how everybody died', () => {
    const seen = new Set<string>();
    for (const world of WORLD_IDS) {
      for (let seed = 1; seed <= 12; seed++) {
        let s = makeTest('store', WORLDS[world].kinds, seed, { id: 'me', name: 'You', grenades: 2 }, { world });
        // Weak enough to fall to anything.
        for (const e of s.enemies) e.hp = 2;
        for (let i = 0; i < 150 && s.status === 'fighting'; i++) {
          const r = applyAction(s, 'me', randomAction(s, 'me', dice(mix(seed, i))));
          if (!r.ok) continue;
          const here = new Set(r.state.enemies.map((e) => e.id));
          for (const e of s.enemies) {
            // Whoever blows themselves up was not hit by anything, so nothing is said.
            if (here.has(e.id) || !JSON.stringify(r.events).match(`"target":"${e.id}","damage":\\d+,"hp":(0|-)`)) continue;
            const news = newsOf(s, r.events, e.id);
            expect(news).toContain(e.name);
            expect(news, JSON.stringify(r.events)).not.toContain('is no more');
            seen.add(news.replace(e.name, ''));
          }
          s = r.state;
        }
      }
    }
    expect(seen.size).toBeGreaterThan(8);
  });
});
