/** Rough models of weapons that are only ideas so far, so that their attacks can be looked at. */
import { V } from '../src/render/real';
import { ball, forge, glow, type Part, plain, realWith, slab, taper } from '../src/render/real';

type Stuff = Part[1];
const METAL: Stuff = ['#3a3f44', 0.4, 0.8, 0, 0.6];
const DARK: Stuff = ['#1b1d1f', 0.8, 0.1, 0, 0.5];
const STEEL: Stuff = ['#9aa3a8', 0.3, 0.9, 0, 0.5];

const MAKE: Record<string, { melee?: () => Part[]; gun?: () => Part[] }> = {
  energysword: { melee: () => [
    [taper(V(-0.13, 0, 0), V(0.1, 0, 0), 0.026, 0.03), DARK],
    [taper(V(0.08, 0, 0), V(0.13, 0, 0), 0.036, 0.03), STEEL],
    [ball(0.03, -0.14, 0, 0), STEEL],
    [taper(V(0.13, 0, 0), V(0.86, 0, 0), 0.021, 0.014), glow('#7fe9ff', 7)],
  ] },
  machinegun: { gun: () => [
    [slab(0.4, 0.12, 0.08, 0.1, 0.03, 0, 0.018), METAL],
    [taper(V(0.28, 0.045, 0), V(0.62, 0.045, 0), 0.034, 0.034), DARK],
    [taper(V(0.6, 0.045, 0), V(0.7, 0.045, 0), 0.02, 0.024), STEEL],
    [slab(0.14, 0.16, 0.11, 0.16, -0.1, 0, 0.02), DARK],
    [slab(0.05, 0.13, 0.045, -0.03, -0.08, 0), DARK],
    [slab(0.2, 0.09, 0.05, -0.18, 0.01, 0, 0.02), DARK],
  ] },
  laserrifle: { gun: () => [
    [slab(0.46, 0.09, 0.06, 0.12, 0.03, 0, 0.02), METAL],
    [taper(V(0.32, 0.04, 0), V(0.74, 0.04, 0), 0.026, 0.018), STEEL],
    ...[0.42, 0.52, 0.62].map((x): Part => [plain(0.02, 0.075, 0.075, x, 0.04, 0), DARK]),
    [plain(0.3, 0.018, 0.066, 0.13, 0.045, 0), glow('#ff4a3a', 4)],
    [ball(0.02, 0.75, 0.04, 0), glow('#ff4a3a', 6)],
    [slab(0.05, 0.13, 0.04, -0.02, -0.07, 0), DARK],
    [slab(0.2, 0.09, 0.045, -0.18, 0.0, 0, 0.02), DARK],
  ] },
  acidgun: { gun: () => [
    [slab(0.34, 0.1, 0.08, 0.08, 0.02, 0, 0.02), METAL],
    [taper(V(0.22, 0.03, 0), V(0.5, 0.03, 0), 0.03, 0.045), STEEL],
    [taper(V(-0.04, 0.13, 0), V(0.2, 0.13, 0), 0.06, 0.06, 14), glow('#8fe04a', 1.4)],
    [ball(0.06, 0.2, 0.13, 0), DARK],
    [ball(0.06, -0.04, 0.13, 0), DARK],
    [slab(0.05, 0.13, 0.045, -0.03, -0.08, 0), DARK],
    [slab(0.16, 0.08, 0.045, -0.16, 0.0, 0, 0.02), DARK],
  ] },
};
export const madeUp = (what: string) => realWith(what, MAKE[what]!.melee ?? null, MAKE[what]!.gun ?? null);
export const isBlade = (what: string) => !!MAKE[what]!.melee;
const alone = new Map<string, ReturnType<typeof forge>>();
/** Nobody holds it. */
export function byItself(what: string) {
  if (!alone.has(what)) alone.set(what, forge((MAKE[what]!.melee ?? MAKE[what]!.gun)!()));
  return alone.get(what)!;
}
