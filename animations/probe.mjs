// Runs through attacks without drawing them, and lists where a weapon goes into its owner, the floor, a wall or a crate, and what is out of reach.
// With CHECK=1 it fails if anybody breaks a wrist, loses a hand, or has an elbow or weapon where it cannot be. That has to pass before
// anything is shown to the user.
// Usage: node animations/probe.mjs [attack ...]   Needs a build in animations/dist, and Playwright with Chromium.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
page.on('pageerror', (e) => console.log(String(e)));
page.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await page.goto(process.env.PAGE ?? new URL('./dist/index.html', import.meta.url).href);
await page.waitForFunction(() => window.__stage);
if (process.env.CROWD) await page.evaluate(() => (window.__stage.crowded = true));
const wanted = process.argv.slice(2);
/** PART=0/3 does every third one, so that three can run side by side. */
const [part, parts] = (process.env.PART ?? '0/1').split('/').map(Number);
let count = 0;
const bad = [];
for (const { id, versions } of await page.evaluate(() => window.__entries)) {
  if (wanted.length && !wanted.some((w) => id.startsWith(w))) continue;
  if (count++ % parts !== part) continue;
  for (let v = 1; v < versions; v++) {
    const { found, ms } = await page.evaluate(async ([id, v]) => {
      const { view } = window.__stage;
      view.rate = 0;
      window.__show(id, v);
      const found = {};
      let [ms, done] = [0, false];
      window.__stage.finished = () => (done = true);
      while (!done && ms < 9000) {
        view.step(20, true);
        await 0;
        await new Promise((r) => setTimeout(r));
        ms += 20;
        for (const [what, deep] of Object.entries(window.__stage.faults())) {
          const f = (found[what] ??= [0, 0, 0]);
          f[2] += 20;
          if (deep > f[0]) [f[0], f[1]] = [+deep.toFixed(3), ms];
        }
      }
      window.__stage.finished = null;
      return { found, ms };
    }, [id, v]);
    // Touching whoever is hit, and an arm at full stretch, are as they should be. The rest may go this far before it shows, in tiles.
    for (const [w, [d, at]] of Object.entries(found)) {
      const most = /held in (?!the floor|a )|out of reach|: body in/.test(w) ? Infinity : /wrist|off its arm/.test(w) ? 0.02 : /above the shoulder/.test(w) ? 0.2 : 0.1;
      if (d > most) bad.push(`${id}/${v} ${w} ${d} at ${at}`);
    }
    console.log(`${id}/${v} ${ms} ms ${Object.entries(found).map(([w, [d, at, long]]) => `| ${w} ${d} at ${at} for ${long}`).join(' ')}`);
  }
}
await browser.close();
if (process.env.CHECK) {
  console.log(bad.length ? `Not good enough:\n${bad.join('\n')}` : 'All good');
  if (bad.length) process.exitCode = 1;
}
