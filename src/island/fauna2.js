// The island's own animals. Nothing from the country lives here. Birds the size of a starling sit in loose flocks on the street wires and the lamps, all facing one way, and go up
// together when somebody comes near; a grey wader stands for minutes in the shallows by the dock, on a car's roof and in the mall's fountain, and turns its head to whoever comes close; a
// heavy bird with a casque is heard in the crowns of the forest and seen now and then crossing between two of them; small gliders cling head-down to the giants and sail from one trunk to
// another; insects go round the suburb's lamps; frogs as clear as glass sit on the big round leaves and, wrongly, on a desk and on the mall's kiosk, and call in turn round the walker.
// They are silent here. Where one would call it plays its call and says so on the island's bus: emit('call', { kind, at, size, mood }); the voices give it a sound. Seldom, never two of a
// kind at once, never the same way twice. They live and are put away with their parts of the island, and on low there are half as many. No light of their own: they take the lamps'.
import * as THREE from 'three';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { Q } from '../core/quality.js';
import { CLIPS, askModel } from '../world/assets.js';
import { addObj } from '../world/things.js';
import { groundH, region, depth as wetAt } from '../world/land.js';
import { U } from '../world/uniforms.js';
import { G, P, eye } from '../game/state.js';
import { kindOf } from '../game/breath.js';
import { part, model, emit, rest, SEAM, DOCKS, DRY } from './index.js';
import * as L from './layout.js';
import { LAMPS as SODIUM } from './streets.js';
import { FO, FOREST, depth as fdepth, shade } from './forest2.js';
import { MALL, MX, MZ, BY } from './mall.js';
import * as lamps from './lamps.js';
import { lampMoths } from '../game/moths.js';
import { surface } from '../game/hides.js';

const V3 = THREE.Vector3, LOW = Q.name === 'low', rr = (a, b) => a + (b - a) * Math.random(), ease = x => x - Math.sin(6.2832 * x) / 6.2832, UP = new V3(0, 1, 0), _v = new V3(), _w = new V3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _s = new V3(), _x = new V3();
const half = n => LOW ? Math.max(1, Math.round(n / 2)) : n, ang = a => Math.atan2(Math.sin(a), Math.cos(a)), yawTo = (dx, dz) => Math.atan2(-dx, -dz), hd = (a, x, z) => Math.hypot(a.x - x, a.z - z);
// the forest's own reach for its leaves (forest2.js): what is drawn close, and what is drawn at all
const RANGE = LOW ? [17, 46, 11, 31] : Q.name === 'medium' ? [26, 66, 17, 46] : [34, 82, 24, 62];
const F2 = { t: 0, flocks: [], waders: [], canopy: [], gliders: [], frogs: [], swarms: [], log: [], kind: {}, birds: null, ready: 0, wood: 0, ring: { on: 0, list: [], i: 0, next: 0, quiet: 0, ranAt: -99, stopAt: -99, first: 0 }, flyer: null, mem: 0, trees: null };

// ---------- calls. Nothing is heard from this file: the animal moves as it calls, and the bus is told what called, where, how big it is and in what mood (the voices read e.mood === 'again' as
// the same bird's second call, and e.hz as a frog's own pitch). log: the last few hundred, with the game's time and which animal, for the tests
function call(kind, who, at, size, mood, more) { const e = Object.assign({ kind, at: [+at.x.toFixed(2), +at.y.toFixed(2), +at.z.toFixed(2)], size: +size.toFixed(3), mood }, more || {}); F2.log.push({ t: F2.t, kind, who, mood, at: e.at }); if (F2.log.length > 400) F2.log.shift(); emit('call', e); }
// when a kind may next be heard by itself, and whether anything of the kind has been heard too lately for another to start
const due = (k, a, b) => { if (F2.kind[k] === undefined) F2.kind[k] = F2.t + rr(a * 0.2, a * 0.6); if (F2.t < F2.kind[k]) return false; F2.kind[k] = F2.t + rr(a, b); return true; };
const lastOf = k => { for (let i = F2.log.length - 1; i >= 0; i--) if (F2.log[i].kind === k) return F2.log[i].t; return -99; };

// ---------- what a made animal stands on is found, not guessed: a ray straight down onto the triangles of what is under it. shown: nothing hidden between it and stop
const RC = new THREE.Raycaster(), DOWN = new V3(0, -1, 0), shown = (o, stop) => { for (; o && o !== stop; o = o.parent) if (!o.visible) return false; return true; };
function topOf(obj, x, y0, z, stop) { obj.updateWorldMatrix(true, true); RC.set(_v.set(x, y0, z), DOWN); RC.far = 8; const h = RC.intersectObject(obj, true).find(q => q.face && shown(q.object, stop) && !(q.object.material && q.object.material.transparent) && !q.object.isSkinnedMesh); if (!h) return null; return { y: h.point.y, n: h.face.normal.clone().transformDirection(h.object.matrixWorld) }; }
// where a made animal's lowest point is in the first pose of one of its clips, in its own metres (its feet; the glider's belly)
const FOOT = {};
function footOf(m, clip) { const k = m.model + '|' + clip; if (FOOT[k]) return FOOT[k]; if (!m.made) return { min: new V3(), max: new V3(0.1, 0.1, 0.1) }; const p = m.position.clone(), q = m.quaternion.clone(), s = m.scale.clone(), par = m.parent; if (par) par.remove(m); m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1);
  const mx = new THREE.AnimationMixer(m), c = m.clips.find(q => q.name === clip); if (c) { mx.clipAction(c).play(); mx.setTime(0.001); } m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m, true); mx.stopAllAction(); mx.uncacheRoot(m); m.position.copy(p); m.quaternion.copy(q); m.scale.copy(s); if (par) par.add(m); return FOOT[k] = { min: b.min.clone(), max: b.max.clone() }; }
// a made animal's clips, one at a time and each faded into the next; a clip played once stays where it ends. Until the model is in there is nothing to move
function play(A, name, o) { o = o || {}; const m = A.m; if (!m.made) return null; if (!A.mx) A.mx = new THREE.AnimationMixer(m); let a = A.a[name]; if (!a) { const c = m.clips.find(q => q.name === name); if (!c) return null; a = A.a[name] = A.mx.clipAction(c); }
  if (A.cur === a && !o.again) { if (o.speed) a.timeScale = o.speed; return a; } a.reset(); a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = true; a.timeScale = o.speed || 1; if (o.at) a.time = o.at; a.play(); if (A.cur && A.cur !== a) A.cur.crossFadeTo(a, o.fade || 0.25, false); A.cur = a; A.name = name; A.t = 0; A.dur = a.getClip().duration / a.timeScale; return a; }
const rig = m => ({ m, mx: null, a: {}, cur: null, name: '', t: 0, dur: 0 }), tick = (A, dt) => { A.t += dt; if (A.mx) A.mx.update(dt); };
// the forest's light for what stands in it, and a dimmer copy for what stands in the mall: each model's materials copied once for that place, when the model is in
const WOODM = new Map(), INM = new Map();
// a copy of a skinned model keeps the bounds it was first measured at, wherever it goes after, and would be left out of the picture as it moves: these few are never left out (each is drawn only near)
const recolour = (m, map, f) => { const go = () => m.traverse(c => { if (!c.isMesh) return; c.frustumCulled = false; const one = q => { let k = map.get(q); if (!k) { k = surface(f(q), c, m.model); map.set(q, k); } return k; }; c.material = Array.isArray(c.material) ? c.material.map(one) : one(c.material); c.castShadow = false; }); go(); if (m.ready) m.ready.then(go); return m; };
const LITM = new Map(), lampLit = m => recolour(m, LITM, q => lamps.lit(q.clone())), inWood = m => recolour(m, WOODM, q => { const k = q.clone(); k.roughness = Math.max(k.roughness || 0, 0.62); k.envMapIntensity = 0.35; if (k.transparent && !/frog/.test(m.model || '')) { k.opacity = Math.max(k.opacity, 0.9); k.depthWrite = true; } return shade(k, { name: 'beast' }); }), indoors = m => recolour(m, INM, q => { const k = q.clone(); if (k.color) k.color.multiplyScalar(0.55); k.envMapIntensity = 0.3; return k; });
// what the breath would offer for an animal: brushing a coat or the feathers, never "blow on it". Until breath.js has a word for these, they are not offered the breath at all
const verbsOf = (name, mat) => { const w = kindOf({ name, mat })[1]; return /coat|feather/.test(w) ? 'sw' : 's'; };
const being = (name, mat, size, r, isle, hit) => addObj({ name, mat, size, pos: new V3(0, -999, 0), r, verbs: verbsOf(name, mat), far: 2.8, being: 1, isle, d: { ring: 0.3 }, hit });

// ---------- a whole flock is one drawing: the made bird baked into two pictures of where each of its points is (and which way it faces) in every frame of its clips, read by an instanced
// drawing whose every copy is told its own frame. One draw for each of the bird's three materials, however many birds; a clip runs into the next by fading one frame into the other
const VW = 2048, VATV = `uniform sampler2D vatP, vatN; uniform float vatV; attribute float vid; attribute vec3 aF;
vec4 vatAt(sampler2D t, float f){ float i = f * vatV + vid; return texelFetch(t, ivec2(int(mod(i, ${VW}.)), int(i / ${VW}.)), 0); }\n`;
function vat(mat, B) { const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (sh, r) => { if (prev) prev.call(mat, sh, r); sh.uniforms.vatP = { value: B.tp }; sh.uniforms.vatN = { value: B.tn }; sh.uniforms.vatV = { value: B.V };
    sh.vertexShader = VATV + sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(mix(vatAt(vatN, aF.x).xyz, vatAt(vatN, aF.y).xyz, aF.z) * 2. - 1.);\n#ifdef USE_TANGENT\n vec3 objectTangent = vec3(tangent.xyz);\n#endif')
      .replace('#include <begin_vertex>', 'vec3 transformed = mix(vatAt(vatP, aF.x).xyz, vatAt(vatP, aF.y).xyz, aF.z);').replace('vLw=(modelMatrix*vec4(transformed,1.)).xyz;', 'vLw=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;'); };
  mat.customProgramCacheKey = () => key + '|vat-' + B.name; mat.extra = (mat.extra || []).concat([B.tp, B.tn]); return mat; }
async function bake(name, plan) { const src = await askModel(name); if (!src) return null; const cl = CLIPS['made_' + name] || [], root = skClone(src), ms = []; root.position.set(0, 0, 0); root.updateMatrixWorld(true); root.traverse(c => { if (c.isSkinnedMesh) ms.push(c); }); if (!ms.length) return null;
  let V = 0, F = 0; for (const m of ms) V += m.geometry.attributes.position.count; const clips = {}; for (const [n, fps] of plan) { const c = cl.find(q => q.name === n); if (!c) continue; const k = Math.max(2, Math.round(c.duration * fps) + 1); clips[n] = { f0: F, n: k, dur: c.duration, c, lo: 1e9, loop: n === 'perch' || n === 'fly' }; F += k; } if (!F) return null;
  const H = Math.ceil(V * F / VW), PA = new Uint16Array(VW * H * 4), NA = new Uint8Array(VW * H * 4), rest0 = new Float32Array(V * 3), mx = new THREE.AnimationMixer(root), v = new V3(), w = new V3(), nn = new V3(), hf = THREE.DataUtils.toHalfFloat, box = new THREE.Box3();
  for (const cn in clips) { const C = clips[cn]; mx.stopAllAction(); mx.clipAction(C.c).reset().play();
    for (let f = 0; f < C.n; f++) { mx.setTime(C.dur * Math.min(0.9999, f / (C.n - 1))); root.updateMatrixWorld(true); let o = (C.f0 + f) * V;
      for (const m of ms) { const p = m.geometry.attributes.position, q = m.geometry.attributes.normal; for (let i = 0; i < p.count; i++, o++) { v.fromBufferAttribute(p, i); nn.fromBufferAttribute(q, i); w.copy(v).addScaledVector(nn, 0.004); m.applyBoneTransform(i, v).applyMatrix4(m.matrixWorld); m.applyBoneTransform(i, w).applyMatrix4(m.matrixWorld); w.sub(v).normalize();
          const k = o * 4; PA[k] = hf(v.x); PA[k + 1] = hf(v.y); PA[k + 2] = hf(v.z); PA[k + 3] = hf(1); NA[k] = (w.x * 0.5 + 0.5) * 255; NA[k + 1] = (w.y * 0.5 + 0.5) * 255; NA[k + 2] = (w.z * 0.5 + 0.5) * 255; NA[k + 3] = 255; if (!f) { C.lo = Math.min(C.lo, v.y); box.expandByPoint(v); if (!C.f0) rest0.set([v.x, v.y, v.z], (o - C.f0 * V) * 3); } } }
      if (f % 3 === 2) await rest(); } }
  mx.stopAllAction(); const tx = (a, t) => { const x = new THREE.DataTexture(a, VW, H, THREE.RGBAFormat, t); x.magFilter = x.minFilter = THREE.NearestFilter; x.generateMipmaps = false; x.needsUpdate = true; return x; };
  const B = { name, V, F, H, clips, tp: tx(PA, THREE.HalfFloatType), tn: tx(NA, THREE.UnsignedByteType), box, mem: PA.byteLength + NA.byteLength };
  const nor = new Float32Array(V * 3), uv = new Float32Array(V * 2), col = new Float32Array(V * 3).fill(1), vid = new Float32Array(V), ix = [], geo = new THREE.BufferGeometry(), mats = []; let o = 0;
  ms.forEach((m, gi) => { const g = m.geometry, p = g.attributes.position, q = g.attributes.normal, t = g.attributes.uv, c = g.attributes.color, s = ix.length; for (let i = 0; i < p.count; i++) { const j = o + i; vid[j] = j; nn.fromBufferAttribute(q, i); nor.set([nn.x, nn.y, nn.z], j * 3); if (t) uv.set([t.getX(i), t.getY(i)], j * 2); if (c) col.set([c.getX(i), c.getY(i), c.getZ(i)], j * 3); }
    if (g.index) for (let i = 0; i < g.index.count; i++) ix.push(g.index.getX(i) + o); else for (let i = 0; i < p.count; i++) ix.push(o + i); geo.addGroup(s, ix.length - s, gi); o += p.count; mats.push(vat(lamps.lit(m.material.clone()), B)); });
  geo.setAttribute('position', new THREE.BufferAttribute(rest0, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('vid', new THREE.BufferAttribute(vid, 1)); geo.setIndex(ix); geo.computeBoundingSphere();
  B.geo = geo; B.mats = mats; B.lo = (clips.perch || Object.values(clips)[0]).lo; return B; }
// a baked animal's frame now, as a float frame number; setClip: from now on another clip, faded in from where the last one was
const frameOf = (B, b) => { const C = B.clips[b.cl] || B.clips.perch, u = C.loop ? (b.ct / C.dur) % 1 : Math.min(1, b.ct / C.dur); return C.f0 + u * (C.n - 1); };
const setClip = (B, b, n) => { if (b.cl === n || !B) { b.cl = n; return; } b.pf = Math.round(frameOf(B, b)); b.cl = n; b.ct = 0; b.fade = 1; };

// ---------- the wires, as streets.js hangs them: between the crossarms of each two poles of a street, 8.45 m up, sagging 1.3 m, two to a span along the crossarm, ten straight pieces each
const W1 = 1.1, SPANS = (() => { const out = []; let prev = null, n = 0; for (const p of L.POLES) { if (prev && prev.street === p.street) { const [ax, az] = prev.at, [bx, bz] = p.at, l = Math.hypot(bx - ax, bz - az); out.push({ street: p.street, i: n++, a: [ax, az], b: [bx, bz], ay: groundH(ax, az) + 8.45, by: groundH(bx, bz) + 8.45, sd: Math.abs(Math.sin(p.face)) > 0.5 ? [0, 1] : [1, 0], L: l, dir: [(bx - ax) / l, (bz - az) / l], pole: p, n: out.length }); } else n = 0; prev = p; } return out; })();
function wireAt(S, o, s, out) { const k = Math.min(9, Math.max(0, Math.floor(s * 10))), u = s * 10 - k, at = (q, v) => v.set(S.a[0] + (S.b[0] - S.a[0]) * q + S.sd[0] * o, S.ay + (S.by - S.ay) * q - 5.2 * q * (1 - q), S.a[1] + (S.b[1] - S.a[1]) * q + S.sd[1] * o); at(k / 10, out); at((k + 1) / 10, _x); return out.lerp(_x, u); }
// the two wires of a span lie one over the other here (the crossarm runs along the street), so a bird stands on whichever is the higher where it is, and the other passes under its feet
function onWire(S, s) { const k = 2 * W1 * (S.sd[0] * S.dir[0] + S.sd[1] * S.dir[1]) / S.L, s2 = s + k; wireAt(S, W1, s, _v); if (Math.abs(k) > 1e-6 && s2 > 0.01 && s2 < 0.99) { const y = _v.y; wireAt(S, -W1, s2, _v); if (_v.y > y) return { o: -W1, s: s2 }; } return { o: W1, s }; }
const spansOf = st => SPANS.filter(S => S.street === st), midOf = S => [(S.a[0] + S.b[0]) / 2, (S.a[1] + S.b[1]) / 2];
// the top of the lamp at the end of a span, where one or two of a flock may sit instead: found on the pole's own model once it is in
const HEADS = new Map();
function headsOf(S) { if (!S.pole.lamp) return []; if (HEADS.has(S.n)) return HEADS.get(S.n); const st = SEAM.parts.find(p => p.name === 'streets'); if (!st || st.state !== 'made') return []; const [x, z] = S.pole.at, m = st.group.children.find(c => c.model === 'streetlight_sodium' && Math.abs(c.position.x - x) < 0.01 && Math.abs(c.position.z - z) < 0.01);
  if (!m || !m.made) return []; const h = m.getObjectByName('lamp_head'); if (!h) return []; const out = []; for (const dz of [-0.1, 0.12]) { const p = h.localToWorld(new V3(0, 0, dz)), t = topOf(h, p.x, p.y + 1.5, p.z, st.group); if (t && t.n.y > 0.75) out.push(new V3(p.x, t.y, p.z)); } HEADS.set(S.n, out); return out; }

// ---------- the flocks. Each has a wire it keeps by day and one by the dock it goes to at dusk; birds a hand or two apart, all facing one way across the wire
const HOMES = [['LINDEN', 3, 0.55], ['4TH', 3, 0.4], ['ALDER', 0, 0.5], ['2ND', 1, 0.45]], DUSK = [[0, 0.3], [0, 0.72], [1, 0.32], [1, 0.7]], DOCKS_ST = 'the shore road';
const dusk = () => G.tod > 0.705 || G.tod < 0.24;
function place(f, S, c) { const yaw = f.side ? yawTo(-S.dir[1], S.dir[0]) : yawTo(S.dir[1], -S.dir[0]), hs = f.birds.length >= 7 ? headsOf(S).slice(0, f.birds.length >= 8 ? 2 : 1) : [], on = f.birds.length - hs.length; let x = 0; const off = [];
  for (let j = 0; j < on; j++) { off.push(x); x += rr(0.16, 0.42); } const mid = x / 2; f.S = S; f.yaw = yaw; f.c = c;
  return f.birds.map((b, j) => { if (j >= on) { const h = hs[j - on]; return { S, head: h, o: 0, s: 0, yaw: yaw + b.jit }; } const w = onWire(S, Math.min(0.97, Math.max(0.03, c + (off[j] - mid) / S.L))); return { S, head: null, o: w.o, s: w.s, yaw: yaw + b.jit }; }); }
const perchPos = (b, out) => b.head ? out.copy(b.head) : wireAt(b.S, b.o, b.s, out);
function mkFlocks(g, B) { const R = L.rng(4747), list = LOW ? [HOMES[0], HOMES[1]] : HOMES, dock = spansOf(DOCKS_ST);
  list.forEach(([st, si, c], k) => { const sp = spansOf(st), n = 5 + Math.floor(R() * 5), f = { k, who: 'f' + k, home: sp[Math.min(si, sp.length - 1)], hc: c, dusk: dock[DUSK[k][0]], dc: DUSK[k][1], side: R() < 0.5, birds: [], state: 'perch', calm: 0, shufT: rr(3, 8), moveAt: 0, S: null, n };
    for (let j = 0; j < n; j++) { const b = { f, j, who: f.who + 'b' + j, sz: 0.9 + 0.18 * R(), jit: (R() - 0.5) * 0.17, cl: 'perch', ct: R() * 4, pf: 0, fade: 0, air: false, path: null, ft: 0, T: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, again: 0, sh: null, vis: false };
      b.obj = being('a small bird', 'quill', 0.25, 0.16, 'small bird, feathers', () => startle(f)); f.birds.push(b); }
    const at = place(f, dusk() ? f.dusk : f.home, dusk() ? f.dc : f.hc); f.birds.forEach((b, j) => Object.assign(b, at[j])); F2.flocks.push(f); });
  const N = F2.flocks.reduce((a, f) => a + f.birds.length, 0); if (!B) return; const im = new THREE.InstancedMesh(B.geo, B.mats, N); im.geometry.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3)); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = !LOW; im.name = 'island birds'; im.count = 0; g.add(im); F2.birds = { im, B, N }; }
// up all together, round once, and down again on a span two poles on, the one further from whoever put them up; or, at dusk and dawn, to the other wire they keep
function startle(f, to, c) { if (f.state !== 'perch' || f.calm > 0) return; let S = to; if (!S) { const sp = spansOf(f.S.street), i = sp.indexOf(f.S), opts = [i + 2, i - 2].filter(k => k >= 0 && k < sp.length); if (!opts.length) opts.push(...[i + 1, i - 1].filter(k => k >= 0 && k < sp.length)); if (!opts.length) return;
    S = sp[opts.sort((a, b) => { const ma = midOf(sp[a]), mb = midOf(sp[b]); return Math.hypot(mb[0] - P.x, mb[1] - P.z) - Math.hypot(ma[0] - P.x, ma[1] - P.z); })[0]]; c = rr(0.3, 0.7); }
  const from = f.birds.map(b => perchPos(b, new V3())), yaw0 = f.yaw, at = place(f, S, c), turn = f.k % 2 ? 1 : -1; f.state = 'air'; const fw = new V3(-Math.sin(yaw0), 0, -Math.cos(yaw0));
  f.birds.forEach((b, j) => { const s0 = from[j], to2 = Object.assign({}, at[j]), e = perchPos(to2, new V3()), R = 6.5 + rr(-1, 1), C = s0.clone().addScaledVector(fw, R + 1.2 + rr(-0.6, 0.6)); C.y += 4.2 + rr(-0.6, 0.6); const pts = [s0.clone(), s0.clone().addScaledVector(fw, 1.4).add(_w.set(0, 1.2, 0))], a0 = Math.atan2(s0.z - C.z, s0.x - C.x);
    for (let k = 1; k <= 6; k++) { const a = a0 + turn * k * 6.2832 / 6; pts.push(new V3(C.x + Math.cos(a) * R, C.y + 0.6 * Math.sin(k * 1.3), C.z + Math.sin(a) * R)); }
    const last = pts[pts.length - 1], d = _w.set(e.x - last.x, 0, e.z - last.z).normalize(); pts.push(e.clone().addScaledVector(d, -4.5).add(new V3(0, 1.6, 0)), e.clone().add(new V3(0, 0.35, 0)), e.clone());
    b.path = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); b.T = Math.max(5, 2 * b.path.getLength() / 12); b.ft = -rr(0, 0.5); b.to = to2; b.air = false; b.again = 0; b.sh = null; }); }
function runFlocks(dt) { const B = F2.birds && F2.birds.B, dk = dusk();
  for (const f of F2.flocks) { f.calm = Math.max(0, f.calm - dt);
    if (f.state === 'perch') { const want = dk ? f.dusk : f.home; if (f.S !== want) { if (!f.moveAt) f.moveAt = F2.t + rr(2, 40); if (F2.t > f.moveAt) { f.moveAt = 0; f.calm = 0; startle(f, want, dk ? f.dc : f.hc); } } else f.moveAt = 0;
      if (f.state === 'perch' && f.calm <= 0 && G.started !== false) for (const b of f.birds) { perchPos(b, _v); if (Math.hypot(_v.x - P.x, _v.z - P.z) < 9 && Math.abs(_v.y - P.y) < 14) { startle(f); break; } } }
    if (f.state === 'perch') { f.shufT -= dt; if (f.shufT < 0) { f.shufT = rr(4, 11); const on = f.birds.filter(b => !b.head && !b.sh && b.cl === 'perch'), b = on[(Math.random() * on.length) | 0]; if (b) { const d = (Math.random() < 0.5 ? -1 : 1) * rr(0.05, 0.15) / b.S.L, s = b.s + d, ok = on.every(q => q === b || q.o !== b.o || Math.abs(q.s - s) * b.S.L > 0.14) && f.birds.every(q => q === b || q.head || q.o !== b.o || Math.abs(q.s - s) * b.S.L > 0.14); if (ok && s > 0.02 && s < 0.98) b.sh = { a: b.s, b: s, t: 0 }; } } }
    let down = 0; for (const b of f.birds) { b.ct += dt * (b.cl === 'fly' ? b.ts || 1 : 1); b.fade = Math.max(0, b.fade - dt / 0.15); const C = B && B.clips[b.cl];
      if (b.path) { b.ft += dt; if (b.ft < 0) { perchPos(b, _v); b.x = _v.x; b.y = _v.y; b.z = _v.z; continue; } b.air = true; if (b.cl === 'perch' || b.cl === 'call') setClip(B, b, 'takeoff'); const x = Math.min(1, b.ft / b.T), u = ease(x); b.path.getPointAt(u, _v); b.path.getTangentAt(u, _w); const yaw = yawTo(_w.x, _w.z), dy = ang(yaw - b.yaw); b.roll += (Math.max(-0.7, Math.min(0.7, -dy / Math.max(dt, 1e-3) * 0.22)) - b.roll) * Math.min(1, dt * 4); b.yaw = yaw; b.pitch = Math.max(-0.6, Math.min(0.6, Math.asin(Math.max(-1, Math.min(1, _w.y))))); b.x = _v.x; b.y = _v.y; b.z = _v.z;
        const sp = 2 * b.path.getLength() / b.T * (1 - Math.cos(6.2832 * x)) / 2 + 0.5; b.ts = Math.max(0.7, Math.min(1.5, sp / 9)); const land = B && B.clips.land ? B.clips.land.dur : 1;
        if (b.cl === 'takeoff' && C && b.ct >= C.dur) setClip(B, b, 'fly'); if (b.cl !== 'land' && b.T - b.ft <= land) setClip(B, b, 'land');
        if (x >= 1) { Object.assign(b, b.to); b.path = null; b.air = false; b.pitch = b.roll = 0; setClip(B, b, 'perch'); } continue; }
      down++; let yaw = b.yaw; if (b.sh) { b.sh.t += dt / 0.45; const k = Math.min(1, b.sh.t); b.s = b.sh.a + (b.sh.b - b.sh.a) * k; if (k >= 1) { const w = onWire(b.S, b.s); b.o = w.o; b.s = w.s; b.sh = null; } } perchPos(b, _v); b.x = _v.x; b.y = _v.y + (b.sh ? 0.025 * Math.sin(Math.PI * Math.min(1, b.sh.t)) : 0); b.z = _v.z; b.yaw = yaw;
      if (C && !C.loop && b.ct >= C.dur && b.cl !== 'perch') setClip(B, b, 'perch'); if (b.again && F2.t >= b.again) { b.again = 0; setClip(B, b, 'call'); b.ct = 0; call('bird_streetlamp', b.who, _w.set(b.x, b.y + 0.15 * b.sz, b.z), 0.3 * b.sz, 'again'); } }
    if (f.state === 'air' && down === f.birds.length) { f.state = 'perch'; f.calm = 3; } }
  // one bird of one flock now and then, never while another of its kind is calling: and the same bird again half a second later, a little lower
  if (due('bird_streetlamp', 16, 42)) { const near = F2.flocks.filter(f => f.state === 'perch' && f.birds.some(b => b.vis || hd(b, P.x, P.z) < 90)).sort((a, b) => hd(a.birds[0], P.x, P.z) - hd(b.birds[0], P.x, P.z)), f = near.length ? near[Math.random() < 0.65 ? 0 : (Math.random() * near.length) | 0] : null;
    if (f) { const ok = f.birds.filter(b => !b.sh && b.cl === 'perch' && !b.path), b = ok[(Math.random() * ok.length) | 0]; if (b) { setClip(B, b, 'call'); call('bird_streetlamp', b.who, _w.set(b.x, b.y + 0.15 * b.sz, b.z), 0.3 * b.sz, 'first'); b.again = F2.t + rr(0.42, 0.54); } } }
  // the drawing: the birds near enough to be more than a speck, each with its own place, turn and frame
  const D = F2.birds; let n = 0; if (D) { const fa = D.im.geometry.attributes.aF, lim = LOW ? 60 : 85; for (const f of F2.flocks) for (const b of f.birds) { b.obj.pos.set(b.x, b.y + 0.1, b.z); const d = Math.hypot(b.x - eye.x, b.y - eye.y, b.z - eye.z); b.vis = d < lim; b.inst = b.vis ? n : -1; if (!b.vis) continue;
      _e.set(b.pitch, b.yaw, b.roll); _q.setFromEuler(_e); _m.compose(_v.set(b.x, b.y - D.B.lo * b.sz - 0.004, b.z), _q, _s.setScalar(b.sz)); D.im.setMatrixAt(n, _m); const C = D.B.clips[b.cl] || D.B.clips.perch, fr = frameOf(D.B, b);
      if (b.fade > 0) fa.setXYZ(n, b.pf, Math.round(fr), 1 - b.fade); else { const a = Math.floor(fr); fa.setXYZ(n, a, Math.min(a + 1, C.f0 + C.n - 1), fr - a); } n++; } D.im.count = n; D.im.instanceMatrix.needsUpdate = true; fa.needsUpdate = true; } }

// ---------- insects round the suburb's lamps (the forest's nine have their own): slow orbits that wander, and that pull in tight while the lamp falters
// moths at the sodium lamps: real ones, that come in, settle on the post and the hood and go up again (game/moths.js)
let LM = null; const EYE = new THREE.Vector3();
function mkSwarms() { for (const q of SODIUM) if (!q.dead) F2.swarms.push({ q, x: q.x, y: q.y, z: q.z, k: 0 }); }
function runSwarms(dt, t) { if (!LM) LM = lampMoths(0xffa24a); for (const w of F2.swarms) w.k = w.q.k; LM.step(F2.swarms, dt, t, EYE.set(P.x, P.y + 1.6, P.z)); }

// ---------- the waders: two in the shallows by the dock, one on a car's roof, one in the mall's fountain. They stand for minutes, take three slow steps, and call with the neck straight up.
// They do not go. Within four metres they turn the head to the walker and keep it there
function shallows() { const out = [], ok = (x, z) => { const d = wetAt(x, z); return d > 0.14 && d < 0.3 && Math.abs(x - DOCKS.isle[0]) > 8 && !DRY.some(r => x > r[0] - 3 && x < r[2] + 3 && z > r[1] - 3 && z < r[3] + 3) && Math.hypot(x - DOCKS.isle[0], z - DOCKS.isle[1]) < 45; };
  for (const [tx, tz] of [[-13, 712], [15, 716]]) { let best = null, bd = 1e9; for (let x = tx - 18; x <= tx + 18; x += 0.75) for (let z = tz - 20; z <= tz + 20; z += 0.75) if (ok(x, z)) { const d = Math.hypot(x - tx, z - tz); if (d < bd) { bd = d; best = [x, z]; } } if (best) out.push(best); } return out; }
function mkWader(g, where, at, yaw) { const m = model('bird_wader', [0.36, 1.1, 1.31]), w = { m, A: rig(m), where, g, x: at[0], y: at[1], z: at[2], yaw, st: 'stand', t: rr(8, 60), head: 0, hq: [new THREE.Quaternion(), new THREE.Quaternion()], set: !!at[3], who: 'w' + F2.waders.length };
  m.visible = false; g.add(m); if (where === 'fountain') indoors(m); else lampLit(m); w.obj = being('a wading bird', 'quill', 1.1, 0.45, 'wading bird, feathers', () => { w.t = Math.max(w.t, 20); }); F2.waders.push(w); return w; }
// where the roof and the fountain's floor are, once the car and the mall are in
function seatWaders() { for (const w of F2.waders) { if (w.set) continue;
    if (w.where === 'roof') { const st = SEAM.parts.find(p => p.name === 'streets'); if (!st || st.state !== 'made') continue; const cars = st.group.children.filter(c => /^car_/.test(c.model || '') && c.made); if (!cars.length) continue; const c = cars.sort((a, b) => Math.hypot(a.position.x + 30, a.position.z - 790) - Math.hypot(b.position.x + 30, b.position.z - 790))[0], t = topOf(c, c.position.x, c.position.y + 4, c.position.z, st.group); if (!t || t.n.y < 0.85 || t.y < c.position.y + 1.1) continue; w.x = c.position.x; w.z = c.position.z; w.y = t.y; w.yaw = c.rotation.y + 0.3; w.car = c; w.set = true; }
    if (w.where === 'fountain') { if (!MALL.made || !MALL.inn) continue; if (w.g !== MALL.inn) { if (w.m.parent) w.m.parent.remove(w.m); MALL.inn.add(w.m); w.g = MALL.inn; } const a = 0.6, lx = Math.cos(a) * 1.05, lz = Math.sin(a) * 1.05, t = topOf(MALL.inn, MX + lx, BY + 2.2, MZ + lz, MALL.inn); if (!t) continue; w.lx = lx; w.lz = lz; w.x = MX + lx; w.z = MZ + lz; w.y = t.y; w.yaw = yawTo(-Math.sin(a), Math.cos(a)); w.set = true; } } }
function runWaders(dt) { seatWaders(); for (const w of F2.waders) { const m = w.m; if (!w.set || (w.where === 'fountain' && (!MALL.made || w.g !== MALL.inn))) { m.visible = false; w.obj.pos.set(0, -999, 0); continue; } const d = hd(w, P.x, P.z); m.visible = d < 120;
    if (w.where === 'fountain') m.position.set(w.lx, w.y - BY, w.lz); else m.position.set(w.x, w.y, w.z); const ft = footOf(m, 'stand'); m.position.y -= ft.min.y; m.rotation.set(0, w.yaw, 0); w.obj.pos.set(w.x, w.y + 0.8, w.z); if (!m.visible) continue;
    w.t -= dt; if (!w.A.cur) play(w.A, 'stand', { at: Math.random() * 5 });
    if (w.st === 'stand' && w.t < 0 && d > 4) { w.st = 'step'; play(w.A, 'step', { speed: 0.65 }); w.t = 1.5 * (w.A.dur || 3) ; }
    else if (w.st === 'step') { const fw = _v.set(-Math.sin(w.yaw), 0, -Math.cos(w.yaw)); if (w.where === 'roof' || w.where === 'fountain') { w.yaw += dt * 0.3; if (w.where === 'fountain') { const a = Math.atan2(w.lz, w.lx) - dt * 0.075; w.lx = Math.cos(a) * 1.05; w.lz = Math.sin(a) * 1.05; w.x = MX + w.lx; w.z = MZ + w.lz; w.yaw = yawTo(Math.sin(a), -Math.cos(a)); } }
      else { const nx = w.x + fw.x * dt * 0.08, nz = w.z + fw.z * dt * 0.08, dep = wetAt(nx, nz); if (dep > 0.12 && dep < 0.32) { w.x = nx; w.z = nz; w.y = groundH(nx, nz); } else w.yaw += dt * 0.6; } if (w.t < 0) { w.st = 'stand'; play(w.A, 'stand'); w.t = rr(70, 240); } }
    else if (w.st === 'call') { if (!w.said && w.A.t > 0.9) { w.said = 1; call('bird_wader', w.who, _v.set(w.x, w.y + 1.3, w.z), 1.1, 'stretch'); } if (w.A.t >= w.A.dur) { w.st = 'stand'; play(w.A, 'stand'); w.t = Math.max(w.t, rr(20, 60)); } }
    tick(w.A, dt);
    // the head to the walker within four metres, on top of whatever the clip has it doing; where the clip leaves a bone alone it is put back first
    const want = d < 4 ? Math.max(-1.7, Math.min(1.7, ang(yawTo(P.x - w.x, P.z - w.z) - w.yaw))) : 0; w.head += (want - w.head) * Math.min(1, dt * 2.2); if (m.made && Math.abs(w.head) > 1e-3) { ['Throat', 'Head'].forEach((n, i) => { const b = m.getObjectByName(n); if (!b) return; if (b.quaternion.equals(w.hq[i])) b.quaternion.copy(b.userData.q0 || b.quaternion); if (!b.userData.q0) b.userData.q0 = b.quaternion.clone(); b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(_q).invert(); _w.copy(UP).applyQuaternion(_q).normalize(); b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(_w, w.head * (i ? 0.62 : 0.38))); w.hq[i].copy(b.quaternion); }); } }
  if (due('bird_wader', 70, 220)) { const w = F2.waders.filter(q => q.set && q.st === 'stand' && q.m.visible && hd(q, P.x, P.z) < 90)[0]; if (w) { w.st = 'call'; w.said = 0; play(w.A, 'call', { once: 1 }); } } }

// ---------- the frogs, on the big round leaves where three or four of them grow near together, and indoors where they should not be. They swell and settle; they call one after another round
// the walker, all of them stopping at once if the walker runs, and starting again one at a time after
const TOP = [0.16, 1.85, 0.05];
// a point of the round leaf's own mesh (forest2.js): the first ring of its eighteen, a third of the way out, as the leaf's own shape and sway have it
function leafPoint(p, i, t, out, n) { const a = i / 18 * 6.2832, q = 1 / 3, r = 0.82 * q, lx = TOP[0] + Math.cos(a) * r, lz = TOP[2] + Math.sin(a) * r, ly = TOP[1] + 0.11 * q - 0.2 * q * q * q + 0.24 * Math.cos(a) * r + 0.05 * Math.sin(a * 5) * q * q, c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  out.set(p.x + (lx * c + lz * s) * p.s, p.y + ly * p.s, p.z + (-lx * s + lz * c) * p.s); if (t !== undefined) { const hh = ly * p.s, k = (0.012 + 0.05 * U.wind.value) * hh; let mx = Math.sin(t * 1.1 + p.x * 2 + lx * 2) * k, my = 0.4 * Math.sin(t * 1.7 + p.z) * k, mz = Math.cos(t * 0.9 + p.z * 2 + lz * 2) * k; const dx = out.x - P.x, dz = out.z - P.z, qd = Math.hypot(dx, dz); if (qd < 1.1 && Math.abs(out.y - P.y - 0.8) < 1.6) { const f = (1.1 - qd) * 0.75 * Math.min(1, Math.max(0, (hh - 0.05) / 0.75)); mx += dx / Math.max(qd, 0.05) * f; mz += dz / Math.max(qd, 0.05) * f; } out.x += mx; out.y += my; out.z += mz; }
  if (n) { const e = 0.05, f = (aa, qq) => { const rr2 = 0.82 * qq, x = TOP[0] + Math.cos(aa) * rr2, z = TOP[2] + Math.sin(aa) * rr2; return new V3(x, TOP[1] + 0.11 * qq - 0.2 * qq * qq * qq + 0.24 * Math.cos(aa) * rr2 + 0.05 * Math.sin(aa * 5) * qq * qq, z); }, du = f(a, q + e).sub(f(a, q - e)), dv = f(a + e, q).sub(f(a - e, q)); n.crossVectors(dv, du).normalize(); if (n.y < 0) n.negate(); n.applyAxisAngle(UP, p.yaw); } return out; }
function mkFrog(g, where, o) { const m = model('frog_glass', [0.09, 0.05, 0.09]), f = Object.assign({ m, A: rig(m), where, g, x: 0, y: -999, z: 0, n: new V3(0, 1, 0), fw: Math.random() * 6.2832, hz: 0, who: 'q' + F2.frogs.length, set: false, cl: 0 }, o);
  m.visible = false; g.add(m); if (where === 'leaf') inWood(m); else indoors(m); f.sz = 0.85 + 0.3 * Math.random(); f.hz = Math.round(1150 - 420 * (f.sz - 0.85) / 0.3 + rr(-40, 40)); m.scale.setScalar(f.sz); f.obj = being('a glass frog', 'bladder', 0.09, 0.12, 'glass frog', () => { fplay(f, 'hop', { once: 1, again: 1 }); f.cl = F2.t + 0.7; }); if (f.p) { leafPoint(f.p, f.i, undefined, _v, f.n); f.x = _v.x; f.y = _v.y; f.z = _v.z; } F2.frogs.push(f); return f; }
// a frog's clip on both its bodies, the whole one and the low one, so whichever is drawn is doing it
const fplay = (f, n, o) => { play(f.A, n, o); if (f.loA) play(f.loA, n, o); };
// the low copy, where there is one, for a frog further off than six metres and for every frog on low
const LOWF = { s: null, asked: 0 }; function lowFrog() { if (!LOWF.asked) { LOWF.asked = 1; askModel('frog_glass_low').then(s => { LOWF.s = s; }); } return LOWF.s; }
function frogPlace(f) { const m = f.m; if (f.where === 'leaf') { leafPoint(f.p, f.i, U.time.value, _v, f.n); f.x = _v.x; f.y = _v.y; f.z = _v.z; }
  const ft = footOf(m, 'sit'); _w.set(-Math.sin(f.fw), 0, -Math.cos(f.fw)); _w.addScaledVector(f.n, -_w.dot(f.n)).normalize(); const X = new V3().crossVectors(f.n, _w.clone().negate()); _m.makeBasis(X, f.n, _w.clone().negate()); m.quaternion.setFromRotationMatrix(_m);
  const p = _v.set(f.x, f.y, f.z).addScaledVector(f.n, -ft.min.y * f.sz + 0.002); if (f.g === MALL.inn) m.position.set(p.x - MX, p.y - BY, p.z - MZ); else m.position.copy(p); f.obj.pos.set(f.x, f.y + 0.05, f.z); }
function runFrogs(dt) { const R = F2.ring, fast = P.speed > 5;
  // stand-ins for the indoor ones: the kiosk in the mall, a desk in the office when there is one
  for (const f of F2.frogs) { if (f.where === 'kiosk' && (!f.set || f.g !== MALL.inn) && MALL.made && MALL.inn) { if (f.m.parent) f.m.parent.remove(f.m); MALL.inn.add(f.m); f.g = MALL.inn; const t = topOf(MALL.inn, MX + 6.45, BY + 1.62, MZ + 1.5, MALL.inn); if (t && t.y > BY + 0.8 && t.y < BY + 1.5) { f.x = MX + 6.45; f.y = t.y; f.z = MZ + 1.5; f.n.copy(t.n); f.set = true; } }
    if (f.where === 'desk' && !f.set) { const O = globalThis.fallow && globalThis.fallow.office; if (O && O.spots) { const s = O.spots().filter(q => q.on === 'desk')[f.k]; if (s) { f.x = s.at[0]; f.y = s.at[1]; f.z = s.at[2]; f.floor = s.floor; f.set = true; } } } }
  for (const f of F2.frogs) { const m = f.m; let vis = f.set && m.made !== undefined; if (f.where === 'leaf') vis = vis && F2.trees === FO.trees && hd(f, eye.x, eye.z) < Math.min(16, RANGE[2] * 0.92); else if (f.where === 'kiosk') vis = vis && MALL.made && f.g === MALL.inn && hd(f, eye.x, eye.z) < 20; else if (f.where === 'desk') { const O = globalThis.fallow && globalThis.fallow.office; vis = vis && !!O && O.OF && O.OF.inside && O.OF.band === f.floor && hd(f, eye.x, eye.z) < 20; }
    m.visible = !!vis; if (!f.set) { f.obj.pos.set(0, -999, 0); continue; } if (!vis) { f.obj.pos.set(f.x, f.y + 0.05, f.z); continue; } frogPlace(f); if (!f.A.cur) fplay(f, 'sit', { at: Math.random() * 3, speed: 0.8 + 0.4 * Math.random() }); if (f.cl && F2.t > f.cl) { f.cl = 0; fplay(f, 'sit'); }
    const lo = lowFrog(); if (lo && !f.lo) { f.lo = model('frog_glass_low', [0.09, 0.05, 0.09]); f.lo.visible = false; m.add(f.lo); f.loA = rig(f.lo); if (f.where === 'leaf') inWood(f.lo); else indoors(f.lo); fplay(f, 'sit'); } let far = false; if (f.lo) { far = LOW || hd(f, eye.x, eye.z) > 6; f.lo.visible = far; m.children.forEach(c => { if (c !== f.lo) c.visible = !far; }); } tick(far ? f.loA : f.A, dt); }
  // the ring: each near frog in turn, the way round the walker; then a long rest. Running stops them all in the same moment
  if (fast) { if (!R.quiet) { R.quiet = 1; R.ranAt = F2.t; R.list = []; R.on = 0; } R.stopAt = 0; return; } if (R.quiet) { if (!R.stopAt) R.stopAt = F2.t; R.quiet = 0; R.first = 1; R.next = F2.t + rr(4, 11); }
  if (!R.on) { if (F2.t < R.next) return; const near = F2.frogs.filter(f => f.set && hd(f, P.x, P.z) < 18 && (f.where !== 'desk' || f.m.visible)); if (!near.length) { R.next = F2.t + rr(3, 8); return; } const a0 = Math.random() * 6.2832, dir = Math.random() < 0.5 ? 1 : -1; near.sort((a, b) => ((dir * (Math.atan2(a.z - P.z, a.x - P.x) - a0)) % 6.2832 + 12.566) % 6.2832 - ((dir * (Math.atan2(b.z - P.z, b.x - P.x) - a0)) % 6.2832 + 12.566) % 6.2832);
    R.list = near; R.i = 0; R.on = 1; R.next = F2.t; }
  if (R.on && F2.t >= R.next) { const f = R.list[R.i++]; if (f) { call('frog_glass', f.who, _v.set(f.x, f.y + 0.03, f.z), 0.09 * f.sz, R.first ? 'first' : 'ring', { hz: f.hz }); if (f.m.visible) { fplay(f, 'call', { once: 1, again: 1 }); f.cl = F2.t + 1.1; } R.next = F2.t + (R.first ? rr(1.8, 4) : rr(0.6, 1.4)); }
    if (R.i >= R.list.length) { R.on = 0; R.first = 0; R.next = F2.t + rr(26, 64); } } }

// ---------- the canopy birds: six in the crowns of the giants, heard and hardly seen. Every minute or two one goes over from one crown to another in a straight heavy line, above the walker
function mkCanopy(g, R) { const big = FO.trees.filter(t => t.K.name === 'giant' && fdepth(t.x, t.z) > 0.4), homes = []; for (const t of big.sort(() => R() - 0.5)) if (homes.length < half(6) && homes.every(h => Math.hypot(h.x - t.x, h.z - t.z) > 24)) homes.push(t);
  homes.forEach((t, i) => { const b = { t, who: 'c' + i, x: t.x, y: t.y + t.K.H * 0.6 * t.s, z: t.z }; b.obj = being('a bird in the crown', 'quill', 0.8, 0.4, 'casqued bird, feathers', null); b.obj.pos.set(b.x, b.y, b.z); F2.canopy.push(b); });
  const m = model('bird_canopy', [0.25, 0.47, 0.78]); m.visible = false; g.add(m); inWood(m); F2.flyer = { m, A: rig(m), b: null, u: 0, T: 0, a: null, e: null, next: F2.t + rr(25, 70), said: 0 }; }
function runCanopy(dt) { const Fl = F2.flyer; if (!Fl) return; const inF = fdepth(P.x, P.z) > 0.3;
  if (!Fl.b && inF && F2.t > Fl.next) { Fl.next = F2.t + rr(40, 120); const from = F2.canopy.filter(b => hd(b, P.x, P.z) < 45).sort(() => Math.random() - 0.5)[0], giants = FO.trees.filter(t => t.K.name === 'giant');
    if (from) { const to = giants.filter(t => { const L2 = Math.hypot(t.x - from.x, t.z - from.z); if (L2 < 25 || L2 > 62 || F2.canopy.some(c => c.t === t)) return false; const dx = t.x - from.x, dz = t.z - from.z, u = Math.max(0, Math.min(1, ((P.x - from.x) * dx + (P.z - from.z) * dz) / (L2 * L2))); return Math.hypot(from.x + dx * u - P.x, from.z + dz * u - P.z) < 13; })[0];
      if (to) { Fl.b = from; Fl.a = new V3(from.x, from.y, from.z); Fl.e = new V3(to.x, to.y + to.K.H * 0.6 * to.s, to.z); Fl.to = to; Fl.u = 0; Fl.T = Fl.a.distanceTo(Fl.e) / 7; Fl.said = Math.random() < 0.35 ? 0 : 1; play(Fl.A, 'fly', { speed: 0.9 }); } } }
  if (Fl.b) { Fl.u += dt / Fl.T; const u = Math.min(1, Fl.u); _v.lerpVectors(Fl.a, Fl.e, u); _v.y += -1.4 * Math.sin(Math.PI * u) + 0.25 * Math.sin(u * Math.PI * 9); Fl.m.position.copy(_v); Fl.m.rotation.set(0, yawTo(Fl.e.x - Fl.a.x, Fl.e.z - Fl.a.z), 0); Fl.m.visible = true; tick(Fl.A, dt); Fl.b.obj.pos.copy(_v);
    if (!Fl.said && u > 0.4 && F2.t - lastOf('bird_canopy') > 6) { Fl.said = 1; call('bird_canopy', Fl.b.who, _v, 0.78, 'flight'); } if (u >= 1) { Fl.b.t = Fl.to; Fl.b.x = Fl.e.x; Fl.b.y = Fl.e.y; Fl.b.z = Fl.e.z; Fl.b.obj.pos.copy(Fl.e); Fl.b = null; Fl.m.visible = false; F2.crossed = (F2.crossed || 0) + 1; } }
  if (due('bird_canopy', 45, 130)) { const b = F2.canopy.filter(q => q !== Fl.b && hd(q, P.x, P.z) < 80).sort(() => Math.random() - 0.5)[0]; if (b) call('bird_canopy', b.who, _v.set(b.x, b.y, b.z), 0.78, 'crown'); } }

// ---------- the gliders: about ten on the giants, head down on the bark. One leaps when the walker comes within six metres, or by itself every few minutes, and sails down a falling line to
// another trunk twelve to twenty-five metres off, lands head up, climbs, and turns head down again
const trunkAt = (t, yl, a, out, n) => { const c = t.K.T(yl), r = t.K.rad(yl), lx = c.x + Math.cos(a) * r, lz = c.z + Math.sin(a) * r; out.set(t.x + (lx * t.c0 + lz * t.s0) * t.s, t.y + yl * t.s, t.z + (-lx * t.s0 + lz * t.c0) * t.s); if (n) n.set(Math.cos(a) * t.c0 + Math.sin(a) * t.s0, 0, -Math.cos(a) * t.s0 + Math.sin(a) * t.c0); return out; };
// the angle round a tree, in its own turn, of a place in the world
const angOf = (t, x, z) => { const dx = x - t.x, dz = z - t.z; return Math.atan2(dx * t.s0 + dz * t.c0, dx * t.c0 - dz * t.s0); };
const band = t => [Math.max(6.2 / t.s, 4.6), Math.min(t.K.H * 0.68 * 0.75, 14 / t.s, t.K.H * 0.45)];
function mkGliders(g, R) { const big = FO.trees.filter(t => t.K.name === 'giant' && fdepth(t.x, t.z) > 0.35).sort(() => R() - 0.5);
  for (const t of big) { if (F2.gliders.length >= half(10)) break; if (!F2.gliders.every(o => Math.hypot(o.t.x - t.x, o.t.z - t.z) > 13)) continue; const [y0, y1] = band(t), yl = Math.max(y0, y1 - R() * 2.5 / t.s), a0 = R() * 6.2832; let a = null; for (let k = 0; k < 12 && a === null; k++) if (routes(t, yl, a0 + k * 0.5236, null, false).length) a = a0 + k * 0.5236; if (a === null) continue;
    const m = model('glider', [0.3, 0.07, 0.31]); m.visible = false; g.add(m); inWood(m); const gl = { m, A: rig(m), t, a, yl, st: 'cling', next: F2.t + rr(60, 300), who: 'g' + F2.gliders.length, x: 0, y: 0, z: 0, n: new V3(), up: false, trace: [], fl: null }; trunkAt(t, yl, a, _v, gl.n); gl.x = _v.x; gl.y = _v.y; gl.z = _v.z;
    gl.obj = being('a glider', 'skin', 0.3, 0.2, 'glider, fur and sail', () => leap(gl)); F2.gliders.push(gl); } }
// across to another trunk with nothing in the way, near enough to reach losing a metre in three (or, if there is none, in four, and at a slant); the one furthest from the walker first
function routes(t, yl, a, self, loose) { const n1 = new V3(), from = trunkAt(t, yl, a, new V3(), n1), y1 = from.y, others = FO.trees.filter(q => q !== t && hd(q, t.x, t.z) < 32), k = loose ? 4 : 3, dot = loose ? 0.1 : 0.35;
  return FO.trees.filter(q => q.K.name === 'giant' && q !== t && hd(q, t.x, t.z) < 32).map(q => { const a2 = angOf(q, from.x, from.z), [lo] = band(q), to = trunkAt(q, lo, a2, new V3()), d = Math.hypot(to.x - from.x, to.z - from.z), yl2 = (y1 - d / k - 0.3 - q.y) / q.s, at = trunkAt(q, yl2, a2, new V3()); return { q, a2, d, lo, yl2, taken: F2.gliders.some(o => o !== self && o.t === q && Math.hypot(o.x - at.x, o.y - at.y, o.z - at.z) < 1.5) }; })
    .filter(o => !o.taken && o.d >= 12 && o.d <= 25 && o.yl2 >= o.lo && ((o.q.x - from.x) * n1.x + (o.q.z - from.z) * n1.z) / Math.hypot(o.q.x - from.x, o.q.z - from.z) > dot && others.every(q => { if (q === o.q) return true; const dx = o.q.x - from.x, dz = o.q.z - from.z, u = Math.max(0, Math.min(1, ((q.x - from.x) * dx + (q.z - from.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(from.x + dx * u - q.x, from.z + dz * u - q.z) > (q.K.name === 'giant' ? q.K.r0 * q.s * 1.4 + 0.8 : q.K.name === 'fig' ? 3 : 1.2); }))
    .sort((a, b) => hd(P, b.q.x, b.q.z) - hd(P, a.q.x, a.q.z)); }
// off: a leap if there is a way across; if there is none it goes round the trunk away from the walker instead
function leap(gl) { if (gl.st !== 'cling' || F2.t - lastOf('glider') < 1.5) return false; const t = gl.t, o = routes(t, gl.yl, gl.a, gl, false)[0] || routes(t, gl.yl, gl.a, gl, true)[0];
  if (!o) { gl.st = 'round'; gl.goalA = angOf(t, 2 * t.x - P.x, 2 * t.z - P.z); play(gl.A, 'cling', { speed: 2.2 }); return false; }
  const n1 = new V3(), from = trunkAt(t, gl.yl, gl.a, new V3(), n1), n2 = new V3(), to = trunkAt(o.q, o.yl2, o.a2, new V3(), n2); gl.fl = { p1: from, n1, p2: to, n2, q: o.q, a2: o.a2, yl2: o.yl2, u: 0, T: Math.max(1.4, Math.hypot(to.x - from.x, to.z - from.z) / 7), ph: 0 }; gl.st = 'leap'; gl.trace = []; gl.ft = 0;
  play(gl.A, 'leap', { once: 1, fade: 0.1 }); call('glider', gl.who, from, 0.3, 'leap'); return true; }
const ORI = { cling: (n, up) => { const Z = up ? new V3(0, -1, 0) : UP.clone(), X = new V3().crossVectors(n, Z); return new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(X, n, Z)); } };
function runGliders(dt) { for (const gl of F2.gliders) { const m = gl.m, near = hd(gl, eye.x, eye.z) < (LOW ? 40 : 55) && F2.trees === FO.trees; m.visible = near; const ft = footOf(m, 'cling'), lift = -ft.min.y + 0.03;
    if (gl.st === 'round') { const d = ang(gl.goalA - gl.a); gl.a += Math.sign(d) * Math.min(Math.abs(d), dt * 0.45); if (Math.abs(d) < 0.02) { gl.st = 'cling'; play(gl.A, 'cling'); gl.next = F2.t + rr(60, 200); } }
    if (gl.st === 'cling' || gl.st === 'climb' || gl.st === 'turn' || gl.st === 'round') { trunkAt(gl.t, gl.yl, gl.a, _v, gl.n); gl.x = _v.x; gl.y = _v.y; gl.z = _v.z;
      if (gl.st === 'climb') { gl.yl += dt * 0.32 / gl.t.s; if (gl.yl >= gl.goal) { gl.st = 'turn'; gl.tt = 0; } } if (gl.st === 'turn') { gl.tt += dt / 1.3; if (gl.tt >= 1) { gl.st = 'cling'; gl.up = false; play(gl.A, 'cling', { speed: 1 }); } }
      const q0 = ORI.cling(gl.n, gl.st === 'climb' || gl.st === 'turn'), q1 = ORI.cling(gl.n, false); m.quaternion.copy(gl.st === 'turn' ? q0.slerp(q1, gl.tt) : gl.st === 'cling' || gl.st === 'round' ? q1 : q0); m.position.copy(_v).addScaledVector(gl.n, lift);
      if (gl.st === 'cling') { if (!gl.A.cur) play(gl.A, 'cling', { at: Math.random() * 3 }); if (((hd(gl, P.x, P.z) < 6 && G.started !== false) || F2.t > gl.next) && F2.t > (gl.tryAt || 0)) { gl.tryAt = F2.t + 0.5; if (leap(gl)) gl.next = F2.t + rr(120, 320); else if (F2.t > gl.next) gl.next = F2.t + rr(30, 90); } } }
    else { const f = gl.fl; gl.ft += dt; const lt = 0.35, T = f.T + 2 * lt; let p; const a1 = _v.copy(f.p1).addScaledVector(f.n1, 0.5), a2 = _w.copy(f.p2).addScaledVector(f.n2, 0.5); a1.y -= 0.15; a2.y += 0.1; const k = gl.ft;
      if (k < lt) { const u = k / lt; p = f.p1.clone().lerp(a1, u); m.quaternion.copy(ORI.cling(f.n1, false)).slerp(new THREE.Quaternion().setFromEuler(_e.set(-0.25, yawTo(a2.x - a1.x, a2.z - a1.z), 0)), u); }
      else if (k < lt + f.T) { const u = (k - lt) / f.T, fy = u + 0.5 * u * (1 - u); p = new V3(a1.x + (a2.x - a1.x) * u, a1.y + (a2.y - a1.y) * fy, a1.z + (a2.z - a1.z) * u); const sl = (a2.y - a1.y) * (1 + 0.5 * (1 - 2 * u)) / Math.max(0.1, Math.hypot(a2.x - a1.x, a2.z - a1.z)); m.quaternion.setFromEuler(_e.set(Math.atan(sl), yawTo(a2.x - a1.x, a2.z - a1.z), 0)); if (gl.A.name !== 'glide') play(gl.A, 'glide', { fade: 0.2 }); }
      else { const u = Math.min(1, (k - lt - f.T) / lt); p = a2.clone().lerp(f.p2, u); m.quaternion.setFromEuler(_e.set(Math.atan((a2.y - a1.y) * 0.5 / Math.max(0.1, Math.hypot(a2.x - a1.x, a2.z - a1.z))), yawTo(a2.x - a1.x, a2.z - a1.z), 0)).slerp(ORI.cling(f.n2, true), u); if (gl.A.name !== 'land') play(gl.A, 'land', { once: 1, fade: 0.1 }); }
      gl.x = p.x; gl.y = p.y; gl.z = p.z; m.position.copy(p).addScaledVector(k < lt ? f.n1 : k >= lt + f.T ? f.n2 : UP, k < lt || k >= lt + f.T ? lift : 0); if (gl.trace.length < 400) gl.trace.push([+F2.t.toFixed(3), +p.x.toFixed(3), +p.y.toFixed(4), +p.z.toFixed(3)]);
      if (k >= T) { gl.t = f.q; gl.a = f.a2; gl.yl = f.yl2; gl.up = true; gl.st = 'climb'; const [, y1] = band(f.q); gl.goal = Math.max(f.yl2 + 1 / f.q.s, y1 - Math.random() * 2 / f.q.s); gl.fl = null; gl.last = { from: f.p1, to: f.p2, tree: f.q }; play(gl.A, 'cling', { speed: 2.2 }); if (F2.t - lastOf('glider') > 0.8) call('glider', gl.who, f.p2, 0.3, 'land'); } }
    gl.obj.pos.set(gl.x, gl.y, gl.z); if (m.visible) tick(gl.A, dt); } }

// ---------- the mainland's own animals stay over there: the feral dogs, which keep twenty metres off whoever walks, are kept on their own side while the walker is not; no moths, no
// birds going over, no howl or answering bark from them while the walker is out on the water or across it (the other animals of the country never leave their places)
const KENNEL = [[200, 60], [202, 61], [204, 62]];
part({ name: 'isle-strays', at: [0, 560], r: 260, build() {}, frame() { const f = globalThis.fallow && globalThis.fallow.fauna; if (!f || !f.pack) return; const away = region(P.x, P.z) !== 'main';
  f.pack.dogs.forEach((d, i) => { if (away) { d.x = KENNEL[i % 3][0]; d.z = KENNEL[i % 3][1]; } d.g.visible = !away && region(d.x, d.z) === 'main'; });
  if (away) { const pk = f.pack; pk.howl = Math.max(pk.howl, 30); pk.lastClap = G.clapT; pk.clapT = 0; pk.claps = 0; pk.ans.length = 0; pk.scare = Math.max(pk.scare, 0.5); if (f.moths) f.moths.on = 0; if (f.mig) { f.mig.on = -1; f.mig.t = Math.max(f.mig.t, 30); } } } });

// ---------- the parts. The suburb's: the flocks, the lamps' insects, the waders, the frogs indoors (those in the mall are the mall's to show and hide, and go under its inside)
part({ name: 'isle-birds', at: L.C, r: 270, async build(g) { F2.g = g; F2.ready = 0; LITM.clear(); F2.flocks = []; F2.swarms = []; F2.waders = []; F2.frogs = F2.frogs.filter(f => f.where === 'leaf'); F2.birds = null; HEADS.clear(); INM.clear();
    await Promise.all(['bird_streetlamp', 'bird_wader', 'frog_glass', 'streetlight_sodium', 'car_sedan', 'car_wagon', 'car_pickup'].map(n => askModel(n))); await rest();
    const B = await bake('bird_streetlamp', [['perch', 8], ['call', 12], ['takeoff', 15], ['fly', 20], ['land', 15]]); F2.mem = B ? B.mem : 0; mkFlocks(g, B); await rest(); mkSwarms(g);
    const sh = shallows(); for (const [x, z] of sh.slice(0, LOW ? 1 : 2)) mkWader(g, 'shallows', [x, groundH(x, z), z, 1], Math.random() * 6.2832); mkWader(g, 'roof', [0, 0, 0], 0); if (!LOW) mkWader(g, 'fountain', [0, 0, 0], 0);
    mkFrog(g, 'kiosk', {}); mkFrog(g, 'desk', { k: 0 }); if (!LOW) mkFrog(g, 'desk', { k: 2 }); F2.ready = 1; },
  frame(dt, t) { F2.t = U.time.value; if (!F2.ready) return; runFlocks(dt); runSwarms(dt, t); runWaders(dt); runFrogs(dt); }, sleep() { if (LM) LM.rest(); for (const q of [...F2.waders, ...F2.frogs]) if (q.g === MALL.inn && q.where !== 'leaf') { F2.g.add(q.m); q.g = F2.g; q.set = q.where === 'shallows'; q.m.visible = false; } } });
// the forest's: the canopy birds, the gliders and the frogs on the leaves, placed on the forest's own trees and leaves once it is made
part({ name: 'isle-wood-life', at: [FOREST.x, FOREST.z], r: FOREST.r, async build(g) { F2.wood = 0; WOODM.clear(); F2.canopy = []; F2.gliders = []; F2.flyer = null; F2.frogs = F2.frogs.filter(f => f.where !== 'leaf'); for (let i = 0; i < 600 && !FO.ready; i++) await new Promise(r => setTimeout(r, 100)); if (!FO.ready) return;
    await Promise.all(['bird_canopy', 'glider', 'frog_glass'].map(n => askModel(n))); F2.trees = FO.trees; const R = L.rng(8181); mkCanopy(g, R); mkGliders(g, R);
    // the frogs: where the round leaves grow thickest, three places at least thirty metres apart, and on the leaves nearest each
    const um = FO.plants.filter(p => p.k === 'umbrella' && fdepth(p.x, p.z) > 0.3), score = p => um.filter(q => Math.hypot(q.x - p.x, q.z - p.z) < 11).length, C = []; for (const p of um.slice().sort((a, b) => score(b) - score(a))) if (C.length < 3 && C.every(c => Math.hypot(c.x - p.x, c.z - p.z) > 30)) C.push(p);
    F2.frogC = C.map(c => [c.x, c.z]); const want = half(14), used = new Set(); for (let k = 0; F2.frogs.filter(f => f.where === 'leaf').length < want && k < 40; k++) { const c = C[k % C.length]; if (!c) break; const p = um.filter(q => !used.has(q) && Math.hypot(q.x - c.x, q.z - c.z) < 12).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0]; if (!p) continue; used.add(p); mkFrog(g, 'leaf', { p, i: Math.floor(R() * 18), set: true }); }
    F2.wood = 1; },
  frame(dt) { F2.t = U.time.value; if (!F2.wood) return; if (F2.trees !== FO.trees) { for (const x of [...F2.gliders.map(q => q.m), ...F2.frogs.filter(f => f.where === 'leaf').map(f => f.m)]) x.visible = false; return; } runCanopy(dt); runGliders(dt); } });

const LAMPM = () => LM;
export { LAMPM, F2 as FAUNA2, SPANS, wireAt, onWire, leafPoint, trunkAt, startle, leap, routes };
