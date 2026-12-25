// The one on the porch swing of the house that can be gone into. After dark an old woman nobody would call alive sits there in her nightgown, hands on her knees, rocking a little, her feet not all there.
// She turns her head to whoever stands on the path; come up the steps and she thins out, and is there again when they have gone. She is how anybody knows which house is open.
//   porchGhost(h, dt, t), every frame the walker is by the house; h.swing.g is what she sits on
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { skyInfo } from '../world/sky.js';
import { camera } from '../world/gfx.js';
import { P } from '../game/state.js';

const S = { k: 0, on: 0, g: null, yaw: 0, pit: 0, busy: 0, look: 0 }, U = { ghK: { value: 0 }, ghT: { value: 0 }, ghO: { value: new THREE.Vector3() } }, V3 = THREE.Vector3, Qt = THREE.Quaternion, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), v1 = new V3(), q1 = new Qt(), q2 = new Qt(), qi = new Qt(), X = new V3(1, 0, 0), Y = new V3(0, 1, 0);
const NOISE = 'float ghN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=vec4(0.,157.,113.,270.)+dot(i,vec3(1.,157.,113.));vec4 a=fract(sin(h)*43758.5453),b=fract(sin(h+1.)*43758.5453);vec4 m=mix(a,b,f.x);return mix(mix(m.x,m.y,f.y),mix(m.z,m.w,f.y),f.z);}';
// seen through: brightest where it turns away, thin from the shins down, with something drifting up through it
function pale(m) { const o = m.clone(); o.vertexColors = true; o.transparent = true; o.depthWrite = false; o.side = THREE.FrontSide; o.roughness = 1; o.envMapIntensity = 0.5; if (m.name === 'hair') { o.side = THREE.DoubleSide; o.alphaTest = 0.4; } o.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = 'varying vec3 gHp; uniform vec3 ghO;\n' + sh.vertexShader.replace('#include <project_vertex>', 'gHp = (modelMatrix * vec4(transformed, 1.)).xyz - ghO;\n#include <project_vertex>'); sh.fragmentShader = 'varying vec3 gHp; uniform float ghK, ghT;\n' + NOISE + '\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
    { float l = dot(diffuseColor.rgb, vec3(.3,.59,.11)), rim = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.7), w = ghN(gHp * 9. + vec3(0., -ghT * .35, ghT * .1)) * .6 + ghN(gHp * 23. + vec3(0., -ghT * .6, 0.)) * .4;
      vec3 cold = vec3(.74, .80, .80), n = normalize(vNormal); float shape = .35 + .65 * clamp(dot(n, normalize(vec3(-.45, .8, .5))), 0., 1.); outgoingLight = vec3(dot(outgoingLight, vec3(.3,.59,.11))) * cold * .45 + cold * (.03 + .42 * pow(l, .8) * shape + .16 * rim) * (.8 + .4 * w);
      #ifdef GH_HAIR
      outgoingLight = vec3(.30, .29, .27) * (.55 + .9 * l + .35 * w);
      #endif
      diffuseColor.a = ghK * clamp(.66 + .34 * rim, 0., 1.) * (.74 + .38 * w) * smoothstep(.06, .44, gHp.y + (w - .5) * .16); }
    #include <opaque_fragment>`); }; if (m.name === 'hair' || m.name === 'lash') o.defines = { ...o.defines, GH_HAIR: 1 }; o.customProgramCacheKey = () => 'porch ghost 3'; return o; }
async function make(h) { if (S.busy) return; S.busy = 1; const r = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(import.meta.env.BASE_URL + 'scan/grown/swing_ghost.glb').catch(e => { console.warn('nobody on the porch', e); return null; }); if (!r) return; const g = r.scene, B = {}, M = new Map(), list = []; g.traverse(c => { if (c.isBone) B[c.name] = c; if (c.isMesh) list.push(c); });
  // drawn first as depth alone, so that only the nearest of her is seen and not what is inside
  const dm = new THREE.MeshBasicMaterial({ colorWrite: false }); for (const c of list) { c.frustumCulled = false; c.castShadow = c.receiveShadow = false; const n = c.material.name; if (n === 'hair') dm.name = 'depth'; if (!M.has(c.material)) M.set(c.material, pale(c.material)); if (n !== 'hair' && n !== 'lash') { const d = c.clone(); d.material = dm; d.renderOrder = 6; if (c.isSkinnedMesh) d.bind(c.skeleton, c.bindMatrix); c.parent.add(d); } c.material = M.get(c.material); c.renderOrder = n === 'hair' || n === 'lash' ? 8 : 7; }
  const base = new THREE.Group(); base.add(g); S.B = B; S.g = base; base.visible = false; base.name = 'the one on the porch swing'; const bb = new THREE.Box3(), hp = B.root ? B.root.getWorldPosition(new V3()) : new V3(0, 0.5, 0); void bb; S.hip = hp.y; base.position.set(0.28, -2.0 + 0.565 - hp.y, 0.05 - hp.z); base.rotation.y = Math.PI; if (B.head) S.h0 = B.head.quaternion.clone(); if (B.neck01) S.n0 = B.neck01.quaternion.clone(); h.swing.g.add(base); }
function porchGhost(h, dt, t) { if (!h.swing) return; const night = skyInfo.night > 0.45 || !!S.day; if (night && !S.g) make(h); if (!S.g) return; S.h = h; U.ghT.value = t; h.swing.g.getWorldPosition(v1); const d = Math.hypot(P.x - v1.x, P.z - v1.z), want = night ? clamp((d - 2.0) / 2.2, 0, 1) : 0; S.k += clamp(want - S.k, -dt * 0.9, dt * 0.35); U.ghK.value = S.k; S.g.visible = S.k > 0.004; S.g.getWorldPosition(U.ghO.value); if (!S.g.visible) return;
  // she keeps it going herself
  const s = h.swing; if (Math.abs(s.a) + Math.abs(s.v) * 0.45 < 0.075 * S.k) s.v += Math.sign(s.v || 1) * dt * 0.12;
  const hd = S.B.head, nk = S.B.neck01; if (!hd || !nk) return; hd.quaternion.copy(S.h0); nk.quaternion.copy(S.n0); S.look += ((d < 13 ? 1 : 0) - S.look) * Math.min(1, dt * 0.5); S.g.updateWorldMatrix(true, true); hd.getWorldPosition(v1); v1.sub(camera.position).negate(); S.g.getWorldQuaternion(q1); v1.applyQuaternion(q1.invert()); const y = clamp(Math.atan2(v1.x, v1.z), -1.15, 1.15), p = clamp(Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), -0.4, 0.4); S.yaw += (y * S.look - S.yaw) * Math.min(1, dt * 0.9); S.pit += (p * S.look + 0.34 * (S.look - 1) + 0.02 * Math.sin(t * 0.8) - S.pit) * Math.min(1, dt * 0.9);
  for (const [b, k] of [[nk, 0.4], [hd, 0.6]]) { S.g.getWorldQuaternion(q1); b.parent.getWorldQuaternion(q2); qi.copy(q2).invert().multiply(q1); const e = new Qt().setFromAxisAngle(Y, S.yaw * k).multiply(new Qt().setFromAxisAngle(X, -S.pit * k)); e.premultiply(qi).multiply(qi.clone().invert()); b.quaternion.premultiply(e); b.updateMatrixWorld(true); } }
export { porchGhost, S as PGHOST };
