// The two microphones on a lead. Joined like the other engines (engine.js makes one if it is here); no imports; runs in the worklet, on the page or in node.
// While one is out, the recorder hears it and not its own two capsules, and the phones are on it.
//   1, the contact microphone: a copper disc with a crystal on it. It hears no air, only what goes through the thing it is held against: every sound that thing makes is taken before it has
//      been anywhere (feed), sent along the thing to where the disc is, and heard as such a disc hears: thin below, boxed in the middle, hard and ringing about 4 kHz, the small things brought up near the large.
//   2, the hydrophone: hears what is made in the water, a long way off as if it were near, and almost nothing of the air. And the water has a life of its own, by what water it is (bed).
(function (root) {
  const TAU = Math.PI * 2, clamp = (x, a, b) => x < a ? a : x > b ? b : x, num = (x, d) => typeof x === 'number' && x - x === 0 ? x : d;
  // a band: two poles, trapezoid, steady at any setting
  class Band { constructor(sr) { this.sr = sr; this.a = this.b = 0; this.set(1000, 1); } set(f, q) { const g = Math.tan(Math.PI * clamp(f, 15, this.sr * 0.45) / this.sr), k = 1 / q; this.k = k; this.a1 = 1 / (1 + g * (g + k)); this.a2 = g * this.a1; this.a3 = g * this.a2; } run(x) { const v3 = x - this.b, v1 = this.a1 * this.a + this.a2 * v3, v2 = this.b + this.a2 * this.a + this.a3 * v3; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; return v1 * this.k; } }
  // what lives in each water. bub: bubbles a second; bf: their lowest and highest pitch; ba: how loud. run: the rush of moving water. low: the weight of it underneath. snap: clicks a second (shrimps and mussels). bug: how often a water insect sings. leaf: strings of small gas bells from the weeds by day. ice: how often the ice speaks. surge: slow swell
  const WATER = {
    pond: { bub: 0.9, bf: [500, 2600], ba: 0.5, run: 0.015, low: 0.25, snap: 0, bug: 0.16, leaf: 1, ice: 0, surge: 0 },
    mere: { bub: 1.6, bf: [350, 2200], ba: 0.55, run: 0.03, low: 0.35, snap: 0.4, bug: 0.12, leaf: 0.8, ice: 0, surge: 0.15 },
    quarry: { bub: 0.35, bf: [160, 900], ba: 0.6, run: 0.006, low: 0.7, snap: 0, bug: 0.02, leaf: 0.1, ice: 0, surge: 0 },
    rill: { bub: 34, bf: [420, 4200], ba: 0.42, run: 0.5, low: 0.12, snap: 5, bug: 0, leaf: 0, ice: 0, surge: 0 },
    sea: { bub: 7, bf: [260, 3000], ba: 0.4, run: 0.16, low: 0.8, snap: 13, bug: 0, leaf: 0, ice: 0, surge: 1 },
    pale: { bub: 0.5, bf: [200, 1500], ba: 0.45, run: 0.01, low: 0.9, snap: 0, bug: 0, leaf: 0, ice: 0.22, surge: 0.1 },
    basin: { bub: 0.25, bf: [700, 2600], ba: 0.4, run: 0.004, low: 0.05, snap: 0, bug: 0, leaf: 0, ice: 0, surge: 0 } };
  class Probe {
    constructor(E) { const sr = E.sr; this.E = E; this.sr = sr; this.kind = 0; this.gen = 1; this.q = 0; this.key = ''; this.p = [0, 0, 0]; this.on = 0; this.lv = 0; this.s = 7919; this.t = 0;
      this.in = new Float32Array(128); this.far = new Float32Array(128); this.out = new Float32Array(128); this.mix = new Float32Array(128);
      this.dl = new Float32Array(1024); this.di = 0; this.d1 = 40; this.d2 = 97; this.hp = this.hx = 0; this.lp = 0; this.ff = 0; this.box = new Band(sr); this.box.set(430, 0.8); this.ring = new Band(sr); this.ring.set(4100, 4.5); this.ring2 = new Band(sr); this.ring2.set(7300, 5); this.env = 0; this.knock = null; this.rub = 0; this.w1 = this.w2 = 0;
      this.W = WATER.pond; this.kindName = 'pond'; this.deep = 0; this.dT = 0.5; this.y = 0; this.flow = 1; this.bubs = []; for (let i = 0; i < 28; i++) this.bubs.push({ on: 0 }); this.snaps = [new Band(sr), new Band(sr), new Band(sr)]; [3300, 5200, 8300].forEach((f, i) => this.snaps[i].set(f, 1.6)); this.sx = [0, 0, 0]; this.rb = [new Band(sr), new Band(sr)]; this.br = 0; this.b2 = 0; this.bug = null; this.leaf = null; this.crack = null; this.airlp = 0; this.hw = 0; this.hwx = 0; this.bw = 0; }
    r() { this.s = (this.s * 1664525 + 1013904223) >>> 0; return this.s / 4294967296; }
    // out: 0 put away, 1 contact, 2 hydrophone. key: the thing it is on ('' for held in the air); u, v: where on it; p: where in the world; y: the water's level; depth: how far down; water: its kind; flow: how much it moves; day: how light it is; rain: on its surface
    msg(m) { switch (m.op) {
      case 'set': { const k = m.kind | 0, key = m.key ? String(m.key) : ''; if (k !== this.kind || key !== this.key) this.gen++; const was = this.kind; this.kind = k; if (k) this.last = k; if (Array.isArray(m.p) && m.p.length === 3 && m.p.every(x => x - x === 0)) { this.p = m.p.slice(); this.gen++; } this.c = Array.isArray(m.c) && m.c.length === 3 && m.c.every(x => x - x === 0) ? m.c.slice() : null; if (k === 1) { if (key && key !== this.key) { const u = clamp(num(m.u, 0.5), 0, 1), v = clamp(num(m.v, 0.5), 0, 1), z = clamp(num(m.size, 1), 0.1, 6); this.d1 = clamp(Math.floor(this.sr * (0.00018 + 0.0011 * u * Math.sqrt(z))), 3, 480); this.d2 = clamp(Math.floor(this.sr * (0.00041 + 0.0019 * v * Math.sqrt(z))), 5, 900); this.box.set(260 + 420 * (1 - u) + 120 * v, 0.8); this.touch(0.8, m.hard); } else if (!key && this.key) this.touch(0.4, 0.3); }
        if (k === 2) { this.y = num(m.y, this.y); this.dT = clamp(num(m.depth, 0.5), 0.03, 30); this.flow = clamp(num(m.flow, 1), 0, 3); this.day = clamp(num(m.day, 1), 0, 1); this.rain = clamp(num(m.rain, 0), 0, 1); if (WATER[m.water]) { this.W = WATER[m.water]; this.kindName = m.water; } if (was !== 2) { this.deep = 0; this.bug = this.leaf = this.crack = null; for (let i = 0; i < 16; i++) this.bubble(240 + 2300 * this.r() * this.r(), 0.5 + 0.5 * this.r(), this.r() * 0.5); this.touch(0.7, 0.2); } } this.key = key; break; }
      case 'depth': this.dT = clamp(num(m.depth, this.dT), 0.03, 30); if (m.rain !== undefined) this.rain = clamp(num(m.rain, 0), 0, 1); if (m.day !== undefined) this.day = clamp(num(m.day, 1), 0, 1); if (m.flow !== undefined) this.flow = clamp(num(m.flow, 1), 0, 3); break;
      case 'move': this.rub = Math.max(this.rub, clamp(num(m.amt, 0.3), 0, 1)); break;
      case 'ask': return { type: 'reply', rid: m.rid, data: { kind: this.kind, key: this.key, q: this.q, lv: this.lv, water: this.kindName, deep: this.deep } }; } }
    // the disc being set down: a soft knock, and the skin of the finger letting go of it
    touch(a, hard) { this.knock = { t: 0, a, f: 84 + 60 * num(hard, 0.5) }; this.rub = Math.max(this.rub, a * 0.5); }
    // how much of a sound the microphone gets: worked out once for each sound, and again when either has moved
    gain(s) { const p = s.p || this.E.ear.p, dx = p[0] - this.p[0], dy = p[1] - this.p[1], dz = p[2] - this.p[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz); s.pbk = s.key; s.pbg = this.gen; s.pbp = s.p;
      if (this.kind === 1) { let w = 0; const K = this.key, k = typeof s.key === 'string' ? s.key : null; if (K) { if (k !== null) { if (k.startsWith(K)) { const c = k.charCodeAt(K.length); w = c >= 48 && c <= 57 ? 0 : 1; } if (!w) w = 0.05 / (1 + d * d * 6); } else w = 1 / (1 + Math.pow(d / 0.4, 3)); /* what speaks under another name from the very middle of the thing is the thing too: a built instrument, a machine, a grown one */ if (w < 1 && this.c) { const C = this.c, e = Math.sqrt((p[0] - C[0]) ** 2 + (p[1] - C[1]) ** 2 + (p[2] - C[2]) ** 2); w = Math.max(w, 1 / (1 + Math.pow(e / 0.3, 4))); } } s.pbn = w; s.pbf = 0.012 / (1 + d); }
      else { const under = p[1] < this.y + (this.kindName === 'pale' ? 1.2 : 0.22) && d < 90; s.pbn = under ? 1.3 / (1 + d / 7) : 0; s.pbf = under ? 0 : 0.05 / (1 + d / 6); } }
    feed(s, x, n) { if (s.pbg !== this.gen || s.pbk !== s.key || s.pbp !== s.p) this.gain(s); const k = s.k === undefined ? 1 : s.k, a = s.pbn * k, b = s.pbf * k, A = this.in, B = this.far; if (a > 1e-4) for (let i = 0; i < n; i++) A[i] += x[i] * a; if (b > 1e-4) for (let i = 0; i < n; i++) B[i] += x[i] * b; }
    bubble(f, a, late) { let b = null; for (const q of this.bubs) if (!q.on) { b = q; break; } if (!b) return; b.on = 1; b.wait = Math.floor((late || 0) * this.sr); b.ph = 0; b.f = f; b.up = 0.1 + 0.5 * this.r() * this.r(); b.a = a; b.d = Math.exp(-(f * 0.045 + 8) / this.sr); b.t = 0; b.at = 1 / (0.0009 * this.sr); }
    run(n) { const sr = this.sr, want = this.kind ? 1 : 0, out = this.out, mix = this.mix; if (!want && this.q < 1e-4) { this.q = 0; this.on = 0; return; } this.on = 1; const A = this.in, B = this.far, c = 1 - Math.exp(-1 / (0.018 * sr)); let q = this.q, pk = 0;
      if (this.last === 2) this.bed(n, A); const hpk = 1 - Math.exp(-TAU * (this.last === 2 ? clamp(150 / (this.deep + 0.6), 14, 170) : 58) / sr), flp = 1 - Math.exp(-TAU * (this.last === 2 ? 480 : 240) / sr), up = 1 - Math.exp(-1 / (0.004 * sr)), dn = 1 - Math.exp(-1 / (0.24 * sr));
      const dl = this.dl, K = this.knock, g = this.E.gust || 0;
      for (let i = 0; i < n; i++) { q += (want - q) * c; mix[i] = q; const nz = this.r() * 2 - 1; this.ff += (B[i] - this.ff) * flp; let y = A[i] + this.ff; A[i] = 0; B[i] = 0;
        if (this.last === 1) { dl[this.di & 1023] = y; const e1 = dl[(this.di - this.d1) & 1023], e2 = dl[(this.di - this.d2) & 1023]; this.di++; y = y * 0.72 + e1 * 0.46 - e2 * 0.33; if (this.key) { this.w1 += (nz - this.w1) * 0.012; this.w2 += (this.w1 - this.w2) * 0.012; y += this.w2 * 0.05 * g * (this.wind === undefined ? 1 : this.wind); } }
        if (K) { const t = K.t++ / sr; if (t > 0.22) this.knock = null; else y += K.a * (0.3 * Math.sin(TAU * K.f * t) * Math.exp(-t * 34) + (t < 0.03 && this.r() < 0.06 ? nz * 0.35 * (1 - t / 0.03) : 0)); }
        if (this.rub > 1e-3) { this.rub *= 1 - 7 / sr; if (this.r() < 0.012 * this.rub) this.rbz = nz * this.rub * 0.3; } this.rbz = (this.rbz || 0) * 0.93; y += this.rbz;
        // the crystal gives nothing at the bottom into a recorder's input
        this.hx += (y - this.hx) * hpk; y -= this.hx;
        if (this.last === 1) { const b = this.box.run(y), r1 = this.ring.run(y), r2 = this.ring2.run(y); this.lp += (y - this.lp) * 0.62; y = this.lp * 0.85 + b * 0.7 + r1 * 1.5 + r2 * 0.6; }
        // the little amplifier: what is faint comes up, what is hard is held down; a leaning curve at the top
        const a = y < 0 ? -y : y; this.env += (a - this.env) * (a > this.env ? up : dn); y *= (this.last === 1 ? 1.55 : 1.4) / Math.sqrt(0.09 + this.env * 1.6) * 0.62; y += 0.06 * y * y / (1 + y * y); y = 0.92 * y / Math.sqrt(1 + y * y); y += nz * 0.00022; out[i] = y; const o = y < 0 ? -y : y; if (o > pk) pk = o; }
      if (!(pk - pk === 0)) { this.wipe(); out.fill(0); pk = 0; } this.q = q; this.lv = Math.max(pk, this.lv * 0.97); this.t += n / sr; }
    wipe() { this.dl.fill(0); this.hx = this.lp = this.ff = this.env = this.w1 = this.w2 = this.br = this.b2 = this.rbz = 0; for (const b of [this.box, this.ring, this.ring2, ...this.snaps, ...this.rb]) b.a = b.b = 0; this.in.fill(0); this.far.fill(0); }
    // the water itself
    bed(n, A) { const sr = this.sr, W = this.W, dt = n / sr; this.deep += (this.dT - this.deep) * (1 - Math.exp(-dt / 0.9)); const dq = clamp(this.deep / 3, 0, 1), sw = W.surge ? 0.5 + 0.5 * Math.sin(this.t * 0.83 + 1.7 * Math.sin(this.t * 0.21)) : 0.5, move = 1 - W.surge * 0.6 + W.surge * 1.2 * sw, fl = this.flow === undefined ? 1 : this.flow;
      let c = W.bub * move * (0.3 + 0.7 * fl) * (1 - 0.45 * dq) * dt; while (c > 0) { if (this.r() < c) { const u = this.r(); this.bubble(W.bf[0] * Math.pow(W.bf[1] / W.bf[0], u), W.ba * (0.15 + 0.85 * this.r() * this.r()) * (1.15 - 0.6 * u), this.r() * dt); } c -= 1; }
      // rain on the water over it: each drop shuts a small bubble in, high and short
      if (this.rain > 0.02) { let k = this.rain * 85 * dt; while (k > 0) { if (this.r() < k) this.bubble(2600 + 7000 * this.r(), 0.16 * (0.2 + this.r() * this.r()) / (1 + this.deep * 0.5), this.r() * dt); k -= 1; } }
      const sn = W.snap * dt * (0.4 + 0.6 * fl); let sa = 0, si = 0; if (this.r() < sn) { sa = 0.25 + 2.6 * Math.pow(this.r(), 6); si = Math.floor(this.r() * n); }
      // a water boatman: a run of creaks, each a burst of a few thousandths
      if (!this.bug && W.bug && this.r() < W.bug * dt * (1.4 - 0.8 * (this.day || 0))) this.bug = { t: 0, d: 0.7 + 2.6 * this.r(), f: 2700 + 3300 * this.r(), r: 11 + 22 * this.r(), a: 0.05 + 0.13 * this.r() * this.r(), ph: 0 };
      // weeds by day: gas leaving a leaf through one small hole, a string of like bells that slows
      if (!this.leaf && W.leaf && this.r() < W.leaf * 0.22 * (this.day === undefined ? 1 : this.day) * dt) this.leaf = { left: 8 + Math.floor(40 * this.r()), w: 0, gap: 0.035 + 0.13 * this.r(), f: 1300 + 2600 * this.r(), a: 0.05 + 0.1 * this.r() };
      if (this.leaf) { const L = this.leaf; L.w -= dt; if (L.w <= 0) { this.bubble(L.f * (1 + 0.012 * (this.r() - 0.5)), L.a * (0.7 + 0.3 * this.r()), 0); L.gap *= 1.018; L.w += L.gap; if (--L.left <= 0) this.leaf = null; } }
      // ice over water: a crack far off arrives with its high end first and its low end long after
      if (!this.crack && W.ice && this.r() < W.ice * dt) this.crack = { t: 0, d: 0.35 + 0.9 * this.r(), a: 0.12 + 0.3 * this.r(), ph: 0, top: 3800 + 3600 * this.r(), lo: 90 + 160 * this.r() };
      const rf = this.rb; rf[0].set(380 + 260 * sw + 300 * fl, 0.7); rf[1].set(1250 + 500 * fl, 0.9); const rush = W.run * fl * move * (1 - 0.5 * dq), low = W.low * (0.35 + 0.65 * dq) * (0.7 + 0.6 * sw);
      for (let i = 0; i < n; i++) { const nz = this.r() * 2 - 1; this.br += (nz - this.br) * 0.0065; this.b2 += (this.br - this.b2) * 0.02; let y = this.b2 * low * 0.55; if (rush > 0.001) y += (rf[0].run(nz) * 0.35 + rf[1].run(nz) * 0.18) * rush;
        if (W.snap) { const x = sa && i === si ? sa : 0; y += this.snaps[0].run(x * 5) + this.snaps[1].run(x * 6) + this.snaps[2].run(x * 5); }
        const b = this.bug; if (b) { const t = b.t++ / sr; if (t > b.d) this.bug = null; else { const p = (t * b.r) % 1; if (p < 0.55) { b.ph += TAU * b.f * (1 + 0.05 * p) / sr; y += Math.sin(b.ph + 0.9 * Math.sin(b.ph * 0.5)) * Math.sin(p / 0.55 * Math.PI) * b.a * Math.sin(t / b.d * Math.PI) * (0.6 + 0.4 * nz); } } }
        const k = this.crack; if (k) { const t = k.t++ / sr; if (t > k.d) this.crack = null; else { const z = t / k.d, f = k.lo + (k.top - k.lo) * Math.pow(1 - z, 4); k.ph += TAU * f / sr; y += Math.sin(k.ph) * k.a * Math.min(1, t * 900) * Math.pow(1 - z, 1.6); } }
        A[i] += y; }
      for (const b of this.bubs) { if (!b.on) continue; let i = 0; if (b.wait > 0) { if (b.wait >= n) { b.wait -= n; continue; } i = b.wait; b.wait = 0; } for (; i < n; i++) { b.t++; b.ph += TAU * b.f * (1 + b.up * (1 - Math.exp(-b.t / sr * 14))) / sr; A[i] += Math.sin(b.ph) * b.a * Math.min(1, b.t * b.at) * 0.55; b.a *= b.d; } if (b.a < 1e-4) b.on = 0; } }
  }
  Probe.WATER = WATER; root.FallowProbe = Probe;
})(typeof globalThis !== 'undefined' ? globalThis : self);
