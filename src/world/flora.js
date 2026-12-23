// What grows and what lies about: trees built limb by limb with scanned bark and needle cards baked from a scanned sapling,
// scanned rocks, stumps and logs, and an undergrowth of real plant meshes and grass that travels with the walker.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Q } from '../core/quality.js';
import { FLOORS, SITES, groundH as landG, overH, pathDist, forest } from './land.js';
const groundH = (x, z) => { const o = overH(x, z); return o ? Math.max(o.h, landG(x, z)) : landG(x, z); };
import { scene, renderer, cyl } from './gfx.js';
import { pbr, parts, wxOf } from './assets.js';
import { NOISE, HGLSL, hmap, HU } from './ground.js';
import { U } from './uniforms.js';
import { colliders } from './things.js';
import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready;
const GROWN = {}; { const tl = new THREE.TextureLoader(), B = import.meta.env.BASE_URL + 'scan/grown/', px = Q.phone ? 512 : 0; await Promise.all(['bough_spruce_a', 'bough_spruce_b', 'spray_birch', 'spray_alder', 'spray_oak'].map(async n => { try { const [diff, nor] = await Promise.all(['diff', 'nor'].map(k => tl.loadAsync(B + n + '_' + k + '.webp'))); diff.colorSpace = THREE.SRGBColorSpace; for (const t of [diff, nor]) { t.anisotropy = Q.aniso; if (px) { const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(t.image, 0, 0, px, px); t.image = c; } } GROWN[n] = { diff, nor }; } catch (e) { console.warn('not grown', n); } })); }

// flora has its own dice, so changing what grows never moves what was placed by hand
let seed = 90210; const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, RR = (a, b) => a + (b - a) * R();
const V3 = THREE.Vector3, UP = new V3(0, 1, 0), near = (x, z, k) => { for (const n in SITES) { const s = SITES[n]; if (Math.hypot(x - s[0], z - s[1]) < s[2] * (n === 'growth' ? 0.5 : (k || 1.05))) return true; } const r = SITES.rail; if (Math.abs(x - r[0]) < 62 && Math.abs(z - r[1]) < 3.5) return true; for (const f of FLOORS) if (x > f[0] - 1 && x < f[2] + 1 && z > f[1] - 1 && z < f[3] + 1) return true; return false; };
// a second set of dice for detail added later (seed heads, twigs), so that adding it moves nothing that the first set placed
let seed2 = 4242; const R2 = () => { seed2 = (seed2 + 0x6D2B79F5) | 0; let t = Math.imul(seed2 ^ (seed2 >>> 15), 1 | seed2); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, Q2 = (a, b) => a + (b - a) * R2();
const flora = { trees: 0, cards: 0, rocks: 0, layers: [], plants: [], fronds: [], frondGeo: [], trunks: [], live: [] };

// ---------- a card baked from a scanned plant seen from the side
function bake(id, pick, w, h, turns) { const ps = parts(id).filter(p => pick(p.grp)); if (!ps.length) return null; const bb = new THREE.Box3(); ps.forEach(p => bb.union(p.box)); const sc = new THREE.Scene(), cx0 = (bb.min.x + bb.max.x) / 2, cz0 = (bb.min.z + bb.max.z) / 2;
  for (const p of ps) for (let k = 0; k < (turns || 1); k++) { const m = new THREE.Mesh(p.geo, new THREE.MeshBasicMaterial({ map: p.mat.map, alphaTest: p.mat.alphaTest || 0, side: THREE.DoubleSide, color: p.mat.color })), piv = new THREE.Group(); m.position.set(-cx0, 0, -cz0); piv.add(m); piv.position.set(cx0, 0, cz0); piv.rotation.y = k * 2.1; piv.scale.set(1, 1 - k * 0.1, 1); sc.add(piv); }
  const cx = (bb.min.x + bb.max.x) / 2, hw = (bb.max.x - bb.min.x) / 2 * 1.03, cam = new THREE.OrthographicCamera(-hw, hw, bb.max.y * 1.02, Math.min(0, bb.min.y), 0.01, bb.max.z - bb.min.z + 2); cam.position.set(cx, 0, bb.max.z + 1); cam.updateMatrixWorld();
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), old = new THREE.Color(); renderer.getClearColor(old); const oa = renderer.getClearAlpha();
  renderer.setClearColor(0x0c1209, 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(null); renderer.setClearColor(old, oa); rt.texture.anisotropy = 4; return rt.texture; }

// ---------- limbs
const _q = new THREE.Quaternion();
function limb(out, p, d, len, r0, r1, sides) { const g = cyl(Math.max(r1, 0.004), r0, len, sides, 1, true); g.translate(0, len / 2, 0); g.applyQuaternion(_q.setFromUnitVectors(UP, d)); g.translate(p.x, p.y, p.z); out.push(g); }
// one bough: a limb with small sprigs standing off it by pairs, each one going its own way and hanging a little more than the last, and one at the end. x runs out along the limb.
const boughGeo = (() => { const pos = [], uv = [], nor = [], idx = []; let sd = 7; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, a = new V3(), sx = new V3(), nn = new V3();
  const sprig = (x, y, yaw, droop, L, W, roll) => { const d = new V3(Math.cos(yaw) * Math.cos(droop), -Math.sin(droop), Math.sin(yaw) * Math.cos(droop)), k = pos.length / 3; sx.set(-Math.sin(yaw), 0, Math.cos(yaw)); nn.crossVectors(sx, d).normalize(); if (nn.y < 0) nn.negate(); sx.applyAxisAngle(d, roll); nn.applyAxisAngle(d, roll);
    for (let q = 0; q <= 2; q++) { const t = q / 2; for (const e of [-1, 1]) { a.set(x, y, 0).addScaledVector(d, L * t).addScaledVector(sx, e * W * 0.5); a.y -= L * 0.22 * t * t + Math.abs(e) * W * 0.05; pos.push(a.x, a.y, a.z); uv.push(e * 0.5 + 0.5, t); nor.push(nn.x * 0.6 + d.x * 0.15, Math.max(0.35, nn.y), nn.z * 0.6 + d.z * 0.15); } } for (let q = 0; q < 2; q++) { const b = k + q * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } };
  for (let i = 0; i < 5; i++) { const x = 0.1 + i * 0.165, y = -0.13 * x * x, l = 0.5 - 0.055 * i; for (const e of [-1, 1]) sprig(x + (e > 0 ? 0.07 : 0) + r() * 0.03, y, e * (0.95 - 0.09 * i + r() * 0.25), 0.18 + r() * 0.5, l * (0.8 + 0.35 * r()), l * 0.62, e * (0.15 + r() * 0.5)); }
  sprig(0.74, -0.075, 0, 0.2, 0.34, 0.25, 0.1); sprig(0.4, -0.02, 0.05, 0.12, 0.45, 0.26, -0.2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.normalizeNormals(); return g; })();
// an upright pair of crossed cards: the top of a spruce, a spray of leaves
const sprayGeo = (() => { const a = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), b = a.clone().rotateY(Math.PI / 2), g = mergeGeometries([a, b]); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return g; })();
const _m = new THREE.Matrix4(), _x = new V3(), _y = new V3(), _z = new V3();
const boughAt = (list, p, d, L, W, roll) => { _x.copy(d); _z.crossVectors(d, UP).normalize(); _y.crossVectors(_z, _x).normalize(); if (roll) { _z.applyAxisAngle(_x, roll); _y.applyAxisAngle(_x, roll); } list.push(new THREE.Matrix4().makeBasis(_x.clone().multiplyScalar(L), _y.clone().multiplyScalar(W), _z.clone().multiplyScalar(W)).setPosition(p)); };
const sprayAt = (list, p, w, h, yaw) => list.push(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(UP, yaw), new V3(w, h, w)));

// a dead branch: not a spike. It leaves the trunk, sags, turns, thins to a broken end, and carries a few twigs that fork; one in four has snapped off short
function snag(out, b, dir, L, r0) { if (R2() < 0.25) { limb(out, b, dir, Q2(0.1, 0.32), r0, r0 * 0.7, 5); return; } let p = b.clone(), d = dir.clone(); const n = L > 1 ? 4 : 3, sag = Q2(0.06, 0.3), bend = new V3(Q2(-1, 1), 0, Q2(-1, 1)).multiplyScalar(0.22);
  for (let i = 0; i < n; i++) { const l = L / n * Q2(0.8, 1.2), ra = r0 * (1 - 0.72 * i / n), rb = Math.max(r0 * (1 - 0.72 * (i + 1) / n), 0.004); limb(out, p, d, l * 1.04, ra, rb, 4); p = p.clone().addScaledVector(d, l);
    for (let j = 0, m = (R2() * 2.1) | 0; j < m; j++) { const td = d.clone().add(new V3(Q2(-1, 1), Q2(-0.5, 0.7), Q2(-1, 1)).multiplyScalar(0.9)).normalize(), tl = L * Q2(0.14, 0.38); limb(out, p, td, tl * 0.62, rb * 0.6, Math.max(rb * 0.35, 0.004), 3); if (R2() < 0.4) limb(out, p.clone().addScaledVector(td, tl * 0.6), td.clone().add(new V3(Q2(-1, 1), Q2(-0.6, 0.3), Q2(-1, 1)).multiplyScalar(0.55)).normalize(), tl * 0.5, Math.max(rb * 0.35, 0.004), 0.003, 3); }
    d = d.clone().add(bend).add(new V3(0, i === 0 ? -sag : sag * Q2(0.1, 1.1), 0)).normalize(); } }
// a spruce, 14 m as built: a tapering trunk, whorls of limbs that droop more the lower they are, dead stubs below
function spruce(dead) { const geos = [], boughs = [], sprays = [], H = 14; let p = new V3(0, -0.4, 0), d = new V3(RR(-0.02, 0.02), 1, RR(-0.02, 0.02)).normalize(); const rad = t => 0.3 * Math.pow(1 - t, 1.15) + 0.025 + 0.12 * Math.pow(Math.max(0, 1 - t * 14), 2), N = 7;
  for (let i = 0; i < N; i++) { const l = (H + 0.4) / N; limb(geos, p, d, l, rad(i / N), rad((i + 1) / N), 9); p = p.clone().addScaledVector(d, l); d = d.clone().add(new V3(RR(-1, 1), 0, RR(-1, 1)).multiplyScalar(0.012)).normalize(); }
  const whorls = dead ? 13 : 17; for (let k = 0; k < whorls; k++) { const t = 0.1 + 0.87 * k / (whorls - 1), y = H * t + RR(-0.2, 0.2), nb = t < 0.24 ? 2 : 4 + (R() < 0.5 ? 1 : 0), a0 = R() * 7;
    for (let j = 0; j < nb; j++) { const a = a0 + j * 6.283 / nb + RR(-0.3, 0.3), stub = dead || t < 0.24, e = stub ? RR(-0.5, 0.25) : -0.12 - 0.5 * (1 - t) + RR(-0.1, 0.12), L = stub ? RR(0.4, 1.9) * (1.15 - t) : (0.55 + Math.pow(1 - t, 0.8) * 3.3) * RR(0.8, 1.15), dir = new V3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), b = new V3(dir.x * rad(t) * 0.6, y, dir.z * rad(t) * 0.6);
      if (stub) snag(geos, b, dir, L, 0.011 + 0.022 * (1 - t)); else limb(geos, b, dir, L * 0.8, 0.014 + 0.035 * (1 - t), 0.006, 4); if (!stub) boughAt(boughs, b.clone().addScaledVector(dir, L * 0.06), dir, L * 1.12, L * RR(0.55, 0.75), RR(-0.45, 0.45)); } }
  if (!dead) { sprayAt(sprays, new V3(0, H - 1.5, 0), 1.5, 2.2, R() * 3); sprayAt(sprays, new V3(0, H - 2.9, 0), 2.3, 2.4, R() * 3); }
  return { geo: mergeGeometries(geos), boughs, sprays, leaves: [], H }; }
// a broadleaf: the trunk forks, the forks fork. Bare, or with the last of its leaves.
function broadleaf() { const geos = [], leaves = [], H = RR(9, 13);
  const grow = (p0, d0, len, r, depth) => { const segs = depth === 0 ? 4 : depth === 1 ? 3 : 2; let p = p0, d = d0, ra = r; for (let i = 0; i < segs; i++) { const l = len / segs, rb = depth === 0 ? r * (1 - 0.55 * (i + 1) / segs) : r * (1 - 0.8 * (i + 1) / segs); limb(geos, p, d, l, ra, rb, depth === 0 ? 9 : depth === 1 ? 6 : 4); p = p.clone().addScaledVector(d, l); ra = rb;
      d = d.clone().add(new V3(RR(-1, 1), depth ? RR(-0.1, 0.5) : 0, RR(-1, 1)).multiplyScalar(depth ? 0.28 : 0.07)).normalize();
      if (depth < 3 && (depth > 0 || i >= 1)) { const n = depth === 0 ? 2 : (R() < 0.6 ? 1 : 2); for (let k = 0; k < n; k++) { const a = R() * 7, th = RR(0.6, 1.15), cd = d.clone().multiplyScalar(Math.cos(th)).add(new V3(Math.cos(a), 0.15, Math.sin(a)).multiplyScalar(Math.sin(th))).normalize(); grow(p, cd, len * RR(0.42, 0.62) * (depth === 0 ? 0.75 : 1), ra * RR(0.45, 0.6), depth + 1); } } }
    if (depth >= 2) leaves.push([p.clone(), RR(1.1, 2.1), R() * 3]); };
  { let p = new V3(0, -0.4, 0); limb(geos, p, UP, 0.9, 0.42, 0.27, 9); grow(new V3(0, 0.5, 0), new V3(RR(-0.05, 0.05), 1, RR(-0.05, 0.05)).normalize(), H * 0.72, 0.27, 0); }
  return { geo: mergeGeometries(geos), boughs: [], sprays: [], leaves, H: 14 }; }

(function trees() { const kinds = [spruce(0), spruce(0), spruce(0), spruce(1), spruce(1), broadleaf(), broadleaf(), broadleaf()], per = kinds.map(() => []), bM = [], sM = [], lM = [], N = Math.floor(680 * Q.trees), o = new THREE.Object3D();
  let n = 0; for (let i = 0; i < 9000 && n < N; i++) { const x = RR(-252, 252), z = RR(-252, 252), f = forest(x, z); if (near(x, z) || f < 0.43 - 0.06 * R() || pathDist(x, z) < 2.6) continue; const r = R(), k = r < 0.52 ? (R() * 3) | 0 : r < 0.7 ? 3 + ((R() * 2) | 0) : 5 + ((R() * 3) | 0), K = kinds[k], h = k < 5 ? RR(9, 21) : RR(8, 15), s = h / 14, lean = RR(-0.05, 0.05);
    o.position.set(x, groundH(x, z), z); o.rotation.set(lean, R() * 7, lean * 0.6); o.scale.setScalar(s); o.updateMatrix(); const M = o.matrix.clone(); per[k].push(M); colliders.push({ x, z, r: 0.32 * s + 0.08 }); flora.trunks.push({ kind: 't', x, z, r: 0.32 * s, k, h }); n++;
    for (const b of K.boughs) bM.push(_m.multiplyMatrices(M, b).clone()); for (const b of K.sprays) sM.push(_m.multiplyMatrices(M, b).clone());
    if (k >= 5 && R() < 0.55) for (const [p, w, yaw] of K.leaves) { if (R() < 0.6) { o.position.copy(p).applyMatrix4(M); o.position.y -= w * s * 0.35; o.rotation.set(RR(-0.3, 0.3), yaw, RR(-0.3, 0.3)); o.scale.set(w * s, w * s * RR(0.7, 1), w * s); o.updateMatrix(); const LM = o.matrix.clone(); LM.kind = k - 5; lM.push(LM); } } }
  flora.kinds = kinds.map(K => K.geo); /* the shapes themselves, for a wood that stands somewhere else (drowned.js) */
  const bark = [pbr('pine_bark', { wx: 1 }), pbr('bark_willow', { wx: 1 })]; flora.trees = n;
  kinds.forEach((K, k) => { for (let q = 0; q < 4; q++) { const L = per[k].filter(M => (M.elements[12] > 0 ? 1 : 0) + (M.elements[14] > 0 ? 2 : 0) === q); if (!L.length) continue; const m = new THREE.InstancedMesh(K.geo, bark[k < 5 ? 0 : 1], L.length); L.forEach((M, i) => m.setMatrixAt(i, M)); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); } });
  // needle and leaf cards
  const sway = (mat, amt) => { mat.onBeforeCompile = sh => { sh.uniforms.vtime = U.time; sh.uniforms.vwind = U.wind; sh.uniforms.vsnow = U.snow; sh.vertexShader = 'uniform float vtime, vwind; varying float vUpw;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 ip = instanceMatrix[3].xyz; float g = vwind * (.5 + .5 * sin(vtime * .7 + ip.x * .11 + ip.z * .07)); float k = (position.x + position.y) * ${amt.toFixed(2)}; transformed.y += sin(vtime * 1.7 + ip.x * 1.3 + ip.y) * g * k * .25; transformed.z += cos(vtime * 1.3 + ip.z * 1.1 + ip.y * .7) * g * k * .2; vUpw = normalize(mat3(instanceMatrix) * vec3(0., 1., 0.)).y; }`);
      sh.fragmentShader = 'uniform float vsnow; varying float vUpw;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .83, .88), vsnow * smoothstep(.5, .95, vUpw) * smoothstep(.25, .6, diffuseColor.g * 4. + vsnow * .4) * .85);'); }; return mat; };
  // twigs and needles grown and rendered in Blender (tools/blender/boughs.py), each with the slope of every needle
  const cardMat = (name, col, thru) => { const t = GROWN[name]; if (!t) return null; const m = sway(new THREE.MeshStandardMaterial({ map: t.diff, normalMap: t.nor, normalScale: new THREE.Vector2(0.75, 0.75), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.68, metalness: 0, color: col, envMapIntensity: 0.95 }), 0.5), prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => { prev(sh, r); sh.vertexShader = 'attribute vec3 iTone; varying vec3 vTone;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTone = iTone;'); sh.fragmentShader = 'varying vec3 vTone;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', '{ vec2 tx = vMapUv * vec2(textureSize(map, 0)); float mp = max(0., .5 * log2(max(dot(dFdx(tx), dFdx(tx)), dot(dFdy(tx), dFdy(tx))))); diffuseColor.a *= 1. + min(mp, 4.) * .055; diffuseColor.rgb *= vTone; }\n#include <alphatest_fragment>')
        .replace('#include <opaque_fragment>', `{ float bl = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); outgoingLight += diffuseColor.rgb * fogColor * (${thru.toFixed(2)} + ${(thru * 1.6).toFixed(2)} * bl * bl); }\n#include <opaque_fragment>`); }; return m; };
  // laid out by squares of the country, so that a square out of sight is not drawn
  const put = (geo, mat, list) => { if (!list.length || !mat) return; const cells = new Map(); for (const M of list) { const k = Math.floor((M.elements[12] + 300) / 75) * 100 + Math.floor((M.elements[14] + 300) / 75); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(M); }
    for (const c of cells.values()) { const g = geo.clone(), tone = new Float32Array(c.length * 3), m = new THREE.InstancedMesh(g, mat, c.length); c.forEach((M, i) => { m.setMatrixAt(i, M); const v = 0.78 + 0.44 * Q2(0, 1), y = Q2(-0.05, 0.09); tone[i * 3] = v * (1 + y); tone[i * 3 + 1] = v; tone[i * 3 + 2] = v * (1 - y); }); g.setAttribute('iTone', new THREE.InstancedBufferAttribute(tone, 3)); m.castShadow = Q.shadow > 1024; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); } flora.cards += list.length; };
  const nA = cardMat('bough_spruce_a', 0xc9d2c4, 0.3), nB = cardMat('bough_spruce_b', 0xc4c9b8, 0.34); if (nA && nB) { put(boughGeo, nA, bM.filter((_, i) => i % 5 < 3)); put(boughGeo, nB, bM.filter((_, i) => i % 5 >= 3)); put(sprayGeo, nA, sM); }
  const LV = ['spray_birch', 'spray_alder', 'spray_oak'].map(n => cardMat(n, 0xd8d2c2, 0.55)); LV.forEach((m, k) => put(sprayGeo, m, lM.filter(q => q.kind === k)));
})();

// ---------- scanned rocks, stumps, logs and root plates, each kind drawn in one call per shape
(function stones() { const o = new THREE.Object3D();
  const shapes = ids => { const out = []; for (const id of ids) for (const p of parts(id)) { const b = p.box, w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z), g = p.geo; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(1 / w, 1 / w, 1 / w); out.push({ geo: g, mat: wxOf(p.mat), h: (b.max.y - b.min.y) / w, list: [] }); } return out; };
  const flush = S => { for (const s of S) { if (!s.list.length) continue; const m = new THREE.InstancedMesh(s.geo, s.mat, s.list.length); s.list.forEach((M, i) => m.setMatrixAt(i, M)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); flora.rocks += s.list.length; } };
  const rocks = shapes(['rock_moss_set_01', 'rock_moss_set_02', 'namaqualand_boulder_02']);
  if (rocks.length) { for (let i = 0; i < 420; i++) { const x = RR(-245, 245), z = RR(-245, 245), ns = near(x, z), big = R() < 0.07, w = RR(0.35, 1.7) * (big ? 2.6 : 1) * (ns ? 0.3 : 1); if (pathDist(x, z) < 1.2 + w * 0.6) continue; const s = rocks[(R() * rocks.length) | 0];
      o.position.set(x, groundH(x, z) - w * s.h * 0.22, z); o.rotation.set(RR(-0.12, 0.12), R() * 7, RR(-0.12, 0.12)); o.scale.set(w, w * RR(0.8, 1.25), w); o.updateMatrix(); s.list.push(o.matrix.clone()); if (w > 1.1) colliders.push({ x, z, r: w * 0.42 }); } flush(rocks); }
  const stumps = shapes(['tree_stump_01', 'tree_stump_02']);
  if (stumps.length) { for (let i = 0; i < 900 && stumps.reduce((a, s) => a + s.list.length, 0) < 70; i++) { const x = RR(-240, 240), z = RR(-240, 240); if (near(x, z) || forest(x, z) < 0.4 || pathDist(x, z) < 2.4) continue; const s = stumps[(R() * stumps.length) | 0], w = RR(0.8, 1.5);
      o.position.set(x, groundH(x, z) - w * s.h * 0.12, z); o.rotation.set(0, R() * 7, 0); o.scale.setScalar(w); o.updateMatrix(); s.list.push(o.matrix.clone()); colliders.push({ x, z, r: w * 0.3 }); flora.trunks.push({ kind: 's', x, z, r: w * 0.3 }); } flush(stumps); }
  const logs = shapes(['dead_tree_trunk']);
  if (logs.length) { for (let i = 0; i < 900 && logs[0].list.length < 46; i++) { const x = RR(-240, 240), z = RR(-240, 240); if (near(x, z) || forest(x, z) < 0.41 || pathDist(x, z) < 4) continue; const w = RR(3.2, 6.5), a = R() * 7, e = 0.4, sl = (groundH(x + Math.cos(a) * e, z - Math.sin(a) * e) - groundH(x - Math.cos(a) * e, z + Math.sin(a) * e)) / (2 * e);
      o.position.set(x, groundH(x, z) - 0.03 * w, z); o.rotation.set(0, a, Math.atan(sl), 'YXZ'); o.scale.setScalar(w); o.updateMatrix(); logs[0].list.push(o.matrix.clone()); flora.trunks.push({ kind: 'l', x, z, r: 0.05 * w + 0.06 }); for (const t of [-0.3, 0, 0.3]) colliders.push({ x: x + Math.cos(a) * t * w, z: z - Math.sin(a) * t * w, r: 0.05 * w }); } flush(logs); }
  const roots = shapes(['root_cluster_01', 'pine_roots']);
  if (roots.length) { for (let i = 0; i < 400 && roots.reduce((a, s) => a + s.list.length, 0) < 16; i++) { const x = RR(-230, 230), z = RR(-230, 230); if (near(x, z, 1.3) || forest(x, z) < 0.45 || pathDist(x, z) < 4) continue; const s = roots[(R() * roots.length) | 0], w = RR(2.2, 3.6);
      o.position.set(x, groundH(x, z) - 0.1, z); o.rotation.set(0, R() * 7, 0); o.scale.setScalar(w); o.updateMatrix(); s.list.push(o.matrix.clone()); colliders.push({ x, z, r: w * 0.3 }); } flush(roots); }
})();

// a plant for further off: a blade of grass as one long triangle, anything else simplified by collapsing its edges
const THIN = new Map();
function thinned(g) { if (THIN.has(g)) return THIN.get(g); let out = g; if (g.userData.far) { out = new THREE.BufferGeometry(); for (const k in g.attributes) out.setAttribute(k, g.attributes[k]); out.setIndex(g.userData.far); }
  else { const ix = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: g.attributes.position.count }, (_, i) => i), P = g.attributes.position, xyz = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { xyz[i * 3] = P.getX(i); xyz[i * 3 + 1] = P.getY(i); xyz[i * 3 + 2] = P.getZ(i); }
    try { const want = Math.max(36, Math.floor(ix.length * 0.16 / 3) * 3); let [r] = MeshoptSimplifier.simplify(ix, xyz, 3, want, 0.25, ['Prune']); if (r.length > ix.length * 0.45) [r] = MeshoptSimplifier.simplify(ix, xyz, 3, want, 1, ['Prune']); if (r.length >= 12 && r.length < ix.length) { out = new THREE.BufferGeometry(); for (const k in g.attributes) out.setAttribute(k, g.attributes[k]); out.setIndex(new THREE.BufferAttribute(new Uint32Array(r), 1)); } } catch (e) { console.warn('not simplified', e); } }
  THIN.set(g, out); return out; }
// Which plants are before the walker now. Worked out again when they have moved a little or turned a little, with room to spare on every side.
const FF = { x: 1e9, z: 1e9, a: 9, p: 9, fov: 0, n: 0, drawn: 0, tris: 0, count: 0 }, NEAR_R = Q.name === 'high' ? 11 : Q.name === 'medium' ? 8 : 5;
function floraFrame(cam) { const e = cam.matrixWorld.elements, cx = e[12], cz = e[14], fx = -e[8], fy = -e[9], fz = -e[10], a = Math.atan2(fx, fz), p = Math.asin(Math.max(-1, Math.min(1, fy))); let da = Math.abs(a - FF.a); if (da > Math.PI) da = 6.2832 - da;
  if (Math.hypot(cx - FF.x, cz - FF.z) < 0.5 && da < 0.07 && Math.abs(p - FF.p) < 0.1 && Math.abs(cam.fov - FF.fov) < 3 && FF.count === flora.live.length) return; FF.x = cx; FF.z = cz; FF.a = a; FF.p = p; FF.fov = cam.fov; FF.count = flora.live.length; FF.n++; FF.drawn = 0; FF.tris = 0;
  const vh = cam.fov * Math.PI / 360, hh = Math.atan(Math.tan(vh) * cam.aspect), wide = Math.abs(p) + vh > 1.35, half = wide ? Math.PI : Math.min(Math.PI, hh / Math.max(0.3, Math.cos(Math.abs(p) + vh * 0.8)) + 0.16), ch = Math.cos(half), sx = Math.sin(a), sz = Math.cos(a), ux = U.cam.value.x, uz = U.cam.value.z;
  for (const L of flora.live) { const A = L.near.off.array, B = L.near.rn.array, C = L.far.off.array, D = L.far.rn.array, W = L.win, h = W / 2, off = L.off, rn = L.rn, R2 = NEAR_R * NEAR_R, M2 = L.at ? 8100 : h * h; let i0 = 0, i1 = 0;
    for (let i = 0; i < L.n; i++) { let x = off[i * 2], z = off[i * 2 + 1]; if (!L.at) { x = (x - ux) % W; if (x < 0) x += W; x = x - h + ux; z = (z - uz) % W; if (z < 0) z += W; z = z - h + uz; } x -= cx; z -= cz; const d2 = x * x + z * z; if (d2 > M2) continue; if (d2 > 6.25 && !wide) { const d = Math.sqrt(d2); if ((x * sx + z * sz) / d < ch - 1.4 / d) continue; }
      if (d2 < R2) { A[i0 * 2] = off[i * 2]; A[i0 * 2 + 1] = off[i * 2 + 1]; B[i0 * 4] = rn[i * 4]; B[i0 * 4 + 1] = rn[i * 4 + 1]; B[i0 * 4 + 2] = rn[i * 4 + 2]; B[i0 * 4 + 3] = rn[i * 4 + 3]; i0++; }
      else { C[i1 * 2] = off[i * 2]; C[i1 * 2 + 1] = off[i * 2 + 1]; D[i1 * 4] = rn[i * 4]; D[i1 * 4 + 1] = rn[i * 4 + 1]; D[i1 * 4 + 2] = rn[i * 4 + 2]; D[i1 * 4 + 3] = rn[i * 4 + 3]; i1++; } }
    for (const [S, n] of [[L.near, i0], [L.far, i1]]) { S.n = n; for (const g of S.geos) { g.instanceCount = n; FF.tris += n * (g.index ? g.index.count : g.attributes.position.count) / 3; } if (n) { for (const [t, k] of [[S.off, 2], [S.rn, 4]]) { t.clearUpdateRanges(); t.addUpdateRange(0, n * k); t.needsUpdate = true; } } FF.drawn += n; } } }
// ---------- undergrowth: each layer is a fixed handful of plants in a square that wraps around the walker, so the whole country is planted
// o: { n, win, fit ['h'|'w', metres], sc [lo, hi], freq, lo, hi, wood, marsh, bend, sink, seedOff, t0, t1, snow }
function layer(geoMats, o) { const n = o.at ? o.at.length : Math.max(8, Math.floor(o.n * Q.veg)), off = new Float32Array(n * 2), rn = new Float32Array(n * 4); for (let i = 0; i < n; i++) { if (o.at) { const q = o.at[i]; off[i * 2] = q[0]; off[i * 2 + 1] = q[1]; rn[i * 4] = q[3]; rn[i * 4 + 1] = q[2]; rn[i * 4 + 2] = 0; rn[i * 4 + 3] = q[4]; continue; } off[i * 2] = R() * o.win; off[i * 2 + 1] = R() * o.win; rn[i * 4] = R() * 6.283; rn[i * 4 + 1] = RR(o.sc[0], o.sc[1]); rn[i * 4 + 2] = R(); rn[i * 4 + 3] = R(); }
  // Only what can be seen is drawn (floraFrame): the plants before the walker, whole when they are near and with a fraction of their points when they are not. What is behind them is not sent at all
  const dyn = (a, k) => { const t = new THREE.InstancedBufferAttribute(new Float32Array(a.length), k); t.setUsage(THREE.DynamicDrawUsage); return t; }, set = () => ({ off: dyn(off, 2), rn: dyn(rn, 4), geos: [], n: 0 }), NEARS = set(), FARS = set(), L0 = { n, off, rn, win: o.win, at: !!o.at, near: NEARS, far: FARS, r: o.r || 1 }; flora.live.push(L0);
  for (const [geo, src] of geoMats) { const mk = (S, g) => { const ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; for (const k in g.attributes) ig.setAttribute(k, g.attributes[k]); ig.setAttribute('off', S.off); ig.setAttribute('rn', S.rn); ig.instanceCount = 0; S.geos.push(ig); return ig; }, ig = mk(NEARS, geo), ig2 = mk(FARS, thinned(geo));
    const mat = src.clone(); if (mat.map) { mat.alphaTest = Math.min(mat.alphaTest || 0.4, 0.4); mat.side = THREE.DoubleSide; } mat.envMapIntensity = 0.8;
    const un = { hT: HU.hT, hAt: HU.hAt, vclear: U.clear, vcam: U.cam, vtime: U.time, vwind: U.wind, vsnow: U.snow, vp: { value: new THREE.Vector4(o.win, o.win * (o.fade || 0.36), o.bend === undefined ? 1 : o.bend, o.sink || 0.02) }, vk: { value: new THREE.Vector4(o.freq || 0.07, o.lo === undefined ? 0.42 : o.lo, o.hi === undefined ? 0.62 : o.hi, o.seedOff || 0) }, vf: { value: new THREE.Vector3(o.wood || 0, o.marsh || 0, o.snow === undefined ? 1.2 : o.snow) }, vt0: { value: new THREE.Color(o.t0 === undefined ? 0xffffff : o.t0) }, vt1: { value: new THREE.Color(o.t1 === undefined ? 0xffffff : o.t1) } };
    mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, un);
      sh.vertexShader = `attribute vec2 off; attribute vec4 rn; uniform vec3 vcam; uniform vec3 vclear[16]; uniform float vtime, vwind; uniform vec4 vp, vk; uniform vec3 vf; varying float vTint, vHy;\n${NOISE}\n${HGLSL}\n` + sh.vertexShader
        .replace('#include <beginnormal_vertex>', 'float vc = cos(rn.x), vs = sin(rn.x); vec3 objectNormal = normalize(mix(vec3(normal.x * vc - normal.z * vs, normal.y, normal.x * vs + normal.z * vc), vec3(0., 1., 0.), .5));')
        .replace('#include <begin_vertex>', `vec2 vw = ${o.at ? 'off' : 'mod(off - vcam.xz, vp.x) - vp.x * .5 + vcam.xz'}; vec4 hh = H(vw); float vd = length(vw - vcam.xz);
          float pch = gn(vw * vk.x + vk.w) + .3 * gn(vw * vk.x * 4.3 + 9. + vk.w); float keep = smoothstep(vk.y, vk.z, pch + (hh.b - .5) * vf.x + (hh.a - .5) * vf.y);
          float sc = rn.y * (1. - smoothstep(vp.y, vp.x * .5, vd)) * step(rn.z, hh.g * keep * 1.6) ; for (int ci = 0; ci < 16; ci++) sc *= smoothstep(vclear[ci].z * .6, vclear[ci].z, length(vw - vclear[ci].xy)); ${o.at ? 'sc = rn.y;' : ''}
          vec3 transformed = vec3(position.x * vc - position.z * vs, position.y, position.x * vs + position.z * vc) * sc;
          float gust = vwind * (.5 + .5 * sin(vtime * .7 + vw.x * .11 + vw.y * .07));
          { float wv = gn(vw * .05 - normalize(vec2(1., .3)) * vtime * (.5 + vwind * 1.6)); gust *= .45 + 1.35 * wv * wv * 1.6; }
          transformed.xz += (transformed.y * transformed.y * .22 * vec2(sin(vtime * 1.9 + rn.w * 6. + vw.x * .4), cos(vtime * 1.5 + rn.w * 4. + vw.y * .4)) + transformed.y * .12) * gust * vp.z;
          { vec2 aw = vw + transformed.xz * .5 - vcam.xz; float ad = length(aw), psh = smoothstep(.95, .15, ad) * min(transformed.y, 1.2); transformed.xz += aw / max(ad, .08) * psh * .55; transformed.y *= 1. - .35 * smoothstep(.95, .15, ad); }   // it parts where the walker stands
          vHy = transformed.y; vTint = rn.w; transformed += vec3(vw.x, hh.r - vp.w * sc, vw.y);`);
      sh.fragmentShader = 'uniform vec3 vt0, vt1, vf; uniform float vsnow; varying float vTint, vHy;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= mix(vt0, vt1, vTint); diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))), diffuseColor.rgb, .74) * .92; diffuseColor.rgb *= mix(.34, 1.12, smoothstep(-.02, .5, vHy)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .83, .88), clamp(vsnow * smoothstep(.02, .3, vHy * vf.z) * (.35 + .5 * vTint), 0., .7));').replace('#include <opaque_fragment>', '{ float bl = pow(clamp(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 0., 1.), 2.); outgoingLight += diffuseColor.rgb * fogColor * (.22 + .5 * bl) * smoothstep(.02, .5, vHy); }\n#include <opaque_fragment>'); };
    mat.customProgramCacheKey = () => 'veg' + (mat.map ? 1 : 0) + (mat.vertexColors ? 1 : 0) + (o.at ? 'f' : '');
    for (const q of [ig, ig2]) { const m = new THREE.Mesh(q, mat); m.frustumCulled = false; m.receiveShadow = q === ig; m.castShadow = false; m.farKeep = 1; scene.add(m); } flora.layers.push({ n, tris: (geo.index ? geo.index.count : geo.attributes.position.count) / 3, vk: un.vk, vt0: un.vt0, vt1: un.vt1, base: { seed: un.vk.value.w, lo: un.vk.value.y, hi: un.vk.value.z, t0: un.vt0.value.clone(), t1: un.vt1.value.clone() } }); } }
// how much of a plane a plant is: the spread of its points across the thin way over the spread along the wide way, seen from above (0: one sheet, 1: round)
function shapeOf(id, ps, k) { let n = 0, mx = 0, mz = 0, xx = 0, zz = 0, xz = 0, tris = 0; for (const p of ps) { const a = p.geo.attributes.position; tris += (p.geo.index ? p.geo.index.count : a.count) / 3; for (let i = 0; i < a.count; i++) { mx += a.getX(i); mz += a.getZ(i); n++; } } mx /= n; mz /= n; for (const p of ps) { const a = p.geo.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i) - mx, z = a.getZ(i) - mz; xx += x * x; zz += z * z; xz += x * z; } }
  const tr = xx + zz, det = xx * zz - xz * xz, d = Math.sqrt(Math.max(0, tr * tr / 4 - det)), l1 = tr / 2 + d, l2 = tr / 2 - d; return { id, grp: ps[0].grp, tris, verts: n, round: +Math.sqrt(Math.max(0, l2) / l1).toFixed(3), ang: +(0.5 * Math.atan2(2 * xz, xx - zz)).toFixed(3), h: +((Math.max(...ps.map(p => p.box.max.y)) - Math.min(...ps.map(p => p.box.min.y))) * k).toFixed(2) }; }
// the plants inside a scanned set, each stood on the origin and fitted to a height or a width
function plants(id, fit, pick) { const by = new Map(); for (const p of parts(id)) { if (pick && !pick(p.grp)) continue; if (!by.has(p.grp)) by.set(p.grp, []); by.get(p.grp).push(p); } const out = [];
  for (const ps of by.values()) { const b = new THREE.Box3(); ps.forEach(p => b.union(p.box)); const k = fit[1] / (fit[0] === 'h' ? b.max.y - b.min.y : Math.max(b.max.x - b.min.x, b.max.z - b.min.z)); flora.plants.push(shapeOf(id, ps, k)); out.push(ps.map(p => { p.geo.translate(-(b.min.x + b.max.x) / 2, -Math.max(b.min.y, -0.02 / k), -(b.min.z + b.max.z) / 2); p.geo.scale(k, k, k); return [p.geo, p.mat]; })); } return out; }
// M8: a scanned card (one flat sheet with a frond drawn on it) made into a plant with depth: the sheet is cut finer, then several of it are
// stood round a crown, each leaning out, arching over along its length and folded a little along its midrib. From no side is it one plane.
function fronds(pl) { const out = []; for (const [geo, mat] of pl) { const g = geo.index ? geo.toNonIndexed() : geo.clone(), P0 = g.attributes.position, U0 = g.attributes.uv; let tri = [];
    // lay the sheet in the plane of x and y: turn it by the way it lies when seen from above
    let xx = 0, zz = 0, xz = 0; for (let i = 0; i < P0.count; i++) { const x = P0.getX(i), z = P0.getZ(i); xx += x * x; zz += z * z; xz += x * z; } const an = 0.5 * Math.atan2(2 * xz, xx - zz), ca = Math.cos(an), sa = Math.sin(an);
    let hi = 0, wd = 0; for (let i = 0; i < P0.count; i++) { const x = P0.getX(i), z = P0.getZ(i); tri.push([x * ca + z * sa, P0.getY(i), -x * sa + z * ca, U0 ? U0.getX(i) : 0, U0 ? U0.getY(i) : 0]); hi = Math.max(hi, P0.getY(i)); wd = Math.max(wd, Math.abs(x * ca + z * sa)); }
    const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2); for (let lv = 0; lv < 1; lv++) { const nx = []; for (let i = 0; i < tri.length; i += 3) { const a = tri[i], b = tri[i + 1], c = tri[i + 2], ab = mid(a, b), bc = mid(b, c), ca2 = mid(c, a); nx.push(a, ab, ca2, ab, b, bc, ca2, bc, c, ab, bc, ca2); } tri = nx; }
    const nF = 5 + ((R() * 3) | 0), pos = [], uv = [], ph0 = R() * 6.283, squeeze = Math.min(1, 0.36 / (wd / hi || 1));
    for (let f = 0; f < nF; f++) { const ph = ph0 + (f + RR(-0.3, 0.3)) / nF * 6.283, th0 = RR(0.22, 0.62), kap = RR(0.5, 1.25), len = RR(0.62, 1) * (f === 0 ? 1 : 1), cup = RR(0.12, 0.34), tw = RR(-0.5, 0.5), cp = Math.cos(ph), sp = Math.sin(ph);
      // the arch: walk up the frond turning over as it goes
      const N = 24, rad = [0], up = [0], th = [th0]; for (let i = 1; i <= N; i++) { const s = (i - 0.5) / N, t = th0 + kap * s * s; rad.push(rad[i - 1] + Math.sin(t) / N); up.push(up[i - 1] + Math.cos(t) / N); th.push(th0 + kap * (i / N) * (i / N)); }
      for (const v of tri) { const t = Math.max(0, Math.min(1, v[1] / hi)), fi = t * N, i0 = Math.min(N - 1, fi | 0), fr = fi - i0, r = rad[i0] + (rad[i0 + 1] - rad[i0]) * fr, u = up[i0] + (up[i0 + 1] - up[i0]) * fr, tt = th[i0] + (th[i0 + 1] - th[i0]) * fr;
        const x0 = v[0] / hi * squeeze, tws = tw * t, x = x0 * Math.cos(tws), lift = cup * Math.abs(x0) + v[2] / hi + x0 * Math.sin(tws), rr = (0.02 + r + Math.cos(tt) * lift) * len, yy = (u - Math.sin(tt) * lift) * len, lat = x * len;
        pos.push(rr * cp - lat * sp, yy, rr * sp + lat * cp); uv.push(v[3], v[4]); } }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.computeVertexNormals(); o.computeBoundingBox(); out.push([o, mat]); flora.frondGeo.push([o, mat]); flora.fronds.push({ fronds: nF, tris: pos.length / 9, h: +o.boundingBox.max.y.toFixed(2), w: +(o.boundingBox.max.x - o.boundingBox.min.x).toFixed(2), d: +(o.boundingBox.max.z - o.boundingBox.min.z).toFixed(2) }); } return out; }
// grass is grown, not scanned: a tuft of bent blades, dark at the root
function tuft(nb, h, w, spread, lean, c0, c1, heads) { const pos = [], col = [], nor = [], idx = [], fidx = [], a = new THREE.Color(c0), b = new THREE.Color(c1), c = new THREE.Color();
  for (let i = 0; i < nb; i++) { const an = R() * 6.283, rd = Math.sqrt(R()) * spread, bx = Math.cos(an) * rd, bz = Math.sin(an) * rd, la = an + RR(-1, 1), ln = lean * RR(0.3, 1.3), hh = h * RR(0.55, 1.1), fa = R() * 3.14, wx = Math.cos(fa) * w * 0.5, wz = Math.sin(fa) * w * 0.5, k = pos.length / 3, shade = RR(0.75, 1.15);
    const at = t => [bx + Math.cos(la) * ln * hh * t * t, hh * t, bz + Math.sin(la) * ln * hh * t * t]; const p0 = at(0), p1 = at(0.55), p2 = at(1);
    pos.push(p0[0] - wx, p0[1], p0[2] - wz, p0[0] + wx, p0[1], p0[2] + wz, p1[0] - wx * 0.7, p1[1], p1[2] - wz * 0.7, p1[0] + wx * 0.7, p1[1], p1[2] + wz * 0.7, p2[0], p2[1], p2[2]);
    for (const t of [0, 0, 0.55, 0.55, 1]) { c.copy(a).lerp(b, t).multiplyScalar(shade * (0.45 + 0.55 * t)); col.push(c.r, c.g, c.b); nor.push(Math.cos(la) * 0.3, 1, Math.sin(la) * 0.3); } idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); fidx.push(k, k + 1, k + 4);
    if (heads && R() < heads) { // a seed head: a thin stalk going on from the blade and nodding over, with small spikelets hung along it on either side
      const T0 = at(0.97), L = h * Q2(0.13, 0.2), ax = Math.cos(la), az = Math.sin(la), sx = -az, sz = ax, pt = u => [T0[0] + ax * L * u * (0.25 + 0.6 * u), T0[1] + L * (u - 0.62 * u * u), T0[2] + az * L * u * (0.25 + 0.6 * u)], hs = 0.62 * shade, push = (p, k) => { pos.push(p[0], p[1], p[2]); c.copy(b).multiplyScalar(hs * k); col.push(c.r, c.g, c.b); nor.push(ax * 0.3, 1, az * 0.3); return pos.length / 3 - 1; };
      let pa = null; for (let s = 0; s <= 2; s++) { const p = pt(s / 2), i0 = push([p[0] - sx * 0.0016, p[1], p[2] - sz * 0.0016], 0.8), i1 = push([p[0] + sx * 0.0016, p[1], p[2] + sz * 0.0016], 0.8); if (pa) idx.push(pa[0], pa[1], i0, pa[1], i1, i0); pa = [i0, i1]; }
      for (let s = 0; s < 6; s++) { const u = 0.2 + 0.8 * s / 5, p = pt(u), sd = (s % 2 ? 1 : -1) * Q2(0.5, 1), sl = L * Q2(0.16, 0.26), k = Q2(0.8, 1.25), i0 = push([p[0] - ax * sl * 0.12, p[1] + sl * 0.1, p[2] - az * sl * 0.12], k), i1 = push([p[0] + ax * sl * 0.14, p[1] - sl * 0.06, p[2] + az * sl * 0.14], k), i2 = push([p[0] + sx * sd * sl * 0.5 + ax * sl * 0.45, p[1] - sl * Q2(0.35, 0.8), p[2] + sz * sd * sl * 0.5 + az * sl * 0.45], k * 1.1); idx.push(i0, i1, i2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); g.userData.far = fidx; return g; }
// brambles: round canes that arch over and come down again, and on them leaves of three folded leaflets on a stalk. Nothing here is a bare
// triangle or a flat ribbon: seen from inside the bush, which is where the walker often is, each piece still reads as a cane or a leaf
function bramble() { const pos = [], col = [], idx = [], c = new THREE.Color(), a = new V3(), b = new V3(), n = new V3(), t = new V3(), q = new V3();
  const vert = (p, hex, k) => { pos.push(p.x, p.y, p.z); c.set(hex).multiplyScalar(k); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  // a tube along a list of points, closed to a point at its end
  const tube = (pts, r0, r1, sides, hex, k0, k1) => { let prev = -1; for (let i = 0; i < pts.length; i++) { const u = i / (pts.length - 1); t.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(i - 1, 0)]).normalize(); a.set(-t.z, 0, t.x); if (a.lengthSq() < 1e-6) a.set(1, 0, 0); a.normalize(); b.crossVectors(t, a); const r = r0 + (r1 - r0) * u, k = pos.length / 3;
      for (let s = 0; s < sides; s++) { const an = s / sides * 6.283; vert(q.copy(pts[i]).addScaledVector(a, Math.cos(an) * r).addScaledVector(b, Math.sin(an) * r), hex, k0 + (k1 - k0) * u); }
      if (prev >= 0) for (let s = 0; s < sides; s++) { const s1 = (s + 1) % sides; idx.push(prev + s, k + s, prev + s1, prev + s1, k + s, k + s1); } prev = k; } };
  // one leaflet: from p along d, w wide, lying across e, its two halves folded up from the midrib and its tip drooping
  const leaflet = (p, d, e, len, hex, k) => { n.crossVectors(e, d).normalize(); if (n.y < 0) n.negate(); const rows = [[0, 0.04], [0.34, 0.5], [0.7, 0.36], [1, 0]], wd = len * 0.62; let prev = null;
    for (const [u, w] of rows) { const mid = q.copy(p).addScaledVector(d, len * u).addScaledVector(n, -len * 0.16 * u * u), sh = k * (0.72 + 0.4 * u); const m = vert(mid, hex, sh * 0.8); let row;
      if (w > 0) { const l = vert(q.copy(mid).addScaledVector(e, -wd * w).addScaledVector(n, wd * w * 0.3), hex, sh), r = vert(q.copy(p).addScaledVector(d, len * u).addScaledVector(n, -len * 0.16 * u * u).addScaledVector(e, wd * w).addScaledVector(n, wd * w * 0.3), hex, sh); row = [l, m, r]; } else row = [m, m, m];
      if (prev) { if (row[0] === row[1]) idx.push(prev[0], prev[1], row[1], prev[1], prev[2], row[1]); else idx.push(prev[0], prev[1], row[0], prev[1], row[1], row[0], prev[1], prev[2], row[1], prev[2], row[2], row[1]); } prev = row; } };
  const up = new V3(0, 1, 0), d = new V3(), e = new V3(), o = new V3(), tip = new V3(), d2 = new V3();
  for (let i = 0; i < 7; i++) { const an = R() * 6.283, L = RR(0.8, 1.8), hgt = RR(0.35, 0.85), purple = R() < 0.5, segs = 9, turn = RR(-0.6, 0.6), pts = [];
    for (let s = 0; s <= segs; s++) { const u = s / segs, r = L * u, y = Math.sin(u * 2.75) * hgt * (0.6 + 0.4 * u) + (s && s < segs ? RR(-0.015, 0.015) : 0); pts.push(new V3(Math.cos(an + u * turn) * r, y, Math.sin(an + u * turn) * r)); }
    tube(pts, 0.0065, 0.002, 4, purple ? 0x3a2630 : 0x3b3a25, 0.6, 1.15);
    // leaves, on alternate sides, more of them toward the tip
    for (let s = 1; s <= segs; s++) { if (R() > 0.45 + 0.4 * s / segs) continue; const side = s % 2 ? 1 : -1, p = pts[s]; t.copy(pts[Math.min(s + 1, segs)]).sub(pts[s - 1]).normalize(); o.set(-t.z, 0, t.x).normalize().multiplyScalar(side);
      d.copy(o).addScaledVector(up, RR(0.25, 0.7)).addScaledVector(t, RR(-0.1, 0.5)).normalize(); const stalk = RR(0.03, 0.055), len = RR(0.05, 0.085), turned = R() < 0.28, hex = turned ? (R() < 0.5 ? 0x6b3a26 : 0x7a5a2c) : (R() < 0.5 ? 0x2f3d22 : 0x3a4a28), k = RR(0.75, 1.15);
      tip.copy(p).addScaledVector(d, stalk); tube([p.clone(), tip.clone()], 0.0018, 0.0012, 3, 0x3b3a25, 0.9, 1.1);
      e.crossVectors(d, up).normalize(); leaflet(tip.clone(), d.clone(), e.clone(), len, hex, k);
      for (const sg of [-1, 1]) { d2.copy(d).multiplyScalar(0.5).addScaledVector(e, sg * 0.86).normalize(); leaflet(tip.clone(), d2.clone(), new V3().crossVectors(d2, up).normalize(), len * 0.78, hex, k * 0.95); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
(function undergrowth() { const blade = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.78, metalness: 0 }), G1 = g => [[g, blade]], W = Q.vegNear * 2;
  // grass: dry and tall in the open, short and green everywhere, and a coarse ring further out so the edge is never seen
  for (let v = 0; v < 2; v++) layer(G1(tuft(11, 0.8, 0.014, 0.2, 0.5, 0x5a5230, 0xb9a878, 0.35)), { n: 15000, win: W * 1.1, sc: [0.6, 1.3], freq: 0.06, lo: 0.34, hi: 0.6, wood: -0.25, marsh: 0.1, seedOff: 3, t0: 0x8f8f78, t1: 0xfff2d0, snow: 1.6 });
  for (let v = 0; v < 2; v++) layer(G1(tuft(14, 0.3, 0.02, 0.17, 0.6, 0x222c14, 0x71803e, 0)), { n: 19000, win: W * 0.9, sc: [0.6, 1.4], freq: 0.11, lo: 0.16, hi: 0.4, wood: 0.1, seedOff: 11 + v * 23, t0: 0x8a9a80, t1: 0xe8e6b8, snow: 3 });
  layer(G1(tuft(8, 0.75, 0.035, 0.5, 0.5, 0x4c4628, 0xa89868, 0)), { n: 26000, win: 130, fade: 0.4, sc: [0.9, 1.5], freq: 0.06, lo: 0.34, hi: 0.6, wood: -0.25, marsh: 0.1, seedOff: 3, t0: 0x8f8f78, t1: 0xf2e6c4, snow: 1.6 });
  // reeds where water stands
  layer(G1(tuft(9, 1.9, 0.03, 0.3, 0.16, 0x3a4022, 0x9c9462, 0.7)), { n: 9000, win: 90, sc: [0.7, 1.25], freq: 0.2, lo: 0.75, hi: 0.95, marsh: 1.25, seedOff: 71, bend: 0.5, t0: 0x9a9a80, t1: 0xfff0c8, snow: 0.6 });
  layer(G1(bramble()), { n: 1500, win: 100, sc: [0.8, 1.7], freq: 0.05, lo: 0.6, hi: 0.72, wood: 0.5, seedOff: 130, bend: 0.25, snow: 2 });
  // scanned plants
  const sets = [
    ['fern_02', ['w', 1.05], { n: 520, win: 76, sc: [0.7, 1.5], freq: 0.05, lo: 0.42, hi: 0.6, wood: 0.7, seedOff: 21, bend: 0.5, t0: 0x8c9a78, t1: 0xe6dcae, snow: 3 }],
    ['nettle_plant', ['h', 0.7], { n: 480, win: 56, sc: [0.6, 1.3], freq: 0.08, lo: 0.58, hi: 0.72, wood: 0.15, seedOff: 47, bend: 0.8, t0: 0x90a080, t1: 0xdde0b8, snow: 1.5 }, g => /tall|medium_a/.test(g)],
    ['shrub_03', ['h', 0.8], { n: 200, win: 96, sc: [0.6, 1.4], freq: 0.045, lo: 0.6, hi: 0.72, wood: -0.2, seedOff: 63, bend: 0.4, t0: 0x8a8a70, t1: 0xc8c090, snow: 1.2 }],
    ['weed_plant_02', ['w', 0.55], { n: 420, win: 44, sc: [0.6, 1.4], freq: 0.13, lo: 0.5, hi: 0.66, seedOff: 81, bend: 0.3, t0: 0x8c9878, t1: 0xdcdcb0, snow: 6 }, g => /_[abc]/.test(g)],
    ['shrub_sorrel_01', ['h', 0.3], { n: 500, win: 36, sc: [0.6, 1.5], freq: 0.17, lo: 0.52, hi: 0.66, wood: 0.3, seedOff: 93, bend: 0.4, snow: 6 }, g => /_[abde]$/.test(g)],
    ['dry_branches_medium_01', ['w', 1.6], { n: 150, win: 80, sc: [0.6, 1.5], freq: 0.09, lo: 0.4, hi: 0.6, wood: 0.9, seedOff: 105, bend: 0, snow: 6 }],
    ['fir_sapling', ['h', 2.1], { n: 26, win: 150, sc: [0.5, 1.7], freq: 0.03, lo: 0.4, hi: 0.6, wood: 0.5, seedOff: 117, bend: 0.12, fade: 0.42, t0: 0xa8b4a0, t1: 0xdfe6d0, snow: 0.8 }],
    ['pine_sapling_small', ['h', 1.8], { n: 14, win: 150, sc: [0.5, 1.5], freq: 0.03, lo: 0.5, hi: 0.66, wood: -0.2, seedOff: 129, bend: 0.12, fade: 0.42, t0: 0xa8b4a0, t1: 0xdfe6d0, snow: 0.8 }],
    ['moss_01', ['h', 1], { n: 80, win: 60, sc: [0.55, 1.35], freq: 0.1, lo: 0.45, hi: 0.6, wood: 0.8, seedOff: 141, bend: 0.45, sink: 0.01, snow: 1.3 }, g => !/_[hij]_/.test(g)],
    ['bark_debris_01', ['w', 0.32], { n: 160, win: 50, sc: [0.6, 1.4], freq: 0.1, lo: 0.4, hi: 0.6, wood: 0.9, seedOff: 153, bend: 0, snow: 8 }],
  ];
  for (const [id, fit, o, pick] of sets) for (const pl of plants(id, fit, pick)) layer(id === 'moss_01' ? fronds(pl) : pl, o);
  // a stand of the tall dry grass planted in one place, for something to sit in: the same tufts, the same wind and snow. pts: [x, z, size, turn, tint]
  flora.stand = (pts, short) => short ? layer(G1(tuft(14, 0.3, 0.02, 0.17, 0.6, 0x222c14, 0x71803e, 0)), { at: pts, win: 60, sc: [1, 1], seedOff: 11, t0: 0x8a9a80, t1: 0xe8e6b8, snow: 3 }) : layer(G1(tuft(11, 0.8, 0.014, 0.2, 0.5, 0x5a5230, 0xb9a878, 0.35)), { at: pts, win: 60, sc: [1, 1], seedOff: 3, t0: 0x8f8f78, t1: 0xfff2d0, snow: 1.6 });
})();


export { GROWN, floraFrame, FF as FLORAF, flora };
