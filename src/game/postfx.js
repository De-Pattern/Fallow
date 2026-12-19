// After the world is drawn: contact shadow in the creases (from depth), bloom, shafts from the sun through the fog,
// a shallow focus when something is held close, the wrong air near the growth, then the 0.1 grade, vignette and grain.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { renderer, camera } from '../world/gfx.js';

const HF = THREE.HalfFloatType, LIN = THREE.LinearFilter;
const mk = (type, depth, samples) => { const t = new THREE.WebGLRenderTarget(4, 4, { minFilter: LIN, magFilter: LIN, type: type || HF, depthBuffer: !!depth, samples: samples || 0 }); if (depth) { t.depthTexture = new THREE.DepthTexture(4, 4); t.depthTexture.type = THREE.UnsignedIntType; t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; } return t; };
const rt = mk(HF, 1, Q.msaa), rtH = mk(), rtAO = mk(THREE.UnsignedByteType), rtSh = mk(), NB = Q.bloom, dn = [], up = []; for (let i = 0; i < NB; i++) { dn.push(mk()); up.push(mk()); }
const pscene = new THREE.Scene(), pcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; pscene.add(quad);
const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const COMMON = `varying vec2 v; uniform vec2 res, nf, proj; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float lin(float d){ float z = d * 2. - 1.; return 2. * nf.x * nf.y / (nf.y + nf.x - z * (nf.y - nf.x)); }`;
const shared = { res: { value: new THREE.Vector2(1, 1) }, nf: { value: new THREE.Vector2(0.06, 900) }, proj: { value: new THREE.Vector2(1, 1) } };
const pass = (fs, un) => new THREE.ShaderMaterial({ uniforms: Object.assign(un, shared), depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: COMMON + fs });
const draw = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(pscene, pcam); };

const aoM = pass(`uniform sampler2D tZ; vec3 vp(vec2 u){ float z = lin(texture2D(tZ, u).r); return vec3((u * 2. - 1.) * proj * z, z); }
  void main(){ vec3 p = vp(v); if (p.z > 90.) { gl_FragColor = vec4(1.); return; } vec3 n = normalize(cross(dFdx(p), dFdy(p))); if (n.z > 0.) n = -n; float a0 = h(gl_FragCoord.xy) * 6.2832, occ = 0., rad = .5 + p.z * .02;
    for (int i = 0; i < 8; i++) { float a = a0 + float(i) * 2.399, r = rad * (float(i) + .6) / 8.; vec3 q = vp(v + vec2(cos(a), sin(a)) * r / (p.z * proj) * .5), d = q - p; float dl = length(d); occ += max(0., dot(n, d) / (dl + 1e-3) - .15) * smoothstep(rad * 1.8, rad * .4, dl); }
    gl_FragColor = vec4(vec3(clamp(1. - occ / 8. * 2.1, 0., 1.)), 1.); }`, { tZ: { value: rt.depthTexture } });
const halfM = pass('uniform sampler2D tD; void main(){ vec2 e = 1. / res; gl_FragColor = vec4((texture2D(tD, v + e * vec2(-.5, -.5)).rgb + texture2D(tD, v + e * vec2(.5, -.5)).rgb + texture2D(tD, v + e * vec2(-.5, .5)).rgb + texture2D(tD, v + e * vec2(.5, .5)).rgb) * .25, 1.); }', { tD: { value: rt.texture } });
const brightM = pass(`uniform sampler2D tD; uniform float thr; vec3 B(vec2 u){ vec3 c = min(texture2D(tD, u).rgb, vec3(4.)); float l = dot(c, vec3(.3, .59, .11)); return c * smoothstep(thr, thr * 2.2, l); }
  void main(){ vec2 e = 2. / res; gl_FragColor = vec4((B(v + e * vec2(-1., -1.)) + B(v + e * vec2(1., -1.)) + B(v + e * vec2(-1., 1.)) + B(v + e * vec2(1., 1.))) * .25, 1.); }`, { tD: { value: rt.texture }, thr: { value: 1.05 } });
const downM = pass('uniform sampler2D tD; uniform vec2 px; void main(){ gl_FragColor = vec4((texture2D(tD, v + px * vec2(-1., -1.)).rgb + texture2D(tD, v + px * vec2(1., -1.)).rgb + texture2D(tD, v + px * vec2(-1., 1.)).rgb + texture2D(tD, v + px * vec2(1., 1.)).rgb) * .25, 1.); }', { tD: { value: null }, px: { value: new THREE.Vector2() } });
const upM = pass(`uniform sampler2D tD, tA; uniform vec2 px; void main(){ vec3 s = texture2D(tD, v).rgb * 4.; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708; s += texture2D(tD, v + px * vec2(cos(a), sin(a)) * 2.).rgb * 2. + texture2D(tD, v + px * vec2(cos(a + .7854), sin(a + .7854)) * 2.8).rgb; } gl_FragColor = vec4(s / 16. + texture2D(tA, v).rgb, 1.); }`, { tD: { value: null }, tA: { value: null }, px: { value: new THREE.Vector2() } });
const shaftM = pass(`uniform sampler2D tZ; uniform vec2 sunUV; uniform vec3 col; uniform float amt;
  void main(){ vec2 d = sunUV - v; float n = 0.; vec2 st = d / 28.; vec2 u = v + st * h(gl_FragCoord.xy); for (int i = 0; i < 28; i++) { float open = step(.999999, texture2D(tZ, clamp(u, 0., 1.)).r); float fall = exp(-length((sunUV - u) * vec2(res.x / res.y, 1.)) * 2.6); n += open * fall; u += st; }
    float a = n / 28.; gl_FragColor = vec4(col * a * amt * exp(-length(d * vec2(res.x / res.y, 1.)) * .9), 1.); }`, { tZ: { value: rt.depthTexture }, sunUV: { value: new THREE.Vector2(0.5, 0.8) }, col: { value: new THREE.Color(1, 0.9, 0.75) }, amt: { value: 0 } });
const pu = { tD: { value: rt.texture }, tZ: { value: rt.depthTexture }, tAO: { value: rtAO.texture }, tB: { value: up[0].texture }, tSh: { value: rtSh.texture }, tH: { value: rtH.texture }, time: { value: 0 }, shimmer: { value: 0 }, wet: { value: 0 }, flash: { value: 0 }, expo: { value: 0.8 }, aoAmt: { value: Q.ao ? 0.85 : 0 }, bloomAmt: { value: 0.16 }, dofAmt: { value: 0 }, focus: { value: 0.6 }, shOn: { value: 0 }, haze: { value: 0 }, hazeD: { value: 0 }, deep: { value: 0 }, veil: { value: 0 } };
const compM = pass(`uniform sampler2D tD, tZ, tAO, tB, tSh, tH; uniform float time, shimmer, wet, flash, expo, aoAmt, bloomAmt, dofAmt, focus, shOn, haze, hazeD, deep, veil;
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  vec3 raw(vec2 u){ return min(texture2D(tD, u).rgb, vec3(16.)); }
  void main(){ vec2 uv = v; vec2 asp = vec2(res.x / res.y, 1.);
    // the wrong air: the picture is seen through something that bends it, slowly
    vec2 bend = vec2(0.); if (shimmer > .002) { vec2 q = uv * asp * 3.2; float t = time * .07; bend = vec2(n2(q + vec2(.11, 0.) + t) - n2(q - vec2(.11, 0.) + t), n2(q + vec2(0., .11) - t) - n2(q - vec2(0., .11) - t)); bend += .35 * vec2(sin(uv.y * 21. + time * .9) + .4 * sin(uv.y * 57. - time * 1.4), cos(uv.x * 17. - time * .8)) * .1; uv += bend * shimmer * .022; }
    // the dream: the whole picture leaning slowly, three pixels in a thousand at most. Under water: more, and quicker
    if (hazeD > .001) uv += vec2(sin(uv.y * 5.3 + time * .55) + .5 * sin(uv.y * 11. - time * .37), cos(uv.x * 4.1 - time * .43) + .5 * cos(uv.x * 9. + time * .29)) * hazeD * .0019;
    if (deep > .001) uv += vec2(sin(uv.y * 14. + time * 1.1), cos(uv.x * 11. - time * .9)) * deep * .0032;
    vec2 c = uv - .5; float r2 = dot(c, c), ab = .0009 + shimmer * .006 + r2 * .0035 + hazeD * .0028 + deep * .002; vec2 pr = c * ab + bend * shimmer * .004;
    vec3 col = vec3(raw(uv + pr).r, raw(uv).g, raw(uv - pr).b); float z = lin(texture2D(tZ, uv).r);
    if (dofAmt > .001) { float coc = clamp(abs(1. / focus - 1. / z) * dofAmt, 0., 1.); vec3 b = vec3(0.); float a0 = h(gl_FragCoord.xy) * 6.28; for (int i = 0; i < 8; i++) { float a = a0 + float(i) * .7854; b += texture2D(tH, uv + vec2(cos(a), sin(a)) / asp * coc * (.006 + .006 * mod(float(i), 2.))).rgb; } col = mix(col, b / 8., smoothstep(.04, .5, coc)); }
    if (aoAmt > 0.) { vec2 e = 2. / res; float ao = (texture2D(tAO, uv + e * vec2(-1., -.5)).r + texture2D(tAO, uv + e * vec2(1., .5)).r + texture2D(tAO, uv + e * vec2(-.5, 1.)).r + texture2D(tAO, uv + e * vec2(.5, -1.)).r) * .25; col *= mix(1., ao, aoAmt * exp(-z * .025)); }
    // a second, fainter world laid a little to one side
    if (shimmer > .002) { vec3 g = raw(uv + vec2(.016, -.007) + bend * .02); col = mix(col, max(col, g * vec3(.9, 1.05, 1.1)), shimmer * .2); }
    if (haze > .001) { float hz = haze * (1. - exp(-z * .16)); col = mix(col, vec3(1.1, .86, .58) * (.34 + .8 * dot(col, vec3(.33))), clamp(hz * .78, 0., .96)); col += texture2D(tB, uv).rgb * min(haze, 1.) * .8; }
    if (deep > .001) { col = mix(col, col * vec3(.5, .95, 1.08), deep * .75); col += texture2D(tB, uv).rgb * deep * .7; }
    col += texture2D(tB, uv).rgb * bloomAmt + texture2D(tSh, uv).rgb * shOn; col *= 1. - veil;
    col *= expo; col = mix(col, .8 + (col - .8) / (1. + (col - .8) * 1.2), step(.8, col)); col = pow(clamp(col, 0., 2.5), vec3(.4545)); // to display values, with a soft shoulder
    float l = dot(col, vec3(.3, .59, .11));
    if (shimmer > .002) { float edge = clamp(length(vec2(dFdx(l), dFdy(l))) * res.y * .02, 0., 1.); vec3 rb = .5 + .5 * cos(6.283 * (uv.x * 1.3 + uv.y * .8 + l * 2. + dot(bend, vec2(3.)) + time * .04 + vec3(0., .33, .67))); col += shimmer * rb * (.035 * smoothstep(.15, .8, l) + .1 * edge * edge); }
    col = mix(vec3(l), col, .8) * vec3(.96, 1., .985) * 1.12; col = col * (1.14 - .12 * col); col = mix(col, col * col * (3. - 2. * col), .5); col *= 1. - r2 * .8; col += (h(uv * res + fract(time) * 91.) - .5) * .05; col += flash * .25; gl_FragColor = vec4(col, 1.); }`, pu);

function resize() { const w = innerWidth, hgt = innerHeight; renderer.setSize(w, hgt); const pr = renderer.getPixelRatio(), W = Math.max(8, Math.floor(w * pr)), H = Math.max(8, Math.floor(hgt * pr)); rt.setSize(W, H); rtH.setSize(W >> 1, H >> 1); rtAO.setSize(W >> 1, H >> 1); rtSh.setSize(W >> 2, H >> 2); for (let i = 0; i < NB; i++) { dn[i].setSize(Math.max(2, W >> (i + 2)), Math.max(2, H >> (i + 2))); up[i].setSize(Math.max(2, W >> (i + 2)), Math.max(2, H >> (i + 2))); }
  camera.aspect = w / hgt; camera.updateProjectionMatrix(); shared.proj.value.set(Math.tan(camera.fov * Math.PI / 360) * camera.aspect, Math.tan(camera.fov * Math.PI / 360)); shared.nf.value.set(camera.near, camera.far); } addEventListener('resize', resize); resize();

const _s = new THREE.Vector3();
// sh: { dir (unit, toward the sun), amt, col } or null
function render(scene, cam, sh) { renderer.setRenderTarget(rt); renderer.render(scene, cam);
  const W = rt.width, H = rt.height; shared.res.value.set(W, H);
  if (Q.ao) draw(aoM, rtAO);
  let on = 0; if (Q.shafts && sh && sh.amt > 0.01) { _s.copy(sh.dir).multiplyScalar(500).add(cam.position).project(cam); const front = _s.z < 1 && sh.dir.dot(cam.getWorldDirection(new THREE.Vector3())) > 0.05; if (front && Math.abs(_s.x) < 1.6 && Math.abs(_s.y) < 1.6) { shaftM.uniforms.sunUV.value.set(_s.x * 0.5 + 0.5, _s.y * 0.5 + 0.5); shaftM.uniforms.amt.value = sh.amt * (1 - Math.max(0, Math.max(Math.abs(_s.x), Math.abs(_s.y)) - 1) / 0.6); shaftM.uniforms.col.value.copy(sh.col); draw(shaftM, rtSh); on = 1; } } pu.shOn.value = on;
  if (Q.dof && pu.dofAmt.value > 0.001) draw(halfM, rtH);
  draw(brightM, dn[0]); for (let i = 1; i < NB; i++) { downM.uniforms.tD.value = dn[i - 1].texture; downM.uniforms.px.value.set(1 / dn[i - 1].width, 1 / dn[i - 1].height); draw(downM, dn[i]); }
  for (let i = NB - 1; i >= 0; i--) { upM.uniforms.tD.value = i === NB - 1 ? dn[i].texture : up[i + 1].texture; upM.uniforms.tA.value = i === NB - 1 ? dn[i].texture : dn[i].texture; upM.uniforms.px.value.set(1 / dn[i].width, 1 / dn[i].height); if (i === NB - 1) { downM.uniforms.tD.value = dn[i].texture; downM.uniforms.px.value.set(1 / dn[i].width, 1 / dn[i].height); draw(downM, up[i]); } else draw(upM, up[i]); }
  draw(compM, null); }

// the lens was changed (a scene that narrows the view): what is worked out from depth has to know
const lens = () => shared.proj.value.set(Math.tan(camera.fov * Math.PI / 360) * camera.aspect, Math.tan(camera.fov * Math.PI / 360));
export { rt, pu, resize, render, lens };
