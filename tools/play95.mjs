// The coarse picture, the old console (src/game/lofi.js): chosen on the title page, there at once and remembered, the machines legible in them, a picture taken in them, the settings' buttons, and the way back.
// With `phone` the same on an emulated phone, held sideways.
import { open, enter } from './lib.mjs';
const PH = process.argv.includes('phone'), fails = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const s = await open({ ...(PH ? { width: 844, height: 390, touch: true } : { width: 960, height: 600 }), query: '' }), pg = s.page, E = (f, a) => pg.evaluate(f, a), wait = ms => pg.waitForTimeout(ms), title = () => pg.waitForSelector('#enter', { state: 'visible', timeout: 200000 });
const till = async (f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await E(f)) return true; } catch (e) { /* the page is loading */ } await wait(300); } return false; };
// what is on the screen, read from the canvas right after it was drawn: how many colours, and how wide the smallest cell is
const seen = () => E(() => new Promise(done => { const cv = fallow.renderer.domElement, show = fallow.lofi.show; fallow.lofi.show = h => { show(h); fallow.lofi.show = show; const c = document.createElement('canvas'); c.width = 240; c.height = 120; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(cv, cv.width / 2 - 120 | 0, cv.height / 2 - 60 | 0, 240, 120, 0, 0, 240, 120); const d = g.getImageData(0, 0, 240, 120).data, n = new Set(); let mean = 0; for (let i = 0; i < d.length; i += 4) { n.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); mean += d[i + 1]; } done({ colours: n.size, mean: mean / 28800, cell: fallow.lofi.cell, w: cv.width, h: cv.height }); }; }));
try {
  await title(); const first = await E(() => document.querySelector('#qual button.on').dataset.q); ok(!await E('!!fallow.lofi.on'), 'nothing coarse until it is chosen (' + first + ')');
  for (const [k, name] of [['television', 'old console']]) {
    await Promise.all([pg.waitForNavigation({ timeout: 60000 }), E(k => document.querySelector('#qual button[data-q="' + k + '"]').click(), k)]); await title(); ok(await E(k => fallow.lofi.on && document.querySelector('#qual button.on').dataset.q === k && document.body.classList.contains(k), k), name + ': the page comes back in it, its button lit');
    await enter(pg); ok(await till(() => fallow.G.started, 60000), 'walked in'); await wait(3500); const a = await seen(); ok(a.colours > 20, name + ': ' + a.colours + ' colours in the middle of the screen'); ok(a.mean > 8 && a.cell >= 2, 'light on the screen (' + a.mean.toFixed(0) + '), cells of ' + a.cell + ' in ' + a.w + ' x ' + a.h);
    await E('fallow.sampler.openBox()'); await wait(3000); const b = await seen(); ok(b.cell < a.cell && b.mean > 4, 'the sampler leaned into: finer cells (' + a.cell + ' to ' + b.cell + '), light ' + b.mean.toFixed(0)); await pg.keyboard.press('Escape'); await wait(1500); ok((await seen()).cell === a.cell, 'and coarse again after');
    if (!PH) { const w = pg.waitForEvent('download', { timeout: 15000 }).catch(() => null); await pg.keyboard.press('F9'); const d = await w; ok(d && /\.png$/.test(d.suggestedFilename()), 'a picture taken in it: ' + (d && d.suggestedFilename().replace(/^.*(\.png)$/, '$1'))); }
    await pg.setViewportSize(PH ? { width: 700, height: 390 } : { width: 700, height: 600 }); await wait(900); const c = await seen(); ok(c.w < a.w && c.mean > 4, 'the window made narrower: ' + c.w + ' x ' + c.h + ', still drawn'); await pg.setViewportSize(PH ? { width: 844, height: 390 } : { width: 960, height: 600 }); await wait(500);
  }
  await pg.reload(); await title(); ok(await E("fallow.lofi.on && document.querySelector('#qual button.on').dataset.q === 'television'"), 'remembered when the page is opened again');
  await Promise.all([pg.waitForNavigation({ timeout: 60000 }), E(() => document.querySelector('#qual button[data-q="low"]').click())]); await title(); ok(await E("!fallow.lofi.on && document.querySelector('#qual button.on').dataset.q === 'low'"), 'low puts it away');
  ok(!s.errs.length, 'no faults: ' + s.errs.slice(0, 3).join(' | ').slice(0, 300));
} catch (e) { ok(false, 'stopped: ' + String(e).slice(0, 300)); }
console.log(fails.length ? fails.length + ' FAILED' : 'ALL PASSED'); await s.close(); process.exit(fails.length ? 1 : 0);
