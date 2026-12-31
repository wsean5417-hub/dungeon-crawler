/** How the newer enemies' attacks look: what they throw, where they land, and what that stirs up. */
import type { GameEvent, Hit, Vec } from '../engine/types';
import { old as beat } from './disco';
import { old } from './haul';
import { old as roots } from './roots';
import type { Missile, UnitView, View } from './view';

type Strike = Extract<GameEvent, { type: 'strike' }>;

const turnTo = (u: UnitView, t: Vec) => {
  const [x, z] = [t.x + 0.5 - u.body.position.x, t.y + 0.5 - u.body.position.z];
  if (Math.hypot(x, z) > 0.1) u.body.rotation.y = -Math.atan2(z, x);
};
const here = (u: UnitView): Vec => ({ x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 });
const middleOf = (tiles: Vec[]): Vec => ({ x: tiles.reduce((s, t) => s + t.x, 0) / tiles.length, y: tiles.reduce((s, t) => s + t.y, 0) / tiles.length });

/** Leans into a blow and back. */
async function lean(view: View, u: UnitView, to: Vec, by = 0.4): Promise<void> {
  const { x, z } = u.body.position;
  const [dx, dz] = [to.x + 0.5 - x, to.y + 0.5 - z];
  const far = Math.hypot(dx, dz) || 1;
  await view.tween(260, (t) => {
    // Draws back first, then strikes.
    const k = (t < 0.35 ? -Math.sin((t / 0.35) * Math.PI) * 0.35 : Math.sin(((t - 0.35) / 0.65) * Math.PI)) * by;
    u.body.position.x = x + (dx / far) * k;
    u.body.position.z = z + (dz / far) * k;
  });
  u.body.position.set(x, 0, z);
}

/** From where it starts over every tile it was seen to aim at, bounces and all, up to where it stops. */
export function rollWay(from: Vec, tiles: Vec[], to: Vec): Vec[] {
  const last = tiles.map((t) => t.x === to.x && t.y === to.y).lastIndexOf(true);
  return [from, ...tiles.slice(0, last + 1)];
}
/** Where it is after part `t` of the way, and the tile it is on its way to. */
export function along(way: Vec[], t: number): Vec & { next: Vec } {
  const at = Math.min(Math.max(0, t) * (way.length - 1), way.length - 1 - 1e-6);
  const i = Math.max(0, Math.floor(at));
  const [a, next] = [way[i]!, way[i + 1] ?? way[i]!];
  return { x: a.x + (next.x - a.x) * (at - i), y: a.y + (next.y - a.y) * (at - i), next };
}

/** Turned about its middle, not its feet. A whole turn leaves it standing. */
export function tumble(u: UnitView, a: number): void {
  const lift = u.height * 0.45;
  u.model.rotation.z = a;
  u.model.position.set(Math.sin(a) * lift, lift - Math.cos(a) * lift, 0);
}

/** One twin hops up over the other's head and is held there, however far apart they stood: without it, a throw looks like a jump. */
export async function caught(view: View, by: UnitView, egg: UnitView, to: Vec): Promise<void> {
  const [from, at] = [here(egg), here(by)];
  const top = by.height * 0.9;
  turnTo(egg, at);
  turnTo(by, from);
  await view.tween(380, (t) => {
    view.place(egg, from.x + (at.x - from.x) * t, from.y + (at.y - from.y) * t);
    egg.body.position.y = top * t + Math.sin(t * Math.PI) * 0.8;
  });
  turnTo(by, to);
  turnTo(egg, to);
  // Gives under the weight, then heaves.
  await view.tween(420, (t) => {
    const k = Math.sin(t * Math.PI) * 0.22;
    by.body.scale.set(1 + k * 0.5, 1 - k, 1 + k * 0.5);
    egg.body.position.y = top * (1 - k);
  });
  by.body.scale.setScalar(1);
}

/** A boss reaches its second phase: it buckles, then goes off like a bomb. */
export async function enrage(view: View, u: UnitView): Promise<void> {
  const { effects } = view;
  const { x, y } = here(u);
  await view.tween(420, (t) => {
    u.body.scale.set(1 + t * 0.12, 1 - t * 0.22, 1 + t * 0.12);
    u.material.emissive.setRGB(t * 0.5, t * 0.06, t * 0.04);
  });
  view.rage(u);
  effects.lick(x, y);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const) effects.dust(x + dx * 0.9, y + dy * 0.9, 0.6);
  effects.lick(x + 0.4, y);
  effects.lick(x - 0.4, y);
  void view.shake(1.6);
  await view.tween(260, (t) => {
    const k = t * (2 - t);
    u.body.scale.set(1.12 + k * 0.16, 0.78 + k * 0.55, 1.12 + k * 0.16);
    u.material.emissive.setRGB(0.5 + k * 0.7, 0.06 + k * 0.14, 0.04 + k * 0.06);
  });
  void view.shake(0.8);
  await view.tween(700, (t) => {
    // Swollen and trembling for a moment, then back to size.
    const k = Math.max(0, 1 - Math.max(0, t - 0.4) / 0.6);
    const shiver = Math.sin(t * 90) * 0.02 * k;
    u.body.scale.set(1 + 0.28 * k + shiver, 1 + 0.33 * k, 1 + 0.28 * k - shiver);
    u.material.emissive.setRGB(1.2 * k, 0.2 * k, 0.1 * k);
  });
  u.body.scale.setScalar(1);
  u.material.emissive.setScalar(0);
}

/** Everything up to the moment it hits. Whoever is hurt is shown afterwards, unless this returns true: then `struck` has already shown it. */
export async function strike(view: View, e: Strike, struck: (h: Hit) => Promise<unknown>): Promise<boolean | void> {
  const u = view.units.get(e.id);
  if (!u || !e.tiles.length) return;
  if (e.trick === 'anchor' || e.trick === 'broadside' || e.trick === 'yank') return old(view, u, e, struck);
  if (e.trick === 'beat') return beat(view, u, e);
  const { effects } = view;
  const middle = e.tiles[0]!;
  const centre = middleOf(e.tiles);
  const dust = (much: number) => e.tiles.forEach((t) => effects.dust(t.x, t.y, much));
  switch (e.trick) {
    case 'cannonball':
    case 'dynamite':
      turnTo(u, middle);
      if (Math.hypot(middle.x - here(u).x, middle.y - here(u).y) > 0.2) {
        if (e.trick === 'cannonball') effects.muzzle(u.body.position.x, 0.9, u.body.position.z, Math.cos(u.body.rotation.y), -Math.sin(u.body.rotation.y));
        await view.lob(u, middle, e.trick, e.trick === 'cannonball' ? 2.4 : 1.4);
      }
      if (e.trick === 'cannonball') view.noise?.('ball');
      void view.shake(0.8);
      if (e.broken) view.breakCrates(e.broken);
      await view.bang(middle.x, middle.y, null, e.tiles);
      return;
    case 'barrage': {
      turnTo(u, centre);
      // Six shells, one after another all over it. The ones that start a fire or break a crate are among them.
      const marked = [...e.floor.filter((f) => f.kind === 'fire' && e.tiles.some((t) => t.x === f.x && t.y === f.y)), ...(e.broken ? view.changed(e.broken.crates) : [])].slice(0, 5);
      const others = e.tiles.filter((t) => !marked.some((m) => m.x === t.x && m.y === t.y));
      const shells = [...marked, ...Array.from({ length: 6 - marked.length }, (_, i) => others[Math.floor(((i + 0.5) * others.length) / (6 - marked.length))] ?? middle)];
      for (const [i, t] of [...shells.filter((_, i) => i % 2), ...shells.filter((_, i) => !(i % 2))].entries()) {
        await view.fall(t);
        effects.shell(t.x, t.y);
        view.noise?.('shell');
        void view.shake(0.5 + i * 0.12);
      }
      effects.char(e.tiles);
      if (e.broken) view.breakCrates(e.broken);
      await view.wait(160);
      return;
    }
    case 'selfdestruct':
      await view.tween(260, (t) => {
        u.body.scale.setScalar(1 + t * 0.35);
        u.material.emissive.setScalar(t * 0.8);
      });
      u.material.emissive.setScalar(0);
      u.body.scale.setScalar(1);
      void view.shake(0.7);
      // Nothing is left of it, and no hit says so.
      view.remove(e.id);
      if (e.broken) view.breakCrates(e.broken);
      await view.bang(middle.x, middle.y);
      return;
    case 'burst':
      view.place(u, e.to.x, e.to.y);
      view.stance(e.id, 'surface');
      dust(0.8);
      void view.shake(0.5);
      await view.tween(240, (t) => (u.body.position.y = -1.1 * (1 - t) ** 2 + Math.sin(t * Math.PI) * 0.45));
      u.body.position.y = 0;
      return;
    case 'leap':
    case 'dive':
      turnTo(u, e.to);
      await view.hop(u, e.to, e.trick === 'dive' ? 2.6 : 1.9, 440);
      dust(e.trick === 'leap' ? 0.7 : 0.9);
      if (u.kind === 'twin' || u.kind === 'yeti') view.noise?.(u.kind === 'yeti' ? 'leap' : 'twin');
      void view.shake(0.8);
      return;
    case 'fastball':
      // The one who was thrown has landed already, see `fling`. This is whoever threw it.
      dust(0.9);
      void view.shake(0.8);
      return;
    case 'roll': {
      const way = rollWay(here(u), e.tiles, e.to);
      const far = (way.length - 1) * Math.SQRT2;
      if (far) {
        await view.tween(90 + far * 70, (t) => {
          const { x, y, next } = along(way, t);
          turnTo(u, next);
          view.place(u, x, y);
          tumble(u, -t * Math.max(1, Math.round(far / 2)) * Math.PI * 2);
        });
      }
      view.place(u, e.to.x, e.to.y);
      effects.dust(e.to.x, e.to.y, 0.6);
      return;
    }
    case 'flames':
      turnTo(u, centre);
      for (let i = 0; i < 3; i++) {
        for (const t of e.tiles) effects.lick(t.x, t.y);
        await view.wait(110);
      }
      return;
    case 'inner':
    case 'outer':
    case 'quake':
    case 'smash':
      if (e.trick !== 'outer') await view.hop(u, here(u), 0.55, 340);
      dust(e.tiles.length > 9 ? 0.45 : 0.8);
      await view.shake(1);
      return;
    case 'cleave': {
      const from = u.body.rotation.y;
      turnTo(u, centre);
      const to = u.body.rotation.y;
      u.body.rotation.y = from;
      await view.tween(240, (t) => (u.body.rotation.y = to + 1.1 - 2.2 * t * (2 - t)));
      u.body.rotation.y = to;
      return;
    }
    case 'thrust':
    case 'lunge': {
      const last = e.tiles.at(-1)!;
      turnTo(u, last);
      const from = here(u);
      if (Math.hypot(e.to.x - from.x, e.to.y - from.y) > 0.1) await view.hop(u, e.to, 0.15, 200);
      else await lean(view, u, last, 0.7);
      return;
    }
    case 'sprout':
    case 'lash':
    case 'slam':
      return void (await roots(view, u, e));
    case 'eggs':
      // All at once, so heard once.
      view.noise?.('egg');
      await Promise.all(e.tiles.slice(0, 3).map((t) => view.lob(u, t, 'egg', 0.8)));
      e.tiles.forEach((t) => effects.splash(t.x, t.y, 'acid'));
      return;
    case 'shield': {
      const { y } = u.body.rotation;
      const bounces = e.bounces ?? [e.tiles.at(-1)!];
      turnTo(u, bounces[0]!);
      await lean(view, u, bounces[0]!, 0.3);
      // It is off his arm for as long as it flies.
      view.stance(u.id, 'dropped');
      const shown: Promise<unknown>[] = [];
      const waiting = new Set(e.hits);
      await view.ricochet(here(u), bounces, (at) => {
        for (const h of waiting) {
          const hurt = view.units.get(h.target);
          if (hurt && Math.hypot(hurt.body.position.x - at.x, hurt.body.position.z - at.z) > 0.6) continue;
          waiting.delete(h);
          shown.push(struck(h));
        }
      });
      for (const h of waiting) shown.push(struck(h));
      view.stance(u.id, 'fetched');
      // The catch pushes him back a little.
      await Promise.all([...shown, lean(view, u, bounces.at(-1)!, -0.18), view.shake(0.4)]);
      u.body.rotation.y = y;
      return e.hits.length > 0;
    }
  }
}

/** What someone throws at one person. */
export const THROWN: Partial<Record<UnitView['kind'], Missile>> = { spitter: 'acid', queen: 'acid', miner: 'pickaxe', thug: 'bottle', yeti: 'cannonball' };
