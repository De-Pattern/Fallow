// What is live. For the two coils (9, mics.js): every electric thing in the country, what kind of field it has (src/emf.js), how far off it can be felt, and what it is doing now. Things are known by their names, wherever they stand;
// what has no name to be looked at (lamps, tubes in a ceiling, a flex along a floor, the bus bars of the substation) is added here. A thing keeps its own dice for good, so it is always itself; its voice begins anew each time it is come upon.
import { G, P } from './state.js';
import { objs } from '../world/things.js';
import { PLACE } from '../world/places.js';
import { LAMPLIST } from '../island/lamps.js';
import { OFFICE } from '../island/office.js';
import { NTAPES } from '../north/tapes.js';
import { WORKS } from '../below/works.js';
import { PANEL } from '../below/panel.js';
import { WIRE } from './wire.js';
import { RADIO } from './radio.js';
import { BOX } from './box.js';
import { S as SEQ } from './composer.js';
import { wx as WX } from './weather.js';
import { A } from '../core/audio.js';

const clamp = (x, a, b) => x < a ? a : x > b ? b : x, main = () => (G.power > 0 ? 1 : 0), wave = (s, t) => 0.5 + 0.5 * Math.sin(t * s + 1.7 * Math.sin(t * s * 0.37));
// the photocopier while a page goes through it
const copying = o => { const st = OFFICE.THINGS && OFFICE.THINGS.find(q => q.o === o); return !!(st && st.cp && st.cp.busy); };
const rolling = () => { const d = (A.viz && A.viz.deck) || []; return d[0] ? 1 : 0; };
// [the name, its kinds, how far off in metres, what it does: load, busy, fault (0 to 1), and g, how much of it there is; nothing if it is dead]
const T = [
  // the substation. The line that comes in is always live, whether or not the yard has been switched on
  [/^transformer$/, ['grid', 'mains', 'coil'], 24, t => ({ load: main() ? 0.95 : 0.55, busy: main() ? 0.9 : 0.6, fault: 0.35 + 0.3 * wave(0.21, t) })],
  [/^switchgear$/, ['coil', 'arc'], 10, t => ({ load: main() ? 0.9 : 0.4, busy: main() ? 0.85 : 0.45, fault: 0.5 * wave(0.3, t) })],
  [/^busbar$/, ['arc', 'grid'], 14, t => ({ load: main() ? 0.9 : 0.5, busy: main() ? 0.9 : 0.5, fault: 0.4 + 0.5 * wave(0.17, t) })],
  [/^insulator$/, ['arc'], 7, t => ({ load: 0.6, busy: 0.4 + 0.5 * wave(0.4, t), fault: 0.6 })],
  [/^lamp standard$/, ['lamp'], 9, () => main() ? { load: 0.8, busy: 0.4, fault: 0.3 } : null],
  [/^(street lamp|lamp head)$/, ['lamp', 'mains'], 8, () => main() ? { load: 0.6, busy: 0.7, fault: 0.6 } : null],
  // the transmitter and what stands with it
  [/^transmitter$/, ['radio', 'supply'], 20, () => ({ load: 0.9, busy: 0.8, fault: 0.2 })], [/^the mast$/, ['radio'], 26, () => ({ load: 0.8, busy: 0.6, fault: 0.15 })], [/^valve$/, ['supply'], 3, () => ({ load: 0.7, busy: 0.3, fault: 0.15 })], [/^(transistor in the rack|buzzer on the wall)$/, ['logic'], 2.4, () => ({ load: 0.5, busy: 0.4, fault: 0.1 })],
  // camp
  [/^the receiver$/, ['radio', 'supply'], 4.5, t => RADIO.on ? { load: 0.75, busy: 0.35 + 0.6 * clamp(RADIO.lv * 3, 0, 1), fault: 0.15 } : { load: 0.12, busy: 0.12 + 0.1 * wave(0.1, t), fault: 0.05 }],
  [/^the sampler$/, ['logic', 'supply'], 3.6, () => ({ load: BOX.play ? 0.85 : 0.4, busy: BOX.play ? 0.95 : 0.3, fault: 0.1 })],
  [/^four-track$/, ['motor', 'supply'], 3.6, () => rolling() ? { load: 0.8, busy: 0.75, fault: 0.12 } : { load: 0.18, busy: 0.15, fault: 0.05 }],
  [/^a reel-to-reel$/, ['motor', 'mains'], 4, () => WIRE.reel && WIRE.reel.on ? { load: 0.85, busy: 0.8, fault: 0.15 } : { load: 0.2, busy: 0.12, fault: 0.05 }],
  [/^the field computer$/, ['logic', 'screen'], 3.8, () => ({ load: SEQ.playing ? 0.85 : 0.5, busy: SEQ.playing ? 0.95 : 0.45, fault: 0.1 })],
  [/^loudspeaker$/, ['coil'], 2.6, () => { const l = (A.viz && A.viz.spk && A.viz.spk[0]) || 0; return G.spk && G.spk.on ? { load: 0.8, busy: clamp(0.4 + l * 3, 0, 1), fault: 0.05 } : null; }],
  [/^a dead engine$/, ['coil', 'motor'], 7, () => WIRE.eng && WIRE.eng.on ? { load: 0.9, busy: 0.9, fault: 0.35 } : null], [/^a small motor$/, ['motor'], 2.4, o => o && main() ? { load: 0.6, busy: 0.7, fault: 0.3 } : null],
  [/^a downed telephone line/, ['stray', 'mains'], 5, () => ({ load: main() ? 0.8 : 0.35, busy: 0.5, fault: 0.3 })], [/^guy wire$/, ['stray'], 5, () => ({ load: 0.7, busy: 0.5, fault: 0.1 })], [/^soldering bench$/, ['gadget'], 3, () => ({ load: 0.4, busy: 0.3, fault: 0.1 })],
  // the tunnels
  [/^a board of relays$/, ['coil', 'grid', 'logic'], 8, t => ({ load: 0.5 + 0.4 * WORKS.pow, busy: 0.55 + 0.4 * wave(0.23, t), fault: 0.3 })], [/^a panel of old test gear$/, ['supply', 'gadget', 'screen'], 5, () => ({ load: 0.5 + 0.3 * WORKS.pow, busy: PANEL.open ? 0.85 : 0.5, fault: 0.25 })],
  [/^a cable, worn to the copper$/, ['arc', 'mains'], 5, t => ({ load: 0.7, busy: 0.6 + 0.3 * wave(0.5, t), fault: 0.8 })], [/^the crown, bolted steel$/, ['grid', 'coil'], 9, () => ({ load: 0.8, busy: 0.7, fault: 0.4 })],
  // the Quiet: the houses and the street
  [/^(the|a) television$/, ['screen', 'supply'], 5, (t, o) => NTAPES.dead && o === NTAPES.o ? null : ({ load: 0.75, busy: 0.6, fault: 0.12 })], [/^the video recorder$/, ['motor', 'gadget'], 2.4, () => ({ load: 0.5, busy: 0.5, fault: 0.1 })], [/^the fridge$/, ['motor', 'mains'], 3.4, () => ({ load: 0.8, busy: 0.4, fault: 0.12 })], [/^the (ceiling )?fan('s .*)?$/, ['motor'], 3, () => ({ load: 0.6, busy: 0.7, fault: 0.15 })], [/^(the wall phone|a telephone|the payphones|a desk phone|a payphone's handset)$/, ['gadget'], 2.2, () => ({ load: 0.4, busy: 0.35, fault: 0.05 })], [/^a toy keyboard$/, ['gadget'], 2, () => ({ load: 0.5, busy: 0.4, fault: 0.1 })],
  [/^a wooden pole$/, ['mains', 'grid'], 11, () => ({ load: 0.7, busy: 0.55, fault: 0.2 }), 6], [/^a streetlight$/, ['lamp', 'mains'], 10, () => ({ load: 0.8, busy: 0.5, fault: 0.25 })], [/^a lamp post$/, ['lamp', 'mains'], 9, () => ({ load: 0.7, busy: 0.6, fault: 0.4 }), 2], [/^the lamp$/, ['lamp', 'supply'], 8, () => ({ load: 0.9, busy: 0.4, fault: 0.2 })], [/^a mailbox$/, [], 0, () => null],
  // the office
  [/^(a|the) computer$/, ['logic', 'screen', 'beeps'], 3.6, () => ({ load: 0.7, busy: 0.7, fault: 0.1 })], [/^a dot-matrix printer$/, ['motor', 'logic'], 3, () => ({ load: 0.5, busy: 0.5, fault: 0.1 })], [/^a laser printer$/, ['motor', 'beeps', 'logic'], 4.2, () => ({ load: 0.5, busy: 0.5, fault: 0.1 })], [/^a photocopier$/, ['scan', 'beeps', 'supply'], 4, (t, o) => copying(o) ? { load: 0.9, busy: 0.95, fault: 0.15 } : { load: 0.55, busy: 0.4, fault: 0.12 }], [/^a fax machine$/, ['gadget', 'scan', 'beeps'], 4, () => ({ load: 0.5, busy: 0.6, fault: 0.1 })], [/^an electric typewriter$/, ['motor'], 2.4, () => ({ load: 0.5, busy: 0.3, fault: 0.08 })], [/^an adding machine$/, ['gadget', 'beeps'], 2.6, () => ({ load: 0.4, busy: 0.3, fault: 0.05 })], [/^an intercom$/, ['gadget'], 2.4, () => ({ load: 0.5, busy: 0.5, fault: 0.2 })], [/^a wall clock$/, ['gadget'], 1.8, () => ({ load: 0.3, busy: 0.6, fault: 0 })], [/^a vending machine$/, ['motor', 'lamp', 'supply'], 4.5, () => ({ load: 0.8, busy: 0.5, fault: 0.2 })], [/^the lift$/, ['grid', 'motor', 'coil'], 7, () => ({ load: 0.7, busy: 0.6, fault: 0.25 })],
  // the mall
  [/^a neon tube$/, ['lamp', 'supply'], 5.5, () => ({ load: 0.9, busy: 0.7, fault: 0.45 })], [/^(an arcade stick|arcade buttons|a dead game)$/, ['screen', 'logic'], 4, () => ({ load: 0.6, busy: 0.7, fault: 0.35 })], [/^the photo booth's curtain$/, ['supply', 'lamp'], 3.6, () => ({ load: 0.6, busy: 0.5, fault: 0.2 })], [/^the kiddie ride$/, ['motor'], 3, () => ({ load: 0.4, busy: 0.4, fault: 0.3 })], [/^an escalator's (steps|handrail)$/, ['motor', 'mains'], 5, () => ({ load: 0.35, busy: 0.3, fault: 0.4 })], [/^a change machine$/, ['logic', 'gadget'], 2.8, () => ({ load: 0.5, busy: 0.5, fault: 0.2 })], [/^a turntable$/, ['motor'], 2.4, () => ({ load: 0.4, busy: 0.4, fault: 0.1 })], [/^the projector$/, ['motor', 'lamp'], 4, () => ({ load: 0.7, busy: 0.7, fault: 0.2 })], [/^a dead monitor$/, ['screen'], 3, () => ({ load: 0.25, busy: 0.2, fault: 0.5 })], [/^(the popcorn cart|a cold range|a hood dryer)$/, ['mains'], 3, () => ({ load: 0.4, busy: 0.4, fault: 0.2 })], [/^the directory$/, ['lamp'], 3.4, () => ({ load: 0.6, busy: 0.4, fault: 0.3 })], [/^the hood of the wagon$/, ['coil', 'arc'], 5, () => ({ load: 0.8, busy: 0.8, fault: 0.35 })],
];
const row = new Map(), rowOf = n => { let r = row.get(n); if (r === undefined) { r = T.find(q => q[0].test(n)) || null; row.set(n, r); } return r; };
// four numbers that are this thing's own, from what it is called and where it stands
function diceOf(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); const o = []; for (let i = 0; i < 4; i++) { h = (Math.imul(h ^ h >>> 15, 2246822519) + 1013904223) | 0; o.push(((h ^ h >>> 13) >>> 0) / 4294967296); } return o; }
const dice = new Map(), diceFor = id => { let d = dice.get(id); if (!d) { if (dice.size > 400) dice.clear(); dice.set(id, d = diceOf(id)); } return d; };
// ---------- what cannot be looked at but is live
const EXTRA = []; // () => a list of { id, name, kinds, x, y, z, reach, s } or with a line of points instead of a place
const extra = f => EXTRA.push(f);
extra(() => { const L = []; for (const l of LAMPLIST) { if (l.k < 0.05 || l.fire || l.noField || (l.c !== undefined && (l.c === 0xff9a4a || l.c === 0xffa257 || l.c === 0xffd9a8))) continue; if (Math.abs(l.x - P.x) > 12 || Math.abs(l.z - P.z) > 12) continue; if (l.c === 0xa8c2d4 || l.c === 0x9fb2c4) continue; /* the light of a television is not a lamp */ L.push({ id: 'lamp' + Math.round(l.x * 4) + ',' + Math.round(l.z * 4), name: 'a lamp', kinds: ['lamp'], x: l.x, y: l.y, z: l.z, reach: 9, s: { load: 0.4 + 0.6 * Math.min(1, l.k), busy: 0.4, fault: 0.25 } }); } return L; });
extra(() => { const O = OFFICE.OF; if (!O || !O.inside || !OFFICE.toW) return []; const L = [], s = clamp(O.band | 0, 0, 2); for (const t of (OFFICE.LIGHTS() || [])[s] || []) { if (t.dead) continue; const w = OFFICE.toW(t.x, t.z), x = Array.isArray(w) ? w[0] : w.x, z = Array.isArray(w) ? w[w.length - 1] : w.z; if (Math.abs(x - P.x) > 5 || Math.abs(z - P.z) > 5) continue; L.push({ own: 0.5, id: 'tube' + s + Math.round(t.x * 4) + ',' + Math.round(t.z * 4), name: 'the tubes overhead', kinds: ['lamp'], x, y: P.y + (t.ceil || 2.6), z, reach: 4.2, s: { load: 0.7, busy: t.fail ? 0.9 : 0.35, fault: t.fail ? 0.9 : 0.12 } }); } return L; });
// the television in the igloo, its flex and its socket: while it is plugged in
extra(() => { const F = NTAPES.live; if (!F) return []; const L = [{ id: 'iglooSocket', name: 'the socket', kinds: ['mains', 'supply'], x: F.socket[0], y: F.socket[1], z: F.socket[2], reach: 3.2, s: { load: F.on ? 0.8 : 0.3, busy: F.on ? 0.5 : 0.25, fault: F.on ? 0.3 : 0.6 } }]; if (F.on && F.flex) L.push({ id: 'iglooFlex', name: 'the flex', kinds: ['mains'], line: F.flex, reach: 1.6, s: { load: 0.75, busy: 0.4, fault: 0.15 } }); return L; });
extra(() => { const p = PLACE.tf; if (!p || Math.abs(p[0] - P.x) > 30 || Math.abs(p[2] - P.z) > 30) return []; const m = main(); return [{ id: 'subcab', name: 'the cables under the yard', kinds: ['mains', 'grid'], line: [[p[0], p[1] - 1.3, p[2]], [p[0] + 4.7, p[1] - 1.3, p[2] - 1.5], [p[0] + 6.1, p[1] - 1.3, p[2] + 6.1], [p[0] - 3.5, p[1] - 1.3, p[2] + 5]], reach: 6, s: { load: 0.5 + 0.45 * m, busy: 0.6, fault: 0.3 } }]; });
// ---------- what the coils are near
const nearOn = (L, x, y, z) => { let b = null, bd = 1e9; for (let i = 0; i < L.length - 1; i++) { const p = L[i], q = L[i + 1], ax = q[0] - p[0], ay = q[1] - p[1], az = q[2] - p[2], u = clamp(((x - p[0]) * ax + (y - p[1]) * ay + (z - p[2]) * az) / (ax * ax + ay * ay + az * az + 1e-9), 0, 1), X = p[0] + ax * u, Y = p[1] + ay * u, Z = p[2] + az * u, d = (X - x) ** 2 + (Y - y) ** 2 + (Z - z) ** 2; if (d < bd) { bd = d; b = [X, Y, Z]; } } return b; };
let had = new Set();
// own: a tube in a ceiling is a background and gives way (0.5); what is being looked at comes forward (1.7)
// at: where the coils are; look: which way they face (a unit vector); most: how many fields at once
function sense(at, look, most, t) { const C = [], rx = -look.z, rz = look.x, rl = Math.hypot(rx, rz) || 1;
  const put = (id, name, kinds, x, y, z, big, reach, s, own = 1) => { let dx = x - at.x, dy = y - at.y, dz = z - at.z; const D = Math.hypot(dx, dy, dz), d = Math.max(0, D - big); if (d > reach || !s) return; dx /= D + 1e-6; dy /= D + 1e-6; dz /= D + 1e-6; const face = dx * look.x + dy * look.y + dz * look.z, side = D < 0.15 ? 0 : (dx * rx + dz * rz) / rl, turn = 0.62 + 0.38 * face, edge = Math.min(1, (1 - d / reach) * 3.5), near = clamp(turn / (1 + Math.pow(d / (reach * 0.2), 1.5)), 0, 1), dc = diceFor(id);
    kinds.forEach((f, k) => { const n = near * (k ? 0.82 - 0.14 * k : 1), key = id + '|' + f; C.push({ id: key, name, f, near: n, load: clamp(s.load, 0, 1), busy: clamp(s.busy, 0, 1), fault: clamp(s.fault || 0, 0, 1), d: k ? dc.map((v, i) => (v + k * 0.37 + i * 0.11) % 1) : dc, l: clamp(1 - 0.75 * Math.max(0, side), 0, 1), r: clamp(1 + 0.75 * Math.min(0, side), 0, 1), g: edge * (k ? 0.75 : 1) * Math.min(1, own), w: n * edge * own * (had.has(key) ? 1.25 : 1) * (k ? 0.8 : 1) }); }); };
  for (const o of objs) { if (!o.pos || o.gone) continue; const r = rowOf(o.name); if (!r || !r[1].length) continue; const up = r[4] || 0, x = o.pos.x, z = o.pos.z, m = r[2] + 2; if (x - at.x > m || at.x - x > m || z - at.z > m || at.z - z > m) continue; const s = r[3](t, o); if (!s) continue; let y = o.pos.y; if (up) y = clamp(at.y, y, y + up); /* a pole is live from top to bottom */ put(o.name + Math.round(x * 3) + ',' + Math.round(z * 3), o.name, r[1], x, y, z, Math.min(0.8, (o.r || 0.3) * 0.5), r[2], s, o === G.target ? 1.7 : 1); }
  for (const f of EXTRA) for (const e of f()) { const p = e.line ? nearOn(e.line, at.x, at.y, at.z) : [e.x, e.y, e.z]; put(e.id, e.name, e.kinds, p[0], p[1], p[2], 0.05, e.reach, e.s, e.own); }
  C.sort((a, b) => b.w - a.w); const L = C.slice(0, most), top = L[0] || null, open = !G.under && !G.below && !G.inWoods && !G.burrow;
  // under everything, the country's own: far lightning, the grid a long way off, a beacon. It is hidden by anything near
  if (L.length < most) { const q = top ? top.near : 0; L.push({ id: 'stray|' + (open ? 'out' : 'in'), name: '', f: 'stray', near: open ? 0.55 : 0.2, load: clamp(0.3 + 0.7 * (G.flash || 0) + 0.4 * (WX.rain || 0), 0, 1), busy: clamp((G.flash || 0) * 2 + 0.35 + 0.3 * (WX.rain || 0), 0, 1), fault: 0.1, d: diceFor('stray' + Math.floor(P.x / 60) + ',' + Math.floor(P.z / 60)), l: 1, r: 1, g: 1 - 0.8 * clamp(q * 1.6, 0, 1), w: 0 }); }
  had = new Set(L.map(q => q.id)); return { list: L, top }; }
// the names it knows, for the test
const known = n => { const r = rowOf(n); return r && r[1].length ? r[1] : null; };
export { sense, known, extra, T as FIELDS };
