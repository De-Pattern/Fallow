// Rays into a shape that stands still, many at a time: its triangles are sorted once into boxes of space, and a ray looks only into the boxes it goes through, nearest first. The same answers as three's own
// raycast (either side of a face counts), which looks at every triangle of the shape for every ray: the cave grew its crystals that way, and the game stood still for half a minute while it did.
import * as THREE from 'three';

function rayGrid(geo, cell = 0.7) {
  const p = geo.attributes.position, ix = geo.index, N = (ix ? ix.count : p.count) / 3 | 0, V = new Float64Array(N * 9);
  for (let i = 0; i < N * 3; i++) { const k = ix ? ix.getX(i) : i; V[i * 3] = p.getX(k); V[i * 3 + 1] = p.getY(k); V[i * 3 + 2] = p.getZ(k); }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < V.length; i++) { const a = i % 3; if (V[i] < lo[a]) lo[a] = V[i]; if (V[i] > hi[a]) hi[a] = V[i]; }
  for (let a = 0; a < 3; a++) { lo[a] -= 1e-3; hi[a] += 1e-3; }
  while ((hi[0] - lo[0]) * (hi[1] - lo[1]) * (hi[2] - lo[2]) / cell ** 3 > 2e6) cell *= 1.3;
  const n = [0, 1, 2].map(a => Math.max(1, Math.ceil((hi[a] - lo[a]) / cell))), at = (x, a) => Math.min(n[a] - 1, Math.max(0, Math.floor((x - lo[a]) / cell)));
  // two passes: how many in each box, then which
  const start = new Uint32Array(n[0] * n[1] * n[2] + 1), each = f => { for (let t = 0; t < N; t++) { const o = t * 9, r = [0, 1, 2].map(a => [at(Math.min(V[o + a], V[o + 3 + a], V[o + 6 + a]) - 1e-6, a), at(Math.max(V[o + a], V[o + 3 + a], V[o + 6 + a]) + 1e-6, a)]); for (let z = r[2][0]; z <= r[2][1]; z++) for (let y = r[1][0]; y <= r[1][1]; y++) for (let x = r[0][0]; x <= r[0][1]; x++) f((z * n[1] + y) * n[0] + x, t); } };
  each(c => { start[c + 1]++; }); for (let i = 1; i < start.length; i++) start[i] += start[i - 1]; const fill = start.slice(), list = new Uint32Array(start[start.length - 1]); each((c, t) => { list[fill[c]++] = t; });
  // how far along the ray a triangle is, or -1
  const hitT = (t, o, d) => { const k = t * 9, ax = V[k], ay = V[k + 1], az = V[k + 2], ux = V[k + 3] - ax, uy = V[k + 4] - ay, uz = V[k + 5] - az, vx = V[k + 6] - ax, vy = V[k + 7] - ay, vz = V[k + 8] - az, qx = d.y * vz - d.z * vy, qy = d.z * vx - d.x * vz, qz = d.x * vy - d.y * vx, det = ux * qx + uy * qy + uz * qz; if (det === 0) return -1; const sx = o.x - ax, sy = o.y - ay, sz = o.z - az, u = (sx * qx + sy * qy + sz * qz) / det; if (u < 0 || u > 1) return -1; const rx = sy * uz - sz * uy, ry = sz * ux - sx * uz, rz = sx * uy - sy * ux, v = (d.x * rx + d.y * ry + d.z * rz) / det; if (v < 0 || u + v > 1) return -1; return (vx * rx + vy * ry + vz * rz) / det; };
  // o where from, d which way (made one metre long). null, or { t metres, p the point, n the face's normal turned to meet the ray }
  return (o, d) => { d.normalize(); const O = [o.x, o.y, o.z], W = [d.x, d.y, d.z]; let t0 = 0, t1 = 1e9; for (let a = 0; a < 3; a++) { if (W[a] === 0) { if (O[a] < lo[a] || O[a] > hi[a]) return null; continue; } let p0 = (lo[a] - O[a]) / W[a], p1 = (hi[a] - O[a]) / W[a]; if (p0 > p1) [p0, p1] = [p1, p0]; t0 = Math.max(t0, p0); t1 = Math.min(t1, p1); } if (t0 > t1) return null;
    const c = [0, 1, 2].map(a => at(O[a] + W[a] * t0, a)), next = c.map((q, a) => W[a] === 0 ? 1e9 : (lo[a] + (q + (W[a] > 0 ? 1 : 0)) * cell - O[a]) / W[a]), step = W.map(w => w === 0 ? 1e9 : cell / Math.abs(w)); let best = 1e9, bt = -1;
    for (;;) { const b = (c[2] * n[1] + c[1]) * n[0] + c[0]; for (let i = start[b]; i < start[b + 1]; i++) { const h = hitT(list[i], o, d); if (h >= 0 && h < best) { best = h; bt = list[i]; } } const a = next[0] < next[1] ? next[0] < next[2] ? 0 : 2 : next[1] < next[2] ? 1 : 2; if (best <= next[a] || next[a] > t1) break; c[a] += W[a] > 0 ? 1 : -1; if (c[a] < 0 || c[a] >= n[a]) break; next[a] += step[a]; }
    if (bt < 0) return null; const k = bt * 9, e = new THREE.Vector3(V[k + 6] - V[k + 3], V[k + 7] - V[k + 4], V[k + 8] - V[k + 5]), f = new THREE.Vector3(V[k] - V[k + 3], V[k + 1] - V[k + 4], V[k + 2] - V[k + 5]), nn = e.cross(f).normalize(); if (nn.dot(d) > 0) nn.negate(); return { t: best, p: new THREE.Vector3().copy(o).addScaledVector(d, best), n: nn }; }; }
export { rayGrid };
