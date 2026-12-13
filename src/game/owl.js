// M10: the owl. Heard at night before it is seen. It sits in the open on a dead tree, and its head follows you all the way round, further
// than a neck goes. Come close and it leaves for another tree without a sound. Blow a low note in the dark and it answers, lower.
import * as THREE from 'three';
import { rr, clamp } from '../core/util.js';
import { SITES, groundH } from '../world/land.js';
import { scene, MAT3, mesh, cyl } from '../world/gfx.js';
import { post } from '../core/audio.js';
import { G, P, eye, say, rel } from './state.js';
import { light } from './weather.js';
import { owlModel } from './creature.js';

const S = SITES, PERCH = [[S.camp[0] + 21, S.camp[1] - 15], [S.stones[0] + 9, S.stones[1] - 10], [S.pond[0] - 15, S.pond[1] + 9], [S.church[0] + 17, S.church[1] + 13], [S.manor[0] + 20, S.manor[1] + 16]].map(([x, z], i) => { const y = groundH(x, z), h = 3.1 + (i % 3) * 0.5;
  const t = mesh(cyl(0.07, 0.16, h, 7), MAT3.wood, x, y + h / 2, z); t.rotation.z = 0.03 * (i % 2 ? 1 : -1); const b = mesh(cyl(0.02, 0.045, 0.9, 5), MAT3.wood, x + 0.3, y + h * 0.7, z); b.rotation.z = -1.1; return { x, z, y: y + h + 0.01 }; });
const g = new THREE.Group(), M = owlModel(g); g.scale.setScalar(1.25); g.visible = false; scene.add(g);
const _late = () => { O.g = g; }; setTimeout(_late, 0);
const O = { at: 0, to: -1, fly: 0, from: new THREE.Vector3(), hoot: 9, seq: [], blow: 0, answer: -1, heard: 0, told: 0, seen: 0, yaw: 0, hy: 0, hoots: 0, answers: 0, pos: new THREE.Vector3() };
// one note: a round, breathy tone that falls a little
const note = (f, dur, gain) => post(Object.assign({ type: 'creature', dur, f0: f, f1: f * 0.94, sub: 0, br: 0.35, va: [f, 780, 2300], vb: [f * 0.9, 700, 2200], jit: 0.006, gain: gain || 0.3 }, (r => ({ pan: r.pan, dist: r.dist, p: r.p }))(rel(O.pos))));
function updateOwl(dt, t) { const night = light.night || 0, up = night > 0.45; if (!up) { if (g.visible && O.fly <= 0) g.visible = false; O.hoot = rr(6, 14); if (!g.visible) return; }
  const p = PERCH[O.at]; if (!g.visible && up) { O.at = (Math.random() * PERCH.length) | 0; const q = PERCH[O.at]; O.pos.set(q.x, q.y, q.z); g.position.copy(O.pos); g.visible = true; O.fly = 0; }
  const dx = P.x - O.pos.x, dz = P.z - O.pos.z, d = Math.hypot(dx, dz);
  if (O.fly > 0) { O.fly -= dt / 4.5; const k = clamp(1 - O.fly, 0, 1), s = k * k * (3 - 2 * k), q = PERCH[O.to]; O.pos.set(O.from.x + (q.x - O.from.x) * s, O.from.y + (q.y - O.from.y) * s - Math.sin(k * Math.PI) * 1.6, O.from.z + (q.z - O.from.z) * s); g.position.copy(O.pos); g.rotation.y = Math.atan2(-(q.z - O.from.z), q.x - O.from.x); g.rotation.z = -0.9 * Math.sin(k * Math.PI); M.head.rotation.y = 0; if (O.fly <= 0) { O.at = O.to; g.rotation.z = 0; } return; }
  // the head: it turns to you by the short way until it has gone half round, and then it keeps going
  const want = Math.atan2(-dz, dx) - g.rotation.y; let e = want - O.hy; e -= Math.round(e / 6.2832) * 6.2832; O.hy += clamp(e, -dt * 1.6, dt * 1.6); M.head.rotation.y = O.hy; M.head.rotation.z = 0.06 * Math.sin(t * 0.21);
  if (d < 7 && up) { O.from.copy(O.pos); let n = O.at; while (n === O.at) n = (Math.random() * PERCH.length) | 0; O.to = n; O.fly = 1; O.seq.length = 0; if (!O.seen) { O.seen = 1; say('It goes without a sound. Its head was already turned to you.', 4); } return; }
  // the call: four notes, the third and fourth run together
  O.hoot -= dt; if (O.hoot < 0 && d < 130) { O.hoot = rr(16, 34); O.hoots++; const f = rr(300, 330); O.seq = [[0, f, 0.42], [0.72, f, 0.2], [0.98, f * 1.02, 0.24], [1.5, f * 0.97, 0.7]].map(a => [a[0] + 0.01, a[1], a[2]]); O.seqT = 0; if (!O.told && d < 90) { O.told = 1; say('An owl, somewhere off in the dark.', 4); } }
  if (O.seq.length) { O.seqT += dt; while (O.seq.length && O.seq[0][0] <= O.seqT) { const n = O.seq.shift(); note(n[1], n[2], 0.3); } }
  // a low note blown in the dark is answered a third lower
  if (G.blowing) O.blow += dt; else { if (O.blow > 0.5 && d < 70 && up) O.answer = 1.3; O.blow = 0; } if (O.answer > 0) { O.answer -= dt; if (O.answer <= 0) { O.answers++; O.seq = [[0, 250, 0.5], [0.75, 236, 0.9]]; O.seqT = 0; O.hoot = rr(14, 24); if (!O.heard) { O.heard = 1; say('It answers you, a little lower.', 4); } } } void eye; }
const owlPlain = () => ({ told: O.told, heard: O.heard, seen: O.seen }), restoreOwl = s => { if (s) Object.assign(O, s); };

export { O as OWL, PERCH, updateOwl, owlPlain, restoreOwl };
