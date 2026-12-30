import { takeTurn } from './ai';
import { ENEMY, GRID_H, GRID_W } from './balance';
import { clearFallen, hurt } from './damage';
import { best, closeIn, flight, hit, inReach, inSight } from './foes';
import { blockedTiles, cratesOnly, distance, distanceField, inCover, inRoom, pinched, sees, strikes, tileIndex, UNREACHED } from './grid';
import { flushOut, smash, touchFloor } from './hazards';
import { dice, mix } from './random';
import { makeEnemy } from './scenarios';
import { ricochet } from './ricochet';
import { ahead, allTiles, area, calmDown, cross, face, fling, go, has, hitPlayer, hurtAll, land, landing, letGo, prey, reaches, ready, rings, same, setOffAll, spread, stance, standing, towards, type Turn, walkTo, ways, wound } from './tricks';
import type { BossKind, Enemy, EnemyKind, FightState, GameEvent, Hit, Player, Vec } from './types';
import { isBoss, isPart, WORLDS } from './worlds';

/** The bosses. They hunt from the start, change halfway, and never call for help without end. */
export const BOSS = {
  /** Eggs she can lay and helpers he can call in a fight: for one player, and for each one more. His are recruits, with less health than usual. */
  brood: { solo: 4, more: 2, wait: 4 },
  troops: { solo: 3, more: 2, wait: 3, health: 0.8 },
  queen: { dive: 6, spit: 3, leap: 6, safe: 6 },
  commander: { barrage: 6, fires: 4, sabre: 6, lunge: 7 },
  warden: { bash: 8, quake: 7, thrown: 8, far: 6, rest: 1 },
  twin: { fastball: 7, pincer: 2, rage: 3, rest: 2, run: 2 },
  foreman: { hammer: 8, shoulder: 5, fuse: 2 },
  captain: { anchor: 5, guns: 6 },
  headliner: { beat: 6, slap: 4, record: 3, far: 5 },
  /** `sprouts` is how many vines come up at once and `most` how many there can be, for one player; `open` for how many of her turns the heart is. */
  root: { sprout: 7, sprouts: 2, most: 3, cuts: 2, open: 3, bored: 2, ache: 0.09, seed: 3 },
} as const;

const statsOf = (kind: BossKind) => ({ ...ENEMY[kind], range: ENEMY[kind].range ?? 0 });
const partners = (state: FightState, me: Enemy) => state.enemies.filter((e) => e !== me && e.hp > 0);
const helpers = (state: FightState, me: Enemy) => partners(state, me).filter((e) => !isBoss(e.kind));
const most = (state: FightState, { solo, more }: { solo: number; more: number }) => solo + more * (state.players.length - 1);

/** Turns angry at half health. Returns true for the rest of the fight. */
function halfway(turn: Turn): boolean {
  const { me } = turn;
  if (!me.angry && me.hp * 2 <= me.maxHp) {
    me.angry = true;
    stance(turn, 'angry');
  }
  return me.angry === true;
}

/** Brings in enemies of the world the fight is in. They act from the next round on. */
function summon({ state, me, events }: Turn, kind: EnemyKind, tiles: Vec[], health = 1): void {
  if (!tiles.length) return;
  const first = state.called ?? Math.max(...state.enemies.map((e) => e.number));
  const enemies = tiles.map((t, i) => makeEnemy(kind, t, first + i, first + i, state.round * 131 + first, me.might));
  for (const e of enemies) e.hp = e.maxHp = Math.round(e.maxHp * health);
  state.called = first + tiles.length;
  state.enemies.push(...enemies);
  events.push({ type: 'summon', id: me.id, enemies: enemies.map((e) => ({ ...e })) });
}

/** Free tiles for helpers: near the boss and not on top of the players. */
function spots({ state, me }: Turn, count: number, near: number, far: number): Vec[] {
  const taken = blockedTiles(state);
  for (const b of state.floor) if (b.kind === 'fire' || b.kind === 'acid') taken[tileIndex(b.x, b.y)] = 1;
  const free = allTiles.filter((t, i) => taken[i] !== 1 && rings(t, me) >= near && rings(t, me) <= far && standing(state).every((p) => distance(p, t) > 2));
  const found: Vec[] = [];
  // Spread out, so that one swing does not get them all.
  while (found.length < count) {
    const t = best(free.filter((f) => !has(found, f)), (f) => Math.min(4, ...found.map((o) => distance(o, f))) * 10 - distance(f, me));
    if (!t) break;
    found.push(t);
  }
  return found;
}

// ---- The Hive Queen ----

/** Stings, spits, dives a turn after picking the spot, and flies off to lay eggs that hatch a turn later. Counter: a dive that misses leaves her stuck in the floor, and standing on an egg squashes it. Angry, she dives twice as often and leaves acid. */
function queen(turn: Turn): void {
  const { state, me, events } = turn;
  const { damage, move, range } = statsOf('queen');
  me.calls ??= most(state, BOSS.brood);
  const angry = halfway(turn);
  if (me.trick === 'dive') {
    const spot = me.windup![0]!;
    const hits = land(turn, BOSS.queen.dive, { to: landing(turn, spot, me.windup!), ...(angry && { floor: 'acid' as const }) });
    if (!hitPlayer(state, hits) && !angry) {
      me.stunned = true;
      return stance(turn, 'dizzy');
    }
    const close = standing(state).length ? inReach(turn, prey(turn)) : undefined;
    if (angry && close && me.hp > 0) hit(turn, close, damage);
    return;
  }
  // Whoever drove her off gets her back with her brood.
  const reach = me.fled ? BOSS.queen.leap : move;
  delete me.fled;
  if (me.trick === 'eggs') hatch(turn);
  if (!standing(state).length) return;
  me.clock = (me.clock ?? 0) + 1;
  const target = prey(turn);
  const near = inReach(turn, target);
  const small = helpers(state, me).length;
  if (me.calls > 0 && me.clock % BOSS.brood.wait === 2 && small < 2 + state.players.length) {
    if (!retreat(turn)) return;
    const tiles = spots(turn, Math.min(me.calls, 2), 1, 3);
    if (tiles.length) {
      me.calls -= tiles.length;
      return ready(turn, 'eggs', tiles);
    }
  }
  // Swoops in and stings, then on her next turn picks where to dive.
  if (!near && me.clock % 2) {
    const { tiles, path } = flight(turn, reach);
    const beside = best(tiles.filter((t) => rings(t, target) === 1), (t) => -distance(t, me));
    if (beside) {
      if (!go(turn, path(beside))) return;
      hit(turn, target, damage);
      if (!angry) return;
    } else if (inSight(turn, target, range)) {
      hit(turn, target, BOSS.queen.spit, 'throw');
      spread(state, cross(state, target), 'acid', 3, events);
      return;
    } else {
      const to = best(tiles, (t) => -distance(t, target));
      if (to && !go(turn, path(to))) return;
    }
  } else if (near && me.clock % 2) {
    hit(turn, near, damage);
    // Angry, she takes off again at once.
    if (!angry) return;
  }
  if (standing(state).includes(target) && distance(me, target) <= range + 2) ready(turn, 'dive', area(state, target));
}

/** Laying takes a turn without an attack, so she gets well away first. Returns false if a shot stopped her on the way. */
function retreat(turn: Turn): boolean {
  const { state, me } = turn;
  const room = (t: Vec) => Math.min(...standing(state).map((p) => distance(p, t)));
  if (room(me) >= BOSS.queen.safe) return true;
  const { tiles, path } = flight(turn, BOSS.queen.leap);
  // As far as she needs, and no further than that.
  const to = best(tiles.filter((t) => room(t) > room(me)), (t) => Math.min(room(t), BOSS.queen.safe) * 10 - distance(t, me));
  if (!to) return true;
  me.fled = true;
  return go(turn, path(to));
}

function hatch(turn: Turn): void {
  const { state, me, events } = turn;
  const tiles = me.windup!;
  calmDown(me);
  const taken = blockedTiles(state);
  events.push({ type: 'strike', id: me.id, trick: 'eggs', tiles, hits: [], to: { x: me.x, y: me.y }, floor: state.floor });
  summon(turn, WORLDS[state.world ?? 'station'].kinds[0]!, tiles.filter((t) => taken[tileIndex(t.x, t.y)] !== 1));
}

// ---- The Commander ----

/** Has others do the work: calls troops, sends one of them again, or has the guns shell the ground round you a turn later, which starts fires and breaks crates. He never lets you near him. Counter: go for him while he reloads, or fell the troops until there are none left and he has to draw his sabre. */
function commander(turn: Turn): void {
  const { state, me, events } = turn;
  const { damage, range } = statsOf('commander');
  me.calls ??= most(state, BOSS.troops);
  if (me.trick === 'barrage') land(turn, BOSS.commander.barrage, { fires: BOSS.commander.fires });
  if (me.trick === 'lunge') {
    dash(turn, BOSS.commander.lunge);
    // Whoever only just stepped aside still gets the edge of it.
    const beside = me.hp > 0 && standing(state).length ? inReach(turn, prey(turn)) : undefined;
    if (beside) hit(turn, beside, BOSS.commander.sabre, 'sword');
    return;
  }
  if (me.hp <= 0 || !standing(state).length) return;
  const troops = helpers(state, me);
  me.clock = (me.clock ?? 0) + 1;
  if (me.angry || me.hp * 2 <= me.maxHp || (!troops.length && !me.calls)) return duel(turn);
  const target = prey(turn);
  // Two turns after calling he reloads, which is the moment to close in, so he stays where he is.
  const from = { x: me.x, y: me.y };
  if (me.clock !== 3 && !reposition(turn, target)) return;
  if (me.calls > 0 && (me.clock === 1 || (troops.length < 2 && me.clock > BOSS.troops.wait))) {
    const [small, other] = WORLDS[state.world ?? 'station'].kinds as [EnemyKind, EnemyKind];
    const tiles = spots(turn, Math.min(me.calls, 1 + state.players.length), 1, 3);
    if (tiles.length) {
      me.calls -= tiles.length;
      me.clock = 1;
      events.push({ type: 'order', id: me.id, order: 'help' });
      tiles.forEach((t, i) => summon(turn, i % 2 ? other : small, [t], BOSS.troops.health));
      return;
    }
  }
  if (me.clock === 3) return stance(turn, 'reload');
  // Only those who act after him, so that nobody shows a big hit and lands it in the same breath.
  const runner = best(troops.filter((e) => e.number > me.number && !e.stunned && !e.asleep && ENEMY[e.kind].move), (e) => -distance(e, prey({ ...turn, me: e })) - (e.windup ? 5 : 0));
  if (me.clock % 3 === 0 && runner) {
    events.push({ type: 'order', id: me.id, order: 'advance' });
    return takeTurn(state, runner, events);
  }
  if (me.clock % 3 === 1 || !inSight(turn, target, range)) {
    events.push({ type: 'order', id: me.id, order: 'fire' });
    return ready(turn, 'barrage', area(state, target, 2).filter((t) => distance(t, target) < 4));
  }
  // On the move he fires from the hip.
  hit(turn, target, same(from, me) ? damage : Math.ceil(damage / 2), 'gun', inCover(cratesOnly(state), me, target));
}
/** Before he acts he walks to where he can see his target from behind a crate. From anyone close he only backs off every other turn, so he can be caught. Returns false if a shot stopped him. */
function reposition(turn: Turn, target: Player): boolean {
  const { state, me } = turn;
  const close = standing(state).some((p) => rings(p, me) <= 2);
  if (close && me.clock! % 2 === 0) return true;
  const crates = cratesOnly(state);
  const { range } = statsOf('commander');
  const gap = (t: Vec) => Math.min(...standing(state).map((p) => distance(p, t)));
  return walkTo(turn, ways(turn, target, ENEMY.commander.move), (t) => {
    const view = distance(t, target) <= range && sees(state, t, target);
    // He would rather change places than stay, even behind a crate, so there is always a moment to hit him.
    return Math.min(5, gap(t)) * 10 + (close ? 0 : (view ? 15 : 0) + (inCover(crates, target, t) ? 12 : 0) - (same(t, me) ? 14 : 0));
  });
}


/** Badly hurt, or with nobody left to send, he draws his sabre and lunges down a line of 4 tiles. */
function duel(turn: Turn): void {
  const { state, me } = turn;
  if (!me.angry) {
    me.angry = true;
    stance(turn, 'draw');
  }
  const target = prey(turn);
  const near = inReach(turn, target);
  if (near) {
    hit(turn, near, BOSS.commander.sabre, 'sword');
    if (!standing(state).length) return;
  } else if (!closeIn(turn, target, ENEMY.commander.move + 1)) return;
  const now = standing(state).includes(target) ? target : prey(turn);
  const line = straight(state, me, towards(me, now), 4);
  if (has(line, now)) ready(turn, 'lunge', line);
}

/** Tiles in a line until something solid. */
function straight(state: FightState, from: Vec, dir: Vec, far: number): Vec[] {
  const crates = cratesOnly(state);
  const tiles: Vec[] = [];
  for (let i = 1; i <= far; i++) {
    const t = { x: from.x + dir.x * i, y: from.y + dir.y * i };
    if (!inRoom(state, t.x, t.y) || crates[tileIndex(t.x, t.y)] === 1) break;
    tiles.push(t);
  }
  return tiles;
}

/** Runs down the line he pointed along, past whoever moved out of it, up to the first one who did not. */
function dash(turn: Turn, damage: number): Hit[] {
  const { state, me } = turn;
  const taken = blockedTiles(state, me);
  let to: Vec = { x: me.x, y: me.y };
  for (const t of me.windup!) {
    if (taken[tileIndex(t.x, t.y)] === 1) break;
    to = t;
  }
  return land(turn, damage, { to });
}

// ---- The Warden ----

/** A wall with a spear. Always square on to the room, never at an angle, so that it is plain where his shield is, and turns only a quarter of a circle at a time. Counter: get round him, but not twice running, or shove his shield aside. Halfway, he starts throwing the shield, which bounces off walls and crates and comes back to his arm. While he aims, nothing covers him. */
function warden(turn: Turn): void {
  const { state, me } = turn;
  const { damage, move, range } = statsOf('warden');
  if (me.exposed) {
    delete me.exposed;
    stance(turn, 'ready');
  }
  const angry = halfway(turn);
  me.clock = (me.clock ?? 0) + 1;
  if (me.trick === 'shield') {
    // Back on his arm before anyone else can move.
    land(turn, BOSS.warden.thrown, { bounces: me.bounces });
    delete me.bounces;
    me.clock = 0;
    if (me.hp <= 0 || !standing(state).length) return;
  }
  if (me.windup) {
    const { trick } = me;
    // A thrust or a charge at nobody pulls his shield out of the way.
    const hits = trick === 'lunge' ? dash(turn, damage) : land(turn, trick === 'thrust' ? damage : BOSS.warden.quake);
    if (trick !== 'quake' && !hitPlayer(state, hits)) {
      me.exposed = true;
      stance(turn, 'aside');
    }
  }
  if (me.hp <= 0 || !standing(state).length) return;
  const target = prey(turn);
  const was = me.facing!;
  turnTowards(turn, target);
  // Turning takes his time: that turn he can only walk, or stamp on whoever is behind him.
  // Twice running and he sees it coming, or going to and fro would be all it takes.
  const wise = me.wary;
  const turned = !same(was, me.facing!) && !wise;
  if (turned) me.wary = true;
  else delete me.wary;
  const front = !turned && standing(state).find((p) => reaches(state, me, p) && ahead(me, me.facing!, p));
  if (front) fling(turn, front, towards(me, front), 1, BOSS.warden.bash, 'knock');
  if (!standing(state).length || me.stunned) return;
  const behind = standing(state).some((p) => rings(p, me) === 1 && !ahead(me, me.facing!, p));
  if (behind) return ready(turn, 'quake', area(state, me, 2));
  if (turned) return void closeIn(turn, target, move);
  // Only at someone in front of him, so that he always looks where he throws.
  if (angry && me.armed && me.clock >= BOSS.warden.rest && ahead(me, me.facing!, target) && rings(me, target) <= range) {
    const flight = ricochet(state, me, target);
    if (flight) {
      me.bounces = flight.bounces;
      // With his arm drawn back there is nothing in front of him.
      me.exposed = true;
      return ready(turn, 'shield', flight.tiles);
    }
  }
  // Too far to walk: he puts his head down and charges next turn.
  const along = towards(me, target);
  const run = along.x && along.y ? [] : straight(state, me, along, BOSS.warden.far);
  if (!angry && rings(me, target) > 2 && has(run, target)) {
    face(turn, along);
    return ready(turn, 'lunge', run);
  }
  if (!has(thrust(state, me), target) && !closeIn(turn, target, move)) return;
  if (wise) turnTowards(turn, target);
  const spear = thrust(state, me);
  if (has(spear, target)) return ready(turn, 'thrust', spear);
}
/** The three squares in front of him, and two more straight ahead. */
const thrust = (state: FightState, me: Enemy) => {
  const far = straight(state, me, me.facing!, 3);
  return area(state, me, 1, 1).filter((t) => ahead(me, me.facing!, t) && !has(far, t)).concat(far);
};

function turnTowards(turn: Turn, target: Vec): void {
  const { me } = turn;
  const { x, y } = me.facing!;
  if (ahead(me, { x, y }, target)) return;
  // To the side they are on, also when they are right behind him.
  const side = Math.sign(x * (target.y - me.y) - y * (target.x - me.x)) || 1;
  face(turn, { x: -y * side || 0, y: x * side || 0 });
}

// ---- The Twins ----

/** Stand close together and one throws the other at you, a turn after pointing. Both beside you, they hit harder. Counter: keep them apart, and wear both down evenly, because whoever is left gets angry. */
function twin(turn: Turn): void {
  const { state, me, events } = turn;
  const { damage, move, range } = statsOf('twin');
  const other = partners(state, me).find((e) => e.kind === 'twin');
  me.clock = (me.clock ?? 0) + 1;
  if (me.trick === 'fastball') {
    const spot = me.windup![0]!;
    if (other && rings(me, other) <= 2 && !other.stunned) {
      const to = landing({ state, me: other, events }, spot, me.windup!);
      const at = { x: to.x, y: to.y };
      const hits = hurtAll({ state, me: other, events }, me.windup!.filter((t) => !same(t, me)), BOSS.twin.fastball);
      Object.assign(other, at);
      events.push({ type: 'fling', id: me.id, target: other.id, how: 'throw', to: at, hits: [] });
      events.push({ type: 'strike', id: me.id, trick: 'fastball', tiles: me.windup!, hits, to: { x: me.x, y: me.y }, floor: state.floor });
      clearFallen(state, events);
    }
    calmDown(me);
    me.clock = 0;
    return;
  }
  const angry = me.angry === true;
  const rage = angry ? BOSS.twin.rage : 0;
  if (me.trick === 'leap') {
    land(turn, BOSS.twin.fastball, { to: landing(turn, me.windup![0]!, me.windup!) });
    if (me.hp <= 0 || !standing(state).length) return;
  }
  const target = prey(turn);
  // Whoever acts first throws, as long as neither has just flown.
  if (other && !other.windup && me.clock > BOSS.twin.rest && rings(me, other) <= 2 && rings(me, target) > 1 && distance(me, target) <= range + 1) return ready(turn, 'fastball', area(state, target));
  if (angry && me.clock > 1 && rings(me, target) > 1 && distance(me, target) <= range) {
    me.clock = 0;
    return ready(turn, 'leap', cross(state, target));
  }
  // Too far to punch: runs, and is out of breath when it gets there. Otherwise walking away would be all it takes. The last one leaps instead.
  const pace = move + (angry ? 1 : 0);
  const far = !angry && rings(me, target) > pace + 1;
  // About to be thrown, so it stays where it can be picked up.
  if (far && other?.trick === 'fastball' && rings(me, other) <= 2) return;
  if (!closeIn(turn, target, far ? pace + BOSS.twin.run : pace)) return;
  const near = far ? undefined : inReach(turn, target);
  if (near) hit(turn, near, damage + rage + (other && reaches(state, other, near) ? BOSS.twin.pincer : 0));
}

// ---- The Foreman ----

const LEAVES = ['fire', 'ice', 'fire', 'water'] as const;
/** Throws barrels beside you that go off by themselves a turn later, then hurries after them. Counter: set them off while he is close, because his own barrels hurt him twice as much. Angry, he throws one more and walks faster. */
function foreman(turn: Turn): void {
  const { state, me, events } = turn;
  const { range } = statsOf('foreman');
  const angry = halfway(turn);
  const move = statsOf('foreman').move + (angry ? 1 : 0);
  if (me.windup) land(turn, BOSS.foreman.hammer);
  if (me.hp <= 0 || !standing(state).length) return;
  me.clock = (me.clock ?? 1) + 1;
  const target = prey(turn);
  const near = inReach(turn, target);
  // He does look out for his own, once the fuse is short.
  const due = state.barrels.filter((b) => b.fuse === 1);
  const risky = (t: Vec) => due.some((b) => rings(b, t) <= 1);
  if (near) {
    // Shoulders you off, then takes a swing at whoever is still there next turn.
    fling(turn, near, towards(me, near), 1, BOSS.foreman.shoulder, 'knock');
    if (!standing(state).length || me.stunned) return;
    if (risky(me)) return void walkTo(turn, ways(turn, target, move), (t, left) => (risky(t) ? -500 : 0) - left * 10);
    return ready(turn, 'smash', area(state, me));
  }
  // Whenever he has got his breath back, so that nobody can keep out of range on just the right turns.
  if (me.clock !== 1 && distance(me, target) <= range + 1) {
    me.clock = 0;
    const taken = blockedTiles(state);
    for (const p of state.pickups) taken[tileIndex(p.x, p.y)] = 1;
    let thrown = 0;
    for (const p of standing(state).sort((a, b) => distance(me, a) - distance(me, b)).flatMap((p) => (angry ? [p, p, p] : [p, p])).slice(0, (angry ? 2 : 1) + state.players.length)) {
      const t = best(allTiles.filter((o, i) => taken[i] !== 1 && rings(o, p) === 1 && rings(o, me) > 1), (o) => -distance(o, me) - 3 * state.barrels.filter((b) => rings(b, o) <= 1).length);
      if (!t) continue;
      taken[tileIndex(t.x, t.y)] = 1;
      const leaves = LEAVES[(state.round + thrown) % LEAVES.length]!;
      state.barrels = [...state.barrels, { x: t.x, y: t.y, id: `thrown:${state.round}:${thrown++}`, leaves, fuse: BOSS.foreman.fuse }];
      events.push({ type: 'lob', id: me.id, x: t.x, y: t.y, barrels: state.barrels });
    }
  }
  if (!walkTo(turn, ways(turn, target, move), (t, left) => (risky(t) ? -500 : 0) - left * 10)) return;
  if (rings(me, target) === 1) ready(turn, 'smash', area(state, me));
}

// ---- The Captain ----

/** Fires his anchor down a line, a turn after pointing it, and hauls in whoever it catches. His ship, somewhere outside, fires along whole rows. Beside somebody he has an axe, and shows a wide swing of it ahead where his ship cannot help. Counter: the anchor goes on until it catches something, so stand where there is a crate behind you and step aside: his chain gets caught, and he has to tear it loose. A crate also stops a cannonball, once. Halfway, the ship fires along two rows, or along one as the anchor flies. */
function captain(turn: Turn): void {
  const { state, me } = turn;
  const { damage, range } = statsOf('captain');
  const angry = halfway(turn);
  const move = statsOf('captain').move + (angry ? 1 : 0);
  me.clock = (me.clock ?? 0) + 1;
  if (me.windup) {
    const { line, rows } = me;
    if (rows?.length) broadside(turn, rows);
    const caught = line && me.hp > 0 && standing(state).length > 0 && drops(turn, line);
    if (me.hp <= 0 || me.stunned || !standing(state).length) return;
    // With both hands on the chain he cannot swing his axe as well.
    if (caught) me.wary = true;
    if (me.trick === 'cleave') {
      land(turn, damage);
      me.wary = true;
      if (!standing(state).length) return;
    }
  }
  const near = inReach(turn, prey(turn));
  // The axe takes both hands, so on the turn after it he only gets something bigger ready. Badly hurt, he does both.
  const chops = near && !me.wary;
  if (chops) {
    me.wary = true;
    hit(turn, near, damage, 'sword');
  } else delete me.wary;
  if (me.stunned || !standing(state).length || (chops && !angry)) return;
  const target = near && near.hp > 0 ? near : prey(turn);
  const lined = (t: Vec) => rings(t, target) > 1 && has(cast(state, t, towards(t, target), range), target);
  if (!near && !walkTo(turn, ways(turn, target, move), (t, left) => (lined(t) ? 60 : 0) - left * 10)) return;
  // Between his ship and whoever is beside him, he swings all the way round instead.
  if (near && target.y === me.y && target.x < me.x) return ready(turn, 'cleave', area(state, me));
  // One and then the other, so that nobody can stand where only one of them matters.
  const throws = lined(me) && me.clock % 2 === 1;
  const line = throws ? cast(state, me, towards(me, target), range) : undefined;
  const rows = throws && !angry ? [] : aimed(turn, target, (angry && !throws && !near ? 2 : 1) + (state.players.length > 2 ? 1 : 0), !!line);
  if (!line && !rows.length) return;
  const tiles = [...(line ?? []), ...rows.flatMap((y) => row(state, me, y)).filter((t) => !has(line, t))];
  ready(turn, line && rows.length ? 'salvo' : line ? 'anchor' : 'broadside', tiles);
  if (line) me.line = line;
  if (rows.length) me.rows = rows;
}
/** Where the anchor goes: on until something solid is in the way, and never between two crates that touch at the corner. */
function cast(state: FightState, from: Vec, dir: Vec, far: number): Vec[] {
  const crates = cratesOnly(state);
  const tiles = straight(state, from, dir, far);
  const stop = tiles.findIndex((t, i) => pinched(crates, tiles[i - 1] ?? from, t));
  return stop < 0 ? tiles : tiles.slice(0, stop);
}
/** From the ship's side, as far as the first crate, or himself. */
const row = (state: FightState, me: Enemy, y: number) => straight(state, { x: state.w, y }, { x: -1, y: 0 }, state.w - (me.y === y ? me.x + 1 : 0));
/** Rows to fire along: the ones closest to whoever he is after, then to the others. His own only for somebody on the ship's side of him, and with an anchor on its way beside it rather than where it already goes. */
function aimed({ state, me }: Turn, target: Player, count: number, beside: boolean): number[] {
  const all = Array.from({ length: state.h }, (_, y) => y).filter((y) => (y !== me.y || target.x > me.x) && !(beside && y === target.y));
  const found: number[] = [];
  const after = [target, ...standing(state).filter((p) => p !== target)];
  while (found.length < count) {
    const p = after[found.length % after.length]!;
    const y = best(all.filter((o) => !found.includes(o)).map((o) => ({ x: 0, y: o })), (o) => -Math.abs(o.y - p.y) + ((o.y + me.clock!) % 2) / 4)?.y;
    if (y === undefined) break;
    found.push(y);
  }
  return found;
}
/** Each ball goes on until it hits a crate, which breaks. */
function broadside(turn: Turn, rows: number[]): void {
  const { state, me } = turn;
  const line = me.line;
  me.windup = me.windup!.filter((t) => rows.includes(t.y));
  me.trick = 'broadside';
  const tiles = rows.flatMap((y) => row(state, me, y));
  me.windup = tiles.filter((t) => has(me.windup, t) || has(line, t));
  const breaks = rows.map((y) => ({ x: Math.min(state.w, ...me.windup!.filter((t) => t.y === y).map((t) => t.x)) - 1, y }));
  land(turn, BOSS.captain.guns, { breaks });
}
/** Lets the anchor go. Returns true if it caught somebody. */
function drops(turn: Turn, line: Vec[]): boolean {
  const { state, me, events } = turn;
  calmDown(me);
  const units = [...state.players, ...state.enemies.filter((e) => !e.inside && !e.burrowed)].filter((u) => u.hp > 0 && u !== me);
  const at = line.findIndex((t) => has(units, t) || has(state.barrels, t));
  const player = state.players.find((p) => p.hp > 0 && same(p, line[at] ?? me));
  const enemy = !player && state.enemies.find((e) => e !== me && units.includes(e) && same(e, line[at] ?? me));
  const event = { type: 'strike', id: me.id, trick: 'anchor', tiles: at < 0 ? line : line.slice(0, at + 1), to: { x: me.x, y: me.y }, floor: state.floor } as const;
  if (player) {
    const hits = [wound(me, player, BOSS.captain.anchor, false, 'shot')];
    letGo(state, player, events);
    // Somebody may be lying in the way.
    const taken = blockedTiles(state, player);
    const near = line.findIndex((t) => taken[tileIndex(t.x, t.y)] !== 1);
    Object.assign(player, { x: line[near]!.x, y: line[near]!.y });
    events.push({ ...event, hits, hook: { target: player.id, to: { x: player.x, y: player.y } } });
    touchFloor(state, player, line.slice(near, at).reverse(), events);
    clearFallen(state, events);
    return true;
  }
  if (at >= 0) {
    events.push({ ...event, hits: enemy ? [hurt(enemy, BOSS.captain.anchor + (me.might ?? 0), false)] : [] });
    setOffAll(state, [line[at]!], events);
    clearFallen(state, events);
    return false;
  }
  // Nobody, so on it goes.
  const [last, dir] = [line.at(-1) ?? me, towards(me, line[0] ?? me)];
  const next = { x: last.x + dir.x, y: last.y + dir.y };
  const crate = line.length > 0 && line.length < (ENEMY.captain.range ?? 0) && state.crates.find((c) => same(c, next));
  events.push({ ...event, hits: [], ...(crate && { stuck: next }) });
  if (!crate) return false;
  me.stuck = next;
  me.stunned = true;
  stance(turn, 'stuck');
  return false;
}
/** Pulls until the crate gives, which takes his turn. */
export function tearLoose({ state, me, events }: Turn): void {
  const crate = me.stuck!;
  delete me.stuck;
  const broken = smash(state, (c) => same(c, crate));
  events.push({ type: 'strike', id: me.id, trick: 'yank', tiles: [crate], hits: [], to: { x: me.x, y: me.y }, floor: state.floor, ...(broken && { broken: { crates: state.crates, wrecks: state.wrecks } }) });
  if (broken) flushOut(state, events);
}

// ---- The Headliner ----

/** The tiles his song lights up: one half of the floor, or the other. Badly hurt he plays all but one tile in three instead. */
export const PATTERNS: ((t: Vec, me: Vec) => number)[] = [(t) => t.y, (t) => t.x + t.y, (t) => t.x, (_, me) => rings(_, me)];

/** Has the dance floor light up a turn ahead, first the half somebody stands on and then the other, in the same order of patterns every time. After every two he takes a break to slap whoever is close or throw a record. While any of his speakers stand they protect him. Counter: the dark half is next, so step across and back, and smash the speakers first. Halfway he stops taking breaks, and leaves only every third stripe dark. */
function headliner(turn: Turn): void {
  const { state, me } = turn;
  const { move, range } = statsOf('headliner');
  const angry = halfway(turn);
  if (me.windup) {
    land(turn, BOSS.headliner.beat);
    if (me.hp <= 0 || !standing(state).length) return;
  }
  const solo = playsSolo(me);
  me.clock = (me.clock ?? 0) + 1;
  if (solo) {
    const near = inReach(turn, prey(turn));
    if (near) fling(turn, near, towards(me, near), 1, BOSS.headliner.slap, 'knock');
    else {
      const target = prey(turn);
      if (distance(me, target) >= BOSS.headliner.far && inSight(turn, target, range)) hit(turn, target, BOSS.headliner.record, 'throw', inCover(cratesOnly(state), me, target));
      else if (!strolls(turn, target, move)) return;
    }
    if (me.stunned || !standing(state).length) return;
  }
  const step = me.clock % 3;
  if (!step && (!strolls(turn, prey(turn), move) || !angry)) return;
  const target = prey(turn);
  const shape = PATTERNS[Math.floor(me.clock / 3) % PATTERNS.length]!;
  const of = angry ? 3 : 2;
  const at = (t: Vec) => shape(t, me) % of;
  // First where somebody stands, then what stayed dark.
  if (step === 1 || me.dark === undefined) me.dark = (at(target) + 1) % of;
  else me.dark = (me.dark + 1) % of;
  const crates = cratesOnly(state);
  const taken = state.enemies.filter((e) => isPart(e.kind));
  ready(turn, 'beat', allTiles.filter((t, i) => inRoom(state, t.x, t.y) && !crates[i] && !same(t, me) && !has(taken, t) && at(t) !== me.dark));
}
/** Comes closer, but rather not along a wall: he is wide. */
function strolls(turn: Turn, target: Player, move: number): boolean {
  const { state } = turn;
  const w = ways(turn, target, move);
  return walkTo(turn, w, (t, left) => (strikes(w.open, t, target) ? 0 : -left * 10) - (t.x < 1 || t.y < 1 || t.x > state.w - 2 || t.y > state.h - 2 ? 15 : 0));
}
/** Whether he is about to use his hands, rather than only his lights. */
const playsSolo = (me: Enemy) => (me.clock ?? 0) % 3 === 0;

// ---- Old Mother Root ----

/** Never moves. The floor turns red where her vines come up a turn later, and from there they lash out by themselves. Whoever stays beside her is lashed as well, every other turn. Her heart is behind bars, so attacks do half damage. Counter: cut enough vines and the bars open for a while. A vine cannot come up under somebody who stands there and takes it. Halfway there are more of them. */
function root(turn: Turn): void {
  const { state, me } = turn;
  const angry = halfway(turn);
  const lashed = me.trick === 'lash';
  if (me.trick === 'sprout') grows(turn);
  else if (me.windup) land(turn, ENEMY.root.damage);
  if (me.open !== undefined && --me.open <= 0) {
    delete me.open;
    me.guarded = true;
    stance(turn, 'shut');
  }
  if (!standing(state).length) return;
  const spitsNow = spits(me);
  me.clock = (me.clock ?? 0) + 1;
  const near = standing(state).some((p) => rings(p, me) === 1);
  if (near && !lashed) return ready(turn, 'lash', area(state, me, 1, 1));
  // Between two rounds of vines she spits a seed, at anybody she can see.
  if (spitsNow) {
    const victim = best(standing(state).filter((p) => rings(p, me) > 1 && inSight(turn, p, statsOf('root').range)), (p) => -distance(p, me));
    if (victim) hit(turn, victim, BOSS.root.seed, 'throw', inCover(cratesOnly(state), me, victim));
    if (!near) return;
  }
  const more = state.players.length - 1 + (angry ? 1 : 0);
  const vines = state.enemies.filter((e) => e.kind === 'vine').length;
  // Not while she is trying to get those bars shut.
  const count = me.open === undefined ? Math.min(BOSS.root.sprouts + more, BOSS.root.most + more - vines) : 0;
  const middles = count > 0 ? beds(turn, count) : [];
  if (middles.length) {
    ready(turn, 'sprout', allTiles.filter((t) => inRoom(state, t.x, t.y) && !cratesOnly(state)[tileIndex(t.x, t.y)] && !has(rooted(state), t) && middles.some((m) => distance(m, t) <= 1)));
    me.line = middles;
  } else if (near) ready(turn, 'lash', area(state, me, 1, 1));
}
/** Whether she spits on her next turn, which is every other one. */
const spits = (me: Enemy) => (me.clock ?? 0) % 2 === 1;
/** Whoever cannot be anywhere else. */
const rooted = (state: FightState) => state.enemies.filter((e) => e.kind === 'root' || e.kind === 'vine');
/** Where vines could come up: under or beside the players, away from her, from each other and from the ways in and out, and never so that they wall anybody in. */
function beds(turn: Turn, count: number): Vec[] {
  const { state, me } = turn;
  const doors = state.exits.flatMap((e) => e.tiles);
  const taken = [...rooted(state), ...state.barrels];
  const roll = dice(mix(state.round * 97 + tileIndex(prey(turn).x, prey(turn).y), 47));
  const found: Vec[] = [];
  const target = prey(turn);
  const after = [target, ...standing(state).filter((p) => p !== target)];
  const free = allTiles.filter((t, i) => inRoom(state, t.x, t.y) && !cratesOnly(state)[i] && rings(t, me) > 1 && !has(doors, t) && !taken.some((o) => rings(o, t) < 2));
  const luck = new Map(free.map((t) => [t, roll(20)]));
  for (let n = 0; n < count; n++) {
    const p = after[n % after.length]!;
    const spots = free.filter((t) => !found.some((o) => distance(o, t) < 3) && roomy(state, [...found, t]));
    // The first right under them, the next a few steps away.
    const t = best(spots, (o) => (n < after.length ? -distance(o, p) * 10 : -Math.abs(distance(o, p) - 3) * 10) + luck.get(o)! / 4);
    if (!t) break;
    found.push(t);
  }
  return found;
}
/** Whether every tile can still be reached with these in the way as well. */
function roomy(state: FightState, more: Vec[]): boolean {
  const walls = new Uint8Array(GRID_W * GRID_H);
  const solid = [...state.crates, ...rooted(state), ...more];
  allTiles.forEach((t, i) => (walls[i] = Number(!inRoom(state, t.x, t.y) || has(solid, t))));
  const start = allTiles[walls.indexOf(0)]!;
  const steps = distanceField(start, walls);
  return walls.every((wall, i) => wall || steps[i] !== UNREACHED);
}
/** Up they come, wherever nobody stands. */
function grows(turn: Turn): void {
  const { state, me } = turn;
  const middles = me.line ?? [];
  land(turn, BOSS.root.sprout);
  if (me.hp <= 0) return;
  const taken = blockedTiles(state);
  summon(turn, 'vine', middles.filter((t) => taken[tileIndex(t.x, t.y)] !== 1));
}
/** Another vine is cut, which hurts her as well. With enough of them gone the bars spring open, and she forgets what she was about to do. */
function opens(state: FightState, events: GameEvent[]): void {
  const me = state.enemies.find((e) => e.kind === 'root' && e.hp > 0);
  if (!me) return;
  events.push({ type: 'burn', hit: hurt(me, Math.ceil(me.maxHp * BOSS.root.ache), false), torn: true });
  if (!me.guarded || me.hp <= 0) return;
  me.cut = (me.cut ?? 0) + 1;
  if (me.cut < BOSS.root.cuts + state.players.length - 1) return;
  delete me.cut;
  delete me.guarded;
  me.open = BOSS.root.open;
  if (me.windup) {
    calmDown(me);
    events.push({ type: 'windup', id: me.id, tiles: [] });
  }
  stance({ state, me, events }, 'open');
}

/** Lashes all round itself if somebody is beside it, and else along a line of three, always red a turn ahead. Left alone it goes back into the ground, which does not count as cutting it. */
export function vine(turn: Turn): void {
  const { state, me, events } = turn;
  if (me.windup) land(turn, ENEMY.vine.damage);
  if (!standing(state).length) return;
  const { range = 0 } = ENEMY.vine;
  const near = best(standing(state).filter((p) => rings(p, me) <= range), (p) => -rings(p, me));
  if (!near) {
    me.clock = (me.clock ?? 0) + 1;
    if (me.clock <= BOSS.root.bored) return;
    me.hp = 0;
    me.fled = true;
    events.push({ type: 'stance', id: me.id, now: 'crumble' });
    return clearFallen(state, events);
  }
  me.clock = 0;
  const others = rooted(state);
  const line = straight(state, me, towards(me, near), range);
  const stop = line.findIndex((t) => has(others, t));
  const tiles = rings(near, me) === 1 ? area(state, me, 1, 1).filter((t) => !has(others, t)) : stop < 0 ? line : line.slice(0, stop);
  if (tiles.length) ready(turn, rings(near, me) === 1 ? 'lash' : 'slam', tiles);
}

// ---- Hooks ----

export function BOSSES_ACT(): Record<Exclude<BossKind, 'claude'>, (turn: Turn) => void> {
  return { queen, commander, warden, twin, foreman, captain, headliner, root };
}

/** What a boss's fall does to those left. */
export function bossFallen(state: FightState, me: Enemy, events: GameEvent[]): void {
  // What belonged to it goes with it.
  if (isBoss(me.kind)) for (const other of state.enemies) {
    if (other.hp <= 0 || !isPart(other.kind) || state.enemies.some((e) => e.hp > 0 && isBoss(e.kind))) continue;
    other.hp = 0;
    events.push({ type: 'stance', id: other.id, now: 'crumble' });
  }
  if (me.kind === 'speaker' && !state.enemies.some((e) => e.hp > 0 && e.kind === 'speaker')) for (const other of state.enemies) {
    if (!other.guarded || other.hp <= 0) continue;
    delete other.guarded;
    stance({ state, me: other, events }, 'bare');
  }
  if (me.kind === 'vine' && !me.fled) opens(state, events);
  if (me.kind !== 'twin') return;
  for (const other of state.enemies) {
    if (other.kind !== 'twin' || other.hp <= 0 || other.angry) continue;
    other.angry = true;
    calmDown(other);
    stance({ state, me: other, events }, 'angry');
  }
}

export interface Reach {
  walk: (steps: number) => Vec[];
  melee: (from: Vec[]) => void;
  shot: (far?: number) => void;
  mark: (test: (t: Vec) => boolean) => void;
}
/** Everywhere a boss could hit or ready a hit on next turn. Marks nothing and returns false for anyone else. */
export function bossReach(me: Enemy, { walk, melee, mark }: Reach): boolean {
  const { move, range = 0 } = ENEMY[me.kind];
  if (!isBoss(me.kind)) return false;
  if (me.kind === 'claude') return true;
  // His ship reaches every row there is, and her roots every tile.
  if (me.kind === 'captain' || me.kind === 'headliner' || me.kind === 'root') return mark(() => true), true;
  if (me.kind === 'warden') {
    melee([me]);
    const from = walk(move);
    mark((t) => from.some((f) => rings(f, t) <= 3) || (me.angry === true && rings(me, t) <= range));
  } else if (me.kind === 'commander' && me.angry) {
    const from = walk(move + 1);
    mark((t) => from.some((f) => rings(f, t) <= 4));
  } else mark((t) => distance(me, t) <= range + move + 1);
  return true;
}
/** Of all that, what a boss can do on its very next turn without getting ready first. */
export function bossStrikes(me: Enemy, { walk, melee, shot, mark, flown, sees }: Reach & { flown: (steps: number) => Vec[]; sees: (from: Vec, to: Vec) => boolean }): void {
  const { move, range = 0 } = ENEMY[me.kind];
  const beside = (from: Vec[]) => mark((t) => from.some((f) => rings(f, t) <= 1));
  if (me.kind === 'claude') return;
  const angry = me.angry === true || me.hp * 2 <= me.maxHp;
  if (me.kind === 'queen') {
    // Angry, she stings whoever is next to where she lands.
    if (me.trick === 'dive') return void (angry && beside(me.windup!));
    beside([me, ...flown(me.fled ? BOSS.queen.leap : move)]);
    shot();
  } else if (me.kind === 'commander') {
    if (me.trick === 'lunge') beside([me, ...me.windup!]);
    else if (angry) melee([me]);
    else {
      const from = walk(move);
      mark((t) => from.some((f) => distance(f, t) <= range && sees(f, t)));
      melee([me]);
    }
  } else if (me.kind === 'warden') mark((t) => rings(me, t) === 1 && (me.wary === true || ahead(me, me.facing!, t)));
  else if (me.kind === 'headliner') {
    if (!playsSolo(me)) return;
    melee([me]);
    mark((t) => distance(me, t) >= BOSS.headliner.far && distance(me, t) <= range && sees(me, t));
  } else if (me.kind === 'root') {
    if (spits(me)) mark((t) => rings(me, t) > 1 && distance(me, t) <= range && sees(me, t));
  } else if (me.kind === 'twin') melee(walk(move + (angry ? 1 : 0)));
  else melee([me]);
}
