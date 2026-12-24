// The five play. Once they sit at a fire the field computer stands by it on its case; with an arrangement saved on it, looking at any of them offers to have them play it. They lift their
// instruments one after another, in the order they sit, and play it through once on the engine's clock (perform.js hands each note to the engine), each instrument heard from its player's
// hands. Every note handed over is told here too (G.consortNote, with its time on the engine's clock), and the hand that plays it sets off 120 ms ahead so as to arrive on it as it sounds:
// on the drum head its row belongs to, the membrane nearest the pitch, the string at the place for the pitch with the bow going across, the horn's key for the pitch, the harp's key for the
// pitch with the other hand damping. Keys and the bow move with them. Heads bow to the instruments and once in a while one turns to another for a beat; never to the walker. When it ends,
// or on E, the last notes ring and the instruments go down. The one in the fire is still while they play.
// And at the bedroll, the same arrangement written out whole by a second engine, as the sampler's song is.
import * as THREE from 'three';
import { A, engineClass } from '../core/audio.js';
import { wavBytes, download } from '../core/wav.js';
import { groundH } from '../world/land.js';
import { G, P, say } from '../game/state.js';
import { HOOKS } from '../game/input.js';
import { now } from '../game/stones.js';
import { LYRIST } from '../game/lyrist.js';
import * as comp from '../game/composer.js';
import * as R from '../game/arrcore.js';
import { Consort, RANGE } from '../game/consortcore.js';
import { CONSORT, PLAYING, playArrangement, stopArrangement } from '../game/perform.js';
import { FIVE as F, hookOn, homes, instToWorld, fireOf, COMPA, rise } from './five.js';

const V3 = THREE.Vector3, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const LEAD = 0.12, LIFT = 1.5, APART = 0.5, LOWER = 2, RING = 1.6, WRIST = [0, 0.05, 0.075];
const S = { placed: null, pf: null, file: null };

// ---------- the field computer: 2.2 m from the fire they sit at, in the gap kept for the walker, its screen turned away from the fire
function placeComputer() { /* it stands by them from the first, whatever they still want: what is written there is what they will play. The same machine, with the same thing written on it, is at camp */ const k = P.z < 340 ? 'camp' : P.z > 560 ? 'isle' : (S.placed || 'isle'); if (S.placed === k) return; const f = fireOf(k), a = COMPA[k], x = f.x + Math.sin(a) * 2.2, z = f.z + Math.cos(a) * 2.2; comp.place([x, groundH(x, z), z], a); S.placed = k; S.at = [x, z]; }
// leaned out of at their fire with something written on it: it is kept, and they play it, there and then
comp.on('close', () => { if (F.st !== 'seated' || S.placed !== 'isle' || S.pf || !A.ready) return; const f = fireOf('isle'); if (Math.hypot(P.x - f.x, P.z - f.z) > 14) return; const a = comp.arrangement(); if (!a || !hasNotes(a)) return; if (!comp.saved()) say('Not saved: SAVE on its screen keeps it for the five.', 6); });
const hasNotes = a => (a.tracks || []).some(T => T.rows ? T.rows.some(r => r.steps.some(v => v)) : (T.notes || []).length > 0);

// ---------- where on each instrument a note is played: [which hand (0 left, 1 right), the place in the player's own space]
const pp = (p, name, off) => { const g = p.parts && p.parts[name]; if (!g || !g.parent) return null; const v = off ? new V3(...off) : new V3(); g.parent.updateWorldMatrix(true, false); v.applyMatrix4(g.parent.matrixWorld); return p.g.worldToLocal(v); };
const wrist = (v, k) => v && v.add(new V3(WRIST[0], WRIST[1] * (k || 1), WRIST[2] * (k || 1)));
function spot(p, pitch) { const i = p.i;
  if (i === 0) { const r = pitch | 0, big = r === 0 || r === 1 || r === 4, off = r === 0 ? [0, 0, 0.05] : r === 4 ? [-0.1, 0, 0] : r === 3 ? [0, 0, 0.045] : [0, 0, 0]; const v = pp(p, big ? 'head_large' : 'head_small'); if (!v) return null; const q = v.clone(); q.x += off[0]; q.z += off[2]; return [big ? 0 : 1, wrist(q, r === 0 ? 0.6 : 1)]; }
  if (i === 1) { const m = 1 + Math.round(clamp((pitch - RANGE[1][0]) / (RANGE[1][1] - RANGE[1][0]), 0, 1) * 5); p.alt = p.alt ? 0 : 1; return [p.alt, wrist(pp(p, 'membrane_' + m, [0, -0.3, 0.02]))]; }
  if (i === 2) { const k = clamp((pitch - RANGE[2][0]) / (RANGE[2][1] - RANGE[2][0]), 0, 1), y = 1.42 - 0.5 * k, z = -0.155 + (y - 0.177) / (1.821 - 0.177) * 0.132; const v = p.im ? p.g.worldToLocal(instToWorld(p, new V3(0, y, z))) : null; return [0, v && v.add(new V3(-0.03, 0, 0.06))]; }
  // the horn: its upper eight keys, the lowest note on the eighth (the three nearest the bell are out of the hands' reach in the model's playing pose)
  if (i === 3) { const k = 8 - Math.round(clamp((pitch - RANGE[3][0]) / (RANGE[3][1] - RANGE[3][0]), 0, 1) * 7); p.key = k; return [k <= 4 ? 0 : 1, wrist(pp(p, 'key_' + k), 0.8)]; }
  const ks = harpKeys(p); if (!ks) return null; const n = Math.round(clamp((pitch - RANGE[4][0]) / (RANGE[4][1] - RANGE[4][0]), 0, 1) * 24), q = ks[n]; p.key = q.k; return [q.v.x < -0.06 ? 0 : 1, wrist(q.v.clone())]; }
// the harp's 25 keys from the player's left to its right (it is turned half round, so the model's first key is on the right)
function harpKeys(p) { if (p.hk25) return p.hk25; const out = []; for (let k = 1; k <= 25; k++) { const v = pp(p, 'key_' + k); if (!v) return null; out.push({ k, v }); } out.sort((a, b) => a.v.x - b.v.x); return (p.hk25 = out); }

// ---------- the hands' movements: for each player and hand, places at times on the engine's clock, gone through smoothly; between notes back toward its own hold
const KF = [0, 1, 2, 3, 4].map(() => [[], []]), PRESS = [0, 1, 2, 3, 4].map(() => []), LOG = [];
function homeP(p, s) { const h = homes(p.i)[s]; return h && p.im ? p.g.worldToLocal(instToWorld(p, h)) : null; }
function at(p, s, t) { const L = KF[p.i][s], home = homeP(p, s); let a = null, b = null; for (let k = 0; k < L.length; k++) { if (L[k].t <= t) a = L[k]; else { b = L[k]; break; } }
  if (!a) return home; if (!b) { const k = sm((t - a.t - 0.35) / 0.5); return home ? a.v.clone().lerp(home, k) : a.v.clone(); } return a.v.clone().lerp(b.v, sm((t - a.t) / Math.max(1e-4, b.t - a.t))); }
function add(i, s, t, v) { const L = KF[i][s]; while (L.length && L[L.length - 1].t >= t) L.pop(); L.push({ t, v }); }
// a note on its way to the engine: the hand that plays it is sent to its place, arriving at the time it sounds
function note(track, pitch, vel, when, secs) { const pf = S.pf; if (!pf || PLAYING.who !== 'fire' || pf.phase !== 'play') return; const p = F.pl[track]; if (!p || !p.rig) return; const sp = spot(p, pitch); if (!sp || !sp[1]) return; const [s, v] = sp, t0 = when - LEAD, lift = new V3(0, 0.05, 0.02);
  add(track, s, t0, at(p, s, t0) || v.clone().add(lift)); if (track !== 2) add(track, s, t0 + 0.03, v.clone().add(lift)); add(track, s, when, v.clone()); const hold = track === 2 ? Math.max(0.05, secs - 0.02) : track === 1 ? 0.05 : 0.04; add(track, s, when + hold, v.clone());
  if (track === 0 || track === 3 || track === 4) add(track, s, when + hold + 0.12, v.clone().add(lift)); else if (track === 1) add(track, s, when + hold + 0.09, v.clone().add(new V3(0, 0.01, 0.045)));
  // the harp's other hand damps the strings as the note ends; the horn's other hand stays on its keys
  if (track === 4) { const o = 1 - s, d = pp(p, 'key_13'); if (d) { const q = d.clone().add(new V3(v.x * 0.5, 0.06, -0.13)); add(4, o, when + secs - 0.12, at(p, o, when + secs - 0.12) || q); add(4, o, when + secs, q); add(4, o, when + secs + 0.25, q.clone().add(new V3(0, 0.05, 0))); } }
  if (track === 3 || track === 4) PRESS[track].push([p.key, when, when + Math.max(0.06, secs)]); if (track === 3 && when - (pf.lastReed || -9) > 0.12) pf.puff = when; if (track === 3) pf.lastReed = when + secs; if (track === 2) pf.bowAt.push(when);
  if (LOG.length < 600) LOG.push({ i: track, s, p: pitch, t: +when.toFixed(4), v: [v.x, v.y, v.z] }); }
G.consortNote = note;

// ---------- the performance
function begin() { const arr = comp.saved(); if (!arr || F.st !== 'seated' || S.pf || !A.ready) return false; S.pf = { arr, phase: 'lift', t: 0, notes: null, puff: -9, lastReed: -9, bowAt: [], bx: 0, bdir: 1, ly: null, stopAt: null };
  for (const p of F.pl) { p.perf = true; p.lift = 0; p.low = 0; KF[p.i][0].length = KF[p.i][1].length = 0; PRESS[p.i].length = 0; } LOG.length = 0; hush(true); return true; }
// the arrangement begins when the last instrument is up: each one's sound where its hands are, the rooms round the fire
function play() { const pf = S.pf, f = fireOf(F.fire); placeSound(); CONSORT.rooms([f.x, groundH(f.x, f.z) + 1.2, f.z]); if (!playArrangement(pf.arr, 0, false, 'fire', ended)) { end(); return; } pf.phase = 'play'; pf.t0 = PLAYING.t0; pf.spb = 60 / pf.arr.bpm;
  // each one's notes, in seconds on the clock, for knowing when one of them has nothing to play for four bars
  pf.notes = [[], [], [], [], []]; for (const n of R.window(pf.arr, 0, R.beats(pf.arr), false)) pf.notes[n.track].push([pf.t0 + n.t * pf.spb, pf.t0 + (n.t + n.d) * pf.spb]); }
function ended() { const pf = S.pf; if (!pf) return; pf.phase = 'ring'; pf.c0 = now(); }
// E again: the arrangement stops at the next bar line, and they lower their instruments as at the end
function stop() { const pf = S.pf; if (!pf) return; if (pf.phase === 'lift') { pf.phase = 'lower'; pf.c0 = now(); return; } if (pf.phase !== 'play') return; const per = pf.arr.beats, b = (now() - PLAYING.t0) * PLAYING.bpm / 60; let bar = Math.ceil(b / per - 1e-6) * per; if (bar < 0) bar = 0; PLAYING.end = bar; pf.stopAt = S.stopAt0 = bar; pf.pressed = S.pressed0 = now(); }
function end() { const pf = S.pf; for (const p of F.pl) { p.perf = false; p.lift = 0; p.ik = [null, null]; } for (const p of F.pl) if (p.parts) for (const k in p.parts) p.parts[k].position.set(0, 0, 0); S.pf = null; hush(false); if (pf) S.lastLen = pf.t; }
const placeSound = () => { for (const p of F.pl) { if (!p.inst) continue; const c = new V3(); p.inst.getWorldPosition(c); CONSORT.place(p.i, [c.x, c.y + 0.35, c.z]); } };
// the one in the fire: it plucks nothing while they play, and its hands stop where they are
function hush(on) { const L = LYRIST; if (on) { S.ly = { full: L.full, ph: L.t0 === null ? null : now() - L.t0 }; L.full = 0; } else if (S.ly) { L.full = S.ly.full; S.ly = null; } }

// before the five are moved each frame: the lift, the hands' places for this moment, the keys and the bow
// the lift, the ringing and the lowering are timed by the engine's clock too, so that a slow page does not draw them out
function pre(dt) { placeComputer(); const pf = S.pf; if (!pf) return; const tn = now(); S.tn = tn; if (pf.c0 === undefined) pf.c0 = tn; pf.t = tn - pf.c0;
  if (S.ly && S.ly.ph !== null && LYRIST.t0 !== null) LYRIST.t0 = tn - S.ly.ph;
  if (pf.phase === 'lift') { F.pl.forEach((p, n) => { p.lift = sm((pf.t - n * APART) / LIFT); }); if (pf.t >= 4 * APART + LIFT) play(); }
  else if (pf.phase === 'ring') { if (pf.t > RING) { pf.phase = 'lower'; pf.c0 = tn; } } else if (pf.phase === 'lower') { for (const p of F.pl) p.lift = 1 - sm(pf.t / LOWER); if (pf.t >= LOWER) { end(); return; } }
  if (pf.phase === 'play') placeSound();
  const bar = (pf.spb || 0.6) * (pf.arr.beats || 4);
  for (const p of F.pl) { if (!p.rig || !p.im) { p.ik = [null, null]; continue; } p.g.updateMatrixWorld(true); const playing = pf.phase === 'play' || pf.phase === 'ring' || pf.phase === 'lift';
    // nothing to play for four bars: the instrument goes down a little and it waits
    if (pf.notes) { const N = pf.notes[p.i]; let prev = -1e9, next = 1e9; for (const q of N) { if (q[0] <= tn) prev = Math.max(prev, q[1]); else { next = q[0]; break; } } const lo = next - prev > 4 * bar && tn > prev + bar && tn < next - bar ? 1 : 0; p.low += (lo - p.low) * Math.min(1, dt * 0.8); }
    p.ik = [0, 1].map(s => { if (!playing || p.lift < 0.98) return null; const v = at(p, s, tn); return v ? p.g.localToWorld(v) : null; });
    // the low bow: the right arm bows across, turning at each new note and through long ones; the bow goes with the hand
    if (p.i === 2 && p.parts && p.parts.bow) { while (pf.bowAt.length && pf.bowAt[0] <= tn) { pf.bowAt.shift(); pf.bdir = -pf.bdir; pf.bT = 0; } pf.bT = (pf.bT || 0) + dt; const going = playing && PLAYING.on; if (pf.bT > 1.7) { pf.bdir = -pf.bdir; pf.bT = 0; } if (going) pf.bx = clamp(pf.bx + pf.bdir * 0.15 * dt, -0.12, 0.12); if (Math.abs(pf.bx) >= 0.12) pf.bdir = -Math.sign(pf.bx); p.parts.bow.position.x = pf.bx * p.lift;
      if (p.ik[1] !== null && playing && p.lift > 0.98) { const b = pp(p, 'bow', [0, 0.03, 0.02]); if (b) { b.x += pf.bx; p.ik[1] = p.g.localToWorld(wrist(b, 0.6)); } } }
    // the horn's and the harp's keys go down while their notes sound
    if (p.i === 3 || p.i === 4) { const down = new Set(); for (const [k, a, b] of PRESS[p.i]) if (tn >= a - 0.04 && tn < b) down.add(k); while (PRESS[p.i].length && PRESS[p.i][0][2] < tn - 2) PRESS[p.i].shift(); for (const k in p.parts) { const n = +k.slice(4), g = p.parts[k], d = down.has(n) ? 1 : 0; g.position.y += ((p.i === 4 ? -0.006 : -0.005) * d - g.position.y) * Math.min(1, dt * 40); } } } }
// after: the horn player's cowl swells on every breath
function post() { const pf = S.pf; if (!pf) return; const p = F.pl[3], H = p.B && p.B.Head; if (!H) return; const k = (now() - pf.puff) / 0.45; if (k > 0 && k < 1) { H.scale.multiplyScalar(1 + 0.05 * Math.sin(Math.PI * k)); H.updateMatrixWorld(true); } }

// ---------- what they offer, and E (and Q, to lead them on from a fire when E is taken by the music)
const saved = () => !!comp.saved();
hookOn({ pre, frame: post,
  field: p => { if (S.pf) return ['[E] stop them']; if (F.st === 'seated' && p.mode === 'sit' && saved()) return ['[E] have them perform the arrangement']; if (F.st === 'seated' && p.mode === 'sit' && S.placed) return ['nothing is saved on the computer by their fire yet']; return null; },
  use: p => { if (S.pf) { stop(); return true; } if (F.st === 'seated' && p.mode === 'sit' && saved()) { begin(); return true; } return false; } });
HOOKS.key.unshift(e => { if (e.code !== 'KeyQ' || !G.started || G.panel) return false; const t = G.target; void t; return false; });

// ---------- the file at the bedroll: the arrangement as the composer plays it (the five in an arc in front, as perform.js places them at the screen), from a second engine, offline
function plan() { const arr = comp.saved(); if (!arr) return null; const sec = Math.min(192, 0.1 + R.seconds(arr) + 8); return { arr, sec }; }
async function render(onp) { const pl = plan(); if (!pl) return null; const Eng = await engineClass(); if (!Eng) return null; const arr = pl.arr, sr = (A.ac && A.ac.sampleRate) || 48000, e = new Eng(sr);
  Object.assign(e.env, { rain: 0, wind: 0, wet: 0 }); if (e.es) Object.assign(e.es, e.env); e.msg({ type: 'pose', ear: [0, 1.68, 0, 0], mic: [0, 1.4, 0, 0, 0] });
  const cs = Consort(m => e.msg(Object.assign({ type: 'deep' }, m))); [0, -0.5, 0.5, -1, 1].forEach((a, i) => { const ang = -a * 0.6; cs.place(i, [-Math.sin(ang) * 3.2, 1.3, -Math.cos(ang) * 3.2]); }); cs.rooms([0, 1.7, -3.4]); cs.tempo(arr.bpm); cs.gain(null, arr.master / 0.8); arr.tracks.forEach((t, i) => { cs.gain(i, t.vol / 0.8); cs.voice(i, t.alt); });
  const spb = 60 / arr.bpm, T0 = 0.1, len = T0 + R.beats(arr) * spb, N = Math.ceil(Math.min(192, len + 8) * sr), notes = R.window(arr, 0, R.beats(arr), false), L = new Float32Array(N), Rr = new Float32Array(N); let j = 0, i = 0, last = performance.now();
  while (i < N) { const tb = i / sr; while (j < notes.length && T0 + notes[j].t * spb < tb + 0.5) { const n = notes[j++]; cs.note(n.track, n.p, n.v, n.d * spb, T0 + n.t * spb); } const n = Math.min(128, N - i); e.process(L.subarray(i, i + n), Rr.subarray(i, i + n), n); i += n;
    if (performance.now() - last > 30) { if (onp) onp(i / N); await new Promise(r => setTimeout(r, 0)); last = performance.now(); } }
  // past the end, as long as the rooms take to go quiet (eight seconds at most); its loudest brought to -1 dB; the last tenth of a second faded
  let pk = 0, to = Math.floor(len * sr); for (let q = 0; q < N; q++) { const a = Math.max(Math.abs(L[q]), Math.abs(Rr[q])); if (a > pk) pk = a; if (a > 3e-4 && q > to) to = q; } to = Math.min(N, to + Math.floor(sr * 0.1)); const a = L.slice(0, to), b = Rr.slice(0, to); if (pk > 1e-5) { const g = 0.89 / pk; for (let q = 0; q < to; q++) { a[q] *= g; b[q] *= g; } } const fo = Math.min(to, Math.floor(sr * 0.1)); for (let q = 0; q < fo; q++) { a[to - 1 - q] *= q / fo; b[to - 1 - q] *= q / fo; }
  S.file = { sec: to / sr, pk, len }; return { L: a, R: b, sr, sec: to / sr }; }
async function save(onp) { if (S.busy) return false; S.busy = 1; try { const r = await render(onp); if (!r) return false; download(wavBytes([r.L, r.R], r.sr), 'fallow-consort-day' + (G.day || 1) + '.wav', 'audio/wav'); return true; } finally { S.busy = 0; } }
// what the bedroll shows: the arrangement's own length (the file is that and as much of the rooms' tail as is still heard)
G.consortFile = () => { const p = plan(); return p ? { sec: R.seconds(p.arr), most: p.sec, render, save } : null; };

export { S as FIVEPLAY, now as clock, begin as playFive, stop as stopFive, render as renderConsort, save as saveConsort, KF, LOG as HANDLOG, PRESS, spot, harpKeys, at as handAt, placeComputer };
