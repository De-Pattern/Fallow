// The air in a room, seen where light falls through it. Drawn in the place of the outdoor mist (postfx.js: hook.vol) while the eye is under a roof that has windows (worn.js knows them),
// or in the mall's atrium: along each look the light that reached each stretch of it through a window is gathered, with the dust turning in it. The mall's comes down through a grid of
// bars, dirt and leaves lying on the glass, with one pane gone, and when something up there shifts the splinters of it move. The same sum (SPL) lays them on the floor and the walls.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { scene } from '../world/gfx.js';
import { U } from '../world/uniforms.js';
import { WU, NW } from '../world/worn.js';
import { LU, DEF } from './lightpass.js';
import { hook, VS } from './postfx.js';
import { G, P } from './state.js';
import { sunDir, wx } from './weather.js';
import { IND } from '../world/indoors.js';
import { skyInfo } from '../world/sky.js';

const V3 = THREE.Vector3, SU = { shK: { value: 0 }, shC: { value: new THREE.Color(0.8, 0.85, 0.9) }, shS: { value: new V3(0, 1, 0) }, shT: U.time, shM: { value: 0 }, shO: { value: new V3() }, shJ: { value: new THREE.Vector4(0, 0, 0, 0) } };
// what of the day gets down through the mall's roof to a point (in the building's own metres): 0 to about 1.6. shJ: where the dirt and the boughs lying on the glass have got to
const SPL = `uniform vec3 shS; uniform vec4 shJ;
#ifndef WNT
#define WNT
 uniform sampler2D wnT;
#endif
  float shSpl(vec3 p){ float t = (11.35 - p.y) / max(shS.y, .28); vec2 q = p.xz + shS.xz * t; vec2 a = abs(q) - vec2(12., 8.); if (max(a.x, a.y) > 0.) return 0.; float s = .035 + t * .012; vec2 c = vec2(3., 2.66), m = abs(fract(q / c + .5) - .5) * c; float bars = smoothstep(.05, .05 + s, m.x) * smoothstep(.05, .05 + s, m.y);
    vec2 cell = floor(q / c); float h = fract(sin(dot(cell, vec2(12.9, 78.2))) * 43758.5); float d1 = textureLod(wnT, q * .085 + shJ.xy, 1.2 + t * .1).r, d2 = textureLod(wnT, q * vec2(.31, .19) + shJ.zw, .8 + t * .12).b; float open = smoothstep(.56, .56 + .05 + s * .9, d1 * .55 + d2 * .45 + h * .12); float gone = smoothstep(1.25, 1.25 - s * 3., max(abs(q.x + 1.7), abs(q.y + 1.05) * 1.1)); return bars * (open * (.5 + .7 * h) + .05) + gone * 1.5; }`;
const FS = `uniform sampler2D tZ; uniform mat4 iVP, VP, cVP, pVP; uniform vec3 eye, fogC; uniform float frame, gt, rainAmt, windAmt, shK, shT, shM; uniform vec3 shC, shO; uniform vec4 wnA, wnB, wnDv, wnW[${Math.max(1, NW)}], wnN[${Math.max(1, NW)}]; ${SPL}
  vec3 wp(vec2 u, float d){ vec4 p = iVP * vec4(u * 2. - 1., d * 2. - 1., 1.); return p.xyz / p.w; } float ign(vec2 p){ return fract(52.9829189 * fract(dot(p + 5.588238 * mod(frame, 64.), vec2(.06711056, .00583715)))); }
  float hg(float c, float g){ return (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5) * .25; }
  void main(){ vec3 P = wp(v, min(texture2D(tZ, v).r, .99999)), dir = P - eye; float L = length(dir); dir /= max(L, 1e-3); float j = ign(gl_FragCoord.xy); vec3 S = vec3(0.);
    if (shM > .5) { vec3 o = eye - shO, i0 = (vec3(-12., 0., -8.) - o) / dir, i1 = (vec3(12., 11.3, 8.) - o) / dir, a = min(i0, i1), b = max(i0, i1); float t0 = max(max(a.x, a.y), max(a.z, 0.)), t1 = min(min(b.x, b.y), min(b.z, L)); if (t1 > t0) { const int N = ${Q.name === 'high' ? 18 : 12}; float st = (t1 - t0) / float(N), ph = .45 + 1.1 * hg(dot(dir, normalize(shS)), .55); for (int i = 0; i < N; i++) { vec3 p = o + dir * (t0 + (float(i) + j) * st); float w = shSpl(p); if (w > .01) { float du = .45 + 1.1 * textureLod(wnT, vec2(p.x + p.z * .6 + shT * .013, p.y * .7 - shT * .02) * .21, 1.).r; S += w * du * st; } } S *= shC * shK * ph * .034; } }
    else { const int N = ${Q.name === 'high' ? 12 : 8}; L = min(L, 24.); float st = L / float(N); for (int i = 0; i < N; i++) { vec3 p = eye + dir * ((float(i) + j) * st); if (p.x < wnA.x || p.x > wnA.z || p.z < wnA.y || p.z > wnA.w || p.y > wnB.x + wnB.y) continue; float s = 0.; for (int k = 0; k < ${Math.max(1, NW)}; k++) { float hw = wnW[k].w, hh = wnN[k].w; if (hw <= 0.) break; vec3 Nn = wnN[k].xyz, r = p - wnW[k].xyz; float dn = dot(r, Nn); if (dn < 0. || dn > 7.) continue; if (wnDv.w > .5 && (p.x - wnDv.x) * (wnW[k].x - wnDv.x) < 0.) continue;
          vec3 l = abs(Nn.y) > .5 ? Nn : normalize(Nn + vec3(shS.x * -.3, -.55 - .25 * max(shS.y, 0.), shS.z * -.3)); vec3 q = r - l * (dn / max(dot(l, Nn), .2)); vec3 T = abs(Nn.y) > .5 ? vec3(1., 0., 0.) : vec3(Nn.z, 0., -Nn.x), B = cross(Nn, T); float x = dot(q, T), y = dot(q, B), sf = .03 + dn * .05; float m = smoothstep(sf, -sf, abs(x) - hw) * smoothstep(sf, -sf, abs(y) - hh) * (hw < 1. ? smoothstep(.0, .02 + sf * .7, abs(x)) : 1.); s += m * exp(-dn * .42) * min(1., .75 / max(hw, .3)) * min(1., 1.2 / hh); }
        if (s > .005) { float du = .3 + 1.5 * pow(textureLod(wnT, vec2(p.x + p.z * .7 + shT * .011, p.y * .8 - shT * .014) * .33, 1.).r, 1.6); S += s * du * st; } } S *= shC * shK * .026; }
    gl_FragColor = vec4(min(S, vec3(4.)), 1.); }`;
let M = null; const make = () => new THREE.ShaderMaterial({ uniforms: Object.assign({ tZ: LU_TZ, res: SH.res, nf: SH.nf, proj: SH.proj, wnT: WU.wnT, wnA: WU.wnA, wnB: WU.wnB, wnDv: WU.wnDv, wnW: WU.wnW, wnN: WU.wnN }, SU, LU), depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + FS, defines: DEF });
let LU_TZ = { value: null }; const SH = { res: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() }, proj: { value: new THREE.Vector2() } };
// motes: a few hundred specks in the box round the eye, each bright only where a window's light falls on it
let MO = null; function motes() { const n = Q.name === 'high' ? 900 : 450, a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = Math.random(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const W = Math.max(1, NW);
  MO = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: Object.assign({ eye0: { value: new V3() }, wnA: WU.wnA, wnB: WU.wnB, wnW: WU.wnW, wnN: WU.wnN, wnT: WU.wnT }, SU), vertexShader: `${SPL} uniform vec3 eye0, shO; uniform float shT, shK, shM; uniform vec4 wnA, wnB, wnW[${W}], wnN[${W}]; varying float vA;
    void main(){ vec3 s = position, box = vec3(7., 4., 7.); vec3 p = s * box + vec3(sin(shT * .13 + s.y * 40.) * .5 + shT * .012, -shT * (.008 + .01 * s.x) + sin(shT * .21 + s.z * 31.) * .12, cos(shT * .11 + s.x * 37.) * .5); p = eye0 + mod(p - eye0 + box * .5, box) - box * .5; float w = 0.;
      if (shM > .5) w = shSpl(p - shO) * .9; else if (p.x > wnA.x && p.x < wnA.z && p.z > wnA.y && p.z < wnA.w) for (int k = 0; k < ${W}; k++) { float hw = wnW[k].w, hh = wnN[k].w; if (hw <= 0.) break; vec3 Nn = wnN[k].xyz, r = p - wnW[k].xyz; float dn = dot(r, Nn); if (dn < 0. || dn > 6.) continue; vec3 l = abs(Nn.y) > .5 ? Nn : normalize(Nn + vec3(shS.x * -.3, -.55 - .25 * max(shS.y, 0.), shS.z * -.3)), q = r - l * (dn / max(dot(l, Nn), .2)), T = abs(Nn.y) > .5 ? vec3(1., 0., 0.) : vec3(Nn.z, 0., -Nn.x), B = cross(Nn, T); w += smoothstep(.12, -.12, abs(dot(q, T)) - hw) * smoothstep(.12, -.12, abs(dot(q, B)) - hh) * exp(-dn * .3); }
      vec4 mv = viewMatrix * vec4(p, 1.); vA = min(w, 1.5) * shK * smoothstep(.35, .9, -mv.z) * smoothstep(3.6, 2.2, length(p - eye0)) * (.35 + .65 * fract(s.x * 91.7)) * (.6 + .4 * sin(shT * (1. + s.y * 2.) + s.z * 60.)); gl_PointSize = clamp((2.2 + 2. * fract(s.z * 77.)) * 1.9 / -mv.z, 1., 4.); gl_Position = projectionMatrix * mv; if (vA < .004) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: 'uniform vec3 shC; varying float vA; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(shC * vA * .8 * smoothstep(.5, .1, r), 1.); }' })); MO.frustumCulled = false; MO.renderOrder = 7; MO.visible = false; scene.add(MO); }
const SF = { on: 0, mall: null, jt: 3, jv: [0, 0, 0, 0] };
// mall: { in, x, y, z } while the walker is where the skylight can be seen (src/island/mall.js), or null
function shaftsFrame(dt) { if (!Q.taa) return; if (!M) { M = make(); motes(); } const day = Math.max(0, 1 - skyInfo.night), ml = SF.mall, near = IND.near && G.indoor && IND.near.d < 0.1 && IND.near.r.wins.length; const f = skyInfo.fog, want = (ml || near) ? day * (0.75 + 0.5 * wx.fog) * (ml ? 1 - 0.3 * wx.rain : 1) : 0; SF.on += (want - SF.on) * Math.min(1, dt * 2.5);
  SU.shM.value = ml ? 1 : 0; if (ml) SU.shO.value.set(ml.x, ml.y, ml.z); const l = Math.max(0.05, (f.r + f.g + f.b) / 3); SU.shC.value.setRGB(f.r / l * 0.97, f.g / l, f.b / l * 1.02).multiplyScalar(Math.min(1.4, l * 2.6)); SU.shK.value = SF.on;
  // the way the day comes: from the sun when it is up, though it is behind cloud; else from overhead
  const s = SU.shS.value, up = sunDir.y > 0.12; s.set(up ? sunDir.x * 0.75 : 0.18, up ? Math.max(0.55, sunDir.y) : 1, up ? sunDir.z * 0.75 : 0.12).normalize();
  // on the roof: a slow slide, and every few seconds something is moved by the wind and settles
  if (ml) { SF.jt -= dt; if (SF.jt < 0) { SF.jt = 1.5 + Math.random() * (7 - 5 * Math.min(1, U.wind.value)); const k = 0.05 + 0.22 * U.wind.value; SF.jv = SF.jv.map(() => (Math.random() - 0.5) * k); } const J = SU.shJ.value, w = U.wind.value, t = U.time.value; J.x += SF.jv[0] * dt; J.y += SF.jv[1] * dt; J.z += SF.jv[2] * dt; J.w += SF.jv[3] * dt; for (let i = 0; i < 4; i++) SF.jv[i] *= Math.exp(-dt * 2.2); J.z += Math.sin(t * 5.3) * 0.0011 * w; J.w += Math.sin(t * 3.7 + 1) * 0.0009 * w; }
  const on = SF.on > 0.01; hook.vol = on ? M : hook.volOut || null; /* volOut: another place's own air (src/numb/mist.js) */ if (hook.vol && !on) LU_TZ.value = hook.tz; MO.visible = on; if (on) { LU_TZ.value = hook.tz; M.uniforms.tZ.value = hook.tz; MO.material.uniforms.eye0.value.set(P.x, P.y + 1.6, P.z); } }
export { SF as SHAFTS, SU as SHU, SPL, shaftsFrame, SH, LU_TZ };
