import { unaware } from './grid';
import type { Action, EnemyKind, FightState, GameEvent, GunKind, Hit, MeleeKind } from './types';
import { BOSSES, WORLD_IDS, WORLDS } from './worlds';

/** Everyone there is to meet: the worlds' own enemies in order, and then the bosses. */
export const KINDS: EnemyKind[] = [...WORLD_IDS.flatMap((w) => WORLDS[w].kinds), ...BOSSES.map((b) => b.kind), 'claude'];
/** What a player's own damage came from. `other` is a counter, a trap or an enemy that was in the way of another. */
export const TOOLS = ['sword', 'dagger', 'axe', 'handgun', 'shotgun', 'grenade', 'barrel', 'shove', 'hazard', 'other'] as const;
/** How enemies died. Someone unaware counts as that as well as by what did it. */
export const WAYS = ['melee', 'projectile', 'explosion', 'hazard', 'shove', 'aimed', 'unaware', 'friendly'] as const;
/** Things without anyone behind them that hurt a player. */
export const TRAPS = ['explosion', 'hazard', 'puzzle'] as const;
/** Everything else that is counted, one number each. */
export const PLAIN = [
  'taken', 'biggest', 'healed', 'downs', 'attacked', 'blocked', 'parries', 'winds', 'shots', 'swings', 'shoves', 'stuns', 'grenades', 'barrels', 'crates', 'friends',
  'rooms', 'slipped', 'puzzles', 'boxes', 'mirrors', 'lamps', 'walked', 'slid', 'hints', 'goals', 'cells', 'idle', 'turns', 'seconds', 'lives', 'xp',
  'runs', 'wins', 'fastest', 'worlds', 'endless', 'rush',
] as const;
export type StatId = (typeof PLAIN)[number] | `kill.${EnemyKind}` | `from.${EnemyKind | (typeof TRAPS)[number]}` | `dealt.${(typeof TOOLS)[number]}` | `by.${(typeof WAYS)[number]}`;

/** Whatever has been counted so far. Anything left out is 0. Plain JSON, so it can be saved as is. */
export type Tally = Partial<Record<StatId, number>>;

const KNOWN = new Set<string>([...PLAIN, ...KINDS.flatMap((k) => [`kill.${k}`, `from.${k}`]), ...TRAPS.map((t) => `from.${t}`), ...TOOLS.map((t) => `dealt.${t}`), ...WAYS.map((w) => `by.${w}`)]);
/** Not added up: the highest counts, or for `fastest` the lowest. */
const HIGHEST = new Set<string>(['biggest', 'worlds', 'endless', 'rush']);
const MOST = 999_999_999;

export const stat = (tally: Tally | undefined, id: StatId) => tally?.[id] ?? 0;

/** Both together, as a new one. Taking something back can make a number in `b` negative, but never the result. */
export function add(a: Tally | undefined, b: Tally): Tally {
  const sum: Tally = { ...a };
  for (const [key, n] of Object.entries(b) as [StatId, number][]) {
    const had = sum[key] ?? 0;
    const now = HIGHEST.has(key) ? Math.max(had, n) : key === 'fastest' ? (had ? Math.min(had, n) : n) : had + n;
    if (now > 0) sum[key] = Math.min(MOST, now);
    else delete sum[key];
  }
  return sum;
}

/** What makes sense of something that was saved. Numbers it does not know are left out. */
export function checkTally(value: unknown): Tally {
  const tally: Tally = {};
  if (typeof value !== 'object' || value === null) return tally;
  for (const [key, n] of Object.entries(value)) if (KNOWN.has(key) && Number.isInteger(n) && n > 0) tally[key as StatId] = Math.min(MOST, n);
  return tally;
}

export const kills = (tally: Tally | undefined, kinds: EnemyKind[] = KINDS) => kinds.reduce((n, k) => n + stat(tally, `kill.${k}`), 0);
export const dealt = (tally: Tally | undefined) => TOOLS.reduce((n, t) => n + stat(tally, `dealt.${t}`), 0);

/** Counts an action of `me`, and everything that followed from it. */
export function count(before: FightState, after: FightState, events: GameEvent[], me: string, action: Action): Tally {
  const tally: Tally = {};
  const more = (id: StatId, n = 1) => void (n && (tally[id] = (tally[id] ?? 0) + n));
  const kinds = new Map<string, EnemyKind>(before.enemies.map((e) => [e.id, e.kind]));
  const napping = new Set(before.enemies.filter((e) => unaware(before, e)).map((e) => e.id));
  const player = before.players.find((p) => p.id === me)!;
  const mates = new Set(before.players.filter((p) => p.id !== me).map((p) => p.id));
  const icy = (path: { x: number; y: number }[]) => path.filter((t) => before.floor.some((f) => f.kind === 'ice' && f.x === t.x && f.y === t.y)).length;
  // A mummy counts when it first falls to pieces, and never again.
  const dead = new Set(before.enemies.filter((e) => e.fell).map((e) => e.id));

  /** What `by` did, with which tool and in which way. */
  const land = (hits: Hit[], by: string | null, tool: (typeof TOOLS)[number], way: (typeof WAYS)[number], trap: (typeof TRAPS)[number] = 'hazard') => {
    for (const h of hits) {
      const kind = kinds.get(h.target);
      if (kind) {
        // What a teammate did is theirs to count.
        if (by && mates.has(by)) continue;
        more(`dealt.${tool}`, h.damage);
        if (by === me) tally.biggest = Math.max(tally.biggest ?? 0, h.damage);
        if (h.hp > 0 || dead.has(h.target)) continue;
        dead.add(h.target);
        more(`kill.${kind}`);
        more(`by.${way}`);
        // A blow wakes everyone before it lands. By the time of an aimed shot they may have noticed by themselves.
        if (by === me && way !== 'aimed' && napping.has(h.target)) more('by.unaware');
      } else if (h.target === me) {
        const foe = by ? kinds.get(by) : undefined;
        if (foe) more('attacked');
        if (h.parried) more('parries');
        if (h.saved) more('winds');
        if (h.defended && h.damage) more('blocked', h.damage);
        more('taken', h.damage);
        more(`from.${foe ?? trap}`, h.damage);
        if (h.hp <= 0 && h.damage) more('downs');
      } else if (by === me) more('friends', h.damage);
    }
  };
  const weapon = (style: string): [MeleeKind | GunKind, 'melee' | 'projectile'] => (style === 'gun' ? [player.gun, 'projectile'] : [player.melee, 'melee']);

  for (const e of events) {
    switch (e.type) {
      case 'summon': for (const s of e.enemies) kinds.set(s.id, s.kind); break;
      case 'attack':
        if (e.id === me) more(e.style === 'gun' ? 'shots' : 'swings');
        if (kinds.has(e.id)) land([e.hit], e.id, 'other', 'friendly');
        else land([e.hit], e.id, ...weapon(e.style));
        break;
      case 'burst': if (e.id === me) more(e.style === 'gun' ? 'shots' : 'swings'); break;
      case 'sweep': if (e.id === me) more('swings'); land(e.hits, e.id, ...weapon('sword')); break;
      case 'spray': if (e.id === me) more('shots'); land(e.hits, e.id, ...weapon('gun')); break;
      case 'snap': if (e.id === me) more('shots'); land([e.hit], e.id, player.gun, 'aimed'); break;
      case 'throw': if (e.id === me) more('grenades'); break;
      case 'bang': land(e.hits, null, 'grenade', 'explosion', 'explosion'); break;
      case 'blast': more('barrels'); land(e.hits, null, 'barrel', 'explosion', 'explosion'); break;
      case 'burn': land([e.hit], null, 'hazard', 'hazard', before.puzzle && !before.puzzle.solved ? 'puzzle' : 'hazard'); break;
      case 'sink': land(e.hits, null, 'hazard', 'hazard'); break;
      case 'shove':
        if (e.id === me) {
          if (!e.shot) more('shoves');
          if (e.stunned) more('stuns');
        }
        land(e.hits, e.id, 'shove', 'shove');
        break;
      case 'smash': case 'charge': case 'strike': case 'fling': land(e.hits, e.id, 'other', 'friendly'); break;
      case 'heal':
        if (e.id !== me) break;
        more('healed', e.amount);
        more('cells');
        break;
      case 'hint': more('hints'); break;
      case 'move':
        if (e.id !== me) break;
        more('walked', e.path.length);
        more('slid', icy(e.path));
        break;
      case 'undo': {
        const path = before.undo.at(-1)?.path ?? [];
        more('walked', -path.length);
        more('slid', -icy(path));
        break;
      }
      case 'push': if (e.id === me) more('boxes'); break;
      case 'turn': if (e.id === me) more(before.puzzle?.kind === 'lamps' ? 'lamps' : 'mirrors'); break;
      case 'step':
        if (e.id !== me) break;
        more('walked', e.path.length);
        more('slid', icy(e.path));
        break;
      case 'rewind':
        // Starting over is another matter: that was done, and paid for.
        if (action.type === 'undo') more(({ crates: 'boxes', mirrors: 'mirrors', lamps: 'lamps', ice: 'walked', circuit: 'walked' } as const)[before.puzzle!.kind], -steps(before, after));
        break;
      case 'cleared': if (before.puzzle && !before.puzzle.solved) more('puzzles'); break;
      case 'goal': if (e.goal.status === 'won') more('goals'); break;
    }
  }
  if (action.type === 'end' && before.status === 'fighting') {
    more('turns');
    if (player.ap >= 2) more('idle');
  }
  const crates = after.wrecks.length - before.wrecks.length;
  if (crates > 0) more('crates', crates);
  if (after.status === 'left' && before.status !== 'left') {
    more('rooms');
    if (after.enemies.length) more('slipped');
  }
  return tally;
}

/** How far the last step that was taken back went. Only walking is counted by the tile. */
const steps = ({ puzzle, players }: FightState, after: FightState) => {
  if (puzzle!.kind !== 'ice' && puzzle!.kind !== 'circuit') return 1;
  const by = players.findIndex((p) => p.id === puzzle!.log.at(-1)?.by);
  return by < 0 ? 0 : Math.abs(players[by]!.x - after.players[by]!.x) + Math.abs(players[by]!.y - after.players[by]!.y);
};
