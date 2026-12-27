import { defineConfig, type Plugin } from 'vite';

/** Puts the script and styles inside the page, so the whole thing is one file that loads nothing else. */
const oneFile: Plugin = {
  name: 'one-file',
  enforce: 'post',
  generateBundle(_options, bundle) {
    const page = bundle['index.html'];
    if (page?.type !== 'asset') return;
    let html = String(page.source);
    let script = '';
    for (const [name, file] of Object.entries(bundle)) {
      if (file.type === 'chunk') script += file.code.replaceAll('</script', '<\\/script');
      else if (name.endsWith('.css')) html = html.replace('</head>', () => `<style>${String(file.source)}</style></head>`);
      else continue;
      delete bundle[name];
    }
    html = html.replace(/<(script|link)[^>]*(src|href)="[^"]*assets\/[^>]*>(<\/script>)?\s*/g, '');
    page.source = html.replace('</body>', () => `<script type="module">${script}</script></body>`);
  },
};

export default defineConfig({
  root: new URL('.', import.meta.url).pathname,
  base: './',
  plugins: [oneFile],
  server: { port: 5300 },
  build: { target: 'es2022', outDir: 'dist', emptyOutDir: true, assetsInlineLimit: 1e6, modulePreload: false, chunkSizeWarningLimit: 1500 },
});
