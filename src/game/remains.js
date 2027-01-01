// Someone who sat down against what was left of a tree, out in the open where hardly anything grows, and did not get up. The made model is bones a piece at a time
// against a cut trunk with its roots round them: what is pulled away is gone from it. Loaded last, so that nothing made before it changes its name in a kept game.
import { MODELS } from '../world/assets.js';
import { SITES, groundH } from '../world/land.js';
import { scene } from '../world/gfx.js';
import { objs, colliders, addObj, part } from '../world/things.js';
import * as THREE from 'three';
import { P, say } from './state.js';
import { THIN } from './bones.js';
import { snag } from '../world/oldtree.js';

const X = SITES.stones[0] + 3, Z = SITES.stones[1] - 25, RE = { x: X, z: Z, m: MODELS.made_skeleton_tree || null, off: [], told: 0, o: null, trunk: null };
// in the order they come away: the piece given, and which of the model's own bones it was
const ORDER = [['rib', 'rib_5_L'], ['rib', 'rib_7'], ['arm bone', 'humerus'], ['shin bone', 'tibia_L'], ['jawbone', 'jaw']];
if (RE.m) { const g = new THREE.Group(), y = groundH(X, Z), yaw = 0.95, fx = -Math.sin(yaw), fz = -Math.cos(yaw); g.position.set(X, y - 0.015, Z); g.rotation.order = 'YXZ'; g.rotation.set(Math.atan2(groundH(X + fx * 0.9, Z + fz * 0.9) - groundH(X - fx * 0.4, Z - fz * 0.4), 1.3) * 0.9, yaw, 0);
  // the model's own trunk was a fluted drum and its roots were planks: old wood stands in their place, snapped off at the height of a man's chest, and the roots come round and over the arms
  { const gone = []; RE.m.traverse(c => { if (c !== RE.m && /^(bark|roots)/.test(c.name)) gone.push(c); }); for (const c of gone) c.visible = false; const A = s => [[[s * 0.17, 0.62, 0.3], [s * 0.31, 0.6, 0.1], [s * 0.27, 0.53, -0.1], [s * 0.13, 0.42, -0.17], [s * 0.1, 0.3, -0.16], [s * 0.27, 0.12, -0.2], [s * 0.42, -0.06, -0.3]], 0.046, 0.016], L = s => [[[s * 0.2, 0.34, 0.26], [s * 0.32, 0.3, 0.1], [s * 0.3, 0.3, -0.1], [s * 0.15, 0.25, -0.22], [s * 0.1, 0.1, -0.28], [s * 0.05, -0.05, -0.4]], 0.032, 0.01];
    const t = snag({ seed: 207, r: 0.235, h: 1.24, lean: 0.03, roots: 6, limbs: [A(1), A(-1), L(1), L(-1), [[[0.1, 0.86, 0.17], [0.2, 0.72, 0.04], [0.06, 0.6, -0.13], [-0.12, 0.47, -0.16], [-0.22, 0.34, -0.03], [-0.3, 0.12, 0.06]], 0.024, 0.008]], stubs: [[0.95, 2.4, 0.24, 0.3], [0.7, 0.5, 0.16, 0.26, 'saw']] }); t.position.set(0, 0, 0.36); RE.m.add(t); }
  RE.m.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); g.add(RE.m); scene.add(g); RE.g = g; colliders.push({ x: X - fx * 0.28, z: Z - fz * 0.28, r: 0.42 }); THIN.push({ x: X, z: Z, r: 4.6 });
  const hold = new THREE.Group(); scene.add(hold); const o = RE.o = addObj({ name: 'bones against a trunk', mat: 'bone', size: 0.9, mesh: hold, pos: new THREE.Vector3(X + fx * 0.15, y + 0.5, Z + fz * 0.15), r: 0.5, verbs: 'srb', far: 3, world: 1, tear: [part('rib', 'bone', 1.2, 'bar', { stick: 1 }), part('rib', 'bone', 1.1, 'bar', { stick: 1 }), part('hollow bone', 'bone', 1, 'tube', { stick: 1 }), part('hollow bone', 'bone', 1.1, 'tube', { stick: 1 }), part('jawbone', 'bone', 0.5, 'bar', { stick: 1 })], tears: ORDER.length, torn: () => off(RE.off.length) }); o.id = 'retree';
  const t = RE.trunk = addObj({ name: 'what is left of a tree', mat: 'hollow', size: 1.3, pos: new THREE.Vector3(X - fx * 0.3, y + 1.0, Z - fz * 0.3), r: 0.36, verbs: 'sr', far: 3, d: { body: 'hollow', bsize: 1.5 } }); t.id = 'retrunk'; }
function off(i) { const e = ORDER[i]; if (!e || !RE.m) return; const n = RE.m.getObjectByName(e[1]); if (n) n.visible = false; RE.off.push(e[1]); }
function updateRemains() { if (!RE.g) return; const d = Math.hypot(P.x - X, P.z - Z); RE.g.visible = d < 130; if (!RE.told && d < 5) { RE.told = 1; say('Someone sat down against what was left of a tree. The roots have them by the arms.', 6); } }
const remainsPlain = () => ({ n: RE.off.length, told: RE.told }), restoreRemains = s => { if (!s || !RE.o || objs.indexOf(RE.o) < 0) return; RE.told = s.told || 0; while (RE.off.length < (s.n || 0)) { off(RE.off.length); RE.o.tears--; RE.o.tn = (RE.o.tn || 0) + 1; } };
export { RE as REMAINS, updateRemains, remainsPlain, restoreRemains };
