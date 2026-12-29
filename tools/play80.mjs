// The water drummers in the running game: every blow that is sounded has its palm on the water and its splash at the same moment and at the same strength,
// and what they play is still their four parts, twelve against eight. `node tools/play80.mjs [path for pictures]`
import { open, enter } from './lib.mjs';
let bad = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) bad++; };
const g = await open({ width: 960, height: 540 }), page = g.page, errors = g.errs, E = (f, a) => page.evaluate(f, a);
try {
  await enter(page);
  await E(() => { const M = fallow.mere.DRUM, x = M.reduce((a, d) => a + d.x, 0) / 4, z = M.reduce((a, d) => a + d.z, 0) / 4, W = fallow.MERE, l = Math.hypot(W.x - x, W.z - z) || 1; fallow.P.x = x + (W.x - x) / l * 7; fallow.P.z = z + (W.z - z) / l * 7; fallow.P.speed = 0; });
  await page.waitForFunction(() => fallow.mere.DRUM.every(d => d.fig.ok), null, { timeout: 120000 });
  await E(() => { const R = window.REC = { blows: [], lands: [], due: [] }, m = fallow.mere; R.frames = []; m.DRUM[0].fig.frame = (f0 => function (dt, tn, ...a) { R.frames.push(tn); return f0.call(this, dt, tn, ...a); })(m.DRUM[0].fig.frame); m.DRUM.forEach((d, i) => {
    const h0 = d.fig.hit; d.fig.hit = function (t, v, st) { R.blows.push([i, t, v, st.both ? 1 : 0, m.DRUMS.n, m.DRUMS.form, m.DRUMS.pulse, m.DRUMS.vary[i]]); return h0.call(this, t, v, st); };
    const w0 = d.fig.where; d.fig.where = function (o, h) { const r = w0.call(this, o, h); R.lands.push([i, h ? h.past.t : 0, m.clock(), h ? h.past.v : 0, h ? h.h : 9, performance.now(), h ? h.sd : 0]); return r; }; }); });
  await E(() => { const M = fallow.mere.DRUM, P = fallow.P, x = M.reduce((a, d) => a + d.x, 0) / 4, z = M.reduce((a, d) => a + d.z, 0) / 4; P.yaw = Math.atan2(P.x - x, P.z - z); P.pitch = -0.12; });
  await page.waitForTimeout(30000); for (let i = 0; i < 6 && process.argv[2]; i++) { await page.screenshot({ path: `${process.argv[2]}-${i}.jpg`, type: 'jpeg' }); await page.waitForTimeout(240); } await page.waitForTimeout(30000);
  const r = await E(() => ({ ...REC, now: fallow.mere.clock(), parts: fallow.mere.PARTS.map(p => ({ pat: p.pat, alt: p.alt })), fps: 0 }));
  const done = r.blows.filter(b => b[1] < r.now - 0.4), lat = [], str = []; let miss = 0, hands = 0;
  for (const b of done) { const L = r.lands.filter(l => l[0] === b[0] && Math.abs(l[1] - b[1]) < 1e-6); hands += 1 + b[3]; if (L.length < 1 + b[3]) miss++; for (const l of L) { lat.push((l[2] - b[1]) * 1000); str.push(Math.abs(l[3] - b[2])); } }
  lat.sort((a, b) => a - b); const q = p => lat[Math.floor((lat.length - 1) * p)] || 0;
  ok(done.length > 200, `${done.length} blows sounded in a minute, ${hands} palms, ${lat.length} splashes`);
  // (two blows of one hand inside one long picture are read here as one; the splashes themselves are counted above)
  ok(miss <= done.length * 0.02 && lat.length >= hands - 2, `blows with no splash, or one hand's missing: ${miss}`);
  { const n = r.lands.filter(l => l[1] >= done[0][1] - 1e-6 && l[1] < r.now - 0.4).length; ok(n <= hands, `no splash without a blow (${n} for ${hands})`); }
// a splash can only be drawn with a picture: it must be in the first picture after its sound began
  const F = r.frames, first = t => { let lo = 0, hi = F.length; while (lo < hi) { const m = (lo + hi) >> 1; if (F[m] < t) lo = m + 1; else hi = m; } return F[lo]; }; let late = 0, worst = 0; for (const l of r.lands) if (l[1] > F[0]) { const e = (l[2] - first(l[1])) * 1000; if (e > 25) late++; worst = Math.max(worst, e); }
  const gaps = F.slice(1).map((t, i) => (t - F[i]) * 1000).sort((a, b) => a - b); ok(late <= r.lands.length * 0.01, `a splash is in the first picture after its sound begins (${late} of ${r.lands.length} were not, the worst ${worst.toFixed(0)} ms)`);
  console.log(`     pictures ${gaps[gaps.length >> 1].toFixed(0)} ms apart here (95th ${gaps[Math.floor(gaps.length * 0.95)].toFixed(0)}); splashes ${q(0.5).toFixed(0)} ms behind their sound (95th ${q(0.95).toFixed(0)})`);
  ok(Math.max(...str) < 1e-6, 'and as hard as the blow is heard');
  // the music: which step each blow fell on, against the parts as they are written
  let off = 0, rounds = 0; for (const b of done) if (b[5] === 'round') { rounds++; const p = r.parts[b[0]], pat = b[7] ? p.alt[b[7] - 1] : p.pat; if (!pat[b[4] % pat.length]) off++; }
  ok(rounds > 100 && off === 0, `${rounds} blows of the rounds, ${off} off their written step`);
  const len = [0, 1, 2, 3].map(i => r.parts[i].pat.length); ok(len.join() === '12,12,12,8', `parts of ${len.join(', ')} steps: eight against twelve`);
  const err = done.map(b => b).reduce((a, b, k, A) => { const s = A.find(c => c[4] === b[4] && c !== b); if (s) a.push(Math.abs(s[1] - b[1]) * 1000); return a; }, []); ok(Math.max(...err) < 9, `blows meant to fall together are ${Math.max(...err).toFixed(1)} ms apart at most`);
  // the hands: right, left, right, left, whoever plays; never both at once unless a stroke of two hands was taught
  for (const i of [0, 1, 2, 3]) { const L = r.lands.filter(l => l[0] === i && l[1] > 0).sort((a, b) => a[1] - b[1]); let same = 0, pair = 0, n = 0; for (let k = 1; k < L.length; k++) { n++; if (Math.abs(L[k][1] - L[k - 1][1]) < 1e-6) pair++; else if (L[k][6] === L[k - 1][6]) same++; } ok(n > 20 && pair + same <= n * 0.03, `drummer ${i}: ${n + 1} blows, hand after hand (${same} twice with one hand, ${pair} with both at once)`); }
  ok(new Set(done.map(b => b[5])).size === 3, 'rounds, the call and the answer are all heard'); ok(done.some(b => b[0] === 3), 'all four play');
  ok(!errors.length, 'no page errors ' + errors.slice(0, 2).join(' | '));
} catch (e) { ok(false, 'stopped: ' + e.message.slice(0, 300)); }
console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); await g.close(); process.exit(bad ? 1 : 0);
