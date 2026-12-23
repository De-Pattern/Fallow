// What is far off in the fog is not drawn. The fog (gfx.js) leaves a small thing nine parts in ten gone at some distance that changes with the weather; past it the thing is
// moved to a layer no camera looks at, so neither the picture nor the sun's shadow pass spends a call on it, and it comes back when the walker does. Nothing's own `visible`
// is touched, so no part of the game is argued with. Big things (the ground, the sea, a cliff) are left alone, and so is whatever the fog does not touch or draws itself.
// A thing that says its bounds are not to be trusted (frustumCulled false) is far only if its own origin is far too, and is left alone if that origin is the world's. The list is walked a slice at a time: all of it about twice a second.
import { G } from '../game/state.js';
import * as THREE from 'three';
import { scene, camera } from './gfx.js';
const F = { on: true, x: 0, z: 0, list: [], i: 0, hid: 0, cut: 400, cutBig: 600, passes: 0 }, _c = new THREE.Vector3(), HID = 2, SEEN = 1;
// a ray cast into the world (for a floor, a stair, what is looked at) must find a thing whether or not it is being drawn: every ray looks in the hidden layer too
for (const k of ['intersectObject', 'intersectObjects']) { const f = THREE.Raycaster.prototype[k]; THREE.Raycaster.prototype[k] = function (...a) { this.layers.enable(1); return f.apply(this, a); }; }
const reach = (n, k) => { const a = 0.35 * n * n, b = n * 0.93; return (-b + Math.sqrt(b * b + 4 * a * k)) / (2 * a); };
function gather() { F.list.length = 0; scene.traverse(o => { if (!(o.isMesh || o.isLine || o.isPoints) || o.isInstancedMesh || o.farKeep || 0) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || m.fog === false || m.isShaderMaterial || !o.geometry) return; F.list.push(o); }); F.i = 0; F.passes++; }
function back() { scene.traverse(o => { if (o.farHid || o.farHidI) { o.layers.mask = SEEN; o.farHid = 0; o.farHidI = 0; } }); F.hid = 0; F.hidI = 0; }
// what is one shape drawn many times over (the mainland's grass, stones, stumps and trunks: three million triangles of them) has no place of its own, so the rule above passed it
// by and it was drawn everywhere, under the north water and on the island too. Each is given the ball that holds all its copies, and is not drawn when the whole ball is far
// off. Looked at again every few seconds, and at once after a jump; a ball is measured again whenever its copies change in number or it is hidden (some follow the walker)
const IN = { t: 0, jump: 0, north: false };
// and the undergrowth, which is a handful of plants wrapped round the walker wherever they go: on the ice under the north water nothing grows, and nine million triangles of
// it were being worked out there for nothing. Not drawn while the walker is there
function instFrame() { const now = performance.now(); if (now - IN.t < 3500 && !IN.jump && IN.north === !!G.north) return; IN.t = now; IN.jump = 0; if (IN.north !== !!G.north) { IN.north = !!G.north; scene.traverse(o => { const g = o.geometry; if (o.isMesh && g && g.isInstancedBufferGeometry && g.attributes.off && g.attributes.rn) { if (IN.north && o.visible) { o.visible = false; o.farGrow = 1; F.grow = (F.grow || 0) + 1; } else if (!IN.north && o.farGrow) { o.visible = true; o.farGrow = 0; } } }); } const cx = camera.position.x, cz = camera.position.z; scene.traverse(o => { if (!o.isInstancedMesh || o.farKeep || o.count < 1 || !o.visible) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || m.fog === false || m.isShaderMaterial) return; if (o.layers.mask !== SEEN && !o.farHidI) return;
    if (!o.boundingSphere || o.farHidI || o.farN !== o.count) { o.computeBoundingSphere(); o.farN = o.count; } const bs = o.boundingSphere; if (!bs || !(bs.radius > 0)) return; _c.copy(bs.center).applyMatrix4(o.matrixWorld); const far = Math.hypot(_c.x - cx, _c.z - cz) - bs.radius > F.cutBig + 90;
    if (far && !o.farHidI) { o.layers.mask = HID; o.farHidI = 1; F.hidI = (F.hidI || 0) + 1; } else if (!far && o.farHidI) { o.layers.mask = SEEN; o.farHidI = 0; F.hidI--; } }); }
function farFrame() { if (!F.on) { if (F.hid || F.hidI) back(); return; } instFrame(); if (F.i >= F.list.length) { gather(); const n = Math.max(0.0008, scene.fog.near); F.cut = Math.min(880, Math.max(120, reach(n, 2.3))); F.cutBig = Math.min(880, Math.max(160, reach(n, 3.6))); }
  const L = F.list, cx = camera.position.x, cz = camera.position.z, jump = Math.hypot(cx - F.x, cz - F.z) > 6; F.x = cx; F.z = cz; if (jump) { gather(); IN.jump = 1; F.jumps = (F.jumps || 0) + 1; }   // moved all at once (the watch, a way under, a test): everything is looked at again now
  const end = jump ? L.length : Math.min(L.length, F.i + Math.ceil(L.length / 26) + 1);
  for (; F.i < end; F.i++) { const o = L[F.i], g = o.geometry; if (o.layers.mask !== SEEN && !o.farHid) continue; if (!g.boundingSphere) g.computeBoundingSphere(); const bs = g.boundingSphere, e = o.matrixWorld.elements, r = bs.radius * Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[8], e[9], e[10]));
    if (!(r < 150)) { /* a very big thing (a country's worth of grass in one shape, a ground): not drawn only when the whole of it is far off */ _c.copy(bs.center).applyMatrix4(o.matrixWorld); const farB = Math.hypot(_c.x - cx, _c.z - cz) - r > F.cutBig + 90; if (farB && !o.farHid) { o.layers.mask = HID; o.farHid = 1; F.hid++; F.big = (F.big || 0) + 1; } else if (!farB && o.farHid) { o.layers.mask = SEEN; o.farHid = 0; F.hid--; } continue; } _c.copy(bs.center).applyMatrix4(o.matrixWorld); const cut = r < 12 ? F.cut : F.cutBig, d = Math.hypot(_c.x - cx, _c.z - cz) - r, far = d > cut && (o.frustumCulled !== false || (Math.hypot(e[12] - cx, e[14] - cz) > cut + 30 && Math.hypot(e[12], e[14]) > 1));
    if (far && !o.farHid) { o.layers.mask = HID; o.farHid = 1; F.hid++; } else if (!far && o.farHid) { o.layers.mask = SEEN; o.farHid = 0; F.hid--; } } }
export { F as FAR, farFrame };

// ---------- pictures are put on the graphics card before they are first looked at. A texture goes up the first time something wearing it is drawn, and a turn of the head
// at camp used to bring up dozens at once and stop the picture for a second or two. Now they go up a few a frame from the moment the page is there (faster while the
// door is still shut and nobody is looking), so that by the time a thing is seen its pictures are already where they are needed. Only for what stands within a hundred
// metres or so, and not at all on the low setting, where memory is short.
import { renderer } from './gfx.js';
const W = { q: [], seen: new WeakSet(), t: 0, done: 0, k: 0 }, KEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap'];
function warmFrame(dt, started) { if (W.off) return; W.t -= dt; if (W.t <= 0) { W.t = 2.5; const cx = camera.position.x, cz = camera.position.z; scene.traverse(o => { if (!o.material || !o.visible || !o.isMesh) return; const e = o.matrixWorld.elements; if (Math.hypot(e[12] - cx, e[14] - cz) > 110) return; for (const m of [].concat(o.material)) for (const k of KEYS) { const t = m[k]; if (t && t.isTexture && !t.isRenderTargetTexture && !t.isVideoTexture && !t.isDepthTexture && !t.isCubeTexture && !W.seen.has(t)) { W.seen.add(t); W.q.push(t); } } }); }
  let n = started ? (++W.k % 2 ? 1 : 0) : 4; while (n-- > 0 && W.q.length) { const t = W.q.pop(), im = t.image; if (!im || (im.complete === false) || !(im.width > 0) || renderer.properties.get(t).__webglTexture) { if (W.q.length) n++; continue; } try { renderer.initTexture(t); W.done++; } catch (e) { /* it goes up when it is drawn */ } } }
export { W as WARM, warmFrame };
