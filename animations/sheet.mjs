// Contact sheets: every pose of an attack side by side, drawn by the page itself with its clock stepped by hand.
// Usage: node animations/sheet.mjs <out folder> <attack>[/<version number>] ... [--game] [--phone] [--on=from|to] [--yaw=0.5] [--pitch=0.36] [--far=1] [--every=83] [--frames=16] [--from=250] [--cols=6] [--size=360x300]
// Needs a build in animations/dist, Playwright with Chromium, and ImageMagick.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => [...a.slice(2).split('='), true].slice(0, 2)));
const [out, ...wanted] = args.filter((a) => !a.startsWith('--'));
const [w, h] = (flags.size ?? (flags.phone ? '390x560' : flags.game ? '900x620' : '360x300')).split('x').map(Number);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(process.env.PAGE ?? new URL('./dist/index.html', import.meta.url).href);
await page.waitForFunction(() => window.__stage);
await page.addStyleTag({ content: `#stage{position:fixed!important;left:0;top:0;width:${w}px;height:${h}px;z-index:9}#list,#controls,#title{visibility:hidden}` });
const all = await page.evaluate(() => window.__entries);
for (const want of wanted) {
  const [id, n] = want.split('/');
  const entry = all.find((e) => e.id === id);
  if (!entry) throw new Error(`No attack ${id}. There are: ${all.map((e) => e.id).join(' ')}`);
  for (const v of n === undefined ? Array.from({ length: entry.versions }, (_, i) => i) : [+n]) {
    await page.evaluate(([id, v, flags]) => {
      const s = window.__stage;
      s.view.rate = 1;
      s.close = !flags.game && !flags.phone;
      window.__show(id, v);
      s.yaw = +(flags.yaw ?? 0);
      s.pitch = +(flags.pitch ?? 0.36);
      s.far = +(flags.far ?? 1);
      s.on = flags.on ?? null;
      s.aim();
    }, [id, v, flags]);
    // The room's size on screen is measured a moment after it is loaded.
    await page.waitForTimeout(300);
    await page.evaluate(([id, v]) => { window.__stage.view.rate = 0; window.__show(id, v); }, [id, v]);
    const box = `${out}/${id}-${v}${flags.game ? '-game' : flags.phone ? '-phone' : ''}`;
    const files = [];
    const step = (ms, blind = false) => page.evaluate(async ([ms, blind]) => { window.__stage.view.step(ms, blind); await 0; await new Promise((r) => setTimeout(r)); }, [ms, blind]);
    await step(1);
    for (let left = +(flags.from ?? 250); left > 0; left -= 40) await step(Math.min(40, left), left > 40);
    for (let i = 0; i < +(flags.frames ?? 16); i++) {
      const file = `${box}-f${String(i).padStart(2, '0')}.png`;
      await page.locator('#stage').screenshot({ path: file });
      files.push(file);
      // Small steps in between, so that nothing is skipped.
      const every = +(flags.every ?? 83.4);
      const parts = Math.ceil(every / 45);
      for (let k = 0; k < parts; k++) await step(every / parts, k < parts - 1);
    }
    execFileSync('montage', [...files, '-tile', `${flags.cols ?? 6}x`, '-geometry', '+2+2', '-background', '#222', `${box}.jpg`]);
    for (const f of files) rmSync(f);
    console.log(`${box}.jpg`);
  }
}
if (errors.length) console.log('Errors:', [...new Set(errors)].join('\n'));
await browser.close();
