// M10: the owl. Heard at night before it is seen. It sits in the open on a dead tree or a pole, and its head follows you all the way round, further
// than a neck goes. Come close and it leaves for another without a sound. By day it sits high up and dozes: it looks about a little, settles its wings, and does not call.
// The made owl, if it is here, has a clip of its own for that (perch); while it has its eye on you its neck is turned by hand instead. Blow a low note in the dark and it answers, lower.
import * as THREE from 'three';
import { rr, clamp } from '../core/util.js';
import { SITES, groundH } from '../world/land.js';
import { MODELS, CLIPS } from '../world/assets.js'; import { scene, MAT3, mesh, cyl } from '../world/gfx.js';
import { objs } from '../world/things.js'; import { post } from '../core/audio.js';
import { G, P, eye, say, rel } from './state.js';
import { light } from './weather.js';
import { owlModel } from './creature.js';
import { hide } from './hides.js';

const S = SITES, PERCH = [[S.camp[0] + 21, S.camp[1] - 15], [S.stones[0] + 9, S.stones[1] - 10], [S.pond[0] - 15, S.pond[1] + 9], [S.church[0] + 17, S.church[1] + 13], [S.manor[0] + 20, S.manor[1] + 16]].map(([x, z], i) => { const y = groundH(x, z), h = [6.8, 3.6, 7.8, 3.9, 8.4][i], tall = h > 5;
  const t = mesh(cyl(0.07, tall ? 0.24 : 0.16, h, 8), MAT3.wood, x, y + h / 2, z); if (tall) for (let k = 0; k < 4; k++) { const a = i * 1.7 + k * 2.2, L = 1.5 - k * 0.25, s = mesh(cyl(0.012, 0.05, L, 5), MAT3.wood, x + Math.cos(a) * L * 0.42, y + h * (0.42 + k * 0.13) + L * 0.24, z + Math.sin(a) * L * 0.42); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a) * 0.86, 0.5, Math.sin(a) * 0.86)); } t.rotation.z = 0.03 * (i % 2 ? 1 : -1); const b = mesh(cyl(0.02, 0.045, 0.9, 5), MAT3.wood, x + 0.3, y + h * 0.7, z); b.rotation.z = -1.1; return { x: x - Math.sin(t.rotation.z) * h / 2, z, y: y + h + 0.01, tall }; });
// two poles that were there already: the signal at the rail yard and the lamp in the substation
PERCH.push({ x: S.rail[0] - 14, z: S.rail[1] - 2.4, y: S.rail[3] + 5.02, tall: true, on: 'signal post' }, { x: S.sub[0] + 4.6, z: S.sub[1] + 4.6, y: S.sub[3] + 4.75, tall: true, on: 'lamp standard' });
const g = new THREE.Group(), MADE = MODELS.made_owl ? (() => { const m = MODELS.made_owl, w = new THREE.Group(); w.rotation.y = -Math.PI / 2; m.traverse(c => { if (c.isMesh) { c.castShadow = true; c.frustumCulled = false; } }); w.add(m); g.add(w); hide(m, 'owl'); const mx = new THREE.AnimationMixer(m), cl = (CLIPS.made_owl || []).find(c => c.name === 'perch'); if (cl) mx.clipAction(cl).play(); return { m, mx, neck: m.getObjectByName('Neck'), wl: m.getObjectByName('wing_L'), wr: m.getObjectByName('wing_R'), k: 0, q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, 'YXZ') }; })() : null, M = MADE ? { head: new THREE.Group() } : owlModel(g); g.scale.setScalar(MADE ? 1.45 : 1.25);
// a pole that has been given its made model is not the height it was drawn: its top is felt for, once, from above
const RAY = new THREE.Raycaster(); function topOf(q) { if (!q.on || q.done) return; const o = objs.find(o => o.name === q.on && Math.hypot(o.pos.x - q.x, o.pos.z - q.z) < 2); if (!o || !o.mesh || !o.mesh.userData.dressed) return; q.done = 1; let best = null; const dn = new THREE.Vector3(0, -1, 0); for (let i = 0; i < 33; i++) { const r = 0.1 * Math.ceil(i / 8), a = i * 0.785; RAY.set(new THREE.Vector3(q.x + Math.cos(a) * r, q.y + 2, q.z + Math.sin(a) * r), dn); const h = RAY.intersectObject(o.mesh, true).find(h => h.object.userData.made); if (h && (!best || h.point.y > best.y + 0.03)) best = h.point; } if (best) { q.x = best.x; q.y = best.y + 0.005; q.z = best.z; } }
// the made owl's body for this moment: its clip, its neck turned toward you as far as it is minding you (k), or its wings spread in flight
function pose(dt, mind, fly) { const A = MADE; if (!A || !g.visible) return; A.mx.update(dt); A.k += ((mind ? 1 : 0) - A.k) * Math.min(1, dt * 1.5); if (A.neck && A.k > 0.002) { A.e.set(M.head.rotation.z, M.head.rotation.y, 0); A.neck.quaternion.slerp(A.q.setFromEuler(A.e), A.k); } const f = fly > 0 ? Math.min(1, Math.min(fly, 1 - fly) * 8) : 0; for (const [w, s] of [[A.wl, -1], [A.wr, 1]]) if (w) { if (f > 0) w.rotation.set(0, 0, s * f * (1.35 + 0.55 * Math.sin(O.flap = (O.flap || 0) + dt * 5.5))); w.scale.set(1, 1 + 0.7 * f, 1); } } g.visible = false; scene.add(g);
const _late = () => { O.g = g; }; setTimeout(_late, 0);
const O = { at: 0, to: -1, fly: 0, from: new THREE.Vector3(), hoot: 9, seq: [], blow: 0, answer: -1, heard: 0, told: 0, seen: 0, yaw: 0, hy: 0, hoots: 0, answers: 0, pos: new THREE.Vector3() };
// one note: a round, breathy tone that falls a little
const note = (f, dur, gain) => post(Object.assign({ type: 'creature', dur, f0: f, f1: f * 0.94, sub: 0, br: 0.35, va: [f, 780, 2300], vb: [f * 0.9, 700, 2200], jit: 0.006, gain: gain || 0.3 }, (r => ({ pan: r.pan, dist: r.dist, p: r.p }))(rel(O.pos))));
function updateOwl(dt, t) { const night = light.night || 0, up = night > 0.45; if (!up) { O.hoot = rr(6, 14); O.seq.length = 0; }
  if (!g.visible) { if (up) O.at = (Math.random() * PERCH.length) | 0; else { const T = PERCH.map((q, i) => [q, i]).filter(q => q[0].tall); O.at = T[(Math.random() * T.length) | 0][1]; } const q = PERCH[O.at]; O.pos.set(q.x, q.y, q.z); g.position.copy(O.pos); g.visible = true; O.fly = 0; }
  const dx = P.x - O.pos.x, dz = P.z - O.pos.z, d = Math.hypot(dx, dz);
  if (O.fly > 0) { O.fly -= dt / 4.5; const k = clamp(1 - O.fly, 0, 1), s = k * k * (3 - 2 * k), q = PERCH[O.to]; O.pos.set(O.from.x + (q.x - O.from.x) * s, O.from.y + (q.y - O.from.y) * s - Math.sin(k * Math.PI) * 1.6, O.from.z + (q.z - O.from.z) * s); g.position.copy(O.pos); g.rotation.y = Math.atan2(-(q.z - O.from.z), q.x - O.from.x); g.rotation.z = -0.9 * Math.sin(k * Math.PI); M.head.rotation.y = 0; pose(dt, 0, O.fly); if (O.fly <= 0) { O.at = O.to; g.rotation.z = 0; } return; }
  if (PERCH[O.at].on && !PERCH[O.at].done) { topOf(PERCH[O.at]); O.pos.set(PERCH[O.at].x, PERCH[O.at].y, PERCH[O.at].z); g.position.copy(O.pos); }
  // the head: it turns to you by the short way until it has gone half round, and then it keeps going
  const want = Math.atan2(-dz, dx) - g.rotation.y; let e = want - O.hy; e -= Math.round(e / 6.2832) * 6.2832; O.hy += clamp(e, -dt * 1.6, dt * 1.6); M.head.rotation.y = O.hy; M.head.rotation.z = 0.06 * Math.sin(t * 0.21); pose(dt, d < (up ? 45 : 12), 0);
  // first light: from a low perch it goes up to a high one for the day
  if (!up && !PERCH[O.at].tall && O.fly <= 0) { O.from.copy(O.pos); const T = PERCH.map((q, i) => [q, i]).filter(q => q[0].tall).sort((a, b) => Math.hypot(a[0].x - O.pos.x, a[0].z - O.pos.z) - Math.hypot(b[0].x - O.pos.x, b[0].z - O.pos.z)); O.to = T[0][1]; O.fly = 1; return; }
  if (up && d < (PERCH[O.at].tall ? 2.6 : 7)) { O.from.copy(O.pos); let n = O.at; while (n === O.at) n = (Math.random() * PERCH.length) | 0; O.to = n; O.fly = 1; O.seq.length = 0; if (!O.seen) { O.seen = 1; say('It goes without a sound. Its head was already turned to you.', 4); } return; }
  // the call: four notes, the third and fourth run together
  O.hoot -= dt; if (O.hoot < 0 && d < 130) { O.hoot = rr(16, 34); O.hoots++; const f = rr(300, 330); O.seq = [[0, f, 0.42], [0.72, f, 0.2], [0.98, f * 1.02, 0.24], [1.5, f * 0.97, 0.7]].map(a => [a[0] + 0.01, a[1], a[2]]); O.seqT = 0; if (!O.told && d < 90) { O.told = 1; say('An owl, somewhere off in the dark.', 4); } }
  if (O.seq.length) { O.seqT += dt; while (O.seq.length && O.seq[0][0] <= O.seqT) { const n = O.seq.shift(); note(n[1], n[2], 0.3); } }
  // a low note blown in the dark is answered a third lower
  if (G.blowing) O.blow += dt; else { if (O.blow > 0.5 && d < 70 && up) O.answer = 1.3; O.blow = 0; } if (O.answer > 0) { O.answer -= dt; if (O.answer <= 0) { O.answers++; O.seq = [[0, 250, 0.5], [0.75, 236, 0.9]]; O.seqT = 0; O.hoot = rr(14, 24); if (!O.heard) { O.heard = 1; say('It answers you, a little lower.', 4); } } } void eye; }
const owlPlain = () => ({ told: O.told, heard: O.heard, seen: O.seen }), restoreOwl = s => { if (s) Object.assign(O, s); };

export { O as OWL, PERCH, updateOwl, owlPlain, restoreOwl };
