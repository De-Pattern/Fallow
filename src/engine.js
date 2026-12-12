// FALLOW sound engine. One class, sample by sample, no samples on disk: every sound is made here.
// Everything that rings is a bank of modes (a "resonator") chosen by material and size, and everything that makes it ring is an
// "exciter": a strike, a scrape, a bow, breath, rain, wind. Recordings of the result become tapes, and tapes become loops and grain clouds.
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, NV = 30, NM = 10, NT = 8, TAPE_S = 20, LOOP_S = 40;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  // f: Hz of the lowest mode at size 1 (about 30 cm). r: mode ratios ('s' stiff string, 'h' open tube, 'o' stopped tube).
  // t: seconds the lowest mode rings. hd: how much faster the upper modes die. sp: how pitch falls with size. nz: noise in the contact.
  const MATS = {
    wood: { f: 380, r: [1, 2.76, 5.4, 8.93, 13.34, 18.6], t: 0.3, hd: 0.9, sp: 1.6, nz: 0.5 },
    bone: { f: 640, r: [1, 2.58, 4.87, 7.72, 11.1, 15.2], t: 0.42, hd: 0.55, sp: 1.5, nz: 0.7 },
    antler: { f: 520, r: [1, 2.21, 3.9, 6.3, 8.8, 12.4], t: 0.5, hd: 0.5, sp: 1.4, nz: 0.6 },
    metal: { f: 190, r: [1, 1.47, 2.09, 2.56, 3.14, 3.89, 4.61, 5.37, 6.2, 7.31], t: 3.4, hd: 0.12, sp: 1.2, nz: 0.9 },
    pipe: { f: 520, r: [1, 2.76, 5.4, 8.93, 13.34, 18.64, 24.8], t: 4.5, hd: 0.1, sp: 2, nz: 1 },
    tine: { f: 250, r: [1, 6.27, 17.55, 34.4], t: 2.4, hd: 0.08, sp: 2, nz: 0.5 },
    drum: { f: 92, r: [1, 1.59, 2.14, 2.3, 2.65, 2.92, 3.5, 4.06, 4.6, 5.1], t: 1.5, hd: 0.3, sp: 1, nz: 0.8 },
    chain: { f: 1400, r: [1, 1.31, 1.72, 2.2, 2.71, 3.33, 4.1, 5.2], t: 0.5, hd: 0.2, sp: 0.8, nz: 1 },
    glass: { f: 900, r: [1, 2.32, 4.25, 6.63, 9.38], t: 1.7, hd: 0.2, sp: 1.3, nz: 0.9 },
    stone: { f: 700, r: [1, 1.83, 2.9, 3.71, 5.13], t: 0.09, hd: 0.6, sp: 1, nz: 0.8 },
    clay: { f: 470, r: [1, 2.1, 3.45, 5.2, 7.1], t: 0.5, hd: 0.5, sp: 1.2, nz: 0.6 },
    skin: { f: 140, r: [1, 1.59, 2.14, 2.3, 2.65, 2.92, 3.16, 3.5], t: 0.45, hd: 0.5, sp: 1, nz: 0.4 },
    sinew: { f: 170, r: 's', B: 0.0009, t: 1.4, hd: 0.22, sp: 1, nz: 0.3 },
    tendon: { f: 96, r: 's', B: 0.004, t: 0.8, hd: 0.4, sp: 1, nz: 0.3 },
    wire: { f: 220, r: 's', B: 0.0002, t: 5, hd: 0.07, sp: 1, nz: 0.4 },
    air: { f: 290, r: 'h', t: 0.1, hd: 0.25, sp: 1, nz: 1 },
    airc: { f: 150, r: 'o', t: 0.12, hd: 0.3, sp: 1, nz: 1 },
    flesh: { f: 68, r: [1, 1.7, 2.9], t: 0.06, hd: 1, sp: 0.7, nz: 0.2 },
    chitin: { f: 330, r: [1, 1.414, 2.236, 2.828, 3.606, 4.472, 5.099, 6.403], t: 2.6, hd: 0.16, sp: 1.3, nz: 0.6 },
    earth: { f: 55, r: [1, 2.3], t: 0.04, hd: 1, sp: 0.5, nz: 0.9 }
  };
  class Rng { constructor(s) { this.s = (s >>> 0) || 1; } next() { let x = this.s; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; this.s = x; return x / 4294967296; } }
  class Svf { constructor() { this.a = 0; this.b = 0; this.g = 0.1; this.k = 1; } set(f, q, sr) { this.g = Math.tan(Math.PI * clamp(f, 15, sr * 0.45) / sr); this.k = 1 / q; }
    bp(x) { const g = this.g, h = 1 / (1 + g * (g + this.k)), v1 = h * (this.a + g * (x - this.b)), v2 = this.b + g * v1; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; return v1 * this.k; }
    lp(x) { const g = this.g, h = 1 / (1 + g * (g + this.k)), v1 = h * (this.a + g * (x - this.b)), v2 = this.b + g * v1; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; return v2; } }

  class Voice {
    constructor() { this.a1 = new Float64Array(NM); this.a2 = new Float64Array(NM); this.gi = new Float64Array(NM); this.y1 = new Float64Array(NM); this.y2 = new Float64Array(NM); this.bf = [new Svf(), new Svf(), new Svf()]; this.reset(); }
    reset() { this.key = null; this.on = 0; this.n = 0; this.y1.fill(0); this.y2.fill(0); this.se = 0; this.sl = 0; this.sd = 0.9; this.sc = 0.5; this.nz = 0.5; this.ex = 0; this.at = 0; this.am = 0; this.hold = 0; this.ph = 0; this.pe = 0; this.f0 = 200; this.ks = 0.01; this.harm = 0;
      this.bm = 0; this.gl = 0.5; this.gr = 0.5; this.g = 1; this.snd = 0.2; this.lc = 1; this.lpz = 0; this.last = 0; this.area = 1; this.age = 0; this.en = 0; this.wsus = 2; this.br = 0; }
  }

  class Engine {
    constructor(sr, seed) {
      this.sr = sr; this.rng = new Rng(seed || 20261212); this.v = []; for (let i = 0; i < NV; i++) this.v.push(new Voice()); this.keys = new Map(); this.insts = new Map();
      this.env = { rain: 0.5, wind: 0.3, snow: 0, fire: 0, firePan: 0, fireG: 0, hum: 0, humPan: 0, water: 0, waterPan: 0, size: 0.3, damp: 0.4, wet: 0.25, indoor: 0, night: 0 };
      this.es = Object.assign({}, this.env); this.gust = 0; this.gt = 0; this.wf = [new Svf(), new Svf(), new Svf()]; this.rf = [new Svf(), new Svf()]; this.ff = new Svf(); this.rl = 0; this.rr = 0; this.dr = []; for (let i = 0; i < 10; i++) this.dr.push({ e: 0, d: 0.99, f: new Svf(), p: 0 });
      this.bub = []; for (let i = 0; i < 8; i++) this.bub.push({ e: 0, ph: 0, f: 0, up: 0, d: 0.999, gl: 0.5, gr: 0.5 }); this.humPh = 0; this.th = 0; this.thl = 0;
      this.tapes = []; for (let i = 0; i < NT; i++) this.tapes.push({ buf: new Float32Array(Math.floor(sr * TAPE_S)), len: 0, gen: 0 }); this.recSlot = -1; this.recPeak = 0;
      this.tp = []; for (let i = 0; i < 4; i++) this.tp.push({ on: 0, slot: 0, pos: 0, rate: 1, loop: 0, g: 1, gl: 0.5, gr: 0.5 });
      this.clouds = []; for (let i = 0; i < 4; i++) this.clouds.push({ on: 0, slot: 0, dens: 12, dur: 0.08, pos: 0.5, spread: 0.3, pitch: 1, pscat: 0.2, g: 0.8, pan: 0, width: 0.8 });
      this.grains = []; for (let i = 0; i < 48; i++) this.grains.push({ on: 0, slot: 0, pos: 0, rate: 1, len: 0, i: 0, a: 0, gl: 0, gr: 0 });
      this.loops = []; for (let i = 0; i < 4; i++) this.loops.push({ buf: new Float32Array(Math.floor(sr * LOOP_S)), len: 0, pos: 0, st: 0, rate: 1, rev: 0, lvl: 0.8, pan: (i - 1.5) * 0.4, pk: 0, gen: 0 });
      this.birds = []; for (let i = 0; i < 5; i++) this.birds.push({ on: 0, syl: [], si: 0, t: 0, ph: 0, mp: 0, ap: 0, gl: 0, gr: 0, g: 0, kind: 0, tpos: 0 });
      this.cre = []; for (let i = 0; i < 3; i++) this.cre.push({ on: 0, t: 0, dur: 1, ph: 0, f0: 90, f1: 70, sub: 0, br: 0.1, fa: [new Svf(), new Svf(), new Svf()], va: [600, 1000, 2400], vb: [300, 800, 2200], gl: 0, gr: 0, g: 0, k: 0, vib: 0, jit: 0 });
      this.ly = { on: 0, n: 0, f: new Float64Array(8), hold: new Float64Array(8), env: new Float64Array(8), ph: new Float64Array(8), o: new Float64Array(8), fm: 0.2, cross: 0.1, drive: 1, dmix: 0.3, dt: 0.31, dfb: 0.5, dmod: 0.2, gl: 0.5, gr: 0.5, g: 0, dl: new Float32Array(sr * 2 | 0), dw: 0, lf: 0, lp: 0 };
      // reverb: eight delay lines mixed by a Householder matrix
      this.rvl = [1423, 1637, 1877, 2053, 2281, 2543, 2797, 3041].map(n => new Float32Array(Math.floor(n * sr / 44100 * 2.2) + 8)); this.rvi = new Int32Array(8); this.rvz = new Float64Array(8); this.rvn = new Int32Array(8);
      this.seq = { on: 0, bpm: 84, swing: 0, t: 0, step: 0, lanes: [] }; this.ghosts = []; this.bL = new Float32Array(128); this.bR = new Float32Array(128); this.bS = new Float32Array(128);
      this.peak = 0; this.frame = 0; this.out = null; this.last = 0; this.ev = []; this.hits = 0;
    }
    // ---------- resonators
    tune(v, d) {
      const sr = this.sr, m = MATS[d.mat] || MATS.wood, f0 = clamp(m.f * (d.tune || 1) / Math.pow(d.size || 1, m.sp), 18, 9000), ring = m.t * (d.ring || 1) * (0.6 + 0.4 * (d.size || 1)); let n = 0, r1 = 0.999;
      const R = m.r === 's' || m.r === 'h' || m.r === 'o' ? null : m.r; v.harm = R ? 0 : 1;
      for (let k = 0; k < NM; k++) { let ratio; if (R) { if (k >= R.length) break; ratio = R[k]; } else if (m.r === 's') ratio = (k + 1) * Math.sqrt(1 + (m.B || 0) * (k + 1) * (k + 1)); else if (m.r === 'h') ratio = k + 1; else ratio = 2 * k + 1;
        const f = f0 * ratio * (1 + (d.det || 0) * (this.rng.next() - 0.5) * 0.02); if (f > sr * 0.45) break; const t = ring / (1 + m.hd * (ratio - 1)), r = Math.exp(-6.91 / (Math.max(0.01, t) * sr)), w = TAU * f / sr; if (k === 0) r1 = r;
        let g = 1 / (1 + 0.55 * k); if (m.r === 's') g *= Math.abs(Math.sin((k + 1) * Math.PI * (d.pluck || 0.23))) + 0.08; v.a1[n] = 2 * r * Math.cos(w); v.a2[n] = r * r; v.gi[n] = g * Math.sin(w); n++; }
      v.n = n; v.f0 = f0; v.ks = (1 - r1) * 9; v.nz = m.nz; v.area = d.area || 1; v.wsus = d.wsus || (v.harm ? 3 : 2);
      if (d.body) { const b = MATS[d.body] || MATS.wood, bf = b.f / Math.pow(d.bsize || 1, b.sp); for (let k = 0; k < 3; k++) v.bf[k].set(bf * (Array.isArray(b.r) ? b.r[k] || (k + 1) : k + 1), 3 + b.t * 6, sr); v.bm = d.bmix === undefined ? 0.55 : d.bmix; } else v.bm = 0;
    }
    place(v, pan, dist) { const d = Math.max(0, dist || 0), g = 1 / (1 + Math.pow(d / 5, 1.6)), p = clamp(pan || 0, -1, 1) * (d < 0.5 ? d * 2 : 1), a = (p + 1) * Math.PI / 4; v.gl = Math.cos(a); v.gr = Math.sin(a); v.g = g; v.snd = 0.12 + 0.6 * d / (d + 14); v.lc = clamp(1 - Math.exp(-TAU * (15000 / (1 + d / 10)) / this.sr), 0.02, 1); }
    voice(key, d) {
      let i = this.keys.get(key); if (i !== undefined && this.v[i].key === key) { const v = this.v[i]; if (d && d.retune) this.tune(v, d); return v; }
      let best = -1, be = 1e9; for (let k = 0; k < NV; k++) { const v = this.v[k]; if (!v.on) { best = k; break; } const e = v.en + (v.ex ? 10 : 0); if (e < be) { be = e; best = k; } }
      const v = this.v[best]; if (v.key !== null) this.keys.delete(v.key); v.reset(); v.key = key; v.on = 1; this.keys.set(key, best); this.tune(v, d); return v;
    }
    // d: {mat,size,tune,body,bsize,pan,dist}; hard 0..1 (felt..steel), vel 0..1
    strike(key, d, vel, hard) { this.hits++; const v = this.voice(key, d); this.place(v, d.pan, d.dist); const h = clamp(hard === undefined ? 0.6 : hard, 0, 1); v.se += clamp(vel, 0, 1.5) * (0.6 + 0.8 * h) * 0.14 * clamp(Math.sqrt(v.f0 / 500), 0.3, 1); v.sd = Math.exp(-1 / (this.sr * (0.0004 + (1 - h) * (1 - h) * 0.006))); v.sc = clamp(0.03 + h * h * 0.9, 0.02, 1); v.age = 0; return v; }
    // kind: 1 scrape, 2 bow, 3 breath, 4 rain falls on it, 5 wind plays it. amt 0 stops it.
    sustain(key, d, kind, amt, hold) { if (amt <= 0) { const i = this.keys.get(key); if (i !== undefined) { this.v[i].at = 0; if (kind >= 4) this.v[i].ex = 0; } return; } const v = this.voice(key, d); this.place(v, d.pan, d.dist); v.ex = kind; v.at = clamp(amt, 0, 1.5); v.hold = hold ? Math.floor(hold * this.sr) : 0; return v; }
    runVoice(v, n) {
      const L = this.bL, R = this.bR, S = this.bS, rng = this.rng, sr = this.sr, a1 = v.a1, a2 = v.a2, gi = v.gi, y1 = v.y1, y2 = v.y2, nm = v.n, gl = v.gl * v.g, gr = v.gr * v.g, snd = v.snd * v.g, gust = this.gust, rainRate = this.es.rain * this.es.rain * (1 - this.es.indoor) * v.area * 26 / sr; let en = 0;
      for (let i = 0; i < n; i++) {
        let x = 0;
        if (v.se > 1e-6 || v.sl > 1e-7 || v.sl < -1e-7) { const e = v.se * ((1 - v.nz) + v.nz * (rng.next() * 2 - 1)); v.se *= v.sd; v.sl += (e - v.sl) * v.sc; x = v.sl; }
        if (v.ex) {
          if (v.hold > 0 && --v.hold === 0) v.at = 0; v.am += (v.at - v.am) * 0.0006; const am = v.am; if (am < 1e-4 && v.at === 0) { if (v.ex < 4) v.ex = 0; v.am = 0; }
          else if (v.ex === 1) { v.ph += (18 + am * 190) * (0.6 + 0.8 * rng.next()) / sr; if (v.ph >= 1) { v.ph -= 1; v.pe = 0.3 + rng.next(); } v.pe *= 0.9965; x += (rng.next() * 2 - 1) * (v.pe + 0.12) * am * 0.16 * Math.max(v.ks * 6, 0.05); }
          else if (v.ex === 2) { v.ph += v.f0 / sr; if (v.ph >= 1) v.ph -= 1; v.pe += ((rng.next() - 0.5) - v.pe) * 0.002; const fr = 0.75 + v.pe * 1.2; x += am * fr * v.ks * (v.harm ? (2 * v.ph - 1) * 0.3 + (rng.next() - 0.5) * 0.12 : (2 * v.ph - 1) * 0.2 + (rng.next() - 0.5) * 1.1); }
          else if (v.ex === 3) { v.br += ((rng.next() * 2 - 1) - v.br) * 0.25; x += am * v.ks * (v.br * (0.8 + 2.5 * Math.max(-1, Math.min(1, v.last * 6))) + 0.15 * Math.tanh(v.last * 8)) * 0.8; }
          else if (v.ex === 4) { if (rng.next() < rainRate * am) v.se += 0.01 + 0.05 * rng.next() * rng.next(), v.sd = 0.9, v.sc = 0.7; }
          else if (v.ex === 5) { const w = am * gust * gust; if (v.wsus === 3) { v.br += ((rng.next() * 2 - 1) - v.br) * 0.25; x += w * v.ks * v.br * (0.8 + 2 * Math.max(-1, Math.min(1, v.last * 6))); } else { v.ph += v.f0 / sr; if (v.ph >= 1) v.ph -= 1; x += w * v.ks * ((2 * v.ph - 1) * 0.3 + (rng.next() - 0.5) * 0.9); } }
        }
        let s = 0; for (let k = 0; k < nm; k++) { const y = a1[k] * y1[k] - a2[k] * y2[k] + x * gi[k]; y2[k] = y1[k]; y1[k] = y; s += y; }
        v.last = s; if (v.bm > 0) s = s * (1 - v.bm) + v.bm * 1.6 * (v.bf[0].bp(s) + v.bf[1].bp(s) * 0.7 + v.bf[2].bp(s) * 0.5);
        v.lpz += (s - v.lpz) * v.lc; s = v.lpz; en += s * s; L[i] += s * gl; R[i] += s * gr; S[i] += s * snd;
      }
      v.en = Math.sqrt(en / n); v.age += n; if (v.en < 2e-5 && !v.ex && v.se < 1e-6 && v.age > 2000) { this.keys.delete(v.key); v.on = 0; v.key = null; }
    }
    // ---------- instruments, the sequencer and the ghosts
    play(id, vel, pm) { const d = this.insts.get(id); if (!d) return; const key = pm && pm !== 1 ? id + '*' + pm : id, dd = pm && pm !== 1 ? Object.assign({}, d, { tune: (d.tune || 1) * pm }) : d;
      if (d.exc === 'bow') this.sustain(key, dd, 2, 0.35 + vel * 0.6, 0.25 + vel * 0.9); else if (d.exc === 'blow') this.sustain(key, dd, 3, 0.4 + vel * 0.6, 0.2 + vel * 0.7); else if (d.exc === 'scrape') this.sustain(key, dd, 1, 0.3 + vel * 0.7, 0.12 + vel * 0.3);
      else if (d.exc === 'drone') { for (let k = 0; k < this.ly.n; k++) if (this.rng.next() < 0.5) this.ly.env[k] = Math.max(this.ly.env[k], vel); } else this.strike(key, dd, vel, d.hard === undefined ? 0.6 : d.hard); }
    tick(n) {
      const q = this.seq, sr = this.sr, rng = this.rng;
      if (q.on) { const spb = sr * 60 / q.bpm / 4; q.t += n; const due = spb * (q.step % 2 ? 1 - q.swing * 0.4 : 1 + q.swing * 0.4); if (q.t >= due) { q.t -= due; q.step++; for (const ln of q.lanes) { const len = ln.len || 16, s = ln.steps[(q.step - 1) % len]; if (s && rng.next() < (ln.prob === undefined ? 1 : ln.prob)) this.play(ln.id, s === 2 ? 1 : 0.55 + 0.1 * rng.next(), ln.pm && ln.pm[(q.step - 1) % len] || 1); } } }
      // a ghost plays in breaths: long waits, then small flurries of touches that get softer
      for (const g of this.ghosts) { if (!g.on) continue; g.t -= n / sr; if (g.t <= 0) { const breath = 0.55 + 0.45 * Math.sin(this.frame / sr * 0.07 * (1 + g.ph) + g.ph * 6);
          if (g.fl > 0) { g.fl--; g.v *= 0.72; g.t = 0.03 + 0.14 * rng.next() * (1.2 - g.irr); } else { g.v = 0.35 + 0.65 * rng.next(); g.t = -Math.log(1 - rng.next() * 0.999) / Math.max(0.02, g.dens * breath) * (1 - g.irr * 0.5) + (1 - g.irr) * 0.2; if (rng.next() < 0.15 + 0.4 * g.irr) g.fl = 1 + Math.floor(rng.next() * 5); }
          const set = [1, 1, 1, 1.5, 0.5, 2, 1.125, 1.2, 0.75]; this.play(g.id, g.v, rng.next() < g.wander ? set[Math.floor(rng.next() * set.length)] : 1); } }
    }
    // ---------- birds, after Farnell: a carrier whose pitch and loudness are drawn per syllable, frequency-modulated by a second oscillator
    bird(kind, seed, pan, dist) { const b = this.birds.find(x => !x.on) || this.birds[0], r = new Rng(seed || (this.rng.next() * 1e9) | 0), syl = [], n = kind === 2 ? 6 + (r.next() * 9 | 0) : 3 + (r.next() * 6 | 0), base = kind === 1 ? 700 + r.next() * 500 : 1800 + r.next() * 2600;
      for (let i = 0; i < n; i++) { const t = r.next(), rep = kind === 2 && t < 0.25; syl.push({ dur: kind === 1 ? 0.12 + r.next() * 0.25 : 0.04 + r.next() * r.next() * 0.3, gap: 0.02 + r.next() * 0.16, f0: base * (0.6 + r.next()), f1: base * (0.4 + r.next() * 1.4), drop: r.next() < 0.22 ? 0.5 : 1, mr: [0.5, 1.41, 2, 3.07, 0.251][(r.next() * 5) | 0], mi: kind === 1 ? 3 + r.next() * 5 : r.next() * r.next() * 4, am: r.next() < 0.35 ? 25 + r.next() * 70 : 0, click: rep ? 1 : 0, mimic: kind === 2 && t > 0.7 ? 1 : 0, rate: 1.4 + r.next() * 1.8 }); }
      b.on = 1; b.syl = syl; b.si = 0; b.t = 0; b.kind = kind; b.tpos = r.next(); const a = (clamp(pan || 0, -1, 1) + 1) * Math.PI / 4, g = 0.5 / (1 + Math.pow((dist || 0) / 9, 1.4)); b.gl = Math.cos(a) * g; b.gr = Math.sin(a) * g; b.snd = 0.3; }
    runBirds(n) { const sr = this.sr, L = this.bL, R = this.bR, S = this.bS, tape = this.tapes[this.mimic | 0];
      for (const b of this.birds) { if (!b.on) continue; for (let i = 0; i < n; i++) { const s = b.syl[b.si]; if (!s) { b.on = 0; break; } const u = b.t / s.dur; let y = 0;
          if (u < 1) { const env = Math.sin(Math.PI * Math.min(1, u)) ** 0.7; if (s.mimic && tape.len > 2000) { const p = (b.tpos * tape.len + b.t * sr * s.rate) % tape.len; y = tape.buf[p | 0] * env * 3; }
            else { let f = s.f0 + (s.f1 - s.f0) * u * u; if (u > 0.6) f *= s.drop; if (s.click) f *= 1 + 0.5 * Math.sin(b.t * 180); b.mp += TAU * f * s.mr / sr; b.ph += TAU * f / sr + Math.sin(b.mp) * s.mi * f / sr * 0.9; y = Math.sin(b.ph) * env * (s.am ? 0.5 + 0.5 * Math.sin(b.t * TAU * s.am) : 1) * 0.35; } }
          b.t += 1 / sr; if (b.t > s.dur + s.gap) { b.t = 0; b.si++; } L[i] += y * b.gl; R[i] += y * b.gr; S[i] += y * (b.gl + b.gr) * 0.4; } } }
    // ---------- throats: a pulse train through three moving formants. sub drops every second pulse, which is what makes it sound wrong.
    creature(o) { const c = this.cre.find(x => !x.on) || this.cre[0]; Object.assign(c, { on: 1, t: 0, dur: o.dur || 1.5, f0: o.f0 || 90, f1: o.f1 || 70, sub: o.sub || 0, br: o.br === undefined ? 0.1 : o.br, va: o.va || [600, 1000, 2400], vb: o.vb || [300, 800, 2200], k: 0, vib: o.vib || 0, jit: o.jit || 0.01 }); const a = (clamp(o.pan || 0, -1, 1) + 1) * Math.PI / 4, g = (o.gain || 0.6) / (1 + Math.pow((o.dist || 0) / 8, 1.4)); c.gl = Math.cos(a) * g; c.gr = Math.sin(a) * g; }
    runCre(n) { const sr = this.sr, L = this.bL, R = this.bR, S = this.bS, rng = this.rng; for (const c of this.cre) { if (!c.on) continue; for (let j = 0; j < 3; j++) { const u = c.t / c.dur; c.fa[j].set(c.va[j] + (c.vb[j] - c.va[j]) * u, 9, sr); }
        for (let i = 0; i < n; i++) { const u = c.t / c.dur; if (u >= 1) { c.on = 0; break; } const env = Math.min(1, u * 8) * Math.min(1, (1 - u) * 5), f = (c.f0 + (c.f1 - c.f0) * u) * (1 + c.vib * Math.sin(c.t * 31)) * (1 + c.jit * (rng.next() - 0.5));
          c.ph += f / sr; if (c.ph >= 1) { c.ph -= 1; c.k ^= 1; } const p = c.ph < 0.42 ? Math.sin(Math.PI * c.ph / 0.42) ** 2 - 0.2 : -0.2, x = p * (c.k ? 1 - c.sub : 1) + (rng.next() - 0.5) * c.br, y = (c.fa[0].bp(x) + c.fa[1].bp(x) * 0.6 + c.fa[2].bp(x) * 0.35) * env * 7; c.t += 1 / sr; L[i] += y * c.gl; R[i] += y * c.gr; S[i] += y * (c.gl + c.gr) * 0.5; } } }
    // ---------- the drone box: pairs of oscillators that bend each other, into a delay that bends itself
    runLyra(n) { const y = this.ly; if (!y.on || !y.n) return; const sr = this.sr, L = this.bL, R = this.bR, S = this.bS, N = y.dl.length; for (let i = 0; i < n; i++) { let s = 0, all = 0; for (let k = 0; k < y.n; k++) all += y.o[k];
        for (let k = 0; k < y.n; k++) { const pr = k ^ 1, a = Math.max(y.hold[k], y.env[k]); y.env[k] *= 0.99996; const f = y.f[k] * (1 + y.fm * 2 * (pr < y.n ? y.o[pr] : 0) + y.cross * (all - y.o[k]) * 0.6); y.ph[k] += f / sr; y.ph[k] -= Math.floor(y.ph[k]); const tri = 4 * Math.abs(y.ph[k] - 0.5) - 1; y.o[k] = Math.tanh(tri * (1 + y.drive * 0.8)) * a; s += y.o[k]; }
        s *= 0.5 / Math.sqrt(y.n); y.lf += TAU * 0.13 / sr; const dt = clamp(y.dt * (1 + y.dmod * (0.3 * Math.sin(y.lf) + y.lp * 1.5)), 0.01, 1.9) * sr, rp = (y.dw - dt + N * 4) % N, i0 = rp | 0, d = y.dl[i0] + (y.dl[(i0 + 1) % N] - y.dl[i0]) * (rp - i0); y.lp += (d - y.lp) * 0.001; y.dl[y.dw] = Math.tanh(s + d * y.dfb); y.dw = (y.dw + 1) % N;
        const o = Math.tanh((s + d * y.dmix * 1.4) * (1 + y.drive * 2)) * y.g * 0.3; L[i] += o * y.gl; R[i] += o * y.gr; S[i] += o * 0.3; } }
    // ---------- weather and places (after Farnell: rain is many small filtered ticks over a hiss, wind is noise through wandering filters)
    runEnv(n) { const e = this.es, t = this.env, sr = this.sr, rng = this.rng, L = this.bL, R = this.bR, S = this.bS; for (const k in t) e[k] += (t[k] - e[k]) * 0.02;
      this.gt += n / sr; this.gust += ((0.5 + 0.5 * Math.sin(this.gt * 0.31) * Math.sin(this.gt * 0.113 + 1) + 0.25 * Math.sin(this.gt * 1.7)) * e.wind - this.gust) * 0.01; const gu = Math.max(0, this.gust), out = 1 - e.indoor * 0.75, soft = 1 - e.snow * 0.6;
      this.wf[0].set(180 + 500 * gu, 1.2, sr); this.wf[1].set(500 + 1300 * gu + 150 * Math.sin(this.gt * 0.7), 6, sr); this.wf[2].set(900 + 2400 * gu, 14, sr); this.rf[0].set(e.indoor > 0.5 ? 2600 : 5200, 0.7, sr); this.rf[1].set(e.indoor > 0.5 ? 900 : 380, 0.8, sr); this.ff.set(900, 1.2, sr);
      const rain = e.rain * e.rain, dropP = rain * (e.indoor > 0.5 ? 60 : 140) / sr, fire = e.fire * e.fireG, fa = (e.firePan + 1) * Math.PI / 4, fl = Math.cos(fa), fr = Math.sin(fa), wa = (e.waterPan + 1) * Math.PI / 4;
      for (let i = 0; i < n; i++) { const w1 = rng.next() * 2 - 1, w2 = rng.next() * 2 - 1; let l = 0, r = 0;
        const wn = this.wf[0].lp(w1) * 0.5 + this.wf[1].bp(w1) * 0.35 * gu + this.wf[2].bp(w2) * 0.12 * gu * gu; l += wn * gu * out * 0.5; r += (wn * 0.8 + this.wf[1].b * 0.05) * gu * out * 0.5;
        if (rain > 0.001) { const h = this.rf[0].bp(w2) * 0.16 + this.rf[1].lp(w1) * 0.1 * e.indoor; l += h * rain * soft * (0.5 + 0.5 * out); r += (h * 0.9 + w1 * 0.01) * rain * soft * (0.5 + 0.5 * out);
          if (rng.next() < dropP) { const d = this.dr[(rng.next() * 10) | 0]; d.e = (0.05 + 0.3 * rng.next() * rng.next()) * (0.3 + 0.7 * out); d.d = Math.exp(-1 / (sr * (0.001 + 0.006 * rng.next()))); d.f.set(1500 + 6000 * rng.next(), 2 + 4 * rng.next(), sr); d.p = rng.next(); } }
        for (let k = 0; k < 10; k++) { const d = this.dr[k]; if (d.e > 1e-4) { const y = d.f.bp((rng.next() - 0.5) * d.e); d.e *= d.d; l += y * (1 - d.p); r += y * d.p; } }
        if (fire > 0.001) { if (rng.next() < 9 / sr) this.rl = 0.2 + rng.next(); this.rl *= 0.992; this.rr += ((rng.next() - 0.5) - this.rr) * 0.004; const f = (this.ff.bp(w1 * this.rl) * 0.7 + w2 * 0.012 + this.rr * 1.2 * (0.6 + 0.4 * Math.sin(this.gt * 9))) * fire; l += f * fl; r += f * fr; }
        if (e.hum > 0.001) { this.humPh += TAU * 50 / sr; const h = (Math.sin(this.humPh) * 0.5 + Math.sin(this.humPh * 2) * 0.35 + Math.sin(this.humPh * 3 + 0.4) * 0.2 + Math.sin(this.humPh * 7) * 0.05 * (1 + w1)) * e.hum * 0.05; l += h * (1 - e.humPan) * 0.5; r += h * (1 + e.humPan) * 0.5; }
        if (e.water > 0.001 && rng.next() < e.water * 16 / sr) this.bubble(180 + 1400 * rng.next() * rng.next(), 0.03 + 0.1 * rng.next() * e.water, e.waterPan + (rng.next() - 0.5) * 0.5);
        if (this.th > 1e-4) { this.thl += ((rng.next() - 0.5) * this.th - this.thl) * 0.004; this.th *= 1 - 0.6 / sr; l += this.thl * 9; r += this.thl * 8.5; S[i] += this.thl * 6; }
        L[i] += l; R[i] += r; S[i] += (l + r) * 0.08; }
      for (const b of this.bub) { if (b.e < 1e-4) continue; for (let i = 0; i < n; i++) { b.ph += TAU * b.f / sr; b.f *= b.up; const y = Math.sin(b.ph) * b.e; b.e *= b.d; L[i] += y * b.gl; R[i] += y * b.gr; S[i] += y * 0.2; } } }
    bubble(f, a, pan) { const b = this.bub[(this.rng.next() * 8) | 0], an = (clamp(pan, -1, 1) + 1) * Math.PI / 4; b.e = a; b.f = f; b.ph = 0; b.up = 1 + 2.2 / this.sr * (0.5 + this.rng.next()); b.d = Math.exp(-1 / (this.sr * (0.012 + 2.5 / f))); b.gl = Math.cos(an); b.gr = Math.sin(an); }
    // one-off body and ground sounds
    event(o) { const rng = this.rng, d = { pan: o.pan || 0, dist: o.dist || 0 }; o = Object.assign({}, o, { type: o.ev || o.type });
      if (o.type === 'clap') { for (let k = 0; k < 4; k++) this.ev.push({ t: Math.floor(this.sr * (k * 0.009 + rng.next() * 0.004)), f: () => this.strike('clap' + k, Object.assign({ mat: 'flesh', size: 0.16 + k * 0.01, tune: 14 + k * 1.7, ring: 0.5 }, d), (o.vel || 0.9) * (k === 3 ? 1 : 0.5), 0.75) }); }
      else if (o.type === 'snap') { this.strike('snap', Object.assign({ mat: 'flesh', size: 0.1, tune: 32, ring: 0.35 }, d), o.vel || 0.8, 0.95); this.strike('snap2', Object.assign({ mat: 'bone', size: 0.2, tune: 1.6, ring: 0.12 }, d), 0.25, 0.9); }
      else if (o.type === 'twig') { const n = 2 + (rng.next() * 4 | 0); for (let k = 0; k < n; k++) this.ev.push({ t: Math.floor(this.sr * k * (0.004 + rng.next() * 0.02)), f: () => this.strike('twig' + k, Object.assign({ mat: 'wood', size: 0.12 + rng.next() * 0.1, ring: 0.25, det: 3 }, d), 0.5 + rng.next() * 0.5, 0.9) }); }
      else if (o.type === 'tear') { this.sustain('tear', Object.assign({ mat: 'flesh', size: 0.4, tune: 3, ring: 2 }, d), 1, 0.3, 0.5); for (let k = 0; k < 5; k++) this.ev.push({ t: Math.floor(this.sr * (0.05 + rng.next() * 0.45)), f: () => { this.strike('tear' + k, Object.assign({ mat: 'sinew', size: 0.3 + rng.next() * 0.3, tune: 2 + rng.next() * 3, ring: 0.2 }, d), 0.5, 0.8); this.bubble(300 + rng.next() * 600, 0.12, d.pan); } }); }
      else if (o.type === 'step') { const g0 = o.ground || 'earth', wet = o.wet || 0, g = g0 === 'mud' || g0 === 'leaves' ? 'earth' : g0 === 'gravel' ? 'stone' : g0;
        // mud sucks at the foot, gravel is many small stones, leaves are a dry scuff
        if (g0 === 'mud') for (let k = 0; k < 3; k++) this.ev.push({ t: Math.floor(this.sr * (0.012 + k * 0.035 * rng.next())), f: () => this.bubble(110 + rng.next() * 260, 0.06 + 0.06 * wet, d.pan || 0) });
        else if (g0 === 'gravel') { const n = 3 + (rng.next() * 4 | 0); for (let k = 0; k < n; k++) this.ev.push({ t: Math.floor(this.sr * k * (0.006 + rng.next() * 0.02)), f: () => this.strike('grav' + k, Object.assign({ mat: 'stone', size: 0.05 + rng.next() * 0.06, ring: 0.2, det: 4 }, d), (o.vel || 0.4) * (0.5 + rng.next()), 0.9) }); }
        else if (g0 === 'leaves') this.sustain('leafstep', { mat: 'wood', size: 0.07, ring: 0.25, pan: d.pan || 0, dist: d.dist || 0 }, 1, 0.5 * (1 - wet * 0.5), 0.16); this.strike('step', Object.assign({ mat: g === 'wood' ? 'wood' : g === 'metal' ? 'metal' : g === 'stone' ? 'stone' : 'earth', size: g === 'wood' ? 2.2 : g === 'metal' ? 1.6 : 1, ring: g === 'wood' ? 0.5 : g === 'metal' ? 0.15 : 1 }, d), (o.vel || 0.4) * (g === 'snow' ? 0.3 : 1), g === 'earth' || g === 'snow' ? 0.25 : 0.5);
        if (g === 'snow') this.sustain('crunch', { mat: 'stone', size: 0.05, ring: 0.6, pan: 0, dist: 0 }, 1, 0.55, 0.12); else if (wet > 0.2 && g === 'earth') this.bubble(250 + rng.next() * 500, 0.05 * wet, 0); else if (g === 'earth') this.sustain('crunch', { mat: 'stone', size: 0.2, ring: 0.5, pan: 0, dist: 0 }, 1, 0.2, 0.06); }
      else if (o.type === 'pour') { for (let k = 0; k < 14; k++) this.ev.push({ t: Math.floor(this.sr * rng.next() * 0.6), f: () => this.bubble((o.f || 500) * (0.6 + rng.next() * 1.6), 0.1, d.pan) }); }
      else if (o.type === 'thunder') this.th = 0.5 + rng.next() * 0.5;
      else if (o.type === 'solder') { this.sustain('solder', { mat: 'tine', size: 0.05, ring: 0.02, pan: 0, dist: 0.3 }, 1, 0.25, 0.35); } }
    // ---------- tape: recording, playing, grains (Roads: a cloud is many short windowed pieces, scattered in time, place and pitch)
    runTape(n) { const L = this.bL, R = this.bR, S = this.bS, sr = this.sr, rng = this.rng;
      for (const p of this.tp) { if (!p.on) continue; const tp = this.tapes[p.slot]; if (tp.len < 64) { p.on = 0; continue; } for (let i = 0; i < n; i++) { const i0 = p.pos | 0, y = (tp.buf[i0] + (tp.buf[(i0 + 1) % tp.len] - tp.buf[i0]) * (p.pos - i0)) * p.g; p.pos += p.rate; if (p.pos >= tp.len || p.pos < 0) { if (p.loop) p.pos = (p.pos + tp.len) % tp.len; else { p.on = 0; break; } } L[i] += y * p.gl; R[i] += y * p.gr; S[i] += y * 0.25; } }
      for (const c of this.clouds) { if (!c.on) continue; const tp = this.tapes[c.slot]; if (tp.len < 512) continue; const pr = c.dens * n / sr; let k = Math.floor(pr) + (rng.next() < pr % 1 ? 1 : 0);
        while (k-- > 0) { const g = this.grains.find(x => !x.on); if (!g) break; const rate = c.pitch * Math.pow(2, (rng.next() - 0.5) * 2 * c.pscat) * (rng.next() < c.pscat * 0.3 ? -1 : 1), len = Math.floor(sr * c.dur * (0.5 + rng.next())), pan = clamp(c.pan + (rng.next() - 0.5) * 2 * c.width, -1, 1), a = (pan + 1) * Math.PI / 4;
          g.on = 1; g.slot = c.slot; g.rate = rate; g.len = len; g.i = 0; g.pos = clamp(c.pos + (rng.next() - 0.5) * c.spread, 0, 1) * (tp.len - 1); g.a = c.g * (0.4 + 0.6 * rng.next()); g.gl = Math.cos(a); g.gr = Math.sin(a); } }
      for (const g of this.grains) { if (!g.on) continue; const tp = this.tapes[g.slot], m = tp.len; if (m < 64) { g.on = 0; continue; } for (let i = 0; i < n; i++) { if (g.i >= g.len) { g.on = 0; break; } const w = 0.5 - 0.5 * Math.cos(TAU * g.i / g.len), p = ((g.pos % m) + m) % m, y = tp.buf[p | 0] * w * g.a * 0.6; g.pos += g.rate; g.i++; L[i] += y * g.gl; R[i] += y * g.gr; S[i] += y * 0.3; } } }
    // ---------- four tracks. First press records, second closes the loop and plays; dub lays over; each has its own length, speed and direction.
    runLoops(n, inp) { const L = this.bL, R = this.bR; for (const t of this.loops) { if (t.st === 0 || t.st === 4) continue; const b = t.buf, a = (t.pan + 1) * Math.PI / 4, gl = Math.cos(a) * t.lvl, gr = Math.sin(a) * t.lvl; let pk = 0;
        if (t.st === 1) { for (let i = 0; i < n; i++) { if (t.len < b.length) b[t.len++] = inp[i]; } if (t.len >= b.length) { t.st = 2; t.pos = 0; t.gen++; } continue; }
        const d = (t.rev ? -1 : 1) * t.rate; for (let i = 0; i < n; i++) { const i0 = t.pos | 0, i1 = (i0 + 1) % t.len, y = b[i0] + (b[i1] - b[i0]) * (t.pos - i0); if (t.st === 3) b[i0] = Math.tanh(b[i0] * 0.98 + inp[i] * Math.min(1, Math.abs(d))); t.pos += d; if (t.pos >= t.len) t.pos -= t.len; else if (t.pos < 0) t.pos += t.len; L[i] += y * gl; R[i] += y * gr; const ay = y < 0 ? -y : y; if (ay > pk) pk = ay; } t.pk = Math.max(pk, t.pk * 0.9); } }
    loopCmd(i, c, v) { const t = this.loops[i]; if (!t) return; if (c === 'rec' || c === 'clear' || c === 'tape') t.gen++; if (c === 'rec') { if (t.st === 0 || t.st === 4 && !t.len) { t.len = 0; t.pos = 0; t.st = 1; } else if (t.st === 1) { t.st = t.len > 256 ? 2 : 0; t.pos = 0; } else if (t.st === 2) t.st = 3; else if (t.st === 3) t.st = 2; else { t.st = 3; } }
      else if (c === 'play') { if (t.len) { t.st = t.st === 2 || t.st === 3 ? 4 : 2; if (t.st === 1) t.pos = 0; } } else if (c === 'clear') { t.st = 0; t.len = 0; t.pos = 0; t.buf.fill(0); } else if (c === 'rev') t.rev ^= 1; else if (c === 'rate') t.rate = clamp(v, 0.125, 4); else if (c === 'lvl') t.lvl = clamp(v, 0, 1.5); else if (c === 'pan') t.pan = clamp(v, -1, 1);
      else if (c === 'tape') { const tp = this.tapes[v | 0]; if (tp && tp.len > 256) { t.buf.set(tp.buf.subarray(0, Math.min(tp.len, t.buf.length))); t.len = Math.min(tp.len, t.buf.length); t.pos = 0; t.st = 2; } }
      else if (c === 'bounce') { const tp = this.tapes[v | 0]; if (tp && t.len) { const m = Math.min(t.len, tp.buf.length); tp.buf.set(t.buf.subarray(0, m)); tp.len = m; tp.gen++; } } }
    // ---------- messages from the world
    msg(m) {
      if (m.type === 'wave') return { type: 'wave', slot: m.slot, w: this.wave(m.slot, 240) };
      if (m.type === 'dump') return this.dump(m);
      if (m.type === 'restore') { this.restore(m.data); return m.rid ? { type: 'reply', rid: m.rid, data: 1 } : null; }
      switch (m.type) {
      case 'strike': this.strike(m.key, m.d, m.vel, m.hard); break; case 'sus': this.sustain(m.key, m.d, m.kind, m.amt, m.hold); break; case 'event': this.event(m); break;
      case 'env': Object.assign(this.env, m.env); break; case 'bird': this.bird(m.kind, m.seed, m.pan, m.dist); break; case 'creature': this.creature(m); break; case 'bubble': this.bubble(m.f, m.a, m.pan || 0); break;
      case 'mv': for (const q of m.list) { const i = this.keys.get(q[0]); if (i !== undefined) this.place(this.v[i], q[1], q[2]); } if (m.ly) { const a = (clamp(m.ly[0], -1, 1) + 1) * Math.PI / 4, g = 1 / (1 + Math.pow(m.ly[1] / 6, 1.5)); this.ly.gl = Math.cos(a); this.ly.gr = Math.sin(a); this.ly.g = g; } break;
      case 'inst': if (m.d) this.insts.set(m.id, m.d); else this.insts.delete(m.id); break; case 'play': this.play(m.id, m.vel, m.pm); break;
      case 'seq': Object.assign(this.seq, m.seq); break; case 'ghosts': this.ghosts = m.list.map((g, i) => Object.assign({ t: 1 + i * 0.7, fl: 0, v: 0.5, ph: i * 0.37, dens: 0.4, irr: 0.5, wander: 0.25, on: 1 }, g)); break;
      case 'rec': if (m.on) { this.recSlot = m.slot; this.tapes[m.slot].len = 0; } else { if (this.recSlot >= 0) this.tapes[this.recSlot].gen++; this.recSlot = -1; } break; case 'tapeDel': this.tapes[m.slot].len = 0; this.tapes[m.slot].gen++; break; case 'mimic': this.mimic = m.slot; break;
      case 'tapePlay': { const p = this.tp[m.i || 0]; if (m.on === 0) p.on = 0; else Object.assign(p, { on: 1, slot: m.slot, rate: m.rate || 1, loop: m.loop ? 1 : 0, g: m.g === undefined ? 1 : m.g, pos: (m.rate || 1) < 0 ? this.tapes[m.slot].len - 2 : 0 }); const a = ((m.pan || 0) + 1) * Math.PI / 4; p.gl = Math.cos(a); p.gr = Math.sin(a); break; }
      case 'cloud': Object.assign(this.clouds[m.i || 0], m.c); break; case 'loop': this.loopCmd(m.i, m.cmd, m.v); break;
      case 'lyra': { const y = this.ly; if (m.f) { y.n = Math.min(8, m.f.length); for (let k = 0; k < y.n; k++) y.f[k] = m.f[k]; } if (m.hold) for (let k = 0; k < 8; k++) y.hold[k] = m.hold[k] || 0; if (m.touch !== undefined) y.env[m.touch] = 1; for (const k of ['on', 'fm', 'cross', 'drive', 'dmix', 'dt', 'dfb', 'dmod']) if (m[k] !== undefined) y[k] = m[k]; break; } }
      return null; }
    // ---------- keeping: what is on tape goes out to be saved, and comes back
    dump(m) { const data = { sr: this.sr, tapes: {}, loops: {}, loopState: this.loops.map(t => ({ len: t.len, st: t.st === 1 ? 0 : t.st === 3 ? 2 : t.st, rate: t.rate, rev: t.rev, lvl: t.lvl, pan: t.pan })) }, tr = [];
      for (const i of m.tapes || []) { const b = this.tapes[i].buf.slice(0, this.tapes[i].len); data.tapes[i] = b; tr.push(b.buffer); } for (const i of m.loops || []) { const t = this.loops[i], b = t.buf.slice(0, t.st === 1 ? 0 : t.len); data.loops[i] = b; tr.push(b.buffer); }
      return { type: 'reply', rid: m.rid, data, _t: tr }; }
    restore(d) { const fit = (src, dst) => { if (!src || !src.length) return 0; const k = (d.sr || this.sr) / this.sr, n = Math.min(dst.length, Math.floor(src.length / k)); if (k === 1) dst.set(src.subarray(0, n)); else for (let i = 0; i < n; i++) { const p = i * k, i0 = p | 0; dst[i] = src[i0] + ((src[i0 + 1] || 0) - src[i0]) * (p - i0); } return n; };
      for (const i in d.tapes || {}) { const t = this.tapes[i]; if (t) t.len = fit(d.tapes[i], t.buf); } for (const i in d.loops || {}) { const t = this.loops[i]; if (!t) continue; t.len = fit(d.loops[i], t.buf); t.pos = 0; if (!t.len) t.st = 0; }
      (d.loopState || []).forEach((s, i) => { const t = this.loops[i]; if (!t) return; t.rate = s.rate; t.rev = s.rev; t.lvl = s.lvl; t.pan = s.pan; t.st = t.len ? s.st : 0; }); }
    process(L, R, n) {
      const bL = this.bL.length >= n ? this.bL : (this.bL = new Float32Array(n)), bR = this.bR.length >= n ? this.bR : (this.bR = new Float32Array(n)), bS = this.bS.length >= n ? this.bS : (this.bS = new Float32Array(n)); bL.fill(0, 0, n); bR.fill(0, 0, n); bS.fill(0, 0, n);
      if (this.ev.length) { for (const e of this.ev) e.t -= n; const due = this.ev.filter(e => e.t <= 0); this.ev = this.ev.filter(e => e.t > 0); for (const e of due) e.f(); }
      this.tick(n); this.runEnv(n); for (let k = 0; k < NV; k++) if (this.v[k].on) this.runVoice(this.v[k], n); this.runBirds(n); this.runCre(n); this.runLyra(n); this.runTape(n);
      // reverb
      const e = this.es, sr = this.sr, fbk = clamp(0.55 + e.size * 0.43, 0, 0.985), dmp = clamp(0.15 + e.damp * 0.75 + e.snow * 0.2, 0, 0.95), wet = e.wet * (1 - e.snow * 0.5), z = this.rvz, ix = this.rvi; for (let k = 0; k < 8; k++) this.rvn[k] = Math.max(16, Math.floor((this.rvl[k].length - 8) * (0.25 + 0.75 * e.size)));
      if (!this.li || this.li.length < n) this.li = new Float32Array(n); const li = this.li; let pk = 0;
      for (let i = 0; i < n; i++) { let sum = 0; const o = this._o || (this._o = new Float64Array(8)); for (let k = 0; k < 8; k++) { const b = this.rvl[k], y = b[ix[k]]; z[k] += (y - z[k]) * (1 - dmp); o[k] = z[k]; sum += z[k]; } sum *= 0.25; const x = bS[i];
        for (let k = 0; k < 8; k++) { this.rvl[k][ix[k]] = x + (o[k] - sum) * fbk; if (++ix[k] >= this.rvn[k]) ix[k] = 0; }
        const l = bL[i] + (o[0] + o[2] - o[4] + o[6]) * wet * 0.5, r = bR[i] + (o[1] - o[3] + o[5] + o[7]) * wet * 0.5; bL[i] = l; bR[i] = r; li[i] = (l + r) * 0.5; }
      this.runLoops(n, li);
      const tp = this.recSlot >= 0 ? this.tapes[this.recSlot] : null;
      for (let i = 0; i < n; i++) { const l = Math.tanh(bL[i] * 1.1), r = Math.tanh(bR[i] * 1.1); L[i] = l; R[i] = r; const a = Math.abs(l) + Math.abs(r); if (a > pk) pk = a; if (tp) { if (tp.len < tp.buf.length) tp.buf[tp.len++] = (l + r) * 0.5; else { tp.gen++; this.recSlot = -1; } } }
      this.peak = Math.max(pk * 0.5, this.peak * 0.92); this.frame += n;
    }
    viz() { let nv = 0; for (const v of this.v) nv += v.on; return { pk: this.peak, rec: this.recSlot, recLen: this.recSlot >= 0 ? this.tapes[this.recSlot].len / this.sr : 0, tapes: this.tapes.map(t => +(t.len / this.sr).toFixed(1)), loops: this.loops.map(t => [t.st, t.len ? t.pos / t.len : 0, +(t.len / this.sr).toFixed(1), t.pk, t.rev, t.rate]), step: this.seq.step, nv, gust: this.gust, hits: this.hits, frame: this.frame, gens: this.tapes.map(t => t.gen).concat(this.loops.map(t => t.gen)) }; }
    wave(slot, n) { const t = this.tapes[slot], o = new Float32Array(n); if (t.len) for (let i = 0; i < n; i++) { const a = Math.floor(i * t.len / n), b = Math.floor((i + 1) * t.len / n); let m = 0; for (let k = a; k < b; k += 16) m = Math.max(m, Math.abs(t.buf[k])); o[i] = m; } return o; }
  }
  root.FallowEngine = Engine; root.FALLOW_MATS = MATS;
  if (typeof module !== 'undefined') module.exports = { Engine, MATS };
  if (typeof AudioWorkletProcessor !== 'undefined') registerProcessor('fallow', class extends AudioWorkletProcessor {
    constructor() { super(); this.e = new Engine(sampleRate); this.c = 0; this.port.onmessage = ev => { const r = this.e.msg(ev.data); if (r) { const t = r._t || []; delete r._t; this.port.postMessage(r, t); } }; }
    process(_, out) { const o = out[0]; this.e.process(o[0], o[1] || o[0], o[0].length); if (++this.c % 12 === 0) this.port.postMessage({ type: 'viz', v: this.e.viz() }); return true; }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
