// Stones: picked up, weighed in the hand, thrown. What a stone hits is struck by it, each bounce sounds, a flat one skips on water.
// A stone can carry a take (the recorder presses it in) or stand for an instrument; such stones are what the outdoor sequencers are made of.
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { scene, camera, MAT3 } from '../world/gfx.js';
import { SITES, POND_Y, groundH, groundKind } from '../world/land.js';
import { objs, addObj, removeObj, colliders, walls } from '../world/things.js';
import { A, post } from '../core/audio.js';
import { G, P, eye, bag, insts, say, rel } from './state.js';
import { R as REC, fileById, floorAt, zoneAt } from './recorder.js';
import { sd, playInst, postEvent, touch } from './hands.js';
import { wx } from './weather.js';
import { deer } from './beings.js';
import { skipOrSink, dice } from './seqcore.js';

// ---------- the engine's clock, as near as the page can know it. Sequencers think in this time and ask a little ahead.
let lastNow = 0; const LEAD = 0.13;
function now() { const v = A.viz; if (!A.ready || v.t === undefined) return lastNow; const t = v.t + Math.min(0.25, (performance.now() - (A.vizAt || performance.now())) / 1000); if (t > lastNow) lastNow = t; return lastNow; }
const at = (t, m) => post({ type: 'at', t, m });

// ---------- a stone
let sid = 1; const rnd = dice(771);
function newStone(size, flat) { return { name: flat > 0.5 ? 'flat stone' : 'stone', mat: 'stone', size, role: 'bar', uid: 'st' + (sid++), stone: 1, flat: flat || 0, take: null, a: 0, inst: null, crack: 0, lifts: 0 }; }
const label = s => (s.crack ? 'cracked ' : '') + s.name + (s.take != null && fileById(s.take) ? ' · ' + fileById(s.take).name : s.inst ? ' · ' + ((insts.find(I => I.id === s.inst) || {}).name || 'an instrument') : '');
const wetAt = (x, z) => wx.rain > 0.35 && !(zoneAt(x, z) || {}).indoor;
// what a stone says when something sets it off: its take from where it lies, its instrument, or just itself
function voice(s, p, vel, wet) { const g = clamp(0.3 + s.size * 1.5, 0.3, 1.5) * (vel === undefined ? 1 : vel); if (s.take != null && fileById(s.take)) return { type: 'shot', id: s.take, p, g, lp: wet ? 1500 : 0, crack: s.crack ? 1 : 0, a: s.a || 0, dur: 4 };
  { const I = s.inst && insts.find(I => I.id === s.inst); if (I && I.rig) return G.rigMsg(I, clamp(g * 0.6, 0.1, 1)); } if (s.inst && insts.find(I => I.id === s.inst)) return { type: 'play', id: s.inst, vel: clamp(g * 0.6, 0.1, 1) }; return { type: 'strike', key: 'k' + s.uid, d: { mat: 'stone', size: s.size, ring: s.crack ? 0.15 : 0.8, p }, vel: 0.45 * g, hard: wet ? 0.45 : 0.9 }; }
// the mark a take leaves on a stone: a few scratches, different for each take
const marks = new Map();
function markTex(key) { if (marks.has(key)) return marks.get(key); const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = dice(typeof key === 'number' ? key * 7919 + 13 : [...String(key)].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7)); x.strokeStyle = typeof key === 'number' ? '#e8c27a' : '#b9d3c4'; x.lineWidth = 5; x.lineCap = 'round';
  for (let i = 0; i < 4; i++) { x.beginPath(); const a = r() * 6.28, d = 8 + r() * 14, cx = 32 + (r() - 0.5) * 22, cy = 32 + (r() - 0.5) * 22; if (r() < 0.35) x.arc(cx, cy, 5 + r() * 9, a, a + 2 + r() * 3); else { x.moveTo(cx - Math.cos(a) * d, cy - Math.sin(a) * d); x.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; marks.set(key, t); return t; }
const crackMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0a });
function stoneMesh(s) { const g = new THREE.Group(), r = s.size * 0.2 + 0.035, m = new THREE.Mesh(G.rockGeo ? G.rockGeo(r, s.size * 97 + (s.flat || 0) * 13) : new THREE.DodecahedronGeometry(r, 1), MAT3.stone); m.scale.set(1, s.flat > 0.5 ? 0.32 : 0.7, 0.85); m.castShadow = true; g.add(m); g.userData.r = r; g.userData.body = m;
  const key = s.take != null ? s.take : s.inst; if (key != null) { const d = new THREE.Mesh(new THREE.CircleGeometry(r * 0.75, 12), new THREE.MeshBasicMaterial({ map: markTex(key), transparent: true, depthWrite: false })); d.rotation.x = -Math.PI / 2; d.position.y = r * (s.flat > 0.5 ? 0.33 : 0.71); g.add(d); }
  if (s.crack) { const k = new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, r * 0.05, r * 0.06), crackMat); k.position.y = r * (s.flat > 0.5 ? 0.31 : 0.68); k.rotation.y = 0.7; g.add(k); } return g; }

// ---------- stones lying in the world. where: 'ground', or the name of what holds it (a line, the rill, a web, the mycelium); x is whatever that holder needs to know
const lying = new Map(), HOOK = { settle: null, lift: null, fly: null, tap: null };
function layStone(s, x, y, z, where, extra) { const g = stoneMesh(s); g.position.set(x, y + g.userData.r * (s.flat > 0.5 ? 0.3 : 0.6), z); g.rotation.y = rnd() * 6; scene.add(g);
  const o = addObj({ name: label(s), mat: 'stone', size: s.size, mesh: g.userData.body, pos: new THREE.Vector3(x, y + 0.08, z), r: 0.3, dyn: 1, stoneItem: s, where: where || 'ground', hx: extra, verbs: 's', lookDown: 1, d: { ring: 2 }, field: () => ['[LMB] sound it', '[F] pick it up'] }); o.grp = g; lying.set(s.uid, o); return o; }
function liftStone(o) { const s = o.stoneItem; if (HOOK.lift) HOOK.lift(o); scene.remove(o.grp); lying.delete(s.uid); removeObj(o); return s; }
function refresh(s) { const o = lying.get(s.uid); if (o) { const p = o.grp.position.clone(), ry = o.grp.rotation.y; scene.remove(o.grp); o.grp = stoneMesh(s); o.grp.position.copy(p); o.grp.rotation.y = ry; scene.add(o.grp); o.mesh = o.grp.userData.body; o.name = label(s); } if (G.hand === s) showHand(); }
// more stones than the ten on the forest floor: round the camp, down the paths, flat ones on the pond shore
(function scatter() { const r = dice(4242); for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = 5 + r() * 22, x = SITES.camp[0] + Math.cos(a) * d, z = SITES.camp[1] + Math.sin(a) * d; if (Math.hypot(x, z) < 4.6) continue; layStone(newStone(0.14 + r() * 0.3, r() < 0.25 ? 1 : 0), x, groundH(x, z), z); }
  for (let i = 0; i < 14; i++) { const a = r() * 6.283, d = SITES.pond[2] * (0.8 + r() * 0.3), x = SITES.pond[0] + Math.cos(a) * d, z = SITES.pond[1] + Math.sin(a) * d; if (groundH(x, z) < POND_Y + 0.05) continue; layStone(newStone(0.14 + r() * 0.2, 1), x, groundH(x, z), z); } })();

// ---------- the hand
G.hand = null; G.beetles = 0; G.embers = 0; let handG = null, charge = -1, lifted = 0; const fly = [];
function showHand() { if (handG) { camera.remove(handG); handG = null; } if (G.hand) { handG = stoneMesh(G.hand); camera.add(handG); if (!camera.parent) scene.add(camera); } }
function hold(s) { if (G.hand) bag.push(G.hand); G.hand = s; showHand(); }
function takeStone(o) { let s; if (o.stoneItem) s = liftStone(o); else { s = newStone(clamp((o.take.size || 0.5) / 2.5, 0.12, 0.5), 0); removeObj(o); } hold(s); s.lifts++; lifted++; const b = lifted % 3 === 2; if (b) G.beetles++; say((b ? 'A beetle was under it: you keep it. ' : '') + 'A ' + label(s) + ' in the hand: ' + (s.size < 0.2 ? 'light' : s.size < 0.32 ? 'a good weight' : 'heavy') + (s.flat > 0.5 ? ', flat' : '') + '. Hold the button to wind up, let go to throw.'); }
function cycleHand() { const st = bag.filter(p => p.stone); if (G.hand) { bag.push(G.hand); G.hand = null; } const i = cycleHand.i = ((cycleHand.i === undefined ? -1 : cycleHand.i) + 1) % (st.length + 1); if (i < st.length) { G.hand = st[i]; bag.splice(bag.indexOf(st[i]), 1); } showHand(); say(G.hand ? label(G.hand) + ' in the hand.' : st.length ? 'Hands empty. ' + st.length + ' stones in the bag.' : 'No stones. They lie about the camp and the pond shore.'); }
// N: press the recorder's take into the stone in the hand, or touch the stone to an instrument
function bind() { const s = G.hand; if (!s) return say('Take a stone in the hand first (F on a stone, or Y from the bag).'); const t = G.target;
  if (t && t.inst) { s.inst = t.inst.id; s.take = null; refresh(s); return say('The stone has touched the ' + t.inst.name + ': it stands for it now.'); }
  const f = REC.files[REC.sel]; if (!REC.held) return say('Hold the recorder to press a take into a stone.'); if (!f || !f.len) return say('No take on the recorder to press into it.');
  if (s.take === f.id) { s.take = null; refresh(s); return say('Rubbed clean.'); } s.take = f.id; s.inst = null; s.a = REC.head > 0.05 && REC.head < f.len - 0.2 ? REC.head : 0; refresh(s); post({ type: 'shot', id: f.id, p: [eye.x, eye.y - 0.3, eye.z], g: 0.6, a: s.a, dur: 1.2 }); say(f.name + ' is pressed into the stone' + (s.a ? ', from ' + s.a.toFixed(1) + ' s in' : '') + '. It carries a mark.'); }
function crack(s) { if (s.crack) return; s.crack = 1; refresh(s); }
// ---------- throwing
function handDown() { if (!G.hand) return false; charge = performance.now(); return true; }
function handUp() { if (charge < 0 || !G.hand) { charge = -1; return; } const held = (performance.now() - charge) / 1000; charge = -1; const s = G.hand;
  if (held < 0.16) { const t = G.target; if (t && t.stoneItem) { if (HOOK.tap) HOOK.tap(t); } else if (t && !t.water) knock(t, 0.6, s); return; }
  const k = clamp((held - 0.16) / 0.9, 0, 1), sp = (5 + 13 * k) * clamp(1.25 - s.size * 1.1, 0.7, 1.15), d = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), g = stoneMesh(s); g.position.copy(eye).addScaledVector(d, 0.5); g.position.y -= 0.12; scene.add(g);
  fly.push({ s, g, p: g.position, v: d.multiplyScalar(sp).add(new THREE.Vector3(0, 1.2 + k, 0)), n: 0, skips: 0, last: null, lt: 0, age: 0 }); G.hand = null; showHand(); postEvent('step', { pan: 0.3, dist: 0.4 }, { ground: 'leaves', vel: 0.12 + 0.2 * k }); }
// a stone meets a thing: the thing is struck by it
function knock(o, vel, s) { A.hark(o.name); if (o.inst) playInst(o.inst, clamp(vel, 0.1, 1)); else { post({ type: 'strike', key: o.id, d: sd(o), vel: clamp(vel, 0.08, 1), hard: 0.92 }); touch(o.id, o); } post({ type: 'strike', key: 'k' + s.uid, d: { mat: 'stone', size: s.size, ring: 0.2, p: [o.pos.x, o.pos.y, o.pos.z] }, vel: clamp(vel * 0.35, 0.03, 0.4), hard: 0.95 }); }
const siteMat = (x, z) => Math.hypot(x - SITES.ware[0], z - SITES.ware[1]) < SITES.ware[2] || Math.hypot(x - SITES.lab[0], z - SITES.lab[1]) < SITES.lab[2] ? 'metal' : 'wood';
const REST = { mud: 0.07, earth: 0.28, leaves: 0.14, gravel: 0.4, stone: 0.5, wood: 0.4, metal: 0.45, snow: 0.03 }, tv = new THREE.Vector3();
function settle(f, where) { scene.remove(f.g); f.dead = 1; if (HOOK.settle && HOOK.settle(f.s, f.p, where)) return; layStone(f.s, f.p.x, floorAt(f.p.x, f.p.z), f.p.z); }
function stepFly(f, dt) { f.age += dt; f.lt -= dt; f.v.y -= 9.8 * dt; f.p.addScaledVector(f.v, dt); f.g.rotation.x += dt * 9; f.g.rotation.z += dt * 5; const p = f.p, sp = f.v.length(), r = f.g.userData.r;
  if (f.age > 12) return settle(f); if (HOOK.fly && HOOK.fly(f, dt)) return;
  // things that sound
  for (const o of objs) { if (o.water || o.stoneItem || o.web || o.myc || o.cassette || (o === f.last && f.lt > 0)) continue; const hr = Math.min(o.r, 1.4) * 0.75 + r; if (Math.abs(p.x - o.pos.x) > hr || Math.abs(p.z - o.pos.z) > hr) continue; tv.copy(p).sub(o.pos); const d = tv.length(); if (d > hr) continue;
    tv.multiplyScalar(1 / (d || 1)); const vn = f.v.dot(tv); if (vn < 0) { knock(o, -vn / 11 + 0.05, f.s); f.v.addScaledVector(tv, -1.4 * vn).multiplyScalar(0.7); if (-vn > 13 && (o.mat === 'stone' || o.mat === 'metal') && f.s.lifts > 0 && rnd() < 0.5) { crack(f.s); say('It has cracked.'); } } p.copy(o.pos).addScaledVector(tv, hr + 0.01); f.last = o; f.lt = 0.2; f.n++; return; }
  for (const d of deer) { if (Math.hypot(p.x - d.x, p.z - d.z) < 0.8 && p.y - groundH(d.x, d.z) < 1.6) { post({ type: 'creature', f0: 180, f1: 90, dur: 0.5, p: [d.x, p.y, d.z] }); d.state = 2; d.t = 5; d.tx = d.x + f.v.x * 6; d.tz = d.z + f.v.z * 6; f.v.multiplyScalar(-0.2); f.n++; return; } }
  // walls and trunks
  for (const w of walls) { if (p.x > w[0] - r && p.x < w[2] + r && p.z > w[1] - r && p.z < w[3] + r && p.y > w[4] && p.y < w[5]) { const dx = Math.min(p.x - w[0] + r, w[2] + r - p.x), dz = Math.min(p.z - w[1] + r, w[3] + r - p.z), ax = dx < dz, vn = Math.abs(ax ? f.v.x : f.v.z);
      post({ type: 'strike', key: 'wall' + f.n % 3, d: { mat: siteMat(p.x, p.z), size: 3, ring: 0.25, p: [p.x, p.y, p.z] }, vel: clamp(vn / 12, 0.05, 1), hard: 0.9 }); if (ax) { f.v.x *= -0.4; p.x += (p.x - w[0] + r < w[2] + r - p.x ? -1 : 1) * (dx + 0.02); } else { f.v.z *= -0.4; p.z += (p.z - w[1] + r < w[3] + r - p.z ? -1 : 1) * (dz + 0.02); } f.v.multiplyScalar(0.8); f.n++; return; } }
  const gy = floorAt(p.x, p.z);
  if (!G.inWoods && !G.below) for (const c of colliders) { if (c.r === undefined || c.r > 1.2) continue; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d < c.r * 0.6 + r && p.y < gy + 5 && p.y > gy + 0.15) { const nx = dx / (d || 1), nz = dz / (d || 1), vn = f.v.x * nx + f.v.z * nz; if (vn < 0) { post({ type: 'strike', key: 'trunk' + f.n % 3, d: { mat: 'wood', size: 2.6, ring: 0.3, p: [p.x, p.y, p.z] }, vel: clamp(-vn / 12, 0.05, 1), hard: 0.9 }); f.v.x -= 1.45 * vn * nx; f.v.z -= 1.45 * vn * nz; f.v.multiplyScalar(0.75); f.n++; } p.x = c.x + nx * (c.r * 0.6 + r + 0.01); p.z = c.z + nz * (c.r * 0.6 + r + 0.01); return; } }
  // the pond
  if (p.y < POND_Y && f.v.y < 0 && gy < POND_Y - 0.03 && Math.hypot(p.x - SITES.pond[0], p.z - SITES.pond[1]) < SITES.pond[2] * 1.1) { const sk = skipOrSink([f.v.x, f.v.y, f.v.z], f.s.flat), at3 = { p: [p.x, POND_Y, p.z] };
    if (sk) { f.v.set(sk[0], sk[1], sk[2]); p.y = POND_Y + 0.01; f.skips++; if (G.ripple) { G.ripple(p.x, POND_Y, p.z, 0.7, 0.6); G.splash(p.x, POND_Y, p.z, 0.35); } post(Object.assign({ type: 'bubble', f: 520 + 170 * f.skips, a: 0.22 }, at3)); post(Object.assign({ type: 'bubble', f: 1300 + 260 * f.skips, a: 0.1 }, at3)); return; }
    if (G.ripple) { G.ripple(p.x, POND_Y, p.z, 0.8 + f.s.size, 0.9); G.ripple(p.x, POND_Y, p.z, 0.7, 0.6, 0.25); G.splash(p.x, POND_Y, p.z, 0.8, true); } post(Object.assign({ type: 'bubble', f: 260 / (0.5 + f.s.size), a: 0.4 }, at3)); postEvent('pour', at3, { f: 420 }); say(f.skips ? 'It skipped ' + f.skips + (f.skips === 1 ? ' time' : ' times') + ' and went under.' : 'Gone into the pond.'); f.p.y = gy; return settle(f, 'pond'); }
  // the ground
  if (p.y < gy + r * 0.6) { const z = zoneAt(p.x, p.z), kind = z && z.ground ? z.ground : groundKind(p.x, p.z), e = REST[kind] === undefined ? 0.25 : REST[kind], vn = -f.v.y; p.y = gy + r * 0.6;
    if (vn > 0.4) { if (!f.n) A.hark('thrown ' + f.s.name); postEvent('step', rel(p), { ground: kind, wet: wx.rain, vel: clamp(vn / 9, 0.05, 0.9) }); post({ type: 'strike', key: 'k' + f.s.uid, d: { mat: 'stone', size: f.s.size, ring: 0.25, p: [p.x, p.y, p.z] }, vel: clamp(vn / 14, 0.03, 0.7) * (kind === 'mud' ? 0.3 : 1), hard: 0.9 }); f.n++; if (vn > 13 && (kind === 'stone' || kind === 'gravel') && rnd() < 0.4) { crack(f.s); say('It has cracked.'); } }
    { const sl = kind === 'ice' ? 0.94 : 0.6; if (kind === 'ice' && vn > 0.4 && G.iceHit) G.iceHit(p.x, p.z, clamp(vn / 9 + sp / 30, 0.15, 1)); f.v.y = vn * (kind === 'ice' ? 0.45 : e); f.v.x *= sl; f.v.z *= sl; } if (sp < 1.3 || f.v.length() < 0.9) return settle(f); } }
function updateStones(dt) { now(); if (handG) { const k = charge >= 0 ? clamp((performance.now() - charge - 160) / 900, 0, 1) : 0; handG.position.set(0.3 + 0.05 * k, -0.27 + 0.14 * k, -0.52 + 0.2 * k); handG.rotation.set(0.4, 0.4, k * 0.6); if (G.palm) { handG.position.copy(G.palm); handG.quaternion.copy(G.palmQ); }; }
  for (const f of fly) { let left = Math.min(dt, 0.05); while (left > 1e-5 && !f.dead) { const h = Math.min(left, 0.006); stepFly(f, h); left -= h; } } for (let i = fly.length - 1; i >= 0; i--) if (fly[i].dead) fly.splice(i, 1); }
const stonePrompt = () => G.hand ? label(G.hand) + ' in the hand   [hold LMB] wind up and throw   [tap LMB] knock   [C] lay it   [N] ' + (G.target && G.target.inst ? 'touch it to the ' + G.target.inst.name : 'press a take into it') + '   [Y] put away' : '';
// keeping
const plainStone = s => Object.assign({}, s);
// a stone in the air when the game is kept is kept as lying under where it was: it used to be in neither list, and was gone (with the take pressed into it) when the game came back
function stonesPlain() { return { hand: G.hand ? plainStone(G.hand) : null, beetles: G.beetles, embers: G.embers, sid, lifted, lying: [...lying.values()].map(o => ({ s: plainStone(o.stoneItem), x: o.grp.position.x, y: o.pos.y - 0.08, z: o.grp.position.z, where: o.where, extra: o.hxPlain === undefined ? null : o.hxPlain })).concat(fly.filter(f => !f.dead).map(f => ({ s: plainStone(f.s), x: f.p.x, y: floorAt(f.p.x, f.p.z), z: f.p.z, where: 'ground', extra: null }))) }; }
function restoreStones(d) { clearStones(); sid = d.sid || sid; lifted = d.lifted || 0; G.beetles = d.beetles || 0; G.embers = d.embers || 0; G.hand = d.hand || null; showHand(); return d.lying || []; }
function clearStones() { for (const o of [...lying.values()]) { scene.remove(o.grp); removeObj(o); } lying.clear(); for (const f of fly) scene.remove(f.g); fly.length = 0; }

export { now, at, LEAD, newStone, label, voice, wetAt, layStone, liftStone, lying, refresh, takeStone, cycleHand, bind, crack, handDown, handUp, updateStones, stonePrompt, stonesPlain, restoreStones, clearStones, HOOK, hold, showHand, stoneMesh, fly, knock };
