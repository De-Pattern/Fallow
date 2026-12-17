// The one in the fire. Something burnt brings it up out of the coals with a lyre of its own: a made figure of smoke and bone whose hands really move over six
// strings. What sounds is made here, not recorded: each time a finger meets a string (the model's maker gave the moments) that string is plucked at that moment,
// on the sound engine's own clock. What was burnt decides the tuning and what the strings are made of; every few rounds one string is found to be another note.
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { post, A } from '../core/audio.js';
import { scene } from '../world/gfx.js';
import { MODELS, CLIPS, lateModels } from '../world/assets.js';
import { CAMP } from './camp.js';
import { G, P, say } from './state.js';
import { now, at, LEAD } from './stones.js';
import { modesOf } from './rigcore.js';
import { REAL } from './real.js';

// when a finger meets a string, and which: seconds into the eight-second round, string 1 to 6
const PLUCKS = [[0.25, 3], [0.75, 5], [1.25, 1], [1.75, 6], [2.25, 2], [2.75, 4], [3.25, 3], [3.75, 6], [4.25, 2], [4.75, 5], [5.25, 1], [5.75, 4], [6.25, 3], [6.75, 6], [7.25, 2], [7.75, 4]], ROUND = 8;
// six strings, low to high, in semitones from the lowest; and the notes one of them may be found to have moved to
const TUNES = [[0, 3, 5, 7, 10, 12], [0, 2, 5, 7, 9, 12], [0, 1, 5, 7, 8, 12], [0, 4, 6, 7, 11, 14], [0, 2, 3, 7, 8, 12], [0, 5, 7, 10, 14, 15], [0, 1, 4, 5, 8, 11], [0, 3, 7, 10, 14, 17]];
const L = { on: 0, up: 0, g: null, mx: null, act: null, t0: 0, k: 0, pace: 1, full: 0.9, wander: 0.3, tune: 0, base: 147, strings: TUNES[0].slice(), mat: 'gut', rounds: 0, n: 0, last: null, yaw: 0, was: '' };
const DOWN = -2.75, STR = { metal: 'wire', pipe: 'wire', tine: 'wire', iron: 'wire', copper: 'wire', brass: 'wire', glass: 'wire', bone: 'sinew', antler: 'sinew', flesh: 'sinew', skin: 'sinew', leaves: 'hair', reed: 'hair', cloth: 'hair' };
function ready() {
  if (L.g || !MODELS.made_smoke_lyrist) return !!L.g; const m = MODELS.made_smoke_lyrist, g = new THREE.Group(); g.add(m); g.position.set(CAMP.x, CAMP.y + DOWN, CAMP.z); g.visible = false; scene.add(g); L.g = g;
  m.traverse(c => { if (!c.isMesh) return; c.frustumCulled = false; const M = c.material, see = M.transparent || M.alphaTest > 0 || /Vapour|Burn/.test(M.name); c.castShadow = !see; c.receiveShadow = !see; if (see) { M.transparent = true; M.depthWrite = false; c.renderOrder = /Burn/.test(M.name) ? 5 : 4; } });
  const cl = CLIPS.made_smoke_lyrist; if (cl && cl[0]) { L.mx = new THREE.AnimationMixer(m); L.act = L.mx.clipAction(cl[0]); L.act.play(); L.mx.setTime(0); } return true;
}
lateModels(id => { if (id === 'smoke_lyrist') ready(); });
const hz = s => L.base * Math.pow(2, L.strings[s - 1] / 12);
// one string as it is now: its length and pull give the note; a hollow skull under it
function pluck(t, s, vel) {
  const f = hz(s), part = { kind: 'string', mat: L.mat, L: 0.5, T: 0.5 }, m = modesOf(part, 0.2 + 0.12 * ((s * 7) % 3)), k = f / m.f[0], d = { mat: L.mat === 'wire' ? 'wire' : 'sinew', size: 1, modes: { f: m.f.map(v => v * k), t: m.t.map(v => v * (L.mat === 'wire' ? 0.8 : 1.5)), g: m.g }, body: 'bone', bsize: 1.5, bmix: 0.42, p: [CAMP.x, CAMP.y + 1.15, CAMP.z], rf: 7, retune: 1 };
  at(t, { type: 'strike', key: 'lyr' + s, d, vel, hard: L.mat === 'wire' ? 0.72 : 0.5 }); L.n++; L.last = [+t.toFixed(3), s, +f.toFixed(1)];
}
// what is burnt: its name picks the tuning, its size how low, its stuff the strings
function rise(p) {
  ready(); const nm = (p && p.name) || 'ash'; let h = 7; for (const c of nm) h = (h * 31 + c.charCodeAt(0)) >>> 0; L.tune = h % TUNES.length; L.strings = TUNES[L.tune].slice(); L.base = [110, 123.5, 130.8, 146.8, 164.8, 174.6, 196][Math.round(clamp(1.2 - ((p && p.size) || 0.6), 0, 1) * 6)]; L.mat = STR[p && p.mat] || 'gut'; L.was = nm; L.rounds = 0; const first = !L.on; if (first) { L.on = 1; L.t0 = null; L.yaw = Math.atan2(P.x - CAMP.x, P.z - CAMP.z); } if (A.ready) A.hark('the one in the fire'); return first;
}
function sink() { const was = L.on; L.on = 0; return was; }
G.lyristUp = rise; G.lyristDown = sink;
function updateLyrist(dt) {
  if (!L.g) return; L.up = clamp(L.up + (L.on ? dt / 4.5 : -dt / 3), 0, 1); const u = L.up * L.up * (3 - 2 * L.up); L.g.visible = L.up > 0; if (REAL.flames) REAL.flames.scale.setScalar(1 - 0.5 * u); if (!L.g.visible) { L.t0 = null; return; }
  L.g.position.y = CAMP.y + DOWN * (1 - u); let dy = Math.atan2(P.x - CAMP.x, P.z - CAMP.z) - L.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; if (Math.hypot(P.x - CAMP.x, P.z - CAMP.z) < 30) L.yaw += clamp(dy, -0.35 * dt, 0.35 * dt); L.g.rotation.y = L.yaw;
  if (!A.ready) { if (L.mx) L.mx.update(dt * L.pace); return; }
  // its time is the engine's: where the hands are and what is about to be heard come off the same clock
  const t = now(); if (L.t0 === null || t - L.t0 > ROUND / L.pace * 3) { L.t0 = t; L.k = 0; } if (L.mx) L.mx.setTime((((t - L.t0) * L.pace) % ROUND + ROUND) % ROUND);
  let g = 0; while (g++ < 20) { const e = PLUCKS[L.k], te = L.t0 + e[0] / L.pace; if (te > t + LEAD) break; if (te > t - 0.05 && L.on && L.up > 0.55 && Math.random() < L.full) pluck(te, e[1], clamp((L.k % 4 === 0 ? 0.72 : 0.52) + 0.14 * (Math.random() - 0.5), 0.2, 0.9) * 0.72 * u);
    if (++L.k >= PLUCKS.length) { L.k = 0; L.t0 += ROUND / L.pace; L.rounds++; if (Math.random() < L.wander) { const s = 1 + Math.floor(Math.random() * 6), T = TUNES[(L.tune + 1 + Math.floor(Math.random() * 2)) % TUNES.length], lo = s > 1 ? L.strings[s - 2] : -3, hi = s < 6 ? L.strings[s] : 20, v = T[s - 1]; if (v > lo && v < hi) L.strings[s - 1] = v; } } }
}
// a change of pace keeps the place in the round
function setPace(v) { const t = A.ready ? now() : 0; if (L.t0 !== null && A.ready) L.t0 = t - (t - L.t0) * L.pace / v; L.pace = v; }
const lyristPlain = () => ({ on: L.on, pace: L.pace, full: L.full, wander: L.wander, tune: L.tune, base: L.base, strings: L.strings, mat: L.mat, was: L.was }), restoreLyrist = s => { if (!s) return; Object.assign(L, s); L.strings = (s.strings || TUNES[0]).slice(); L.t0 = null; if (L.on) L.up = 1; };
void say;
export { L as LYRIST, PLUCKS, rise, sink, setPace, hz as stringHz, updateLyrist, lyristPlain, restoreLyrist };
