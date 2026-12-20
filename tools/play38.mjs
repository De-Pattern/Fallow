// The close views under a finger: on an emulated phone, lying on its side and then stood on its end, the sampler, the receiver and a tree are opened, every control
// has a caption the page draws, and a knob of each is turned by a dragged finger and its value read back. No real phone was used. Nothing here is heard.
import { open, enter } from './lib.mjs';
const shots = process.argv.find(a => a.startsWith('--shots='))?.slice(8);
const fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
for (const [W, H, way] of [[844, 390, 'on its side'], [390, 844, 'on its end']]) {
  const s = await open({ width: W, height: H, touch: true }), pg = s.page; try {
    const E = (f, a) => pg.evaluate(f, a), wait = ms => pg.waitForTimeout(ms), shot = async n => { if (shots) await pg.screenshot({ path: `${shots}-${W}-${n}.jpg`, type: 'jpeg', quality: 84 }); };
    const cdp = await s.ctx.newCDPSession(pg), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(p => ({ x: p[0], y: p[1], id: 0 })) });
    const drag = async (a, b) => { await touch('touchStart', [a]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8]]); await wait(30); } const r = await E('document.getElementById("knobread") ? document.getElementById("knobread").textContent : ""'); await touch('touchEnd', []); await wait(120); return r; };
    // where a point of a close view is on the glass, and a point 70 px from it the way "up" goes on that view
    const at = (cam, p) => E(([cam, p]) => { const F = fallow, C = cam === 'box' ? F.sampler.BOXPANEL.cam : cam === 'radio' ? F.radio.RADIOPANEL.cam : F.forest.PANEL.cam, b = F.renderer.domElement.getBoundingClientRect(), pr = (x, y, z) => { const v = new F.THREE.Vector3(x, y, z).project(C); return [b.left + (v.x * 0.5 + 0.5) * b.width, b.top + (0.5 - v.y * 0.5) * b.height]; }, a = pr(p[0], p[1], p[2]), u = pr(p[0], p[1] + 0.1, p[2]), l = Math.hypot(u[0] - a[0], u[1] - a[1]) || 1; return [a, [a[0] + (u[0] - a[0]) / l * 70, a[1] + (u[1] - a[1]) / l * 70]]; }, [cam, p]);
    const inside = r => r.every(q => q[0] >= -2 && q[1] >= -2 && q[0] <= W + 2 && q[1] <= H + 2);
    await wait(800); await enter(pg);
    // ---- the round R beside the menu button records and stops
    { const b = await pg.$('#trec'), r = b && await b.boundingBox(), m = await (await pg.$('#tmenu')).boundingBox(); ok(!!r && r.x >= 0 && r.x + r.width <= W && r.y + r.height <= H && r.x + r.width <= m.x, way + ': a round R stands left of the menu button, on the glass'); if (r) { await pg.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await wait(900); const on = await E('[fallow.viz.rec >= 0, document.getElementById("trec").classList.contains("rec")]'); await pg.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await wait(900); const off = await E('[fallow.viz.rec >= 0, document.getElementById("trec").classList.contains("rec")]'); ok(on[0] && on[1] && !off[0] && !off[1], way + ': a tap on it records and it fills red; another stops'); } }
    // ---- the sampler
    await E('fallow.sampler.openBox()'); await wait(2400); await shot('box');
    { const c = await E(() => [...document.querySelectorAll('#boxcaps span')].filter(e => e.style.display !== 'none').map(e => { const r = e.getBoundingClientRect(); return [e.textContent, r.left, r.top, r.right, r.bottom]; }));
      const names = c.map(q => q[0]); ok(c.length >= 30 && ['START', 'PITCH', 'FILTER', 'TEMPO', 'FEEDBACK', 'PLAY', 'REC', 'CAPTURE'].every(n => names.includes(n)), way + ': the sampler has ' + String(c.length).padStart(2) + ' captions, its knobs and keys among them');
      ok(c.every(q => q[1] >= -2 && q[2] >= -2 && q[3] <= W + 2 && q[4] <= H + 2), way + ': every one of them is on the glass');
      const p = await E(() => { const it = fallow.sampler.BOXPANEL.items.find(i => i.type === 'knob' && i.k[0] === 'TEMPO'); return [it.x, it.y, 0.02]; }), [a, b] = await at('box', p), t0 = await E('fallow.sampler.BOX.bpm'), rd = await drag(a, b), t1 = await E('fallow.sampler.BOX.bpm');
      ok(t1 > t0 + 10, way + ': a finger dragged up TEMPO turns it: ' + String(t0).padStart(3) + ' to ' + String(t1).padStart(3)); ok(/^TEMPO +\d+ %$/.test(rd), way + ': while it turns its name and value stand on the glass: "' + rd + '"');
      const p2 = await E(() => { const it = fallow.sampler.BOXPANEL.items.find(i => i.type === 'btn' && i.b[0] === 'PLAY'); return [it.x, it.y, 0.02]; }), [c2] = await at('box', p2); await pg.touchscreen.tap(c2[0], c2[1]); await wait(300); ok(await E('fallow.sampler.BOX.play === true'), way + ': a tap on PLAY runs it'); await pg.touchscreen.tap(c2[0], c2[1]); await wait(200); }
    await E('fallow.sampler.closeBox()'); await wait(900); ok(await E(() => { const e = document.getElementById('boxcaps'); return !e || e.style.display === 'none'; }), way + ': its captions go when it is left');
    // ---- the receiver
    await E('fallow.radio.openRadio()'); await wait(2600); await shot('radio');
    { const n = await E('fallow.radio.RADIO.caps'); ok(n >= 8, way + ': the receiver has ' + String(n).padStart(2) + ' captions');
      const p = await E(() => { const v = fallow.radio.RADIOPANEL.set.kn.audio_gain.getWorldPosition(new fallow.THREE.Vector3()); return [v.x, v.y, v.z]; }), [a, b] = await at('radio', p), v0 = await E('fallow.radio.RADIO.vol'); await drag(a, [a[0] + (a[0] - b[0]), a[1] + (a[1] - b[1])]); const v1 = await E('fallow.radio.RADIO.vol'); await drag(a, b); const v2 = await E('fallow.radio.RADIO.vol');
      ok(v1 < v0 - 0.02 && v2 > v1 + 0.02, way + ': a finger turns VOLUME down and up: ' + v0.toFixed(2) + ', ' + v1.toFixed(2) + ', ' + v2.toFixed(2));
      const h0 = await E('fallow.radio.radioNow().hz'), bt = await pg.$('#tacts button:has-text("tune up")'); ok(!!bt, way + ': the receiver has its keys as buttons'); if (bt) { const r = await bt.boundingBox(); await pg.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await wait(200); ok(await E('fallow.radio.radioNow().hz') === h0 + 100, way + ': "tune up" goes 100 Hz up'); ok(inside([[r.x, r.y], [r.x + r.width, r.y + r.height]]), way + ': and is on the glass'); } }
    await E('fallow.radio.closeRadio()'); await wait(900);
    // ---- a tree
    await E('fallow.forest.openTree(fallow.forest.TREES[0])'); await wait(2600); await shot('tree');
    { const c = await E(() => [...document.querySelectorAll('#treecaps span')].filter(e => e.style.display !== 'none').map(e => { const r = e.getBoundingClientRect(); return [e.textContent, r.left, r.top, r.right, r.bottom]; })), T = await E(() => { const T = fallow.forest.TREES[0]; return [T.knobs.filter(K => K.px !== undefined).length, T.ins.length + T.outs.length]; });
      ok(c.length === T[0] + T[1] && T[0] > 0, way + ': the tree has a caption for each of its ' + T[0] + ' knobs and ' + T[1] + ' rings'); ok(c.every(q => q[1] >= -2 && q[2] >= -2 && q[3] <= W + 2 && q[4] <= H + 2), way + ': every one of them is on the glass');
      const p = await E(() => { const K = fallow.forest.TREES[0].knobs.find(K => K.px !== undefined && !K.voice); fallow.forest.setKnob(K, 0.4); return [K.px, K.py, -0.1]; }), [a, b] = await at('tree', p), rd = await drag(a, b), t1 = await E(() => fallow.forest.TREES[0].knobs.find(K => K.px !== undefined && !K.voice).t);
      ok(t1 > 0.55, way + ': a finger dragged up its first knob turns it: 0.40 to ' + t1.toFixed(2)); ok(/^[A-Z]+ +[\d.]+$/.test(rd.trim()), way + ': its name and value stand on the glass: "' + rd + '"');
      const c1 = await E(() => [...document.querySelectorAll('#treecaps span')].filter(e => e.style.display !== 'none')[0].textContent); ok(c[0][0] !== c1, way + ': and its caption follows: "' + c[0][0] + '" to "' + c1 + '"'); }
    await E('fallow.forest.closeTree()'); await wait(600);
    ok(s.errs.length === 0, way + ': no page errors' + (s.errs.length ? ': ' + s.errs.slice(0, 3).join(' | ') : ''));
  } finally { await s.close(); } }
console.log(fails.length ? fails.length + ' FAILED' : 'ALL PASSED'); process.exit(fails.length ? 1 : 0);
