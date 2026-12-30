// The two coarse pictures, chosen where the quality is chosen (core/quality.js, Q.look): "television", an old console seen on a worn set, and "four tones", an early hand-held's four greys.
// They are not laid over the full picture: the country is drawn small from the start, with small pictures on it, so a phone has less to hold and to draw. Everything that would go to the
// screen (the world after its last pass, then any machine leaned into) goes to a sheet of its own instead, and the sheet is put on the screen here, last of all, cell by cell.
// The sheet's fourth number is how near a thing is (1 near, 0 at FAR metres and beyond): both looks let the distance go into one tone.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { renderer } from '../world/gfx.js';

const LOFI = { on: !!Q.look, near: 0, k: 0, cell: 1, lines: 0, sheet: null };
const SPEC = { television: { lines: 224, close: 640, i: 0 }, four: { lines: 160, close: 400, i: 1 } }[Q.look] || null, FAR = 64;
const scr = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scr.add(quad);
let raw = null, eye = null, ei = 0, out = null, see = null;
const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
if (LOFI.on) {
  const t = LOFI.sheet = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, colorSpace: THREE.SRGBColorSpace }); t.isXRRenderTarget = true;   // so marked, what is drawn on it is written as it would be for the screen
  raw = renderer.setRenderTarget.bind(renderer); renderer.setRenderTarget = (r, a, b) => raw(r || t, a, b); raw(t);
  eye = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
  // what an eye would settle to: the mean light (a), and the colour far off (rgb), both followed slowly
  see = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, uniforms: { tS: { value: t.texture }, tE: { value: null }, k: { value: 1 } }, fragmentShader: `uniform sampler2D tS, tE; uniform float k;
    void main(){ vec4 was = texture2D(tE, vec2(.5)); vec3 far = vec3(0.); float w = 0., m = 0.; for (int i = 0; i < 12; i++) for (int j = 0; j < 8; j++) { vec4 c = texture2D(tS, (vec2(float(i), float(j)) + .5) / vec2(12., 8.)); m += dot(c.rgb, vec3(.3, .59, .11)); float f = step(c.a, .12); far += c.rgb * f; w += f; }
      m /= 96.; vec3 f = w > 3. ? far / w : was.rgb; gl_FragColor = mix(was, vec4(f, m), k); }` });
  const head = `varying vec2 v; uniform sampler2D tS, tE; uniform vec2 res, one; uniform float time, cell, warp;
    float by(vec2 p){ p = mod(floor(p), 4.); float a = mod(p.x, 2.), b = mod(p.y, 2.), c = floor(p.x / 2.), d = floor(p.y / 2.); float q = mod(a + b, 2.) * 2. + b, w = mod(c + d, 2.) * 2. + d; return (q * 4. + w + .5) / 16.; }
    float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float L(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
    float dist(float a){ return (1. - a) * ${FAR}.; }`;
  const FS = {
    television: `vec3 pic(vec2 w, vec4 e){ vec2 g = res / cell, c = floor(w * g), u = (c + .5) / g, h = .25 / g; vec4 s = (texture2D(tS, u + h) + texture2D(tS, u - h)) * .5; float f = smoothstep(7., 46., dist(s.a)); vec3 k = mix(s.rgb, mix(e.rgb, vec3(.27, .31, .315) * smoothstep(.0, .10, e.a), .45), f * .82); k = mix(vec3(L(k)), k, .62); return floor(k * 17. + by(c)) / 17.; }
      void main(){ vec4 e = texture2D(tE, vec2(.5)); vec2 q = v - .5; float r = dot(q, q), ln = res.y / cell; vec2 w = .5 + q * (1. + r * .10 * warp); w.x += (rnd(vec2(floor(w.y * ln), floor(time * 24.))) - .5) * .0011; vec2 o = vec2(.0016, 0.);
        vec3 k = vec3(pic(w + o, e).r, pic(w, e).g, pic(w - o, e).b); k = mix(k, pic(w - o * 2.5, e), .24); float d = smoothstep(1.5, 3., cell) * .19; k *= 1. - d + d * cos((fract(w.y * ln) - .5) * 6.2832); k *= 1.16; k = k + .018; k *= 1. - r * mix(.45, .9, warp);
        k += (rnd(floor(v * res * .5) + fract(time)) - .5) * .032; vec2 b = smoothstep(vec2(0.), 3. / res, w) * smoothstep(vec2(0.), 3. / res, 1. - w); gl_FragColor = vec4(k * b.x * b.y, 1.); }`,
    four: `void main(){ vec4 e = texture2D(tE, vec2(.5)); vec2 g = res / cell, c = floor(v * g), u = (c + .5) / g, h = .25 / g; vec4 s = (texture2D(tS, u + h) + texture2D(tS, u - h) + texture2D(tS, u + vec2(h.x, -h.y)) + texture2D(tS, u + vec2(-h.x, h.y))) * .25;
        float l = L(s.rgb), up = clamp(.30 / max(e.a, .02), 1., 2.1); l = 1. - pow(1. - clamp(l, 0., 1.), up); l = mix(l, .56, smoothstep(12., 60., dist(s.a)) * .75 * smoothstep(.0, .07, e.a)); l = smoothstep(.06, .74, l); float q = floor(l * 3. + by(c) * .9 + .05);
        gl_FragColor = vec4(q < .5 ? vec3(.075, .095, .09) : q < 1.5 ? vec3(.235, .285, .262) : q < 2.5 ? vec3(.47, .52, .47) : vec3(.735, .755, .67), 1.); }` };
  out = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, fragmentShader: head + FS[Q.look], uniforms: { tS: { value: t.texture }, tE: { value: null }, res: { value: new THREE.Vector2(1, 1) }, one: { value: new THREE.Vector2(1, 1) }, time: { value: 0 }, cell: { value: 1 }, warp: { value: 1 } } });
}
// how large the country is drawn, from the size of the screen: a little finer than the cells, so that a thin branch is a faint cell and not a flickering one
LOFI.world = (W, H) => { const k = Math.min(1, SPEC.lines * (Q.phone ? 1.5 : 2) / Math.min(W, H)); return [Math.max(8, Math.round(W * k)), Math.max(8, Math.round(H * k))]; };
LOFI.size = (W, H) => { const k = Math.min(1, 720 / Math.min(W, H)); LOFI.sheet.setSize(Math.max(8, Math.round(W * k)), Math.max(8, Math.round(H * k))); out.uniforms.res.value.set(W, H); LOFI.min = Math.min(W, H); };
const draw = (m, t) => { quad.material = m; raw(t); renderer.render(scr, cam); };
let t0 = 0;
// put on the screen. near (0 to 1) is asked for by whatever is leaned into this frame: its lettering needs finer cells, and the glass is flat, so that what is under the pointer is what is seen
LOFI.show = hold => { if (!LOFI.on) return; const now = performance.now() / 1000, dt = Math.min(0.1, now - t0); t0 = now; const n = Math.max(LOFI.near, hold ? 1 : 0); LOFI.near = 0; LOFI.k += (n - LOFI.k) * Math.min(1, dt * 9);
  const was = eye[ei]; ei = 1 - ei; see.uniforms.tE.value = was.texture; see.uniforms.k.value = LOFI.seen ? Math.min(1, dt * 1.1) : 1; draw(see, eye[ei]); LOFI.seen = 1;
  const U = out.uniforms; LOFI.lines = LOFI.k > 0.5 ? SPEC.close : SPEC.lines; LOFI.cell = U.cell.value = Math.max(1, Math.round(LOFI.min / LOFI.lines)); U.warp.value = Q.look === 'television' ? 1 - Math.min(1, LOFI.k * 1.05) : 0; U.time.value = now % 100; U.tE.value = eye[ei].texture; draw(out, null); raw(LOFI.sheet); };
LOFI.fs = s => LOFI.on ? s.replace(/gl_FragColor = vec4\(col, 1\.\); \}$/, `gl_FragColor = vec4(col, max(clamp(1. - z / ${FAR}., 0., 1.), veil)); }`) : s;
export { LOFI };
