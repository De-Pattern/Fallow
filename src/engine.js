// FALLOW sound engine. One class, sample by sample, no samples on disk: every sound is made here.
// Everything that rings is a bank of modes (a "resonator") chosen by material and size, and everything that makes it ring is an
// "exciter": a strike, a scrape, a bow, breath, rain, wind. A recorder with two capsules hears it all from where it is held or left; its takes become loops and grain clouds.
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, NV = 30, NM = 10, REC_S = 90, ROLL_S = 30, CARD_S = 480, TPS = 0.5, K16 = 1 / 32768, TAPE_V = 0.38;   // TPS: tape samples per output sample at normal speed (the cassette holds half the band)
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
    earth: { f: 55, r: [1, 2.3], t: 0.04, hd: 1, sp: 0.5, nz: 0.9 },
    // M6: more of the world's stuff. Hard brittle things are high and short, soft things low and dead, metals long; a bell has a bell's partials, a spring's crowd together at the bottom.
    ice: { f: 1500, r: [1, 2.4, 4.1, 6.2, 8.9], t: 0.25, hd: 0.5, sp: 1.2, nz: 0.9 }, tile: { f: 1100, r: [1, 1.9, 3.3, 4.6, 6.1], t: 0.12, hd: 0.5, sp: 1.1, nz: 0.9 }, slate: { f: 800, r: [1, 1.6, 2.5, 3.6, 4.9], t: 0.18, hd: 0.4, sp: 1.1, nz: 0.8 },
    brick: { f: 600, r: [1, 1.8, 2.7], t: 0.03, hd: 1, sp: 0.9, nz: 0.9 }, concrete: { f: 300, r: [1, 1.9, 3.1], t: 0.04, hd: 1, sp: 0.8, nz: 0.9 }, shell: { f: 1300, r: [1, 2.2, 3.7, 5.9], t: 0.2, hd: 0.4, sp: 1.2, nz: 0.8 },
    lead: { f: 240, r: [1, 1.47, 2.09, 2.56], t: 0.05, hd: 1, sp: 1.1, nz: 0.5 }, copper: { f: 260, r: [1, 1.47, 2.09, 2.56, 3.14, 3.89, 4.61, 5.37], t: 2.2, hd: 0.15, sp: 1.2, nz: 0.8 }, brass: { f: 330, r: [1, 1.47, 2.09, 2.56, 3.14, 3.89, 4.61, 5.37, 6.2], t: 4, hd: 0.1, sp: 1.2, nz: 0.9 },
    iron: { f: 210, r: [1, 1.6, 2.4, 3.3, 4.5, 5.9], t: 1.2, hd: 0.25, sp: 1.1, nz: 0.9 }, bell: { f: 440, r: [0.5, 1, 1.2, 1.5, 2, 2.5, 2.67, 3, 4, 5.33], t: 6, hd: 0.12, sp: 1.3, nz: 0.8 }, spring: { f: 90, r: [1, 1.1, 1.25, 1.47, 1.76, 2.13, 2.6, 3.2, 3.9, 4.8], t: 2.5, hd: 0.1, sp: 1, nz: 0.6 },
    corrugated: { f: 140, r: [1, 1.21, 1.48, 1.9, 2.33, 2.9, 3.6, 4.3, 5.2, 6.4], t: 1.1, hd: 0.2, sp: 1.1, nz: 1 }, cable: { f: 60, r: 's', B: 0.002, t: 3, hd: 0.12, sp: 1, nz: 0.4 }, fence: { f: 300, r: 's', B: 0.001, t: 1.5, hd: 0.2, sp: 1, nz: 0.5 },
    rubber: { f: 110, r: [1, 2.1, 3.3], t: 0.05, hd: 1, sp: 0.9, nz: 0.3 }, plastic: { f: 420, r: [1, 1.7, 2.6, 3.8, 5.3], t: 0.06, hd: 0.8, sp: 1.1, nz: 0.7 }, cardboard: { f: 180, r: [1, 1.6, 2.5, 3.7], t: 0.035, hd: 1, sp: 0.9, nz: 0.6 },
    horn: { f: 560, r: [1, 2.58, 4.87, 7.72], t: 0.3, hd: 0.6, sp: 1.4, nz: 0.6 }, gut: { f: 150, r: 's', B: 0.0006, t: 1.1, hd: 0.3, sp: 1, nz: 0.3 }, hair: { f: 200, r: 's', B: 0.0003, t: 0.5, hd: 0.5, sp: 1, nz: 0.3 }, quill: { f: 1800, r: [1, 2.76, 5.4], t: 0.08, hd: 0.7, sp: 1.5, nz: 0.6 },
    bladder: { f: 110, r: [1, 1.59, 2.14, 2.3, 2.65], t: 0.25, hd: 0.6, sp: 1, nz: 0.4 }, wax: { f: 300, r: [1, 2.2], t: 0.02, hd: 1, sp: 0.8, nz: 0.3 }, resin: { f: 900, r: [1, 2.4, 4.3], t: 0.06, hd: 0.7, sp: 1.1, nz: 0.7 }, bark: { f: 260, r: [1, 2.3, 3.9], t: 0.04, hd: 1, sp: 1, nz: 0.7 }, reed: { f: 700, r: [1, 2.76, 5.4, 8.93], t: 0.12, hd: 0.9, sp: 1.6, nz: 0.6 },
    leaves: { f: 900, r: [1, 1.7, 2.9], t: 0.012, hd: 1, sp: 0.6, nz: 1 }, gravel: { f: 1400, r: [1, 1.5, 2.2, 3.1], t: 0.015, hd: 1, sp: 0.6, nz: 1 }, sand: { f: 2200, r: [1, 1.6], t: 0.008, hd: 1, sp: 0.5, nz: 1 }, mud: { f: 70, r: [1, 2], t: 0.03, hd: 1, sp: 0.5, nz: 0.9 }
  };
  class Rng { constructor(s) { this.s = (s >>> 0) || 1; } next() { let x = this.s; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; this.s = x; return x / 4294967296; } }
  class Svf { constructor() { this.a = 0; this.b = 0; this.g = 0.1; this.k = 1; } set(f, q, sr) { this.g = Math.tan(Math.PI * clamp(f, 15, sr * 0.45) / sr); this.k = 1 / q; }
    bp(x) { const g = this.g, h = 1 / (1 + g * (g + this.k)), v1 = h * (this.a + g * (x - this.b)), v2 = this.b + g * v1; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; return v1 * this.k; }
    lp(x) { const g = this.g, h = 1 / (1 + g * (g + this.k)), v1 = h * (this.a + g * (x - this.b)), v2 = this.b + g * v1; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; return v2; }
    hp(x) { const g = this.g, h = 1 / (1 + g * (g + this.k)), v1 = h * (this.a + g * (x - this.b)), v2 = this.b + g * v1; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; return x - this.k * v1 - v2; } }

  // A kept space: the first reflections measured where it was kept, then a tail whose length and darkness come from its size and what it was made of.
  class Space {
    constructor(sr) { this.sr = sr; this.l = [1423, 1637, 1877, 2053, 2281, 2543, 2797, 3041].map(n => new Float32Array(Math.floor(n * sr / 44100 * 2.2) + 8)); this.i = new Int32Array(8); this.z = new Float64Array(8); this.n = new Int32Array(8); this.o = new Float64Array(8); this.eb = new Float32Array(8192); this.ei = 0; this.taps = []; this.set({ size: 0.5, damp: 0.4, wet: 0.5, taps: [] }); }
    set(d) { const sr = this.sr, size = d.size === undefined ? 0.5 : d.size; this.fbk = clamp(0.55 + size * 0.43, 0, 0.985); this.dmp = clamp(0.15 + (d.damp === undefined ? 0.4 : d.damp) * 0.75, 0, 0.95); this.wet = d.wet === undefined ? 0.5 : d.wet; for (let k = 0; k < 8; k++) { this.n[k] = Math.max(16, Math.floor((this.l[k].length - 8) * (0.25 + 0.75 * size))); if (this.i[k] >= this.n[k]) this.i[k] = 0; }
      this.taps = (d.taps || []).slice(0, 8).map(t => { const a = (clamp(t[2] || 0, -1, 1) + 1) * Math.PI / 4; return { d: clamp(Math.floor(t[0] * sr), 1, 8000), gl: t[1] * Math.cos(a), gr: t[1] * Math.sin(a), c: 1 - Math.exp(-TAU * (t[3] || 6000) / sr), z: 0 }; }); }
    run(x, n, L, R, g) { const eb = this.eb, taps = this.taps, nt = taps.length, o = this.o, z = this.z, ix = this.i, fbk = this.fbk, dmp = this.dmp, wet = this.wet; let ei = this.ei;
      for (let i = 0; i < n; i++) { const v = x[i]; eb[ei] = v; let el = 0, er = 0; for (let k = 0; k < nt; k++) { const t = taps[k], y = eb[(ei - t.d) & 8191]; t.z += (y - t.z) * t.c; el += t.z * t.gl; er += t.z * t.gr; } ei = (ei + 1) & 8191;
        let sum = 0; for (let k = 0; k < 8; k++) { const y = this.l[k][ix[k]]; z[k] += (y - z[k]) * (1 - dmp); o[k] = z[k]; sum += z[k]; } sum *= 0.25; const inp = v * 0.5 + (el + er) * 0.35; for (let k = 0; k < 8; k++) { this.l[k][ix[k]] = inp + (o[k] - sum) * fbk; if (++ix[k] >= this.n[k]) ix[k] = 0; }
        L[i] += (el + (o[0] + o[2] - o[4] + o[6]) * wet * 0.5) * g; R[i] += (er + (o[1] - o[3] + o[5] + o[7]) * wet * 0.5) * g; } this.ei = ei; } }

  class Voice {
    constructor() { this.a1 = new Float64Array(NM); this.a2 = new Float64Array(NM); this.gi = new Float64Array(NM); this.y1 = new Float64Array(NM); this.y2 = new Float64Array(NM); this.bf = [new Svf(), new Svf(), new Svf()]; this.reset(); }
    reset() { this.key = null; this.on = 0; this.n = 0; this.y1.fill(0); this.y2.fill(0); this.se = 0; this.sl = 0; this.sd = 0.9; this.sc = 0.5; this.nz = 0.5; this.ex = 0; this.at = 0; this.am = 0; this.hold = 0; this.ph = 0; this.pe = 0; this.f0 = 200; this.ks = 0.01; this.harm = 0;
      this.bm = 0; this.gl = 0.5; this.gr = 0.5; this.g = 1; this.snd = 0.2; this.lc = 1; this.lpz = 0; this.last = 0; this.area = 1; this.age = 0; this.en = 0; this.wsus = 2; this.br = 0; this.xin = null; this.xg = 0; this.ze = 0; this.zm = 0; this.zl = 0; this.zr = 0; this.cl = undefined; this.jn = 0; this.jhot = 0; this.G = 1; this.e1 = 0; this.e2 = 0; this.ef = 0; this.sp = 0; if (this.jin) this.jin.fill(0); if (this.jb) this.jb.fill(0); if (this.rb) { this.rb.fill(0); this.ri.fill(0); } }
  }

  class Engine {
    constructor(sr, seed) {
      this.sr = sr; this.rng = new Rng(seed || 20261212); this.v = []; for (let i = 0; i < NV; i++) this.v.push(new Voice()); this.keys = new Map(); this.insts = new Map();
      this.env = { rain: 0.5, wind: 0.3, snow: 0, fire: 0, firePan: 0, fireG: 0, hum: 0, humPan: 0, water: 0, waterPan: 0, size: 0.3, damp: 0.4, wet: 0.25, indoor: 0, night: 0, carry: 0 };
      this.es = Object.assign({}, this.env); this.gust = 0; this.gt = 0; this.wf = [new Svf(), new Svf(), new Svf()]; this.rf = [new Svf(), new Svf()]; this.ff = new Svf(); this.rl = 0; this.rr = 0; this.dr = []; for (let i = 0; i < 10; i++) this.dr.push({ e: 0, d: 0.99, f: new Svf(), p: 0, ux: 1, uz: 0 });
      this.bub = []; for (let i = 0; i < 8; i++) this.bub.push({ e: 0, ph: 0, f: 0, up: 0, d: 0.999, k: 1 }); this.humPh = 0; this.th = 0; this.thl = 0;
      // takes: what the recorder has written. Sixteen-bit, one, two or four channels, kept by number; the game keeps their names.
      this.files = new Map(); this.none = { ch: 1, b: [new Int16Array(0)], len: 0, gen: 0 }; this.recId = -1; this.recLen = 0; this.recCh = 2; this.scr = null; this.rbN = Math.floor(this.sr * ROLL_S); this.rb = [new Int16Array(this.rbN), new Int16Array(this.rbN)]; this.rbw = 0; this.rigs = new Map(); this.hk = null; this.henv = 0; this.hfl = 0; this.hseq = 0; this.heardN = [0, '', 0, 0, 0]; this.used = 0; this.mimic = -1;
      // the ears, and the recorder: two capsules crossed at ninety degrees
      this.ear = { p: [0, 1.7, 0], h: [0, 0, -1], r: [1, 0, 0] };
      this.mic = { p: [-0.2, 1.3, -0.4], aL: [-0.7071, 0, -0.7071], aR: [0.7071, 0, -0.7071], f: [0, 0, -1], r: [1, 0, 0], u: [0, 1, 0], gain: 1, mon: 0, hp: 0.8, wind: 1, handle: 0, hs: 0, indoor: 0, cut: 0, cz: new Float64Array(4), pk: [0, 0], hold: [0, 0], ht: [0, 0], clip: 0, w: new Float64Array(4), hz: new Float64Array(2), tap: 0 };
      // bin: 1 for headphones (each ear gets its own delay, shadow and pinna echoes), 0 for loudspeakers (left and right by level only)
      this.bin = 1; this.hc = 1 - Math.exp(-TAU * 1250 / sr); this.walls = []; this.er = { buf: new Float32Array(8192), i: 0, taps: [] }; for (let i = 0; i < 8; i++) this.er.taps.push({ d: 100, cd: 100, g: 0, cg: 0, gl: 0.7, gr: 0.7, c: 0.5, z: 0 });
      this.aux = { kind: null, sp: null, v: new Voice(), ret: 1 };
      this.sF = { p: null, k: 1 }; this.sH = { p: null, k: 0.75 }; this.sW = null; this.dk = { p: null, k: 1, g: 1, qW: 0, qX: 0, qY: 0, qZ: 0 };
      this.tp = []; for (let i = 0; i < 6; i++) this.tp.push({ on: 0, id: -1, pos: 0, rate: 1, loop: 0, vol: 1, gl: 0.7071, gr: 0.7071, a: 0, b: 0, p: null, spk: 0, own: 0, hd: 0, k: 1, f1: new Svf(), f2: new Svf(), ob: new Float32Array(128), drv: null, send: 0, line: 0, ax: [0, 0, -1], ay: [0, 0, -1] });
      this.clouds = []; for (let i = 0; i < 4; i++) this.clouds.push({ on: 0, slot: 0, dens: 12, dur: 0.08, pos: 0.5, spread: 0.3, pitch: 1, pscat: 0.2, g: 0.8, pan: 0, width: 0.8 });
      this.grains = []; for (let i = 0; i < 48; i++) this.grains.push({ on: 0, slot: 0, pos: 0, rate: 1, len: 0, i: 0, a: 0, gl: 0, gr: 0 });
      // the four-track: one cassette, four tracks side by side, one transport
      this.tm = { b: null, len: 0, pos: 0, z: 0, la: -1, lb: -1, side: 0, st: 0, rec: 0, vel: 0, half: 0, pitch: 0, inp: 0, master: 0.8, mon: 0, wp: 0, fp: 0, fr: 0, thump: 0, thp: 0, gen: 0, mot: 0, mz: 0, end: 0, mv: [0, 0], mpk: 0,
        tr: [0, 1, 2, 3].map(i => ({ arm: 0, trim: 1, hi: 0, lo: 0, send: 0, pan: (i - 1.5) * 0.4, lvl: 0.8, vu: 0, pk: 0, zl: 0, zh: 0, zb: 0, zr: 0, zr2: 0, wi: -1 })) };
      this.birds = []; for (let i = 0; i < 5; i++) this.birds.push({ on: 0, syl: [], si: 0, t: 0, ph: 0, mp: 0, ap: 0, gl: 0, gr: 0, g: 0, kind: 0, tpos: 0 });
      this.cre = []; for (let i = 0; i < 3; i++) this.cre.push({ on: 0, t: 0, dur: 1, ph: 0, f0: 90, f1: 70, sub: 0, br: 0.1, fa: [new Svf(), new Svf(), new Svf()], va: [600, 1000, 2400], vb: [300, 800, 2200], gl: 0, gr: 0, g: 0, k: 0, vib: 0, jit: 0 });
      this.ly = { on: 0, n: 0, f: new Float64Array(8), hold: new Float64Array(8), env: new Float64Array(8), ph: new Float64Array(8), o: new Float64Array(8), fm: 0.2, cross: 0.1, drive: 1, dmix: 0.3, dt: 0.31, dfb: 0.5, dmod: 0.2, k: 1, dl: new Float32Array(sr * 2 | 0), dw: 0, lf: 0, lp: 0 };
      // reverb: eight delay lines mixed by a Householder matrix
      this.rvl = [1423, 1637, 1877, 2053, 2281, 2543, 2797, 3041].map(n => new Float32Array(Math.floor(n * sr / 44100 * 2.2) + 8)); this.rvi = new Int32Array(8); this.rvz = new Float64Array(8); this.rvn = new Int32Array(8);
      this.seq = { on: 0, bpm: 84, swing: 0, t: 0, step: 0, lanes: [] }; this.ghosts = []; this.BUS = ['bL', 'bR', 'bS', 'bE', 'mW', 'mX', 'mY', 'mZ', 'hL', 'hR', 'xA', 'xb', 'fb', 'hb', 'nL', 'nR', 'xLn', 'pA']; for (const k of this.BUS) this[k] = new Float32Array(128);
      this.hear(this.ly, [0, 1.7, -0.6], 6, 1.5); this.hear(this.dk, [0, 1.7, -2], 12);
      this.peak = 0; this.frame = 0; this.out = null; this.last = 0; this.ev = []; this.hits = 0; this.atq = []; this.sh = []; for (let i = 0; i < 12; i++) this.sh.push({ on: 0, age: 0, k: 1 }); this.webs = new Map(); this.ol = new Map(); this.pk = { on: 0, p: [0, 0, 0] }; this.pF = new Float32Array(128);
    }
    // ---------- resonators
    tune(v, d) {
      const sr = this.sr, m = MATS[d.mat] || MATS.wood, f0 = clamp(m.f * (d.tune || 1) / Math.pow(d.size || 1, m.sp), 18, 9000), ring = m.t * (d.ring || 1) * (0.6 + 0.4 * (d.size || 1)); let n = 0, r1 = 0.999;
      const R = m.r === 's' || m.r === 'h' || m.r === 'o' ? null : m.r; v.harm = R ? 0 : 1;
      // a part built on the table brings its own modes, worked out from its length, thickness, tension, fill and hold
      if (d.modes) { const M = d.modes; for (let k = 0; k < M.f.length && n < NM; k++) { const f = M.f[k]; if (!(f > 12) || f > sr * 0.45) continue; const r = Math.exp(-6.91 / (Math.max(0.01, M.t[k]) * sr)), w = TAU * f / sr; if (!n) r1 = r; v.a1[n] = 2 * r * Math.cos(w); v.a2[n] = r * r; v.gi[n] = M.g[k] * Math.sin(w); n++; } }
      else for (let k = 0; k < NM; k++) { let ratio; if (R) { if (k >= R.length) break; ratio = R[k]; } else if (m.r === 's') ratio = (k + 1) * Math.sqrt(1 + (m.B || 0) * (k + 1) * (k + 1)); else if (m.r === 'h') ratio = k + 1; else ratio = 2 * k + 1;
        const f = f0 * ratio * (1 + (d.det || 0) * (this.rng.next() - 0.5) * 0.02); if (f > sr * 0.45) break; const t = ring / (1 + m.hd * (ratio - 1)), r = Math.exp(-6.91 / (Math.max(0.01, t) * sr)), w = TAU * f / sr; if (k === 0) r1 = r;
        let g = 1 / (1 + 0.55 * k); if (m.r === 's') g *= Math.abs(Math.sin((k + 1) * Math.PI * (d.pluck || 0.23))) + 0.08; v.a1[n] = 2 * r * Math.cos(w); v.a2[n] = r * r; v.gi[n] = g * Math.sin(w); n++; }
      v.n = n; v.f0 = d.modes && d.modes.f.length ? clamp(d.modes.f[0], 18, 9000) : f0; { let G = 1e-9; for (let k = 0; k < n; k++) { const r = Math.sqrt(v.a2[k]), cw = v.a1[k] / (2 * r), sw = Math.sqrt(Math.max(1e-9, 1 - cw * cw)); G = Math.max(G, Math.abs(v.gi[k]) / sw / (2 * (1 - r))); } v.G = G; } v.ks = (1 - r1) * 9; v.nz = m.nz; v.area = d.area || 1; v.wsus = d.wsus || (v.harm ? 3 : 2);
      if (d.body) { const b = MATS[d.body] || MATS.wood, bf = b.f / Math.pow(d.bsize || 1, b.sp); for (let k = 0; k < 3; k++) v.bf[k].set(bf * (Array.isArray(b.r) ? b.r[k] || (k + 1) : k + 1), 3 + b.t * 6, sr); v.bm = d.bmix === undefined ? 0.55 : d.bmix; } else v.bm = 0;
    }
    // Every sound has a place in the world. The ears and the recorder each hear it from where they are: e* are the gains to the ears, q* to the capsules.
    at(d) { if (d && d.p) return d.p; const e = this.ear, pan = clamp(d && d.pan || 0, -1, 1), dist = Math.max(0, d && d.dist || 0), s = pan * dist, f = Math.sqrt(1 - pan * pan) * dist; return [e.p[0] + e.r[0] * s + e.h[0] * f, e.p[1], e.p[2] + e.r[2] * s + e.h[2] * f]; }
    // how many walls stand between two points. The game gives the walls as boxes; a doorway is a gap between boxes, so sound gets through it.
    occ(a, b) { const W = this.walls, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; let k = 0; for (let i = 0; i < W.length && k < 2; i++) { const w = W[i]; let t0 = 0.02, t1 = 0.98;
        if (dx > -1e-6 && dx < 1e-6) { if (a[0] < w[0] || a[0] > w[2]) continue; } else { let u = (w[0] - a[0]) / dx, v = (w[2] - a[0]) / dx; if (u > v) { const q = u; u = v; v = q; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) continue; }
        if (dz > -1e-6 && dz < 1e-6) { if (a[2] < w[1] || a[2] > w[3]) continue; } else { let u = (w[1] - a[2]) / dz, v = (w[3] - a[2]) / dz; if (u > v) { const q = u; u = v; v = q; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) continue; }
        const y = a[1] + dy * (t0 + t1) * 0.5; if (y > w[4] && y < w[5]) k++; } return k; }
    // What the ears and the recorder each get of a sound at p.
    // Ears, on headphones (after Brown and Duda's structural model): the far ear hears later (dl, dr) and duller (al, ar: a shelf above about 1.2 kHz),
    // a near source is louder in the near ear (bl, br), and three short echoes from the outer ear (t1..t3) move with height. On loudspeakers: level only (eL, eR).
    // Recorder: the sound arrives at one point from one direction, kept as W, X, Y, Z; the two capsules, or any other aim, are worked out from those.
    hear(s, p, ref, pw) { s.p = p; s.rf = ref || 5; s.pw = pw || 1.6; const e = this.ear, m = this.mic, k = s.k === undefined ? 1 : s.k, sr = this.sr, hasW = this.walls.length > 0, cy = 1 + (this.env.carry || 0);
      let dx = p[0] - e.p[0], dy = p[1] - e.p[1], dz = p[2] - e.p[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz); const oe = hasW && d > 0.3 ? this.occ(e.p, p) : 0, og = oe === 0 ? 1 : oe === 1 ? 0.5 : 0.3, g = og / (1 + Math.pow(d / (s.rf * cy), s.pw)), cl = d < 0.5 ? d * 2 : 1;
      const lat = d > 0.01 ? clamp((dx * e.r[0] + dz * e.r[2]) / d, -1, 1) * cl : 0, fr = d > 0.01 ? (dx * e.h[0] + dz * e.h[2]) / d : 1, up = d > 0.01 ? clamp(dy / d, -1, 1) * cl : 0;
      s.g = g; s.gk = g * k; s.es = (0.12 + 0.6 * d / (d + 14)) * g * k * (oe ? 1.6 : 1); s.lc = clamp(1 - Math.exp(-TAU * (15000 / (1 + d / (10 * cy))) * (oe === 0 ? 1 : oe === 1 ? 0.1 : 0.045) / sr), 0.01, 1);
      const a = (lat + 1) * Math.PI / 4; s.eL = Math.cos(a) * g * k; s.eR = Math.sin(a) * g * k;
      const ts = 0.0875 / 343 * (Math.asin(lat) + lat) * sr, bk = 1 - 0.35 * (fr < 0 ? -fr : 0), near = (d < 0.25 ? 4 : d < 1 ? 1 / d : 1) - 1; s.tl = 1 + (ts > 0 ? ts : 0); s.tr = 1 + (ts < 0 ? -ts : 0);
      s.al = (1.05 + 0.95 * Math.cos(Math.min(Math.PI, Math.acos(-lat) * 1.2))) * bk; s.ar = (1.05 + 0.95 * Math.cos(Math.min(Math.PI, Math.acos(lat) * 1.2))) * bk; s.gL = g * k * 0.62 * (lat < 0 ? 1 - 0.6 * lat * near : 1 / (1 + 0.3 * lat * near)); s.gR = g * k * 0.62 * (lat > 0 ? 1 + 0.6 * lat * near : 1 / (1 - 0.3 * lat * near));
      const c2 = Math.cos(Math.atan2(lat, fr) / 2), h = Math.PI / 2 - Math.asin(up), q = sr / 44100; s.t1 = (c2 * Math.sin(h) + 2) * q; s.t2 = (5 * c2 * Math.sin(0.5 * h) + 4) * q; s.t3 = (5 * c2 * Math.sin(0.5 * h) + 7) * q;
      dx = p[0] - m.p[0]; dy = p[1] - m.p[1]; dz = p[2] - m.p[2]; d = Math.sqrt(dx * dx + dy * dy + dz * dz); const om = hasW && d > 0.3 ? this.occ(m.p, p) : 0, gm = s.own ? 0 : (1 + 0.8 / (0.25 + d)) / (1 + Math.pow(d / (s.rf * cy), s.pw)) * k * (om === 0 ? 1 : om === 1 ? 0.5 : 0.3);
      s.qW = gm * 0.7071; if (d < 0.03) s.qX = s.qY = s.qZ = 0; else { s.qX = gm * dx / d; s.qY = gm * dy / d; s.qZ = gm * dz / d; } s.lm = clamp(1 - Math.exp(-TAU * (15000 / (1 + d / (10 * cy))) * (om === 0 ? 1 : om === 1 ? 0.1 : 0.045) / sr), 0.01, 1);
      // a contact microphone fixed to a thing hears that thing itself, wherever the recorder is; a tape-head pickup hears whatever hums, most when it is near
      if (this.ct && typeof s.key === 'string' && s.key.startsWith(this.ct) && !(s.key.charCodeAt(this.ct.length) >= 48 && s.key.charCodeAt(this.ct.length) <= 57)) { s.qW = 1.5 * k * 0.7071; s.qX = s.qY = s.qZ = 0; s.lm = 1; }
      else if (this.pk && (s.ex === 11 || s.ex === 12)) { s.qW += 2.5 * k / (1 + d * d * 0.5) * 0.7071; s.lm = 1; }
      // the record head of a tape loop strung in the open is one more point that hears
      if (this.pk && this.pk.on) { const q = this.pk.p; dx = p[0] - q[0]; dy = p[1] - q[1]; dz = p[2] - q[2]; d = Math.sqrt(dx * dx + dy * dy + dz * dz); s.gp = (1 + 0.8 / (0.25 + d)) / (1 + Math.pow(d / s.rf, s.pw)) * k * 0.5; } else s.gp = 0; }
    place(v, d) { this.hear(v, this.at(d)); }
    fresh(s) { s.cl = undefined; s.ze = s.zm = s.zl = s.zr = 0; if (s.rb) { s.rb.fill(0); s.ri.fill(0); } }
    // one sound into the air: to each ear, to the room (S), to the first reflections (E), and to the recorder's point in space
    emit(s, x, n) { if (s.gp) { const P = this.pA, g = s.gp; for (let i = 0; i < n; i++) P[i] += x[i] * g; } const L = this.bL, R = this.bR, S = this.bS, E = this.bE, W = this.mW, X = this.mX, Y = this.mY, Z = this.mZ, es = s.es, gk = s.gk, qw = s.qW, qx = s.qX, qy = s.qY, qz = s.qZ, lc = s.lc, lm = s.lm; let ze = s.ze || 0, zm = s.zm || 0;
      if (!this.bin) { const gl = s.eL, gr = s.eR; for (let i = 0; i < n; i++) { ze += (x[i] - ze) * lc; zm += (x[i] - zm) * lm; L[i] += ze * gl; R[i] += ze * gr; S[i] += ze * es; E[i] += ze * gk; W[i] += zm * qw; X[i] += zm * qx; Y[i] += zm * qy; Z[i] += zm * qz; } s.ze = ze; s.zm = zm; return; }
      if (!s.rb) { s.rb = new Float32Array(128); s.ri = new Float32Array(32); s.wi = 0; s.zl = 0; s.zr = 0; } if (s.cl === undefined) { s.cl = s.tl; s.cr = s.tr; }
      const rb = s.rb, ri = s.ri, hc = this.hc, al = s.al, ar = s.ar, gl = s.gL, gr = s.gR, dl = s.tl, dr = s.tr, t1 = s.t1, t2 = s.t2, t3 = s.t3, a1 = t1 | 0, f1 = t1 - a1, a2 = t2 | 0, f2 = t2 - a2, a3 = t3 | 0, f3 = t3 - a3; let wi = s.wi, cl = s.cl, cr = s.cr, zl = s.zl, zr = s.zr;
      for (let i = 0; i < n; i++) { const v = x[i]; ze += (v - ze) * lc; zm += (v - zm) * lm; ri[wi & 31] = ze;
        const xp = ze + 0.3 * (ri[(wi - a1) & 31] * (1 - f1) + ri[(wi - a1 - 1) & 31] * f1) - 0.42 * (ri[(wi - a2) & 31] * (1 - f2) + ri[(wi - a2 - 1) & 31] * f2) + 0.24 * (ri[(wi - a3) & 31] * (1 - f3) + ri[(wi - a3 - 1) & 31] * f3); rb[wi & 127] = xp;
        cl += (dl - cl) * 0.004; cr += (dr - cr) * 0.004; let i0 = cl | 0, f = cl - i0; const yl = rb[(wi - i0) & 127] * (1 - f) + rb[(wi - i0 - 1) & 127] * f; i0 = cr | 0; f = cr - i0; const yr = rb[(wi - i0) & 127] * (1 - f) + rb[(wi - i0 - 1) & 127] * f;
        zl += (yl - zl) * hc; zr += (yr - zr) * hc; L[i] += (zl + al * (yl - zl)) * gl; R[i] += (zr + ar * (yr - zr)) * gr; S[i] += ze * es; E[i] += ze * gk; W[i] += zm * qw; X[i] += zm * qx; Y[i] += zm * qy; Z[i] += zm * qz; wi++; }
      s.wi = wi & 1023; s.cl = cl; s.cr = cr; s.zl = zl; s.zr = zr; s.ze = ze; s.zm = zm; }
    // the ears or the recorder have moved: everything sounding is heard again from the new places
    pose(m) { const c = Math.cos, s = Math.sin, e = this.ear, k = this.mic; if (m.ear) { const y = m.ear[3]; e.p = [m.ear[0], m.ear[1], m.ear[2]]; e.h = [-s(y), 0, -c(y)]; e.r = [c(y), 0, -s(y)]; }
      if (m.mic) { const y = m.mic[3], t = m.mic[4], f = [-s(y) * c(t), s(t), -c(y) * c(t)], r = [c(y), 0, -s(y)], q = 0.7071; k.p = [m.mic[0], m.mic[1], m.mic[2]]; k.aL = [(f[0] - r[0]) * q, f[1] * q, (f[2] - r[2]) * q]; k.aR = [(f[0] + r[0]) * q, f[1] * q, (f[2] + r[2]) * q]; k.f = f; k.r = r; k.u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; }
      for (const x of ['handle', 'wind', 'indoor', 'mon', 'hp', 'cut']) if (m[x] !== undefined) k[x] = m[x]; if (m.gain !== undefined) k.gain = clamp(m.gain, 0, 40); if (m.bin !== undefined) this.bin = m.bin ? 1 : 0; if (m.deck !== undefined) this.hear(this.dk, m.deck, 12);
      if (m.src) { if (m.src.fire) { this.sF.p = m.src.fire; this.sF.w = 1; this.sF.k = 1; } if (m.src.hum) { this.sH.p = m.src.hum; this.sH.w = 1; this.sH.k = 0.75; } if (m.src.water !== undefined) this.sW = m.src.water; }
      for (const v of this.v) if (v.on && v.p) this.hear(v, v.p); for (const b of this.birds) if (b.on && b.p) this.hear(b, b.p, b.rf, b.pw); for (const x of this.cre) if (x.on && x.p) this.hear(x, x.p, x.rf, x.pw); for (const b of this.bub) if (b.e > 1e-4 && b.p) this.hear(b, b.p, b.rf, b.pw);
      for (const p of this.tp) if (p.on && p.p) this.hear(p, p.own ? k.p : p.p, 5); this.hear(this.ly, this.ly.p, 6, 1.5); if (this.sF.w) this.hear(this.sF, this.sF.p, 5, 1.7); if (this.sH.w) this.hear(this.sH, this.sH.p, 4, 2); this.hear(this.dk, this.dk.p, 12); }
    setEr(list) { const sr = this.sr, T = this.er.taps; for (let i = 0; i < 8; i++) { const t = T[i], q = list && list[i]; if (!q) { t.g = 0; continue; } const a = (clamp(q[2] || 0, -1, 1) + 1) * Math.PI / 4; t.d = clamp(q[0] * sr, 2, 8000); t.g = q[1]; t.gl = Math.cos(a); t.gr = Math.sin(a); t.c = 1 - Math.exp(-TAU * (q[3] || 6000) / sr); if (t.cg < 1e-4) t.cd = t.d; } }
    voice(key, d) {
      let i = this.keys.get(key); if (i !== undefined && this.v[i].key === key) { const v = this.v[i]; if (d && d.retune) this.tune(v, d); return v; }
      let best = -1, be = 1e9; for (let k = 0; k < NV; k++) { const v = this.v[k]; if (!v.on) { best = k; break; } const e = v.en + (v.ex || v.xin ? 10 : 0); if (e < be) { be = e; best = k; } }
      const v = this.v[best]; if (v.key !== null) this.keys.delete(v.key); v.reset(); v.key = key; v.on = 1; this.keys.set(key, best); this.tune(v, d); return v;
    }
    // d: {mat,size,tune,body,bsize,pan,dist}; hard 0..1 (felt..steel), vel 0..1
    strike(key, d, vel, hard) { this.hits++; const v = this.voice(key, d); this.place(v, d); const h = clamp(hard === undefined ? 0.6 : hard, 0, 1); v.se += clamp(vel, 0, 1.5) * (0.6 + 0.8 * h) * 0.14 * clamp(Math.sqrt(v.f0 / 500), 0.3, 1); v.sd = Math.exp(-1 / (this.sr * (0.0004 + (1 - h) * (1 - h) * 0.006))); v.sc = clamp(0.03 + h * h * 0.9, 0.02, 1); v.age = 0; return v; }
    // kind: 1 scrape, 2 bow, 3 breath, 4 rain falls on it, 5 wind plays it. amt 0 stops it.
    sustain(key, d, kind, amt, hold) { if (amt <= 0) { const i = this.keys.get(key); if (i !== undefined) { this.v[i].at = 0; if (kind >= 4 && !(kind >= 6 && kind <= 8)) this.v[i].ex = 0; } return; } const v = this.voice(key, d); this.place(v, d); v.ex = kind; v.ef = d.edge || 0; if (kind === 8) { const want = 500 + 1500 * clamp(amt, 0, 1); let bf = v.f0, bd = 1e9; for (let k = 0; k < v.n; k++) { const r = Math.sqrt(v.a2[k]), f = Math.acos(clamp(v.a1[k] / (2 * r), -1, 1)) * this.sr / TAU; if (Math.abs(f - want) < bd) { bd = Math.abs(f - want); bf = f; } } v.ef = bf; } v.at = clamp(amt, 0, 1.5); v.hold = hold ? Math.floor(hold * this.sr) : 0; return v; }
    bank(v, n, out) {
      const rng = this.rng, sr = this.sr, a1 = v.a1, a2 = v.a2, gi = v.gi, y1 = v.y1, y2 = v.y2, nm = v.n, xin = v.xin, xg = v.xg, jin = v.jn ? v.jin : null, gust = this.gust, rainRate = this.es.rain * this.es.rain * (1 - this.es.indoor) * v.area * 26 / sr; let en = 0, ec = 0, eg = 0; const er = 0.996; if (v.ex === 9) { const w = TAU * clamp((v.ef || v.f0) * (0.45 + 1.1 * gust), 30, sr * 0.4) / sr; ec = 2 * er * Math.cos(w); eg = (1 - er) * 2 * Math.sin(w); }
      for (let i = 0; i < n; i++) {
        let x = 0;
        if (v.se > 1e-6 || v.sl > 1e-7 || v.sl < -1e-7) { const e = v.se * ((1 - v.nz) + v.nz * (rng.next() * 2 - 1)); v.se *= v.sd; v.sl += (e - v.sl) * v.sc; x = v.sl; }
        if (v.ex) {
          if (v.hold > 0 && --v.hold === 0) v.at = 0; v.am += (v.at - v.am) * 0.0006; const am = v.am; if (am < 1e-4 && v.at === 0) { if (v.ex < 4 || (v.ex >= 6 && v.ex <= 8)) v.ex = 0; v.am = 0; }
          else if (v.ex === 1) { v.ph += (18 + am * 190) * (0.6 + 0.8 * rng.next()) / sr; if (v.ph >= 1) { v.ph -= 1; v.pe = 0.3 + rng.next(); } v.pe *= 0.9965; x += (rng.next() * 2 - 1) * (v.pe + 0.12) * am * 0.16 * Math.max(v.ks * 6, 0.05); }
          else if (v.ex === 2) { v.ph += v.f0 / sr; if (v.ph >= 1) v.ph -= 1; v.pe += ((rng.next() - 0.5) - v.pe) * 0.002; const fr = 0.75 + v.pe * 1.2; x += am * fr * v.ks * (v.harm ? (2 * v.ph - 1) * 0.3 + (rng.next() - 0.5) * 0.12 : (2 * v.ph - 1) * 0.2 + (rng.next() - 0.5) * 1.1); }
          else if (v.ex === 3) { v.br += ((rng.next() * 2 - 1) - v.br) * 0.25; x += am * v.ks * (v.br * (0.8 + 2.5 * Math.max(-1, Math.min(1, v.last * 6))) + 0.15 * Math.tanh(v.last * 8)) * 0.8; }
          else if (v.ex === 4) { if (rng.next() < rainRate * am) v.se += 0.01 + 0.05 * rng.next() * rng.next(), v.sd = 0.9, v.sc = 0.7; }
          else if (v.ex === 5) { const w = am * gust * gust; if (v.wsus === 3) { v.br += ((rng.next() * 2 - 1) - v.br) * 0.25; x += w * v.ks * v.br * (0.8 + 2 * Math.max(-1, Math.min(1, v.last * 6))); } else { v.ph += v.f0 / sr; if (v.ph >= 1) v.ph -= 1; x += w * v.ks * ((2 * v.ph - 1) * 0.3 + (rng.next() - 0.5) * 0.9); } }
          // M6. Rolling: a rumble that turns with the thing, and a bump once a turn. Dragging: long slow grabs and releases. Squeaking: stick and slip fast enough to be a pitch, in fits; the pitch is whichever of the thing's own modes the pressure finds (harder, higher).
          else if (v.ex === 6) { v.ph += (2 + am * 14) / sr; if (v.ph >= 1) { v.ph -= 1; v.se += 0.012 * am * (0.5 + rng.next()); v.sd = 0.9; v.sc = 0.5; } v.br += ((rng.next() * 2 - 1) - v.br) * (0.01 + 0.06 * am); x += v.br * am * (1 + 0.5 * Math.sin(TAU * v.ph)) * 0.5 * Math.max(v.ks * 6, 0.05); }
          else if (v.ex === 7) { v.ph += (4 + am * 40) * (0.5 + rng.next()) / sr; if (v.ph >= 1) { v.ph -= 1; v.pe = 0.5 + rng.next(); } v.pe *= 0.9992; v.br += ((rng.next() * 2 - 1) - v.br) * 0.08; x += v.br * (v.pe + 0.25) * am * 0.5 * Math.max(v.ks * 6, 0.05); }
          else if (v.ex === 8) { v.br += ((rng.next() * 2 - 1) - v.br) * 0.00008; v.pe += ((rng.next() - 0.5) - v.pe) * 0.003; v.ph += v.ef * (1 + 0.01 * v.pe) / sr; if (v.ph >= 1) v.ph -= 1; if (v.br > -0.002) x += am * v.ks * (2 * v.ph - 1) * 0.5; }
          // Wind across an edge: a narrow band of the wind's noise whose pitch climbs with the wind's speed. Sizzling: hiss with pops in it.
          else if (v.ex === 9) { const y = ec * v.e1 - er * er * v.e2 + (rng.next() * 2 - 1) * eg; v.e2 = v.e1; v.e1 = y; x += am * gust * gust * v.ks * y * 9; }
          else if (v.ex === 10) { const nn = rng.next() * 2 - 1; v.br += (nn - v.br) * 0.3; v.pe += ((rng.next() * 0.6 + 0.4) - v.pe) * 0.001; x += (nn - v.br) * am * v.pe * 0.12 * Math.max(v.ks * 6, 0.05); if (rng.next() < am * 30 / sr) { v.se += 0.03 * rng.next(); v.sd = 0.8; v.sc = 0.9; } }
          // Electricity. Hum: the mains at 50 Hz, loudest at twice that as iron does, with a crackle on each peak. A motor: a pulse train that takes its time to come up to speed.
          else if (v.ex === 11) { v.ph += 50 / sr; if (v.ph >= 1) v.ph -= 1; const p = TAU * v.ph, pk = Math.sin(p); x += am * v.ks * (0.3 * pk + Math.sin(2 * p) + 0.5 * Math.sin(4 * p) + 0.35 * Math.sin(6 * p) + (pk > 0.93 || pk < -0.93 ? (rng.next() - 0.5) * 0.8 : 0)) * 0.3; }
          else if (v.ex === 12) { v.sp += (am * 80 - v.sp) * 0.00004; v.ph += v.sp / sr; if (v.ph >= 1) v.ph -= 1; x += am * v.ks * ((2 * v.ph - 1) * 0.4 + (v.ph < 0.2 ? (rng.next() - 0.5) * 0.9 : 0)) * Math.min(1, v.sp / 20); }
        }
        if (xin) x += xin[i] * xg; if (jin) x += jin[i]; let s = 0; for (let k = 0; k < nm; k++) { const y = a1[k] * y1[k] - a2[k] * y2[k] + x * gi[k]; y2[k] = y1[k]; y1[k] = y; s += y; }
        v.last = s; if (v.bm > 0) s = s * (1 - v.bm) + v.bm * 1.6 * (v.bf[0].bp(s) + v.bf[1].bp(s) * 0.7 + v.bf[2].bp(s) * 0.5);
        out[i] = s; en += s * s;
      }
      return en; }
    runVoice(v, n) { const en = this.bank(v, n, this.xb); if (v.jn) { if (!v.jb || v.jb.length < n) v.jb = new Float32Array(Math.max(128, n)); for (let i = 0; i < n; i++) v.jb[i] = this.xb[i]; } this.emit(v, this.xb, n); v.en = Math.sqrt(en / n); v.age += n; if (v.en < 2e-5 && !v.ex && !v.xin && !v.jhot && v.se < 1e-6 && v.age > 2000) { this.keys.delete(v.key); v.on = 0; v.key = null; }
    }
    // what the recorder has just heard, given back from a place in the world, slower and (if asked) backwards: the last m.sec seconds of the ring, kept out of the card's files
    ringback(m) { const sr = this.sr, R = this.rb, N = R[0].length, n = Math.floor(clamp(m.sec || 3, 0.2, 12) * sr), b = [new Int16Array(n), new Int16Array(n)]; for (let i = 0; i < n; i++) { const j = ((this.rbw - n + i) % N + N) % N, k = m.rev ? n - 1 - i : i; b[0][k] = R[0][j]; b[1][k] = R[1][j]; } this.files.set('~back', { ch: 2, b, len: n, gen: 0 }); const rate = m.rate || 0.5; this.shot({ id: '~back', p: m.p, rate, g: m.g === undefined ? 0.8 : m.g, dur: n / sr / rate + 0.1, lp: m.lp }); }
    // joints between parts of a built thing: each is a dashpot between two banks, so what one does pulls on the other and energy goes both ways (a block late).
    // The joint acts a block late, so at some pitches it pushes where it should pull: its strength is set against the louder bank's own gain and shared among the joints that meet at a part, which keeps every loop's gain under one whatever is joined to whatever. A loose joint only bites past a gap, which rattles.
    jbuf(v, n) { v.jn = 1; if (!v.jin || v.jin.length < n) v.jin = new Float32Array(Math.max(128, n)); else v.jin.fill(0); if (!v.jb || v.jb.length < n) v.jb = new Float32Array(Math.max(128, n)); }
    runJoints(n) { if (!this.rigs.size) return; for (const R of this.rigs.values()) { for (const key in R.parts) { const i = this.keys.get(key); if (i !== undefined) { this.jbuf(this.v[i], n); this.v[i].jhot = 0; } }
        for (const j of R.joints) { if (j.k <= 0) continue; let ia = this.keys.get(j.a), ib = this.keys.get(j.b); if (ia === undefined && ib === undefined) continue;
          if (ia === undefined || ib === undefined) { const have = this.v[ia === undefined ? ib : ia]; if (have.en < 2e-4) continue; const key = ia === undefined ? j.a : j.b, d = R.parts[key]; if (!d) continue; const v = this.voice(key, d); this.place(v, d); v.age = 0; this.jbuf(v, n); ia = this.keys.get(j.a); ib = this.keys.get(j.b); if (ia === undefined || ib === undefined) continue; }
          const a = this.v[ia], b = this.v[ib]; if (!a.jb || !b.jb || !a.jin || !b.jin) continue; const c = j.k * 0.45 / (Math.max(a.G, b.G) * j.deg), A = a.jb, B = b.jb, ja = a.jin, jb = b.jin, bz = j.buzz || 0; let env = j.env || 0; if (a.en > 1e-4 || b.en > 1e-4) a.jhot = b.jhot = 1;
          for (let i = 0; i < n; i++) { let d = A[i] - B[i]; if (bz > 0) { const ad = d < 0 ? -d : d; env = ad > env ? ad : env * 0.9997; const gap = bz * 0.6 * env; d = ad > gap ? (d < 0 ? d + gap : d - gap) * (1 + 2 * bz) : 0; } jb[i] += c * d; ja[i] -= c * d; } j.env = env; } } }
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
    bird(kind, seed, pan, dist, p) { const b = this.birds.find(x => !x.on) || this.birds[0], r = new Rng(seed || (this.rng.next() * 1e9) | 0), syl = [], n = kind === 2 ? 6 + (r.next() * 9 | 0) : 3 + (r.next() * 6 | 0), base = kind === 1 ? 700 + r.next() * 500 : 1800 + r.next() * 2600;
      for (let i = 0; i < n; i++) { const t = r.next(), rep = kind === 2 && t < 0.25; syl.push({ dur: kind === 1 ? 0.12 + r.next() * 0.25 : 0.04 + r.next() * r.next() * 0.3, gap: 0.02 + r.next() * 0.16, f0: base * (0.6 + r.next()), f1: base * (0.4 + r.next() * 1.4), drop: r.next() < 0.22 ? 0.5 : 1, mr: [0.5, 1.41, 2, 3.07, 0.251][(r.next() * 5) | 0], mi: kind === 1 ? 3 + r.next() * 5 : r.next() * r.next() * 4, am: r.next() < 0.35 ? 25 + r.next() * 70 : 0, click: rep ? 1 : 0, mimic: kind === 2 && t > 0.7 ? 1 : 0, rate: 1.4 + r.next() * 1.8 }); }
      b.on = 1; b.syl = syl; b.si = 0; b.t = 0; b.kind = kind; b.tpos = r.next(); b.k = 0.5; this.fresh(b); this.hear(b, p || this.at({ pan, dist }), 9, 1.4); }
    runBirds(n) { const sr = this.sr, xb = this.xb, tape = this.files.get(this.mimic) || this.none, tb = tape.b[0];
      for (const b of this.birds) { if (!b.on) continue; let i = 0; for (; i < n; i++) { const s = b.syl[b.si]; if (!s) { b.on = 0; break; } const u = b.t / s.dur; let y = 0;
          if (u < 1) { const env = Math.sin(Math.PI * Math.min(1, u)) ** 0.7; if (s.mimic && tape.len > 2000) { const p = (b.tpos * tape.len + b.t * sr * s.rate) % tape.len; y = tb[p | 0] * K16 * env * 3; }
            else { let f = s.f0 + (s.f1 - s.f0) * u * u; if (u > 0.6) f *= s.drop; if (s.click) f *= 1 + 0.5 * Math.sin(b.t * 180); b.mp += TAU * f * s.mr / sr; b.ph += TAU * f / sr + Math.sin(b.mp) * s.mi * f / sr * 0.9; y = Math.sin(b.ph) * env * (s.am ? 0.5 + 0.5 * Math.sin(b.t * TAU * s.am) : 1) * 0.35; } }
          b.t += 1 / sr; if (b.t > s.dur + s.gap) { b.t = 0; b.si++; } xb[i] = y; } for (; i < n; i++) xb[i] = 0; this.emit(b, xb, n); } }
    // ---------- throats: a pulse train through three moving formants. sub drops every second pulse, which is what makes it sound wrong.
    creature(o) { const c = this.cre.find(x => !x.on) || this.cre[0]; Object.assign(c, { on: 1, t: 0, dur: o.dur || 1.5, f0: o.f0 || 90, f1: o.f1 || 70, sub: o.sub || 0, br: o.br === undefined ? 0.1 : o.br, va: o.va || [600, 1000, 2400], vb: o.vb || [300, 800, 2200], par: 0, vib: o.vib || 0, jit: o.jit || 0.01 }); c.k = o.gain || 0.6; this.fresh(c); this.hear(c, this.at(o), 8, 1.4); }
    runCre(n) { const sr = this.sr, xb = this.xb, rng = this.rng; for (const c of this.cre) { if (!c.on) continue; for (let j = 0; j < 3; j++) { const u = c.t / c.dur; c.fa[j].set(c.va[j] + (c.vb[j] - c.va[j]) * u, 9, sr); }
        let i = 0; for (; i < n; i++) { const u = c.t / c.dur; if (u >= 1) { c.on = 0; break; } const env = Math.min(1, u * 8) * Math.min(1, (1 - u) * 5), f = (c.f0 + (c.f1 - c.f0) * u) * (1 + c.vib * Math.sin(c.t * 31)) * (1 + c.jit * (rng.next() - 0.5));
          c.ph += f / sr; if (c.ph >= 1) { c.ph -= 1; c.par ^= 1; } const p = c.ph < 0.42 ? Math.sin(Math.PI * c.ph / 0.42) ** 2 - 0.2 : -0.2, x = p * (c.par ? 1 - c.sub : 1) + (rng.next() - 0.5) * c.br, y = (c.fa[0].bp(x) + c.fa[1].bp(x) * 0.6 + c.fa[2].bp(x) * 0.35) * env * 7; c.t += 1 / sr; xb[i] = y; } for (; i < n; i++) xb[i] = 0; this.emit(c, xb, n); } }
    // ---------- the drone box: pairs of oscillators that bend each other, into a delay that bends itself
    runLyra(n) { const y = this.ly; if (!y.on || !y.n) return; const sr = this.sr, xb = this.xb, N = y.dl.length; for (let i = 0; i < n; i++) { let s = 0, all = 0; for (let k = 0; k < y.n; k++) all += y.o[k];
        for (let k = 0; k < y.n; k++) { const pr = k ^ 1, a = Math.max(y.hold[k], y.env[k]); y.env[k] *= 0.99996; const f = y.f[k] * (1 + y.fm * 2 * (pr < y.n ? y.o[pr] : 0) + y.cross * (all - y.o[k]) * 0.6); y.ph[k] += f / sr; y.ph[k] -= Math.floor(y.ph[k]); const tri = 4 * Math.abs(y.ph[k] - 0.5) - 1; y.o[k] = Math.tanh(tri * (1 + y.drive * 0.8)) * a; s += y.o[k]; }
        s *= 0.5 / Math.sqrt(y.n); y.lf += TAU * 0.13 / sr; const dt = clamp(y.dt * (1 + y.dmod * (0.3 * Math.sin(y.lf) + y.lp * 1.5)), 0.01, 1.9) * sr, rp = (y.dw - dt + N * 4) % N, i0 = rp | 0, d = y.dl[i0] + (y.dl[(i0 + 1) % N] - y.dl[i0]) * (rp - i0); y.lp += (d - y.lp) * 0.001; y.dl[y.dw] = Math.tanh(s + d * y.dfb); y.dw = (y.dw + 1) % N;
        const o = Math.tanh((s + d * y.dmix * 1.4) * (1 + y.drive * 2)) * 0.3; xb[i] = o; } this.emit(y, xb, n); }
    // ---------- weather and places (after Farnell: rain is many small filtered ticks over a hiss, wind is noise through wandering filters)
    runEnv(n) { const e = this.es, t = this.env, sr = this.sr, rng = this.rng, L = this.bL, R = this.bR, S = this.bS, M0 = this.nL, M1 = this.nR, fb = this.fb, hb = this.hb, mk = this.mic; for (const k in t) e[k] += (t[k] - e[k]) * 0.02;
      this.gt += n / sr; this.gust += ((0.5 + 0.5 * Math.sin(this.gt * 0.31) * Math.sin(this.gt * 0.113 + 1) + 0.25 * Math.sin(this.gt * 1.7)) * e.wind - this.gust) * 0.01; const gu = Math.max(0, this.gust), out = 1 - e.indoor * 0.75, outM = 1 - mk.indoor * 0.75, soft = 1 - e.snow * 0.6;
      this.wf[0].set(180 + 500 * gu, 1.2, sr); this.wf[1].set(500 + 1300 * gu + 150 * Math.sin(this.gt * 0.7), 6, sr); this.wf[2].set(900 + 2400 * gu, 14, sr); this.rf[0].set(e.indoor > 0.5 ? 2600 : 5200, 0.7, sr); this.rf[1].set(e.indoor > 0.5 ? 900 : 380, 0.8, sr); this.ff.set(900, 1.2, sr);
      const rain = e.rain * e.rain, dropP = rain * (e.indoor > 0.5 ? 60 : 140) / sr, F = this.sF, H = this.sH, fire = e.fire, rE = 0.5 + 0.5 * out, rM = 0.5 + 0.5 * outM, dE = 0.3 + 0.7 * out, dM = 0.3 + 0.7 * outM, wE = gu * out * 0.5, wM = gu * outM * 0.5;
      // the fire and the hum have places if the world gave them; if not, a gain and a pan
      if (!F.w) { F.k = e.fireG; this.hear(F, this.at({ pan: e.firePan, dist: 2 }), 5, 1.7); } if (!H.w) { H.k = 0.75; this.hear(H, this.at({ pan: e.humPan, dist: 1.5 }), 4, 2); }
      for (let i = 0; i < n; i++) { const w1 = rng.next() * 2 - 1, w2 = rng.next() * 2 - 1; let l = 0, r = 0, a = 0, b = 0;
        const wn = this.wf[0].lp(w1) * 0.5 + this.wf[1].bp(w1) * 0.35 * gu + this.wf[2].bp(w2) * 0.12 * gu * gu, wr = wn * 0.8 + this.wf[1].b * 0.05; l += wn * wE; r += wr * wE; a += wn * wM; b += wr * wM;
        if (rain > 0.001) { const h = this.rf[0].bp(w2) * 0.16 + this.rf[1].lp(w1) * 0.1 * e.indoor, hl = h * rain * soft, hr = (h * 0.9 + w1 * 0.01) * rain * soft; l += hl * rE; r += hr * rE; a += hl * rM; b += hr * rM;
          if (rng.next() < dropP) { const d = this.dr[(rng.next() * 10) | 0]; d.e = 0.05 + 0.3 * rng.next() * rng.next(); d.d = Math.exp(-1 / (sr * (0.001 + 0.006 * rng.next()))); d.f.set(1500 + 6000 * rng.next(), 2 + 4 * rng.next(), sr); d.p = rng.next(); } }
        for (let k = 0; k < 10; k++) { const d = this.dr[k]; if (d.e > 1e-4) { const y = d.f.bp((rng.next() - 0.5) * d.e), yl = y * (1 - d.p), yr = y * d.p; d.e *= d.d; l += yl * dE; r += yr * dE; a += yl * dM; b += yr * dM; } }
        if (fire > 0.001) { if (rng.next() < 9 / sr) this.rl = 0.2 + rng.next(); this.rl *= 0.992; this.rr += ((rng.next() - 0.5) - this.rr) * 0.004; const f = (this.ff.bp(w1 * this.rl) * 0.7 + w2 * 0.012 + this.rr * 1.2 * (0.6 + 0.4 * Math.sin(this.gt * 9))) * fire; fb[i] = f; }
        if (e.hum > 0.001) { this.humPh += TAU * 50 / sr; const h = (Math.sin(this.humPh) * 0.5 + Math.sin(this.humPh * 2) * 0.35 + Math.sin(this.humPh * 3 + 0.4) * 0.2 + Math.sin(this.humPh * 7) * 0.05 * (1 + w1)) * e.hum * 0.05; hb[i] = h; }
        if (e.water > 0.001 && rng.next() < e.water * 16 / sr) { const f = 180 + 1400 * rng.next() * rng.next(), am = 0.03 + 0.1 * rng.next() * e.water, W = this.sW;
          // water has a shore: bubbles rise near whoever is listening, the ears or (when it is working) the recorder
          if (W) { const c = (this.recId >= 0 || mk.mon) && rng.next() < 0.5 ? mk.p : this.ear.p, dx = c[0] - W[0], dz = c[2] - W[2], d = Math.sqrt(dx * dx + dz * dz) || 1, q = Math.min(1, W[3] * 0.8 / d), an = rng.next() * TAU, rd = 3 * Math.sqrt(rng.next()); this.bubble(f, am, { p: [W[0] + dx * q + Math.cos(an) * rd, W[1], W[2] + dz * q + Math.sin(an) * rd] }, 5, 2); }
          else this.bubble(f, am, e.waterPan + (rng.next() - 0.5) * 0.5); }
        if (this.th > 1e-4) { this.thl += ((rng.next() - 0.5) * this.th - this.thl) * 0.004; this.th *= 1 - 0.6 / sr; l += this.thl * 9; r += this.thl * 8.5; a += this.thl * 9; b += this.thl * 8.5; S[i] += this.thl * 6; }
        L[i] += l; R[i] += r; S[i] += (l + r) * 0.08; M0[i] += a; M1[i] += b; }
      if (fire > 0.001) this.emit(F, fb, n); if (e.hum > 0.001) this.emit(H, hb, n); const xb = this.xb;
      for (const b of this.bub) { if (b.e < 1e-4) continue; for (let i = 0; i < n; i++) { b.ph += TAU * b.f / sr; b.f *= b.up; xb[i] = Math.sin(b.ph) * b.e; b.e *= b.d; } this.emit(b, xb, n); } }
    // what the recorder adds of its own: wind across the capsules (a low rumble, different in each), and the hand on the case
    runMic(n) { const m = this.mic, M0 = this.nL, M1 = this.nR, rng = this.rng, sr = this.sr, gu = Math.max(0, this.gust), wa = gu * gu * m.wind * (1 - m.indoor * 0.9) * 8, a = 1 - Math.exp(-TAU * 70 / sr), w = m.w; m.hs += (m.handle - m.hs) * 0.05; const h = m.hs, ha = 1 - Math.exp(-TAU * 140 / sr), tp = h * 7 / sr;
      if (wa < 1e-4 && h < 1e-3 && m.tap < 1e-4) return;
      for (let i = 0; i < n; i++) { const n0 = rng.next() * 2 - 1, n1 = rng.next() * 2 - 1; w[0] += (n0 - w[0]) * a; w[1] += (w[0] - w[1]) * a; w[2] += (n1 - w[2]) * a; w[3] += (w[2] - w[3]) * a;
        if (rng.next() < tp) m.tap = 0.3 + rng.next() * 0.7; m.tap *= 0.9985; m.hz[0] += (n0 * (h * 0.5 + m.tap * h) - m.hz[0]) * ha; m.hz[1] += (m.hz[0] - m.hz[1]) * ha; const hn = m.hz[1] * 9;
        M0[i] += w[1] * wa + hn; M1[i] += w[3] * wa + hn * 0.9; } }
    bubble(f, a, d, ref, pw) { const b = this.bub[(this.rng.next() * 8) | 0]; b.e = a; b.f = f; b.ph = 0; b.up = 1 + 2.2 / this.sr * (0.5 + this.rng.next()); b.d = Math.exp(-1 / (this.sr * (0.012 + 2.5 / f))); this.fresh(b); this.hear(b, this.at(typeof d === 'number' ? { pan: d, dist: 1 } : d || { pan: 0, dist: 1 }), ref, pw); }
    // one-off body and ground sounds
    event(o) { const rng = this.rng, d = { pan: o.pan || 0, dist: o.dist || 0 }; if (o.p) d.p = o.p; o = Object.assign({}, o, { type: o.ev || o.type });
      if (o.type === 'clap') { for (let k = 0; k < 4; k++) this.ev.push({ t: Math.floor(this.sr * (k * 0.009 + rng.next() * 0.004)), f: () => this.strike('clap' + k, Object.assign({ mat: 'flesh', size: 0.16 + k * 0.01, tune: 14 + k * 1.7, ring: 0.5 }, d), (o.vel || 0.9) * (k === 3 ? 1 : 0.5), 0.75) }); }
      else if (o.type === 'snap') { this.strike('snap', Object.assign({ mat: 'flesh', size: 0.1, tune: 32, ring: 0.35 }, d), o.vel || 0.8, 0.95); this.strike('snap2', Object.assign({ mat: 'bone', size: 0.2, tune: 1.6, ring: 0.12 }, d), 0.25, 0.9); }
      else if (o.type === 'twig') { const n = 2 + (rng.next() * 4 | 0); for (let k = 0; k < n; k++) this.ev.push({ t: Math.floor(this.sr * k * (0.004 + rng.next() * 0.02)), f: () => this.strike('twig' + k, Object.assign({ mat: 'wood', size: 0.12 + rng.next() * 0.1, ring: 0.25, det: 3 }, d), 0.5 + rng.next() * 0.5, 0.9) }); }
      else if (o.type === 'tear') { this.sustain('tear', Object.assign({ mat: 'flesh', size: 0.4, tune: 3, ring: 2 }, d), 1, 0.3, 0.5); for (let k = 0; k < 5; k++) this.ev.push({ t: Math.floor(this.sr * (0.05 + rng.next() * 0.45)), f: () => { this.strike('tear' + k, Object.assign({ mat: 'sinew', size: 0.3 + rng.next() * 0.3, tune: 2 + rng.next() * 3, ring: 0.2 }, d), 0.5, 0.8); this.bubble(300 + rng.next() * 600, 0.12, d); } }); }
      else if (o.type === 'step') { const g0 = o.ground || 'earth', wet = o.wet || 0, g = g0 === 'mud' || g0 === 'leaves' ? 'earth' : g0 === 'gravel' ? 'stone' : g0;
        // mud sucks at the foot, gravel is many small stones, leaves are a dry scuff
        if (g0 === 'mud') for (let k = 0; k < 3; k++) this.ev.push({ t: Math.floor(this.sr * (0.012 + k * 0.035 * rng.next())), f: () => this.bubble(110 + rng.next() * 260, 0.06 + 0.06 * wet, d) });
        else if (g0 === 'gravel') { const n = 3 + (rng.next() * 4 | 0); for (let k = 0; k < n; k++) this.ev.push({ t: Math.floor(this.sr * k * (0.006 + rng.next() * 0.02)), f: () => this.strike('grav' + k, Object.assign({ mat: 'stone', size: 0.05 + rng.next() * 0.06, ring: 0.2, det: 4 }, d), (o.vel || 0.4) * (0.5 + rng.next()), 0.9) }); }
        else if (g0 === 'leaves') this.sustain('leafstep', Object.assign({ mat: 'wood', size: 0.07, ring: 0.25 }, d), 1, 0.5 * (1 - wet * 0.5), 0.16); this.strike('step', Object.assign({ mat: g === 'wood' ? 'wood' : g === 'metal' ? 'metal' : g === 'stone' ? 'stone' : 'earth', size: g === 'wood' ? 2.2 : g === 'metal' ? 1.6 : 1, ring: g === 'wood' ? 0.5 : g === 'metal' ? 0.15 : 1 }, d), (o.vel || 0.4) * (g === 'snow' ? 0.3 : 1), g === 'earth' || g === 'snow' ? 0.25 : 0.5);
        if (g === 'snow') this.sustain('crunch', { mat: 'stone', size: 0.05, ring: 0.6, pan: 0, dist: 0 }, 1, 0.55, 0.12); else if (wet > 0.2 && g === 'earth') this.bubble(250 + rng.next() * 500, 0.05 * wet, 0); else if (g === 'earth') this.sustain('crunch', { mat: 'stone', size: 0.2, ring: 0.5, pan: 0, dist: 0 }, 1, 0.2, 0.06); }
      // M11: water drummed with the hands. 0 a flat slap, 1 a cupped hand driven under (the air it carries down is the note), 2 a scoop (a run of bubbles rising), 3 wading
      else if (o.type === 'wdrum') { const v = o.vel || 0.7, f = o.f || 110, k = o.kind | 0;
        if (k === 1) { this.bubble(f, v * 0.55, d); this.bubble(f * 2.02, v * 0.2, d); for (let i = 0; i < 5; i++) this.ev.push({ t: Math.floor(this.sr * (0.05 + rng.next() * 0.18)), f: () => this.bubble(f * (3 + rng.next() * 6), v * 0.07, d) }); }
        else if (k === 2) { for (let i = 0; i < 7; i++) { const fi = f * 2.4 * Math.pow(1.17, i); this.ev.push({ t: Math.floor(this.sr * i * 0.013), f: () => this.bubble(fi, v * (0.26 - i * 0.022), d) }); } }
        else if (k === 3) { for (let i = 0; i < 6; i++) this.ev.push({ t: Math.floor(this.sr * rng.next() * 0.16), f: () => this.bubble(350 + rng.next() * 900, v * 0.09, d) }); }
        else { this.strike('wd' + ((f | 0) % 4), Object.assign({ mat: 'flesh', size: 0.22, tune: 20, ring: 0.35 }, d), v * 0.8, 0.8); for (let i = 0; i < 4; i++) this.ev.push({ t: Math.floor(this.sr * rng.next() * 0.03), f: () => this.bubble(900 + rng.next() * 1900, v * 0.16, d) }); } }
      else if (o.type === 'pour') { for (let k = 0; k < 14; k++) this.ev.push({ t: Math.floor(this.sr * rng.next() * 0.6), f: () => this.bubble((o.f || 500) * (0.6 + rng.next() * 1.6), 0.1, d) }); }
      // M6. Crumpling: many small cracks of the stuff, thick at first and thinning; crushing is the same with one large blow under it. A spark: a crack, then a moment of mains buzz. A relay: two contacts and the frame they sit in. A drip: one drop, pitched by the size of the pool.
      else if (o.type === 'crumple' || o.type === 'crush') { const mat = o.mat || 'plastic', big = o.type === 'crush', n = big ? 26 : 16, T = big ? 0.5 : 0.8; if (big) this.strike('crush', Object.assign({ mat, size: 0.7, ring: 0.6 }, d), o.vel || 0.9, 0.5); for (let k = 0; k < n; k++) { const u = rng.next(); this.ev.push({ t: Math.floor(this.sr * T * u * u), f: () => this.strike('crm' + (k % 6), Object.assign({ mat, size: 0.08 + rng.next() * 0.18, ring: 0.5, det: 6 }, d), (o.vel || 0.6) * (0.25 + 0.75 * rng.next()), 0.95) }); } }
      else if (o.type === 'spark') { this.strike('spark', Object.assign({ mat: 'glass', size: 0.05, tune: 3, ring: 0.03 }, d), o.vel || 0.9, 1); this.sustain('sparkz', Object.assign({ mat: o.mat || 'copper', size: 0.3, ring: 0.3 }, d), 11, 1.2, 0.04 + 0.1 * rng.next()); }
      else if (o.type === 'relay') { this.strike('relay', Object.assign({ mat: 'tine', size: 0.08, ring: 0.05 }, d), o.vel || 0.6, 1); this.ev.push({ t: Math.floor(this.sr * (0.004 + 0.004 * rng.next())), f: () => this.strike('relay2', Object.assign({ mat: o.mat || 'plastic', size: 0.25, ring: 0.6 }, d), (o.vel || 0.6) * 0.7, 0.8) }); }
      else if (o.type === 'drip') { this.bubble(o.f || 900, o.vel || 0.2, d); if (o.mat) this.strike('drip' + ((o.f | 0) % 5), Object.assign({ mat: o.mat, size: o.size || 0.4, ring: 0.6 }, d), (o.vel || 0.2) * 0.5, 0.6); }
      else if (o.type === 'thunder') this.th = 0.5 + rng.next() * 0.5;
      else if (o.type === 'solder') { this.sustain('solder', { mat: 'tine', size: 0.05, ring: 0.02, pan: 0, dist: 0.3 }, 1, 0.25, 0.35); } }
    // ---------- tape: recording, playing, grains (Roads: a cloud is many short windowed pieces, scattered in time, place and pitch)
    // a four-channel take is a point in space with its directions kept: aim two capsules into it afterwards. turn: to the right, tilt: up, wid: half the angle between them
    aim(turn, tilt, wid) { const t = turn || 0, e = tilt || 0, w = wid === undefined ? Math.PI / 4 : wid, c = Math.cos(e); return [[Math.cos(t - w) * c, Math.sin(t - w) * c, Math.sin(e)], [Math.cos(t + w) * c, Math.sin(t + w) * c, Math.sin(e)]]; }
    runTape(n) { const L = this.bL, R = this.bR, S = this.bS, W = this.mW, X = this.mX, Y = this.mY, Z = this.mZ, HL = this.hL, HR = this.hR, XA = this.xA, LN = this.xLn, sr = this.sr, rng = this.rng, dk = this.dk, dg = dk.g, qw = dk.qW, qx = dk.qX, qy = dk.qY, qz = dk.qZ;
      // players: in the phones (hd), out of a speaker somewhere in the world (p), or in the air from the deck at camp.
      // A speaker held against a thing (drv) drives that thing: what was on the tape becomes what excites its modes.
      for (const p of this.tp) { if (p.dv && (!p.on || !p.drv || p.dv.key !== p.drv)) { if (p.dv.key === p.drv || p.dv.xin === p.ob) p.dv.xin = null; p.dv = null; } if (!p.on) continue; const tp = this.files.get(p.id); if (!tp || tp.len < 64) { p.on = 0; continue; }
        const four = tp.ch === 4, b0 = tp.b[0], b1 = tp.b[tp.ch > 1 ? 1 : 0], b2 = four ? tp.b[2] : b0, b3 = four ? tp.b[3] : b0, a = p.a, b = p.b > a ? Math.min(p.b, tp.len) : tp.len, st = tp.ch > 1 ? 1.4142 : 1, ob = p.ob, world = p.p && !p.hd && !p.line, ax = p.ax, ay = p.ay, vol = K16 * p.vol, snd = p.send; let i = 0;
        for (; i < n; i++) { const i0 = p.pos | 0, i1 = i0 + 1 < b ? i0 + 1 : a, fr = p.pos - i0; let yl, yr;
          if (four) { const w = b0[i0] + (b0[i1] - b0[i0]) * fr, f = b1[i0] + (b1[i1] - b1[i0]) * fr, r = b2[i0] + (b2[i1] - b2[i0]) * fr, u = b3[i0] + (b3[i1] - b3[i0]) * fr; yl = (w + f * ax[0] + r * ax[1] + u * ax[2]) * 0.5 * vol; yr = (w + f * ay[0] + r * ay[1] + u * ay[2]) * 0.5 * vol; }
          else { yl = (b0[i0] + (b0[i1] - b0[i0]) * fr) * vol; yr = (b1[i0] + (b1[i1] - b1[i0]) * fr) * vol; } p.pos += p.rate;
          if (p.line) LN[i] += (yl + yr) * 0.5; else if (p.hd) { HL[i] += yl; HR[i] += yr; } else if (world) { let y = (yl + yr) * 0.5; if (p.spk) y = Math.tanh(p.f2.lp(p.f1.hp(y)) * 2.2) * 0.6; ob[i] = y; }
          else { const ym = (yl + yr) * 0.5; L[i] += yl * p.gl * st * dg; R[i] += yr * p.gr * st * dg; S[i] += ym * 0.25 * dg; W[i] += ym * qw; X[i] += ym * qx; Y[i] += ym * qy; Z[i] += ym * qz; XA[i] += ym * snd; }
          if (p.pos >= b || p.pos < a) { if (p.loop) p.pos = clamp(p.pos >= b ? a + (p.pos - b) : b - (a - p.pos), a, b - 1e-3); else { p.on = 0; i++; break; } } }
        if (world) { for (; i < n; i++) ob[i] = 0; this.emit(p, ob, n); if (p.drv) { let v = p.dv; if (!v) { v = this.voice(p.drv, p.dd); this.place(v, p.dd); p.dv = v; p.dgc = 0.002; }
            // how hard the speaker grips the thing settles by itself, so a pipe and a drum both come back about as loud as what went in
            let q = 0; for (let j = 0; j < n; j++) q += ob[j] * ob[j]; q = Math.sqrt(q / n); if (q > 1e-4 && v.en > 1e-7) p.dgc = clamp(p.dgc * Math.pow(clamp(q * p.dg / v.en, 0.25, 4), 0.06), 1e-5, 2); v.xin = ob; v.xg = p.dgc; } } }
      for (const c of this.clouds) { if (!c.on) continue; const tp = this.files.get(c.slot); if (!tp || tp.len < 512) continue; const pr = c.dens * n / sr; let k = Math.floor(pr) + (rng.next() < pr % 1 ? 1 : 0);
        while (k-- > 0) { const g = this.grains.find(x => !x.on); if (!g) break; const rate = c.pitch * Math.pow(2, (rng.next() - 0.5) * 2 * c.pscat) * (rng.next() < c.pscat * 0.3 ? -1 : 1), len = Math.floor(sr * c.dur * (0.5 + rng.next())), pan = clamp(c.pan + (rng.next() - 0.5) * 2 * c.width, -1, 1), a = (pan + 1) * Math.PI / 4;
          g.on = 1; g.slot = c.slot; g.ch = tp.ch === 2 && rng.next() < 0.5 ? 1 : 0; g.rate = rate; g.len = len; g.i = 0; g.pos = clamp(c.pos + (rng.next() - 0.5) * c.spread, 0, 1) * (tp.len - 1); g.a = c.g * (0.4 + 0.6 * rng.next()); g.gl = Math.cos(a); g.gr = Math.sin(a); g.snd = c.send || 0; } }
      for (const g of this.grains) { if (!g.on) continue; const tp = this.files.get(g.slot), m = tp ? tp.len : 0; if (m < 64) { g.on = 0; continue; } const gb = tp.b[g.ch < tp.ch ? g.ch : 0], snd = g.snd || 0;
        for (let i = 0; i < n; i++) { if (g.i >= g.len) { g.on = 0; break; } const w = 0.5 - 0.5 * Math.cos(TAU * g.i / g.len), p = ((g.pos % m) + m) % m, y = gb[p | 0] * K16 * w * g.a * 0.6; g.pos += g.rate; g.i++; L[i] += y * g.gl * dg; R[i] += y * g.gr * dg; S[i] += y * 0.3 * dg; W[i] += y * qw; X[i] += y * qx; Y[i] += y * qy; Z[i] += y * qz; XA[i] += y * snd; } } }
    // ---------- takes
    setFile(id, f) { const o = this.files.get(id); if (o) this.used -= o.len * o.ch; f.gen = (o ? o.gen : 0) + 1; this.files.set(id, f); this.used += f.len * f.ch; }
    delFile(id) { const o = this.files.get(id); if (o) { this.used -= o.len * o.ch; this.files.delete(id); } }
    // the recorder is always listening: the last half minute of what its capsules heard is kept in a ring. When the game says a distinct sound has begun,
    // follow the level at the capsules until it has rung out (back near what the air was before, or a hundredth of its peak, for 0.4 s; ten seconds at most) and say when it began and ended.
    hark(pk, n) { const sr = this.sr, e = this.henv = Math.max(pk, this.henv * Math.exp(-n / (sr * 0.12))), h = this.hk; if (!h) { this.hfl += (e - this.hfl) * Math.min(1, n / (sr * (e > this.hfl ? 0.5 : 5))); return; } const t = (this.frame + n) / sr; if (e > h.pk) h.pk = e;
      if (e > Math.max(h.fl * 1.25, h.pk * 0.01, 0.0012)) h.q = t; if ((t - h.q > 0.4 && t - h.t0 > 0.15) || t - h.t0 > 10) { if (h.pk > Math.max(h.fl * 1.4, 0.004)) this.heardN = [++this.hseq, h.key, Math.max(h.t0 - 0.25, t - ROLL_S + 0.5), Math.min(t, h.q + 0.3), h.pk]; this.hk = null; } }
    keep(m) { const sr = this.sr, N = this.rbN, t = this.frame, a = clamp(Math.floor(m.a * sr), Math.max(0, t - N + 1), t), b = clamp(Math.floor(m.b * sr), a, t), len = b - a; if (len < 64 || len * 2 > CARD_S * sr * 2 - this.used) return; const l = new Int16Array(len), r = new Int16Array(len); let k = ((this.rbw - (t - a)) % N + N) % N; for (let i = 0; i < len; i++) { l[i] = this.rb[0][k]; r[i] = this.rb[1][k]; if (++k >= N) k = 0; } this.setFile(m.id, { ch: 2, b: [l, r], len }); }
    recStop() { if (this.recId < 0) return; const n = this.recLen, b = []; for (let k = 0; k < this.recCh; k++) b.push(this.scr[k].slice(0, n)); if (n > 64) this.setFile(this.recId, { ch: this.recCh, b, len: n }); this.recId = -1; this.recLen = 0; }
    // ---------- four tracks. First press records, second closes the loop and plays; dub lays over; each has its own length, speed and direction.
    // The machine. Tape moves under the heads at a speed that is never quite steady (wow, flutter); what is armed is written, and written tape replaces what was there;
    // what goes on is rounded off as it gets louder, and loses its top (more at half speed); what comes off has a bump in the bass and hiss on it. Every bounce is another pass through all of that.
    runDeck(n, inp) { const d = this.tm, sr = this.sr, rng = this.rng, L = this.bL, R = this.bR, HL = this.hL, HR = this.hR, W = this.mW, X = this.mX, Y = this.mY, Z = this.mZ, XA = this.xA, LN = this.xLn, dk = this.dk, dg = dk.g, T = d.tr, kb = 1 - Math.exp(-n / (sr * 0.065));
      if (d.b && (d.st === 2 || d.st === 3)) { d.pos += (d.st === 3 ? 1 : -1) * n * TPS * 16; d.rec = 0; if (d.pos <= 0) { d.pos = 0; d.st = 0; d.end = 1; } else if (d.pos >= d.len - 1) { d.pos = d.len - 1; d.st = 0; d.end = 1; } }
      const tgt = d.b && d.st === 1 ? 1 : 0, run = d.b && (tgt || d.vel > 1e-4); d.mot += ((d.b && d.st > 1 ? 1 : tgt ? 0.3 : 0) - d.mot) * 0.08;
      if (run) { const kv = 1 - Math.exp(-1 / (sr * (tgt ? 0.09 : 0.05))), sp = 1 + d.pitch * 0.12, base = (d.half ? 0.5 : 1) * sp * TPS, len = d.len, side = d.side, b = d.b, rec = d.rec && d.st === 1, inp2 = d.inp, mon = d.mon, ms = d.master;
        const cl = 1 - Math.exp(-TAU * 180 / sr), ch = 1 - Math.exp(-TAU * 3200 / sr), cb = 1 - Math.exp(-TAU * 90 / sr), cr = 1 - Math.exp(-TAU * (d.half ? 4200 : 8500) * sp / sr), sq = [0, 0, 0, 0]; let mq0 = 0, mq1 = 0;
        for (const c of T) { c.gl = Math.pow(10, c.lo * 0.6) - 1; c.gh = Math.pow(10, c.hi * 0.6) - 1; const a = (c.pan + 1) * Math.PI / 4; c.pl = Math.cos(a) * 1.4142; c.pr = Math.sin(a) * 1.4142; }
        for (let i = 0; i < n; i++) { d.vel += (tgt - d.vel) * kv; d.wp += TAU * 0.55 / sr; d.fp += TAU * 7.3 / sr; d.fr += ((rng.next() - 0.5) - d.fr) * 0.002;
          const v = d.vel * base * (1 + 0.0016 * Math.sin(d.wp) + 0.0007 * Math.sin(d.wp * 2.37 + 1) + 0.0005 * Math.sin(d.fp) + d.fr * 0.004), p = d.pos, i0 = p | 0, fr = p - i0, i1 = i0 + 1 < len ? i0 + 1 : i0, a0 = side ? len - 1 - i0 : i0, a1 = side ? len - 1 - i1 : i1;
          let l = 0, r = 0, snd = 0, mix = 0, thv = 0; if (d.thump > 1e-5) { d.thp += TAU * 48 / sr; thv = d.thump * Math.sin(d.thp); d.thump *= 0.9985; }
          for (let t = 0; t < 4; t++) { const c = T[t]; if (rec && c.arm) continue; const bt = b[side ? 3 - t : t]; let y = (bt[a0] + (bt[a1] - bt[a0]) * fr) * K16 * d.vel; c.zb += (y - c.zb) * cb; y += c.zb * 0.4 + (rng.next() - 0.5) * 0.0018 * d.vel;
            c.zl += (y - c.zl) * cl; c.zh += (y - c.zh) * ch; y = (y + c.zl * c.gl + (y - c.zh) * c.gh) * c.lvl; sq[t] += y * y; if (y > 0.7 || y < -0.7) c.pk = sr * 0.5; l += y * c.pl; r += y * c.pr; snd += y * c.send; mix += y; }
          if (rec) for (let t = 0; t < 4; t++) { const c = T[t]; if (!c.arm) continue; const bt = b[side ? 3 - t : t], x = (inp2 === 2 ? mix : inp2 === 1 ? LN[i] : inp[i]) * c.trim + thv; c.zr += (x - c.zr) * cr; c.zr2 += (c.zr - c.zr2) * cr;
            if (i0 !== c.wi) { bt[a0] = (Math.tanh(c.zr2 * 1.4) * 0.72 + (rng.next() - 0.5) * 0.0036) * 32767; c.wi = i0; } const y = c.zr2 * c.lvl; sq[t] += y * y; if (c.zr2 > 0.7 || c.zr2 < -0.7) c.pk = sr * 0.5; l += y * c.pl; r += y * c.pr; snd += y * c.send; }
          d.pos = p + v; if (d.lb > d.la && d.pos >= d.lb) { d.pos = d.la + (d.pos - d.lb); d.thump = 0.05; d.thp = 0; } if (d.pos >= len - 1) { d.pos = len - 1; d.st = 0; d.vel = 0; d.rec = 0; d.end = 1; }
          l *= ms; r *= ms; mq0 += l * l; mq1 += r * r; if (l > 0.9 || l < -0.9 || r > 0.9 || r < -0.9) d.mpk = sr * 0.5; const m = (l + r) * 0.5; L[i] += l * dg; R[i] += r * dg; W[i] += m * dk.qW; X[i] += m * dk.qX; Y[i] += m * dk.qY; Z[i] += m * dk.qZ; HL[i] += l * mon; HR[i] += r * mon; XA[i] += snd; }
        if (rec) d.gen++; for (let t = 0; t < 4; t++) T[t].vu += (Math.sqrt(sq[t] / n) - T[t].vu) * kb; d.mv[0] += (Math.sqrt(mq0 / n) - d.mv[0]) * kb; d.mv[1] += (Math.sqrt(mq1 / n) - d.mv[1]) * kb; }
      else { for (const c of T) c.vu *= 1 - kb; d.mv[0] *= 1 - kb; d.mv[1] *= 1 - kb; }
      for (const c of T) if (c.pk > 0) c.pk -= n; if (d.mpk > 0) d.mpk -= n;
      // the motor and the spools can be heard, a little
      if (d.mot > 0.01) { const a = d.mot * 0.006, c = 1 - Math.exp(-TAU * (300 + 900 * d.mot) / sr); for (let i = 0; i < n; i++) { d.mz += ((rng.next() - 0.5) - d.mz) * c; const y = d.mz * a; L[i] += y * dg; R[i] += y * dg; W[i] += y * dk.qW; } } }
    deckCmd(m) { const d = this.tm, TR = this.sr * TPS, k = m.k;
      if (k === 'insert') { const len = Math.max(64, Math.floor((m.len || 30) * TR)), q = m.sr && m.sr !== this.sr ? m.sr / this.sr : 0; d.b = []; for (let t = 0; t < 4; t++) { let s = m.b && m.b[t]; if (s && q) { const o = new Int16Array(Math.min(len, Math.floor(s.length / q))); for (let i = 0; i < o.length; i++) { const p = i * q, i0 = p | 0; o[i] = s[i0] + ((s[i0 + 1] || 0) - s[i0]) * (p - i0); } s = o; } if (s && s.length === len) d.b.push(s); else { const a = new Int16Array(len); if (s) a.set(s.subarray(0, Math.min(len, s.length))); d.b.push(a); } }
        d.len = len; d.side = m.side ? 1 : 0; d.pos = clamp((m.pos || 0) * TR, 0, len - 1); d.z = (m.z || 0) * TR; d.la = m.la >= 0 && m.lb > m.la ? m.la * TR : -1; d.lb = d.la >= 0 ? Math.min(len - 1, m.lb * TR) : -1; d.st = 0; d.rec = 0; d.vel = 0; d.gen++; if (m.pre) this.ghostTape(d, m.pre); return; }
      if (k === 'eject') { const b = d.b, o = { b, side: d.side, pos: d.pos / TR, z: d.z / TR, la: d.la < 0 ? -1 : d.la / TR, lb: d.lb < 0 ? -1 : d.lb / TR, sr: this.sr }; d.b = null; d.len = 0; d.st = 0; d.rec = 0; d.vel = 0; d.pos = 0; d.la = d.lb = -1; return o; }
      if (k === 'dump') return d.b ? { b: d.b.map(x => x.slice()), side: d.side, pos: d.pos / TR, z: d.z / TR, la: d.la < 0 ? -1 : d.la / TR, lb: d.lb < 0 ? -1 : d.lb / TR, sr: this.sr } : null;
      if (k === 'play') { if (d.b) { d.st = 1; d.end = 0; if (d.pos >= d.len - 2) { d.st = 0; d.end = 1; } } } else if (k === 'stop') { d.st = 0; d.rec = 0; } else if (k === 'rew' || k === 'ff') { if (d.b) { d.st = k === 'rew' ? 2 : 3; d.rec = 0; d.end = 0; } }
      else if (k === 'rec') { const on = m.v === undefined ? !d.rec : !!m.v; if (on && !d.rec && d.st === 1 && d.tr.some(c => c.arm)) { d.thump = 0.22; d.thp = 0; } if (on) for (const c of d.tr) c.wi = -1; d.rec = on ? 1 : 0; }
      else if (k === 'zero') d.z = d.pos; else if (k === 'splice') { if (d.lb > d.la) { d.la = d.lb = -1; } else if (d.pos > d.z + TR * 0.2 && d.z >= 0) { d.la = d.z; d.lb = d.pos; d.pos = d.la; } }
      else if (k === 'flip') { if (d.b && d.st === 0) { const n = d.len - 1; d.side ^= 1; d.pos = n - d.pos; d.z = clamp(n - d.z, 0, n); if (d.lb > d.la) { const a = n - d.lb, b = n - d.la; d.la = a; d.lb = b; } } }
      else if (k === 'seek') { if (d.b) d.pos = clamp(m.v * TR, 0, d.len - 1); }
      else if (m.i !== undefined) { const c = d.tr[m.i]; if (c && k in c) c[k] = m.v; } else if (k in d) d[k] = m.v; }
    // a cassette someone left: slow notes with a wobble on two tracks and a low drone on a third. Made here, from nothing.
    ghostTape(d, seed) { const r = new Rng(seed), TR = this.sr * TPS, N = d.len, sc = [196, 220, 261.6, 293.7, 349.2, 392, 440]; let t = 0.4;
      while (t < N / TR - 2) { const f = sc[(r.next() * 7) | 0] * (r.next() < 0.3 ? 0.5 : 1), b = d.b[r.next() < 0.5 ? 0 : 1], m = Math.floor(TR * (1.5 + r.next() * 2)), s0 = Math.floor(t * TR), a = 0.12 + r.next() * 0.15;
        for (let i = 0; i < m && s0 + i < N; i++) { const u = i / TR, w = 1 + 0.004 * Math.sin(u * 3.1 + t), y = (Math.sin(TAU * f * u * w) + 0.5 * Math.sin(TAU * f * 2.76 * u * w) * Math.exp(-u * 3) + 0.25 * Math.sin(TAU * f * 5.4 * u) * Math.exp(-u * 8)) * Math.exp(-u * 1.6) * a * Math.min(1, i / 40); b[s0 + i] = clamp(b[s0 + i] + y * 32767, -23000, 23000); } t += 0.4 + r.next() * r.next() * 3; }
      for (let i = 0; i < N; i++) { const u = i / TR; d.b[2][i] = (Math.sin(TAU * 65.4 * u) * 0.5 + Math.sin(TAU * 98.1 * 1.003 * u) * 0.3) * (0.5 + 0.5 * Math.sin(u * 0.4)) * 0.12 * 32767; for (let k = 0; k < 3; k++) d.b[k][i] += (r.next() - 0.5) * 260; } }
    // what was sent comes back through the kept space, or through the kept thing, out of the deck
    runAux(n) { const x = this.aux, XA = this.xA, L = this.bL, R = this.bR, W = this.mW, X = this.mX, Y = this.mY, Z = this.mZ, dk = this.dk, dg = dk.g, fb = this.fb, hb = this.hb; if (!x.kind) return; let pk = 0;
      if (x.kind === 'space') { fb.fill(0, 0, n); hb.fill(0, 0, n); x.sp.run(XA, n, fb, hb, x.ret); }
      else { const v = x.v; let q = 0; for (let i = 0; i < n; i++) q += XA[i] * XA[i]; q = Math.sqrt(q / n); v.xin = XA; v.xg = x.drive; const en = Math.sqrt(this.bank(v, n, fb) / n); if (q > 1e-4 && en > 1e-7) x.drive = clamp(x.drive * Math.pow(clamp(q / en, 0.25, 4), 0.06), 1e-5, 2); for (let i = 0; i < n; i++) { fb[i] *= x.ret; hb[i] = fb[i]; } }
      const HL = this.hL, HR = this.hR, mon = this.tm.mon; for (let i = 0; i < n; i++) { const l = fb[i], r = hb[i], m = (l + r) * 0.5; L[i] += l * dg; R[i] += r * dg; HL[i] += l * mon; HR[i] += r * mon; W[i] += m * dk.qW; X[i] += m * dk.qX; Y[i] += m * dk.qY; Z[i] += m * dk.qZ; const a = m < 0 ? -m : m; if (a > pk) pk = a; } x.pk = Math.max(pk, (x.pk || 0) * 0.9); }
    setAux(m) { const x = this.aux; if (m.ret !== undefined) x.ret = m.ret; if (m.kind === undefined) return; if (!m.kind) { x.kind = null; return; }
      if (m.kind === 'space') { if (!x.sp) x.sp = new Space(this.sr); x.sp.set(m); x.kind = 'space'; } else { x.v.reset(); x.v.on = 1; this.tune(x.v, m.d); x.drive = 0.002; x.kind = 'object'; } }
    // ---------- messages from the world
    // ---------- M4b: what the outdoor sequencers set off
    // a stone that carries a take: the take (or a piece of it) once, from where the stone lies. Wet stones are duller; a cracked one plays it broken.
    shot(m) { const f = this.files.get(m.id); if (!f || f.len < 64) return; const s = this.sh.find(x => !x.on) || this.sh.reduce((a, b) => (a.age > b.age ? a : b)), sr = this.sr, rate = clamp(m.rate || 1, 0.1, 4), a = clamp(Math.floor((m.a || 0) * sr), 0, f.len - 2), b = m.b ? clamp(Math.floor(m.b * sr), a + 1, f.len) : f.len;
      Object.assign(s, { on: 1, id: m.id, pos: a, a, b: Math.min(b, a + Math.floor((m.dur || 4) * sr * rate)), rate, vg: (m.g === undefined ? 1 : m.g) * K16, wl: m.lp ? clamp(1 - Math.exp(-TAU * m.lp / sr), 0.01, 1) : 1, z: 0, crack: m.crack || 0, ct: 0, mute: 0, age: 0, k: 1 }); this.fresh(s); this.hear(s, m.p || this.ear.p, 5); this.hits++; }
    runShots(n) { const rng = this.rng, sr = this.sr; for (const s of this.sh) { if (!s.on) continue; const f = this.files.get(s.id); if (!f) { s.on = 0; continue; } if (!s.ob || s.ob.length < n) s.ob = new Float32Array(n); const ob = s.ob, b0 = f.b[0], b1 = f.b[f.ch === 2 ? 1 : 0], fade = sr * 0.012, end = Math.min(s.b, f.len) - 1; let i = 0;
        for (; i < n; i++) { if (s.pos >= end) { s.on = 0; break; } const i0 = s.pos | 0, fr = s.pos - i0; let y = ((b0[i0] + (b0[i0 + 1] - b0[i0]) * fr) + (b1[i0] + (b1[i0 + 1] - b1[i0]) * fr)) * 0.5 * s.vg * (s.age < 96 ? s.age / 96 : 1) * (end - s.pos < fade ? (end - s.pos) / fade : 1);
          if (s.crack) { if (--s.ct <= 0) { s.ct = Math.floor(sr * (0.03 + 0.14 * rng.next())); const r = rng.next(); s.mute = r < s.crack * 0.45 ? 1 : 0; if (r > 1 - s.crack * 0.35) s.pos = Math.max(s.a, s.pos - sr * 0.07 * rng.next()); else if (r > 1 - s.crack * 0.6) s.pos += sr * 0.05 * rng.next(); } if (s.mute) y = 0; }
          s.z += (y - s.z) * s.wl; ob[i] = s.z; s.pos += s.rate; s.age++; } for (; i < n; i++) ob[i] = 0; this.emit(s, ob, n); } }
    // an orb web: every strand is a string of three partials; they hang from one another, so what one does the others feel (a dashpot between each strand and the rest: energy passes, none is made)
    setWeb(m) { let w = this.webs.get(m.id); if (m.del) { this.webs.delete(m.id); return; } const n = m.f ? Math.min(24, m.f.length) : w ? w.n : 0; if (!n) return;
      if (!w || w.n !== n) { w = { id: m.id, n, f: new Float64Array(n), a1: new Float64Array(n * 3), a2: new Float64Array(n * 3), gi: new Float64Array(n * 3), y1: new Float64Array(n * 3), y2: new Float64Array(n * 3), o: new Float64Array(n), vl: new Float64Array(n), ex: new Float64Array(n), en: new Int32Array(n), cut: new Uint8Array(n), c: 0.002, tens: 1, dec: 1, e: 0, idle: 1e9, hub: 0, k: 1, ob: null, pp: null }; this.webs.set(m.id, w); }
      if (m.f) for (let i = 0; i < n; i++) w.f[i] = m.f[i]; if (m.c !== undefined) w.c = m.c; if (m.tens !== undefined) w.tens = m.tens; if (m.dec !== undefined) w.dec = m.dec; if (m.cut) for (let i = 0; i < n; i++) w.cut[i] = m.cut[i] ? 1 : 0;
      const sr = this.sr, PD = [1.6, 0.9, 0.5], PA = [1, 0.5, 0.3]; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const wn = TAU * Math.min(sr * 0.45, w.f[i] * w.tens * (j + 1)) / sr, r = Math.pow(10, -3 / (PD[j] * w.dec * sr)); w.a1[i * 3 + j] = 2 * r * Math.cos(wn); w.a2[i * 3 + j] = r * r; w.gi[i * 3 + j] = Math.sin(wn) * PA[j]; }
      if (m.p) { this.fresh(w); this.hear(w, m.p, 4); w.pp = m.p; } }
    pluck(m) { const w = this.webs.get(m.id); if (!w) return; const i = clamp(m.i | 0, 0, w.n - 1); if (w.cut[i]) return; w.ex[i] = m.vel === undefined ? 0.5 : m.vel; w.en[i] = Math.floor(this.sr * 0.0025); w.idle = 0; this.hits++; }
    runWebs(n) { const rng = this.rng; for (const w of this.webs.values()) { if (w.idle > this.sr * 4 || !w.pp) continue; if (!w.ob || w.ob.length < n) w.ob = new Float32Array(n); const N = w.n, ob = w.ob, a1 = w.a1, a2 = w.a2, gi = w.gi, y1 = w.y1, y2 = w.y2, o = w.o, vl = w.vl, c = N > 1 ? w.c / (N - 1) : 0; let hub = w.hub, e = 0;
        for (let i = 0; i < n; i++) { let sum = 0, hv = 0; for (let k = 0; k < N; k++) { if (w.cut[k]) { o[k] = 0; vl[k] = 0; continue; } let x = c * (hub - vl[k] * N); if (w.en[k] > 0) { w.en[k]--; x += (rng.next() * 2 - 1) * w.ex[k]; } let y = 0; const b = k * 3; for (let j = 0; j < 3; j++) { const q = x * gi[b + j] + a1[b + j] * y1[b + j] - a2[b + j] * y2[b + j]; y2[b + j] = y1[b + j]; y1[b + j] = q; y += q; } vl[k] = y - o[k]; o[k] = y; sum += y; hv += vl[k]; } hub = hv; const out = sum * 0.07; ob[i] = out; e += out * out; }
        w.hub = hub; w.e = Math.sqrt(e / n); if (w.e < 1e-5) w.idle += n; else w.idle = 0; this.emit(w, ob, n); } }
    // a loop of tape strung round pegs. Its length in metres is its length in time (0.38 m a second); every head is a place on it. The record head hears the air where it stands;
    // with no erase head the old sound stays under the new and fades with each pass; twisted once before the join, the loop is twice as long and half of it is heard through the back of the tape.
    setLoop(m) { let L = this.ol.get(m.id); if (m.del) { this.ol.delete(m.id); if (this.pk.id === m.id) this.pk.on = 0; return; } const sr = this.sr;
      if (!L) { L = { id: m.id, N: 0, buf: null, w: 0, v: 1, vt: 1, wow: 0, ph: 0, rec: 0, erase: 1, keep: 0.72, twist: 0, bright: 0.6, shed: 0, patch: 0, heads: [], zw: 0, gin: 1, lvl: 0 }; this.ol.set(m.id, L); }
      if (m.len !== undefined) { const N = clamp(Math.floor(m.len / TAPE_V * sr), 256, sr * 45); if (N !== L.N) { const nb = new Float32Array(N); if (L.buf) nb.set(L.buf.subarray(0, Math.min(N, L.N))); L.buf = nb; L.N = N; } }
      if (m.b && L.buf) { L.buf.fill(0); L.buf.set(m.b.subarray(0, Math.min(m.b.length, L.N))); } if (m.clear && L.buf) L.buf.fill(0);
      for (const k of ['rec', 'erase', 'twist', 'wow', 'bright', 'shed', 'patch', 'gin', 'keep']) if (m[k] !== undefined) L[k] = +m[k]; if (m.speed !== undefined) L.vt = clamp(m.speed, 0.25, 2); if (m.now) L.v = L.vt; if (m.w !== undefined) L.w = m.w; if (L.N) { const M = L.twist ? L.N * 2 : L.N; L.w -= Math.floor(L.w / M) * M; }
      if (m.pk !== undefined) { if (m.pk) { this.pk.on = 1; this.pk.p = m.pk; this.pk.id = m.id; } else if (this.pk.id === m.id) this.pk.on = 0; for (const v of this.v) if (v.on && v.p) this.hear(v, v.p, v.rf, v.pw); }
      if (m.heads) L.heads = m.heads.map((h, i) => { const o = L.heads[i] || { src: { k: 1 }, zb: 0, ob: null }; o.ds = Math.max(1, h.d / TAPE_V * sr); o.g = h.g === undefined ? 1 : h.g; if (h.p) this.hear(o.src, h.p, 4); return o; }); }
    runLoops(n) { if (!this.ol.size) return; const P = this.pA, LN = this.xLn, sr = this.sr; if (this.pF.length < n) this.pF = new Float32Array(n); const F = this.pF;
      for (const L of this.ol.values()) { if (!L.buf) continue; const N = L.N, M = L.twist ? N * 2 : N, buf = L.buf, H = L.heads, nh = H.length, wr = L.rec ? 1 : 0, keep = L.erase ? 0 : L.keep, shed = 1 - L.shed * 1e-5, lc = clamp(0.08 + L.bright * 0.9, 0.05, 1), wow = L.wow, vt = L.vt; let w = L.w, v = L.v, zw = L.zw, ph = L.ph, pkl = 0;
        for (const h of H) if (!h.ob || h.ob.length < n) h.ob = new Float32Array(n);
        for (let i = 0; i < n; i++) { v += (vt - v) * 0.00008; ph += (0.7 + 2.3 * wow) / sr; if (ph > 1) ph -= 1; const st = v * (1 + wow * 0.012 * Math.sin(TAU * ph) + wow * 0.004 * Math.sin(TAU * ph * 7.3));
          for (let k = 0; k < nh; k++) { const h = H[k]; let r = w - h.ds; r -= Math.floor(r / M) * M; const i0 = r | 0, fr = r - i0, i1 = i0 + 1 >= M ? 0 : i0 + 1, k0 = i0 >= N, k1 = i1 >= N; let y = buf[k0 ? i0 - N : i0] * (1 - fr) + buf[k1 ? i1 - N : i1] * fr; if (k0) { h.zb += (y * 0.3 - h.zb) * 0.25; y = h.zb; } y *= h.g; h.ob[i] = y; if (y > pkl) pkl = y; }
          const i0 = w | 0, bk = i0 >= N, j = bk ? i0 - N : i0; if (wr) { const x = (P[i] + F[i]) * L.gin * (bk ? 0.3 : 1); zw += (x - zw) * lc; buf[j] = Math.tanh((buf[j] * (bk ? 1 : keep) + zw) * 1.2) * 0.8333; } else if (L.shed) buf[j] *= shed;
          const w2 = w + st; if (wr && (w2 | 0) > i0 + 1) { const j2 = (i0 + 1) % M; buf[j2 >= N ? j2 - N : j2] = buf[j]; } w = w2; if (w >= M) w -= M; }
        L.w = w; L.v = v; L.zw = zw; L.ph = ph; L.lvl = Math.max(pkl, L.lvl * 0.9); }
      // what the play heads put into the air reaches the record head a block later: the loop can feed itself, as it would
      F.fill(0); this.pA = F; for (const L of this.ol.values()) { const nh = L.heads.length; for (const h of L.heads) { if (!h.ob || !h.src.p) continue; this.emit(h.src, h.ob, n); if (L.patch) for (let i = 0; i < n; i++) LN[i] += h.ob[i] / nh; } } this.pA = P; }
    msg(m) {
      if (m.type === 'wave') return { type: 'wave', slot: m.slot, w: this.wave(m.slot, m.n || 240) };
      if (m.type === 'dump') return this.dump(m);
      if (m.type === 'restore') { this.restore(m.data); return m.rid ? { type: 'reply', rid: m.rid, data: 1 } : null; }
      switch (m.type) {
      case 'strike': this.strike(m.key, m.d, m.vel, m.hard); break; case 'sus': this.sustain(m.key, m.d, m.kind, m.amt, m.hold); break; case 'event': this.event(m); break;
      case 'env': Object.assign(this.env, m.env); break; case 'bird': this.bird(m.kind, m.seed, m.pan, m.dist, m.p); break; case 'creature': this.creature(m); break; case 'bubble': this.bubble(m.f, m.a, m.p ? m : m.pan || 0); break; case 'pose': this.pose(m); break; case 'walls': this.walls = m.list || []; break; case 'er': this.setEr(m.taps); break; case 'aux': this.setAux(m); break;
      case 'at': { const t = m.t !== undefined ? m.t * this.sr : this.frame + (m.dt || 0) * this.sr, q = this.atq; if (q.length < 2048) { let i = q.length; while (i > 0 && q[i - 1].t > t) i--; q.splice(i, 0, { t, m: m.m }); } break; }
      case 'shot': this.shot(m); break; case 'web': this.setWeb(m); break; case 'pluck': this.pluck(m); break;
      case 'oloop': { this.setLoop(m); if (m.rid) { const L = this.ol.get(m.id); return { type: 'reply', rid: m.rid, data: L && L.buf ? { b: L.buf.slice(0), sr: this.sr, w: L.w } : null }; } break; }
      case 'tapeAim': { const p = this.tp[m.i || 0], q = this.aim(m.turn, m.tilt, m.wid); p.ax = q[0]; p.ay = q[1]; break; }
      case 'fileAim': { const f = this.files.get(m.id); if (f && f.ch === 4) { const q = this.aim(m.turn, m.tilt, m.wid), n = f.len, l = new Int16Array(n), r = new Int16Array(n), b = f.b; for (let i = 0; i < n; i++) { l[i] = clamp((b[0][i] + b[1][i] * q[0][0] + b[2][i] * q[0][1] + b[3][i] * q[0][2]) * 0.5, -32767, 32767); r[i] = clamp((b[0][i] + b[1][i] * q[1][0] + b[2][i] * q[1][1] + b[3][i] * q[1][2]) * 0.5, -32767, 32767); } this.setFile(m.to, { ch: 2, b: [l, r], len: n }); } break; }
      case 'mv': for (const q of m.list) { const i = this.keys.get(q[0]); if (i !== undefined) this.place(this.v[i], { pan: q[1], dist: q[2] }); } if (m.ly) this.hear(this.ly, m.ly.length > 2 ? m.ly : this.at({ pan: m.ly[0], dist: m.ly[1] }), 6, 1.5); break;
      case 'inst': if (m.d) this.insts.set(m.id, m.d); else this.insts.delete(m.id); break; case 'play': this.play(m.id, m.vel, m.pm); break;
      case 'seq': Object.assign(this.seq, m.seq); break; case 'ghosts': this.ghosts = m.list.map((g, i) => Object.assign({ t: 1 + i * 0.7, fl: 0, v: 0.5, ph: i * 0.37, dens: 0.4, irr: 0.5, wander: 0.25, on: 1 }, g)); break;
      case 'rec': if (m.on) { this.recStop(); const ch = m.ch === 4 ? 4 : 2; if (!this.scr || this.scr.length < ch) { this.scr = []; for (let k = 0; k < ch; k++) this.scr.push(new Int16Array(Math.floor(this.sr * REC_S))); } this.recId = m.id === undefined ? m.slot : m.id; this.recCh = ch; this.recLen = 0; } else this.recStop(); break;
      case 'ringback': this.ringback(m); break; case 'contact': this.ct = m.on ? m.key : null; break; case 'pickup': this.pk = m.on ? 1 : 0; break;
      case 'damp': { const i = this.keys.get(m.key); if (i !== undefined) { const v = this.v[i]; v.y1.fill(0); v.y2.fill(0); } break; }
      case 'rig': if (m.del) this.rigs.delete(m.id); else { const deg = {}; for (const j of m.joints || []) { deg[j.a] = (deg[j.a] || 0) + 1; deg[j.b] = (deg[j.b] || 0) + 1; } this.rigs.set(m.id, { parts: m.parts || {}, joints: (m.joints || []).map(j => ({ a: j.a, b: j.b, k: clamp(j.k || 0, 0, 1), buzz: clamp(j.buzz || 0, 0, 1), env: 0, deg: Math.max(deg[j.a], deg[j.b]) })) }); } for (const v of this.v) { v.jn = 0; v.jhot = 0; } break;
      case 'hark': if (!this.hk) this.hk = { key: m.key, t0: this.frame / this.sr, q: this.frame / this.sr, pk: 0, fl: this.hfl }; break; case 'keep': this.keep(m); break;
      case 'fileDel': case 'tapeDel': this.delFile(m.id === undefined ? m.slot : m.id); break; case 'mimic': this.mimic = m.slot; break;
      case 'fileTrim': { const f = this.files.get(m.id); if (f) { const a = clamp(Math.floor(m.a * this.sr), 0, f.len), b = clamp(Math.floor(m.b * this.sr), a, f.len); if (b - a > 64) this.setFile(m.id, { ch: f.ch, b: f.b.map(x => x.slice(a, b)), len: b - a }); } break; }
      case 'tapePlay': { const p = this.tp[m.i || 0]; if (m.on === 0) { p.on = 0; break; } const id = m.id === undefined ? m.slot : m.id, f = this.files.get(id); if (!f) break; const sr = this.sr, a = m.a ? clamp(Math.floor(m.a * sr), 0, f.len - 2) : 0, b = m.b ? clamp(Math.floor(m.b * sr), a + 1, f.len) : 0, rate = m.rate || 1, end = b || f.len;
        Object.assign(p, { on: 1, id, rate, loop: m.loop ? 1 : 0, vol: m.g === undefined ? 1 : m.g, a, b, pos: m.at !== undefined ? clamp(m.at * sr, a, end - 2) : rate < 0 ? end - 2 : a, spk: m.spk ? 1 : 0, own: m.own ? 1 : 0, hd: m.hd ? 1 : 0, p: null, k: (m.k || 1) * (m.drv ? 0.35 : 1), drv: m.drv || null, dd: m.dd || null, dg: m.dg === undefined ? 1.5 : m.dg, send: m.send || 0, line: m.line ? 1 : 0 }); this.fresh(p); { const q = this.aim(m.turn, m.tilt, m.wid); p.ax = q[0]; p.ay = q[1]; } const an = ((m.pan || 0) + 1) * Math.PI / 4; p.gl = Math.cos(an); p.gr = Math.sin(an);
        if (m.own) this.hear(p, this.mic.p, 5); else if (m.p) this.hear(p, m.p, 5); if (p.spk) { p.f1.set(m.spk === 2 ? 110 : 420, 0.8, sr); p.f2.set(m.spk === 2 ? 6500 : 5200, 0.8, sr); } break; }
      case 'cloud': Object.assign(this.clouds[m.i || 0], m.c); break; case 'deck': { const o = this.deckCmd(m); if (m.rid) return { type: 'reply', rid: m.rid, data: o || null, _t: o && o.b ? o.b.map(x => x.buffer) : [] }; break; }
      case 'lyra': { const y = this.ly; if (m.f) { y.n = Math.min(8, m.f.length); for (let k = 0; k < y.n; k++) y.f[k] = m.f[k]; } if (m.hold) for (let k = 0; k < 8; k++) y.hold[k] = m.hold[k] || 0; if (m.touch !== undefined) y.env[m.touch] = 1; for (const k of ['on', 'fm', 'cross', 'drive', 'dmix', 'dt', 'dfb', 'dmod']) if (m[k] !== undefined) y[k] = m[k]; if (m.p) this.hear(y, m.p, 6, 1.5); break; } }
      return null; }
    // ---------- keeping: what is on tape goes out to be saved, and comes back
    dump(m) { const data = { sr: this.sr, files: {} }, tr = [];
      for (const id of m.files || []) { const f = this.files.get(id); if (!f) continue; const b = f.b.map(x => x.slice()); data.files[id] = { ch: f.ch, b }; for (const x of b) tr.push(x.buffer); }
      return { type: 'reply', rid: m.rid, data, _t: tr }; }
    restore(d) { const k = (d.sr || this.sr) / this.sr, fit = (src, dst) => { if (!src || !src.length) return 0; const n = Math.min(dst.length, Math.floor(src.length / k)); if (k === 1) dst.set(src.subarray(0, n)); else for (let i = 0; i < n; i++) { const p = i * k, i0 = p | 0; dst[i] = src[i0] + ((src[i0 + 1] || 0) - src[i0]) * (p - i0); } return n; };
      const fit16 = src => { if (k === 1) return src; const n = Math.floor(src.length / k), o = new Int16Array(n); for (let i = 0; i < n; i++) { const p = i * k, i0 = p | 0; o[i] = src[i0] + ((src[i0 + 1] || 0) - src[i0]) * (p - i0); } return o; };
      for (const id in d.files || {}) { const f = d.files[id], b = f.b.map(fit16); if (b[0] && b[0].length) this.setFile(+id, { ch: f.ch, b, len: b[0].length }); }
    }
    // a block is cut at every message that was asked for at an exact time, so what a runner, a float or a pulse sets off lands on its sample
    process(L, R, n) { const q = this.atq; let o = 0;
      while (q.length && q[0].t < this.frame + n - o) { const k = Math.min(n - o, Math.max(0, Math.floor(q[0].t - this.frame))); if (k > 0) { this.proc(L.subarray(o, o + k), R.subarray(o, o + k), k); o += k; } const e = q.shift(); if (Array.isArray(e.m)) for (const x of e.m) this.msg(x); else this.msg(e.m); }
      if (o < n) this.proc(o ? L.subarray(o) : L, o ? R.subarray(o) : R, n - o); }
    proc(L, R, n) {
      if (this.bL.length < n) { for (const k of this.BUS) this[k] = new Float32Array(n); for (const p of this.tp) p.ob = new Float32Array(n); } for (const k of this.BUS) this[k].fill(0, 0, n);
      const bL = this.bL, bR = this.bR, bS = this.bS, bE = this.bE, mW = this.mW, mX = this.mX, mY = this.mY, mZ = this.mZ, hL = this.hL, hR = this.hR, nL = this.nL, nR = this.nR;
      if (this.ev.length) { for (const e of this.ev) e.t -= n; const due = this.ev.filter(e => e.t <= 0); this.ev = this.ev.filter(e => e.t > 0); for (const e of due) e.f(); }
      this.tick(n); this.runEnv(n); this.runTape(n); for (let k = 0; k < NV; k++) if (this.v[k].on) this.runVoice(this.v[k], n); this.runJoints(n); this.runBirds(n); this.runCre(n); this.runLyra(n); this.runShots(n); this.runWebs(n); this.runLoops(n);
      // first reflections: everything sounding, again, a little later, from where the nearest walls and the ground are
      { const er = this.er, eb = er.buf, T = er.taps; let ei = er.i, any = 0; for (let k = 0; k < 8; k++) if (T[k].g > 1e-4 || T[k].cg > 1e-4) any = 1;
        if (any) for (let i = 0; i < n; i++) { eb[ei] = bE[i]; let l = 0, r = 0; for (let k = 0; k < 8; k++) { const t = T[k]; t.cg += (t.g - t.cg) * 0.0006; if (t.cg < 1e-4) continue; t.cd += (t.d - t.cd) * 0.0004; const i0 = t.cd | 0, f = t.cd - i0, y = eb[(ei - i0) & 8191] * (1 - f) + eb[(ei - i0 - 1) & 8191] * f; t.z += (y - t.z) * t.c; l += t.z * t.gl * t.cg; r += t.z * t.gr * t.cg; } bL[i] += l; bR[i] += r; nL[i] += l * 0.5; nR[i] += r * 0.5; ei = (ei + 1) & 8191; }
        else for (let i = 0; i < n; i++) { eb[ei] = bE[i]; ei = (ei + 1) & 8191; } er.i = ei; }
      // reverb: the ears and the recorder are in the same air
      const e = this.es, sr = this.sr, fbk = clamp(0.55 + e.size * 0.43, 0, 0.985), dmp = clamp(0.15 + e.damp * 0.75 + e.snow * 0.2, 0, 0.95), wet = e.wet * (1 - e.snow * 0.5), z = this.rvz, ix = this.rvi; for (let k = 0; k < 8; k++) this.rvn[k] = Math.max(16, Math.floor((this.rvl[k].length - 8) * (0.25 + 0.75 * e.size)));
      if (!this.li || this.li.length < n) this.li = new Float32Array(n); const li = this.li; let pk = 0;
      for (let i = 0; i < n; i++) { let sum = 0; const o = this._o || (this._o = new Float64Array(8)); for (let k = 0; k < 8; k++) { const b = this.rvl[k], y = b[ix[k]]; z[k] += (y - z[k]) * (1 - dmp); o[k] = z[k]; sum += z[k]; } sum *= 0.25; const x = bS[i];
        for (let k = 0; k < 8; k++) { this.rvl[k][ix[k]] = x + (o[k] - sum) * fbk; if (++ix[k] >= this.rvn[k]) ix[k] = 0; }
        const wl = (o[0] + o[2] - o[4] + o[6]) * wet * 0.5, wr = (o[1] - o[3] + o[5] + o[7]) * wet * 0.5, l = bL[i] + wl, r = bR[i] + wr; bL[i] = l; bR[i] = r; nL[i] += wl; nR[i] += wr; li[i] = (l + r) * 0.5; }
      this.runDeck(n, li); this.runAux(n); this.runMic(n);
      // the recorder: two capsules aimed into the sound at its point (or all four directions kept), gain, the hard ceiling of a digital input, the card. With the phones on, the recorder is what you hear.
      const m = this.mic, g = m.gain, hp = m.hp, mon = m.mon ? 1 : 0, leak = mon ? 0.1 : 1, rec = this.recId >= 0 ? this.scr : null, four = rec && this.recCh === 4, room = CARD_S * sr * 2 - this.used, aL = m.aL, aR = m.aR, mf = m.f, mr = m.r, mu = m.u, cz = m.cz, cut = m.cut ? 1 - Math.exp(-TAU * 120 / sr) : 0, rb0 = this.rb[0], rb1 = this.rb[1], rbN = this.rbN; let p0 = 0, p1 = 0, full = 0, rw = this.rbw;
      for (let i = 0; i < n; i++) { const w = mW[i] * 1.4142, X = mX[i], Y = mY[i], Z = mZ[i]; let x0 = ((w + X * aL[0] + Y * aL[1] + Z * aL[2]) * 0.5 + nL[i]) * g, x1 = ((w + X * aR[0] + Y * aR[1] + Z * aR[2]) * 0.5 + nR[i]) * g;
        if (cut) { cz[0] += (x0 - cz[0]) * cut; x0 -= cz[0]; cz[1] += (x1 - cz[1]) * cut; x1 -= cz[1]; }
        if (x0 > 1 || x0 < -1 || x1 > 1 || x1 < -1) { x0 = x0 > 1 ? 1 : x0 < -1 ? -1 : x0; x1 = x1 > 1 ? 1 : x1 < -1 ? -1 : x1; m.clip = sr * 1.5; } const a0 = x0 < 0 ? -x0 : x0, a1 = x1 < 0 ? -x1 : x1; if (a0 > p0) p0 = a0; if (a1 > p1) p1 = a1; rb0[rw] = x0 * 32767; rb1[rw] = x1 * 32767; if (++rw >= rbN) rw = 0;
        if (rec) { const k = this.recLen; if (k < rec[0].length && k * this.recCh < room) { if (four) { let c0 = (w + nL[i] + nR[i]) * g, c1 = (X * mf[0] + Y * mf[1] + Z * mf[2]) * g, c2 = (X * mr[0] + Y * mr[1] + Z * mr[2] + (nR[i] - nL[i]) * 1.4142) * g, c3 = (X * mu[0] + Y * mu[1] + Z * mu[2]) * g;
              if (cut) { cz[2] += (c0 - cz[2]) * cut; c0 -= cz[2]; } if (c0 > 1 || c0 < -1 || c1 > 1 || c1 < -1 || c2 > 1 || c2 < -1 || c3 > 1 || c3 < -1) { c0 = clamp(c0, -1, 1); c1 = clamp(c1, -1, 1); c2 = clamp(c2, -1, 1); c3 = clamp(c3, -1, 1); m.clip = sr * 1.5; } rec[0][k] = c0 * 32767; rec[1][k] = c1 * 32767; rec[2][k] = c2 * 32767; rec[3][k] = c3 * 32767; }
            else { rec[0][k] = x0 * 32767; rec[1][k] = x1 * 32767; } this.recLen = k + 1; } else full = 1; }
        const l = Math.tanh((bL[i] * leak + x0 * hp * mon + hL[i]) * 1.1), r = Math.tanh((bR[i] * leak + x1 * hp * mon + hR[i]) * 1.1); L[i] = l; R[i] = r; const a = Math.abs(l) + Math.abs(r); if (a > pk) pk = a; }
      this.rbw = rw; this.hark(p0 > p1 ? p0 : p1, n); if (full) this.recStop(); if (m.clip > 0) m.clip -= n; const P = [p0, p1]; for (let c = 0; c < 2; c++) { m.pk[c] = Math.max(P[c], m.pk[c] * 0.86); if (P[c] >= m.hold[c]) { m.hold[c] = P[c]; m.ht[c] = sr * 1.2; } else if ((m.ht[c] -= n) < 0) m.hold[c] *= 0.93; }
      this.peak = Math.max(pk * 0.5, this.peak * 0.92); this.frame += n;
    }
    viz() { let nv = 0; for (const v of this.v) nv += v.on; const fl = [], m = this.mic, p = this.tp[4]; for (const [id, f] of this.files) if (id !== '~back') fl.push([id, +(f.len / this.sr).toFixed(2), f.ch, f.gen]);
      return { pk: this.peak, rec: this.recId, recLen: this.recLen / this.sr, files: fl, left: Math.max(0, (CARD_S * this.sr * 2 - this.used - this.recLen * this.recCh) / (2 * this.sr)), mic: [m.pk[0], m.pk[1], m.hold[0], m.hold[1], m.clip > 0 ? 1 : 0], play: [p.on, p.pos / this.sr, p.id], recCh: this.recCh, bin: this.bin, aux: [this.aux.kind || '', this.aux.pk || 0], spk: this.tp.map(q => q.on),
        deck: this.dviz(), step: this.seq.step, nv, gust: this.gust, hits: this.hits, jv: this.rigs.size ? this.v.filter(v => v.on && typeof v.key === 'string' && (v.jn || v.key.endsWith('w'))).slice(0, 14).map(v => [v.key, +v.en.toFixed(5), +v.f0.toFixed(1)]) : [], heard: this.heardN, frame: this.frame, t: this.frame / this.sr, ol: [...this.ol.values()].map(L => [L.id, L.N ? L.w / (L.twist ? L.N * 2 : L.N) : 0, L.lvl, L.v]), webs: [...this.webs.values()].map(w => [w.id, w.e]) }; }
    // the machine's face: [state 0 stop 1 play 2 rew 3 ff, recording, seconds from the start, seconds long, counter, side, speed, spliced, generation, loaded, reached an end], then four needles, four lamps, the two master needles and their lamp
    dviz() { const d = this.tm, TR = this.sr * TPS, e = d.end; d.end = 0; return [d.st, d.rec, d.pos / TR, d.len / TR, (d.pos - d.z) / TR, d.side, d.vel, d.lb > d.la ? 1 : 0, d.gen, d.b ? 1 : 0, e, d.tr[0].vu, d.tr[1].vu, d.tr[2].vu, d.tr[3].vu, d.tr[0].pk > 0 ? 1 : 0, d.tr[1].pk > 0 ? 1 : 0, d.tr[2].pk > 0 ? 1 : 0, d.tr[3].pk > 0 ? 1 : 0, d.mv[0], d.mv[1], d.mpk > 0 ? 1 : 0]; }
    wave(id, n) { const t = this.files.get(id), o = new Float32Array(n); if (t && t.len) { const b0 = t.b[0], b1 = t.b[t.ch > 1 ? 1 : 0]; for (let i = 0; i < n; i++) { const a = Math.floor(i * t.len / n), b = Math.floor((i + 1) * t.len / n); let m = 0; for (let k = a; k < b; k += 8) { const u = b0[k] < 0 ? -b0[k] : b0[k], w = b1[k] < 0 ? -b1[k] : b1[k]; if (u > m) m = u; if (w > m) m = w; } o[i] = m * K16; } } return o; }
  }
  root.FallowEngine = Engine; root.FALLOW_MATS = MATS;
  if (typeof module !== 'undefined') module.exports = { Engine, MATS };
  if (typeof AudioWorkletProcessor !== 'undefined') registerProcessor('fallow', class extends AudioWorkletProcessor {
    constructor() { super(); this.e = new Engine(sampleRate); this.c = 0; this.port.onmessage = ev => { const r = this.e.msg(ev.data); if (r) { const t = r._t || []; delete r._t; this.port.postMessage(r, t); } }; }
    process(_, out) { const o = out[0]; this.e.process(o[0], o[1] || o[0], o[0].length); if (++this.c % 12 === 0) this.port.postMessage({ type: 'viz', v: this.e.viz() }); return true; }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
