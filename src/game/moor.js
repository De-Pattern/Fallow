// Made bodies for things that were drawn from code: the buck (four of them walk the country), the rabbit (the six that stand too long), the washing machine at the
// landfill, whose door hangs loose and whose drum turns, and the three sheets of plastic beside it. Each comes in after the game is up and takes over from the drawn
// shape, which goes on being what is aimed at, struck, taken and heard. The animals' clips are in place: they are moved by the game and their legs keep time with it.
import * as THREE from 'three';
import { clone as skinClone } from 'three/addons/utils/SkeletonUtils.js';
import { clamp } from '../core/util.js';
import { post, A } from '../core/audio.js';
import { MODELS, CLIPS, lateModels } from '../world/assets.js';
import { groundH } from '../world/land.js';
import { scene } from '../world/gfx.js';
import { objs } from '../world/things.js';
import { deer } from './beings.js';
import { hares, moths } from './fauna.js';
import { P, rel, touched } from './state.js';

const MO = { moths: null, mothMats: [], hax: 0, buck: 0, rabbit: 0, washer: null, sheets: 0, rattle: 0 }, BUCK = 0.8, RABBIT = 1.05;
const lit = m => m.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; c.frustumCulled = false; } });
// an animal's own copy of a made body with its clip; the drawn one is put out of sight
function body(host, id, scale, old) {
  const m = skinClone(MODELS['made_' + id]), cl = CLIPS['made_' + id]; lit(m); m.scale.setScalar(scale); m.rotation.y = Math.PI / 2; for (const c of old) c.visible = false; host.add(m);
  const mx = new THREE.AnimationMixer(m), act = cl && cl[0] ? mx.clipAction(cl[0]) : null; if (act) { act.play(); act.setEffectiveWeight(0); } const bone = n => m.getObjectByName(n) || null; return { m, mx, act, bone };
}
function arrive(id) {
  if (id === 'dark_buck') { for (const d of deer) if (!d.made) { d.made = body(d.g, id, BUCK, d.g.children.slice()); d.made.head = d.made.bone('Head'); d.made.h0 = d.made.head ? d.made.head.quaternion.clone() : null; } MO.buck = deer.length; }
  else if (id === 'brown_rabbit') { for (const h of hares) if (!h.made) { h.g.scale.setScalar(1); h.made = body(h.b, id, RABBIT, h.b.children.slice()); h.made.ears = [h.made.bone('Ear-1'), h.made.bone('Ear1')].filter(Boolean).map(b => [b, b.quaternion.clone()]); } MO.rabbit = hares.length; }
  else if (id === 'moth_cluster') { if (MO.moths) return; const dirs = [[1, 0.9, 0.3], [-0.7, 0.6, 0.8], [0.1, 1, -0.9]]; MO.moths = dirs.map((d, i) => { const m = skinClone(MODELS.made_moth_cluster), g = new THREE.Group(), cl = CLIPS.made_moth_cluster, mx = new THREE.AnimationMixer(m), act = cl && cl[0] ? mx.clipAction(cl[0]) : null; if (act) { act.play(); act.time = i * 2.1; }
      // they are lit by whatever they have come to, and they give a little of it back, as the pale specks did
      m.traverse(c => { if (c.isMesh) { c.frustumCulled = false; c.castShadow = false; const q = c.material = c.material.clone(); q.side = THREE.DoubleSide; q.emissive = new THREE.Color(0xd9d2bc); q.emissiveMap = q.map; q.emissiveIntensity = 0.5; q.roughness = 1; q.metalness = 0; MO.mothMats.push(q); } }); g.add(m); g.rotation.y = i * 2.2; g.visible = false; scene.add(g); return { g, mx, d: new THREE.Vector3(...d).normalize(), s: [1.15, 0.95, 1.3][i] }; }); }
  else if (id === 'washing_machine') { const o = objs.find(o => o.name === 'washing machine'); if (!o || !o.mesh || MO.washer) return; const m = MODELS.made_washing_machine; lit(m); const g = new THREE.Group(), p = o.mesh.position; g.position.set(p.x, groundH(p.x, p.z) - 0.01, p.z); g.rotation.y = o.mesh.rotation.y; g.scale.setScalar(1.08); g.add(m); scene.add(g); o.mesh.visible = false; o.also = (o.also || []).concat(g);
    const mx = new THREE.AnimationMixer(m), cl = CLIPS.made_washing_machine, act = cl && cl[0] ? mx.clipAction(cl[0]) : null; if (act) { act.play(); act.setEffectiveWeight(0); } MO.washer = { o, g, mx, act, run: 0, w: 0, tick: 0 };
    // turning the drum, or a blow, sets the door going
    const hit = o.hit; o.hit = v => { if (hit) hit(v); MO.washer.run = Math.max(MO.washer.run, 0.5 + 0.9 * (v || 0.5)); }; }
  else if (/^plastic_sheet_0[123]$/.test(id)) { const i = +id.slice(-1) - 1, o = SHEETS[i]; if (!o || o.sheetM) return; const m = MODELS['made_' + id]; lit(m); m.traverse(c => { if (c.isMesh) { c.castShadow = false; const q = c.material; q.side = THREE.DoubleSide; q.transparent = true; q.opacity = 0.66; q.depthWrite = true; q.roughness = Math.min(q.roughness, 0.28); q.envMapIntensity = 1.5; } });
    const g = new THREE.Group(), x = o.sx, z = o.sz, e = 0.6, gy = groundH(x, z); g.position.set(x, gy + 0.02 + i * 0.012, z); g.rotation.order = 'YXZ'; g.rotation.set(Math.atan2(groundH(x, z + e) - groundH(x, z - e), 2 * e), 0.7 + i * 1.9, -Math.atan2(groundH(x + e, z) - groundH(x - e, z), 2 * e)); g.scale.setScalar(0.62); g.add(m); g.visible = objs.includes(o); scene.add(g); o.sheetM = g; o.mesh.visible = false; o.also = (o.also || []).concat(g); MO.sheets++; }
}
// the three sheets, found once, before anything is taken: each is given a place of its own on the ground so that they lie apart
const SHEETS = objs.filter(o => o.name === 'plastic sheet').slice(0, 3); SHEETS.forEach((o, i) => { o.sheetN = i; const a = i * 2.1 + 0.4; o.sx = o.pos.x + Math.cos(a) * 0.75; o.sz = o.pos.z + Math.sin(a) * 0.75; o.pos.set(o.sx, groundH(o.sx, o.sz) + 0.12, o.sz); o.r = 0.75; o.lookDown = 1; if (o.mesh) o.mesh.position.set(o.sx, groundH(o.sx, o.sz) + 0.25, o.sz); });
MO.deer = deer; MO.hares = hares; lateModels(arrive);
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
// a bone turned by _e on top of what its clip has it doing; when the clip is at rest nothing rewrites the bone, so it is put back first
function lean(M, b, b0) { _q.setFromEuler(_e); if (!M.act || M.act.getEffectiveWeight() < 0.01) b.quaternion.copy(b0); b.quaternion.multiply(_q); }
function updateMoor(dt, t) {
  for (const d of deer) { const M = d.made; if (!M) continue; M.m.visible = Math.hypot(d.x - P.x, d.z - P.z) < 170; if (!M.m.visible) continue;
    // 0.73 m a second at the clip's own pace, for a body this size; flight is the same legs, quicker, up to what legs can do
    if (M.act) { const w = clamp(d.sp / 0.5, 0, 1); M.act.setEffectiveWeight(w); M.act.timeScale = clamp(d.sp / (0.73 * BUCK), 0.4, 4.6); } M.mx.update(dt);
    if (M.head) { const graze = d.state === 3 ? 1 : 0, watch = d.state === 1 ? 1 : 0; M.gz = (M.gz || 0) + (graze - (M.gz || 0)) * Math.min(1, dt * 1.6); { const a = 1.25 * M.gz - 0.12 * watch, b = watch ? Math.sin(t * 0.21 + d.hx) * 0.35 : 0, k = MO.hax; _e.set(k === 0 ? a : k === 3 ? -a : 0, b, k === 2 ? a : k === 5 ? -a : 0); } lean(M, M.head, M.h0); } }
  for (const h of hares) { const M = h.made; if (!M || !h.g.visible) continue; const v = Math.hypot(h.x - (M.px === undefined ? h.x : M.px), h.z - (M.pz === undefined ? h.z : M.pz)) / Math.max(dt, 1e-3); M.px = h.x; M.pz = h.z; M.v = (M.v || 0) + (v - (M.v || 0)) * Math.min(1, dt * 8);
    if (M.act) { M.act.setEffectiveWeight(clamp(M.v / 0.6, 0, 1)); M.act.timeScale = clamp(M.v / (1.48 * RABBIT), 0.5, 3.2); } M.mx.update(dt); h.b.rotation.z = h.up * 0.42; h.b.position.set(0, 0, 0); _e.set(-0.55 * h.up, 0, 0); for (const [b, b0] of M.ears) lean(M, b, b0); }
  // the moths: three small clouds of them about whatever hums. They come in from the dark as it starts, and a clap throws them wide for a moment
  if (MO.moths) { const on = moths.on, show = on > 0.01; moths.m.visible = false; for (const q of MO.moths) { q.g.visible = show; if (!show) continue; const far = (1 - on) * (1 - on) * 5 + moths.scatter * 1.4; q.g.position.copy(moths.c).addScaledVector(q.d, far); q.g.scale.setScalar(q.s * (0.35 + 0.65 * Math.min(1, on * 1.5)) * (1 + 0.5 * moths.scatter)); q.mx.update(dt * (1 + 1.6 * moths.scatter)); } for (const m of MO.mothMats) m.emissiveIntensity = 0.5 * Math.min(1, on * 1.4); }
  const W = MO.washer; if (W) { const tu = touched.get(W.o.id + 'o'); if (tu && tu.t !== W.tu) { W.tu = tu.t; W.run = 3.2; } W.run = Math.max(0, W.run - dt); W.w += ((W.run > 0 ? 1 : 0) - W.w) * Math.min(1, dt * 5); if (W.act) W.act.setEffectiveWeight(W.w); if (W.w > 0.01) { W.mx.update(dt * (0.7 + 0.8 * W.w));
      // the loose door knocks on its frame for as long as the drum is going
      W.tick -= dt; if (W.tick < 0 && A.ready && W.run > 0) { W.tick = 0.05 + 0.13 * Math.random(); MO.rattle++; const r = rel(W.o.pos); post({ type: 'strike', key: W.o.id + 'h' + (MO.rattle % 3), d: { mat: 'metal', size: 0.22 + 0.1 * Math.random(), ring: 0.25, body: 'drum', bsize: 1.1, bmix: 0.35, p: r.p, retune: 1 }, vel: (0.12 + 0.3 * Math.random()) * W.w, hard: 0.85 }); } } }
}
export { MO as MOOR, SHEETS, updateMoor, BUCK, RABBIT };
