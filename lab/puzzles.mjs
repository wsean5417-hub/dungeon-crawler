// Draft puzzles: proves they can be solved, and estimates how often people would. Plain rules, no graphics.
const dice = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) >>> 8) / 2 ** 24;
const r = dice(5), roll = (n) => Math.floor(r() * n);
const pct = (a, b) => `${Math.round((100 * a) / b)}%`;
const N = 2000;

// 1. Alarm code: guess the code, told how many are right and how many are misplaced.
const score = (g, c) => { let a = 0, m = 0; const l = []; g.forEach((x, i) => x === c[i] ? a++ : l.push(c[i])); g.forEach((x, i) => { if (x !== c[i] && l.includes(x)) { m++; l.splice(l.indexOf(x), 1); } }); return a * 10 + m; };
for (const [len, symbols] of [[3, 4], [3, 5], [3, 6], [4, 6]]) for (const tries of [3, 5, 6]) {
  let all = [[]];
  for (let i = 0; i < len; i++) all = all.flatMap((c) => Array.from({ length: symbols }, (_, k) => [...c, k]));
  let good = 0, sloppy = 0;
  for (let n = 0; n < N; n++) for (const careful of [true, false]) {
    const code = all[roll(all.length)]; let left = all;
    for (let t = 0; t < tries; t++) {
      // A sloppy player ignores the clues one time in three.
      const from = careful || r() < 0.67 ? left : all, g = from[roll(from.length)];
      if (g === code) { careful ? good++ : sloppy++; break; }
      const s = score(g, code); left = left.filter((c) => score(g, c) === s);
    }
  }
  console.log(`alarm code ${len} of ${symbols}, ${tries} tries: careful ${pct(good, N)}, sloppy ${pct(sloppy, N)}`);
}

// 2. Power routing: turn pipes until power runs from left to right. Counts the turns needed from a scramble.
// A tile is a set of sides, one bit each: up 1, right 2, down 4, left 8.
const turn = (p) => ((p << 1) | (p >> 3)) & 15, D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const flows = (g, w, h, sy, ey) => { if (!(g[sy * w] & 8)) return false; const seen = new Set([sy * w]), q = [sy * w]; for (const i of q) { const x = i % w, y = (i - x) / w; if (x === w - 1 && y === ey && g[i] & 2) return true; D.forEach(([dx, dy], d) => { const nx = x + dx, ny = y + dy, j = ny * w + nx; if (g[i] & (1 << d) && nx >= 0 && ny >= 0 && nx < w && ny < h && g[j] & (1 << ((d + 2) % 4)) && !seen.has(j)) { seen.add(j); q.push(j); } }); } return false; };
for (const [w, h] of [[3, 3], [4, 3], [5, 4]]) {
  let already = 0, lens = [];
  for (let n = 0; n < N; n++) {
    // A random walk to the right is always a solution, because the board is built from it.
    let y = roll(h), x = 0, from = 3; const sy = y, g = Array(w * h).fill(0); let moved = 0;
    while (true) { const opts = [1]; if (moved !== -1 && y < h - 1) opts.push(2); if (moved !== 1 && y > 0) opts.push(0); const d = opts[roll(opts.length)]; g[y * w + x] = (1 << from) | (1 << d); if (d === 1) { if (x === w - 1) break; x++; moved = 0; } else { y += D[d][1]; moved = D[d][1]; } from = (d + 2) % 4; }
    const ey = y; if (!flows(g, w, h, sy, ey)) throw new Error('unsolvable');
    let turns = 0; for (let i = 0; i < g.length; i++) { if (!g[i]) { g[i] = roll(2) ? 3 : 5; continue; } const k = roll(4); for (let j = 0; j < k; j++) g[i] = turn(g[i]); turns += g[i] === turn(turn(g[i])) ? k % 2 : k && 4 - k; }
    lens.push(turns); if (flows(g, w, h, sy, ey)) already++;
  }
  lens.sort((a, b) => a - b); console.log(`power routing ${w}x${h}: always solvable, turns needed ${lens[200]}-${lens[1800]} (middle ${lens[1000]}), already solved ${pct(already, N)}`);
}

// 3. Laser mirrors: turn mirrors so the beam meets the target. How many settings work?
for (const [size, mirrors] of [[6, 4], [6, 6], [8, 6]]) {
  let ok = 0, ways = 0;
  for (let n = 0; n < 400; n++) {
    const at = new Map(); while (at.size < mirrors) at.set(roll(size * size), at.size);
    const start = roll(size), hits = new Map();
    for (let set = 0; set < 2 ** mirrors; set++) { let x = 0, y = start, dx = 1, dy = 0, used = 0; for (let k = 0; k < 200 && x >= 0 && y >= 0 && x < size && y < size; k++) { const m = at.get(y * size + x); if (m !== undefined) { used |= 1 << m; [dx, dy] = set >> m & 1 ? [dy, dx] : [-dy, -dx]; } x += dx; y += dy; } const end = `${x},${y}`; const o = hits.get(end) ?? { n: 0, bounces: 0 }; o.n++; o.bounces = Math.max(o.bounces, used.toString(2).split('1').length - 1); hits.set(end, o); }
    // The target goes wherever the longest route ends, so it always has an answer.
    const best = [...hits.values()].sort((a, b) => b.bounces - a.bounces || a.n - b.n)[0]; if (best.bounces >= 3) { ok++; ways += best.n / 2 ** mirrors; }
  }
  console.log(`laser mirrors ${size}x${size} with ${mirrors}: ${pct(ok, 400)} of boards need 3+ bounces, a random setting works ${pct(ways, ok)} of the time`);
}

// 4. Crate pushing onto plates: shortest answer by trying everything.
for (const crates of [1, 2]) {
  let solvable = 0, boards = 0, sum = 0, dead = 0;
  const W = 6, H = 5;
  for (let n = 0; n < (crates === 1 ? 400 : 120); n++) {
    const cells = Array.from({ length: W * H }, (_, i) => i).sort(() => r() - 0.5);
    const walls = new Set(cells.slice(0, 4)), boxes = cells.slice(4, 4 + crates).sort((a, b) => a - b), goals = cells.slice(6, 6 + crates).sort((a, b) => a - b), me = cells[9];
    const key = (p, b) => p + ':' + b.join(); const dist = new Map([[key(me, boxes), 0]]), q = [[me, boxes]]; let found = -1; boards++;
    for (const [p, b] of q) { const d = dist.get(key(p, b)); if (b.join() === goals.join()) { found = d; break; } for (const [dx, dy] of D) { const x = p % W + dx, y = Math.floor(p / W) + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue; const t = y * W + x; if (walls.has(t)) continue; let nb = b; if (b.includes(t)) { const bx = x + dx, by = y + dy, bt = by * W + bx; if (bx < 0 || by < 0 || bx >= W || by >= H || walls.has(bt) || b.includes(bt)) continue; nb = b.map((v) => v === t ? bt : v).sort((a, b) => a - b); } const k = key(t, nb); if (!dist.has(k)) { dist.set(k, d + 1); q.push([t, nb]); } } }
    if (found >= 0) { solvable++; sum += found; } 
    // Careless pushing: can a random walker still finish afterwards?
    let p = me, b = boxes; for (let i = 0; i < 25; i++) { const [dx, dy] = D[roll(4)], x = p % W + dx, y = Math.floor(p / W) + dy, t = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || walls.has(t)) continue; if (b.includes(t)) { const bx = x + dx, by = y + dy, bt = by * W + bx; if (bx < 0 || by < 0 || bx >= W || by >= H || walls.has(bt) || b.includes(bt)) continue; b = b.map((v) => v === t ? bt : v); } p = t; }
    if (b.some((v) => { const x = v % W, y = Math.floor(v / W); return !goals.includes(v) && (x === 0 || x === W - 1) && (y === 0 || y === H - 1); })) dead++;
  }
  console.log(`crate pushing, ${crates}: ${pct(solvable, boards)} of random boards solvable, about ${(sum / solvable).toFixed(0)} steps, careless pushing jams a corner ${pct(dead, boards)}`);
}

// 5. Safe path: shown for a moment, then walked from memory. People hold about 5 to 9 steps.
for (const w of [6, 8, 10]) { let sum = 0; for (let n = 0; n < N; n++) { let turns = 0, last = 0; for (let x = 0; x < w; x++) { const s = roll(3) - 1; if (s !== last) turns++; last = s; } sum += turns; } console.log(`safe path ${w} columns: ${(sum / N).toFixed(1)} changes of direction to remember, guessing works ${(100 / 3 ** (w - 1)).toFixed(2)}%`); }
