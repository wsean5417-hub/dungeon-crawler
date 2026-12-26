// Renders the edited code-made sounds to raw samples for build.py. Run with: node sounds/real/render.mjs <folder>
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.argv[2];
mkdirSync(out, { recursive: true });
const bundle = await build({
  configFile: false, logLevel: 'warn', publicDir: false,
  build: { write: false, target: 'es2022', lib: { entry: `${here}render-entry.ts`, formats: ['iife'], name: 'edits' } },
});
const browser = await chromium.launch();
const page = await browser.newPage();
await page.addScriptTag({ content: bundle[0].output[0].code });
const done = [];
for (const [id, name] of await page.evaluate(() => window.edits.list())) {
  const { rate, sides } = await page.evaluate(([a, b]) => window.edits.render(a, b), [id, name]);
  const file = `${id}-${done.length}`;
  sides.forEach((s, i) => writeFileSync(`${out}/${file}.${i}.f32`, Buffer.from(s, 'base64')));
  done.push({ id, name, file, rate });
}
writeFileSync(`${out}/list.json`, JSON.stringify(done));
await browser.close();
console.log(`${done.length} rendered`);
