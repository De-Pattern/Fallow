import { defineConfig } from 'vite';
import { readFileSync } from 'fs';
// the build's number is written into the page itself, so it is on the screen before any of the game has loaded
const V = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version.replace(/\.0$/, ''), stamp = { name: 'fallow-version', transformIndexHtml: html => html.replace('%FALLOW_V%', V) };
// relative base so the build runs from any path (GitHub Pages serves it under /Fallow/)
export default defineConfig({ base: './', plugins: [stamp], build: { target: ['safari15', 'chrome90', 'firefox90'],   /* what the iPhone app says it runs on (iOS 15): es2022 left class static blocks in three.js, which Safari reads only from 16.4, and the title said "loading" for ever */ chunkSizeWarningLimit: 2500, assetsInlineLimit: 0, rollupOptions: { input: { main: 'index.html', card: 'card.html' } } }, server: { port: 5173, strictPort: false } });
