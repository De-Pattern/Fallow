// The one on the swing, in the back yard at 146, 860. After dark something black and smaller than a man sits there with its head down and its hands on the chains, going slowly back and forth, and all that
// is heard of it is the chain's hook turning on the bar. It lifts its head to whoever comes near and follows them with it, and lowers it again when they have gone.
//   swinger(g, x, y, z, yaw): the seat and whoever is on it, hung under the bar of a swing set standing there   swingerFrame(dt, t)
import * as THREE from 'three';
import { MODELS } from '../world/assets.js';
import { skyInfo } from '../world/sky.js';
import { hide } from '../game/hides.js';
import { G, P } from '../game/state.js';
import { A, post } from '../core/audio.js';
import { camera } from '../world/gfx.js';
import * as lamps from './lamps.js';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';

const V3 = THREE.Vector3, Qt = THREE.Quaternion, BAR = 2.52, SEAT = -2.02, SW = [], S = { fig: null, k: 0, on: 0, look: 0, a: 0, ph: 0, yaw: 0, pit: 0, creaks: 0, peak: 0.24 }, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const a1 = new V3(), a2 = new V3(), a3 = new V3(), q1 = new Qt(), q2 = new Qt(), q3 = new Qt();
const at = (b, o) => b.getWorldPosition(o);
// turn a bone, in the world, by q
function spin(b, q) { b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(q2); b.getWorldQuaternion(q3); b.quaternion.copy(q2.invert().multiply(q3.premultiply(q))); b.updateMatrixWorld(true); }
// a bone laid so that the next one lies from it along d
function lay(b, c, d) { at(b, a1); at(c, a2).sub(a1).normalize(); q1.setFromUnitVectors(a2, a3.copy(d).normalize()); spin(b, q1); }
// two bones reaching a point, the joint between them put toward the pole
function reach(b, m, e, to, pole) { const p = at(b, new V3()), l1 = at(m, new V3()).distanceTo(p), l2 = at(e, new V3()).distanceTo(at(m, new V3())), d = to.clone().sub(p), L = clamp(d.length(), 0.05, (l1 + l2) * 0.998); d.normalize(); const ca = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), s = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), j = p.clone().addScaledVector(d, l1 * ca).addScaledVector(s, l1 * Math.sqrt(Math.max(0, 1 - ca * ca))); lay(b, m, j.clone().sub(p)); lay(m, e, p.clone().addScaledVector(d, L).sub(j)); }
function sit(pv) { const src = MODELS.made_figure; if (!src) return null; const m = skClone(src), g = new THREE.Group(), K = 0.60; g.add(m); hide(m, 'figure'); const own = new Map(), eyes = []; m.traverse(c => { if (!c.isMesh) return; c.frustumCulled = false; c.castShadow = true; if (/eye/.test(c.material.name)) { eyes.push(c); c.visible = false; return; } if (!own.has(c.material)) { const o = c.material, k = o.clone(); k.onBeforeCompile = o.onBeforeCompile; k.customProgramCacheKey = o.customProgramCacheKey; k.color.setRGB(0.020, 0.020, 0.024); k.roughness = 0.5; k.envMapIntensity = 0.9; k.transparent = false; own.set(o, k); } c.material = own.get(c.material); }); m.scale.setScalar(K); pv.add(g);
  // it is set as it sits while everything over it stands straight and at nothing, then left so: only the head and the shins move afterwards
  const keep = pv.parent; keep.remove(pv); const r = pv.rotation.x; pv.rotation.x = 0; const po = pv.position.clone(); pv.position.set(0, 0, 0); pv.updateMatrixWorld(true);
  const b = n => m.getObjectByName(n), X = new V3(), side = s => s < 0 ? 'Right' : 'Left'; at(b('LeftArm'), X); X.sub(at(b('RightArm'), a1)); const fw = new V3().crossVectors(X.normalize(), new V3(0, 1, 0)).normalize(); g.rotation.y = -Math.atan2(fw.x, fw.z); g.updateMatrixWorld(true);
  { const h = at(b('Hips'), new V3()); g.position.set(-h.x, SEAT + 0.105 - h.y, -0.02 - h.z); g.updateMatrixWorld(true); } const L = s => at(b(side(s) + 'Arm'), new V3()).x > 0 ? 1 : -1;
  lay(b('Hips'), b('Spine'), new V3(0, 1, -0.10)); lay(b('Spine'), b('Chest'), new V3(0, 1, 0.10)); lay(b('Chest'), b('Neck'), new V3(0, 1, 0.34)); lay(b('Neck'), b('Head'), new V3(0, 1, 0.85));
  for (const s of [-1, 1]) { const n = side(s), sx = L(s); lay(b(n + 'UpLeg'), b(n + 'Leg'), new V3(sx * 0.10, -0.10, 1)); lay(b(n + 'Leg'), b(n + 'Foot'), new V3(-sx * 0.05, -1, 0.10));
    // the hands: closed round the chains a little over the shoulder, elbows out and down
    const hold = new V3(sx * 0.231, SEAT + 0.66, 0.0), hd = b(n + 'Hand'), palm = hold.clone().add(new V3(sx * 0.016, -0.035, -0.040)); reach(b(n + 'Arm'), b(n + 'ForeArm'), hd, palm, new V3(sx * 0.8, -1, -0.45));
    const mid = b(n + 'HandMiddle1'), ix = b(n + 'HandIndex1'), pk = b(n + 'HandPinky1'); if (mid && ix && pk) { lay(hd, mid, new V3(-sx * 0.10, 0.30, 1)); // the knuckles forward past the chain, the first finger uppermost, the palm to the chain
      const up = at(ix, new V3()).sub(at(pk, new V3())), ax = at(mid, new V3()).sub(at(hd, new V3())).normalize(), want = new V3(0, 1, 0); up.addScaledVector(ax, -up.dot(ax)).normalize(); want.addScaledVector(ax, -want.dot(ax)).normalize(); q1.setFromAxisAngle(ax, Math.atan2(a1.crossVectors(up, want).dot(ax), up.dot(want))); spin(hd, q1);
      const bend = new V3(0, 1, 0), dir = -sx, curl = (bn, k) => { if (bn) { q1.setFromAxisAngle(bend, dir * k); spin(bn, q1); } }; for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (const [j, k] of [[1, 1.15], [2, 1.45], [3, 0.9]]) curl(b(n + 'Hand' + f + j), k); for (const [j, k] of [[1, 0.35], [2, 0.6], [3, 0.5]]) curl(b(n + 'HandThumb' + j), k); } }
  const F = { m, g, eyes, neck: b('Neck'), head: b('Head'), legs: [-1, 1].map(s => b(side(s) + 'Leg')), hang: null }; F.n0 = F.neck.quaternion.clone(); F.h0 = F.head.quaternion.clone(); F.l0 = F.legs.map(q => q.quaternion.clone());
  // the head's own way of facing, in its own terms: level and straight ahead
  F.face = F.head.getWorldQuaternion(new Qt()).invert(); F.rest = F.head.getWorldQuaternion(new Qt()); keep.add(pv); pv.position.copy(po); pv.rotation.x = r; pv.updateMatrixWorld(true); lamps.litAll(g); g.visible = false; return F; }
function swinger(g, x, y, z, yaw, seat, haunt) { const base = new THREE.Group(), pv = new THREE.Group(); base.position.set(x, y, z); base.rotation.y = yaw; pv.position.set(0.72, BAR, 0); pv.add(seat); base.add(pv); g.add(base); const s = { base, pv, a: 0, ph: x, x, y, z, haunt, dir: 0, side: 0 }; SW.push(s); if (haunt) S.s = s; return s; }
// the hook turning on the bar: a dry rising chirp that catches, and a link or two settling. Forward it is a little higher than back
const deep = (t, m) => post({ type: 'at', t, m: Object.assign({ type: 'deep' }, m) });
function creak(p, way, k) { const t = A.ac.currentTime + 0.02, T = 0.34 + Math.random() * 0.16, f0 = (way > 0 ? 940 : 700) * (0.97 + Math.random() * 0.06), n = Math.round(T / 0.022); S.creaks++; deep(t, { op: 'on', kind: 'fm', id: 'swcreak', hz: f0, vel: 0.6, pos: p, rf: 5, g: 0.0004, dur: T, p: { algo: 0, level1: 112, level2: 88, ratio2: 2.76, level3: 0, level4: 0, feedbk: 30, atk: 12, sus: 124, rel: 14, cut: 104, res: 30 } });
  for (let i = 1; i <= n; i++) { const u = i / n; deep(t + u * T, { op: 'set', id: 'swcreak', hz: f0 * (1 + 0.20 * u + 0.05 * Math.sin(i * 2.3)) * (0.985 + Math.random() * 0.03), g: 0.013 * k * Math.sin(u * Math.PI) * (Math.random() < 0.3 ? 0.12 : 0.55 + Math.random() * 0.6) }); }
  for (let i = 0; i < 2; i++) post({ type: 'at', t: t + T * (0.7 + 0.35 * i) + Math.random() * 0.05, m: { type: 'strike', key: 'swlink', d: { mat: 'chain', size: 0.12, p, rf: 4 }, vel: 0.035 * k * (0.6 + Math.random() * 0.6), hard: 0.6 } }); }
function swingerFrame(dt, t) { const night = skyInfo.night > 0.45 || !!S.day; for (const s of SW) { const d = Math.hypot(P.x - s.x, P.z - s.z); if (d > 170) continue;
    if (!s.haunt) { s.a = 0.02 * Math.sin(t * 1.9 + s.ph) + 0.012 * Math.sin(t * 0.7 + s.ph); s.pv.rotation.x = s.a; continue; }
    if (night && !S.fig && d < 150 && MODELS.made_figure) S.fig = sit(s.pv);
    // it comes and goes only when it is not being watched
    if (S.fig && S.on !== (night ? 1 : 0)) { a1.set(s.x, s.y + 1, s.z).sub(camera.position); const away = a1.dot(camera.getWorldDirection(a2)) < 0.2 * a1.length(); if (away || d > 60 || S.force) { S.on = night ? 1 : 0; S.fig.g.visible = !!S.on; } }
    S.k += ((S.on ? 1 : 0) - S.k) * Math.min(1, dt * 0.35); S.ph += dt * 2.2; const amp = 0.02 + S.peak * S.k, a0 = s.a; s.a = amp * Math.sin(S.ph) + 0.015 * (1 - S.k) * Math.sin(t * 1.3); s.pv.rotation.x = s.a; const v = (s.a - a0) / Math.max(dt, 1e-3), sg = v > 0 ? 1 : -1;
    // it creaks as it gathers way out of each end
    if (sg !== s.dir) { s.dir = sg; s.due = 0.16; } if (s.due > 0) { s.due -= dt; if (s.due <= 0 && S.on && S.k > 0.25 && d < 60 && A.ready) creak([s.x, s.y + BAR, s.z], sg, S.k); }
    if (!S.on || d > 90) continue; const F = S.fig;
    // near, it looks: slowly up, and round as far as a neck goes; the shins go out as it swings forward and under it as it goes back
    S.look += ((S.look ? d < 9.5 : d < 7.5) ? 1 : 0) === 1 ? Math.min(1 - S.look, dt * 0.55) : -Math.min(S.look, dt * 0.4); const u = S.look * S.look * (3 - 2 * S.look); F.neck.quaternion.copy(F.n0); F.head.quaternion.copy(F.h0); s.pv.updateMatrixWorld(true);
    F.legs.forEach((l, i) => { l.quaternion.copy(F.l0[i]); s.base.getWorldQuaternion(q3); a3.set(1, 0, 0).applyQuaternion(q3); q1.setFromAxisAngle(a3, -0.10 + 0.42 * Math.sin(S.ph - 0.5 - i * 0.12) * S.k); spin(l, q1); });
    { a1.set(0, 0, 0); F.head.getWorldPosition(a1); a2.copy(camera.position).sub(a1); s.base.getWorldQuaternion(q3); a2.applyQuaternion(q3.invert()); const y = clamp(Math.atan2(a2.x, a2.z), -1.25, 1.25), p = clamp(Math.atan2(a2.y, Math.hypot(a2.x, a2.z)), -0.5, 0.6); S.yaw += (y - S.yaw) * Math.min(1, dt * 1.6); S.pit += (p - S.pit) * Math.min(1, dt * 1.6);
      s.base.getWorldQuaternion(q3); a3.set(1, 0, 0).applyQuaternion(q3); q1.setFromAxisAngle(a3, -0.42 * u); spin(F.neck, q1); // up off its chest
      // then the head to face the walker: from hanging to looking, by the shortest way
      const w = F.head.getWorldQuaternion(new Qt()), up = s.base.getWorldQuaternion(new Qt()).multiply(new Qt().setFromEuler(new THREE.Euler(-S.pit, S.yaw, 0, 'YXZ'))).multiply(F.level || (F.level = level(F, s))); w.slerp(up, u); F.head.parent.getWorldQuaternion(q2); F.head.quaternion.copy(q2.invert().multiply(w)); } } }
// how the head bone is turned when it looks straight ahead: as it hangs, lifted by as much as the neck was bent over
function level(F) { const q = F.rest.clone(); return new Qt().setFromAxisAngle(new V3(1, 0, 0), -(F.bow === undefined ? 0.70 : F.bow)).multiply(q); }
export { swinger, swingerFrame, S as SWINGER };
