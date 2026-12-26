// The church's organ: an oak case, its console and bench (tools/blender/organ.py), and nineteen pipes standing on it. Nine pipes were here from the beginning, and each keeps what it was: its number, its note, its
// size, its grain and what may be taken. Ten more stand between them, on the notes of the same scale those nine left out (D dorian, from the D under the bass stave), so that the front is whole.
import * as THREE from 'three';
import { shell } from './fit.js';
import { addObj, colliders } from './things.js';
import { Q } from '../core/quality.js';

const HZ = [73.42, 82.41, 87.31, 98, 110, 123.47, 130.81, 146.83, 164.81, 174.61, 196, 220, 246.94, 261.63, 293.66, 329.63, 349.23, 392, 440];
// where each stands, the lowest first: the towers, then from the middle outward by turns (as in organ.py): across, foot, out from the wall, length, half its width
const AT = HZ.map((_, k) => { if (k < 6) return [[-1.74, 1.74, -1.995, 1.995, -1.485, 1.485][k], 1.192, 0.5, k < 2 ? 2.42 : 2.12, k < 2 ? 0.066 : 0.06]; const i = k - 6, j = ((i + 1) >> 1) * (i % 2 ? -1 : 1), q = Math.abs(j) / 6; return [j * 0.182, 1.658, 0.43, 1.86 - 0.8 * Math.pow(q, 1.45), 0.062 - 0.017 * q]; });
const RANK = [], HID = new THREE.MeshBasicMaterial({ visible: false }), modes = hz => ({ f: [1, 2, 3, 4, 5, 6].map(k => hz * k * (1 + 0.004 * k)), t: [0.9, 0.75, 0.6, 0.45, 0.35, 0.25], g: [1, 0.6, 0.42, 0.28, 0.2, 0.14] });
const metal = m => { if (m.name === 'tin') { m.metalness = 0.62; m.roughness = 0.4; m.color.setRGB(0.36, 0.4, 0.375); } else if (m.name === 'lip') { m.metalness = 0.7; m.roughness = 0.3; m.color.setRGB(0.72, 0.73, 0.69); } else if (m.name === 'oak') m.color.setRGB(1.35, 1.3, 1.25); };   // tin gone dull, burnished at the lips; not all mirror, for there is little in a dark church for it to show
let O = null;
// first: the nine; mat: their metal until the model comes; box: what stood for the case
function organ(cx, cz, y, L, first, mat, box) { const fy = y + 0.08, zw = cz - L; O = { x: cx, z: zw, fy }; const size = hz => { const w = first.map(o => [Math.log(o.pipe.hz), o.d.size]), l = Math.log(hz); for (let i = 1; i < w.length; i++) if (l <= w[i][0]) return w[i - 1][1] + (w[i][1] - w[i - 1][1]) * (l - w[i - 1][0]) / (w[i][0] - w[i - 1][0]); return 0.6; };
  HZ.forEach((hz, k) => { const [px, foot, f, len, r] = AT[k], geo = new THREE.CylinderGeometry(r, r, len, 10); let o = first.find(q => Math.abs(q.pipe.hz - hz) < 0.01); if (o) { o.mesh.geometry.dispose(); o.mesh.geometry = geo; o.mesh.position.set(cx + px, fy + foot + len / 2, zw + f); o.pos.copy(o.mesh.position); }
    else { const m = new THREE.Mesh(geo, mat); m.position.set(cx + px, fy + foot + len / 2, zw + f); m.castShadow = m.receiveShadow = true; box.parent.add(m); o = addObj({ own: 'orgp' + k, name: 'organ pipe', mat: 'pipe', size: size(hz), mesh: m, verbs: 'srw', far: 4, pipe: { kind: 'organ', hz, oct: -1 }, d: { plain: 1, ring: 1, modes: modes(hz) }, take: null }); }
    o.r = 0.3; o.mesh.updateMatrixWorld(true); RANK.push({ o, x: cx + px, z: zw + f, y0: fy + foot + 0.1, y1: fy + foot + len - 0.05, len }); });
  const c = (x0, x1, z0, z1) => colliders.push({ x0: cx + x0, x1: cx + x1, z0: zw + z0, z1: zw + z1 }); c(-2.4, 2.4, 0, 1.12); c(-0.98, 0.98, 1, 1.62); c(-0.8, 0.8, 1.62, 2.24);
  shell(Q.name === 'low' || Q.phone ? 'organ_low' : 'organ', [cx, fy, zw], { olds: [box], far: 70, then: g => { for (const [k, q] of RANK.entries()) { const n = g.getObjectByName('pipe_' + String(k).padStart(2, '0')); if (!n) continue; const m = q.o.mesh; m.material = HID; m.castShadow = false; m.userData.dressed = 'organ'; n.traverse(e => { e.matrixAutoUpdate = true; e.userData.made = 1; }); m.attach(n); n.updateMatrixWorld(true); } g.traverse(c => { if (c.isMesh && /^(tin|lip|oak)$/.test(c.material.name)) metal(c.material); }); for (const q of RANK) q.o.mesh.traverse(c => { if (c.isMesh && c !== q.o.mesh) metal(c.material); }); } }); }
// a pipe is a long thing and they stand close: the one looked at is the one the look passes nearest, and it is touched where the look meets it
function organLook(eye, look) { if (!O || Math.abs(eye.x - O.x) > 6 || eye.z - O.z > 7 || eye.z < O.z || Math.abs(eye.y - O.fy) > 4) return; for (const q of RANK) { const t = look.z < -0.15 ? (q.z - eye.z) / look.z : 2; q.o.pos.y = Math.min(q.y1, Math.max(q.y0, eye.y + look.y * t)); } }
export { organ, organLook, RANK };
