// How a machine is seen close. Every machine that fills the view (the sampler, the receiver, a tree's face, the field computer, the bench) has a small stage of its own: the machine on
// whatever it stands on, a lamp over it, the last light of the sky, and a room for its shiny parts to have something to reflect. The world as it was just drawn stays behind it, out of
// focus. The stage is drawn with real edges (four samples), then laid over the world by one last pass: a shallow focus on the machine, a little light spilling from its lamps and screen,
// the edges of the picture falling away, grain. At low quality it is drawn straight onto the glass, over a dim sheet, as it used to be.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { clamp } from '../core/util.js';
import { renderer } from '../world/gfx.js';
import { G } from './state.js';
import { LOFI } from './lofi.js';

const FINE = Q.name !== 'low', HF = THREE.HalfFloatType, V3 = THREE.Vector3;
const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
let C = null; const pscene = new THREE.Scene(), pcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; pscene.add(quad);
const pass = (fs, un) => new THREE.ShaderMaterial({ uniforms: un, depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: 'varying vec2 v; ' + fs });
const draw = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(pscene, pcam); };
function make() {
  const t = (d, s) => { const r = new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: !!d, samples: s || 0, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); if (d) { r.depthTexture = new THREE.DepthTexture(4, 4); r.depthTexture.type = THREE.UnsignedIntType; } return r; };
  C = { rt: t(1, 4), b1: t(), b2: t(), g1: t(), g2: t(), fb: null, w: 0, h: 0 };
  // the world, softened in two goes; the brightest of the stage, the same way
  C.blur = pass(`uniform sampler2D tD; uniform vec2 px; uniform float gl, thr; void main(){ vec4 s = vec4(0.); float w = 0.; for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) / 14.); vec4 c = texture2D(tD, v + px * float(i)); if (thr > 0.) { float l = max(c.r, max(c.g, c.b)); c.rgb = min(c.rgb, vec3(6.)) * smoothstep(thr, thr * 2.5, l); } s += c * k; w += k; } gl_FragColor = s / w; if (gl > .5) gl_FragColor.rgb = pow(gl_FragColor.rgb, vec3(2.2)); }`,
    { tD: { value: null }, px: { value: new THREE.Vector2() }, gl: { value: 0 }, thr: { value: 0 } });
  C.out = pass(`uniform sampler2D tC, tZ, tB, tF, tG, tAir, tSh; uniform vec2 res, nf, apx; uniform float k, focus, dof, dim, time, vig, bloom, expo;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float lin(float d){ float z = d * 2. - 1.; return 2. * nf.x * nf.y / (nf.y + nf.x - z * (nf.y - nf.x)); }
    float coc(vec2 u){ return clamp((abs(focus / lin(texture2D(tZ, u).r) - 1.) - .05) * dof, 0., 1.); }
    void main(){ vec2 asp = vec2(res.y / res.x, 1.); vec4 c = texture2D(tC, v); float cc = coc(v), a0 = h(gl_FragCoord.xy) * 6.283; vec4 s = c; float w = 1.;
      if (dof > 0.) for (int i = 0; i < 20; i++) { float r = sqrt((float(i) + .5) / 20.), a = a0 + float(i) * 2.39996; vec2 u = v + vec2(cos(a), sin(a)) * r * asp * .017; float q = coc(u), m = smoothstep(0., .25, max(min(q, 1.) , cc) - r * .55); s += texture2D(tC, u) * m; w += m; }
      s /= w; if (apx.x > 0.) { float sh = 0.; for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) sh += texture2D(tSh, v + (vec2(float(i), float(j)) - 1.5) * apx).r; s.rgb *= sh / 16.; vec4 air = texture2D(tAir, v); s.rgb = s.rgb * (1. - air.a) + air.rgb; s.a = max(s.a, air.a); } vec3 bg = mix(pow(texture2D(tF, v).rgb, vec3(2.2)), texture2D(tB, v).rgb, smoothstep(0., .5, k)) * mix(1., dim, k); vec3 col = s.rgb + bg * (1. - clamp(s.a, 0., 1.)); col += texture2D(tG, v).rgb * bloom;
      vec2 q = v - .5; col *= mix(1., 1. - smoothstep(.12, .62, dot(q, q) * 1.35) * .72, vig * k); col *= mix(1., expo, clamp(s.a, 0., 1.)); col = mix(col, .75 + (col - .75) / (1. + (col - .75) * 1.15), step(.75, col)); col = pow(clamp(col, 0., 2.), vec3(.4545));
      col += (h(v * res + fract(time) * 61.) - .5) * .022 * k; gl_FragColor = vec4(col, 1.); }`,
    { tC: { value: C.rt.texture }, tZ: { value: C.rt.depthTexture }, tB: { value: C.b2.texture }, tF: { value: null }, tG: { value: C.g2.texture }, tAir: { value: null }, tSh: { value: null }, apx: { value: new THREE.Vector2() }, res: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2() }, k: { value: 1 }, focus: { value: 1 }, dof: { value: 1 }, dim: { value: 0.35 }, time: { value: 0 }, vig: { value: 1 }, bloom: { value: 0.5 }, expo: { value: 1 } }); }
const _s = new THREE.Vector2();
function fit() { renderer.getDrawingBufferSize(_s); if (C.w === _s.x && C.h === _s.y) return; C.w = _s.x; C.h = _s.y; C.rt.setSize(C.w, C.h); const w = Math.max(4, C.w >> 2), h = Math.max(4, C.h >> 2); for (const t of [C.b1, C.b2, C.g1, C.g2]) t.setSize(w, h); if (C.fb) C.fb.dispose(); C.fb = new THREE.FramebufferTexture(C.w, C.h); C.fb.minFilter = C.fb.magFilter = THREE.LinearFilter; C.out.uniforms.tF.value = C.fb; C.out.uniforms.res.value.set(C.w, C.h); }

// what the shiny parts reflect: a dark room of canvas and wood with one shaded lamp, a grey opening to one side, and the fire low down
let ENV = null; function room() { if (ENV) return ENV; const s = new THREE.Scene(), box = (w, h, d, x, y, z, c, e) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(e || 1), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  box(12, 9, 12, 0, 1, 0, 0x14110e); box(3.2, 2.2, 0.2, -3.4, 3.8, 4.2, 0xffd9a6, 7); box(0.5, 4.5, 3.2, 5.4, 1.4, 1.5, 0x8fa6b4, 1.5); box(4.5, 0.3, 0.5, 0.8, -1.8, 5.2, 0xff8a3c, 2.2); box(7, 0.2, 1.4, 0, 5, -1.5, 0x54606a, 1.1); box(0.3, 3, 1, -5.6, 0, -2, 0x6a5a48, 0.9);
  const p = new THREE.PMREMGenerator(renderer), old = renderer.getRenderTarget(); ENV = p.fromScene(s, 0.03).texture; renderer.setRenderTarget(old); p.dispose(); return ENV; }

// a stage: its scene, its eye, its lamp. o: fov, r (half the machine's width: what the lamp has to cover), lamp [x, y, z] from the machine
function stage(o) { const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(o.fov || 30, 16 / 9, 0.05 * (o.unit || 1), 60 * (o.unit || 1)), r = o.r || 1.4, L = o.lamp || [-0.75, 1.0, 1.9]; sc.environment = room();
  const hemi = new THREE.HemisphereLight(0xb9c8d2, 0x3a2c20, 0.5), key = new THREE.SpotLight(0xffd2a0, 1, 0, 0.62, 0.75, 0), rim = new THREE.DirectionalLight(0x9db6c6, 0.5); key.position.set(L[0] * r * 1.5, L[1] * r * 1.5, L[2] * r * 1.5); key.castShadow = true; key.shadow.mapSize.setScalar(FINE ? 2048 : 1024); key.shadow.camera.near = r * 0.6; key.shadow.camera.far = r * 7; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.004 * r; key.shadow.radius = FINE ? 5 : 2; rim.position.set(r * 2.2, r * 1.1, r * 0.7); sc.add(hemi, key, key.target, rim);
  const S = { sc, cam, hemi, key, rim, o, k: 0, focus: new V3(), amb: 1, dof: o.dof === undefined ? 1.6 : o.dof };
  if (!FINE) { const d = new THREE.Mesh(new THREE.PlaneGeometry(80 * r, 80 * r), new THREE.MeshBasicMaterial({ color: 0x050607, transparent: true, opacity: 0.86, depthWrite: false, fog: false })); d.position.z = -r * 1.2; d.renderOrder = -9; S.dim = d; sc.add(d); }
  return S; }
// The eye before a thing w by h lying in the plane z = 0: from which angle (tilt: how far below straight on it sits), how near so that all of it is seen with a margin (a part of the half picture).
// k: how far one has leaned in. A screen taller than wide has the thing on its side, as before.
const _p = new V3(); const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
function aim(S, o) { const el = renderer.domElement, as = el.clientWidth / Math.max(1, el.clientHeight), tall = as < 0.9, cam = S.cam, w = o.w, h = o.h, tilt = tall ? (o.tiltTall || 0) : o.tilt || 0, mx = o.mx === undefined ? 0.03 : o.mx, my = o.my === undefined ? 0.03 : o.my, my2 = o.my2 === undefined ? my : o.my2, k = o.k === undefined ? 1 : o.k; cam.aspect = as; cam.updateProjectionMatrix(); S.tall = tall;
  const cx = o.x || 0, cy0 = o.y || 0; let cy = cy0, d = 1; const put = d => { cam.position.set(cx, cy - Math.sin(tilt) * d, Math.cos(tilt) * d); cam.rotation.set(tilt, 0, 0); if (tall) cam.rotateZ(-Math.PI / 2); cam.updateMatrixWorld(true); };
  const ok = () => { let hi = -9, lo = 9, sd = 0; for (const c of corners) { _p.set(cx + c[0] * w / 2, cy0 + c[1] * h / 2, 0).project(cam); hi = Math.max(hi, _p.y); lo = Math.min(lo, _p.y); sd = Math.max(sd, Math.abs(_p.x)); } return [sd <= 1 - mx, hi, lo]; };
  let a = 0.1 * w, b = 30 * w; for (let i = 0; i < 22; i++) { d = Math.sqrt(a * b); put(d); const q = ok(), fits = q[0] && q[1] - q[2] <= 2 - my - my2; if (fits) b = d; else a = d; } d = b;
  // brought to the middle of what is left when the margins are taken off
  for (let i = 0; i < 4; i++) { put(d); const q = ok(), mid = (q[1] + q[2]) / 2, want = ((1 - my) + (my2 - 1)) / 2; if (tall) break; cy += (mid - want) * d * Math.tan(cam.fov * Math.PI / 360); }
  S.dist = d; put(d * (1 + (1 - k) * 2.2)); S.focus.set(o.fx === undefined ? cx : o.fx, o.fy === undefined ? cy0 : o.fy, 0); return d; }
// day or night at camp: the lamp is what lights it at night, and by day the sky helps
function light(S, t) { const n = clamp(G.night === undefined ? 0.5 : G.night, 0, 1), fl = 1 + 0.018 * Math.sin(t * 7.1) * Math.sin(t * 3.7) + 0.012 * Math.sin(t * 13.3); S.hemi.intensity = (0.62 - 0.4 * n) * S.amb; S.rim.intensity = (1.3 - 0.95 * n) * S.amb; S.key.intensity = (2.6 + 0.9 * n) * fl * (S.o.power || 1) * S.amb; S.sc.environmentIntensity = (0.75 - 0.15 * n) * S.amb; }
// leaned all the way in, the country behind is a dim blur: it is drawn one frame in four and its blur kept between, so that the machine under the hands has the card to itself
const HOLD = { on: false, k: 0, at: -9, n: 0 }; function holds() { const t = performance.now() / 1000; let on = FINE && !!C && HOLD.k > 0.995 && t - HOLD.at < 1.2 && !G.filming; if (on) { renderer.getDrawingBufferSize(_s); if (_s.x !== C.w || _s.y !== C.h) on = false; } if (!on || (HOLD.n = (HOLD.n + 1) & 3) === 0) on = false; HOLD.k = 0; HOLD.on = on; return on; }
function drawStage(S, k, o) { o = o || {}; LOFI.near = Math.max(LOFI.near, k); const t = performance.now() / 1000; light(S, t); const ac = renderer.autoClear, tg = renderer.getRenderTarget(), cc = _cc.copy(renderer.getClearColor(_cc)), ca = renderer.getClearAlpha(); renderer.shadowMap.needsUpdate = true;
  if (!FINE) { if (S.dim) S.dim.material.opacity = 0.58 * k; renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(S.sc, S.cam); renderer.autoClear = ac; renderer.setRenderTarget(tg); return; }
  if (!C) make(); fit(); HOLD.k = k; HOLD.at = t; const U = C.out.uniforms, B = C.blur.uniforms; renderer.autoClear = false;
  if (!HOLD.on) { renderer.setRenderTarget(null); renderer.copyFramebufferToTexture(C.fb);
  B.thr.value = 0; B.gl.value = 1; B.tD.value = C.fb; B.px.value.set(3.2 / C.w, 0); draw(C.blur, C.b1); B.gl.value = 0; B.tD.value = C.b1.texture; B.px.value.set(0, 4.5 / C.h); draw(C.blur, C.b2); B.tD.value = C.b2.texture; B.px.value.set(9 / C.w, 0); draw(C.blur, C.b1); B.tD.value = C.b1.texture; B.px.value.set(0, 9 / C.h); draw(C.blur, C.b2); }
  renderer.setRenderTarget(C.rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(S.sc, S.cam);
  // o.air: a stage's own shadow and air, worked out from how far off everything is, before the last pass lays them over it (src/island/hood/air.js)
  if (o.air) { const r = o.air(C, S); U.tAir.value = r.air; U.tSh.value = r.shade; U.apx.value.copy(r.px); } else U.apx.value.set(0, 0);
  B.thr.value = 0.85; B.tD.value = C.rt.texture; B.px.value.set(3 / C.w, 0); draw(C.blur, C.g1); B.thr.value = 0; B.tD.value = C.g1.texture; B.px.value.set(0, 4 / C.h); draw(C.blur, C.g2); B.tD.value = C.g2.texture; B.px.value.set(9 / C.w, 0); draw(C.blur, C.g1); B.tD.value = C.g1.texture; B.px.value.set(0, 9 / C.h); draw(C.blur, C.g2);
  U.nf.value.set(S.cam.near, S.cam.far); U.k.value = k; _p.copy(S.focus).applyMatrix4(S.cam.matrixWorldInverse); U.focus.value = Math.max(0.01, -_p.z); U.dof.value = S.dof; U.dim.value = o.dim === undefined ? 0.4 : o.dim; U.time.value = t % 100; U.bloom.value = o.bloom === undefined ? 0.55 : o.bloom; U.expo.value = o.expo || 1; draw(C.out, null);
  renderer.setClearColor(cc, ca); renderer.autoClear = ac; renderer.setRenderTarget(tg); }
const _cc = new THREE.Color();
// a stage's programs made before it is first wanted, a part at a time by the card's own driver, so that leaning in does not stop the picture
function ahead(m, t) { const old = renderer.getRenderTarget(); quad.material = m; renderer.setRenderTarget(t); let p; try { p = renderer.compileAsync(pscene, pcam).catch(() => {}); } catch (e) { p = Promise.resolve(); } renderer.setRenderTarget(old); return p; }   // one pass's program, the same way
function warm(S) { if (S.warmed) return S.warmed; S.warmed = Promise.resolve(); try { const old = renderer.getRenderTarget(); if (FINE) { if (!C) make(); fit(); renderer.setRenderTarget(C.rt); } S.warmed = Promise.all([renderer.compileAsync(S.sc, S.cam).catch(() => {})].concat(FINE ? [ahead(C.blur, C.b1), ahead(C.out, null)] : [])); renderer.setRenderTarget(old); } catch (e) { /* made when it is seen, then */ } return S.warmed; }
export { pass, draw as paint, ahead, stage, aim, drawStage, holds, warm, room, FINE };
