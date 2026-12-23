// The walker's hands on a machine seen close. Whoever draws the machine says what is being touched, where and how (a point on it, and a kind of touch), and which hand; the hand goes there,
// does it, stays a moment in case there is more, and goes back to rest at the near edge. The tip of the finger is brought to the very point: where it is now is measured on the hand's own
// bones each frame and what is left over is taken up, whatever the fingers are doing meanwhile.
// kinds: press (one finger), pad (the same, looser), turn (thumb and finger round a knob; `a` is how far it is turned), fader (thumb and finger on a cap), pinch (holding something small:
// hold() hangs a thing there), pen (an iron, a brush), type (the fingers over keys), flat (the palm laid down)
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { makeHand } from './handrig.js';

const V3 = THREE.Vector3, Qn = THREE.Quaternion, X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), _a = new V3(), _b = new V3(), _w = new V3(), _e = new V3(), _c = new V3(), _d = new V3(), _t = new V3(), _q = new Qn(), _r = new Qn();
// each kind: the shape of the hand (from, to, how much), how far the fingers tip down into it (up: how far the hand is raised before a machine that stands), how it is turned inward and rolled, and where it touches: f the first finger's end, p between thumb and finger, m the middle fingers' ends, h the wrist
const KIND = {
  press: { s: ['point', 'rest', 0.18], dig: 0.62, yaw: 0.34, roll: 0.12, at: 'f' }, pad: { s: ['point', 'rest', 0.4], dig: 0.72, yaw: 0.26, roll: 0.05, at: 'f' },
  turn: { s: ['pinch', 'wide', 0], dig: -0.02, yaw: 0.3, roll: 0.12, at: 'p', up: 1.0 }, fader: { s: ['pinch', 'rest', 0.12], dig: 0.0, yaw: 0.22, roll: 0.12, at: 'p', up: 0.9 }, pinch: { s: ['pinch', 'wide', 0], dig: 0.05, yaw: 0.4, roll: 0.25, at: 'p', up: 0.75 },
  pen: { s: ['pinch', 'nail', 0.25], dig: 0.1, yaw: 0.55, roll: -0.35, at: 'p' }, type: { s: ['rest', 'cup', 0.4], dig: 0.42, yaw: 0.12, roll: 0.04, at: 'm' }, flat: { s: ['flat', 'open', 0.3], dig: 0.12, yaw: 0.2, roll: 0, at: 'h' }, rest: { s: ['rest', 'cup', 0.3], dig: 0.3, yaw: 0.35, roll: 0.05, at: 'm' } };
let TIPS = null;
// where the ends of the fingers are, in the last bone of each: found once from the skin itself
function tips(h) { if (TIPS) return; const m = h.mesh, g = m.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, names = m.skeleton.bones.map(b => b.name), v = new V3(); TIPS = {}; for (const n of ['f0_3', 'f1_3', 'f2_3', 'f3_3', 't_2']) { const i = names.indexOf(n), inv = m.skeleton.boneInverses[i], at = new V3(0, 0.02, 0); let best = 0; for (let k = 0; k < p.count; k += 2) { let w = 0; for (let j = 0; j < 4; j++) if (si.getComponent(k, j) === i) w += sw.getComponent(k, j); if (w < 0.75) continue; v.fromBufferAttribute(p, k).applyMatrix4(m.bindMatrix).applyMatrix4(inv); const l = v.length(); if (l > best) { best = l; at.copy(v); } } TIPS[n] = at.multiplyScalar(0.93); } }
function contact(h, at, out) { const B = h.B, p = (n, v) => v.copy(TIPS[n]).applyMatrix4(B[n].matrixWorld); if (at === 'f') return p('f0_3', out); if (at === 'p') return p('f0_3', out).add(p('t_2', _t)).multiplyScalar(0.5); if (at === 'm') return p('f1_3', out).add(p('f2_3', _t)).multiplyScalar(0.5); return B.hand.getWorldPosition(out); }

// scene: where they are put (a scene, or a group whose z is out of the machine's front). o.s: how many of the machine's units a metre is. o.flat: the machine lies on its back and is played from above; otherwise it stands and is reached for.
// o.rest: where each hand rests, the right first; o.elbow: where the arms come from; both in the machine's units
function onHands(scene, o) { const hands = [makeHand(1), makeHand(-1)]; if (!hands[0]) return null; const W = new THREE.Group(); W.scale.setScalar(o.s || 1); if (o.flat) W.rotation.x = Math.PI / 2; scene.add(W); W.updateMatrix(); W.updateWorldMatrix(true, true); const own = W.matrix.clone().invert(), inv = new THREE.Matrix4(); tips(hands[0]);
  const local = (x, y, z, out) => out.set(x, y, z).applyMatrix4(own), N = o.flat ? Y : Z;
  const H = hands.map((h, i) => { W.add(h.g); h.mesh.castShadow = h.mesh.receiveShadow = true; const rest = local(...o.rest[i], new V3()); return { h, side: i ? -1 : 1, rest, elbow: local(...o.elbow[i], new V3()), p: rest.clone(), v: new V3(), goal: rest.clone(), q: new Qn(), off: new V3(0, -0.02, -0.16), tip: new V3(), kind: 'rest', on: 0, t: 9, a: 0, press: 0, pk: 0, open: 0, stay: 0.5, held: null, tap: 0, lock: false }; });
  const each = (which, f) => { for (const q of H) if (!which || (which === 'r') === (q.side > 0)) f(q); };
  const O = { W, H, idle: 0,
    // which: 'r', 'l', or null for whichever is nearer. m: a (how far a knob is turned, -1 to 1), r (how big what is held is, metres), press (1 while held down), hit (one quick blow), stay (how long it lingers), lock (stays until let go), yaw
    touch(which, kind, x, y, z, m) { m = m || {}; local(x, y, z || 0, _a); let i = which === 'r' ? 0 : which === 'l' ? 1 : -1; if (i < 0) { const d = H.map(q => Math.abs(_a.x - q.rest.x) - (q.on ? 0.02 : 0)); i = d[0] <= d[1] ? 0 : 1; const mine = H.findIndex(q => q.lock && q.kind === kind && q.goal.distanceTo(_a) < 0.04); if (mine >= 0) i = mine; else if (H[i].lock) i = 1 - i; } const q = H[i]; q.goal.copy(_a); q.kind = kind; q.on = 1; q.t = 0; q.a = m.a || 0; q.open = m.r ? clamp((m.r - 0.008) / 0.034, 0, 1) : 0; q.press = m.press || 0; q.stay = m.stay === undefined ? 0.55 : m.stay; q.lock = !!m.lock; q.yaw = m.yaw; if (m.hit) q.tap = 1; O.idle = 0; return i ? 'l' : 'r'; },
    // let go: the hand lingers, then goes back; or goes back at once
    off(which) { each(which, q => { q.press = 0; q.lock = false; q.t = 0; }); }, home(which) { each(which, q => { q.on = 0; q.press = 0; q.lock = false; }); },
    // something in the hand: hung where thumb and finger meet, in metres, its -z the way the fingers point
    hold(which, obj) { const q = H[which === 'l' ? 1 : 0]; if (q.held === obj) return; if (q.held) W.remove(q.held); q.held = obj || null; if (obj) W.add(obj); },
    busy: () => H.some(q => q.on), show(b) { W.visible = b; },
    update(dt, t) { if (!W.visible) return; const d = Math.min(dt, 0.033), k = r => 1 - Math.exp(-dt * r); O.idle += dt; W.updateWorldMatrix(true, false); inv.copy(W.matrixWorld).invert(); for (const q of H) { if (q.on && !q.press && !q.lock) { q.t += dt; if (q.t > q.stay) q.on = 0; }
        const at = q.on ? q.goal : q.rest, K = KIND[q.on ? q.kind : 'rest'] || KIND.press, h = q.h, far = q.p.distanceTo(at), f = K.at === 'f'; q.tap *= Math.exp(-dt * 14); q.pk += ((q.on && q.press ? 1 : 0) - q.pk) * k(34);
        // the finger comes down from a little over the place, and lifts between one place and the next
        _a.copy(at).addScaledVector(N, q.on ? clamp(far * 0.3, 0, 0.03) + (f ? 0.013 * (1 - Math.max(q.pk, q.tap)) : 0) : 0.003 * Math.sin(t * 1.3 + q.side));
        const w = q.on ? 30 : 9; for (let n = 0; n < 4; n++) { q.v.addScaledVector(_b.copy(_a).sub(q.p).multiplyScalar(w * w).addScaledVector(q.v, -1.9 * w), d / 4); q.p.addScaledVector(q.v, d / 4); }   // in quarter steps: a slow machine's long frame would throw a stiff spring about
        // which way the hand faces: fingers away from the walker, tipped into what it touches, turned in from its own side; round a knob it turns with it
        const yaw = (q.on && q.yaw !== undefined ? q.yaw : K.yaw) * q.side, tw = q.on && q.kind === 'turn' ? q.a * 0.62 : 0; if (o.flat) _q.setFromAxisAngle(Y, yaw - tw).multiply(_r.setFromAxisAngle(X, -K.dig)).multiply(_r.setFromAxisAngle(Z, -K.roll * q.side)); else _q.setFromAxisAngle(Z, -tw).multiply(_r.setFromAxisAngle(Y, yaw * 0.8)).multiply(_r.setFromAxisAngle(X, K.up === undefined ? 0.1 : K.up)).multiply(_r.setFromAxisAngle(Z, -K.roll * q.side)); q.q.slerp(_q, k(q.on ? 22 : 8));
        h.set(K.s[0], K.s[1], q.kind === 'turn' || q.kind === 'pinch' ? q.open * 0.8 : K.s[2]); _w.copy(q.off).applyQuaternion(q.q).negate().add(q.p); _e.copy(q.elbow).addScaledVector(_b.copy(q.p).sub(q.rest), 0.45); h.aim(_w, q.q, _e); h.update(dt, t + q.side);
        // where the touch really is, and what is left over
        h.g.updateMatrixWorld(true); contact(h, K.at, _c).applyMatrix4(inv); q.tip.copy(_c); _d.copy(_c).sub(_w).applyQuaternion(_r.copy(q.q).invert()); q.off.lerp(_d, k(30)); if (q.held) { q.held.position.copy(_c); q.held.quaternion.copy(h.q); } } } };
  for (const q of H) q.q.setFromAxisAngle(Y, KIND.rest.yaw * q.side); for (let i = 0; i < 24; i++) O.update(0.03, i * 0.03); return O; }
export { onHands, KIND as TOUCH };

// The same hands out in the world, for a thing done where one stands rather than on a machine one has sat down at (a tape put into the television). They come from below the eye, whichever way
// the walker faces; while they are at it the arm that is usually seen (arm.js) keeps out of the way, by G.handsBusy.
const RS = [new V3(0.3, -0.62, -0.22), new V3(-0.3, -0.62, -0.22)], EL = [new V3(0.4, -0.66, 0.2), new V3(-0.36, -0.66, 0.2)];
function worldHands(parent, camera) { let yaw = null, H = null; const O = { on: false, get h() { return H; },
  touch(which, kind, p, m) { if (!H) { yaw = new THREE.Group(); parent.add(yaw); H = onHands(yaw, { s: 1, flat: false, rest: [[0.3, 0.6, 0.5], [-0.3, 0.6, 0.5]], elbow: [[0.4, 0.5, 0.8], [-0.4, 0.5, 0.8]] }); if (!H) { O.dead = 1; return; } H.show(false); } if (O.dead) return;
    camera.getWorldDirection(_t); yaw.rotation.y = Math.atan2(-_t.x, -_t.z); parent.worldToLocal(yaw.position.copy(p)); yaw.updateWorldMatrix(true, true); for (const q of H.H) { const i = q.side > 0 ? 0 : 1; q.rest.copy(H.W.worldToLocal(camera.localToWorld(_t.copy(RS[i])))); q.elbow.copy(H.W.worldToLocal(camera.localToWorld(_t.copy(EL[i])))); if (!O.on) { q.p.copy(q.rest); q.v.set(0, 0, 0); } } O.on = true; H.show(true);
    H.touch(which, kind, 0, 0, 0, m); },
  off() { if (H) H.off(); }, update(dt, t) { if (!O.on || !H) return; H.update(dt, t); if (!H.busy() && H.H.every(q => q.p.distanceTo(q.rest) < 0.12)) { O.on = false; H.show(false); } } }; return O; }
export { worldHands };
