import { LAST_WORDS } from '../engine/guest';
import type { Vector3 } from 'three';
import { isBoss, isHeavy } from '../engine/worlds';
import type { GameEvent, Goal, Hit, Pickup, Stance, Vec } from '../engine/types';
import { spins } from './disco';
import { comesRound, nearestTo, standDown, thrown } from './moves/act';
import type { Act, Move } from './moves/types';
import { skid } from './moves/skid';
import { crumbles, dragged, fallApart, lash, risesAgain, scatters, stirs, through, tread } from './restless';
import { caught, enrage, strike, THROWN, tumble } from './stunts';
import { comesUp, seedOf } from './roots';
import type { UnitView, View } from './view';

const STANCES: Partial<Record<Stance, string>> = {
  burrow: 'Digs in', wake: 'Wakes up', sleep: 'Dozes off', angry: 'Angry!', calm: 'Calms down', flip: 'On its back', aside: 'Shield aside', hide: 'Hides', draw: 'Draws a blade', fetched: 'Got it back', reload: 'Reloading',
  down: 'In pieces', stir: 'Stirs', rise: 'Gets up', crumble: 'Crumbles', stuck: 'Chain caught!', bare: 'Not protected any more', open: 'Her heart is open!', shut: 'Shut again',
};
const ORDERS = { fire: 'Fire!', advance: 'Advance!', help: 'Fall in!' } as const;

const ease = (t: number) => t * (2 - t);

/** Whatever a boss was busy with, when that is over it has its eyes on whoever is closest. Not the Warden: where he looks is where his shield is. */
async function looksBack(view: View, id: string): Promise<void> {
  const u = view.units.get(id);
  if (!u || u.kind === 'player' || u.kind === 'warden' || !isBoss(u.kind) || view.resume.has(id)) return;
  const to = nearestTo(view, u);
  if (!to) return;
  const by = -Math.atan2(to.y + 0.5 - u.body.position.z, to.x + 0.5 - u.body.position.x) - u.body.rotation.y;
  if (Math.abs(Math.atan2(Math.sin(by), Math.cos(by))) > 0.3) await comesRound(view, u, to, 3);
}

/** What can be the first thing an enemy notices. A barrel that is hit goes off next, so that counts. */
const BLOWS = new Set(['attack', 'sweep', 'burst', 'shove', 'bang', 'blast']);

/** What was chosen for someone to do this with, or nothing if it looks as it always has. Those who ask for less motion get that too. */
function chosen(view: View, u: UnitView | undefined, what: string): Move | undefined {
  if (!u || view.reducedMotion) return undefined;
  return view.moves[`${u.shape || u.kind}/${what}`] ?? view.moves[`${u.kind}/${what}`];
}
/** Lets go of a stance that was only the start of something, when what comes next is as it always was. */
function relax(view: View, u: UnitView | undefined): void {
  if (u?.pose.held) standDown(view, u);
}
/** Runs it. Whatever the blow did is shown when it says so, and in any case before it is over. */
async function perform(move: Move, act: Omit<Act, 'land' | 'path' | 'tiles' | 'hits'> & Partial<Act>, land: (at?: Vector3) => Promise<unknown>): Promise<void> {
  let landing: Promise<unknown> | undefined;
  await move({ hits: [], path: [], tiles: [], ...act, land: (at) => (landing ??= land(at)) });
  await (landing ?? land());
}
const placeOf = (u: UnitView): Vec => ({ x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 });

export interface Listeners {
  hit: (h: Hit) => void;
  /** This is about to be shown. */
  start?: (e: GameEvent) => void;
  turn: (id: string) => void;
  /** These are the tiles an enemy is about to hit from now on, in place of any it had marked. */
  mark: (id: string, tiles: Vec[]) => void;
  /** Finishing an enemy gave an action back. */
  bonus: () => void;
  /** A player who was ready has fired, so they no longer are. */
  snap: (id: string) => void;
  goal: (goal: Goal) => void;
  /** A boss enters its second phase. */
  phase: (id: string) => void;
}

/** Bends down for something at their feet, has it in hand at `lowest`, and stands up again. */
async function stoops(view: View, u: UnitView, lowest: () => void): Promise<void> {
  const { model } = u;
  const y = model.position.y;
  let has = false;
  try {
    await view.tween(560, (t) => {
      const k = t < 0.45 ? t / 0.45 : t < 0.6 ? 1 : (1 - t) / 0.4;
      const down = k * k * (3 - 2 * k);
      model.rotation.z = -0.75 * down;
      model.position.y = y - 0.06 * down;
      if (t < 0.52 || has) return;
      has = true;
      lowest();
    });
  } finally {
    model.rotation.z = 0;
    model.position.y = y;
    if (!has) lowest();
  }
}

/** Plays a list of events in order. Resolves once the last one has finished. */
export async function playEvents(view: View, events: GameEvent[], cells: Pickup[], maxHp: Map<string, number>, on: Listeners) {
  let acting = '';
  // Their last health is gone, but they are not.
  view.restless = new Set(events.flatMap((e) => (e.type === 'stance' && e.now === 'down' ? e.id : [])));
  // Whoever is attacked first notices when the blow lands, not when it is on its way.
  let unaware: string[] = [];
  const wake = () => {
    if (!unaware.length) return false;
    void view.shutDoors();
    view.setEyes(new Map());
    for (const id of unaware) {
      view.setMood(id, 'normal');
      view.setStatus(id, '');
      view.floatText(id, '!', '#ff8a8d');
      // They were facing away. Now they are not.
      const u = view.units.get(id);
      if (u) u.body.rotation.y = Math.PI + 0.35;
    }
    unaware = [];
    return true;
  };
  const onHit = (h: Hit) => {
    if (h.hp <= 0) unaware = unaware.filter((id) => id !== h.target);
    if (wake()) woken = true;
    on.hit(h);
  };
  let woken = false;
  /** Everyone it hurt, at once. */
  const wound = (hits: Hit[], from?: UnitView) => Promise.all(hits.map((h) => impact(view, h, maxHp, onHit, from)));
  let skip = false;
  /** Whoever has just struck, so their marked tiles go out again. */
  let struck = '';
  for (const [n, e] of events.entries()) {
    if (struck) on.mark(struck, []);
    struck = e.type === 'strike' || e.type === 'smash' || e.type === 'charge' ? e.id : '';
    if ('id' in e) {
      // Whoever does something is no longer dazed.
      if (e.type !== 'stunned') view.resume.delete(e.id);
      on.turn(e.id);
      // A beat before each enemy, so it is clear who is acting and you can read the board as it changes.
      if (e.id !== acting) await looksBack(view, acting);
      if (e.id !== acting && isEnemy(view, e.id)) await view.wait(280);
      acting = e.id;
    }
    // The tiles light up as part of this enemy's turn, before anyone else moves.
    if (e.type === 'windup') on.mark(e.id, e.tiles);
    if (skip) {
      // Done already, as part of what came before.
      skip = false;
      if (wake() || woken) await view.wait(500);
      woken = false;
      continue;
    }
    on.start?.(e);
    switch (e.type) {
      case 'move': {
        const u = view.units.get(e.id);
        const next = events[n + 1];
        const hip = next?.type === 'attack' && next.id === e.id && next.hip && chosen(view, u, 'hip');
        const target = hip && view.units.get(next.hit.target);
        if (u && hip && target) {
          await perform(hip, { view, u, target, to: placeOf(target), path: e.path, hits: [next.hit] }, () => wound([next.hit], u));
          view.place(u, e.path.at(-1)!.x, e.path.at(-1)!.y);
          skip = true;
          break;
        }
        const stroll = chosen(view, u, 'walk');
        if (u && stroll && e.path.length) {
          await perform(stroll, { view, u, to: e.path.at(-1)!, path: e.path }, async () => {});
          view.place(u, e.path.at(-1)!.x, e.path.at(-1)!.y);
          break;
        }
        if (u?.kind === 'statue') await tread(view, u, e.path);
        else if (u?.kind === 'warden') await stalk(view, u, e.path);
        else await walk(view, u, e.path, isEnemy(view, e.id) ? 170 : 110);
        break;
      }
      case 'undo': {
        const u = view.units.get(e.id);
        if (u) view.place(u, e.x, e.y);
        break;
      }
      case 'attack':
        await attack(view, e.id, e.style, e.hit, maxHp, onHit, e.hip ? 'hip' : undefined);
        break;
      case 'sweep': {
        const u = view.units.get(e.id);
        if (!u) break;
        const swing = chosen(view, u, 'axe');
        if (swing) {
          const spots = e.hits.flatMap((h) => view.units.get(h.target) ?? []);
          await perform(swing, { view, u, target: spots[0], to: spots[0] ? placeOf(spots[0]) : placeOf(u), hits: e.hits }, () => wound(e.hits, u));
          break;
        }
        await cleave(view, u, e.hits, () => Promise.all(e.hits.map((h) => impact(view, h, maxHp, onHit))));
        break;
      }
      case 'spray': {
        const u = view.units.get(e.id);
        if (!u) break;
        const blast = chosen(view, u, 'shotgun');
        if (blast) {
          await perform(blast, { view, u, to: e.to, target: view.units.get(e.hits[0]?.target ?? ''), hits: e.hits }, () => {
            if (!e.hits.length) view.noise?.('stray');
            return wound(e.hits, u);
          });
          break;
        }
        face(u, e.to.x + 0.5, e.to.y + 0.5);
        const { x, z } = u.body.position;
        const length = Math.hypot(e.to.x + 0.5 - x, e.to.y + 0.5 - z) || 1;
        await Promise.all([
          view.shot(u, e.to),
          view.tween(170, (t) => {
            const k = (Math.sin(t * Math.PI) * -0.25) / length;
            u.body.position.set(x + (e.to.x + 0.5 - x) * k, 0, z + (e.to.y + 0.5 - z) * k);
          }),
        ]);
        u.body.position.set(x, 0, z);
        if (!e.hits.length) view.noise?.('stray');
        await wound(e.hits, view.units.get('id' in e && typeof e.id === 'string' ? e.id : ''));
        break;
      }
      case 'throw': {
        const u = view.units.get(e.id);
        if (!u) break;
        const cast = chosen(view, u, 'grenade');
        if (cast) {
          await perform(cast, { view, u, to: e }, (at) => view.toss(u, e, at));
          break;
        }
        if (u.body.position.x !== e.x + 0.5 || u.body.position.z !== e.y + 0.5) face(u, e.x + 0.5, e.y + 0.5);
        await view.toss(u, e);
        break;
      }
      case 'bang':
        if (e.broken) view.breakCrates(e.broken);
        await view.bang(e.x, e.y);
        await wound(e.hits, view.units.get('id' in e && typeof e.id === 'string' ? e.id : ''));
        break;
      case 'smash': {
        const u = view.units.get(e.id);
        const middle = e.tiles[0];
        if (!u || !middle) break;
        const pound = chosen(view, u, 'smash');
        const miss = async () => {
          view.floatText(e.id, 'Miss', '#f3efe2');
          await view.wait(300);
        };
        if (pound) {
          await perform(pound, { view, u, to: middle, target: view.units.get(e.hits[0]?.target ?? ''), hits: e.hits, tiles: e.tiles }, () => (e.hits.length ? wound(e.hits, u) : miss()));
          break;
        }
        relax(view, u);
        face(u, middle.x + 0.5, middle.y + 0.5);
        await view.tween(380, (t) => {
          u.body.position.y = Math.sin(t * Math.PI) * 0.7;
          u.shadow.scale.setScalar(1.35 - Math.sin(t * Math.PI) * 0.4);
        });
        if (e.hits.length) await wound(e.hits, view.units.get('id' in e && typeof e.id === 'string' ? e.id : ''));
        else {
          view.floatText(e.id, 'Miss', '#f3efe2');
          await view.wait(300);
        }
        break;
      }
      case 'windup': {
        const u = view.units.get(e.id);
        const gather = chosen(view, u, `windup ${e.trick ?? 'smash'}`);
        if (u && gather) await perform(gather, { view, u, to: e.tiles[0] ?? placeOf(u), tiles: e.tiles }, async () => {});
        else await view.wait(300);
        break;
      }
      case 'strike': {
        const u = view.units.get(e.id);
        if (!u) break;
        const trick = chosen(view, u, e.trick);
        if (trick) {
          const left = new Set(e.hits);
          await perform(trick, { view, u, ...(e.bounces && { bounces: e.bounces }), ...(e.hook && { hook: e.hook }), ...(e.stuck && { stuck: e.stuck }), ...(e.broken && { broken: e.broken }), hurt: (h) => { left.delete(h); return wound([h], view.units.get(e.id)); }, to: e.trick === 'leap' || e.trick === 'dive' || e.trick === 'fastball' || e.trick === 'burst' || e.trick === 'roll' || e.trick === 'lunge' ? e.to : e.tiles[0] ?? e.to, target: view.units.get(e.hits[0]?.target ?? ''), hits: e.hits, tiles: e.tiles, path: [e.to] }, async () => {
            view.setFloor(e.floor);
            if (e.broken) view.breakCrates(e.broken);
            if (e.hits.length) return wound([...left], view.units.get(e.id));
            // It was after the crate, not after you.
            if (e.stuck || e.trick === 'yank' || (e.broken && u.kind === 'statue')) return undefined;
            view.floatText(e.id, 'Miss', '#f3efe2');
            return view.wait(250);
          });
          break;
        }
        relax(view, u);
        if (u.kind === 'statue' && e.trick === 'smash' && e.tiles[0]) {
          await through(view, u, e.tiles[0], () => {
            view.setFloor(e.floor);
            if (e.broken) view.breakCrates(e.broken);
          });
          await wound(e.hits, u);
          break;
        }
        const shown = await strike(view, e, (h) => impact(view, h, maxHp, onHit));
        view.setFloor(e.floor);
        if (shown) break;
        if (e.hits.length) await Promise.all(e.hits.map((h) => impact(view, h, maxHp, onHit)));
        else {
          view.floatText(e.id, 'Miss', '#f3efe2');
          await view.wait(250);
        }
        break;
      }
      case 'stance': {
        const u = view.units.get(e.id);
        if (!u) break;
        if (e.facing && (u.kind === 'crab' || u.kind === 'warden')) await scuttle(view, u, -Math.atan2(e.facing.y, e.facing.x));
        else if (e.facing) face(u, u.body.position.x + e.facing.x, u.body.position.z + e.facing.y);
        if (e.now === 'down' || e.now === 'stir' || e.now === 'rise' || e.now === 'crumble') {
          await rest(view, u, e.now);
          break;
        }
        if (u.kind === 'miner' && e.now === 'dropped') {
          view.stance(e.id, e.now);
          // Where it hit them. In the testing area it only falls out of his hand.
          view.leave(e.id, e.at ?? { x: u.body.position.x - 0.2, y: u.body.position.z - 0.5 });
          break;
        }
        if (u.kind === 'miner' && e.now === 'fetched') {
          await stoops(view, u, () => {
            view.leave(e.id, null);
            view.stance(e.id, e.now);
            view.floatText(e.id, STANCES.fetched!, '#ffd166');
          });
          break;
        }
        view.stance(e.id, e.now);
        if (u.kind === 'statue') {
          // Nothing moves but the light in its eyes.
          const lit = e.now === 'angry';
          view.floatText(e.id, lit ? 'Wakes up' : 'Stands still', '#ffd166');
          if (lit) view.effects.spray('dust', 14, u.body.position.x, u.height * 0.8, u.body.position.z, 0, 0.2, 0, 0.6, 0.9);
          await view.wait(300);
          break;
        }
        if ((e.now === 'angry' || e.now === 'draw') && u.kind !== 'player' && isBoss(u.kind)) {
          on.phase(e.id);
          const swells = chosen(view, u, 'angry');
          if (swells) {
            view.floatText(u.id, 'Angry!', '#ffd166');
            await perform(swells, { view, u, to: placeOf(u) }, async () => {});
          } else await enrage(view, u);
          break;
        }
        if (e.now === 'burrow' || e.now === 'surface' || e.now === 'wake') view.effects.dust(u.body.position.x - 0.5, u.body.position.z - 0.5, 0.7);
        if (e.now === 'dizzy') {
          // The same as being shoved into something, so it looks and is called the same.
          await stun(view, e.id);
          break;
        }
        if (STANCES[e.now]) view.floatText(e.id, STANCES[e.now]!, '#ffd166');
        const shows = (e.now === 'open' || e.now === 'shut') && chosen(view, u, e.now);
        if (shows) await perform(shows, { view, u, to: placeOf(u) }, async () => {});
        else await view.wait(STANCES[e.now] ? 300 : 120);
        break;
      }
      case 'fling': {
        const u = view.units.get(e.target);
        if (!u) break;
        let from = { x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 };
        let high = 0;
        const by = view.units.get(e.id);
        // One twin throws the other, which goes end over end.
        const egg = by && e.how === 'throw' && u.kind === 'twin';
        const fly = async () => {
          // Whoever threw them may have shown that already.
          if (Math.hypot(from.x - e.to.x, from.y - e.to.y) > 0.05 && Math.hypot(u.body.position.x - 0.5 - e.to.x, u.body.position.z - 0.5 - e.to.y) > 0.05) await view.tween(egg ? 440 : 260, (t) => {
            view.place(u, from.x + (e.to.x - from.x) * t, from.y + (e.to.y - from.y) * t);
            u.body.position.y = high * (1 - t) + Math.sin(t * Math.PI) * (egg ? 0.9 : e.how === 'throw' ? 0.8 : 0.2);
            if (egg) tumble(u, -t * Math.PI * 2);
          });
          view.place(u, e.to.x, e.to.y);
          // Whoever threw it with an animation of their own has said so already.
          if (egg && !hurl) view.noise?.('twin');
          await wound(e.hits, by);
        };
        const hurl = chosen(view, by, e.how);
        if (by && hurl) await perform(hurl, { view, u: by, target: u, to: from, path: [e.to], hits: e.hits }, fly);
        else if (by?.kind === 'mummy' && e.how === 'pull') await lash(view, by, u, fly);
        else {
          if (egg) {
            await caught(view, by, u, e.to);
            from = { x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 };
            high = u.body.position.y;
          }
          await fly();
        }
        break;
      }
      case 'sink': {
        const u = view.units.get(e.id);
        if (!u) break;
        if (u.body.position.x !== e.to.x + 0.5 || u.body.position.z !== e.to.y + 0.5) await dragged(view, u, e.to);
        else view.effects.swallow(e.to.x + 0.5, e.to.y + 0.5);
        await wound(e.hits);
        break;
      }
      case 'hold':
        view.floatText(e.target, e.on ? 'Held!' : 'Free', e.on ? '#ff8a8d' : '#9ff3ff');
        await view.wait(200);
        break;
      case 'mark':
        view.floatText(e.target, e.on ? 'Marked!' : 'Unmarked', e.on ? '#ff8a8d' : '#9ff3ff');
        await view.wait(200);
        break;
      case 'summon': {
        const rising: Promise<void>[] = [];
        for (const enemy of e.enemies) {
          maxHp.set(enemy.id, enemy.maxHp);
          view.arrive(enemy);
          const u = view.units.get(enemy.id);
          if (u?.kind === 'vine') {
            const up = chosen(view, u, 'grow');
            rising.push(up ? perform(up, { view, u, to: placeOf(u) }, async () => {}) : comesUp(view, u));
          } else view.effects.dust(enemy.x, enemy.y, 0.6);
        }
        await Promise.all([view.wait(400), ...rising]);
        break;
      }
      case 'lob': {
        const u = view.units.get(e.id);
        const heave = chosen(view, u, 'keg');
        const land = async (at?: Vector3) => {
          // The very one that he had on his shoulder.
          const own = heave && u ? thrown(u, 'R') : undefined;
          await view.lob(u!, e, 'keg', 1.5, at, own && { ...own, down: 0.2 });
          view.effects.dust(e.x, e.y, 0.5);
        };
        if (u && heave) await perform(heave, { view, u, to: e }, land);
        else if (u) {
          face(u, e.x + 0.5, e.y + 0.5);
          await land();
        }
        view.setBarrels(e.barrels);
        await view.wait(200);
        break;
      }
      case 'order':
        view.floatText(e.id, ORDERS[e.order], '#ffd166');
        const shout = chosen(view, view.units.get(e.id), 'order');
        if (shout) await perform(shout, { view, u: view.units.get(e.id)!, to: placeOf(view.units.get(e.id)!) }, async () => {});
        else await view.wait(450);
        break;
      case 'charge': {
        const u = view.units.get(e.id);
        if (!u) break;
        const rush = chosen(view, u, 'charge');
        if (rush && e.path.length) {
          await perform(rush, { view, u, to: e.path.at(-1)!, path: e.path, target: view.units.get(e.hits[0]?.target ?? ''), hits: e.hits }, () => wound(e.hits, u));
          view.place(u, e.path.at(-1)!.x, e.path.at(-1)!.y);
          if (!e.hits.length && e.done) {
            view.floatText(e.id, 'Miss', '#f3efe2');
            await view.wait(300);
          }
          break;
        }
        // Fast, so it reads as a rush rather than a walk. Everyone in the lane is hit as it passes.
        await walk(view, u, e.path, 45);
        await wound(e.hits, view.units.get('id' in e && typeof e.id === 'string' ? e.id : ''));
        if (!e.hits.length && e.done) {
          view.floatText(e.id, 'Miss', '#f3efe2');
          await view.wait(300);
        }
        break;
      }
      case 'say':
        await view.say(e.id, e.text);
        break;
      case 'farewell': {
        const u = view.units.get(e.id);
        if (!u) break;
        const { y } = u.body.position;
        view.voice('farewell');
        await view.tween(900, (t) => {
          u.body.position.y = y + t * t * 1.4;
          u.body.scale.setScalar(Math.max(0.01, 1 - t * t));
        });
        view.remove(e.id);
        break;
      }
      case 'drop':
        if ([...view.units.values()].some((u) => u.kind === 'caret')) view.voice('gift');
        cells = cells.some((c) => c.x === e.x && c.y === e.y) ? cells.map((c) => (c.x === e.x && c.y === e.y ? { ...c, count: (c.count ?? 1) + 1 } : c)) : [...cells, { x: e.x, y: e.y }];
        view.tossed(e.x, e.y);
        view.setMedCells(cells);
        break;
      case 'heal':
        cells = cells.filter((c) => c.x !== e.x || c.y !== e.y);
        view.setMedCells(cells);
        view.floatText(e.id, `+${e.amount}`, '#8fe07a');
        view.setHealth(e.id, e.hp / (maxHp.get(e.id) ?? e.hp));
        break;
      case 'shove': {
        const from = view.units.get(e.id);
        const u = view.units.get(e.target);
        if (!from || !u) break;
        const { x, z } = from.body.position;
        const ax = u.body.position.x;
        const az = u.body.position.z;
        const dx = ax - x;
        const dz = az - z;
        if (!e.shot) face(from, ax, az);
        const by = { x: e.to.x + 0.5 - ax, y: e.to.y + 0.5 - az };
        const long = Math.max(Math.abs(dx), Math.abs(dz), 1);
        const blocked = e.hits.length > 0;
        const push = e.shot ? undefined : chosen(view, from, 'shove');
        if (push) {
          await perform(push, { view, u: from, target: u, to: placeOf(u), path: [e.to], hits: e.hits }, async () => {
            await view.tween(blocked ? 170 : 230, (t) => {
              const bounce = blocked ? (Math.sin(t * Math.PI) * 0.25) / long : 0;
              view.place(u, ax - 0.5 + by.x * ease(t) + dx * bounce, az - 0.5 + by.y * ease(t) + dz * bounce);
            });
            view.place(u, e.to.x, e.to.y);
            await wound(e.hits, from);
          });
          if (e.stunned) await stun(view, e.target);
          break;
        }
        await view.tween(190, (t) => {
          const k = Math.sin(t * Math.PI) * 0.35;
          if (!e.shot) from.body.position.set(x + dx * k, 0, z + dz * k);
          // Slides as far as it goes, and bounces off whatever is in the way.
          const bounce = blocked ? (Math.sin(t * Math.PI) * 0.25) / long : 0;
          view.place(u, ax - 0.5 + by.x * ease(t) + dx * bounce, az - 0.5 + by.y * ease(t) + dz * bounce);
        });
        from.body.position.set(x, 0, z);
        view.place(u, e.to.x, e.to.y);
        await wound(e.hits, view.units.get('id' in e && typeof e.id === 'string' ? e.id : ''));
        if (e.stunned) await stun(view, e.target, false);
        break;
      }
      case 'stunned':
        if (view.units.get(e.id)?.kind === 'player' && !chosen(view, view.units.get(e.id), 'stunned')) {
          view.floatText(e.id, 'Stunned', '#ffd166');
          await view.wait(350);
        } else await stun(view, e.id);
        break;
      case 'patrol':
        // All at once, so waiting for them is quick.
        await Promise.all(e.steps.map((s) => walk(view, view.units.get(s.id), [s.to], 260)));
        break;
      case 'alert':
        unaware = [...unaware, ...e.ids];
        if (BLOWS.has(events[n + 1]?.type ?? '')) continue;
        break;
      case 'burst': {
        const u = view.units.get(e.id);
        if (!u) break;
        const fire = e.style === 'gun' && chosen(view, u, u.kit?.gun ?? 'gun');
        if (fire) {
          await perform(fire, { view, u, to: e }, async () => {});
          break;
        }
        face(u, e.x + 0.5, e.y + 0.5);
        if (e.style === 'gun') await view.shot(u, e);
        break;
      }
      case 'blast':
        await view.blast(e.x, e.y, e.floor, e.broken);
        await wound(e.hits, view.units.get('id' in e && typeof e.id === 'string' ? e.id : ''));
        break;
      case 'floor':
        view.setFloor(e.floor);
        break;
      case 'burning':
        view.setMood(e.target, e.on ? 'burning' : 'normal');
        view.floatText(e.target, e.on ? 'On fire!' : 'Fire out', e.on ? '#ff9a5c' : '#9ff3ff');
        break;
      case 'burn':
        await impact(view, e.hit, maxHp, onHit);
        break;
      case 'momentum':
        on.bonus();
        await view.wait(450);
        break;
      case 'snap':
        on.snap(e.id);
        view.floatText(e.id, 'Aimed shot!', '#ffd166');
        await attack(view, e.id, 'gun', e.hit, maxHp, onHit, 'ready');
        const shot = view.units.get(e.hit.target)?.kind;
        if (e.hit.hp > 0 && e.hit.damage && shot && shot !== 'player' && !isHeavy(shot)) view.floatText(e.hit.target, 'Stopped', '#ffd166');
        break;
      case 'aim': {
        const u = view.units.get(e.id);
        const aims = chosen(view, u, 'aims');
        if (u && aims) await perform(aims, { view, u, to: { x: u.body.position.x - 0.5 + e.dir.x, y: u.body.position.z - 0.5 + e.dir.y } }, async () => {});
        else if (u) face(u, u.body.position.x + e.dir.x, u.body.position.z + e.dir.y);
        break;
      }
      case 'reload':
        view.floatText(e.id, 'Reload', '#ffd166');
        break;
      case 'defend':
        view.floatText(e.id, 'Defend', '#9ff3ff');
        break;
      case 'push': {
        const u = view.units.get(e.id);
        await Promise.all([walk(view, u, [{ x: e.x, y: e.y }], 200), view.slide(e.crate, e.to, 200)]);
        break;
      }
      case 'turn':
        await view.swing(e.crate, e.crates);
        break;
      case 'step': {
        const slider = view.units.get(e.id);
        // Out of control over two tiles of ice or more.
        if (slider && !view.reducedMotion && e.path.filter((t) => view.icy(t.x, t.y)).length > 1) await skid(view, slider, e.path);
        else await walk(view, slider, e.path, e.path.length > 1 ? 75 : 150, 0);
        view.setLit(e.lit);
        break;
      }
      case 'rewind':
        for (const p of e.players) {
          const u = view.units.get(p.id);
          if (u) view.place(u, p.x, p.y);
        }
        view.setPieces(e.crates, e.lit);
        break;
      case 'exit':
        await walk(view, view.units.get(e.id), e.path);
        break;
      case 'left':
        await Promise.all(
          e.ids.map((id) => {
            const u = view.units.get(id);
            const x = u ? u.body.position.x - 0.5 : 0;
            const y = u ? u.body.position.z - 0.5 : 0;
            return walk(view, u, [{ x: x + 1, y }, { x: x + 2, y }]);
          }),
        );
        break;
      case 'cleared':
        view.mark([]);
        if (!view.doorsUp) await view.openDoors();
        break;
      case 'goal':
        on.goal(e.goal);
        if (e.goal.status !== 'open') await view.wait(e.goal.status === 'won' ? 700 : 200);
        break;
      case 'lost':
        await view.wait(500);
        break;
      case 'stay':
      case 'enemyPhase':
      case 'round':
        break;
    }
    // A barrel that was shot goes off next, so wait for that.
    if (e.type === 'burst') continue;
    if (wake() || woken) await view.wait(500);
    woken = false;
  }
  await looksBack(view, acting);
}

/** A mummy goes to pieces, or puts itself together. The first is shown with the blow that did it, so the second time it is not. */
async function rest(view: View, u: UnitView, now: 'down' | 'stir' | 'rise' | 'crumble'): Promise<void> {
  const lies = u.pose.build === 'heap';
  if (now === 'down' && lies) return;
  // While she is there it only goes back to her.
  if (u.kind === 'vine') {
    const lives = [...view.units.values()].some((o) => o.kind === 'root');
    view.floatText(u.id, lives ? 'Sinks back' : 'Withers', '#ffd166');
    const move = chosen(view, u, lives ? 'sink' : 'die');
    const gone = (move ? perform(move, { view, u, to: placeOf(u) }, async () => {}) : comesUp(view, u, true)).then(() => {
      if (view.units.get(u.id) !== u) return;
      if (lives || !move) view.remove(u.id);
      else view.bury(u.id);
    });
    // All of them go down together with her.
    view.leaving = Promise.all([view.leaving, gone]);
    return lives ? gone : view.wait(200);
  }
  if (now !== 'down') view.floatText(u.id, u.kind === 'speaker' ? 'Falls silent' : STANCES[now]!, '#ffd166');
  if (now === 'stir') return stirs(view, u);
  if (now === 'rise') {
    await risesAgain(view, u, () => view.stance(u.id, 'rise'));
    // What `mummy` in the rules gives back.
    return view.setHealth(u.id, 0.5);
  }
  if (now === 'crumble') {
    const falls = u.kind === 'speaker' && chosen(view, u, 'die');
    if (falls) {
      await perform(falls, { view, u, to: placeOf(u) }, async () => {});
      return view.bury(u.id);
    }
    await crumbles(view, u);
    return view.remove(u.id);
  }
  const swap = () => {
    // Out of whatever pose it fell in.
    standDown(view, u);
    view.stance(u.id, 'down');
  };
  // Those who have joints have fallen apart already.
  if (u.pose.held) {
    swap();
    view.effects.dust(u.body.position.x - 0.5, u.body.position.z - 0.5, 0.8);
  } else await fallApart(view, u, swap);
  view.setHealth(u.id, 0.1);
}

/** Shoved into something, or shaking that off. `long` is false where the game does not wait for it. */
async function stun(view: View, id: string, long = true): Promise<void> {
  const u = view.units.get(id);
  view.floatText(id, 'Stunned', '#ffd166');
  const daze = chosen(view, u, 'stunned');
  if (u && daze) await perform(daze, { view, u, to: placeOf(u) }, async () => {});
  else {
    relax(view, u);
    if (long) await view.wait(350);
  }
}

const isEnemy = (view: View, id: string) => (view.units.get(id)?.kind ?? 'player') !== 'player';

/** One wide swing of an axe from the waist, with both feet on the floor. */
async function cleave(view: View, u: UnitView, hits: Hit[], land: () => Promise<unknown>): Promise<void> {
  const { swing } = u.pose;
  // Towards the middle of everyone it hits. If they are all round, towards the first.
  const spots = hits.flatMap((h) => view.units.get(h.target)?.body.position ?? []);
  const { x, z } = u.body.position;
  const [dx, dz] = [spots.reduce((n, p) => n + p.x - x, 0), spots.reduce((n, p) => n + p.z - z, 0)];
  if (Math.hypot(dx, dz) > 0.3) face(u, x + dx, z + dz);
  else if (spots[0]) face(u, spots[0].x, spots[0].z);
  const [back, through] = [-0.95, 1.9];
  await view.tween(170, (t) => swing.value.set(back * ease(t), ease(t)));
  let landing: Promise<unknown> | undefined;
  await view.tween(190, (t) => {
    // Slow off the mark, then all at once.
    const k = t * t * (3 - 2 * t);
    swing.value.set(back + (through - back) * k, 1);
    view.streak(u, back, swing.value.x, 1);
    if (t > 0.55) landing ??= land();
  });
  await Promise.all([landing ?? land(), view.tween(300, (t) => {
    view.streak(u, back, through, 1 - t);
    swing.value.set(through * (1 - t * t * (3 - 2 * t)), 1 - t);
  })]);
  swing.value.set(0, 0);
}

function face(u: UnitView, x: number, z: number): void {
  u.body.rotation.y = -Math.atan2(z - u.body.position.z, x - u.body.position.x);
}

/** A crab patters round on its feet, in little jerks, however far it has to turn. */
async function scuttle(view: View, u: UnitView, to: number): Promise<void> {
  const from = u.body.rotation.y;
  const by = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  if (Math.abs(by) < 0.05) return;
  const steps = Math.max(2, Math.round(Math.abs(by) / 0.4));
  await view.tween(120 + Math.abs(by) * 190, (t) => {
    u.body.rotation.y = from + by * (t - Math.sin(t * steps * Math.PI * 2) / (steps * Math.PI * 2.6));
    u.body.position.y = Math.abs(Math.sin(t * steps * Math.PI)) * 0.03;
  });
  u.body.rotation.y = to;
  u.body.position.y = 0;
}

/** The Warden: heavy, and his whole body goes round the bends with him. He is square on again, behind his shield, by the time he stops. */
async function stalk(view: View, u: UnitView, path: Vec[]): Promise<void> {
  if (!path.length) return;
  const points = [{ x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 }, ...path];
  const far = path.length;
  const home = u.body.rotation.y;
  const where = (at: number): Vec => {
    const k = Math.min(Math.max(at, 0), far - 1e-6);
    const [a, b] = [points[Math.floor(k)]!, points[Math.floor(k) + 1]!];
    return { x: a.x + (b.x - a.x) * (k % 1), y: a.y + (b.y - a.y) * (k % 1) };
  };
  const soft = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
  const off = -Math.atan2(path.at(-1)!.y - points[0]!.y, path.at(-1)!.x - points[0]!.x) - home;
  // Mostly straight ahead, or a single step: only a shoulder into the bends. Otherwise he turns that way and walks.
  const most = far === 1 || Math.cos(off) > 0.5 ? 0.6 : Math.PI * 1.2;
  let turned = 0;
  let step = 0;
  await view.tween(140 + 250 * far, (t) => {
    const at = far * t;
    const { x, y } = where(at);
    view.place(u, x, y);
    // Looks a little ahead, so a bend is one movement.
    const [back, next] = [where(at - 0.6), where(at + 0.6)];
    const by = -Math.atan2(next.y - back.y, next.x - back.x) - home;
    // The short way round, and never suddenly the other way.
    turned += Math.atan2(Math.sin(by - turned), Math.cos(by - turned));
    if (Math.abs(turned) > Math.PI * 1.2) turned -= Math.sign(turned) * Math.PI * 2;
    u.body.rotation.y = home + Math.max(-most, Math.min(most, turned)) * soft(at / 0.7) * soft((far - at) / 0.7);
    u.body.position.y = Math.abs(Math.sin(at * Math.PI * 1.5)) * 0.07;
    // Every step lands.
    if (Math.floor(at * 1.5) > step) {
      step = Math.floor(at * 1.5);
      view.effects.dust(x, y, 0.22);
    }
  });
  const end = path.at(-1)!;
  view.place(u, end.x, end.y);
  u.body.rotation.y = home;
}

async function walk(view: View, u: UnitView | undefined, path: Vec[], pace = 110, hop = 0.1): Promise<void> {
  if (!u || !path.length) return;
  const points = [{ x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 }, ...path];
  let segment = -1;
  await view.tween(pace * path.length, (t) => {
    const at = Math.min(t * path.length, path.length - 1e-6);
    const i = Math.floor(at);
    const a = points[i]!;
    const b = points[i + 1]!;
    if (i !== segment) {
      segment = i;
      // Crabs go sideways, still looking where they looked before.
      if (u.kind !== 'crab') face(u, b.x + 0.5, b.y + 0.5);
    }
    view.place(u, a.x + (b.x - a.x) * (at - i), a.y + (b.y - a.y) * (at - i));
    // Up and over low crates. Ghosts go through them.
    const [low, high] = u.kind === 'player' ? [view.ledge(a.x, a.y), view.ledge(b.x, b.y)] : [0, 0];
    const k = at - i;
    u.body.position.y = low + (high - low) * k + (low !== high ? Math.sin(k * Math.PI) * 0.35 : Math.abs(Math.sin(at * Math.PI)) * hop);
  });
  const end = path.at(-1)!;
  view.place(u, end.x, end.y);
}

/** Crabs, knights and the Warden turn to whoever they hit, and then back to where they were facing. */
async function attack(...a: Parameters<typeof blow>): Promise<void> {
  const [view, id, , hit] = a;
  const [u, at] = [view.units.get(id), view.units.get(hit.target)?.body.position];
  if (!u || !at || !['crab', 'knight', 'warden'].includes(u.kind)) return blow(...a);
  const { x, z } = u.body.position;
  const home = u.body.rotation.y;
  await scuttle(view, u, -Math.atan2(at.z - z, at.x - x));
  await blow(...a);
  if (view.units.get(id) === u) await scuttle(view, u, home);
}

async function blow(
  view: View,
  id: string,
  style: 'sword' | 'gun' | 'bite' | 'throw',
  hit: Hit,
  maxHp: Map<string, number>,
  onHit: (h: Hit) => void,
  how?: string,
): Promise<void> {
  const from = view.units.get(id);
  const to = view.units.get(hit.target);
  if (!from || !to) return;
  const own = from.kit ? (style === 'gun' ? from.kit.gun : from.kit.melee) : style;
  const move = (how && chosen(view, from, how)) || chosen(view, from, own);
  const sting = () => {
    const jerk = chosen(view, to, 'hurt');
    return jerk ? perform(jerk, { view, u: to, target: from, to: placeOf(from), hits: [] }, async () => {}) : view.wait(100);
  };
  if (move) return perform(move, { view, u: from, target: to, to: placeOf(to), hits: [hit], sting }, () => impact(view, hit, maxHp, onHit, from));
  face(from, to.body.position.x, to.body.position.z);
  const { x, z } = from.body.position;
  const dx = to.body.position.x - x;
  const dz = to.body.position.z - z;
  const length = Math.hypot(dx, dz) || 1;
  // Blades and bites lunge forward. Guns kick back, then the shot lands.
  const far = style === 'gun' || style === 'throw';
  const reach = far ? -0.14 : 0.45;
  const lunge = (t: number) => {
    const k = Math.sin(t * Math.PI) * reach;
    from.body.position.x = x + (dx / length) * k;
    from.body.position.z = z + (dz / length) * k;
  };
  if (far) {
    if (from.kind === 'root') {
      await Promise.all([view.tween(140, lunge), view.lob(from, { x: to.body.position.x - 0.5, y: to.body.position.z - 0.5 }, 'egg', 0.6, undefined, seedOf())]);
      return impact(view, hit, maxHp, onHit, from);
    }
    if (from.kind === 'headliner') return spins(view, from, to, () => impact(view, hit, maxHp, onHit, from), () => {});
    const missile = style === 'throw' ? THROWN[from.kind] : undefined;
    const at = { x: to.body.position.x - 0.5, y: to.body.position.z - 0.5 };
    // It is the one from his hand that flies.
    if (missile === 'pickaxe') view.stance(from.id, 'dropped');
    await Promise.all([view.tween(140, lunge), missile ? view.lob(from, at, missile, 0.8) : view.shot(from, at)]);
    if (missile === 'acid') view.effects.splash(at.x, at.y, 'acid');
    await impact(view, hit, maxHp, onHit, from);
  } else {
    await view.tween(110, (t) => lunge(ease(t) / 2));
    await Promise.all([view.tween(130, (t) => lunge(0.5 + t / 2)), impact(view, hit, maxHp, onHit, from)]);
  }
  from.body.position.set(x, 0, z);
}

async function impact(view: View, hit: Hit, maxHp: Map<string, number>, onHit: (h: Hit) => void, from?: UnitView): Promise<void> {
  const u = view.units.get(hit.target);
  if (!u) return;
  onHit(hit);
  view.setHealth(hit.target, hit.hp / (maxHp.get(hit.target) ?? hit.hp));
  view.floatText(hit.target, hit.parried ? 'Parried!' : hit.saved ? 'Second wind!' : hit.damage ? `${hit.weak ? 'Weak! ' : ''}-${hit.damage}` : view.units.get(hit.target)?.kind === 'knight' || view.units.get(hit.target)?.kind === 'warden' ? 'Blocked! Shove it' : 'Blocked', u.kind === 'player' ? '#ff8a8d' : '#fff3c9');
  if (u.kind === 'caret' && hit.hp <= 0) await view.say(hit.target, LAST_WORDS);
  if (hit.hp <= 0 && (u.pose.build === 'heap' || u.pose.build === 'swarm')) {
    // No joints, and nothing to fall over.
    await (u.pose.build === 'heap' ? crumbles(view, u) : scatters(view, u));
    if (u.pose.build === 'heap') view.remove(hit.target);
    else view.bury(hit.target);
    return;
  }
  const react = chosen(view, u, hit.hp <= 0 ? 'die' : hit.damage && !hit.defended ? 'hurt' : 'blocked');
  if (react) {
    const whole = perform(react, { view, u, target: from, to: from ? placeOf(from) : placeOf(u), hits: [hit] }, async () => {});
    if (hit.hp > 0) return whole.then(() => view.resume.get(hit.target)?.());
    // It will be needed again.
    if (view.restless.has(hit.target)) return whole.then(() => rest(view, u, 'down'));
    view.dying.add(hit.target);
    const gone = whole.then(() => {
      // By now it may be somebody else's name.
      if (view.units.get(hit.target) === u) view.bury(hit.target);
    });
    view.leaving = Promise.all([view.leaving, gone]);
    // The fight goes on once it is down, and it fades away meanwhile. You and the bosses get all the time they need.
    await (u.kind === 'player' || isBoss(u.kind) ? gone : Promise.race([gone, view.wait(720)]));
    return;
  }
  if (hit.hp <= 0) relax(view, u);
  if (hit.hp <= 0 && u.kind === 'mummy') {
    await rest(view, u, 'down');
    if (view.restless.has(hit.target)) return;
    await crumbles(view, u);
    return view.remove(hit.target);
  }
  await view.tween(260, (t) => {
    u.material.emissive.setScalar((1 - t) * 0.9);
    u.body.scale.set(1 + (1 - t) * 0.15, 1 - (1 - t) * 0.15, 1 + (1 - t) * 0.15);
  });
  if (hit.hp > 0) return;
  if (u.kind === 'twin') {
    // All the king's horses will not be needed. It topples, and breaks.
    await view.tween(420, (t) => (u.model.rotation.z = -(t ** 2) * 1.5));
    view.effects.crack(u.body.position.x + Math.cos(u.body.rotation.y) * 0.7, u.body.position.z - Math.sin(u.body.rotation.y) * 0.7);
    void view.shake(0.9);
    view.remove(hit.target);
    return;
  }
  await view.tween(260, (t) => {
    u.body.scale.setScalar(Math.max(0.001, 1 - ease(t)));
    u.body.rotation.y += 0.25;
  });
  view.remove(hit.target);
}
