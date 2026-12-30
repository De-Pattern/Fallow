// After the world is drawn: contact shadow in the creases (from depth), bloom, shafts from the sun through the fog,
// a shallow focus when something is held close, the wrong air near the growth, then the 0.1 grade, vignette and grain. On the island, faintly, the tape (gk: src/island/grade.js).
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { renderer, camera, sun } from '../world/gfx.js';
import { usher } from '../world/usher.js';
import { LOFI } from './lofi.js';
import { MIR, mirrorFrame } from './mirror.js';
import { OPTICS } from '../world/optics.js';
import { LU, AO_FS, MIST_FS, LIGHT_FS, TAA_FS, DEF, JIT, LAND } from './lightpass.js';

const HF = THREE.HalfFloatType, LIN = THREE.LinearFilter;
const mk = (type, depth, samples) => { const t = new THREE.WebGLRenderTarget(4, 4, { minFilter: LIN, magFilter: LIN, type: type || HF, depthBuffer: !!depth, samples: samples || 0 }); if (depth) { t.depthTexture = new THREE.DepthTexture(4, 4); t.depthTexture.type = THREE.UnsignedIntType; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; } return t; };
const rt = mk(HF, 1, Q.msaa), rtH = mk(), rtAO = mk(THREE.UnsignedByteType), rtSh = mk(), NB = Q.bloom, dn = [], up = []; for (let i = 0; i < NB; i++) { dn.push(mk()); up.push(mk()); }
const NEW = !!Q.taa, rtL = NEW ? mk() : null, rtM = NEW ? mk() : null, rtT = NEW ? [mk(), mk()] : null; let ti = 0;
const pscene = new THREE.Scene(), pcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; pscene.add(quad);
// pre: what is done just before the world is drawn each time (the tape's strength and the island's fog, src/island/grade.js); vol: drawn instead of the mist while the eye is in a room whose own air is lit (src/game/shafts.js); n: passes drawn; comp: for a test, the last pass drawn with another material
const G_NOMIR = { v: 0 };
const hook = { mir: G_NOMIR, vol: null, pre: null, n: 0, comp: null };
const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const COMMON = `varying vec2 v; uniform vec2 res, nf, proj; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float lin(float d){ float z = d * 2. - 1.; return 2. * nf.x * nf.y / (nf.y + nf.x - z * (nf.y - nf.x)); }`;
hook.tz = rt.depthTexture; const shared = { res: { value: new THREE.Vector2(1, 1) }, nf: { value: new THREE.Vector2(0.06, 900) }, proj: { value: new THREE.Vector2(1, 1) } };
const pass = (fs, un) => new THREE.ShaderMaterial({ uniforms: Object.assign(un, shared), depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: COMMON + fs });
const draw = (mat, target) => { hook.n++; quad.material = mat; renderer.setRenderTarget(target); renderer.render(pscene, pcam); };

const aoM = pass(`uniform sampler2D tZ; vec3 vp(vec2 u){ float z = lin(texture2D(tZ, u).r); return vec3((u * 2. - 1.) * proj * z, z); }
  void main(){ vec3 p = vp(v); if (p.z > 90.) { gl_FragColor = vec4(1.); return; } vec3 n = normalize(cross(dFdx(p), dFdy(p))); if (n.z > 0.) n = -n; float a0 = h(gl_FragCoord.xy) * 6.2832, occ = 0., rad = .5 + p.z * .02;
    for (int i = 0; i < 8; i++) { float a = a0 + float(i) * 2.399, r = rad * (float(i) + .6) / 8.; vec3 q = vp(v + vec2(cos(a), sin(a)) * r / (p.z * proj) * .5), d = q - p; float dl = length(d); occ += max(0., dot(n, d) / (dl + 1e-3) - .15) * smoothstep(rad * 1.8, rad * .4, dl); }
    gl_FragColor = vec4(vec3(clamp(1. - occ / 8. * 2.1, 0., 1.)), 1.); }`, { tZ: { value: rt.depthTexture } });
const dfs = m => { m.defines = DEF; return m; }, SEEN = { tD: { value: rt.texture }, tZ: { value: rt.depthTexture } };   // SEEN: what the lens looks at: the world as drawn, or (NEW) after light and time have been at it
const gtaoM = NEW && dfs(pass(AO_FS, Object.assign({ tZ: SEEN.tZ }, LU))), mistM = NEW && dfs(pass(MIST_FS, Object.assign({ tZ: SEEN.tZ, hT: LAND.hT, hAt: LAND.hAt }, LU))), LL = { aoAmt: { value: 0.92 }, mistOn: { value: 0 }, mirAmt: LU.reflect };
const lightM = NEW && dfs(pass(LIGHT_FS, Object.assign({ tD: { value: rt.texture }, tZ: SEEN.tZ, tAO: { value: rtAO.texture }, tM: { value: rtM.texture } }, LL, LU, MIR.u))), taaM = NEW && pass(TAA_FS, Object.assign({ tD: { value: rtL.texture }, tZ: SEEN.tZ, tP: { value: null } }, LU));
const halfM = pass('uniform sampler2D tD; void main(){ vec2 e = 1. / res; gl_FragColor = vec4((texture2D(tD, v + e * vec2(-.5, -.5)).rgb + texture2D(tD, v + e * vec2(.5, -.5)).rgb + texture2D(tD, v + e * vec2(-.5, .5)).rgb + texture2D(tD, v + e * vec2(.5, .5)).rgb) * .25, 1.); }', { tD: SEEN.tD });
const brightM = pass(`uniform sampler2D tD; uniform float thr; vec3 B(vec2 u){ vec3 c = min(texture2D(tD, u).rgb, vec3(12.)); float l = dot(c, vec3(.3, .59, .11)), k = max(l - thr * .8, 0.), q = min(k, thr * .6); c *= max(q * q / (thr * 1.2), l - thr * 1.1) / max(l, 1e-4); return c / (1. + max(max(c.r, c.g), c.b) * .22); }   // what is brighter than the paper, with a soft knee; one dot that burns is held back so that it does not flicker
  void main(){ vec2 e = 2. / res; gl_FragColor = vec4((B(v + e * vec2(-1., -1.)) + B(v + e * vec2(1., -1.)) + B(v + e * vec2(-1., 1.)) + B(v + e * vec2(1., 1.))) * .25, 1.); }`, { tD: SEEN.tD, thr: { value: 1.05 } });
const downM = pass('uniform sampler2D tD; uniform vec2 px; void main(){ gl_FragColor = vec4((texture2D(tD, v + px * vec2(-1., -1.)).rgb + texture2D(tD, v + px * vec2(1., -1.)).rgb + texture2D(tD, v + px * vec2(-1., 1.)).rgb + texture2D(tD, v + px * vec2(1., 1.)).rgb) * .25, 1.); }', { tD: { value: null }, px: { value: new THREE.Vector2() } });
const upM = pass(`uniform sampler2D tD, tA; uniform vec2 px; void main(){ vec3 s = texture2D(tD, v).rgb * 4.; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708; s += texture2D(tD, v + px * vec2(cos(a), sin(a)) * 2.).rgb * 2. + texture2D(tD, v + px * vec2(cos(a + .7854), sin(a + .7854)) * 2.8).rgb; } gl_FragColor = vec4(s / 16. + texture2D(tA, v).rgb, 1.); }`, { tD: { value: null }, tA: { value: null }, px: { value: new THREE.Vector2() } });
const shaftM = pass(`uniform sampler2D tZ; uniform vec2 sunUV; uniform vec3 col; uniform float amt;
  void main(){ vec2 d = sunUV - v; float n = 0.; vec2 st = d / 28.; vec2 u = v + st * h(gl_FragCoord.xy); for (int i = 0; i < 28; i++) { float open = step(.999999, texture2D(tZ, clamp(u, 0., 1.)).r); float fall = exp(-length((sunUV - u) * vec2(res.x / res.y, 1.)) * 2.6); n += open * fall; u += st; }
    float a = n / 28.; gl_FragColor = vec4(col * a * amt * exp(-length(d * vec2(res.x / res.y, 1.)) * .9), 1.); }`, { tZ: { value: rt.depthTexture }, sunUV: { value: new THREE.Vector2(0.5, 0.8) }, col: { value: new THREE.Color(1, 0.9, 0.75) }, amt: { value: 0 } });
const pu = { sharp: { value: NEW ? 0.55 : 0.12 }, grain: { value: NEW ? 0.022 : 0.036 }, tD: SEEN.tD, tZ: { value: rt.depthTexture }, tAO: { value: rtAO.texture }, tB: { value: up[0].texture }, tSh: { value: rtSh.texture }, tH: { value: rtH.texture }, time: { value: 0 }, shimmer: { value: 0 }, trip: { value: 0 }, tripR: { value: 0 }, tripO: { value: new THREE.Vector3() }, camW: { value: new THREE.Matrix4() }, tanV: shared.proj, wet: { value: 0 }, flash: { value: 0 }, expo: { value: 0.8 }, aoAmt: { value: Q.ao && !NEW ? 0.85 : 0 }, bloomAmt: { value: 0.16 }, dofAmt: { value: 0 }, focus: { value: 0.6 }, shOn: { value: 0 }, haze: { value: 0 }, hazeD: { value: 0 }, deep: { value: 0 }, numb: { value: 0 }, veil: { value: 0 }, gk: { value: 0 }, gdx: { value: 0 }, gsk: { value: -1 }, gGr: { value: 1 }, gio: { value: 0 }, gf: { value: 0 }, gw: { value: [0, 0, 1, 0, 0, 0] } };
// the last pass. Its source holds the tape's lines between '// tape>' and '// <tape': without them it is the pass as it always was, drawn wherever the tape is 0; with them it is
// a second program, drawn only on and near the island (the tape's loops change how a graphics card compiles even the lines they do not touch, so the country never runs them at all)
const stripTape = t => t.replace(/\n\/\/ tape>[\s\S]*?\n\/\/ <tape/g, '');
const FS = `uniform sampler2D tD, tZ, tAO, tB, tSh, tH; uniform float time, shimmer, wet, flash, expo, aoAmt, bloomAmt, dofAmt, focus, shOn, haze, hazeD, deep, numb, veil, sharp, grain, trip, tripR; uniform vec3 tripO; uniform mat4 camW; uniform vec2 tanV;
// tape>
  uniform float gk, gdx, gsk, gGr, gio, gf, gw[6];
// <tape
  // the film: ACES as Hill fitted it (the reference transform and the screen's in one). Highlights roll off into white, strong colours give way toward it, and the dark keeps its depth
  vec3 film(vec3 c){ c = vec3(dot(c, vec3(.59719, .35458, .04823)), dot(c, vec3(.07600, .90834, .01566)), dot(c, vec3(.02840, .13383, .83777))); vec3 a = c * (c + .0245786) - .000090537, b = c * (.983729 * c + .4329510) + .238081; c = a / b; return clamp(vec3(dot(c, vec3(1.60475, -.53108, -.07367)), dot(c, vec3(-.10208, 1.10813, -.00605)), dot(c, vec3(-.00327, -.07276, 1.07602))), 0., 1.); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  vec3 raw(vec2 u){ return min(texture2D(tD, u).rgb, vec3(16.)); }
  void main(){ vec2 uv = v; vec2 asp = vec2(res.x / res.y, 1.);
    // the wrong air: the picture is seen through something that bends it, slowly
    vec2 bend = vec2(0.); if (shimmer > .002) { vec2 q = uv * asp * 3.2; float t = time * .07; bend = vec2(n2(q + vec2(.11, 0.) + t) - n2(q - vec2(.11, 0.) + t), n2(q + vec2(0., .11) - t) - n2(q - vec2(0., .11) - t)); bend += .35 * vec2(sin(uv.y * 21. + time * .9) + .4 * sin(uv.y * 57. - time * 1.4), cos(uv.x * 17. - time * .8)) * .1; uv += bend * shimmer * .022; }
    // the growth has been touched: the picture breathes, slowly, out of its middle
    if (trip > .002) { vec2 q = uv - .5; uv = .5 + q * (1. - trip * (.028 + .024 * sin(time * .52 - dot(q, q) * 7.))); }
    // the dream: the whole picture leaning slowly, three pixels in a thousand at most. Under water: more, and quicker
    if (hazeD > .001) uv += vec2(sin(uv.y * 5.3 + time * .55) + .5 * sin(uv.y * 11. - time * .37), cos(uv.x * 4.1 - time * .43) + .5 * cos(uv.x * 9. + time * .29)) * hazeD * .0019;
    if (deep > .001) uv += vec2(sin(uv.y * 14. + time * 1.1), cos(uv.x * 11. - time * .9)) * deep * .0032;
    vec2 c = uv - .5; float r2 = dot(c, c), ab = .0003 + shimmer * .006 + r2 * .0013 + hazeD * .0028 + deep * .002; vec2 pr = c * ab + bend * shimmer * .004;
    vec3 col = vec3(raw(uv + pr).r, raw(uv).g, raw(uv - pr).b); float z = lin(texture2D(tZ, uv).r);
// tape>
    // the tape, on the island only: the picture's place wanders a fraction of a pixel, the light resampled by a windowed sinc so that it stays sharp, one faint skewed band now and then;
    // the colour, as a ratio to the light, smeared about 4 px (at 1080 lines) and laid 1 px to the right, from the same six samples (three tenths of the sharp colour is kept: the lens's own fringes); saturated reds and oranges smear further right still.
    // Not on low (GT 0): there only colour, blacks and grain
    #if GT
    if (gk > .001) { vec3 W3 = vec3(.3, .59, .11); float s = res.y / 1080., sk = gsk < 0. ? 0. : exp(-pow((uv.y - gsk) * res.y / (6. * s + 2.), 2.)) * .9, ox = (gdx + sk) * gk, hw = 2. * s + .6;
      float px = floor(gl_FragCoord.x) + ox, ix = sk > .001 ? floor(px) : floor(gl_FragCoord.x) + gio, f = sk > .001 ? px - ix : gf, Y = 0., ws = 0., wc = 0.; vec3 cb = vec3(0.);
      // the sinc's weights are the same for every pixel (the drift is), and are worked out once a frame (gw, for the whole pixels gio and the fraction gf); in the skewed band a plain tent does
      for (int i = -2; i <= 3; i++) { vec3 q = raw(vec2((ix + float(i) + .5) / res.x, uv.y)); float d = float(i) - f, w = sk > .001 ? max(0., 1. - abs(d)) : gw[i + 2], c = max(0., 1. - abs(d + s) / hw);
        Y += w * dot(q, W3); ws += w; cb += q * c; wc += c; } Y /= ws; cb /= max(wc, 1e-4);
      vec3 bl = vec3(0.); for (int i = 1; i < 3; i++) { vec3 q = min(raw(vec2((ix - float(i) * 2. - 1. + .5) / res.x, uv.y)), vec3(1.5)); float m = smoothstep(.25, .75, (q.r - q.b) / (q.r + .04)) * smoothstep(.02, .3, q.r); bl += q * m * (1.3 - .4 * float(i)); }
      float Y0 = max(dot(col, W3), 1e-4), Yn = max(Y0 + Y - dot(raw(uv), W3), 0.); col = Yn * mix(col / Y0, cb / max(dot(cb, W3), 1e-4), .7 * gk * smoothstep(0., .004, dot(cb, W3))) + bl * .05 * gk; }
    #endif
// <tape
    // what the laying of frame on frame softens is given back, never past what the neighbours hold
    if (sharp > .001) { vec2 e = 1. / res; vec3 a = raw(uv + vec2(e.x, 0.)), b = raw(uv - vec2(e.x, 0.)), c1 = raw(uv + vec2(0., e.y)), d = raw(uv - vec2(0., e.y)), mn = min(col, min(min(a, b), min(c1, d))), mx = max(col, max(max(a, b), max(c1, d))); col = clamp(col + (col - (a + b + c1 + d) * .25) * sharp, mn * .88, mx * 1.08); }
    if (dofAmt > .001) { float coc = clamp(abs(1. / focus - 1. / z) * dofAmt, 0., 1.); vec3 b = vec3(0.); float a0 = h(gl_FragCoord.xy) * 6.28; for (int i = 0; i < 8; i++) { float a = a0 + float(i) * .7854; b += texture2D(tH, uv + vec2(cos(a), sin(a)) / asp * coc * (.006 + .006 * mod(float(i), 2.))).rgb; } col = mix(col, b / 8., smoothstep(.04, .5, coc)); }
    if (aoAmt > 0.) { vec2 e = 2. / res; float ao = (texture2D(tAO, uv + e * vec2(-1., -.5)).r + texture2D(tAO, uv + e * vec2(1., .5)).r + texture2D(tAO, uv + e * vec2(-.5, 1.)).r + texture2D(tAO, uv + e * vec2(.5, -1.)).r) * .25; col *= mix(1., ao, aoAmt * exp(-z * .025)); }
    // a second, fainter world laid a little to one side
    if (shimmer > .002) { vec3 g = raw(uv + vec2(.016, -.007) + bend * .02); col = mix(col, max(col, g * vec3(.9, 1.05, 1.1)), shimmer * .2); }
    // and its threads run out from where it was touched, over the ground and up whatever stands on it: they lie in the country, not on the glass, and pulses travel out along them
    if (trip > .002 && z < 90.) { vec3 w = (camW * vec4((uv * 2. - 1.) * tanV * z, -z, 1.)).xyz; float D = length(w - tripO), on = trip * smoothstep(tripR, tripR - 5., D) * exp(-z * .035);
      if (on > .003) { vec2 q = vec2(w.x + w.y * .62, w.z - w.y * .47); q += 1.1 * vec2(n2(q * .45 + 3.), n2(q * .45 + 17.)); float px = z * tanV.y * 2. / res.y, th = 0., s = .9, a = 1.;
        for (int i = 0; i < 4; i++) { float r = abs(n2(q * s + float(i) * 19.7) - .5), k = .022 + s * px * 1.6; th += a * (1. - smoothstep(0., k, r)) * min(1., .022 / k * 1.6); s *= 2.1; a *= .62; }
        float pu1 = pow(.5 + .5 * sin(D * 2.1 - time * 2.6 + 5. * n2(q * .3)), 6.); vec3 rb = .5 + .5 * cos(6.283 * (D * .06 - time * .05 + n2(q * .7) * .6 + vec3(0., .33, .67)));
        col = mix(col, col * (1. - .35 * on), min(1., th)); col += min(th, 1.4) * on * mix(vec3(.17, .16, .125), rb * .42, .35 + .5 * pu1) * (.45 + 1.5 * pu1); } }
    if (haze > .001) { float hz = haze * (1. - exp(-z * .16)); col = mix(col, vec3(1.1, .86, .58) * (.34 + .8 * dot(col, vec3(.33))), clamp(hz * .78, 0., .96)); col += texture2D(tB, uv).rgb * min(haze, 1.) * .8; }
    if (deep > .001) { col = mix(col, col * vec3(.5, .95, 1.08), deep * .75); col += texture2D(tB, uv).rgb * deep * .7; }
    col += texture2D(tB, uv).rgb * bloomAmt + texture2D(tSh, uv).rgb * shOn; col *= 1. - veil;
    col = max(col, 0.) * expo * 2.6; { vec3 f = film(col); float lu = dot(col, vec3(.2126, .7152, .0722)), fl = film(vec3(lu)).g; vec3 k = col * fl / max(lu, 1e-4); f = mix(f, k / max(1., max(k.r, max(k.g, k.b))), .45); col = pow(f, vec3(.4545)); }
    float l = dot(col, vec3(.3, .59, .11));
    if (shimmer > .002) { float edge = clamp(length(vec2(dFdx(l), dFdy(l))) * res.y * .02, 0., 1.); vec3 rb = .5 + .5 * cos(6.283 * (uv.x * 1.3 + uv.y * .8 + l * 2. + dot(bend, vec2(3.)) + time * .04 + vec3(0., .33, .67))); col += shimmer * rb * (.035 * smoothstep(.15, .8, l) + .1 * edge * edge); }
    col = mix(vec3(l), col, 1.04) * vec3(.975, 1., .99); col = mix(col, col * col * (3. - 2. * col), .2);
// tape>
    // the tape's colour, as remembered: blacks lifted a little toward a cool brown-violet (a dark colour carried up with them, mostly, so the shade is not greyed), whites rolled off early, warm orange-pink in the light and violet in the shade, greens yellowed and dulled, and all of it a few percent less colour than before (the factor above 1 only gives back part of what the warming of a blue-grey fog and the lift take)
    float TG = (h(uv * res + fract(time) * 91.) - .5) * .05;
    if (gk > .001) { float L = dot(col, vec3(.3, .59, .11)), hiL = smoothstep(.42, .95, L), loL = 1. - smoothstep(.04, .42, L), gm = clamp((col.g - max(col.r, col.b)) * 5., 0., 1.); vec3 t = col;
      t += vec3(.008, .0025, -.0055) * hiL + vec3(.001, -.0025, .0055) * loL; t += vec3(.012, -.004, -.006) * gm; t = mix(vec3(dot(t, vec3(.3, .59, .11))), t, GT > 0 ? 1.04 : 1.03); vec3 hi = max(t - .76, 0.); t -= hi * hi * .9;
      float lf = pow(1. - clamp(L, 0., 1.), 4.), tl = dot(t, vec3(.3, .59, .11)); t += vec3(.031, .026, .031) * lf + (t - tl) * (.028 * lf / max(tl, .04)) * .7; col = mix(col, t, gk);
      // its grain, in place of the country's: finer and softer, streaked along the line, a little more in the dark, new every frame
      float fy = floor(gl_FragCoord.y), xs = gl_FragCoord.x / 2.6, xi = floor(xs), xf = smoothstep(0., 1., xs - xi), tt = fract(time * 7.13) * 113.;
      float tg = (mix(h(vec2(xi, fy) + tt), h(vec2(xi + 1., fy) + tt), xf) - .5) * (.02 + .016 * (1. - smoothstep(.05, .6, L))); TG = mix(TG, tg, gk) * gGr; }
// <tape
    // the Numb: old film. One hue, a deep teal grey, with only a trace of what colour there was; blacks that are soft and never quite black; and grain that is fine, clumped and always moving, most of it in the middle greys. No light spills and nothing shakes
    if (numb > .001) { float L = dot(col, vec3(.3, .59, .11)), s = L * L * (3. - 2. * L); vec3 t = mix(vec3(L), col, .30) * mix(vec3(.78, 1.05, 1.07), vec3(1., 1.02, 1.), smoothstep(.0, .75, L)); t = mix(t, t * (.55 + .9 * s + .35 * smoothstep(0., .5, L)), .35); t = t * .955 + vec3(.0155, .0235, .0245); vec2 gp = gl_FragCoord.xy * (900. / max(res.y, 700.)); float fr = floor(time * 24.), g = 0.; vec2 o1 = vec2(h(vec2(fr, 1.7)), h(vec2(fr, 9.2))) * 400.;
      g = (n2(gp * .78 + o1) - .5) * 1.15 + (n2(gp * .37 + o1.yx) - .5) * .55 + (h(gp + o1) - .5) * .35; t += g * numb * (.030 + .062 * smoothstep(.0, .22, L) * (1. - .75 * smoothstep(.3, .9, L))); col = mix(col, t, numb); }
    col *= 1. - r2 * .8; col += (h(uv * res + fract(time) * 91.) - .5) * grain * (1.35 - l); col += flash * .25; gl_FragColor = vec4(col, 1.); }`, compM = pass(LOFI.fs(stripTape(FS)), pu), tapeM = pass(LOFI.fs(FS).replace('col += (h(uv * res + fract(time) * 91.) - .5) * grain * (1.35 - l);', 'col += TG;'), pu); tapeM.defines = { GT: Q.name === 'low' ? 0 : 1 };

// a close view may ask for a sharper picture than the country gets; 0 gives back what the quality says
let usual = 0; function sharpen(pr) { if (LOFI.on) return; if (!usual) usual = renderer.getPixelRatio(); const want = pr ? Math.max(usual, pr) : usual; if (Math.abs(renderer.getPixelRatio() - want) < 0.01) return; renderer.setPixelRatio(want); resize(); }
function resize() { const w = innerWidth, hgt = innerHeight; renderer.setSize(w, hgt); const pr = renderer.getPixelRatio(); let W = Math.max(8, Math.floor(w * pr)), H = Math.max(8, Math.floor(hgt * pr)); if (LOFI.on) { LOFI.size(W, H); [W, H] = LOFI.world(W, H); } rt.setSize(W, H); rtH.setSize(W >> 1, H >> 1); rtAO.setSize(W >> 1, H >> 1); if (NEW) { rtL.setSize(W, H); rtM.setSize(W >> 1, H >> 1); rtT[0].setSize(W, H); rtT[1].setSize(W, H); LU.reset.value = 1; } rtSh.setSize(W >> 2, H >> 2); for (let i = 0; i < NB; i++) { dn[i].setSize(Math.max(2, W >> (i + 2)), Math.max(2, H >> (i + 2))); up[i].setSize(Math.max(2, W >> (i + 2)), Math.max(2, H >> (i + 2))); }
  camera.aspect = w / hgt; camera.updateProjectionMatrix(); shared.proj.value.set(Math.tan(camera.fov * Math.PI / 360) * camera.aspect, Math.tan(camera.fov * Math.PI / 360)); shared.nf.value.set(camera.near, camera.far); } addEventListener('resize', resize); resize();

const _s = new THREE.Vector3();
// sh: { dir (unit, toward the sun), amt, col } or null
// for a test: the last pass alone drawn again, with the pass the tape uses or the plain one, onto what was drawn last
hook.again = tape => draw(tape ? tapeM : compM, null);
let warm = 0;
// Every material's program is given to the driver at once, before the first picture, and it makes them side by side on all the processors it has. Asked for one at a time, as each thing was first drawn, they were made one after another and that was most of the wait.
const PRE = { st: 0, t: 0, n: 0 }; hook.made = PRE;
// The first picture sends the whole country to the graphics chip at once: every shape, picture and shader it has not met. A small Mac gives up on so long an order and takes the picture away. So behind
// the title the country is drawn a part at a time, by layer (hiding a thing with a lamp in it would rebuild every material), and the next part waits until the chip says it has done the last
// (a chip that has done a part in a tenth of a second is given two at the next, then four)
const PART = { q: null, n: 0, k: 1, t0: 0, of: 0, f: null, t: 0, keep: [] };
function parts(scene, cam) { const gl = renderer.getContext(); if (PART.f) { const w = gl.clientWaitSync(PART.f, 0, 0); if (w === gl.TIMEOUT_EXPIRED && performance.now() - PART.t < 5000) return false; gl.deleteSync(PART.f); PART.f = null; const ms = performance.now() - PART.t0; PART.k = ms < 130 ? Math.min(8, PART.k * 2) : ms > 300 ? Math.max(1, PART.k >> 1) : PART.k; }
  if (!PART.q) { PART.q = []; let b = [], tri = 0; scene.traverseVisible(o => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.geometry) return; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) / 3 * (o.isInstancedMesh ? o.count : 1); if (b.length && (tri + n > 350000 || b.length >= 60)) { PART.q.push(b); b = []; tri = 0; } b.push(o); tri += n; }); if (b.length) PART.q.push(b); PART.of = PART.q.length; }
  if (!PART.q.length) return true; const now = PART.q.splice(0, Q.phone ? 1 : PART.k).flat(), on = new Set(now); PART.t0 = performance.now(); const K = PART.keep, sh = renderer.shadowMap, nu = sh.needsUpdate, was = renderer.getRenderTarget(); K.length = 0; scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && !on.has(o)) { K.push(o, o.layers.mask); o.layers.mask = 0; } });
  sh.needsUpdate = true; scene.updateMatrixWorld(); renderer.setRenderTarget(rt); try { renderer.render(scene, cam); } finally { for (let i = 0; i < K.length; i += 2) K[i].layers.mask = K[i + 1]; K.length = 0; renderer.setRenderTarget(was); sh.needsUpdate = nu; } PART.n++; PART.f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); PART.t = performance.now(); gl.flush(); return false; }
function premake(scene, cam) { if (PRE.st === 2) return true; if (PRE.st === 1.5) { if (renderer.getContext().isContextLost()) return false; if (parts(scene, cam)) { PRE.st = 2; PRE.parts = PART.of; PRE.ms = Math.round(performance.now() - PRE.t); } return false; } if (!scene.environment) return false; /* nothing is drawn before the sky has given its light: drawn without it, every material's program was built one after another with the page standing still, a minute and more of it, and all of them thrown away when the light came a frame later */ if (PRE.st === 0) { PRE.st = 1; PRE.t = performance.now(); renderer.debug.checkShaderErrors = /[?&]shaders\b/.test(location.search); const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); const end = () => { if (PRE.st === 1) { PRE.st = 1.5; PRE.mk = Math.round(performance.now() - PRE.t); } }, again = () => { if (PRE.st !== 1) return; const n = renderer.info.programs.length, was = renderer.getRenderTarget(); let pr; renderer.setRenderTarget(rt); try { pr = renderer.compileAsync(scene, cam); } catch (e) { pr = null; } renderer.setRenderTarget(was); PRE.late = renderer.info.programs.length - n; if (pr && PRE.late > 0 && (PRE.more = (PRE.more || 0) + 1) < 6) pr.then(again, again); /* models go on arriving meanwhile: looked at again until nothing is new */ else end(); }, done = () => { if (PRE.st === 1) again(); }; try { renderer.compileAsync(scene, cam).then(done, done); PRE.n = renderer.info.programs.length; } catch (e) { end(); } renderer.setRenderTarget(old); setTimeout(end, 60000); } return false; }
function render(scene, cam, sh) { if (!premake(scene, cam)) return; if (pu.trip.value > 0) pu.camW.value.copy(cam.matrixWorld); if (!warm) { warm = 1; quad.material = tapeM; renderer.compile(pscene, pcam); } if (hook.pre) hook.pre(scene, cam); scene.updateMatrixWorld(); /* once a frame, whatever is drawn how often: the scene itself no longer asks for it (gfx.js) */ usher(scene, cam, rt); if (NEW && !G_NOMIR.v) mirrorFrame(scene, cam, rt.width, rt.height); const W = rt.width, H = rt.height; shared.res.value.set(W, H);
  if (!NEW) { renderer.setRenderTarget(rt); renderer.render(scene, cam); if (Q.ao) draw(aoM, rtAO); }
  else { cam.updateMatrixWorld(); const pe = cam.projectionMatrix.elements, p8 = pe[8], p9 = pe[9], f = LU.frame.value = (LU.frame.value + 1) % 4096, j = JIT[f % 16];
    LU.pVP.value.copy(LU.cVP.value); LU.cVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); LU.eye.value.setFromMatrixPosition(cam.matrixWorld);
    pe[8] += j[0] * 2 / W; pe[9] += j[1] * 2 / H; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); LU.VP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); LU.iVP.value.copy(LU.VP.value).invert();
    renderer.setRenderTarget(rt); renderer.render(scene, cam); pe[8] = p8; pe[9] = p9; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    { const sm = sun.shadow.map; LU.tS.value = sm ? sm.depthTexture : null; LU.sM.value.copy(sun.shadow.matrix); LU.sunD.value.copy(sun.position).sub(sun.target.position).normalize(); const si = sun.intensity; LU.sunC.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(si); LU.sunK.value = sm ? si / (si + 2.4) : 0; }
    if (scene.fog) LU.fogC.value.copy(scene.fog.color); LL.mistOn.value = LU.mist.value > 0.004 || LU.fireI.value > 0.01 || LU.lampK.value > 0.0001 || hook.vol ? 1 : 0;
    draw(gtaoM, rtAO); if (LL.mistOn.value) draw(hook.vol || mistM, rtM); draw(lightM, rtL); taaM.uniforms.tP.value = rtT[ti].texture; ti = 1 - ti; draw(taaM, rtT[ti]); LU.reset.value = 0; SEEN.tD.value = rtT[ti].texture; }
  let on = 0; if (Q.shafts && sh && sh.amt > 0.01) { _s.copy(sh.dir).multiplyScalar(500).add(cam.position).project(cam); const front = _s.z < 1 && sh.dir.dot(cam.getWorldDirection(new THREE.Vector3())) > 0.05; if (front && Math.abs(_s.x) < 1.6 && Math.abs(_s.y) < 1.6) { shaftM.uniforms.sunUV.value.set(_s.x * 0.5 + 0.5, _s.y * 0.5 + 0.5); shaftM.uniforms.amt.value = (NEW ? 0.4 : 1) * sh.amt * (1 - Math.max(0, Math.max(Math.abs(_s.x), Math.abs(_s.y)) - 1) / 0.6); shaftM.uniforms.col.value.copy(sh.col); draw(shaftM, rtSh); on = 1; } } pu.shOn.value = on;
  if (Q.dof && pu.dofAmt.value > 0.001) draw(halfM, rtH);
  draw(brightM, dn[0]); for (let i = 1; i < NB; i++) { downM.uniforms.tD.value = dn[i - 1].texture; downM.uniforms.px.value.set(1 / dn[i - 1].width, 1 / dn[i - 1].height); draw(downM, dn[i]); }
  for (let i = NB - 1; i >= 0; i--) { upM.uniforms.tD.value = i === NB - 1 ? dn[i].texture : up[i + 1].texture; upM.uniforms.tA.value = i === NB - 1 ? dn[i].texture : dn[i].texture; upM.uniforms.px.value.set(1 / dn[i].width, 1 / dn[i].height); if (i === NB - 1) { downM.uniforms.tD.value = dn[i].texture; downM.uniforms.px.value.set(1 / dn[i].width, 1 / dn[i].height); draw(downM, up[i]); } else draw(upM, up[i]); }
  draw(hook.comp || (pu.gk.value > 0 ? tapeM : compM), null); }

// the lens was changed (a scene that narrows the view): what is worked out from depth has to know
const lens = () => shared.proj.value.set(Math.tan(camera.fov * Math.PI / 360) * camera.aspect, Math.tan(camera.fov * Math.PI / 360));
export { LL, LU, rt, pu, resize, sharpen, render, lens, hook, compM, tapeM, VS, stripTape };
