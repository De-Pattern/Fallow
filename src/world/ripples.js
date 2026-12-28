// What a touch does to water. Nothing is drawn on top of it: every blow is kept here for a few seconds as a place, an age and a strength, and the water's own
// surface is tilted by it, so the rings are seen only as the sky and the dark in them bend. A blow sends out a packet of crests: steep and close at first, then
// longer and lower as the packet spreads, each crest running forward through it; packets pass through each other. A hard one also throws drops, and where those
// come down there are small rings of their own.
import * as THREE from 'three';
import { scene } from './gfx.js';
import { U } from './uniforms.js';

const N = 24, R = { list: [], n: 0, born: 0, thrown: 0, landed: 0 }, WU = { dropA: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, dropB: { value: Array.from({ length: N }, () => new THREE.Vector2()) }, dropN: { value: 0 } };
const life = z => 0.7 + 2.2 * z;
// the slope of the water at p (x, y) and how much broken white is in it (z). Wants gn() from NOISE.
const WAVES = `uniform vec4 dropA[${N}]; uniform vec2 dropB[${N}]; uniform int dropN; vec3 gWv=vec3(0.);
  // water just broken: lumps of several sizes, each turned and bent out of line with the last, so no grid shows
  vec2 chop(vec2 q){ q+=1.6*vec2(gn(q*.43+3.1),gn(q*.43+9.7)); vec2 a=mat2(.8,.6,-.6,.8)*q, b=mat2(.28,-.96,.96,.28)*q*2.17; return vec2(gn(a)+.55*gn(b)-.775,gn(a+23.4)+.55*gn(b+11.8)-.775); }
  vec3 waves(vec2 p){ vec3 s=vec3(0.); vec2 fw=fwidth(p); float px=max(fw.x,fw.y); for(int i=0;i<${N};i++){ if(i>=dropN) break; vec2 d=p-dropA[i].xy; float t=dropA[i].z, z=dropB[i].x, r=length(d), R=.03+t*(.34+.2*z); if(r>R+.35*z+.1) continue;
      vec2 o=d/max(r,.001); float sd=dropB[i].y, wob=gn(o*1.9+sd)-.5, rr=r*(1.+.03*wob), l=(.05+.075*z)*(.55+.45*min(1.,t*1.1)), x=rr-R;
      float en=x>0.?exp(-x*x/(l*l*.5)):exp(x/(l*(1.1+1.1*t))), sm=1.-smoothstep(.18,.55,px/l), dec=exp(-t*2.2/(.5+.8*z))*smoothstep(0.,.07,t)/(.45+1.5*r/max(z,.2));
      s.xy+=o*cos(6.2832*x/l+.5*wob)*en*dec*sm*dropA[i].w*(.8+.5*gn(o*2.7+sd+4.));
      float c=.17*z, m=exp(-r*r/(c*c))*(1.-smoothstep(.0,.55,t))*dropA[i].w; if(m>.01){ s.xy+=chop(p*21.+sd+t*3.)*m*1.1; s.z+=m*m*smoothstep(.12,.5,chop(p*37.-t*4.+sd).x)*.55; } }
    return s; }`;
// the sky low down is bright and what is under you is dark: a slope leaning away from the eye takes the one, a slope leaning towards it the other
const LIT = `#ifdef USE_FOG
  { vec2 vh=cameraPosition.xz-vWp.xz; vh/=max(length(vh),.2); float sl=clamp(-dot(gWv.xy,vh),-.6,.9); outgoingLight=max(outgoingLight+fogColor*(sl>0.?sl*.55:sl*.2),outgoingLight*.35)+fogColor*gWv.z*.9; }
#endif
#include <opaque_fragment>`;
// any flat water can be given it. o.slope: more GLSL that adds to s (the slope) before the waves do; o.pars: what that needs; o.u: its uniforms
function wavy(mat, o) { o = o || {}; mat.defines = Object.assign({}, mat.defines, { OPDRY: '' }); /* the surface itself is not under water */ const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => { if (prev) prev.call(mat, sh, r); Object.assign(sh.uniforms, WU, { gt: U.time, rainAmt: U.rain, windAmt: U.wind }, o.u || {});
    sh.vertexShader = 'varying vec3 vWp;\n' + (o.vpars || '') + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp=(modelMatrix*vec4(transformed,1.)).xyz;' + (o.vert || ''));
    sh.fragmentShader = `varying vec3 vWp; uniform float gt,rainAmt,windAmt; ${o.noise} ${o.rings} ${WAVES} ${o.pars || ''}\n` + sh.fragmentShader.replace('#include <normal_fragment_maps>', `{ vec2 p=vWp.xz; vec2 s=vec2(0.); ${o.slope || ''} vec3 wv=waves(p); gWv+=wv; s+=wv.xy; normal=normalize((viewMatrix*vec4(normalize(vec3(s.x,1.,s.y)),0.)).xyz); }`).replace('#include <opaque_fragment>', LIT); };
  // open water says how much of a mirror it is by what it leaves in the picture's alpha (lightpass.js): its colour is laid on as before, its alpha takes away
  if (mat.transparent) { mat.blending = THREE.CustomBlending; mat.blendSrc = THREE.SrcAlphaFactor; mat.blendDst = THREE.OneMinusSrcAlphaFactor; mat.blendSrcAlpha = THREE.ZeroFactor; mat.blendDstAlpha = THREE.OneMinusSrcAlphaFactor; }
  mat.customProgramCacheKey = () => key + '|wavy' + (o.name || ''); return mat; }

// z: how big (about 0.2 a falling drop, 1 a hand), a: how hard, wait: seconds before it starts
function drop(x, y, z, size, a, wait) { if (Math.hypot(x - U.cam.value.x, z - U.cam.value.z) > 45) return null; const d = { x, y, z, s: size || 1, a: a === undefined ? 0.5 : a, t: -(wait || 0), sd: Math.random() * 40 }; R.born++;
  if (R.list.length >= N) { let k = 0, w = 1e9; R.list.forEach((q, i) => { const v = q.a * q.s * (1 - Math.max(0, q.t) / life(q.s)); if (v < w) { w = v; k = i; } }); if (w > d.a * d.s) return null; R.list.splice(k, 1); } R.list.push(d); return d; }
// the drops a blow throws up: a ring of them leaning outward, a few straight up
const DN = 420, fl = [], dm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshStandardMaterial({ color: 0xb4c3c6, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.85 }), DN), o3 = new THREE.Object3D(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
dm.frustumCulled = false; dm.count = 0; scene.add(dm);
function splash(x, y, z, v, deep) { const n = Math.min(DN - fl.length, Math.round(5 + 26 * v)); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, up = deep && i % 5 === 0, sp = (up ? 0.12 : 0.35 + 0.75 * Math.random()) * (0.5 + 0.7 * v), r0 = up ? 0.01 : 0.05 + 0.04 * Math.random(); fl.push({ x: x + Math.cos(a) * r0, y: y + 0.005, z: z + Math.sin(a) * r0, y0: y, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: (up ? 1.5 + 0.9 * Math.random() : 0.5 + 1.3 * Math.random()) * (0.55 + 0.6 * v), r: 0.0032 + 0.0085 * Math.random() * Math.random() }); R.thrown++; } }
// one drop let go from somewhere: off a finger's end, off weed
function drip(x, y, z, r, y0) { if (fl.length > DN - 40) return; fl.push({ x, y, z, y0, vx: 0, vz: 0, vy: 0, r }); if (Math.random() < 0.16 && R.list.length < N - 8) drop(x, y0, z, 0.10 + 14 * r, 0.32, Math.sqrt(Math.max(0, y - y0) / 4.9)); }
function updateRipples(dt) { for (let i = R.list.length - 1; i >= 0; i--) { const d = R.list[i]; d.t += dt; if (d.t > life(d.s)) R.list.splice(i, 1); }
  let n = 0; for (const d of R.list) if (d.t > 0) { const fade = 1 - Math.max(0, d.t / life(d.s) - 0.7) / 0.3; WU.dropA.value[n].set(d.x, d.z, d.t, d.a * fade); WU.dropB.value[n++].set(d.s, d.sd); } WU.dropN.value = R.n = n;
  for (let i = fl.length - 1; i >= 0; i--) { const f = fl[i]; f.vy -= 9.8 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; if (f.y < f.y0 && f.vy < 0) { fl.splice(i, 1); R.landed++; if (f.r > 0.005 && R.list.length < N - 5) drop(f.x, f.y0, f.z, 0.1 + f.r * 16, 0.4); } }
  dm.count = fl.length; dm.visible = fl.length > 0; if (fl.length) { fl.forEach((f, i) => { V.set(f.vx, f.vy, f.vz); const l = V.length() || 1; o3.position.set(f.x, f.y, f.z); o3.quaternion.setFromUnitVectors(UP, V.multiplyScalar(1 / l)); o3.scale.set(f.r, f.r * (1 + l * 0.55), f.r); o3.updateMatrix(); dm.setMatrixAt(i, o3.matrix); }); dm.instanceMatrix.needsUpdate = true; } }
export { R as RIPPLES, wavy, drop, splash, drip, updateRipples };
