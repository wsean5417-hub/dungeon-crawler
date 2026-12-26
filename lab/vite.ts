import { defineConfig } from 'vite';

/** OLD is a folder with an older engine, for lab/same.ts. */
export default defineConfig({ resolve: { alias: { old: process.env.OLD ?? 'old' } }, build: { rollupOptions: { output: { entryFileNames: '[name].js' } } } });
