// The Quiet's autumn as numbers and nothing else: how far into it the place is, the gusts that go with it, and what the weather is told when a spell of it is chosen. No imports, so the
// weather can ask without waiting for the island, and a test can run it in node. What is seen and heard of it is in autumn.js.
//   want   what the weather has chosen, 0..1 (wt.autumn)     k   how far it has come, slowly; 0 away from the island, whatever was chosen
//   turn   how far the leaves have turned: slower still      gust   0..1, the wind coming down the street in lumps
const AUTUMN = { want: 0, k: 0, turn: 0, gust: 0, force: null, here: 0, t: 0, n: 0, set(v) { this.force = v === null || v === undefined ? null : Math.max(0, Math.min(1, +v)); if (this.force !== null) { this.turn = this.force; this.snap = 1; } return this.force; } };
const cl = x => Math.max(0, Math.min(1, x)), hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }, sm = x => x * x * (3 - 2 * x);
// a gust: most of the time next to nothing, every quarter of a minute or so a push that comes up in two seconds and dies in five
const gustAt = t => { let g = 0; for (const [T, o] of [[13.7, 0], [22.3, 5.1]]) { const i = Math.floor(t / T + o), u = (t / T + o - i) * T, at = hash(i * 1.7 + o) * (T - 7), a = 0.35 + 0.65 * hash(i * 3.1 + o), q = u - at; if (q > 0 && q < 8) g = Math.max(g, a * (q < 2 ? sm(q / 2) : Math.exp(-(q - 2) * 0.55))); } return cl(g + 0.07 + 0.05 * Math.sin(t * 0.9) + 0.04 * Math.sin(t * 2.3)); };
// when the weather turns: is the next one an autumn one? about two spells in five. The other numbers are only touched for somebody who is there to stand in it
function spell(wt, here, r = Math.random) { const a = r() < 0.4 ? 0.75 + 0.25 * r() : 0; wt.autumn = a; if (!a || !here) return a; const q = r(); wt.cold = 0; wt.rain = q < 0.45 ? 0 : 0.18 + 0.3 * r(); wt.cloud = wt.rain ? 0.76 + 0.14 * r() : 0.52 + 0.22 * r(); wt.fog = 0.3 + 0.28 * r(); wt.wind = 0.3 + 0.25 * r(); return a; }
// each frame. here: on the island and out of the Pale. Gives how much of the autumn there is
function season(dt, wx, wt, here) { const A = AUTUMN; A.t += dt; A.here += ((here ? 1 : 0) - A.here) * Math.min(1, dt * 0.6); A.want = A.force !== null ? A.force : wx.autumn || 0; const to = here ? A.want * (1 - 0.85 * cl(wx.cold * wx.rain * 2)) : 0;
  A.k += (to - A.k) * Math.min(1, dt * (here ? 0.05 : 0.5)); if (A.force !== null && here) A.k = A.force; if (A.k < 0.0015 && !to) A.k = 0; A.turn += (A.want * (here ? 1 : 0.999) - A.turn) * Math.min(1, dt * 0.035); if (A.force !== null) A.turn = A.force;
  A.gust = A.k > 0 ? gustAt(A.t) * A.k : 0; if (A.k > 0.01) wx.wind += (cl(wt.wind * 0.55 + A.gust * 0.7) - wx.wind) * Math.min(1, dt * 0.9) * A.k; return A.k; }
export { AUTUMN, season, spell, gustAt };
