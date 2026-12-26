// M32: the made models. Things drawn from boxes and cylinders are given the model of the same name, fitted to the shape they had: the shape stays where it
// was (it is still what is aimed at, swung, rocked, taken and heard), is no longer drawn, and carries the model as its child. The models come in after the
// game has begun, a few at a time, so a thing may be seen plain for its first seconds. Sound, size and behaviour are untouched.
import * as THREE from 'three';
import { MODELS, lateModels, LATE } from '../world/assets.js'; import { scene } from '../world/gfx.js';
import { objs, onAdd } from '../world/things.js';
import { PLACE } from '../world/places.js'; import { kin, kinBare } from './kin.js';

const HID = new THREE.MeshBasicMaterial({ visible: false }), D = { done: 0, by: {}, skipped: {}, log: [] };
// a thing's name, and the model that stands for it (a made model unless it starts with '=', which is one of the scans already in the manifest)
const ALIAS = { 'the fallen bell': 'fallen_bell', 'shell in the silt': 'shell', 'buzzer on the wall': 'buzzer', 'transistor in the rack': 'transistor', 'resin on a pine stump': 'resin_stump', 'a jar': 'jar', 'a plate, set': 'plate', 'thigh bone': 'long_bone',
  'cassette player': '=cassette_player', 'bed frame': '=old_bed_frame', 'wheel rim': '=rusted_wheel_rim_01', dustbin: '=metal_trash_can', 'tin can': '=can_rusted' };
// not these: the four-track keeps its own; stones and the tall glass are made elsewhere; a thing with no shape of its own has nothing to fit to
const NOT = new Set(['boulder', 'piano string', 'horned skull', 'loose bone', 'washing machine', 'four-track', 'stone', 'flat stone', 'a tall glass', 'loose floorboard', 'pegs, a reel of tape, and heads']);
const HANG = /hanging|chandelier|on a string|^chain$|coupling chain|net$/, idOf = n => ALIAS[n] || n.replace(/ /g, '_'), key = id => id[0] === '=' ? id.slice(1) : 'made_' + id;
const _b = new THREE.Box3(), _m = new THREE.Matrix4(), _inv = new THREE.Matrix4(), PERM = [[0, 1, 2, 0, 0, 0], [2, 1, 0, 0, Math.PI / 2, 0], [1, 0, 2, 0, 0, Math.PI / 2], [0, 2, 1, Math.PI / 2, 0, 0], [1, 2, 0, Math.PI / 2, 0, Math.PI / 2], [2, 0, 1, Math.PI / 2, Math.PI / 2, 0]];
function shapeBox(anchor) { const out = new THREE.Box3(); anchor.updateWorldMatrix(true, true); _inv.copy(anchor.matrixWorld).invert(); anchor.traverse(c => { if (!c.isMesh || c.userData.made || !c.geometry) return; if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); _b.copy(c.geometry.boundingBox).applyMatrix4(_m.multiplyMatrices(_inv, c.matrixWorld)); out.union(_b); }); return out; }
function swap(o, id) { const src = MODELS[key(id)], a = o.mesh; if (!src || !a || a.userData.dressed || o.dyn || a.isInstancedMesh) return false; const cb = shapeBox(a); if (cb.isEmpty()) return false; if (!src.userData.calm) { src.userData.calm = 1; src.traverse(c => { if (c.isMesh && c.material && c.material.metalness > 0.5) { c.material.envMapIntensity = 0.4; c.material.roughness = Math.max(c.material.roughness, 0.42); } }); } const cs = cb.getSize(new THREE.Vector3()), cc = cb.getCenter(new THREE.Vector3());
  const mb = new THREE.Box3().setFromObject(src), ms = mb.getSize(new THREE.Vector3()), cd = [Math.max(cs.x, 1e-3), Math.max(cs.y, 1e-3), Math.max(cs.z, 1e-3)], md = [Math.max(ms.x, 1e-3), Math.max(ms.y, 1e-3), Math.max(ms.z, 1e-3)], u = Math.max(...cd) / Math.max(...md);
  // which way up: the turn (if any) that brings the model's proportions nearest the shape's; the way it was made wins a near tie
  let best = 0, be = 1e9; PERM.forEach((p, i) => { let e = i ? 0.25 : 0; for (let k = 0; k < 3; k++) e += Math.abs(Math.log(cd[k] / (u * md[p[k]]))); if (e < be) { be = e; best = i; } }); const p = PERM[best];
  const g = new THREE.Group(), m = src.clone(true); m.traverse(c => { c.userData.made = 1; if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); m.rotation.set(p[3], p[4], p[5]); g.add(m); g.userData.made = 1;
  // each way fitted to the shape, but never pulled more than half again out of its own proportions
  const sc = [0, 1, 2].map(k => { const want = cd[k] / md[p[k]]; return id === 'vine' ? u : Math.min(u * 1.5, Math.max(u / 1.5, want)); }); g.scale.set(sc[0], sc[1], sc[2]); g.updateMatrixWorld(true); const fb = new THREE.Box3().setFromObject(g), fc = fb.getCenter(new THREE.Vector3());
  g.position.set(cc.x - fc.x, HANG.test(o.name) ? cb.max.y - fb.max.y : cb.min.y - fb.min.y, cc.z - fc.z);
  a.traverse(c => { if (c.isMesh && !c.userData.made) { c.userData.mat0 = c.material; c.material = HID; c.castShadow = false; } }); a.add(g); a.userData.dressed = id; if (id === 'lamp_standard' && PLACE.subLamp) { const L = PLACE.subLamp, w = a.getWorldPosition(new THREE.Vector3()), bx = new THREE.Box3().setFromObject(g), ex = [bx.max.x - w.x, w.x - bx.min.x, bx.max.z - w.z, w.z - bx.min.z], k = ex.indexOf(Math.max(...ex)), r = ex[k] - 0.17; L.bulb.scale.setScalar(0.45); L.bulb.position.set(w.x + (k === 0 ? r : k === 1 ? -r : 0), bx.max.y - 0.49, w.z + (k === 2 ? r : k === 3 ? -r : 0)); L.bulb.material = new THREE.MeshBasicMaterial({ color: 0, fog: true }); L.caged = true; L.bowl.visible = false; const p = L.bulb.position; L.L.position.set(p.x, p.y - 0.12, p.z); Object.assign(L.src, { x: p.x, y: p.y - 0.1, z: p.z }); }   // its bulb goes into the cage the made lamp has for it, the light with it; the glass bowl of the drawn lamp, which hung in the air beside it, is put away
  // when there is more than one of its name, this one is made itself
  if (o.d && o.d.m) { let n = 0; for (const q of objs) if (q.name === o.name && ++n > 1) break; if (n > 1) kin(g, o); }
  D.done++; D.by[id] = (D.by[id] || 0) + 1; return true; }
function tryObj(o) { if (!o || !o.name || !o.mesh || NOT.has(o.name) || o.trunk) return; const id = idOf(o.name); if (MODELS[key(id)]) swap(o, id); }
function arrived(id) { if (id === 'vine') { for (const v of PLACE.vines || []) swap({ name: 'vine', mesh: v }, id); for (const [x, y, z, ry, s, rz, rx] of (PLACE.climb || []).splice(0)) { const m = MODELS[key(id)].clone(true); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.setScalar(s); m.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); scene.add(m); } } for (const o of objs) if (o.name && idOf(o.name) === id) tryObj(o); }
function startDress() { for (const o of objs) tryObj(o); kinBare(objs); lateModels(arrived); onAdd.push(o => setTimeout(() => tryObj(o), 0)); }
export { D as DRESS, startDress, swap, LATE };
