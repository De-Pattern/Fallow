// The socket the television in the igloo is plugged into. Only whoever has gone round to it and stands over it is offered the plug. Pulled out for the first time, the set does not go dark: it shows somebody in a black cloak,
// from behind, walking out of this igloo and across the ice to the far side of the big piece of ice, and a way in that was not there. Then it is dead, and the way in is there (mouth.js). It can be plugged in again.
import * as THREE from 'three';
import { A, post } from '../core/audio.js';
import { G, P, say } from '../game/state.js';
import { groundH } from '../world/land.js';
import { addObj } from '../world/things.js';
import { camera, scene } from '../world/gfx.js';
import { lens } from '../game/postfx.js';
import { askModel } from '../world/assets.js';
import { now } from '../game/stones.js';
import { clamp, lerp, sstep } from '../core/util.js';
import { coldSet } from '../core/cold.js';
import { NP } from './place.js';
import { Stage } from './films.js';
import { count } from './runes.js';
import { NTAPES as TP, liveShot, TVPIC, TVSCREEN as SU, TVFPS as FPS, TVSOUND as X, stopClip, eject } from './tapes.js';
import { MOUTHS as MO, HERE, both, show, opened } from './mouth.js';
const V3 = THREE.Vector3, UP = new V3(0, 1, 0), REACH = 1.3, U = { o: null, on: 0, t: 0, frame: -1, who: null, cut: 0, shots: 0 }, _a = new V3(), _b = new V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), sm = u => sstep(0, 1, u);

// ---------- the film: where he goes, and from where he is seen. cuts at A, B, C; the way in is torn into the ice at T0; it ends at END
const CA = 6.6, CB = 13.2, CC = 19.4, T0 = 22.2, END = 30.4, V = 0.80, STEP = 0.52 / V;
let way = null; function lay() { const [tx, tz] = [TP.sp[0], TP.sp[2]], f = TP.front, d = [tx + f[0] * 5, tz + f[1] * 5], near = s => { const q = HERE.out(s * 13, 4); return Math.hypot(q[0] - d[0], q[1] - d[1]); }, s = near(1) < near(-1) ? 1 : -1, L = [[tx + f[0] * 1.6, tz + f[1] * 1.6], d, HERE.out(s * 14.5, 7), HERE.out(s * 13, -2), HERE.out(s * 8, -9.5), HERE.out(0.2, -10.6)]; way = { c: new THREE.CatmullRomCurve3(L.map(q => new V3(q[0], 0, q[1])), false, 'centripetal'), s }; way.len = way.c.getLength(); way.c.arcLengthDivisions = 400; way.c.updateArcLengths(); }
const on = s => { const u = clamp(s / way.len, 0, 1), p = way.c.getPointAt(u), t = way.c.getTangentAt(u); return [p.x, p.z, t.x, t.z]; };
const nz = (t, q, v) => Math.sin(t * v + q) * 0.6 + Math.sin(t * v * 2.37 + q * 2.1) * 0.4;
// where he is at t: x, z, which way, going or standing
function him(t) { if (t < CA) return [...on(1.3 + V * t), 1]; if (t < CB) return [...on(way.len - 27 + V * (t - CA)), 1]; if (t < CC) return [...on(way.len - 9.6 + V * 1.05 * (t - CB)), 1];
  const go = Math.max(0, t - T0 - 1.1), z = -10.3 + V * go, a = HERE.out(0.2, z), b = HERE.out(0.2, z + 1); return [a[0], a[1], b[0] - a[0], b[1] - a[1], go > 0 ? 1 : 0]; }
function look(from, at, t, sh) { const dx = from[0] - at[0], dz = from[2] - at[2]; return [from[0] + 0.03 * nz(t, 1, 1.3), from[1] + 0.03 * nz(t, 2, 1.9), from[2] + 0.03 * nz(t, 3, 1.1), Math.atan2(dx, dz) + 0.014 * sh * nz(t, 4, 1.6), Math.atan2(at[1] - from[1], Math.hypot(dx, dz)) + 0.012 * sh * nz(t, 5, 2.1), 0.02 * sh * nz(t, 6, 0.8)]; }
function seen(t) { const h = him(t), g = (x, z) => groundH(x, z), side = way.s; if (t < CA) { const p = on(0.15); return [...look([p[0], g(p[0], p[1]) + 1.42, p[1]], [h[0], g(h[0], h[1]) + 1.05, h[1]], t, 1), 50]; }
  if (t < CC) { const u = t < CB ? (t - CA) / (CB - CA) : (t - CB) / (CC - CB), back = t < CB ? 4.6 - 0.7 * u : 4.2, out = t < CB ? 0.9 : 1.5 + 0.6 * u, x = h[0] - h[2] * back + h[3] * out * -side, z = h[1] - h[3] * back - h[2] * out * -side; return [...look([x, g(x, z) + (t < CB ? 1.35 : 1.15), z], [h[0] + h[2] * 2, g(h[0], h[1]) + 1.35, h[1] + h[3] * 2], t, 1.2), t < CB ? 46 : 52]; }
  const k = sm((t - CC) / (END - CC)), a = HERE.out(lerp(2.6, 1.0, k), lerp(-17.5, -13.2, k)), b = HERE.out(0.2, -4); return [...look([a[0], g(a[0], a[1]) + 1.3, a[1]], [b[0], g(b[0], b[1]) + lerp(2.3, 1.6, k), b[1]], t, 0.9), lerp(50, 42, k)]; }
async function cast() { if (U.who) return; await askModel('walker'); const a = await new Stage().actor('walker', 0, { tone: 0.9, face: 0 }); a.w.visible = false; scene.add(a.w); a.play('walk'); U.who = a; }
function shoot(t, dt) { const a = U.who, h = him(t); if (a) { a.play(h[4] ? 'walk' : 'idle', 0.5, 1); a.sp = h[4] ? V / 0.52 : 1; a.mx.update(dt * a.sp); a.w.position.set(h[0], groundH(h[0], h[1]), h[1]); a.w.rotation.y = Math.atan2(h[2], h[3]); a.w.visible = true; }
  const pen = MO.wide && t >= T0; if (MO.wide) show(pen); /* the last shot looks through clearer air, so that the hole in the ice is as black as it is */ const fg = scene.fog.near; if (t >= CC) scene.fog.near = fg * 0.30; try { liveShot(seen(t), t); } finally { scene.fog.near = fg; if (a) a.w.visible = false; if (MO.wide) show(0); } SU.map.value = TVPIC.rt.texture; U.shots++; }
// what is heard of it, out of the set's own small speaker: wind, his steps in the snow, the tape; ice giving way; and the end
function sounds(t0) { const E = [[0, a => X.on(a, 'static', 'w', 0.55, { hiss: 0.75, tone: 430, crackle: 1, buzz: 0.05, hz: 60, rumble: 0.35, swell: 1.7 })], [CC - 0.4, a => X.on(a, 'hum', 'h', 0.10, { notes: [38.9, 41.2, 77.8, 82.6], gate: 1, lp: 300, vowel: 0, drift: 2.2 })]];
  let i = 0; for (let t = 0.35; t < END - 1.2; t += STEP * (0.97 + 0.06 * Math.random())) { if (!him(t)[4]) continue; const n = i++, far = t > T0 ? 1 - 0.7 * (t - T0) / (END - T0) : t < CA ? 1 - 0.45 * t / CA : 0.9; E.push([t, a => X.on(a, 'crust', 'f' + n % 3, 0.5 * far, { amt: 0.4, vel: 0.35 + 0.25 * Math.random(), kind: 2, size: 1.1 + 0.5 * Math.random() })]); }
  for (const t of [CA, CB, CC]) E.push([t - 0.03, a => X.burst(a, 0.6)]); for (let k = 0; k < 7; k++) E.push([T0 - 0.9 + k * 0.27 + 0.12 * Math.random(), a => X.on(a, 'chirp', 'c' + k % 2, 0.35 + 0.1 * k, { d: 30 + 60 * Math.random(), a: 26 + 30 * Math.random() })]); E.push([T0 - 0.35, a => X.burst(a, 1)], [T0, a => X.on(a, 'groan', 'g', 0.55, { f0: 46, f1: 31, dur: 4.5, wet: 0.5 })], [T0 + 0.5, a => X.vol(a, 'h', 0.42)], [END - 0.12, a => X.burst(a, 1)], [END, a => { for (const id of ['w', 'h', 'g', 'f0', 'f1', 'f2', 'c0', 'c1']) X.off(a, id, 0.02); }]);
  return { t0, i: 0, E: E.sort((p, q) => p[0] - q[0]) }; }

// ---------- while it runs: the view goes up to the glass until the set's own rim is all there is round the picture, and comes back
const IN = 1.7, OUT = 1.6, DIST = 0.74, NEAR = 40;
function film(dt) { U.t += dt; const t = U.t - IN * 0.75; if (t >= T0 - 0.5 && !MO.wide && t < T0 + 25) U.t -= dt; const k = SU; k.off.value = 0;
  if (t < 0) { k.snow.value = lerp(0.35, 1, clamp(U.t * 2, 0, 1)); k.brk.value = 0.5; TP.lamp.k = 0.3 + 0.3 * Math.random(); return; }
  if (!U.q && A.ready) { U.q = sounds(now() + 0.03 - t); post({ type: 'cold', op: 'bus', id: 'tv', p: { on: 1, drop: 0.6, hiss: 0.6, wow: 0.8 } }); } if (U.q) while (U.q.i < U.q.E.length && U.q.t0 + U.q.E[U.q.i][0] < now() + 0.25) { const e = U.q.E[U.q.i++]; if (U.q.t0 + e[0] > now() - 0.6) e[1](Math.max(now() + 0.02, U.q.t0 + e[0])); }
  if (t >= END) { finish(); return; }
  const f = Math.floor(t * FPS); if (f !== U.frame) { const d = U.frame < 0 ? 0 : (f - U.frame) / FPS; U.frame = f; shoot(t, Math.min(d, 0.3)); if (f % FPS === 0) { const c = TVPIC.kx; c.fillStyle = '#000'; c.fillRect(0, 0, 96, 32); count(c, 90 + Math.floor(t), 6, 5, 4.6, '#fff'); TVPIC.ktex.needsUpdate = true; } }
  // never clean: snow over it that comes and goes, lines that slip, a tear at every cut; and the worst of it is over when the way in is there
  const cut = c => t > c - 0.12 && t < c + 0.38 ? 1 - Math.abs(t - c - 0.1) / 0.3 : 0, tear = sstep(T0 - 1.3, T0 - 0.1, t) * (1 - sstep(T0 + 0.05, T0 + 1.0, t)), bad = Math.max(0, nz(t, 9, 0.9) * nz(t, 4, 2.7) - 0.25), end = sstep(END - 0.8, END, t); for (const c of [CA, CB, CC, T0]) if (t >= c && U.cut < c) { U.cut = c; k.roll.value = 0.5; }
  k.roll.value *= Math.exp(-dt * 4); k.snow.value = clamp(0.13 + 0.05 * nz(t, 2, 3.1) + 0.55 * clamp(cut(CA) + cut(CB) + cut(CC), 0, 1) + 0.75 * tear + 0.4 * bad + 0.5 * end + 0.9 * sstep(0.6, 0, t), 0, 1); k.brk.value = 0.16 + 0.9 * bad + 1.3 * tear + 1.2 * end + 0.5 * clamp(cut(CA) + cut(CB) + cut(CC), 0, 1); k.con.value = 1.15 + 0.25 * sstep(T0 - 0.2, T0 + 0.8, t); TP.lamp.k = 0.34 + 0.12 * Math.random(); TP.snowOn = 0.05 + 0.2 * k.snow.value; coldSet('tvsnow', { g: TP.snowOn }); }
function view() { const f = TP.front, s = TP.sp; G.eyeFn = cam => { const a = U.on === 1 ? sm(U.t / IN) : 1 - sm(U.back / OUT), slow = U.on === 1 ? 0.05 * sm((U.t - 4) / 26) : 0; _a.set(s[0] + f[0] * (DIST - slow), s[1], s[2] + f[1] * (DIST - slow)); const p0 = _b.copy(cam.position); cam.position.lerpVectors(p0, _a, a); _q.setFromEuler(_e.set(P.pitch, P.yaw, 0)); _m.lookAt(_a, _b.set(s[0], s[1], s[2]), UP); _q2.setFromRotationMatrix(_m); cam.quaternion.copy(_q).slerp(_q2, sm(a * 1.25)); const v = lerp(U.fov, NEAR, a); if (Math.abs(cam.fov - v) > 0.01) { cam.fov = v; cam.updateProjectionMatrix(); lens(); } }; }
async function begin() { lay(); both(); await cast(); }
function run() { if (TP.st !== 'empty') eject(); stopClip(); U.on = 1; U.t = 0; U.frame = -1; U.cut = 0; U.q = null; U.fov = camera.fov; TP.film = film; G.rapt = true; G.under = true; document.body.classList.add('stare'); view(); begin().catch(e => { console.warn('unplug: ' + e); }); }
function finish() { TP.film = null; TP.dead = 1; U.on = 2; U.back = -0.9; U.q = null; stopClip(); SU.con.value = 1; post({ type: 'cold', op: 'bus', id: 'tv', p: { on: 0 } }); post({ type: 'strike', key: 'tvoff', d: { mat: 'hplastic', size: 0.5, p: TP.sp }, vel: 0.35, hard: 0.9 }); opened(); }
function back(dt) { U.back += dt; if (U.back < 0) return; if (U.back >= OUT) { U.on = 0; G.rapt = false; G.under = false; G.eyeFn = null; document.body.classList.remove('stare'); camera.fov = U.fov; camera.updateProjectionMatrix(); lens(); if (U.who) { scene.remove(U.who.w); U.who = null; } } }

// ---------- the plug
function pull() { const s = TP.live.socket, d = (v, h, sz) => post({ type: 'strike', key: 'plug' + sz, d: { mat: 'hplastic', size: sz, p: s }, vel: v, hard: h }); d(0.5, 0.75, 0.16); setTimeout(() => d(0.3, 0.9, 0.09), 90); G.playedAt = performance.now();
  if (TP.dead) { TP.dead = 0; say('It hums, and there is snow on the screen again.'); return; } if (MO.open) { if (TP.st !== 'empty') eject(); stopClip(); post({ type: 'cold', op: 'bus', id: 'tv', p: { on: 0 } }); TP.dead = 1; return; } run(); }
function frame(dt) { const c = TP.cord; if (!TP.made || !c || !TP.live) return; if (!U.o || U.o.gone || U.o.cord !== c) { U.o = addObj({ name: 'the socket', mat: 'hplastic', size: 0.16, pos: new V3(...TP.live.socket), r: 0.17, verbs: 's', far: 1.95, d: { mat: 'hplastic', size: 0.16 } }); U.o.cord = c; U.o.noWeather = U.o.mains = 1; }
  const out = TP.dead || TP.film ? 1 : 0; if (out && !c.out) c.out = c.make(); if (c.was !== out) { c.was = out; c.inn.visible = !out; c.plug.visible = !out; if (c.out) c.out.visible = !!out; }
  const s = TP.live.socket, by = Math.hypot(P.x - s[0], P.z - s[2]) < REACH && !U.on; if (by) { U.o.use = pull; U.o.useName = TP.dead ? 'plug it in' : 'unplug it'; } else U.o.use = undefined;
  if (U.on === 2) back(dt); }
NP.hooks.push({ air: frame });
export { TP, U as UNPLUG, run as unplugFilm, shoot, seen, him, lay, cast, END as FILMEND };
