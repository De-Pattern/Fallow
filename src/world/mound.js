// The land over the pipes: the tunnel, the culvert and the underpass run through real banks of earth. The shape of each is arithmetic (land.js: MOUNDS, moundAt); here it is given a skin of the
// country's own soil, close enough set for a slope to look like one. Beyond each mouth the bank is cut back so that only the mouth shows. The map that grass and rain read has the banks in it.
import * as THREE from 'three';
import { MOUNDS, cutOf, moundAt, landH } from './land.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { terrain } from './ground.js';
import { scene } from './gfx.js';
import { colliders } from './things.js';

const steps = (a, b, st, keep) => { const pts = [a, ...keep.filter(v => v > a && v < b), b], out = []; for (let i = 0; i < pts.length - 1; i++) { const n = Math.max(1, Math.ceil((pts[i + 1] - pts[i]) / st)); for (let k = 0; k < n; k++) out.push(pts[i] + (pts[i + 1] - pts[i]) * k / n); } out.push(b); return out; };
const BANKS = MOUNDS.map(M => { const E = M.L / 2, st = 0.5, xs = steps(-E - M.ex, E + M.ex, st, M.out ? [-E - M.out, -E, E, E + M.out] : [-E, E]), P = [], I = [];
  // three pieces that meet: the slope either side, its rows following the edge of the cutting, and the earth right over the passage
  const piece = (ax, rows, at, flip) => { const b0 = P.length / 3, nx = ax.length, K = []; for (const r of rows) for (const dx of ax) { const dz = at(dx, r), m = moundAt(M, dx, dz), x = M.x + dx, z = M.z + dz; P.push(x, m.k < 0.015 ? landH(x, z) - 0.25 : m.h, z); K.push(m.k); }
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; if (Math.max(K[a], K[a + 1], K[a + nx], K[a + nx + 1]) < 0.015) continue; const [p, q, r, s] = [a, a + 1, a + nx, a + nx + 1].map(v => v + b0); if (flip) I.push(p, q, r, q, s, r); else I.push(p, r, q, q, r, s); } };
  const rows = steps(0, M.run * 1.35, st, [0.25]); for (const s of [1, -1]) piece(xs, rows, (dx, r) => s * (cutOf(M, Math.abs(dx) - E) + r), s < 0); if (!M.open) piece(xs.filter(x => Math.abs(x) <= E + 1e-6), steps(-M.c0, M.c0, st, []), (dx, r) => r, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); { const w = mergeVertices(g, 1e-3); w.computeVertexNormals(); g.copy(w); }
  const m = new THREE.Mesh(g, terrain.material); m.name = 'the bank over ' + M.name; m.castShadow = true; m.receiveShadow = true; scene.add(m);
  // the wall round each mouth cannot be walked through from in front, nor the earth beside it from the cutting
  for (const s of [-1, 1]) for (const q of [-1, 1]) { const x0 = M.x + s * (E - 0.35), x1 = M.x + s * (E + 0.05), z0 = M.z + q * (M.w + 0.5), z1 = M.z + q * (M.c0 + 0.1); if (!M.open) colliders.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) }); }
  // and the wings, as a row of posts along each
  if (M.out) for (const sx of [-1, 1]) for (const q of [-1, 1]) for (let t = 0.1; t <= 1; t += 0.15) colliders.push({ x: M.x + sx * (E + M.out * t), z: M.z + q * (M.c0 + (M.c - M.c0) * t), r: 0.12, um: 1 });
  return m; });
// what stands under a bank is not in the way of somebody on top of it
let done = 0; function underBanks() { if (done === colliders.length) return; done = colliders.length; for (const c of colliders) { if (c.um !== undefined) continue; const x = c.r ? c.x : (c.x0 + c.x1) / 2, z = c.r ? c.z : (c.z0 + c.z1) / 2; c.um = MOUNDS.some(M => Math.abs(x - M.x) < M.L / 2 + 0.3 && Math.abs(z - M.z) < M.c + 0.3) ? 1 : 0; } }
export { BANKS, underBanks };
