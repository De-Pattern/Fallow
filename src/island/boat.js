// The two docks and the boat. The boat is rowed with the keys you walk with: forward and back are a stroke ahead or astern, left and right turn her, the run key rows harder.
// She has weight: she gathers way over a few strokes and carries it when the oars stop. The eye looks where it likes and she does not turn it. She cannot run aground hard,
// cannot sink and cannot be lost. Oliver rides in the bow. Five more can sit (seats()), for whoever is brought home.
import * as THREE from 'three';
import { addObj, zones } from '../world/things.js';
import { SEA_Y, DOCKS, depth, region } from '../world/land.js';
import { G, P, keys, say } from '../game/state.js';
import { HOOKS } from '../game/input.js';
import { A, post } from '../core/audio.js';
import { OLIVER } from '../game/oliver.js';
import { part, model, node, keep, setAfloat, emit, DRY } from './index.js';
import { ring, clearAt, SEAU } from './sea.js';
import { swellAt } from './swell.js';

// ---------- the docks: [x0, z0, x1, z1] of each deck, its height, and where the boat lies at it (x, z, which way her bow points)
const DECK = SEA_Y + 0.9, DOCK = { main: { r: [-0.8, 287.5, 0.8, 301.5], moor: [2.05, 298.2, Math.PI], name: 'the dock' }, isle: { r: [-1.5, 694.5, 1.5, 710.5], moor: [2.75, 698.2, 0], name: 'the concrete dock' } };
const nearRect = (r, x, z) => [Math.min(r[2], Math.max(r[0], x)), Math.min(r[3], Math.max(r[1], z))], toRect = (r, x, z) => { const [cx, cz] = nearRect(r, x, z); return Math.hypot(x - cx, z - cz); };
for (const k in DOCK) DRY.push(DOCK[k].r);
part({ name: 'dock-main', at: [0, 294], r: 30, build(g) { const m = model('dock_timber', [1.6, 1.4, 14], { wx: 1 }); m.position.set(0, SEA_Y, 294.5); g.add(m); const r = DOCK.main.r; zones.push({ x0: r[0], z0: r[1], x1: r[2], z1: r[3], indoor: 0, y: DECK, ground: 'wood', name: 'the dock' });
    addObj({ name: 'the dock', mat: 'wood', size: 2.4, pos: new THREE.Vector3(0, DECK - 0.1, 299), r: 1.1, verbs: 'sr', far: 3, isle: 'dock timber' }); addObj({ name: 'a mooring ring', mat: 'iron', size: 0.3, pos: new THREE.Vector3(0.7, DECK + 0.05, 301), r: 0.25, verbs: 'sr', far: 2.4, isle: 'iron ring' }); } });
part({ name: 'dock-isle', at: [0, 702], r: 30, build(g) { const m = model('dock_concrete', [3, 1.6, 16], { wx: 1 }); m.position.set(0, SEA_Y, 702.5); m.rotation.y = Math.PI; g.add(m); const r = DOCK.isle.r; zones.push({ x0: r[0], z0: r[1], x1: r[2], z1: r[3], indoor: 0, y: DECK, ground: 'stone', name: 'the concrete dock' });
    addObj({ name: 'the concrete dock', mat: 'stone', size: 3, pos: new THREE.Vector3(0, DECK - 0.1, 697), r: 1.4, verbs: 'sr', far: 3, isle: 'concrete' }); addObj({ name: 'a rusted railing', mat: 'iron', size: 1.4, pos: new THREE.Vector3(-1.45, DECK + 0.9, 703), r: 0.5, verbs: 'sr', far: 2.6, isle: 'steel rail' }); } });

// ---------- the boat
const VMAX = 3.2, VRUN = 5, TURN = 0.8, STROKE = 1.6, DRAUGHT = 0.45;
const B = { x: DOCK.main.moor[0], z: DOCK.main.moor[1], yaw: DOCK.main.moor[2], v: 0, w: 0, ph: 0, rowing: 0, aboard: false, at: 'main', g: null, obj: null, oarL: null, oarR: null, t: 0, knockT: 0, strokes: 0, seat: { x: 0, y: 0, z: 0 }, hullT: 0 };
// a place in her: across (starboard is +), up from the waterline, and forward of the middle
const _p = [0, 0, 0], at = (ax, up, fw) => { const s = Math.sin(B.yaw), c = Math.cos(B.yaw); _p[0] = B.x - s * fw + c * ax; _p[1] = SEA_Y + up + B.bob; _p[2] = B.z - c * fw - s * ax; return _p; };
B.bob = 0;
const SEATS = [[-0.36, 0.3, -1.05], [0.36, 0.3, -1.05], [-0.38, 0.3, 1.15], [0.38, 0.3, 1.15], [0, 0.32, 1.95], [0, 0.2, -2.0]];
// five places on the benches, then the bow: each { x, y, z, yaw } in the world, true for this frame
function seats() { return SEATS.map(([ax, up, fw]) => { const p = at(ax, up, fw); return { x: p[0], y: p[1], z: p[2], yaw: B.yaw }; }); }
const bows = () => { const p = at(0, 0, 2.6); return [p[0], p[2]]; };
// can her hull lie here: water under her bow, her middle and her stern, and no dock in the way
function free(x, z, yaw) { const s = Math.sin(yaw), c = Math.cos(yaw); for (const f of [2.5, 0, -2.5]) { const px = x - s * f, pz = z - c * f; if (depth(px, pz) < DRAUGHT || region(px, pz) !== 'sea') return false; for (const k in DOCK) if (toRect(DOCK[k].r, px, pz) < 0.85) return false; } return true; }
const hull = (vel, hard) => { if (A.ready) post({ type: 'strike', key: 'boathull', d: { mat: 'wood', size: 2.2, ring: 0.5, p: [B.x, SEA_Y + 0.2, B.z] }, vel, hard: hard === undefined ? 0.3 : hard }); };
function knock(v) { if (B.t - B.knockT < 0.5) return; B.knockT = B.t; hull(Math.min(0.8, 0.25 + Math.abs(v) * 0.2), 0.35); emit('boat', { type: 'knock', x: B.x, z: B.z, v }); }
const nearDock = () => { let best = null, bd = 3.4; for (const k in DOCK) { const d = toRect(DOCK[k].r, B.x, B.z); if (d < bd) { bd = d; best = k; } } return best; };
// where she can be left on foot: onto a dock if one is alongside, or into the shallows ahead of her bow
function landing() { const k = nearDock(); if (k) { const [x, z] = nearRect(DOCK[k].r, B.x, B.z), r = DOCK[k].r; return { x: Math.min(r[2] - 0.35, Math.max(r[0] + 0.35, x)), z: Math.min(r[3] - 0.5, Math.max(r[1] + 0.5, z)), dock: k }; }
  const s = Math.sin(B.yaw), c = Math.cos(B.yaw); for (const side of [[0, 1], [1, 0], [-1, 0]]) for (let f = 2.2; f < 6.5; f += 0.4) { const x = B.x - s * f * side[1] + c * f * side[0], z = B.z - c * f * side[1] - s * f * side[0]; if (depth(x, z) < 0.5) return { x, z }; } return null; }
function stepIn() { B.aboard = true; B.v = 0; B.w = 0; B.to = P.z > 500 ? DOCKS.main : DOCKS.isle; setAfloat(true, B.seat); place(0); OLIVER.ride = B.dog; say('In the boat. Row with the keys you walk with. ' + (P.z > 500 ? 'Home is north.' : 'Something lies due south.'), 6); emit('boat', { type: 'aboard' }); return true; }
// in the boat the strip at the top carries a small mark: the other dock
const otherDock = () => B.aboard && B.to ? ((Math.atan2(B.to[0] - P.x, P.z - B.to[1]) * 180 / Math.PI) % 360 + 360) % 360 : null;
function stepOut() { const l = landing(); if (!l) { say('Too deep to step out here.', 3); return true; } B.aboard = false; B.v = 0; B.w = 0; if (l.dock) B.at = l.dock; setAfloat(false); P.x = l.x; P.z = l.z; P.y = l.dock ? DECK : SEA_Y; P.vy = 0; if (l.z > 480 && !B.named) { B.named = 1; say('The Quiet.', 8); } OLIVER.ride = null; emit('boat', { type: 'ashore', dock: l.dock || null }); return true; }
B.dog = { x: 0, y: 0, z: 0, yaw: 0 };
// everything that goes with her put where she is: the model, the thing to look at, the rower's seat, the dog's place
function place(dt) { const w = swellAt(B.x, B.z, clearAt(B.x, B.z)), up = w[0], fs = -Math.sin(B.yaw) * w[1] - Math.cos(B.yaw) * w[2], rs = Math.cos(B.yaw) * w[1] - Math.sin(B.yaw) * w[2], row = 0.012 * Math.sin(B.t * 1.25) + 0.012 * Math.min(1, Math.abs(B.v)) * Math.sin(B.ph * 6.2832 * 2); B.bob = up + row; if (B.g) { B.g.position.set(B.x, SEA_Y - 0.16 + B.bob, B.z); B.g.rotation.set(0.008 * Math.sin(B.t * 0.9) - 0.01 * B.v + 0.85 * fs, B.yaw, 0.012 * Math.sin(B.t * 1.4 + 2) + 0.05 * B.w + 0.85 * rs, 'YXZ'); SEAU.hull.value.set(B.x, B.z, Math.sin(B.yaw), Math.cos(B.yaw)); SEAU.hullH.value.set(0.16 - row, B.g.rotation.x - fs, B.g.rotation.z - rs); }
  let p = at(0, 0.32, -0.25); B.seat.x = p[0]; B.seat.z = p[2]; B.seat.y = p[1] + 0.92 - 1.68; p = at(0, 0.06, 2.12); B.dog.x = p[0]; B.dog.y = p[1]; B.dog.z = p[2]; B.dog.yaw = B.yaw; if (OLIVER.ride === B.dog && OLIVER.keepSeat) OLIVER.keepSeat(); if (B.obj) { p = at(0, 0.25, B.aboard ? 1.3 : 0); B.obj.pos.set(p[0], p[1], p[2]); }
  // the oars: swung through the stroke about their rowlocks, the blades dipped for the pull
  const a = B.ph * 6.2832, sw = 0.52 * Math.sin(a) * (B.rowing ? 1 : 0.15), dip = B.rowing ? 0.14 * Math.max(0, Math.cos(a)) : 0, dir = B.dirZ || 1; if (B.oarL) B.oarL.rotation.set(0, -sw * dir * (B.turnL || 1), dip); if (B.oarR) B.oarR.rotation.set(0, sw * dir * (B.turnR || 1), -dip); void dt; }
part({ name: 'boat', at: [0, 500], r: 1500,
  build(g) { const m = model('boat', [1.7, 0.7, 5.5], { wx: 1 }); B.g = new THREE.Group(); B.g.add(m); g.add(B.g); stem(m, B.g); B.oarL = node(m, 'oar_left'); B.oarR = node(m, 'oar_right');
    for (const k in DOCK) { const mo = DOCK[k].moor, dz = k === 'main' ? 1 : -1; for (let i = 0; i < 40 && !free(mo[0], mo[1], mo[2]); i++) mo[1] += dz * 0.5; } if (!free(B.x, B.z, B.yaw)) { const mo = DOCK[B.at].moor; B.x = mo[0]; B.z = mo[1]; B.yaw = mo[2]; }
    B.obj = addObj({ name: 'the boat', mat: 'wood', size: 2.2, pos: new THREE.Vector3(B.x, SEA_Y + 0.25, B.z), r: 1.3, verbs: 'sr', far: 4.2, dyn: 1, isle: 'boat hull', field: () => B.aboard ? ['[W][S] row', '[A][D] turn her', '[Shift] harder', landing() ? '[E] step out' : ''] : ['[E] step in'] }); G.boatObj = B.obj; place(0); },
  frame(dt, t) { B.t = t; B.age = (B.age || 0) + dt; if (!B.aboard) { // left far behind, she is found at the dock on the walker's own shore
      if (Math.hypot(P.x - B.x, P.z - B.z) > 400) { const k = P.z > 500 ? 'isle' : 'main', mo = DOCK[k].moor; B.x = mo[0]; B.z = mo[1]; B.yaw = mo[2]; B.at = k; B.v = B.w = 0; } B.rowing = 0; place(dt); return; }
    let mz = 0, mx = 0; if (G.started && !G.panel && !G.photo && !G.rapt) { mz = Math.max(-1, Math.min(1, (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + (G.padZ || 0))); mx = Math.max(-1, Math.min(1, (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + (G.padX || 0))); }
    const row = Math.abs(mz) > 0.1 || Math.abs(mx) > 0.1, hard = keys.ShiftLeft ? 1 : 0, calm = clearAt(B.x, B.z), vmax = (hard ? VRUN : VMAX) * (1 - 0.3 * calm); B.rowing = row ? 1 : 0; B.dirZ = mz < -0.1 ? -1 : 1; B.turnL = mx > 0.1 && Math.abs(mz) < 0.1 ? -1 : 1; B.turnR = mx < -0.1 && Math.abs(mz) < 0.1 ? -1 : 1;
    if (row) { const p0 = B.ph; B.ph = (B.ph + dt / (hard ? STROKE * 0.8 : STROKE)) % 1; const pull = B.ph > 0.02 && B.ph < 0.4;
      // the catch: both blades go in, and the water answers where they do
      if (p0 > B.ph || (p0 < 0.02 && B.ph >= 0.02)) { B.strokes++; for (const sd of [-1, 1]) { const q = at(sd * 2.0, 0, 0.25); ring(q[0], q[2], 0.75, 0.42 + 0.2 * hard); if (A.ready) for (let i = 0; i < 3; i++) post({ type: 'bubble', f: 180 + 420 * Math.random(), a: 0.05 + 0.06 * Math.random(), p: [q[0], SEA_Y, q[2]] }); } if (A.ready) post({ type: 'strike', key: 'rowlock' + (B.strokes & 1), d: { mat: 'wood', size: 0.5, ring: 0.2, p: [B.x, SEA_Y + 0.5, B.z] }, vel: 0.1 + 0.08 * Math.random(), hard: 0.2 }); emit('boat', { type: 'catch', hard }); }
      if (pull) { B.v += (mz * vmax * 1.06 - B.v) * Math.min(1, dt * 1.6); B.w += (-mx * TURN - B.w) * Math.min(1, dt * 3.2); } }
    // way carried, and lost slowly; the turn dies sooner
    B.v -= B.v * Math.min(1, dt * (row ? 0.1 : 0.36)); B.w -= B.w * Math.min(1, dt * (row && Math.abs(mx) > 0.1 ? 0.3 : 1.6));
    const yaw = B.yaw + B.w * dt, s = Math.sin(yaw), c = Math.cos(yaw), slip = 0.22 * B.w * B.v, nx = B.x - s * B.v * dt + c * slip * dt, nz = B.z - c * B.v * dt - s * slip * dt;
    if (free(nx, nz, yaw)) { B.x = nx; B.z = nz; B.yaw = yaw; } else if (free(B.x, B.z, yaw)) { B.yaw = yaw; knock(B.v); B.v *= -0.12; } else { knock(B.v); B.v *= -0.12; B.w = 0; }
    place(dt);
    // water under her: a slap and gurgle against the planks, slow at rest, quicker with way on
    if (A.ready) { B.hullT -= dt * (0.9 + 2.6 * Math.min(1, Math.abs(B.v) / 3)); if (B.hullT <= 0) { B.hullT = 0.35 + 0.9 * Math.random(); const q = at((Math.random() - 0.5) * 1.2, -0.1, (Math.random() - 0.3) * 4); post({ type: 'bubble', f: 110 + 330 * Math.random() * (1 - 0.5 * calm), a: (0.025 + 0.035 * Math.random()) * (0.7 + 0.5 * Math.min(1, Math.abs(B.v) / 3)), p: [q[0], SEA_Y - 0.1, q[2]] }); if (Math.random() < 0.12) hull(0.05 + 0.05 * Math.random(), 0.1); } } } });
HOOKS.key.unshift(e => { if (e.code !== 'KeyE' || !G.started || G.panel || G.photo || G.rapt || !B.obj) return false; if (B.aboard) { if (G.target && G.target !== B.obj && !G.target.water) return false; return stepOut(); } if (G.target !== B.obj) return false; return stepIn(); });
keep('boat', () => ({ x: B.x, z: B.z, yaw: B.yaw, aboard: B.aboard, at: B.at, named: B.named || 0 }), s => { if (!s) return; B.named = s.named || 0; B.x = s.x; B.z = s.z; B.yaw = s.yaw; B.at = s.at || 'main'; B.v = B.w = 0; if (!free(B.x, B.z, B.yaw)) { const mo = DOCK[B.at].moor; B.x = mo[0]; B.z = mo[1]; B.yaw = mo[2]; } if (s.aboard) { B.aboard = true; setAfloat(true, B.seat); place(0); OLIVER.ride = B.dog; } else { B.aboard = false; OLIVER.ride = null; } });

// in the boat a line of words says where the other shore lies, how far, which way her bow points and which way to turn her: there is no map, and the sea is wide
// the timber her planks are fastened to at the bow: without it daylight came through the joint in a row of specks. Laid along the joint, found from the hull itself
function stem(m, g) { m.ready.then(ok => { if (!ok) return; let hull = null; m.traverse(c => { if (c.isMesh && /hull/.test(c.name + (c.parent ? c.parent.name : ''))) hull = c; }); if (!hull) return; g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), P = hull.geometry.attributes.position, v = new THREE.Vector3(), bins = {}; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(hull.matrixWorld).applyMatrix4(inv); if (Math.abs(v.x) > 0.03 || v.z > -2.05 || v.y < 0.2) continue; const k = Math.round(v.y / 0.12); if (!bins[k] || v.z > bins[k].z) bins[k] = v.clone(); }
    const pts = Object.keys(bins).map(Number).sort((a, b) => a - b).map(k => bins[k].setX(0)); if (pts.length < 3) return; const s = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.03, 8), hull.material.length ? hull.material[0] : hull.material); s.name = 'stem'; B.stem = pts.length; g.add(s); }); }
// Oliver's place: the little deck in her very bow. Found once, by looking down on her hull from above for the highest flat thing forward of the first bench
const _rc = new THREE.Raycaster(), _ro = new THREE.Vector3(), _rd = new THREE.Vector3(0, -1, 0);
function ledge() { if (!B.g || typeof B.bob !== 'number' || isNaN(B.bob)) return; let hull = null; B.g.traverse(c => { if (c.isMesh && /hull/.test(c.name + (c.parent ? c.parent.name : '')) && (!hull || c.geometry.attributes.position.count > hull.geometry.attributes.position.count)) hull = c; }); if (!hull) return; B.g.updateMatrixWorld(true); const P = hull.geometry.attributes.position, s = Math.sin(B.yaw), c = Math.cos(B.yaw), bins = {}; for (let i = 0; i < P.count; i++) { _ro.fromBufferAttribute(P, i).applyMatrix4(hull.matrixWorld); const dx = _ro.x - B.x, dz = _ro.z - B.z, fw = -(dx * s + dz * c), ax = dx * c - dz * s, up = _ro.y - (SEA_Y + B.bob); if (Math.abs(ax) > 0.16 || fw < 1.7 || fw > 2.6 || up > 0.9) continue; const k = Math.round(fw * 10); if (bins[k] === undefined || up > bins[k]) bins[k] = up; } B.prof = Object.keys(bins).map(k => [k / 10, +bins[k].toFixed(2)]); let best = null; for (const [fw, up] of B.prof) if (up > 0.3 && (!best || up > best[0] + 0.03 || (Math.abs(up - best[0]) <= 0.03 && fw > best[1]))) best = [up, fw]; B.ledge = best ? [best[0] + 0.01, Math.min(best[1] - 0.02, 2.5)] : [0.06, 2.12]; }
const PT = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], pt = d => PT[Math.round((((d % 360) + 360) % 360) / 45) % 8];
G.boatHint = () => { if (!B.aboard) return ''; const to = B.at === 'isle' ? 'main' : 'isle', m = DOCK[to].moor, dx = m[0] - B.x, dz = m[1] - B.z, d = Math.hypot(dx, dz), bear = Math.atan2(dx, -dz) * 180 / Math.PI, head = -B.yaw * 180 / Math.PI, diff = ((bear - head + 540) % 360) - 180, name = to === 'isle' ? 'the Quiet' : 'Fallow';
  if (d < 16) return name + '\'s dock is here   ·   E steps out'; return name + ' lies ' + pt(bear) + ', ' + String(Math.round(d)).padStart(3) + ' m   ·   her bow points ' + pt(head) + '   ·   ' + (Math.abs(diff) < 18 ? 'she is headed for it: W rows' : 'turn her to the ' + (diff > 0 ? 'right (D)' : 'left (A)')); };
G.boatMark = otherDock;
export { B as BOAT, DOCK, DECK, seats, stepIn, stepOut, landing, bows };
