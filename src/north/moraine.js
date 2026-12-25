// Rock in the Pale. The ice brought it: dark stones dropped along the feet of the glaciers and strung out from them down the wind, and here and there a back of rock that comes up through the snow
// from below. All frozen in, all with their rime to windward and snow on whatever faces up. They are looked at, not played, and nothing big stands where anybody could walk into it.
// Here too is what the wind does to the rest of what stands: rime on the posts, and the list of what the snow must keep off (NP.still).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Q } from '../core/quality.js';
import { NORTH as N, groundH, poolEdge } from '../world/land.js';
import { colliders } from '../world/things.js';
import { TEXS } from '../world/assets.js';
import { fbm, clamp } from '../core/util.js';
import { P } from '../game/state.js';
import { part, rest } from '../island/index.js';
import * as lamps from '../island/lamps.js';
import { NP, PLAN, WIND } from './place.js';
import { rime, comeIn, feathers } from './rime.js';
import { slab } from './glacier.js';
import { STOOD } from './posts.js';
import { sq, trailX } from './plancore.js';

const LOW = Q.name === 'low', dice = s => () => (s = (s * 16807) % 2147483647) / 2147483647, MO = NP.moraine = { n: 0 };
// one stone: broken along flat planes, its corners worn a little
function stone(sd, fine) { let g = new THREE.IcosahedronGeometry(1, fine); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g, 1e-4); const p = g.attributes.position, pl = [], r = dice(sd * 977 + 13); for (let i = 0; i < 9; i++) { const a = r() * 6.28, y = r() * 1.7 - 0.7, c = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y))); pl.push([Math.cos(a) * c, y, Math.sin(a) * c, 0.52 + 0.34 * r()]); }
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let k = 1.05; for (const q of pl) { const d = x * q[0] + y * q[1] + z * q[2]; if (d > 0.05) k = Math.min(k, q[3] / d + 0.02 * (1 - d)); } const [e, s] = slab(x + sd * 3, y, z, 0.42, 0.42, 5 + sd); k += e * 0.10 - 0.05 * Math.max(0, 1 - s / 0.12) + 0.05 * (fbm(x * 4 + sd, y * 4 + z * 3, 3) - 0.44); p.setXYZ(i, x * k, y * k * 0.82, z * k); } g.computeVertexNormals(); return g; }
function mat() { const T = TEXS.rock_boulder_dry || {}, m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 }); m.extra = [];
  m.onBeforeCompile = sh => { sh.uniforms.mT = { value: T.map }; sh.uniforms.mN = { value: T.nor }; sh.vertexShader = 'varying vec3 vMw, vMn;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vMw=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz; vMn=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;');
    sh.fragmentShader = 'varying vec3 vMw, vMn; uniform sampler2D mT, mN; vec3 mB=vec3(0.);\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 { vec3 n=normalize(vMn), b=pow(abs(n),vec3(4.)); b/=b.x+b.y+b.z; vec3 q=vMw*.62; vec3 c=texture2D(mT,q.zy).rgb*b.x+texture2D(mT,q.xz).rgb*b.y+texture2D(mT,q.xy).rgb*b.z; float l=dot(c,vec3(.3,.6,.1)); diffuseColor.rgb=mix(vec3(l),c,.35)*vec3(.40,.425,.45)*1.05; vec2 x=texture2D(mN,q.zy).xy-.5,y=texture2D(mN,q.xz).xy-.5,z=texture2D(mN,q.xy).xy-.5; mB=(vec3(0.,x.y,x.x)*b.x+vec3(y.x,0.,y.y)*b.y+vec3(z.x,z.y,0.)*b.z)*1.7; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=normalize(normal+(viewMatrix*vec4(mB,0.)).xyz);'); }; m.customProgramCacheKey = () => 'moraine'; return comeIn(lamps.lit(rime(m))); }
async function set(g) { const r = dice(60607), L = [], big = [], CC = colliders.filter(c => c.r !== undefined && Math.hypot(c.x - N.x, c.z - N.z) < 270), gap = (x, z) => { let d = 99; for (const c of CC) d = Math.min(d, Math.hypot(x - c.x, z - c.z) - c.r); return d; }, way = (x, z) => { let d = 99; for (const T of PLAN.trails) for (let i = 1; i < T.length; i++) { const [ax, az] = T[i - 1], bx = T[i][0] - ax, bz = T[i][1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz), 0, 1); d = Math.min(d, Math.hypot(x - ax - bx * t, z - az - bz * t)); } return d; }, holes = (x, z) => PLAN.holes.reduce((d, h) => Math.min(d, Math.hypot(x - h.x, z - h.z) - 4 * h.s), 99);
  const put = (x, z, s) => { if (poolEdge(x, z) < 3 || Math.hypot(x - N.x, z - N.z) > 240) return; const e = gap(x, z); if (s > 0.42 && e > 0.1) return; if (s <= 0.42 && (e < 0.35 && e > -0.4)) return; if (way(x, z) < 1.7 + s || holes(x, z) < s) return; L.push([x, groundH(x, z) - s * (0.12 + 0.25 * r()), z, s]); if (s > 0.55) big.push([x, z, s * 0.9]); };
  // along the feet: from each large piece of a wall, a few, most of them small
  for (const c of CC) { if (c.r < 2.6) continue; await rest(); const n = r() < 0.55 ? 0 : 1 + 5 * r() * r() | 0, a0 = r() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + (r() - 0.5) * 1.3, s = 0.08 + 0.95 * Math.pow(r(), 2.6), d = c.r + (s > 0.42 ? -0.55 * s - 0.1 : 0.4 + 2.6 * r() * r()); put(c.x + Math.cos(a) * d, c.z + Math.sin(a) * d, s); } }
  // strings of them down the wind, out on the open snow
  for (let k = 0; k < (LOW ? 9 : 22); k++) { const z0 = 205 - 415 * (k + 0.5 * r()) / 22, side = r() < 0.5 ? -1 : 1, x0 = trailX(z0) + side * (9 + 44 * r()); let x = N.x + x0, z = N.z + z0; const n = 9 + 22 * r() | 0; for (let i = 0; i < n; i++) { x += WIND[0] * (0.3 + 1.6 * r()) + (r() - 0.5) * 1.5; z += WIND[1] * (0.3 + 1.6 * r()) + (r() - 0.5) * 1.5; put(x, z, 0.05 + 0.36 * Math.pow(r(), 2.2)); } }
  const G = LOW ? [[1, 2, 0, 9], [2, 2, 0, 9]] : [[1, 3, 0, 0.2], [2, 3, 0, 0.2], [3, 6, 0.2, 0.42], [4, 6, 0.2, 0.42], [5, 12, 0.42, 9], [6, 12, 0.42, 9]], M = mat(), o = new THREE.Object3D(); await rest(); for (let gi = 0; gi < G.length; gi++) { const [sd, fine, s0, s1] = G[gi]; await rest(); const mine = L.filter((l, i) => i % 2 === gi % 2 && l[3] >= s0 && l[3] < s1); if (!mine.length) continue; const im = new THREE.InstancedMesh(stone(sd, fine), M, mine.length); mine.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); o.rotation.set((r() - 0.5) * 0.7, r() * 6.28, (r() - 0.5) * 0.7); o.scale.set(s * (0.8 + 0.6 * r()), s * (0.6 + 0.5 * r()), s * (0.8 + 0.5 * r())); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.computeBoundingSphere(); im.castShadow = im.receiveShadow = true; im.farKeep = 1; im.raycast = () => {}; im.name = 'moraine'; g.add(im); } MO.n = L.length; NP.stands = L.filter(l => l[3] > 0.16).map(([x, , z, s]) => [x, z, s * 0.85, 0.8]); }
// feathers up every lamp post on its windward side
function posts(g) { const r = dice(3301), L = []; const v = new THREE.Vector3(); for (const m of STOOD) { for (let i = 0; i < (LOW ? 0 : 130); i++) { const h = 0.7 + 5.9 * Math.pow(r(), 0.8), rad = h < 2.7 ? 0.07 : h < 4.9 ? 0.055 : 0.041, a = (r() - 0.5) * 1.7, cx = -WIND[0], cz = -WIND[1], dx = cx * Math.cos(a) - cz * Math.sin(a), dz = cx * Math.sin(a) + cz * Math.cos(a); v.set(0, h, 0).applyMatrix4(m); L.push([v.x + dx * rad * 0.55, v.y, v.z + dz * rad * 0.55, (0.05 + 0.06 * r() * r()) * (0.75 + 0.1 * h), -a * 0.55 + (r() - 0.5) * 0.4, (r() - 0.35) * 0.5]); } } feathers(g, L, m => comeIn(lamps.lit(m))); MO.f = L.length; }
NP.still = [[15, 198], [36, 146], [4, 96], [22, 54], [-9, -4], [-30, -70], [-21, -122], [8, -176]].map(([x, z]) => { const q = sq(x, z); return [N.x + q[0], N.z + q[1], 3.2, 5.6]; });   // where the frost beetles go about: they walk on the floor, not under the snow
part({ name: 'north-moraine', stand: 1, at: [N.x, N.z], r: N.r + 20, near: () => !!(NP.play && NP.play.made) && P.z < -150 && P.z > -700 && Math.abs(P.x) < 110,
  async build(g) { MO.made = false; await set(g); await rest(); posts(g); MO.made = true; } });
export { MO };
