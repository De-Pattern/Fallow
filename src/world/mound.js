// The land over the pipes: the tunnel, the culvert and the underpass run through real banks of earth. The shape of each is arithmetic (land.js: MOUNDS, moundAt); here it is given a skin of the
// country's own soil, close enough set for a slope to look like one. Beyond each mouth the bank is cut back so that only the mouth shows. The map that grass and rain read has the banks in it.
import * as THREE from 'three';
import { MOUNDS, moundAt, landH } from './land.js';
import { terrain } from './ground.js';
import { scene } from './gfx.js';
import { colliders } from './things.js';

const line = (a, b, st, keep) => { const s = new Set(keep.filter(v => v > a && v < b).map(v => +v.toFixed(3))), n = Math.ceil((b - a) / st); for (let i = 0; i <= n; i++) { const v = a + (b - a) * i / n; if (![...s].some(k => Math.abs(k - v) < st * 0.45)) s.add(+v.toFixed(3)); } return [...s].sort((p, q) => p - q); };
const BANKS = MOUNDS.map(M => { const E = M.L / 2, st = 0.55, xs = line(-E - M.ex, E + M.ex, st, [-E + 0.2, E - 0.2, E, -E, E + M.out, -E - M.out]), zs = line(-M.c - M.run * 1.35, M.c + M.run * 1.35, st, [-M.c, M.c, -M.c - 0.4, M.c + 0.4]), nx = xs.length, P = [], K = [], I = [];
  for (const dz of zs) for (const dx of xs) { const m = moundAt(M, dx, dz), g = landH(M.x + dx, M.z + dz); P.push(M.x + dx, m.k < 0.015 ? g - 0.12 : m.h, M.z + dz); K.push(m.k); }
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const cx = (xs[i] + xs[i + 1]) / 2, cz = Math.abs((zs[j] + zs[j + 1]) / 2), over = Math.abs(cx) - (E - 0.2), a = j * nx + i; if (cz < M.c && (over > 0 || M.open)) continue; if (Math.max(K[a], K[a + 1], K[a + nx], K[a + nx + 1]) < 0.015) continue; I.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, terrain.material); m.name = 'the bank over ' + M.name; m.castShadow = true; m.receiveShadow = true; scene.add(m);
  // the wall round each mouth cannot be walked through from in front, nor the earth beside it from the cutting
  for (const s of [-1, 1]) for (const q of [-1, 1]) { const x0 = M.x + s * (E - 0.35), x1 = M.x + s * (E + 0.05), z0 = M.z + q * (M.w + 0.5), z1 = M.z + q * (M.c + 0.2); if (!M.open) colliders.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) }); }
  return m; });
// what stands under a bank is not in the way of somebody on top of it
let done = 0; function underBanks() { if (done === colliders.length) return; done = colliders.length; for (const c of colliders) { if (c.um !== undefined) continue; const x = c.r ? c.x : (c.x0 + c.x1) / 2, z = c.r ? c.z : (c.z0 + c.z1) / 2; c.um = MOUNDS.some(M => Math.abs(x - M.x) < M.L / 2 + 0.3 && Math.abs(z - M.z) < M.c + 0.3) ? 1 : 0; } }
export { BANKS, underBanks };
