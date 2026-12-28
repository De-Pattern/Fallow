// Going under. Walk through the very middle of the pool at the bottom of the quarry (the pit with the tall stones standing round it), or of the pond, and the
// bottom is not there. For twenty-six seconds you sink: the surface a pale round going away above, light coming down through the water in long splinters of
// different colours, as the northern lights would look from beneath, small things drifting up past you, and three kinds of fish from a mile down coming out of
// the dark toward you and past, each with its own lights. Then you are standing in the pool again with wet legs. You can look about while it lasts; you cannot
// walk. Once a day at each water. The sound is made in the engine (dreamMsg, kind 1) and is in the head only.
import * as THREE from 'three';
import { SITES, POND_Y, groundH } from '../world/land.js';
import { scene } from '../world/gfx.js';
import { NOISE, RINGS } from '../world/ground.js';
import { MODELS, CLIPS } from '../world/assets.js';
import { A, post } from '../core/audio.js';
import { G, P, eye, say } from './state.js';
import { pu } from './postfx.js';
import { hide as cover } from './hides.js';
import { shoal } from './shoal.js';
import { jelly } from './jelly.js';

const V3 = THREE.Vector3, LEN = 26, IN = 0.6, OUT = LEN - 0.6, BLOOM = pu.bloomAmt.value, sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const QX = SITES.quarry[0] - 2.5, QZ = SITES.quarry[1] + 2, SPOTS = [{ id: 'quarry', x: QX, z: QZ, r: 0.9, name: 'the quarry pool' }, { id: 'pond', x: SITES.pond[0], z: SITES.pond[1], r: 1.3, name: 'the pond' }];
const S = { on: false, t: 0, spot: null, days: {}, count: 0, sent: 0, depth: 0, far: {} }, rig = new THREE.Group(), DEEP = -600; rig.visible = false; scene.add(rig);
const DOT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
// what is held in the hand is not seen while you are under (the recorder and the arm look at G.under)
const hide = on => { G.under = !!on; };
// ---------- what is down there, all of it hung on one frame that goes down with the eye
// the dark itself: a shell that shuts out the country, the sky and the weather, a little bluer overhead
const shell = new THREE.Mesh(new THREE.SphereGeometry(64, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: true, fog: false, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; uniform float k; void main(){ float u = normalize(p).y; vec3 c = mix(vec3(.002, .006, .009), vec3(.006, .05, .06) * k, smoothstep(-.1, 1., u)); gl_FragColor = vec4(c, 1.); }' })); shell.renderOrder = -5; shell.frustumCulled = false; rig.add(shell);
// the surface, going away, seen as water is from under it: straight up it is a window, the sky bent into it and broken by every ripple and by the rain; further out it is a mirror of the dark,
// with light running along the backs of the waves. The mouth of the pool is ragged: beyond it there is rock over the water.
const surf = new THREE.Mesh(new THREE.CircleGeometry(44, 64), new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, a: { value: 1 }, H: { value: 3 } },
  vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 q; uniform float t, a, H; ${NOISE} ${RINGS}
    float sw(vec2 p){ return gn(p*.55+vec2(t*.16,t*.07))*1.15+gn(p*1.25-vec2(t*.19,-t*.13)+7.)*.5+gn(p*2.9+vec2(-t*.3,t*.24)+3.)*.17; }
    void main(){ float L=length(q), far=1.-smoothstep(9.,40.,L), e=.05+.004*H; vec2 s=vec2(sw(q+vec2(e,0.))-sw(q-vec2(e,0.)), sw(q+vec2(0.,e))-sw(q-vec2(0.,e)))/(2.*e)*.34; s+=rings(q*.9,t,.55)*.7*exp(-H*.07);
      vec3 V=normalize(vec3(q.x,H,q.y)), N=normalize(vec3(s.x,-1.,s.y)), T=refract(V,N,1.33); float in1=dot(T,T)>.01?1.:0., c=clamp(-dot(V,N),0.,1.), F=in1>.5?clamp(.02+.98*pow(1.-sqrt(max(0.,1.-1.77*(1.-c*c))),5.),0.,1.):1.;
      vec2 sk=T.xz/max(T.y,.18); float cloud=gn(sk*.9+t*.01)*.6+gn(sk*2.3-t*.015)*.4, moon=pow(max(0.,dot(normalize(T+vec3(0.,1e-4,0.)),normalize(vec3(.22,1.,-.16)))),46.);
      vec3 sky=(vec3(.34,.66,.66)*(.3+.75*cloud)*(.45+.55*max(0.,T.y))+vec3(.95,1.05,.98)*moon*1.25)*in1*(1.-F);
      float m=1.-smoothstep(3.4,6.6,L+2.6*(gn(q*.42+20.)-.5)+.9*(gn(q*1.5)-.5)+s.x*.5);
      float lace=1.-abs(2.*gn(q*.95+s*.7+vec2(t*.1,0.))-1.), l2=1.-abs(2.*gn(q*1.7-s*.6-vec2(0.,t*.13)+5.)-1.); lace=pow(lace*.62+l2*.38,9.);
      vec3 under=vec3(.05,.2,.2)*(lace*1.5+.16*clamp(s.x*1.4+.4,0.,1.))*far*exp(-L*.085);
      gl_FragColor=vec4((sky*m+under)*a,1.); }` })); surf.rotation.x = Math.PI / 2; surf.frustumCulled = false; rig.add(surf);
// the splinters of light: tall thin sheets hung round you, each its own colour, each running with slow bands, turned always to face you
const TINTS = [[0.25, 1, 0.7], [0.3, 0.75, 1], [0.62, 0.45, 1], [1, 0.45, 0.75], [0.35, 1, 0.45], [0.9, 0.95, 0.5]], shards = [];
for (let i = 0; i < 16; i++) { const a = i * 2.39996 + 0.4, r = 3.2 + ((i * 7) % 11) * 1.25, w = 0.5 + ((i * 5) % 7) * 0.22, h = 30, tint = TINTS[i % TINTS.length], u = { t: { value: 0 }, sd: { value: i * 1.37 }, amt: { value: 0 }, col: { value: new THREE.Color(tint[0], tint[1], tint[2]) }, run: { value: 0 }, yS: { value: 3 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec2 v; varying vec3 vR; void main(){ v = uv; vec4 w = modelMatrix * vec4(position, 1.); vR = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec2 v; varying vec3 vR; uniform float t, sd, amt, run, yS; uniform vec3 col; void main(){ float e = smoothstep(0., .4, v.x) * smoothstep(1., .6, v.x); float up = pow(v.y, 1.7); float b = .5 + .5 * sin((v.y * 7. + run) * (1.3 + .2 * sin(sd)) + t * (.5 + .2 * sin(sd * 3.)) + sd * 40.); float s = .65 + .35 * sin(v.x * 16. + v.y * 5. + t * .8 + sd); float core = smoothstep(.5, .0, abs(v.x - .5 - .12 * sin(v.y * 9. + sd))) ; float a = (e * .55 + core * core * 1.2) * up * (.2 + .8 * b * b) * s; a *= (1. - smoothstep(yS * .4, yS * .97, vR.y)) * (1. - smoothstep(.5, .97, v.y)) * (1. - .75 * smoothstep(.55, .97, normalize(vR).y)); gl_FragColor = vec4(mix(col, vec3(1.), .3 * b * core) * a * amt * 2.6, 1.); }' }));
  m.position.set(Math.cos(a) * r, 7 + (i % 3), Math.sin(a) * r); m.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); m.rotation.z = ((i * 3) % 7 - 3) * 0.035; m.frustumCulled = false; rig.add(m); shards.push({ m, u, k: 0.55 + ((i * 11) % 9) * 0.05 }); }
// small things drifting up past you as you go down
const NP = 700, pp = new Float32Array(NP * 3); for (let i = 0; i < NP; i++) { pp[i * 3] = (Math.random() - 0.5) * 18; pp[i * 3 + 1] = (Math.random() - 0.5) * 18; pp[i * 3 + 2] = (Math.random() - 0.5) * 18; }
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); const snow = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x9fe0d6, size: 0.06, map: DOT, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, sizeAttenuation: true })); snow.frustumCulled = false; rig.add(snow);
// the fish: two of each. A wrapper each, its +Z the way it swims. Their lights breathe as their maker's note said: mostly steady, a slow swell, a quick tremble
const fish = [], glow = new THREE.PointLight(0x3fd8c8, 0, 14, 1.6); scene.add(glow);   // one light, always in the scene: a light that comes and goes makes every material in the country be built again
const _lc = new THREE.Color(), _l2 = new THREE.Color(); const KINDS = [['fish_blackdevil', 3.1, 0x66ffe6], ['fish_viperfish', 2.6, 0x7fb4ff], ['fish_gulper', 2.9, 0xff8a70]];
for (let n = 0; n < 6; n++) { const [id, sc, lc] = KINDS[n % 3], src0 = MODELS['made_' + id]; if (!src0) continue; const src = n < 3 ? src0 : src0.clone(true), g = new THREE.Group(), lights = []; src.scale.setScalar(sc * (n < 3 ? 1 : 0.7)); g.add(src); g.visible = false; rig.add(g);
  src.traverse(m => { if (!m.isMesh) return; m.frustumCulled = false; m.castShadow = false; const fix = mt => { const c = mt.clone(); c.fog = false; if (c.name === 'photophores') lights.push([c, c.emissiveIntensity || 1]); return c; }; m.material = Array.isArray(m.material) ? m.material.map(fix) : fix(m.material); }); cover(src, id, { own: 1 });
  const mx = new THREE.AnimationMixer(src), clip = (CLIPS['made_' + id] || []).find(c => c.name === 'swim'); if (clip) { const a = mx.clipAction(clip); a.play(); mx.setTime(n * 1.3); }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: lc, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.setScalar(sc * (n < 3 ? 1.5 : 1.05)); halo.position.set(0, 0.05 * sc, 0.12 * sc); g.add(halo);
  fish.push({ g, mx, lights, lc, halo, t0: 0, from: new V3(), to: new V3(), sp: 1, ph: n * 1.7, p: new V3() }); }
const SH = shoal(rig);
// and two of the jellyfish of the standing water, grown to the size of a person: they hang in the way ahead, beating, and go up past you as you go down
const JF = [[0.62, 0, 3.2, 3.6, -0.34, -2.7, 0.25], [0.46, 2, 9.5, 4.6, 0.52, -2.8, 0.27]].map(([r, i, t0, far, side, y0, up]) => { const J = jelly(r, i); J.g.visible = false; rig.add(J.g); const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, color: i ? 0x7f86ff : 0xff9a80, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.setScalar(r * 5.5); halo.position.y = -r * 0.3; J.g.add(halo); return { J, halo, r, t0, far, side, y0, up, ph: i * 2 }; });
// each comes from out in the dark ahead of where you were looking, passes within arm's reach, and goes on behind
function launch(yaw) { fish.forEach((f, n) => { const a = yaw + ((n * 2.1) % 2.4 - 1.2), d0 = 17 + (n % 3) * 2.5, side = (n % 2 ? 1 : -1) * (0.55 + (n % 3) * 0.4), hy = [-0.3, 0.5, -0.9, 0.9, 0.1, -0.5][n], fx = -Math.sin(a), fz = -Math.cos(a); f.from.set(fx * d0, hy + (n % 2 ? 2 : -2), fz * d0); f.to.set(-fx * 12 + fz * side * 2, hy * 0.4, -fz * 12 - fx * side * 2); f.t0 = 1.2 + n * 2.5; f.sp = [3.2, 4.0, 2.8, 3.6, 4.4, 3.0][n]; f.g.visible = false; }); }
const _a = new V3(), _b = new V3();
function start(spot) { if (S.on) return; S.on = true; S.t = 0; S.spot = spot; S.sent = 0; S.yaw = P.yaw; S.days[spot.id] = G.day || 1; G.rapt = true; launch(P.yaw); if (A.ready) post({ type: 'dream', on: 1, kind: 1, seed: (G.day || 1) * 13 + S.count }); }
function end() { S.on = false; S.count++; G.rapt = false; G.eyeFn = null; rig.visible = false; hide(false); glow.intensity = 0; pu.deep.value = 0; pu.veil.value = 0; pu.bloomAmt.value = BLOOM; say('You are standing in ' + S.spot.name + ', wet to the chest. The bottom is where it always was.', 7); }
function updateDepths(dt, t) {
  if (!S.on) { if (!G.started || G.panel || G.photo || G.dreaming || G.below || G.inWoods) return; for (const s of SPOTS) { const d = Math.hypot(P.x - s.x, P.z - s.z); if (d > 7) S.far[s.id] = 1; if (d < s.r && S.far[s.id] && S.days[s.id] !== (G.day || 1)) { S.far[s.id] = 0; start(s); break; } } return; }
  S.t += dt; const T = S.t; if (T >= LEN) { end(); return; }
  // the dark comes over, you are under, and at the end the same the other way
  pu.veil.value = T < IN + 1 ? 1 - Math.abs(T - IN) / (T < IN ? IN : 1) : T > OUT - 0.7 ? 1 - Math.min(1, Math.abs(T - OUT) / (T < OUT ? 0.7 : 0.6)) : 0; const under = T >= IN && T < OUT; rig.visible = under; hide(under); if (!under) { G.eyeFn = null; pu.deep.value = 0; glow.intensity = 0; return; }
  const u = T - IN, depth = 15 * (1 - Math.exp(-u / 8)), amt = sm(u / 2) * sm((OUT - T) / 1.5); S.depth = depth; pu.deep.value = amt; pu.bloomAmt.value = BLOOM + 0.3 * amt;
  const cy = DEEP - depth; rig.position.set(eye.x, cy, eye.z); G.eyeFn = cam => { cam.position.set(eye.x, cy, eye.z); cam.rotation.z = Math.sin(T * 0.4) * 0.03; };
  shell.material.uniforms.k.value = 0.35 + 0.65 * Math.exp(-depth / 9); surf.position.y = 2.2 + depth; surf.material.uniforms.H.value = 2.2 + depth; surf.material.uniforms.t.value = t % 600; surf.material.uniforms.a.value = Math.exp(-depth / 13) * 0.95 * amt;
  for (const s of shards) { s.u.t.value = t; s.u.run.value = depth * 0.45; s.u.yS.value = 2.2 + depth; s.u.amt.value = amt * s.k * (0.5 + 0.5 * Math.sin(t * 0.21 + s.u.sd.value)) * (0.35 + 0.65 * Math.exp(-depth / 16)); s.m.rotation.y = Math.atan2(-s.m.position.x, -s.m.position.z); }
  const vy = 15 / 8 * Math.exp(-u / 8) + 0.12, pa = pg.attributes.position; for (let i = 0; i < NP; i++) { let y = pp[i * 3 + 1] + vy * dt; if (y > 9) y -= 18; pp[i * 3 + 1] = y; pp[i * 3] += Math.sin(t * 0.7 + i) * dt * 0.03; } pa.needsUpdate = true;
  SH.step(u, dt, sm((u - 1.5) / 3.5) * sm((OUT - T) / 2.5));
  for (const j of JF) { const k = u - j.t0, y = j.y0 + k * j.up + 0.12 * Math.sin(k * 1.2), on = k > 0 && y < 7; j.J.g.visible = on; if (!on) continue; const a = S.yaw + j.side + 0.02 * k, d = j.far - 0.05 * k, fade = sm(k / 2.5) * amt; j.ph += dt * 1.35; j.J.g.position.set(-Math.sin(a) * d, y, -Math.cos(a) * d); const b = j.J.step(j.ph, t, 0.8 * fade, 0.25 * Math.sin(t * 0.1 + j.r), 0.25); j.J.mat.opacity = fade; j.halo.material.opacity = (0.07 + 0.09 * b) * fade; }
  let nearD = 1e9, nearF = null;
  for (const f of fish) { const k = (u - f.t0) * f.sp / f.from.distanceTo(f.to); if (k < 0 || k > 1) { f.g.visible = false; f.p.set(0, -40, 0); continue; } f.g.visible = true; _a.lerpVectors(f.from, f.to, k); _a.y += Math.sin(u * 0.8 + f.ph) * 0.25; _b.lerpVectors(f.from, f.to, Math.min(1, k + 0.01)); _b.y += Math.sin((u + 0.05) * 0.8 + f.ph) * 0.25; f.g.position.copy(_a); f.g.lookAt(_b.add(rig.position)); f.mx.update(dt); f.p.copy(_a);
    const tw = f.ph + t, pulse = 0.71 + 0.22 * Math.sin(1.53 * tw) + 0.07 * Math.sin(4.17 * tw); for (const [m, v] of f.lights) m.emissiveIntensity = v * pulse * 4; f.halo.material.opacity = 0.17 * pulse * amt; const dn = _a.length(); if (dn < nearD) { nearD = dn; nearF = f; f.pulse = pulse; } }
  // the light: by you, your own faint one; as a fish comes close it goes out to it and takes its colour
  { const k = nearF ? sm(1 - nearD / 9) : 0; _lc.setHex(0x3fd8c8); if (nearF) _lc.lerp(_l2.setHex(nearF.lc), k); glow.color.copy(_lc); glow.intensity = (2.4 + 9 * k * (nearF ? nearF.pulse : 1)) * amt; glow.position.set(rig.position.x, rig.position.y + 0.5, rig.position.z); if (nearF) glow.position.lerp(_b.copy(nearF.p).add(rig.position), k * 0.8); }
  S.sent -= dt; if (S.sent <= 0 && A.ready) { S.sent = 0.04; post({ type: 'dream', pos: fish.slice(0, 3).map(f => [eye.x + f.p.x, eye.y + f.p.y, eye.z + f.p.z]) }); } }
const depthsPlain = () => ({ days: S.days, count: S.count }), restoreDepths = s => { if (S.on) { if (A.ready) post({ type: 'dream', on: 0 }); S.on = false; G.rapt = false; G.eyeFn = null; rig.visible = false; hide(false); glow.intensity = 0; pu.deep.value = 0; pu.veil.value = 0; pu.bloomAmt.value = BLOOM; } S.days = (s && s.days) || {}; S.count = (s && s.count) || 0; S.far = {}; };
void POND_Y; void groundH;
export { S as DEPTHS, SPOTS as DEPTH_SPOTS, fish as DEPTH_FISH, start as depthsStart, updateDepths, depthsPlain, restoreDepths };
