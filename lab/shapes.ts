/** Counts the player's triangles, times how long the models take to make, and finds faces that are inside out. lab/run.sh shapes */
import { Vector3 } from 'three';
import { playerModel, playerParts, playerWeapon } from '../src/render/body';
import { forge, unitParts } from '../src/render/real';
import { rig } from '../src/render/rig';

rig.on = true;
const list = process.argv.includes('list');
const ms = (f: () => unknown) => { const t = performance.now(); f(); return (performance.now() - t).toFixed(0); };
for (const m of ['sword', 'dagger', 'axe'] as const) for (const g of ['handgun', 'shotgun'] as const) {
  let was = 0;
  const old = ms(() => (was = forge(unitParts('player', m, g)).index!.count / 3));
  const now = ms(() => playerModel(m, g));
  const close = ms(() => playerModel(m, g, 'close'));
  const count = (d: 'room' | 'close') => playerModel(m, g, d).index!.count / 3;
  const box = (geometry: ReturnType<typeof playerModel>) => { geometry.computeBoundingBox(); const { min, max } = geometry.boundingBox!; return [...min.toArray(), ...max.toArray()].map((x) => x.toFixed(2)).join(' '); };
  console.log(`${m} ${g}: old ${was} in ${old} ms, new ${count('room')} in ${now} ms, close ${count('close')} in ${close} ms, ${playerModel(m, g).getAttribute('position').count} points`);
  console.log(`   ${box(forge(unitParts('player', m, g)))}\n   ${box(playerModel(m, g))}`);
}
for (const w of ['sword', 'dagger', 'axe', 'handgun', 'shotgun', 'grenade'] as const) console.log(w, playerWeapon(w).index!.count / 3);
const [a, b, c, n] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const seen = new Set<string>();
for (const m of ['sword', 'dagger', 'axe'] as const) for (const g of ['handgun', 'shotgun'] as const) playerParts(m, g).forEach(({ shape: s, look }, k) => {
  let [bad, all] = [0, 0];
  for (let i = 0; i < s.i.length; i += 3) {
    s.at(s.i[i]!, a); s.at(s.i[i + 1]!, b).sub(a); s.at(s.i[i + 2]!, c).sub(a);
    b.cross(c);
    if (b.length() < 1e-9) continue;
    n.set(0, 0, 0);
    for (let q = 0; q < 3; q++) for (const [j, x] of (['x', 'y', 'z'] as const).entries()) n[x] += s.n[s.i[i + q]! * 3 + j]!;
    all++;
    if (n.dot(b) < 0) bad++;
  }
  const middle = [0, 0, 0];
  s.p.forEach((x, i) => (middle[i % 3]! += x / s.count));
  // Closed shapes hold a positive volume if they are the right way out.
  let volume = 0;
  for (let i = 0; i < s.i.length; i += 3) volume += s.at(s.i[i]!, a).sub(n.fromArray(middle)).dot(s.at(s.i[i + 1]!, b).sub(n).cross(s.at(s.i[i + 2]!, c).sub(n)));
  const says = `#${k} ${look.color} at ${middle.map((x) => x.toFixed(2))}: ${s.i.length / 3} triangles, ${bad} of ${all} turned, ${volume < 0 ? 'INSIDE OUT' : ''}`;
  if ((list && m === 'sword' && g === 'handgun') || ((bad || volume < 0) && !seen.has(says))) console.log(says);
  seen.add(says);
});
