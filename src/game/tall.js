// M31: the tall one. It used to come up behind and sound as it vanished, so it was heard and never seen. Now it is the other way about: whenever it makes
// a sound it is standing somewhere in view, small, far off, well to one side, with nothing between its head and the eye, and the sound comes from where it
// stands. It comes in over a couple of seconds where nothing was (it is never seen arriving), sounds once, stays about four seconds after the sound has
// ended, and goes a beat after it has been looked at, or at the end of the four seconds if it has not. It never makes the same kind of sound twice running,
// and every sound is made new from the day and the count. Two bodies take turns: the drawn one that is all specks, and the made one.
import * as THREE from 'three';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { clamp } from '../core/util.js';
import { groundH } from '../world/land.js';
import { scene, camera } from '../world/gfx.js';
import { MODELS, CLIPS } from '../world/assets.js';
import { flora } from '../world/flora.js';
import { objs, zones, walls } from '../world/things.js';
import { post, A } from '../core/audio.js';
import { G, P, eye } from './state.js';
import { walker } from './beings.js';
import { R as REC, fileById } from './recorder.js';
import { VOICE } from './voice.js';
import { hide } from './hides.js';
import { own, layer, spring, saccade } from './alive.js';

const V3 = THREE.Vector3, KINDS = ['call', 'footfall', 'knock', 'sung back', 'tape', 'breath'], T = { st: 0, t: 40, n: 0, last: -1, body: 0, x: 0, z: 0, y: 0, op: 0, log: [], cur: null, near: 0, minD: 20, tries: 0, lostT: 0 };
const idr = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// the two bodies. The drawn one is beings.js's; the made one is the rig with its breathing loop and its one slow turn of the head.
const OLD = walker.g, oldMats = new Set(); OLD.traverse(c => { if (c.isMesh && c.material) oldMats.add(c.material); }); for (const m of oldMats) { m.transparent = true; }
let NEW = null, mixer = null, turn = null; const newMats = [];
if (MODELS.made_figure) { NEW = new THREE.Group(); const m = skClone(MODELS.made_figure); hide(m, 'figure'); m.traverse(c => { if (c.isMesh) { c.castShadow = false; c.frustumCulled = false; c.material = own(c.material); c.material.transparent = true; c.material.depthWrite = true; c.material.alphaTest = 0.02; newMats.push([c.material, c.material.opacity === undefined ? 1 : c.material.opacity]); } }); NEW.add(m); NEW.visible = false; scene.add(NEW); mixer = new THREE.AnimationMixer(m); const cl = CLIPS.made_figure || [], st = cl.find(c => c.name === 'stand'), tu = cl.find(c => c.name === 'turn'); if (st) mixer.clipAction(st).play(); if (tu) { turn = mixer.clipAction(tu); turn.setLoop(THREE.LoopOnce, 1); turn.clampWhenFinished = true; } }
// it breathes, and its head, which is never quite upright, comes round to keep you: slowly, and then for an instant not slowly
const LY = NEW ? layer(NEW, ['Neck', 'Head', 'Chest']) : null, _hq = new THREE.Quaternion(), jerk = saccade(), sy = spring(9, 0.95), sp = spring(9, 0.95); function stare(g, ly, dt) { const dx = eye.x - g.position.x, dz = eye.z - g.position.z, d = Math.hypot(dx, dz) || 1, rel = Math.atan2(dx, dz) - g.rotation.y; let y = Math.atan2(Math.sin(rel), Math.cos(rel)); y = clamp(y, -1.1, 1.1); jerk.step(dt, 0.12); _hq.setFromAxisAngle(new V3(0, 1, 0), g.rotation.y + Math.PI); const a = sy.to(y, dt) + jerk.x, p = sp.to(Math.atan2(eye.y - g.position.y - 2.15, d), dt); g.updateWorldMatrix(true, true); ly.turn('Neck', a * 0.4, p * 0.3, 0.1, _hq); ly.turn('Head', a * 0.6, p * 0.7 + jerk.y, 0.24, _hq); ly.swell('Chest', 0.007 * Math.sin(performance.now() / 1000 * 1.15)); }
const HEAD = () => T.body && NEW ? 2.3 : 2.4, body = () => T.body && NEW ? NEW : OLD;
function opacity(o) { T.op = o; for (const m of oldMats) m.opacity = o; for (const [m, o0] of newMats) m.opacity = o0 * o; }
// is the head on screen, off the middle, and is there nothing between it and the eye: ground, a wall, a trunk
const _h = new V3(), _n = new V3();
function seen(x, y, z) { _h.set(x, y, z); _n.copy(_h).project(camera); const on = _n.z < 1 && Math.abs(_n.x) < 0.94 && Math.abs(_n.y) < 0.92, dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, d = Math.hypot(dx, dy, dz), f = camera.getWorldDirection(new V3()), ang = Math.acos(clamp((dx * f.x + dy * f.y + dz * f.z) / (d || 1), -1, 1)) * 57.2958; let clear = true;
  for (let i = 1; i < 28 && clear; i++) { const u = i / 28; if (groundH(eye.x + dx * u, eye.z + dz * u) > eye.y + dy * u - 0.05) clear = false; }
  if (clear) for (const w of walls) { let t0 = 0.01, t1 = 0.99, hit = true; for (const [a, da, lo, hi] of [[eye.x, dx, w[0], w[2]], [eye.z, dz, w[1], w[3]]]) { if (Math.abs(da) < 1e-6) { if (a < lo || a > hi) { hit = false; break; } } else { let u = (lo - a) / da, v = (hi - a) / da; if (u > v) { const q = u; u = v; v = q; } t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) { hit = false; break; } } } if (hit) { const yy = eye.y + dy * (t0 + t1) / 2; if (yy > w[4] && yy < w[5]) { clear = false; break; } } }
  if (clear) for (const tr of flora.trunks) { if (tr.kind !== 't') continue; const ax = tr.x - eye.x, az = tr.z - eye.z, u = clamp((ax * dx + az * dz) / (dx * dx + dz * dz), 0, 1); if (u < 0.02 || u > 0.97) continue; if (Math.hypot(ax - dx * u, az - dz * u) < tr.r + 0.08) { clear = false; break; } }
  return { on, clear, ang, d, sx: _n.x, sy: _n.y }; }
// somewhere to stand: in view but well off the middle, far enough to be small, on open ground, its head clear; better beside a tree
function find(r) { const fy = P.yaw, fov = camera.fov * Math.PI / 180, minD = Math.max(20, 2.5 / (0.1 * 2 * Math.tan(fov / 2))); T.minD = minD; let best = null, bs = -1;
  for (let i = 0; i < 16; i++) { const off = (25 + 30 * r()) * (r() < 0.5 ? -1 : 1) * Math.PI / 180, a = fy + off, d = minD + (60 - minD) * r() * r(), x = P.x - Math.sin(a) * d, z = P.z - Math.cos(a) * d; if (zones.some(q => x > q.x0 - 1 && x < q.x1 + 1 && z > q.z0 - 1 && z < q.z1 + 1)) continue; const y = groundH(x, z), s = seen(x, y + HEAD(), z); if (!s.on || !s.clear || s.ang < 22) continue;
    let sc = r() * 0.3; for (const tr of flora.trunks) { const q = Math.hypot(tr.x - x, tr.z - z); if (q < tr.r + 0.5) { sc = -9; break; } if (q < 3.2) sc += 0.6; } if (sc > bs) { bs = sc; best = { x, y, z, s }; } } return best; }
// ---- what it does. Each is made from the day and how many times it has sounded.
function sound(kind, r, p) { const cre = o => post(Object.assign({ type: 'creature', p, jit: 0.03 + 0.05 * r(), vib: 0.02 + 0.05 * r() }, o)); let dur = 1;
  if (kind === 0) { const f0 = 105 + 95 * r(), gl = 0.5 + 0.85 * r(); dur = 1.3 + 2.4 * r(); cre({ dur, f0, f1: f0 * gl, sub: 0.5 + 0.45 * r(), br: 0.3 + 0.5 * r(), va: [420 + 420 * r(), 950 + 800 * r(), 2300 + 600 * r()], vb: [260 + 300 * r(), 1300 + 1000 * r(), 2500 + 600 * r()], gain: 0.5 + 0.25 * r() }); }
  else if (kind === 1) { const twig = r() < 0.4; dur = 0.4; post({ type: 'event', ev: twig ? 'twig' : 'step', ground: r() < 0.6 ? 'mud' : 'leaves', vel: 1, p }); if (!twig && r() < 0.5) setTimeout(() => A.ready && post({ type: 'event', ev: 'step', ground: 'mud', vel: 0.7, p }), 620 + 300 * r()); }
  else if (kind === 2) { let o = null, bd = 7; for (const q of objs) { if (!q.d || !q.pos || q.water || q.tree || q.inst || q.trunk || q.dog) continue; const d = Math.hypot(q.pos.x - T.x, q.pos.z - T.z); if (d < bd) { bd = d; o = q; } } dur = 0.8; const n = 1 + ((r() * 3) | 0), d = o ? Object.assign({}, o.d, { p: [o.pos.x, o.pos.y, o.pos.z] }) : { mat: 'livewood', size: 0.8 + r(), p: [p[0], p[1] - 1.2, p[2]], sid: 1 + ((r() * 1e6) | 0) }; if (!o) for (const tr of flora.trunks) if (Math.hypot(tr.x - T.x, tr.z - T.z) < 3.4) { d.p = [tr.x, T.y + 1.3, tr.z]; d.size = tr.r / 0.3; break; }
    for (let i = 0; i < n; i++) setTimeout(() => A.ready && post({ type: 'strike', key: (o ? o.id : 'tallk') + '~t', d, vel: 0.45 + 0.3 * r(), hard: 0.55 + 0.35 * r() }), i * (210 + 260 * r())); T.cur.what = o ? o.name : 'a trunk'; }
  else if (kind === 3) { const h = (VOICE.hist || []).slice(-4); if (!h.length) { T.cur.kind = KINDS[0]; return sound(0, r, p); } dur = h.length * 0.52 + 0.3; h.forEach((semi, i) => setTimeout(() => A.ready && cre({ dur: 0.46 + 0.2 * r(), f0: 130 * Math.pow(2, (semi + (r() < 0.4 ? (r() < 0.5 ? -1 : 1) : 0)) / 12) * Math.pow(2, (r() - 0.5) * 0.06), f1: 130 * Math.pow(2, semi / 12) * (0.97 + 0.04 * r()), sub: 0.2, br: 0.25, va: [640, 1150, 2500], vb: [520, 1000, 2450], gain: 0.5 }), i * 520)); }
  else if (kind === 4) { const lf = fileById(REC.last) || REC.files.filter(q => q.len > 0.2).pop(); if (!lf || !lf.len) { T.cur.kind = KINDS[5]; return sound(5, r, p); } const back = r() < 0.45, rate = back ? -(0.45 + 0.4 * r()) : [0.62, 0.78, 1.26, 1.5][(r() * 4) | 0], span = Math.min(lf.len, 0.9 + 2.2 * r()), a = Math.max(0, (lf.len - span) * r()); dur = span / Math.abs(rate); post({ type: 'tapePlay', i: 3, id: lf.id, rate, loop: 0, g: 1.5, a, b: a + span, p }); T.cur.what = (back ? 'backward ' : 'forward ') + Math.abs(rate).toFixed(2) + 'x, ' + span.toFixed(1) + ' s of "' + lf.name + '"'; }
  else { const hum = r() < 0.5, f0 = 68 + 30 * r(); dur = 2.4 + 1.8 * r(); cre({ dur, f0, f1: f0 * (0.96 + 0.07 * r()), sub: hum ? 0.9 : 0.2, br: hum ? 0.18 : 0.95, va: hum ? [300, 900, 2400] : [500 + 300 * r(), 1500, 2500], vb: hum ? [280, 800, 2300] : [400, 1300 + 400 * r(), 2400], gain: hum ? 0.55 : 0.3 }); T.cur.what = hum ? 'a hum' : 'a long breath'; }
  return dur; }
function go(fade) { T.st = 4; T.ft = T.fT = fade; T.f0 = T.op; if (T.cur && T.cur.stay === null) T.cur.stay = +(T.since || 0).toFixed(2); }
function updateTall(dt) { if (!G.started) return; const b = body(); if (mixer && NEW && NEW.visible) { LY.begin(); mixer.update(dt); LY.after(); stare(NEW, LY, dt); } { const W = walker.made; if (W && (OLD.visible || W.puff.m.visible)) { W.LY = W.LY || layer(W.m, ['Neck', 'Head', 'Chest']); W.LY.begin(); W.mx.update(dt); W.LY.after(); if (OLD.visible) stare(OLD, W.LY, dt); W.puff.step(performance.now() / 1000, OLD.visible ? T.op : 0); } }
  if (T.st === 0) { T.t -= dt; if (T.t > 0 || G.panel || G.rapt || G.dreaming || G.under || G.below || G.inWoods) return; if (zones.some(q => P.x > q.x0 && P.x < q.x1 && P.z > q.z0 && P.z < q.z1)) { T.t = 20; return; } const day = G.day || 1, seed = (day * 100003 + T.n * 7919 + 17) | 0, r = idr(seed), spot = find(r); T.tries++; if (!spot) { T.t = 6; return; }
    T.body = NEW ? T.n % 2 : 0; if (T.swapFirst !== undefined) T.body = NEW ? (T.n + T.swapFirst) % 2 : 0; OLD.visible = false; if (NEW) NEW.visible = false; const B = body(); T.x = spot.x; T.z = spot.z; T.y = spot.y; B.position.set(T.x, T.y, T.z); B.rotation.y = T.body && NEW ? Math.atan2(P.x - T.x, P.z - T.z) : Math.atan2(P.x - T.x, P.z - T.z); B.visible = true; walker.on = 1; opacity(0); T.r = r; T.seed = seed; T.st = 1; T.a = 0; T.wait = 0.5 + 1.4 * r(); T.cur = null; return; }
  if (T.st === 1) { T.a += dt; opacity(clamp(T.a / 2.4, 0, 1)); if (T.a > 2.4 + T.wait) { const s = seen(T.x, T.y + HEAD(), T.z); if (!s.on || !s.clear || s.ang < 12) { T.lost = (T.lost || 0) + 1; go(0.8); T.next = 18 + 20 * T.r(); return; }
      let kind = (T.r() * KINDS.length) | 0; if (T.forceKind >= 0) kind = T.forceKind; else if (kind === T.last) kind = (kind + 1 + ((T.r() * (KINDS.length - 1)) | 0)) % KINDS.length; const p = [T.x, T.y + HEAD() - 0.15, T.z];
      T.cur = { n: T.n, kind: KINDS[kind], seed: T.seed, body: T.body ? 'made' : 'drawn', ang: +s.ang.toFixed(1), dist: +s.d.toFixed(1), on: s.on, clear: s.clear, high: +(2.5 / (2 * s.d * Math.tan(camera.fov * Math.PI / 360))).toFixed(3), stay: null, what: '' }; const dur = A.ready ? sound(kind, T.r, p) : 1; if (T.cur.kind !== KINDS[kind]) kind = KINDS.indexOf(T.cur.kind); T.cur.dur = +dur.toFixed(2); T.last = kind; T.n++; T.log.push(T.cur); if (T.log.length > 40) T.log.shift(); if (turn && T.body) turn.reset().play(); T.st = 2; T.a = 0; T.dur = dur; T.near = 0; T.since = 0; T.next = 90 + 150 * T.r(); } return; }
  if (T.st === 2) { T.a += dt; if (T.a > T.dur) { T.st = 3; T.a = 0; } return; }
  if (T.st === 3) { T.a += dt; T.since = T.a; const s = seen(T.x, T.y + HEAD(), T.z); if (s.on && s.ang < 9) T.near += dt; if (T.near > 0.45) { T.cur.looked = 1; go(0.3); } else if (T.a > 4) go(1.1); return; }
  if (T.st === 4) { T.ft -= dt; opacity(clamp(T.f0 * T.ft / T.fT, 0, 1)); if (T.ft <= 0) { b.visible = false; walker.on = 0; opacity(1); T.st = 0; T.t = T.next || 120; } } }
// the old body is the one that is all specks
OLD.visible = false;
const tallPlain = () => ({ n: T.n, last: T.last }), restoreTall = s => { if (s) { T.n = s.n | 0; T.last = s.last === undefined ? -1 : s.last; } };
export { T as TALL, KINDS as TALL_KINDS, seen as tallSeen, updateTall, tallPlain, restoreTall };
