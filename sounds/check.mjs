// Renders every version of every sound in Chromium and measures it, since nobody can listen to them all each time.
// Run with: node sounds/check.mjs            checks everything
//           node sounds/check.mjs --level    works out how loud versions without a level should be, and writes levels.ts
//           node sounds/check.mjs --level step/   the same again for these, after changing them
//           node sounds/check.mjs step/ music   only sounds whose key starts with one of these
//           node sounds/check.mjs --all      also prints the numbers for every version
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = fileURLToPath(new URL('.', import.meta.url));
const args = process.argv.slice(2);
const level = args.includes('--level');
const wanted = args.filter((a) => !a.startsWith('--'));
const SEEDS = [1, 2, 3];

const bundle = await build({
  configFile: false,
  logLevel: 'warn',
  publicDir: false,
  build: { write: false, target: 'es2022', lib: { entry: `${here}check-entry.ts`, formats: ['iife'], name: 'check' } },
});
const { code } = bundle[0].output[0];
const browser = await chromium.launch();
const page = await browser.newPage();
await page.addScriptTag({ content: code });

// Keeps the list in the README up to date.
const readme = readFileSync(`${here}README.md`, 'utf8');
const table = await page.evaluate(() => window.check.table());
writeFileSync(`${here}README.md`, readme.replace(/(<!-- list -->)[^]*(<!-- end of list -->)/, (_, start, end) => `${start}\n${table}\n${end}`));

const levels = Object.fromEntries([...readFileSync(`${here}levels.ts`, 'utf8').matchAll(/'(.+)': ([\d.]+)/g)].map((m) => [m[1], +m[2]]));
const listed = await page.evaluate(() => window.check.list());
const known = listed.map((s) => s.key);
const all = listed.filter(({ key }) => (wanted.length ? wanted.some((w) => key.startsWith(w)) : !level || !(key in levels)));
const effects = all.filter((s) => !s.loop).map((s) => s.key);
const loops = all.filter((s) => s.loop).map((s) => s.key);

/** Worst case over several plays, since each one differs a little. */
async function measure(levelled) {
  const results = new Map();
  for (const seed of SEEDS) {
    for (const key of effects) {
      const r = await page.evaluate(([k, s, l]) => window.check.effect(k, s, l), [key, seed, levelled]);
      const old = results.get(key);
      const worst = (name) => Math.max(old?.[name] ?? 0, r[name]);
      results.set(key, {
        ...(old ?? r), length: worst('length'), offset: worst('offset'), edges: worst('edges'),
        peak: Math.max(old?.peak ?? -99, r.peak), runs: [...(old?.runs ?? []), r.loudness],
      });
    }
  }
  for (const key of loops) results.set(key, await page.evaluate((k) => window.check.loop(k), key));
  for (const r of results.values()) if (r.runs) r.loudness = r.runs.reduce((a, b) => a + b, 0) / r.runs.length;
  return [...results.values()];
}

if (level) {
  for (const r of await measure(false)) {
    // Loops are made with the levels already in the file, so those are taken back out.
    const before = r.loop ? 20 * Math.log10(levels[r.key] ?? 1) : 0;
    levels[r.key] = 10 ** (Math.min(r.target - (r.loudness - before), -1.6 - (r.peak - before)) / 20);
  }
  const lines = known.filter((key) => key in levels).map((key) => `  '${key}': ${levels[key].toFixed(3)},`);
  writeFileSync(`${here}levels.ts`, [
    '// Written by `node sounds/check.mjs --level`. How much to turn each version up or down so its kind sounds equally loud.',
    'export const LEVELS: Record<string, number> = {', ...lines, '};', ''].join('\n'));
  console.log(`Wrote levels for ${all.length} versions. Run the check again without --level.`);
  await browser.close();
  process.exit();
}

const results = await measure(true);
const problems = [];
for (const r of results) {
  const say = (what) => problems.push(`${r.key}: ${what}`);
  if (r.loudness < -60) say('silent');
  if (r.peak > -1) say(`peak ${r.peak.toFixed(1)} dBFS`);
  if (Math.abs(r.loudness - r.target) > 2.5) say(`loudness ${r.loudness.toFixed(1)}, should be ${r.target}`);
  if (r.loudness - r.small > 14) say(`loses ${(r.loudness - r.small).toFixed(0)} dB on a phone speaker`);
  if (r.length > r.longest && !r.loop) say(`${r.length.toFixed(2)} s, longest allowed ${r.longest}`);
  if (r.offset > 0.01) say(`DC offset ${(r.offset * 100).toFixed(1)}%`);
  if (r.edges > 0.02) say(`starts or ends on ${(r.edges * 100).toFixed(1)}% of peak, which can click`);
  if (r.seam > 1.5) say(`the join of the loop stands out ${r.seam.toFixed(1)} times`);
  if (r.nodes > 130) say(`${r.nodes} audio nodes`);
}

// The moment a weapon has made room for a warning, by falling to half as loud as the quietest one.
const warnings = known.filter((key) => /^(notice|brute-windup)\//.test(key));
let quietest = 0;
for (const key of warnings) quietest = Math.min(quietest, (await page.evaluate((k) => window.check.effect(k, 1, true), key)).middle);
let slowest = { clear: 0 };
for (const r of results.filter((r) => r.group === 'weapons' && !r.loop)) {
  const clear = (r.course.findLastIndex((v) => v > quietest - 10) + 1) * 0.05;
  if (clear > slowest.clear) slowest = { key: r.key, clear };
  if (clear > 1.1) problems.push(`${r.key}: would cover a warning for ${clear.toFixed(2)} s`);
}
if (slowest.key) console.log(`Weapon that takes longest to make room for a warning: ${slowest.key}, ${slowest.clear.toFixed(2)} s`);

/** How different two sounds are: in tone colour (dB), in how their loudness moves, and in being a note or a noise. */
const gap = (a, b) => {
  const sum = (x, y) => x.reduce((total, v, i) => total + Math.abs(v - y[i]), 0);
  const busy = a.shape.filter((v, i) => v > 0.03 || b.shape[i] > 0.03).length;
  return sum(a.bands, b.bands) / a.bands.length + (12 * sum(a.shape, b.shape)) / busy + 6 * Math.abs(a.pitched - b.pitched);
};
/** Set by eye from the pairs it finds. Loops are averaged over half a minute, which hides much of their difference. */
const tooClose = (p) => p.gap < (p.loop ? 4.5 : 6);
const pairs = [];
for (const [i, a] of results.entries()) {
  for (const b of results.slice(i + 1)) {
    if (a.loop !== b.loop) continue;
    pairs.push({ loop: a.loop, a: a.key, b: b.key, same: a.key.split('/')[0] === b.key.split('/')[0], gap: gap(a, b) });
  }
}
pairs.sort((x, y) => x.gap - y.gap);
for (const p of pairs) if (p.same && tooClose(p)) problems.push(`${p.a} and ${p.b.split('/')[1]} are too alike (${p.gap.toFixed(1)})`);

const show = (n) => n.toFixed(1).padStart(6);
if (args.includes('--all')) for (const r of results) console.log(`${r.key.padEnd(44)} loud ${show(r.loudness)} small ${show(r.small)} peak ${show(r.peak)} ${r.length.toFixed(2).padStart(5)} s ${String(r.nodes || Math.round(r.bakeMs)).padStart(4)}${r.loop ? ` ms to make, ${Math.round(r.firstMs)} to start` : ' nodes'}`);
console.log(`${results.length} versions measured.`);
const own = pairs.filter((p) => p.same);
if (own.length) console.log(`Most alike versions of one sound: ${own.slice(0, 5).map((p) => `${p.a} + ${p.b.split('/')[1]} ${p.gap.toFixed(1)}`).join('; ')}`);
console.log(`Most alike different sounds: ${pairs.filter((p) => !p.same).slice(0, 12).map((p) => `${p.a} + ${p.b} ${p.gap.toFixed(1)}`).join('; ')}`);
console.log(problems.length ? `\n${problems.length} problems:\n${problems.join('\n')}` : 'No problems.');
await browser.close();
process.exit(problems.length ? 1 : 0);
