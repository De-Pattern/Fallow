// The air of the Numb (on machines that can: Q.taa). Along every look the mist is gone through step by step: it lies deep in the hollows, thins upward, moves in banks between the trees; the pale light from above
// falls through it, and behind every trunk and bough that stands in its way there is a darker shaft. Drawn in the place of the country's own mist (postfx.js: hook.vol, by way of game/shafts.js).
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { LU, DEF } from '../game/lightpass.js';
import { hook, VS } from '../game/postfx.js';
import { SH, LU_TZ } from '../game/shafts.js';
import { NUMB } from './plan.js';
const N = Q.name === 'high' ? 30 : 20;
const FS = `uniform sampler2D tZ, nH, tS; uniform mat4 iVP, sM; uniform vec3 eye, fogC, sunC, sunD, nAt; uniform float frame, gt, nWind, nBlow, nThick;
  vec3 wp(vec2 u, float d){ vec4 p = iVP * vec4(u * 2. - 1., d * 2. - 1., 1.); return p.xyz / p.w; } float ign(vec2 p){ return fract(52.9829189 * fract(dot(p + 5.588238 * mod(frame, 64.), vec2(.06711056, .00583715)))); }
  float hh(vec3 p){ p = fract(p * .3183099 + vec3(.1, .17, .13)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hh(i), hh(i + vec3(1, 0, 0)), f.x), mix(hh(i + vec3(0, 1, 0)), hh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hh(i + vec3(0, 0, 1)), hh(i + vec3(1, 0, 1)), f.x), mix(hh(i + vec3(0, 1, 1)), hh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float sunSee(vec3 p){ vec3 s = (sM * vec4(p, 1.)).xyz; if (s.x < .01 || s.x > .99 || s.y < .01 || s.y > .99 || s.z > 1.) return .55; return step(s.z - .0006, textureLod(tS, s.xy, 0.).r); }
  void main(){ float d = texture2D(tZ, v).r; vec3 P = wp(v, min(d, .99999)), dir = P - eye; float L = length(dir); dir /= max(L, 1e-3); L = min(L, 62.); float T = 1., prev = 0., j = ign(gl_FragCoord.xy), cg = dot(dir, sunD), ph = .30 + .70 * pow(max(.5 + .5 * cg, 0.), 3.); vec3 S = vec3(0.);
    for (int i = 0; i < ${N}; i++) { float f = (float(i) + j) / float(${N}), t = L * f * (.35 + .65 * f), st = t - prev; prev = t; vec3 q = eye + dir * t; float g = texture2D(nH, (q.xz - nAt.xy) / nAt.z + .5).r + ${NUMB.y.toFixed(1)}, h = max(q.y - g, 0.);
      vec3 m = q * vec3(.11, .30, .11) + vec3(nBlow * .10, -nBlow * .012, nBlow * .07); float n = ns(m) * .6 + ns(m * 2.7 + 9.) * .28 + ns(m * 6.3 + 3.) * .12, bank = smoothstep(.34, .72, n);
      float den = nThick * (.0055 + .050 * bank * exp(-h * .62) + .020 * bank * exp(-h * .16) + .006 * nWind * n) * smoothstep(.2, 5., t); float see = sunSee(q);
      S += (fogC * (.80 + .35 * bank) + sunC * ph * see * .125) * den * st * T; T *= exp(-den * st); if (T < .02) break; }
    gl_FragColor = vec4(min(S, vec3(4.)), T); }`;
let M = null; function mist(NU, on) { if (!Q.taa) return false; if (!on) { hook.volOut = null; return false; } if (!M) M = new THREE.ShaderMaterial({ uniforms: Object.assign({ tZ: LU_TZ, res: SH.res, nf: SH.nf, proj: SH.proj, nThick: MT }, LU, NU), depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + FS, defines: DEF }); LU_TZ.value = hook.tz; hook.volOut = M; return true; }
const MT = { value: 1 };
export { mist, MT };
