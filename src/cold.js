// The third engine, beside the first and heard through it like the second (src/deep.js): the sounds of the world under the north water and of things that hiss and hum.
// No imports; runs in the worklet, on the page, or in node. Nothing is sampled. Every voice here has a place in the world: the first engine's `hear` and `emit` put it
// in the ears and in the recorder's capsules like anything else, so all of it can be recorded.
//
// A message is { type: 'cold', op, id, kind, pos, rf, pw, g, p, bus }:
//   on    start the voice `id` of a `kind` (or change it if it is there), at `pos`, heard to `rf` metres, at level `g`, with what it is in `p`
//   set   change any of those while it sounds          hit   one event inside a voice (a blow, a flick, a bubble), with `p`
//   off   let it go, over `t` seconds                  kill  stop it at once
//   bus   a tape: voices given `bus: id` (and blows of the first engine given d.bus) are not heard where they are but through it, worn, from where it stands
//   ask   what is sounding, for tests
// The kinds: static (hiss, crackle, mains, a motor's shudder), crust (snow and frost under a blow or a foot), arc (an electrical fault, by itself for a moment), chirp (what a struck sheet of ice sends along itself),
// hole (a breathing hole blown: big, the bag with water in it, small), rods (rods over water: bowed, flicked, swung), spine (one long spine slid along),
// echo (what was just heard, come back changed), vox (a voice made here given the shape of another sound, or of a mouth), geiger (ticks by chance), clatter (a bill), hum (a chord with the mouth shut), groan (something very large), chitter (a wet throat clapping as it breathes)
(function (root) {
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  class Dice { constructor(s) { this.s = s | 0 || 1; } bi() { let x = this.s; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.s = x; return x / 2147483648; } uni() { this.bi(); return (this.s >>> 8) / 16777216; } }
  // a state-variable filter that stays put whatever it is asked: lp, bp and hp at once
  class Svf { constructor() { this.a = this.b = 0; this.g = 0.1; this.k = 1; this.d = 0.5; this.lp = this.bp = this.hp = 0; } set(f, q, sr) { this.g = Math.tan(Math.PI * clamp(f, 8, sr * 0.45) / sr); this.k = 1 / Math.max(0.3, q); this.d = 1 / (1 + this.g * (this.g + this.k)); return this; }
    run(x) { const g = this.g, hp = (x - (g + this.k) * this.a - this.b) * this.d, bp = g * hp + this.a, lp = g * bp + this.b; this.a = g * hp + bp; this.b = g * bp + lp; this.hp = hp; this.bp = bp; this.lp = lp; return lp; } zero() { this.a = this.b = 0; } }
  const KINDS = {}, REED3 = [1, 1.027, 1.493], REEDG = [1, 0.8, 0.5];
  // a bubble in water: a short note that rises as it goes (the smaller the higher and shorter). Up to n at once
  class Bubbles { constructor(n, sr) { this.n = n; this.sr = sr; this.ph = new Float64Array(n); this.f = new Float64Array(n); this.a = new Float64Array(n); this.k = new Float64Array(n); this.up = new Float64Array(n); this.g = new Float64Array(n).fill(1); this.gs = new Float64Array(n); this.i = 0; }
    // round: the bubble swells into being over a few milliseconds instead of beginning at once, and rises further as it goes: a wet, separate drop of a sound
    add(f, a, dur, round) { const i = this.i = (this.i + 1) % this.n; this.ph[i] = 0; this.f[i] = f / this.sr; this.a[i] = a; this.k[i] = Math.exp(-1 / (dur * 0.4 * this.sr)); this.up[i] = Math.pow(round ? 1.9 : 1.5, 1 / (dur * this.sr)); if (round) { this.g[i] = 0; this.gs[i] = 1 / (0.004 * this.sr); } else { this.g[i] = 1; this.gs[i] = 0; } }
    run() { let y = 0; for (let i = 0; i < this.n; i++) { const a = this.a[i]; if (a < 1e-5) continue; this.ph[i] += this.f[i]; this.f[i] *= this.up[i]; if (this.g[i] < 1) { this.g[i] = Math.min(1, this.g[i] + this.gs[i]); y += a * this.g[i] * Math.sin(TAU * this.ph[i]); } else y += a * Math.sin(TAU * this.ph[i]); this.a[i] = a * this.k[i]; } return y; } }

  // ---------- static: the hiss of a set with nothing on it, its crackle, the buzz of the mains through it; and, with other numbers, the hum and shudder of a fridge
  // p: hiss 0..1, tone (Hz, where the hiss sits), crackle (a second), buzz 0..1, hz (the mains), rumble 0..1 (a motor's shudder), swell 0..1
  class Static { constructor(C) { this.C = C; this.r = new Dice(C.r.bi() * 2e9); this.p = { hiss: 0.6, tone: 2400, crackle: 6, buzz: 0.1, hz: 60, rumble: 0, swell: 0.3 }; this.f = new Svf(); this.c = new Svf(); this.m = new Svf(); this.ph = this.ck = this.w = this.w2 = this.mp = 0; this.fresh(); }
    fresh() { const sr = this.C.sr, p = this.p; this.f.set(p.tone, 0.6, sr); this.c.set(2100, 2.5, sr); this.m.set(135, 3, sr); }
    set(p) { Object.assign(this.p, p); this.fresh(); }
    hit(p) { this.ck = Math.max(this.ck, (p && p.a) || 1); }
    tick(x, n) { const p = this.p, r = this.r, sr = this.C.sr, dph = p.hz / sr, pc = p.crackle / sr, kd = Math.exp(-1 / (0.004 * sr)), f = this.f, c = this.c, m = this.m; let ph = this.ph, ck = this.ck, w = this.w, w2 = this.w2, mp = this.mp;
      for (let i = 0; i < n; i++) { const wn = r.bi(); w2 += (r.bi() - w2) * 0.00002 * 44100 / sr * 6; w += (w2 * 6 - w) * 0.0004; const sw = 1 + p.swell * clamp(w * 4, -0.8, 1.6);
        f.run(wn); let y = (f.bp * 0.9 + f.hp * 0.12) * p.hiss * 0.5 * sw;
        if (r.uni() < pc) ck = 0.3 + 0.7 * r.uni(); if (ck > 1e-4) { c.run(wn * ck); y += c.bp * 0.9; ck *= kd; }
        ph += dph; if (ph >= 1) ph -= 1; if (p.buzz > 0) { const a = TAU * ph; y += p.buzz * 0.5 * (Math.sin(a) * 0.5 + Math.sin(2 * a) + 0.42 * Math.sin(3 * a + 0.6) + 0.3 * Math.sin(4 * a) + 0.12 * Math.sin(6 * a + 1.1)); }
        if (p.rumble > 0) { mp += 28.6 / sr; if (mp >= 1) mp -= 1; m.run(wn); y += p.rumble * (m.bp * 1.6 * (0.55 + 0.45 * Math.sin(TAU * mp)) + 0.35 * Math.sin(TAU * ph) * (0.7 + 0.3 * Math.sin(TAU * mp))); }
        x[i] = y; }
      this.ph = ph; this.ck = ck; this.w = w; this.w2 = w2; this.mp = mp; } }
  KINDS.static = Static;

  // ---------- crust: the skin on a cold thing, or the snow under a foot. A crowd of grains that thins out, each a speck of noise at its own pitch; with it, by kind,
  // 1 the squeak of packed snow (stick and slip), 2 a soft thud, 3 grit, 4 the whump of a crust dropping all round. p: amt 0..1 how much skin, vel, kind, size
  class Crust { constructor(C) { this.C = C; this.r = new Dice(C.r.bi() * 2e9); this.L = [new Svf(), new Svf(), new Svf()]; this.g = []; this.lp = new Svf(); this.t = 0; this.done = 0; this.p = { amt: 0.6, vel: 0.7, kind: 0, size: 1 }; }
    set(p) { Object.assign(this.p, p); const r = this.r, q = this.p, sr = this.C.sr, wh = q.kind === 4, n = wh ? 30 : Math.round(3 + q.amt * 17 * (0.7 + 0.6 * r.uni())), dur = wh ? 1.3 : (0.022 + 0.075 * q.amt) * (0.8 + 0.4 * r.uni()) * (q.kind === 3 ? 1.6 : 1); this.g.length = 0; this.t = 0; this.done = 0;
      for (let i = 0; i < n; i++) { const u = r.uni(), t0 = wh ? 0.12 + 1.15 * u : dur * u * u; this.g.push({ t0: t0 * sr, f: (q.kind === 3 ? 2600 : q.kind === 2 ? 700 : 1500) * Math.pow(2, (r.uni() - 0.5) * 2.4) / Math.sqrt(q.size), a: (0.35 + 0.65 * r.uni()) * (wh ? 0.3 : q.kind === 2 ? 0.3 : 1 - 0.6 * u), k: Math.exp(-1 / ((0.0015 + 0.007 * r.uni() * (q.kind === 2 ? 2 : 1)) * sr)), e: 0, on: 0, ln: i % 3 }); }
      this.g.sort((a, b) => a.t0 - b.t0); this.gi = 0; this.sq = q.kind === 1 ? 1 : 0; this.sqf = 620 + 500 * r.uni(); this.sqd = (0.05 + 0.06 * r.uni()) * sr; this.th = q.kind === 2 || wh ? 1 : 0; this.thf = wh ? 46 : 78 / Math.sqrt(q.size); this.thd = (wh ? 0.75 : 0.07) * sr; this.ph = this.ph2 = 0; this.end = (wh ? 2.4 : dur + 0.12 + (q.kind === 2 ? 0.2 : 0)) * sr; this.lp.set(wh ? 190 : 300, 0.7, sr); }
    tick(x, n) { const q = this.p, r = this.r, sr = this.C.sr, G = this.g, L = this.L, amp = q.vel * (0.25 + 0.75 * q.amt); for (let i = 0; i < n; i++) { const t = this.t++; while (this.gi < G.length && G[this.gi].t0 <= t) { const g = G[this.gi++]; g.on = 1; g.e = g.a; L[g.ln].set(g.f, 2.2, sr); }
        const wn = r.bi(); let e0 = 0, e1 = 0, e2 = 0; for (let k = Math.max(0, this.gi - 6); k < this.gi; k++) { const g = G[k]; if (g.e < 1e-4) continue; if (g.ln === 0) e0 += g.e; else if (g.ln === 1) e1 += g.e; else e2 += g.e; g.e *= g.k; }
        L[0].run(wn * e0); L[1].run(wn * e1); L[2].run(wn * e2); let y = (L[0].bp + L[1].bp + L[2].bp) * 1.5 * amp;
        if (this.sq && t < this.sqd) { const u = t / this.sqd, f = this.sqf * (1 + 0.9 * u * u); this.ph += f / sr; y += Math.sin(TAU * this.ph) * (0.5 + 0.5 * Math.sin(TAU * this.ph * 0.117)) * Math.sin(Math.PI * u) * 0.16 * q.vel * q.amt; }
        if (this.th && t < this.thd * 3) { const u = t / this.thd, f = this.thf * (1 - 0.38 * clamp(u, 0, 1)); this.ph2 += f / sr; this.lp.run(wn); y += (Math.sin(TAU * this.ph2) * 0.8 + this.lp.lp * 1.4) * Math.exp(-u * 2.2) * clamp(t / (0.004 * sr), 0, 1) * (q.kind === 4 ? 0.9 : 0.95) * q.vel; }
        x[i] = y; } if (this.t > this.end) this.done = 1; } }
  KINDS.crust = Crust;

  // ---------- glace: something grown of ice, as thin as glass, going all at once. A split runs through it (a crack with a little body under it), the pieces snap in a rush that thins
  // out, and what is thrown comes down in splinters that ring, each once or twice more as it bounces, higher and shorter the smaller it is. Ends by itself. p: vel, size (1 = a clump at the knee), amt 0..1 how much of it is left to break
  class Glace { constructor(C) { this.C = C; this.r = new Dice(C.r.bi() * 2e9); this.p = { vel: 0.7, size: 1, amt: 1 }; const N = this.N = 40; this.c = new Float64Array(N); this.y1 = new Float64Array(N); this.y2 = new Float64Array(N); this.rr = new Float64Array(N); this.lv = new Float64Array(N); this.j = 0; this.S = [new Svf(), new Svf(), new Svf()]; this.se = [0, 0, 0]; this.sk = [0, 0, 0]; this.H = new Svf(); this.E = []; this.i = this.t = this.done = 0; this.end = 1; }
    ring(f, a, d) { const sr = this.C.sr; if (f > sr * 0.42) return; const j = this.j = (this.j + 1) % this.N, w = TAU * f / sr, r = Math.exp(-6.9 / (d * sr)); this.c[j] = 2 * r * Math.cos(w); this.rr[j] = r * r; this.y1[j] = 0; this.y2[j] = -a * Math.sin(w) / r; this.lv[j] = Math.ceil(d * 1.3 * sr); }
    set(p) { Object.assign(this.p, p); const r = this.r, q = this.p, sr = this.C.sr, E = this.E, z = Math.sqrt(q.size), m = 0.3 + 0.7 * q.amt; E.length = 0; this.i = this.t = this.done = 0; const tilt = Math.pow(2, r.bi() * 0.3);
      const cr = 1 + (r.uni() < 0.55 ? 1 : 0) + (r.uni() < 0.25 ? 1 : 0); for (let k = 0; k < cr; k++) E.push([(k ? 0.05 + 0.16 * r.uni() : 0) * sr, 0, k ? 0.6 : 1]);
      const ns = Math.round((16 + 26 * q.vel) * m); for (let k = 0; k < ns; k++) { const u = r.uni(); E.push([(0.004 + 0.5 * u * u * u) * sr, 1, (0.25 + 0.75 * r.uni()) * (1 - 0.6 * u)]); }
      const nr = Math.round((20 + 24 * q.vel) * m); let last = 0.5; for (let k = 0; k < nr; k++) { const u = r.uni(), f = 2500 * tilt / z * Math.pow(2, 2.1 * Math.pow(r.uni(), 0.8)), d = (0.05 + 0.26 * r.uni() * r.uni()) * Math.sqrt(4200 / f) * 1.3; let t = 0.012 + 0.95 * u * u, a = (0.3 + 0.7 * r.uni()) * (1 - 0.55 * u), gap = 0.05 + 0.09 * r.uni(); const b = r.uni() < 0.45 ? 1 + (r.uni() * 3 | 0) : 0; for (let h = 0; h <= b; h++) { E.push([t * sr, 2, a, f * (1 + 0.004 * r.bi()), d]); if (t > last) last = t; t += gap; gap *= 0.66; a *= 0.5; } }
      E.sort((a, b) => a[0] - b[0]); this.end = (last + 0.7) * sr; this.H.set(420, 0.7, sr); }
    tick(x, n) { const E = this.E, r = this.r, sr = this.C.sr, q = this.p, z = Math.sqrt(q.size), S = this.S, se = this.se, sk = this.sk, N = this.N, amp = 0.35 + 0.65 * q.vel;
      for (let i = 0; i < n; i++) { while (this.i < E.length && E[this.i][0] <= this.t) { const e = E[this.i++]; if (e[1] === 0) { S[0].set(2600 / z * (0.8 + 0.5 * r.uni()), 0.8, sr); se[0] = 2.4 * e[2]; sk[0] = Math.exp(-1 / (0.0035 * sr)); const f = 520 / z * (0.85 + 0.4 * r.uni()); this.ring(f, 0.42 * e[2], 0.07); this.ring(f * 1.83, 0.34 * e[2], 0.055); this.ring(f * 3.1, 0.24 * e[2], 0.04); }
          else if (e[1] === 1) { const k = 1 + (this.i & 1); S[k].set(2800 * Math.pow(2, 1.6 * r.uni()), 1.6, sr); se[k] = 1.5 * e[2]; sk[k] = Math.exp(-1 / ((0.0006 + 0.0022 * r.uni()) * sr)); } else { this.ring(e[3], 0.17 * e[2], e[4]); this.ring(e[3] * 2.71, 0.055 * e[2], e[4] * 0.45); } }
        const w = r.bi(); let y = 0; for (let k = 0; k < 3; k++) if (se[k] > 1e-4) { S[k].run(w * se[k]); y += S[k].bp; se[k] *= sk[k]; } else { S[k].run(0); y += S[k].bp; }
        for (let j = 0; j < N; j++) if (this.lv[j] > 0) { const v = this.c[j] * this.y1[j] - this.rr[j] * this.y2[j]; this.y2[j] = this.y1[j]; this.y1[j] = v; this.lv[j]--; y += v; }
        this.H.run(y * amp * 0.5); x[i] = this.H.hp + 0.5 * this.H.bp; this.t++; } if (this.t > this.end) this.done = 1; } }
  KINDS.glace = Glace;

  // ---------- arc: a fault in something that is lit by electricity. It comes and goes in ragged pieces; while it is on, a small spark at every half turn of the mains, no two alike, a thin buzz
  // under them, and a coil's whine that sags when the current is taken and comes back. Ends by itself. p: vel, dur seconds, hz (the mains), tone (where the sparks sit)
  class Arc { constructor(C) { this.C = C; this.r = new Dice(C.r.bi() * 2e9); this.a = new Svf(); this.b = new Svf(); this.h = new Svf(); this.p = { vel: 0.7, dur: 0.7, hz: 60, tone: 3100 }; this.t = 0; this.done = 0; }
    set(p) { Object.assign(this.p, p); const sr = this.C.sr; this.t = 0; this.done = 0; this.on = 1; this.left = 0.03 * sr; this.e = this.lv = this.ph = this.cp = 0; this.cf = 1; this.end = this.p.dur * sr; this.a.set(this.p.tone, 3, sr); this.b.set(this.p.tone * 0.37, 5, sr); this.h.set(420, 0.7, sr); }
    tick(x, n) { const q = this.p, r = this.r, sr = this.C.sr, ke = Math.exp(-1 / (0.0013 * sr)), kl = 1 / (0.0009 * sr); for (let i = 0; i < n; i++) { const t = this.t++, u = t / this.end, live = u < 1 ? 1 : 0; if (--this.left <= 0) { this.on = this.on ? 0 : 1; this.left = (this.on ? 0.012 + 0.07 * r.uni() * (1 - 0.6 * u) : 0.01 + 0.06 * r.uni() * (0.4 + u)) * sr; }
        const g = this.on * live; this.lv += (g - this.lv) * kl; this.ph += 2 * q.hz / sr; if (this.ph >= 1) { this.ph -= 1; if (g) { this.e = 0.25 + 0.75 * r.uni() * r.uni() + 0.2; this.a.set(q.tone * (0.6 + 0.9 * r.uni()), 3, sr); } } this.e *= ke; const w = r.bi() * this.e; this.a.run(w); this.b.run(w); let y = this.a.bp * 1.5 + this.b.bp * 1.1; const s = this.ph * 2 - 1; y += this.lv * 0.085 * (s * s * s + 0.4 * Math.sin(TAU * this.ph * 3)); this.cf += ((g ? 0.86 : 1.04) - this.cf) * 0.0009; this.cp += 5100 * this.cf / sr; y += 0.012 * Math.sin(TAU * this.cp) * (1 - clamp((u - 0.8) / 0.5, 0, 1)) * clamp(t / (0.004 * sr), 0, 1); this.h.run(y); x[i] = this.h.hp * q.vel; } if (this.t > this.end * 1.3 + 0.05 * sr) this.done = 1; } }
  KINDS.arc = Arc;

  // ---------- chirp: a sheet of ice struck. Bending waves in a plate do not all travel at one speed: the high ones run ahead (their speed goes as the root of their pitch),
  // so a blow d metres off arrives as a note falling from the top: at a time t after it, the pitch heard is (d / (a t))^2, a being how stiff and thin the sheet is.
  // That is the whole of it: one falling line a blow, steeper the nearer, and each mouthful of energy spread thinner as the fall slows. p: d metres, a, g, top Hz
  class Chirp { constructor(C) { this.C = C; this.p = { d: 60, a: 42, g: 1, top: 7000 }; this.t = 0; this.done = 0; this.t0 = 0.001; }
    set(p) { Object.assign(this.p, p); const q = this.p; this.t0 = q.d / (q.a * Math.sqrt(q.top)); this.t = 0; this.done = 0; this.K = TAU * q.d * q.d / (q.a * q.a); this.ab = 0.00003 * q.d / 100; }
    tick(x, n) { const q = this.p, sr = this.C.sr, t0 = this.t0, K = this.K; for (let i = 0; i < n; i++) { const t = t0 + this.t++ / sr, f = K / (TAU * t * t); if (f < 70) { x[i] = 0; this.done = 1; continue; } const u = t0 / t; x[i] = q.g * Math.sin(-K / t) * u * Math.sqrt(u) * Math.exp(-f * this.ab * 3) * Math.min(1, (t - t0) * 900); } } }
  KINDS.chirp = Chirp;

  // ---------- hole: a breathing hole in the ice, blown into. pr is the breath's pressure, 0 to 1, moved while it sounds. mode 0 a big one (a jet across a deep cavity, and
  // under it water the breath goes through like a straw: slow fat bubbles, then a churn, then it spouts); 1 the middle one (the breath fills a bag; the bag goes on pushing
  // after the breath stops; it drives two or three rough reeds a little out of tune; water at the bottom gargles and chokes the air, so the tone breaks, flutters and drowns);
  // 2 a small one (air, then a hoot, then overblown to the notes above). f0 the cavity's note, size its width
  class Hole { constructor(C) { const sr = C.sr; this.C = C; this.r = new Dice(C.r.bi() * 2e9); this.p = { mode: 0, f0: 55, size: 1, pr: 0 }; this.pr = 0; this.cav = [new Svf(), new Svf()]; this.jet = new Svf(); this.bub = new Bubbles(7, sr); this.drops = new Bubbles(9, sr); this.F = [new Svf(), new Svf(), new Svf()]; this.wz = new Svf(); this.ro = new Svf(); this.ph = new Float64Array(3); this.cy = new Int32Array(3); this.Pb = 0; this.ch = 1; this.chT = 1; this.chR = 0.999; this.reg = 1; this.A = 0; this.tp = 0; this.ob = 1; this.obT = 0; this.sp = 0; this.quiet = 0; this.rel = 0; this.done = 0; this.lv = 0; this.bn = 0; this.fresh(); }
    fresh() { const sr = this.C.sr, p = this.p; this.cav[0].set(p.f0, 14, sr); this.cav[1].set(p.f0 * 2.37, 9, sr); this.jet.set(Math.max(180, p.f0 * 5), 0.8, sr); this.F[0].set(310 / Math.sqrt(p.size), 4, sr); this.F[1].set(790 / Math.sqrt(p.size), 5, sr); this.F[2].set(1650, 4, sr); this.wz.set(1500, 0.9, sr); this.ro.set(420, 0.7, sr); }
    set(p) { const f = p.f0 !== undefined && p.f0 !== this.p.f0 || p.size !== undefined && p.size !== this.p.size; Object.assign(this.p, p); if (f) this.fresh(); if (p.pr > 0) this.rel = 0; }
    off() { this.p.pr = 0; this.rel = 1; }
    state() { return { pr: +this.pr.toFixed(3), Pb: +this.Pb.toFixed(3), reg: this.reg, bub: this.bn, ch: +this.ch.toFixed(2) }; }
    tick(x, n) { const p = this.p, r = this.r, sr = this.C.sr, kp = 1 - Math.exp(-1 / (0.03 * sr)), dt = 1 / sr, md = p.mode | 0, big = 1 / Math.sqrt(p.size); let pk = 0;
      for (let i = 0; i < n; i++) { this.pr += (p.pr - this.pr) * kp; const pr = this.pr, wn = r.bi(); let y = 0;
        if (md === 2) { // air, a hoot, and the notes above
          if (pr > 0.74 && this.reg === 1) this.reg = 3; else if (pr < 0.62 && this.reg > 1) this.reg = 1; if (pr > 0.9) { this.obT -= dt; if (this.obT < 0) { this.obT = 0.05 + 0.16 * r.uni(); this.reg = r.uni() < 0.5 ? 3 : 5; } }
          const f = p.f0 * this.reg * (1 + 0.035 * pr + 0.004 * this.jet.lp), want = sst(0.16, 0.46, pr) * (this.reg > 1 ? 0.6 : 1); this.A += (want - this.A) * (1 - Math.exp(-1 / (0.05 * sr))); this.tp += f / sr; if (this.tp >= 1) this.tp -= 1; this.jet.run(wn);
          y = Math.sin(TAU * this.tp) * this.A * (0.86 + 0.5 * this.jet.bp) * 0.5 + 0.22 * Math.sin(2 * TAU * this.tp) * this.A * this.A + this.jet.bp * pr * (0.34 - 0.2 * this.A); if (pr > 0.3 && r.uni() < 1.5 * pr / sr) this.bub.add(500 + 600 * r.uni(), 0.05, 0.03); y += this.bub.run(); }
        else if (md === 0) { // the straw in water
          const rate = (1.3 + 30 * pr * pr) * big; if (pr > 0.04 && r.uni() < rate / sr) { const u = r.uni(); this.bub.add((70 + 150 * u + 120 * pr) * big, (0.5 + 0.5 * r.uni()) * (0.5 + 0.5 * pr), (0.2 - 0.13 * pr) * (0.6 + 0.8 * u) / big); this.bn++; this.ch = 0.35; }
          // and the small ones between: round separate drops, more of them the harder it is blown
          if (pr > 0.05 && r.uni() < (1.2 + 30 * pr * pr) * big / sr) { const u = r.uni(); this.drops.add((330 + 620 * u * u + 160 * pr) * big, (0.16 + 0.2 * r.uni()) * (0.45 + 0.55 * pr), 0.028 + 0.05 * (1 - u), 1); this.bn++; }
          this.ch += (1 - this.ch) * (1 - Math.exp(-1 / (0.05 * sr))); const b = this.bub.run(); this.jet.run(wn); this.ro.run(wn); const air = this.jet.bp * pr * this.ch * 0.5, roar = this.ro.lp * pr * pr * pr * (0.6 + 0.4 * this.ch) * 2.2; this.cav[0].run(air * 0.6 + b * 0.5 + roar * 0.2); this.cav[1].run(air * 0.3 + b * 0.3);
          if (pr > 0.94) this.sp = Math.min(1, this.sp + dt * 3); else this.sp = Math.max(0, this.sp - dt * 2); const dr = this.drops.run(); y = this.cav[0].bp * 1.6 + this.cav[1].bp * 0.6 + b * 0.55 + dr * 0.7 + air * 0.5 + roar * 0.5 + this.jet.hp * this.sp * 0.35; }
        else { // the bag with water in it
          const flow = this.Pb * this.ch; this.Pb += (1.7 * pr * Math.sqrt(pr) * (1.15 - this.Pb) - 0.9 * flow) * dt; if (this.Pb < 0) this.Pb = 0; const Pb = this.Pb;
          if (Pb > 0.05 && r.uni() < (4 + 11 * flow) / sr) { this.chT = 0.08 + 0.45 * r.uni() * (1 - 0.5 * pr); this.chR = Math.exp(-1 / ((0.03 + 0.1 * r.uni()) * sr)); this.bub.add((170 + 260 * r.uni()) * big, 0.3 + 0.4 * Pb, 0.05 + 0.05 * r.uni()); this.bn++; }
          this.ch += (this.chT - this.ch) * 0.02 * 44100 / sr; this.chT = 1 - (1 - this.chT) * this.chR; const ch = this.ch, ar = sst(0.1, 0.42, Pb);
          if (pr > 0.86) { this.obT -= dt; if (this.obT < 0) { this.obT = 0.07 + 0.2 * r.uni(); this.ob = r.uni() < 0.6 ? (r.uni() < 0.5 ? 1.5 : 2.02) : 1; } } else this.ob = 1;
          let rd = 0; for (let k = 0; k < 3; k++) { const f = p.f0 * REED3[k] * (0.8 + 0.26 * Pb) * (1 - 0.075 * (1 - ch)) * (k === 2 ? 1 : this.ob) * (1 + 0.004 * wn); this.ph[k] += f / sr; if (this.ph[k] >= 1) { this.ph[k] -= 1; this.cy[k] ^= 1; } const s = 2 * this.ph[k] - 1, sub = ch < 0.55 && this.cy[k] ? 0.45 : 1; rd += Math.tanh(3.2 * s * (0.6 + 0.6 * Pb)) * sub * REEDG[k]; }
          rd *= ar * (0.25 + 0.75 * Pb) * (0.22 + 0.78 * ch) * 0.34; this.wz.run(wn); const wheeze = this.wz.bp * Pb * (1.25 - ar) * (0.3 + 0.7 * ch) * 0.5, b = this.bub.run(), src = rd + wheeze * 0.6; this.F[0].run(src); this.F[1].run(src); this.F[2].run(src);
          y = this.F[0].bp * 1.3 + this.F[1].bp * 1.0 + this.F[2].bp * 0.5 + src * 0.25 + wheeze * 0.5 + b * 0.5; }
        y = Math.tanh(y * 1.4) * 0.7; x[i] = y; const a = y < 0 ? -y : y; if (a > pk) pk = a; }
      this.lv = pk; if (this.rel && pk < 2e-4 && this.pr < 0.01 && this.Pb < 0.02) { if ((this.quiet += n) > 0.25 * sr) this.done = 1; } else this.quiet = 0; } }
  KINDS.hole = Hole;

  // ---------- rods: thin stiff rods of unlike lengths standing out of a hollow thing with water in it (the frozen kelp). Each rod is a bar: a note and the bar's own
  // overtone above it. The water swings when the thing is nudged (and a little when it is played), and as it swings every note that is still ringing bends.
  // Bowed (set bow: which rod, v how fast, pr how hard): the rod is kept going at a level the bow sets, rough, with its overtone crying out when pressed slow and hard.
  // Flicked (hit r, v): a ping that wavers. p: f the rods' notes, wet how much of the water is heard, body the hollow's note
  class Rods { constructor(C, m) { const sr = C.sr, f = (m.p && m.p.f) || [311, 392, 466, 523, 622, 740, 831, 988, 1175, 1397, 1661]; this.C = C; this.r = new Dice(C.r.bi() * 2e9); this.p = { f, wet: 0.5, body: 170, bow: -1, v: 0, pr: 0.5 }; const N = this.N = f.length; for (const k of ['re', 'im', 'r2', 'i2', 'cs', 'sn', 'c2', 's2', 'sw']) this[k] = new Float64Array(N); for (let i = 0; i < N; i++) this.sw[i] = (i % 2 ? 1 : -0.7) * (0.6 + 0.7 * this.r.uni());
      this.w = 0; this.wv = 0; this.B = [new Svf().set(170, 6, sr), new Svf().set(410, 5, sr)]; this.ws = new Svf().set(520, 0.8, sr); this.bub = new Bubbles(5, sr); this.k = 0; this.bv = 0; this.cry = 0; this.done = 0; this.quiet = 0; this.rel = 0; this.lv = 0; this.kq = 1; this.coef(); }
    coef() { const sr = this.C.sr, f = this.p.f, wet = this.p.wet, kT = this.p.kp > 0 ? this.p.kp : 1; if (this.kq !== kT) { this.kq += (kT - this.kq) * 0.03; if (Math.abs(this.kq - kT) < 1e-5) this.kq = kT; } const kq = this.kq; for (let i = 0; i < this.N; i++) { const b = 1 + 0.03 * this.w * this.sw[i], f1 = f[i] * b * kq, f2 = f[i] * 2.756 * (1 + 0.012 * this.w * this.sw[i]) * kq, r1 = Math.exp(-6.91 / (sr * (3.6 - 1.2 * wet) * Math.pow(400 / f[i], 0.3))), r2 = Math.exp(-6.91 / (sr * 1.1)); this.cs[i] = r1 * Math.cos(TAU * f1 / sr); this.sn[i] = r1 * Math.sin(TAU * f1 / sr); if (f2 < sr * 0.42) { this.c2[i] = r2 * Math.cos(TAU * f2 / sr); this.s2[i] = r2 * Math.sin(TAU * f2 / sr); } else this.c2[i] = this.s2[i] = 0; }
      this.B[0].set(this.p.body * (1 + 0.05 * this.w), 6, sr); this.B[1].set(this.p.body * 2.41 * (1 - 0.04 * this.w), 5, sr); }
    set(p) { const f = this.p.f; Object.assign(this.p, p); if (this.p.f.length !== this.N) this.p.f = f; if (p.bow !== undefined && p.bow >= 0) this.rel = 0; }
    hit(p) { if (p.nudge) { this.wv += p.nudge * 3.2; return; } const i = clamp(p.r | 0, 0, this.N - 1), v = p.v === undefined ? 0.7 : p.v; this.im[i] += v * 0.5; this.i2[i] += v * 0.3; this.wv += v * 0.25 * this.sw[i]; this.rel = 0; }
    off() { this.p.bow = -1; this.rel = 1; }
    state() { return { w: +this.w.toFixed(3), bow: this.p.bow, lv: +this.lv.toFixed(4) }; }
    tick(x, n) { const p = this.p, r = this.r, sr = this.C.sr, N = this.N, om = TAU * 0.78, dt = 1 / sr, kb = 1 - Math.exp(-1 / (0.05 * sr)); let pk = 0;
      for (let i = 0; i < n; i++) { if ((this.k++ & 31) === 0) { this.wv += (-om * om * this.w - 2 * (this.rel ? 0.16 : 0.045) * om * this.wv) * dt * 32; this.w = clamp(this.w + this.wv * dt * 32, -1.6, 1.6); this.coef(); }
        const bw = p.bow | 0, wn = r.bi(); this.bv += ((bw >= 0 ? p.v : 0) - this.bv) * kb; let s = 0;
        for (let k = 0; k < N; k++) { let a = this.re[k], b = this.im[k]; const na = a * this.cs[k] - b * this.sn[k], nb = a * this.sn[k] + b * this.cs[k]; a = na; b = nb; if (k === bw && this.bv > 0.003) { const m = Math.sqrt(a * a + b * b) + 1e-9, A = this.bv * (0.35 + 0.65 * p.pr) * 0.5, g = 1 + (A - m) / m * 0.0025 * 44100 / sr; a = a * g + wn * this.bv * 0.004; b *= g; }
          this.re[k] = a; this.im[k] = b; let c = this.r2[k], d = this.i2[k]; if (c !== 0 || d !== 0 || k === bw) { const nc = c * this.c2[k] - d * this.s2[k], nd = c * this.s2[k] + d * this.c2[k]; c = nc; d = nd; if (k === bw && this.bv > 0.003) { const m = Math.sqrt(c * c + d * d) + 1e-9, A = this.bv * p.pr * p.pr * this.cry * 0.3, g = 1 + (A - m) / m * 0.004 * 44100 / sr; c = c * g + wn * this.bv * 0.003 * this.cry; d *= g; } this.r2[k] = c; this.i2[k] = d; } s += a + c * 0.7; }
        if ((this.k & 255) === 0) { this.cry += ((r.uni() < 0.35 + 0.5 * p.pr * (1 - clamp(this.bv, 0, 1)) ? 1 : 0) - this.cry) * 0.2; if (bw >= 0) this.wv += this.bv * 0.02 * this.sw[bw]; }
        this.B[0].run(s * 0.12); this.B[1].run(s * 0.1); let y = s * 0.5 + this.B[0].bp * 0.8 + this.B[1].bp * 0.5;
        if (p.wet > 0) { const sp = Math.abs(this.wv); if (r.uni() < sp * 22 * p.wet / sr) this.bub.add(150 + 420 * r.uni(), 0.12 + 0.2 * Math.min(1, sp), 0.05 + 0.07 * r.uni()); this.ws.run(wn); y += (this.bub.run() + this.ws.lp * Math.min(0.5, sp * 0.3)) * p.wet; }
        x[i] = y; const a = y < 0 ? -y : y; if (a > pk) pk = a; }
      this.lv = pk; if (this.rel && pk < 1e-4) { if ((this.quiet += n) > 0.3 * sr) this.done = 1; } else this.quiet = 0; } }
  KINDS.rods = Rods;

  // ---------- spine: one long spine slid along. Two layers. Beneath: a bowed-sounding voice of two oscillators, one bending the other's phase (FM); where the hand is
  // along the spine sets how far apart their pitches are and how hard the one bends the other, both moved without a step, so it goes from dark and nearly pure to
  // clangorous and unstable and back. It ripples in level (true AM: the tone stays under the ripple), and a copy of it moved up bodily by a few hertz (a frequency
  // shift, made with a pair of all-pass chains ninety degrees apart) beats and growls under it. On top: the squeak and cry of a rubbed rod.
  // How fast the hand moves is the bow. Live: x 0..1 along it, v speed, pr pressure. p: f0
  const H1 = [0.6923878, 0.9360654322959, 0.9882295226860, 0.9987488452737], H2 = [0.4021921162426, 0.8561710882420, 0.9722909545651, 0.9952884791278];
  class Spine { constructor(C) { const sr = C.sr; this.C = C; this.r = new Dice(C.r.bi() * 2e9); this.p = { f0: 82, x: 0.2, v: 0, pr: 0.5 }; this.x = 0.2; this.A = 0; this.pc = this.pm = this.pa = this.ps = 0; this.h1 = new Float64Array(16); this.h2 = new Float64Array(16); this.d1 = 0; this.S = [new Svf(), new Svf(), new Svf()]; this.sq = 0; this.lp = new Svf().set(3200, 0.7, sr); this.nz = new Svf().set(900, 0.8, sr); this.done = 0; this.rel = 0; this.quiet = 0; this.lv = 0; this.k = 0; this.kq = 1; }
    set(p) { Object.assign(this.p, p); if (p.v > 0) this.rel = 0; }
    off() { this.p.v = 0; this.rel = 1; }
    state() { return { x: +this.x.toFixed(3), A: +this.A.toFixed(3), ratio: +(1 + 2.6 * this.x).toFixed(3), index: +(0.25 + 7 * this.x * this.x + 1.5 * this.x).toFixed(3) }; }
    ap(st, o, c, x) { const c2 = c * c, y = c2 * (x + st[o + 3]) - st[o + 1]; st[o + 1] = st[o]; st[o] = x; st[o + 3] = st[o + 2]; st[o + 2] = y; return y; }
    tick(x, n) { const p = this.p, r = this.r, sr = this.C.sr, kx = 1 - Math.exp(-1 / (0.035 * sr)), ka = 1 - Math.exp(-1 / ((this.rel ? 0.55 : 0.06) * sr)), kk = 1 - Math.exp(-1 / (0.03 * sr)), kT = p.kp > 0 ? p.kp : 1; let pk = 0;
      for (let i = 0; i < n; i++) { if (this.kq !== kT) { this.kq += (kT - this.kq) * kk; if (Math.abs(this.kq - kT) < 1e-6) this.kq = kT; } this.x += (clamp(p.x, 0, 1) - this.x) * kx; const X = this.x, v = clamp(p.v, 0, 1.5), want = this.rel ? 0 : v * (0.4 + 0.6 * p.pr); this.A += (want - this.A) * (want > this.A ? ka : ka * (this.rel ? 1 : 0.25)); const A = this.A, wn = r.bi(); this.nz.run(wn);
        const ratio = 1 + 2.6 * X, idx = 0.25 + 7 * X * X + 1.5 * X, f = p.f0 * this.kq * (1 + 0.012 * this.nz.lp * (0.3 + v)); this.pc += f / sr; if (this.pc >= 1) this.pc -= 1; this.pm += f * ratio / sr; if (this.pm >= 1) this.pm -= 1;
        let y = Math.sin(TAU * this.pc + idx * (0.8 + 0.2 * A) * Math.sin(TAU * this.pm)) * (1 + 0.5 * this.nz.bp * clamp(v, 0, 1));
        const fam = 3.5 + 9 * X * (0.5 + 0.5 * clamp(v, 0, 1)); this.pa += fam / sr; if (this.pa >= 1) this.pa -= 1; y *= 1 + 0.45 * Math.sin(TAU * this.pa);   // the ripple: the tone stays whole under it
        // the shift: the same sound moved up by a few hertz, bodily
        let a = y, b = this.d1; this.d1 = y; for (let k = 0; k < 4; k++) { a = this.ap(this.h1, k * 4, H1[k], a); b = this.ap(this.h2, k * 4, H2[k], b); } const sh = 3 + 34 * X; this.ps += sh / sr; if (this.ps >= 1) this.ps -= 1; const shifted = a * Math.cos(TAU * this.ps) - b * Math.sin(TAU * this.ps);
        y = (y * 0.66 + shifted * 0.42) * A * 0.5; this.lp.run(y); y = this.lp.lp;
        // the squeak on top: three stiff notes woken in fits, as a rubbed rod catches and lets go
        if ((this.k++ & 63) === 0) { for (let k = 0; k < 3; k++) this.S[k].set([1180, 1960, 3140][k] * (0.8 + 0.5 * X), 22, sr); this.sq += ((r.uni() < 0.25 + 0.5 * p.pr * clamp(v * 2, 0, 1) ? 1 : 0) - this.sq) * 0.12; }
        const dr = wn * v * this.sq * p.pr * 0.05 * (this.rel ? 0 : 1); let s = 0; for (let k = 0; k < 3; k++) { this.S[k].run(dr); s += this.S[k].bp * [1, 0.7, 0.45][k]; } y += Math.tanh(s * 3) * 0.14;
        x[i] = y; const m = y < 0 ? -y : y; if (m > pk) pk = m; }
      this.lv = pk; if (this.rel && pk < 1e-4) { if ((this.quiet += n) > 0.3 * sr) this.done = 1; } else this.quiet = 0; } }
  KINDS.spine = Spine;

  // ---------- vinyl: a record turned by hand under its needle. The groove is a bar and a half of something nobody sold many of, worked out once (a drum, a rattle, a horn, a voice holding a vowel, a low
  // string) and cut at 24 kHz; it is read wherever the hand has taken it, forward or back, and as loud as the groove goes by, since a needle hears speed. With it the groove's own noise, its scars, one to
  // a place so that they come round again, and the tick of a reversal. p: v, how many times faster than the motor would turn it, less than nothing backward; touch: the needle is on it
  const GSR = 24000, GL = Math.round(GSR * 2.7); let GRV = null;
  const groove = () => { if (GRV) return GRV; const g = new Float32Array(GL), w = new Float32Array(GL), r = new Dice(40961), add = (t0, len, f) => { const a = Math.round(t0 * GSR), n = Math.round(len * GSR); for (let i = 0; i < n; i++) g[(a + i) % GL] += f(i / GSR, i / n); }, b = 0.3375;
    const kick = t => add(t, 0.22, s => 0.95 * Math.sin(TAU * (48 * s + 9 * (1 - Math.exp(-s * 34)))) * Math.exp(-s * 17)), snare = t => { let l = 0; add(t, 0.2, s => { const x = r.bi(); l += (x - l) * 0.55; return 0.62 * (x - l * 0.6) * Math.exp(-s * 21) + 0.42 * Math.sin(TAU * (186 * s + 2 * (1 - Math.exp(-s * 50)))) * Math.exp(-s * 27); }); }, hat = (t, a) => { let l = 0; add(t, 0.05, s => { const x = r.bi(); l += (x - l) * 0.7; return a * (x - l) * Math.exp(-s * 90); }); };
    // a horn: many harmonics opening and shutting; a voice: a buzz through three hollows
    const horn = (t, len, f, a) => add(t, len, (s, u) => { const e = Math.min(1, s * 55) * Math.pow(1 - u, 0.6), br = 1.1 + 1.6 * Math.min(1, s * 22) * (1 - 0.5 * u), p = TAU * f * s * (1 + 0.004 * Math.sin(34 * s)) - 1.1 * Math.exp(-s * 40); let y = 0; for (let k = 1; k <= 12; k++) y += Math.sin(p * k) * Math.exp(-(k - 1) / (br * 2)) / Math.sqrt(k); return y * e * a; });
    const ahh = (t, len, f, a) => { const F = [new Svf().set(740, 7, GSR), new Svf().set(1180, 9, GSR), new Svf().set(2650, 11, GSR)]; let ph = 0; add(t, len, (s, u) => { ph += f * (1 + 0.012 * Math.sin(TAU * 5.3 * s) + 0.05 * Math.exp(-s * 26)) / GSR; if (ph >= 1) ph -= 1; const x = (1 - 2 * ph) * 0.5 + r.bi() * 0.05; let y = 0; for (let k = 0; k < 3; k++) { F[k].run(x); y += F[k].bp * [1, 0.7, 0.35][k]; } return y * a * Math.min(1, s * 40) * Math.min(1, (1 - u) * 6); }); };
    for (const k of [0, 2.5, 4, 5]) kick(k * b); snare(b); snare(3 * b); snare(5.5 * b); snare(7 * b); for (let k = 0; k < 16; k++) hat(k * b / 2, k & 1 ? 0.10 : 0.17); for (const [k, f] of [[0, 155.6], [4, 138.6]]) for (const q of [1, 1.189, 1.498]) horn(k * b, 0.34, f * q, 0.13); horn(1.5 * b, 0.16, 311.1, 0.16); ahh(2 * b, 0.62, 233.1, 1.1); ahh(6 * b, 0.55, 207.7, 1.1); for (const [k, f] of [[0, 38.9], [2.5, 38.9], [4, 34.6], [5, 46.2]]) add(k * b, 0.3, (s, u) => 0.5 * Math.sin(TAU * f * 2 * s + 0.7 * Math.sin(TAU * f * 2 * s)) * (1 - u));
    let m = 0; for (let i = 0; i < GL; i++) { g[i] = Math.tanh(g[i] * 0.9); const a = Math.abs(g[i]); if (a > m) m = a; } let l = 0, l2 = 0; for (let i = 0; i < GL * 2; i++) { const x = r.bi(); l += (x - l) * 0.5; l2 += (l - l2) * 0.06; w[i % GL] = (l - l2) * 0.6; } for (let i = 0; i < GL; i++) g[i] *= 0.9 / m; for (let k = 0; k < 46; k++) { const at = Math.floor(r.uni() * (GL - 40)), a = (0.15 + 0.85 * r.uni() * r.uni()) * (r.uni() < 0.5 ? -1 : 1); for (let i = 0; i < 30; i++) w[at + i] += a * Math.exp(-i / 5) * Math.cos(i * 0.9) * 2.2; } GRV = { g, w }; return GRV; };
  class Vinyl { constructor(C) { this.C = C; this.G = groove(); this.r = new Dice(C.r.bi() * 2e9); this.p = { v: 0, touch: 1 }; this.x = Math.round(GL * 0.24); this.v = 0; this.v1 = 0; this.k = 0; this.hp = new Svf().set(70, 0.7, C.sr); this.lp = new Svf().set(9000, 0.7, C.sr); this.sk = new Svf().set(1500, 1.6, C.sr); this.done = 0; this.rel = 0; this.lv = 0; this.dc = 0; }
    set(p) { Object.assign(this.p, p); }
    off() { this.rel = 1; this.p.v = 0; }
    state() { return { x: +(this.x / GL).toFixed(4), v: +this.v.toFixed(3) }; }
    tick(x, n) { const { g, w } = this.G, sr = this.C.sr, kv = 1 - Math.exp(-1 / (0.007 * sr)), kt = 1 - Math.exp(-1 / (0.012 * sr)), r = this.r; let pk = 0;
      for (let i = 0; i < n; i++) { this.v1 += (clamp(this.p.v, -9, 9) - this.v1) * kv; this.v += (this.v1 - this.v) * kv; const v = this.v, a = Math.abs(v); this.k += ((this.rel ? 0 : this.p.touch ? 1 : 0) - this.k) * kt; const st = v * GSR / sr; let q = this.x + st; if (q >= GL) q -= GL; else if (q < 0) q += GL; this.x = q;
        // read finer than it is stepped: when the groove goes by fast several places are heard as one, so that nothing folds back
        const m = Math.min(8, Math.ceil(Math.abs(st) * 1.0) || 1); let y = 0, z = 0; for (let j = 0; j < m; j++) { let u = q - st * j / m; if (u < 0) u += GL; else if (u >= GL) u -= GL; const i0 = u | 0, f = u - i0, i1 = i0 + 1 < GL ? i0 + 1 : 0; y += g[i0] + (g[i1] - g[i0]) * f; z += w[i0] + (w[i1] - w[i0]) * f; } y /= m; z /= m;
        const lo = Math.pow(Math.min(a, 1.6), 0.75), nz = r.bi(); this.sk.run(nz); let s = y * lo + z * (0.10 + 0.10 * Math.min(1, a / 3)) * Math.min(1, a * 1.5) + this.sk.bp * 0.035 * Math.min(1, a) + nz * 0.0015; this.hp.run(s); this.lp.run(this.hp.hp); s = Math.tanh(this.lp.lp * 1.25) * this.k; x[i] = s; if (s > pk) pk = s; else if (-s > pk) pk = -s; }
      this.lv = pk; if (this.rel && this.k < 1e-4) this.done = 1; } }
  KINDS.vinyl = Vinyl;

  // ---------- echo: what the recorder heard a moment ago, come back from somewhere else and changed. Read from the first engine's own memory of the last half minute.
  // p: back (seconds ago it begins), len (seconds of it), rate (1 as it was; 0.25 two octaves down and four times as long), lp and hp (what is left of it),
  // wow (how unsteady), fade (seconds in and out)
  class Echo { constructor(C) { this.C = C; this.p = { back: 2, len: 2, rate: 1, lp: 4000, hp: 60, wow: 0, fade: 0.05 }; this.a = new Svf(); this.b = new Svf(); this.done = 0; this.pos = 0; this.t = 0; this.wp = 0; this.go = 0; }
    set(p) { Object.assign(this.p, p); const E = this.C.E, sr = this.C.sr, q = this.p; if (!this.go) { this.go = 1; this.N = E.rbN || 0; this.start = this.N ? ((E.rbw - Math.floor(q.back * sr)) % this.N + this.N) % this.N : 0; this.len = Math.floor(q.len * sr); this.pos = 0; } this.a.set(q.lp, 0.7, sr); this.b.set(q.hp, 0.7, sr); }
    tick(x, n) { const E = this.C.E, q = this.p, sr = this.C.sr, N = this.N, r0 = E.rb && E.rb[0], r1 = E.rb && E.rb[1], fd = Math.max(0.002, q.fade) * sr; if (!N || !r0) { x.fill(0, 0, n); this.done = 1; return; }
      for (let i = 0; i < n; i++) { if (this.pos >= this.len - 1) { x[i] = 0; this.done = 1; continue; } this.wp += 0.7 / sr; const rate = q.rate * (1 + q.wow * (0.6 * Math.sin(TAU * this.wp) + 0.4 * Math.sin(TAU * this.wp * 6.3))), i0 = Math.floor(this.pos), fr = this.pos - i0, k0 = (this.start + i0) % N, k1 = (k0 + 1) % N, s = ((r0[k0] + r1[k0]) * (1 - fr) + (r0[k1] + r1[k1]) * fr) / 65534;
        const out = this.pos / q.rate, left = (this.len - this.pos) / q.rate, env = Math.min(1, out / fd, left / fd); this.a.run(s); this.b.run(this.a.lp); x[i] = this.b.hp * env; this.pos += rate; } } }
  KINDS.echo = Echo;

  // ---------- geiger: ticks by chance, so many a second on the average and never in time. p: rate, f
  class Geiger { constructor(C) { this.C = C; this.r = new Dice(C.r.bi() * 2e9); this.p = { rate: 2, f: 3200 }; this.f = new Svf().set(3200, 7, C.sr); this.n = 0; }
    set(p) { Object.assign(this.p, p); }
    state() { return { n: this.n }; }
    tick(x, n) { const r = this.r, pc = this.p.rate / this.C.sr, f = this.f; for (let i = 0; i < n; i++) { let e = 0; if (r.uni() < pc) { e = (0.4 + 0.6 * r.uni()) * (r.uni() < 0.5 ? 1 : -1); f.set(this.p.f * (0.7 + 0.6 * r.uni()), 5 + 4 * r.uni(), this.C.sr); this.n++; } f.run(e * 6); x[i] = f.bp; } } }
  KINDS.geiger = Geiger;

  // ---------- clatter: a bill clapped shut again and again, quickening and slowing; or, told to (drum), keeping time. p: n claps, r0 and r1 claps a second at start and end, f, drum
  class Clatter { constructor(C) { this.C = C; this.r = new Dice(C.r.bi() * 2e9); this.p = { n: 14, r0: 9, r1: 22, f: 1500, drum: 0 }; this.R = [new Svf(), new Svf(), new Svf()]; this.T = []; this.t = 0; this.i = 0; this.done = 0; this.end = 1; }
    set(p) { Object.assign(this.p, p); const q = this.p, r = this.r, sr = this.C.sr; this.T.length = 0; let t = 0.01; for (let k = 0; k < q.n; k++) { const u = k / Math.max(1, q.n - 1); this.T.push([t * sr, 0.5 + 0.5 * r.uni()]); if (q.drum) t += [0.25, 0.125, 0.125, 0.25, 0.25, 0.125, 0.375][k % 7] * (60 / (q.drum * 30)); else t += 1 / (q.r0 + (q.r1 - q.r0) * Math.sin(u * Math.PI)) * (0.85 + 0.3 * r.uni()); } this.t = 0; this.i = 0; this.done = 0; this.end = (t + 0.2) * sr; for (let k = 0; k < 3; k++) this.R[k].set(q.f * [1, 1.62, 2.9][k], 9, sr); }
    tick(x, n) { const r = this.r, sr = this.C.sr, T = this.T, R = this.R; for (let i = 0; i < n; i++) { let e = 0; if (this.i < T.length && this.t >= T[this.i][0]) { e = T[this.i][1]; this.i++; for (let k = 0; k < 3; k++) R[k].set(this.p.f * [1, 1.62, 2.9][k] * (0.93 + 0.14 * r.uni()), 8 + 4 * r.uni(), sr); } this.t++; const dr = e * 8 + (e ? r.bi() * 2 : 0); let y = 0; for (let k = 0; k < 3; k++) { R[k].run(dr); y += R[k].bp * [1, 0.7, 0.35][k]; } x[i] = y * 0.5; } if (this.t > this.end) this.done = 1; } }
  KINDS.clatter = Clatter;

  // ---------- hum: one chord with the mouth shut, by several throats. It opens slowly and shuts at once. p: notes (Hz), gate 0 or 1, lp, vowel, back (the chord
  // running backwards: each breath of it swells and is cut off), drift
  class Hum { constructor(C) { this.C = C; this.r = new Dice(C.r.bi() * 2e9); this.p = { notes: [98, 146.8, 185, 220], gate: 1, lp: 520, vowel: 0.3, back: 0, drift: 1 }; const N = 12; this.ph = new Float64Array(N); this.dt = new Float64Array(N); this.dw = new Float64Array(N); for (let i = 0; i < N; i++) { this.ph[i] = this.r.uni(); this.dt[i] = (this.r.uni() - 0.5) * 0.012; this.dw[i] = this.r.uni(); } this.g = 0; this.L = new Svf(); this.L2 = new Svf(); this.F = [new Svf(), new Svf()]; this.bt = 0; this.fresh(); }
    fresh() { const sr = this.C.sr, p = this.p; this.L.set(p.lp, 0.8, sr); this.L2.set(p.lp * 1.3, 0.7, sr); this.F[0].set(270 + 350 * p.vowel, 4, sr); this.F[1].set(900 + 900 * p.vowel, 5, sr); }
    set(p) { Object.assign(this.p, p); this.fresh(); }
    state() { return { g: +this.g.toFixed(3) }; }
    tick(x, n) { const p = this.p, sr = this.C.sr, N = Math.min(12, p.notes.length * 3), ko = 1 - Math.exp(-1 / (1.4 * sr)), kc = 1 - Math.exp(-1 / (0.004 * sr)); for (let i = 0; i < n; i++) { this.g += (p.gate - this.g) * (p.gate > this.g ? ko : kc); let s = 0; for (let k = 0; k < N; k++) { const f = p.notes[k % p.notes.length] * (1 + this.dt[k] + 0.004 * p.drift * Math.sin(TAU * (this.dw[k] += (0.11 + 0.05 * k) / sr))); this.ph[k] += f / sr; if (this.ph[k] >= 1) this.ph[k] -= 1; const q = this.ph[k]; s += ((2 * q - 1) * (1 - q) + 0.1667) * 1.6; }
        s /= Math.sqrt(N); this.L.run(s); this.L2.run(this.L.lp); this.F[0].run(this.L2.lp); this.F[1].run(this.L2.lp); let y = (this.L2.lp * 0.55 + this.F[0].bp * 0.9 + this.F[1].bp * 0.16) * this.g; if (p.back) { this.bt += 1 / (1.7 * sr); if (this.bt >= 1) this.bt -= 1; y *= Math.pow(this.bt, 2.6) * (this.bt > 0.985 ? 0 : 1) * 1.8; } x[i] = y * 0.6; } } }
  KINDS.hum = Hum;

  // ---------- groan: something very large, slow and wet. A low rough pulse that slides, through a throat that moves, with water in it. p: f0, f1, dur, wet
  class Groan { constructor(C) { const sr = C.sr; this.C = C; this.r = new Dice(C.r.bi() * 2e9); this.p = { f0: 46, f1: 31, dur: 6, wet: 0.5 }; this.F = [new Svf(), new Svf(), new Svf()]; this.bub = new Bubbles(5, sr); this.ph = 0; this.t = 0; this.done = 0; this.j = 0; this.k = 0; this.cy = 0; }
    set(p) { Object.assign(this.p, p); this.t = 0; this.done = 0; }
    tick(x, n) { const p = this.p, r = this.r, sr = this.C.sr, D = p.dur * sr; for (let i = 0; i < n; i++) { const u = this.t++ / D; if (u >= 1) { x[i] = 0; this.done = 1; continue; } if ((this.k++ & 63) === 0) { this.j += (r.bi() - this.j) * 0.2; const w = Math.sin(u * Math.PI * 1.3); this.F[0].set(210 - 80 * u + 40 * this.j, 5, sr); this.F[1].set(620 - 220 * u + 120 * w, 6, sr); this.F[2].set(1700 - 500 * u, 4, sr); }
        const f = (p.f0 + (p.f1 - p.f0) * u * u) * (1 + 0.05 * this.j); this.ph += f / sr; if (this.ph >= 1) { this.ph -= 1; this.cy ^= 1; } const s = Math.pow(1 - this.ph, 3) * (this.cy && this.j > 0.1 ? 0.5 : 1) - 0.2, env = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 1.4), wn = r.bi(); if (r.uni() < p.wet * 9 * env / sr) this.bub.add(90 + 200 * r.uni(), 0.25, 0.1 + 0.1 * r.uni());
        const src = s + wn * 0.06; let y = src * 0.3; for (let k = 0; k < 3; k++) { this.F[k].run(src); y += this.F[k].bp * [1.2, 0.8, 0.3][k]; } x[i] = Math.tanh((y + this.bub.run() * p.wet) * env * 1.2) * 0.6; } } }
  KINDS.groan = Groan;

  // ---------- vox: one sound given the shape of another, and a throat. A bank of narrow bands listens to a `speaker` (what the recorder heard a moment ago, read from
  // the first engine's memory; or a mouth moving through vowels) and follows how loud each band is; the same bank is then laid over a `carrier` made here (several
  // saw voices at chosen intervals, a harmony, with some breath in it), so the carrier speaks with the speaker's shape and keeps its own pitch. That is a channel
  // vocoder; with the bands smoothed it is the slow spectral morph. p: f0 the carrier's pitch, harm its intervals (ratios), air 0..1 breath in it, from 'mem' or
  // 'vowel', back and len and rate (for mem, as echo), vow a path of vowels 0..4 (a e i o u) and vt seconds a vowel, smooth seconds the bands take to follow,
  // crush bits (0 none), gate, fade
  const VOW = [[730, 1090, 2440], [530, 1840, 2480], [270, 2290, 3010], [570, 840, 2410], [300, 870, 2240]];
  class Vox { constructor(C) { const sr = C.sr, NB = 14; this.C = C; this.r = new Dice(C.r.bi() * 2e9); this.NB = NB; this.p = { f0: 110, harm: [1, 1.5, 2.01], air: 0.15, from: 'mem', back: 2, len: 2, rate: 1, vow: [0, 3, 2], vt: 0.7, smooth: 0.012, crush: 0, gate: 1, fade: 0.06 }; this.fc = new Float64Array(NB); this.A = []; this.S = []; this.env = new Float64Array(NB); this.tg = new Float64Array(NB); for (let i = 0; i < NB; i++) { this.fc[i] = 170 * Math.pow(5400 / 170, i / (NB - 1)); this.A.push(new Svf().set(this.fc[i], 5.5, sr)); this.S.push(new Svf().set(this.fc[i], 5.5, sr)); }
      this.ph = new Float64Array(6); this.dt = new Float64Array(6); for (let i = 0; i < 6; i++) { this.ph[i] = this.r.uni(); this.dt[i] = 1 + (this.r.uni() - 0.5) * 0.008; } this.go = 0; this.pos = 0; this.t = 0; this.g = 0; this.done = 0; this.hold = 0; this.hc = 0; this.k = 0; }
    set(p) { Object.assign(this.p, p); const E = this.C.E, sr = this.C.sr, q = this.p; if (!this.go) { this.go = 1; this.N = E.rbN || 0; this.start = this.N ? ((E.rbw - Math.floor(q.back * sr)) % this.N + this.N) % this.N : 0; this.len = Math.floor(q.len * sr); this.pos = 0; } }
    off() { this.p.gate = 0; this.rel = 1; }
    state() { let m = 0, bi = 0; for (let i = 0; i < this.NB; i++) if (this.env[i] > m) { m = this.env[i]; bi = i; } return { band: bi, hz: Math.round(this.fc[bi]), g: +this.g.toFixed(3) }; }
    tick(x, n) { const p = this.p, E = this.C.E, sr = this.C.sr, NB = this.NB, r = this.r, ke = 1 - Math.exp(-1 / (Math.max(0.002, p.smooth) * sr)), kg = 1 - Math.exp(-1 / (Math.max(0.004, p.fade) * sr)), mem = p.from === 'mem', r0 = E.rb && E.rb[0], r1 = E.rb && E.rb[1], H = p.harm, nh = Math.min(6, H.length); let pk = 0;
      for (let i = 0; i < n; i++) { let live = p.gate;
        if (mem) { if (!this.N || !r0 || this.pos >= this.len - 1) { live = 0; if (this.g < 1e-4) this.done = 1; } else { const i0 = Math.floor(this.pos), fr = this.pos - i0, k0 = (this.start + i0) % this.N, k1 = (k0 + 1) % this.N, s = ((r0[k0] + r1[k0]) * (1 - fr) + (r0[k1] + r1[k1]) * fr) / 65534 * 6; this.pos += p.rate; for (let b = 0; b < NB; b++) { this.A[b].run(s); const a = this.A[b].bp < 0 ? -this.A[b].bp : this.A[b].bp; this.env[b] += (a - this.env[b]) * ke; } } }
        else { if ((this.k++ & 63) === 0) { this.t += 64 / sr; const V = p.vow, u = this.t / p.vt, a = V[Math.floor(u) % V.length], b = V[(Math.floor(u) + 1) % V.length], w = u - Math.floor(u), ww = w * w * (3 - 2 * w), fa = VOW[a | 0], fb = VOW[b | 0]; for (let q = 0; q < NB; q++) { let g = 0.03; for (let f = 0; f < 3; f++) { const F = fa[f] + (fb[f] - fa[f]) * ww, d = Math.log2(this.fc[q] / F); g += [1, 0.6, 0.3][f] * Math.exp(-d * d * 14); } this.tg[q] = g * 0.35; } } for (let b = 0; b < NB; b++) this.env[b] += (this.tg[b] - this.env[b]) * ke; }
        this.g += (live - this.g) * kg; let c = 0; for (let h = 0; h < nh; h++) { this.ph[h] += p.f0 * H[h] * this.dt[h] / sr; if (this.ph[h] >= 1) this.ph[h] -= 1; c += (2 * this.ph[h] - 1) / (1 + 0.4 * h); } c = c / Math.sqrt(nh) * (1 - p.air) + r.bi() * p.air * 1.2;
        let y = 0; for (let b = 0; b < NB; b++) { this.S[b].run(c); y += this.S[b].bp * this.env[b]; } y *= 1.1 * this.g;
        if (p.crush > 0) { if (--this.hc <= 0) { this.hc = 3; const q = Math.pow(2, p.crush) * 0.5; this.hold = Math.round(y * q) / q; } y = this.hold; }
        x[i] = y; const m = y < 0 ? -y : y; if (m > pk) pk = m; }
      if (this.rel && this.g < 1e-4) this.done = 1; this.lv = pk; } }
  KINDS.vox = Vox;

  // ---------- a tape: what is sent to it comes out worn. A narrow band, a pitch that will not hold still, a soft ceiling, hiss and crackle under it and swelling now and then,
  // the motor's whine, a level that drops out; and a moment of loud snow whenever it is told (burst). p: wow, hiss, whine, on 0..1 (the heads on the tape), drop
  class Tape { constructor(C, id) { const sr = C.sr; this.C = C; this.id = id; this.r = new Dice(C.r.bi() * 2e9); this.in = new Float32Array(128); this.N = 2048; this.d = new Float32Array(this.N); this.w = 0; this.p = { wow: 0.5, hiss: 0.4, whine: 0.3, on: 1, drop: 0.3 }; this.g = 1; this.pos = [0, 0, 0]; this.rf = 3; this.s = C.rec('tape:' + id); this.wp = this.fp = this.mp = 0; this.hp = new Svf().set(170, 0.7, sr); this.lp = new Svf().set(3900, 0.8, sr); this.hs = new Svf().set(2600, 0.6, sr); this.ck = new Svf().set(1900, 2.2, sr); this.bst = 0; this.dr = 1; this.drT = 1; this.sw = 0; this.sw2 = 0; this.cke = 0; this.onS = 0; this.x = new Float32Array(128); this.lv = 0; this.mv = 1; }
    set(m) { if (m.pos) { this.pos = m.pos.slice(); this.mv = 1; } if (m.rf) { this.rf = m.rf; this.mv = 1; } if (m.g !== undefined) this.g = m.g; if (m.p) { Object.assign(this.p, m.p); if (m.p.lp) this.lp.set(m.p.lp, 0.8, this.C.sr); } if (m.burst) this.bst = Math.max(this.bst, m.burst); }
    run(n, E, moved) { const p = this.p, r = this.r, sr = this.C.sr, d = this.d, N = this.N, x = this.x, inp = this.in, base = 0.012 * sr, kd = Math.exp(-1 / (0.005 * sr)); let pk = 0;
      for (let i = 0; i < n; i++) { this.onS += (p.on - this.onS) * 0.0006 * 44100 / sr; const on = this.onS; d[this.w] = inp[i]; inp[i] = 0; this.wp += 0.83 / sr; this.fp += 7.9 / sr; const dl = base * (1 + p.wow * (0.22 * Math.sin(TAU * this.wp) + 0.035 * Math.sin(TAU * this.fp) + 0.3 * (1 - on))), rp = this.w - dl + N * 4, i0 = Math.floor(rp), fr = rp - i0, s = d[i0 % N] * (1 - fr) + d[(i0 + 1) % N] * fr; this.w = (this.w + 1) % N;
        if (r.uni() < p.drop * 0.9 / sr) { this.drT = 0.1 + 0.5 * r.uni(); } this.drT += (1 - this.drT) * 0.0004 * 44100 / sr; this.dr += (this.drT - this.dr) * 0.004 * 44100 / sr;
        this.hp.run(s); this.lp.run(this.hp.hp); let y = Math.tanh(this.lp.lp * 2.2 * this.dr * on) * 0.62; const wn = r.bi(); this.sw2 += (r.bi() - this.sw2) * 0.00012; this.sw += (this.sw2 * 6 - this.sw) * 0.0005; this.hs.run(wn); if (r.uni() < (3 + 14 * this.bst) / sr) this.cke = 0.4 + 0.6 * r.uni(); this.ck.run(wn * this.cke); this.cke *= kd;
        y += (this.hs.bp * 0.5 + this.hs.hp * 0.1) * (p.hiss * (0.13 + 0.12 * clamp(this.sw * 4, -0.6, 2.5)) + this.bst * 0.55) + this.ck.bp * (0.25 * p.hiss + 0.5 * this.bst); this.mp += 143 / sr; if (this.mp >= 1) this.mp -= 1; y += p.whine * 0.012 * (Math.sin(TAU * this.mp) + 0.5 * Math.sin(TAU * this.mp * 3.02)) * (0.4 + 0.6 * on);
        if (this.bst > 0) this.bst = Math.max(0, this.bst - 1 / (0.5 * sr)); y *= this.g; x[i] = y; const a = y < 0 ? -y : y; if (a > pk) pk = a; }
      this.lv = pk; if (this.mv || moved) { E.hear(this.s, this.pos, this.rf, 1.6); this.mv = 0; } E.emit(this.s, x, n); } }

  // ---------- chitter: something amphibious, breathing hard through a wet throat (the two by the quarry pool). The flap in its throat claps shut many times a breath: each clap is one short wide knock,
  // heard through two hollows that move as the jaw does, with a thud of the neck under it; now and then it claps twice; water in the throat bubbles after it; and the breath itself comes in rags between the
  // claps. Breaths go out in runs that quicken toward their end, and in again with a gurgle. p: rate (claps a second at the height of a run), push 0..1 (how hard it breathes), idle 0..1 (how long it waits
  // between breaths), size (1 is large). hit { v }: a hand coming down knocks a breath out of it
  class Chitter { constructor(C) { this.C = C; const r = this.r = new Dice(C.r.bi() * 2e9), sr = C.sr; this.p = { rate: 12, push: 0.4, idle: 0.6, size: 1 }; this.f1 = new Svf(); this.f2 = new Svf(); this.f3 = new Svf(); this.bd = new Svf(); this.br = new Svf(); this.b2 = new Svf(); this.sq = new Svf(); this.dc = new Svf().set(70, 0.7, sr); this.bub = new Bubbles(10, sr); this.R = 12; this.pu = 0.4; this.dir = 0; this.u = 0; this.len = 0.5; this.gap = 0.3 * r.uni(); this.nx = 0; this.ex = 0; this.nz = 0; this.nzk = 0; this.tw = 0; this.ta = 0; this.rag = 0; this.th = 0; this.jaw = 0.5; this.jT = 0.5; this.sqe = 0; this.c = 0; this.claps = 0; this.n = 0; }
    set(p) { Object.assign(this.p, p); }
    hit(q) { const v = q.v === undefined ? 0.6 : q.v; this.kick = v; }
    state() { return { rate: +this.R.toFixed(1), claps: this.claps, out: this.dir }; }
    clap(a) { const r = this.r, sr = this.C.sr; this.claps++; this.ex = a * (0.75 + 0.5 * r.uni()); this.nz = a * (0.5 + 0.5 * r.uni()); this.nzk = Math.exp(-1 / ((0.0012 + 0.0016 * r.uni()) * sr)); this.rag = Math.min(1.3, this.rag * 0.3 + a); this.th = a; if (r.uni() < 0.34) { this.tw = (0.0042 + 0.0050 * r.uni()) * sr; this.ta = a * (0.35 + 0.3 * r.uni()); }
      if (r.uni() < 0.42 * a + 0.12) this.bub.add((420 + 1500 * r.uni() * r.uni()) / this.p.size, (0.10 + 0.22 * r.uni()) * a, 0.012 + 0.026 * r.uni(), 1); if (r.uni() < 0.30) this.sqe = a * (0.3 + 0.5 * r.uni()); this.jT = 0.2 + 0.8 * r.uni(); }
    tick(x, n) { const p = this.p, r = this.r, sr = this.C.sr, z = p.size, ks = n / sr; this.R += (p.rate - this.R) * Math.min(1, ks * 3.5); this.pu += (p.push - this.pu) * Math.min(1, ks * 4); const R = this.R, pu = this.pu, kr = Math.exp(-1 / (sr * Math.max(0.006, 0.55 / Math.max(6, R)))), kt = Math.exp(-1 / (0.011 * sr)), ksq = Math.exp(-1 / (0.007 * sr));
      if (this.kick) { if (this.dir !== 1) { this.dir = 1; this.u = 0.25; this.len = 0.22 + 0.10 * r.uni(); this.gap = 0; } this.clap(0.5 + 0.6 * this.kick); this.bub.add((190 + 160 * r.uni()) / z, 0.4 * this.kick, 0.05, 1); this.kick = 0; }
      this.jaw += (this.jT - this.jaw) * Math.min(1, ks * 28); const open = this.jaw * (0.6 + 0.6 * pu), F1 = (520 + 340 * open) / z, F2 = (1060 + 420 * open) / z; this.f1.set(F1, 9, sr); this.f2.set(F2, 11, sr); this.f3.set(2700 / z, 5, sr); this.bd.set((150 + 70 * this.dir) / z, 2.6, sr); this.br.set((this.dir > 0 ? 620 : 430) / z, 1.6, sr); this.b2.set((this.dir > 0 ? 1750 : 1250) / z, 1.8, sr); this.sq.set(4300, 1.4, sr);
      for (let i = 0; i < n; i++) { let fl = 0;
        if (this.gap > 0) { this.gap -= 1 / sr; if (this.gap <= 0) { this.dir = this.dir > 0 ? -1 : 1; this.u = 0; const k = 1 / (1 + R / 16); this.len = this.dir > 0 ? (0.45 + 1.1 * k) * (0.8 + 0.4 * r.uni()) : (0.14 + 0.4 * k) * (0.8 + 0.4 * r.uni()); this.nx = 0; } }
        else { this.u += 1 / (this.len * sr); const u = this.u; if (u >= 1) { this.gap = this.dir > 0 ? 0.02 + 0.10 * r.uni() / (1 + R / 20) : (0.02 + p.idle * (1.2 + 2.6 * r.uni())); this.lastDir = this.dir; } else { fl = Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.02)) ** 0.6; if (this.dir > 0) { this.nx -= R * (0.55 + 0.75 * u * u + 0.25 * pu) / sr; if (this.nx <= 0) { this.nx += 1 + 0.42 * (r.uni() - 0.5) + (r.uni() < 0.05 ? 1.2 : 0); this.clap((0.45 + 0.55 * fl) * (0.45 + 0.65 * pu)); } } else if (r.uni() < (5 + 0.5 * R) / sr) { this.bub.add((240 + 420 * r.uni() + 260 * u) / z, 0.10 + 0.16 * pu * r.uni(), 0.03 + 0.03 * r.uni(), 1); if (r.uni() < 0.35) this.clap(0.16 + 0.15 * pu); } } }
        if (this.tw > 0 && --this.tw <= 0) { this.ex += this.ta; this.nz = Math.max(this.nz, this.ta * 0.7); }
        const w = r.bi(); this.nz *= this.nzk; const e = this.ex * 3.2 + w * this.nz * 1.1; this.ex = 0; this.rag *= kr; this.th *= kt; this.sqe *= ksq; this.f1.run(e); this.f2.run(e); this.f3.run(e); this.bd.run(e * 0.8 + w * this.th * 0.16); const rag = fl * (0.10 + 0.9 * this.rag) * (0.25 + 0.75 * pu); this.br.run(w * rag); this.b2.run(w * rag); this.sq.run(w * this.sqe);
        let y = this.f1.bp * 0.95 + this.f2.bp * 0.80 + this.f3.bp * 0.20 + this.bd.bp * 1.6 + this.br.bp * 0.42 + this.b2.bp * 0.14 + this.sq.bp * 0.10 + this.bub.run() * 0.55; this.dc.run(y); y = this.dc.hp; x[i] = Math.tanh(y * 1.5) * 0.62; } } }
  KINDS.chitter = Chitter;

  // ---------- dread: a voice worked out elsewhere (core/dreadwork.js) and handed over in pieces, left here and right in dreadright, or both in one place (dreadone). hit { L, R, done } one more piece   { go } begin   { hush } let it go in half a second
  class DreadL { constructor(C, m) { this.sr = C.sr; this.q = []; this.at = 0; this.go = 0; this.f = 1; this.out = 0; this.full = 0; this.dry = 0; this.one = m.kind === 'dreadone'; this.B = new Float32Array(128); if (!this.one) C.dreadB = this.B; }
    hit(p) { if (p.L) this.q.push([p.L, p.R]); if (p.done) this.full = 1; if (p.go) this.go = 1; if (p.hush) this.out = 1; }
    tick(x, n) { const B = this.B; for (let i = 0; i < n; i++) { const c = this.go ? this.q[0] : undefined; if (!c || this.f <= 0) { x[i] = B[i] = 0; continue; } if (this.out) this.f = Math.max(0, this.f - 2 / this.sr); x[i] = c[0][this.at] * this.f; B[i] = c[1][this.at] * this.f; if (++this.at >= c[0].length) { this.at = 0; this.q.shift(); } } if (this.one) for (let i = 0; i < n; i++) x[i] = (x[i] + B[i]) * 0.6; if (this.f <= 0) this.q.length = 0; else if (this.go && !this.q.length && !this.full) this.dry++; }
    state() { let s = -this.at; for (const c of this.q) s += c[0].length; return { left: +(Math.max(0, s) / this.sr).toFixed(2), go: this.go, over: this.go && (this.f <= 0 || (this.full && !this.q.length)) ? 1 : 0, dry: this.dry }; } }
  class DreadR { constructor(C) { this.C = C; } hit() {} tick(x, n) { const b = this.C.dreadB; for (let i = 0; i < n; i++) x[i] = b ? b[i] : 0; } }
  KINDS.dread = KINDS.dreadone = DreadL; KINDS.dreadright = DreadR;

  const SHARP = { glace: 1, crust: 1, chirp: 1, clatter: 1, echo: 1, groan: 1 };
  class Cold {
    constructor(E) { this.E = E; this.sr = E.sr; this.r = new Dice(0x51C0FFE); this.v = new Map(); this.x = new Float32Array(128); this.n = 0; this.ear = this.mic = this.wal = null; this.bus = new Map(); }
    rec(id) { return { k: 1, key: 'cold:' + id, rb: new Float32Array(128), ri: new Float32Array(32), wi: 0, zl: 0, zr: 0, ze: 0, zm: 0, cl: undefined, cr: 0, gp: 0 }; }
    // a blow of the first engine sent to a tape
    feed(id, x, n) { const b = this.bus.get(id); if (!b) return false; const d = b.in; for (let i = 0; i < n; i++) d[i] += x[i]; return true; }
    msg(m) { const id = m.id === undefined ? m.kind : m.id; let o = this.v.get(id);
      switch (m.op) {
        case 'on': { if (o && m.kind && o.kind !== m.kind) { this.v.delete(id); o = null; } if (!o) { const K = KINDS[m.kind]; if (!K) return; if (this.v.size >= 32) for (const [k, q] of this.v) if (!/^(knot|hood|heart)/.test(q.kind)) { this.v.delete(k); break; }   /* never more than thirty-two at once: the oldest gives way (there was no limit, and each costs one to three hundredths of a processor) */ o = { id, kind: m.kind, v: new K(this, m), s: this.rec(id), g: 0, gT: 1, die: 0, mv: 1, pos: [0, 0, 0], rf: 5, pw: 1.6, lv: 0, bus: null }; this.v.set(id, o); if (m.g !== undefined && (m.sharp || SHARP[m.kind])) o.g = m.g; } o.die = 0; this.put(o, m); if (o.v.set) o.v.set(m.p || {}); if (m.hit && o.v.hit) o.v.hit(m.hit); break; }
        case 'set': if (o) { this.put(o, m); if (m.p && o.v.set) o.v.set(m.p); } break;
        case 'hit': if (o && o.v.hit) o.v.hit(m.p || {}); break;
        case 'off': if (o) { if (o.v.off) o.v.off(); else { o.rel = Math.max(0.005, m.t === undefined ? 0.15 : m.t); o.die = 1; } } break;
        case 'kill': if (m.id === undefined && !m.kind) { this.v.clear(); this.bus.clear(); } else { this.v.delete(id); this.bus.delete(id); } break;
        case 'bus': { let b = this.bus.get(m.id); if (!b) { b = new Tape(this, m.id); this.bus.set(m.id, b); } b.set(m); break; }
        case 'ask': return { type: 'reply', rid: m.rid, data: { n: this.v.size, list: [...this.v.values()].map(q => ({ id: q.id, kind: q.kind, g: +q.g.toFixed(4), lv: +q.lv.toFixed(5), pos: q.pos, st: q.v.state ? q.v.state() : undefined })), bus: [...this.bus.values()].map(b => ({ id: b.id, lv: +b.lv.toFixed(5), on: +b.onS.toFixed(3) })) } };
      } }
    put(o, m) { if (m.pos) { o.pos = [m.pos[0], m.pos[1], m.pos[2]]; o.mv = 1; } if (m.rf) { o.rf = m.rf; o.mv = 1; } if (m.pw) { o.pw = m.pw; o.mv = 1; } if (m.g !== undefined) o.gT = m.g; if (m.own !== undefined) { o.s.own = m.own; o.dry = m.own; o.mv = 1; } if (m.bus !== undefined) o.bus = m.bus; }
    run(n) { const E = this.E, x = this.x, moved = this.ear !== E.ear.p || this.mic !== E.mic.p || this.wal !== E.walls || (this.n++ & 31) === 0; this.ear = E.ear.p; this.mic = E.mic.p; this.wal = E.walls; const kg = 1 - Math.exp(-1 / (0.03 * this.sr));
      for (const o of this.v.values()) { o.v.tick(x, n); let g = o.g, pk = 0; const gT = o.die ? 0 : o.gT, k = o.die ? 1 - Math.exp(-1 / (o.rel * 0.35 * this.sr)) : kg;
        for (let i = 0; i < n; i++) { g += (gT - g) * k; let y = x[i] * g; if (!(y > -8 && y < 8)) y = 0; x[i] = y; if (y > pk) pk = y; else if (-y > pk) pk = -y; } o.g = g; o.lv = pk > o.lv ? pk : o.lv * 0.9 + pk * 0.1;
        const b = o.bus !== null && o.bus !== undefined ? this.bus.get(o.bus) : null; if (b) { const d = b.in; for (let i = 0; i < n; i++) d[i] += x[i]; } else { if (o.mv || moved) { E.hear(o.s, o.pos, o.rf, o.pw); if (o.dry) { o.s.es = 0; o.s.gp = 0; if (o.s.hh) { const T = o.s.hh.t; T[11] = T[12] = T[17] = 0; } } o.mv = 0; } if (o.dry) E.ownEar(o.s, x, n); else E.emit(o.s, x, n); }
        if ((o.die && g < 1e-4) || o.v.done) this.v.delete(o.id); }
      for (const b of this.bus.values()) b.run(n, E, moved); }
  }
  Cold.KINDS = KINDS; Cold.Svf = Svf; Cold.Dice = Dice;
  root.FallowCold = Cold;
})(typeof globalThis !== 'undefined' ? globalThis : self);
