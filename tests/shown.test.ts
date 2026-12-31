import { expect, test } from 'vitest';
import { applyAction } from '../src/engine/fight';
import { makeTest } from '../src/engine/rooms';
import { NATURES } from '../src/engine/scenarios';
import type { BossKind, EnemyKind, GameEvent, WorldId } from '../src/engine/types';
import { BOSSES, WORLDS } from '../src/engine/worlds';
import { SOUNDS } from '../src/ui/soundlist';
import { castOf, type Star, Theatre } from '../src/ui/theatre';

const YOU = { what: 'player', melee: 'sword', gun: 'handgun' } as Star;
/** What the sound list shows for each sound: on whom, and which of their turns. */
function shown() {
  const theatre = Object.create(Theatre.prototype) as Theatre;
  const index = theatre.index(YOU);
  return (id: string) => {
    const it = index.get(id);
    return it && `${it.who.name.replace(/ 2$/, '')}: ${castOf(it.who.star)[it.at[0]]!.turns[it.at[1]]!.name}`;
  };
}
test('a sound shows the very thing it is named after', () => {
  const of = shown();
  const want: Record<string, string> = {
    'twins-attack': 'Twin: Punches you', 'twins-throw': 'Twin: One throws the other', 'twins-land': 'Twin: One throws the other', 'twins-death': 'Twin: Dies',
    'queen-call': 'Hive Queen: She lays eggs', 'queen-sting': 'Hive Queen: Stings you', 'commander-attack': 'Commander: He gives an order',
    'beetle-attack': 'Beetle: Butts you with its horn', 'yeti-attack': 'Yeti: Yeti leaps', spit: 'Spitter: Spitter spits',
    'mummy-rise': 'Mummy: Gets up again', 'scarabs-death': 'Scarab swarm: Dies', 'captain-anchor': 'The Captain: He throws the anchor', 'root-seed': 'Old Mother Root: She spits a seed', 'cannoneer-fuse': 'Cannoneer: Cannoneer fires', 'burrower-ready': 'Burrower: Digger comes up', 'beetle-ready': 'Beetle: Beetle rolls',
  };
  for (const [id, what] of Object.entries(want)) expect(of(id), SOUNDS[id]!.name).toBe(what);
});

const deed = (e: GameEvent) => (e.type === 'attack' ? `attack ${e.style}` : e.type === 'strike' ? `strike ${e.trick}` : e.type === 'fling' ? `fling ${e.how}` : e.type === 'smash' || e.type === 'charge' || e.type === 'lob' || e.type === 'order' ? e.type : '');
test('whatever anybody does in a fight can be watched in the testing area', () => {
  const did = new Set<string>();
  const fights: [world: WorldId, kinds: EnemyKind[], boss?: BossKind][] = [
    ...(Object.keys(WORLDS) as WorldId[]).flatMap((w) => WORLDS[w].kinds.map((k): [WorldId, EnemyKind[]] => [w, [k, k]])),
    ...BOSSES.map(({ kind, home }): [WorldId, EnemyKind[], BossKind] => [home, [], kind]),
  ];
  for (const [world, kinds, boss] of fights) for (let seed = 0; seed < 25; seed++) {
    let s = makeTest('plain', kinds, seed, { id: 'me', name: 'You' }, { world, ...(boss && { boss }) });
    for (let round = 0; round < 20 && s.status === 'fighting'; round++) {
      s.players[0]!.hp = 20;
      const r = applyAction(s, 'me', { type: 'end' });
      if (!r.ok) break;
      const who = new Map([...s.enemies, ...r.state.enemies].map((e) => [e.id, e.kind]));
      for (const e of r.events) if ('id' in e && who.has(e.id) && deed(e)) did.add(`${who.get(e.id)} ${deed(e)}`);
      s = r.state;
    }
  }
  expect(did.size).toBeGreaterThan(40);
  const seen = new Set<string>();
  for (const kind of new Set([...did].map((d) => d.split(' ')[0] as EnemyKind))) NATURES[kind].forEach((nature, i) => {
    for (const b of castOf({ what: 'enemy', kind, nature, shape: `${kind} ${i}` })) for (const t of b.turns) {
      const scene = t.acts[0]!.scene();
      for (const e of scene.events) if ('id' in e) seen.add(`${scene.state.enemies.find((o) => o.id === e.id)?.kind} ${deed(e)}`);
    }
  });
  // The second ring of the same blow.
  expect([...did].filter((d) => !seen.has(d) && d !== 'hammerer strike outer')).toEqual([]);
}, 60_000);
