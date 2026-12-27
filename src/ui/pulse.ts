/** A heartbeat as on a monitor, in a box of 600 by 60. The less health, the lower and the further apart the beats. */
export function beatPath(health: number): string {
  const k = 0.25 + 0.75 * Math.max(0, Math.min(1, health));
  const beats = health > 0.66 ? 4 : health > 0.33 ? 3 : 2;
  const wide = 600 / beats;
  let d = 'M0 34';
  for (let i = 0; i < beats; i++) {
    const x = i * wide + wide * 0.36;
    const to = (dx: number, dy: number) => (d += ` L${(x + dx).toFixed(1)} ${(34 - dy * k).toFixed(1)}`);
    to(0, 0);
    to(8, 5);
    to(16, 0);
    to(24, 0);
    to(28, -5);
    to(36, 31);
    to(44, -20);
    to(50, 0);
    to(62, 0);
    to(72, 8);
    to(84, 0);
  }
  return `${d} L600 34`;
}
