// The packed Mac app, started once on the machine that made it: does its page come up, does the game begin, are there errors. Keeps a picture in build/. The machine is small: if its graphics run out of
// memory the game starts again by itself with smaller pictures (src/core/quality.js), and this follows it and says what it ended with.
import { _electron } from 'playwright'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { ROOT } from './lib.mjs';
const exe = process.env.FALLOW_EXE || path.join(ROOT, 'release', 'Fallow-darwin-universal', 'Fallow.app', 'Contents', 'MacOS', 'Fallow'), shot = path.join(ROOT, 'build', 'mac-start.png'); fs.mkdirSync(path.dirname(shot), { recursive: true });
const app = await _electron.launch({ executablePath: exe, args: ['--user-data-dir=' + fs.mkdtempSync(path.join(os.tmpdir(), 'fallow-'))], env: Object.assign({}, process.env, { FALLOW_TEST: '1' }), timeout: 120000 }); let bad = 1;
const t0 = Date.now(), sec = () => ((Date.now() - t0) / 1000).toFixed(0) + ' s', wait = ms => new Promise(r => setTimeout(r, ms));
try { const p = await app.firstWindow({ timeout: 120000 }), errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (/Context Lost/i.test(m.text())) console.log(sec(), 'the graphics were lost'); });
  const ask = f => p.evaluate(f).catch(() => null); let seen = '', good = 0, was = 0;
  while (Date.now() - t0 < 1500000) { await wait(3000); const s = await ask(() => window.fallow && fallow.Q ? { v: fallow.version, q: fallow.Q.name + ', given up ' + fallow.Q.short, on: !!fallow.G.started, ready: !!fallow.A.ready, lost: fallow.renderer.getContext().isContextLost(), n: fallow.renderer.info.render.frame, tris: fallow.renderer.info.render.triangles, door: !!(document.querySelector('#enter') && document.querySelector('#enter').offsetParent) } : null);
    if (!s) { good = 0; continue; } if (s.q !== seen) { seen = s.q; console.log(sec(), 'loaded, version', s.v, 'picture', s.q); }
    if (s.door && !s.on) { await p.click('#enter', { timeout: 5000 }).then(() => console.log(sec(), 'walked in'), () => 0); continue; }
    if (s.on && s.ready && !s.lost && s.n > was && s.tris > 0) { if (++good >= 12) { bad = errs.length ? 1 : 0; console.log(sec(), 'it has played for half a minute and more, drawing', s.tris, 'triangles, sound at', await ask(() => fallow.A.ac.sampleRate)); break; } } else good = 0; was = s.n; }
  await p.screenshot({ path: shot, timeout: 120000 }).catch(e => console.log('no picture: ' + e.message.slice(0, 120))); console.log('errors:', errs.slice(0, 4)); if (bad) console.log('it did not get to play'); } catch (e) { console.log('STOPPED ' + e.message.slice(0, 800)); }
await app.close().catch(() => 0); process.exit(bad);
