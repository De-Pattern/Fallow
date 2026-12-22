// Two cats, unseen, somewhere behind the houses: one warns, the other answers higher, a spit, the first again lower, and something is knocked. Just under three seconds, once.
// Pure: a list of what to tell the second engine and when, [seconds from the start, 'on' | 'set' | 'off' | 'strike', what]. No imports; runs in node for the test.
// Each cat is one formant FM voice whose pitch is drawn as a line, wavering, with its mouth opening as it rises and its throat roughening at the top.
function catScore(x, y, z, rnd) { const r = rnd || Math.random, out = [], j = a => 1 + (r() - 0.5) * a;
  const body = (rasp, nasal) => ({ algo: 2, ratio1: 3, ratio2: 5, ratio3: 7, ratio4: 11, level1: 127, level2: 74 + rasp, level3: 50, level4: 30, feedbk: 14 + rasp, wave1: 2, form: nasal ? 8 : 2, morph: 30, air: 18, body: 100, atk: 24, dec: 110, sus: 127, rel: 40, cut: 104, res: 14 });
  // a line: points [t, hz, loudness, mouth 0..127, throat 0..60]; between points the engine glides; a waver is added every 35 ms
  const line = (id, px, pz, rasp, nasal, pts) => { const pos = [px, y, pz], at = t => { let k = 0; while (k < pts.length - 2 && pts[k + 1][0] <= t) k++; const a = pts[k], b = pts[k + 1], u = Math.min(1, Math.max(0, (t - a[0]) / Math.max(1e-6, b[0] - a[0]))); return a.map((v, i) => v + (b[i] - v) * u); };
    const t0 = pts[0][0], t1 = pts[pts.length - 1][0], first = at(t0); out.push([t0, 'on', { kind: 'fm', id, hz: first[1], vel: 0.8, pos, rf: 16, pw: 1.2, g: first[2], p: body(rasp, nasal) }]);
    for (let t = t0 + 0.035; t < t1; t += 0.035) { const q = at(t), wob = 1 + 0.022 * Math.sin(t * 41 + rasp) + (r() - 0.5) * 0.03; out.push([t, 'set', { id, hz: q[1] * wob, g: q[2] * j(0.2), p: { morph: Math.round(q[3]), feedbk: Math.round(14 + rasp + q[4]), air: Math.round(18 + q[4] * 0.8) } }]); } out.push([t1, 'off', { id }]); };
  const a = 340 * j(0.12), b = 560 * j(0.14);
  line('catA', x, z, 6, 1, [[0, a, 0.03, 20, 0], [0.22, a * 1.25, 0.13, 50, 4], [0.62, a * 2.05, 0.2, 100, 22], [0.9, a * 1.9, 0.19, 110, 34], [1.12, a * 1.2, 0.07, 40, 6], [1.2, a * 1.05, 0.0, 30, 0]]);
  line('catB', x + 0.9, z + 0.5, 16, 0, [[0.58, b, 0.05, 50, 6], [0.72, b * 1.65, 0.22, 118, 40], [0.98, b * 1.95, 0.24, 127, 56], [1.2, b * 1.4, 0.12, 80, 30], [1.34, b * 1.1, 0.0, 50, 6]]);
  // the spit: breath through the mouth with almost no note under it, twice
  for (const [t, d] of [[1.3, 0.09], [1.47, 0.07]]) { const id = 'catS' + Math.round(t * 100); out.push([t, 'on', { kind: 'fm', id, hz: 1500 * j(0.2), vel: 0.7, pos: [x + 0.9, y, z + 0.5], rf: 16, pw: 1.2, g: 0.3, p: Object.assign(body(0, 0), { level1: 40, level2: 0, level3: 0, level4: 0, air: 127, form: 3, morph: 90, atk: 0, rel: 18, cut: 120 }) }]); out.push([t + d, 'off', { id }]); }
  line('catA2', x, z, 10, 1, [[1.52, a * 0.92, 0.05, 30, 4], [1.8, a * 1.45, 0.15, 84, 20], [2.15, a * 1.3, 0.11, 70, 14], [2.42, a * 0.85, 0.03, 30, 2], [2.5, a * 0.8, 0.0, 20, 0]]);
  // they go: a bin is knocked and rocks once
  out.push([2.2, 'strike', { key: 'catbin', d: { mat: 'metal', size: 0.8, sid: 7919, p: [x + 0.4, y - 0.3, z - 0.6], rf: 10 }, vel: 0.3, hard: 0.5 }]); out.push([2.46, 'strike', { key: 'catbin', d: { mat: 'metal', size: 0.8, sid: 7919, p: [x + 0.4, y - 0.3, z - 0.6], rf: 10 }, vel: 0.12, hard: 0.4 }]);
  return out.sort((p, q) => p[0] - q[0]); }
export { catScore };
