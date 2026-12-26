// Checks every model for tears, slips and flicker. node lab/bends.mjs 'show=foreman,player&some=6'
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const port = 4320 + (process.pid % 50);
const server = await createServer({ server: { port, host: '127.0.0.1' }, logLevel: 'error', optimizeDeps: { entries: ['lab/bends.html'] } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage();
page.setDefaultTimeout(280_000);
page.on('pageerror', (e) => { console.log(String(e)); process.exit(1); });
page.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await page.goto(`http://127.0.0.1:${server.config.server.port}/lab/bends.html?${process.argv[2] ?? ''}`);
await page.waitForFunction(() => window.report);
console.log((await page.evaluate(() => window.report)).join('\n'));
await browser.close();
await server.close();
