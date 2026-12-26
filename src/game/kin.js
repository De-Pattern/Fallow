// No two alike to look at, as no two are alike to hear. A made model that stands in several places is bent, dented, worn and coloured for each of them by the traits its sound is grown from
// (matter.js: grow), so that a drum with a dull, loose sound is the dented, rusty one. Only the look: what is aimed at, swung and taken stays the shape it was fitted to.
import * as THREE from 'three';
import { Matter } from '../world/matter.js';
import { Q } from '../core/quality.js';
import { mark, crusted, MARKS } from './marks.js';

const V3 = THREE.Vector3, KIN = { n: 0, verts: 0, ms: 0, worst: 0, by: {} }, MAXV = 26000;
const dice = s => { let a = (s >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// what each family of stuff does in the years it has lain there: [bend along its length, twist, dents, how deep, slow unevenness, how far the colour wanders]
const WAYS = { metal: [0.02, 0.02, 4, 0.055, 0, 0.3], bronze: [0.01, 0, 2, 0.02, 0, 0.18], wood: [0.055, 0.16, 0, 0, 0.012, 0.24], bone: [0.045, 0.1, 0, 0, 0.014, 0.16], stone: [0, 0.08, 0, 0, 0.045, 0.2], clay: [0, 0, 0, 0, 0.012, 0.2], plastic: [0.01, 0.01, 1, 0.02, 0, 0.12], glass: [0, 0, 0, 0, 0, 0.14] };
// the map from the shape as made to the shape as it is, in the model's own box (-1..1 each way)
function bendOf(w, t, r, long, hang) { const [bend, twist, dents, deep, rough] = w, a = r() * 6.283, B = bend * (0.4 + 1.2 * r()) * (r() < 0.5 ? -1 : 1), T = twist * (r() * 2 - 1), D = [], u = (long + 1) % 3, v = (long + 2) % 3, worn = 0.5 + 0.9 * Math.min(1, (t.loose || 0) + (t.crust && t.crust[0] ? t.crust[0][1] * 0.5 : 0)); const n = Math.round(dents * (0.5 + r()) * worn); for (let i = 0; i < n; i++) { const q = r() * 6.283, y = -0.85 + 1.7 * r(), c = [0, 0, 0]; c[long] = y; c[u] = Math.cos(q); c[v] = Math.sin(q); D.push([c, 0.22 + 0.34 * r(), deep * (0.4 + 1.1 * r()) * worn]); }
  const f = [1.3 + r(), 1.1 + r(), 1.7 + r()], p = [r() * 6, r() * 6, r() * 6];
  return (q, o) => { const L = q[long]; o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; for (const [c, w0, k] of D) { const d = (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2, g = k * Math.exp(-d / (w0 * w0)); o[u] -= c[u] * g; o[v] -= c[v] * g; }
    if (rough) { o[u] += rough * Math.sin(q[long] * f[0] * 2.4 + q[v] * f[1] + p[0]); o[v] += rough * Math.sin(q[long] * f[2] * 2 + q[u] * f[1] + p[1]); o[long] += rough * 0.7 * Math.sin(q[u] * f[0] + q[v] * f[2] + p[2]); }
    if (T) { const h = T * (hang ? L - 1 : L), c = Math.cos(h), s = Math.sin(h), x = o[u], y = o[v]; o[u] = x * c - y * s; o[v] = x * s + y * c; } if (B) { const h = hang ? (L - 1) * 0.5 : L, b = B * (h * h - (hang ? 0 : 0.33)); o[u] += Math.cos(a) * b * 2; o[v] += Math.sin(a) * b * 2; } return o; }; }
// g: the fitted model; o: the thing. inv: from world to the model's space is not needed, everything is done in each mesh's own space through the box of the whole
function makeKin(g, o) { if (!Matter || !o.d || !o.d.m || !o.d.sid) return false; const t = Matter.grow(o.d.m, 1), fam = (Matter.M[o.d.mat] || [])[3], w = WAYS[fam]; if (!w || /^(string|membrane|leaf|mesh|coil|cluster|soft)$/.test(t.form)) return false; let nv = 0; const ms = []; g.traverse(c => { if (c.isMesh && !c.isSkinnedMesh && !c.isInstancedMesh && c.geometry.attributes.position) { nv += c.geometry.attributes.position.count; ms.push(c); } }); if (!ms.length) return false;
  const t0 = performance.now(), r = dice(o.d.sid ^ 0x5bd1e995), hang = /hanging|on a string/.test(o.name);
  // colour: rustier, greyer, darker, by its crust
  const k = w[5], cr = t.crust && t.crust[0] ? t.crust[0][1] : 0.3, dark = 1 - k * (0.1 + 0.55 * cr) * (0.4 + r()), warm = fam === 'metal' ? k * (cr - 0.35) * 0.7 : k * 0.3 * (r() - 0.5), mats = new Map(); for (const c of ms) { const one = m => { if (!m || !m.color) return m; if (!mats.has(m)) { const q = m.clone(); q.onBeforeCompile = m.onBeforeCompile; q.customProgramCacheKey = m.customProgramCacheKey; q.color.multiply(new THREE.Color(dark * (1 + warm), dark, dark * (1 - warm))); if (q.roughness !== undefined && fam !== 'glass') q.roughness = Math.min(1, q.roughness * (0.9 + 0.25 * cr)); if (fam !== 'glass' && q.isMeshStandardMaterial) { c.updateWorldMatrix(true, false); crusted(q, t, new V3().setFromMatrixScale(c.matrixWorld).x, Math.min(1.2, Math.max(0.12, o.r || 0.4)), dice(o.d.sid ^ 0x31c7)); } mats.set(m, q); } return mats.get(m); }; c.material = Array.isArray(c.material) ? c.material.map(one) : one(c.material); }
  if (fam !== 'glass' && nv <= MAXV) { g.updateMatrixWorld(true); const box = new THREE.Box3(), inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), M = ms.map(c => new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld)), b = new THREE.Box3(); ms.forEach((c, i) => { if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); box.union(b.copy(c.geometry.boundingBox).applyMatrix4(M[i])); });
    // g is scaled by its fit: the longest way is judged after it
    const mid = box.getCenter(new V3()).toArray(), half = box.getSize(new V3()).toArray().map(v => Math.max(1e-5, v / 2)), real = half.map((v, i) => v * Math.abs(g.scale.getComponent(i))), up = hang ? 1 : real.indexOf(Math.max(...real)), F = bendOf(w, t, r, up, hang), thick = Math.max(real[(up + 1) % 3], real[(up + 2) % 3]), sc = [0, 1, 2].map(i => i === up ? 1 : thick / real[i]), q = [0, 0, 0], a = [0, 0, 0], P = new V3(), N = new V3(), T1 = new V3(), T2 = new V3(), A = new V3(), B1 = new V3(), B2 = new V3();
    // in the box's own measure a thin thing is not bent by its thinness: the two short ways move by the thicker of them, and only a tenth as far where the thing is flat
    const put = (x, out) => { for (let i = 0; i < 3; i++) q[i] = (x.getComponent(i) - mid[i]) / half[i]; F(q, a); return out.set(...[0, 1, 2].map(i => x.getComponent(i) + (a[i] - q[i]) * half[i] * Math.min(3, i === up ? 1 : sc[i]))); };
    ms.forEach((c, j) => { const G0 = c.geometry, G = G0.clone(), ps = G0.attributes.position, ns = G0.attributes.normal, n = ps.count, np = new Float32Array(n * 3), nn = ns ? new Float32Array(n * 3) : null, m = M[j], mi = m.clone().invert(), nm = new THREE.Matrix3().getNormalMatrix(m), ni = new THREE.Matrix3().getNormalMatrix(mi), eps = Math.min(...half) * 0.02 + 1e-5;
      for (let i = 0; i < n; i++) { P.fromBufferAttribute(ps, i).applyMatrix4(m); put(P, A); if (nn) { N.fromBufferAttribute(ns, i).applyMatrix3(nm).normalize(); T1.set(Math.abs(N.x) < 0.8 ? 1 : 0, Math.abs(N.x) < 0.8 ? 0 : 1, 0).cross(N).normalize(); T2.crossVectors(N, T1); put(B1.copy(P).addScaledVector(T1, eps), B1); put(B2.copy(P).addScaledVector(T2, eps), B2); N.crossVectors(B1.sub(A), B2.sub(A)).normalize(); N.applyMatrix3(ni).normalize(); nn[i * 3] = N.x; nn[i * 3 + 1] = N.y; nn[i * 3 + 2] = N.z; } A.applyMatrix4(mi); np[i * 3] = A.x; np[i * 3 + 1] = A.y; np[i * 3 + 2] = A.z; }
      G.setAttribute('position', new THREE.BufferAttribute(np, 3)); if (nn) G.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); G.computeBoundingBox(); G.computeBoundingSphere(); c.geometry = G; }); KIN.verts += nv; }
  if (nv <= MAXV) try { mark(g, ms, t, fam, r); } catch (e) { console.warn('marks: ' + o.name, e); }
  KIN.n++; KIN.by[o.name] = (KIN.by[o.name] || 0) + 1; { const ms = performance.now() - t0; KIN.ms += ms; if (ms > KIN.worst) KIN.worst = ms; } return true; }

// one at a time, between frames, so that forty ribs arriving together are not felt. Not on a phone or at low quality, where every copy sharing one shape is worth more
const wait = []; let going = 0; function next() { const q = wait.shift(); if (!q) { going = 0; return; } try { makeKin(...q); } catch (e) { console.warn('kin: ' + q[1].name, e); } setTimeout(next, 40); }
function kin(g, o) { if (Q.phone || Q.name === 'low') return; wait.push([g, o]); if (!going) { going = 1; setTimeout(next, 40); } }

// what stands in the world as a scan or a shape of its own, and so is never dressed
const BARE = new Set(['oil drum', 'bottle', 'small bottle', 'demijohn', 'wagon wheel', 'standing stone']);
function kinBare(objs) { const n = {}; for (const o of objs) n[o.name] = (n[o.name] || 0) + 1; for (const o of objs) if (BARE.has(o.name) && n[o.name] > 1 && o.mesh && !o.mesh.isInstancedMesh && !o.mesh.userData.dressed && !o.dyn) kin(o.mesh, o); }

KIN.marks = MARKS;
export { KIN, kin, kinBare };
