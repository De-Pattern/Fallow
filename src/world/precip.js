// What falls: rain as streaks that slant with the wind, the splashes where it lands, drips from every eave, and snow.
// All of it is moved on the graphics card; each is a fixed handful of points in a box that wraps around the eye.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { scene } from './gfx.js';
import { HGLSL, HU } from './ground.js';
import { U } from './uniforms.js';
import { eaves } from './things.js';

const precipU = { rain: { value: 0.5 }, snow: { value: 0 }, light: { value: new THREE.Color(0.6, 0.62, 0.64) } };
const base = { time: U.time, cam: U.cam, wind: U.wind, rainAmt: precipU.rain, snowAmt: precipU.snow, light: precipU.light, hT: HU.hT, hAt: HU.hAt };
const rnd3 = n => { const a = new Float32Array(n * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return a; };
// rain: two verts per drop, the second trails behind along the fall
const RN = Math.floor(9000 * Q.drops), rainM = (() => { const g = new THREE.BufferGeometry(), seed = new Float32Array(RN * 6), end = new Float32Array(RN * 2), s = rnd3(RN); for (let i = 0; i < RN; i++) for (let k = 0; k < 2; k++) { seed.set([s[i * 3], s[i * 3 + 1], s[i * 3 + 2]], (i * 2 + k) * 3); end[i * 2 + k] = k; }
  g.setAttribute('position', new THREE.BufferAttribute(seed, 3)); g.setAttribute('end', new THREE.BufferAttribute(end, 1));
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: base, transparent: true, depthWrite: false, vertexShader: `attribute float end; uniform float time, wind, rainAmt; uniform vec3 cam; varying float vA;
    void main(){ vec3 s = position; float sp = 22. + s.x * 9.; vec3 box = vec3(44., 30., 44.); vec3 vel = vec3(-wind * 7., -sp, -wind * 2.5); vec3 p = vec3(s.x, s.y, s.z) * box + vel * time * (.8 + s.z * .4); p = mod(p - cam, box) - box * .5 + cam; p += normalize(vel) * end * -(.7 + .7 * rainAmt + s.y * .5);
      vec4 mv = viewMatrix * vec4(p, 1.); vA = step(fract(s.x * 91.7 + s.z * 13.3), .12 + .88 * rainAmt) * (1. - end * .7) * smoothstep(0.3, 2.5, -mv.z) * (1. - smoothstep(16., 22., length(p.xz - cam.xz))); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'uniform vec3 light; uniform float rainAmt; varying float vA; void main(){ gl_FragColor = vec4(light * 1.1, vA * (.085 + .1 * rainAmt)); }' })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m); return m; })();
// splashes: a short-lived fleck that jumps where a drop lands, on the ground under it
const SN = Math.floor(2600 * Q.drops), splashM = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(rnd3(SN), 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: base, transparent: true, depthWrite: false, vertexShader: `uniform float time, rainAmt; uniform vec3 cam; ${HGLSL} varying float vA, vPh;
    void main(){ vec3 s = position; float rate = 2.2 + s.y * 1.6, ph = fract(time * rate + s.z * 7.), n = floor(time * rate + s.z * 7.); vec2 j = fract(vec2(sin(n * 12.9898 + s.x * 78.2) * 43758.5, sin(n * 39.3 + s.z * 11.1) * 24634.6)); float win = 26.; vec2 w = mod((s.xz + j) * win - cam.xz, win) - win * .5 + cam.xz; vec4 hh = H(w);
      vec3 p = vec3(w.x, hh.r + .02 + ph * (1. - ph) * .22, w.y); vec4 mv = viewMatrix * vec4(p, 1.); vA = (1. - ph) * step(fract(s.x * 57.3), .1 + .9 * rainAmt) * step(.05, hh.g + hh.a) * (1. - smoothstep(9., 13., length(w - cam.xz))); gl_PointSize = clamp((2.2 + 5. * ph) * 34. / -mv.z, 1., 26.); vPh = ph; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'uniform vec3 light; varying float vA, vPh; void main(){ /* a crown: a rim of beads thrown up and out, and the one that comes back up in the middle */ vec2 c = gl_PointCoord - vec2(.5, .62); float a = atan(c.y, c.x), r = length(c * vec2(1., 1.9)), R = .1 + .32 * vPh, bead = .55 + .45 * sin(a * 9. + vPh * 3.); float rim = smoothstep(.07, .0, abs(r - R)) * bead * (1. - vPh) * step(c.y, .16); vec2 m = gl_PointCoord - vec2(.5, .62 - .5 * vPh * (1. - vPh) * 1.6); float jet = smoothstep(.055, .01, length(m * vec2(1., .55))) * step(.12, vPh); gl_FragColor = vec4(light * 1.35, vA * min(1., rim * .75 + jet * .8)); }' })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m); return m; })();
// snow: slow, drifting, each flake on its own little spiral
const FN = Math.floor(7000 * Q.drops), snowM = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(rnd3(FN), 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: base, transparent: true, depthWrite: false, vertexShader: `uniform float time, wind, snowAmt; uniform vec3 cam; varying float vA;
    void main(){ vec3 s = position; vec3 box = vec3(36., 22., 36.); vec3 p = s * box + vec3(-wind * 2.6, -(1. + s.x * .8), -wind * .9) * time; p.x += sin(time * (.6 + s.y) + s.z * 40.) * .35; p.z += cos(time * (.5 + s.x) + s.y * 40.) * .35; p = mod(p - cam, box) - box * .5 + cam;
      vec4 mv = viewMatrix * vec4(p, 1.); vA = step(fract(s.x * 31.7 + s.y * 17.3), .1 + .9 * snowAmt) * smoothstep(.2, 1.2, -mv.z); gl_PointSize = clamp((1. + s.z * 1.2) * 22. / -mv.z, 1., 4.5); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'uniform vec3 light; varying float vA; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(light * 1.8 + .05, vA * .85 * smoothstep(.5, .15, r)); }' })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m); return m; })();
// drips: every eave the buildings registered lets go of drops while it is wet. Built on first use, after the buildings exist.
const dripM = { mesh: null };
function buildDrips() { if (dripM.mesh || !eaves.length) return; const pts = []; for (const e of eaves) { const L = Math.hypot(e.x1 - e.x0, e.z1 - e.z0), n = Math.max(2, Math.floor(L * 2.2)); for (let i = 0; i < n; i++) { const t = Math.random(); pts.push(e.x0 + (e.x1 - e.x0) * t, e.y, e.z0 + (e.z1 - e.z0) * t, e.y - e.floor, Math.random(), Math.random()); } }
  const n = pts.length / 6, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 6), sd = new Float32Array(n * 6), end = new Float32Array(n * 2); for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { pos.set(pts.slice(i * 6, i * 6 + 3), (i * 2 + k) * 3); sd.set(pts.slice(i * 6 + 3, i * 6 + 6), (i * 2 + k) * 3); end[i * 2 + k] = k; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('sd', new THREE.BufferAttribute(sd, 3)); g.setAttribute('end', new THREE.BufferAttribute(end, 1));
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: Object.assign({ wet: U.wet }, base), transparent: true, depthWrite: false, vertexShader: `attribute vec3 sd; attribute float end; uniform float time, wet; varying float vA;
    void main(){ float rate = .35 + sd.y * .9 * (.4 + wet), ph = fract(time * rate + sd.z * 9.), fall = min(ph * 3.2, 1.), t = fall * sqrt(2. * sd.x / 9.8); float dy = min(4.9 * t * t, sd.x); vec3 p = position; p.y -= dy - end * min(.12 + dy * .12, dy); vA = step(ph * 3.2, 1.) * step(fract(sd.z * 13.7), wet * 1.3) * (1. - end * .6); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: 'uniform vec3 light; varying float vA; void main(){ gl_FragColor = vec4(light * 1.5, vA * .55); }' })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m); dripM.mesh = m; }

export { precipU, rainM, snowM, splashM, dripM, buildDrips };
