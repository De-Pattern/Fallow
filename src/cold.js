// The third engine, beside the first and heard through it like the second (src/deep.js): the sounds of the world under the north water and of things that hiss and hum.
// No imports; runs in the worklet, on the page, or in node. Nothing is sampled. Every voice here has a place in the world: the first engine's `hear` and `emit` put it
// in the ears and in the recorder's capsules like anything else, so all of it can be recorded.
//
// A message is { type: 'cold', op, id, kind, pos, rf, pw, g, p }:
//   on    start the voice `id` of a `kind` (or change it if it is there), at `pos`, heard to `rf` metres, at level `g`, with what it is in `p`
//   set   change any of those while it sounds          hit   one event inside a voice (a blow, a flick, a bubble), with `p`
//   off   let it go, over `t` seconds                  kill  stop it at once
//   ask   what is sounding, for tests
(function (root) {
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  class Dice { constructor(s) { this.s = s | 0 || 1; } bi() { let x = this.s; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.s = x; return x / 2147483648; } uni() { this.bi(); return (this.s >>> 8) / 16777216; } }
  // a state-variable filter that stays put whatever it is asked: lp, bp and hp at once
  class Svf { constructor() { this.a = this.b = 0; this.g = 0.1; this.k = 1; this.lp = this.bp = this.hp = 0; } set(f, q, sr) { this.g = Math.tan(Math.PI * clamp(f, 8, sr * 0.45) / sr); this.k = 1 / Math.max(0.3, q); this.d = 1 / (1 + this.g * (this.g + this.k)); }
    run(x) { const g = this.g, hp = (x - (g + this.k) * this.a - this.b) * this.d, bp = g * hp + this.a, lp = g * bp + this.b; this.a = g * hp + bp; this.b = g * bp + lp; this.hp = hp; this.bp = bp; this.lp = lp; return lp; } zero() { this.a = this.b = 0; } }
  const KINDS = {};

  // ---------- static: the hiss of a set with nothing on it, its crackle, the buzz of the mains through it; and, with other numbers, the hum and shudder of a fridge
  // p: hiss 0..1, tone (Hz, where the hiss sits), crackle (a second), buzz 0..1, hz (the mains), rumble 0..1 (a motor's shudder), swell 0..1
  class Static { constructor(C) { this.C = C; this.r = new Dice(C.r.bi() * 2e9); this.p = { hiss: 0.6, tone: 2400, crackle: 6, buzz: 0.1, hz: 60, rumble: 0, swell: 0.3 }; this.f = new Svf(); this.c = new Svf(); this.m = new Svf(); this.ph = this.ck = this.w = this.w2 = this.mp = this.hpz = 0; this.fresh(); }
    fresh() { const sr = this.C.sr, p = this.p; this.f.set(p.tone, 0.6, sr); this.c.set(2100, 2.5, sr); this.m.set(135, 3, sr); }
    set(p) { Object.assign(this.p, p); this.fresh(); }
    hit(p) { this.ck = Math.max(this.ck, (p && p.a) || 1); }
    tick(x, n) { const p = this.p, r = this.r, sr = this.C.sr, dph = p.hz / sr, pc = p.crackle / sr, kd = Math.exp(-1 / (0.004 * sr)), f = this.f, c = this.c, m = this.m; let ph = this.ph, ck = this.ck, w = this.w, w2 = this.w2, mp = this.mp;
      for (let i = 0; i < n; i++) { const wn = r.bi(); w2 += (r.bi() - w2) * 0.00002 * 44100 / sr * 6; w += (w2 * 6 - w) * 0.0004; const sw = 1 + p.swell * clamp(w * 4, -0.8, 1.6);
        f.run(wn); let y = (f.bp * 0.9 + f.hp * 0.12) * p.hiss * 0.5 * sw;
        if (r.uni() < pc) ck = 0.3 + 0.7 * r.uni(); if (ck > 1e-4) { c.run(wn * ck); y += c.bp * 0.9 * (p.crackle > 0 || ck > 0 ? 1 : 0); ck *= kd; }
        ph += dph; if (ph >= 1) ph -= 1; if (p.buzz > 0) { const a = TAU * ph; y += p.buzz * 0.5 * (Math.sin(a) * 0.5 + Math.sin(2 * a) + 0.42 * Math.sin(3 * a + 0.6) + 0.3 * Math.sin(4 * a) + 0.12 * Math.sin(6 * a + 1.1)); }
        if (p.rumble > 0) { mp += 28.6 / sr; if (mp >= 1) mp -= 1; m.run(wn); y += p.rumble * (m.bp * 1.6 * (0.55 + 0.45 * Math.sin(TAU * mp)) + 0.35 * Math.sin(TAU * ph) * (0.7 + 0.3 * Math.sin(TAU * mp))); }
        x[i] = y; }
      this.ph = ph; this.ck = ck; this.w = w; this.w2 = w2; this.mp = mp; } }
  KINDS.static = Static;

  class Cold {
    constructor(E) { this.E = E; this.sr = E.sr; this.r = new Dice(0x51C0FFE); this.v = new Map(); this.x = new Float32Array(128); this.n = 0; this.ear = this.mic = this.wal = null; this.bus = new Map(); }
    rec(id) { return { k: 1, key: 'cold:' + id, rb: new Float32Array(128), ri: new Float32Array(32), wi: 0, zl: 0, zr: 0, ze: 0, zm: 0, cl: undefined, cr: 0, gp: 0 }; }
    msg(m) { const id = m.id === undefined ? m.kind : m.id; let o = this.v.get(id);
      switch (m.op) {
        case 'on': { if (o && m.kind && o.kind !== m.kind) { this.v.delete(id); o = null; } if (!o) { const K = KINDS[m.kind]; if (!K) return; o = { id, kind: m.kind, v: new K(this, m), s: this.rec(id), g: 0, gT: 1, die: 0, mv: 1, pos: [0, 0, 0], rf: 5, pw: 1.6, lv: 0, bus: null }; this.v.set(id, o); if (m.g !== undefined && m.sharp) o.g = m.g; } o.die = 0; this.put(o, m); if (m.p && o.v.set) o.v.set(m.p); if (m.hit && o.v.hit) o.v.hit(m.hit); break; }
        case 'set': if (o) { this.put(o, m); if (m.p && o.v.set) o.v.set(m.p); } break;
        case 'hit': if (o && o.v.hit) o.v.hit(m.p || {}); break;
        case 'off': if (o) { o.rel = Math.max(0.005, m.t === undefined ? 0.15 : m.t); o.die = 1; if (o.v.off) o.v.off(); } break;
        case 'kill': if (m.id === undefined && !m.kind) this.v.clear(); else this.v.delete(id); break;
        case 'ask': return { type: 'reply', rid: m.rid, data: { n: this.v.size, list: [...this.v.values()].map(q => ({ id: q.id, kind: q.kind, g: +q.g.toFixed(4), lv: +q.lv.toFixed(5), pos: q.pos, st: q.v.state ? q.v.state() : undefined })) } };
      } }
    put(o, m) { if (m.pos) { o.pos = [m.pos[0], m.pos[1], m.pos[2]]; o.mv = 1; } if (m.rf) { o.rf = m.rf; o.mv = 1; } if (m.pw) { o.pw = m.pw; o.mv = 1; } if (m.g !== undefined) o.gT = m.g; if (m.bus !== undefined) o.bus = m.bus; }
    run(n) { const E = this.E, x = this.x, moved = this.ear !== E.ear.p || this.mic !== E.mic.p || this.wal !== E.walls || (this.n++ & 31) === 0; this.ear = E.ear.p; this.mic = E.mic.p; this.wal = E.walls; const kg = 1 - Math.exp(-1 / (0.03 * this.sr));
      for (const o of this.v.values()) { o.v.tick(x, n); let g = o.g, pk = 0; const gT = o.die ? 0 : o.gT, k = o.die ? 1 - Math.exp(-1 / (o.rel * 0.35 * this.sr)) : kg;
        for (let i = 0; i < n; i++) { g += (gT - g) * k; let y = x[i] * g; if (!(y > -8 && y < 8)) y = 0; x[i] = y; if (y > pk) pk = y; else if (-y > pk) pk = -y; } o.g = g; o.lv = pk > o.lv ? pk : o.lv * 0.9 + pk * 0.1;
        if (o.mv || moved) { E.hear(o.s, o.pos, o.rf, o.pw); o.mv = 0; } E.emit(o.s, x, n);
        if ((o.die && g < 1e-4) || o.v.done) this.v.delete(o.id); } }
  }
  Cold.KINDS = KINDS; Cold.Svf = Svf; Cold.Dice = Dice;
  root.FallowCold = Cold;
})(typeof globalThis !== 'undefined' ? globalThis : self);
