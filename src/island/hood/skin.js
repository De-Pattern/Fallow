// What the machine under the wagon's hood is made of. Its shapes come from tools/blender/hood.py with no picture among them; every corner says its colour, the light that reaches it, how ready it is to
// rust, how dirty, how rough, what it is, and what moves or lights it. Thirty winters, grease and rust are worked out here, close enough to lean into; and the light the machine makes itself is numbers in
// this one material (the red pulses, the line that runs over it, the bursts along its wires), never a lamp: a lamp more would remake every material in the game.
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Q } from '../../core/quality.js';
import { WU } from '../../world/worn.js';
import { share } from '../../world/assets.js';

const LOW = Q.name === 'low' || Q.phone, NB = LOW ? 8 : 14, NL = LOW ? 5 : 12, arr = (n, f) => Array.from({ length: n }, f), v3 = () => new THREE.Vector3(), v4 = () => new THREE.Vector4();
// what moves and what is lit, told once a picture by play.js. L: small lights [place, reach], C: their colours; B: bursts [wire, how far along, how strong, how blue]; R: the drops in the glasses [glow, where]
const HU = { hPl: { value: new Float32Array(24) }, hPin: { value: new Float32Array(8) }, hKn: { value: new Float32Array(4) }, hFl: { value: new Float32Array(3) }, hPump: { value: 0 }, hB: { value: arr(NB, v4) }, hR: { value: arr(12, () => new THREE.Vector2()) }, hL: { value: arr(NL, v4) }, hC: { value: arr(NL, v3) }, hScan: { value: v3() }, hLed: { value: v3() }, hEye: { value: v3() }, hSeed: { value: 0 } };
const VS = `attribute vec4 aC, aK, aJ; varying vec4 vC, vK; varying vec3 vO, vON, vAt; varying vec2 vJ; varying float vId; varying float vGo; uniform float hPl[24], hPin[8], hKn[4], hFl[3], hPump, hPart; uniform mat4 hInv;
`, VB = `#include <begin_vertex>
 { vC = aC; vK = aK; vO = position; vON = normal; float id = floor(aJ.x + .5); vec3 j = (aJ.yzw - 32768.) / 8000.; vId = id; vJ = j.xy; int k = int(id);
   if (k > 0 && k < 25) { float h = clamp((j.y + .26) / .6, 0., 1.2); transformed.x += hPl[k - 1] * h * h; }
   else if (k >= 40 && k < 48) transformed.z -= hPin[k - 40];
   else if (k == 60) transformed.z += hPump * j.x;
   else if (k >= 61 && k < 65) transformed.z -= hKn[k - 61];
   else if (k >= 70 && k < 73) transformed.z += hFl[k - 70] * (j.y + .05);
   vGo = hPart; if (hPart > 0.) { float s = smoothstep(-.35, .35, j.z) * 2. - 1.; transformed.x += s * hPart * .34; transformed.z += hPart * .10; } vec4 q = vec4(transformed, 1.);
#ifdef USE_INSTANCING
 q = instanceMatrix * q;
#endif
 vAt = (hInv * (modelMatrix * q)).xyz; }`;
const PARS = `#ifndef WNT
#define WNT
 uniform sampler2D wnT;
#endif
 uniform sampler2D wnD; uniform vec4 hB[${NB}], hL[${NL}]; uniform vec3 hC[${NL}], hScan, hLed, hEye; uniform float hSeed; uniform vec2 hR[12]; varying vec4 vC, vK; varying vec3 vO, vON, vAt; varying vec2 vJ; varying float vId; varying float vGo; float hRo = .5, hMe = 0., hAo = 1.; vec3 hN = vec3(0.), hE = vec3(0.);
 vec4 tri(vec3 p, vec3 w){ return texture2D(wnT, p.zy) * w.x + texture2D(wnT, p.xz + .37) * w.y + texture2D(wnT, p.xy + .71) * w.z; }
`;
const MAIN = `#include <color_fragment>
 { if (vGo > .12) { float q = fract(sin(dot(gl_FragCoord.xy + hSeed * 61., vec2(12.9898, 78.233))) * 43758.5453); if (q < (vGo - .12) * 2.1) discard; }
   vec3 n = normalize(vON), w = n * n; w *= w; w /= w.x + w.y + w.z; vec3 col = pow(vC.rgb, vec3(2.2)); hAo = vC.a; float k = vK.w, mach = step(.35, k) * step(k, .45), cast_ = step(.45, k) * step(k, .55), cop = step(.55, k) * step(k, .65), gask = step(.65, k) * step(k, .75), lamp = step(.9, k), soft_ = step(k, .1), rough = vK.z, metal = max(max(mach, cast_), cop);
   vec4 a = tri(vO * 5.3, w), b = tri(vO * 23. + .13, w), f = tri(vO * 97. + .29, w); vec2 q = w.y > .5 ? vO.xz : w.x > w.z ? vO.zy : vO.xy; vec4 g = texture2D(wnT, q * 411.), d1 = texture2D(wnD, q * 13.), d2 = texture2D(wnD, q * 71.); float crev = 1. - smoothstep(.12, .62, hAo), near = smoothstep(1.4, .25, length(vViewPosition));
   float hgt = 0.;
   // cast iron: the sand it was poured in, blisters, soot
   col = mix(col, col * (.50 + .55 * b.r + .45 * f.b), cast_); rough += cast_ * (.12 * f.r - .04); hgt += cast_ * (.8 * f.r + .5 * g.r + .4 * b.b);
   // what a tool has cut keeps the lines of it, and the scratches of everybody after
   float ln = texture2D(wnT, vec2(q.x * 7., q.y * 260.)).a; col *= mix(1., .62 + .5 * ln + .2 * f.b, mach); rough += mach * (.30 * (1. - ln) - .05 + .25 * smoothstep(.5, .8, b.r)); hgt += mach * (.35 * ln); col = mix(col, col * 1.5 + .05, mach * d2.b * .6);
   col = mix(col, mix(col * .42, col * vec3(.55, .8, .62) + vec3(.004, .018, .012), smoothstep(.52, .74, b.b)), cop * smoothstep(.36, .62, a.r * .6 + b.r * .4) * .85); rough += cop * .2 * a.r;
   col = mix(col, col * (.5 + f.r), gask); rough = mix(rough, .93, gask);
   // rubber and old varnish: gone grey, crazed
   float craze = soft_ * smoothstep(.55, .85, f.g * .6 + b.g * .5); col = mix(col, col * (.7 + .6 * a.r) + .012 * b.r, soft_); col *= 1. - .55 * craze; hgt -= craze * .5; rough += soft_ * .12 * b.r;
   // rust: from the edges, the bolts and wherever water stood; a stain before it, a crust in it, black scale where it is oldest
   float r = vK.x, nz = a.r * .40 + b.b * .34 + f.b * .26, e = r * .80 + (nz - .5) * 1.25 + (d1.b - .4) * .22 + (g.r - .5) * .16 - .50 + crev * .12, ru = smoothstep(-.03, .20, e), halo = smoothstep(-.22, .03, e) * step(.03, r); col = mix(col, col * vec3(.66, .42, .28) + vec3(.012, .004, 0.), halo * .75);
   vec3 rc = mix(vec3(.030, .012, .007), vec3(.115, .040, .014), smoothstep(.28, .72, f.r * .55 + b.r * .45)); rc = mix(rc, vec3(.21, .085, .028), smoothstep(.56, .85, f.b * .5 + g.r * .5) * .55 * smoothstep(.35, .7, a.g + b.r * .4)); rc *= .62 + .76 * a.b; rc = mix(rc, vec3(.010, .007, .006), smoothstep(.20, .36, e) * smoothstep(.4, .6, b.b)); col = mix(col, rc, ru); rough = mix(rough, .93, ru); hgt = mix(hgt, 1.2 * f.r + .8 * g.b + 1.1 * b.r, ru); hMe = metal * (1. - ru);
   // grease and what has stuck to it: thick where parts meet, shining where it is fresh, dull where it is dust
   float gr = clamp(vK.y * .55 + crev * .75 + (a.b - .5) * 1.1 + (b.r - .5) * .35 - .42, 0., 1.), wet = smoothstep(.55, .72, b.b * .5 + a.r * .5) * smoothstep(.25, .6, gr); vec3 gc = mix(vec3(.0075, .0062, .0050), vec3(.040, .032, .023), f.b * .7 + .3 * g.r); gc = mix(gc, vec3(.0042, .0034, .0030), wet); float gk = smoothstep(.02, .42, gr) * (1. - lamp); col = mix(col, gc, gk * .93); rough = mix(rough, mix(.86, .20, wet), gk); hMe *= 1. - gk; hgt = mix(hgt, .5 * b.r + .25 * f.r * (1. - wet), gk);
   // dust on whatever faces up and out, and one bright edge where a sleeve has rubbed
   float du = smoothstep(.25, .85, n.y * .55 + n.z * .35) * smoothstep(.35, .75, b.r * .6 + a.b * .5) * (1. - wet) * smoothstep(.25, .7, hAo); col = mix(col, vec3(.105, .097, .083) * (.6 + .6 * f.r), du * .34 * (1. - lamp)); rough = mix(rough, .95, du * .5 * (1. - lamp));
   float cut = metal * smoothstep(.70, .86, d1.b + .25 * f.r) * (1. - gk) * (1. - ru * .5); col = mix(col, vec3(.36, .35, .33), cut * .45); rough = mix(rough, .3, cut * .5);
   #if ${LOW ? 0 : 1}
   vec2 gd = (d1.xy - .5) * (.35 + 1.2 * ru + .5 * gk) + (d2.xy - .5) * (.55 + 1.3 * ru + .35 * cast_) * (1. - wet * gk * .8); hN = (w.y > .5 ? vec3(gd.x, 0., gd.y) : w.x > w.z ? vec3(0., gd.y, gd.x) : vec3(gd, 0.)) * near;
   #endif
   hRo = clamp(rough, ${LOW ? .3 : .07}, 1.);
   // ---- the light it makes. The small lights hang in its fog (air.js) and fall on what is near them
   vec3 li = vec3(0.), nn = normalize(n + hN * .6), ve = normalize(hEye - vAt); for (int i = 0; i < ${NL}; i++) { if (hL[i].w <= 0.) continue; vec3 l = hL[i].xyz - vAt; float dd = dot(l, l), rr = hL[i].w; l /= sqrt(dd + 1e-7); float at_ = 1. / (1. + dd / (rr * rr)); at_ *= at_; li += hC[i] * at_ * ((.18 + .82 * max(0., dot(nn, l))) * (col + .012) + pow(max(0., dot(reflect(-l, nn), ve)), 26.) * (1.02 - hRo) * mix(vec3(.35), col * 3., hMe * .5)); } hE += li * (.25 + .75 * hAo);
   // the line that runs over every edge
   if (hScan.y > 0. && abs(vAt.y) < .26 && vAt.z < .13 && abs(vAt.x) < .33) { float x = vAt.x - hScan.x, wd = .00045 + fwidth(vAt.x) * .8; hE += vec3(1., .035, .012) * hScan.y * (1.6 * exp(-x * x / (wd * wd)) + .055 * exp(-abs(x) / .012)) * (.35 + .65 * hAo) * (.45 + .55 * abs(n.z) + .3 * g.r); }
   // bursts along the wires: a bright head, blue at its very front, and a tail
   if (vId >= 100. && vId < 290.) for (int i = 0; i < ${NB}; i++) if (abs(vId - hB[i].x) < .4 && hB[i].z > 0.) { float x = (hB[i].y - vJ.x) * hB[i].w; if (x > -.03) { float t = exp(-max(0., x) / .10), h = exp(-x * x / .00022); hE += hB[i].z * (vec3(1., .085, .03) * t * 1.35 + vec3(1., .55, .42) * h * 1.3 + vec3(.06, .26, 1.) * exp(-(x + .010) * (x + .010) / .00006) * 3.2); } }
   // the drops in the glasses, the bead, the looper's two lamps
   if (lamp > .5) { col = vec3(.004); hRo = .12; float id = vId; if (id > 299. && id < 312.) { vec2 z = hR[int(id - 300.)]; float y = vJ.x - z.y; hE += vec3(1., .030, .010) * (.018 + z.x * (.30 + 4.2 * exp(-y * y / .010) + 1.2 * exp(-max(0., y) / .22) * step(0., y))); } else if (id < 330.5) hE += vec3(.10, .34, 1.) * (.02 + hLed.x * 4.); else if (id < 331.5) hE += vec3(.08, .30, 1.) * (.015 + hLed.y * 2.6); else hE += vec3(1., .05, .02) * (.015 + hLed.z * 3.); }
   diffuseColor.rgb = col * mix(.30, 1., smoothstep(0., .7, hAo)); }`;
const GLASS = `#include <color_fragment>
 { if (vGo > .3 && vGo > .5) discard; float al = .10; hAo = vK.x; vec4 a = tri(vO * 40., abs(vON) + .001); float film = smoothstep(.45, .8, a.r) * .28 + .05; diffuseColor = vec4(mix(vec3(.05), vec3(.16, .14, .11), film), al + film); hRo = .06 + film * .5; if (vId < 0.) hN = vec3(0.); }`;
function mat(o, main, name, part) { const m = new THREE.MeshStandardMaterial(Object.assign({ color: 0xffffff, roughness: 1, metalness: 1 }, o)); m.name = name; if (/world/.test(name)) m.envMapIntensity = 1.9; m.userData.wx = 1; m.userData.part = { value: 0 }; m.userData.inv = { value: new THREE.Matrix4() };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, HU, { wnT: WU.wnT, wnD: WU.wnD, hPart: m.userData.part, hInv: m.userData.inv }); sh.vertexShader = VS + sh.vertexShader.replace('#include <begin_vertex>', VB);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <color_fragment>', main).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n roughnessFactor = hRo; metalnessFactor = hMe * .92;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + normalMatrixF(hN));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += hE;')
      .replace('#include <aomap_fragment>', '{ reflectedLight.indirectDiffuse *= hAo * hAo * .5 + hAo * .5; reflectedLight.indirectSpecular *= smoothstep(.04, .8, hAo); reflectedLight.directDiffuse *= .25 + .75 * smoothstep(0., .5, hAo); reflectedLight.directSpecular *= smoothstep(0., .4, hAo); }')
      .replace('void main() {', 'uniform mat3 normalMatrix; vec3 normalMatrixF(vec3 v){ return normalMatrix * v; }\nvoid main() {'); }; m.customProgramCacheKey = () => 'hood ' + name.split(' ')[0]; return share(m); }
const MATS = {}, matsFor = where => MATS[where] || (MATS[where] = Object.fromEntries(['A', 'B', 'C', 'S'].flatMap(k => [[k, mat({}, MAIN, 'metal ' + where + k)], [k + 'g', mat({ transparent: true, depthWrite: false }, GLASS, 'glass ' + where + k)]])));
// ---------- the file
const LAYER = { a: 'A', plates: 'A', wa: 'A', b: 'B', wb: 'B', wheel: 'B', small: 'B', link0: 'B', link1: 'B', c: 'C', pins: 'C', wc: 'C' }; let WAIT = null;
function fetchIt() { return WAIT || (WAIT = (async () => { await MeshoptDecoder.ready; const r = await fetch(import.meta.env.BASE_URL + 'scan/hood/' + (LOW ? 'light' : 'whole') + '.bin'); if (!r.ok) throw new Error('hood ' + r.status); const ab = await r.arrayBuffer(), n = new DataView(ab).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))), base = 4 + n, out = [];
  for (const p of list) { const V = new Uint8Array(p.n * 32), I = new Uint8Array(p.t * 12); MeshoptDecoder.decodeVertexBuffer(V, p.n, 32, new Uint8Array(ab, base + p.v[0], p.v[1])); MeshoptDecoder.decodeIndexBuffer(I, p.t * 3, 4, new Uint8Array(ab, base + p.i[0], p.i[1])); const u = new Uint16Array(V.buffer), P = new Float32Array(p.n * 3); for (let i = 0; i < p.n; i++) for (let j = 0; j < 3; j++) P[i * 3 + j] = p.lo[j] + u[i * 16 + j] / 65535 * p.sz[j];
    const g = new THREE.BufferGeometry(), i16 = new THREE.InterleavedBuffer(new Int16Array(V.buffer), 16), i8 = new THREE.InterleavedBuffer(V, 32), i16u = new Uint16Array(p.n * 4); for (let i = 0; i < p.n; i++) for (let j = 0; j < 4; j++) i16u[i * 4 + j] = u[i * 16 + 12 + j]; void i8;
    const N = new Int16Array(p.n * 4), CK = new Uint8Array(p.n * 8); for (let i = 0; i < p.n; i++) { for (let j = 0; j < 3; j++) N[i * 4 + j] = i16.array[i * 16 + 4 + j]; for (let j = 0; j < 8; j++) CK[i * 8 + j] = V[i * 32 + 16 + j]; } const ck = new THREE.InterleavedBuffer(CK, 8), nb = new THREE.InterleavedBuffer(N, 4);
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(nb, 3, 0, true)); g.setAttribute('aC', new THREE.InterleavedBufferAttribute(ck, 4, 0, true)); g.setAttribute('aK', new THREE.InterleavedBufferAttribute(ck, 4, 4, true)); g.setAttribute('aJ', new THREE.BufferAttribute(i16u, 4)); g.setIndex(new THREE.BufferAttribute(p.n < 65536 ? new Uint16Array(new Uint32Array(I.buffer)) : new Uint32Array(I.buffer), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); g.boundingSphere.radius += 0.1; out.push({ name: p.name, kind: p.kind, t: p.t, g }); await new Promise(r => setTimeout(r, 0)); }
  return out; })().catch(e => { WAIT = null; throw e; })); }
// forgets what was fetched, so that its memory is given back; the next time it is fetched again
function forget() { if (!WAIT) return; const w = WAIT; WAIT = null; w.then(l => l.forEach(p => p.g.dispose())).catch(() => {}); }
export { HU, NB, NL, LOW, LAYER, matsFor, fetchIt, forget };
