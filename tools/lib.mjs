// Shared by the screenshot tool and the driven play-through: serve dist/, open it in Chromium on the real GPU if there is one.
import { chromium } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.hdr': 'application/octet-stream', '.glb': 'model/gltf-binary', '.ktx2': 'image/ktx2', '.wasm': 'application/wasm', '.webp': 'image/webp' };
export function serve(dir = process.env.FALLOW_DIST || path.join(ROOT, 'dist')) { return new Promise(res => { const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(dir, p);
  if (!f.startsWith(dir) || !fs.existsSync(f)) { r.statusCode = 404; return r.end('no'); } r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r); }); srv.listen(0, '127.0.0.1', () => res({ srv, url: 'http://127.0.0.1:' + srv.address().port + '/' })); }); }
export const GPU_ARGS = ['--autoplay-policy=no-user-gesture-required', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--force_high_performance_gpu', '--disable-gpu-watchdog', ...(process.env.FALLOW_SOUND ? [] : ['--disable-audio-output']), ...(process.env.FALLOW_FREE ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [])];
export const SOFT_ARGS = ['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
export async function open({ soft = false, width = 1280, height = 720, headed = false, query = '', touch = false } = {}) {
  const { srv, url } = await serve(); const browser = await chromium.launch({ channel: process.env.FALLOW_BROWSER || undefined, headless: !headed, ...(process.env.FALLOW_DUMPS ? { ignoreDefaultArgs: ['--disable-breakpad'] } : {}), args: (soft ? SOFT_ARGS : GPU_ARGS).concat(process.env.FALLOW_DUMPS ? ['--enable-crash-reporter', '--crash-dumps-dir=' + process.env.FALLOW_DUMPS] : []) });
  // however the run ends (finished, failed, thrown, stopped), the browser it opened is closed
  const bye = () => { try { const p = browser.process && browser.process(); if (p && !p.killed) p.kill(); } catch (e) { /* gone already */ } }; process.on('exit', bye); for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { bye(); process.exit(130); }); process.on('uncaughtException', e => { console.error(e); bye(); process.exit(1); }); process.on('unhandledRejection', e => { console.error(e); bye(); process.exit(1); });
  const ctx = await browser.newContext(touch ? { viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width, height } }), page = await ctx.newPage(), errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); else if (m.type() === 'warning' && !/GPU stall|Automatic fallback|WebGL-0x|X3595/.test(m.text())) errs.push('WARN ' + m.text().slice(0, 300)); }); page.on('pageerror', e => errs.push('PAGEERR ' + String(e.stack || e).slice(0, 600)));
  await page.goto(url + (query ? query + '&nograb=1' : '?nograb=1'), { timeout: 240000 }); await page.waitForFunction('window.fallow', null, { timeout: 240000 });
  const gpu = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g && g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; });
  return { browser, ctx, page, errs, url, gpu, close: async () => { await browser.close(); srv.close(); } };
}
export async function enter(page, btn = '#enter') { await page.click(btn, { timeout: 120000 }); await page.waitForFunction('fallow.A.ready', null, { timeout: 20000 }); await page.waitForTimeout(300); }
// wait until a condition in the page holds; returns false on timeout instead of throwing
export async function until(page, expr, timeout = 4000) { try { await page.waitForFunction(expr, null, { timeout, polling: 30 }); return true; } catch (e) { return false; } }
