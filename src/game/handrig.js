// The walker's hands as things with bones (made in Blender: tools/blender/hands.py). A hand is told where its wrist is, which way it faces and what its fingers are doing, and does the
// rest: the forearm comes from the elbow, takes up part of any turning of the wrist as a real one does, the wrist bends no further than a wrist will, and every finger goes to its new
// place on a spring of its own, so that a hand closing closes from the little finger in.
// The hand's own frame: fingers toward -z, the back of it +y, and the thumb of the right hand toward -x. The left is the right in a mirror.
import { thru } from '../world/optics.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { Q } from '../core/quality.js';
import { U } from '../world/uniforms.js';

const V3 = THREE.Vector3, Qn = THREE.Quaternion, X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
let SRC = null; try { SRC = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(import.meta.env.BASE_URL + 'scan/grown/hand_right.glb')).scene; } catch (e) { console.warn('the hands did not come; the drawn ones are used', e); }
// index, middle, ring, little: how far each of the three joints is bent; then the thumb: in across the palm, over toward the fingers, and its two joints; then how far the fingers are spread
const F = (a, b, c, d, t, s) => ({ f: [a, b, c, d], t, s: s || 0 });
const POSE = {
  rest: F([.28, .38, .2], [.34, .44, .24], [.4, .5, .26], [.46, .52, .28], [.12, .2, .15, .15], .02),
  open: F([.02, .06, .04], [0, .05, .04], [.03, .07, .05], [.06, .08, .06], [-.1, .02, 0, .02], .13),
  flat: F([.04, .05, .03], [.02, .05, .03], [.04, .05, .03], [.06, .06, .04], [.02, .05, .05, .05], .05),
  grip: F([1.05, 1.42, .72], [1.12, 1.48, .78], [1.18, 1.5, .8], [1.22, 1.48, .8], [.5, .62, .5, .62], 0),
  fist: F([1.32, 1.62, .92], [1.36, 1.66, .95], [1.36, 1.64, .95], [1.34, 1.58, .92], [.58, .7, .55, .8], 0),
  wide: F([.52, .74, .42], [.56, .8, .46], [.62, .82, .48], [.66, .8, .48], [.35, .62, .22, .3], .07),
  pinch: F([.72, .92, .4], [.82, .86, .42], [.74, .7, .36], [.6, .56, .3], [.42, .66, .34, .34], .02),
  point: F([.1, .14, .08], [1.02, 1.3, .7], [1.16, 1.42, .75], [1.2, 1.4, .75], [.5, .55, .5, .6], 0),
  knuckle: F([1.12, 1.66, .7], [1.05, 1.72, .72], [1.2, 1.66, .8], [1.26, 1.6, .85], [.52, .7, .5, .7], 0),
  nail: F([.42, .72, .5], [.5, .8, .55], [.62, .86, .55], [.72, .86, .55], [.2, .35, .3, .25], .04),
  cup: F([.34, .42, .26], [.38, .46, .28], [.42, .48, .3], [.46, .48, .3], [.35, .4, .1, .1], -.03),
  dev: F([.241, .684, .683], [.243, .703, .702], [.245, .722, .721], [.247, .742, .741], [-.194, -.206, -.03, .705], -.008),   // solved, not posed: tools/grip.mjs
  // a lighter: two fingers and the palm hold it, the thumb on its wheel, and then come down on the lever. Solved, not posed: tools/grip-lighter.mjs
  light: F([.262, 1.341, .353], [.323, 1.371, .384], [.383, 1.402, .414], [.444, 1.432, .444], [-.28, .077, .367, -.074], 0),
  lit: F([.262, 1.341, .353], [.323, 1.371, .384], [.383, 1.402, .414], [.444, 1.432, .444], [-.3, -.033, .886, -.9], 0),
  bow: F([.62, .95, .5], [.82, 1.0, .52], [.86, .98, .5], [.6, .72, .4], [.5, .72, .62, .72], .03),
};
const _a = new V3(), _b = new V3(), _c = new V3(), _q = new Qn(), _q2 = new Qn(), _q3 = new Qn(), _m = new THREE.Matrix4();
let mat = null;
function skin(m) { if (mat) return mat; mat = m; m.envMapIntensity = 0.95; thru(m, [1, 0.4, 0.26], 0.08); if (Q.phone) for (const k of ['map', 'normalMap', 'roughnessMap']) { const t = m[k]; if (!t || !t.image || t.image.width <= 768) continue; const c = document.createElement('canvas'); c.width = c.height = 768; c.getContext('2d').drawImage(t.image, 0, 0, 768, 768); t.image = c; t.needsUpdate = true; } for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = 8;
  // light goes a little way into skin, and rain sits on wool and wax
  m.onBeforeCompile = sh => { sh.uniforms.hWet = U.wet; sh.uniforms.hT = U.time; sh.uniforms.hChill = U.chill; sh.fragmentShader = 'uniform float hWet, hT, hChill;\n' + sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n float sk = smoothstep(.05, .16, diffuseColor.r - diffuseColor.b); roughnessFactor = mix(roughnessFactor, roughnessFactor * mix(.72, .58, sk), hWet); diffuseColor.rgb *= 1. - .16 * hWet * (1. - sk); { float lm = dot(diffuseColor.rgb, vec3(.3, .59, .11)); diffuseColor.rgb = mix(diffuseColor.rgb, lm * vec3(.80, .97, 1.24), .62 * hChill * sk); }')
    .replace('#include <opaque_fragment>', '{ float nv = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.); outgoingLight += diffuseColor.rgb * vec3(1., .36, .24) * sk * (1. - .7 * hChill) * (.1 + .3 * pow(1. - nv, 2.)) * dot(outgoingLight, vec3(.6)) ; }\n#include <opaque_fragment>'); }; return m; }

function makeHand(side) { if (!SRC) return null; const g = new THREE.Group(), root = skClone(SRC); g.add(root); const B = {}, rest = {}; let mesh = null; root.traverse(o => { if (o.isBone) { B[o.name] = o; rest[o.name] = o.quaternion.clone(); } if (o.isSkinnedMesh) mesh = o; }); if (!mesh || !B.hand && !B.hand_1) return null; if (!B.hand) { const k = Object.keys(B).find(n => /^hand/.test(n)); B.hand = B[k]; rest.hand = rest[k]; }
  mesh.material = skin(mesh.material); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false; if (side < 0) g.scale.x = -1;
  const Rf = rest.forearm.clone(), RfI = Rf.clone().invert(), Rh = Rf.clone().multiply(rest.hand);
  const cur = new Float32Array(17), vel = new Float32Array(17), tgt = new Float32Array(17); { const p = POSE.rest; p.f.flat().concat(p.t, p.s).forEach((v, i) => { cur[i] = tgt[i] = v; }); }
  const H = { g, B, mesh, side, cur, tgt, pose: 'rest', seed: side > 0 ? 3.1 : 8.7, wrist: new V3(), q: new Qn(), palm: new V3(), tip: new V3(), nudge: new Float32Array(17),
    // mix of two grips: k of b over a
    set(a, b, k) { H.pose = k > 0.5 && b ? b : a; const p = POSE[a] || POSE.rest, r = b ? POSE[b] : null; let i = 0; for (let f = 0; f < 4; f++) for (let j = 0; j < 3; j++, i++) tgt[i] = r ? p.f[f][j] + (r.f[f][j] - p.f[f][j]) * k : p.f[f][j]; for (let j = 0; j < 4; j++, i++) tgt[i] = r ? p.t[j] + (r.t[j] - p.t[j]) * k : p.t[j]; tgt[16] = r ? p.s + (r.s - p.s) * k : p.s; },
    // a knock felt in the fingers
    jolt(v) { for (let i = 0; i < 16; i++) vel[i] += v * (3 + (i % 3) * 2) * (i % 2 ? 1 : 0.6); },
    // pos: the wrist; q: which way the hand faces; elbow: where the arm comes from. All in the space the hand hangs in
    aim(pos, q, elbow) { H.wrist.copy(pos); _a.copy(elbow).sub(pos).normalize(); _c.copy(Y).applyQuaternion(q);   // the forearm's own back follows the hand's half way
      _b.set(0, 1, 0).lerp(_c, 0.6); if (Math.abs(_b.dot(_a)) > 0.95 * _b.length()) _b.set(side, 0.2, 0); _b.addScaledVector(_a, -_b.dot(_a)).normalize(); _c.crossVectors(_b, _a).normalize(); _m.makeBasis(_c, _b, _a); _q.setFromRotationMatrix(_m);
      _q2.copy(_q).invert().multiply(q); if (_q2.w < 0) { _q2.x *= -1; _q2.y *= -1; _q2.z *= -1; _q2.w *= -1; } const an = 2 * Math.acos(Math.min(1, _q2.w)), lim = 1.25; if (an > lim) { _q3.identity().slerp(_q2, lim / an); _q2.copy(_q3); }
      H.q.copy(_q).multiply(_q2); g.position.copy(pos); g.quaternion.copy(_q); if (side < 0) { _q2.y *= -1; _q2.z *= -1; }
      // the bones hang from the elbow, so the wrist is where the group is
      B.hand.quaternion.copy(RfI).multiply(_q2).multiply(Rh); H.palm.set(0, -0.042, -0.088).applyQuaternion(H.q).add(pos); H.tip.set(0, -0.012, -0.178).applyQuaternion(H.q).add(pos); },
    update(dt, t) { const h = Math.min(dt, 0.033); for (let i = 0; i < 17; i++) { const fi = i < 12 ? (i / 3) | 0 : 4, k = 260 + fi * 45, c = 2 * Math.sqrt(k) * 0.82; vel[i] += (k * (tgt[i] + H.nudge[i] - cur[i]) - c * vel[i]) * h; cur[i] += vel[i] * h; if (cur[i] !== cur[i]) { cur[i] = tgt[i]; vel[i] = 0; } }
      const live = i => 0.018 * Math.sin(t * (0.7 + i * 0.13) + H.seed * i) + 0.01 * Math.sin(t * 2.3 + i * 1.9 + H.seed); let i = 0;
      for (let f = 0; f < 4; f++) for (let j = 1; j <= 3; j++, i++) { const b = B['f' + f + '_' + j]; b.quaternion.copy(rest['f' + f + '_' + j]); if (j === 1) b.quaternion.multiply(_q.setFromAxisAngle(Z, (1.5 - f) * cur[16] * (1 - Math.min(1, cur[i]) * 0.8))); b.quaternion.multiply(_q.setFromAxisAngle(X, -(cur[i] + live(i) * (j === 1 ? 1.4 : 1)))); }
      const a = cur[12], o = cur[13]; B.t_0.quaternion.copy(rest.t_0).multiply(_q.setFromAxisAngle(Y, -o * 0.75)).multiply(_q.setFromAxisAngle(Z, -o * 0.5)).multiply(_q.setFromAxisAngle(X, -a * 0.8 - live(12))); B.t_1.quaternion.copy(rest.t_1).multiply(_q.setFromAxisAngle(X, -cur[14] - live(13))); B.t_2.quaternion.copy(rest.t_2).multiply(_q.setFromAxisAngle(X, -cur[15] - live(14))); } };
  return H; }
// a hand laid on a surface: its back the way the surface faces, its fingers along it, tipped in by so much
function lay(n, along, dig, out) { _b.copy(n).normalize(); _a.copy(along).addScaledVector(_b, -along.dot(_b)); if (_a.lengthSq() < 1e-4) _a.set(-0.3, 1, 0).addScaledVector(_b, -_b.y); _a.normalize(); const s = Math.sin(dig), c = Math.cos(dig); _c.copy(_a).multiplyScalar(c).addScaledVector(_b, -s); const up = _b.clone().multiplyScalar(c).addScaledVector(_a, s); _c.negate(); const x = new V3().crossVectors(up, _c).normalize(); _m.makeBasis(x, up, _c); return out.setFromRotationMatrix(_m); }
export { makeHand, lay, POSE };
