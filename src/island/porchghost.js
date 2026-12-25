// The one on the porch swing of the house that can be gone into. After dark something in an old gauze gown sits there, hands on its knees, rocking a little, its feet not all there: a great white
// head with great holes for eyes and a mouth sewn shut in black thread, thin matted hair hanging from it (ghosthead.js).
// She turns her head to whoever stands on the path; come up the steps and she thins out, and is there again when they have gone. She is how anybody knows which house is open.
//   porchGhost(h, dt, t), every frame the walker is by the house; h.swing.g is what she sits on
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { skyInfo } from '../world/sky.js';
import { camera } from '../world/gfx.js';
import { P } from '../game/state.js';
import { ghostHead } from './ghosthead.js';

const S = { k: 0, on: 0, g: null, yaw: 0, pit: 0, busy: 0, look: 0 }, U = { ghK: { value: 0 }, ghT: { value: 0 }, ghO: { value: new THREE.Vector3() } }, V3 = THREE.Vector3, Qt = THREE.Quaternion, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), v1 = new V3(), q1 = new Qt(), q2 = new Qt(), qi = new Qt(), X = new V3(1, 0, 0), Y = new V3(0, 1, 0);
const NOISE = 'float ghN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=vec4(0.,157.,113.,270.)+dot(i,vec3(1.,157.,113.));vec4 a=fract(sin(h)*43758.5453),b=fract(sin(h+1.)*43758.5453);vec4 m=mix(a,b,f.x);return mix(mix(m.x,m.y,f.y),mix(m.z,m.w,f.y),f.z);}';
// seen through: brightest where it turns away, thin from the shins down, with something drifting up through it
function pale(m) { const o = m.clone(); o.vertexColors = true; o.transparent = true; o.depthWrite = false; o.side = THREE.FrontSide; o.roughness = 1; o.envMapIntensity = 0.5; if (m.name === 'hair') { o.side = THREE.DoubleSide; o.alphaTest = 0.4; } o.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = 'varying vec3 gHp; uniform vec3 ghO;\n' + sh.vertexShader.replace('#include <project_vertex>', 'gHp = (modelMatrix * vec4(transformed, 1.)).xyz - ghO;\n#include <project_vertex>'); sh.fragmentShader = 'varying vec3 gHp; uniform float ghK, ghT;\n' + NOISE + '\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
    { float l = dot(diffuseColor.rgb, vec3(.3,.59,.11)), rim = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.7), w = ghN(gHp * 9. + vec3(0., -ghT * .35, ghT * .1)) * .6 + ghN(gHp * 23. + vec3(0., -ghT * .6, 0.)) * .4;
      vec3 cold = vec3(.74, .80, .80), n = normalize(vNormal); float shape = .35 + .65 * clamp(dot(n, normalize(vec3(-.45, .8, .5))), 0., 1.); outgoingLight = vec3(dot(outgoingLight, vec3(.3,.59,.11))) * cold * .45 + cold * (.03 + .42 * pow(l, .8) * shape + .16 * rim) * (.8 + .4 * w);
      #ifdef GH_HAIR
      outgoingLight = vec3(.30, .29, .27) * (.55 + .9 * l + .35 * w);
      #endif
      #ifdef GH_STRAND
      outgoingLight = diffuseColor.rgb * (.20 + .74 * shape + .30 * pow(clamp(dot(n, normalize(vec3(-.35, .5, .8))), 0., 1.), 5.)) * (.9 + .2 * w);
      #endif
      #ifdef GH_FACE
      outgoingLight = diffuseColor.rgb * (vec3(.10, .115, .12) + vec3(.80, .84, .82) * shape * shape) * (.86 + .28 * w) + cold * .07 * rim * smoothstep(.05, .3, l);
      #endif
      #ifdef GH_TOOTH
      outgoingLight = diffuseColor.rgb * (.25 + .9 * shape) + vec3(.16, .15, .14) * pow(clamp(dot(n, normalize(vec3(-.4, .55, .75))), 0., 1.), 14.);
      #endif
      #ifdef GH_GOWN
      { float an = atan(gHp.x, gHp.z + .1), f1 = ghN(vec3(an * 13., gHp.y * 2.2, 3.)), f2 = ghN(vec3(an * 41., gHp.y * 5. + f1 * 3., 8.)), st = smoothstep(.45, .8, ghN(gHp * vec3(7., 4., 7.))); outgoingLight *= (.34 + .86 * f1 * f1 + .42 * f2 + .25 * pow(abs(sin(an * 9. + f1 * 5. + gHp.y * 3.)), 3.)) * mix(vec3(1.), vec3(.66, .60, .50), st * .8); outgoingLight = outgoingLight * vec3(1.02, .985, .96); }
      #endif
      #ifdef GH_FLESH
      outgoingLight *= mix(vec3(1.10, .98, .70), vec3(.62, .45, .30), smoothstep(.4, .75, ghN(gHp * 42.)));
      #endif
      diffuseColor.a = ghK * clamp(.80 + .2 * rim, 0., 1.) * (.78 + .3 * w) * smoothstep(.06, .44, gHp.y + (w - .5) * .16);
      #ifdef GH_FACE
      diffuseColor.a = ghK * mix(.98, .80 + .16 * rim, smoothstep(.02, .22, l)) * (.92 + .1 * w);
      #endif
      #ifdef GH_TOOTH
      diffuseColor.a = ghK;
      #endif
      #ifdef GH_STRAND
      diffuseColor.a = ghK * (.66 + .2 * w);
      #endif
    }
    #include <opaque_fragment>`); }; if (m.name === 'hair' || m.name === 'lash') o.defines = { ...o.defines, GH_HAIR: 1 }; if (m.name === 'needles') o.side = THREE.DoubleSide; const D = { skull: 'GH_FACE', needles: 'GH_TOOTH', strands: 'GH_STRAND', gown: 'GH_GOWN', flesh: 'GH_FLESH' }[m.name]; if (D) o.defines = { ...o.defines, [D]: 1 }; o.customProgramCacheKey = () => 'porch ghost 4'; return o; }
async function make(h) { if (S.busy) return; S.busy = 1; const r = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(import.meta.env.BASE_URL + 'scan/grown/swing_ghost.glb').catch(e => { console.warn('nobody on the porch', e); return null; }); if (!r) return; const g = r.scene, B = {}, M = new Map(), list = []; g.traverse(c => { if (c.isBone) B[c.name] = c; if (c.isMesh) list.push(c); });
  // of the made body only the gown and what comes out of its sleeves and hem is kept
  const old = list.filter(c => /^(skin|mouth|eye|lash|hair)$/.test(c.material.name)); for (const c of old) { c.parent.remove(c); c.geometry.dispose(); list.splice(list.indexOf(c), 1); }
  // drawn first as depth alone, so that only the nearest of her is seen and not what is inside
  const dm = new THREE.MeshBasicMaterial({ colorWrite: false }); for (const c of list) { c.frustumCulled = false; c.castShadow = c.receiveShadow = false; const n = c.material.name; if (n === 'hair') dm.name = 'depth'; if (!M.has(c.material)) M.set(c.material, pale(c.material)); if (n !== 'hair' && n !== 'lash') { const d = c.clone(); d.material = dm; d.renderOrder = 6; if (c.isSkinnedMesh) d.bind(c.skeleton, c.bindMatrix); c.parent.add(d); } c.material = M.get(c.material); c.renderOrder = n === 'hair' || n === 'lash' ? 8 : 7; }
  for (const q of ghostHead(list, B, pale)) { const c = q.mesh; c.renderOrder = 7; const d = new THREE.SkinnedMesh(c.geometry, dm); d.bind(c.skeleton, c.bindMatrix); d.frustumCulled = false; d.renderOrder = 6; if (q.solid) c.parent.add(d); else c.renderOrder = 8; }
  const base = new THREE.Group(); base.add(g); S.B = B; S.g = base; base.visible = false; base.name = 'the one on the porch swing'; const bb = new THREE.Box3(), hp = B.root ? B.root.getWorldPosition(new V3()) : new V3(0, 0.5, 0); void bb; S.hip = hp.y; base.position.set(0.28, -2.0 + 0.565 - hp.y, 0.05 - hp.z); base.rotation.y = Math.PI; if (B.head) S.h0 = B.head.quaternion.clone(); if (B.neck01) S.n0 = B.neck01.quaternion.clone(); 
  // she sits on the bench itself: where its slats are is looked for under her (not the top of its back), and the gown, whose underside is 0.837 m over her own ground, is pressed into them a little
  { const pv = h.swing.g, rc = new THREE.Raycaster(), o = new V3(), d = new V3(), q = new Qt(); pv.updateWorldMatrix(true, true); pv.getWorldQuaternion(q); d.set(0, -1, 0).applyQuaternion(q); const ys = []; for (const x of [-0.5, -0.2, 0.1, 0.28, 0.6]) for (const z of [-0.12, -0.05, 0.02, 0.09]) { o.set(x, -0.3, z); pv.localToWorld(o); rc.set(o, d); const f = rc.intersectObject(pv, true)[0]; if (f) ys.push(-0.3 - f.distance); } ys.sort((a, b) => a - b); S.seat = ys.length ? ys[ys.length >> 1] : -1.55; if (S.seat < -2.2 || S.seat > -0.9) S.seat = -1.55; base.position.y = S.seat - 0.837 + 0.015; }
  h.swing.g.add(base); }
function porchGhost(h, dt, t) { if (!h.swing) return; const night = skyInfo.night > 0.7 || !!S.day; if (night && !S.g) make(h); if (!S.g) return; S.h = h; U.ghT.value = t; h.swing.g.getWorldPosition(v1); const d = Math.hypot(P.x - v1.x, P.z - v1.z), want = night ? clamp((d - 2.0) / 2.2, 0, 1) : 0; S.k += clamp(want - S.k, -dt * 0.9, dt * 0.35); U.ghK.value = S.k; S.g.visible = S.k > 0.004; S.g.getWorldPosition(U.ghO.value); if (!S.g.visible) return;
  // she keeps it going herself
  const s = h.swing; if (Math.abs(s.a) + Math.abs(s.v) * 0.45 < 0.075 * S.k) s.v += Math.sign(s.v || 1) * dt * 0.12;
  const hd = S.B.head, nk = S.B.neck01; if (!hd || !nk) return; hd.quaternion.copy(S.h0); nk.quaternion.copy(S.n0); S.look += ((d < 13 ? 1 : 0) - S.look) * Math.min(1, dt * 0.5); S.g.updateWorldMatrix(true, true); hd.getWorldPosition(v1); v1.sub(camera.position).negate(); S.g.getWorldQuaternion(q1); v1.applyQuaternion(q1.invert()); const y = clamp(Math.atan2(v1.x, v1.z), -1.15, 1.15), p = clamp(Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), -0.4, 0.4); S.yaw += (y * S.look - S.yaw) * Math.min(1, dt * 0.9); S.pit += (p * S.look + 0.34 * (S.look - 1) + 0.02 * Math.sin(t * 0.8) - S.pit) * Math.min(1, dt * 0.9);
  for (const [b, k] of [[nk, 0.4], [hd, 0.6]]) { S.g.getWorldQuaternion(q1); b.parent.getWorldQuaternion(q2); qi.copy(q2).invert().multiply(q1); const e = new Qt().setFromAxisAngle(Y, S.yaw * k).multiply(new Qt().setFromAxisAngle(X, -S.pit * k)); e.premultiply(qi).multiply(qi.clone().invert()); b.quaternion.premultiply(e); b.updateMatrixWorld(true); } }
export { porchGhost, S as PGHOST };
