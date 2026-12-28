// Photographs an idea for a boss. node lab/boss-ideas.mjs out.jpg 'shot=captain-a' [quality] [width]
import { createRequire } from 'node:module';
import { createServer } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const [out, ask, quality = '88', width = '1600'] = process.argv.slice(2);
const server = await createServer({ server: { port: 4871, host: '127.0.0.1', hmr: false }, logLevel: 'error', optimizeDeps: { entries: ['lab/boss-ideas.html'] } });
await server.listen();
const browser = await chromium.launch();
const stop = async (code) => { await browser.close(); await server.close(); process.exit(code); };
const page = await browser.newPage({ viewport: { width: Number(width), height: Math.round((Number(width) * 9) / 16) } });
page.setDefaultTimeout(55_000);
page.on('pageerror', (e) => { console.log(e.stack ?? String(e)); void stop(1); });
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall') && console.log(m.text().slice(0, 900)));
try {
  await page.goto(`http://127.0.0.1:${server.config.server.port}/lab/boss-ideas.html?${ask}`);
  await page.waitForFunction(() => window.report);
  console.log((await page.evaluate(() => window.report)).join('\n'));
  await page.screenshot({ path: out, type: 'jpeg', quality: Number(quality) });
} catch (e) { console.log(String(e)); await stop(1); }
await stop(0);
