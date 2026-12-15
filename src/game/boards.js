// The bench's drawer and the two boards made at it. The drawer under the desk holds ordinary parts (capacitors of three kinds, resistors, diodes,
// transistors, lamps, small chips) and slides out when you are at the bench. Two boards can be soldered there, one part at a time, with the bench
// showing where each part goes, what it is for and which legs to flow: the step board (a clock of sixteen steps that thumps, hisses and clicks, and
// wanders) and the drone board (six voices that drift, played from the keys). Each needs one chip that is not in the drawer and has to be found.
// A finished board stands on the desk, sounds from there and is recorded like anything else.
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { scene, MAT3, mesh, box } from '../world/gfx.js';
import { MODELS, lateModels } from '../world/assets.js';
import { objs, addObj, removeObj, part } from '../world/things.js';
import { SITES, groundH } from '../world/land.js';
import { A, post } from '../core/audio.js';
import { G, bag, say } from './state.js';
import { postEvent } from './hands.js';
import { HOOKS } from './input.js';
import { benchOpen } from './bench.js';

const V3 = THREE.Vector3, BASE = import.meta.env.BASE_URL;
// the pictures of the parts seen from above, and where their legs are in those pictures (512 across)
const row = (y, x0, x1, n) => Array.from({ length: n }, (_, i) => [x0 + (x1 - x0) * i / (n - 1), y]);
const SPR = { capacitor: [29.8, [[225.93, 438.59], [286.07, 472.95]], 'blue can'], ceramic: [23.25, [[200.94, 472.95], [311.06, 472.95]], 'orange disc'], resistor: [25.96, [[39.05, 256], [472.95, 256]], 'resistor'], diode: [25.96, [[39.05, 256], [472.95, 256]], 'diode'],
  transistor: [21.59, [[208.58, 472.95], [256, 472.95], [303.42, 472.95]], 'transistor'], led: [24.19, [[229.12, 430.62], [282.88, 472.95]], 'lamp'], film_capacitor: [22.42, [[170.36, 472.95], [341.64, 472.95]], 'yellow block'], opamp: [12.1, row(65.51, 417.28, 94.72, 4).concat(row(446.49, 94.72, 417.28, 4)), 'chip, 8 legs'],
  ic_drum: [24.08, row(160.33, 444.99, 67.01, 8).concat(row(351.67, 67.01, 444.99, 8)), 'chip, 16 legs'], ic_drone: [21.09, row(146.74, 441.02, 70.98, 7).concat(row(365.26, 70.98, 441.02, 7)), 'chip, 14 legs'] };
const BINS = ['capacitor', 'ceramic', 'resistor', 'diode', 'transistor', 'led', 'film_capacitor', 'opamp'], FULL = { capacitor: 8, ceramic: 8, resistor: 14, diode: 6, transistor: 8, led: 8, film_capacitor: 6, opamp: 4 };
const PX = 5.4, IMG = {}; for (const k in SPR) { const im = new Image(); im.src = BASE + 'bench/' + k + '.webp'; IMG[k] = im; }
// what goes where, in the order it is done, and what each part is there for
const RECIPE = {
  drum: { name: 'the step board', chip: 'ic_drum', chipName: 'chip with sixteen legs', where: 'One like it lies on a scrap of board in the heap outside this hut.', parts: [
    ['ic_drum', 640, 189, 'The chip from the heap. It counts sixteen steps, round and round. Everything else hangs off its legs.'],
    ['resistor', 450, 150, 'From the chip to the rail. With the orange disc beside it, it sets how fast the chip counts.'],
    ['ceramic', 310, 150, 'The other half of the clock: it fills through the resistor, empties, and that is one step.'],
    ['transistor', 310, 296, 'It turns a step into a thump: a short push that falls away in pitch.'],
    ['capacitor', 440, 310, 'How long the thump rings on before it is gone.'],
    ['transistor', 310, 440, 'This one is put in backwards and left to hiss: the noise for the snap.'],
    ['diode', 830, 296, 'One way only: it keeps the hiss from leaking back into the clock.'],
    ['resistor', 450, 440, 'It holds the hiss down to a short burst.'],
    ['film_capacitor', 830, 155, 'It tunes the click: a pulse into a small ringing filter.'],
    ['opamp', 640, 334, 'Thump, hiss and click meet here and go out as one.'],
    ['resistor', 640, 440, 'It keeps the three from shouting each other down.'],
    ['led', 950, 159, 'A lamp that shows the clock.'],
    ['led', 950, 305, 'And one that shows the step.']] },
  drone: { name: 'the drone board', chip: 'ic_drone', chipName: 'chip with fourteen legs', where: 'One like it is in the wagon at the rail yard.', parts: [
    ['ic_drone', 640, 189, 'The chip from the wagon: six oscillators in one body, never quite in step with each other.'],
    ['capacitor', 310, 159, 'It sets the pitch of the first pair. They drift against each other; that is meant.'],
    ['resistor', 450, 150, 'With the blue can, how low the voices sit.'],
    ['film_capacitor', 830, 155, 'The second pair: steadier, an octave under.'],
    ['film_capacitor', 950, 155, 'And the third. Three pairs, six voices.'],
    ['transistor', 310, 310, 'It folds each wave back on itself when it is pushed: the SHAPE knob.'],
    ['resistor', 450, 296, 'How hard the fold is driven.'],
    ['opamp', 640, 334, 'A low-pass that opens and closes a little by itself: the TONE knob.'],
    ['resistor', 830, 296, 'It lets the filter breathe.'],
    ['capacitor', 310, 448, 'It smooths the supply so the voices drift, but do not sag.'],
    ['ceramic', 450, 448, 'It takes the edge off the top.'],
    ['resistor', 640, 440, 'The plates you touch: each one lets a voice through.'],
    ['diode', 830, 440, 'It keeps a voice sounding after the finger is gone.'],
    ['led', 950, 305, 'A lamp that glows with how much is sounding.']] } };
const KNOBS = { drum: [['TEMPO', 'bpm', 60, 180, 104, v => String(Math.round(v)).padStart(3) + ' a minute'], ['WANDER', 'wander', 0, 1, 0.35, v => v.toFixed(2)], ['TONE', 'tone', 0, 1, 0.5, v => v.toFixed(2)], ['LENGTH', 'len', 0, 1, 0.4, v => v.toFixed(2)], ['LEVEL', 'level', 0, 1, 0.8, v => v.toFixed(2)]],
  drone: [['PITCH', 'pitch', 0, 1, 0.5, v => ((v - 0.5) * 24 >= 0 ? '+' : '-') + Math.abs((v - 0.5) * 24).toFixed(1).padStart(4) + ' st'], ['DRIFT', 'drift', 0, 1, 0.4, v => v.toFixed(2)], ['SHAPE', 'shape', 0, 1, 0.35, v => v.toFixed(2)], ['BLEND', 'blend', 0, 1, 0.3, v => v.toFixed(2)], ['TONE', 'tone', 0, 1, 0.5, v => v.toFixed(2)], ['LEVEL', 'level', 0, 1, 0.8, v => v.toFixed(2)]] };
const def = k => Object.fromEntries(KNOBS[k].map(q => [q[1], q[4]]));
const BD = { stock: Object.assign({}, FULL), prog: { drum: null, drone: null }, built: { drum: false, drone: false }, set: { drum: Object.assign({ on: 0, seed: 3, knob: 0 }, def('drum')), drone: Object.assign({ hold: 1, knob: 0, plate: 0 }, def('drone')) }, tab: 'drum', cv: null, hold: null, iron: null, smoke: [], mx: 0, my: 0, W: 1040, H: 548, joints: 0, colds: 0, objs: {}, turn: 0, notes: new Set() };

// ---------- in the world: the drawer, the two chips to find, the boards on the desk
const [LX, LZ, , LY] = SITES.lab, TOP = LY + 1.035, world = { drawer: null, k: 0, drum: null, drone: null, steps: [], lamp: null };
// the desk's own top right drawer is x -1.257 to -0.661, y 0.746 to 0.928, front at z -2.179 (measured on the model as it stands): the parts drawer takes its place
const SLOT = { x: -0.959, y: 0.748, zf: -2.179, w: 0.596, h: 0.182 }, DSC = new V3(SLOT.w / 0.385, SLOT.h / 0.102, 1.6), drawerAt = new V3(LX + SLOT.x, LY + SLOT.y, LZ + SLOT.zf - 0.193 * 1.6), SPOT = { drum: new V3(LX - 2.42, TOP, LZ - 2.52), drone: new V3(LX - 2.1, TOP, LZ - 2.5) };
function chipObj(kind, x, y, z, yaw) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; mesh(box(0.2, 0.02, 0.14), MAT3.pcb, 0, 0, 0, g); const body = mesh(box(0.1, 0.03, 0.045), MAT3.dark, 0, 0.025, 0, g); scene.add(g); const R = RECIPE[kind];
  const o = addObj({ name: 'scrap of board with a ' + R.chipName, mat: 'plastic', size: 0.2, mesh: g, pos: new V3(x, y + 0.04, z), r: 0.32, verbs: 's', lookDown: 1, take: part(R.chipName, 'comp', 0.1, 'comp', { chip: kind }), vanish: 1 }); return { o, g, body }; }
const HEAP = [LX + 12, LZ - 2], CH = { drum: (() => { const a = 5.1, r = 2.9, x = HEAP[0] + Math.cos(a) * r, z = HEAP[1] + Math.sin(a) * r; return chipObj('drum', x, groundH(x, z) + 0.5 * (1 - r / 6) + 0.2, z, 0.7); })(), drone: (() => { const R = SITES.rail; return chipObj('drone', R[0] + 6 - 1.4, R[3] + 1.1 + 0.11, R[1] + 0.55, -0.4); })() };
function arrive(id) { const m = MODELS['made_' + id]; if (!m) return;
  if (id === 'ic_drum' || id === 'ic_drone') { const c = CH[id === 'ic_drum' ? 'drum' : 'drone'], q = m.clone(true); q.scale.setScalar(5.5); q.position.y = 0.03; c.body.visible = false; c.g.add(q); }
  if (id === 'bench_drawer' && !world.drawer) { const d = m.clone(true); d.position.copy(drawerAt); d.scale.copy(DSC); { const bench = objs.find(o => o.bench), bb = new THREE.Box3(), c0 = new V3(); if (bench && bench.mesh) { bench.mesh.updateMatrixWorld(true); bench.mesh.traverse(c => { if (!c.isMesh) return; bb.setFromObject(c).getCenter(c0); if (Math.abs(c0.x - (LX + SLOT.x)) < 0.06 && Math.abs(c0.y - (LY + SLOT.y + SLOT.h / 2)) < 0.05 && bb.max.x - bb.min.x < 0.7) { c.visible = false; world.hid = c; } }); } mesh(box(SLOT.w - 0.02, SLOT.h - 0.01, 0.8), MAT3.dark, LX + SLOT.x, LY + SLOT.y + SLOT.h / 2, LZ + SLOT.zf - 0.45); } d.traverse(c => { if (c.isMesh) c.castShadow = false; }); scene.add(d); world.drawer = d; world.z0 = drawerAt.z; stockShow(); }
  if (id === 'bench_drum' || id === 'bench_drone') { const k = id === 'bench_drum' ? 'drum' : 'drone'; world[k + 'M'] = m; if (BD.built[k]) { unstand(k); stand(k); } } }
function stockShow() { const d = world.drawer; if (!d) return; for (const k of BINS) { const n = d.getObjectByName(k + '_stock'); if (n) n.visible = BD.stock[k] > 0; } }
// a finished board on the desk: a thing to look at, switch, turn and (the drone) play
function stand(k) { if (BD.objs[k] || !BD.built[k]) return; const g = new THREE.Group(), src = world[k + 'M']; g.position.copy(SPOT[k]); g.rotation.y = k === 'drum' ? 0.12 : -0.1; if (src) { const m = src.clone(true); m.scale.setScalar(1.3); g.add(m); if (k === 'drum') { world.steps = []; for (let i = 1; i <= 16; i++) { const n = m.getObjectByName('step_' + String(i).padStart(2, '0')); if (n) { n.scale.setScalar(0.035); world.steps.push(n); } } } } else mesh(box(0.2, 0.02, 0.14), MAT3.pcb, 0, 0.01, 0, g); scene.add(g);
  const S = BD.set[k], kn = () => { const q = KNOBS[k][S.knob % KNOBS[k].length]; return '[N] knob: ' + q[0].padEnd(7) + ' [ and ] turn it, or hold RMB and move   ' + q[5](S[q[1]]).padStart(12); };
  const o = addObj({ name: RECIPE[k].name, mat: 'plastic', size: 0.3, mesh: g, pos: SPOT[k].clone().add(new V3(0, 0.04, 0)), r: 0.2, pri: 0.7, far: 2.8, verbs: '', dyn: 1, lookDown: 1, board: k, src: k === 'drum' ? 'bdrum' : 'bdrone',
    field: k === 'drum' ? () => ['[Enter] or [E] ' + (S.on ? 'stop it ' : 'start it') + '   [LMB] shake it into another pattern', kn()] : () => ['[LMB] touch the next plate   [Backspace] or [E] ' + (S.hold ? 'let them all go ' : 'hold what sounds') + '   [`] play it from the keys', kn()] }); BD.objs[k] = { o, g }; send(k); }
function unstand(k) { const q = BD.objs[k]; if (!q) return; scene.remove(q.g); if (objs.includes(q.o)) removeObj(q.o); BD.objs[k] = null; }
const spotP = k => [SPOT[k].x, SPOT[k].y + 0.05, SPOT[k].z];
function send(k) { const S = BD.set[k]; if (k === 'drum') post({ type: 'bdrum', on: BD.built.drum && S.on ? 1 : 0, p: spotP(k), bpm: S.bpm, wander: S.wander, tone: S.tone, len: S.len, level: S.level, seed: S.seed }); else post({ type: 'bdrone', p: spotP(k), pitch: S.pitch, drift: S.drift, shape: S.shape, blend: S.blend, tone: S.tone, level: S.level, hold: S.hold }); }
const PLATES = [0, 7, 12, 16, 19, 22], hz = semi => 65.406 * Math.pow(2, semi / 12);
function droneNote(semi, vel) { if (!BD.built.drone) return false; const S = BD.set.drone, key = 'n' + semi; if (S.hold && BD.notes.has(key)) { BD.notes.delete(key); post({ type: 'bdrone', off: key }); return true; } BD.notes.add(key); post({ type: 'bdrone', p: spotP('drone'), note: [key, hz(semi), vel === undefined ? 0.8 : vel] }); A.hark && A.hark(RECIPE.drone.name); BD.played = (BD.played || 0) + 1; return true; }
function droneOff(semi) { const S = BD.set.drone, key = 'n' + semi; if (S.hold) return; BD.notes.delete(key); post({ type: 'bdrone', off: key }); }
G.droneNote = (semi, vel) => droneNote(semi + 12, vel); G.droneOff = semi => droneOff(semi + 12);
const looked = () => (G.target && G.target.board && !G.panel ? G.target.board : null);
const toggle = k => { const S = BD.set[k]; if (k === 'drum') { S.on = S.on ? 0 : 1; send(k); postEvent('relay', {}); A.hark && S.on && A.hark(RECIPE.drum.name); say(S.on ? 'It starts counting.' : 'It stops.'); } else { S.hold = S.hold ? 0 : 1; if (!S.hold) { BD.notes.clear(); post({ type: 'bdrone', all: 0 }); } send(k); say(S.hold ? 'What you touch will stay sounding.' : 'They die away.'); } };
// from anywhere at the bench, whatever of it is under the look: Enter is the step board's switch, Backspace the drone board's
HOOKS.key.unshift(e => { const t = G.target; if (G.panel || !t || !(t.bench || t.board)) return false; if ((e.code === 'Enter' || e.code === 'NumpadEnter') && BD.built.drum) { toggle('drum'); return true; } if (e.code === 'Backspace' && BD.built.drone) { toggle('drone'); return true; } return false; });
G.benchLines = () => { const a = []; if (BD.built.drum) a.push('[Enter] ' + (BD.set.drum.on ? 'stop ' : 'start') + ' the step board'); if (BD.built.drone) a.push('[Backspace] the drone board: ' + (BD.set.drone.hold ? 'let them all go ' : 'hold what sounds')); return a.length ? [a.join('   ')] : []; };
HOOKS.key.unshift(e => { const k = looked(); if (!k) return false; const S = BD.set[k], c = e.code;
  if (c === 'KeyN') { S.knob = (S.knob + 1) % KNOBS[k].length; return true; }
  if (c === 'BracketLeft' || c === 'BracketRight') { turn(k, (c === 'BracketRight' ? 1 : -1) * (e.shiftKey ? 0.1 : 0.03)); return true; }
  if (c === 'KeyE') { toggle(k); return true; }
  return false; });
function turn(k, d) { const S = BD.set[k], q = KNOBS[k][S.knob % KNOBS[k].length]; S[q[1]] = clamp(S[q[1]] + d * (q[3] - q[2]), q[2], q[3]); BD.turn++; send(k); }
HOOKS.mouse.unshift(b => { const k = looked(); if (!k) return false; if (b === 2) { BD.pull = k; return true; } if (b !== 0) return false; const S = BD.set[k];
  if (k === 'drum') { S.seed = (S.seed % 9973) + 1 + ((Math.random() * 50) | 0); send(k); postEvent('twig', {}); say('The rows fall another way.'); } else { droneNote(PLATES[S.plate % PLATES.length], 0.8); S.plate++; } return true; });
addEventListener('mouseup', e => { if (e.button === 2) BD.pull = null; }); HOOKS.move.unshift(e => { if (!BD.pull) return false; turn(BD.pull, -(e.movementY || 0) * 0.004); return true; });

// ---------- at the bench: the drawer's bins on the left, the board on the right, one part at a time
const R = k => RECIPE[k], P = k => BD.prog[k] || (BD.prog[k] = { step: 0, placed: false, pins: [], cold: [] });
const size = kind => SPR[kind][0] * PX, pinsOf = (kind, x, y) => { const s = size(kind); return SPR[kind][1].map(([px, py]) => [x + (px - 256) / 512 * s, y + (py - 256) / 512 * s]); };
const hasChip = k => bag.find(p => p.chip === k), cur = () => { const k = BD.tab; if (k === 'free' || BD.built[k]) return null; const p = P(k), st = R(k).parts[p.step]; return st ? { k, p, st, kind: st[0] } : null; };
const binAt = i => [12 + (i % 2) * 104, 86 + ((i / 2) | 0) * 91, 100, 87], CHIPBIN = [12, 86 + 4 * 91, 204, 88];
function pick(kind) { const c = cur(); if (!c || c.p.placed) return say(c ? 'Flow the legs of the part that is on the board first.' : 'Nothing more to place.'); if (kind !== c.kind) return say('Not that one yet. Next is the ' + SPR[c.kind][2] + '.'); if (kind === R(c.k).chip) { if (!hasChip(c.k)) return say('That chip is not in the drawer. ' + R(c.k).where, 6); } else if (!(BD.stock[kind] > 0)) return say('That bin is empty.'); BD.hold = { kind, x: BD.mx, y: BD.my, from: [BD.mx, BD.my] }; }
function place() { const c = cur(); if (!c) return; if (c.kind === R(c.k).chip) { const it = hasChip(c.k); if (it) bag.splice(bag.indexOf(it), 1); } else { BD.stock[c.kind]--; stockShow(); } c.p.placed = true; c.p.pins = SPR[c.kind][1].map(() => 0); c.p.cold = []; postEvent('twig', {}); BD.placed = (BD.placed || 0) + 1; refresh(); }
function joint(c, i, cold) { if (cold) { if (!c.p.cold.includes(i)) c.p.cold.push(i); BD.colds++; say('Cold: it did not flow. Hold the iron there until it shines.', 3); return; } c.p.pins[i] = 1; c.p.cold = c.p.cold.filter(q => q !== i); BD.joints++; postEvent('solder'); const [x, y] = pinsOf(c.kind, c.st[1], c.st[2])[i]; for (let n = 0; n < 4; n++) BD.smoke.push({ x, y, t: n * 0.08 });
  if (c.p.pins.every(Boolean)) { c.p.step++; c.p.placed = false; c.p.pins = []; if (c.p.step >= R(c.k).parts.length) say('Every leg is flowed. The ' + R(c.k).name.replace('the ', '') + ' is whole: set it on the desk.', 6); refresh(); } }
// the leg of the part being soldered that is nearest the tip, if the tip is on it
function legAt(x, y) { const c = cur(); if (!c || !c.p.placed) return -1; let b = -1, bd = 12; pinsOf(c.kind, c.st[1], c.st[2]).forEach(([px, py], i) => { if (c.p.pins[i]) return; const d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; b = i; } }); return b; }
function finish(k) { if (BD.built[k] || P(k).step < R(k).parts.length) return; BD.built[k] = true; stand(k); postEvent('relay', {}); say(k === 'drum' ? 'The step board is on the desk. Look at it there: E starts it.' : 'The drone board is on the desk. Look at it there: touch a plate, or play it from the keys.', 7); refresh(); }
function refresh() { if (!BD.note) return; const k = BD.tab; for (const b of BD.tabs.children) b.className = 'go' + (b.dataset.k === k ? ' on' : ''); BD.cv.style.display = k === 'free' ? 'none' : 'block'; BD.free.style.display = k === 'free' ? 'block' : 'none'; BD.note.textContent = ''; if (k === 'free') return;
  if (BD.built[k]) { const p = document.createElement('p'); p.className = 'dim'; p.textContent = 'The ' + R(k).name.replace('the ', '') + ' is made. It stands on the desk.'; BD.note.append(p); } else if (P(k).step >= R(k).parts.length) { const b = document.createElement('button'); b.className = 'go'; b.id = 'boardset'; b.textContent = 'Set ' + R(k).name + ' on the desk'; b.addEventListener('click', () => finish(k)); BD.note.append(b); } }
function benchPanel(host) { if (!BD.cv) { const cv = BD.cv = document.createElement('canvas'); cv.width = BD.W; cv.height = BD.H; cv.id = 'boards'; cv.style.cssText = 'display:block;width:auto;max-width:100%;max-height:calc(88vh - 175px);cursor:crosshair;border:1px solid rgba(255,255,255,.12);touch-action:none'; BD.tabs = document.createElement('div'); BD.tabs.className = 'btns'; BD.tabs.style.marginBottom = '8px'; for (const [k, t] of [['drum', 'The step board'], ['drone', 'The drone board'], ['free', 'Free soldering, from the bag']]) { const b = document.createElement('button'); b.className = 'go'; b.dataset.k = k; b.textContent = t; b.addEventListener('click', () => { BD.tab = k; BD.hold = BD.iron = null; if (k === 'free') benchOpen(BD.free); refresh(); }); BD.tabs.append(b); }
    BD.free = document.createElement('div'); BD.note = document.createElement('div'); BD.note.className = 'btns'; BD.note.style.marginTop = '8px';
    const xy = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * BD.W / r.width, (e.clientY - r.top) * BD.H / r.height]; };
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('mousedown', e => { const [x, y] = xy(e); BD.mx = x; BD.my = y; if (x < 226) { const i = BINS.findIndex((_, i) => { const b = binAt(i); return x >= b[0] && x < b[0] + b[2] && y >= b[1] && y < b[1] + b[3]; }); if (i >= 0) pick(BINS[i]); else if (y >= CHIPBIN[1] && cur()) pick(R(cur().k).chip); return; } BD.iron = { x, y, t: 0, leg: -1 }; });
    cv.addEventListener('mousemove', e => { const [x, y] = xy(e); BD.mx = x; BD.my = y; if (BD.hold) { BD.hold.x = x; BD.hold.y = y; } else if (BD.iron) { BD.iron.x = x; BD.iron.y = y; } });
    addEventListener('mouseup', () => { if (BD.hold) { const c = cur(), h = BD.hold; BD.hold = null; if (c && (Math.hypot(h.x - c.st[1], h.y - c.st[2]) < 70 || Math.hypot(h.x - h.from[0], h.y - h.from[1]) < 8)) place(); } if (BD.iron) { const I = BD.iron, c = cur(); if (c && I.leg >= 0 && I.t > 0.12) joint(c, I.leg, 1); post({ type: 'sus', key: 'iron', d: { mat: 'lead' }, kind: 10, amt: 0 }); BD.iron = null; } }); }
  if (BD.tab !== 'free' && BD.built[BD.tab]) BD.tab = !BD.built.drum ? 'drum' : !BD.built.drone ? 'drone' : BD.tab; host.append(BD.tabs, BD.cv, BD.free, BD.note); if (BD.tab === 'free') benchOpen(BD.free); refresh(); draw(); }
const FONT = 'ui-monospace, Menlo, Consolas, monospace';
function wrap(g, text, x, y, w, lh) { let line = ''; for (const word of text.split(' ')) { if (g.measureText(line + word).width > w && line) { g.fillText(line, x, y); y += lh; line = ''; } line += word + ' '; } g.fillText(line, x, y); }
function draw() { const g = BD.cv.getContext('2d'), W = BD.W, H = BD.H, k = BD.tab; if (k === 'free') return; const c = cur(), rc = R(k), pr = P(k), t = performance.now() / 1000; g.fillStyle = '#14110f'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle'; g.textAlign = 'left';
  // the drawer
  g.fillStyle = '#2c2a26'; g.fillRect(4, 60, 220, H - 64); g.font = '12px ' + FONT; g.fillStyle = '#8c8a80'; g.fillText('THE DRAWER', 12, 73); BINS.forEach((kind, i) => { const [x, y, w, h] = binAt(i), want = c && !c.p.placed && c.kind === kind; g.fillStyle = '#3a352c'; g.fillRect(x, y, w, h); if (want) { g.strokeStyle = 'rgba(255,190,110,' + (0.55 + 0.4 * Math.sin(t * 5)) + ')'; g.lineWidth = 2.5; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3); } const n = BD.stock[kind]; if (n > 0 && IMG[kind].complete && IMG[kind].naturalWidth) g.drawImage(IMG[kind], x + 18, y + 4, 64, 64); g.fillStyle = n > 0 ? '#c9c6b8' : '#6a675e'; g.font = '11px ' + FONT; g.fillText(SPR[kind][2].padEnd(12).slice(0, 12), x + 5, y + 77); g.textAlign = 'right'; g.fillText('x' + String(n).padStart(2), x + w - 5, y + 12); g.textAlign = 'left'; });
  { const [x, y, w, h] = CHIPBIN, have = !!hasChip(k), on = pr.step > 0 || BD.built[k], want = c && !c.p.placed && c.kind === rc.chip; g.fillStyle = '#26231e'; g.fillRect(x, y, w, h); if (want && have) { g.strokeStyle = 'rgba(255,190,110,' + (0.55 + 0.4 * Math.sin(t * 5)) + ')'; g.lineWidth = 2.5; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3); } g.font = '11px ' + FONT; g.fillStyle = '#8c8a80'; g.fillText('FOUND', x + 6, y + 11); if (have && IMG[rc.chip].complete && IMG[rc.chip].naturalWidth) g.drawImage(IMG[rc.chip], x + 8, y + 12, 64, 64); g.fillStyle = have ? '#c9c6b8' : '#8a6a5a'; if (have) g.fillText(rc.chipName, x + 76, y + 40); else { g.fillText(on ? 'the chip is on the board' : 'no chip yet', x + 8, y + 30); if (!on) { g.fillStyle = '#8c8a80'; g.font = '10px ' + FONT; wrap(g, rc.where, x + 8, y + 48, 190, 13); } } }
  // the board, its rails and traces
  const bx = 236, by = 66, bw = W - bx - 12, bh = H - by - 12; g.fillStyle = k === 'drum' ? '#d9d3bf' : '#2b2e2c'; g.fillRect(bx, by, bw, bh); const ink = k === 'drum' ? 'rgba(60,50,40,' : 'rgba(210,170,110,'; g.strokeStyle = ink + '0.28)'; g.lineWidth = 1; for (let y = by + 14; y < by + bh; y += 14) for (let x = bx + 14; x < bx + bw; x += 14) g.fillStyle = ink + '0.16)', g.fillRect(x - 1, y - 1, 2, 2); g.fillStyle = ink + '0.5)'; g.fillRect(bx + 8, by + 6, bw - 16, 3); g.fillRect(bx + 8, by + bh - 9, bw - 16, 3);
  const chip = rc.parts[0], cp = pinsOf(chip[0], chip[1], chip[2]), trace = (j, live) => { const st = rc.parts[j]; if (!j) return; pinsOf(st[0], st[1], st[2]).forEach(([px, py], i) => { g.strokeStyle = live ? 'rgba(255,190,110,0.85)' : ink + '0.55)'; g.lineWidth = live ? 2 : 1.4; g.beginPath(); g.moveTo(px, py); if (i === 0) { const tp = cp[(j * 3 + 1) % cp.length], my = tp[1] < chip[2] ? chip[2] - 96 - (j % 4) * 6 : chip[2] + 92 + (j % 4) * 6; g.lineTo(px, my); g.lineTo(tp[0], my); g.lineTo(tp[0], tp[1]); } else { const up = (j + i) % 2 === 0, ry = up ? by + 7 : by + bh - 8, ox = px + (i - 1) * 7 + ((j % 3) - 1) * 5; g.lineTo(ox, py + (up ? -12 : 12)); g.lineTo(ox, ry); } g.stroke(); }); };
  for (let j = 0; j < pr.step; j++) trace(j, false); if (c && pr.step > 0) trace(pr.step, true);
  // the parts that are on, the one being placed, and where the next goes
  const part = (kind, x, y, a) => { const im = IMG[kind], s = size(kind); g.globalAlpha = a; if (im.complete && im.naturalWidth) g.drawImage(im, x - s / 2, y - s / 2, s, s); else { g.fillStyle = '#555'; g.fillRect(x - s / 4, y - s / 4, s / 2, s / 2); } g.globalAlpha = 1; };
  rc.parts.forEach((st, j) => { const done = j < pr.step, now = j === pr.step && pr.placed; if (!done && !now) return; part(st[0], st[1], st[2], 1); pinsOf(st[0], st[1], st[2]).forEach(([px, py], i) => { const ok = done || pr.pins[i]; if (ok) { g.fillStyle = '#e4e6e8'; g.beginPath(); g.arc(px, py, 4.6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(px - 1.2, py - 1.2, 1.3, 0, 7); g.fill(); } else { const cold = pr.cold.includes(i); g.fillStyle = cold ? '#6d6f70' : 'rgba(255,190,110,' + (0.5 + 0.45 * Math.sin(t * 6 + i)) + ')'; g.beginPath(); g.arc(px, py, cold ? 4 : 5.2, 0, 7); g.fill(); g.strokeStyle = '#ffd9a8'; g.lineWidth = 1; g.beginPath(); g.arc(px, py, 8, 0, 7); g.stroke(); } }); });
  if (c && !pr.placed) { const st = c.st, s = size(c.kind), a = 0.3 + 0.2 * Math.sin(t * 4); part(c.kind, st[1], st[2], a); g.strokeStyle = 'rgba(255,190,110,0.8)'; g.setLineDash([6, 5]); g.lineWidth = 1.5; g.strokeRect(st[1] - s / 2, st[2] - s / 2, s, s); g.setLineDash([]); }
  if (BD.hold) part(BD.hold.kind, BD.hold.x, BD.hold.y, 0.95);
  for (const s of BD.smoke) { if (s.t < 0) continue; g.fillStyle = 'rgba(200,205,205,' + (0.22 * (1 - s.t)) + ')'; g.beginPath(); g.arc(s.x + Math.sin(s.t * 6 + s.x) * 5, s.y - s.t * 60, 3 + s.t * 9, 0, 7); g.fill(); }
  if (BD.iron) { const I = BD.iron; g.strokeStyle = '#6a4a2a'; g.lineWidth = 7; g.beginPath(); g.moveTo(I.x + 60, I.y - 80); g.lineTo(I.x + 16, I.y - 21); g.stroke(); g.strokeStyle = I.leg >= 0 ? '#ffb36b' : '#c8ccd0'; g.lineWidth = 3; g.beginPath(); g.moveTo(I.x + 16, I.y - 21); g.lineTo(I.x, I.y); g.stroke(); if (I.leg >= 0) { g.strokeStyle = '#ffd9a8'; g.lineWidth = 2; g.beginPath(); g.arc(I.x, I.y, 11, -1.571, -1.571 + 6.283 * Math.min(1, I.t / FLOW)); g.stroke(); } }
  // what to do now
  g.fillStyle = '#1b1815'; g.fillRect(0, 0, W, 58); g.font = '15px ' + FONT; g.fillStyle = '#e8e2d0'; const n = rc.parts.length;
  if (BD.built[k]) g.fillText(rc.name.toUpperCase() + '   made, and on the desk', 12, 20); else if (!c) g.fillText(rc.name.toUpperCase() + '   every leg is flowed: set it on the desk (the button below)', 12, 20);
  else { const left = pr.placed ? pr.pins.filter(q => !q).length : 0; g.fillText(rc.name.toUpperCase() + '   PART ' + String(pr.step + 1).padStart(2) + ' OF ' + String(n).padStart(2) + '   ' + SPR[c.kind][2], 12, 17); g.fillStyle = '#ffbe6e'; g.textAlign = 'right'; g.fillText(!pr.placed ? (c.kind === rc.chip && !hasChip(k) ? 'the chip has to be found first' : 'take it from the lit bin and set it on the outline') : 'hold the iron on each bright leg until it flows: ' + String(left).padStart(2) + ' to go', W - 12, 17); g.textAlign = 'left'; g.font = '13px ' + FONT; g.fillStyle = '#b9b4a4'; g.fillText(c.st[3], 12, 42); } }
const FLOW = 0.42;
function updateBoards(dt) { // the drawer slides out while you are at the bench; the lamps of the step board follow the engine's own count
  const at = G.panel === 'bench' || (G.target && G.target.bench); world.k = clamp(world.k + (at ? dt : -dt) * 2.2, 0, 1); if (world.drawer) { const e = world.k * world.k * (3 - 2 * world.k); world.drawer.position.z = world.z0 + 0.4 * e; }
  const dm = A.viz && A.viz.dm; if (world.steps.length) { const on = dm && dm[0] && BD.set.drum.on, k = dm ? dm[1] : -1; world.steps.forEach((n, i) => { const lit = on && i === k; if (n.lit !== lit) { n.lit = lit; n.scale.setScalar(lit ? 1 : 0.035); } }); }
  if (G.panel !== 'bench' || !BD.cv || BD.tab === 'free') return; const I = BD.iron, c = cur();
  if (I) { const leg = legAt(I.x, I.y); if (leg !== I.leg) { if (c && I.leg >= 0 && I.t > 0.12 && I.t < FLOW) joint(c, I.leg, 1); I.leg = leg; I.t = 0; } if (leg >= 0) { I.t += dt; post({ type: 'sus', key: 'iron', d: { mat: 'lead', size: 0.2, pan: 0, dist: 0.6 }, kind: 10, amt: 0.35 }); if (Math.random() < dt * 14) BD.smoke.push({ x: I.x, y: I.y, t: 0 }); if (I.t >= FLOW) { joint(c, leg, 0); I.leg = -1; I.t = 0; post({ type: 'sus', key: 'iron', d: { mat: 'lead' }, kind: 10, amt: 0 }); } } else post({ type: 'sus', key: 'iron', d: { mat: 'lead' }, kind: 10, amt: 0 }); }
  for (let i = BD.smoke.length - 1; i >= 0; i--) { BD.smoke[i].t += dt * 0.9; if (BD.smoke[i].t > 1) BD.smoke.splice(i, 1); } draw(); }
lateModels(arrive);
const boardsPlain = () => ({ stock: Object.assign({}, BD.stock), prog: JSON.parse(JSON.stringify(BD.prog)), built: Object.assign({}, BD.built), set: JSON.parse(JSON.stringify(BD.set)), tab: BD.tab });
function restoreBoards(s) { for (const k of ['drum', 'drone']) unstand(k); BD.notes.clear(); post({ type: 'bdrone', all: 0 }); if (!s) { Object.assign(BD.stock, FULL); BD.prog = { drum: null, drone: null }; BD.built = { drum: false, drone: false }; BD.set.drum.on = 0; send('drum'); stockShow(); return; } Object.assign(BD.stock, FULL, s.stock || {}); BD.prog = Object.assign({ drum: null, drone: null }, s.prog || {}); BD.built = Object.assign({ drum: false, drone: false }, s.built || {}); for (const k of ['drum', 'drone']) Object.assign(BD.set[k], (s.set || {})[k] || {}); BD.tab = s.tab || 'drum'; for (const k of ['drum', 'drone']) if (BD.built[k]) stand(k); send('drum'); stockShow(); }
export { BD as BOARDS, RECIPE, SPR, KNOBS, benchPanel, updateBoards, boardsPlain, restoreBoards, pinsOf, finish as boardFinish, droneNote, droneOff, place as boardPlace, pick as boardPick, CH as CHIPS };
