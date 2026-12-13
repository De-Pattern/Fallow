// Bodies for animals: one skin lofted along a spine (so a back runs into a neck into a head without seams), darker above and paler below,
// legs with a knee, and the four animals built from them. Everything faces +x and stands on y = 0. No imports from the game: only three.
import * as THREE from 'three';
const fur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }), sheen = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 });
// R: rings along the spine, each [x, y, z, half height, half width]. The ring lies across the spine's direction in the x-y plane.
function loft(R, back, belly, n = 10) { const pos = [], col = [], idx = [], m = R.length, c0 = new THREE.Color(back), c1 = new THREE.Color(belly === undefined ? back : belly);
  for (let i = 0; i < m; i++) { const a = R[Math.max(0, i - 1)], b = R[Math.min(m - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl;
    for (let j = 0; j < n; j++) { const th = j / n * 6.2832, cy = Math.cos(th) * R[i][3], cz = Math.sin(th) * R[i][4], k = Math.pow(Math.max(0, -Math.cos(th) * ny), 1.4); pos.push(R[i][0] + nx * cy, R[i][1] + ny * cy, R[i][2] + cz); col.push(c0.r + (c1.r - c0.r) * k, c0.g + (c1.g - c0.g) * k, c0.b + (c1.b - c0.b) * k); } }
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
const add = (parent, geo, mat, x, y, z, shadow) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = shadow !== false; m.receiveShadow = true; parent.add(m); return m; };
const skin = (parent, R, back, belly, n, mat) => add(parent, loft(R, back, belly, n), mat || fur);
const flat = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }), ball = (r, sx, sy, sz) => new THREE.SphereGeometry(r, 8, 6).scale(sx || 1, sy || 1, sz || 1);
// a leg with a knee. The group returned swings from the hip (rotation.z); the bend below it is fixed.
function leg2(parent, x, y, z, len, r, col, bend, foot) { const hip = new THREE.Group(); hip.position.set(x, y, z); parent.add(hip); const set = new THREE.Group(); set.rotation.z = -bend * 0.5; hip.add(set); const a = len * 0.5, b = len * 0.5;
  skin(set, [[0, 0.02, 0, r * 0.4, r * 0.4], [0, -0.02, 0, r * 1.7, r * 1.5], [0, -a * 0.6, 0, r * 1.2, r * 1.1], [0, -a, 0, r, r]], col, col, 6); const kn = new THREE.Group(); kn.position.set(0, -a, 0); kn.rotation.z = bend; set.add(kn);
  skin(kn, [[0, 0, 0, r, r], [0, -b * 0.6, 0, r * 0.75, r * 0.75], [0, -b, 0, r * 0.7, r * 0.7], [0, -b - r * 0.3, 0, r * 0.2, r * 0.2]], col, col, 6); if (foot !== 0) add(kn, ball(r * 1.25, 1.7, 0.6, 1.1), flat(col), r * 1.1, -b, 0); return hip; }

function hareModel(b) { const P = 0x6b5d49, L = 0xbfb39c, D = 0x2a2420, ears = new THREE.Group(); ears.position.set(0.22, 0.35, 0); b.add(ears); b.userData.ears = ears;
  skin(b, [[-0.2, 0.15, 0, 0.015, 0.015], [-0.17, 0.165, 0, 0.1, 0.085], [-0.06, 0.19, 0, 0.135, 0.105], [0.07, 0.2, 0, 0.105, 0.088], [0.16, 0.245, 0, 0.07, 0.062], [0.215, 0.305, 0, 0.058, 0.052], [0.27, 0.32, 0, 0.05, 0.046], [0.325, 0.3, 0, 0.026, 0.028], [0.345, 0.292, 0, 0.004, 0.004]], P, L, 12);
  for (const s of [-1, 1]) { const z = 0.03 * s, e = skin(ears, [[0.005, 0, z, 0.012, 0.016], [-0.015, 0.08, z, 0.012, 0.03], [-0.03, 0.15, z, 0.011, 0.026], [-0.038, 0.195, z, 0.007, 0.013]], P, 0x8a7460, 8), tip = skin(ears, [[-0.038, 0.195, z, 0.007, 0.013], [-0.041, 0.212, z, 0.005, 0.008], [-0.042, 0.22, z, 0.001, 0.002]], D, D, 8); e.rotation.x = tip.rotation.x = 0.12 * s;
    add(b, ball(0.075, 1.5, 0.95, 0.62), flat(P), -0.1, 0.1, 0.095 * s); add(b, new THREE.BoxGeometry(0.17, 0.028, 0.045), flat(P), -0.02, 0.016, 0.1 * s); const f = add(b, new THREE.CylinderGeometry(0.019, 0.015, 0.17, 6), flat(P), 0.13, 0.085, 0.05 * s); f.rotation.z = -0.12; add(b, ball(0.014), flat(0x0b0908), 0.275, 0.335, 0.041 * s, false); }
  add(b, ball(0.042), flat(0xd8d2c4), -0.215, 0.2, 0, false); add(b, ball(0.011), flat(D), 0.343, 0.296, 0, false); return b; }

function dogModel(g, head) { const C = 0x2b2925, B = 0x51493e, legs = [];
  skin(g, [[-0.43, 0.6, 0, 0.012, 0.012], [-0.39, 0.6, 0, 0.1, 0.08], [-0.22, 0.585, 0, 0.11, 0.082], [0.02, 0.56, 0, 0.145, 0.098], [0.24, 0.57, 0, 0.16, 0.105], [0.35, 0.63, 0, 0.115, 0.085], [0.44, 0.7, 0, 0.08, 0.066], [0.5, 0.745, 0, 0.065, 0.058], [0.53, 0.76, 0, 0.02, 0.02]], C, B, 12);
  // hackles: a ridge along the back that never lies down
  skin(g, [[-0.3, 0.69, 0, 0.004, 0.006], [-0.1, 0.705, 0, 0.022, 0.012], [0.2, 0.735, 0, 0.03, 0.014], [0.4, 0.775, 0, 0.018, 0.01], [0.46, 0.78, 0, 0.003, 0.004]], 0x15140f, 0x15140f, 6);
  head.position.set(0.52, 0.77, 0); skin(head, [[-0.07, 0, 0, 0.02, 0.02], [-0.03, 0.012, 0, 0.078, 0.072], [0.05, 0.008, 0, 0.074, 0.068], [0.11, -0.012, 0, 0.05, 0.044], [0.2, -0.03, 0, 0.038, 0.034], [0.255, -0.036, 0, 0.03, 0.03], [0.27, -0.038, 0, 0.006, 0.008]], C, B, 10);
  for (const s of [-1, 1]) { const e = add(head, new THREE.ConeGeometry(0.032, 0.1, 4), flat(C), -0.01, 0.1, 0.05 * s); e.rotation.x = 0.35 * s; e.rotation.z = 0.2; add(head, ball(0.012), new THREE.MeshBasicMaterial({ color: 0xcfd8d2 }), 0.085, 0.032, 0.058 * s, false); } add(head, ball(0.016), flat(0x0a0a0a), 0.268, -0.03, 0, false);
  for (const [lx, lz, bend] of [[0.27, 0.085, 0.28], [0.27, -0.085, 0.28], [-0.33, 0.085, -0.75], [-0.33, -0.085, -0.75]]) legs.push(leg2(g, lx, 0.54, lz, 0.53, 0.026, C, bend));
  skin(g, [[-0.4, 0.62, 0, 0.022, 0.022], [-0.47, 0.56, 0, 0.026, 0.024], [-0.53, 0.42, 0, 0.03, 0.026], [-0.55, 0.3, 0, 0.018, 0.016], [-0.552, 0.27, 0, 0.003, 0.003]], C, C, 7); return legs; }

function heronModel(g) { const G1 = 0x8f999f, W = 0xdfe1dc, D = 0x343b41;
  skin(g, [[-0.4, 0.74, 0, 0.004, 0.02], [-0.3, 0.77, 0, 0.03, 0.05], [-0.18, 0.8, 0, 0.085, 0.075], [-0.03, 0.85, 0, 0.125, 0.1], [0.1, 0.92, 0, 0.105, 0.086], [0.18, 1.0, 0, 0.06, 0.055], [0.215, 1.09, 0, 0.036, 0.036], [0.185, 1.2, 0, 0.03, 0.03], [0.16, 1.31, 0, 0.027, 0.027], [0.19, 1.41, 0, 0.028, 0.028], [0.25, 1.475, 0, 0.036, 0.034], [0.31, 1.49, 0, 0.04, 0.036], [0.37, 1.48, 0, 0.026, 0.024], [0.4, 1.475, 0, 0.006, 0.006]], G1, W, 12);
  const bill = add(g, new THREE.ConeGeometry(0.02, 0.24, 6), new THREE.MeshStandardMaterial({ color: 0xb59a3c, roughness: 0.45 }), 0.5, 1.462, 0); bill.rotation.z = -1.63;
  skin(g, [[0.33, 1.515, 0, 0.012, 0.03], [0.22, 1.53, 0, 0.01, 0.022], [0.08, 1.47, 0, 0.004, 0.006], [0.05, 1.45, 0, 0.001, 0.001]], 0x15181b, 0x15181b, 6);   // the black plume
  for (const s of [-1, 1]) { add(g, ball(0.16, 1.55, 0.6, 0.14), flat(D), -0.1, 0.84, 0.092 * s).rotation.z = 0.25; add(g, ball(0.01), flat(0xd6b63a), 0.335, 1.5, 0.036 * s, false); add(g, ball(0.005), flat(0x050505), 0.341, 1.5, 0.041 * s, false); leg2(g, -0.02, 0.77, 0.045 * s, 0.77, 0.011, 0x4a4636, s > 0 ? -0.22 : -0.34, 1); }
  return g; }

function crowModel(g) { const K = 0x0c0d10, S = 0x1a1d24;
  skin(g, [[-0.3, 0.1, 0, 0.004, 0.035], [-0.2, 0.108, 0, 0.012, 0.055], [-0.1, 0.13, 0, 0.068, 0.06], [0.02, 0.155, 0, 0.088, 0.072], [0.1, 0.2, 0, 0.064, 0.055], [0.16, 0.245, 0, 0.054, 0.048], [0.21, 0.25, 0, 0.04, 0.036], [0.245, 0.24, 0, 0.014, 0.014]], K, S, 10, sheen);
  const b = add(g, new THREE.ConeGeometry(0.02, 0.1, 5), flat(0x08080a), 0.29, 0.234, 0); b.rotation.z = -1.66; for (const s of [-1, 1]) { add(g, ball(0.11, 1.5, 0.55, 0.16), new THREE.MeshStandardMaterial({ color: K, roughness: 0.5, metalness: 0.15 }), -0.07, 0.15, 0.062 * s).rotation.z = -0.12; add(g, ball(0.007), new THREE.MeshBasicMaterial({ color: 0x9aa4ad }), 0.215, 0.262, 0.034 * s, false); const l = add(g, new THREE.CylinderGeometry(0.006, 0.006, 0.1, 4), flat(0x111111), 0.02, 0.04, 0.03 * s); l.rotation.z = 0.15; } return g; }

export { loft, skin, leg2, hareModel, dogModel, heronModel, crowModel };
