// Every material struck soft, medium and hard, 1.2 m in front of the ears, size 1: level, peak, how long it rings, what is left after 20 s.
//   node tools/fresh/snd-mats.mjs [sr]
import { mk, run, meas, MATS, f1, pad, P0 } from './snd-lib.mjs';
const sr = +process.argv[2] || 48000, V = [[0.35, 0.42, 'soft'], [0.7, 0.42, 'med'], [1, 0.88, 'hard']], rows = [];
console.log(pad('material', 11) + V.map(v => pad(' ' + v[2] + ': loud   peak  lim', 24)).join('') + '  t-40dB  at20s   dc      bad');
for (const mat of Object.keys(MATS)) { let line = pad(mat, 11), med = 0, t40 = 0, tail = 0, dc = 0, bad = 0;
  for (const [vel, hard, nm] of V) { const e = mk({ sr }), o = run(e, nm === 'med' ? 21 : 3, (t, e, b) => { if (b === 8) e.msg({ type: 'strike', key: 'a', d: { mat, size: 1, p: P0, at: 0.4, sid: 4711 }, vel, hard }); }), m = meas(o); line += pad(' ' + f1(m.loud, 12) + f1(m.pkDb, 7) + f1(o.lim, 5), 24); bad += m.bad + o.ill;
    if (nm === 'med') { med = m.loud; tail = meas(o, 20, 21).rms; dc = m.dc; const W = Math.floor(sr * 0.02); let pkE = 0, ip = 0; const E = []; for (let i = 0; i + W <= o.L.length; i += W) { let s = 0; for (let j = 0; j < W; j++) s += o.L[i + j] * o.L[i + j] + o.R[i + j] * o.R[i + j]; E.push(s); if (s > pkE) { pkE = s; ip = E.length - 1; } } let k = ip; while (k < E.length && E[k] > pkE * 1e-4) k++; t40 = (k - ip) * 0.02; } }
  rows.push([mat, med]); console.log(line + f1(t40, 8) + f1(tail, 8) + ' ' + dc.toExponential(1) + pad(' ' + bad, 5)); }
rows.sort((a, b) => b[1] - a[1]); const mid = rows[rows.length >> 1][1]; console.log('\nmedium strike, loudest 50 ms: median ' + f1(mid) + ' dB; loudest ' + rows.slice(0, 6).map(r => r[0] + ' ' + f1(r[1], 0)).join(', ') + '; quietest ' + rows.slice(-6).map(r => r[0] + ' ' + f1(r[1], 0)).join(', '));
console.log('more than 12 dB from the median: ' + (rows.filter(r => Math.abs(r[1] - mid) > 12).map(r => r[0] + ' ' + f1(r[1] - mid, 0)).join(', ') || 'none'));
