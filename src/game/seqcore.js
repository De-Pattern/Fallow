// The outdoor sequencers as arithmetic: a drawing in the dirt, a river, a web, a mycelium, and a looper that repeats what was done.
// No three.js and no page, so node tests can run them against the engine. Time is the engine's clock, in seconds.
// Each has step(t0, t1, fire): everything that happens in (t0, t1] is reported as fire(t, stone, extra). Whoever calls step
// asks a little way ahead and hands each event to the engine with its exact time, so nothing depends on the frame rate.

const SNAP = 0.28, GAP = 1.3;
function dice(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
// nearest point of a polyline to (x, z): [distance, arclength, segment]
function nearOn(st, x, z) { let bd = 1e9, bs = 0, bi = 0; const p = st.pts, c = st.cum; for (let i = 0; i < p.length - 1; i++) { const ax = p[i][0], az = p[i][1], bx = p[i + 1][0] - ax, bz = p[i + 1][1] - az, l2 = bx * bx + bz * bz, t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / l2)) : 0, d = Math.hypot(x - ax - bx * t, z - az - bz * t); if (d < bd) { bd = d; bs = c[i] + Math.sqrt(l2) * t; bi = i; } } return [bd, bs, bi]; }
function pointAt(st, s) { const p = st.pts, c = st.cum; s = Math.max(0, Math.min(st.len, s)); let i = 0; while (i < p.length - 2 && c[i + 1] < s) i++; const l = c[i + 1] - c[i], t = l > 0 ? (s - c[i]) / l : 0; return [p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t]; }

// ---------- the drawing: lines scratched in the dirt, stones laid along them, runners that follow them. Distance is time.
class Drawing {
  constructor(seed) { this.strokes = []; this.stones = []; this.runners = []; this.rnd = dice(seed || 11); this.sid = 1; }
  addStroke(pts, depth) { if (pts.length < 2) return null; const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const st = { id: this.sid++, pts, cum, len: cum[cum.length - 1], depth: depth === undefined ? 0.5 : depth, closed: false, junc: [], ends: [[], []] }; if (st.len < 0.05) return null;
    st.closed = st.len > SNAP * 4 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < SNAP; this.strokes.push(st); this.build(); for (const q of this.stones) this.attach(q); return st; }
  removeStroke(st) { const i = this.strokes.indexOf(st); if (i < 0) return; this.strokes.splice(i, 1); this.runners = this.runners.filter(r => r.st !== st); this.build(); for (const q of this.stones) this.attach(q); }
  // where lines meet: an end of one lying on another is a fork there, and a way on from that end
  build() { for (const a of this.strokes) { a.junc = []; a.ends = [[], []]; }
    for (const a of this.strokes) for (const b of this.strokes) { if (a === b) continue; for (let e = 0; e < 2; e++) { const q = b.pts[e ? b.pts.length - 1 : 0], [d, s] = nearOn(a, q[0], q[1]); if (d > SNAP) continue;
      a.junc.push({ s, to: b, at: e ? b.len : 0, dir: e ? -1 : 1 });                                    // passing along a, one may turn off into b
      if (s > SNAP && s < a.len - SNAP) { b.ends[e].push({ to: a, at: s, dir: 1 }, { to: a, at: s, dir: -1 }); }   // b's end lands in the middle of a: on either way
      else b.ends[e].push({ to: a, at: s < a.len / 2 ? 0 : a.len, dir: s < a.len / 2 ? 1 : -1 }); } }       // end to end
    for (const a of this.strokes) a.junc.sort((x, y) => x.s - y.s); }
  attach(q) { let best = null, bd = 0.4, bs = 0; for (const st of this.strokes) { const [d, s] = nearOn(st, q.x, q.z); if (d < bd) { bd = d; best = st; bs = s; } } q.on = best; q.s = bs; return !!best; }
  addStone(stone, x, z) { const q = { stone, x, z, on: null, s: 0 }; this.stones.push(q); this.attach(q); return q; }
  removeStone(stone) { this.stones = this.stones.filter(q => q.stone !== stone); }
  // a runner: kind 'ember', 'beetle' (takes forks without regard to depth) or 'bead'
  addRunner(st, s, dir, speed, kind, t) { const r = { st, s, dir: dir || 1, speed: speed || 0.6, kind: kind || 'ember', t: t || 0, hold: 0, dead: false, laps: 0 }; this.runners.push(r); return r; }
  where(r) { return pointAt(r.st, r.s); }
  step(t0, t1, fire) { for (const r of this.runners) { if (r.dead) continue; if (r.t < t0) r.t = t0; let guard = 0;
    while (r.t < t1 && !r.dead && guard++ < 400) { const st = r.st, d = r.dir, lim = (t1 - r.t) * r.speed; let nd = d > 0 ? st.len - r.s : r.s, what = 'end', ref = null;
      for (const q of this.stones) { if (q.on !== st) continue; const ds = (q.s - r.s) * d; if (ds > 1e-6 && ds < nd) { nd = ds; what = 'stone'; ref = q; } }
      if (r.hold <= 0) for (const j of st.junc) { const ds = (j.s - r.s) * d; if (ds > 1e-6 && ds < nd) { nd = ds; what = 'fork'; ref = j; } }
      if (nd > lim) { r.s += lim * d; r.hold -= lim; r.t = t1; break; }
      r.s += nd * d; r.t += nd / r.speed; r.hold -= nd;
      if (what === 'stone') fire(r.t, ref.stone, r);
      else if (what === 'fork') { const wa = r.kind === 'beetle' ? 1 : st.depth, wb = r.kind === 'beetle' ? 1 : ref.to.depth; if (this.rnd() * (wa + wb) < wb) { r.st = ref.to; r.s = ref.at; r.dir = ref.dir; } r.hold = SNAP * 1.6; }
      else { if (st.closed) { r.s = d > 0 ? 0 : st.len; r.laps++; for (const q of this.stones) if (q.on === st && Math.abs(q.s - r.s) <= 1e-6) fire(r.t, q.stone, r); continue; } const c = st.ends[d > 0 ? 1 : 0];
        if (c.length) { let tot = 0; for (const k of c) tot += r.kind === 'beetle' ? 1 : k.to.depth; let x = this.rnd() * tot, pick = c[0]; for (const k of c) { x -= r.kind === 'beetle' ? 1 : k.to.depth; if (x <= 0) { pick = k; break; } } r.st = pick.to; r.s = pick.at; r.dir = pick.dir; r.hold = SNAP * 1.6; continue; }
        // nothing joins here: a gap is a rest, if another line begins within reach
        const e = st.pts[d > 0 ? st.pts.length - 1 : 0]; let best = null, bd = GAP, bs = 0; for (const o of this.strokes) { if (o === st) continue; const [dd, s] = nearOn(o, e[0], e[1]); if (dd < bd) { bd = dd; best = o; bs = s; } }
        if (best) { r.t += bd / r.speed; r.st = best; r.s = bs; r.dir = bs < best.len / 2 ? 1 : -1; r.hold = SNAP; } else r.dead = true; } } }
    this.runners = this.runners.filter(r => !r.dead); }
  // rain: shallow lines soften and go; deep ones and sheltered ones stay
  wash(amount) { let gone = 0; for (const st of this.strokes.slice()) { if (st.depth >= 0.8 || st.sheltered) continue; st.depth -= amount; if (st.depth < 0.06) { this.removeStroke(st); gone++; } } return gone; }
}

// ---------- the river: floats carried down on a current that is never quite steady; a stone in the water is an eddy that sounds when a float passes it
class River {
  constructor(len, half) { this.len = len; this.half = half; this.cur = 0.5; this.floats = []; this.stones = []; this.loop = false; this.turn = 0; }
  // how long a float in the middle takes to come round (or to run the length, if nothing turns it back)
  round() { return (this.loop && this.turn ? Math.min(this.turn, this.len) : this.len) / Math.max(0.01, this.cur); }
  vel(y, t) { const k = y / this.half; return this.cur * (1 - 0.55 * k * k) * (1 + 0.1 * Math.sin(t * 0.83 + y * 1.7) + 0.05 * Math.sin(t * 2.31 + 1)); }
  addStone(stone, x, y) { const q = { stone, x, y, r: 0.3 + 0.25 * (stone && stone.size || 0.3) }; this.stones.push(q); return q; }
  removeStone(stone) { this.stones = this.stones.filter(q => q.stone !== stone); }
  addFloat(y, x, kind) { const f = { x: x || 0, y, kind: kind || 'leaf', gone: false }; this.floats.push(f); return f; }
  step(t0, t1, fire) { const H = 0.02; for (let t = t0; t < t1 - 1e-9; t += H) { const dt = Math.min(H, t1 - t); for (const f of this.floats) { const v = this.vel(f.y, t), x0 = f.x, x1 = x0 + v * dt;
        for (const q of this.stones) if (Math.abs(q.y - f.y) < q.r && x0 < q.x && x1 >= q.x) fire(t + (q.x - x0) / v, q.stone, f);
        f.x = x1; const end = this.loop && this.turn ? Math.min(this.turn, this.len) : this.len; if (f.x >= end) { if (this.loop) f.x -= end; else f.gone = true; } } }
    this.floats = this.floats.filter(f => !f.gone); }
}

// ---------- the web: the spider walks its round and is the playhead; whatever hangs on a strand sounds when it gets there. A stone or a drop runs down the web.
class WebSeq {
  constructor(n) { this.n = n; this.order = []; for (let i = 0; i < n; i++) this.order.push(i); this.cut = new Set(); this.hung = new Map(); this.at = 0; this.next = 0; this.dwell = 0.5; this.on = true; }
  hang(i, stone) { if (stone) this.hung.set(i, stone); else this.hung.delete(i); }
  snip(i) { if (this.cut.has(i)) this.cut.delete(i); else this.cut.add(i); return this.cut.has(i); }
  retie(i, j) { const a = this.order.indexOf(i), b = this.order.indexOf(j); if (a < 0 || b < 0) return; this.order[a] = j; this.order[b] = i; }
  step(t0, t1, fire) { if (!this.on || this.cut.size >= this.n) return; if (this.next < t0) this.next = t0; let g = 0; while (this.next <= t1 && g++ < 200) { let k = 0; do { this.at = (this.at + 1) % this.n; } while (this.cut.has(this.order[this.at]) && k++ < this.n); const s = this.order[this.at]; fire(this.next, this.hung.get(s) || null, { strand: s }); this.next += this.dwell; } }
  // something falls into the web at strand i: it plucks its way down, quicker and softer
  run(i, vel, t) { const out = []; let dt = 0.11, v = vel, tt = t, p = Math.max(0, this.order.indexOf(i)); for (; p < this.n && v > 0.04; p++) { const s = this.order[p]; if (!this.cut.has(s)) out.push([tt, s, v]); tt += dt; dt *= 0.86; v *= 0.8; } return out; }
}

// ---------- the mycelium: buried stones joined by threads. A pulse travels the threads at a speed the wet sets, and every node it reaches sounds and passes it on.
// How a node was grafted decides what it does with pulses: 'pass' lets all through, 'cancel' lets one through but two that meet there put each other out, 'half' lets every second one through.
class Myc {
  constructor() { this.nodes = []; this.edges = []; this.arr = []; this.speed = 0.5; this.win = 0.045; }
  addNode(stone, x, z, kind) { const n = { id: this.nodes.length, stone, x, z, kind: kind || 'pass', cnt: 0, last: -1, lit: -1 }; this.nodes.push(n); return n; }
  link(a, b, len) { if (a === b || this.edges.some(e => (e.a === a && e.b === b) || (e.a === b && e.b === a))) return null; const e = { a, b, len: len === undefined ? Math.hypot(a.x - b.x, a.z - b.z) : len }; this.edges.push(e); return e; }
  unlink(e) { this.edges = this.edges.filter(x => x !== e); }
  tap(node, t, e) { this.push({ t, node, from: null, e: e === undefined ? 1 : e }); }
  push(a) { if (this.arr.length > 400) return; let i = this.arr.length; while (i > 0 && this.arr[i - 1].t > a.t) i--; this.arr.splice(i, 0, a); }
  step(t0, t1, fire) { let g = 0; while (this.arr.length && this.arr[0].t <= t1 && g++ < 400) { const a = this.arr.shift(), n = a.node;
      if (n.kind === 'cancel') { const j = this.arr.findIndex(b => b.node === n && b.from !== a.from && b.t - a.t <= this.win); if (j >= 0) { this.arr.splice(j, 1); n.lit = a.t; continue; } }
      if (a.t - n.last < 0.03) continue; if (n.kind === 'half' && (n.cnt++ % 2) === 0) { n.last = a.t; continue; } n.last = a.t; n.lit = a.t;
      fire(Math.max(a.t, t0), n.stone, n); const e2 = a.e * 0.94; if (e2 < 0.1) continue;
      for (const e of this.edges) { if (e === a.from) continue; const o = e.a === n ? e.b : e.b === n ? e.a : null; if (o) this.push({ t: a.t + e.len / this.speed, node: o, from: e, e: e2 }); } } }
}

// ---------- the looper: what was done, when, done again. Overdub by doing more while it goes round; thin it by taking things out.
class Looper {
  constructor() { this.rec = null; this.len = 0; this.t0 = 0; this.ev = []; }
  get state() { return this.rec ? 'rec' : this.len ? 'play' : 'off'; }
  start(t) { this.rec = { t0: t, ev: [] }; this.len = 0; this.ev = []; }
  note(t, what) { if (this.rec) this.rec.ev.push({ dt: t - this.rec.t0, what }); else if (this.len) { let dt = (t - this.t0) % this.len; if (dt < 0) dt += this.len; this.ev.push({ dt, what, born: t }); } }
  stop(t) { if (!this.rec) return 0; this.len = Math.max(0.25, t - this.rec.t0); this.t0 = t; this.ev = this.rec.ev; this.rec = null; return this.len; }
  clear() { this.rec = null; this.len = 0; this.ev = []; }
  thin(what) { this.ev = this.ev.filter(e => e.what !== what); }
  step(t0, t1, fire) { if (!this.len) return; for (const e of this.ev) { let k = Math.max(0, Math.ceil((t0 - this.t0 - e.dt) / this.len)); if (this.t0 + k * this.len + e.dt <= t0) k++; for (let t = this.t0 + k * this.len + e.dt; t <= t1; t += this.len) { if (e.born !== undefined && t <= e.born + 1e-6) continue; fire(t, e.what, this); } } }
}

// ---------- a thrown stone, as numbers: one step of its flight. hit is null, or what it met: { n: [nx, ny, nz], what, soft }
// Flat stones thrown low and fast over water skip: each skip keeps most of the speed along and less of it each time, so the notes close up.
function skipOrSink(v, flat) { const sp = Math.hypot(v[0], v[2]), ang = Math.atan2(-v[1], sp); if (flat > 0.5 && sp > 4 && ang < 0.42) return [v[0] * 0.8, Math.min(2.6, sp * 0.24 + Math.abs(v[1]) * 0.3), v[2] * 0.8]; return null; }

// ---------- what learns (src/game/learn.js). It is told blows, [when, how hard, where 0..1]; when they stop it has a rhythm to live with. It gets it nearly right: gaps lean toward lengths of its own,
// loud and soft change places, one is left out, one is added at the end as if asking. Heard again, it is nearer. Each night one thing in it changes. Its whole memory is a few numbers.
const learner = seed => ({ s: seed >>> 0, b: [], e: 1, day: 0, n: 0 });
const ownGaps = L => { const r = dice(L.s ^ 0x5bd1e995); r(); const a = 0.17 + 0.09 * r(), k = [1.5, 2, 3][Math.floor(r() * 3)]; return [a, a * k, a * k * (1.5 + Math.floor(r() * 2) * 0.5)]; };
const nearestOf = (g, x) => g.reduce((a, b) => Math.abs(Math.log(b / x)) < Math.abs(Math.log(a / x)) ? b : a);
// how alike two rhythms are, 0 to 1: their gaps, each against the whole
function alike(a, b) { if (!a.length || !b.length || Math.abs(a.length - b.length) > 1) return 0; const n = Math.min(a.length, b.length), sum = q => q.slice(1, n).reduce((x, y) => x + y[0], 0) || 1, A = sum(a), B = sum(b); let d = 0; for (let i = 1; i < n; i++) d += Math.abs(a[i][0] / A - b[i][0] / B); return Math.max(0, 1 - d - 0.25 * Math.abs(a.length - b.length)); }
// heard: blows as [t, v, u]. True if it was something to remember
function learn(L, heard, day) { if (heard.length < 3) return false; const h = heard.slice(-12), b = h.map((q, i) => [i ? Math.max(0.05, Math.min(2.5, q[0] - h[i - 1][0])) : 0, q[1], q[2]]), same = alike(b, L.b); L.e = same > 0.72 ? L.e * 0.45 : same > 0.4 ? 0.7 : 1; L.b = b; L.day = day; L.n++; return true; }
// what it plays: [when, how hard, where], from nothing
function recall(L, ask) { if (!L.b.length) return []; const own = ownGaps(L), r = dice(L.s + L.n * 977 + 13), e = L.e, b = L.b, out = []; r(); let t = 0; const skip = e > 0.6 && b.length > 4 ? 1 + Math.floor(r() * (b.length - 2)) : -1, swap = e > 0.35 ? Math.floor(r() * (b.length - 1)) : -1;
  b.forEach((q, i) => { t += i ? q[0] + (nearestOf(own, q[0]) - q[0]) * 0.55 * e : 0; if (i === skip) return; const from = i === swap ? b[i + 1] : i === swap + 1 && swap >= 0 ? b[i - 1] : q; out.push([t, from[1] * (0.82 + 0.1 * r()), Math.max(0, Math.min(1, from[2] + 0.3 * e * (r() - 0.5)))]); });
  if (ask !== false && e > 0.5) { const l = out[out.length - 1]; out.push([l[0] + own[1] * 1.15, l[1] * 0.55, l[2] * 0.6]); } return out; }
// nights gone by since it was last changed: one thing each, by the number of the day, so nothing has to run. other: one that lives within hearing, from which now and then a gap is taken
function nights(L, day, other) { if (!L.b.length || day <= L.day) return 0; let n = 0; for (let d = Math.max(L.day + 1, day - 13); d <= day; d++) { const r = dice((L.s ^ Math.imul(d, 2654435761)) >>> 0); r(); r(); const i = 1 + Math.floor(r() * (L.b.length - 1)), what = r(), q = L.b[i]; if (other && other.b.length > i && r() < 0.6) q[0] = other.b[i][0]; else if (what < 0.45) q[0] = Math.max(0.09, Math.min(2, q[0] * [0.5, 0.75, 1.5, 2][Math.floor(r() * 4)])); else if (what < 0.75) q[1] = q[1] > 0.55 ? 0.3 : 0.85; else q[2] = r(); n++; } L.day = day; return n; }
export { learner, learn, recall, nights, alike, SNAP, GAP, dice, nearOn, pointAt, Drawing, River, WebSeq, Myc, Looper, skipOrSink };
