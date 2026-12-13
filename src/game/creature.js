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
  breathe(skin(b, [[-0.2, 0.15, 0, 0.015, 0.015], [-0.17, 0.165, 0, 0.1, 0.085], [-0.06, 0.19, 0, 0.135, 0.105], [0.07, 0.2, 0, 0.105, 0.088], [0.16, 0.245, 0, 0.07, 0.062], [0.215, 0.305, 0, 0.058, 0.052], [0.27, 0.32, 0, 0.05, 0.046], [0.325, 0.3, 0, 0.026, 0.028], [0.345, 0.292, 0, 0.004, 0.004]], P, L, 12), 0.03);
  for (const s of [-1, 1]) { const z = 0.03 * s, e = skin(ears, [[0.005, 0, z, 0.012, 0.016], [-0.015, 0.08, z, 0.012, 0.03], [-0.03, 0.15, z, 0.011, 0.026], [-0.038, 0.195, z, 0.007, 0.013]], P, 0x8a7460, 8), tip = skin(ears, [[-0.038, 0.195, z, 0.007, 0.013], [-0.041, 0.212, z, 0.005, 0.008], [-0.042, 0.22, z, 0.001, 0.002]], D, D, 8); e.rotation.x = tip.rotation.x = 0.12 * s;
    add(b, ball(0.075, 1.5, 0.95, 0.62), flat(P), -0.1, 0.1, 0.095 * s); add(b, new THREE.BoxGeometry(0.17, 0.028, 0.045), flat(P), -0.02, 0.016, 0.1 * s); const f = add(b, new THREE.CylinderGeometry(0.019, 0.015, 0.17, 6), flat(P), 0.13, 0.085, 0.05 * s); f.rotation.z = -0.12; eye(b, 0.275, 0.335, 0.041 * s, 0.014, 0x0b0908, 'slow', 0.4); for (let w = 0; w < 3; w++) { const wh = add(b, new THREE.CylinderGeometry(0.0006, 0.0004, 0.07, 3), flat(0xd8d2c4), 0.33, 0.286 + w * 0.006, 0.045 * s, false); wh.rotation.x = Math.PI / 2 - s * (0.25 + w * 0.2); wh.rotation.z = 0.2 - w * 0.2; } }
  add(b, ball(0.042), flat(0xd8d2c4), -0.215, 0.2, 0, false); add(b, ball(0.011), flat(D), 0.343, 0.296, 0, false); return b; }

function dogModel(g, head) { const C = 0x2b2925, B = 0x51493e, legs = [];
  breathe(skin(g, [[-0.43, 0.6, 0, 0.012, 0.012], [-0.39, 0.6, 0, 0.1, 0.08], [-0.22, 0.585, 0, 0.11, 0.082], [0.02, 0.56, 0, 0.145, 0.098], [0.24, 0.57, 0, 0.16, 0.105], [0.35, 0.63, 0, 0.115, 0.085], [0.44, 0.7, 0, 0.08, 0.066], [0.5, 0.745, 0, 0.065, 0.058], [0.53, 0.76, 0, 0.02, 0.02]], C, B, 12), 0.035); for (const s of [-1, 1]) for (let r = 0; r < 5; r++) { const rb = skin(g, [[0.2 - r * 0.075, 0.66, 0.09 * s, 0.004, 0.004], [0.19 - r * 0.075, 0.58, 0.103 * s, 0.01, 0.006], [0.17 - r * 0.075, 0.5, 0.09 * s, 0.004, 0.004]], 0x3a352d, 0x3a352d, 5); void rb; }
  // hackles: a ridge along the back that never lies down
  skin(g, [[-0.3, 0.69, 0, 0.004, 0.006], [-0.1, 0.705, 0, 0.022, 0.012], [0.2, 0.735, 0, 0.03, 0.014], [0.4, 0.775, 0, 0.018, 0.01], [0.46, 0.78, 0, 0.003, 0.004]], 0x15140f, 0x15140f, 6);
  head.position.set(0.52, 0.77, 0); skin(head, [[-0.07, 0, 0, 0.02, 0.02], [-0.03, 0.012, 0, 0.078, 0.072], [0.05, 0.008, 0, 0.074, 0.068], [0.11, -0.012, 0, 0.05, 0.044], [0.2, -0.03, 0, 0.038, 0.034], [0.255, -0.036, 0, 0.03, 0.03], [0.27, -0.038, 0, 0.006, 0.008]], C, B, 10);
  for (const s of [-1, 1]) { const e = add(head, new THREE.ConeGeometry(0.032, 0.1, 4), flat(C), -0.01, 0.1, 0.05 * s); e.rotation.x = 0.35 * s; e.rotation.z = 0.2; eye(head, 0.085, 0.032, 0.058 * s, 0.013, 0xcfd8d2, 'slow', 0.5); } add(head, ball(0.016), flat(0x0a0a0a), 0.268, -0.03, 0, false);
  for (const [lx, lz, bend] of [[0.27, 0.085, 0.28], [0.27, -0.085, 0.28], [-0.33, 0.085, -0.75], [-0.33, -0.085, -0.75]]) legs.push(leg2(g, lx, 0.54, lz, 0.53, 0.026, C, bend));
  skin(g, [[-0.4, 0.62, 0, 0.022, 0.022], [-0.47, 0.56, 0, 0.026, 0.024], [-0.53, 0.42, 0, 0.03, 0.026], [-0.55, 0.3, 0, 0.018, 0.016], [-0.552, 0.27, 0, 0.003, 0.003]], C, C, 7); return legs; }

function heronModel(g) { const G1 = 0x8f999f, W = 0xdfe1dc, D = 0x343b41;
  skin(g, [[-0.4, 0.74, 0, 0.004, 0.02], [-0.3, 0.77, 0, 0.03, 0.05], [-0.18, 0.8, 0, 0.085, 0.075], [-0.03, 0.85, 0, 0.125, 0.1], [0.1, 0.92, 0, 0.105, 0.086], [0.18, 1.0, 0, 0.06, 0.055], [0.215, 1.09, 0, 0.036, 0.036], [0.185, 1.2, 0, 0.03, 0.03], [0.16, 1.31, 0, 0.027, 0.027], [0.19, 1.41, 0, 0.028, 0.028], [0.25, 1.475, 0, 0.036, 0.034], [0.31, 1.49, 0, 0.04, 0.036], [0.37, 1.48, 0, 0.026, 0.024], [0.4, 1.475, 0, 0.006, 0.006]], G1, W, 12);
  const bill = add(g, new THREE.ConeGeometry(0.02, 0.24, 6), new THREE.MeshStandardMaterial({ color: 0xb59a3c, roughness: 0.45 }), 0.5, 1.462, 0); bill.rotation.z = -1.63;
  skin(g, [[0.33, 1.515, 0, 0.012, 0.03], [0.22, 1.53, 0, 0.01, 0.022], [0.08, 1.47, 0, 0.004, 0.006], [0.05, 1.45, 0, 0.001, 0.001]], 0x15181b, 0x15181b, 6);   // the black plume
  for (const s of [-1, 1]) { add(g, ball(0.16, 1.55, 0.6, 0.14), flat(D), -0.1, 0.84, 0.092 * s).rotation.z = 0.25; eye(g, 0.335, 1.5, 0.036 * s, 0.01, 0xd6b63a, 'never', 0.5); for (let k = -1; k <= 1; k++) { const toe = add(g, new THREE.CylinderGeometry(0.004, 0.003, 0.09, 4), flat(0x4a4636), -0.02 + (s > 0 ? -0.1 : -0.15) + 0.04, 0.006, 0.045 * s + k * 0.03, false); toe.rotation.z = Math.PI / 2; toe.rotation.y = -k * 0.45; } leg2(g, -0.02, 0.77, 0.045 * s, 0.77, 0.011, 0x4a4636, s > 0 ? -0.22 : -0.34, 1); }
  return g; }

function crowModel(g) { const K = 0x0c0d10, S = 0x1a1d24;
  skin(g, [[-0.3, 0.1, 0, 0.004, 0.035], [-0.2, 0.108, 0, 0.012, 0.055], [-0.1, 0.13, 0, 0.068, 0.06], [0.02, 0.155, 0, 0.088, 0.072], [0.1, 0.2, 0, 0.064, 0.055], [0.16, 0.245, 0, 0.054, 0.048], [0.21, 0.25, 0, 0.04, 0.036], [0.245, 0.24, 0, 0.014, 0.014]], K, S, 10, sheen);
  const b = add(g, new THREE.ConeGeometry(0.02, 0.1, 5), flat(0x08080a), 0.29, 0.234, 0); b.rotation.z = -1.66; for (const s of [-1, 1]) { add(g, ball(0.11, 1.5, 0.55, 0.16), new THREE.MeshStandardMaterial({ color: K, roughness: 0.5, metalness: 0.15 }), -0.07, 0.15, 0.062 * s).rotation.z = -0.12; eye(g, 0.215, 0.262, 0.034 * s, 0.0075, 0x9aa4ad, 'film', 0.5); const l = add(g, new THREE.CylinderGeometry(0.006, 0.006, 0.1, 4), flat(0x111111), 0.02, 0.04, 0.03 * s); l.rotation.z = 0.15; } return g; }

// ---------- M10: eyes. A wet ball and a pupil that is always turned to whoever is looking, whatever the head is doing; and a blink that is wrong.
// kind: 'slow' (the lids take over a second), 'film' (a pale skin crosses the eye and stays too long), 'never'
const living = [], _v = new THREE.Vector3(), _q = new THREE.Vector3();
function eye(parent, x, y, z, r, iris, kind, pupil) { const b = add(parent, ball(r), new THREE.MeshStandardMaterial({ color: iris, roughness: 0.06, metalness: 0.1 }), x, y, z, false), p = add(parent, ball(r * (pupil || 0.55)), new THREE.MeshBasicMaterial({ color: iris === 0x0b0908 ? 0x2a2622 : 0x030303 }), x, y, z, false);
  const e = { parent, b, p, r, c: new THREE.Vector3(x, y, z), kind: kind || 'slow', next: 4 + Math.random() * 12, ph: -1, iris: new THREE.Color(iris), side: Math.sign(z) || 1 }; living.push(e); return e; }
// flanks that swell on one count and deepen on another: breath a little out of step with itself
function breathe(m, a) { living.push({ breath: m, a: a || 0.02, o: Math.random() * 6 }); return m; }
const figures = [];
function tickCreatures(t, dt, cam) { shade.t.value = t; figures.forEach((J, i) => { if (J.h0 === undefined) { J.h0 = J.head.rotation.y; J.a0 = J.arms.map(a => a.rotation.z); } J.head.rotation.y = J.h0 + 0.28 * Math.sin(t * 0.11 + i * 2.1); J.arms.forEach((a, k) => { a.rotation.z = J.a0[k] + 0.03 * Math.sin(t * 0.23 + k * 1.7 + i); }); });
  for (const e of living) { if (e.breath) { e.breath.scale.z = 1 + e.a * Math.sin(t * 1.9 + e.o); e.breath.scale.y = 1 + e.a * 0.6 * Math.sin(t * 1.33 + e.o * 2); continue; }
    if (!e.parent.parent) continue; _v.copy(cam); e.parent.worldToLocal(_v); _v.sub(e.c); const d = _v.length() || 1; if (d > 60) continue; _v.multiplyScalar(1 / d);
    // the pupil keeps to its own side of the head: it slides as far round as it can toward you and no further
    if (_v.z * e.side < 0.15) { _q.set(_v.x, _v.y, 0.15 * e.side); _q.z = 0.15 * e.side; _v.copy(_q).normalize(); } e.p.position.copy(e.c).addScaledVector(_v, e.r * 0.62);
    if (e.kind === 'never') continue; e.next -= dt; if (e.next < 0 && e.ph < 0) { e.ph = 0; e.next = 6 + Math.random() * 14; } if (e.ph >= 0) { const L = e.kind === 'film' ? 2.2 : 1.5; e.ph += dt / L; const k = e.ph >= 1 ? 0 : Math.sin(Math.min(1, e.ph) * Math.PI);
        if (e.kind === 'film') { e.b.material.color.copy(e.iris).lerp(_c.set(0xb9bdb6), k * 0.9); e.p.scale.setScalar(1 - k); } else { const s = 1 - 0.93 * k; e.b.scale.y = s; e.p.scale.y = s; } if (e.ph >= 1) e.ph = -1; } } }
const _c = new THREE.Color();

// ---------- the dark figures. A person in every proportion but two: the forearms are a hand too long, and the knees give a little the wrong way.
// The head is carried off to one side as if listening. The stuff they are made of is not all there: it thins and thickens as it stands.
const shade = { t: { value: 0 } };
function shadowMat(o) { const m = new THREE.MeshStandardMaterial(Object.assign({ color: 0x070808, roughness: 1, metalness: 0, side: THREE.DoubleSide }, o || {}));
  m.onBeforeCompile = sh => { sh.uniforms.uT = shade.t; sh.vertexShader = 'varying vec3 vWp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = 'varying vec3 vWp; uniform float uT;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n float sk = .74 + .26 * sin(vWp.y * 5.5 - uT * .6 + sin(vWp.x * 4.3 + uT * .37) * 2. + sin(vWp.z * 3.7 - uT * .29) * 2.);
      float sh2 = fract(sin(dot(floor(gl_FragCoord.xy * .5), vec2(12.9898, 78.233)) + floor(uT * 12.) * 3.71) * 43758.5453); if (sh2 > sk) discard;`); }; m.customProgramCacheKey = () => 'shade'; return m; }
// o: { tall (scale), lean, arm (how the arms hang, radians), head ([tilt to the side, turn]) }. Faces +x, stands on y = 0. Returns the joints that can move.
function humanModel(g, mat, o) { o = o || {}; const K = 0x070808, S = (p, R, n) => add(p, loft(R, K, K, n || 10), mat), J = { arms: [], legs: [] };
  const body = new THREE.Group(); body.rotation.z = -(o.lean || 0.04); g.add(body);
  S(body, [[0, 0.86, 0, 0.03, 0.07], [-0.005, 0.92, 0, 0.1, 0.15], [0, 1.0, 0, 0.104, 0.15], [0.012, 1.1, 0, 0.09, 0.122], [0.02, 1.22, 0, 0.1, 0.14], [0.016, 1.34, 0, 0.104, 0.168], [0.004, 1.42, 0, 0.08, 0.15], [0, 1.47, 0, 0.05, 0.07], [0.008, 1.52, 0, 0.046, 0.05], [0.014, 1.565, 0, 0.044, 0.048]], 12);
  const head = new THREE.Group(); head.position.set(0.014, 1.555, 0); const ht = o.head || [0.2, 0.3]; head.rotation.set(ht[0], ht[1], 0.06); body.add(head); J.head = head;
  S(head, [[0, 0, 0, 0.044, 0.048], [0.012, 0.04, 0, 0.074, 0.064], [0.022, 0.09, 0, 0.096, 0.074], [0.02, 0.15, 0, 0.1, 0.078], [0.008, 0.205, 0, 0.082, 0.068], [0, 0.238, 0, 0.04, 0.036], [0, 0.246, 0, 0.004, 0.004]], 12);
  add(head, ball(0.02, 1.6, 0.9, 1), mat, 0.108, 0.09, 0);   // a nose, and that is all the face there is
  for (const s of [-1, 1]) { add(head, ball(0.022, 0.5, 1.3, 0.6), mat, 0.01, 0.105, 0.078 * s);
    // an arm: the upper arm is right, the forearm is a hand too long
    const sh = new THREE.Group(); sh.position.set(0.004, 1.405, 0.196 * s); sh.rotation.set(-0.14 * s, 0, (o.arm || 0.06) * (s > 0 ? 1 : 1.9)); body.add(sh); J.arms.push(sh);
    S(sh, [[0, 0.03, 0, 0.03, 0.03], [0, 0, 0, 0.052, 0.05], [0.004, -0.14, 0, 0.044, 0.042], [0, -0.3, 0, 0.036, 0.035]], 8); const el = new THREE.Group(); el.position.set(0, -0.3, 0); el.rotation.z = 0.1 + (s > 0 ? 0.05 : 0.16); sh.add(el);
    S(el, [[0, 0.01, 0, 0.036, 0.035], [0.004, -0.13, 0, 0.036, 0.032], [0, -0.3, 0, 0.026, 0.025], [0, -0.4, 0, 0.022, 0.024], [0.004, -0.46, 0, 0.02, 0.036], [0.01, -0.54, 0, 0.014, 0.034], [0.016, -0.63, 0, 0.008, 0.022], [0.018, -0.66, 0, 0.002, 0.004]], 8);
    // a leg: the knee gives backward
    const hip = new THREE.Group(); hip.position.set(0, 0.9, 0.088 * s); hip.rotation.set(0, 0.16 * s + (s > 0 ? 0.25 : 0), 0.05 + (s > 0 ? 0.05 : -0.02)); g.add(hip); J.legs.push(hip);
    S(hip, [[0, 0.04, 0, 0.05, 0.05], [0, 0, 0, 0.082, 0.078], [0.006, -0.2, 0, 0.068, 0.064], [0, -0.42, 0, 0.05, 0.048]], 8); const kn = new THREE.Group(); kn.position.set(0, -0.42, 0); kn.rotation.z = -0.15 - (s > 0 ? 0.06 : 0); hip.add(kn);
    S(kn, [[0, 0.01, 0, 0.05, 0.048], [-0.012, -0.14, 0, 0.05, 0.044], [-0.004, -0.34, 0, 0.032, 0.03], [0, -0.44, 0, 0.03, 0.03]], 8); const ft = add(kn, ball(0.05, 2.3, 0.6, 0.9), mat, 0.07, -0.455, 0); ft.rotation.z = 0.1; }
  g.scale.setScalar(o.tall || 1); return J; }

// ---------- the owl: upright, a face like a dish, eyes that do not move in it, a head that goes all the way round
function owlModel(g) { const B = 0x4f4233, L = 0xa99a7c; const body = skin(g, [[-0.05, 0.0, 0, 0.008, 0.03], [-0.02, 0.04, 0, 0.06, 0.07], [0.005, 0.13, 0, 0.098, 0.105], [0.012, 0.23, 0, 0.096, 0.1], [0.012, 0.3, 0, 0.078, 0.084], [0.01, 0.34, 0, 0.06, 0.066]], B, L, 12); breathe(body, 0.025);
  const head = new THREE.Group(); head.position.set(0.012, 0.33, 0); g.add(head); skin(head, [[0, -0.01, 0, 0.06, 0.066], [0.004, 0.04, 0, 0.088, 0.098], [0.004, 0.095, 0, 0.084, 0.094], [0, 0.132, 0, 0.05, 0.058], [0, 0.142, 0, 0.004, 0.006]], B, B, 12);
  add(head, ball(0.082, 0.34, 0.92, 1.06), flat(L), 0.066, 0.064, 0, false); const bk = add(head, new THREE.ConeGeometry(0.013, 0.04, 5), flat(0x2a261f), 0.098, 0.05, 0, false); bk.rotation.z = Math.PI * 0.94;
  for (const s of [-1, 1]) { add(head, ball(0.036, 0.3, 1, 1), flat(0x3a3027), 0.082, 0.076, 0.038 * s, false); add(head, ball(0.021), new THREE.MeshStandardMaterial({ color: 0xc98a1c, roughness: 0.08, emissive: 0x3a2204 }), 0.09, 0.076, 0.038 * s, false); add(head, ball(0.012), new THREE.MeshBasicMaterial({ color: 0x020202 }), 0.104, 0.076, 0.038 * s, false);
    const t = add(head, new THREE.ConeGeometry(0.016, 0.06, 4), flat(B), 0.01, 0.15, 0.062 * s); t.rotation.x = 0.4 * s; add(g, ball(0.13, 0.5, 1.5, 0.34), flat(0x3d3327), -0.012, 0.18, 0.092 * s).rotation.z = 0.12;
    for (let k = -1; k <= 1; k++) { const c = add(g, new THREE.CylinderGeometry(0.006, 0.004, 0.05, 4), flat(0x8a8068), 0.035, 0.012, 0.03 * s + k * 0.012); c.rotation.z = 1.2; c.rotation.y = -k * 0.4; } }
  return { head, body }; }

// ---------- a spider: two parts to the body, eight legs of two lengths each, set so that it can walk four and four
function spiderModel(g, sc) { const K = flat(0x16120e), P = new THREE.MeshStandardMaterial({ color: 0x3b3023, roughness: 0.5 }), legs = []; add(g, ball(0.011, 1.25, 0.95, 1), P, -0.012, 0, 0); add(g, ball(0.007, 1.2, 0.8, 1), K, 0.004, 0, 0); for (const s of [-1, 1]) add(g, ball(0.0016), new THREE.MeshBasicMaterial({ color: 0x8a9a96 }), 0.011, 0.002, 0.002 * s, false);
  for (let i = 0; i < 8; i++) { const s = i < 4 ? 1 : -1, k = i % 4, an = (0.95 - k * 0.62) * s, hip = new THREE.Group(); hip.position.set(0.004 - k * 0.002, 0, 0.004 * s); hip.rotation.y = -an; g.add(hip); const L1 = 0.022 + (k === 0 || k === 3 ? 0.006 : 0), up = new THREE.Group(); up.rotation.z = 0.75; hip.add(up);
    const a = add(up, new THREE.CylinderGeometry(0.0011, 0.0014, L1, 4), K, L1 / 2, 0, 0); a.rotation.z = Math.PI / 2; const kn = new THREE.Group(); kn.position.set(L1, 0, 0); kn.rotation.z = -1.75; up.add(kn); const b = add(kn, new THREE.CylinderGeometry(0.0005, 0.001, L1 * 1.25, 4), K, L1 * 0.62, 0, 0); b.rotation.z = Math.PI / 2; legs.push({ hip, up, an, ph: (k + (s > 0 ? 0 : 1)) % 2 }); }
  g.scale.setScalar(sc || 1); return { legs, step(ph, amt) { for (const l of legs) { const w = Math.sin(ph + l.ph * Math.PI); l.hip.rotation.y = -l.an + w * 0.22 * amt; l.up.rotation.z = 0.75 + Math.max(0, Math.cos(ph + l.ph * Math.PI)) * 0.3 * amt; } } }; }

// ---------- bones. Each piece is its own mesh so that it can be taken. Moss on what faces the sky.
const BONE = 0xcfc5ab, MOSS = 0x5d6a3f, boneMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }), boneFlat = new THREE.MeshStandardMaterial({ color: BONE, roughness: 0.8 }), pit = new THREE.MeshBasicMaterial({ color: 0x050504 });
function skullModel(g, moss) { const top = moss ? MOSS : BONE; add(g, loft([[-0.095, 0.1, 0, 0.02, 0.03], [-0.07, 0.105, 0, 0.068, 0.062], [-0.01, 0.118, 0, 0.088, 0.076], [0.05, 0.11, 0, 0.08, 0.07], [0.09, 0.092, 0, 0.062, 0.058], [0.112, 0.07, 0, 0.042, 0.046], [0.124, 0.05, 0, 0.022, 0.034], [0.126, 0.04, 0, 0.004, 0.01]], top, BONE, 12), boneMat);
  for (const s of [-1, 1]) { add(g, ball(0.023, 0.7, 1, 1), pit, 0.098, 0.098, 0.03 * s, false); add(g, ball(0.02, 1.4, 0.5, 0.5), boneFlat, 0.07, 0.07, 0.062 * s); } add(g, ball(0.012, 0.6, 1.3, 0.8), pit, 0.122, 0.066, 0, false);
  for (let i = -3; i <= 3; i++) add(g, new THREE.BoxGeometry(0.008, 0.014, 0.007), boneFlat, 0.118 - Math.abs(i) * 0.006, 0.028, i * 0.0085, false); return g; }
function jawModel(g) { const j = add(g, new THREE.TorusGeometry(0.046, 0.008, 5, 12, Math.PI * 1.05), boneFlat, 0, 0.008, 0); j.rotation.x = Math.PI / 2; j.rotation.z = -Math.PI * 0.52; for (let i = -3; i <= 3; i++) add(g, new THREE.BoxGeometry(0.007, 0.012, 0.006), boneFlat, 0.044 - Math.abs(i) * 0.005, 0.016, i * 0.008, false); return g; }
// a rib: most of a hoop, standing over the spine. r: its radius; returns the mesh
function ribModel(g, r, open) { const m = add(g, new THREE.TorusGeometry(r, 0.0065, 5, 14, Math.PI * (open || 1.55)), boneFlat, 0, 0, 0); m.rotation.y = Math.PI / 2; m.rotation.x = 0; m.rotation.z = -Math.PI / 2 - Math.PI * (open || 1.55) / 2; return m; }
function longBone(g, L, r, moss) { const top = moss ? MOSS : BONE; add(g, loft([[-L / 2 - r * 1.2, 0, 0, r * 0.4, r * 0.5], [-L / 2 - r * 0.4, 0, 0, r * 1.7, r * 2], [-L / 2 + r * 1.4, 0, 0, r * 1.05, r * 1.05], [0, 0, 0, r * 0.85, r * 0.85], [L / 2 - r * 1.4, 0, 0, r * 1.05, r * 1.05], [L / 2 + r * 0.3, 0, 0, r * 1.6, r * 1.9], [L / 2 + r * 1.1, 0, 0, r * 0.4, r * 0.6]], top, BONE, 8), boneMat); return g; }
function spineModel(g, n, L) { for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * L; add(g, ball(0.016, 0.8, 1, 1.25), boneFlat, x, 0, 0); add(g, new THREE.BoxGeometry(0.012, 0.028, 0.006), boneFlat, x, 0.02, 0, false).rotation.z = -0.4; } return g; }
function pelvisModel(g) { for (const s of [-1, 1]) { const w = add(g, ball(0.085, 0.9, 0.28, 1), boneFlat, 0, 0.05, 0.062 * s); w.rotation.x = 0.9 * s; w.rotation.z = 0.3; const h = add(g, new THREE.TorusGeometry(0.03, 0.008, 5, 10), boneFlat, 0.03, -0.01, 0.045 * s); h.rotation.y = 0.5 * s; } add(g, ball(0.03, 1.6, 0.8, 0.9), boneFlat, -0.05, 0.04, 0); return g; }

// ---------- a deer: lifelike in its lines. What is wrong is one antler, which has gone on growing and come round toward the eye.
function deerModel(g) { const B = 0x6b5a48, L = 0xb7a78c, D = 0x2b241e, legs = []; breathe(skin(g, [[-0.8, 1.0, 0, 0.02, 0.02], [-0.74, 1.0, 0, 0.17, 0.13], [-0.5, 1.03, 0, 0.225, 0.17], [-0.1, 0.99, 0, 0.21, 0.17], [0.3, 1.0, 0, 0.24, 0.18], [0.52, 1.07, 0, 0.2, 0.15], [0.66, 1.21, 0, 0.13, 0.1], [0.76, 1.42, 0, 0.09, 0.076], [0.82, 1.58, 0, 0.075, 0.066]], B, L, 14), 0.03);
  const head = new THREE.Group(); head.position.set(0.84, 1.62, 0); g.add(head); skin(head, [[-0.07, 0, 0, 0.068, 0.06], [0.02, 0.012, 0, 0.086, 0.07], [0.12, -0.02, 0, 0.07, 0.055], [0.24, -0.07, 0, 0.046, 0.04], [0.3, -0.092, 0, 0.032, 0.03], [0.318, -0.098, 0, 0.006, 0.008]], B, L, 12); add(head, ball(0.018, 1, 0.8, 1.1), flat(0x0d0b0a), 0.312, -0.094, 0, false);
  for (const s of [-1, 1]) { eye(head, 0.06, 0.03, 0.063 * s, 0.017, 0x0b0908, 'slow', 0.4); const e = add(head, new THREE.ConeGeometry(0.035, 0.15, 5), flat(B), -0.03, 0.1, 0.075 * s); e.rotation.set(0.9 * s, 0, 0.5); e.scale.z = 0.4;
    // antlers: the near one as it should be, the far one too long and turning in
    const st = (x0, y0, z0, x1, y1, z1, r) => { const m = add(head, new THREE.CylinderGeometry(r * 0.6, r, Math.hypot(x1 - x0, y1 - y0, z1 - z0), 5), flat(0xb9ad96), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.lookAt(head.localToWorld(new THREE.Vector3(x1, y1, z1))); m.rotateX(Math.PI / 2); return m; };
    if (s > 0) { st(0, 0.08, 0.04, -0.06, 0.3, 0.12, 0.014); st(-0.06, 0.3, 0.12, -0.02, 0.5, 0.2, 0.011); st(-0.04, 0.22, 0.09, 0.08, 0.34, 0.1, 0.009); st(-0.05, 0.36, 0.15, 0.06, 0.5, 0.12, 0.008); }
    else { let p = [0, 0.08, -0.04]; for (let k = 0; k < 9; k++) { const a = k * 0.42, q = [-0.05 + 0.22 * Math.sin(a) * (1 + k * 0.05), 0.1 + 0.42 * Math.sin(a * 0.55) + 0.02 * k, -0.06 - 0.2 * (1 - Math.cos(a)) + (k > 6 ? 0.05 * (k - 6) : 0)]; st(p[0], p[1], p[2], q[0], q[1], q[2], 0.015 - k * 0.0011); if (k % 3 === 1) st(q[0], q[1], q[2], q[0] + 0.06, q[1] + 0.1, q[2] - 0.03, 0.007); p = q; } } }
  for (const [lx, lz, bend] of [[0.42, 0.11, 0.14], [0.42, -0.11, 0.14], [-0.55, 0.11, -0.55], [-0.55, -0.11, -0.55]]) legs.push(leg2(g, lx, 0.94, lz, 0.95, 0.034, D, bend)); skin(g, [[-0.78, 1.04, 0, 0.03, 0.03], [-0.86, 0.98, 0, 0.035, 0.03], [-0.9, 0.88, 0, 0.01, 0.012]], B, 0xd8d2c4, 6); return { head, legs }; }
export { deerModel, figures, loft, skin, leg2, hareModel, dogModel, heronModel, crowModel, eye, breathe, tickCreatures, living, shade, shadowMat, humanModel, owlModel, spiderModel, skullModel, jawModel, ribModel, longBone, spineModel, pelvisModel, boneFlat, boneMat };

