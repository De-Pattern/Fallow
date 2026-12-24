// Glaciers thrown across the place under the north water like walls, and the two long ridges at its sides: grown here, not modelled. A ridge is a line on the ice; along it,
// every couple of metres, a cross-section is raised whose height, width, lean and crest are each their own noise, cut into terraces as seracs are and notched by crevasses,
// faceted (no smoothed normals: ice breaks flat), blue in its depths and steep faces, pale above, snow lying where it is flat enough. Fallen blocks lie along their feet.
// Also the split spire, which is the middle area's landmark: two leaning shards with a crack of sky between them.
import { thru } from '../world/optics.js';
import * as THREE from 'three';
import { NORTH, groundH } from '../world/land.js';
import { colliders } from '../world/things.js';
import { fbm, clamp } from '../core/util.js';
import * as lamps from '../island/lamps.js';
import { ridges, sq } from './plancore.js';

const N = NORTH, GL = { mesh: null, blocks: null, n: 0, tris: 0, spire: null, faces: [] };
const ridged = v => 1 - Math.abs(2 * v - 1), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const DEEP = [0.13, 0.26, 0.35], BODY = [0.4, 0.55, 0.62], PALE = [0.78, 0.85, 0.87], SNOW = [0.9, 0.92, 0.93];
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// Ice with something in it: the years as faint bands that dip and fold, cracks that go in as dark lines, clouded air, a surface scooped by the wind, and old snow on whatever faces up.
// All of it from where a point is in the world, so nothing repeats and nothing has to be fetched. Far off it is left out (it would only flicker)
const ICE = `
float ih(vec3 p){ p=fract(p*.3183099+vec3(.71,.113,.419)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float iv(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(ih(i),ih(i+vec3(1,0,0)),f.x),mix(ih(i+vec3(0,1,0)),ih(i+vec3(1,1,0)),f.x),f.y),mix(mix(ih(i+vec3(0,0,1)),ih(i+vec3(1,0,1)),f.x),mix(ih(i+vec3(0,1,1)),ih(i+vec3(1,1,1)),f.x),f.y),f.z); }
float iceH(vec3 p,float near){ float a=iv(p*vec3(.55,.9,.55))*.6+iv(p*vec3(1.7,2.6,1.7))*.28; if(near>.01) a+=near*(iv(p*vec3(5.,8.,5.))*.1+iv(p*17.)*.025); return a; }`;
function iceMat() { const m = thru(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.46, metalness: 0, envMapIntensity: 0.9 }), [0.45, 0.85, 1], 0.55);
  m.onBeforeCompile = sh => { sh.vertexShader = 'varying vec3 vIw;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vIw=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = 'varying vec3 vIw;\n' + ICE + '\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
 float iD=length(vViewPosition), iN=1.-smoothstep(14.,60.,iD), iF=1.-smoothstep(90.,260.,iD), iSn=0., iCr=0.; vec3 iG=normalize(cross(dFdx(vIw),dFdy(vIw))); if(dot(iG,cameraPosition-vIw)<0.) iG=-iG;
 { float w=iv(vIw*vec3(.05,.03,.05))*7.+iv(vIw*.21)*1.6, y=vIw.y*1.15+w, b=iv(vec3(y*1.3,2.,5.))*.6+iv(vec3(y*4.1,9.,1.))*.4; float cl=iv(vIw*vec3(.5,.35,.5)+3.)*.65+iv(vIw*1.9)*.35;
vec3 q=vIw+vec3(iv(vIw*1.3),iv(vIw*1.3+9.),iv(vIw*1.3+23.))*.55; float c1=abs(iv(vec3(q.x+q.z*.6,q.y*.16,q.z-q.x*.6)*.42+11.)-.5), c2=abs(iv(vec3(q.x,q.y*.3+q.x*.5,q.z)*1.1+31.)-.5), w1=max(.0035,fwidth(c1)*.8), w2=max(.004,fwidth(c2)*.8); iCr=.8*(1.-smoothstep(0.,w1*1.6,c1))+.5*iN*(1.-smoothstep(0.,w2*1.6,c2)); iCr*=iF*smoothstep(.46,.7,iv(vIw*.17+7.));
   vec3 deep=diffuseColor.rgb*vec3(.62,.84,.92), pale=min(vec3(1.),diffuseColor.rgb*1.08+.04); diffuseColor.rgb=mix(diffuseColor.rgb,mix(deep,pale,smoothstep(.28,.72,b*.55+cl*.45)),.8*max(iF,.35)); diffuseColor.rgb*=1.-.38*clamp(iCr,0.,1.);
   iSn=smoothstep(.5,.82,iG.y+(iv(vIw*.8)-.5)*.42+(iv(vIw*3.1)-.5)*.16*iN); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.86,.89),iSn*.85); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
 roughnessFactor=mix(mix(.2,.62,iv(vIw*vec3(.8,1.5,.8)+19.)),.93,iSn);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 if(iF>.01){ float e=mix(.22,.05,iN), h0=iceH(vIw,iN); vec3 g=vec3(iceH(vIw+vec3(e,0,0),iN)-h0,iceH(vIw+vec3(0,e,0),iN)-h0,iceH(vIw+vec3(0,0,e),iN)-h0)/e; g-=iG*dot(g,iG); normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*mix(.55,.25,iSn)*iF); }`); };
  m.customProgramCacheKey = () => 'glacier-ice'; return lamps.lit(m); }

// one ridge into the lists: pos and col (three numbers a corner), and its colliders
function ridge(R, pos, col, seed) { const P0 = R.pts, cum = [0]; for (let i = 1; i < P0.length; i++) cum.push(cum[i - 1] + Math.hypot(P0[i][0] - P0[i - 1][0], P0[i][1] - P0[i - 1][1])); const len = cum[cum.length - 1], step = 2.1, n = Math.max(3, Math.ceil(len / step)), K = 12, rows = [];
  const at = s => { let i = 1; while (i < P0.length - 1 && cum[i] < s) i++; const a = P0[i - 1], b = P0[i], u = clamp((s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]), 0, 1), tx = b[0] - a[0], tz = b[1] - a[1], tl = Math.hypot(tx, tz) || 1; return [a[0] + tx * u, a[1] + tz * u, -tz / tl, tx / tl]; };
  for (let j = 0; j <= n; j++) { const s = len * j / n, [cx, cz, nx, nz] = at(s), q = s * 0.06 + seed, end = R.side ? 1 : sm(0, 7, s) * sm(0, 7, len - s);
    let H = R.h * (0.36 + 1.05 * Math.pow(ridged(fbm(q * 1.5, seed * 1.7, 3)), 1.3)) * (0.62 + 0.76 * fbm(s * 0.42, seed + 9, 2)); const crev = fbm(s * 0.5 + seed * 3, 4.2, 1); if (crev > 0.66) H *= 0.5; H = (H * 0.45 + Math.floor(H / 1.9) * 1.9 * 0.55) * end;
    const W = (3 + 0.3 * R.h) * (0.7 + 0.7 * fbm(q * 1.9, seed + 31, 2)) * (0.45 + 0.55 * end), lean = (fbm(q * 1.3, seed + 57, 2) - 0.5) * 2.6, crest = (fbm(q * 2.2, seed + 77, 2) - 0.5) * 0.5, row = [];
    for (let k = 0; k <= K; k++) { const u = k / K * 2 - 1, v = clamp((u - crest) / (u < crest ? 1 + crest : 1 - crest), -1, 1), a = Math.abs(v), ph = Math.pow(1 - Math.pow(a, 1.5), 0.5) * (a > 0.985 ? 0 : 1);
      const jx = (fbm(cx * 0.33 + k * 1.7, cz * 0.33 + seed, 2) - 0.5) * 1.5, jy = (fbm(cx * 0.41 - k * 2.3, cz * 0.41 + seed * 2, 2) - 0.5) * 2.2 * ph * Math.min(1, H / 2.2), shelf = Math.floor((H * ph + jy) / 1.25) * 1.25, y = (H * ph + jy) * 0.5 + shelf * 0.5;
      const off = u * W + lean * ph + jx * (0.3 + ph), x = cx + nx * off, z = cz + nz * off, gy = groundH(N.x + x, N.z + z) - 0.35 - 0.7 * (1 - sm(0.3, 1.6, H)) /* where it has run down to nothing it is under the snow, not a splinter of it standing out */; row.push([N.x + x, gy + Math.max(0, y) * (a > 0.985 ? 0 : 1), N.z + z, ph, H]); }
    rows.push(row); if (H > 1.2 && j % 1 === 0) colliders.push({ x: N.x + cx + nx * lean * 0.4, z: N.z + cz + nz * lean * 0.4, r: Math.max(1.3, W * 0.74) }); }
  const tri = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], ny = uz * vx - ux * vz, nl = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx) || 1, up = Math.abs(ny) / nl, hf = clamp(((a[1] + b[1] + c[1]) / 3 - (groundH(a[0], a[2]) - 0.35)) / Math.max(2, (a[4] + b[4] + c[4]) / 3), 0, 1);
    const streak = 0.82 + 0.36 * fbm(a[0] * 0.9, a[2] * 0.9 + a[1] * 0.25, 2); let c0 = mix3(DEEP, BODY, Math.pow(hf, 0.6)); c0 = mix3(c0, PALE, sm(0.45, 1, hf) * 0.8); if (up > 0.8 && hf > 0.25) c0 = mix3(c0, SNOW, sm(0.8, 0.95, up)); else c0 = c0.map(v => v * streak);
    for (const p of [a, b, c]) { pos.push(p[0], p[1], p[2]); const d = 0.94 + 0.12 * fbm(p[0] * 2.1, p[2] * 2.1, 1); col.push(c0[0] * d, c0[1] * d, c0[2] * d); } };
  for (let j = 0; j < n; j++) for (let k = 0; k < K; k++) { const a = rows[j][k], b = rows[j][k + 1], c = rows[j + 1][k + 1], d = rows[j + 1][k]; if ((j + k) % 2) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); } }
  return len; }

// blocks fallen from a ridge, lying along its foot: one shape many times over, each turned and stretched its own way
function blocks(g, list) { const geo = new THREE.IcosahedronGeometry(1, 1), p = geo.attributes.position, seen = new Map(); for (let i = 0; i < p.count; i++) { const key = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3); let k = seen.get(key); if (k === undefined) { k = 0.62 + 0.7 * fbm(p.getX(i) * 3 + 5, p.getY(i) * 3 + p.getZ(i) * 2, 2); seen.set(key, k); } p.setXYZ(i, p.getX(i) * k, Math.max(-0.35, p.getY(i) * k * 0.8), p.getZ(i) * k); } geo.computeVertexNormals();
  const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, q = mix3(DEEP, PALE, clamp(0.35 + y * 0.6, 0, 1)); for (let k = 0; k < 3; k++) c.set(q, (i + k) * 3); } geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const im = new THREE.InstancedMesh(geo, iceMat(), list.length), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(); list.forEach(([x, z, sz, sd], i) => { e.set(fbm(sd, 1.1, 1) * 1.2 - 0.6, sd * 7.1, fbm(sd, 2.3, 1) * 1.2 - 0.6); q4.setFromEuler(e); v.set(x, groundH(x, z) + sz * 0.22, z); s.set(sz * (0.7 + 0.8 * fbm(sd, 3.3, 1)), sz * (0.5 + 0.7 * fbm(sd, 4.4, 1)), sz * (0.7 + 0.8 * fbm(sd, 5.5, 1))); im.setMatrixAt(i, m4.compose(v, q4, s)); if (sz > 0.9) colliders.push({ x, z, r: sz * 0.75 }); });
  im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.name = 'north ice blocks'; im.farKeep = 1; g.add(im); return im; }

// the split spire: two shards leaning apart from one foot, each a tapered, twisted, broken column
function spire(g, wx, wz) { const pos = [], col = [], base = groundH(wx, wz) - 0.4, shard = (ox, oz, h, r, lx, lz, sd) => { const S = 5, Rn = 11, rows = []; for (let j = 0; j <= Rn; j++) { const t = j / Rn, y = h * Math.pow(t, 0.9), rr = r * (1 - 0.8 * Math.pow(t, 1.7)) * (0.7 + 0.7 * fbm(sd + t * 4, 1.7, 2)) * (Math.floor(t * 4) % 2 ? 0.86 : 1), tw = t * 0.9 + sd, row = []; for (let k = 0; k < S; k++) { const a = k / S * Math.PI * 2 + tw, rk = rr * (0.4 + 1.2 * fbm(sd * 3 + k * 2.1, t * 1.6, 2)); row.push([wx + ox + lx * y + Math.cos(a) * rk, base + y + (fbm(sd + k, t * 5, 1) - 0.5) * 0.8 * (t < 1 ? 1 : 0), wz + oz + lz * y + Math.sin(a) * rk, t]); } rows.push(row); }
      const tri = (a, b, c) => { const hf = (a[3] + b[3] + c[3]) / 3, c0 = mix3(mix3(DEEP, BODY, Math.pow(hf, 0.5)), PALE, sm(0.5, 1, hf) * 0.7).map(v => v * (0.84 + 0.32 * fbm(a[0] * 0.8, a[1] * 0.35 + a[2] * 0.8, 2))); for (const p of [a, b, c]) { pos.push(p[0], p[1], p[2]); col.push(c0[0], c0[1], c0[2]); } };
      for (let j = 0; j < Rn; j++) for (let k = 0; k < S; k++) { const k2 = (k + 1) % S, a = rows[j][k], b = rows[j][k2], c = rows[j + 1][k2], d = rows[j + 1][k]; tri(a, c, b); tri(a, d, c); } const top = rows[Rn], tc = [top.reduce((s, p) => s + p[0], 0) / S, top[0][1] + 0.9, top.reduce((s, p) => s + p[2], 0) / S, 1]; for (let k = 0; k < S; k++) tri(top[k], tc, top[(k + 1) % S]); };
  shard(-1.6, 0, 24, 3.4, -0.07, 0.03, 3.1); shard(2.1, 0.6, 18, 2.9, 0.12, -0.02, 8.4); shard(0.4, -2.2, 7, 2.2, 0.02, -0.16, 5.6);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, iceMat()); m.castShadow = true; m.receiveShadow = true; m.name = 'the split spire'; m.farKeep = 1; g.add(m);
  for (const [dx, dz, r] of [[-1.6, 0, 3], [2.1, 0.6, 2.6], [0.4, -2.2, 1.9]]) colliders.push({ x: wx + dx, z: wz + dz, r }); GL.spire = { x: wx, z: wz, y: base, m }; return m; }

async function glaciers(g, rest) { const pos = [], col = [], fall = [], R = ridges(); GL.faces.length = 0; for (let i = 0; i < R.length; i++) { const r = R[i]; if (rest) await rest(); const len = ridge(r, pos, col, 3.7 + i * 11.3), P0 = r.pts; let s = 0; for (let k = 1; k < P0.length; k++) { const a = P0[k - 1], b = P0[k], d = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / d, tz = (b[1] - a[1]) / d; for (let u = fbm(s, i, 1) * 6; u < d; u += 3.5 + 7 * fbm(s + u, i + 3, 1)) { const side = fbm(s + u, i + 5, 1) > 0.5 ? 1 : -1, off = (3.2 + 0.3 * r.h) * (0.95 + 0.9 * fbm(s + u, i + 8, 1)), x = N.x + a[0] + tx * u - tz * off * side, z = N.z + a[1] + tz * u + tx * off * side; fall.push([x, z, 0.35 + 1.5 * Math.pow(fbm(s + u, i + 13, 1), 2.2), s + u + i * 37]); } s += d; } void len;
    // a face of each cross wall, for whatever is to be frozen into it: the middle of its longest run, on the south side
    if (r.wall && P0.length > 5) { const m = P0[(P0.length / 2) | 0]; GL.faces.push({ x: N.x + m[0], z: N.z + m[1], wall: r.wall, h: r.h }); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, iceMat()); m.castShadow = true; m.receiveShadow = true; m.name = 'north glaciers'; m.farKeep = 1; m.frustumCulled = false; g.add(m); GL.mesh = m; GL.tris = pos.length / 9; GL.blocks = blocks(g, fall); GL.n = R.length;
  const [sx, sz] = sq(26, -8); spire(g, N.x + sx, N.z + sz); return GL; }
export { glaciers, GL };
