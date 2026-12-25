// The consort's music as arithmetic: five tracks, one of them six rows of steps for the paired skins, the other four loose notes in time. Nothing here is heard,
// drawn or timed. No three.js and no page, so node tests can run it. Times and lengths are in beats, kept to a 3840th of a beat (a third of a beat is exact, and at
// the slowest tempo a tick is under half a millisecond), so that a packed arrangement comes back the same to the last digit. Pitches are MIDI numbers.
// Every change goes through one of the functions here, so that it can be undone: 64 of them, the last first. Several made in one gesture (a note dragged across the
// screen) are one, between hold(arr) and letGo(arr). A function that can be refused gives back '' when it did it, and otherwise the line that says why not.

const TICK = 3840, STEP = 0.25, MAXSEC = 180, MAXBARS = 96, DEEP = 64, SLOTS = 8;
const TRACKS = ['skins', 'lyre', 'low bow', 'reed', 'harp'], ROWS = ['low', 'low mute', 'high', 'high slap', 'rim', 'brush'];
// what each instrument can reach: C2 to C6, E0 to E3, B flat 1 to F5, C3 to C7 (60 is C4). The skins have rows instead
const RANGE = [[0, 5], [36, 84], [16, 52], [34, 77], [48, 96]];
const PAST = 'that would run past 3:00', MOST = 'ninety-six bars is the most';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, tick = t => Math.round(t * TICK) / TICK, cent = v => Math.round(clamp(v, 0, 1) * 100) / 100, num = (v, d) => Number.isFinite(+v) ? +v : d;
const beats = arr => arr.bars * arr.beats, seconds = (arr, bpm, bars) => (bars || arr.bars) * arr.beats * 60 / (bpm || arr.bpm), clock = s => { s = Math.max(0, Math.floor(s + 1e-6)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// the most bars that fit in three minutes at a tempo, and never more than an arrangement holds
const maxBars = (bpm, per) => clamp(Math.floor(MAXSEC * bpm / 60 / (per || 4) + 1e-9), 1, MAXBARS), fits = (arr, bpm, bars) => seconds(arr, bpm, bars) <= MAXSEC + 1e-6;

const mkRow = bars => ({ mute: false, steps: new Uint8Array(bars * 16) });
function make(o) { const bars = (o && o.bars) || 32; return { bpm: (o && o.bpm) || 96, bars, beats: 4, swing: 0, master: 0.8, tracks: TRACKS.map((n, i) => i ? { arm: false, mute: false, solo: false, vol: 0.8, pan: 0, lo: 0.5, mid: 0.5, hi: 0.5, alt: 0, notes: [] } : { arm: false, mute: false, solo: false, vol: 0.8, pan: 0, lo: 0.5, mid: 0.5, hi: 0.5, rows: ROWS.map(() => mkRow(bars)) }) }; }

// ---------- going back and forward. A copy of the whole is small, and cannot be wrong
const copy = arr => ({ bpm: arr.bpm, bars: arr.bars, beats: arr.beats, swing: arr.swing, master: arr.master, tracks: arr.tracks.map(T => T.rows ? { arm: T.arm, mute: T.mute, solo: T.solo, vol: T.vol, pan: T.pan || 0, lo: tone(T.lo), mid: tone(T.mid), hi: tone(T.hi), rows: T.rows.map(r => ({ mute: r.mute, steps: r.steps.slice() })) } : { arm: T.arm, mute: T.mute, solo: T.solo, vol: T.vol, pan: T.pan || 0, lo: tone(T.lo), mid: tone(T.mid), hi: tone(T.hi), alt: T.alt || 0, notes: T.notes.map(n => ({ t: n.t, d: n.d, p: n.p, v: n.v })) }) });
function tone(v) { return v === undefined ? 0.5 : v; }
const HIST = new WeakMap(), hist = arr => { let h = HIST.get(arr); if (!h) HIST.set(arr, h = { back: [], on: [], held: 0, was: null, n: 0 }); return h; };
const push = (h, was) => { h.back.push(was); if (h.back.length > DEEP) h.back.shift(); h.on.length = 0; };
function edit(arr, fn) { const h = hist(arr), was = h.held ? h.was : copy(arr), r = fn(); if (r) { h.n++; if (was) push(h, was); if (h.held) h.was = null; } return r; }
const hold = arr => { const h = hist(arr); if (!h.held++) h.was = copy(arr); }, letGo = arr => { const h = hist(arr); if (h.held && !--h.held) h.was = null; };
const swap = (arr, from, to) => { const h = hist(arr); if (h.held || !from(h).length) return false; to(h).push(copy(arr)); Object.assign(arr, from(h).pop()); h.n++; return true; };
const undo = arr => swap(arr, h => h.back, h => h.on), redo = arr => swap(arr, h => h.on, h => h.back), canUndo = arr => hist(arr).back.length, canRedo = arr => hist(arr).on.length, changes = arr => hist(arr).n;

// ---------- the whole of it: tempo, length, levels
function setBpm(arr, v) { v = clamp(Math.round(num(v, arr.bpm)), 40, 200); if (!fits(arr, v)) return PAST; edit(arr, () => { if (v === arr.bpm) return false; arr.bpm = v; return true; }); return ''; }
// how many notes and steps stand after a bar: asked before anything is cut
function past(arr, bars) { let n = 0; const end = bars * arr.beats; for (const T of arr.tracks) { if (T.rows) { for (const r of T.rows) for (let i = bars * 16; i < r.steps.length; i++) n += r.steps[i] ? 1 : 0; } else for (const q of T.notes) if (q.t >= end) n++; } return n; }
function setBars(arr, v, cut) { v = Math.max(1, Math.round(num(v, arr.bars))); if (!fits(arr, arr.bpm, v)) return PAST; if (v > MAXBARS) return MOST; const n = past(arr, v); if (n && !cut) return n + (n === 1 ? ' note stands' : ' notes stand') + ' after bar ' + v;
  edit(arr, () => { if (v === arr.bars) return false; arr.bars = v; const end = beats(arr); for (const T of arr.tracks) { if (T.rows) for (const r of T.rows) { const s = new Uint8Array(v * 16); s.set(r.steps.subarray(0, v * 16)); r.steps = s; } else { T.notes = T.notes.filter(q => q.t < end); for (const q of T.notes) q.d = Math.min(q.d, end - q.t); } } return true; }); return ''; }
const setMaster = (arr, v) => edit(arr, () => { v = cent(v); if (v === arr.master) return false; arr.master = v; return true; }), setSwing = (arr, v) => edit(arr, () => { v = Math.min(0.5, cent(v)); if (v === arr.swing) return false; arr.swing = v; return true; });
// one track is armed at a time: what is played in goes to one place
function setTrack(arr, i, key, v) { const T = arr.tracks[i]; if (!T || !['arm', 'mute', 'solo', 'vol', 'pan', 'lo', 'mid', 'hi', 'alt'].includes(key)) return false; v = key === 'alt' ? Math.max(0, Math.min(3, v | 0)) : key === 'vol' || key === 'lo' || key === 'mid' || key === 'hi' ? cent(v) : key === 'pan' ? Math.round(Math.max(-1, Math.min(1, +v || 0)) * 100) / 100 : !!v; return edit(arr, () => { if (T[key] === v) return false; if (key === 'arm' && v) for (const q of arr.tracks) q.arm = false; T[key] = v; return true; }); }
const setRowMute = (arr, r, v) => { const R = arr.tracks[0].rows[r]; return !!R && edit(arr, () => { if (R.mute === !!v) return false; R.mute = !!v; return true; }); };

// ---------- notes
const MIN = 1 / 32, notesOf = (arr, i) => arr.tracks[i] && arr.tracks[i].notes, inRange = (i, p) => p >= RANGE[i][0] && p <= RANGE[i][1];
const those = (N, list) => N ? (Array.isArray(list) ? list : [list]).filter(q => N.includes(q)) : [];
function add(arr, i, q) { const N = notesOf(arr, i), end = beats(arr), p = Math.round(q.p), t = tick(q.t); if (!N || !inRange(i, p) || !(t >= 0 && t < end)) return null; const n = { t, d: tick(clamp(num(q.d, 1), MIN, Math.max(MIN, end - t))), p, v: cent(num(q.v, 0.8)) }; edit(arr, () => N.push(n)); return n; }
const remove = (arr, i, list) => { const N = notesOf(arr, i), L = new Set(those(N, list)); return !!L.size && edit(arr, () => { arr.tracks[i].notes = N.filter(q => !L.has(q)); return true; }); };
// moved together: none of them leaves the arrangement or the instrument's reach, so the group stops where its first one would
function move(arr, i, list, dt, dp) { const L = those(notesOf(arr, i), list); if (!L.length) return false; const end = beats(arr), [lo, hi] = RANGE[i]; let a = -1e9, b = 1e9, c = -1e9, d = 1e9; for (const q of L) { a = Math.max(a, -q.t); b = Math.min(b, end - q.t - q.d); c = Math.max(c, lo - q.p); d = Math.min(d, hi - q.p); }
  dt = tick(clamp(num(dt, 0), a, Math.max(a, b))); dp = clamp(Math.round(num(dp, 0)), c, d); if (!dt && !dp) return false; return edit(arr, () => { for (const q of L) { q.t = tick(q.t + dt); q.p += dp; } return true; }); }
function stretch(arr, i, q, d) { if (!those(notesOf(arr, i), q).length) return false; d = tick(clamp(num(d, q.d), MIN, beats(arr) - q.t)); if (d === q.d) return false; return edit(arr, () => { q.d = d; return true; }); }
function setVel(arr, i, list, v) { const L = those(notesOf(arr, i), list); v = cent(num(v, 0.8)); if (!L.some(q => q.v !== v)) return false; return edit(arr, () => { for (const q of L) q.v = v; return true; }); }
function clearTrack(arr, i) { const T = arr.tracks[i]; if (!T || !(T.rows ? T.rows.some(r => r.steps.some(Boolean)) : T.notes.length)) return false; return edit(arr, () => { if (T.rows) for (const r of T.rows) r.steps.fill(0); else T.notes = []; return true; }); }
// one string sounds one note at a pitch: where two overlap, the earlier ends as the later begins. Of two that begin together the one named in keep stays (or the later added).
// Worked out first and then done: [the notes to go, [note, its new length]...]
function clashes(N, keep) { const K = new Set(keep || []), by = new Map(), out = new Set(), cut = []; N.forEach((q, k) => { if (!by.has(q.p)) by.set(q.p, []); by.get(q.p).push([q, k]); });
  for (const l of by.values()) { l.sort((a, b) => a[0].t - b[0].t || (K.has(a[0]) ? 1 : 0) - (K.has(b[0]) ? 1 : 0) || a[1] - b[1]); for (let k = 0; k + 1 < l.length; k++) { const a = l[k][0], b = l[k + 1][0]; if (b.t - a.t < MIN) out.add(a); else if (a.t + a.d > b.t + 1e-9) cut.push([a, tick(b.t - a.t)]); } } return [out, cut]; }
const part = (T, keep) => { const [out, cut] = clashes(T.notes, keep); for (const [q, d] of cut) q.d = d; if (out.size) T.notes = T.notes.filter(q => !out.has(q)); return out.size + cut.length > 0; };
const tidy = (arr, i, keep) => { const T = arr.tracks[i]; if (!T || !T.notes) return false; return edit(arr, () => part(T, keep)); };
// pulled to a grid (in beats), all the way or part of it
function quantise(arr, i, grid, strength, only) { const N = notesOf(arr, i); if (!N || !(grid > 0)) return false; const k = strength === undefined ? 1 : clamp(strength, 0, 1), end = beats(arr), to = q => tick(clamp(q.t + (Math.round(q.t / grid) * grid - q.t) * k, 0, Math.max(0, end - grid))), L = those(N, only && only.length ? only : N).filter(q => to(q) !== q.t); if (!L.length) return false;
  return edit(arr, () => { for (const q of L) { q.t = to(q); q.d = Math.min(q.d, tick(end - q.t)); } part(arr.tracks[i], L); return true; }); }
// all of them or none: a phrase that would leave the instrument's reach stays where it is
function transpose(arr, i, semis, only) { const N = notesOf(arr, i); semis = Math.round(num(semis, 0)); if (!N || !semis) return false; const L = those(N, only && only.length ? only : N); if (!L.length || !L.every(q => inRange(i, q.p + semis))) return false; return edit(arr, () => { for (const q of L) q.p += semis; return true; }); }
// one bar over another: what stood there goes
function copyBar(arr, i, from, to) { const T = arr.tracks[i]; if (!T || from === to || !(from >= 0 && to >= 0 && from < arr.bars && to < arr.bars)) return false; const b = arr.beats, end = beats(arr);
  if (T.rows) { if (T.rows.every(r => r.steps.subarray(from * 16, from * 16 + 16).every((s, k) => s === r.steps[to * 16 + k]))) return false; return edit(arr, () => { for (const r of T.rows) r.steps.copyWithin(to * 16, from * 16, from * 16 + 16); return true; }); }
  const has = (q, k) => q.t >= k * b && q.t < (k + 1) * b; if (!T.notes.some(q => has(q, from) || has(q, to))) return false; return edit(arr, () => { T.notes = T.notes.filter(q => !has(q, to)).concat(T.notes.filter(q => has(q, from)).map(q => { const t = tick(q.t + (to - from) * b); return { t, d: tick(Math.min(q.d, end - t)), p: q.p, v: q.v }; })); return true; }); }

// ---------- a stretch of it, from beat a to beat b: emptied, taken out with its time, or made twice. In one track (only) or in all of them
const picked = (arr, only) => arr.tracks.filter((T, i) => only === undefined || only < 0 || i === only), anyIn = (T, a, b) => T.rows ? T.rows.some(r => r.steps.subarray(Math.round(a * 4), Math.round(b * 4)).some(Boolean)) : T.notes.some(q => q.t >= a && q.t < b), lastOf = T => T.rows ? T.rows.reduce((m, r) => { let k = r.steps.length; while (k && !r.steps[k - 1]) k--; return Math.max(m, k / 4); }, 0) : T.notes.reduce((m, q) => Math.max(m, q.t + MIN), 0);
const size = (arr, bars) => { arr.bars = bars; const end = beats(arr); for (const T of arr.tracks) { if (T.rows) for (const r of T.rows) { const s = new Uint8Array(bars * 16); s.set(r.steps.subarray(0, bars * 16)); r.steps = s; } else for (const q of T.notes) q.d = tick(Math.min(q.d, Math.max(MIN, end - q.t))); } };
// what is held into the stretch from before it ends where the stretch begins
const blank = (T, a, b) => { if (T.rows) for (const r of T.rows) r.steps.fill(0, Math.round(a * 4), Math.round(b * 4)); else { T.notes = T.notes.filter(q => !(q.t >= a && q.t < b)); for (const q of T.notes) if (q.t < a && q.t + q.d > a) q.d = tick(a - q.t); } };
function clearSpan(arr, a, b, only) { const L = picked(arr, only); if (!L.some(T => anyIn(T, a, b) || (T.notes && T.notes.some(q => q.t < a && q.t + q.d > a)))) return false; return edit(arr, () => { for (const T of L) blank(T, a, b); return true; }); }
// all the tracks: what is after it comes earlier and the whole is shorter by it. One track: its own later notes come earlier, and the length stays
function cutSpan(arr, a, b, only) { const L = picked(arr, only), w = b - a, all = L.length === arr.tracks.length, end = beats(arr); if (!(w > 0) || (all && w >= end)) return false; if (!all && !L.some(T => lastOf(T) > a)) return false;
  return edit(arr, () => { for (const T of L) { if (T.rows) for (const r of T.rows) { r.steps.copyWithin(Math.round(a * 4), Math.round(b * 4)); r.steps.fill(0, r.steps.length - Math.round(w * 4)); } else { T.notes = T.notes.filter(q => !(q.t >= a && q.t < b)); for (const q of T.notes) { if (q.t >= b) q.t = tick(q.t - w); else if (q.t + q.d > a) q.d = tick(q.t + q.d >= b ? Math.max(MIN, q.d - w) : a - q.t); } part(T); } } if (all) size(arr, Math.max(1, Math.ceil((end - w) / arr.beats - 1e-9))); return true; }); }
// the copy stands straight after it. All the tracks: if anything is there already it and all that follows is moved along, and nothing is lost. One track: what is there is replaced, so that it
// stays in time with the others. More bars are added if they are needed. { no: why not } or { how: 'copied', 'moved' or 'replaced' }
function dupSpan(arr, a, b, only) { const L = picked(arr, only), w = b - a, all = L.length === arr.tracks.length, busy = L.some(T => anyIn(T, b, b + w)), shove = all && busy; if (!(w > 0)) return { no: 'nothing is marked' }; let far = b + w; if (shove) for (const T of L) far = Math.max(far, lastOf(T) + w); const bars = Math.max(arr.bars, Math.ceil(far / arr.beats - 1e-9)); if (bars > MAXBARS) return { no: MOST }; if (!fits(arr, arr.bpm, bars)) return { no: PAST };
  edit(arr, () => { if (bars !== arr.bars) size(arr, bars); const end = beats(arr); for (const T of L) { if (T.rows) for (const r of T.rows) { const A = Math.round(a * 4), B = Math.round(b * 4); if (shove) r.steps.copyWithin(B + B - A, B, r.steps.length - (B - A)); r.steps.copyWithin(B, A, B); } else { const got = T.notes.filter(q => q.t >= a && q.t < b).map(q => ({ t: tick(q.t + w), d: tick(Math.min(q.d, Math.max(MIN, end - q.t - w))), p: q.p, v: q.v })); if (shove) { for (const q of T.notes) if (q.t >= b) { q.t = tick(q.t + w); q.d = tick(Math.min(q.d, Math.max(MIN, end - q.t))); } } else T.notes = T.notes.filter(q => !(q.t >= b && q.t < b + w)); T.notes = T.notes.concat(got); part(T, got); } } return true; }); return { how: shove ? 'moved' : busy ? 'replaced' : 'copied' }; }

// ---------- the skins: off, on, accent, off
const step = (arr, r, i) => { const R = arr.tracks[0].rows[r]; if (!R || !(i >= 0 && i < R.steps.length)) return -1; edit(arr, () => { R.steps[i] = (R.steps[i] + 1) % 3; return true; }); return R.steps[i]; };
const setStep = (arr, r, i, v) => { const R = arr.tracks[0].rows[r]; if (!R || !(i >= 0 && i < R.steps.length) || R.steps[i] === v) return false; return edit(arr, () => { R.steps[i] = clamp(v | 0, 0, 2); return true; }); };
// a row cleared: the whole of it, or one bar
const clearRow = (arr, r, bar) => { const R = arr.tracks[0].rows[r]; if (!R) return false; const a = bar === undefined ? 0 : bar * 16, b = bar === undefined ? R.steps.length : a + 16; if (!R.steps.subarray(a, b).some(Boolean)) return false; return edit(arr, () => { R.steps.fill(0, a, b); return true; }); };

// ---------- what is to be heard
// a track is heard if it is not muted and, when any track is alone, it is one of those
const audible = (arr, i) => { const T = arr.tracks[i]; return !T.mute && (T.solo || !arr.tracks.some(q => q.solo)); };
// swing: what stands on an off sixteenth is late, by up to half a sixteenth. What was left loose is left loose
const swung = (arr, t) => { if (!arr.swing) return t; const k = Math.round(t / STEP); return k % 2 && Math.abs(t - k * STEP) < 1e-6 ? t + arr.swing * STEP : t; };
// every note that starts in [t0, t1), in order. With loop the arrangement goes round for ever and the times go on rising: a caller asks for the next stretch from where the last one
// ended and never has the same note twice or misses one. (t1 before t0 with loop means across the seam.) Each: { track, p, t, d, v }; volumes are not in v
function window(arr, t0, t1, loop) { const len = beats(arr), out = []; if (loop && t1 < t0) t1 += len; if (!(t1 > t0)) return out; const k0 = loop ? Math.floor(t0 / len) : 0, k1 = loop ? Math.floor((t1 - 1e-12) / len) : 0; let alone = false; for (const T of arr.tracks) if (T.solo) alone = true;
  // a note's time is worked out the same way whichever stretch asks for it, so what one stretch leaves out the next has
  const give = (track, p, t, d, v) => { if (t >= t0 && t < t1) out.push({ track, p, t, d, v }); };
  for (let i = 0; i < arr.tracks.length; i++) { const T = arr.tracks[i]; if (T.mute || (alone && !T.solo)) continue;
    for (let k = k0; k <= k1; k++) { const o = k * len, a = t0 - o, b = t1 - o; if (T.rows) { const s0 = Math.max(0, Math.floor(a / STEP) - 1), s1 = Math.min(arr.bars * 16, Math.ceil(b / STEP) + 1); for (let r = 0; r < T.rows.length; r++) { const R = T.rows[r]; if (R.mute) continue; for (let s = s0; s < s1; s++) if (R.steps[s]) give(i, r, swung(arr, s * STEP) + o, STEP, R.steps[s] === 2 ? 1 : 0.7); } }
      else for (const q of T.notes) if (q.t < b + 0.01 && q.t > a - 0.14) give(i, q.p, swung(arr, q.t) + o, q.d, q.v); } }
  return out.sort((x, y) => x.t - y.t || x.track - y.track || x.p - y.p); }

// the same, going round between beats a and b: the times go on rising here too, from wherever before b it was begun. What would still be sounding at b ends there
const turn = (u, a, b) => u < b ? u : a + (u - a) - Math.floor((u - a) / (b - a) + 1e-9) * (b - a);
function windowIn(arr, t0, t1, a, b) { const out = [], w = b - a; let u = t0, g = 0; while (u < t1 && g++ < 64) { const o = u < b ? 0 : Math.floor((u - a) / w + 1e-9) * w, e = Math.min(t1, b + o); for (const n of window(arr, o ? Math.max(a, u - o) : u, e - o)) out.push(Object.assign(n, { t: n.t + o, d: Math.min(n.d, Math.max(MIN, b - n.t)) })); u = e; } return out; }

// ---------- played in. events: { on: true, p, v, t } and { on: false, p, t }, in the order they came, t the beat they came at. A note still down at the end (or when the loop came round) ends
// at the end (with span, [a, b], the end of the part that goes round). For the skins p is the row, and each blow goes to the nearest sixteenth; with loop, one just before the end belongs to the top
function record(arr, i, events, loop, span) { const T = arr.tracks[i], end = beats(arr), over = span ? span[1] : end, first = span ? span[0] * 4 : 0; if (!T || !events || !events.length) return 0;
  if (T.rows) { const L = []; for (const e of events) { if (!e.on || !T.rows[e.p] || !(e.t >= 0)) continue; let s = Math.round(e.t / STEP); const n = end / STEP; if (span && e.t < over && s >= over * 4) s = first; else if (s >= n) s = loop ? s % n : n - 1; L.push([e.p, s, num(e.v, 0.7) > 0.85 ? 2 : 1]); } if (!L.length) return 0; edit(arr, () => { for (const [r, s, v] of L) T.rows[r].steps[s] = v; return true; }); return L.length; }
  const got = [], open = new Map(), shut = (q, t) => { q.d = tick(clamp(t - q.t, MIN, Math.max(MIN, end - q.t))); };
  for (const e of events) { const q = open.get(e.p), t = clamp(num(e.t, 0), 0, end); if (q) { shut(q, t < q.t ? over : t); open.delete(e.p); } if (e.on && inRange(i, e.p) && tick(t) < end) { const n = { t: tick(t), d: MIN, p: e.p, v: cent(num(e.v, 0.8)) }; got.push(n); open.set(e.p, n); } } for (const q of open.values()) shut(q, q.t < over ? over : end); if (!got.length) return 0;
  edit(arr, () => { T.notes = T.notes.concat(got); part(T, got); return true; }); return got.length; }

// ---------- kept as a line of text. Notes are ticks in base 36; steps three to a letter, the empty end left off
const B27 = '-abcdefghijklmnopqrstuvwxyz', p36 = v => Math.round(v).toString(36), u36 = s => { const v = parseInt(s, 36); return Number.isFinite(v) ? v : 0; };
const packRow = R => { let s = ''; for (let i = 0; i < R.steps.length; i += 3) s += B27[R.steps[i] + 3 * (R.steps[i + 1] || 0) + 9 * (R.steps[i + 2] || 0)]; return (R.mute ? 'm' : '.') + s.replace(/-+$/, ''); };
const flags = T => (T.arm ? 1 : 0) + (T.mute ? 2 : 0) + (T.solo ? 4 : 0) + 8 * (T.alt || 0);
function pack(arr) { return 'c1|' + [arr.bpm, arr.bars, arr.beats, Math.round(arr.swing * 100), Math.round(arr.master * 100)].join(',') + '|' + arr.tracks.map(T => flags(T) + ',' + Math.round(T.vol * 100) + ((T.pan || 0) !== 0 || tone(T.lo) !== 0.5 || tone(T.mid) !== 0.5 || tone(T.hi) !== 0.5 ? '~' + [Math.round((T.pan || 0) * 100), Math.round(tone(T.lo) * 100), Math.round(tone(T.mid) * 100), Math.round(tone(T.hi) * 100)].join('~') : '') + ',' + (T.rows ? T.rows.map(packRow).join(',') : T.notes.map(q => p36(q.t * TICK) + '.' + p36(q.d * TICK) + '.' + p36(q.p) + '.' + p36(q.v * 100)).join(','))).join('|'); }
// a line that is not one of ours gives null; numbers out of bounds are brought in
function unpack(s) { const P = typeof s === 'string' ? s.split('|') : []; if (P[0] !== 'c1' || P.length !== 7) return null; const h = P[1].split(',').map(parseFloat); if (h.length !== 5 || !h.every(Number.isFinite)) return null; const bpm = clamp(Math.round(h[0]), 40, 200), bars = clamp(Math.round(h[1]), 1, maxBars(bpm, 4)), arr = make({ bpm, bars }), end = beats(arr); arr.swing = Math.min(0.5, cent(h[3] / 100)); arr.master = cent(h[4] / 100);
  arr.tracks.forEach((T, i) => { const q = P[2 + i].split(','), f = +q[0] || 0; T.arm = !!(f & 1); T.mute = !!(f & 2); T.solo = !!(f & 4); if (!T.rows) T.alt = Math.min(3, f >> 3); { const w = String(q[1] === undefined ? '' : q[1]).split('~'); T.vol = cent(num(w[0], 80) / 100); T.pan = w.length > 1 ? Math.max(-1, Math.min(1, num(w[1], 0) / 100)) : 0; T.lo = w.length > 2 ? cent(num(w[2], 50) / 100) : 0.5; T.mid = w.length > 3 ? cent(num(w[3], 50) / 100) : 0.5; T.hi = w.length > 4 ? cent(num(w[4], 50) / 100) : 0.5; }
    if (T.rows) T.rows.forEach((R, r) => { const l = q[2 + r] || '.'; R.mute = l[0] === 'm'; for (let k = 1; k < l.length; k++) { let v = B27.indexOf(l[k]); if (v < 0) continue; for (let j = 0; j < 3; j++) { const at = (k - 1) * 3 + j; if (at < R.steps.length) R.steps[at] = v % 3; v = Math.floor(v / 3); } } });
    else for (const l of q.slice(2)) { if (!l) continue; const [a, b, c, d] = l.split('.').map(u36), t = a / TICK; if (!(t < end) || !inRange(i, c)) continue; T.notes.push({ t, d: Math.max(1 / TICK, Math.min(b / TICK, end - t)), p: c, v: cent(d / 100) }); } }); return arr; }

export { TRACKS, ROWS, RANGE, STEP, MAXBARS, MAXSEC, SLOTS, PAST, MOST, make, copy, beats, seconds, clock, maxBars, fits, past, hold, letGo, undo, redo, canUndo, canRedo, changes, setBpm, setBars, setMaster, setSwing, setTrack, setRowMute, add, remove, move, stretch, setVel, clearTrack, tidy, quantise, transpose, copyBar, clearSpan, cutSpan, dupSpan, turn, windowIn, step, setStep, clearRow, audible, window, record, pack, unpack, inRange };
