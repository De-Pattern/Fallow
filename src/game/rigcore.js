// What a part sounds like follows from what it is: its length, thickness, tension, what is in it, where it is held and where it is struck.
// Pure arithmetic, no imports: the table uses it, and the engine tests drive it. Lengths in metres, tension and fill 0..1.
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
// how a thing of this material behaves as each kind of part: c = pitch constant, t = ring in seconds, hd = how fast upper modes die
const STUFF = {
  sinew: { string: 52, t: 1.1, hd: 0.5, B: 0.0006 }, tendon: { string: 44, t: 0.9, hd: 0.6, B: 0.001 }, gut: { string: 58, t: 1.3, hd: 0.45, B: 0.0005 }, wire: { string: 95, t: 3.2, hd: 0.25, B: 0.00015 }, hair: { string: 70, t: 0.7, hd: 0.7, B: 0.0003 },
  wood: { bar: 2600, tube: 1, t: 0.5, hd: 0.9 }, bone: { bar: 3100, tube: 1, t: 0.9, hd: 0.6 }, metal: { bar: 5100, tube: 1, t: 3.5, hd: 0.2 }, pipe: { bar: 5000, tube: 1, t: 3.8, hd: 0.2 }, tine: { bar: 5200, t: 4.5, hd: 0.12 }, stone: { bar: 3600, t: 0.7, hd: 0.5 }, glass: { bar: 5400, tube: 1, t: 2.6, hd: 0.25 }, clay: { bar: 3000, t: 0.5, hd: 0.7 }, chitin: { bar: 2900, t: 1.4, hd: 0.4 }, reed: { bar: 1800, tube: 1, t: 0.3, hd: 1 }, horn: { bar: 2700, tube: 1, t: 0.6, hd: 0.7 },
  // M6: what the further places and the dead give
  iron: { bar: 5000, tube: 1, t: 3, hd: 0.22 }, copper: { bar: 3700, tube: 1, t: 3.2, hd: 0.25 }, brass: { bar: 3500, tube: 1, t: 4, hd: 0.18 }, bell: { bar: 3500, t: 5, hd: 0.12 }, spring: { bar: 5100, t: 4, hd: 0.15 }, lead: { bar: 1200, tube: 1, t: 0.15, hd: 1.2 }, slate: { bar: 4500, t: 0.9, hd: 0.45 }, tile: { bar: 4000, t: 1.1, hd: 0.4 }, shell: { bar: 3300, t: 0.6, hd: 0.5 },
  plastic: { bar: 1800, tube: 1, skin: 40, t: 0.2, hd: 1.1 }, rubber: { bar: 300, tube: 1, t: 0.08, hd: 1.6 }, cardboard: { bar: 900, t: 0.08, hd: 1.4 }, quill: { bar: 2200, tube: 1, t: 0.35, hd: 0.9 }, cable: { string: 90, t: 2.8, hd: 0.3, B: 0.0004 }, concrete: { bar: 3400, t: 0.3, hd: 0.8 }, brick: { bar: 3000, t: 0.25, hd: 0.9 },
  ice: { bar: 3400, t: 0.45, hd: 0.5 }, gourd: { bar: 1700, t: 0.28, hd: 0.9 },
  antler: { bar: 3000, tube: 1, t: 0.8, hd: 0.6 }, skin: { skin: 62, t: 0.55, hd: 0.9 }, hide: { skin: 62, t: 0.55, hd: 0.9 }, bladder: { skin: 48, t: 0.35, hd: 1.1 },
};
const stuff = m => STUFF[m] || STUFF.wood;
const BAR = [[4.7300, 0.98250], [7.8532, 1.00078], [10.9956, 0.99997], [14.1372, 1], [17.2788, 1], [20.4204, 1]], SKIN = [1, 1.594, 2.136, 2.296, 2.653, 2.918, 3.156, 3.501];
// shape of mode k of a bar free at both ends, at x (0..1): 1 at the ends, 0 at its nodes
function barShape(k, x) { const [b, s] = BAR[Math.min(k, BAR.length - 1)], u = b * clamp(x, 0, 1); if (u > 12) { const w = b * (1 - clamp(x, 0, 1)); return (Math.cosh(w) + Math.cos(w) - s * (Math.sinh(w) + Math.sin(w))) / 2 * (k % 2 ? -1 : 1); } return (Math.cosh(u) + Math.cos(u) - s * (Math.sinh(u) + Math.sin(u))) / 2; }
const NODES = [0.2242, 0.7758];
// where the nodes of mode k lie along a part (for the dust)
function nodesOf(part, k) { k = k || 0; const out = []; if (part.kind === 'bar') { let p = barShape(k, 0); for (let i = 1; i <= 400; i++) { const q = barShape(k, i / 400); if ((p > 0) !== (q > 0)) out.push((i - 0.5) / 400); p = q; } } else if (part.kind === 'string') { for (let i = 0; i <= k + 1; i++) out.push(i / (k + 1)); } else if (part.kind === 'tube') { for (let i = 0; i <= k; i++) out.push((i + 0.5) / (k + 1)); } return out; }
// how much a hold at x lets mode k ring: 1 at a node, little where the mode moves most; a clamp kills nearly all
function holdLoss(part, k) { if (part.clamp) return 0.05; if (part.hold === null || part.hold === undefined) return 0.55; if (part.kind === 'bar') return 0.06 + 0.94 * Math.pow(1 - Math.min(1, Math.abs(barShape(k, part.hold))), 2); if (part.kind === 'string') return 1; if (part.kind === 'tube') return 0.5 + 0.5 * Math.abs(Math.cos((k + 1) * Math.PI * part.hold)); return 0.6 + 0.4 * (1 - Math.abs(part.hold - 0.5) * 2 < 0.2 ? 0 : 1); }
// the sounding length of a tube: from the mouth to the first open hole, the hole's size saying how completely it ends there
function tubeLength(part, shut) { const hs = (part.holes || []).slice().sort((a, b) => a.x - b.x); for (let i = 0; i < hs.length; i++) { const h = hs[i]; if (h.shut || (shut && shut[part.holes.indexOf(h)])) continue; const open = clamp(h.r / 0.45, 0, 1); return part.L * (h.x + (1 - h.x) * Math.pow(1 - open, 1.5)); } return part.L; }
// what is in a vessel
function fillOf(part) { const f = part.fill; return f && f.amt > 0 ? f : null; }
// the modes of a part, struck or plucked at pos (0..1 along it): { f, t, g } for the engine, up to ten
function modesOf(part, pos, shut) {
  const S = stuff(part.mat), f = [], t = [], g = [], put = (ff, tt, gg) => { if (f.length < 10 && ff > 14 && ff < 16000 && gg > 0.004) { f.push(ff); t.push(Math.max(0.012, tt)); g.push(gg); } }, x = pos === undefined ? 0.31 : clamp(pos, 0.01, 0.99), fl = fillOf(part);
  if (part.kind === 'string') { const c = S.string || 60, T = clamp(part.T === undefined ? 0.4 : part.T, 0.02, 1.2), br = part.bridge, seg = br > 0.04 && br < 0.96 ? [[0, br], [br, 1]] : [[0, 1]];
    for (const [a, b] of seg) { const L = part.L * (b - a), f1 = c * Math.sqrt(T) / Math.max(0.03, L), here = x >= a && x <= b, xs = here ? (x - a) / (b - a) : 0.5, lev = seg.length === 1 ? 1 : here ? 1 : 0.3, n = seg.length === 1 ? 10 : 5;
      for (let k = 0; k < n; k++) put(f1 * (k + 1) * Math.sqrt(1 + (S.B || 0) * (k + 1) * (k + 1)), S.t * (0.5 + 0.5 * Math.sqrt(T)) / (1 + S.hd * k), lev * (Math.abs(Math.sin((k + 1) * Math.PI * xs)) + 0.05) / (1 + 0.4 * k)); } }
  else if (part.kind === 'bar') { const c = S.bar || 2600, th = part.th || 0.01, f1 = 1.028 * c * th / (part.L * part.L), r1 = BAR[0][0] * BAR[0][0];
    for (let k = 0; k < 6; k++) { const b = BAR[k][0]; put(f1 * b * b / r1, S.t * (0.6 + 0.4 * clamp(part.L, 0.1, 1.5)) / (1 + S.hd * k) * holdLoss(part, k), (Math.abs(barShape(k, x)) + 0.04) / (1 + 0.35 * k)); } }
  else if (part.kind === 'tube') { const L = Math.max(0.03, tubeLength(part, shut)) + 0.6 * (part.bore || 0.01), closed = part.mouth === 'reed' ? !part.closed : !!part.closed, f1 = 343 / ((closed ? 4 : 2) * L);
    for (let k = 0; k < 7; k++) { const h = closed ? 2 * k + 1 : k + 1; put(f1 * h, (0.09 + 0.5 * (S.t || 0.5) * 0.2) / (1 + 0.5 * k) * holdLoss(part, k), 1 / (1 + 0.55 * k)); } }
  else if (part.kind === 'skin') { const c = S.skin || 60, pg = part.pegs && part.pegs.length ? part.pegs : [part.T === undefined ? 0.4 : part.T]; let m = 0; for (const p of pg) m += p; m /= pg.length; let sd = 0; for (const p of pg) sd += (p - m) * (p - m); sd = Math.sqrt(sd / pg.length) / Math.max(0.05, m);
    const f1 = c * Math.sqrt(clamp(m, 0.02, 1.2)) / Math.max(0.05, part.L), un = clamp(sd, 0, 0.8), ctr = 1 - Math.abs(x - 0.5) * 2;
    for (let k = 0; k < 6; k++) { const edge = k === 0 || k === 3 ? ctr + 0.15 : 1.15 - ctr, tt = S.t * (1 - 0.5 * un) / (1 + S.hd * k * 0.5), gg = edge / (1 + 0.3 * k); if (un > 0.04 && (k === 1 || k === 2 || k === 4)) { put(f1 * SKIN[k] * (1 - 0.45 * un), tt, gg * 0.7); put(f1 * SKIN[k] * (1 + 0.45 * un), tt, gg * 0.7); } else put(f1 * SKIN[k] * (k === 0 ? 1 + 0.12 * un : 1), tt, gg); } }
  else { // a vessel: its wall when struck (water makes it lower and shorter), its air when blown (water makes it higher); sand deadens; seeds and pebbles are a rattle
    const c = S.bar || 3000, w = fl && fl.what === 'water' ? fl.amt : 0, sand = fl && fl.what === 'sand' ? fl.amt : 0, loose = fl && (fl.what === 'seeds' || fl.what === 'pebbles') ? fl.amt : 0, fw = c * 0.12 / Math.max(0.05, part.L) * (1 - 0.38 * w), damp = (1 - 0.85 * sand) * (1 - 0.3 * w) * (1 - 0.4 * loose);
    if (part.blown) { const fa = 55 / Math.max(0.05, part.L) / Math.sqrt(1 - 0.9 * clamp(w + sand, 0, 0.95)); put(fa, 0.12, 1); put(fa * 2.9, 0.05, 0.25); put(fa * 5.3, 0.03, 0.1); }
    else for (let k = 0; k < 6; k++) put(fw * [1, 2.32, 3.85, 5.6, 7.9, 10.1][k], S.t * damp / (1 + S.hd * k) * (part.clamp ? 0.1 : 1), 1 / (1 + 0.5 * k)); }
  return { f, t, g };
}
// what makes a pipe speak: the breath across an edge (3), a reed (18) or the lips in a cup (19), and which of its notes the breath asks for
function breathOf(part, breath) { const m = part.mouth; if (m === 'reed') return { kind: 18, lip: breath > 0.9 ? 1 : 0, amt: clamp(breath, 0.1, 1) }; if (m === 'cup') return { kind: 19, lip: Math.min(5, Math.floor(clamp(breath, 0, 0.999) * 6)), amt: 0.75 }; return { kind: 3, lip: 0, amt: clamp(0.3 + breath * 0.8, 0, 1.2) }; }
const pitchOf = (part, pos, shut) => { const m = modesOf(part, pos, shut); return m.f.length ? m.f[0] : 0; };
// a vessel with loose things in it, shaken or struck: when each grain lands, and how hard (seconds from now, 0..1)
function rattle(part, vel, rnd) { const fl = fillOf(part); if (!fl || (fl.what !== 'seeds' && fl.what !== 'pebbles')) return []; const n = Math.round((fl.what === 'seeds' ? 14 : 6) * fl.amt * (0.5 + vel)), out = []; for (let i = 0; i < n; i++) out.push([0.02 + rnd() * rnd() * (fl.what === 'seeds' ? 0.35 : 0.5), vel * (0.15 + 0.5 * rnd()) * (fl.what === 'seeds' ? 0.35 : 0.8)]); return out.sort((a, b) => a[0] - b[0]); }
// pulling a string: past 1 it snaps, and what is left is a shorter one
function stretch(part, T) { if (T > 1) return { snapped: true, part: Object.assign({}, part, { L: +(part.L * 0.58).toFixed(3), T: 0.1, bridge: 0 }) }; return { snapped: false, part: Object.assign({}, part, { T: clamp(T, 0.02, 1) }) }; }
// cutting a part at x: the piece kept and the offcut
function cut(part, x) { x = clamp(x, 0.08, 0.92); const keep = Object.assign({}, part, { L: +(part.L * x).toFixed(3), holes: (part.holes || []).filter(h => h.x < x).map(h => Object.assign({}, h, { x: h.x / x })), hold: null }), off = Object.assign({}, part, { L: +(part.L * (1 - x)).toFixed(3), holes: (part.holes || []).filter(h => h.x >= x).map(h => Object.assign({}, h, { x: (h.x - x) / (1 - x) })), hold: null }); return [keep, off]; }
// a joint as the engine wants it. Lashing: turns wound round the two parts. Loose turns rattle; tight ones pass vibration.
const lashTight = turns => 1 - Math.exp(-Math.max(0, turns) / 2.6);
function jointOf(j, days) { if (j.kind === 'graft') { const grown = clamp((days === undefined ? 1 : days - (j.born || 0)), 0, 1); return { k: 0.85 * grown, buzz: 0 }; } const tt = clamp(j.tight === undefined ? lashTight(j.turns || 0) : j.tight, 0, 1); return { k: tt * tt, buzz: tt < 0.75 ? clamp((0.75 - tt) / 0.75, 0, 1) * (tt > 0.03 ? 1 : 0) : 0 }; }
// what the hands can make without being told: recognise a tool from what is joined to what
function toolOf(parts, joints) { const has = f => parts.find(f), stick = has(p => p.kind === 'bar' && (p.mat === 'wood' || p.mat === 'bone') && p.L >= 0.25); if (!stick || !joints.length) return null; const joined = q => joints.some(j => (j.a === stick.id && j.b === q.id) || (j.b === stick.id && j.a === q.id));
  const str = has(p => p.kind === 'string' && p.on === stick.id && p.T > 0.25); if (str) return { tool: 'bow', grip: str.mat === 'hair' ? 1 : 0.8 };
  const head = has(p => p !== stick && joined(p)); if (!head) return null; if (head.mat === 'stone' || head.mat === 'metal' || head.mat === 'bone' && head.kind !== 'tube') return head.mat === 'metal' && head.th < 0.006 && head.L > 0.08 ? { tool: 'spike' } : { tool: 'hard mallet', hard: head.mat === 'bone' ? 0.8 : 0.95 };
  if (head.mat === 'hide' || head.mat === 'skin' || head.mat === 'bladder' || head.mat === 'hair') return { tool: 'soft mallet', hard: 0.2 }; if (head.mat === 'chitin') return { tool: 'rasp' }; if (head.mat === 'tine') return { tool: 'spike' }; return null; }
// a passage of the hands, remembered: play it back at another speed, or backwards; or one event at a time when something else steps it
class Passage { constructor() { this.ev = []; this.len = 0; this.t0 = -1; this.i = 0; this.speed = 1; this.back = false; this.on = false; this.next = 0; this.k = 0; }
  begin(t) { this.ev = []; this.t0 = t; this.on = false; } note(t, what) { if (this.t0 >= 0) this.ev.push({ t: t - this.t0, what }); }
  end(t) { if (this.t0 < 0) return 0; this.len = Math.max(0.2, t - this.t0); this.t0 = -1; return this.len; }
  play(t) { if (!this.ev.length) return false; this.on = true; this.start = t; this.k = 0; return true; } stop() { this.on = false; }
  order() { const L = this.len; return this.back ? this.ev.map(e => ({ t: L - e.t, what: e.what })).sort((a, b) => a.t - b.t) : this.ev; }
  step(t0, t1, fire) { if (!this.on) return; const ev = this.order(), L = this.len / this.speed; let g = 0; while (g++ < 500) { const lap = Math.floor(this.k / ev.length), e = ev[this.k % ev.length], tt = this.start + lap * L + e.t / this.speed; if (tt >= t1) break; if (tt >= t0) fire(tt, e.what); this.k++; } }
  // stepped from outside: each call gives the next event
  advance() { const ev = this.order(); if (!ev.length) return null; const e = ev[this.i % ev.length]; this.i++; return e.what; } }
export { STUFF, stuff, barShape, NODES, nodesOf, holdLoss, tubeLength, breathOf, modesOf, pitchOf, rattle, stretch, cut, lashTight, jointOf, toolOf, Passage };
