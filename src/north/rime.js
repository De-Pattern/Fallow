// Rime: what the wind has frozen on to whatever stands in the Pale. It grows into the wind, so it is on one side of a thing only (the side the snow comes from), thick on edges and wires, in
// feathers; the other side is bare. rime(mat) gives a material that side of it; feathers(...) grows the thick of it on the posts as shapes of their own, one shape many times over.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { WIND } from './snow.js';

const RIN = { value: 0 }, WANTED = [];   // how far it has come in (later.js); and what is to have it: [mesh, how much]
const LOW = Q.name === 'low', N3 = `float rh(vec3 p){ p=fract(p*.3183099+vec3(.71,.113,.419)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float rn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(rh(i),rh(i+vec3(1,0,0)),f.x),mix(rh(i+vec3(0,1,0)),rh(i+vec3(1,1,0)),f.x),f.y),mix(mix(rh(i+vec3(0,0,1)),rh(i+vec3(1,0,1)),f.x),mix(rh(i+vec3(0,1,1)),rh(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
// k: how much of it (1 a thing that has stood there for years)
function rime(mat, k = 1) { if (!mat || mat.userData.rime || !mat.isMeshStandardMaterial || mat.transparent) return mat; mat.userData.rime = 1; const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, r) => { if (prev) prev.call(mat, sh, r); if (!sh.fragmentShader.includes('#include <emissivemap_fragment>')) return; sh.uniforms.rIn = RIN; sh.vertexShader = 'varying vec3 vRw;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 rq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n rq=instanceMatrix*rq;\n#endif\n vRw=(modelMatrix*rq).xyz; }');
    // (after the surface's own slope is known, before any light falls on it)
    sh.fragmentShader = 'uniform float rIn; varying vec3 vRw;\n' + N3 + '\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 { vec3 rw=inverseTransformDirection(normalize(mix(nonPerturbedNormal,normal,.25)),viewMatrix), to=normalize(vec3(${(-WIND[0]).toFixed(3)},.12,${(-WIND[1]).toFixed(3)})); float rd=length(vViewPosition), a=mix(rn(vRw*vec3(9.,5.,9.)),.5,smoothstep(16.,44.,rd)), b=mix(rn(vRw*vec3(41.,23.,41.)),.5,smoothstep(5.,15.,rd)), f=dot(rw,to);
   float m=smoothstep(.10,.62,f+(a-.5)*.75+(b-.5)*.42)*${k.toFixed(2)}, u=smoothstep(.62,.9,rw.y+(b-.5)*.35)*${k.toFixed(2)}; m=clamp(max(m,u*.8),0.,1.)*rIn;
   { float c=${LOW ? '.5' : 'mix(rn(vRw*vec3(130.,70.,130.)),.5,smoothstep(3.,8.,rd))'}; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.65,.675)*(.70+.34*b+.22*c),m*.94); roughnessFactor=mix(roughnessFactor,.94,m); metalnessFactor*=1.-m;
    ${LOW ? '' : 'float h=m*(b*.010+c*.0032+.006); vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1); vec3 g=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2)*(1.-smoothstep(4.,11.,rd)); normal=normalize(abs(dt)*normal-g);'} } }`); };
  mat.customProgramCacheKey = () => key + '|rime' + k; mat.needsUpdate = true; return mat; }
// everything under a thing is to have it, when there is time
function wanted(o, k) { o.traverse(c => { if (c.isMesh && !c.isSkinnedMesh) WANTED.push([c, k]); }); return o; }
// something that was not there and then is: it thickens out of the haze, grain by grain
function comeIn(m) { const prev = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (sh, r) => { prev.call(m, sh, r); sh.uniforms.rIn2 = RIN; sh.fragmentShader = 'uniform float rIn2;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(rIn2<.999&&fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>=rIn2) discard;'); }; m.customProgramCacheKey = () => key + '|in'; return m; }

// a feather of it: a fan of thin blades that widen as they go out to the wind (along +x), notched
function feather() { const P = [], I = []; for (let b = 0; b < 3; b++) { const a = b * 1.047, c = Math.cos(a), s = Math.sin(a), n = 5, o = P.length / 3; for (let i = 0; i <= n; i++) { const u = i / n, w = (0.13 + 0.15 * Math.pow(u, 0.8)) * (i % 2 ? 1 : 0.72) * (i === n ? 0.5 : 1), k = 0.03 * Math.sin(u * 9 + b * 2); P.push(u, w * c + k, w * s, u + (i % 2 ? 0.05 : 0), -w * c * 0.9 + k, -w * s * 0.9); if (i < n) { const q = o + i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
// list: [x, y, z, length, turn, lift]
function feathers(g, list, finish) { if (!list.length) return null; const m = new THREE.MeshStandardMaterial({ color: 0xc6ced1, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }), im = new THREE.InstancedMesh(feather(), finish ? finish(m) : m, list.length), o = new THREE.Object3D(), y0 = Math.atan2(WIND[1], -WIND[0]); list.forEach(([x, y, z, L, t, up], i) => { o.position.set(x, y, z); o.rotation.set(t * 3, y0 + t, up, 'YZX'); o.scale.set(L, L * (0.7 + 0.5 * Math.abs(t)), L); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.computeBoundingSphere(); im.castShadow = false; im.receiveShadow = true; im.farKeep = 1; im.raycast = () => {}; im.name = 'rime'; g.add(im); return im; }
export { rime, wanted, comeIn, feathers, RIN, WANTED };
