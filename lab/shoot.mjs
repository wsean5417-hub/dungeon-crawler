// Photographs models. node lab/shoot.mjs out.jpg 'show=queen,crab:1&views=front,side,game&size=300' [quality]
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const [out, ask, quality = '85'] = process.argv.slice(2);
const server = await createServer({ server: { port: Number(process.env.PORT ?? 4311), host: '127.0.0.1' }, logLevel: 'error', optimizeDeps: { entries: ['lab/models.html'] } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
page.setDefaultTimeout(80_000);
page.on('pageerror', (e) => { console.log(String(e)); process.exit(1); });
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 1500)));
await page.goto(`http://127.0.0.1:${server.config.server.port}/lab/models.html?${ask}`);
await page.waitForFunction(() => window.report);
console.log((await page.evaluate(() => window.report)).join('\n'));
await page.locator('canvas').screenshot({ path: out, type: 'jpeg', quality: Number(quality) });
await browser.close();
await server.close();
