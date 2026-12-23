import { defineConfig } from 'vite';
import { readFileSync } from 'fs';
// the build's number is written into the page itself, so it is on the screen before any of the game has loaded
const V = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version.replace(/\.0$/, ''), stamp = { name: 'fallow-version', transformIndexHtml: html => html.replace('%FALLOW_V%', V) };
// relative base so the build runs from any path (GitHub Pages serves it under /Fallow/)
export default defineConfig({ base: './', plugins: [stamp], build: { target: 'es2022', chunkSizeWarningLimit: 2500, assetsInlineLimit: 0, rollupOptions: { input: { main: 'index.html', card: 'card.html' } } }, server: { port: 5173, strictPort: false } });
