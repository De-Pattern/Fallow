// Lamplight on the island without a single light in the scene (one more real light makes three build every material in the game again, which stops it for half a minute).
// A lamp is a place, a colour and a strength. Whatever should be lit by lamps has its material patched once (lit(mat)): the eight lamps nearest the eye are then added to its own light
// where it faces them, falling off with distance as light does. Walls, roads, ground, poles and cars near a lamp turn its colour; nothing far from one is touched.
// Any part may add lamps: add({ x, y, z, k: 0..1 how far on, c: colour, r: how far it reaches in metres }) gives back the lamp, to be moved, dimmed or dropped (drop(lamp)).
import * as THREE from 'three';
import { P } from '../game/state.js';

const N = 8, LIST = [], U = { lampP: { value: Array.from({ length: N }, () => new THREE.Vector4(0, -999, 0, 0)) }, lampC: { value: Array.from({ length: N }, () => new THREE.Vector3()) } };
const add = l => { l.col = new THREE.Color(l.c === undefined ? 0xff8a30 : l.c); l.r = l.r || 16; l.k = l.k === undefined ? 1 : l.k; l.gain = l.gain === undefined ? 1 : l.gain; LIST.push(l); return l; }, drop = l => { const i = LIST.indexOf(l); if (i >= 0) LIST.splice(i, 1); };
const PARS = `uniform vec4 lampP[${N}]; uniform vec3 lampC[${N}]; varying vec3 vLw;\n`;
const GLSL = `{ vec3 ln=normalize(cross(dFdx(vLw),dFdy(vLw))); if(dot(ln,cameraPosition-vLw)<0.) ln=-ln; vec3 la=vec3(0.); for(int i=0;i<${N};i++){ float r=lampP[i].w; if(r<=0.) continue; vec3 d=lampP[i].xyz-vLw; float l=length(d), a=max(0.,1.-l/r); a=a*a/(1.+l*l*.02); la+=lampC[i]*a*(.25+.75*max(0.,dot(ln,d/max(l,.01)))); } outgoingLight+=diffuseColor.rgb*la; }\n#include <opaque_fragment>`;
// a material lit by lamps from now on. Asking twice does nothing the second time
function lit(mat) { if (!mat || mat.userData.lamp || !mat.isMeshStandardMaterial) return mat; mat.userData.lamp = 1; const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, r) => { if (prev) prev.call(mat, sh, r); sh.uniforms.lampP = U.lampP; sh.uniforms.lampC = U.lampC; if (!sh.fragmentShader.includes('#include <opaque_fragment>')) return;
    sh.vertexShader = 'varying vec3 vLw;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vLw=(modelMatrix*vec4(transformed,1.)).xyz;'); sh.fragmentShader = PARS + sh.fragmentShader.replace('#include <opaque_fragment>', GLSL); };
  mat.customProgramCacheKey = () => key + '|lamp'; mat.needsUpdate = true; return mat; }
// everything under a thing, now and (for a model still on its way) when it comes
function litAll(o) { const go = () => o.traverse(c => { if (c.isMesh) { if (Array.isArray(c.material)) c.material.forEach(lit); else lit(c.material); } }); go(); if (o.ready && o.ready.then) o.ready.then(go); return o; }
// each frame: the eight nearest lamps that are on are the ones the materials know of
const _near = [];
function update() { _near.length = 0; for (const l of LIST) { if (l.k <= 0.01) continue; const d = Math.hypot(l.x - P.x, l.z - P.z); if (d < 90) _near.push([d, l]); } _near.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < N; i++) { const e = _near[i], p = U.lampP.value[i], c = U.lampC.value[i]; if (!e) { p.w = 0; continue; } const l = e[1], f = Math.min(1, (90 - e[0]) / 20); p.set(l.x, l.y, l.z, l.r); c.set(l.col.r, l.col.g, l.col.b).multiplyScalar(2.6 * l.k * l.gain * f); } }
export { add, drop, lit, litAll, update, LIST as LAMPLIST };
