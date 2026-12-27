// The rock of the hills on the Quiet's far side (their shape is hillH in world/land.js): crags standing out of the steep places and the tops, boulders come down from them, stones in the gullies. The rocks
// are the scanned ones the mainland has, each sunk a third into the slope and leaned with it, and the ones big enough to stop a walker do; two dozen of the largest can be struck.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { groundH, rockAt, hillK, HILLS } from '../world/land.js';
import { parts, share } from '../world/assets.js';
import { wxPatch } from '../world/uniforms.js';
import { addObj, colliders } from '../world/things.js';
import { rng } from './layout.js';
import { part, rest } from './index.js';

const LOW = Q.name === 'low', V3 = THREE.Vector3, S = { crags: [], n: 0 };
const slope = (x, z, o) => o.set(groundH(x - 0.9, z) - groundH(x + 0.9, z), 1.8, groundH(x, z - 0.9) - groundH(x, z + 0.9)).normalize();
// the scans come from red country and grey: here they are all one stone, dark and a little green, with only a trace left of what they were
const grey = m => { const was = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey.call(m) : ''; m.onBeforeCompile = function (sh, r) { if (was) was.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n { float hl = dot(diffuseColor.rgb, vec3(.3, .59, .11)); diffuseColor.rgb = mix(vec3(hl) * vec3(.93, 1., .95), diffuseColor.rgb, .16) * .8; }'); }; m.customProgramCacheKey = () => key + ' hill rock'; };
// where they lie: [x, z, how wide, how deep it is sunk]. The passes between the tops are left open
function lay() { const R = rng(4471), out = [], n = new V3(), want = LOW ? 110 : 420; for (let t = 0; t < 9000 && out.length < want; t++) { const a = R() * 6.2832, d = Math.sqrt(R()) * HILLS.r, x = HILLS.x + Math.cos(a) * d, z = HILLS.z + Math.sin(a) * d, k = hillK(x, z); if (k < 0.45) continue; const r = rockAt(x, z); slope(x, z, n); const big = R() < 0.30 * r * r, w = big ? 2.6 + 5.2 * R() * R() : r > 0.4 ? 0.7 + 1.5 * R() * R() : 0.22 + 0.8 * R() * R() * R(); if (R() > 0.08 + 0.92 * r) continue; if (out.some(q => Math.hypot(q[0] - x, q[1] - z) < (q[2] + w) * (big ? 0.42 : 0.4))) continue; out.push([x, z, w, big ? 0.36 : 0.24, big]); } return out; }
part({ name: 'isle-hills', at: [HILLS.x, HILLS.z], r: HILLS.r + 60, async build(g) { const R = rng(913), all = lay(), kinds = ['namaqualand_boulder_02', 'boulder_01', 'namaqualand_boulder_02', 'rock_moss_set_01', 'rock_moss_set_02'].map(id => parts(id)).map(p => p.filter(q => !/LOD[1-9]/.test(q.name))), shapes = []; await rest();
    kinds.forEach((ps, k) => ps.forEach(p => { const b = p.geo.boundingBox, c = b.getCenter(new V3()), s = b.getSize(new V3()); if (Math.max(s.x, s.y, s.z) < 1e-3) return; p.geo.translate(-c.x, -b.min.y, -c.z); const m = p.mat.clone(); m.onBeforeCompile = p.mat.onBeforeCompile; m.customProgramCacheKey = p.mat.customProgramCacheKey; m.color.multiplyScalar(0.82); share(m); if (!m.userData.wxOn && p.mat.onBeforeCompile === THREE.Material.prototype.onBeforeCompile) wxPatch(m); grey(m); shapes.push({ geo: p.geo, mat: m, wide: Math.max(s.x, s.z), high: s.y, big: k < 3, list: [] }); }));
    if (!shapes.length) return; const bigs = shapes.filter(s => s.big), up = new V3(0, 1, 0), n = new V3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), M = new THREE.Matrix4(); S.crags.length = 0;
    for (const [x, z, w, sink, big] of all) { const P0 = big || w > 1.2 ? bigs : shapes, s = P0[Math.floor(R() * P0.length)] || shapes[0], k = w / s.wide, y = groundH(x, z), hy = s.high * k * (big ? 0.9 + 0.5 * R() : 0.8 + 0.3 * R()); slope(x, z, n); n.lerp(up, big ? 0.35 : 0.15).normalize(); q.setFromUnitVectors(up, n).multiply(q2.setFromAxisAngle(up, R() * 6.2832)); M.compose(new V3(x - n.x * hy * sink, y - n.y * hy * sink - w * 0.05, z - n.z * hy * sink), q, new V3(k, hy / s.high, k)); s.list.push(M.clone());
      if (w > 0.95) colliders.push({ x, z, r: w * 0.36 }); if (big) S.crags.push([x, z, w, y, hy]); }
    for (const s of shapes) { if (!s.list.length) continue; const im = new THREE.InstancedMesh(s.geo, s.mat, s.list.length); s.list.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere(); im.castShadow = !LOW; im.receiveShadow = true; im.name = 'crags'; g.add(im); await rest(); }
    S.n = all.length; S.crags.sort((a, b) => b[2] - a[2]); S.crags.slice(0, 24).forEach(([x, z, w, y, hy], i) => addObj({ name: 'a crag', mat: 'stone', size: 1.6 + 0.09 * i + w * 0.4, pos: new V3(x, y + Math.min(1.1, hy * 0.45), z), r: w * 0.42, verbs: 'sr', far: 2.2 + w * 0.5, isle: 'weathered rock' })); } });
export { S as HILLROCK };
