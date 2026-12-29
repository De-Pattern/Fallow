// What is twisted into the knot, the whole way down it: power cable as thick as a wrist, looms of thin wire laced every hand's breadth, and single wires by the hundred.
// Only root, cable and wire: no gear (the owner, 26 December 2026). More of it comes down the shaft from the church: the knot has been pulling the wiring in.
import * as THREE from 'three';
import { HEART, SHAFT, floorY, clamp, mix, dice, n3 } from './plan.js';
import { cast } from './rock.js';
import { smooth, wind } from './strand.js';
import { Field } from './growth.js';
import { STUFF as U, Kit, wireMat } from './metal.js';
import { up } from './works.js';

const V3 = THREE.Vector3, CX = HEART.x, CZ = HEART.z;
const TG = { tris: 0 };
// where bundles of thin wire come out from between the roots and are drawn back in: how far round, how high
const MOUTHS = [[0.95, 1.52], [2.35, 1.18], [3.55, 1.72], [4.75, 1.36], [5.65, 0.86], [0.1, 0.92], [1.62, 0.66], [5.2, 2.08], [2.05, 2.02], [3.1, 0.98], [0.5, 2.2], [4.1, 0.6]];

async function start(parent, at, few, fine, rest, H) { const R = dice(61723), K = new Kit(), F = new Field(parent, wireMat()), fy = H.fy; let id = 40000; const nid = () => id += 0.5;
  const col = () => { const q = R(); return q < 0.24 ? 0 : q < 0.36 ? 0.1 : q < 0.5 ? 0.2 : q < 0.64 ? 0.3 : q < 0.8 ? 0.4 : 0.5; };
  // a place on the skin of the knot
  const on = (a, v, off) => { const q = H.trunk(v), r = H.body(v) + off; return new V3(q[0] + Math.cos(a) * r, fy + v, q[1] + Math.sin(a) * r); };
  // a way round and up it, now over the others and now under them
  const round = (a0, v0, v1, tw, off, s) => { const L = [], n = Math.max(6, Math.ceil(Math.abs(v1 - v0) / 0.16)); for (let k = 0; k <= n; k++) { const v = mix(v0, v1, k / n); L.push(on(a0 + tw * (v - v0) + 0.5 * (n3(s, v * 0.9, 2) - 0.5), v, off + 0.085 * (n3(s * 1.7, v * 1.6, 5) - 0.5) - 0.02)); } return L; };
  const cable = (L, r, kind, o) => F.long(smooth(L, few ? 0.09 : r > 0.016 ? 0.032 : r > 0.006 ? 0.045 : 0.06).P, () => r, Object.assign({ ring: r > 0.016 ? (few ? 8 : 13) : r > 0.006 ? (few ? 6 : 8) : fine ? 5 : 4, id: nid(), deep: kind, rough: 0.03, swing: () => 0 }, o || {}));
  const wall = (a, v, dy) => { const d = new V3(Math.cos(a), dy, Math.sin(a)).normalize(), h = cast([CX + Math.cos(a) * 1.5, fy + v, CZ + Math.sin(a) * 1.5], d.toArray(), 9); return h ? new V3(...h.p).addScaledVector(d, 0.06) : null; };
  // ---------- power cable: down out of the shaft or in from the roof, round the knot and away over the floor
  const N1 = few ? 14 : 38; for (let i = 0; i < N1; i++) { const a = i / N1 * 6.283 + 0.4 * R(), tw = (i % 3 ? 1 : -1) * (0.75 + 1.1 * R()), r = 0.013 + 0.031 * R() * R(), top = i % 3 === 0 ? 7 + 6 * R() : 2.9 + 1.3 * R(), L = round(a, 0.42, top, tw, 0.03 + r * 0.8, i * 3.7); const ae = a - 0.15 + 0.3 * R(); const down = []; for (let k = 5; k >= 1; k--) { const rr = 0.5 + k * (0.4 + 0.22 * R()), an = ae - tw * 0.05 * k + 0.35 * (n3(i, k * 0.5, 8) - 0.5), X = CX + Math.cos(an) * rr, Z = CZ + Math.sin(an) * rr; down.push(new V3(X, rr < 1.2 ? fy + 0.345 + r : floorY(X, Z) + r * 0.8, Z)); } if (i % 3) { const w = wall(a + tw * top, 2.7, 0.35 + 0.4 * R()); if (w) { const e = L[L.length - 1], m = e.clone().lerp(w, 0.5); m.y -= 0.1 + 0.35 * R(); L.push(m, w); } } cable([...down, ...L], r, [0, 0, 0.6, 0.1, 0.8, 0.2, 0, 0.6, 0.4, 0.3][Math.floor(R() * 10)]); if (rest.due()) await rest(); }
  // ---------- looms: thin wires going together, turned a little about each other, tied with waxed cord
  const loom = (L, n, r, s) => { const { P } = smooth(L, few ? 0.09 : 0.05), W = 0.0021 * Math.sqrt(n) * 1.15, k0 = col(); for (let i = 0; i < n; i++) { const rr = W * Math.sqrt((i + 0.4) / n), l = wind(P, () => rr, i * 2.399 / 6.28318, 1, 1.4, 1); F.long(l, () => r, { ring: 4, id: nid(), deep: R() < 0.45 ? k0 : col(), rough: 0.02, swing: () => 0 }); } if (!few) for (let k = 3; k < P.length - 3; k += 5 + Math.floor(3 * R())) { const t = P[k + 1].clone().sub(P[k]).normalize(), m = up(P[k], t), q = []; for (let j = 0; j <= 12; j++) { const b = j / 12 * 6.6; q.push(new V3(Math.cos(b) * (W + r), 0.003 * j / 12, Math.sin(b) * (W + r)).applyMatrix4(m)); } F.at(P[k]).add(q, () => 0.0011, { ring: 3, id: nid(), deep: 0.5, rough: 0, swing: () => 0 }); } void s; };
  const N2 = few ? 11 : 36; for (let i = 0; i < N2; i++) { const a = R() * 6.283, tw = (R() < 0.6 ? 1 : -1) * (0.6 + 1.5 * R()), v0 = 0.1 + 0.6 * R(), v1 = i % 4 === 0 ? 8 + 5 * R() : 2.5 + 1.2 * R(); loom(round(a, v0, v1, tw, 0.06, i * 5.3 + 90), few ? 5 : 9 + Math.floor(12 * R()), 0.0021 + 0.0008 * R(), i); if (rest.due()) await rest(); }
  // ---------- the mouths: a bundle torn open, each wire going its own way over the roots and in again
  let g = 0; for (const [a, v] of MOUTHS) { if (few && g++ > 6) break; for (let i = 0; i < (few ? 9 : 34); i++) { const a0 = a + 0.2 * (R() - 0.5), v0 = v + 0.16 * (R() - 0.5), far = R() < 0.4, b = a + (R() - 0.5) * (far ? 3.4 : 1.7), v2 = clamp(v + (R() - 0.62) * (far ? 2.2 : 1.1), 0.12, 3.1), L = [on(a0, v0, -0.12), on(a0, v0, 0.02), on(a0 + (R() - 0.5) * 0.3, v0 - 0.05 - 0.1 * R(), 0.07 + 0.06 * R())], n = 2 + Math.floor(Math.abs(b - a) * 1.6); for (let k = 1; k <= n; k++) { const u = k / n; L.push(on(mix(a, b, u), mix(Math.max(0.15, v - 0.18), v2, u), 0.05 + 0.03 * Math.sin(u * 3.14) + 0.02 * R())); } L.push(on(b, v2, -0.1)); cable(L, 0.0022 + 0.0016 * R(), col()); } if (rest.due()) await rest(); }
  // ---------- single wires: through it, round it, and hanging out of it where they have come undone
  const N3 = few ? 70 : fine ? 420 : 260; for (let i = 0; i < N3; i++) { const v = 0.15 + 2.7 * R(), a = R() * 6.283, tw = (R() - 0.5) * 5, l = (R() - 0.5) * 1.8, L = round(a, v, clamp(v + l, 0.08, 3.6), tw, 0.03 + 0.03 * R(), i * 0.71 + 300); if (R() < 0.3) { const e = L[L.length - 1], o = new V3(e.x - CX, 0, e.z - CZ).normalize(), k = 0.08 + 0.2 * R(); L.push(e.clone().addScaledVector(o, k * 0.6), e.clone().addScaledVector(o, k).add(new V3(0.05 * (R() - 0.5), -0.1 - 0.35 * R(), 0.05 * (R() - 0.5)))); } cable(L, 0.0017 + 0.0024 * R() * R(), col(), { swing: u => u > 0.8 ? (u - 0.8) * 2 : 0 }); if (rest.due()) await rest(); }
  // ---------- up the shaft: what is still tied to the church. Cloth wire on china knobs, let down past the lip of the floor
  for (let i = 0; i < (few ? 5 : 14); i++) { const a = i / 14 * 6.283, L = []; for (let v = 3.2; v < SHAFT.h - 0.3; v += 0.55) { const q = H.trunk(v), r = 0.34 + 0.3 * n3(i * 2.1, v * 0.5, 3); L.push(new V3(q[0] + Math.cos(a + 0.12 * v) * r, fy + v, q[1] + Math.sin(a + 0.12 * v) * r)); } cable([on(a - 0.4, 2.3, 0.02), ...L], 0.0045 + 0.004 * R(), i % 2 ? 0.2 : 0); if (i % 3 === 0) for (const k of [3, 8, 13]) if (L[k + 1]) K.turn(up(L[k], L[k + 1].clone().sub(L[k])), [[0.012, -0.03], [0.022, -0.026], [0.022, -0.01], [0.014, -0.004], [0.014, 0.004], [0.022, 0.01], [0.022, 0.026], [0.012, 0.03]], 10, U.porc, R()); }
  await rest(); F.done('burrow-wire'); TG.tris = F.tris + K.tris; parent.add(K.mesh('burrow-metal')); await rest(); void at; return TG; }
export { TG as TANGLE, start };
