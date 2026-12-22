// M17: the right arm. The left hand holds the recorder; this is the one that does things, and it is seen doing them: it goes out to what you
// are looking at and strikes it, takes it and puts it away, rubs it as your mouse moves, draws a bow, cups at the mouth to blow, throws,
// slaps and scoops and plunges in water, turns a knob, ties a rope, lays a leaf or a stone. For now it does what the keys and the mouse
// have already decided; it is built so that later the arm itself can be what is steered.
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { scene, camera } from '../world/gfx.js';
import { G, hasStick } from './state.js';
import { HOOKS } from './input.js';
import { loft } from './creature.js';
import { MODELS, lateModels } from '../world/assets.js';

const V3 = THREE.Vector3, glove = new THREE.MeshStandardMaterial({ color: 0x1f1d1b, roughness: 1, vertexColors: true }), sleeve = new THREE.MeshStandardMaterial({ color: 0x262a2b, roughness: 1, vertexColors: true }), woodM = new THREE.MeshStandardMaterial({ color: 0x4a3a28, roughness: 0.9 });
const arm = new THREE.Group(), hand = new THREE.Group(), fore = new THREE.Group(); arm.add(hand, fore); camera.add(arm); if (!camera.parent) scene.add(camera); arm.visible = false;
// the hand: fingers point away from you (-z), the back of it is up. A palm, four fingers of two joints, a thumb.
const C = 0xffffff, sk = (p, R, n, m) => { const o = new THREE.Mesh(loft(R, C, C, n || 8), m || glove); p.add(o); return o; };
{ const palm = new THREE.Group(); palm.rotation.y = Math.PI / 2; hand.add(palm); sk(palm, [[-0.005, 0, 0, 0.014, 0.03], [0.02, 0.002, 0, 0.017, 0.042], [0.06, 0.003, 0, 0.015, 0.045], [0.092, 0.001, 0, 0.011, 0.042], [0.1, 0, 0, 0.006, 0.036]], 10); }
const FING = []; for (let i = 0; i < 4; i++) { const x = -0.031 + i * 0.0205, L = [0.036, 0.042, 0.04, 0.03][i], k1 = new THREE.Group(); k1.position.set(x, 0, -0.098); hand.add(k1); const a = new THREE.Group(); a.rotation.y = Math.PI / 2; k1.add(a); sk(a, [[0, 0, 0, 0.0092, 0.0092], [L * 0.5, 0, 0, 0.0085, 0.0085], [L, 0, 0, 0.0078, 0.0078]], 7);
  const k2 = new THREE.Group(); k2.position.set(0, 0, -L); k1.add(k2); const b = new THREE.Group(); b.rotation.y = Math.PI / 2; k2.add(b); sk(b, [[0, 0, 0, 0.0078, 0.0078], [L * 0.45, 0, 0, 0.0072, 0.0072], [L * 0.85, 0, 0, 0.006, 0.006], [L * 0.92, 0, 0, 0.002, 0.002]], 7); FING.push([k1, k2, i]); }
const TH = (() => { const k1 = new THREE.Group(); k1.position.set(-0.044, -0.004, -0.03); k1.rotation.set(0, 0.9, 0); hand.add(k1); const a = new THREE.Group(); a.rotation.y = Math.PI / 2; k1.add(a); sk(a, [[0, 0, 0, 0.011, 0.011], [0.03, 0, 0, 0.0095, 0.0095]], 7); const k2 = new THREE.Group(); k2.position.set(0, 0, -0.03); k1.add(k2); const b = new THREE.Group(); b.rotation.y = Math.PI / 2; k2.add(b); sk(b, [[0, 0, 0, 0.0095, 0.0095], [0.026, 0, 0, 0.007, 0.007], [0.03, 0, 0, 0.002, 0.002]], 7); return [k1, k2]; })();
// the forearm: a sleeve from the wrist back to an elbow that stays out of sight
const foreM = (() => { const g = new THREE.Group(); g.rotation.y = -Math.PI / 2; fore.add(g); sk(g, [[0, 0, 0, 0.026, 0.03], [0.02, 0, 0, 0.034, 0.038], [0.2, 0, 0, 0.044, 0.046], [0.46, 0, 0, 0.052, 0.054]], 10, sleeve); return g; })();
// what it can be holding
const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.52, 7).rotateX(Math.PI / 2), woodM); stick.position.set(0, -0.024, -0.2); hand.add(stick);
const bow = new THREE.Group(); { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.62, 6).rotateZ(Math.PI / 2), woodM); st.position.y = 0.018; const hair = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.002, 0.006), new THREE.MeshStandardMaterial({ color: 0xcfc8b4, roughness: 0.8 })); bow.add(st, hair); bow.position.set(-0.22, -0.03, -0.05); hand.add(bow); }
// the bow that was made for it, when it has come: held at its heel, running away to the left, its hair a thing of its own
lateModels(id => { if (id !== 'bow' && id !== 'bow_hair') return; if (!bow.userData.made) { bow.userData.made = 1; bow.clear(); bow.position.set(0.03, -0.035, -0.055); bow.rotation.y = Math.PI; } const m = MODELS['made_' + id].clone(true); m.traverse(c => { if (c.isMesh) { c.castShadow = false; c.frustumCulled = false; } }); bow.add(m); });
const REST = new V3(0.3, -0.52, -0.3), HELD = new V3(0.25, -0.27, -0.44), ELBOW = new V3(0.42, -0.66, 0.12), MOUTH = new V3(0.07, -0.13, -0.2);
const AR = { act: 'idle', t: 0, dur: 0, pos: REST.clone(), rot: new THREE.Euler(0, 0, 0, 'YXZ'), curl: 0.3, tp: new V3(), has: false, rub: 0, rmb: false, n: 0, log: [], tip: new V3(), want: new V3(), wantR: new THREE.Euler(0, 0, 0, 'YXZ'), kind: 0 };
// A made arm, if there is one: a bare forearm and hand in five poses (at rest, open, closed on a stick, closed on a stone, finger and thumb together), one shown at a
// time according to what the hand is doing. It hangs on the same wrist the drawn hand moved, so everything the arm does is unchanged; only what is seen is.
const POSES = {}; { const rest = MODELS.made_arm_right_rest; if (rest) { const mats = []; rest.traverse(c => { if (c.isMesh) mats.push(c.material); }); const skin = new THREE.Group(); skin.position.set(0.004, 0.006, 0.3); hand.add(skin);
    for (const nm of ['rest', 'grip', 'grip_wide', 'pinch', 'open']) { const src = MODELS['made_arm_right_' + nm]; if (!src) continue; const g = src.clone(true); let i = 0; g.traverse(c => { if (c.isMesh) { if (nm !== 'rest' && mats[i]) c.material = mats[i]; i++; c.frustumCulled = false; c.castShadow = false; } }); g.visible = nm === 'rest'; skin.add(g); POSES[nm] = g; }
    if (POSES.rest) { for (const c of hand.children) if (c !== skin && c !== stick && c !== bow) c.visible = false; AR.real = 1; AR.pose = 'rest'; AR.skin = skin; } } }
// where the thing looked at is, as the arm sees it: in the camera's own space, and no further off than an arm reaches
function reach(out, slack) { const o = G.target; if (!o || !o.pos) { out.set(0.08, -0.12, -0.5); return false; } out.copy(o.pos); camera.worldToLocal(out); const d = out.length(), far = 0.62; if (d > far) out.multiplyScalar(far / d); out.z += 0.085; out.y -= 0.012 + (slack || 0); out.x += 0.02; AR.has = d <= 0.75; return true; }
function start(name, dur, kind) { AR.act = name; AR.t = 0; AR.dur = dur; AR.kind = kind || 0; AR.n++; AR.log.push(name); if (AR.log.length > 30) AR.log.shift(); reach(AR.tp); }
// the same things the game already hears, heard here too and passed on untouched
HOOKS.mouse.unshift(b => { if (G.panel || G.photo) return false; const o = G.target; if (b === 2) { AR.rmb = true; return false; } if (b !== 0) return false; if (o && o.water && G.wading > 0.08) start('slap', 0.34); else if (G.hand) start('wind', 9); else if (o && o.knob) start('touch', 0.3); else if (o) start(o.verbs && o.verbs.includes('p') && G.tool === 0 ? 'pluck' : 'strike', G.tool === 1 ? 0.36 : 0.3); else start('strike', 0.3); return false; });
addEventListener('mouseup', e => { if (e.button === 2) AR.rmb = false; if (e.button === 0 && AR.act === 'wind') start('throw', 0.42); });
HOOKS.key.unshift(e => { if (G.panel) return false; const o = G.target, c = e.code; if (c === 'KeyF' && o && (o.take || o.tear || o.cassette || o.jack)) start('take', 0.6); else if (c === 'KeyE' && o && o.jack) start('tie', 0.9); else if (c === 'KeyE' && !o && G.wading <= 0.08) start('lay', 0.5); else if (c === 'KeyE' && o) start('touch', 0.36); else if (c === 'KeyC' && G.hand) start('lay', 0.5); else if (c === 'Comma') start('eat', 0.9); else if (c === 'KeyQ' && o && o.water && G.wading > 0.08) start('plunge', 0.42); else if ((c === 'KeyQ' || c === 'KeyU') && o && o.knob) start('turn', 0.3, c === 'KeyQ' ? 1 : -1); else if (c === 'KeyG' && !o) start('lay', 0.6); return false; });
HOOKS.move.unshift(e => { if (AR.rmb) AR.rub = clamp(AR.rub + (e.movementX || 0) * 0.0006, -0.13, 0.13); return false; });
const ease = x => x * x * (3 - 2 * x), bump = (t, a, b) => t < a ? ease(t / a) : t < b ? 1 : 0, _e = new V3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _up = new V3(0, 1, 0);
function updateArm(dt, t) { const A0 = AR, tool = G.tool, o = G.target, holding = tool === 1 && (hasStick() || G.mallet) ? 1 : tool === 2 && G.hasBow ? 2 : 0; stick.visible = holding === 1; bow.visible = holding === 2; if (G.panel || G.photo || !G.started) { arm.visible = false; A0.act = 'idle'; return; }
  A0.t += dt; const u = A0.dur ? clamp(A0.t / A0.dur, 0, 1) : 1, W = A0.want, R = A0.wantR; let curl = holding ? 0.95 : 0.25, show = holding > 0, k;
  W.copy(holding ? HELD : REST); R.set(holding ? 0.25 : 0.5, 0.15, -0.25);
  if ((A0.rmb || G.slideAt) && o && !o.water && A0.act !== 'turn') { // rubbing, or the bow: the hand is on the thing and goes where the mouse goes
    reach(A0.tp, 0.01); W.copy(A0.tp); if (G.slideAt) { _e.copy(G.slideAt).applyMatrix4(camera.matrixWorldInverse); const L = _e.length(); if (L > 0.8) _e.multiplyScalar(0.8 / L); W.copy(_e); A0.rub = 0; } if (Math.abs(A0.rub) < 1e-4) A0.idleRub = (A0.idleRub || 0) + dt; W.x += A0.rub + (o.knob ? 0 : 0.035 * Math.sin(t * 5.5)); R.set(0.25, 0.2, holding === 2 ? -0.22 : -0.5 + A0.rub * 3); if (holding === 2) { W.x += 0.27; W.y += 0.02; } curl = holding ? 0.95 : o.knob ? 0.75 : 0.45; show = true; A0.cur = o.knob ? 'turn' : holding === 2 ? 'bow' : 'rub'; if (o.knob) R.z = -0.4 - (o.knob.t - 0.5) * 2.6; }
  else if (G.blowing) { W.copy(MOUTH); R.set(0.9, 0.9, 0.9); curl = 0.6; show = true; A0.cur = 'blow'; }
  else if (A0.act !== 'idle' && A0.act !== 'wind' && u >= 1) { A0.act = 'idle'; A0.cur = 'idle'; }
  else { A0.cur = A0.act; switch (A0.act) {
      case 'strike': k = bump(u, 0.3, 0.56); if (u < 0.16) { W.lerpVectors(W, HELD, 1).y += 0.05; W.z += 0.07; } else W.lerpVectors(HELD, A0.tp, u < 0.56 ? k : Math.max(0, 1 - (u - 0.56) / 0.3)); R.set(0.2 + (u < 0.4 ? -0.5 * (1 - u / 0.4) : 0.35), 0.1, -0.3); curl = holding ? 0.95 : 0.12; show = true; break;
      case 'pluck': k = u < 0.4 ? ease(u / 0.4) : 1 - ease((u - 0.4) / 0.6); W.lerpVectors(HELD, A0.tp, k); R.set(0.1, 0.2, -0.9); curl = u > 0.36 && u < 0.6 ? 0.9 : 0.35; show = true; break;
      case 'touch': k = u < 0.45 ? ease(u / 0.45) : 1 - ease((u - 0.45) / 0.55); W.lerpVectors(HELD, A0.tp, k); R.set(0.2, 0.1, -0.3); curl = 0.3; show = true; break;
      case 'turn': reach(A0.tp); W.copy(A0.tp); R.set(0.25, 0.2, -0.4 - A0.kind * 0.9 * Math.sin(u * Math.PI)); curl = 0.75; show = true; break;
      case 'take': k = u < 0.3 ? ease(u / 0.3) : u < 0.45 ? 1 : 1 - ease((u - 0.45) / 0.55); W.lerpVectors(u < 0.45 ? HELD : REST, A0.tp, k); R.set(0.3, 0.1, -0.2); curl = u < 0.28 ? 0.05 : 1; show = true; break;
      case 'tie': k = u < 0.2 ? ease(u / 0.2) : u < 0.8 ? 1 : 1 - ease((u - 0.8) / 0.2); W.lerpVectors(HELD, A0.tp, k); W.x += 0.03 * Math.sin(u * 19) * k; W.y += 0.03 * Math.cos(u * 19) * k; R.set(0.2, 0.3, -0.6 + 1.5 * Math.sin(u * 19) * k); curl = 0.8; show = true; break;
      case 'lay': k = Math.sin(u * Math.PI); W.set(0.12, -0.38, -0.55).lerp(HELD, 1 - k); R.set(0.9 * k, 0.1, -0.2); curl = u < 0.5 ? 0.8 : 0.1; show = true; break;
      case 'eat': k = u < 0.35 ? ease(u / 0.35) : u < 0.7 ? 1 : 1 - ease((u - 0.7) / 0.3); W.lerpVectors(HELD, MOUTH, k); R.set(1.1 * k, 0.7 * k, 0.6 * k); curl = 0.85; show = true; break;
      case 'wind': W.set(0.3, -0.12, -0.18); R.set(-0.6, 0, -0.3); curl = 0.9; show = true; break;
      case 'throw': k = ease(Math.min(1, u / 0.3)); W.set(0.3, -0.12, -0.18).lerp(_e.set(0.12, -0.16, -0.62), k).lerp(REST, u > 0.5 ? (u - 0.5) * 2 : 0); R.set(-0.6 + 1.5 * k, 0, -0.3); curl = u < 0.22 ? 0.9 : 0.05; show = true; break;
      case 'slap': k = u < 0.3 ? ease(u / 0.3) : 1 - ease((u - 0.3) / 0.7); W.set(0.16, -0.2, -0.45).lerp(_e.set(0.14, -0.44, -0.5), k); R.set(1.2, 0, 0); curl = 0.02; show = true; break;
      case 'plunge': k = u < 0.35 ? ease(u / 0.35) : 1 - ease((u - 0.35) / 0.65); W.set(0.14, -0.16, -0.42).lerp(_e.set(0.12, -0.52, -0.46), k); R.set(0.9, 0, 0.9); curl = 0.55; show = true; break;
      default: break; } }
  if (A0.rmb && o && o.water && G.wading > 0.08) { W.set(0.02 + 0.2 * Math.sin(t * 6), -0.4, -0.5); R.set(1.0, 0.4, 0.5); curl = 0.5; show = true; A0.cur = 'scoop'; }
  // the arm follows what it is asked to do, quickly but not at once
  // on a screen taller than it is wide there is little room to either side: the arm keeps nearer the middle
  { const nar = G.narrow === undefined ? 1 : G.narrow; if (nar < 1) { W.x *= 0.35 + 0.65 * nar; W.z -= (1 - nar) * 0.06; } }
  const f = 1 - Math.exp(-dt * 38); A0.pos.lerp(W, f); A0.rot.x += (R.x - A0.rot.x) * f; A0.rot.y += (R.y - A0.rot.y) * f; A0.rot.z += (R.z - A0.rot.z) * f; A0.curl += (curl - A0.curl) * (1 - Math.exp(-dt * 30)); if (!A0.rmb) A0.rub *= Math.exp(-dt * 6);
  const vis = show || A0.pos.distanceTo(REST) > 0.03; arm.visible = vis && !G.under; if (!vis) return; hand.position.copy(A0.pos); hand.rotation.copy(A0.rot);
  if (A0.real) { const c = A0.curl, a = A0.cur, pin = a === 'pluck' || a === 'tie' || a === 'turn' || a === 'touch' || a === 'lay', want = holding ? 'grip' : c < 0.12 ? 'open' : c < 0.4 ? 'rest' : pin ? 'pinch' : c < 0.72 ? 'grip_wide' : 'grip'; if (want !== A0.pose) { for (const q in POSES) POSES[q].visible = q === want; A0.pose = want; } }
  for (const [k1, k2, i] of FING) { const c = A0.curl * (1 + (i - 1.5) * 0.06); k1.rotation.x = -c * 1.35; k2.rotation.x = -c * 1.5; } TH[0].rotation.x = -A0.curl * 0.5; TH[1].rotation.y = A0.curl * 0.9;
  // the sleeve runs from the wrist back to the elbow
  _e.copy(A0.pos).add(_q.setFromEuler(A0.rot) && new V3(0, 0, 0.012).applyQuaternion(_q)); fore.position.copy(_e); _m.lookAt(_e, ELBOW, _up); fore.quaternion.setFromRotationMatrix(_m); fore.rotateY(Math.PI); foreM.scale.x = clamp(_e.distanceTo(ELBOW) / 0.46, 0.6, 1.7);
  // With the made arm, the forearm is one piece with the hand, so it is the whole of it that is aimed: it lies along the line from the elbow (which stays out of sight,
  // down and behind) to the wrist, turned about that line as the hand was turned. Its cut end would show, so the sleeve takes over from the cuff and runs on back out of view.
  if (A0.real) { _m.lookAt(A0.pos, ELBOW, _up); hand.quaternion.setFromRotationMatrix(_m); hand.rotateY(Math.PI); hand.rotateZ(A0.rot.z * 0.8); hand.rotateX(clamp(A0.rot.x - 0.3, -0.35, 0.5) * 0.35); const dE = A0.pos.distanceTo(ELBOW), cut = 0.2; _e.copy(ELBOW).sub(A0.pos).multiplyScalar(cut / Math.max(0.01, dE)).add(A0.pos); fore.position.copy(_e); _m.lookAt(_e, ELBOW, _up); fore.quaternion.setFromRotationMatrix(_m); fore.rotateY(Math.PI); foreM.scale.set(clamp((dE - cut + 0.45) / 0.46, 0.5, 2.4), 1.75, 1.75); }
  // where the finger ends are, in the world, for whoever wants to know
  A0.tip.set(0, 0, -0.14).applyQuaternion(_q).add(A0.pos); camera.localToWorld(A0.tip); }

export { AR as ARM, arm as armGroup, updateArm };
