// The water in a breathing hole. It is fitted to the hole it stands in: the ice all round is found at many heights (slice.js), and the sheet reaches just into it at whatever
// height it stands, so no edge of it shows and none comes through the cone. It lies well under the rim, rises and falls a little by itself, and a breath does to it what a breath does: dents it
// in the middle, drives rings out to the ice that come back, breaks it into foam when it is hard, and never lifts it out of its hole.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { clamp } from '../core/util.js';
import { slices } from './slice.js';

const LOW = Q.name === 'low', NA = LOW ? 28 : 56, NR = LOW ? 8 : 18, LV = 9;
// m: the model; cx, cz: the middle; top: the rim's height; R: about how wide; deep: how far under the rim to look
function well(g, m, water, cx, cz, top, R, mat) { m.updateMatrixWorld(true); const walls = []; m.traverse(c => { if (!c.isMesh) return; for (let q = c; q && q !== m; q = q.parent) if (q === water) return; walls.push(c); });
  const deep = Math.min(0.9, R * 0.95), prof = slices(walls, cx, cz, Array.from({ length: LV }, (_, l) => top - 0.05 - deep * (1 - l / (LV - 1))), NA, R * 1.6), full = prof.map(r => r.reduce((n, d) => n + (d >= 0 ? 1 : 0), 0) / NA);
  // where there is no ice at a height, what was found nearest above or below stands for it
  for (let a = 0; a < NA; a++) for (let l = 0; l < LV; l++) if (prof[l][a] < 0) { let b = -1; for (let d = 1; d < LV && b < 0; d++) { if (l + d < LV && prof[l + d][a] > 0) b = prof[l + d][a]; else if (l - d >= 0 && prof[l - d][a] > 0) b = prof[l - d][a]; } prof[l][a] = b < 0 ? R * 0.8 : -b; } for (const r of prof) for (let a = 0; a < NA; a++) r[a] = Math.abs(r[a]);
  let hi = LV - 1; while (hi > 1 && full[hi] < 0.97) hi--; const yOf = l => top - 0.05 - deep * (1 - l / (LV - 1)), cap = yOf(hi) - 0.05, rest = Math.max(yOf(0), Math.min(cap - 0.12, top - 0.05 - deep * 0.52));
  const P = new Float32Array((1 + NA * NR) * 3), C = new Float32Array(P.length).fill(1), I = []; for (let a = 0; a < NA; a++) { const b = (a + 1) % NA; I.push(0, 1 + b, 1 + a); for (let i = 0; i < NR - 1; i++) { const p = 1 + i * NA; I.push(p + a, p + b, p + NA + a, p + b, p + NA + b, p + NA + a); } }
  const geo = new THREE.BufferGeometry(); geo.setIndex(I); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); const me = new THREE.Mesh(geo, mat); me.position.set(cx, 0, cz); me.frustumCulled = false; me.renderOrder = 1; g.add(me); if (water) water.visible = false;
  const W = { me, rest, cap, top, R, k: 0, ph: 0, foam: 0, wide: prof, y: rest };
  W.step = (dt, t, blown, br) => { W.k += (blown - W.k) * Math.min(1, dt * (blown > W.k ? 5 : 1.6)); W.ph += dt * (5 + 9 * W.k); W.foam += (clamp((W.k - 0.35) * 1.5, 0, 1) - W.foam) * Math.min(1, dt * (W.k > W.foam ? 2.2 : 0.5)); const k = W.k, y = Math.min(cap, rest + 0.022 * br + 0.03 * k), l = clamp((y - yOf(0)) / deep * (LV - 1), 0, LV - 1.001), l0 = l | 0, f = l - l0, am = 0.0035 + 0.02 * k * Math.min(1, R); W.y = y;
    const at = (i, u, r, a) => { const x = Math.cos(a) * r, z = Math.sin(a) * r, d = r / R, w = Math.sin(d * 17 - W.ph) * 0.6 + Math.sin(d * 11 + W.ph * 0.63 + 2.1 * Math.sin(a * 2 + t * 0.4)) * 0.4, chop = Math.sin(x * 19 / R + t * 7.3) * Math.sin(z * 17 / R - t * 6.1) + 0.6 * Math.sin(x * 31 / R - z * 23 / R + t * 11), dent = Math.exp(-d * d * 9), h = am * w * (1 - 0.5 * u) + 0.005 * k * k * chop * Math.min(1, R) - 0.17 * k * dent * Math.min(1, R) + 0.03 * k * Math.exp(-(d - 0.42) * (d - 0.42) * 40), q = i * 3; P[q] = x; P[q + 1] = Math.min(cap, y + h); P[q + 2] = z;
      // foam: thrown off the lip of the dent, gathered along the ice, broken up
      const fo = W.foam * clamp(0.3 * Math.exp(-(d - 0.45) * (d - 0.45) * 60) + 0.55 * Math.pow(u, 9) + 0.16 * chop - 0.1 + 0.22 * w, 0, 1), e = u * u * 0.06; C[q] = 0.012 + e * 0.5 + 1.7 * fo; C[q + 1] = 0.026 + e * 1.6 + 1.85 * fo; C[q + 2] = 0.032 + e * 1.8 + 1.9 * fo; };
    at(0, 0, 0, 0); for (let i = 0; i < NR; i++) { const u = (i + 1) / NR; for (let a = 0; a < NA; a++) at(1 + i * NA + a, u, u * (prof[l0][a] * (1 - f) + prof[l0 + 1][a] * f + 0.03), a / NA * 6.28318); } geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); };
  W.step(0, 0, 0, 0); return W; }
export { well };
