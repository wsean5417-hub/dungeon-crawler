import { describe, expect, it } from 'vitest';
import { applyAction } from '../src/engine/fight';
import { buyItem, kitOf, newProfile } from '../src/engine/profile';
import { enterRoom, startCampaign } from '../src/engine/run';
import { parse, type Save } from '../src/ui/save';

const profile = buyItem({ ...newProfile(), earned: 300 }, 'axe');
const run = startCampaign(9, [{ id: 'me', name: 'You', ...kitOf(profile) }]);
const fight = (() => {
  const r = applyAction(enterRoom(run), 'me', { type: 'defend' });
  if (!r.ok) throw new Error(r.reason);
  return r.state;
})();
const write = (change: Record<string, unknown> = {}, build = 'a') => JSON.stringify({ build, profile, run, fight, ...change } satisfies Partial<Save> & { build: string });

describe('saved progress', () => {
  it('comes back as it was, in the middle of a turn', () => {
    expect(parse(write(), 'a')).toEqual({ profile, run, fight: JSON.parse(JSON.stringify(fight)) });
  });
  it('begins the room afresh after a new version of the game, and keeps the rest', () => {
    expect(parse(write(), 'b')).toEqual({ profile, run, fight: null });
  });
  it('drops only what makes no sense', () => {
    for (const bad of [{ ...run, lives: 99 }, { ...run, lives: 0 }, { ...run, room: 3 }, { ...run, room: -1 }, { ...run, players: [] }, { ...run, path: ['nowhere'] }, { ...run, seed: 'x' }, { ...run, world: 'moon' }, { ...run, status: 'over' }, 5, [], 'run'])
      expect(parse(write({ run: bad }), 'a')).toEqual({ profile, run: null, fight: null });
    for (const bad of [{}, 7, { ...fight, players: [] }, { ...fight, w: 40 }, { ...fight, status: 'lost' }, { ...fight, puzzle: undefined }])
      expect(parse(write({ fight: bad }), 'a')).toEqual({ profile, run, fight: null });
  });
  it('starts over if it cannot be read at all', () => {
    for (const text of ['', '{', 'null', '5', '{"profile":{"earned":-4}}', write({ profile: { ...profile, owned: [] } })]) expect(parse(text, 'a')).toBeNull();
  });
});
