import { defineConfig } from 'vite';
// relative base so the build runs from any path (GitHub Pages serves it under /Fallow/)
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 2500, assetsInlineLimit: 0, rollupOptions: { input: { main: 'index.html', card: 'card.html' } } }, server: { port: 5173, strictPort: false } });
