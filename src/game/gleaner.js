// The one in the grass. Out in the open north-east of camp a man in a black suit kneels in tall dry grass over a broken pumpkin, picking its insides off the
// ground, chewing, and rubbing his hands together between. He is seen once. When he has been looked at for a moment from a way off, or come near to, he stops and
// looks up: the view is taken and brought round to him, the world goes quiet under a low drone and strings (the engine's `stare`), what he was eating falls out of
// his mouth, he is still for a long time, and then he goes down through the grass into the ground. The pumpkin stays. He does not come back in that game.
// The body, its two clips ("feed" and "noticed", 10.83 s) and the timing are the owner's; the turn of his head is in the clip, so he is stood where it meets the eye.
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { MODELS, CLIPS, askModel, lateModels } from '../world/assets.js';
import { groundH } from '../world/land.js';
import { scene, camera } from '../world/gfx.js';
import { flora } from '../world/flora.js';
import { U } from '../world/uniforms.js';
import { A, post } from '../core/audio.js';
import { G, P, eye } from './state.js';
import { lens } from './postfx.js';
import { kneeler } from './kneeler.js';

const V3 = THREE.Vector3, GX = 46, GZ = -100, GY = groundH(GX, GZ), LEN = 10.83, FOV = camera.fov, SIDE = Math.atan2(-Math.cos(16 * Math.PI / 180), Math.sin(16 * Math.PI / 180));
const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const S = { ok: false, gone: false, on: false, t: 0, see: 0, yaw: 0, err: 0, d: 1e9, cam: 0, jmax: 0, chews: 0, drops: 0, rubs: 0, x: GX, z: GZ, y: GY, far: 22, near: 8 };
const src = MODELS.made_the_gleaner, clips = CLIPS.made_the_gleaner || [], grp = new THREE.Group(), man = new THREE.Group(); grp.position.set(GX, GY - 0.02, GZ); scene.add(grp); grp.add(man);
let mixer = null, feed = null, stare = null, jaw = null, jaw0 = null, hands = [], spills = [], head = null;
if (src && clips.length >= 2) { S.ok = true; man.add(src); src.traverse(c => { if (c.isMesh) { c.frustumCulled = false; c.castShadow = true; c.receiveShadow = true; } });
  mixer = new THREE.AnimationMixer(src); const act = n => mixer.clipAction(clips.find(c => c.name === n)); feed = act('feed'); stare = act('noticed'); stare.setLoop(THREE.LoopOnce, 1); stare.clampWhenFinished = true; feed.play();
  jaw = src.getObjectByName('Mandible'); head = src.getObjectByName('Occiput'); hands = ['Hand-1', 'Hand1'].map(n => src.getObjectByName(n)).filter(Boolean); for (let k = 0; k < 6; k++) { const b = src.getObjectByName('Spill' + k); if (b) spills.push({ b, hi: 0, done: 0 }); } if (jaw) jaw0 = jaw.quaternion.clone(); }
// his body and face (kneeler.js), asked for when somebody is within sight of him. Until it has come the old one does
let body = null, asked = 0; const ask = () => { if (asked || !S.ok) return; asked = 1; kneeler(src, man).then(b => { body = b; S.body = b; }); };
// the pumpkin he has torn open: the halves, the caved-in side, heaps of its inside and pieces flung about. It is there whether he is there or not, and stays when he has gone
const torn = new THREE.Group(); torn.name = 'gleaner_pumpkin'; torn.position.set(0, 0.02, 0); grp.add(torn);
// and he kneels at it whichever way he is turned: turning, he goes round it on his knees, so that it is always in front of him, under his hands
const REACH = 0.5, about = () => { const x = -Math.sin(S.yaw) * REACH, z = -Math.cos(S.yaw) * REACH; man.rotation.y = S.yaw; man.position.set(x, groundH(GX + x, GZ + z) - GY, z); };
const PIECES = [['split', 0, 0.02, 0.4, 1], ['collapsed', -0.34, 0.16, 2.3, 0.72], ['pulp', 0.02, -0.13, 0, 1.1], ['pulp', 0.27, 0.05, 2.1, 0.85], ['pulp', -0.14, 0.24, 4.0, 0.7], ['pulp', 0.40, -0.22, 1.2, 0.42], ['pulp', -0.44, -0.12, 5.2, 0.46], ['pulp', 0.16, 0.42, 3.1, 0.36], ['pulp', -0.30, -0.30, 0.7, 0.33], ['pulp', 0.52, 0.18, 2.7, 0.28]], put = new Set();
function lay() { PIECES.forEach(([id, x, z, yaw, k], i) => { const m = MODELS['made_pumpkin_' + id]; if (!m || put.has(i)) return; put.add(i); const p = m.clone(), wx = GX + x, wz = GZ + torn.position.z + z; p.position.set(x, groundH(wx, wz) - GY, z); p.rotation.set(0, yaw, 0); p.scale.setScalar(k); p.traverse(c => { c.visible = true; if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); torn.add(p); }); }
lateModels(id => { if (/^pumpkin/.test(id)) lay(); });
// and asked for out of turn by whoever comes near, for the list they wait in is long
let near = 0; const fetchTorn = () => { if (near) return; near = 1; for (const k of ['split', 'collapsed', 'pulp']) askModel('pumpkin_' + k).then(m => { if (m && !MODELS['made_pumpkin_' + k]) MODELS['made_pumpkin_' + k] = m; lay(); if (S.gone) leaveCrumbs(); }, () => {}); };
// what fell out of his mouth lies where it fell
function leaveCrumbs() { const m = MODELS.made_pumpkin_pulp; if (!m || S.left) return; S.left = 1; for (let i = 0; i < 6; i++) { const a = 1.1 + i * 0.9, d = 0.10 + 0.05 * (i % 3), p = m.clone(); p.position.set(man.position.x * 0.62 + Math.cos(a) * d, 0.005, man.position.z * 0.62 + Math.sin(a) * d); p.rotation.y = i * 1.7; p.scale.setScalar(0.10 + 0.03 * (i % 2)); p.traverse(c => { c.visible = true; }); torn.add(p); } }
// tall grass about him, planted: none within reach of his hands, short where it would hide him, as tall as the rest further out. The grass that travels with the walker is kept off the spot
U.clear.value[17].set(GX, GZ, 9.5);
{ let s = 4711; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, pts = []; for (let i = 0; i < 4200; i++) { const a = r() * 6.283, d = 0.6 + 9.6 * Math.sqrt(r()), k = d < 1.3 ? 0.4 + 0.2 * r() : d < 6 ? 0.5 + 0.32 * r() : 0.5 + 0.32 * r() + (d - 6) / 4.2 * (0.3 + 0.35 * r()); pts.push([GX + Math.cos(a) * d, GZ + Math.sin(a) * d, k, r() * 6.283, r()]); } const low = []; for (let i = 0; i < 9000; i++) { const a = r() * 6.283, d = 0.5 + 9.8 * Math.sqrt(r()); low.push([GX + Math.cos(a) * d, GZ + Math.sin(a) * d, 0.6 + 0.8 * r(), r() * 6.283, r()]); } if (flora.stand) { flora.stand(pts); flora.stand(low, 1); } }
const _h = new V3(), _a = new V3(), _b = new V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), UP = new V3(0, 1, 0), _p = new V3();
const headAt = out => head ? head.getWorldPosition(out) : out.set(GX, GY + 0.8, GZ), busy = () => !G.started || G.panel || G.photo || G.dreaming || G.under || G.below || G.inWoods || G.rapt;
const fol = (ev, p, vel, size) => { if (A.ready) post({ type: 'fol1', id: 'gleaner', kind: 'pulp', ev, p: [p.x, p.y, p.z], vel, size: size || 1 }); };
function notice() { if (!S.ok || S.gone || S.on) return false; S.on = true; S.t = 0; S.clock = performance.now() / 1000; S.gone = true; S.err = wrap(Math.atan2(P.x - GX, P.z - GZ) - SIDE - S.yaw); S.yaw0 = S.yaw; S.d0 = Math.max(3, Math.hypot(P.x - GX, P.z - GZ)); S.eye = eye.clone(); S.look = [P.pitch, P.yaw];
  feed.fadeOut(0.32); stare.reset().fadeIn(0.32).play(); for (const q of spills) { q.hi = 0; q.done = 0; } G.rapt = true; G.under = true; document.body.classList.add('stare'); if (A.ready) post({ type: 'stare', on: 1, seed: (G.day || 1) * 17 + 5, len: LEN }); return true; }
function finish() { leaveCrumbs(); S.on = false; S.cam = 0; man.visible = false; if (mixer) mixer.stopAllAction(); G.rapt = false; G.under = false; G.eyeFn = null; document.body.classList.remove('stare'); if (camera.fov !== FOV) { camera.fov = FOV; camera.updateProjectionMatrix(); lens(); } }
function updateGleaner(dt) { if (!S.ok) return; const dx = P.x - GX, dz = P.z - GZ, d = Math.hypot(dx, dz); S.d = d; grp.visible = d < 170; if (d < 160) fetchTorn(); if (d < 120 && !S.gone) ask(); if (S.gone && !S.on) { man.visible = false; return; } if (!grp.visible) return; man.visible = true; let step = dt; if (S.on) { const now = performance.now() / 1000; step = Math.max(0, now - S.clock); S.clock = now; } mixer.update(step); if (body && d < 90) body.frame(step, S.on ? S.t : -1, camera.position);
  if (!S.on) { // he is turned so that whoever comes is on his right, while they are far off or not looking; once looked at from near he keeps the way he faces
    headAt(_h); _a.set(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch)); _b.copy(_h).sub(eye); const dl = _b.length() || 1, facing = _a.dot(_b) / dl, want = Math.atan2(dx, dz) - SIDE;
    if (d > 40 || facing < 0.55) S.yaw = want; about();
    // what he does is heard from where he is: the jaw closing on what is in it, the hands
    if (d < 45 && jaw) { const o = jaw.quaternion.angleTo(jaw0); if (o > S.jmax) S.jmax = o; else if (S.jmax - o > 0.035 && S.jmax > 0.06 && performance.now() - (S.chewT || 0) > 380) { S.chewT = performance.now(); S.chews++; fol('hit', _h, 0.16 + 0.1 * Math.random(), 1.5); S.jmax = o; } if (o < 0.02) S.jmax = 0; }
    if (d < 45 && hands.length === 2) { hands[0].getWorldPosition(_a); hands[1].getWorldPosition(_b); const gap = _a.distanceTo(_b), v = Math.abs(gap - (S.gap || gap)) / Math.max(dt, 1e-3); S.gap = gap; const rub = gap < 0.13 ? clamp(v * 2.2, 0, 1) : 0; if (rub > 0.05 || S.rub) { S.rub = rub > 0.05 ? 1 : 0; if (S.rub) S.rubs++; if (A.ready) post(S.rub ? { type: 'fol', id: 'gleanerhands', kind: 'leather', p: [_a.x, _a.y, _a.z], press: 0.16, v: rub * 0.5, soft: 0.8, size: 0.6 } : { type: 'fol', id: 'gleanerhands', on: 0 }); } }
    if (busy()) { S.see = 0; return; } S.see = d < S.far && facing > 0.955 ? S.see + dt : Math.max(0, S.see - dt * 2); if (S.see > 0.7 || d < S.near) notice(); return; }
  // noticed
  if (S.rub) { S.rub = 0; if (A.ready) post({ type: 'fol', id: 'gleanerhands', on: 0 }); }
  S.t += step; const t = S.t; S.yaw = S.yaw0 + S.err * sm((t - 0.27) / 1.69); about(); S.cam = sm((t - 0.23) / 2.45) * sm((LEN - t) / 2.9);
  for (const q of spills) { q.b.getWorldPosition(_p); const up = _p.y - grp.position.y; if (up > 0.3) q.hi = 1; if (q.hi && !q.done && up < 0.09 && t > 3.2) { q.done = 1; S.drops++; fol('drop', _p, 0.22 + 0.12 * Math.random(), 1.8); } }
  // the view: turned to him first, then carried in along the line it was on and narrowed, and given back as he goes down
  const c = S.cam, turn = sm(c * 1.7), nd = clamp(S.d0 * 0.45, 4.2, 8), fe = clamp(2 * Math.atan(0.85 / nd) * 180 / Math.PI, 11, FOV), ux = (S.eye.x - GX) / S.d0, uz = (S.eye.z - GZ) / S.d0;
  G.eyeFn = cam => { _a.set(GX + ux * nd, Math.max(groundH(GX + ux * nd, GZ + uz * nd), GY) + 1.5, GZ + uz * nd); cam.position.copy(eye).lerp(_a, c); _b.set(GX, grp.position.y + 0.5 + 0.2 * sm((t - 0.3) / 1.7) - 0.25 * sm((t - 8.2) / 2.4), GZ);
    _q.setFromEuler(_e.set(P.pitch, P.yaw, 0)); _m.lookAt(cam.position, _b, UP); _q2.setFromRotationMatrix(_m); cam.quaternion.copy(_q).slerp(_q2, turn); const f = FOV + (fe - FOV) * c; if (Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); lens(); } };
  if (t >= LEN) finish(); }
const gleanerPlain = () => ({ gone: S.gone }), restoreGleaner = s => { if (S.on) { if (A.ready) post({ type: 'stare', on: 0 }); finish(); } S.gone = !!(s && s.gone); if (S.gone) leaveCrumbs(); S.see = 0; S.t = 0; S.jmax = 0; if (!S.ok) return; man.visible = !S.gone; if (!S.gone) { mixer.stopAllAction(); feed.reset().setEffectiveWeight(1).play(); } };
export { S as GLEANER, updateGleaner, notice as gleanerNotice, gleanerPlain, restoreGleaner, headAt as gleanerHead };
