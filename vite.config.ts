import { defineConfig, type Plugin } from 'vite';

/** Only allows the game's own files to load. Skipped in dev, where Vite injects inline styles. */
const csp: Plugin = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content:
          "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'",
      },
      injectTo: 'head-prepend',
    },
  ],
};

export default defineConfig({
  base: './',
  plugins: [csp],
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
});
