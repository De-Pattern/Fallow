// The candle in the church. A stone stands before the organ with a candle on it and a lighter beside it. E on the candle: the lighter is taken up, struck,
// held to the wick, and the wick takes. Then for thirty-six seconds the room is not the room: the flame's light spreads into everything, the outside goes
// quiet, and three things with wings swim through the walls, round the head and through it, each with a pipe's voice that goes where it goes. You can still
// look about and walk. When it ends the church is as it was, the candle is burning, and the recorder has a take on it that nobody made: "alive".
// The candle burns down by the next day and can be lit again. Nothing here is played from a file: the three voices are made in the engine (dreamMsg).
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { SITES } from '../world/land.js';
import { scene, mesh, box, MAT3 } from '../world/gfx.js';
import { MODELS, CLIPS } from '../world/assets.js';
import { colliders, addObj } from '../world/things.js';
import { A, post } from '../core/audio.js';
import { G, P, eye, say, rel } from './state.js';
import { HOOKS } from './input.js';
import { postEvent } from './hands.js';
import { R, fileById } from './recorder.js';
import { pu } from './postfx.js';
import { hide } from './hides.js';
import { wickFlame } from './flame.js';
import { U } from '../world/uniforms.js';

const V3 = THREE.Vector3, LEN = 36, [cx, cz, , y0] = SITES.church, FY = y0 + 0.08, PX = cx, PZ = cz - 5.6, TOP = FY + 0.94, BLOOM = pu.bloomAmt.value;
const D = { ok: false, lit: false, day: 0, has: false, on: false, t: 0, ig: 0, done: 0, fid: -1, name: '', sent: 0, struck: false, flame: false, still: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, haze: 0, last: null };
// the path of the three, as it was given with them: metres in a level frame set at the eye when the wick took, +Z toward the altar; they cross the head at 12, 21 and 29 s
const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
function dreamAt(seconds, e) { const t = Math.max(0, Math.min(LEN, seconds)), haze = sm(t / 6) * sm((LEN - t) / 6), sw = [12, 21, 29].map((cross, i) => { const pos = time => { const u = time - cross, a = u * (0.29 + i * 0.04) + 2.09 * i, r = 5.4 * Math.tanh(u / 5), f = Math.exp(-u * u / 9); return [r * Math.cos(a) + e[0] * f, 0.35 * Math.abs(r) + 1.3 * Math.sin(u * 0.51) + e[1] * f, r * Math.sin(a) + e[2] * f]; };
    const position = pos(t), target = pos(t + 0.04), distance = Math.hypot(position[0] - e[0], position[1] - e[1], position[2] - e[2]); return { position, target, opacity: haze * sm((distance - 0.28) / 1.18), inside: 1 - sm(distance / 1.3) }; }); return { haze, sw }; }
// ---------- the stone, the candle, the lighter
mesh(box(0.46, 0.94, 0.46), MAT3.concfloor, PX, FY + 0.47, PZ); colliders.push({ x: PX, z: PZ, r: 0.36 });
const un = MODELS.made_candle_unlit, li = MODELS.made_candle_lit, lt = MODELS.made_lighter, lf = MODELS.made_lighter_flame, mixers = [], anchor = new V3(), wick = new V3(PX, TOP + 0.1, PZ), light = new THREE.PointLight(0xffb060, 0, 9, 2);
// the layers their flames came in are hardly seen in this light: they have one drawn for them (flame.js)
const FLAMES = /^(blue_root|white_core|amber|outer)$/; let strike = null, lmix = null; const socket = new V3(0, 0.076, 0), angels = [];
if (un && li) { D.ok = true; for (const c of [un, li]) { c.position.set(PX, TOP, PZ); c.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } }); scene.add(c); } li.visible = false; un.updateMatrixWorld(true); const w = un.getObjectByName('wick_tip'); if (w) w.getWorldPosition(wick);
  const mx = new THREE.AnimationMixer(li); for (const c of CLIPS.made_candle_lit || []) mx.clipAction(c).play(); mixers.push(mx); light.position.copy(wick).y += 0.1; scene.add(light); li.traverse(m => { if (m.isMesh && FLAMES.test(m.material.name || '')) m.visible = false; else if (m.isMesh && /beeswax/.test(m.material.name || '')) { m.material = m.material.clone(); m.material.emissive.setRGB(0.12, 0.05, 0.013); m.material.emissiveMap = null; m.material.emissiveIntensity = 1; } }); const f = wickFlame(0.064, 1.7, U.time); li.updateMatrixWorld(true); li.worldToLocal(f.position.copy(wick)); f.position.y -= 0.002; li.add(f); }
if (lt) { lt.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } }); scene.add(lt); const s = lt.getObjectByName('flame_socket'); if (s) { lt.updateMatrixWorld(true); lt.worldToLocal(s.getWorldPosition(socket)); } lmix = new THREE.AnimationMixer(lt); const c = (CLIPS.made_lighter || []).find(c => c.name === 'strike'); if (c) { strike = lmix.clipAction(c); strike.setLoop(THREE.LoopOnce, 1); strike.clampWhenFinished = true; } }
if (lf) { lf.traverse(m => { if (m.isMesh) { m.frustumCulled = false; if (FLAMES.test(m.material.name || '')) m.visible = false; } }); lf.add(wickFlame(0.044, 4.1, U.time)); lf.visible = false; scene.add(lf); const mx = new THREE.AnimationMixer(lf); for (const c of CLIPS.made_lighter_flame || []) mx.clipAction(c).play(); mixers.push(mx); }
// it lies on its flat side, the wheel toward the candle, as somebody put it down
const LAYP = new V3(PX + 0.17, TOP + 0.0075, PZ + 0.1), LAYQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(0, 0, 1), new V3(-1, 0, 0), new V3(0, -1, 0))).premultiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), -0.35));
const lay = () => { if (!lt) return; if (lt.parent !== scene) scene.add(lt); lt.visible = !D.has; lt.position.copy(LAYP); lt.quaternion.copy(LAYQ); }; lay(); if (lt && lf) { lt.add(lf); lf.position.copy(socket); } const _w = new THREE.Quaternion(), _b = new V3(), _u = new V3();
const JIT = { value: 0 }, AT = { value: 0 };
// ---------- the three. Each in a wrapper of its own whose +Z is the way it goes; each can be thinned to nothing by a screen of dots, so that it never cuts off against the eye
for (const [k, id] of ['angel_vesper', 'angel_vigil', 'angel_requiem'].entries()) { const src = MODELS['made_' + id]; if (!src) continue; const g = new THREE.Group(), op = { value: 0 }, mats = [];  g.add(src); g.visible = false; scene.add(g); src.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.userData = {}; } }); hide(src, id, { own: 1 });
  src.traverse(m => { if (!m.isMesh) return; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; const mt = m.material; mats.push(mt); mt.userData.em0 = mt.emissiveIntensity; if (!(mt.emissive.r + mt.emissive.g + mt.emissive.b > 0.01)) { mt.emissive = mt.color.clone(); mt.emissiveIntensity = 0; mt.userData.lift = 1; }
    const was = mt.onBeforeCompile, wk = mt.customProgramCacheKey(); mt.onBeforeCompile = (sh, r) => { was.call(mt, sh, r); sh.uniforms.uOp = op; if (/linen|quills/.test(mt.name)) { sh.uniforms.aT = AT; sh.vertexShader = 'uniform float aT;\n' + sh.vertexShader.replace('#include <project_vertex>', /linen/.test(mt.name) ? '{ vec3 q = transformed; float k = smoothstep(.0, 1.4, length(position)); transformed += normal * k * (.035 * sin(q.y * 7. + aT * 2.3 + q.x * 3.) + .02 * sin(q.z * 13. - aT * 3.1 + q.y * 5.)); }\n#include <project_vertex>' : '{ float k = length(position); transformed += normal * .012 * k * sin(position.x * 9. + position.z * 14. + aT * 5.); }\n#include <project_vertex>'); } sh.uniforms.uJit = JIT; sh.fragmentShader = 'uniform float uOp; uniform float uJit;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n { vec3 p3 = fract(vec3((floor(gl_FragCoord.xy) + mod(uJit, 61.)).xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); float dn = fract((p3.x + p3.y) * p3.z); if (dn >= uOp * smoothstep(.12, 1.7, gl_FragCoord.z / gl_FragCoord.w)) discard; }'); }; mt.customProgramCacheKey = () => wk + 'angel' + k; });
  const mx = new THREE.AnimationMixer(src); for (const c of CLIPS['made_' + id] || []) mx.clipAction(c).play(); angels.push({ g, op, mats, mx, p: new V3(), ins: 0 }); }
// the frame the path is given in, set down in the church: its +Z is toward the organ, which is the world's -Z; so it is the world turned half round about the eye
const toWorld = (v, out) => out.set(anchor.x - v[0], anchor.y + v[1], anchor.z - v[2]), _t = new V3();
// ---------- the candle as a thing to look at
const obj = D.ok ? addObj({ name: 'a candle', mat: 'wood', size: 0.13, pos: wick.clone(), r: 0.3, verbs: '', far: 2.6, world: 1, field: () => D.on ? ['It is burning.', ''] : D.lit ? ['It is burning. It will be down by morning.', ''] : D.ig ? ['', ''] : ['[E] light it', D.has ? 'The lighter is in your pocket.' : 'A lighter lies by it.'] }) : null; if (obj) obj.id = 'candle';
HOOKS.mouse.push(b => (b === 0 && obj && G.target === obj) ? true : false);
HOOKS.key.push(e => { if (e.code !== 'KeyE' || !obj || G.target !== obj) return false; if (D.lit || D.ig || D.on) { if (D.lit && !D.on) say('It is burning.', 3); return true; } if (G.hand || G.heldPart || G.carryB) { say('Your hand is full. Put that down first.', 4); return true; } D.ig = 1e-4; D.struck = false; D.flame = false; D.pick = D.has ? 0 : 0.8; if (!D.has) { D.has = true; say('You take up the lighter.', 3); } return true; });
function ignite() { D.lit = true; D.day = G.day || 1; if (un) un.visible = false; if (li) li.visible = true; begin(); }
function begin() { if (D.on) return; D.on = true; D.t = 0; D.sent = 0; anchor.copy(eye); let n = 1, name = 'alive'; while (R.files.some(f => f.name === name)) name = 'alive ' + (++n); D.name = name; D.fid = R.nextId++; G.dreaming = true; if (A.ready) post({ type: 'dream', on: 1, id: D.fid, seed: (G.day || 1) * 31 + D.done * 7 + 3 }); for (const a of angels) a.g.visible = true; }
function wake() { D.on = false; G.dreaming = false; for (const a of angels) { a.g.visible = false; a.op.value = 0; } pu.haze.value = 0; pu.hazeD.value = 0; pu.bloomAmt.value = BLOOM; D.haze = 0; D.pend = 4; }
// the take, once the engine has written it: under its name, the last on the recorder, and only then is the dream counted as had
function file() { if (D.fid < 0) return; let f = fileById(D.fid); const v = A.viz && A.viz.files && A.viz.files.find(q => q[0] === D.fid); if (!f && !v) return; if (!f) { f = { id: D.fid, name: D.name, day: G.day, tod: G.tod, len: v[1], ch: 2, marks: [], gen: v[3] }; R.files.push(f); } f.name = D.name; if (v) { f.len = v[1]; f.gen = v[3]; } if (f.len > 1) { R.last = f.id; D.done++; D.last = f.name; D.fid = -1; D.pend = 0; } }
function updateDream(dt) { if (!D.ok) return; for (const m of mixers) m.update(dt);
  if (D.lit && !D.on && !D.ig && (G.day || 1) !== D.day) { D.lit = false; if (un) un.visible = true; if (li) li.visible = false; }   // burnt down in the night; there is another stub of it
  // the hand with the lighter: taken up off the stone the first time, brought to the wick, the thumb on the wheel, the flame, the wick takes, and away
  if (D.ig) { if (!D.hold) D.ig += dt; const t = D.ig, p = D.pick, s = t - p - (p ? 0.55 : 0.6), f = G.flint || (G.flint = { at: wick, obj: lt, lp: LAYP, lq: LAYQ, held: p ? 0 : 1, far: 0, press: 0 }); let end = s > 1.75;
    if (Math.hypot(P.x - wick.x, P.z - wick.z) > 3.4 && !D.lit) end = true;   // walked off with it
    f.want = s < 1.42; const inn = p ? sm(t / 0.42) : sm(t / 0.6), go = sm((s - 1.12) / 0.6), tw = p ? sm((t - p) / 0.5) : 1; f.far = inn * (1 - go); f.grip = p ? sm((t - 0.36) / 0.3) : 1; f.held = p ? sm((t - 0.42) / 0.3) : 1; f.lay = 1 - tw; f.lift = 0.035 * Math.sin(Math.PI * tw) + 0.03 * (1 - inn); f.back = 0.04 * (1 - inn) + 0.05 * go; f.press = s < 0.12 ? 0 : s < 1.05 ? sm((s - 0.12) / 0.1) : 1 - sm((s - 1.05) / 0.12);
    if (lt) { lt.visible = true; if (s > 0.12 && !D.struck) { D.struck = true; if (strike) { strike.reset(); strike.play(); } postEvent('twig', rel(wick)); } if (lmix) lmix.update(dt);
      // the flame leaves along the nozzle and turns up
      if (lf) { lf.visible = s > 0.24 && s < 1.1 && !end; if (lf.visible) { lt.getWorldQuaternion(_w).invert(); _u.set(0, 1, 0); _b.set(0, 1, 0).applyQuaternion(_w.clone().invert()).multiplyScalar(1.1).add(_u).normalize().applyQuaternion(_w); lf.quaternion.setFromUnitVectors(_u, _b); lf.scale.setScalar(0.35 + 0.65 * sm((s - 0.24) / 0.1)); } } }
    if (s > 0.82 && !D.lit && !end) ignite(); if (end) { D.ig = 0; G.flint = null; if (lf) lf.visible = false; if (strike) strike.stop(); lay(); } }
  const fl = 0.86 + 0.14 * Math.sin(performance.now() * 0.011) * Math.sin(performance.now() * 0.0047); light.intensity = D.lit ? (1.0 + 7.6 * D.haze) * fl : (lf && lf.visible ? 0.55 : 0); light.distance = 9 + 22 * D.haze;
  if (D.pend > 0) { D.pend -= dt; file(); if (D.pend <= 0 && D.fid >= 0) D.fid = -1; }
  if (!D.on) return; D.t += dt; const t = D.t; if (t >= LEN) { wake(); file(); return; }
  const e = [anchor.x - eye.x, eye.y - anchor.y, anchor.z - eye.z], d = dreamAt(t, e), room = sm((t - 26) / 3) * sm((33 - t) / 2); JIT.value = Math.floor(t * 24) * 7.13; AT.value = t; D.haze = d.haze; pu.haze.value = d.haze * (1 + 0.6 * room); pu.hazeD.value = D.still ? 0 : d.haze; pu.bloomAmt.value = BLOOM + 0.35 * d.haze;
  for (let k = 0; k < angels.length; k++) { const a = angels[k], s = d.sw[k]; toWorld(s.position, a.g.position); a.g.lookAt(toWorld(s.target, _t)); a.op.value = s.opacity; a.g.visible = s.opacity > 0.004; a.mx.update(dt); a.p.copy(a.g.position); a.ins = s.inside; for (const m of a.mats) m.emissiveIntensity = m.userData.lift ? 0.3 * d.haze : m.userData.em0 * (0.6 + 0.8 * d.haze); }
  // the room goes into the light: what is far goes first
  if (G.dark) { G.dark.fog *= 1 + 2.4 * d.haze + 7 * room; G.dark.tint.lerp(_c.setRGB(1.5, 1.12, 0.72), 0.6 * d.haze); }
  D.sent -= dt; if (D.sent <= 0 && A.ready && angels.length === 3) { D.sent = 0.04; post({ type: 'dream', pos: angels.map(a => [a.p.x, a.p.y, a.p.z, a.ins]) }); } }
const _c = new THREE.Color();
const dreamPlain = () => ({ lit: D.lit, day: D.day, has: D.has, done: D.done }), restoreDream = s => { if (D.on) { if (A.ready) post({ type: 'dream', on: 0 }); wake(); D.pend = 0; D.fid = -1; } D.ig = 0; G.flint = null; if (lf) lf.visible = false; Object.assign(D, { lit: false, day: 0, has: false, done: 0 }, s || {}); if (un) un.visible = !D.lit; if (li) li.visible = D.lit; lay(); };
void clamp;
export { D as DREAM, dreamAt, updateDream, dreamPlain, restoreDream, begin as dreamBegin, wick as WICK };
