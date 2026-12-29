// The water's edge, cut fine. The country is drawn in triangles three metres and more across, and where one of those went into the sea the shore was a straight line with corners. Every triangle that has an
// edge near the sea's level is cut into many here and laid on the true ground. What decides is the edge, not the triangle: two that share one always agree about it, so nothing gapes.
import * as THREE from 'three';
import { SEA_Y, EDGE, groundH } from './land.js';
import { sstep } from '../core/util.js';

const near = (xa, ya, za, xb, yb, zb) => Math.max(Math.abs(xa), Math.abs(za)) > EDGE && Math.max(Math.abs(xb), Math.abs(zb)) > EDGE && Math.min(ya, yb) < SEA_Y + 0.9 && Math.max(ya, yb) > SEA_Y - 1.5;
// geo: indexed triangles. Those that are near are taken out of its index and come back as {pos, nor, uv}, cut n to an edge; into(x, z) says which of several heaps a triangle goes to
async function cutShore(geo, n, into, rest) { const P = geo.attributes.position, N = geo.attributes.normal, T = geo.attributes.uv, a = geo.index.array, keep = [], out = [], E = 0.5; let did = 0;
  for (let k = 0; k < a.length; k += 3) { const v = [a[k], a[k + 1], a[k + 2]], x = v.map(i => P.getX(i)), y = v.map(i => P.getY(i)), z = v.map(i => P.getZ(i)), e = [near(x[1], y[1], z[1], x[2], y[2], z[2]), near(x[2], y[2], z[2], x[0], y[0], z[0]), near(x[0], y[0], z[0], x[1], y[1], z[1])];   // e[i]: the edge over against corner i
    if (!e[0] && !e[1] && !e[2]) { keep.push(k); continue; } const h = into((x[0] + x[1] + x[2]) / 3, (z[0] + z[1] + z[2]) / 3), O = out[h] || (out[h] = { pos: [], nor: [], uv: [], ix: [] }), o0 = O.pos.length / 3, row = i => o0 + i * (i + 1) / 2, mix = (A, c, w) => A(v[0], c) * w[0] + A(v[1], c) * w[1] + A(v[2], c) * w[2], pc = (i, c) => P.array[i * 3 + c], nc = (i, c) => N.array[i * 3 + c], tc = (i, c) => T.array[i * 2 + c];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= i; j++) { const w = [1 - i / n, (i - j) / n, j / n], X = mix(pc, 0, w), Z = mix(pc, 2, w), Y = mix(pc, 1, w); let t = 1; for (let q = 0; q < 3; q++) if (!e[q]) t *= sstep(0, 0.5, w[q]); /* a corner belongs to the big triangles as well: it is on the ground already */
      const g = t > 0 ? [groundH(X - E, Z) - groundH(X + E, Z), 2 * E, groundH(X, Z - E) - groundH(X, Z + E)] : [0, 1, 0], m = Math.hypot(...g), tn = t * Math.min(1, 3 * (1 - Math.max(...w))); O.pos.push(X, t > 0 ? Y + (groundH(X, Z) - Y) * t : Y, Z); for (let c = 0; c < 3; c++) O.nor.push(mix(nc, c, w) * (1 - tn) + g[c] / m * tn); O.uv.push(mix(tc, 0, w), mix(tc, 1, w));
      if (i < n) { const p = row(i) + j, q = row(i + 1) + j; O.ix.push(p, q, q + 1); if (j < i) O.ix.push(p, q + 1, p + 1); } }
    if (rest && ++did % 24 === 0) await rest(4); }
  /* read again: somebody may have changed one of the others meanwhile (the hole in the church's floor) */ const now = geo.index.array, ix = new Uint32Array(keep.length * 3); keep.forEach((k, i) => { ix[i * 3] = now[k]; ix[i * 3 + 1] = now[k + 1]; ix[i * 3 + 2] = now[k + 2]; }); geo.setIndex(new THREE.BufferAttribute(ix, 1)); return out; }
const made = o => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2)); g.setIndex(o.ix); g.computeBoundingSphere(); g.computeBoundingBox(); return g; };
export { cutShore, made };
