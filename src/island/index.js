// The seam between the country and the island. Everything across the water is a part: it is made the first time somebody comes near, lives while they are near, and is put
// away when they have been gone a while. Here too are the stand-ins for models that have not come yet, a bus on which the parts speak to each other without knowing each
// other, their fields in the kept game, how far a walker can go, and the piece of ground between the old edge of the land and the bottom of the sea.
import { roadDist, onPark } from './layout.js';
import * as THREE from 'three';
import { clone as cloneRigged } from 'three/addons/utils/SkeletonUtils.js';
import { Q } from '../core/quality.js';
import { cutShore, made } from '../world/shoreline.js';
import { SEA_Y, EDGE, ISLE, DOCKS, groundH, groundMix, region, depth, hillK } from '../world/land.js';
import { TW, terrain, hmap } from '../world/ground.js';
import { MODELS, CLIPS, SHARED, share, askModel, isIsle, wxOf } from '../world/assets.js';
import { objs, colliders, zones, eaves, walls, gone, removeObj } from '../world/things.js';
import { sstep, fbm } from '../core/util.js';
import { G, P } from '../game/state.js';
import { MORE } from '../game/save.js';

// wake and rest: how much further than its own r a part is woken and let sleep (the gap between them is so that it does not flicker); away: seconds asleep before its memory is given back
const S = { scene: null, wake: 150, rest: 220, away: 90, parts: [], making: null, t: 0, boat: null, builds: 0, awake: 0, skirt: null }, TAKEN = new Set(), said = new Set();
const once = (k, ...a) => { if (!said.has(k)) { said.add(k); console.warn(...a); } };

// ---------- the bus. An event nobody listens for is dropped; a listener that throws is named once and does not stop the others. on() gives back what takes the listener off again
const BUS = new Map();
function on(ev, fn) { if (!BUS.has(ev)) BUS.set(ev, []); BUS.get(ev).push(fn); return () => { const l = BUS.get(ev), i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); }; }
function emit(ev, data) { const l = BUS.get(ev); if (l) for (const fn of l.slice()) { try { fn(data); } catch (e) { if (!fn.bad) { fn.bad = 1; console.warn('island: a listener for ' + ev, e); } } } }

// ---------- the kept game. A field may be named before or after the game is brought back: what was kept for a part that is not made yet waits for it, and is kept again if it never comes
const KEEP = new Map(), HELD = {};
function keep(name, get, set) { KEEP.set(name, [get, set]); if (name in HELD) { const v = HELD[name]; delete HELD[name]; put(name, set, v); } }
const put = (name, set, v) => { try { set(v); } catch (e) { once('set ' + name, 'island: ' + name + ' could not be put back', e); } };
const plain = () => { const f = Object.assign({}, HELD); for (const [k, [get]] of KEEP) { try { const v = get(); if (v !== undefined) f[k] = v; } catch (e) { once('get ' + k, 'island: ' + k + ' could not be kept', e); } } return { f, gone: [...gone].filter(id => String(id).startsWith('isle:')) }; };
function restore(s) { if (!s) return; for (const id of s.gone || []) gone.add(id); for (const o of objs.slice()) if (gone.has(o.id)) removeObj(o); for (const k in s.f || {}) { const e = KEEP.get(k); if (e) put(k, e[1], s.f[k]); else HELD[k] = s.f[k]; } }

// ---------- where a walker can go
// setAfloat(true, boat): the walker's place is the boat's from now on. boat is any object with x, y and z that whoever rows it keeps true (y is where the feet are). Without one the walker stays where P is put.
const afloat = () => !!G.afloat;
function setAfloat(v, boat) { G.afloat = !!v; S.boat = v && boat ? boat : null; if (S.boat) ride(); }
const ride = () => { const b = S.boat; P.x = b.x; P.z = b.z; if (b.y !== undefined) { P.y = b.y; P.vy = 0; } };
const far = () => Math.hypot(P.x, P.z) > 420, WADE = 0.9, HALF = 1300, MZ = ISLE.z / 2, dry = { x: 0, z: 0, ok: 0 };
// On foot: no deeper than 0.9 m. Whoever steps deeper is moved up the slope of the bottom to where it is 0.9 m, so that going at the sea slantwise slides along it. Where there is no slope to follow
// (put down in the middle of the sea) they are taken back to where they last stood, or straight to the nearer land. Gives true when the walker is afloat, and then nothing on land can stop them
// DRY: [x0, z0, x1, z1] of decks that stand over water (a dock): on one of those the walker is on boards, not wading, and is let be
const DRY = [];
function bound(p) { if (S.free && S.free(p)) return false; if (G.afloat) { if (S.boat) ride(); return true; } for (const r of DRY) if (p.x > r[0] && p.x < r[2] && p.z > r[1] && p.z < r[3]) { dry.x = p.x; dry.z = p.z; dry.ok = 1; return false; } p.x = Math.min(HALF, Math.max(-HALF, p.x)); p.z = Math.min(MZ + HALF, Math.max(MZ - HALF, p.z));
  let d = depth(p.x, p.z); if (d > WADE) { const e = 0.3, x0 = p.x, z0 = p.z;
    for (let i = 0; i < 12 && Math.abs(d - WADE) > 0.002; i++) { const gx = (groundH(p.x + e, p.z) - groundH(p.x - e, p.z)) / (2 * e), gz = (groundH(p.x, p.z + e) - groundH(p.x, p.z - e)) / (2 * e), g = gx * gx + gz * gz; if (g < 1e-4) break; const k = (SEA_Y - groundH(p.x, p.z) - WADE) / g, l = Math.min(1, 1.5 / (Math.abs(k) * Math.sqrt(g))); p.x += gx * k * l; p.z += gz * k * l; d = depth(p.x, p.z); }
    if (d > WADE + 0.01) { if (dry.ok && Math.hypot(dry.x - x0, dry.z - z0) < 30) { p.x = dry.x; p.z = dry.z; } else { let ax = x0, az = z0, bx, bz; if (z0 > MZ) { bx = ISLE.x; bz = ISLE.z; } else { bx = Math.min(EDGE, Math.max(-EDGE, x0)); bz = Math.min(EDGE, Math.max(-EDGE, z0)); } for (let i = 0; i < 30; i++) { const mx = (ax + bx) / 2, mz = (az + bz) / 2; if (depth(mx, mz) > WADE) { ax = mx; az = mz; } else { bx = mx; bz = mz; } } p.x = bx; p.z = bz; } } }
  dry.x = p.x; dry.z = p.z; dry.ok = 1; return false; }

// ---------- models, and what stands for them until they come
// A stand-in is a plain grey box of the size the model should have with its name on every side, so that nobody could take it for the thing itself
const LABEL = new Map();
function label(name) { let m = LABEL.get(name); if (m) return m; const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#8a8d8c'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#5c5f5e'; g.lineWidth = 6; g.strokeRect(3, 3, 506, 122); let px = 64; do { g.font = '600 ' + px + 'px Consolas, "Courier New", monospace'; px -= 2; } while (g.measureText(name).width > 470 && px > 8); g.fillStyle = '#1d1f1f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 256, 66);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); LABEL.set(name, m); return m; }
function boxOf(name, [w, h, d]) { const geo = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), uv = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) { const [a, b] = dims[f], ru = Math.max(1, Math.round(a / b / 4)), rv = Math.max(1, Math.round(b * 4 / a)); for (let k = 0; k < 4; k++) uv.setXY(f * 4 + k, uv.getX(f * 4 + k) * ru, uv.getY(f * 4 + k) * rv); }
  const m = new THREE.Mesh(geo, label(name)); m.name = 'standin'; m.castShadow = Q.name !== 'low'; m.receiveShadow = true; return m; }
const copy = (src, wx) => { let sk = 0; src.traverse(c => { if (c.isSkinnedMesh) sk = 1; }); const m = sk ? cloneRigged(src) : src.clone(true); m.traverse(c => { if (c.isMesh) { c.castShadow = Q.name !== 'low'; c.receiveShadow = true; if (wx) c.material = wxOf(c.material); } }); return m; };
const find = (root, part) => { const n = THREE.PropertyBinding.sanitizeNodeName(part); let hit = root.getObjectByName(n); if (!hit) root.traverse(c => { if (!hit && c.userData && c.userData.name === part) hit = c; }); return hit; }, _bx = new THREE.Box3(), HOLD = new Set();
// put on the ground at the middle of its holder, where the box stands
const seat = m => { m.updateMatrixWorld(true); _bx.setFromObject(m); m.position.x -= (_bx.min.x + _bx.max.x) / 2; m.position.z -= (_bx.min.z + _bx.max.z) / 2; m.position.y -= _bx.min.y; return m; };
// A made model is used as it was made: its own size and its own origin (each was checked against its brief when it came in: docs/island/models-in.md). The size asked for is only the stand-in box's.
// model('mailbox', [w, h, d]): a group standing on its own origin, holding made_mailbox.glb, or the labelled box until that is loaded (or for ever, if there is none). It is fetched when first asked for.
// The group itself never changes, so place it at once. group.made: is the real one in; group.ready: a promise of the same; group.clips: its movements. o.wx: it stands in the weather.
// A copy made with clone() does not learn that the model has come: ask for another instead.
function model(name, size, o) { size = size || [1, 1, 1]; o = o || {}; const g = new THREE.Group(); g.name = name; g.model = name; g.size = size; g.made = false; g.clips = []; g.nodes = []; HOLD.add(g); const src = MODELS['made_' + name];
  if (src) { fit(g, src, o); g.ready = Promise.resolve(true); return g; } g.box = boxOf(name, size); g.add(g.box); g.ready = askModel(name).then(s => { if (s && HOLD.has(g)) fit(g, s, o); return g.made; }); return g; }
function fit(g, src, o) { const m = copy(src, o.wx); m.position.set(0, 0, 0); m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()).toArray(), k = g.size.map((v, i) => b[i] > 1e-4 ? v / b[i] : 1); const w = new THREE.Group();
  void k;
  w.add(m); if (g.box) { g.remove(g.box); g.box.geometry.dispose(); g.box = null; } g.add(w); g.made = true; g.clips = CLIPS['made_' + g.model] || []; for (const n of g.nodes) hinge(g, n); }
// node(model, 'door'): the named part of a model already standing, as a group to be turned or moved about its hinge. At rest it is at 0, 0, 0, whatever way the model was made, and it is the same group before and after the model comes.
// node('water_stakes', 'reed_island', [w, h, d]): one thing out of a set, on its own, standing on its origin like a model.
function node(from, part, size) { if (typeof from !== 'string') { const had = from.nodes.find(n => n.part === part); if (had) return had.g; const n = { part, g: new THREE.Group(), rest: new THREE.Group() }; n.g.name = part + '_moves'; n.rest.add(n.g); from.nodes.push(n); hinge(from, n); return n.g; }
  size = size || [0.6, 0.6, 0.6]; const g = new THREE.Group(); g.name = part; g.model = from; g.size = size; g.made = false; g.clips = []; g.nodes = []; HOLD.add(g);
  const take = src => { const n = find(src, part); if (!n) { missing(from, part); return false; } n.updateWorldMatrix(true, false); const m = copy(n), w = new THREE.Group(); n.matrixWorld.decompose(m.position, m.quaternion, m.scale); w.add(m); if (g.box) { g.remove(g.box); g.box.geometry.dispose(); g.box = null; } g.add(seat(w)); g.made = true; return true; };
  const src = MODELS['made_' + from]; if (!src || !take(src)) { g.box = boxOf(part, size); g.add(g.box); } g.ready = src ? Promise.resolve(g.made) : askModel(from).then(s => !!s && HOLD.has(g) && take(s)); return g; }
const missing = (name, part) => { const k = 'part ' + name + part; if (!said.has(k)) { said.add(k); console.log('island: ' + name + ' has no part named ' + part); } };
// a stand-in's parts are small boxes where their names say they would be: left and right (left is -x), front (-z) and back, top; the rest are set round its sides
const HASH = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 997; return h / 997; };
function guess([w, h, d], part) { const a = HASH(part) * 6.283; let x = 0.4 * w * Math.cos(a), y = 0.45 * h, z = 0.4 * d * Math.sin(a); if (/left/.test(part)) { x = -w / 2; z = 0; } if (/right/.test(part)) { x = w / 2; z = 0; } if (/front|door|bow/.test(part)) { z = -d / 2; if (!/left|right/.test(part)) x = 0; } if (/back|rear|stern/.test(part)) { z = d / 2; if (!/left|right/.test(part)) x = 0; } if (/top|lid|roof|head/.test(part)) { y = h; if (!/left|right|front|back/.test(part)) x = z = 0; } return [x, y, z]; }
function hinge(g, n) { const real = g.made && find(g, n.part); if (real) { if (n.box) { n.g.remove(n.box); n.box.geometry.dispose(); n.box = null; } n.rest.position.copy(real.position); n.rest.quaternion.copy(real.quaternion); n.rest.scale.copy(real.scale); real.parent.add(n.rest); real.position.set(0, 0, 0); real.quaternion.identity(); real.scale.set(1, 1, 1); n.g.add(real); return; }
  if (g.made) missing(g.model, n.part); if (n.rest.parent) return; const s = Math.min(1, Math.max(0.05, 0.18 * Math.max(...g.size))); n.rest.position.set(...guess(g.size, n.part)); n.box = boxOf(n.part, [s, s, s]); n.box.position.y = -s / 2; n.g.add(n.box); g.add(n.rest); }

// flock('streetlight_sodium', [{ x, y, z, yaw, lean, s }, ...], { wx, omit: /lamp_head/, part: 'mailbox_red' }): many of one model drawn as one thing a mesh (not one thing a copy), for what stands about in
// numbers and never moves: poles, shut houses, mailboxes. part: only that part of a set, stood on its own origin. omit: meshes whose node's name matches are left out. Until the model comes, labelled boxes.
const _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _e4 = new THREE.Euler(), _p4 = new THREE.Vector3(), _s4 = new THREE.Vector3(), _l4 = new THREE.Matrix4();
function flock(name, list, o) { o = o || {}; const g = new THREE.Group(); g.name = 'flock ' + name + (o.part ? ' ' + o.part : ''); g.model = name; g.made = false; HOLD.add(g); const size = o.size || [1, 1, 1], mats = list.map(t => { _e4.set(0, t.yaw || 0, t.lean || 0, 'YXZ'); _q4.setFromEuler(_e4); _p4.set(t.x, t.y, t.z); _s4.setScalar(t.s || 1); return new THREE.Matrix4().compose(_p4, _q4, _s4); });
  const put = (geo, mat, local) => { const im = new THREE.InstancedMesh(geo, mat, mats.length); for (let i = 0; i < mats.length; i++) { _m4.multiplyMatrices(mats[i], local); im.setMatrixAt(i, _m4); } im.instanceMatrix.needsUpdate = true; im.castShadow = Q.name !== 'low'; im.receiveShadow = true; im.frustumCulled = false; g.add(im); return im; };
  const box = () => { const b = boxOf(o.part || name, size); g.box = put(b.geometry, b.material, _l4.identity()); };
  const take = src => { let root = src; src.updateMatrixWorld(true); const inv = new THREE.Matrix4(); if (o.part) { root = find(src, o.part); if (!root) { missing(name, o.part); return false; } root.updateWorldMatrix(true, true); const bx = new THREE.Box3().setFromObject(root); inv.makeTranslation(-(bx.min.x + bx.max.x) / 2, -bx.min.y, -(bx.min.z + bx.max.z) / 2); } else inv.copy(src.matrixWorld).invert();
    if (g.box) { g.remove(g.box); g.box.dispose(); g.box = null; } let n = 0; root.traverse(c => { if (!c.isMesh) return; if (o.omit) { for (let q = c; q && q !== root.parent; q = q.parent) if (o.omit.test(q.name) || (q.userData && q.userData.name && o.omit.test(q.userData.name))) return; } _l4.multiplyMatrices(inv, c.matrixWorld); const ms = Array.isArray(c.material) ? c.material : [c.material]; if (ms.length === 1) { put(c.geometry, o.wx ? wxOf(ms[0]) : ms[0], _l4.clone()); n++; } else { put(c.geometry, ms.map(m => o.wx ? wxOf(m) : m), _l4.clone()); n++; } }); g.made = n > 0; return g.made; };
  const src = MODELS['made_' + name]; if (!src || !take(src)) box(); g.ready = src ? Promise.resolve(g.made) : askModel(name).then(s => !!s && HOLD.has(g) && take(s)); return g; }

// ---------- parts
// part({ name, at: [x, z], r, build(group), frame(dt, t), wake(), sleep() }). Everything goes under group, in the world's own coordinates. build may be async: it is waited for without holding up the picture
// (await rest() now and then in a long one), and the part is shown and its wake() called when it is done. What build adds to the world's lists (addObj, colliders, zones, eaves, walls) is the part's and goes
// with it when it is put away, so add those in build and not later. stand: 1 marks a stand-in, which goes the moment another part claims its name (TAKEN.add(name)).
// The things of a part are given names that are the same each time it is made, so one that was taken stays taken.
function part(d) { const had = S.parts.find(p => p.name === d.name); if (had) { once('twice ' + d.name, 'island: there is already a part named ' + d.name); return had; } const p = Object.assign({ r: 50, at: [0, 0] }, d, { group: new THREE.Group(), state: 'none', awake: false, since: 0, mine: null }); p.def = d; p.group.name = 'isle ' + d.name; p.group.visible = false; if (S.scene) S.scene.add(p.group); S.parts.push(p); return p; }
const call = (p, what, ...a) => { const f = p.def[what]; if (!f) return; try { return f.apply(p.def, a); } catch (e) { once(p.name + what, 'island: ' + p.name + ' ' + what, e); } };
// a part may say it is wanted though the walker is far from it (def.near: the place under the north water is made while they stand at the shore that leads to it)
const distTo = p => { if (p.def.near && p.def.near()) return 0; const w = S.boat || P; return Math.hypot(w.x - p.at[0], w.z - p.at[1]) - p.r; };
// give way to the picture: resolves in the next few milliseconds, but only if this much time has been used since it last did
// While the picture is black (the crossing under the north water) nearly all of the time is given to the making: nobody sees the frames; and somebody on the way down to that water gets more of it than elsewhere. rest.share says how many milliseconds at a time.
// (Where frames are long, the share grows with them, to a third of a frame: five milliseconds in every three hundred would leave a slow machine looking at an empty street for minutes.)
let took = 0, bite = 5; const rest = (ms = 5) => { const n = performance.now(); if (n - took < Math.max(ms, bite, rest.share ? rest.share() : 0)) return null; return new Promise(r => setTimeout(() => { took = performance.now(); bite += (Math.min(90, (took - n) * 0.33) - bite) * 0.3; r(); }, 0)); };
const LISTS = { objs, colliders, zones, eaves, walls }, under = (o, g) => { for (; o; o = o.parent) if (o === g) return true; return false; };
const midOf = c => Array.isArray(c) ? [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2] : c.pos ? [c.pos.x, c.pos.z] : c.x0 !== undefined ? [(c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2] : [c.x, c.z];
async function build(p) { const was = {}; for (const k in LISTS) was[k] = new Set(LISTS[k]); p.state = 'making'; S.making = p; S.builds++; took = performance.now(); let slow = false;
  try { const r = p.def.build && p.def.build(p.group); if (r && r.then) { slow = true; await r; } } catch (e) { once(p.name + 'build', 'island: ' + p.name + ' could not be made', e); }
  // while a slow one was being made the player may have thrown or set something down: that is theirs, not the part's
  const ours = c => { if (!slow || (c.mesh && under(c.mesh, p.group))) return true; if (c.dyn) return false; const [x, z] = midOf(c); return Math.hypot(x - p.at[0], z - p.at[1]) < p.r + 30; };
  p.mine = {}; for (const k in LISTS) p.mine[k] = LISTS[k].filter(c => !was[k].has(c) && ours(c)); p.mine.objs.forEach((o, i) => { if (/^o\d+$/.test(o.id)) o.id = 'isle:' + p.name + ':' + i; if (gone.has(o.id)) removeObj(o); });
  // its programs are made ready before it is shown, so that the first sight of it does not stop the picture. (After what is its own has been counted: nothing made by
  // anybody else while this waits may be taken for the part's)
  if (S.warm) try { await S.warm(p.group); } catch (e) { /* shown anyway */ }
  p.state = 'made'; p.since = S.t; if (S.making === p) S.making = null; }
const wake = p => { p.awake = true; p.group.visible = true; call(p, 'wake'); }, sleep = p => { p.awake = false; p.group.visible = false; p.since = S.t; call(p, 'sleep'); };
const texsOf = m => { const l = (m.extra || []).slice(); for (const k in m) if (m[k] && m[k].isTexture) l.push(m[k]); for (const k in m.uniforms || {}) { const v = m.uniforms[k].value; if (v && v.isTexture) l.push(v); } return l; };
// Its memory given back: every shape, material and picture under the group that is not shared with the rest of the world. A picture hidden from three in onBeforeCompile is found if it is listed in material.extra.
// Models that only the island uses go too once no other part has them out; they stay in ordinary memory, so having them back costs no loading.
function putAway(p) { const names = new Set(), free = x => { if (x && x.dispose && !SHARED.has(x) && !(x.isTexture && x.source && x.source.letGo)) x.dispose(); }; p.group.traverse(c => { if (HOLD.has(c)) { HOLD.delete(c); names.add(c.model); } if (c.geometry) free(c.geometry); for (const m of c.material ? [].concat(c.material) : []) if (!SHARED.has(m)) { texsOf(m).forEach(free); m.dispose(); } if (c.isInstancedMesh) c.dispose(); if (c.isSkinnedMesh && c.skeleton) c.skeleton.dispose(); if (c.isLight && c.dispose) c.dispose(); });
  const still = new Set([...HOLD].map(h => h.model)); for (const n of names) if (!still.has(n) && isIsle(n) && MODELS['made_' + n]) MODELS['made_' + n].traverse(c => { if (c.geometry) c.geometry.dispose(); for (const m of c.material ? [].concat(c.material) : []) { texsOf(m).forEach(t => { if (!(t.source && t.source.letGo)) t.dispose(); }); m.dispose(); } });
  for (const k in LISTS) { const l = LISTS[k], out = new Set(p.mine ? p.mine[k] : []); for (let i = l.length - 1; i >= 0; i--) if (out.has(l[i]) || (l[i].mesh && under(l[i].mesh, p.group))) l.splice(i, 1); } p.mine = null; p.group.clear(); p.state = 'none'; }

function frame(dt, t) { S.t = t; let next = null, nd = 1e9, n = 0; const first = G.jumpTo ? p => p.r * 1.5 : () => 0;   // gone straight to by the watch: the smallest thing he stands in is made first (the cave, the building), then what is round it (distTo is less the deeper he is inside, so a big place would always win)
  for (const p of S.parts) { const d = distTo(p), no = p.stand && TAKEN.has(p.name); if (p.awake && (no || d > S.rest)) sleep(p); if (p.state === 'made' && !p.awake) { if (!no && d <= S.wake) wake(p); else if (no || t - p.since > S.away || (d > S.rest + 220 && t - p.since > 10)) { if (!(G.numb && !Q.phone && /^north/.test(p.name))) putAway(p); } /* the Pale is kept for whoever is in the wood behind it: they come back the same way */ } if (p.state === 'none' && !no && d <= S.wake && d + first(p) < nd) { nd = d + first(p); next = p; } if (p.awake) { n++; call(p, 'frame', dt, t); } }
  S.awake = n; if (next && !S.making) { build(next); if (next.state === 'made') wake(next); }
  if (S.skirt) for (const m of S.skirt.children) { const [a, b] = m.userData.side; m.visible = TW / 2 - (P.x * a + P.z * b) < 200 && Math.max(Math.abs(P.x), Math.abs(P.z)) < 640; }
  // the boat has been rowed by now: the eye goes where it is in this same picture, and nobody aboard walks, jumps or wades
  if (G.afloat) { if (S.boat) ride(); P.speed = 0; P.vy = 0; G.wading = 0; } }

// ---------- the ground past the old edge
// The mainland's own ground material over another piece of land: the same scans, the same puddles and snow, with a map of its own of what lies where, W metres across round (cx, cz)
async function groundMat(cx, cz, W, N, skip, wait) { const d = new Uint8Array(N * N * 4), tx = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); for (let j = 0; j < N; j++) { for (let i = 0; i < N; i++) { const x = cx + ((i + 0.5) / N - 0.5) * W, z = cz + ((j + 0.5) / N - 0.5) * W; if (skip && skip(x, z)) continue; const m = groundMix(x, z), k = (j * N + i) * 4; d[k] = m.mud * 255; d[k + 1] = m.leaves * 255; d[k + 2] = m.gravel * 255; d[k + 3] = m.pool * 255; } if (wait) await rest(10); }
  return matOver(tx, cx, cz, W); }
function matOver(tx, cx, cz, W) { tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true; const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), at = 'texture2D(splat,vWp.xz/' + TW.toFixed(1) + '+.5)'; m.extra = [tx];
  m.onBeforeCompile = (sh, r) => { terrain.material.onBeforeCompile(sh, r); sh.uniforms.splat = { value: tx }; sh.uniforms.spAt = { value: new THREE.Vector3(cx, cz, W) }; if (!sh.fragmentShader.includes(at)) once('splat', 'island: the ground material has changed and the shore cannot find its map'); sh.fragmentShader = 'uniform vec3 spAt;\n' + sh.fragmentShader.replace(at, 'texture2D(splat,(vWp.xz-spAt.xy)/spAt.z+.5)'); }; m.customProgramCacheKey = () => 'isle-ground'; return m; }
// the slope of the land as the terrain's own mesh would have it: across one of its cells
const CELL = TW / terrain.geometry.parameters.widthSegments, normalAt = (x, z, out) => out.set(groundH(x - CELL, z) - groundH(x + CELL, z), 2 * CELL, groundH(x, z - CELL) - groundH(x, z + CELL)).normalize();
// The terrain is a square 560 m across and stops 25 m past the old limit, part way down the shore. The skirt is sixteen pieces, four to a side, that take it from there to the bottom of the sea,
// each drawn only when the walker is within 200 m of its side: from further in it is behind the land and in the fog, and drawing it cost the mainland's frames. Its first row is the terrain's last,
// point for point: the same places, heights and slopes, so there is nothing to see where they meet. Further out the rows are wider apart, for they are under water.
async function skirt() { const n = terrain.geometry.parameters.widthSegments, half = TW / 2, OUT = [0, 1, 2, 3, 4.2, 5.6, 7.5, 10, 13, 17, 22, 27].map(k => half + k * CELL), W = OUT[OUT.length - 1] * 2 + 4, N = 384, v = new THREE.Vector3(), g = new THREE.Group(), d = new Uint8Array(N * N * 4), tx = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  for (let j = 0; j < N; j++) { if (j % 8 === 7) await rest(4); for (let i = 0; i < N; i++) { const x = ((i + 0.5) / N - 0.5) * W, z = ((j + 0.5) / N - 0.5) * W, a = Math.max(Math.abs(x), Math.abs(z)), k = (j * N + i) * 4; if (a < half - 4) continue; if (a > half + 40) { d[k] = 200; d[k + 2] = 40; d[k + 3] = 200; continue; } const m = groundMix(x, z); d[k] = m.mud * 255; d[k + 1] = m.leaves * 255; d[k + 2] = m.gravel * 255; d[k + 3] = m.pool * 255; } }
  const mat = matOver(tx, 0, 0, W);
  { const p = terrain.geometry.attributes.position, q = terrain.geometry.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (Math.abs(x) < half - 0.01 && Math.abs(z) < half - 0.01) continue; normalAt(x, z, v); q.setXYZ(i, v.x, v.y, v.z); } q.needsUpdate = true; }
  const CUT = Q.name === 'low' ? 3 : 5, lay = (geo, mt, side) => { const m = new THREE.Mesh(geo, mt); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.side = side; m.name = 'shore edge'; g.add(m); };
  const Q4 = n / 4; for (let s = 0; s < 16; s++) { const side = s >> 2, q0 = (s & 3) * Q4, m4 = Q4 + 1, pos = [], nor = [], uv = [], ix = [], c = [1, 0, -1, 0][side], e = [0, 1, 0, -1][side]; OUT.forEach((R, r) => { for (let i = q0; i <= q0 + Q4; i++) { const a = (i / n * 2 - 1) * R, x = a * c + R * e, z = -R * c + a * e; pos.push(x, groundH(x, z), z); normalAt(x, z, v); nor.push(v.x, v.y, v.z); uv.push(x / TW, z / TW); if (r && i < q0 + Q4) { const o = r * m4 + i - q0, b = o - m4; ix.push(b, b + 1, o, o, b + 1, o + 1); } } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.side = [e, -c]; g.add(m); await rest(4);
    for (const o of await cutShore(geo, CUT, () => 0, rest)) lay(made(o), mat, [e, -c]); }
  // and the terrain's own part of the water's edge, in four heaps, one to a side
  const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]]; (await cutShore(terrain.geometry, CUT, (x, z) => Math.abs(x) > Math.abs(z) ? (x > 0 ? 0 : 1) : z > 0 ? 2 : 3, rest)).forEach((o, i) => lay(made(o), terrain.material, SIDES[i]));
  g.name = 'shore'; S.scene.add(g); return g; }
// What grows, and where a drop is seen to land, is read from a map that stops with the terrain and is stretched past its edge. The growth thins out toward that last row, unevenly, and there is none on it, or it would hang in the air further out; nor is there any in the sea
async function bareEdge() { const im = hmap.image, n = im.width, d = im.data; for (let j = 0; j < n; j++) { if (j % 16 === 15) await rest(4); for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * TW, z = (j / (n - 1) - 0.5) * TW; const a = Math.max(Math.abs(x), Math.abs(z)), k = (j * n + i) * 4; if (a <= EDGE) continue; const f = i > 0 && j > 0 && i < n - 1 && j < n - 1 && region(x, z) === 'main' ? sstep(0.2, 1.2, groundH(x, z) - SEA_Y) * (1 - sstep(EDGE + 3, TW / 2 - 2, a + 7 * (fbm(x * 0.12, z * 0.12, 3) - 0.44))) : 0; for (const c of [1, 3]) d[k + c] = THREE.DataUtils.toHalfFloat(THREE.DataUtils.fromHalfFloat(d[k + c]) * f); } } hmap.needsUpdate = true; }

// the shore is made a slice at a time after the page is up, so that nothing waits for it: it is too far from camp to be seen before it is done. initMs: what it held the page up for at once
function init(scene) { S.scene = scene; const t0 = performance.now(); scene.traverse(c => { if (c.geometry) share(c.geometry); if (c.material) [].concat(c.material).forEach(share); }); for (const p of S.parts) scene.add(p.group); MORE.island = [plain, restore]; S.initMs = performance.now() - t0; S.shore = (async () => { await bareEdge(); S.skirt = await skirt(); S.shoreMs = performance.now() - t0; })(); }

// the island's ground, kept: the verges of its streets are made of it too
let IGM = null; const isleMat = () => IGM || (IGM = groundMat(ISLE.x, ISLE.z, 680, 256, null, 1));
// On the hills the ground is drawn four times finer each way (twice on low): five metres to a cell cannot carry a gully. The coarse cells there are taken out and fine ones put in their place; where a fine
// cell meets a coarse one its edge keeps to the coarse one's straight line (seam: this vertex lies between those two), or there would be slits
const fineAt = (x, z, v, k) => { if (k <= 0) return normalAt(x, z, v); const e = 0.9, f = Math.min(1, k * 3); normalAt(x, z, v); const y = v.y, ax = v.x, az = v.z; v.set(groundH(x - e, z) - groundH(x + e, z), 2 * e, groundH(x, z - e) - groundH(x, z + e)).normalize(); return v.set(ax + (v.x - ax) * f, y + (v.y - y) * f, az + (v.z - az) * f).normalize(); };
function hilled(geo, W, n) { const D = Q.name === 'low' ? 2 : 4, c = W / n, ix = geo.index.array, fine = new Uint8Array(n * n), at = (i, j) => hillK(ISLE.x - W / 2 + i * c, ISLE.z - W / 2 + j * c); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let k = 0; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) k = Math.max(k, at(i + a, j + b)); fine[j * n + i] = k > 0 ? 1 : 0; }
  // and along the water's edge, or the beach met the sea in straight cuts of five metres and more
  { const H = new Float32Array((n + 1) * (n + 1)).fill(-99); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = i * c - W / 2, z = j * c - W / 2; if (Math.abs(Math.hypot(x, z) - ISLE.r) < 95) H[j * (n + 1) + i] = groundH(ISLE.x + x, ISLE.z + z) - SEA_Y; } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, q = [H[a], H[a + 1], H[a + n + 1], H[a + n + 2]], lo = Math.min(...q), hi = Math.max(...q); if (lo > -90 && lo < 0.5 && hi > -0.5) fine[j * n + i] = 1; } }
  const keepIx = [], P = Array.from(geo.attributes.position.array), id = new Map(), seam = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (!fine[j * n + i]) for (let q = 0; q < 6; q++) keepIx.push(ix[(j * n + i) * 6 + q]);
  const isF = (i, j) => i >= 0 && j >= 0 && i < n && j < n && fine[j * n + i], vert = (I, J) => { if (I % D === 0 && J % D === 0) return (J / D) * (n + 1) + I / D; const k = J * (n * D + 1) + I; let v = id.get(k); if (v === undefined) { v = P.length / 3; P.push(-W / 2 + I * c / D, 0, -W / 2 + J * c / D); id.set(k, v); const ci = Math.floor(I / D), cj = Math.floor(J / D); if (I % D === 0 && !(isF(ci - 1, cj) && isF(ci, cj))) seam.push([v, cj * (n + 1) + ci, (cj + 1) * (n + 1) + ci, (J % D) / D]); else if (J % D === 0 && !(isF(ci, cj - 1) && isF(ci, cj))) seam.push([v, cj * (n + 1) + ci, cj * (n + 1) + ci + 1, (I % D) / D]); } return v; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (fine[j * n + i]) for (let b = 0; b < D; b++) for (let a = 0; a < D; a++) { const I = i * D + a, J = j * D + b, v0 = vert(I, J), v1 = vert(I, J + 1), v2 = vert(I + 1, J + 1), v3 = vert(I + 1, J); keepIx.push(v0, v1, v3, v1, v2, v3); }
  const g = new THREE.BufferGeometry(), N = P.length / 3, uv = new Float32Array(N * 2); for (let i = 0; i < N; i++) { uv[i * 2] = P[i * 3] / W + 0.5; uv[i * 2 + 1] = 0.5 - P[i * 3 + 2] / W; } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(keepIx); g.userData.seam = seam; geo.dispose(); return g; }
// a plain ground in the island's shape, so that there is something to stand on until the streets are laid (they claim it: TAKEN.add('isle-ground'))
part({ name: 'isle-ground', at: [ISLE.x, ISLE.z], r: ISLE.r, stand: 1, async build(g) { const W = 680, n = 136, geo = hilled(new THREE.PlaneGeometry(W, W, n, n).rotateX(-Math.PI / 2), W, n), p = geo.attributes.position, q = geo.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const x = p.getX(i) + ISLE.x, z = p.getZ(i) + ISLE.z; p.setY(i, groundH(x, z) - (roadDist(x, z).d < 0.4 || onPark(x, z) ? 0.24 : 0)); fineAt(x, z, v, hillK(x, z)); q.setXYZ(i, v.x, v.y, v.z); if (!(i % 32)) await rest(10); } for (const [i, a, b, t] of geo.userData.seam) { p.setY(i, p.getY(a) * (1 - t) + p.getY(b) * t); } delete geo.userData.seam; geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, await isleMat()); m.position.set(ISLE.x, 0, ISLE.z); m.receiveShadow = true; g.add(m); } });

const warmed = g => S.warm ? Promise.resolve(S.warm(g)).catch(() => {}) : Promise.resolve(), setWarm = f => { S.warm = f; }, setFree = f => { const q = S.free; S.free = q ? p => q(p) || f(p) : f; };
export { setWarm, warmed, setFree, init, frame, part, model, node, flock, keep, afloat, setAfloat, on, emit, bound, far, rest, groundMat, isleMat, normalAt, TAKEN, DRY, DOCKS, S as SEAM };
