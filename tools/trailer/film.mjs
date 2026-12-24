// Films the trailer's shots: the game runs on a clock that is turned by hand, one frame at a time, so that every shot is smooth however slow the machine is, and each frame is kept as a picture.
//   node tools/trailer/film.mjs <out folder> <set> [--still] [name ...]     --still keeps three frames of each shot, to look at how it is composed
// Sets and shots are in shots.mjs. The pictures are the game's own canvas: nothing is drawn over them and nothing is retouched.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { open, enter } from '../lib.mjs'; import { SETS, W, H, FPS } from './shots.mjs';
const [out, set, ...rest] = process.argv.slice(2), still = rest.includes('--still'), only = rest.filter(a => !a.startsWith('--')), T0 = Date.now(), at = () => Math.round((Date.now() - T0) / 1000) + ' s';
let got = 0; const sink = http.createServer((q, r) => { const f = path.join(out, decodeURIComponent(q.url.slice(1))), b = []; q.on('data', d => b.push(d)); q.on('end', () => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.concat(b)); got++; r.setHeader('Access-Control-Allow-Origin', '*'); r.end('ok'); }); }); await new Promise(r => sink.listen(0, '127.0.0.1', r)); const port = sink.address().port;
const g = await open({ width: W, height: H, query: '?q=high' }), pg = g.page; await enter(pg); console.log('in', at()); const E = (f, a) => pg.evaluate(f, a), wait = ms => pg.waitForTimeout(ms);
await pg.addStyleTag({ content: 'body>*:not(canvas):not(:has(canvas)){opacity:0!important}' });
await E(([port, FPS]) => { const F = fallow; F.G.first = 9; F.G.wxT = 1e9; const V = window.VT = { on: false, t: 0, q: [], raf: window.requestAnimationFrame.bind(window), now: performance.now.bind(performance), port };
  V.hold = () => { if (V.on) return; V.t = V.now(); V.on = true; performance.now = () => V.t; window.requestAnimationFrame = f => (V.q.push(f), V.q.length); };
  V.free = () => { if (!V.on) return; V.on = false; delete performance.now; const q = V.q.splice(0); window.requestAnimationFrame = V.raf; for (const f of q) V.raf(f); };
  V.step = ms => { V.t += ms; for (const f of V.q.splice(0)) f(V.t); };
  V.shoot = async name => { const cv = F.renderer.domElement, b = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.96)); await fetch('http://127.0.0.1:' + port + '/' + name, { method: 'POST', body: b, mode: 'no-cors' }); };
  window.w = ms => new Promise(r => setTimeout(r, ms));
  window.wx = (rain, wind, fog, cold, cloud) => { const o = { rain, wind, fog, cold: cold || 0, cloud: cloud === undefined ? 0.7 : cloud }; Object.assign(F.wx, o); Object.assign(F.wt, o); F.G.wxT = 1e9; };
  window.at = (x, z) => { const P = F.P; P.x = x; P.z = z; P.y = F.groundH(x, z); P.vy = 0; };
  window.byName = n => F.objs.filter(o => typeof n === 'string' ? o.name === n || o.id === n : n.test(o.name || '')).sort((a, b) => Math.hypot(a.pos.x - F.P.x, a.pos.z - F.P.z) - Math.hypot(b.pos.x - F.P.x, b.pos.z - F.P.z));
  // the free eye: a place and what it looks at, in the world's own numbers; y counted from the ground there unless abs
  window.eyeAt = (x, y, z, tx, ty, tz, fov) => { const G = F.G; if (!G.photo) F.io.photo ? F.io.photo() : dispatchEvent(new KeyboardEvent('keydown', { code: 'F4' })); const f = G.photo; if (!f) return; f.x = x; f.y = y; f.z = z; const d = Math.hypot(tx - x, tz - z); f.yaw = Math.atan2(x - tx, z - tz); f.pitch = Math.atan2(ty - y, d); f.fov = fov || 45; };
  window.body = () => { if (F.G.photo) dispatchEvent(new KeyboardEvent('keydown', { code: 'F4' })); };
  window.look = (tx, ty, tz) => { const P = F.P, e = F.eye; P.yaw = Math.atan2(e.x - tx, e.z - tz); P.pitch = Math.atan2(ty - e.y, Math.hypot(tx - e.x, tz - e.z)); };
  window.gy = F.groundH; window.lerp = (a, b, u) => a + (b - a) * u; window.ease = u => u * u * (3 - 2 * u); }, [port, FPS]);
const ctx = { pg, E, wait, key: k => pg.keyboard.press(k), down: k => pg.keyboard.down(k), up: k => pg.keyboard.up(k), log: (...a) => console.log('  ', ...a), async until(x, ms = 60000) { const t = Date.now(); while (Date.now() - t < ms) { if (await E(x)) return true; await wait(400); } console.log('   not so in time:', x.slice(0, 80)); return false; } };
for (const s of SETS[set]) { if (only.length && !only.includes(s.n)) continue; try {
  await E('VT.free()'); if (s.prep) await s.prep(ctx); await E('VT.hold()'); const N = Math.round(s.s * FPS), cam = s.cam || (() => 0); await E(`window.__cam = (u, t, T) => { ${typeof cam === 'string' ? cam : ''} }; window.__T = ${s.s};`);
  for (let i = 0; i < (s.roll || 12); i++) await E(FPS => { __cam(0, 0, __T); VT.step(1000 / FPS); }, FPS);
  if (s.begin) await s.begin(ctx); const keep = still ? s.still || [0, N >> 1, N - 1] : null;
  for (let i = 0; i < N; i++) { if (s.on && s.on[i]) await s.on[i](ctx); await E(async ([i, N, FPS, name]) => { __cam(i / (N - 1), i / FPS, __T); VT.step(1000 / FPS); if (name) await VT.shoot(name); else await new Promise(r => setTimeout(r, 0)); }, [i, N, FPS, !keep || keep.includes(i) ? `${s.n}/${String(i).padStart(4, '0')}.jpg` : '']); }
  if (s.end) await s.end(ctx); console.log(s.n, N, 'frames', at()); } catch (e) { console.log('SHOT', s.n, String(e).slice(0, 600)); } }
console.log(got, 'pictures;', [...new Set(g.errs)].filter(e => !/toNonIndexed/.test(e)).slice(0, 5)); await g.close(); sink.close(); process.exit(0);
