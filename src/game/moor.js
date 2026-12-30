// Made bodies for things that were drawn from code: the buck (four of them walk the country), the rabbit (the six that stand too long), the washing machine at the
// landfill, whose door hangs loose and whose drum turns, and the three sheets of plastic beside it. Each comes in after the game is up and takes over from the drawn
// shape, which goes on being what is aimed at, struck, taken and heard. The animals' clips are in place: they are moved by the game and their legs keep time with it.
import * as THREE from 'three';
import { clone as skinClone } from 'three/addons/utils/SkeletonUtils.js';
import { clamp } from '../core/util.js';
import { post, A } from '../core/audio.js';
import { MODELS, CLIPS, lateModels, askModel } from '../world/assets.js';
import { groundH } from '../world/land.js';
import { scene } from '../world/gfx.js';
import { objs } from '../world/things.js';
import { deer } from './beings.js';
import { layHare, hares, moths, antler, heron } from './fauna.js';
import { P, rel, touched, G, eye } from './state.js';
import { hide } from './hides.js';
import { layer, spring } from './alive.js'; import { swarm } from './moths.js'; import { giveHeart, jolt } from './hearts.js'; import { SET } from './settings.js'; import { U } from '../world/uniforms.js'; import { Q } from '../core/quality.js';

// how fast the drum goes for how much it was pushed (its hand in tools/hearts/make.mjs), and what that is in turns a second: the voice's own sum
const WSPIN = s => 0.62 * s, drumHz = h => 0.35 * Math.pow(2, 3.4 * h);
const MO = { moths: null, mothMats: [], buck: 0, rabbit: 0, washer: null, sheets: 0, rattle: 0 }, BUCK = 0.8, RABBIT = 1.05, WALK = 1.05 * BUCK, RUN = 6 * BUCK;
const lit = m => m.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; c.frustumCulled = false; } });
// an animal's own copy of a made body with its clip; the drawn one is put out of sight
function body(host, id, scale, old) {
  const m = skinClone(MODELS['made_' + id]), cl = CLIPS['made_' + id]; lit(m); m.scale.setScalar(scale); m.rotation.y = Math.PI / 2; for (const c of old) c.visible = false; host.add(m); hide(m, id);
  const mx = new THREE.AnimationMixer(m), act = cl && cl[0] ? mx.clipAction(cl[0]) : null; if (act) { act.play(); act.setEffectiveWeight(0); } const bone = n => m.getObjectByName(n) || null; return { m, mx, act, bone };
}
function arrive(id) {
  if (id === 'dark_buck') { deer.forEach((d, i) => { if (d.made) return; const M = d.made = body(d.g, id, BUCK, d.g.children.slice()), cl = CLIPS['made_' + id] || []; M.acts = {}; for (const n of ['walk', 'run', 'graze', 'idle']) { const c = cl.find(c => c.name === n); if (!c) continue; const a = M.acts[n] = M.mx.clipAction(c); a.play(); a.setEffectiveWeight(n === 'idle' ? 1 : 0); a.time = (i * 1.37) % c.duration; } M.act = M.acts.walk || null; M.w = { walk: 0, run: 0, graze: 0, idle: 1 }; M.al = M.bone('Antler_L'); M.ar = M.bone('Antler_R'); M.ly = layer(M.m, ['Neck', 'Head', 'Pinna-1', 'Pinna1', 'Tail', 'Spine']); M.sy = spring(16, 0.9); M.sp2 = spring(16, 0.9); M.e = [0, 0]; M.eT = [0, 0]; }); MO.buck = deer.length; }
  else if (id === 'brown_rabbit') { layHare(); for (const h of hares) if (!h.made) { h.g.scale.setScalar(1); h.made = body(h.b, id, RABBIT, h.b.children.slice()); h.made.ears = [h.made.bone('Ear-1'), h.made.bone('Ear1')].filter(Boolean).map(b => [b, b.quaternion.clone()]); } MO.rabbit = hares.length; }
  else if (id === 'washing_machine') { const o = objs.find(o => o.name === 'washing machine'); if (!o || !o.mesh || MO.washer) return; const m = MODELS.made_washing_machine; lit(m); const g = new THREE.Group(), p = o.mesh.position; g.position.set(p.x, groundH(p.x, p.z) - 0.01, p.z); g.rotation.y = o.mesh.rotation.y; g.scale.setScalar(1.08); g.add(m); scene.add(g); o.mesh.visible = false; o.also = (o.also || []).concat(g);
    const mx = new THREE.AnimationMixer(m), cl = CLIPS.made_washing_machine, act = cl && cl[0] ? mx.clipAction(cl[0]) : null; if (act) { act.play(); act.setEffectiveWeight(0); } MO.washer = { o, g, mx, act, run: 0, w: 0, tick: 0, spin: 0, turn: 0, drum: m.getObjectByName('Drum') };
    // turned by hand it goes on by itself and runs down; turned again before it has stopped it goes faster. It has a voice of its own (hearts.js: drum), water and all, and the drum that is seen goes round by the same number
    giveHeart(o, { h: 'drum', far: 20, rf: 4, g: 0.55, on: () => MO.washer.spin > 0.02 && !SET.oldTouch, hands: () => ({ spin: WSPIN(MO.washer.spin), water: 0.3 + 0.6 * clamp(U.wet.value, 0, 1), load: 0.55, rust: 0.45 + 0.4 * (1 - MO.washer.spin) }) });
    // turning the drum, or a blow, sets the door going
    const hit = o.hit; o.hit = v => { if (hit) hit(v); MO.washer.run = Math.max(MO.washer.run, 0.5 + 0.9 * (v || 0.5)); if (MO.washer.spin > 0.02) jolt(o, 0.5 * (v || 0.5)); }; }
  else if (/^plastic_sheet_0[123]$/.test(id)) { const i = +id.slice(-1) - 1, o = SHEETS[i]; if (!o || o.sheetM) return; const m = MODELS['made_' + id]; lit(m); m.traverse(c => { if (c.isMesh) { c.castShadow = false; const q = c.material; q.side = THREE.DoubleSide; q.transparent = true; q.opacity = 0.66; q.depthWrite = true; q.roughness = Math.min(q.roughness, 0.28); q.envMapIntensity = 1.5; } });
    const g = new THREE.Group(), x = o.sx, z = o.sz, e = 0.6, gy = groundH(x, z); g.position.set(x, gy + 0.02 + i * 0.012, z); g.rotation.order = 'YXZ'; g.rotation.set(Math.atan2(groundH(x, z + e) - groundH(x, z - e), 2 * e), 0.7 + i * 1.9, -Math.atan2(groundH(x + e, z) - groundH(x - e, z), 2 * e)); g.scale.setScalar(0.62); g.add(m); g.visible = objs.includes(o); scene.add(g); o.sheetM = g; o.mesh.visible = false; o.also = (o.also || []).concat(g); MO.sheets++; }
}
// the three sheets, found once, before anything is taken: each is given a place of its own on the ground so that they lie apart
const SHEETS = objs.filter(o => o.name === 'plastic sheet').slice(0, 3); SHEETS.forEach((o, i) => { o.sheetN = i; const a = i * 2.1 + 0.4; o.sx = o.pos.x + Math.cos(a) * 0.75; o.sz = o.pos.z + Math.sin(a) * 0.75; o.pos.set(o.sx, groundH(o.sx, o.sz) + 0.12, o.sz); o.r = 0.75; o.lookDown = 1; if (o.mesh) o.mesh.position.set(o.sx, groundH(o.sx, o.sz) + 0.25, o.sz); });
MO.deer = deer; MO.hares = hares; lateModels(arrive);
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
// a bone turned by _e on top of what its clip has it doing; when the clip is at rest nothing rewrites the bone, so it is put back first
function lean(M, b, b0) { _q.setFromEuler(_e); if (!M.act || M.act.getEffectiveWeight() < 0.01) b.quaternion.copy(b0); b.quaternion.multiply(_q); }
// the made heron (the audit's models, 23 December 2026). It is fetched when the walker first comes near the pond. Standing, it is held on the first frame of its
// clip: it does not sway, or shift its weight, or blink, as before. When it goes up it lifts once and then flies. The drawn wings are no longer shown.
function heronArrive() { const src = MODELS.made_heron; if (!src || MO.heron) return; const h = heron, m = skinClone(src); lit(m); m.scale.setScalar(1.25); m.rotation.y = -Math.PI / 2; for (const c of h.g.children.slice()) { if (h.w.includes(c)) c.material.visible = false; else c.visible = false; } h.g.add(m); hide(m, 'heron');
  const mx = new THREE.AnimationMixer(m), cl = CLIPS.made_heron || [], AC = {}; for (const n of ['stand', 'lift', 'fly']) { const c = cl.find(q => q.name === n); if (c) { AC[n] = mx.clipAction(c); AC[n].play(); AC[n].setEffectiveWeight(n === 'stand' ? 1 : 0); } } if (AC.lift) { AC.lift.setLoop(THREE.LoopOnce, 1); AC.lift.clampWhenFinished = true; } MO.heron = { m, mx, A: AC, was: -1 }; }
function heronFrame(dt) { const H = MO.heron; if (!H) { if (!MO.heronAsked && Math.hypot(P.x - heron.x, P.z - heron.z) < 220) { MO.heronAsked = 1; askModel('heron').then(heronArrive).catch(() => {}); } return; } const f = heron.fly, AC = H.A, w = (n, v) => { if (AC[n]) AC[n].setEffectiveWeight(v); };
  if (f < 0) { w('stand', 1); w('lift', 0); w('fly', 0); if (AC.stand) AC.stand.time = 0; H.mx.update(0); } else { if (H.was < 0 && AC.lift) AC.lift.reset().play(); const k = clamp(f / 0.9, 0, 1); w('stand', 0); w('lift', AC.fly ? 1 - k : 1); w('fly', k); H.mx.update(dt); } H.was = f; }
// laid over the buck's clips: its neck and head come round to whoever it has seen and stay on them; the two ears each listen where they like, both to the front when it is minding you, and one
// always a little late; the tail flicks; the breath is seen in its flanks, quick after a run
const _f = new THREE.Quaternion(), _hd = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
function aliveBuck(d, M, dt, t) { const pd = Math.hypot(d.x - P.x, d.z - P.z); if (pd > 60) return; const L = M.ly, i = d.ph0 === undefined ? (d.ph0 = Math.random() * 9) : d.ph0; _f.setFromAxisAngle(_up, d.yaw - Math.PI / 2); const mind = d.state === 1 || (pd < 30 && d.state === 0 && d.sp < 0.2) ? 1 : 0; let y = 0, p = 0; if (mind) { const h = L.B.Head; if (h) h.b.getWorldPosition(_hd); const rel = Math.atan2(-(P.x - _hd.x), -(P.z - _hd.z)) - (d.yaw - Math.PI / 2); y = Math.atan2(Math.sin(rel), Math.cos(rel)); y = Math.abs(y) > 2 ? 0 : clamp(y, -1.3, 1.3); p = clamp(Math.atan2(P.y + 1.6 - _hd.y, pd), -0.3, 0.3); } else if (d.state === 0) y = 0.35 * Math.sin(t * 0.23 + i) * (Math.sin(t * 0.071 + i) > 0 ? 1 : 0);
  y = M.sy.to(y, dt); p = M.sp2.to(p, dt); L.turn('Neck', y * 0.45, p * 0.3, 0, _f); L.turn('Head', y * 0.55, p * 0.7, mind ? 0.07 * Math.sin(t * 0.19 + i) : 0, _f);
  for (const k of [0, 1]) { if (t > (M.eT[k] || 0)) { M.eT[k] = t + 0.5 + 3.2 * Math.random(); M.e[2 + k] = mind ? (Math.random() < 0.75 ? 0 : 0.5 * Math.random()) : 1.3 * Math.random() - 0.25; } M.e[k] += (M.e[2 + k] - M.e[k] || 0) * Math.min(1, dt * 9); L.turn(k ? 'Pinna1' : 'Pinna-1', (k ? -1 : 1) * M.e[k], 0, 0, _f); }
  const fl = Math.max(0, Math.sin(t * 0.61 + i * 3) - 0.9) * 10; L.turn('Tail', 0.5 * fl * Math.sin(t * 17), 0.35 * fl, 0, _f); M.puff = Math.max((M.puff || 0) - dt * 0.05, clamp(d.sp / 5, 0, 1)); L.swell('Spine', 0.004 * (1 + M.puff) * Math.sin(t * (1.6 + 5 * M.puff) + i)); }
function updateMoor(dt, t) { heronFrame(dt);
  for (const d of deer) { const M = d.made; if (!M) continue; M.m.visible = Math.hypot(d.x - P.x, d.z - P.z) < 170; if (!M.m.visible) continue;
    // four clips, each given its share by what the animal is doing: the walk and the gallop each at the pace the ground is going by under it, so the feet stay where they are put;
    // the head goes down to the grass only when it has stopped to eat, and otherwise it stands and breathes
    if (M.acts) { const A4 = M.acts, w = M.w, mv = clamp(d.sp / 0.3, 0, 1), rq = clamp((d.sp - 1.5) / 1.7, 0, 1), rn = rq * rq * (3 - 2 * rq), k = Math.min(1, dt * 6), kg = Math.min(1, dt * 1.8), gz = d.state === 3 ? 1 - mv : 0;
      w.run += (mv * rn - w.run) * k; w.walk += (mv * (1 - rn) - w.walk) * k; w.graze += (gz - w.graze) * kg; w.idle = Math.max(0, 1 - w.run - w.walk - w.graze);
      for (const n in A4) A4[n].setEffectiveWeight(w[n]); if (A4.walk) A4.walk.timeScale = clamp(d.sp / WALK, 0.3, 2.6); if (A4.run) A4.run.timeScale = clamp(d.sp / RUN, 0.45, 1.6); }
    if (M.ly) M.ly.begin(); M.mx.update(dt); if (M.ly) { M.ly.after(); aliveBuck(d, M, dt, t); }
    // it stands to the slope it is on, so that its feet meet the ground before and behind
    { const e = 0.6, c = Math.cos(d.yaw), s = -Math.sin(d.yaw), sl = clamp(Math.atan2(groundH(d.x + c * e, d.z + s * e) - groundH(d.x - c * e, d.z - s * e), 2 * e), -0.4, 0.4); M.sl = (M.sl || 0) + (sl - (M.sl || 0)) * Math.min(1, dt * 5); d.g.rotation.z = M.sl; }
    // the antlers: the left has gone on growing faster than the right, quickly at first and then ever more slowly (the game's own count of it, which is kept with the game)
    if (M.al && M.ar) { const g = Math.log1p(antler.k * 2.5) / Math.LN2; M.al.scale.set(1 + 0.29 * g, 1 + 0.48 * g, 1 + 0.28 * g); M.ar.scale.set(1 + 0.20 * g, 1 + 0.32 * g, 1 + 0.20 * g); } }
  for (const h of hares) { const M = h.made; if (!M || !h.g.visible) continue; const v = Math.hypot(h.x - (M.px === undefined ? h.x : M.px), h.z - (M.pz === undefined ? h.z : M.pz)) / Math.max(dt, 1e-3); M.px = h.x; M.pz = h.z; M.v = (M.v || 0) + (v - (M.v || 0)) * Math.min(1, dt * 8);
    if (M.act) { M.act.setEffectiveWeight(clamp(M.v / 0.6, 0, 1)); M.act.timeScale = clamp(M.v / (1.48 * RABBIT), 0.5, 3.2); } M.mx.update(dt); h.b.rotation.z = h.up * 0.42; h.b.position.set(0, 0, 0); _e.set(-0.55 * h.up, 0, 0); for (const [b, b0] of M.ears) lean(M, b, b0); }
  // the moths: each its own (moths.js), round whatever hums. They come in from the dark as it starts, and a clap throws them up
  if (!MO.moths && moths.on > 0) MO.moths = swarm(Q.phone ? 26 : Q.name === 'low' ? 30 : 64, { r: 0.42, shadow: Q.name === 'high' }); if (MO.moths) { const S = MO.moths; moths.m.visible = false; S.at.copy(moths.c); S.on = moths.on; S.scatter = moths.scatter; S.step(dt, t, eye); }
  const W = MO.washer; if (W) { const tu = touched.get(W.o.id + 'o'); if (tu && tu.t !== W.tu) { W.tu = tu.t; W.run = 3.2; W.spin = Math.min(1, W.spin + 0.42); W.at = performance.now(); }
    const live = !SET.oldTouch, n = performance.now(), rd = Math.min(0.5, (n - (W.at || n)) / 1000); W.at = n; W.spin *= Math.exp(-rd / 7); W.spin = Math.max(0, W.spin - rd * 0.018); if (live && W.spin > 0.02) W.run = Math.max(W.run, 0.1); if (W.spin > 0.02) W.turn += rd * drumHz(WSPIN(W.spin)) * Math.PI * 2; W.run = Math.max(0, W.run - dt); W.w += ((W.run > 0 ? 1 : 0) - W.w) * Math.min(1, dt * 5); if (W.act) W.act.setEffectiveWeight(W.w); if (live && W.act) W.act.timeScale = 0.5 + 1.1 * W.spin; if (W.w > 0.01) { W.mx.update(dt * (0.7 + 0.8 * W.w)); if (live && W.drum) W.drum.rotation.set(0, 0, W.turn);
      // the loose door knocks on its frame for as long as the drum is going
      W.tick -= dt; if (W.tick < 0 && A.ready && W.run > 0) { W.tick = (0.05 + 0.13 * Math.random()) * (live ? 2.6 - 1.8 * W.spin : 1); MO.rattle++; const r = rel(W.o.pos); post({ type: 'strike', key: W.o.id + 'h' + (MO.rattle % 3), d: { mat: 'metal', size: 0.22 + 0.1 * Math.random(), ring: 0.25, body: 'drum', bsize: 1.1, bmix: 0.35, p: r.p, retune: 1 }, vel: (0.12 + 0.3 * Math.random()) * W.w, hard: 0.85 }); } } }
}
// the drawn shapes are not shown while the made bodies are on their way; only if one never comes are they brought back
{ const wait = []; for (const d of deer) if (!d.made) for (const c of d.g.children) if (c.visible) { c.visible = false; wait.push([() => d.made, c]); } for (const h of hares) if (!h.made) for (const c of h.b.children) if (c.visible) { c.visible = false; wait.push([() => h.made, c]); } for (const o of SHEETS) if (!o.sheetM && o.mesh && o.mesh.visible) { o.mesh.visible = false; wait.push([() => o.sheetM || !objs.includes(o), o.mesh]); }
  setTimeout(() => { for (const [got, c] of wait) if (!got()) c.visible = true; }, 45000); }
export { MO as MOOR, SHEETS, updateMoor, BUCK, RABBIT, WALK, RUN };
