// The outside of the house. Its model came with its walls set out in blocks half a metre long, a colour to each, which read as a printed pattern from any distance. The blocks are taken off
// (the plain wall behind them stays, and its frames, shutters and creepers) and that wall is laid here in brick of the true size: seven and a half centimetres to a course, a course of
// headers to every five of stretchers, no two bricks fired alike, lime mortar worn back between them, what is left of a coat of limewash, moss and damp from the ground up.
import * as THREE from 'three';
import { WU } from './worn.js';

const PARS = `
#ifndef WNT
#define WNT
 uniform sampler2D wnT;
#endif
 uniform sampler2D bkD; uniform vec4 bkO, bkA; varying float vBk; vec3 bkN = vec3(0.); float bkR = 0.; float bkF = 0.;
 float bkH(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`, COL = `#include <color_fragment>
 if (vBk > .5) { vec3 n = normalize(cross(dFdx(vFogW), dFdy(vFogW))), an = abs(n), T = an.x > an.z ? vec3(0., 0., 1.) : vec3(1., 0., 0.); float along = an.x > an.z ? vFogW.z : vFogW.x, h = vFogW.y - bkO.x; bool lie = an.y > .7; if (bkA.w > 0. && an.x < .6) { lie = false; T = vec3(1., 0., 0.); along = vFogW.x; if (h > bkA.z) h = bkA.z + bkA.w * asin(clamp((h - bkA.z) / bkA.w, 0., .999)); } vec2 u = lie ? vFogW.xz : vec2(along, h);
  vec4 A = texture2D(wnT, u * .113 + .21), B = texture2D(wnT, u * .47 + .63), G = texture2D(bkD, u * 2.3);
  // which brick: a line that is not quite true, courses of .075, one in six of ends
  vec2 q = u + vec2((B.r - .5) * .006, (A.b - .5) * .012); float row = floor(q.y / .075), end = step(4.5, mod(row, 6.)), w = mix(.225, .1125, end), x = q.x / w + (end > .5 ? .25 : .5 * mod(row, 2.)) + bkH(vec2(row, 3.)) * .06, col = floor(x); vec2 id = vec2(col, row + end * 71.);
  float r1 = bkH(id), r2 = bkH(id + 17.3), r3 = bkH(id + 41.7); vec2 f = vec2(fract(x) * w, fract(q.y / .075) * .075), sz = vec2(w, .075); vec2 e = min(f, sz - f) - .005; float worn1 = (G.a - .5) * .005 + (B.b - .5) * .006, ed = min(e.x, e.y) - max(0., worn1);
  float px = max(length(vec2(fwidth(u.x), fwidth(u.y))), 1e-5), see = smoothstep(.011, .0035, px), far1 = smoothstep(.06, .02, px);   // a joint is lost before a brick is
  float sf = max(.0022, px * .7), br = mix(.80, smoothstep(-sf, sf, ed), see);
  vec3 c = mix(vec3(.205, .085, .058), vec3(.30, .135, .082), r1); c = mix(c, vec3(.155, .072, .062), step(.72, r2) * .8); c = mix(c, vec3(.082, .070, .072), step(.93, r2) * .75); c = mix(c, vec3(.335, .215, .145), step(.94, r3) * .7); c = mix(vec3(.22, .102, .071), c, mix(.3, 1., far1)); c *= .82 + .4 * G.a * see + .18 * (1. - see);
  // faces the frost has had: paler, hollow
  float sp = smoothstep(.80, .90, r3 * .55 + B.r * .55) * see; c = mix(c, vec3(.31, .165, .11), sp * .7);
  vec3 mo = mix(vec3(.225, .205, .172), vec3(.13, .118, .10), A.r) * (.85 + .3 * G.a); vec3 s = mix(mo, c, br); float lip = (1. - smoothstep(.0, .011, sz.y - f.y - .002)) * see; s *= 1. - .42 * lip * (1. - br * .6);
  // limewash: whole under the eaves once, now islands of it, thin at the edge, brick showing through as relief
  float lw = A.r * .62 + B.r * .26 + G.a * .12 + clamp((h - 3.) * .012, -.03, .05), li = smoothstep(.605, .625 + px * .6, lw), thin = smoothstep(.57, .74, lw); vec3 lc = mix(vec3(.30, .295, .27), vec3(.235, .235, .21), B.b); lc *= mix(.80, 1., br); s = mix(s, lc, li * bkO.z * mix(.45, .88, thin) * (.6 + .4 * br)); s *= 1. - .3 * smoothstep(.03, .0, abs(lw - .605)) * see;
  // wet from the ground, green on it and in the joints; soot and streaks from above
  float rise = (1. - smoothstep(.1, 1.5, h + (A.b - .5) * 1.6)), up = smoothstep(.45, .8, texture2D(wnT, vec2(u.x * .27, u.y * .035)).a); s *= mix(1., .55, rise * .8); s *= 1. - .2 * up * smoothstep(.35, .7, A.b) * smoothstep(.5, 3.5, h);
  float ms = clamp(rise * 1.15 + up * .05 - .25 + (B.r - .5) * .9 + (1. - br) * .28, 0., 1.) * smoothstep(3., .2, h); s = mix(s, mix(vec3(.055, .072, .028), vec3(.10, .115, .045), G.a), ms * .8);
  s = mix(s, s * vec3(.34, .33, .34) + .006, bkO.y * clamp(.45 + h * .14 + (A.r - .5), 0., 1.));
  if (lie) s = mix(s, vec3(.12, .115, .10), .6);
  diffuseColor.rgb = s;
  float wall = (1. - li * .55) * see; vec2 d = vec2(0.); if (ed < .006) { float k = (1. - smoothstep(-.004, .006, ed)); if (e.x < e.y) d.x = (f.x < sz.x * .5 ? -k : k); else d.y = (f.y < sz.y * .5 ? -k : k); }
  d *= .95; d += (vec2(r2, r3) - .5) * .13 * br; d += (G.xy - .5) * mix(1.1, 1.7, sp); d *= wall; bkN = lie ? vec3(d.x, 0., d.y) : T * d.x + vec3(0., d.y, 0.); bkR = .93 - rise * .22 * br + ms * .06; bkF = 1.; }`;
// y: the ground its courses are counted from. o.arc: [axis (0 where it runs along x), its middle, spring height, radius]: a vault, its courses counted round it; o.soot, o.lime
function brickMat(src, y, o = {}) { const m = src.clone(), un = { wnT: WU.wnT, bkD: WU.wnD, bkO: { value: new THREE.Vector4(y, o.soot || 0, o.lime === undefined ? 1 : o.lime, 0) }, bkA: { value: new THREE.Vector4(...(o.arc || [0, 0, 0, 0])) } }; m.onBeforeCompile = sh => { Object.assign(sh.uniforms, un); sh.vertexShader = 'attribute float aBk; varying float vBk;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBk = aBk;'); sh.fragmentShader = sh.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>' + PARS).replace('#include <color_fragment>', COL).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, bkR, bkF);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (bkF > .5) normal = normalize(normalize(vNormal) * faceDirection + (viewMatrix * vec4(bkN, 0.)).xyz);'); }; m.customProgramCacheKey = () => 'brick'; return m; }

// the house's model as it comes: its blocks off, its wall and its chimney marked to be laid in brick. hx, hz: half the wall's length and depth in the model's metres
const CORE = [0.2353, 0.2431, 0.2353], near = (a, b) => Math.abs(a - b) < 0.004;
function layBrick(g, y, hx = 8, hz = 6) { g.updateMatrixWorld(true); const V = new THREE.Vector3(); g.traverse(m => { if (!m.isMesh || m.material.name !== 'base') return; const geo = m.geometry, P = geo.attributes.position, K = geo.attributes.color, ix = geo.index; if (!K || !ix) return; const n = new Map(), kc = i => Math.round(K.getX(i) * 255) * 65536 + Math.round(K.getY(i) * 255) * 256 + Math.round(K.getZ(i) * 255); for (let i = 0; i < ix.count; i += 3) { const k = kc(ix.getX(i)); n.set(k, (n.get(k) || 0) + 1); }
    const bk = new Float32Array(P.count), keep = [], roof = /roof/.test(m.name); for (let i = 0; i < ix.count; i += 3) { V.set(0, 0, 0); for (let k = 0; k < 3; k++) { const j = ix.getX(i + k); V.x += P.getX(j) / 3; V.y += P.getY(j) / 3; V.z += P.getZ(j) / 3; } V.applyMatrix4(m.matrixWorld); const j = ix.getX(i), core = near(K.getX(j), CORE[0]) && near(K.getY(j), CORE[1]) && near(K.getZ(j), CORE[2]), ax = Math.abs(V.x), az = Math.abs(V.z), stack = roof && V.x > 4.4 && V.x < 5.9 && az < 0.65 && V.y > 7.8 && n.get(kc(j)) < 100;
      if (!core && !roof && n.get(kc(j)) < 600 && ((ax > hx - 0.2 && ax < hx + 0.2) || (az > hz - 0.2 && az < hz + 0.2))) continue; for (let k = 0; k < 3; k++) { const v = ix.getX(i + k); keep.push(v); if (core || stack) bk[v] = 1; } }
    const ng = geo.clone(); ng.setIndex(keep); ng.setAttribute('aBk', new THREE.BufferAttribute(bk, 1)); m.geometry = ng; }); }
// a brick lining (the tunnel): whatever of a model is red is laid in brick
function redBrick(g) { g.traverse(m => { if (!m.isMesh) return; const geo = m.geometry, K = geo.attributes.color; if (!K) return; const bk = new Float32Array(K.count); for (let i = 0; i < K.count; i++) bk[i] = K.getX(i) > K.getY(i) * 1.35 ? 1 : 0; const ng = geo.clone(); ng.setAttribute('aBk', new THREE.BufferAttribute(bk, 1)); m.geometry = ng; }); }
export { layBrick, redBrick, brickMat };
