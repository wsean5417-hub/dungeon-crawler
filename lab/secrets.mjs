// Pictures of secret rooms. node lab/secrets.mjs OUT world,world hole,room [width height]
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const [, , out, worlds, whats, w = 720, h = 520] = process.argv;
const port = 4320 + (process.pid % 50);
const server = await createServer({ server: { port, host: '127.0.0.1' }, logLevel: 'error', cacheDir: `${out}/vite${port}`, optimizeDeps: { entries: ['lab/secrets.html'] } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
page.on('pageerror', (e) => console.log(String(e)));
page.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 600)));
await page.goto(`http://127.0.0.1:${server.config.server.port}/lab/secrets.html`);
await page.waitForFunction(() => window.secret);
for (const world of worlds.split(',')) for (const what of whats.split(',')) {
  await page.evaluate(async ([a, b]) => { await window.secret(a, b); window.view.rate = 0; for (let i = 0; i < 3; i++) window.view.step(60); }, [world, what]);
  await page.waitForTimeout(700);
  await page.evaluate(() => window.view.step(60));
  await page.screenshot({ path: `${out}/${world}-${what}.png` });
}
await browser.close();
await server.close();
process.exit(0);
