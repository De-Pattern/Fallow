// Photograph model files on plain grey, one tile for each top-level part: node tools/look.mjs out.jpg file.glb[,file2.glb] [name pattern] [yaw] [tile] [cols]
// Not the game, so nothing here can take the pointer; the browser is closed however the run ends.
import { createServer } from 'vite'; import { chromium } from 'playwright'; import path from 'node:path'; import { ROOT, GPU_ARGS } from './lib.mjs';
const [out, f, n = '', yaw = '0.7', t = '420', cols = '4', whole = ''] = process.argv.slice(2);
const srv = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0, host: '127.0.0.1' } }); await srv.listen(); const url = srv.resolvedUrls.local[0];
const browser = await chromium.launch({ headless: true, args: GPU_ARGS }), bye = () => { try { browser.process().kill(); } catch (e) { /* gone */ } }; process.on('exit', bye);
try { const page = await browser.newPage({ viewport: { width: 1700, height: 1300 } }); page.on('pageerror', e => console.log('PAGEERR', String(e).slice(0, 300)));
  const rel = f.split(',').map(x => '/' + path.relative(ROOT, path.resolve(x)).replace(/\\/g, '/')).join(',');
  await page.goto(`${url}tools/look.html?f=${encodeURIComponent(rel)}&n=${encodeURIComponent(n)}&yaw=${yaw}&t=${t}&cols=${cols}${whole ? '&whole=1' : ''}`); await page.waitForFunction('window.done', null, { timeout: 120000 });
  for (const r of await page.evaluate('window.done')) console.log(r.join(' | ')); await page.locator('#c').screenshot({ path: out, type: 'jpeg', quality: 88 }); } finally { await browser.close(); await srv.close(); }
