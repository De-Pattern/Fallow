// The two microphones on a lead (6 and 7), plugged into the recorder. 6: the copper disc, pressed onto what is looked at; it stays there while the hands strike, scrape, bow and blow.
// 7: the hydrophone, let down into any water looked at; the wheel lowers and raises it. While one is out it is what the recorder hears (src/probe.js), and what you hear.
import * as THREE from 'three';
import { scene, camera } from '../world/gfx.js';
import { G, P, say } from './state.js';
import { post } from '../core/audio.js';
import { Q } from '../core/quality.js';
import { HOOKS } from './input.js';
import { wx as WX } from './weather.js';
import { R as REC, floorAt } from './recorder.js';
import { ARM, armDo, lookAt } from './arm.js';
import { placeOn } from './grasp.js';
import { rillAt } from './field.js';
import { groundH, waterAt, NMID, QPOOL, SITES, MERE, SEA_Y, region } from '../world/land.js';
import { drop, splash } from '../world/ripples.js';
import { makeDisc, makeHydro, makePlug, Lead, DISC, HYDRO } from '../world/micbits.js';

const V3 = THREE.Vector3, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const MC = { out: 0, st: 'away', o: null, w: null, t: 0, depth: 0, p: new V3(), q: new THREE.Quaternion(), swing: new V3(), n: 0, log: [] };   // st: away, hand, going, on (the disc on a thing, or the hydrophone in water), back
let disc = null, hydro = null, plug = null, lead = null, dwell = 0, sendT = 0, wet = 0, ringT = 0, seen = null;
const A0 = new V3(), dA = new V3(), B0 = new V3(), dB = new V3(), v1 = new V3(), v2 = new V3(), v3 = new V3(), from = new V3(), q1 = new THREE.Quaternion(), qf = new THREE.Quaternion(), m4 = new THREE.Matrix4(), Z = new V3(0, 0, 1), local = new V3(), lq = new THREE.Quaternion();
function make() { if (disc) return; disc = makeDisc(); hydro = makeHydro(); plug = makePlug(); lead = new Lead(Q.phone); disc.visible = hydro.visible = lead.mesh.visible = false; scene.add(disc, hydro, lead.mesh); REC.dev.add(plug); plug.position.set(-0.016, -0.001, 0.08); plug.visible = false; }
const holder = o => o && (o.mesh || o.g) && (o.mesh || o.g).isObject3D ? o.mesh || o.g : null;
const solid = o => o && o.pos && !o.water && !o.knob && !o.jack && !o.speaker && !o.deck && !o.table && !o.bench && !o.studio && !o.sleep && !o.cassette;
// the water looked at: the first place along the line of sight that is under some water's level. [point, level, ground, kind, name, flow]
const eyeW = new V3(), dirW = new V3(); let ww = null, wt = 0;
function waterLooked() { const now = performance.now(); if (now - wt < 150) return ww; wt = now; ww = null; const o = G.target; eyeW.copy(camera.position); dirW.copy(G.lookDir || camera.getWorldDirection(v1)); if (dirW.y > -0.05) return null;
  for (let s = 0.5; s < 6; s += 0.12) { const x = eyeW.x + dirW.x * s, y = eyeW.y + dirW.y * s, z = eyeW.z + dirW.z * s, g = groundH(x, z), l = waterAt(x, z, g); if (l !== null && y <= l) { const k = z < NMID ? 'pale' : region(x, z) === 'sea' ? 'sea' : l === QPOOL.y ? 'quarry' : l === MERE.y ? 'mere' : 'pond'; return ww = l - g < 0.12 ? null : { x, z, y: l, g, kind: k, name: { pale: 'the north water', sea: 'the sea', quarry: 'the quarry pool', mere: 'the mere', pond: 'the pond' }[k], flow: k === 'sea' ? 1 : 0.6 }; }
    const r = rillAt(x, z); if (r && y <= r.y + 0.03) return ww = { x, z, y: r.y + 0.02, g: r.y - 0.12, kind: 'rill', name: 'the rill', flow: 0.6 + 0.8 * (r.run || 0) }; if (y < g - 0.6 && !(o && o.water)) break; }
  // water that is not the country's own: a font, a fountain, a pool in a cave
  if (o && o.water && o.pos) { const s = (o.pos.y - eyeW.y) / dirW.y; if (s > 0.2 && s < 6) { const x = eyeW.x + dirW.x * s, z = eyeW.z + dirW.z * s, cave = /pool/.test(o.name) || /cave/.test(o.isle || ''); if (Math.hypot(x - o.pos.x, z - o.pos.z) < (o.r || 1) * 1.3) return ww = { x, z, y: o.pos.y, g: o.pos.y - (cave ? 1.1 : 0.32), kind: cave ? 'quarry' : 'basin', name: o.name, flow: /fountain/.test(o.name) ? 0.8 : 0.4, o }; } }
  return null; }
const wx = () => ({ rain: !MC.w || MC.w.o || MC.w.kind === 'pale' ? 0 : clamp(WX.rain || 0, 0, 1), day: 1 - (G.night || 0) });
const tell = x => post(Object.assign({ type: 'probe', op: 'set', kind: MC.out }, x));
function go(st) { MC.st = st; MC.t = 0; MC.log.push(st); if (MC.log.length > 40) MC.log.shift(); }
function take(k) { make(); if (!REC.held && !(REC.at && Math.hypot(REC.at.x - P.x, REC.at.z - P.z) < 3)) { say('It plugs into the recorder, and the recorder is where you left it.'); return; } MC.out = k; MC.o = MC.w = null; MC.n++; wet = 0; hydro.userData.wet(0); lead.fresh = 1; disc.visible = k === 1; hydro.visible = k === 2; lead.mesh.visible = plug.visible = true; dwell = 0; handP(MC.p, MC.q); go('hand'); tell({ key: '', p: MC.p.toArray(), kind: k === 1 ? 1 : 0 }); G.micName = k === 1 ? 'CONTACT' : 'HYDRO'; }
function away() { if (!MC.out) return; from.copy(MC.p); qf.copy(MC.q); if (MC.st === 'on' && MC.out === 2) { drop(MC.w.x, MC.w.y, MC.w.z, 0.7, 0.6); splash(MC.w.x, MC.w.y, MC.w.z, 0.2); } tell({ kind: 0 }); G.micName = null; MC.o = MC.w = null; go('back'); }
// where it is held when it is in the hand: at the finger ends, its face to the eye
function handP(p, q) { p.copy(ARM.tip); if (p.distanceTo(camera.position) > 1.1 || !ARM.real) { p.set(0.1, -0.13, -0.42).applyMatrix4(camera.matrixWorld); } if (MC.out === 1) { q.copy(camera.quaternion).multiply(q1.setFromEuler(new THREE.Euler(-0.42, 0.34, 0.28))); p.addScaledVector(v1.set(0, 0.012, 0).applyQuaternion(q), 1); } else { p.y -= 0.07; q.setFromAxisAngle(v1.set(0, 1, 0), P.yaw); } }
// the disc's place on a thing: flat against it where it is looked at, its lead running down off it. Kept in the thing's own space, so that it goes with what swings
function seat(o, h) { const n = v1.copy(h.n).normalize(), dn = v2.set(0, 1, 0); if (Math.abs(n.y) > 0.93) dn.copy(camera.position).sub(h.p).setY(0).negate(); dn.addScaledVector(n, -dn.dot(n)).normalize(); v3.crossVectors(dn, n).normalize(); m4.makeBasis(v3, dn, n); q1.setFromRotationMatrix(m4); const m = holder(o); from.copy(MC.p); qf.copy(MC.q); if (m) { m.updateWorldMatrix(true, false); local.copy(h.p).addScaledVector(n, 0.0004); m.worldToLocal(local); m.getWorldQuaternion(lq).invert().multiply(q1); } else { local.copy(h.p); lq.copy(q1); } }
function seated(p, q) { const m = holder(MC.o); if (m) { m.updateWorldMatrix(true, false); p.copy(local).applyMatrix4(m.matrixWorld); m.getWorldQuaternion(q).multiply(lq); } else { p.copy(local); q.copy(lq); } }
const surf = o => { const h = G.hitAt; return h && h.o === o && h.ok ? h : null; };
function put(o) { const h = surf(o); if (!h) return false; seat(o, h); MC.o = o; const uv = placeOn(o) || [0.4, 0.3]; MC.uv = uv; go('going'); return true; }
function letDown(w) { MC.w = w; from.copy(MC.p); MC.max = Math.max(0.08, w.y - w.g - 0.06); MC.depth = Math.min(MC.max, Math.max(0.12, MC.max * 0.55)); MC.d = 0; go('going'); armDo('lay', 0.8); }
HOOKS.key.push(e => { if (G.photo || G.rapt || !(e.code === 'Digit6' || e.code === 'Digit7')) return false; const k = e.code === 'Digit6' ? 1 : 2; if (G.keysMode) return false; if (MC.out === k && MC.st !== 'back') { away(); return true; } if (G.under) return true; if (MC.out) { away(); finish(); } const o = G.target, w = k === 2 ? waterLooked() : null; take(k); if (MC.out && k === 1 && solid(o)) dwell = 0.3; if (MC.out && k === 2 && w) seen = w; return true; });
if (typeof addEventListener !== 'undefined') addEventListener('wheel', e => { if (MC.out !== 2 || MC.st !== 'on' || G.panel || G.photo || G.blowing || (G.BOW && G.BOW.on) || !G.started) return; MC.depth = clamp(MC.depth + Math.sign(e.deltaY) * Math.max(0.05, MC.max * 0.07), Math.min(0.08, MC.max), MC.max); post({ type: 'probe', op: 'move', amt: 0.25 }); sendT = 0; e.stopImmediatePropagation(); }, { capture: true, passive: true });
function finish() { MC.out = 0; MC.st = 'away'; disc.visible = hydro.visible = lead.mesh.visible = plug.visible = false; }

const ease = x => x * x * (3 - 2 * x);
function updateMics(dt) { G.micHand = 0; if (!MC.out) return; const o = G.target; MC.t += dt; if (G.under && MC.st !== 'back') away(); const obj = MC.out === 1 ? disc : hydro, sameArm = !G.tool && !G.hand && !G.heldPart && !G.carryB;
  if (MC.st === 'hand') { G.micHand = sameArm ? MC.out : 0; handP(v3, q1); MC.p.lerp(v3, 1 - Math.exp(-dt * 24)); if (MC.p.distanceTo(v3) > 0.4) MC.p.copy(v3); MC.q.slerp(q1, 1 - Math.exp(-dt * 18));
    if (MC.out === 1) { if (solid(o) && !G.panel && !ARM.rmb) { dwell += dt; if (dwell > 0.32) { if (sameArm && ARM.act === 'idle') armDo('press', 1.15); if (!surf(o)) lookAt(o); if (put(o)) dwell = 0; else dwell = 0.1; } } else dwell = 0; }
    else { if (seen && MC.t > 0.45) { letDown(seen); seen = null; } } }
  else if (MC.st === 'going') { if (MC.out === 1) { const k = ease(clamp(MC.t / 0.34, 0, 1)); seated(v3, q1); MC.p.lerpVectors(from, v3, k); MC.q.slerpQuaternions(qf, q1, k); if (MC.t >= 0.34) { go('on'); const ob = MC.o; tell({ key: ob.id || ob.name, p: MC.p.toArray(), c: [ob.pos.x, ob.pos.y, ob.pos.z], u: MC.uv[0], v: MC.uv[1], size: ob.size || (ob.d && ob.d.size) || 1, hard: /stone|glass|metal|iron|pipe|drum|clay/.test((ob.d && ob.d.mat) || ob.mat || '') ? 0.9 : 0.35 }); } }
    else { const w = MC.w, T = 0.5 + 0.05 * from.distanceTo(v3.set(w.x, w.y, w.z)), k = clamp(MC.t / T, 0, 1); MC.p.set(from.x + (w.x - from.x) * k, from.y + (w.y + HYDRO.len - from.y) * k * k + 0.35 * k * (1 - k), from.z + (w.z - from.z) * k); if (k >= 1) { go('on'); splash(w.x, w.y, w.z, 0.5, 1); for (let i = 0; i < 3; i++) drop(w.x, w.y, w.z, 1.1 - i * 0.2, 0.9 - i * 0.2, i * 0.16); post({ type: 'water', p: [w.x, w.y, w.z], vel: 0.42, cup: 0.8, depth: 0.7 }); tell({ p: [w.x, w.y - MC.depth, w.z], y: w.y, depth: MC.depth, water: w.kind, flow: w.flow, ...wx() }); wet = 1; hydro.userData.wet(1); } } }
  else if (MC.st === 'on') { if (MC.out === 1) { seated(MC.p, MC.q); const far = MC.p.distanceTo(camera.position), gone = !MC.o || (holder(MC.o) && !holder(MC.o).parent) || MC.o.gone; if (solid(o) && o !== MC.o && !ARM.rmb && !G.blowing && !G.panel) dwell += dt; else dwell = 0; if (gone || far > 4.6 || dwell > 0.55) { tell({ key: '', p: MC.p.toArray() }); MC.o = null; dwell = dwell > 0.55 ? 0.2 : 0; go('hand'); } else if ((sendT -= dt) < 0) { sendT = 0.5; if (MC.lp && MC.lp.distanceTo(MC.p) > 0.05) post({ type: 'probe', op: 'move', amt: 0.3 }); MC.lp = (MC.lp || new V3()).copy(MC.p); } }
    else { const w = MC.w; MC.d += (MC.depth - MC.d) * (1 - Math.exp(-dt / 0.7)); const t = performance.now() / 1000, sw = 0.02 + 0.05 * w.flow; MC.p.set(w.x + Math.sin(t * 0.9) * sw * MC.d, w.y - MC.d + HYDRO.len * 0.5, w.z + Math.cos(t * 0.7) * sw * MC.d); if ((sendT -= dt) < 0) { sendT = 0.4; post(Object.assign({ type: 'probe', op: 'depth', depth: MC.depth }, wx())); } if ((ringT -= dt) < 0) { ringT = 1.4 + Math.random() * 1.8; drop(w.x, w.y, w.z, 0.35, 0.22); } if (Math.hypot(w.x - camera.position.x, w.z - camera.position.z) > 7.5) { say('The lead is at its end: the hydrophone comes up.'); away(); } } }
  else if (MC.st === 'back') { const k = ease(clamp(MC.t / 0.42, 0, 1)); jack(); MC.p.lerpVectors(from, A0, k); MC.p.y += 0.12 * Math.sin(k * Math.PI); if (MC.t >= 0.42) { finish(); return; } }
  if (MC.out === 2) { // it hangs from its lead, and swings when the hand moves
    v3.copy(MC.p).sub(MC.lastP || MC.p).multiplyScalar(MC.st === 'hand' ? 5 : 1.2); MC.swing.x += (-v3.x * 6 - MC.swing.x * 34) * Math.min(dt, 0.033); MC.swing.z += (-v3.z * 6 - MC.swing.z * 34) * Math.min(dt, 0.033); MC.ang = MC.ang || new V3(); MC.ang.addScaledVector(MC.swing, Math.min(dt, 0.033) * 10).multiplyScalar(1 - 3 * Math.min(dt, 0.033)); MC.ang.clampLength(0, 0.6); MC.q.setFromEuler(new THREE.Euler(MC.ang.z, P.yaw, -MC.ang.x)); if (MC.st !== 'on' && wet > 0) { wet -= dt / 9; hydro.userData.wet(Math.max(0, wet)); } }
  MC.lastP = (MC.lastP || new V3()).copy(MC.p); obj.position.copy(MC.p); obj.quaternion.copy(MC.q); jack(); if (MC.out === 1) { B0.copy(DISC.tail).applyQuaternion(MC.q).add(MC.p); dB.set(0, -1, 0).applyQuaternion(MC.q); } else { B0.copy(MC.p); dB.set(0, 1, 0).applyQuaternion(MC.q); }
  const d = A0.distanceTo(B0), len = MC.st === 'back' ? d * 1.02 : MC.st === 'hand' ? d + 0.32 : MC.out === 2 ? d * 1.015 + 0.03 : d * 1.07 + 0.16; const fl = MC.out === 2 && MC.st !== 'hand' ? () => -1e9 : floorAt; plug.visible = lead.mesh.visible = !G.photo || MC.st === 'on'; lead.step(dt, A0, dA, B0, dB, len, fl); }
function jack() { plug.updateWorldMatrix(true, false); A0.set(0, 0, 0.0255).applyMatrix4(plug.matrixWorld); plug.getWorldQuaternion(q1); dA.copy(Z).applyQuaternion(q1); }
// what is offered, and what it is doing. It stands with the other options
function micPrompt() { if (G.panel || G.under || G.keysMode) return ''; if (MC.out && MC.st !== 'back') { if (MC.out === 1) return MC.o ? 'contact mic on the ' + MC.o.name.replace(/^(the|an?) /, '') + ': play it, it hears the inside   [6] put it away' : 'contact mic in hand: look at a thing close by   [6] put it away'; return MC.w ? 'hydrophone in ' + (/^(the|an?) /.test(MC.w.name) ? '' : 'the ') + MC.w.name + ', ' + MC.depth.toFixed(1).padStart(4) + ' m down   wheel: deeper, shallower   [7] pull it up' : (waterLooked() ? '[7] put it away   [E] let it down here' : 'hydrophone in hand: look at some water   [7] put it away'); }
  const a = []; if (solid(G.target)) a.push('[6] contact mic'); if (waterLooked()) a.push('[7] hydrophone'); return a.join('   '); }
HOOKS.key.push(e => { if (MC.out !== 2 || MC.st !== 'hand' || G.panel) return false; if (e.code !== 'KeyE') return false; const w = waterLooked(); if (!w) return false; letDown(w); return true; });
G.micPrompt = micPrompt;
export { MC as MICS, updateMics, micPrompt, waterLooked };
