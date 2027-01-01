// Every held exciter (sus kinds 1 to 20) on a few materials: level while held, the step at the start and at letting go (a click shows as a step far above the sound's own),
// what is left 6 s after letting go, and whether its voice has been given back.
//   node tools/fresh/snd-sus.mjs [sr]
import { mk, run, meas, kink, f1, pad, P0 } from './snd-lib.mjs';
const sr = +process.argv[2] || 48000, NAMES = { 1: 'scrape', 2: 'bow(old)', 3: 'breath(old)', 4: 'rain', 5: 'wind', 6: 'roll', 7: 'rattle', 8: 'squeal', 9: 'whistle', 10: 'hiss', 11: 'hum', 12: 'motor', 13: 'scratch', 14: 'rub', 15: 'crackle', 16: 'rim', 17: 'bow', 18: 'reed', 19: 'lips', 20: 'breath' };
console.log(pad('kind', 15) + pad('mat', 9) + '   held   peak  lim  kinkOn kinkOff  ratio  after6s  voices  dc');
for (let kind = 1; kind <= 20; kind++) for (const mat of ['metal', 'plank', 'glass', 'pipe', 'wire', 'skin']) {
  const e = mk({ sr, env: kind === 4 ? { rain: 0.6 } : kind === 5 || kind === 9 ? { wind: 0.6 } : {} }), d = { mat, size: 1, p: P0, sid: 31, sp: 0.5, bs: 0.6, bk: 0 };
  const o = run(e, 11, (t, e, b) => { if (t >= 0.1 && t < 4 && b % 8 === 0) e.msg({ type: 'sus', key: 'a', d: Object.assign({}, d, { sp: 0.3 + 0.3 * Math.sin(t * 3) }), kind, amt: 0.6 }); if (t >= 4 && t < 4 + 128 / sr) e.msg({ type: 'sus', key: 'a', d, kind, amt: 0 }); });
  let nv = 0; for (const v of e.v) nv += v.on; const h = meas(o, 1, 4), k0 = kink(o, 0.09, 0.2), km = kink(o, 1, 3.9), k1 = kink(o, 3.99, 4.3), tail = meas(o, 10, 11);
  console.log(pad(kind + ' ' + (NAMES[kind] || ''), 15) + pad(mat, 9) + f1(h.rms, 7) + f1(h.pkDb, 7) + f1(o.lim, 5) + f1(20 * Math.log10(k0.k + 1e-12), 8) + f1(20 * Math.log10(k1.k + 1e-12), 8) + f1(k1.k / (km.k + 1e-12), 7) + f1(tail.rms, 9) + pad('   ' + nv, 8) + h.dc.toExponential(0) + (h.bad + tail.bad + o.ill ? '  BAD ' + o.illLast : '')); }
