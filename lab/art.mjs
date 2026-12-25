// Saves a picture of each style and world. Usage: node lab/art.mjs <folder> [name...]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out, ...only] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const server = await createServer({ configFile: false, server: { port: 4213, host: '127.0.0.1', hmr: false, watch: null }, optimizeDeps: { entries: ['lab/art.html'] }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch();
const jobs = [...['cartoon', 'comic', 'stylised', 'miniature', 'pixel', 'gritty', 'realistic'].map((s) => [`style-${s}`, `style=${s}`]), ...['stylised', 'realistic'].map((s) => [`style-${s}-outlined`, `style=${s}&edges`]), ...['ice', 'castle', 'jungle', 'volcano', 'neon'].map((t) => [`world-${t}`, `style=cartoon&theme=${t}`])].filter(([n]) => !only.length || only.includes(n));
try { const next = async () => { for (let j; (j = jobs.shift());) { const p = await browser.newPage({ viewport: { width: 1100, height: 760 }, deviceScaleFactor: j[0].startsWith('style') ? 2 : 1 }); p.on('pageerror', (e) => console.log(j[0], String(e))); await p.goto(`http://127.0.0.1:4213/lab/art.html?${j[1]}`); await p.waitForFunction(() => window.done, null, { timeout: 25000 }); console.log(j[0], JSON.stringify(await p.evaluate(() => window.done))); await p.screenshot({ path: `${out}/${j[0]}.png` }); await p.close(); } }; await next(); } finally { await browser.close(); await server.close(); }
