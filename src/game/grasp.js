// Where on a thing the hand is, for the engine of touch: a line from the eye through what is looked at, met with the thing's own surface, and the point it meets said as two numbers (spot.js).
// The surface is looked for afresh a few times a second. Between, the hand slides over the plane it last touched, so that a scrape moves smoothly and a blow is never late.
import * as THREE from 'three';
import { camera } from '../world/gfx.js';
import { objs } from '../world/things.js';
import { post } from '../core/audio.js';
import { G, P } from './state.js';
import { SET } from './settings.js';
import { spotOn } from './spot.js';

const V3 = THREE.Vector3, RAY = new THREE.Raycaster(), GR = { o: null, t: -1e9, hit: 0, n: 0, casts: 0, last: null, sent: 0, dir: 1 };
const _p = new V3(), _q = new V3(), _m = new THREE.Matrix4(), _b = new THREE.Box3(), plane = new THREE.Plane(), nor = new V3(), n3 = new THREE.Matrix3(), boxes = new WeakMap();
// a model's box in its own space, measured once
function boxOf(m) { let b = boxes.get(m); if (b && b.dressed === m.userData.dressed) return b; b = new THREE.Box3(); b.dressed = m.userData.dressed; m.updateWorldMatrix(true, true); const inv = _m.copy(m.matrixWorld).invert(), k = new THREE.Matrix4(); m.traverse(q => { if (!q.isMesh || !q.geometry || !q.geometry.attributes || !q.geometry.attributes.position) return; if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); b.union(_b.copy(q.geometry.boundingBox).applyMatrix4(k.multiplyMatrices(inv, q.matrixWorld))); }); boxes.set(m, b); return b; }
function look(o) { const now = performance.now(), dir = G.lookDir; RAY.ray.origin.copy(camera.position); if (dir) RAY.ray.direction.copy(dir).normalize(); else camera.getWorldDirection(RAY.ray.direction);
  const m = o.mesh || o.g; if (GR.o !== o || now - GR.t > 220) { GR.o = o; GR.t = now; GR.hit = 0; GR.casts++; RAY.near = 0.05; RAY.far = (o.far || 3.2) + (o.r || 0.5) + 2; let h = null; if (m && m.isObject3D) try { h = RAY.intersectObject(m, true).find(q => q.object.isMesh && q.face && !q.object.isSkinnedMesh); } catch (e) { h = null; }
    if (h && h.point.distanceTo(o.pos) < (o.r || 0.5) * 2.5 + 1.2) { GR.hit = 1; nor.copy(h.face.normal).applyMatrix3(n3.getNormalMatrix(h.object.matrixWorld)).normalize(); plane.setFromNormalAndCoplanarPoint(nor, h.point); _p.copy(h.point); return true; }
    plane.setFromNormalAndCoplanarPoint(nor.copy(RAY.ray.direction).negate(), o.pos); }
  return !!RAY.ray.intersectPlane(plane, _p); }
// [along it, across it or round it] or null if it is not what is looked at
function placeOn(o) { if (!o || !o.d || !o.d.m || G.target !== o || !o.pos) return null; if (!look(o)) return null; const m = o.mesh || o.g, r = o.r || 0.5, f = o.d.m.form; let s; GR.n++;
  if (GR.hit && m) { const b = boxOf(m); if (!b.isEmpty()) { _q.copy(_p).applyMatrix4(_m.copy(m.matrixWorld).invert()); s = spotOn(_q.toArray(), b.min.toArray(), b.max.toArray(), f); } }
  if (!s) { _q.copy(_p).sub(o.pos); s = spotOn(_q.toArray(), [-r, -r * 1.1, -r], [r, r * 1.1, r], f); }   // no surface of its own to meet: a ball of its size, a little taller than wide
  if (!(s[0] - s[0] === 0) || !(s[1] - s[1] === 0)) return null; if (GR.last && GR.last[2] === o.id && Math.abs(s[0] - GR.last[0]) > 0.002) GR.dir = s[0] > GR.last[0] ? 1 : -1; GR.last = [s[0], s[1], o.id, GR.hit]; if (o.along !== undefined) s[0] = o.along;   /* a long thing that follows the eye: how far along it he is, told by whoever moves it */ return s; }
// what stands near is grown before it is touched, one at a time, out of hearing
let nt = 0, was = ''; function graspFrame(dt) { if ((nt -= dt) > 0 || !G.started) return; nt = 1; const near = []; for (const o of objs) { if (!o.d || !o.d.m || !o.pos) continue; const d = Math.hypot(o.pos.x - P.x, o.pos.z - P.z); if (d < 6 && Math.abs(o.pos.y - P.y) < 5) near.push([d, o]); } near.sort((a, b) => a[0] - b[0]); const L = near.slice(0, 24), k = L.map(q => q[1].id).sort().join(); if (k === was) return; was = k; if (L.length) { post({ type: 'matter', op: 'near', list: L.map(q => [q[1].id, q[1].d]) }); GR.sent += L.length; } }
// the settings page: touched things as they are now, or as they were. Rain and wind on things are left to the old voices, so that a storm never takes the places the hands need
const applyTouch = () => post({ type: 'matter', op: 'set', off: SET.oldTouch ? 1 : 0, kinds: { 1: 1, 2: 1, 3: 1, 6: 1, 7: 1, 8: 1, 9: 1, 13: 1, 14: 1, 15: 1, 16: 1, 17: 1, 18: 1, 19: 1, 20: 1 } });
G.applyTouch = applyTouch; applyTouch();

export { GR as GRASP, placeOn, graspFrame, applyTouch };
