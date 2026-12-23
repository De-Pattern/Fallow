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
import { smoke } from './smoke.js';

// when a finger meets a string, and which: seconds into the eight-second round, string 1 to 6
const PLUCKS = [[0.4, 1], [1.2, 2], [2.0, 3], [2.8, 4], [3.6, 5], [4.4, 6], [5.2, 5], [6.0, 4], [6.8, 3], [7.6, 2]], ROUND = 8;   // when its fingers come to which string, as its movement was made (the second model, with the arms joined)
// six strings, low to high, in semitones from the lowest; and the notes one of them may be found to have moved to
const TUNES = [[0, 3, 5, 7, 10, 12], [0, 2, 5, 7, 9, 12], [0, 1, 5, 7, 8, 12], [0, 4, 6, 7, 11, 14], [0, 2, 3, 7, 8, 12], [0, 5, 7, 10, 14, 15], [0, 1, 4, 5, 8, 11], [0, 3, 7, 10, 14, 17]];
const L = { on: 0, up: 0, g: null, mx: null, act: null, t0: 0, k: 0, pace: 1, full: 0.9, wander: 0.3, flo: 0.6, air: 1, left: 0, kinds: {}, did: '', tune: 0, base: 147, strings: TUNES[0].slice(), mat: 'gut', rounds: 0, n: 0, last: null, yaw: 0, was: '' };
const STAY = 300, DOWN = -2.75, STR = { metal: 'wire', pipe: 'wire', tine: 'wire', iron: 'wire', copper: 'wire', brass: 'wire', glass: 'wire', bone: 'sinew', antler: 'sinew', flesh: 'sinew', skin: 'sinew', leaves: 'hair', reed: 'hair', cloth: 'hair' };
function ready() {
  if (L.g || !MODELS.made_smoke_lyrist) return !!L.g; const m = MODELS.made_smoke_lyrist, g = new THREE.Group(); g.add(m); g.position.set(CAMP.x, CAMP.y + DOWN, CAMP.z); g.visible = false; scene.add(g); L.g = g;
  m.traverse(c => { if (!c.isMesh) return; c.frustumCulled = false; const M = c.material, see = M.transparent || M.alphaTest > 0 || /Vapour|Burn/.test(M.name); c.castShadow = !see; c.receiveShadow = !see; if (see) { M.transparent = true; M.depthWrite = false; c.renderOrder = /Burn/.test(M.name) ? 5 : 4; } });
  const cl = CLIPS.made_smoke_lyrist; if (cl && cl[0]) { L.mx = new THREE.AnimationMixer(m); L.act = L.mx.clipAction(cl[0]); L.act.play(); L.mx.setTime(0); }
  // what it is made of: smoke lit from under. Its bones are there and not there, the fire shows through them in cracks and along their edges, and smoke comes off all of it
  m.traverse(c => { if (c.isMesh && /bone|Charcoal|Cinder/i.test(c.material.name)) c.material = burn(c.material, /bone/i.test(c.material.name) ? 0 : 1); }); const bn = [], names = []; m.traverse(b => { if (b.isBone) { names.push(b.name); bn.push(b); } }); const pick = re => bn.filter(b => re.test(b.name)), A1 = []; for (const [re, r, w] of [[/Skull|Head|Crown/i, 0.09, 4], [/Chest|Spine|Hips/i, 0.13, 6], [/Shoulder|Clav|Elbow/i, 0.05, 2.5], [/_Hand$/i, 0.025, 1.2]]) { const l = pick(re).slice(0, 6); for (const b of l) A1.push({ b, r, w: w / l.length }); } if (!A1.length) A1.push({ b: g, r: 0.2, w: 1 });
  L.smoke = smoke(A1, { n: 110, size: 0.26, rise: 0.95, life: 2.9, hot: [1.05, 0.42, 0.12], cool: [0.17, 0.16, 0.165], a: 0.32, glow: 0.9, sway: 0.05, order: 6 }); L.str = [1, 2, 3, 4, 5, 6].map(i => ({ b: m.getObjectByName('Sinew_' + i), a: 0, t: 0, x: 0 })); L.wait = []; return true;
}
lateModels(id => { if (id === 'smoke_lyrist') ready(); });
const BU = { t: { value: 0 }, k: { value: 1 }, y: { value: 0 } };
function burn(mt, dark) { const k = mt.clone(); k.onBeforeCompile = sh => { Object.assign(sh.uniforms, { bT: BU.t, bK: BU.k, bY: BU.y }); sh.vertexShader = 'varying vec3 vBr; varying vec3 vBw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBr = position;').replace('#include <project_vertex>', '#include <project_vertex>\n vBw = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = 'varying vec3 vBr; varying vec3 vBw; uniform float bT, bK, bY;\nfloat bH(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float bN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(bH(i), bH(i + vec3(1,0,0)), f.x), mix(bH(i + vec3(0,1,0)), bH(i + vec3(1,1,0)), f.x), f.y), mix(mix(bH(i + vec3(0,0,1)), bH(i + vec3(1,0,1)), f.x), mix(bH(i + vec3(0,1,1)), bH(i + vec3(1,1,1)), f.x), f.y), f.z); }\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>\n float bh = vBw.y - bY; vec3 bq = vBr * 24.; float ba = bN(bq * .5 + vec3(0., -bT * .35, 0.)) * .6 + bN(bq * 1.7 - vec3(0., bT * .5, 0.)) * .4; float edge = smoothstep(.30, .22, ba) ; if (ba < .24 * bK * smoothstep(.25, 1.1, bh) && ${dark ? 'false' : 'true'}) discard; float crack = smoothstep(.055, .0, abs(bN(bq * .8 + 3.) - .5)) * smoothstep(.35, .7, bN(bq * .23 + bT * .06)); diffuseColor.rgb *= ${dark ? '.8' : '.62'};`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n { float fl = .75 + .25 * sin(bT * 11.) * sin(bT * 7.3 + vBw.x * 4.); vec3 em = vec3(1.9, .52, .1); totalEmissiveRadiance += em * (crack * (1.3 - .5 * clamp(bh, 0., 1.6)) + edge * .35) * fl * (.35 + .65 * bN(bq * .3 + bT * .4)); float up = clamp(-normalize(vNormal).y * .6 + .5, 0., 1.); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.6, .6, .2) * exp(-max(bh, 0.) * 1.5) * up * fl * 1.1; }`); }; k.customProgramCacheKey = () => 'lyrist-burn' + dark; return k; }
const hz = s => L.base * Math.pow(2, L.strings[s - 1] / 12);
// One string, as a harp's: where the finger takes it changes which partials speak (low on the string is bright, the middle round), low strings ring longer than
// high ones, and a board under them answers. 'harm' is the string touched at its middle and sounding an octave up, pure; 'damp' is stopped by the hand at once.
function pluck(t, s, vel, how) {
  const wire = L.mat === 'wire', hair = L.mat === 'hair', f = hz(s) * (how === 'harm' ? 2 : 1), pos = how === 'harm' ? 0.5 : 0.2 + 0.28 * Math.random(), B = wire ? 0.00012 : hair ? 0.0004 : 0.00028, ring = (wire ? 3.4 : hair ? 1.5 : 2.3) * Math.pow(180 / f, 0.45) * (how === 'damp' ? 0.1 : 1), M = { f: [], t: [], g: [] };
  for (let k = 1; k <= (how === 'harm' ? 4 : 9); k++) { M.f.push(f * k * Math.sqrt(1 + B * k * k)); M.t.push(ring / (1 + (wire ? 0.22 : 0.42) * (k - 1))); M.g.push((Math.abs(Math.sin(k * Math.PI * pos)) + 0.04) / Math.pow(k, wire ? 0.75 : 1.05)); }
  at(t, { type: 'strike', key: 'lyr' + s, d: { mat: wire ? 'wire' : 'sinew', size: 1, modes: M, body: 'plank', bsize: 2.2, bmix: wire ? 0.24 : 0.34, p: [CAMP.x, CAMP.y + 1.15, CAMP.z], rf: 7, retune: 1, fx: 1 }, vel, hard: how === 'harm' ? 0.35 : wire ? 0.78 : 0.6 }); L.n++; if (L.wait) L.wait.push([t, s, vel, how]); L.last = [+t.toFixed(3), s, +f.toFixed(1), how || ''];
}
// what a hand does when it comes to a string: mostly the one note; sometimes its octave as a harmonic, or stopped short, or with the string two over, or a run across several
function gesture(t, s, vel) {
  const r = Math.random(), k = L.flo; L.did = '';
  if (r < 0.13 * k) { const dir = Math.random() < 0.5 ? 1 : -1, m = 3 + Math.floor(Math.random() * 4), gap = 0.04 + 0.03 * Math.random(); for (let i = 0; i < m; i++) { const q = s + dir * i; if (q < 1 || q > 6) break; pluck(t + i * gap, q, vel * (0.9 - 0.09 * i)); } L.did = 'run'; }
  else if (r < 0.24 * k) { pluck(t, s, vel * 0.85, 'harm'); L.did = 'harm'; } else if (r < 0.3 * k) { pluck(t, s, vel, 'damp'); L.did = 'damp'; }
  else if (r < 0.42 * k) { pluck(t, s, vel); const q = s + (s > 3 ? -2 : 2); pluck(t + 0.012 + 0.02 * Math.random(), q, vel * 0.8); L.did = 'pair'; } else pluck(t, s, vel);
  L.kinds[L.did || 'one'] = (L.kinds[L.did || 'one'] || 0) + 1;
}
const fx = () => { if (A.ready) post({ type: 'lyrefx', p: [CAMP.x, CAMP.y + 1.3, CAMP.z], time: 0.375 / L.pace, fb: 0.3, echo: 0.2 * L.air, plate: 0.3 * L.air }); };
// what is burnt: its name picks the tuning, its size how low, its stuff the strings
function rise(p) {
  ready(); const nm = (p && p.name) || 'ash'; let h = 7; for (const c of nm) h = (h * 31 + c.charCodeAt(0)) >>> 0; L.tune = h % TUNES.length; L.strings = TUNES[L.tune].slice(); L.base = [110, 123.5, 130.8, 146.8, 164.8, 174.6, 196][Math.round(clamp(1.2 - ((p && p.size) || 0.6), 0, 1) * 6)]; L.mat = STR[p && p.mat] || 'gut'; L.was = nm; L.rounds = 0; const first = !L.on; L.left = STAY; fx(); if (first) { L.on = 1; L.t0 = null; L.yaw = Math.atan2(P.x - CAMP.x, P.z - CAMP.z); } if (A.ready) A.hark('the one in the fire'); return first;
}
function sink() { const was = L.on; L.on = 0; return was; }
G.lyristUp = rise; G.lyristDown = sink;
function updateLyrist(dt) {
  if (!L.g) return; L.up = clamp(L.up + (L.on ? dt / 4.5 : -dt / 3), 0, 1); const u = L.up * L.up * (3 - 2 * L.up); L.g.visible = L.up > 0; if (REAL.flames) REAL.flames.scale.setScalar(1 - 0.5 * u); if (!L.g.visible) { L.t0 = null; return; }
  L.g.position.y = CAMP.y + DOWN * (1 - u); let dy = Math.atan2(P.x - CAMP.x, P.z - CAMP.z) - L.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; if (Math.hypot(P.x - CAMP.x, P.z - CAMP.z) < 30) L.yaw += clamp(dy, -0.35 * dt, 0.35 * dt); L.g.rotation.y = L.yaw;
  BU.t.value = performance.now() / 1000; BU.y.value = CAMP.y; if (L.smoke) L.smoke.step(BU.t.value, u);
  // it stays about five minutes after the last thing burnt, then goes down with the embers
  if (L.on) { L.left -= dt; if (L.left <= 0) { L.on = 0; say('The one in the fire goes down again with the embers.', 5); if (G.lyristGone) G.lyristGone(); } }
  if (!A.ready) { if (L.mx) L.mx.update(dt * L.pace); return; } if (!L.fxOn) { L.fxOn = 1; fx(); }
  // its time is the engine's: where the hands are and what is about to be heard come off the same clock
  const t = now(); if (L.t0 === null || t - L.t0 > ROUND / L.pace * 3) { L.t0 = t; L.k = 0; } if (L.mx) L.mx.setTime((((t - L.t0) * L.pace) % ROUND + ROUND) % ROUND);
  // a string that has been taken shakes where it hangs, and dies as it is heard to; a stopped one is still at once
  if (L.str) { for (let i = L.wait.length - 1; i >= 0; i--) if (L.wait[i][0] <= t) { const [t0, s, v, how] = L.wait.splice(i, 1)[0], q = L.str[s - 1]; if (q) { q.a = 0.011 * v * (how === 'harm' ? 0.5 : 1); q.t = t0; q.d = how === 'damp' ? 14 : L.mat === 'wire' ? 1.1 : 1.9; } } for (const q of L.str) { if (!q.b) continue; const p = q.b.position; if (!q.base) { q.base = p.clone(); q.out = p.clone(); } if (!p.equals(q.out)) q.base.copy(p); const e = t - q.t, a = q.a * Math.exp(-e * (q.d || 2)); p.copy(q.base); if (a > 1e-4) { p.x += a * Math.sin(e * 163); p.z += a * 0.6 * Math.sin(e * 151 + 1); } q.out.copy(p); } }
  let g = 0; while (g++ < 20) { const e = PLUCKS[L.k], te = L.t0 + e[0] / L.pace; if (te > t + LEAD) break; if (te > t - 0.05 && L.on && L.up > 0.55 && Math.random() < L.full) gesture(te, e[1], clamp((L.k % 4 === 0 ? 0.72 : 0.52) + 0.2 * (Math.random() - 0.5), 0.2, 0.9) * 0.72 * u);
    if (++L.k >= PLUCKS.length) { L.k = 0; L.t0 += ROUND / L.pace; L.rounds++; if (Math.random() < L.wander) { const s = 1 + Math.floor(Math.random() * 6), T = TUNES[(L.tune + 1 + Math.floor(Math.random() * 2)) % TUNES.length], lo = s > 1 ? L.strings[s - 2] : -3, hi = s < 6 ? L.strings[s] : 20, v = T[s - 1]; if (v > lo && v < hi) L.strings[s - 1] = v; } } }
}
// a change of pace keeps the place in the round
function setPace(v) { const t = A.ready ? now() : 0; if (L.t0 !== null && A.ready) L.t0 = t - (t - L.t0) * L.pace / v; L.pace = v; fx(); }
function setAir(v) { L.air = v; fx(); }
const lyristPlain = () => ({ on: L.on, pace: L.pace, full: L.full, wander: L.wander, tune: L.tune, base: L.base, strings: L.strings, mat: L.mat, was: L.was, flo: L.flo, air: L.air, left: Math.round(L.left) }), restoreLyrist = s => { if (!s) return; Object.assign(L, s); L.strings = (s.strings || TUNES[0]).slice(); L.t0 = null; L.kinds = {}; if (L.on) { L.up = 1; if (!(L.left > 0)) L.left = STAY; } };
export { L as LYRIST, PLUCKS, STAY, rise, sink, setPace, setAir, hz as stringHz, updateLyrist, lyristPlain, restoreLyrist };
