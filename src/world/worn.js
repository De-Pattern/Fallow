// Age, on any standard material: worn(mat, o). Dirt gathered where walls meet floors and one another, brown runs under windows and rings where water came through, crazing, a skin of
// fine scratches and grain that takes the light, corners rubbed bare, dust on what faces up, gloss broken by all of it, and a scanned picture that does not repeat so plainly.
// Everything is read from two small pictures worked out here (nothing to download) by where a point is in the world, so walls of any size carry it without seams.
// And the light of a room. The sky's light reached every wall alike, indoors as out; a room (room({...}): its box, its windows) now takes it only through its windows: falling off with
// distance and facing, each window seen again in whatever is polished. The materials know one room at a time, the one the walker is in or nearest to.
import * as THREE from 'three';
import { Q } from '../core/quality.js'; import { PLAIN, fine } from './fine.js';

const LOW = Q.name === 'low', NW = LOW ? 0 : 14, SZ = LOW ? 128 : 256, DZ = LOW ? 128 : 512;
let sd = 90210; const rn = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// a noise that joins with itself: a lattice of nx by ny values, smoothly between
const lattice = (nx, ny) => { const v = new Float32Array(nx * ny); for (let i = 0; i < v.length; i++) v[i] = rn(); return (u, w) => { const x = u * nx, y = w * ny, i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = v[(j % ny) * nx + i % nx], b = v[(j % ny) * nx + (i + 1) % nx], c = v[((j + 1) % ny) * nx + i % nx], d = v[((j + 1) % ny) * nx + (i + 1) % nx]; return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; }; };
const oct = (nx, ny, n) => { const L = []; let s = 0; for (let k = 0; k < n; k++) { L.push([lattice(nx << k, ny << k), 1 / (1 << k)]); s += 1 / (1 << k); } return (u, w) => { let r = 0; for (const [f, a] of L) r += f(u, w) * a; return r / s; }; };
const tx = (d, n) => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, Q.aniso); t.needsUpdate = true; return t; };
// blotches, a net of cracks, a second blotch, streaks that run down
const BL = new Uint8Array(SZ * SZ * 4); { const a = oct(5, 5, 5), b = oct(9, 9, 4), s = oct(48, 3, 3), C = 7, cx = [], cy = []; for (let i = 0; i < C * C; i++) { cx.push(rn()); cy.push(rn()); }
  for (let j = 0; j < SZ; j++) for (let i = 0; i < SZ; i++) { const u = i / SZ, w = j / SZ, wu = u * C + (b(u, w) - 0.5) * 0.7, ww = w * C + (a(w, u) - 0.5) * 0.7, X = Math.floor(wu), Y = Math.floor(ww); let d1 = 9, d2 = 9; for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const k = ((Y + y + C * 4) % C) * C + (X + x + C * 4) % C, d = Math.hypot(X + x + cx[k] - wu, Y + y + cy[k] - ww); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const q = (j * SZ + i) * 4, st = v => Math.max(0, Math.min(255, ((v - 0.5) * 1.9 + 0.5) * 255)); BL[q] = st(a(u, w)); BL[q + 1] = Math.max(0, 1 - (d2 - d1) * 16) * 255; BL[q + 2] = st(b(u, w)); BL[q + 3] = st(s(u, w)); } }
// fine relief: grain, pits and scratches (as slopes), and where the scratches are
const DT = new Uint8Array(DZ * DZ * 4); { const h = new Float32Array(DZ * DZ), sc = new Float32Array(DZ * DZ), g = oct(64, 64, 3), g2 = oct(12, 12, 3); for (let j = 0; j < DZ; j++) for (let i = 0; i < DZ; i++) h[j * DZ + i] = g(i / DZ, j / DZ) * 0.5 + g2(i / DZ, j / DZ) * 0.9;
  for (let k = 0; k < (LOW ? 30 : 130); k++) { let x = rn() * DZ, y = rn() * DZ, a = rn() * 6.28; const n = (0.03 + rn() * 0.3) * DZ, dp = 0.1 + rn() * 0.35, cv = (rn() - 0.5) * 0.02; for (let i = 0; i < n; i++) { const q = ((y | 0) & (DZ - 1)) * DZ + ((x | 0) & (DZ - 1)); h[q] -= dp * 0.5; sc[q] = Math.max(sc[q], dp * 2.2); x += Math.cos(a); y += Math.sin(a); a += cv; } }
  for (let k = 0; k < (LOW ? 60 : 500); k++) { const x = rn() * DZ, y = rn() * DZ, r = 1 + rn() * 3; for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) { const d = Math.hypot(i, j) / r; if (d < 1) h[(((y + j) | 0) & (DZ - 1)) * DZ + (((x + i) | 0) & (DZ - 1))] -= (1 - d) * 0.35; } }
  for (let j = 0; j < DZ; j++) for (let i = 0; i < DZ; i++) { const q = j * DZ + i, gx = h[j * DZ + ((i + 1) & (DZ - 1))] - h[j * DZ + ((i - 1) & (DZ - 1))], gy = h[((j + 1) & (DZ - 1)) * DZ + i] - h[((j - 1) & (DZ - 1)) * DZ + i]; DT[q * 4] = Math.max(0, Math.min(255, 128 - gx * 210)); DT[q * 4 + 1] = Math.max(0, Math.min(255, 128 - gy * 210)); DT[q * 4 + 2] = Math.min(255, sc[q] * 255); DT[q * 4 + 3] = Math.max(0, Math.min(255, h[q] * 200)); } }
const v4 = () => new THREE.Vector4(), WU = { wnT: { value: tx(BL, SZ) }, wnD: { value: tx(DT, DZ) }, wnA: { value: v4() }, wnB: { value: new THREE.Vector4(-1e5, 1, 0, 0) }, wnDv: { value: v4() }, wnW: { value: Array.from({ length: Math.max(1, NW) }, v4) }, wnN: { value: Array.from({ length: Math.max(1, NW) }, v4) } };
// the same blotches for code that has to put a thing where the material will be torn: u and v in the picture's own turns
const blotch = (u, v, ch) => { const x = ((u % 1) + 1) % 1 * SZ - 0.5, y = ((v % 1) + 1) % 1 * SZ - 0.5, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, at = (a, b) => BL[(((b + SZ) % SZ) * SZ + (a + SZ) % SZ) * 4 + ch] / 255; return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g; };

const PARS = `
#ifndef WNT
#define WNT
 uniform sampler2D wnT;
#endif
 uniform sampler2D wnD; uniform vec4 wnP, wnQ, wnA, wnB, wnDv; uniform float wnMir; varying vec4 vWE; float wnR = 0., wnL = 1., wnI = 0., wnMi = 0.; vec3 wnG = vec3(0., 1., 0.), wnS = vec3(0.); vec4 wnTa = vec4(.5);
  #if WNW
  uniform vec4 wnW[WNW], wnN[WNW];
  float wnPass(vec3 a, vec3 b){ if (wnDv.w < .5) return 1.; float s = (wnDv.x - a.x) / (b.x - a.x); if (s <= 0. || s >= 1.) return 1.; vec3 q = mix(a, b, s); return smoothstep(.35, -.15, abs(q.z - wnDv.y) - wnDv.z) * smoothstep(.2, -.2, q.y - wnB.x - wnDv.w); }
  #endif
  `;
const COL = `#include <color_fragment>
  { vec3 p = vFogW; wnG = normalize(cross(dFdx(p), dFdy(p))); vec3 toE = cameraPosition - p; if (dot(wnG, toE) < 0.) wnG = -wnG; vec3 an = abs(wnG); float flr = step(.7, an.y), up = flr * step(0., wnG.y), dist = length(toE);
    vec2 u = an.y > .7 ? p.xz : an.x > an.z ? p.zy : p.xy; vec4 a = texture2D(wnT, u * .137 + wnQ.y); wnTa = a;
    float h = p.y - wnB.x, H = wnB.y; vec2 e2 = min(p.xz - wnA.xy, wnA.zw - p.xz); wnI = step(-.3, min(e2.x, e2.y)) * step(-.3, h) * step(h, H + .3);
    #if WNW
    vec4 b = texture2D(wnT, u * .71 + .31); float nr = smoothstep(11., 3., dist); vec4 d = nr > .01 ? texture2D(wnD, u * 1.7) : vec4(.5, .5, 0., .5); d = mix(vec4(.5, .5, 0., .5), d, nr);
    #ifdef USE_MAP
    if (wnQ.w > 0.) { vec3 m2 = texture2D(map, mat2(.81, .59, -.59, .81) * vMapUv * .63 + .29).rgb * diffuse; diffuseColor.rgb = mix(diffuseColor.rgb, m2, wnQ.w * smoothstep(.38, .62, a.r * .6 + b.b * .4)); }
    #endif
    #else
    vec4 b = a, d = vec4(.5, .5, 0., .5); float nr = 0.;
    #endif
    // dirt: near the foot of a wall and in its corners, along the edges of a floor, up under a ceiling, and in blotches everywhere
    float cw = an.y > .7 ? min(e2.x, e2.y) : an.x > an.z ? e2.y : e2.x, foot = wnI * mix(exp(-max(h, 0.) * 3.2) + .55 * exp(-max(H - h, 0.) * 3.6), 0., flr), cor = wnI * exp(-max(cw, 0.) * 4.5);
    float g = wnP.x * clamp((foot * .9 + cor * .75) * (.35 + a.r * .9 + b.b * .35) + smoothstep(.55, .95, a.r * .65 + b.b * .4) * .5, 0., 1.);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.36, .31, .25), g); wnR += g * .3;
    // rings where water came through and dried, and the streaks it left on its way down
    float bn = a.r * .75 + b.b * .25, rg = smoothstep(.028, .0, abs(bn - .66)) * .8 + smoothstep(.66, .74, bn) * .45; float st = wnQ.x * rg * (1. - up * .75); st = max(st, wnQ.x * (1. - flr) * smoothstep(.62, .9, texture2D(wnT, vec2(u.x * .31, u.y * .05)).a) * wnI * smoothstep(.2, 1., h / max(H, 1.)) * .55);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.56, .43, .29), clamp(st, 0., 1.)); wnR += st * .12;
    // crazing, scratches (pale, dull), the grain of it
    float ck = smoothstep(.55, 1., b.g) * smoothstep(.45, .7, a.b) * wnP.x * nr; diffuseColor.rgb *= 1. - ck * .45; diffuseColor.rgb *= 1. + (d.a - .5) * .22 * wnQ.z; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.35 + .02, d.b * wnQ.z * .4); wnR += d.b * .18 * wnQ.z;
    // edges rubbed bare (shapes made by box() know where their edges are)
    if (vWE.z > 0.) { vec2 q = min(vWE.xy, vWE.zw - vWE.xy); float ed = min(q.x, q.y), w = wnP.y * smoothstep(.022, .002, ed - (b.b - .45) * .05); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.6 + vec3(.045, .04, .034), w * .7); wnR -= w * .1; }
    // dust lies on what faces up, thinner where feet go
    float du = wnP.z * up * smoothstep(.28, .75, b.r * .5 + a.b * .5 + cor * .3); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .26, .235), du * .6); wnR += du * .35;
    wnMi = wnMir * up * (1. - du) * (1. - g * .8) * smoothstep(.95, .3, a.r) * (1. - d.b * .5);
    wnS = an.y > .7 ? vec3(d.x - .5, 0., d.y - .5) : an.x > an.z ? vec3(0., d.y - .5, d.x - .5) : vec3(d.x - .5, d.y - .5, 0.); wnS *= wnQ.z; }`;
const LIT = `#include <lights_fragment_maps>
  #if WNW && defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
  if (wnI > .5) { vec3 wn = inverseTransformDirection(normal, viewMatrix), p = vFogW + wnG * .05, V = normalize(cameraPosition - vFogW), R = reflect(-V, wn); float E = 0., S = 0., ro = material.roughness;
    for (int i = 0; i < WNW; i++) { float hw = wnW[i].w, hh = wnN[i].w; if (hw <= 0.) break; vec3 N = wnN[i].xyz, dv = wnW[i].xyz - p; float r2 = dot(dv, dv), A = 4. * hw * hh; vec3 l = dv * inversesqrt(r2); float cw = max(-dot(l, N), 0.), f = A * max(dot(wn, l) * .9 + .1, 0.) * cw / (3.14 * (r2 + A * .35));
      if (f > .002) E += f * wnPass(p, wnW[i].xyz);
      float rn2 = dot(R, N); if (ro < .75 && rn2 < -.02) { float t = dot(dv, N) / rn2; if (t > 0.) { vec3 q = p + R * t; vec3 o = q - wnW[i].xyz; vec3 T = abs(N.y) > .5 ? vec3(1., 0., 0.) : vec3(N.z, 0., -N.x), B2 = cross(N, T); float sf = .04 + ro * ro * t * 1.1, mx = smoothstep(sf, -sf, abs(dot(o, T)) - hw) * smoothstep(sf, -sf, abs(dot(o, B2)) - hh); if (mx > .01) S += mx * min(1., hh / (hh + sf * .5)) * wnPass(p, q); } } }
    vec3 sky = getIBLIrradiance(normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz)); float lv = wnB.z + wnB.w * E; iblIrradiance = sky * lv; radiance = radiance * (min(S, 1.2) + wnB.z * .35) + sky * .3183 * lv * .25; }
  #endif`;
// clad: a made building came with one small picture for all of it, blurred where it is stretched over a wall. Near the planes of its box (cb: x0, z0, x1, z1; cy: floor, height) its walls
// take a scan laid on by place in the world instead, its ceiling and its floor others; its beams keep their own colour and take a grain
const CPAR = 'uniform sampler2D clW, clWn, clC; uniform vec4 clB, clY, clT; vec3 clN = vec3(0.);\n';
const CLAD = `#include <map_fragment>
  { vec3 clV = vec3(1.);
  #ifdef USE_COLOR
  clV = mix(vec3(1.), .62 / max(vec3(dot(vColor.rgb, vec3(.333))), vec3(.12)), clLf);
  #endif
  vec3 n = normalize(cross(dFdx(vFogW), dFdy(vFogW))); vec3 an = abs(n); float ax = max(an.x, an.z), fl = step(.9, max(ax, an.y)); vec2 u = an.y > ax ? vFogW.xz : an.x > an.z ? vFogW.zy : vFogW.xy; vec2 e = min(vFogW.xz - clB.xy, clB.zw - vFogW.xz); float h = vFogW.y - clY.x, dw = an.x > an.z ? e.x : e.y;
    float wall = fl * step(an.y, ax) * step(abs(dw + clY.w), clY.w + .14) * step(-1., h) * step(h, clY.y + clY.z), cei = fl * step(ax, an.y) * step(min(-e.x, -e.y), .5); vec3 own = diffuseColor.rgb; float ol = dot(own, vec3(.33));
    vec3 w = texture2D(clW, u * clT.x).rgb, c = texture2D(clC, u * clT.y).rgb; w = mix(w, texture2D(clW, mat2(.0, 1., -1., .0) * u * clT.x * .71 + .37).rgb, smoothstep(.45, .6, texture2D(wnT, u * .09).r) * clT.z); diffuseColor.rgb = mix(own * (.55 + 1.6 * dot(texture2D(clC, u * 1.3).rgb, vec3(.33))), w * clTint * clV, wall); diffuseColor.rgb = mix(diffuseColor.rgb, c * mix(vec3(1.), clV, .5) * mix(vec3(1.), own / max(ol, .05), .3), cei * clT.w); clN = (texture2D(clWn, u * clT.x).xyz - .5) * wall; clN = an.x > an.z ? vec3(0., clN.y, clN.x) : vec3(clN.x, clN.y, 0.); }`;
function clad(m, o) { const un = { clW: { value: o.wall.map }, clWn: { value: o.wall.nor }, clC: { value: o.flat.map }, clB: { value: new THREE.Vector4(...o.box) }, clY: { value: new THREE.Vector4(o.y, o.h, o.over || 0, o.th || 0.5) }, clT: { value: new THREE.Vector4(1 / (o.tile || 2), 1 / (o.ftile || 2), o.brk === undefined ? 1 : o.brk, o.flats === undefined ? 1 : o.flats) }, clTint: { value: new THREE.Color(o.tint || 0xffffff) }, clLf: { value: o.lift || 0 } };
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, un); sh.fragmentShader = CPAR.replace('uniform vec4 clB', 'uniform vec3 clTint; uniform float clLf; uniform vec4 clB') + sh.fragmentShader.replace('#include <map_fragment>', CLAD).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + (viewMatrix * vec4(clN * 1.7, 0.)).xyz);'); }; m.customProgramCacheKey = () => 'clad'; return m; }

// o: grime, wear (edges), dust, stain, nrm (fine relief), brk (the scan laid over itself so that it repeats less; only for pictures without a direction), mir (a level floor's polish, 0..1), room: 0 where a place does its own light
let ids = 0; const SEEN = new WeakSet(), LITES = new WeakMap();
function worn(m, o) { if (!m || !m.isMeshStandardMaterial || SEEN.has(m)) return m; SEEN.add(m); o = Object.assign({ grime: 0.7, wear: 0.6, dust: 0.4, stain: 0.35, nrm: 0.6, brk: 0, mir: 0, room: 1 }, o || {}); { const l = LITES.get(m); if (l) { LITES.delete(m); if (m.onBeforeCompile === l.mine) { m.onBeforeCompile = l.prev; m.customProgramCacheKey = l.ck; } else l.off = 1; } } const un = { wnP: { value: new THREE.Vector4(o.grime, o.wear, o.dust, 0) }, wnQ: { value: new THREE.Vector4(o.stain, (ids++ * 0.379) % 1, LOW ? 0 : o.nrm, o.brk) }, wnMir: { value: Q.ssr ? o.mir : 0 } }, prev = m.onBeforeCompile === bare ? null : m.onBeforeCompile, key = prev && m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.userData.worn = un;
  m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); if (!m.fog || m.flatShading) return; Object.assign(sh.uniforms, WU, un); const nw = o.room ? NW : 0;
    sh.vertexShader = 'attribute vec4 aE; varying vec4 vWE;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWE = aE;');
    let pars = PARS, col = COL; if (!nw && !LOW) { pars = pars.replace('#if WNW', '#if 0'); col = col.replace('#if WNW', '#if 1'); }
    sh.fragmentShader = `#define WNW ${nw}\n#define WNFULL\n` + sh.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + pars).replace('#include <color_fragment>', col).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + wnR, .04, 1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + (viewMatrix * vec4(wnS, 0.)).xyz);').replace('#include <lights_fragment_maps>', LIT);
    if (o.mir && Q.ssr) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.a = 1. - clamp(wnMi, 0., .98);'); };
  const mine = m.onBeforeCompile; m.customProgramCacheKey = () => m.onBeforeCompile !== mine ? m.onBeforeCompile.toString() : key + '|worn' + (o.room ? 1 : 0) + (o.mir && Q.ssr ? 'm' : ''); m.needsUpdate = true; return m; }

// the room's light and nothing else, for whatever may stand in a room (made models, small things in plain colours): out of doors it does nothing
// a thing in the hand or under a close view is also drawn in a small scene of its own that has no fog: there is no place in the world there, so no room either (without this its program did not build)
const LITE = '#ifndef USE_FOG\nwnG = vec3(0., 1., 0.); wnI = 0.;\n#else\n{ vec3 p = vFogW; wnG = normalize(cross(dFdx(p), dFdy(p))); if (dot(wnG, cameraPosition - p) < 0.) wnG = -wnG; float h = p.y - wnB.x; vec2 e2 = min(p.xz - wnA.xy, wnA.zw - p.xz); wnI = step(-.3, min(e2.x, e2.y)) * step(-.3, h) * step(h, wnB.y + .3); }\n#endif\n';
// (the shared pictures are given to a material whichever way it is compiled: three keeps one list of them for a material, and one that went from the plain program to the fine one and back found them gone)
// every plain material in the game, however it was made, has the fine surface (fine.js) unless it says how it is to be compiled itself
const SMP = THREE.MeshStandardMaterial.prototype, BASE = THREE.Material.prototype.onBeforeCompile, bare = function (sh) { Object.assign(sh.uniforms, WU); if (NW && this && this.userData && PLAIN(this)) fine(sh, WU); }; SMP.onBeforeCompile = bare; SMP.customProgramCacheKey = function () { return this.onBeforeCompile === bare ? (NW && PLAIN(this) ? 'fine' : '') : this.onBeforeCompile.toString(); };
function lite(m) { if (!NW || !m || !m.isMeshStandardMaterial || SEEN.has(m) || LITES.has(m) || m.fog === false) return m; const prev = m.onBeforeCompile, ck = m.customProgramCacheKey, key = m.onBeforeCompile === bare ? '' : m.customProgramCacheKey(); const rec = { prev, ck, mine: null, off: 0 }, own = prev === bare || prev === BASE, thin = () => own && m.onBeforeCompile === mine && PLAIN(m), mine = m.onBeforeCompile = (sh, r) => { Object.assign(sh.uniforms, WU); if (prev && prev !== bare) prev.call(m, sh, r); if (thin()) fine(sh, WU); if (!m.fog || rec.off || sh.fragmentShader.includes('wnPass')) return; for (const k of ['wnA', 'wnB', 'wnDv', 'wnW', 'wnN']) sh.uniforms[k] = WU[k]; const cut = PARS.replace('uniform sampler2D wnD; uniform vec4 wnP, wnQ, wnA', 'uniform vec4 wnA').replace('uniform float wnMir; varying vec4 vWE;', '');
    sh.fragmentShader = `#define WNW ${NW}\n` + sh.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n#ifndef USE_FOG\nconst vec3 vFogW = vec3(0.);\n#endif\n' + cut).replace('#include <lights_fragment_maps>', LITE + LIT); }; m.customProgramCacheKey = () => m.onBeforeCompile !== mine ? m.onBeforeCompile.toString() : key + '|lite' + (thin() ? '|fine' : ''); rec.mine = mine; LITES.set(m, rec); return m; }

// ---------- rooms. r: { box: [x0, z0, x1, z1], y, h, wins: [[x, y, z, nx, ny, nz, half width, half height]] (n points into the room), div: [x, z middle of its doorway, half its width, its height] (one wall across), amb, gain }
const ROOMS = []; let cur = null;
function room(r) { r.amb = r.amb === undefined ? 0.13 : r.amb; r.gain = r.gain === undefined ? 3.2 : r.gain; ROOMS.push(r); return r; }
const distTo = (r, x, z) => Math.hypot(Math.max(r.box[0] - x, 0, x - r.box[2]), Math.max(r.box[1] - z, 0, z - r.box[3]));
function setRoom(r) { cur = r; WU.wnA.value.set(...r.box); WU.wnB.value.set(r.y, r.h, r.amb, r.gain); if (r.div) WU.wnDv.value.set(...r.div); else WU.wnDv.value.set(0, 0, 0, 0); for (let i = 0; i < NW; i++) { const w = r.wins[i]; if (w) { WU.wnW.value[i].set(w[0], w[1], w[2], w[6]); WU.wnN.value[i].set(w[3], w[4], w[5], w[7]); } else WU.wnW.value[i].set(0, 0, 0, 0); } }
function updateRooms(x, y, z) { let b = null, bd = 1e9; for (const r of ROOMS) { if (y < r.y - 9 || y > r.y + r.h + 9) continue; const d = distTo(r, x, z); if (d < bd) { bd = d; b = r; } } if (b && b !== cur) setRoom(b); return b ? { r: b, d: bd } : null; }
export { worn, clad, lite, room, ROOMS, updateRooms, setRoom, WU, blotch, NW, PARS as WORN_PARS };
