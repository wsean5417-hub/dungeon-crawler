/** How the newer enemies' attacks look: what they throw, where they land, and what that stirs up. */
import type { GameEvent, Vec } from '../engine/types';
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

/** Turned about its middle, not its feet. A whole turn leaves it standing. */
function tumble(u: UnitView, a: number): void {
  const lift = u.height * 0.45;
  u.model.rotation.z = a;
  u.model.position.set(Math.sin(a) * lift, lift - Math.cos(a) * lift, 0);
}

/** Everything up to the moment it hits. Whoever is hurt is shown afterwards. */
export async function strike(view: View, e: Strike): Promise<void> {
  const u = view.units.get(e.id);
  if (!u || !e.tiles.length) return;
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
      void view.shake(0.8);
      await view.bang(middle.x, middle.y);
      return;
    case 'barrage':
      turnTo(u, centre);
      // One after another over the tiles, but never for long.
      for (const [i, t] of e.tiles.entries()) {
        effects.lick(t.x, t.y);
        effects.dust(t.x, t.y, 0.5);
        if (i % 2) await view.wait(70);
      }
      void view.shake(0.6);
      await view.wait(120);
      return;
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
    case 'fastball':
      turnTo(u, e.to);
      // An egg that is thrown goes end over end.
      if (e.trick === 'fastball') void view.tween(440, (t) => tumble(u, -t * Math.PI * 2));
      await view.hop(u, e.to, e.trick === 'fastball' ? 0.9 : e.trick === 'dive' ? 2.6 : 1.9, 440);
      dust(e.trick === 'leap' ? 0.7 : 0.9);
      void view.shake(0.8);
      return;
    case 'roll': {
      const from = here(u);
      turnTo(u, middle);
      const far = Math.hypot(e.to.x - from.x, e.to.y - from.y);
      if (far > 0.1) {
        await view.tween(90 + far * 70, (t) => {
          view.place(u, from.x + (e.to.x - from.x) * t, from.y + (e.to.y - from.y) * t);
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
    case 'eggs':
      await Promise.all(e.tiles.slice(0, 3).map((t) => view.lob(u, t, 'egg', 0.8)));
      e.tiles.forEach((t) => effects.splash(t.x, t.y, 'acid'));
      return;
    case 'shield':
    case 'return': {
      const [a, b] = e.trick === 'shield' ? [middle, e.tiles.at(-1)!] : [e.tiles.at(-1)!, middle];
      turnTo(u, e.trick === 'shield' ? b : e.tiles.at(-1)!);
      // It leaves his arm, or the floor, as it sets off.
      if (e.trick === 'shield') view.stance(u.id, 'dropped');
      else view.setDropped([]);
      await view.glide(e.trick === 'shield' ? here(u) : a, e.trick === 'shield' ? b : here(u), 'shield');
      return;
    }
  }
}

/** What someone throws at one person. */
export const THROWN: Partial<Record<UnitView['kind'], Missile>> = { spitter: 'acid', queen: 'acid', miner: 'pickaxe', thug: 'bottle', yeti: 'cannonball' };
