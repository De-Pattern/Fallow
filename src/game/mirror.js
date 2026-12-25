// Flat water as a true mirror. Until now a pond could show only what was already in the picture (lightpass.js follows a ray through it), so a tree whose top was out of view had no
// reflection and the far bank stopped at the edge of the screen. Here the country is drawn a second time from under the nearest water, as the water sees it, at half the size and on
// every second frame; lightpass.js looks each point of the surface up in it, bent by the ripples. What was drawn a frame ago is looked up with the eye it was drawn from, so it does not slide.
// Not on low. Left out of the mirror: what is in the walker's hands, and the undergrowth (layer 3), which is most of the triangles there are and at that size is not missed.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { renderer } from '../world/gfx.js';
import { WATERS } from '../world/optics.js';
import { SEA_Y, EDGE, ISLE } from '../world/land.js';
import { G } from './state.js';

const HI = Q.name === 'high', MIR = { on: !!Q.taa, n: 0, drawn: 0, k: 0, at: null, every: HI ? 3 : 4, size: HI ? 0.45 : 0.35, calls: 0, u: { tMir: { value: null }, tMirZ: { value: null }, mVP: { value: new THREE.Matrix4() }, mir4: { value: new THREE.Vector4(0, 0, 0, 0) }, mirY: { value: 0 } } };   // mir4: the water's middle x and z, its reach (less than 0: the sea), how strongly the mirror is laid on
const rt = MIR.on ? new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true }) : null; if (rt) { rt.depthTexture = new THREE.DepthTexture(4, 4); rt.depthTexture.type = THREE.UnsignedIntType; MIR.u.tMir.value = rt.texture; MIR.u.tMirZ.value = rt.depthTexture; }
const cam2 = new THREE.PerspectiveCamera(), eye = new THREE.Vector3(), look = new THREE.Vector3(), up = new THREE.Vector3(), q = new THREE.Vector4(), pl = new THREE.Vector4(), plane = new THREE.Plane(), n = new THREE.Vector3(), rot = new THREE.Matrix4(), ball = new THREE.Sphere(), fr = new THREE.Frustum(), m4 = new THREE.Matrix4();
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// which water, and how much of the mirror there is (it comes in as the walker comes near)
function pick() { if (G.north || G.below || G.under || G.inWoods) return null; let best = null, bk = 0; for (const w of WATERS) { if (eye.y < w.y + 0.12) continue; const d = Math.hypot(eye.x - w.x, eye.z - w.z) - w.r, k = 1 - sm(38, 55, d); if (k <= bk) continue; ball.center.set(w.x, w.y, w.z); ball.radius = w.r; if (fr.intersectsSphere(ball)) { best = w; bk = k; } }
  if (!best && eye.y > SEA_Y + 0.12 && eye.y < SEA_Y + 45) { const a = Math.max(Math.abs(eye.x), Math.abs(eye.z)), k = a < EDGE ? sm(EDGE - 34, EDGE - 14, a) : 1 - sm(60, 90, ISLE.r - Math.hypot(eye.x - ISLE.x, eye.z - ISLE.z)); if (k > 0.01) { best = MIR.sea || (MIR.sea = { x: 0, z: 0, r: -EDGE, y: SEA_Y }); bk = k; } } MIR.k = bk; return best; }
// what is too small from here to be made out in rippled water is not drawn in it. How big each thing in the country is gets measured once, a few at a time; a thing with a lamp in it is never put out, since that would rebuild every material
const BIG = new WeakMap(), bx = new THREE.Box3(), bs = new THREE.Sphere();
function small(scene, wy) { const out = []; let left = 24; for (const o of scene.children) { if (!o.visible || o.isLight || o.isCamera) continue; let b = BIG.get(o); if (!b) { if (left-- <= 0) continue; let lamp = false, any = false; o.traverse(c => { if (c.isLight) lamp = true; if (c.isInstancedMesh || c.isPoints || c.isSprite || c.frustumCulled === false) any = true; }); if (lamp || any) b = { keep: 1 }; else { bx.setFromObject(o); if (bx.isEmpty()) b = { keep: 1 }; else { bx.getBoundingSphere(bs); b = { r: bs.radius, dx: bs.center.x - o.position.x, dy: bs.center.y - o.position.y, dz: bs.center.z - o.position.z }; } } BIG.set(o, b); }
    if (b.keep) continue; const d = Math.hypot(o.position.x + b.dx - eye.x, o.position.y + b.dy - wy, o.position.z + b.dz - eye.z); if (b.r / Math.max(d, 0.1) < 0.028 || o.position.y + b.dy + b.r < wy) { out.push(o); o.visible = false; } } return out; }
function mirrorFrame(scene, cam, W, H) { if (!MIR.on) return; const U = MIR.u; cam.updateMatrixWorld(); eye.setFromMatrixPosition(cam.matrixWorld); fr.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const w = pick(); if (!w) { MIR.at = null; U.mir4.value.w = 0; return; }
  U.mir4.value.set(w.x, w.z, w.r, MIR.k); if (w === MIR.at && MIR.n++ % MIR.every) return; MIR.at = w; U.mirY.value = w.y;
  const w2 = Math.max(8, Math.round(W * MIR.size)), h2 = Math.max(8, Math.round(H * MIR.size)); if (rt.width !== w2 || rt.height !== h2) rt.setSize(w2, h2);
  // the eye as far under the water as it is over it, looking up along the bent line
  rot.extractRotation(cam.matrixWorld); look.set(0, 0, -1).applyMatrix4(rot).add(eye); up.set(0, 1, 0).applyMatrix4(rot); up.y = -up.y; look.y = 2 * w.y - look.y; cam2.position.set(eye.x, 2 * w.y - eye.y, eye.z); cam2.up.copy(up); cam2.lookAt(look); cam2.near = cam.near; cam2.far = cam.far; cam2.updateMatrixWorld(); cam2.matrixWorldInverse.copy(cam2.matrixWorld).invert(); cam2.projectionMatrix.copy(cam.projectionMatrix);
  // looked up along this and not along the clipped one below: the two differ only in depth
  U.mVP.value.multiplyMatrices(cam2.projectionMatrix, cam2.matrixWorldInverse);
  // nothing under the water may stand before it: the near plane is laid along the surface (Lengyel)
  plane.setFromNormalAndCoplanarPoint(n.set(0, 1, 0), look.set(0, w.y + 0.012, 0)).applyMatrix4(cam2.matrixWorldInverse); pl.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = cam2.projectionMatrix.elements; q.set((Math.sign(pl.x) + e[8]) / e[0], (Math.sign(pl.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); pl.multiplyScalar(2 / pl.dot(q)); e[2] = pl.x; e[6] = pl.y; e[10] = pl.z + 1; e[14] = pl.w; cam2.projectionMatrixInverse.copy(cam2.projectionMatrix).invert();
  const held = small(scene, w.y); for (const c of cam.children) if (c.visible) { held.push(c); c.visible = false; } const sh = renderer.shadowMap, au = sh.autoUpdate, nu = sh.needsUpdate, was = renderer.getRenderTarget(), c0 = renderer.info.render.calls; sh.autoUpdate = false; sh.needsUpdate = false;
  renderer.setRenderTarget(rt); renderer.render(scene, cam2); renderer.setRenderTarget(was); sh.autoUpdate = au; sh.needsUpdate = nu; for (const c of held) c.visible = true; MIR.drawn++; MIR.calls = renderer.info.render.calls - c0; }
export { MIR, mirrorFrame };
