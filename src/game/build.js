import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { groundH } from '../world/land.js';
import { scene, MAT3, mesh, box, cyl, sph } from '../world/gfx.js';
import { addObj } from '../world/things.js';
import { CAMP } from './camp.js';
import { ghostMat, ghosts } from './beings.js';
import { postEvent } from './hands.js';
import { G, P, fwd, bag, carried, insts, say, rel } from './state.js';
import { post } from '../core/audio.js';

const KIND = { 'bar:strike': 'bars', 'bar:bow': 'bowed bar', 'bar:scrape': 'rasp', 'string:pluck': 'lyre', 'string:bow': 'fiddle', 'string:strike': 'dulcimer', 'tube:blow': 'flute', 'tube:strike': 'chime', 'vessel:blow': 'jug', 'vessel:strike': 'bell', 'vessel:bow': 'singing glass', 'plate:strike': 'gong', 'plate:bow': 'singing plate', 'plate:scrape': 'scrape plate', 'membrane:strike': 'drum', 'membrane:scrape': 'friction drum', 'body:strike': 'slit box', 'body:blow': 'horn' };
const ACTIONS = { bar: ['strike', 'bow', 'scrape'], string: ['pluck', 'bow', 'strike'], tube: ['blow', 'strike'], vessel: ['blow', 'strike', 'bow'], plate: ['strike', 'bow', 'scrape'], membrane: ['strike', 'scrape'], body: ['strike', 'blow'] };
function assemble(v, b, act) { const exc = act === 'pluck' ? 'strike' : act, blown = act === 'blow', d = { exc, hard: act === 'pluck' ? 0.8 : act === 'strike' ? (v.role === 'membrane' ? 0.35 : 0.7) : 0.6 };
  if (blown) { const tube = v.role === 'tube'; d.mat = tube ? 'air' : 'airc'; d.size = tube ? v.size * 1.1 : v.size * 0.9; d.tune = tube ? 1 : 1 + (v.fill || 0) * 1.6; d.body = b ? b.mat : v.mat; d.bsize = b ? b.size : v.size; d.bmix = b ? 0.5 : 0.3; }
  else { d.mat = v.mat; d.size = v.role === 'membrane' && b ? b.size * 0.8 : v.size; d.tune = v.role === 'vessel' ? 1 / (1 + (v.fill || 0) * 0.55) : 1; if (b) { d.body = b.role === 'vessel' || b.vessel ? 'airc' : b.mat; d.bsize = b.size; d.bmix = v.role === 'string' ? 0.75 : 0.5; } else if (v.role === 'string') { d.ring = 0.35; } }
  const I = { id: 'i' + Math.random().toString(36).slice(2, 7), name: (b ? b.name + ' and ' : '') + v.name + ' ' + (KIND[v.role + ':' + act] || 'thing'), d, v, b, act }; for (const p of [v, b]) if (p) bag.splice(bag.indexOf(p), 1); carried.push(I); say('Made: ' + I.name + '. Set it down with the bag open.'); return I; }
function instMesh(I) { const g = new THREE.Group(), v = I.v, b = I.b, vm = MAT3[v.mat] || MAT3.wood; let h = 0.05;
  if (b) { const bm = MAT3[b.mat] || MAT3.wood, s = clamp(b.size, 0.3, 1.6); if (b.role === 'vessel') { mesh(new THREE.LatheGeometry([[0, 0], [0.16, 0], [0.24, 0.2], [0.2, 0.42], [0.09, 0.5]].map(p => new THREE.Vector2(p[0] * s, p[1] * s)), 12), bm, 0, 0, 0, g); h = 0.5 * s; } else if (b.name === 'skull') { mesh(sph(0.3, 10, 8).scale(1.4, 0.9, 0.85), bm, 0, 0.28, 0, g); h = 0.56; } else if (b.name === 'hollow log') { const m = mesh(cyl(0.3, 0.3, 0.8, 10), bm, 0, 0.4, 0, g); h = 0.8; } else { mesh(box(0.7 * s, 0.22, 0.35 * s), bm, 0, 0.13, 0, g); h = 0.25; } }
  const s = clamp(v.size, 0.25, 1.8); if (v.role === 'string') { for (let i = 0; i < 4; i++) { const m = mesh(cyl(0.004, 0.004, 0.8 * s, 4), vm, -0.12 + i * 0.08, h + 0.4 * s, 0, g); } for (const x of [-0.2, 0.2]) mesh(cyl(0.02, 0.025, 0.85 * s, 5), MAT3.bone, x, h + 0.4 * s, 0, g); mesh(cyl(0.015, 0.015, 0.44, 5), MAT3.bone, 0, h + 0.8 * s, 0, g).rotation.z = 1.57; }
  else if (v.role === 'bar') { for (let i = 0; i < 5; i++) { const m = mesh(v.mat === 'tine' ? box(0.02, 0.008, 0.5 * s * (1 - i * 0.1)) : cyl(0.018, 0.022, 0.55 * s * (1 - i * 0.09), 6), vm, -0.2 + i * 0.1, h + 0.03, 0, g); if (v.mat !== 'tine') m.rotation.x = 1.57; } }
  else if (v.role === 'tube') { const m = mesh(cyl(0.025, 0.03, 0.7 * s, 8), vm, 0, h + 0.35 * s, 0.1, g); m.rotation.z = 0.25; } else if (v.role === 'plate') { const m = mesh(box(0.7 * s, 0.9 * s, 0.015), vm, 0, h + 0.55 * s, 0, g); for (const x of [-0.4, 0.4]) mesh(cyl(0.02, 0.02, 1.2 * s, 5), MAT3.bark, x * s, 0.6 * s, 0, g); }
  else if (v.role === 'membrane') mesh(cyl(0.24 * (b ? clamp(b.size, 0.5, 1.4) : 1), 0.24 * (b ? clamp(b.size, 0.5, 1.4) : 1), 0.02, 14), vm, 0, h + 0.02, 0, g); else if (v.role === 'vessel' && !b) mesh(new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.12, 0.2], [0.04, 0.3], [0.04, 0.4]].map(p => new THREE.Vector2(p[0] * s * 1.5, p[1] * s * 1.5)), 10), vm, 0, 0, 0, g); else if (!b) mesh(box(0.5 * s, 0.2, 0.3 * s), vm, 0, 0.1, 0, g);
  if (I.d.exc === 'drone') { g.clear(); mesh(box(0.42, 0.1, 0.28), MAT3.wood, 0, 0.3, 0, g); mesh(box(0.38, 0.012, 0.24), MAT3.pcb, 0, 0.356, 0, g); for (let i = 0; i < G.dbox.voices.length; i++) mesh(cyl(0.012, 0.012, 0.03, 8), MAT3.steel, -0.15 + i * 0.043, 0.375, 0.07, g); mesh(cyl(0.07, 0.07, 0.02, 12), MAT3.dark, 0.1, 0.37, -0.04, g); for (const x of [-0.18, 0.18]) for (const z of [-0.11, 0.11]) mesh(cyl(0.012, 0.012, 0.26, 5), MAT3.bark, x, 0.13, z, g); }
  return g; }
// stand an instrument in the world at a place (used when it is set down and when a saved camp is brought back)
function standInst(I, x, z, yaw, slot) { if (slot) { slot.inst = I; I.slot = slot; } const g = instMesh(I); g.position.set(x, groundH(x, z) + 0.12, z); g.rotation.y = yaw; scene.add(g); I.g = g; I.at = [x, z, yaw]; const k = carried.indexOf(I); if (k >= 0) carried.splice(k, 1);
  I.o = addObj({ name: I.name, mat: I.d.mat, size: I.d.size, pos: new THREE.Vector3(x, groundH(x, z) + 0.5, z), r: 0.6, verbs: 's', inst: I, far: 3, dyn: 1 }); if (insts.indexOf(I) < 0) insts.push(I); }
function setDown(I) { let slot = null, x, z; if (Math.hypot(P.x - CAMP.x, P.z - CAMP.z) < 13) slot = CAMP.slots.find(s => !s.inst); if (slot) { x = slot.x; z = slot.z; } else { x = P.x + fwd.x * 1.4; z = P.z + fwd.z * 1.4; }
  standInst(I, x, z, slot ? -slot.a + 1.57 : P.yaw, slot); refreshEngineInsts(); say(slot ? 'Set in the circle.' : 'Set down here. It will stay.'); }
function refreshEngineInsts() { for (const I of insts) { if (carried.includes(I)) { post({ type: 'inst', id: I.id, d: null }); continue; } const r = rel(I.o.pos); I.d.pan = r.pan; I.d.dist = r.dist; post({ type: 'inst', id: I.id, d: I.d }); } sendSeq(); sendGhosts(); }
const campInsts = () => insts.filter(I => I.slot);
const seq = { on: 0, bpm: 84, swing: 0, lanes: {} };
const lane = I => seq.lanes[I.id] || (seq.lanes[I.id] = { steps: new Array(16).fill(0), len: 16, prob: 1 });
function sendSeq() { post({ type: 'seq', seq: { on: seq.on, bpm: seq.bpm, swing: seq.swing, lanes: campInsts().map(I => Object.assign({ id: I.id }, lane(I))) } }); }
function sendGhosts() { post({ type: 'ghosts', list: ghosts.filter(g => g.inst && g.inst.slot && g.arrived).map(g => ({ id: g.inst.id, dens: g.dens, irr: g.irr, wander: g.wander })) }); }
function ghostFor(I, x, z, o) { const g = new THREE.Group(); mesh(new THREE.ConeGeometry(0.34, 1.7, 10, 6, true).translate(0, 0.85, 0), ghostMat, 0, 0, 0, g, false); mesh(sph(0.15, 10, 8), ghostMat, 0, 1.82, 0, g, false); g.position.set(x, 0, z); scene.add(g); const gh = Object.assign({ g, inst: I, arrived: 0, dens: 0.5, irr: 0.5, wander: 0.25 }, o || {}); ghosts.push(gh); return gh; }
function summon(offering) { const free = campInsts().filter(I => !ghosts.some(g => g.inst === I)); if (!free.length) return say('No instrument in the circle is waiting for anyone.'); bag.splice(bag.indexOf(offering), 1); const I = free[0], a = Math.random() * 7; ghostFor(I, CAMP.x + Math.cos(a) * 46, CAMP.z + Math.sin(a) * 46); post({ type: 'creature', dur: 3.5, f0: 220, f1: 180, sub: 0, br: 0.9, va: [400, 1300, 2500], vb: [700, 1100, 2900], gain: 0.25, pan: Math.cos(a), dist: 20 }); say('The ' + offering.name + ' burns. Something is coming out of the trees.', 5); postEvent('twig', { pan: 0, dist: 2 }); }
function dismiss() { for (const g of ghosts) scene.remove(g.g); ghosts.length = 0; sendGhosts(); say('They go back.'); }

export { standInst, ghostFor, KIND, ACTIONS, assemble, instMesh, setDown, refreshEngineInsts, campInsts, seq, lane, sendSeq, sendGhosts, summon, dismiss };
