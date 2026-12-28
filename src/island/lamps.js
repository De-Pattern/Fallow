// Lamplight on the island without a single light in the scene (one more real light makes three build every material in the game again, which stops it for half a minute).
// A lamp is a place, a colour and a strength. Whatever should be lit by lamps has its material patched once (lit(mat)): the eight lamps nearest the eye are then added to its own light
// where it faces them, falling off with distance as light does. Walls, roads, ground, poles and cars near a lamp turn its colour; nothing far from one is touched.
// Any part may add lamps: add({ x, y, z, k: 0..1 how far on, c: colour, r: how far it reaches in metres }) gives back the lamp, to be moved, dimmed or dropped (drop(lamp)).
import { wear } from '../world/usher.js';
import * as THREE from 'three';
import { P } from '../game/state.js';
import { Q } from '../core/quality.js';
import { LU } from '../game/lightpass.js';

const N = 8, LIST = [], U = LU, LOW = Q.name === 'low';
// down: 1 for a hood that lets its light only downward; mono: how much of one colour the light is (sodium has hardly any but orange in it: under it a red car and a green one are both grey); air: how much of it wet air shows
const add = l => { l.col = new THREE.Color(l.c === undefined ? 0xff8a30 : l.c); l.r = l.r || 16; l.k = l.k === undefined ? 1 : l.k; l.gain = l.gain === undefined ? 1 : l.gain; l.down = l.down || 0; l.mono = l.mono || 0; l.air = l.air === undefined ? 0 : l.air; LIST.push(l); return l; }, drop = l => { const i = LIST.indexOf(l); if (i >= 0) LIST.splice(i, 1); };
const PARS = `uniform vec4 lampP[${N}]; uniform vec3 lampC[${N}], lampD[${N}]; varying vec3 vLw;\n`;
// on each surface: how it faces each lamp, by its own fine relief; the light thinning with the square of the way; and the lamp seen in it where it is wet or polished
const GLSL = `{ vec3 ln=inverseTransformDirection(normal,viewMatrix), lv=normalize(cameraPosition-vLw); vec3 la=vec3(0.), ls=vec3(0.); float lum=dot(diffuseColor.rgb,vec3(.55,.4,.05)), aa=max(roughnessFactor*roughnessFactor,.012); aa*=aa; for(int i=0;i<${N};i++){ float r=lampP[i].w; if(r<=0.) continue; vec3 d=lampP[i].xyz-vLw; float l=length(d); if(l>r) continue; vec3 L=d/max(l,.01); float w=l/r; w=1.-w*w*w*w; float a=w*w/(1.+l*l*.045)*mix(1.,smoothstep(.02,.42,L.y)*(1.15-.3*L.y)+.05,lampD[i].x), nl=max(dot(ln,L),0.);
    vec3 alb=mix(diffuseColor.rgb,vec3(lum),lampD[i].y); la+=lampC[i]*alb*a*(.1+.9*nl);
    ${LOW ? '' : 'vec3 H=normalize(L+lv); float nh=max(dot(ln,H),0.), q=nh*nh*(aa-1.)+1., f=.04+.96*pow(1.-max(dot(lv,H),0.),5.); ls+=lampC[i]*a*nl*min(aa/(3.14*q*q),60.)*f*.8;'} } outgoingLight+=la+ls; }
  #ifdef LAMPSTREAK
  // a lamp far down a wet street is seen in it as a long broken streak, much nearer to the eye than to the lamp: past where its light reaches. rwWet: how much water stands here (roadway.js)
  if(rwWet>.02){ vec2 sw=vLw.xz; vec3 sn=normalize(vec3((rwN(sw*8.)-.5)*.055+(rwN(sw*31.)-.5)*.03,1.,(rwN(sw*8.+31.)-.5)*.055+(rwN(sw*31.+9.)-.5)*.03)), sv=normalize(cameraPosition-vLw), so=vec3(0.); float a2=mix(.016,.0032,rwWet); for(int i=0;i<${N};i++){ if(lampP[i].w<=0.) continue; vec3 d=lampP[i].xyz-vLw; float l=length(d); vec3 L=d/max(l,.01); if(L.y<=.01) continue; vec3 H=normalize(L+sv); float nh=max(dot(sn,H),0.), q=nh*nh*(a2-1.)+1., f=.03+.97*pow(1.-max(dot(sv,H),0.),5.); so+=lampC[i]*min(a2/(3.14*q*q),95.)*f/(1.+l*l*.045)*min(1.,.1/max(sv.y,.05)+.3); } outgoingLight+=so*rwWet*.85; }
  #endif
#include <opaque_fragment>`;
// a material lit by lamps from now on. Asking twice does nothing the second time
function lit(mat) { if (!mat || mat.userData.lamp || !mat.isMeshStandardMaterial) return mat; mat.userData.lamp = 1; wear(mat, dress); return mat; }
function dress(mat) { const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, r) => { if (prev) prev.call(mat, sh, r); sh.uniforms.lampP = U.lampP; sh.uniforms.lampC = U.lampC; sh.uniforms.lampD = U.lampD; if (!sh.fragmentShader.includes('#include <opaque_fragment>')) return;
    sh.vertexShader = 'varying vec3 vLw;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\n vLw=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\n vLw=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif'); sh.fragmentShader = PARS + sh.fragmentShader.replace('#include <opaque_fragment>', GLSL); };
  mat.customProgramCacheKey = () => key + '|lamp'; }
// everything under a thing, now and (for a model still on its way) when it comes
function litAll(o) { const go = () => o.traverse(c => { if (c.isMesh) { if (Array.isArray(c.material)) c.material.forEach(lit); else lit(c.material); } }); go(); if (o.ready && o.ready.then) o.ready.then(go); return o; }
// each frame: the eight nearest lamps that are on are the ones the materials know of
const _near = [];
function update() { _near.length = 0; for (const l of LIST) { if (l.k <= 0.01) continue; const d = Math.hypot(l.x - P.x, l.z - P.z); if (d < 90) _near.push([d, l]); } _near.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < N; i++) { const e = _near[i], p = U.lampP.value[i], c = U.lampC.value[i]; if (!e) { p.w = 0; continue; } const l = e[1], f = Math.min(1, (90 - e[0]) / 20); p.set(l.x, l.y, l.z, l.r); U.lampD.value[i].set(l.down, l.mono, l.air); c.set(l.col.r, l.col.g, l.col.b).multiplyScalar(2.6 * l.k * l.gain * f); } }
export { add, drop, lit, litAll, update, LIST as LAMPLIST };
