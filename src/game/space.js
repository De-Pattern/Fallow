// Space. The walls the ear cannot hear through; the first reflections, worked out from what stands near;
// rooms and things kept to be used later at the deck; and the found loudspeaker, which plays a take into a place or against a thing.
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { scene, camera } from '../world/gfx.js';
import { walls, objs, addObj } from '../world/things.js';
import { SITES } from '../world/land.js';
import { PLACE_NAMES } from '../world/places.js';
import { A, post } from '../core/audio.js';
import { G, P, eye, fwd, say } from './state.js';
import { R as REC, floorAt, zoneAt } from './recorder.js';
import { blowDef } from './hands.js';

G.bin = 1; G.spaces = []; G.aux = { id: 'rev', ret: 1, fx: 1 }; G.clapT = -1e9; G.air = { size: 0.3, damp: 0.5, wet: 0.2 };
const C = 343;
// ---------- geometry: how far to the nearest wall along a level line
function ray(ox, oy, oz, dx, dz, max) { let best = max; for (const w of walls) { if (oy < w[4] || oy > w[5]) continue; let t0 = 0, t1 = best;
    if (Math.abs(dx) < 1e-6) { if (ox < w[0] || ox > w[2]) continue; } else { let u = (w[0] - ox) / dx, v = (w[2] - ox) / dx; if (u > v) { const q = u; u = v; v = q; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) continue; }
    if (Math.abs(dz) < 1e-6) { if (oz < w[1] || oz > w[3]) continue; } else { let u = (w[1] - oz) / dz, v = (w[3] - oz) / dz; if (u > v) { const q = u; u = v; v = q; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) continue; }
    if (t0 > 0.05) best = t0; } return best; }
const HARD = { stone: 0.42, metal: 0.45, wood: 0.34, gravel: 0.24, earth: 0.2, mud: 0.15, leaves: 0.12, snow: 0.06 };
// the first reflections at a point: six level directions, the ground, and the ceiling if there is one. Each: [seconds late, how strong, left-right, how dull]
function tapsAt(x, y, z, yaw) { const out = [], zn = zoneAt(x, z);
  for (let k = 0; k < 6; k++) { const ra = k * Math.PI / 3 + 0.3, a = yaw + ra, d = ray(x, y, z, -Math.sin(a), -Math.cos(a), 28); if (d < 28) out.push([clamp(2 * d / C, 0.003, 0.16), 0.6 / (1 + d / 3), -Math.sin(ra), zn ? 5500 : 4200, Math.cos(ra), 0]); }
  out.push([0.003, HARD[zn ? zn.ground : P.ground] || 0.2, 0, 4000]); if (zn) out.push([clamp(2 * ((zn.h || 4) - 1.7) / C, 0.003, 0.16), 0.4, 0, 5000, 0, 1]); return out; }   // the last two: how far in front and how far overhead it comes back from
// ---------- keeping: a room, from where you clapped in it; a thing, from having it in front of you
const SITE_NAMES = { camp: 'the camp', pond: 'the pond shore', carcass: 'the carcass', growth: 'the growth', stones: 'the stones', ware: 'the warehouse yard', manor: 'the house garden', lab: 'the lab yard' };
function placeName() { const zn = zoneAt(P.x, P.z); if (zn) return zn.name; for (const k in SITES) { const s = SITES[k]; if (Math.hypot(P.x - s[0], P.z - s[1]) < s[2]) return SITE_NAMES[k] || PLACE_NAMES[k] || k; } return P.ground === 'leaves' ? 'under the trees' : 'open ground'; }
const uniq = n => { let s = n, k = 2; while (G.spaces.some(x => x.name === s)) s = n + ' ' + k++; return s; };
const rt60 = s => { const T = 0.11 * (0.25 + 0.75 * s.size), fb = clamp(0.55 + s.size * 0.43, 0, 0.985); return -3 * T / Math.log10(fb); };
const keepable = t => t && !t.water && !t.alive && !t.speaker && !t.studio && !t.bench && !t.sleep && !t.inst;
function keep() { if (G.spaces.length >= 24) return say('Twenty-four kept is all there is room for. Let one go at the circle.'); const t = G.target, id = (G.spaces.reduce((m, s) => Math.max(m, s.id), 0)) + 1;
  if (keepable(t)) { const d = Object.assign({}, t.verbs.includes('w') && !t.solid ? blowDef(t) : t.d);   /* a sheet, a wire, a barrel: its own stuff rings, not the breath on it */ delete d.p; delete d.pan; delete d.dist; const s = { id, kind: 'object', name: uniq(t.name), d }; G.spaces.push(s); return say('Kept: the ' + s.name + ', as a thing to send sound through.'); }
  if (performance.now() - G.clapT > 6000) return say('Clap [Z] or snap [X], then K keeps the room. Look at a thing and K keeps the thing.');
  const s = { id, kind: 'space', name: uniq(placeName()), size: G.air.size, damp: G.air.damp, wet: clamp(G.air.wet + 0.25, 0.3, 0.9), taps: tapsAt(eye.x, eye.y, eye.z, P.yaw) }; G.spaces.push(s); G.clapT = -1e9;
  say('Kept: ' + s.name + '. It answers for ' + rt60(s).toFixed(1) + ' s, with ' + (s.taps.length - 1) + ' near ' + (s.taps.length === 2 ? 'surface' : 'surfaces') + '.'); }
function sendAux() { if (typeof G.aux.id === 'string') return post({ type: 'aux', kind: G.aux.id, ret: G.aux.ret }); const s = G.spaces.find(x => x.id === G.aux.id); if (!s) return post({ type: 'aux', kind: null, ret: G.aux.ret }); post(s.kind === 'space' ? { type: 'aux', kind: 'space', size: s.size, damp: s.damp, wet: s.wet, taps: s.taps, ret: G.aux.ret } : { type: 'aux', kind: 'object', d: s.d, ret: G.aux.ret }); }
function dropSpace(id) { const i = G.spaces.findIndex(x => x.id === id); if (i < 0) return; G.spaces.splice(i, 1); if (G.aux.id === id) { G.aux.id = 'rev'; sendAux(); } }
function binToggle() { G.bin = G.bin ? 0 : 1; post({ type: 'pose', bin: G.bin }); say(G.bin ? 'For headphones: each ear hears for itself.' : 'For loudspeakers: left and right by level only.'); }
// ---------- what a speaker is held against
function driveFor(p, self, reach) { let best = null, bd = 1e9; for (const o of objs) { if (!keepable(o) || o === self) continue; const d = Math.hypot(o.pos.x - p[0], o.pos.y - p[1], o.pos.z - p[2]) - o.r; if (d < (reach || 0.75) && d < bd) { bd = d; best = o; } }
  if (!best) return null; const dd = Object.assign({}, best.verbs.includes('w') ? blowDef(best) : best.d, { p: [best.pos.x, best.pos.y, best.pos.z] }); delete dd.pan; delete dd.dist; return { o: best, drv: 'w' + best.id, dd }; }
// the recorder's own small speaker does the same when it is held up to something
REC.driveFn = () => { const d = driveFor(REC.mic, null, 0.4); if (d) say('The recorder plays against the ' + d.o.name + '.'); return d ? { drv: d.drv, dd: d.dd } : {}; };
// ---------- the found loudspeaker: a battered cabinet with one cone and a handle
const std = (color, roughness, metalness, x) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness, metalness: metalness || 0 }, x || {}));
const SM = { cab: std(0x4a4640, 0.86), baffle: std(0x23221f, 0.95), cone: std(0x6a5d48, 0.9), cap: std(0x15140f, 0.6), ring: std(0x0c0c0c, 0.5), steel: std(0x8c8c86, 0.42, 0.85), lamp: std(0x2a0d05, 0.4, 0, { emissive: 0xff6a20, emissiveIntensity: 0 }), crate: std(0x5b4a35, 0.9), cloth: std(0x4b4a40, 1, 0, { transparent: true, opacity: 0.55 }) };
const g = new THREE.Group(), cab = new THREE.Group(); g.add(cab);
const put = (geo, mat, x, y, z, par) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (par || cab).add(m); return m; };
put(new THREE.BoxGeometry(0.32, 0.44, 0.22), SM.cab, 0, 0.22, 0); put(new THREE.BoxGeometry(0.28, 0.4, 0.012), SM.baffle, 0, 0.22, -0.108);
const cone = put(new THREE.CylinderGeometry(0.036, 0.105, 0.05, 24, 1, true), SM.cone, 0, 0.17, -0.094); cone.rotation.x = Math.PI / 2; cone.material.side = THREE.DoubleSide;
const cap = put(new THREE.SphereGeometry(0.036, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), SM.cap, 0, 0.17, -0.072); cap.rotation.x = -Math.PI / 2;
{ const s = put(new THREE.TorusGeometry(0.108, 0.009, 8, 28), SM.ring, 0, 0.17, -0.117); s.userData.k = 1; const t = put(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 16), SM.cap, 0, 0.35, -0.114); t.rotation.x = Math.PI / 2; put(new THREE.TorusGeometry(0.03, 0.004, 6, 18), SM.steel, 0, 0.35, -0.117);
  const h = put(new THREE.TorusGeometry(0.05, 0.007, 6, 14, Math.PI), SM.steel, 0, 0.44, 0); h.rotation.y = Math.PI / 2; for (const sx of [-1, 1]) for (const sy of [0, 1]) for (const sz of [-1, 1]) put(new THREE.BoxGeometry(0.03, 0.03, 0.03), SM.steel, sx * 0.15, 0.012 + sy * 0.416, sz * 0.1);
  put(new THREE.PlaneGeometry(0.27, 0.2), SM.cloth, 0.004, 0.16, -0.1215).rotation.set(0, Math.PI, 0.04); const coil = put(new THREE.TorusGeometry(0.05, 0.008, 6, 16), SM.ring, 0.05, 0.2, 0.116); coil.scale.z = 2.5; }
const lamp = put(new THREE.SphereGeometry(0.008, 8, 6), SM.lamp, 0.11, 0.4, -0.116), crate = put(new THREE.BoxGeometry(0.4, 1, 0.3), SM.crate, 0, -0.5, 0, g); crate.visible = false;
const SPK = { held: false, at: null, take: -1, on: false, drv: null, obj: null }; G.spk = SPK;
SPK.obj = addObj({ name: 'loudspeaker', mat: 'wood', size: 1.3, mesh: cab, pos: new THREE.Vector3(), r: 0.36, speaker: 1, verbs: 's', d: { ring: 0.3 } });
function standSpk(a) { SPK.held = false; SPK.at = a; scene.add(g); g.scale.setScalar(1); g.position.set(a.x, a.y, a.z); g.rotation.set(0, a.yaw, 0); const up = a.y - floorAt(a.x, a.z); crate.visible = up > 0.08; if (crate.visible) { crate.scale.y = up; crate.position.y = -up / 2; } SPK.obj.pos.set(a.x, a.y + 0.22, a.z); if (!objs.includes(SPK.obj)) objs.push(SPK.obj); }
const spkP = () => [SPK.at.x - Math.sin(SPK.at.yaw) * 0.16, SPK.at.y + 0.2, SPK.at.z - Math.cos(SPK.at.yaw) * 0.16];
function stopSpk() { post({ type: 'tapePlay', i: 5, on: 0 }); SPK.on = false; SPK.drv = null; }
function pickSpeaker() { stopSpk(); const i = objs.indexOf(SPK.obj); if (i >= 0) objs.splice(i, 1); SPK.held = true; SPK.at = null; crate.visible = false; camera.add(g); g.position.set(0.34, -0.5, -0.62); g.rotation.set(0.05, 0.5, 0); g.scale.setScalar(0.8); say('You carry the loudspeaker. Look at a thing and press C to stand it against that; or C anywhere to set it down.'); }
function setSpeaker() { if (!SPK.held) return say(SPK.at ? 'The loudspeaker is where you left it.' : ''); const t = G.target; let a;
  if (keepable(t) && t.pos.distanceTo(eye) < 3.6) { let dx = t.pos.x - eye.x, dz = t.pos.z - eye.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; const k = t.r * 0.75 + 0.2, x = t.pos.x - dx * k, z = t.pos.z - dz * k, fl = floorAt(x, z); a = { x, y: clamp(t.pos.y - 0.25, fl, fl + 1.7), z, yaw: Math.atan2(-dx, -dz) }; say('The loudspeaker stands against the ' + t.name + '. [E] on it plays the take chosen on the recorder.'); }
  else { const x = P.x + fwd.x * 0.9, z = P.z + fwd.z * 0.9; a = { x, y: floorAt(x, z), z, yaw: P.yaw }; say('The loudspeaker is set down, facing away from you. [E] on it plays the take chosen on the recorder.'); }
  standSpk(a); }
function spkToggle() { if (SPK.held || !SPK.at) return; if (SPK.on) { stopSpk(); return say('The loudspeaker stops.'); } const f = REC.files[REC.sel]; if (!f || !f.len) return say('Nothing to play: choose a take on the recorder first.'); if (REC.recId === f.id) return say('That take is still being recorded.');
  const p = spkP(), d = driveFor(p, SPK.obj); SPK.take = f.id; SPK.on = true; SPK.drv = d ? d.o.name : null; SPK.t0 = performance.now(); post(Object.assign({ type: 'tapePlay', i: 5, id: f.id, p, spk: 2, loop: 1, g: 1.5, turn: (f.turn || 0) * Math.PI / 180, tilt: (f.tilt || 0) * Math.PI / 180 }, d ? { drv: d.drv, dd: d.dd } : {}));
  say('The loudspeaker plays ' + f.name + ', round and round' + (d ? ', through the ' + d.o.name + '.' : ', into ' + placeName() + '.')); }
const spkPrompt = () => SPK.held ? 'loudspeaker in hand\n[C] set it down' + (keepable(G.target) ? ' against the ' + G.target.name : '') : '';
const spkVerbs = () => ['[E] ' + (SPK.on ? 'stop it' : 'play the chosen take'), '[F] carry it'];
// ---------- every frame
let sent = 0, erT = 0, ph = 0;
function updateSpace(dt) { if (!A.ready) return; if (!sent) { sent = 1; post({ type: 'walls', list: walls }); post({ type: 'pose', bin: G.bin }); sendAux(); if (SPK.on && SPK.at) { SPK.on = false; } }
  erT -= dt; if (erT < 0) { erT = 0.2; post({ type: 'er', taps: tapsAt(eye.x, eye.y, eye.z, P.yaw) }); }
  if (SPK.on && A.viz.spk && !A.viz.spk[5] && performance.now() - SPK.t0 > 600) { SPK.on = false; SPK.drv = null; }
  ph += dt * 47; const k = SPK.on ? 1 : 0; cone.position.z = -0.094 + k * Math.sin(ph) * 0.003; cap.position.z = -0.072 + k * Math.sin(ph) * 0.003; SM.lamp.emissiveIntensity = k * 3; }
// where it starts: on the warehouse floor
standSpk({ x: SITES.ware[0] - 3, y: floorAt(SITES.ware[0] - 3, SITES.ware[1] + 3), z: SITES.ware[1] + 3, yaw: 2.4 });
const spacePlain = () => ({ bin: G.bin, spaces: JSON.parse(JSON.stringify(G.spaces)), aux: Object.assign({}, G.aux), spk: { held: SPK.held, at: SPK.at, take: SPK.take } });
function restoreSpace(s) { if (!s) return; G.bin = s.bin ? 1 : 0; G.spaces = s.spaces || []; G.aux = s.aux || { id: 'rev', ret: 1 }; if (!G.aux.fx) { G.aux.fx = 1; if (G.aux.id === -1) G.aux.id = 'rev'; } if (s.spk) { if (s.spk.held || !s.spk.at) { pickSpeaker(); say(''); } else standSpk(s.spk.at); SPK.take = s.spk.take; } sent = 0; }

export { SPK, updateSpace, keep, sendAux, dropSpace, binToggle, tapsAt, driveFor, pickSpeaker, setSpeaker, spkToggle, spkPrompt, spkVerbs, spacePlain, restoreSpace, rt60, placeName };
