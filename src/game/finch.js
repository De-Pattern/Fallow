// The finches: three small birds with one song, in thorn bushes, two on the mainland and one in the Quiet. His look and his song were both worked out from a real one: a slate crown, a rust cheek, a white patch and a black tear beside a red
// bill, a throat of fine bars over a black band, chestnut flanks with white spots, a cream belly, a black tail barred with white. He is made of feathers, each a small bent card of its own, laid along him
// from the tail forward. Notes are in engine.js (FINCH), what follows what in finchsong.js. He sits, looks about, sings now and then and is quiet most of the time, more so in rain; at night he sleeps.
// Walk at him and he is off to another bush; stand still and he stays.
import * as THREE from 'three';
import { A } from '../core/audio.js';
import { groundH } from '../world/land.js';
import { scene } from '../world/gfx.js';
import { addObj } from '../world/things.js';
import { organic } from '../world/organic.js';
import { now, at } from './stones.js';
import { heard } from './fauna.js';
import { G, P, eye } from './state.js';
import { build, thorn, HC, KIT } from './finchbody.js';
import { finchSong, finchCall, gape, lasts } from './finchsong.js';

const V3 = THREE.Vector3, { sin, cos, min, max, abs, PI, hypot, atan2 } = Math, cl = (x, a = 0, b = 1) => min(b, max(a, x)), rr = (a, b) => a + (b - a) * Math.random();
// where the bushes stand: [x, z, turn]. Three birds: one keeps to the east of the mainland, one to the west, one to the gardens of the Quiet
const EAST = [[24, -11, 0.3], [46, 34, 4.1], [30, -66, 5.2], [96, 20, 3.3], [122, -96, 1.1], [20, 142, 3.9], [112, 126, 0.2]], WEST = [[-24, 24, 1.7], [-44, -34, 2.6], [-72, 40, 0.9], [-52, -140, 2.1], [-122, -92, 4.7], [-88, 104, 5.8]], QUIET = [[7.7, 760.3, 1.2], [-30, 785.4, 3.6], [50.1, 760.1, 0.5], [124.9, 804.7, 2.4], [-70.8, 868.9, 5.1], [94, 868.2, 4.2], [-164.5, 870.8, 2.9]];
// each bush twice: as it is from a few steps away and further, and as it is with the eye beside it (the same bush, every twig in its place)
const kinds = [thorn(511), thorn(1873)], NEAR = [null, null], BUSH = [], mat = organic(new THREE.MeshStandardMaterial({ roughness: 0.88, vertexColors: true }), 'stalk'), ALL = [];
function settle(spots, tag, isle) { const F = { who: ALL.length, isle, bird: null, bushes: [], b: 0, k: 0, st: 0, p: new V3(), from: new V3(), to: new V3(), t: 0, dur: 1, yaw: 0, want: 0, sing: rr(9, 20) + ALL.length * 14, call: rr(6, 16), song: null, t0: 0, songs: 0, calls: 0, flights: 0, far: 0, hop: rr(5, 12), look: { y: 0, x: 0, ty: 0, tx: 0, t: 0 }, bob: 0, seed: ALL.length * 1.7, now: null, night: null };
  spots.forEach(([x, z, a], i) => { const k = kinds[i % 2], m = new THREE.Mesh(k.g, mat), y = groundH(x, z), s = 0.92 + 0.16 * ((i * 0.37) % 1); m.position.set(x, y, z); m.rotation.y = a; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; scene.add(m); BUSH.push([m, x, z, i % 2]); m.updateMatrixWorld(true); m.matrixAutoUpdate = false;
    F.bushes.push({ x, y, z, m, perches: k.perches.map(q => { const v = new V3(q[0], q[1], q[2]).applyMatrix4(m.matrixWorld); return { p: v, yaw: q[3] + a }; }) }); addObj({ own: tag + i, name: 'thorn bush', mat: 'livewood', size: 0.7, r: 0.9, pos: new V3(x, y + 0.9, z), mesh: m, verbs: 'sr' }); });
  // made with the rest of the country, so that nothing has to wait when he is first come upon
  F.bird = build(); F.bird.g.position.copy(F.bushes[0].perches[0].p); F.bird.wings.forEach(w => { w.visible = false; }); scene.add(F.bird.g); ALL.push(F); return F; }
settle(EAST, 'thorn', false); settle(WEST, 'thornw', false); settle(QUIET, 'thornq', true);
const rnd = { next: Math.random }, wrap = a => atan2(sin(a), cos(a)), away = F => !!G.onIsle !== F.isle || G.north || G.below || G.burrow || G.inWoods || G.under || G.dreaming || G.rapt;
const sit = (F, b, k) => { F.b = b; F.k = k; F.st = 0; const q = F.bushes[b].perches[k]; F.p.copy(q.p); };
const facing = q => { const a = q.yaw + PI / 2, d = atan2(eye.x - q.p.x, eye.z - q.p.z); return abs(wrap(a - d)) < PI / 2 === Math.random() < 0.7 ? a : a + PI; };
function voice(F, q, gain) { const t0 = now() + 0.06, p = [F.p.x, F.p.y + 0.06, F.p.z]; at(t0, { type: 'finch', who: F.who, q, p, gain }); F.song = q; F.t0 = t0; A.hark('finch'); }
function fly(F, b, k) { const q = F.bushes[b].perches[k]; F.song = null; F.from.copy(F.p); F.to.copy(q.p); F.b = b; F.k = k; const d = F.from.distanceTo(F.to); F.dur = max(0.35, d / 8.5); F.t = 0; F.st = 1; F.flights++; const t0 = now() + 0.03; for (let i = 0; i < 7; i++) at(t0 + i * 0.052, { type: 'puff', f: rr(1500, 2300), dur: 0.05, pk: 0.3, gain: 0.03 * (1 - i * 0.1), p: [F.p.x, F.p.y, F.p.z] }); }
// another bush: not the one he is in, not near the walker, and rather a near one than a far
function other(F, least) { let best = -1, m = 1e9; F.bushes.forEach((b, i) => { if (i === F.b) return; const w = hypot(b.x - P.x, b.z - P.z), d = hypot(b.x - F.p.x, b.z - F.p.z); if (w < least) return; const s = d + rr(0, 30); if (s < m) { m = s; best = i; } }); return best < 0 ? (F.b + 1) % F.bushes.length : best; }
const pick = (F, b) => (Math.random() * F.bushes[b].perches.length) | 0;
let nb = 0; function dress(dt) { if (KIT.LOW || (nb -= dt) > 0) return; nb = 0.4; let one = 0; for (const [m, x, z, k] of BUSH) { const d = hypot(x - P.x, z - P.z), was = m.geometry === NEAR[k] && !!NEAR[k]; if (d < (was ? 13 : 10)) { if (!NEAR[k]) { if (one) continue; one = 1; NEAR[k] = thorn(k ? 1873 : 511, 1).g; } if (!was) m.geometry = NEAR[k]; } else if (was) m.geometry = kinds[k].g; } }
const updateFinch = (dt, t, w) => { dress(dt); for (const F of ALL) live(F, dt, t + F.seed, w); };
function live(F, dt, t, w) { if (!G.started) return; const night = F.night === null ? w.night : F.night, rain = w.rain; if (away(F)) { F.bird.g.visible = false; return; }
  const d = hypot(F.p.x - P.x, F.p.z - P.z); if (F.now === null) { F.now = 1; const n = F.bushes.map((b, i) => [hypot(b.x - P.x, b.z - P.z), i]).sort((a, b) => a[0] - b[0]); const i = (n.find(q => q[0] > 12) || n[0])[1]; sit(F, i, pick(F, i)); F.want = F.yaw = facing(F.bushes[F.b].perches[F.k]); return; }
  const B = F.bird, near = d < 75; B.g.visible = near;
  // left behind for a while: he is in a bush nearer the walker the next time, but never seen to come
  if (d > 95) { F.far += dt; if (F.far > 14) { F.far = 0; const c = F.bushes.map((b, i) => [hypot(b.x - P.x, b.z - P.z), i]).filter(q => q[0] > 34 && q[0] < 90); if (c.length) { const i = c[(Math.random() * c.length) | 0][1]; sit(F, i, pick(F, i)); F.yaw = F.want = facing(F.bushes[i].perches[F.k]); F.sing = min(F.sing, rr(8, 40)); } } } else F.far = 0;
  const T = A.ac ? now() - F.t0 : 0, open = F.song ? gape(F.song, T) : 0; if (F.song && T > lasts(F.song) + 0.1) F.song = null;
  if (F.st === 0) { const q = F.bushes[F.b].perches[F.k]; F.p.copy(q.p); const scare = 1.5 + min(6, P.speed || 0) * 0.75 - (P.crouch ? 0.6 : 0), hit = performance.now() - heard.t < 200 && hypot(heard.x - F.p.x, heard.z - F.p.z) < 5; if (d < scare || (hit && F.startled !== heard.t)) { F.startled = heard.t; const b = other(F, 16); fly(F, b, pick(F, b)); return; }
    F.hop -= dt; if (F.hop < 0 && !F.song) { F.hop = night > 0.6 ? 60 : rr(5, 18); const u = Math.random(); if (u < 0.55) F.want = q.yaw + PI / 2 + (abs(wrap(F.want - q.yaw - PI / 2)) < 1 ? PI : 0); else if (night < 0.6 && u < 0.9) fly(F, F.b, pick(F, F.b)); else if (night < 0.6 && d > 20) { const b = other(F, 20); fly(F, b, pick(F, b)); } }
    if (night < 0.55 && A.ready) { const slow = 1 + rain * 1.6; F.sing -= dt / slow; F.call -= dt / slow; if (F.sing < 0 && !F.song) { if (ALL.some(o => o !== F && o.song)) F.sing = rr(5, 14); else if (d < 85) { voice(F, finchSong(rnd), 0.6); F.songs++; F.sing = Math.random() < 0.3 ? lasts(F.song) + rr(1.2, 3.5) : rr(40, 125); F.call = max(F.call, lasts(F.song) + rr(8, 25)); } else F.sing = rr(6, 20); } else if (F.call < 0 && !F.song) { F.call = rr(18, 60); if (d < 50) { voice(F, finchCall(rnd), 0.45); F.calls++; } } } }
  else { F.t += dt / F.dur; const u = cl(F.t), e = u * u * (3 - 2 * u), l = F.from.distanceTo(F.to), rise = min(5, l * 0.16); F.p.lerpVectors(F.from, F.to, e); F.p.y += sin(u * PI) * rise + (l > 4 ? 0.25 * sin(u * F.dur * 7) * sin(u * PI) : 0); if (l > 1) { const g = groundH(F.p.x, F.p.z) + 0.7; if (F.p.y < g && u > 0.05 && u < 0.95) F.p.y = g; } F.yaw = atan2(F.to.x - F.from.x, F.to.z - F.from.z); if (F.t >= 1) { F.st = 0; F.p.copy(F.to); const q = F.bushes[F.b].perches[F.k]; F.want = abs(wrap(q.yaw + PI / 2 - F.yaw)) < PI / 2 ? q.yaw + PI / 2 : q.yaw - PI / 2; F.bob = 1; F.hop = rr(5, 16); F.sing = max(F.sing, rr(6, 14)); } }
  if (!near) return; const g = B.g, flyb = F.st === 1; if (!flyb) F.yaw += wrap(F.want - F.yaw) * min(1, dt * 16); g.position.copy(F.p); if (!flyb) g.position.y += 0.012 * max(0, sin(min(1, abs(wrap(F.want - F.yaw)) / PI) * PI)); g.rotation.set(0, F.yaw, 0);
  // the head goes in quick turns and is still between them; singing, he holds it up and the throat fills with each note
  const L = F.look; L.t -= dt; if (L.t < 0) { L.t = night > 0.6 ? 6 : rr(0.25, 1.7); const see = Math.random() < 0.35 && d < 14, a = see ? cl(wrap(atan2(eye.x - F.p.x, eye.z - F.p.z) - F.yaw) + (Math.random() < 0.5 ? 0.7 : -0.7), -1.5, 1.5) : rr(-1.2, 1.2); L.ty = a; L.tx = rr(-0.25, 0.3); L.tz = rr(-0.3, 0.3); } const S = F.song && !flyb ? 1 : 0; F.s = (F.s || 0) + (S - (F.s || 0)) * min(1, dt * 6); F.o = (F.o || 0) + (open - (F.o || 0)) * min(1, dt * 45); const k = min(1, dt * 22), still = 1 - 0.8 * F.s; L.y += ((flyb ? 0 : L.ty * still) - L.y) * k; L.x += ((flyb ? 0.35 : L.tx * still - 0.22 * F.s) - L.x) * k; L.z = (L.z || 0) + ((flyb ? 0 : (L.tz || 0) * still) - (L.z || 0)) * k;
  B.head.rotation.set(L.x, L.y, L.z, 'YXZ'); B.head.position.set(HC[0], HC[1] + 0.003 * F.s, HC[2] + 0.001 * F.s); B.skull.scale.set(1 + 0.09 * F.o, 1 + 0.04 * F.o, 1); B.upper.rotation.x = -0.2 * F.o; B.lower.rotation.x = 0.42 * F.o;
  F.bob = max(0, F.bob - dt * 1.7); const br = sin(t * 7.5) * 0.004, bob = F.bob * sin(F.bob * 22) * 0.2; B.trunk.rotation.x = flyb ? 0.42 : -0.13 * F.s + bob * 0.4 + 0.02 * F.o; B.trunk.scale.set(1 + br + 0.012 * F.o, 1, 1 + br); B.tail.rotation.x = flyb ? 0.1 : bob + 0.05 * F.o - 0.05; B.legs.visible = !flyb; B.fold.visible = !flyb;
  B.wings.forEach((h, i) => { h.visible = flyb; if (flyb) { const s = i ? 1 : -1, beat = F.dur > 1.2 && sin(F.t * F.dur * 5) < -0.55 ? 0 : 1; h.rotation.z = s * (beat ? 0.25 + 0.95 * sin(t * 88) : -0.9); h.rotation.y = beat ? 0 : s * 1.1; } }); }
// the first of them answers for all in the tests; all: the three
const FINCH = Object.assign(ALL[0], { all: ALL });
export { FINCH, updateFinch };
