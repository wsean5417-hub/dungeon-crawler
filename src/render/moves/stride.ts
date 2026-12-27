/** Walking with real steps: a foot stays where it is put down while the body passes over it. */
import type { Vec } from '../../engine/types';
import { between, type Numbers, restOf, skeletonOf, stand, type Stance } from '../rig';
import type { UnitView, View } from '../view';
import { faceTo, FPS, letGo, takeOver } from './act';

export interface Walk {
  /** How long a tile takes, in ms. */
  pace: number;
  /** How the rest of the body is held on the way, by how much of the way is behind him: 0 to 1. */
  stance: (k: number, frame: number) => Stance;
  /** Tiles for two steps, how high the feet come, and how far apart they are. */
  long?: number;
  lift?: number;
  apart?: number;
  /** Looks at this place all the way instead of where he is going. */
  watch?: Vec;
  /** What happens where: tiles from the start. */
  on?: [far: number, run: () => unknown][];
  /** Frames to get into it, and out of it again at the end. */
  into?: number;
  out?: number;
}

export async function stride(view: View, u: UnitView, path: Vec[], { pace, stance, long = 1.15, lift = 0.13, apart = 0, watch, on = [], into = 2, out = 2 }: Walk): Promise<void> {
  const sk = skeletonOf(u.model.geometry);
  const { rig } = u.pose;
  if (!path.length) return;
  const points = [{ x: u.body.position.x - 0.5, y: u.body.position.z - 0.5 }, ...path];
  const rest = sk && restOf(sk);
  const n: Numbers = new Float64Array(rest ?? []);
  const ms = pace * path.length;
  const frames = (ms / 1000) * FPS;
  const cues = [...on].sort((a, b) => a[0] - b[0]);
  let shown = -1;
  takeOver(u);
  letGo(u);
  u.pose.held = true;
  await view.tween(ms, (t) => {
    const at = Math.min(t * path.length, path.length - 1e-6);
    const i = Math.floor(at);
    const [a, b] = [points[i]!, points[i + 1]!];
    view.place(u, a.x + (b.x - a.x) * (at - i), a.y + (b.y - a.y) * (at - i));
    faceTo(u, watch ?? b);
    const f = Math.floor(t * frames + 1e-3);
    if (f !== shown && sk && rest && rig) {
      shown = f;
      // Which way the steps go, seen from him.
      const turn = -u.body.rotation.y;
      const [wx, wz] = [b.x - a.x, b.y - a.y];
      const [ahead, across] = [wx * Math.cos(turn) + wz * Math.sin(turn), -wx * Math.sin(turn) + wz * Math.cos(turn)];
      const foot = (late: number): [number, number, number, number] => {
        const p = (((at / long + late) % 1) + 1) % 1;
        const down = p < 0.5;
        const k = down ? 0.25 - p : (p - 0.75);
        const reach = k * long;
        const up = down ? 0 : Math.sin((p - 0.5) * 2 * Math.PI) * lift;
        return [reach * ahead, up, reach * across, down ? Math.max(0, p - 0.34) * 3 : 0.5 * (1 - (p - 0.5) * 2) * Math.max(0, ahead)];
      };
      const [R, L] = [foot(0), foot(0.5)];
      R[2] += apart;
      L[2] -= apart;
      const s = stance(t, f);
      const w = Math.min(1, f / into, (frames - t * frames) / Math.max(0.01, out));
      const full = stand(sk, rest, { ...s, footR: R, footL: L, turn: (s.turn ?? 0) + (L[0] - R[0]) * 0.25, hip: [s.hip?.[0] ?? 0, (s.hip?.[1] ?? 0) - 0.02 - Math.abs(R[0]) * 0.1, s.hip?.[2] ?? 0] });
      rig.set(sk, w >= 1 ? full : between(rest, full, Math.max(0, w), n));
    }
    while (cues[0] && cues[0][0] <= at + 0.02) cues.shift()![1]();
  });
  for (const [, run] of cues) run();
  const end = path.at(-1)!;
  view.place(u, end.x, end.y);
  letGo(u);
}
