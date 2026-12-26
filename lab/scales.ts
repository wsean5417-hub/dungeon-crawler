import { type Scale, STAGES } from '../src/engine/scaling';

/** Ways for enemies to grow that were compared, one line for each world after the first: health, damage, rooms ahead, extra enemies. */
const TRIED: Record<string, [number, number, number, number][]> = {
  same: [[1, 0, 0, 0], [1, 0, 0, 0], [1, 0, 0, 0], [1, 0, 0, 0]],
  health: [[1.25, 0, 0, 0], [1.5, 0, 0, 0], [1.75, 0, 0, 0], [2, 0, 0, 0]],
  damage: [[1, 1, 0, 0], [1, 2, 0, 0], [1, 3, 0, 0], [1, 4, 0, 0]],
  ahead: [[1, 0, 1, 0], [1, 0, 2, 0], [1, 0, 3, 0], [1, 0, 4, 0]],
  extra: [[1, 0, 0, 1], [1, 0, 0, 2], [1, 0, 0, 3], [1, 0, 0, 4]],
  both: [[1.25, 1, 0, 0], [1.5, 2, 0, 0], [1.75, 3, 0, 0], [2, 4, 0, 0]],
  mixed: [[1.25, 1, 1, 0], [1.5, 2, 1, 0], [1.75, 2, 2, 0], [2, 3, 2, 1]],
};
export const SCALES: Record<string, () => void> = Object.fromEntries(
  Object.entries(TRIED).map(([name, rows]) => [name, () => STAGES.splice(1, 9, ...rows.map(([hp, might, ahead, extra]): Scale => ({ hp, might, ahead, extra })))]),
);
