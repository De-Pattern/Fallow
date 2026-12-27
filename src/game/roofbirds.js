// The nine starlings along the warehouse roof, each made as those on the Quiet's wires are (island/starling.js). They are made once somebody is near enough to see them, stand where the roof really is, shuffle along it now and then, and the one that
// sings opens its bill.   roofBirds([x, y, z] the middle of the ridge)  gives { sing(), update(dt) }
import * as THREE from 'three';
import { scene, camera } from '../world/gfx.js';
import { starlings as makeThem } from '../island/starling.js';

function roofBirds(at, n = 9) { const V3 = THREE.Vector3, rr = (a, b) => a + (b - a) * Math.random(), M = new THREE.Matrix4(), Qt = new THREE.Quaternion(), E = new THREE.Euler(), p = new V3(), one = new V3(1, 1, 1), ray = new THREE.Raycaster(), down = new V3(0, -1, 0); let S = null, roof = null, L = [], Q = [], wait = 0, looked = 0;
  // the roof under a place: the topmost thing of the warehouse's there
  const under = (x, z) => { ray.set(p.set(x, at[1] + 3, z), down); ray.far = 6; ray.camera = camera; const h = []; if (!roof) { const w = scene.getObjectByName('warehouse'); if (!w) return null; roof = []; (w.getObjectByName('roof') || w).traverse(o => { if (o.isMesh) roof.push(o); }); } for (const o of roof) o.raycast(ray, h); h.sort((a, b) => a.distance - b.distance); return h.length ? h[0].point.y : null; }, crest = x => { const y = [-0.03, 0, 0.03].map(d => under(x + d, at[2])).filter(v => v !== null); return y.length ? Math.max(...y) : null; };
  // one more of them to a frame, so that walking up to the warehouse never waits for them
  const seat = () => { const i = Q.length, x = i ? Q[i - 1].x + rr(0.3, 0.75) : at[0] - 5, y = crest(x); if (y === null) { Q = []; wait = 1.5; looked++; return; } Q.push({ x, y, z: at[2], x1: x, y0: y, y1: y, u: 1, sz: rr(0.92, 1.08), yaw: (i % 4 === 2 ? Math.PI : 0) + rr(-0.35, 0.35), cl: 'perch', ct: rr(0, 4), t: rr(4, 20) }); };
  return { get birds() { return L; }, sing() { const b = L[Math.random() * L.length | 0]; if (b && b.cl === 'perch') { b.cl = 'call'; b.ct = 0; } },
    update(dt) { const d = Math.hypot(camera.position.x - at[0], camera.position.z - at[2]); if (S) S.start(); if (d < 80) { if (!S && looked < 40 && (wait -= dt) < 0) { if (Q.length < n) seat(); else { S = makeThem(n, 0.29); scene.add(S.group); S.start(); L = Q; } }
        for (const [i, b] of L.entries()) { b.ct += dt; if (b.cl === 'call' && b.ct > S.clips.call.dur) { b.cl = 'perch'; b.ct = 0; } b.t -= dt; if (b.t < 0 && b.u >= 1) { b.t = rr(6, 26); const to = b.x + rr(-0.16, 0.16); if (L.every((o, k) => k === i || Math.abs(o.x - to) > 0.22)) { const y = crest(to); if (y !== null && Math.abs(y - b.y) < 0.1) { b.u = 0; b.x0 = b.x; b.x1 = to; b.y0 = b.y; b.y1 = y; } } } let lift = 0; if (b.u < 1) { b.u = Math.min(1, b.u + dt / 0.22); b.x = b.x0 + (b.x1 - b.x0) * b.u; b.y = b.y0 + (b.y1 - b.y0) * b.u; lift = 0.05 * Math.sin(Math.PI * b.u); }
          M.compose(p.set(b.x, b.y + lift, b.z), Qt.setFromEuler(E.set(0, b.yaw, 0)), one.setScalar(b.sz)); S.put(b, M, dt, camera.position.distanceTo(p)); } } if (S) S.done(); } }; }
export { roofBirds };
