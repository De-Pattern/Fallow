// The finch's song as a list of notes; how each note sounds is in engine.js (FINCH). No imports; runs in node. r: dice with next(), 0 to 1.
// which note follows which, and how long after (seconds from the front of one to the front of the next). The song: a few soft calls, the opening, the phrase three to six times over, the close
const finchSong = r => { const q = [], S = 1 + (r.next() - 0.5) * 0.05; let t = 0; const put = (n, dt, g) => { q.push({ n, t, g: (g || 1) * (0.88 + 0.24 * r.next()), f: 1 + (r.next() - 0.5) * 0.008 }); t += dt * S * (0.985 + 0.03 * r.next()); };
  for (let i = r.next() * 3 | 0; i > 0; i--) put('i', 0.13 + r.next() * 0.09, 0.8); put('i', 0.116); put('k', 0.067); put('a', 0.157); put('b', 0.128);
  const N = 2 + (r.next() * 3 | 0); for (let i = 0; i < N; i++) { put('c', 0.124); put('d', 0.1); const last = i === N - 1; if (last && r.next() < 0.5) { put('e', 0.118); put('h', 0.12); put('j', 0.178); }
    else put('e', r.next() < 0.4 ? 0.08 : 0.125 + r.next() * 0.03); put('f', 0.05); if (r.next() < 0.18) { put('l', 0.6); put('f', 0.05); put('g', 0.244); } else { put('g', 0.244); if (r.next() < 0.22) { t += 0.08; put('f', 0.05); put('g', 0.244); } } }
  put('c', 0.124); put('d', 0.1); put('e', 0.118); put('h', 0.12); put('j', 0.185); put('k', 0.12, 0.8); if (r.next() < 0.4) put('k', 0.1, 0.6); return q; };
// calls between songs: one or two of the soft notes, or the close on its own
const finchCall = r => { const u = r.next(), q = []; if (u < 0.6) { let t = 0; for (let i = 1 + (r.next() * 3 | 0); i > 0; i--) { q.push({ n: 'i', t, g: 0.7 + 0.5 * r.next(), f: 0.99 + 0.02 * r.next() }); t += 0.16 + 0.5 * r.next(); } } else if (u < 0.85) q.push({ n: 'j', t: 0, g: 0.6, f: 1 }, { n: 'k', t: 0.18, g: 0.6, f: 1 }); else q.push({ n: 'h', t: 0, g: 0.6, f: 1 }, { n: 'j', t: 0.12, g: 0.7, f: 1 }); return q; };
// how long a song lasts, and how wide his bill is open at a moment of it: a click each note, wider for the high whistle
const LONG = { i: 0.05, k: 0.055, a: 0.14, b: 0.11, c: 0.115, d: 0.105, e: 0.025, f: 0.04, g: 0.215, l: 0.52, h: 0.115, j: 0.15 }, WIDE = { i: 0.35, k: 0.4, a: 0.75, b: 0.8, c: 0.6, d: 0.85, e: 1, f: 0.6, g: 1, l: 1, h: 0.7, j: 0.8 };
const gape = (q, t) => { let m = 0; for (const e of q) { const u = (t - e.t) / LONG[e.n]; if (u > 0 && u < 1) m = Math.max(m, WIDE[e.n] * Math.min(1, u * 9, (1 - u) * 5)); } return m; };
const lasts = q => q.length ? q[q.length - 1].t + LONG[q[q.length - 1].n] : 0;
export { finchSong, finchCall, gape, lasts };
