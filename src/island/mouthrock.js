// The rock round the mouth of the island's cave, and what has hold of it. The shape is cut by tools/blender/cavemouth.py, which also leaves in its corners how much sky each sees (red), whether it
// is an edge or a hollow (green) and which block it is of (blue). Here it is given its face: grey-blue broken rock, wet where water comes down it, moss on what looks up, pale crusts; then moss that
// stands up off it, ferns in the cracks, and vines with their leaves hanging over the way in, stirred by the wind.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Q } from '../core/quality.js';
import { fbm } from '../core/util.js';
import { MAT3 } from '../world/gfx.js';
import { wxPatch } from '../world/uniforms.js';
import { NOISE } from '../world/ground.js';
import { TEXS, parts } from '../world/assets.js';
import { hang } from '../world/creeper.js';
import { GROWS, SCALE } from './cavemouth.js';
import { rest } from './index.js';
const V3 = THREE.Vector3, LOW = Q.name === 'low', FIRST = -12, dice = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function mouthRock(M, Y0) { const t = TEXS.rock_boulder_dry || TEXS[Object.keys(TEXS)[0]], m = wxPatch(MAT3.stone.clone()), prev = m.onBeforeCompile; m.map = m.normalMap = m.roughnessMap = m.aoMap = null; m.vertexColors = true; m.color.setRGB(1, 1, 1); m.roughness = 0.8; m.metalness = 0; m.name = 'mouth rock';
  m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); sh.uniforms.rkM = { value: t.map }; sh.uniforms.rkN = { value: t.nor }; sh.vertexShader = 'varying vec3 vIn, vInN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vIn=(modelMatrix*vec4(transformed,1.)).xyz; vInN=normalize(mat3(modelMatrix)*objectNormal);');
    sh.fragmentShader = 'varying vec3 vIn, vInN; uniform sampler2D rkM, rkN;\n' + (/float gf\(/.test(sh.fragmentShader) ? '' : NOISE) + ' float mF(vec3 p, vec3 a){ return gf(p.zy)*a.x+gf(p.xz)*a.y+gf(p.xy)*a.z; } vec3 mT(sampler2D s, vec3 p, vec3 a){ return texture2D(s,p.zy).rgb*a.x+texture2D(s,p.xz).rgb*a.y+texture2D(s,p.xy).rgb*a.z; }\n float mMs=0., mWt=0.;\n' + sh.fragmentShader.replace('#include <color_fragment>', '').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { vec3 gn3=normalize(vInN), a3=pow(abs(gn3),vec3(6.)); a3/=a3.x+a3.y+a3.z; float nearK=1.-smoothstep(6.,26.,length(vViewPosition));
      vec3 c1=mT(rkM,vIn*.6,a3), c2=mT(rkM,vIn*2.3+.4,a3); float g1=dot(c1,vec3(.33)), g2=dot(c2,vec3(.33)); vec3 al=mix(vec3(g1),c1,.55)*(.55+1.3*g2/max(.08,g1+.1)*.5); float tone=.62+.7*vColor.b;
      al*=mix(vec3(.72,.80,.90),vec3(.98,.95,.88),smoothstep(.3,.8,mF(vIn*.7+11.,a3)))*tone*1.15; al*=.62+.75*vColor.g;
      // where water runs down it: long dark stains under the ledges, still wet
      float run=smoothstep(.5,.72,gf(vec2(vIn.x*2.6+vIn.z*2.1,vIn.y*.22+3.)))*(1.-smoothstep(.35,.8,gn3.y)), dk=smoothstep(.95,.35,vColor.r); mWt=clamp(run*.9+dk*.55+.25*smoothstep(.45,.7,mF(vIn*.9,a3)),0.,1.); al*=1.-.5*mWt;
      // pale crusts, in rounds
      float lc=smoothstep(.60,.66,mF(vIn*3.1+20.,a3))*smoothstep(.5,.62,mF(vIn*.55+2.,a3))*(1.-mWt); al=mix(al,mix(vec3(.34,.36,.27),vec3(.42,.36,.12),step(.62,mF(vIn*.8+31.,a3)))*(.6+.8*g2),lc*.75);
      float up=gn3.y*(gl_FrontFacing?1.:-1.), nz=mF(vIn*2.7,a3); mMs=smoothstep(.08,.62,up*.95+.9*(nz-.5)+.35*(.5-vColor.g))*smoothstep(.33,.5,mF(vIn*.75+3.,a3)); float fz=mF(vIn*34.,a3); al=mix(al,mix(vec3(.030,.044,.014),vec3(.115,.135,.038),fz)*(.7+.8*mF(vIn*5.,a3)),mMs*.94); diffuseColor.rgb=al;
      vec3 tn=(mT(rkN,vIn*.6,a3)*2.-1.)*.8+(mT(rkN,vIn*2.3+.4,a3)*2.-1.)*.7*nearK; float bh=mMs*(fz*.018+nz*.05)+(mF(vIn*7.,a3)-.5)*.05*(1.-mMs)+(mF(vIn*26.,a3)-.5)*.011*nearK; vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1); normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(bh)*r1+dFdy(bh)*r2)*.8*nearK); normal=normalize(normal+(1.-mMs)*.55*(tn.x*normalize(dFdx(-vViewPosition)+1e-5)+tn.y*normalize(dFdy(-vViewPosition)+1e-5))*.5);
      roughnessFactor=mix(mix(.86,.24,mWt),.97,mMs); }`).replace('#include <opaque_fragment>', `{ vec3 q=vIn-vec3(${M[0].toFixed(3)},${Y0.toFixed(3)},${M[1].toFixed(3)}); float rf=(2.35-.47*q.z)*${SCALE[1].toFixed(2)}, ins=(1.-smoothstep(1.5,1.95,abs(q.x)))*(1.-smoothstep(rf-.05,rf+.3,q.y))*smoothstep(-.7,1.4,q.z)*(1.-smoothstep(4.75,5.,q.z)); outgoingLight*=mix(.10,1.05,smoothstep(.02,.8,vColor.r))*mix(1.,.8*exp(-max(0.,q.z-.6)*.4)+.04,ins*.85); }\n#include <opaque_fragment>`); };
  const key = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.customProgramCacheKey = () => key + '|cavemouth2'; return m; }
// a fallen boulder: broken along its beds, not a ball with corners
function boulder(r, seed) { const g = mergeVertices(new THREE.IcosahedronGeometry(r, LOW ? 6 : 26).deleteAttribute('uv').deleteAttribute('normal')), p = g.attributes.position, v = new V3(), col = []; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).divideScalar(r); const a = seed * 3.7, big = fbm(v.x * 1.3 + a, v.y * 1.3 + v.z * 1.1 + 9, 3) - 0.5, bed = (v.y + v.x * 0.25) * 4 + a + big * 2, f = bed - Math.floor(bed), st = Math.floor(bed) + Math.min(1, f * 5), k = 1 + big * 0.5 + 0.045 * Math.sin(st * 2.4) + 0.05 * (fbm(v.x * 5 + v.y * 3 + a, v.z * 5 - v.y * 3, 3) - 0.5); col.push(Math.max(0.2, Math.min(1, 0.62 + 0.45 * v.y)), f < 0.2 ? 0.3 : 0.55, 0.3 + 0.4 * Math.abs(Math.sin(st * 1.7 + seed))); p.setXYZ(i, v.x * r * k, v.y * r * k, v.z * r * k); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; }

// parent stands at the mouth's middle on the ground's level there; heap: the boulders behind it; ground(x, z)
async function dressMouth(parent, heap, ground, rock) { const R = dice(313), group = new THREE.Group(); group.name = 'what grows on the mouth'; parent.add(group); const put = (m, cast) => { m.renderOrder = FIRST; m.castShadow = !!cast && !LOW; m.receiveShadow = true; m.userData.sun = 1; group.add(m); return m; };
  for (const [x, z, r, sk] of heap) { const m = put(new THREE.Mesh(boulder(r, x * 7 + z * 3), rock), 1); m.scale.set(1.25, 0.7, 1.1); m.rotation.y = x * 2 + z; m.position.set(x, ground(x, z) + r * 0.7 * (0.72 - sk * 0.3), z); } await rest();
  for (const m of await hang(R, GROWS.vine, { inner: 0.62, len: (x, R) => Math.abs(x) < 1.5 ? 0.35 + 1.15 * R() * (0.45 + 0.55 * Math.abs(x) / 1.5) : 0.5 + 1.5 * R() })) put(m, 1); await rest();
  // plants already in the country, set where the rock would hold them, leaning the way it faces
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), up = new V3(0, 1, 0), n = new V3(), set = (id, keep, list, size, sink, lean) => { const all = parts(id).filter(p => keep.test(p.name)); if (!all.length) return; all.forEach((p, k) => { const mine = list.filter((_, i) => i % all.length === k); if (!mine.length) return; const b = p.geo.boundingBox, c = b.getCenter(new V3()), s0 = 1 / Math.max(b.max.x - b.min.x, b.max.z - b.min.z, b.max.y - b.min.y); p.geo.translate(-c.x, -b.min.y, -c.z); const mat = p.mat.clone(); if (mat.transparent || mat.alphaTest) { mat.transparent = false; mat.alphaTest = 0.4; } mat.side = THREE.DoubleSide; const im = new THREE.InstancedMesh(p.geo, mat, mine.length); mine.forEach(([x, y, z, nx, ny, nz], i) => { n.set(nx, ny, nz).lerp(up, lean).normalize(); q.setFromUnitVectors(up, n).multiply(q2.setFromAxisAngle(up, R() * 6.2832)); const s = s0 * size * (0.65 + 0.7 * R()); M.compose(new V3(x - nx * sink, y - ny * sink, z - nz * sink), q, new V3(s, s * (0.8 + 0.4 * R()), s)); im.setMatrixAt(i, M); }); im.computeBoundingSphere(); im.name = id; put(im, id !== 'moss_01'); }); };
  set('moss_01', /_[a-g]_LOD0|moss_01_[a-g]/, LOW ? GROWS.moss.slice(0, 90) : GROWS.moss, 0.17, 0.008, 0.2); set('fern_02', /./, GROWS.fern, 0.62, 0.02, 0.6); return group; }
export { mouthRock, dressMouth };
