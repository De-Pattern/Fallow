// What goes about in the ground. It is never seen: it is a swelling that travels behind the wall and under the roots, dust it shakes down, his lamp going low, and a voice that is made out of
// what he has just played, brought down and drawn out. Noise brings it; keeping still lets it pass. It does him no harm. When the heart has been played it gives up its growl for a chord.
import { A, post } from '../core/audio.js';
import { G, P, say } from '../game/state.js';
import { coldOn, coldSet, coldOff, coldKill } from '../core/cold.js';
import { N, WAYS, HEART, floorY, nearest, inHeart, route, clamp, mix, ss, field } from './plan.js';
import { GRIP } from './skin.js';
import { PLAY } from './play.js';

const T = { st: 'away', t: 0, wait: 55, want: 0, x: 0, z: 0, y: 0, a: 0, near: 0, told: 0, came: 0, calls: 0, path: null, u: 0, quiet: 0, settled: 0, dust: 0, step: 0, k: 0 }, rnd = (a, b) => a + (b - a) * Math.random();
const CALL = ['groan', 'throat', 'mine', 'both'];
const pos = () => [T.x + PLAY.ox, T.y + PLAY.oy, T.z + PLAY.oz];
const placeNear = (x, z) => { let b = 'a', bd = 1e9; for (const k in N) { const d = Math.hypot(N[k][0] - x, N[k][1] - z); if (d < bd) { bd = d; b = k; } } return b; };
// it goes through the net like he does, but beside it, inside the wall: a line of places with their sides
function line(from, to) { const r = route(from, to), out = []; let s = Math.random() < 0.5 ? 1 : -1; for (let i = 0; i < r.length - 1; i++) { const w = WAYS.find(w => (w.a === r[i] && w.b === r[i + 1]) || (w.b === r[i] && w.a === r[i + 1])), p = w.a === r[i] ? w.pts : w.pts.slice().reverse(); for (let k = i ? 1 : 0; k < p.length; k++) { const q = p[Math.min(p.length - 1, k + 1)], o = p[Math.max(0, k - 1)], dx = q[0] - o[0], dz = q[1] - o[1], l = Math.hypot(dx, dz) || 1; out.push([p[k][0] - dz / l * s * (p[k][2] + 0.12), p[k][1] + dx / l * s * (p[k][2] + 0.12)]); } if (Math.random() < 0.25) s = -s; } return out; }
function begin(x, z) { const here = placeNear(x, z), D = Object.keys(N).filter(k => k !== 'H' && Math.hypot(N[k][0] - x, N[k][1] - z) > 9 && Math.hypot(N[k][0] - x, N[k][1] - z) < 24), from = D[Math.floor(Math.random() * D.length)] || 'e'; T.path = line(from, here); if (T.path.length < 3) return; T.u = 0; T.st = 'comes'; T.t = 0; T.came++; T.kind = CALL[(T.came + Math.floor(Math.random() * 2)) % 4]; T.said = 0; T.next = rnd(0.5, 2); T.x = T.path[0][0]; T.z = T.path[0][1]; }
// its voice. Which it is, how low and how long are thrown afresh; what he played last is somewhere in it
function call(d) { if (!A.ready) return; T.calls++; const p = pos(), rf = 5 + 5 * Math.random(), near = clamp(1 - d / 16, 0, 1), ago = (performance.now() - PLAY.last) / 1000, has = PLAY.last && ago < 22, k = has ? T.kind : 'groan', id = 'bur' + T.calls % 3; const g = 0.3 + 0.3 * near;
  if (k !== 'mine') coldOn('groan', id + 'g', { pos: p, rf, g: g * (k === 'both' ? 0.7 : 1), p: { f0: rnd(38, 62) + 12 * near, f1: rnd(24, 36), dur: rnd(3.2, 7), wet: rnd(0.15, 0.7) } });
  if (k === 'mine' || k === 'both') { const len = Math.min(2.6, Math.max(0.7, ago * 0.6)), rate = [0.18, 0.25, 0.33, 0.21][T.calls % 4]; coldOn('echo', id + 'e', { pos: p, rf: rf + 2, g: g * 2.4, p: { back: ago + 0.12, len, rate, lp: 340 + 260 * near, hp: 28, wow: 0.06 + 0.07 * Math.random(), fade: 0.5 } }); }
  if (k === 'throat' || (k === 'both' && near > 0.5)) { const len = Math.min(2.4, Math.max(0.8, ago * 0.6)); coldOn('vox', id + 'v', { pos: p, rf, g: g * 0.95, p: { f0: rnd(33, 47), harm: [1, 1.007, 2.02, 2.96], air: 0.42, from: 'mem', back: ago + 0.12, len, rate: 0.3, smooth: 0.06, crush: 0, fade: 0.6 } }); }
  post({ type: 'strike', key: 'burt', d: { mat: 'earth', size: 3.2, p, rf: rf + 3 }, vel: 0.3 + 0.35 * near, hard: 0.1 }); }
function drop(x, z, n) { if (!A.ready) return; const y = floorY(x, z); coldOn('crust', 'burd', { pos: [x + PLAY.ox, y + PLAY.oy + 0.1, z + PLAY.oz], rf: 2.4, g: 0.16 * n, p: { amt: 0.35 + 0.4 * Math.random(), vel: 0.45, kind: 3, size: 1.2 } }); }
function heard(v, k) { T.want = Math.min(3, T.want + v * k); T.quiet = 0; }
PLAY.onNoise = heard;
// all that goes on down here that nobody makes: a very low air in the ways, and in the heart the breathing of it
function air(on) { if (!A.ready) return; if (on && !T.air) { T.air = 1; coldOn('static', 'burair', { pos: [P.x, P.y + 1.4, P.z], rf: 9, g: 0.05, p: { hiss: 0.12, tone: 210, crackle: 0.12, buzz: 0, hz: 41, rumble: 0.1, swell: 1 } }); } else if (!on && T.air) { T.air = 0; coldOff('burair', 0.8); coldKill('burchord'); for (const i of [0, 1, 2]) for (const k of 'gev') coldOff('bur' + i + k, 0.4); T.ch = 0; } }
const CHORD = [36.71, 73.42, 110, 146.83, 174.61, 220];
function settle() { if (T.settled) return; T.settled = 1; T.st = 'settled'; T.t = 0; say('It has stopped moving. It is holding a note.', 6); }
function frame(dt, t, x, z) { T.t += dt; T.quiet += dt; T.want *= Math.exp(-dt * 0.045); const d = Math.hypot(T.x - x, T.z - z), dh = inHeart(x, z); air(true); if (Math.floor(t * 5) !== T.tk) { T.tk = Math.floor(t * 5); coldSet('burair', { pos: [P.x + 1.5 * Math.sin(t * 0.13), P.y + 1.4, P.z + 1.5 * Math.cos(t * 0.11)] }); }
  // the chord is in the heart, and grows as he comes to it. Before it is settled it is two notes that do not agree
  { const c = ss(17, 3, dh); if (c > 0.02 && !T.ch && A.ready) { T.ch = 1; T.cs = -1; } if (T.ch) { if (T.cs !== T.settled) { T.cs = T.settled; coldOn('hum', 'burchord', { pos: [HEART.x + PLAY.ox, floorY(HEART.x, HEART.z) + 1.5 + PLAY.oy, HEART.z + PLAY.oz], rf: 5, g: 0.16, p: { notes: T.settled ? CHORD : [36.71, 38.4, 73.9], gate: 1, lp: T.settled ? 430 : 170, vowel: T.settled ? 0.35 : 0, drift: T.settled ? 0.6 : 2.4 } }); } if (c < 0.01) { T.ch = 0; coldOff('burchord', 1); } } }
  const amp = v => { T.a += (v - T.a) * Math.min(1, dt * 1.6); };
  if (T.st === 'away') { amp(0); T.wait -= dt * (1 + 1.6 * T.want); if ((T.wait < 0 || T.want > 2.2) && T.t > 22 && dh > 3 && !G.rapt) begin(x, z); }
  else if (T.st === 'comes') { // its pace: slow, stopping to listen; quicker towards noise
    const go = (0.75 + 1.1 * clamp(T.want, 0, 1.6)) * (Math.sin(t * 0.7) > -0.55 ? 1 : 0.05), L = T.path; T.u += dt * go / 1.05; const i = Math.min(L.length - 2, Math.floor(T.u)), f = clamp(T.u - i, 0, 1); T.x = mix(L[i][0], L[i + 1][0], f); T.z = mix(L[i][1], L[i + 1][1], f); T.y = floorY(T.x, T.z) + 1.15 + 0.35 * Math.sin(t * 0.9); amp(0.75); if ((T.next -= dt) < 0) { T.next = rnd(4.5, 9); call(d); } if ((T.step -= dt * go) < 0) { T.step = rnd(0.8, 1.5); drop(T.x, T.z, clamp(1.3 - d / 14, 0.2, 1)); if (A.ready) post({ type: 'strike', key: 'burs', d: { mat: 'earth', size: 4.5, p: pos(), rf: 6 }, vel: 0.22, hard: 0.05 }); }
    if (d < 1.7 || T.u >= L.length - 1.5) { T.st = 'here'; T.t = 0; T.hold = rnd(6, 11); } if (T.quiet > 16 && d > 5 && T.t > 14) leave(); if (T.t > 60) leave(); }
  else if (T.st === 'here') { amp(1); T.y = floorY(T.x, T.z) + 1.25 + 0.2 * Math.sin(t * 1.3); if (!T.said) { T.said = 1; call(d); T.next = rnd(4, 7); if (!T.told) { T.told = 1; say('Something large is behind the wall. It has stopped where you stopped.', 6); } } if ((T.next -= dt) < 0) { T.next = rnd(5, 9); call(d); } if (T.quiet < 0.3 && T.t > 1.5 && !T.jolt) { T.jolt = 1; call(0.5); drop(x, z, 1.4); T.want = 0.8; } if (T.t > T.hold + (T.quiet < 4 ? 6 : 0) || d > 9) leave(); }
  else if (T.st === 'goes') { amp(0); T.a *= Math.exp(-dt * 0.4); if (T.t > 5) { T.st = 'away'; T.t = 0; T.jolt = 0; T.wait = rnd(55, 130); } }
  else if (T.st === 'settled') { amp(0); if (dh > 30 && T.t > 200) { T.st = 'away'; T.t = 0; T.wait = rnd(120, 240); } }
  T.near = T.a * clamp(1 - d / 9, 0, 1); GRIP.at.value.set(T.x + PLAY.ox, T.y + PLAY.oy, T.z + PLAY.oz, T.a * 1.15); GRIP.lamp.value = 1 - T.near * (0.42 + 0.16 * Math.sin(t * 23) * Math.sin(t * 7.1)); GRIP.beat.value = Math.max(T.near * 0.7 * Math.max(0, Math.sin(t * 2.6)) ** 6, T.settled ? 0.5 * Math.max(0, Math.sin(t * 1.1)) ** 5 : 0); }
function leave() { T.st = 'goes'; T.t = 0; T.want *= 0.3; if (A.ready) coldOn('groan', 'burgo', { pos: pos(), rf: 5, g: 0.22, p: { f0: 44, f1: 22, dur: 4.5, wet: 0.2 } }); }
function stop() { air(false); T.st = 'away'; T.t = 0; T.a = 0; T.wait = rnd(40, 70); GRIP.at.value.w = 0; GRIP.lamp.value = 1; GRIP.beat.value = 0; }
export { T as STALK, frame, stop, settle, begin, call, nearest, field };
