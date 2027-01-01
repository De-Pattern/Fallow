// The five who play. Round the cold ring in the forest's clearing sit five tall robed figures, faceless, each with an instrument across its knees except one whose hands are empty.
// They never speak and nothing of theirs is ever written; their heads come round slowly to the walker and go back. Asked (E), the empty-handed one holds out its hands, and from then on
// the option line says the one thing they want: the two halves of its instrument, which lie about the island, four of each, chosen once by a fixed seed. Given both, it puts them together.
// Asked again, they rise and follow in a line, 1.6 m apart, on ground the walker has walked: never into a building or the cave (they wait at the door), never into deep water, and if the
// walker goes more than 60 m ahead they stop and wait until the walker is back within 25. At a dock they take the boat's five places one after another; whoever rows off before they are
// all in leaves the rest standing on the dock. Ashore they step out one at a time and follow again; at either fire they go to five free places round it and sit, and there they stay.
// Their bodies are made models (player_*.glb, the same bones and clips in all five); what code can do to hide their faults is done here: they are kept dim, slow, and out of the walker's way.
// The hands: reach(i, left, right) puts a player's two hands on two points of its instrument by turning the upper arm and the forearm (two bones) over whatever clip is playing.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { SITES, ISLE, groundH, depth } from '../world/land.js';
import { addObj, removeObj, colliders, zones } from '../world/things.js';
import { scene } from '../world/gfx.js';
import { G, P, say } from '../game/state.js';
import { HOOKS } from '../game/input.js';
import { OLIVER } from '../game/oliver.js';
import { surface } from '../game/hides.js';
import { part, model, node, keep, on, emit, warmed } from './index.js';
import { BOAT, DOCK, DECK, seats } from './boat.js';
import { ring, spots as forestSpots, shade, FOREST } from './forest2.js';
import { spots as mallSpots } from './mall.js';
import { LOTS } from './layout.js';
import { lit } from './lamps.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// who they are, in the order they walk and sit: the model, its instrument, a name for the option line, and where the instrument stands from the player's feet while it plays (models-in.md)
const WHO = ['skins', 'lyre', 'bow', 'reed', 'harp'], INST = ['inst_skins', 'inst_lyre', 'inst_lowbow', 'inst_reed', 'inst_tableharp'];
const NAME = ['the one with two drums', 'the one with the lyre', 'the one with the tall bow', 'the one with the horn', 'the one with empty hands'], HARPNAME = 'the one with the table harp';
const ANCHOR = [[0, 0.055, -0.645], [0, 0.244, -0.536], [0, 0, -0.554], [-0.015, 0.153, -0.304], [0, 0.268, -0.526]], TURN = [0, 0, 0, 0, Math.PI];
// set down in front of a seated player when it is not playing: [x, y, z] from its feet, and a tilt about its own x (the lyre and the horn laid back against the knees)
const REST = [[0, 0, -0.62, 0], [0, 0, -0.5, -0.18], [0, 0, -0.554, 0], [-0.015, 0.02, -0.36, -0.5], [0, 0, -0.47, 0]];
// carried while walking: where the instrument is from the feet and how it is turned [x, y, z, rx, ry, rz], and the two points of it the hands hold (in its own space; null: that hand hangs)
const CARRY = [{ at: [0.02, 0.84, -0.27, 0, 0, 0], grip: [[-0.2, 0.3, 0.06], [0.17, 0.3, 0.06]] }, { at: [0, 0.62, -0.2, -0.12, 0, 0], grip: [[-0.24, 0.62, 0.03], [0.24, 0.62, 0.03]] },
  { at: [0.3, 0.02, -0.2, 0, -0.3, 0], grip: [null, [0, 1.2, -0.06]] }, { at: [0.08, 0.5, -0.24, -0.3, 0, 0], grip: [[0.18, 0.72, -0.05], [-0.04, 0.34, -0.09]] }, { at: [0, 1.12, -0.3, -1.25, Math.PI, 0], grip: [[0.3, 0.05, 0.06], [-0.3, 0.05, 0.06]] }];
// the camp fire: five places round it free of the table's path, the walker's way in from the south-east and the kettle; and the field computer's place. Angle a: x = sin a, z = cos a from the fire
const CAMPF = { x: SITES.camp[0], z: SITES.camp[1] }, CAMPA = [-40, -95, 175, 135, 95].map(d => d * Math.PI / 180), CAMPR = 2.9, COMPA = { camp: 35 * Math.PI / 180, isle: 271 * Math.PI / 180 };
// the order of things. Each state is reached only from the one before it, except that seated, following and the boat's two go round as often as the walker leads them
const ORDER = ['waiting', 'asked', 'whole', 'following', 'aboard', 'crossing', 'ashore', 'seated'];
const F = { st: 'waiting', got: [0, 0], where: null, taken: [], fire: 'isle', pl: [], root: null, halves: [], built: false, trail: { p: [], s: [], bad: [], len: 0 }, halt: false, left: true, shy: null, t: 0, glance: null, perf: null, said: 0, nextUse: 0 };
const fires = () => { const r = ring(); return { isle: { x: r.x, z: r.z, seats: r.seats.map(s => ({ x: s.x, z: s.z, yaw: s.yaw })) }, camp: { x: CAMPF.x, z: CAMPF.z, seats: CAMPA.map(a => { const x = CAMPF.x + Math.sin(a) * CAMPR, z = CAMPF.z + Math.cos(a) * CAMPR; return { x, z, yaw: a }; }) } }; };
let FIRES = null; const fire = k => (FIRES || (FIRES = fires()))[k];
// the ground a figure stands on: the dock's boards over the water, otherwise the land
const yAt = (x, z) => { for (const k in DOCK) { const r = DOCK[k].r; if (x > r[0] - 0.05 && x < r[2] + 0.05 && z > r[1] - 0.05 && z < r[3] + 0.05) return DECK; } return groundH(x, z); };
// a place they will not go: inside a room (any zone that is indoors: the houses, the office, the mall, the cave), or water deeper than a shin
const barred = (x, z) => { if (depth(x, z) > 0.3 && yAt(x, z) !== DECK) return true; for (const q of zones) if (q.indoor && x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) return true; return false; };

// ---------- their light: in the forest the forest's own (its sky by depth, its green lamps, its darker fog); anywhere else the lamps', where there are lamps. The two cannot be had on one
// material at once, so each surface has both and wears the one for where it is. Both a little darker than the models came: they are kept in half-light
const inWood = (x, z) => Math.hypot(x - FOREST.x, z - FOREST.z) < FOREST.r + 4;
function dress(root, k) { root.traverse(c => { if (!c.isMesh || c.userData.two) return; const src = [].concat(c.material), mk = f => { const l = src.map(q => { const n = q.clone(); if (n.color) n.color.multiplyScalar(k); if (n.roughness !== undefined) n.roughness = Math.min(1, n.roughness + 0.08); return f(surface(n, c, 'player_')); }); return l.length === 1 ? l[0] : l; }; c.userData.two = [mk(n => shade(n)), mk(n => lit(n))]; }); }
function wear(root, wood) { root.traverse(c => { const t = c.userData.two; if (t) c.material = t[wood ? 0 : 1]; }); }
// ---------- one figure
const mk = i => ({ i, x: 0, y: 0, z: 0, yaw: 0, mode: 'sit', seat: null, path: null, then: null, v: 0, s: 0, ct: 0, clip: 'sit_idle', w: {}, act: {}, mx: null, g: null, inst: null, rig: null, obj: null, col: null, look: 0, lift: 0, low: 0, ik: [null, null], fix: [null, null], hk: [0, 0], board: 0, bdelay: 0, sitK: 0 });
for (let i = 0; i < 5; i++) F.pl.push(mk(i));
const ONCE = new Set(['sit_down', 'stand_up', 'ask', 'assemble']);
function setClip(p, name) { if (p.clip === name) return; p.clip = name; p.ct = 0; const a = p.act[name]; if (a) { a.reset(); a.play(); } }
// The model as it came, its clips, and the bones that are turned here. A model that has not come yet is the seam's labelled box, and the figure still goes where it should
function rig(p) { const g = p.g, w = g.children.find(c => c !== p.inst && c.children.length), m = w && w.children[0]; if (!m || !m.getObjectByName('Hips')) return; p.m = m; p.mx = new THREE.AnimationMixer(m); for (const c of g.clips) { const a = p.mx.clipAction(c); if (ONCE.has(c.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } a.enabled = true; a.setEffectiveWeight(0); a.play(); p.act[c.name] = a; p.w[c.name] = 0; }
  const B = {}; for (const n of ['Head', 'Neck', 'Spine_1', 'Spine_2', 'Spine_3', 'Shoulder_L', 'Shoulder_R', 'UpperArm_L', 'Forearm_L', 'Hand_L', 'UpperArm_R', 'Forearm_R', 'Hand_R']) B[n] = m.getObjectByName(n) || null; p.B = B; p.dig = []; for (const h of ['L', 'R']) for (let a = 1; a < 5; a++) for (let b = 1; b < 4; b++) { const o = m.getObjectByName(h + '_Digit_' + a + '_' + b); if (o) p.dig.push(o); } p.keepT = Object.values(B).filter(Boolean).concat(p.dig).map(b => [b, b.position.clone(), b.quaternion.clone(), b.scale.clone()]);
  // kept in half-light: a little darker than they came, lit by the forest as the forest is, and by lamps where there are lamps
  m.traverse(c => { if (c.isMesh) { c.frustumCulled = false; c.castShadow = Q.name !== 'low'; } }); dress(m, 0.8); p.wood = null; wear(g, inWood(p.x, p.z)); p.cold = 1; warmed(g).then(() => { p.cold = 0; }); p.rig = true; const c = p.clip || 'sit_idle'; p.clip = ''; setClip(p, c); p.w[c] = 1; }
// the instrument: in its holder, which is placed in the figure's own space; its moving parts (keys, membranes, the bow) found by name once it has come
function instOf(p) { const h = new THREE.Group(), m = model(INST[p.i], [0.5, 0.4, 0.4]); m.rotation.y = TURN[p.i]; h.add(m); p.inst = h; p.im = m; p.g.add(h); p.parts = {}; m.ready.then(ok => { if (!ok) return; m.traverse(c => { if (c.isMesh) c.castShadow = Q.name !== 'low'; }); dress(m, 0.8); p.wood = null;
  const names = p.i === 0 ? ['head_large', 'head_small'] : p.i === 1 ? [1, 2, 3, 4, 5, 6].map(k => 'membrane_' + k) : p.i === 2 ? ['string', 'bow'] : p.i === 3 ? [...Array(11).keys()].map(k => 'key_' + (k + 1)) : [...Array(25).keys()].map(k => 'key_' + (k + 1));
  for (const n of names) p.parts[n] = node(m, n); p.partsOk = true; }); return h; }
function make(p) { p.g = model('player_' + WHO[p.i], [0.7, 2.3, 0.6]); p.g.name = 'five ' + WHO[p.i]; F.root.add(p.g); if (p.i < 4 || F.whole) instOf(p); p.g.ready.then(ok => { if (ok) rig(p); }); }
// the harp player's instrument: none until it is given the two halves; the halves in its hands while it puts them together
function harpWhole() { const p = F.pl[4]; if (p.inst) return; instOf(p); }

// ---------- the walker's trail, which the line walks
const TR = F.trail;
function crumb(force) { if (G.afloat) return; const n = TR.p.length; if (!n) { TR.p.push([P.x, P.z]); TR.s.push(0); TR.bad.push(barred(P.x, P.z)); return; } const q = TR.p[n - 1], d = Math.hypot(P.x - q[0], P.z - q[1]); if (d < 0.35 && !force) return;
  TR.len += d; TR.p.push([P.x, P.z]); TR.s.push(TR.len); TR.bad.push(barred(P.x, P.z)); if (TR.p.length > 5000) { const k = 1000; TR.p.splice(0, k); TR.s.splice(0, k); TR.bad.splice(0, k); } }
// a fresh trail: from the last of the line through each of them to the walker, so that each stands where it is on it
function retrail() { const L = line(); TR.p.length = TR.s.length = TR.bad.length = 0; TR.len = 0; for (let k = L.length - 1; k >= 0; k--) { const p = L[k], n = TR.p.length; if (n) TR.len += Math.hypot(p.x - TR.p[n - 1][0], p.z - TR.p[n - 1][1]); TR.p.push([p.x, p.z]); TR.s.push(TR.len); TR.bad.push(false); p.s = TR.len; } const n = TR.p.length; if (n) TR.len += Math.hypot(P.x - TR.p[n - 1][0], P.z - TR.p[n - 1][1]); TR.p.push([P.x, P.z]); TR.s.push(TR.len); TR.bad.push(false); }
const idxAt = s => { let a = 0, b = TR.s.length - 1; if (b < 0) return -1; while (a < b) { const m = (a + b + 1) >> 1; if (TR.s[m] <= s) a = m; else b = m - 1; } return a; };
function along(s) { const i = idxAt(s); if (i < 0) return [P.x, P.z]; if (i >= TR.p.length - 1) return TR.p[TR.p.length - 1].slice(); const a = TR.p[i], b = TR.p[i + 1], k = (s - TR.s[i]) / Math.max(1e-6, TR.s[i + 1] - TR.s[i]); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
const line = () => F.pl.filter(p => p.mode === 'line');

// ---------- where things are found: every spots() there is, and a few front yards of the streets
const STREET = (() => { const out = []; for (const n of [3, 9, 14, 20]) { const l = LOTS[n % LOTS.length]; if (!l) continue; const f = l.face, d = 9.5, x = l.at[0] - Math.sin(f) * d, z = l.at[1] - Math.cos(f) * d; out.push({ x, z, where: 'in a front yard' }); } return out; })();
function allSpots() { const out = [], W = (typeof window !== 'undefined' && window.fallow) || {}, src = [['forest', forestSpots], ['mall', mallSpots], ['office', W.office && W.office.spots], ['houses', W.houses && W.houses.spots]];
  for (const [k, fn] of src) { if (!fn) continue; try { for (const s of fn()) out.push({ x: s.x, y: s.y, z: s.z, from: k }); } catch (e) { /* a building not made yet has no places */ } } for (const s of STREET) out.push({ x: s.x, y: groundH(s.x, s.z), z: s.z, from: 'street' }); return out; }
const rnd = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// four of each half, never two in one place, chosen by the seed from what there is and kept from then on
function choose() { if (F.where) return F.where; const S = allSpots(), R = rnd(5521), pick = []; const left = S.map((s, k) => k); for (let n = 0; n < 8 && left.length; n++) { const k = left.splice(Math.floor(R() * left.length), 1)[0]; pick.push(S[k]); }
  F.where = pick.map((s, n) => [+s.x.toFixed(3), +s.y.toFixed(3), +s.z.toFixed(3), n & 1, +(R() * TAU).toFixed(3)]); return F.where; }
const HALF = [{ model: 'inst_tableharp_half_a', name: 'the body of a table harp', isle: 'table harp body, strings cut', size: [0.7, 0.1, 0.36] }, { model: 'inst_tableharp_half_b', name: 'a keyboard of small wooden keys', isle: 'keyboard of wooden keys', size: [0.7, 0.08, 0.15] }];
function lay() { if (F.halves.length) return; const W = choose(); W.forEach(([x, y, z, k, yaw], n) => { const h = { n, k, x, y, z, m: null, o: null }; F.halves.push(h); if (F.taken.includes(n)) return; const m = model(HALF[k].model, HALF[k].size); m.position.set(x, y, z); m.rotation.y = yaw; F.root.add(m); h.m = m; m.ready.then(() => { dress(m, 0.85); wear(m, inWood(x, z)); });
  const o = addObj({ name: HALF[k].name, mat: 'wood', size: 0.6, pos: new V3(x, y + 0.05, z), r: 0.35, verbs: 'sr', far: 7.6, dyn: 1, pri: 0.25, isle: HALF[k].isle, half: h }); o.id = 'isle:half:' + n; h.o = o; }); }
const halfField = h => () => F.st === 'asked' && !F.got[h.k] ? ['[E] take: ' + HALF[h.k].name] : ['[LMB] strike', '[hold RMB] scrape'];
function take(h) { F.got[h.k] = 1; F.taken.push(h.n); if (h.o) removeObj(h.o); if (h.m) h.m.visible = false; emit('five', { type: 'half', k: h.k, got: F.got[0] + F.got[1] }); }

// ---------- what each one does now
// walk a few straight steps (for going to a seat or a dock): p.path is a list of [x, z], p.then is called at the end
function stepAlong(p, dt) { if (!p.path || !p.path.length) return true; const [tx, tz] = p.path[0], dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), v = Math.min(p.sp, d / Math.max(dt, 1e-3)); if (d < 0.03) { p.path.shift(); return !p.path.length; } p.x += dx / d * v * dt; p.z += dz / d * v * dt; p.v = v; p.yaw = turnTo(p.yaw, Math.atan2(-dx, -dz), dt * 3); return false; }
const turnTo = (a, b, k) => a + clamp(wrap(b - a), -k, k);
function sitAt(p, k, seat, now) { p.mode = 'sit'; p.fire = k; p.seat = seat; p.x = seat.x; p.z = seat.z; p.yaw = seat.yaw; p.path = null; if (now) { setClip(p, 'sit_idle'); p.sitK = 1; } }
const placesOf = k => fire(k).seats;
// to their places round a fire: each walks to its own, sits down there (3 s), and is still
function toFire(k) { F.going = k; const S = placesOf(k); F.pl.forEach((p, n) => { p.mode = 'go'; p.v = 0; const s = S[p.i]; p.wait = n * 0.6; p.path = [[s.x, s.z]]; p.then = () => { p.mode = 'down'; p.ct = 0; p.yaw = s.yaw; setClip(p, 'sit_down'); p.seat = s; p.fire = k; }; p.sp = 1.15; }); }
// up from a fire and into the line behind the walker
function rise() { if (!F.pl.every(p => p.mode === 'sit')) return; F.pl.forEach((p, n) => { p.mode = 'rise'; p.ct = 0; p.wait = n * 0.45; }); F.left = false; F.leftFrom = F.fire; emit('stood', { fire: F.fire }); }

// ---------- the boat. They board when the walker has stepped in at a dock with them near; each walks to the dock's end and sits in its own place
function dockOf() { let best = null, bd = 4; for (const k in DOCK) { const r = DOCK[k].r, cx = clamp(BOAT.x, r[0], r[2]), cz = clamp(BOAT.z, r[1], r[3]), d = Math.hypot(BOAT.x - cx, BOAT.z - cz); if (d < bd) { bd = d; best = k; } } return best; }
function board() { const k = dockOf(); if (!k) return; const r = DOCK[k].r, ex = clamp(BOAT.x, r[0] + 0.3, r[2] - 0.3), ez = clamp(BOAT.z, r[1] + 0.5, r[3] - 0.5); let n = 0;
  for (const p of F.pl) { if (p.mode !== 'line' && p.mode !== 'wait') continue; if (Math.hypot(p.x - ex, p.z - ez) > 45) continue; p.mode = 'board'; p.wait = n++ * 1.3; p.path = [[ex, ez]]; p.sp = 1.15; p.then = () => { p.mode = 'climb'; p.ct = 0; p.cx = p.x; p.cz = p.z; }; } F.dock = k; }
function ashore(dock) { let n = 0; for (const p of F.pl) { if (p.mode !== 'boat' && p.mode !== 'climb') continue; p.mode = 'boat'; p.leave = 0.4 + n++ * 0.9; } F.outAt = [P.x, P.z]; F.outDock = dock; if (BOAT.at === 'main' || dock === 'main') { F.shy = (G.day || 1) + (G.tod || 0); F.crossed = 1; } TR.p.length = TR.s.length = TR.bad.length = 0; TR.len = 0; crumb(1); }
void board; void ashore;   // the five stay on the island (23 December 2026): they never take the boat, follow, or go to the camp

// ---------- the state, from where they all are
function state() { return F.st; }
function judge() { if (ORDER.indexOf(F.st) < 3) return; const m = F.pl.map(p => p.mode); if (m.every(x => x === 'sit')) { if (F.st !== 'seated') { F.st = 'seated'; F.fire = F.pl[0].fire; F.left = false; F.leftFrom = F.fire; emit('seated', seatedAt()); } return; }
  if (m.every(x => x === 'boat')) { const moving = Math.abs(BOAT.v) > 0.25 || !dockOf(); F.st = moving ? 'crossing' : 'aboard'; return; } if (m.some(x => x === 'go' || x === 'down')) return; F.st = F.crossed && P.z < ISLE.z / 2 ? 'ashore' : 'following'; }

// ---------- the hands: two bones turned so that the wrist comes to a point, the elbow kept in the plane it bends in already
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _e = new V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
function turnBone(b, from, to) { _q.setFromUnitVectors(from, to); b.getWorldQuaternion(_q2); _q2.premultiply(_q); b.parent.getWorldQuaternion(_q3); b.quaternion.copy(_q3.invert().multiply(_q2)); b.updateMatrixWorld(true); }
// t: the place in the world for the wrist; side: -1 left, 1 right. Gives how far the wrist is from it afterward
function twoBone(p, side, t) { const s = side < 0 ? 'L' : 'R', ua = p.B['UpperArm_' + s], fa = p.B['Forearm_' + s], hd = p.B['Hand_' + s]; if (!ua || !fa || !hd) return 9;
  ua.getWorldPosition(_a); fa.getWorldPosition(_b); hd.getWorldPosition(_c); const l1 = _a.distanceTo(_b), l2 = _b.distanceTo(_c), dir = _d.copy(t).sub(_a), d = dir.length(); if (d < 1e-4) return 9; dir.divideScalar(d); const dd = clamp(d, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.002);
  // the way the elbow points: as it is now, or out and down if the arm is straight
  const pole = _e.copy(_b).sub(_a); pole.addScaledVector(dir, -pole.dot(dir)); if (pole.lengthSq() < 1e-6) { pole.set(side * 0.6, -1, 0.25).applyQuaternion(p.g.quaternion); pole.addScaledVector(dir, -pole.dot(dir)); } pole.normalize();
  const ca = clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1), sa = Math.sqrt(1 - ca * ca), elbow = new V3().copy(_a).addScaledVector(dir, l1 * ca).addScaledVector(pole, l1 * sa);
  turnBone(ua, _b.clone().sub(_a).normalize(), elbow.clone().sub(_a).normalize()); fa.getWorldPosition(_b); hd.getWorldPosition(_c); turnBone(fa, _c.clone().sub(_b).normalize(), _d.copy(t).sub(_b).normalize()); hd.getWorldPosition(_c);
  // what two bones cannot reach (a target a few centimetres past a straight arm) the wrist is let out to: the model's own clips move these bones' places too
  const off = _c.distanceTo(t); if (off > 0.001 && off < 0.09) { const q = fa.worldToLocal(t.clone()); hd.position.copy(q); hd.updateMatrixWorld(true); hd.getWorldPosition(_c); } return _c.distanceTo(t); }
// a point in the instrument's own space, in the world (and back)
const instToWorld = (p, v) => { p.im.updateWorldMatrix(true, false); return p.im.localToWorld(v.clone()); }, worldToInst = (p, v) => { p.im.updateWorldMatrix(true, false); return p.im.worldToLocal(v.clone()); };
// where the hands go on each instrument when nothing else is asked: its own two holds
function homes(i) { const p = F.pl[i]; if (!p.im) return [null, null]; const P0 = p.parts || {}, at = (n, o) => { const g = P0[n]; if (!g || !g.parent) return null; const v = new V3(); g.parent.updateWorldMatrix(true, false); g.parent.getWorldPosition(v); return worldToInst(p, v).add(new V3(...o)); };
  if (i === 0) return [at('head_large', [0, 0.01, 0]), at('head_small', [0, 0.01, 0])]; if (i === 1) return [at('membrane_2', [0, -0.3, 0.02]), at('membrane_5', [0, -0.3, 0.02])]; if (i === 2) return [new V3(0, 1.25, -0.04), at('bow', [0.0, 0.03, 0])]; if (i === 3) return [at('key_3', [0, 0, 0]), at('key_9', [0, 0, 0])]; return [at('key_20', [0, 0, 0]), at('key_6', [0, 0, 0])]; }
// hands(i): the two places for the hands of player i, in its instrument's own space (what it is reaching for now, or its own holds)
function hands(i) { const p = F.pl[i], h = homes(i); return [p.fix[0] || h[0], p.fix[1] || h[1]]; }
// reach(i, left, right): from now on the hands of player i go to these two places on its instrument (its own space), over whatever it is doing; null lets a hand go. Gives how far each wrist is left from its place
function reach(i, left, right) { const p = F.pl[i]; p.fix = [left ? left.clone() : null, right ? right.clone() : null]; p.hk = [left ? 1 : p.hk[0], right ? 1 : p.hk[1]]; if (!p.rig || !p.im) return [9, 9]; p.g.updateMatrixWorld(true); return [left ? twoBone(p, -1, instToWorld(p, left)) : 0, right ? twoBone(p, 1, instToWorld(p, right)) : 0]; }
// seatedAt(): the fire they sit at and each one's place, facing and the hand bones (the bones themselves, for whoever drives them)
function seatedAt() { return F.st !== 'seated' && !F.pl.every(p => p.mode === 'sit') ? null : { fire: F.fire, at: [fire(F.fire).x, fire(F.fire).z], places: F.pl.map(p => ({ x: p.x, y: p.y, z: p.z, yaw: p.yaw, hands: p.B ? [p.B.Hand_L, p.B.Hand_R] : [null, null] })) }; }

// ---------- each frame
const SPEED = 1.2, CATCH = 2.6;
function frame(dt) { F.t += dt; F.dt = dt; if (!F.root) return; const T = F.t;
  if (F.st !== 'waiting' && F.st !== 'asked' && F.st !== 'whole') crumb();
  const near = F.pl.some(p => Math.hypot(p.x - P.x, p.z - P.z) < 260); if (near && !F.built) { F.built = true; for (const p of F.pl) make(p); } if (F.built && F.st !== 'waiting' && Math.hypot(P.x - 0, P.z - 970) < 420) lay(); for (const h of F.halves) if (h.o) h.o.field = halfField(h);
  // the line: each keeps its own distance behind the walker along the trail, and none passes a door or the water's edge. Too far behind, they stop; the walker back near, they come on
  const L = line(); if (L.length) { const d0 = Math.hypot(P.x - L[0].x, P.z - L[0].z); if (!F.halt && d0 > 60 && !G.afloat) F.halt = true; else if (F.halt && d0 < 25) { F.halt = false; retrail(); }
    let cap = TR.len; { let lo = 1e9; for (const p of L) lo = Math.min(lo, p.s); for (let k = Math.max(0, idxAt(lo) + 1); k < TR.p.length; k++) if (TR.bad[k]) { cap = TR.s[k] - 1.2; break; } }
    L.sort((a, b) => b.s - a.s).forEach((p, r) => { const want = Math.min(TR.len - 1.9 - 1.6 * r, cap - 1.6 * r), gap = want - p.s, v = F.halt || G.afloat ? 0 : gap > 0.04 ? clamp(gap * 0.9, 0.25, gap > 6 ? CATCH : SPEED) : 0; p.v += (v - p.v) * Math.min(1, dt * 3); if (p.v < 0.02) p.v = 0; p.s += p.v * dt;
      const [x, z] = along(p.s), dx = x - p.x, dz = z - p.z; if (Math.hypot(dx, dz) > 0.002) p.yaw = turnTo(p.yaw, Math.atan2(-dx, -dz), dt * 2.4); p.x = x; p.z = z; }); }
  // at a fire, with all of them near and the walker by it: they go to their places (not back to the one they have just left until the walker has gone away from it)
  if (L.length === 5 && !G.afloat) for (const k of ['camp', 'isle']) { const f = fire(k), dw = Math.hypot(P.x - f.x, P.z - f.z); if (k === F.leftFrom && dw > 16) F.left = true; if (k === F.leftFrom && !F.left) continue; if (dw < 10 && L.every(p => Math.hypot(p.x - f.x, p.z - f.z) < 26)) { toFire(k); break; } }
  // back at a dock with the walker still in the boat and some of them left on it: they get in now
  // with its instrument whole, the five are a band at their own fire, and there they stay
  if (F.st === 'whole' && !F.assembling) { F.st = 'seated'; F.fire = 'isle'; F.left = false; F.leftFrom = 'isle'; F.pl.forEach((p, i) => { if (p.mode !== 'sit') sitAt(p, 'isle', placesOf('isle')[i], true); p.fire = 'isle'; }); emit('seated', seatedAt()); }
  for (const p of F.pl) one(p, dt, T); judge(); glances(dt);
  // Oliver, for a day after they come over: he keeps the walker between himself and them
  if (F.shy !== null) { F.shy = null; if (OL.o) OL.o.shy = null; } }
const OL = { o: OLIVER };

function one(p, dt, T) { p.ct += dt; if (p.wait > 0) { p.wait -= dt; if (p.mode !== 'rise' && p.mode !== 'out') { place(p, dt, T); return; } }
  const B = seats(); switch (p.mode) {
    case 'rise': if (p.wait > 0) break; if (p.clip !== 'stand_up') { setClip(p, 'stand_up'); p.ct = 0; } if (p.ct > 3) { p.mode = 'line'; p.v = 0; retrail(); } break;
    case 'go': if (stepAlong(p, dt) && p.then) { const f = p.then; p.then = null; f(); } break;
    case 'down': if (p.ct > 3) { p.mode = 'sit'; setClip(p, 'sit_idle'); } break;
    // whoever rows off before all are in leaves the rest on the dock
    case 'board': if ((!dockOf() || BOAT.rowing) && p.mode === 'board') { p.mode = 'line'; p.path = null; retrail(); break; } if (stepAlong(p, dt) && p.then) { const f = p.then; p.then = null; f(); } break;
    // from the dock's end to its place in the boat: a step down over a second and a half; if she has gone, back to the line on the dock
    case 'climb': { const s = B[p.i], k = sm(p.ct / 1.5); if ((!dockOf() || BOAT.rowing) && p.ct < 0.75) { p.mode = 'line'; p.x = p.cx; p.z = p.cz; retrail(); break; } p.x = p.cx + (s.x - p.cx) * k; p.z = p.cz + (s.z - p.cz) * k; p.yaw = turnTo(p.yaw, s.yaw, dt * 3); if (p.ct >= 1.5) { p.mode = 'boat'; setClip(p, 'boat_sit'); } break; }
    case 'boat': { const s = B[p.i]; p.x = s.x; p.z = s.z; p.yaw = s.yaw; if (p.leave !== undefined && p.leave !== null && !G.afloat) { p.leave -= dt; if (p.leave <= 0) { p.leave = null; p.mode = 'out'; p.ct = 0; } } break; }
    case 'out': { if (p.wait > 0) break; if (!p.ox) { p.ox = 1; p.cx = p.x; p.cz = p.z; p.ct = 0; } const k = sm(p.ct / 1.4), tx = F.outAt[0], tz = F.outAt[1]; p.x = p.cx + (tx - p.cx) * k; p.z = p.cz + (tz - p.cz) * k; if (p.ct >= 1.4) { p.ox = 0; p.mode = 'line'; p.s = 0; p.v = 0; } break; } }
  place(p, dt, T); }
// the figure put where it is: its height, its clip, its instrument, its head, its hands
function place(p, dt, T) { const g = p.g; let y = yAt(p.x, p.z), clip = p.clip; const B = p.mode === 'boat' || p.mode === 'climb' ? seats()[p.i] : null;
  if (p.mode === 'boat' || (p.mode === 'climb' && p.ct > 0.75)) y = B.y - 0.4; else if (p.mode === 'climb') y = DECK + (B.y - 0.4 - DECK) * sm(p.ct / 1.5);
  if (p.mode === 'line' || p.mode === 'go' || p.mode === 'board' || p.mode === 'out') clip = p.mode === 'out' || p.v > 0.12 || (p.path && p.path.length) ? 'walk' : 'stand_idle'; else if (p.mode === 'sit') clip = p.perf ? 'play' : p.clip === 'ask' || p.clip === 'assemble' ? p.clip : 'sit_idle';
  if (p.mode === 'sit' && (p.clip === 'ask' || p.clip === 'assemble') && p.ct > (p.clip === 'ask' ? 4 : 5)) clip = 'sit_idle';
  setClip(p, clip); p.want = clip;
  // in sit_down and stand_up the feet go through the ground: lifted while they do
  if (p.clip === 'sit_down' || p.clip === 'stand_up') y += 0.11 * Math.sin(Math.PI * clamp(p.ct / 3, 0, 1));
  p.y = y; if (!g) return; { const w = inWood(p.x, p.z); if (w !== p.wood) { p.wood = w; wear(g, w); } } g.position.set(p.x, y, p.z); g.rotation.y = p.yaw; g.visible = !p.cold && Math.hypot(p.x - P.x, p.z - P.z) < 160;
  if (!p.obj) { p.obj = addObj({ name: NAME[p.i], mat: 'cloth', size: 1.4, pos: new V3(p.x, y + 1, p.z), r: 0.55, verbs: ' ', far: 3.4, dyn: 1, world: 1, isle: 'robed figure', field: () => fieldOf(p) }); p.obj.id = 'five:' + p.i; p.obj.five = p; p.col = { x: p.x, z: p.z, r: 0.3, dyn: 1 }; colliders.push(p.col); }
  const sitting = p.mode === 'sit' || p.mode === 'down' || p.mode === 'boat' || p.mode === 'rise'; p.obj.pos.set(p.x - Math.sin(p.yaw) * 0.15, y + (sitting ? 0.85 : 1.45), p.z - Math.cos(p.yaw) * 0.15); if (p.mode === 'boat') p.obj.pos.y = -999; p.obj.name = p.i === 4 && F.st !== 'waiting' && F.st !== 'asked' ? HARPNAME : NAME[p.i]; p.col.x = p.mode === 'boat' ? 1e6 : p.x; p.col.z = p.z;
  instPlace(p, T); if (!p.rig || !g.visible) return;
  // the clips: one at a time, crossed over half a second; a walk is played at the speed it is walked
  for (const k in p.act) { const w0 = p.w[k] || 0, w = w0 + ((k === p.clip ? 1 : 0) - w0) * Math.min(1, dt * 2.2); p.w[k] = w < 0.002 ? 0 : w; p.act[k].setEffectiveWeight(p.w[k]); } if (p.act.walk) p.act.walk.timeScale = clamp(0.85 * (p.v || 0.6) / 1.2, 0.35, 1.5);
  for (const [b, po, q, s] of p.keepT) { b.position.copy(po); b.quaternion.copy(q); b.scale.copy(s); } p.mx.update(dt); g.updateMatrixWorld(true);
  head(p, dt, T); arms(p); }
// the instrument: carried, set down, or raised to play
function instPlace(p, T) { const h = p.inst; if (!h) return; const i = p.i, walking = p.mode === 'line' || p.mode === 'go' || p.mode === 'board' || p.mode === 'out' || (p.mode === 'climb' && p.ct < 0.75) || (p.mode === 'rise' && p.ct > 1.6);
  if (walking) { const c = CARRY[i].at; h.position.set(c[0], c[1], c[2]); h.rotation.set(c[3], c[4], c[5]); h.visible = true; return; }
  const r = REST[i], a = ANCHOR[i], k = sm(p.lift) * (1 - 0.35 * sm(p.low)); h.position.set(r[0] + (a[0] - r[0]) * k, r[1] + (a[1] - r[1]) * k, r[2] + (a[2] - r[2]) * k); h.rotation.set(r[3] * (1 - k), 0, 0); h.visible = true; void T; }
// the hands: on the instrument while it is carried or played; given places (reach) over everything
function arms(p) { if (!p.im) return; const walking = p.inst && (p.mode === 'line' || p.mode === 'go' || p.mode === 'board' || p.mode === 'out'); let want = [null, null];
  if (p.fix[0] || p.fix[1]) want = [p.fix[0] && instToWorld(p, p.fix[0]), p.fix[1] && instToWorld(p, p.fix[1])]; else if (p.ik[0] || p.ik[1]) want = p.ik; else if (walking) { const gr = CARRY[p.i].grip; want = gr.map(q => q ? instToWorld(p, new V3(...q)) : null); }
  for (let s = 0; s < 2; s++) { p.hk[s] = clamp(p.hk[s] + (want[s] ? 1 : -1) * (F.dt || 0.016) * 6, 0, 1); if (!want[s] || p.hk[s] < 0.02) continue; let t = want[s]; if (p.hk[s] < 0.98) { const B = p.B[s ? 'Hand_R' : 'Hand_L']; if (!B) continue; const c = B.getWorldPosition(new V3()); t = c.lerp(t, p.hk[s]); } twoBone(p, s ? 1 : -1, t); } }
// The living part of them, laid over the clips: breath in the chest and shoulders, weight going from one hip to the other, fingers that are never quite still; and the head. Come near and one after
// another they look round at the walker, each in its own time: the head goes first and quickly, as a person's does, the neck and then the chest come after it, and the face is lifted to meet the eye.
// They look for a while, look down at their hands, and look again. What is not a person's: they hold the look a little too long, and the head then leans over, very slowly
const n1 = (t, s) => Math.sin(t * 0.73 + s) * 0.5 + Math.sin(t * 1.31 + s * 2.7) * 0.3 + Math.sin(t * 0.29 + s * 5.1) * 0.2, UPV = new V3(0, 1, 0), _s = new V3(), _f = new V3(), _eye = new V3();
function bend(b, q) { if (!b) return; b.getWorldQuaternion(_q2); _q2.premultiply(q); b.parent.getWorldQuaternion(_q3); b.quaternion.copy(_q3.invert().multiply(_q2)); b.updateMatrixWorld(true); }
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
function head(p, dt, T) { const H = p.B.Head; if (!H) return; const sd = p.i * 7.3, L = p.lk || (p.lk = { y: 0, vy: 0, p: 0, vp: 0, r: 0, on: 0, t: 1 + p.i * 0.35, held: 0, cy: 0, cp: 0 }), d = Math.hypot(P.x - p.x, P.z - p.z), still = (p.mode === 'sit' || p.mode === 'line') && !p.clip.startsWith('a'); let yaw = 0, pitch = p.perf ? -0.22 : -0.05 + 0.05 * n1(T * 0.3, sd);
  // whether it is looking at the walker: nearer, sooner and longer
  L.t -= dt; const close = still && d < 11; if (!close) { if (L.on && d > 13) L.on = 0; if (!L.on) L.t = Math.min(L.t, 0.25 + 0.45 * ((p.i * 0.37) % 1) + 0.12 * d); } else if (L.t <= 0) { L.on = L.on ? 0 : 1; L.t = L.on ? (p.perf ? 1.6 + 2 * Math.random() : 6 + 9 * Math.random() + (d < 3 ? 6 : 0)) : p.perf ? 7 + 9 * Math.random() : 1.4 + 3 * Math.random(); }
  if (F.glance && F.glance.i === p.i) { const o = F.pl[F.glance.to]; yaw = clamp(wrap(Math.atan2(-(o.x - p.x), -(o.z - p.z)) - p.yaw), -0.95, 0.95); pitch = 0; }
  else if (L.on && close) { H.getWorldPosition(_eye); const w = wrap(Math.atan2(-(P.x - p.x), -(P.z - p.z)) - p.yaw); if (Math.abs(w) < 2.3) { yaw = clamp(w, -1.35, 1.35); pitch = clamp(Math.atan2(P.y + 1.62 - (P.crouch || 0) * 0.7 - _eye.y, Math.max(0.5, d)), -0.4, 0.62); } } else if (!p.perf) yaw = 0.16 * n1(T * 0.21, sd + 3);
  L.held = L.on && close ? L.held + dt : 0; const roll = L.held > 5 ? 0.2 * sm((L.held - 5) / 9) * (p.i % 2 ? 1 : -1) : 0; L.r += (roll - L.r) * Math.min(1, dt * (roll ? 0.6 : 2));
  // a head has weight: it is thrown and caught, not slid
  const k = 26, c = 9.4, h = Math.min(dt, 0.04); L.vy += ((yaw - L.y) * k - L.vy * c) * h; L.vy = clamp(L.vy, -2.4, 2.4); L.y += L.vy * h; L.vp += ((pitch - L.p) * k - L.vp * c) * h; L.p += L.vp * h; L.cy += (L.y - L.cy) * Math.min(1, dt * 1.6); L.cp += (L.p - L.cp) * Math.min(1, dt * 1.6); p.look = L.y; p.pitch = L.p;
  const B = p.B, br = Math.sin(T * 1.45 + sd) * 0.5 + 0.5, w = n1(T * 0.42, sd); _s.set(1, 0, 0).applyQuaternion(p.g.quaternion); _f.set(0, 0, -1).applyQuaternion(p.g.quaternion);
  if (still) { bend(B.Spine_1, _qa.setFromAxisAngle(_f, 0.022 * w)); bend(B.Spine_2, _qa.setFromAxisAngle(UPV, 0.03 * n1(T * 0.33, sd + 9) + L.cy * 0.1)); bend(B.Spine_3, _qa.setFromAxisAngle(_s, 0.02 * br).multiply(_qb.setFromAxisAngle(UPV, L.cy * 0.14)));
    for (const [n, q] of [['Shoulder_L', 1], ['Shoulder_R', -1]]) bend(B[n], _qa.setFromAxisAngle(_f, q * (0.022 * br + 0.012 * n1(T * 0.5, sd + q * 4)))); }
  // what the chest has turned already the neck and head need not
  const y = L.y - (still ? L.cy * 0.24 : 0), pt = L.p; bend(B.Neck, _qa.setFromAxisAngle(UPV, y * 0.36).multiply(_qb.setFromAxisAngle(_s, pt * 0.35))); _s.set(1, 0, 0).applyQuaternion(p.g.quaternion).applyAxisAngle(UPV, L.y); _f.set(0, 0, -1).applyQuaternion(p.g.quaternion).applyAxisAngle(UPV, L.y);
  bend(H, _qa.setFromAxisAngle(_s, pt * 0.65).multiply(_qb.setFromAxisAngle(UPV, y * 0.64))); if (Math.abs(L.r) > 0.002) bend(H, _qa.setFromAxisAngle(_f, L.r));
  if (p.dig && d < 9 && Q.name !== 'low') for (let q = 0; q < p.dig.length; q++) { const b = p.dig[q]; b.rotateX((p.perf ? 0.05 : 0.09) * n1(T * 0.8, sd + (q / 3 | 0) * 1.9 + (q % 3) * 0.3)); } }
// one of them turning to another for a beat, seldom, never two at once
function glances(dt) { if (!F.pl.some(p => p.perf)) { F.glance = null; return; } if (F.glance) { F.glance.t -= dt; if (F.glance.t <= 0) { F.glance = null; F.nextG = 14 + Math.random() * 22; } return; } F.nextG = (F.nextG === undefined ? 10 : F.nextG) - dt; if (F.nextG > 0) return; const i = Math.floor(Math.random() * 5), to = (i + (Math.random() < 0.5 ? 1 : 4)) % 5; F.glance = { i, to, t: 0.6 + Math.random() * 0.7 }; }

// ---------- what the option line says, and E
const asks = () => 'find the two halves of its instrument   ' + (F.got[0] + F.got[1]) + ' of 2';
// a nudge, once they have asked: where the nearest half still wanted lies (a mark on the compass and a line of words), and with both in hand, the way back to them
const WAYN = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
function wayTo() { if (F.st !== 'asked' || G.afloat) return null; let tx, tz, what; if (F.got[0] && F.got[1]) { const h = F.pl[4]; tx = h.x; tz = h.z; what = 'both halves in hand: the five are'; } else { let bd = 1e9; for (const h of F.halves) { if (F.got[h.k] || F.taken.includes(h.n)) continue; const d = Math.hypot(h.x - P.x, h.z - P.z); if (d < bd) { bd = d; tx = h.x; tz = h.z; what = HALF[h.k].name + ' lies'; } } if (bd > 1e8) return null; }
  const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz), b = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360; return { b, d, what, x: tx, z: tz, half: !(F.got[0] && F.got[1]) }; }
G.compassMark = () => { const w = wayTo(); return w ? w.b : null; };
G.wayHint = () => { const w = wayTo(); if (!w || w.d < 6) return ''; return w.what + ' ' + WAYN[Math.round(w.b / 45) % 8] + ', ' + String(Math.round(w.d / 5) * 5).padStart(3, '\u2007') + ' m'; };
function fieldOf(p) { const st = F.st; if (F.hook && F.hook.field) { const r = F.hook.field(p); if (r) return r; } if (st === 'waiting') return ['[E] stand before them']; if (st === 'asked') return p.i === 4 && F.got[0] && F.got[1] ? ['[E] give them', asks()] : [asks()];
  if (st === 'whole' || st === 'seated') return ['they play what is written on the computer by their fire']; return []; }
function use(p) { const st = F.st; if (F.hook && F.hook.use && F.hook.use(p)) return true; if (F.t < F.nextUse) return true; F.nextUse = F.t + 0.6;
  if (st === 'waiting') { const h = F.pl[4]; h.ct = 0; setClip(h, 'ask'); h.clip = 'ask'; F.st = 'asked'; emit('five', { type: 'asked' }); return true; }
  if (st === 'asked') { if (p.i !== 4 || !(F.got[0] && F.got[1])) return true; const h = F.pl[4]; setClip(h, 'assemble'); h.ct = 0; F.st = 'whole'; F.assembling = 1; holdHalves(h); return true; }
  if (st === 'whole' || st === 'seated') return true; return false; }
// the two halves in its hands while it puts them together; the whole instrument in its lap after
function holdHalves(h) { const a = model(HALF[0].model, HALF[0].size), b = model(HALF[1].model, HALF[1].size), grp = new THREE.Group(); grp.add(a, b); a.position.set(-0.12, 0.62, -0.4); a.rotation.set(-0.5, 0.4, 0); b.position.set(0.16, 0.6, -0.36); b.rotation.set(-0.4, -0.5, 0); for (const q of [a, b]) q.ready.then(() => { dress(q, 0.85); wear(q, true); }); if (h.g) h.g.add(grp); F.hold = grp; F.holdT = 0; }
function assembleFrame(dt) { if (!F.assembling) return; F.holdT = (F.holdT || 0) + dt; const k = sm(F.holdT / 3); if (F.hold && F.hold.children.length === 2) { const [a, b] = F.hold.children; a.position.set(-0.12 + 0.12 * k, 0.62 - 0.33 * k, -0.4 - 0.12 * k); a.rotation.set(-0.5 * (1 - k), 0.4 * (1 - k), 0); b.position.set(0.16 - 0.16 * k, 0.6 - 0.3 * k, -0.36 - 0.06 * k); b.rotation.set(-0.4 * (1 - k), -0.5 * (1 - k), 0); }
  if (F.holdT > 3.2) { F.assembling = 0; if (F.hold && F.hold.parent) F.hold.parent.remove(F.hold); F.hold = null; F.got = [1, 1]; F.whole = 1; harpWhole(); emit('assembled', { at: [F.pl[4].x, F.pl[4].z] }); } }
HOOKS.key.unshift(e => { if (e.code !== 'KeyE' || !G.started || G.panel || G.photo) return false; const t = G.target; if (!t) return false; if (t.five) return use(t.five); if (t.half && F.st === 'asked' && !F.got[t.half.k]) { take(t.half); return true; } return false; });
// what a hand would make of them: they do not sound in this chunk; whoever gives them voices listens for this
HOOKS.mouse.unshift(b => { const t = G.target; if (!t || !t.five || b !== 0) return false; emit('five', { type: 'touch', i: t.five.i, at: [t.pos.x, t.pos.y, t.pos.z] }); return true; });

// ---------- kept with the game
function plain() { return { v: 1, st: F.st, got: F.got.slice(), where: F.where, taken: F.taken.slice(), fire: F.fire, shy: F.shy, crossed: F.crossed || 0, left: F.left, leftFrom: F.leftFrom || null, pl: F.pl.map(p => [p.mode, +p.x.toFixed(2), +p.z.toFixed(2), +p.yaw.toFixed(3), p.fire || null]) }; }
function restore(s) { if (!s || !ORDER.includes(s.st)) return; F.st = s.st; F.got = (s.got || [0, 0]).slice(); F.where = s.where || null; F.taken = (s.taken || []).slice(); F.fire = s.fire || 'isle'; F.shy = s.shy === undefined ? null : s.shy; F.crossed = s.crossed || 0; F.left = s.left !== false; F.leftFrom = s.leftFrom || null; F.whole = F.got[0] && F.got[1] && ORDER.indexOf(F.st) >= 2 ? 1 : 0; F.perf = null;
  for (const h of F.halves) { if (F.taken.includes(h.n)) { if (h.o) removeObj(h.o); if (h.m) h.m.visible = false; } } if (F.whole && F.built) harpWhole();
  const pl = s.pl || []; F.pl.forEach((p, i) => { const q = pl[i] || ['sit', 0, 0, 0, F.fire], mode = q[0]; p.path = null; p.wait = 0; p.v = 0; p.perf = false; p.lift = 0; p.fix = [null, null];
    if (ORDER.indexOf(F.st) < 3) return sitAt(p, 'isle', placesOf('isle')[i], true); if (F.st === 'seated' || mode === 'sit' || mode === 'down' || mode === 'go') { const k = mode === 'sit' || mode === 'down' ? q[4] || F.fire : F.fire; return sitAt(p, k, placesOf(k)[i], true); }
    if (mode === 'boat' || mode === 'climb' || (mode === 'board' && G.afloat)) { p.mode = 'boat'; setClip(p, 'boat_sit'); return; } p.mode = 'line'; p.x = q[1]; p.z = q[2]; p.yaw = q[3]; setClip(p, 'stand_idle'); }); retrail();
  if (ORDER.indexOf(F.st) >= 3 || F.fire !== 'isle') { if (ORDER.indexOf(F.st) >= 3) { F.home = (F.home || 0) + 1; F.st = 'seated'; } F.fire = 'isle'; F.crossed = 0; F.shy = null; F.left = false; F.leftFrom = 'isle'; F.halt = false; F.pl.forEach((p, i) => { sitAt(p, 'isle', placesOf('isle')[i], true); p.fire = 'isle'; p.path = null; p.then = null; p.leave = null; }); } }
keep('five', plain, restore);

// ---------- made once: a group in the scene (the five go wherever the walker leads them, so they are no one place's part), and a part whose frame runs them
F.pl.forEach((p, i) => sitAt(p, 'isle', placesOf('isle')[i], true));
part({ name: 'five', at: [0, 500], r: 1500, build() { if (!F.root) { F.root = new THREE.Group(); F.root.name = 'the five'; scene.add(F.root); } }, frame(dt) { if (F.hook && F.hook.pre) F.hook.pre(dt); frame(dt); assembleFrame(dt); if (F.hook && F.hook.frame) F.hook.frame(dt); } });

// for the performance (and anyone else) to hang its own on: field(p) and use(p) asked first; frame(dt) after the five have moved
const hookOn = h => { F.hook = h; };
export { F as FIVE, plain as keptFive, restore as restoreFive, state, seatedAt, hands, reach, homes, on, rise, toFire, hookOn, instToWorld, worldToInst, twoBone, sitAt, placesOf, fire as fireOf, COMPA, ANCHOR, REST, WHO, INST, ORDER, allSpots, choose, setClip, wayTo };
