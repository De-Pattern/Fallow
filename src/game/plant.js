// Feet put back where they stood after the back above them has been bent: the leg is aimed at the place again, and its middle joint opens or closes by what the turned hip has changed in the reach.
import * as THREE from 'three';
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), k = new THREE.Vector3(), ax = new THREE.Vector3(), r = new THREE.Quaternion(), pq = new THREE.Quaternion(), iq = new THREE.Quaternion();
const turnWorld = (o, q) => { o.parent.getWorldQuaternion(pq); iq.copy(pq).invert(); o.quaternion.premultiply(iq.multiply(q).multiply(pq)); o.updateMatrixWorld(true); };
// foot: { u, l, p: the upper bone, the lower bone, the paw; w: where the paw was, in the world }. Gives back how far off it still is
function plant(f) { let d = 0; for (let n = 0; n < 2; n++) { f.u.getWorldPosition(a); f.l.getWorldPosition(k); f.p.getWorldPosition(b); const L1 = a.distanceTo(k), L2 = k.distanceTo(b), want = Math.min((L1 + L2) * 0.999, a.distanceTo(f.w)), ang = D => Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2)))), by = ang(want) - ang(a.distanceTo(b));
    if (Math.abs(by) > 1e-5) { ax.copy(a).sub(k).cross(c.copy(b).sub(k)); if (ax.lengthSq() > 1e-12) { ax.normalize(); turnWorld(f.l, r.setFromAxisAngle(ax, by)); f.p.getWorldPosition(b); } }
    b.sub(a).normalize(); c.copy(f.w).sub(a).normalize(); turnWorld(f.u, r.setFromUnitVectors(b, c)); d = f.p.getWorldPosition(b).distanceTo(f.w); if (d < 2e-4) break; } return d; }
export { plant };
