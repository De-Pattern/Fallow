// The made buildings (the audit's sixteen, 23 December 2026). A place drawn in code keeps everything it is (its walls for walking and for the ear, its zone,
// its things, its sound) and is given a model for its look: the code's shell is no longer drawn once the model has come, and the model stands where the shell
// stood. A model is fetched when the walker first comes within `far` of its place, so nothing is added to the wait at the start.
import * as THREE from 'three';
import { askModel } from './assets.js';
import { scene } from './gfx.js';

const FITS = [], V = new THREE.Vector3();
// what the scene has been given since n0: the way a building's code says "these are my walls"
const since = n0 => scene.children.slice(n0);
// id: the model; at: [x, y, z]; o.yaw, o.scale (a number or [x, y, z]), o.olds: what it replaces, o.far, o.drop: nodes of the model not wanted (names or a RegExp),
// o.hollow: [x0, y0, z0, x1, y1, z1] in the model's own metres: whatever of it lies wholly inside that box is not drawn (the rooms the game already has, so
// that a model's own partitions do not stand across them), o.then(g, F): once it stands. Returns the record; F.g is the model once it is there
function shell(id, at, o) { const F = Object.assign({ id, x: at[0], y: at[1], z: at[2], yaw: 0, scale: 1, olds: [], far: 260, st: 0, g: null }, o || {}); FITS.push(F); return F; }
function hollow(g, b) { g.updateMatrixWorld(true); const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(); g.traverse(c => { if (!c.isMesh || !c.geometry.attributes.position || /^roof/.test(c.name) || (c.parent && /^roof/.test(c.parent.name))) return; const geo = c.geometry, P = geo.attributes.position, idx = geo.index ? geo.index.array : null, cnt = idx ? idx.length : P.count, keep = []; let cut = 0;
    for (let i = 0; i < cnt; i += 3) { const a = idx ? idx[i] : i, bb = idx ? idx[i + 1] : i + 1, cc = idx ? idx[i + 2] : i + 2; A.fromBufferAttribute(P, a); B.fromBufferAttribute(P, bb); C.fromBufferAttribute(P, cc); V.copy(A).add(B).add(C).multiplyScalar(1 / 3).applyMatrix4(c.matrixWorld); if (V.x > b[0] && V.x < b[3] && V.y > b[1] && V.y < b[4] && V.z > b[2] && V.z < b[5]) cut++; else keep.push(a, bb, cc); } if (!cut) return; const ng = geo.clone(); ng.setIndex(keep); c.geometry = ng; }); }
function stand(F, src) { const g = src.clone(true); if (F.hollow) hollow(g, F.hollow); g.position.set(F.x, F.y, F.z); g.rotation.y = F.yaw; if (Array.isArray(F.scale)) g.scale.set(F.scale[0], F.scale[1], F.scale[2]); else g.scale.setScalar(F.scale);
  const gone = []; g.traverse(c => { if (F.drop && c !== g && (F.drop instanceof RegExp ? F.drop.test(c.name) : F.drop.includes(c.name))) gone.push(c); if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); for (const c of gone) if (c.parent) c.parent.remove(c);
  scene.add(g); g.updateMatrixWorld(true); g.traverse(c => { c.matrixAutoUpdate = false; }); for (const m of F.olds) if (m) m.visible = false; F.g = g; F.st = 2; if (F.then) { try { F.then(g, F); } catch (e) { console.warn('fit: ' + F.id + ' after standing', e); } } }
function updateFits(px, pz) { for (const F of FITS) { if (F.st || Math.hypot(px - F.x, pz - F.z) > F.far) continue; F.st = 1; askModel(F.id).then(src => { if (src) stand(F, src); else F.st = 3; }).catch(() => { F.st = 3; }); } }
// a named part of a model that stands, freed to move again (a door, a hatch)
function partOf(F, name) { const n = F.g && F.g.getObjectByName(name); if (n) n.traverse(c => { c.matrixAutoUpdate = true; }); return n || null; }
export { FITS, shell, since, updateFits, partOf };
