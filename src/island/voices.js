// The island's own voices. Everything over there was made with a word for what it really is (isle: 'vinyl siding', 'crystal', 'buttress'): here each word is given its material in the
// engine, so a struck mailbox is thin sheet steel and a buttress is a hollow wooden wall. And what happens by itself is made to sound: drops in the forest, the cave and the mall, the
// lamps' hum (only close to them, and low), the birds whose song is wrong, the frogs. The suburb is kept quiet: the wind's bed is turned well down there and no mainland bird calls.
// Nobody heard any of this when it was written: every level here was set by measurement and by rule (low, soft, seldom, never the same twice), and is to be turned by ear.
import { mech } from './officework.js';
import { A, post } from '../core/audio.js';
import { deepOn, deepSet, deepOff } from '../core/deep.js';
import { objs, onAdd } from '../world/things.js';
import { region, ISLE } from '../world/land.js';
import { G, P } from '../game/state.js';
import { now, at } from '../game/stones.js';
import { part, on } from './index.js';
import { LAMPS as STREET } from './streets.js';
import { LOTS, lotAt } from './layout.js';
import { catScore } from './catscore.js';
import { deepAt } from '../core/deep.js';
import * as forest from './forest2.js';

// ---------- what each word is made of: [what the word holds, material, size times, more for the sound]
const WORDS = [[/crystal wall/, null], [/crystal/, 'crystal', 1], [/vinyl|siding/, 'vinyl', 1], [/hollow plastic|wheelie|slide/, 'hplastic', 1], [/laminate/, 'laminate', 1], [/ceiling tile/, 'ceiltile', 1], [/carpet|upholster|curtain/, 'carpet', 1],
  [/balustrade glass|glass door|plate glass|window|skylight/, 'plateglass', 1], [/acrylic/, 'acrylic', 1], [/neon/, 'neon', 1], [/leaf/, 'wetleaf', 1], [/buttress/, 'buttress', 1], [/liana|root/, 'liana', 1], [/fungus/, 'fungus', 1],
  [/fibreglass|mannequin|horse/, 'fibre', 1], [/mailbox|sheet steel|sign|enamelled|shutter|trolley|galvanised|car body|hoop|payphone casing|machine|cabinet|locker/, 'sheetal', 1], [/chain-link/, 'fence', 1], [/concrete|fin\b|kerb/, 'cpanel', 1],
  [/light pole|lamp post|steel rail|chrome rail|handrail|bicycle|steel pole/, 'hpole', 1], [/sodium lamp|mercury lamp/, 'plateglass', 0.4]];
function retune(o) { if (!o || !o.isle || o.isleDone) return; o.isleDone = 1; for (const [re, mat, k] of WORDS) if (re.test(o.isle)) { if (!mat) return; o.mat = mat; o.d.mat = mat; if (k !== 1) { o.size = (o.size || 1) * k; o.d.size = (o.d.size || 1) * k; } return; } }
for (const o of objs) retune(o); onAdd.push(retune);

// ---------- small things that fall: a drop on a leaf, in water, on the ground, on a trunk, on rock, on crystal. Seldom enough to be single sounds, and only near
const DROP = { t: 0, n: 0 }, near = (p, d) => Math.hypot(p.x - P.x, p.z - P.z) < d;
function drop(d) { if (!A.ready || !d || !near(d, 16)) return; const t = performance.now(); if (t - DROP.t < 140) return; DROP.t = t; DROP.n++; const p = [d.x, d.y === undefined ? P.y : d.y, d.z], onW = d.on || 'ground', s = 0.6 + 0.8 * Math.random();
  if (onW === 'water') { post({ type: 'bubble', f: 420 + 900 * Math.random(), a: 0.05 + 0.07 * Math.random(), p }); return; }
  const mat = onW === 'leaf' ? 'wetleaf' : onW === 'trunk' ? 'buttress' : onW === 'crystal' ? 'crystal' : onW === 'rock' ? 'stone' : 'earth', size = onW === 'leaf' ? 0.5 + 0.9 * (d.size || s) : onW === 'trunk' ? 1.6 : onW === 'crystal' ? 0.35 + 0.3 * Math.random() : 0.5;
  post({ type: 'strike', key: 'idrop' + (DROP.n % 5), d: { mat, size, ring: onW === 'crystal' ? 1.1 : 0.6, p, rf: 4 }, vel: (onW === 'leaf' ? 0.16 : onW === 'crystal' ? 0.1 : 0.08) * (0.6 + 0.8 * Math.random()), hard: onW === 'crystal' ? 0.6 : 0.3 }); }
on('drop', drop); on('drip', drop);

// ---------- the lamps hum, and only for somebody close: low, soft, gone by a few metres. The street lamps beat slowly against the mains; the forest's nine are in tune with one another
const HUM = { id: null, lamp: null, g: 0 }, FHZ = [160, 200, 240, 160, 200, 240, 120, 160, 200];
function hum(dt) { if (!A.ready) return; let best = null, bd = 6.5, hz = 120, kind = 0; for (const l of STREET) { if (l.k < 0.5) continue; const d = Math.hypot(l.x - P.x, l.y - (P.y + 1.6), l.z - P.z); if (d < bd) { bd = d; best = l; hz = 120 + (l.n % 3) * 0.7; kind = 0; } }
  (forest.LAMPS || []).forEach((l, i) => { const x = l.x !== undefined ? l.x : l[0], z = l.z !== undefined ? l.z : l[1], y = l.y !== undefined ? l.y : P.y + 4, d = Math.hypot(x - P.x, y - (P.y + 1.6), z - P.z); if (d < bd) { bd = d; best = { x, y, z, n: 100 + i }; hz = FHZ[i % FHZ.length]; kind = 1; } });
  const want = best ? Math.pow(1 - bd / 6.5, 2) * (kind ? 0.05 : 0.04) : 0; HUM.g += (want - HUM.g) * Math.min(1, dt * 3);
  if (best && (!HUM.id || HUM.lamp !== best.n)) { if (HUM.id) deepOff(HUM.id); HUM.id = 'ihum'; HUM.lamp = best.n; deepOn('fm', 'ihum', { hz, vel: 0.5, pos: [best.x, best.y, best.z], rf: 3, g: HUM.g, p: { algo: 0, level1: 120, level2: 26, level3: 10, level4: 0, ratio1: 1, ratio2: 2, ratio3: 3, feedbk: 6, atk: 60, dec: 100, sus: 127, rel: 60, cut: 54, res: 4 } }); }
  else if (HUM.id) { if (!best && HUM.g < 0.002) { deepOff(HUM.id); HUM.id = null; HUM.lamp = null; } else deepSet(HUM.id, { g: HUM.g }); } }

// ---------- the birds whose song is wrong, and the frogs. A call is a phrase of notes on the formant voice, each handed over with its own time on the engine's clock.
// Never two of one kind at once (the animals themselves see to that), never the same twice (every phrase is drawn afresh), never shrill (nothing above 4 kHz), and quiet
let callN = 0; const rnd = (a, b) => a + (b - a) * Math.random();
const note = (id, t, hz, dur, g, pos, p, bend) => { at(t, { type: 'deep', op: 'on', kind: 'fm', id, hz, vel: 0.6, pos, rf: 9, g, dur, p, bend }); };
function call(e) { if (!A.ready || !e || !e.at) return; const pos = Array.isArray(e.at) ? e.at : [e.at.x, e.at.y, e.at.z]; if (Math.hypot(pos[0] - P.x, pos[2] - P.z) > 90) return; const t0 = now() + 0.06, id = 'icall' + (callN++ % 4), k = e.kind || '';
  if (/streetlamp/.test(k)) { // too many notes, in steps that are no scale's, falling where a bird's would rise; its second call is the same a quarter tone lower
    const n = 7 + Math.floor(Math.random() * 7), second = e.mood === 'again' || e.second; let hz = rnd(2300, 3100) * (second ? 0.9715 : 1), t = t0; const seed = e.seed || 0; void seed; for (let i = 0; i < n; i++) { const d = rnd(0.05, 0.11); note(id + i % 2, t, hz, d, 0.05, pos, { algo: 2, level1: 110, level2: 60, level3: 0, level4: 0, ratio1: 1, ratio2: 3, form: 'ee', morph: 40, moddec: 30, atk: 2, dec: 30, sus: 40, rel: 20, cut: 100 }, [rnd(-0.6, 0.3), d]); hz *= Math.pow(2, -rnd(130, 170) / 1200 * (Math.random() < 0.8 ? 1 : -1)); if (hz < 1300) hz *= 2.1; t += d + rnd(0.02, 0.07); } }
  else if (/wader/.test(k)) { const hz = rnd(520, 700), d = rnd(1.1, 1.7); note(id, t0, hz, d, 0.06, pos, { algo: 0, level1: 118, level2: 30, level3: 0, level4: 0, form: 'oo', morph: 20, atk: 30, dec: 90, sus: 100, rel: 50, cut: 80 }, [0, 0.01]); at(t0 + 0.01, { type: 'deep', op: 'set', id, hz: hz * Math.pow(2, -7 / 12) }); note(id + 'b', t0 + d * 0.5, hz * 0.49, d * 0.6, 0.05, pos, { algo: 0, level1: 118, level2: 40, form: 'hollow', morph: 60, atk: 40, dec: 90, sus: 100, rel: 60, cut: 70 }); }
  else if (/canopy/.test(k)) { const hz = rnd(180, 240); note(id, t0, hz, 0.09, 0.09, pos, { algo: 0, level1: 120, level2: 20, form: 'hollow', atk: 0, dec: 30, sus: 0, rel: 20, cut: 60 }); note(id, t0 + rnd(0.16, 0.24), hz * 0.94, 0.09, 0.08, pos, { algo: 0, level1: 120, level2: 20, form: 'hollow', atk: 0, dec: 30, sus: 0, rel: 20, cut: 60 }); note(id + 'b', t0 + rnd(0.5, 0.8), hz * 1.5, rnd(0.5, 0.9), 0.06, pos, { algo: 0, level1: 110, level2: 50, form: 'ah', morph: 10, fseq: 'bloom', frate: 0.6, atk: 40, dec: 80, sus: 90, rel: 60, cut: 84 }, [-5, 0.5]); }
  else if (/frog/.test(k)) { const hz = e.hz || 600 + 500 * ((callN * 0.618) % 1); note(id, t0, hz, 0.05, 0.035, pos, { algo: 0, level1: 120, level2: 70, ratio2: 2, form: 'nasal', atk: 0, dec: 26, sus: 0, rel: 14, cut: 92 }, [1.5, 0.03]); }
  else if (/glider/.test(k)) post({ type: 'strike', key: 'iglide', d: { mat: 'carpet', size: 0.5, p: pos, rf: 4 }, vel: 0.06, hard: 0.2 }); }
on('call', call);

// ---------- the machines of the office and what else moves by itself indoors. Each is a small mechanism made of the engine's own blows and of the formant voice, low and short, never a tone that stands
const fmNote = (id, t, hz, dur, g, pos, p) => at(t, { type: 'deep', op: 'on', kind: 'fm', id, hz, vel: 0.6, pos, rf: 5, g, dur, p });
const tick = (t, key, mat, size, pos, vel, hard) => at(t, { type: 'strike', key, d: { mat, size, p: pos, rf: 4 }, vel, hard: hard === undefined ? 0.5 : hard });
const BUZZ = { algo: 0, level1: 110, level2: 90, level3: 40, level4: 0, ratio1: 1, ratio2: 2, ratio3: 5, wave1: 'saw', feedbk: 30, atk: 0, dec: 20, sus: 110, rel: 6, cut: 78, res: 10 }, MOTOR = { algo: 0, level1: 120, level2: 60, level3: 0, level4: 0, ratio1: 1, ratio2: 3, feedbk: 20, atk: 20, dec: 60, sus: 110, rel: 30, cut: 50 }, BELL = { algo: 2, level1: 110, level2: 70, level3: 0, level4: 0, ratio1: 1, ratio2: 3.5, moddec: 50, atk: 0, dec: 70, sus: 0, rel: 60, cut: 96 };
let mN = 0;
function machine(e) { if (!A.ready || !e || !e.at || Math.hypot(e.at[0] - P.x, e.at[2] - P.z) > 40) return; const p = e.at, t = now() + 0.03, k = 'imach' + (mN++ % 4), w = e.what || ''; if (mech(w, e.kind, p, t, e.st)) return;
  if (w === 'line') { for (let i = 0; i < 14; i++) tick(t + i * 0.047 + Math.random() * 0.006, k + (i & 1), 'hplastic', 0.22, p, 0.05 + 0.04 * Math.random(), 0.7); fmNote(k, t, 372 + 20 * Math.random(), 0.66, 0.035, p, BUZZ); tick(t + 0.72, k + 'r', 'laminate', 0.7, p, 0.14, 0.4); tick(t + 0.9, k + 'p', 'hplastic', 0.3, p, 0.07, 0.6); }
  else if (w === 'send') { const f = [1171, 1907, 1489, 2233, 987]; let tt = t; for (let i = 0; i < 9; i++) { const d = 0.09 + 0.1 * Math.random(); fmNote(k + (i & 1), tt, f[(i * 2 + (Math.random() * 2 | 0)) % f.length] * (0.985 + 0.03 * Math.random()), d, 0.018, p, { algo: 0, level1: 110, level2: 0, level3: 0, level4: 0, atk: 0, dec: 10, sus: 120, rel: 4, cut: 90 }); tt += d + 0.02; } fmNote(k + 'm', tt + 0.1, 92, 1.4, 0.03, p, MOTOR); for (let i = 0; i < 6; i++) tick(tt + 0.2 + i * 0.21, k + 'g', 'hplastic', 0.25, p, 0.04, 0.5); }
  else if (/copy|scan|lamp/.test(w)) { fmNote(k, t, 140, 1.6, 0.03, p, MOTOR); at(t + 0.02, { type: 'deep', op: 'set', id: k, hz: 210 }); tick(t + 1.7, k + 'c', 'sheetal', 1.2, p, 0.12, 0.4); }
  else if (/glug|bubble|cooler/.test(w)) { for (let i = 0; i < 4; i++) at(t + i * 0.13 + Math.random() * 0.05, { type: 'bubble', f: 160 + 140 * Math.random(), a: 0.09, p }); }
  else if (/shred/.test(w)) { fmNote(k, t, 118, 1.1, 0.03, p, BUZZ); }
  else if (/tick|clock/.test(w)) tick(t, k, 'hplastic', 0.12, p, 0.02, 0.8);
  else tick(t, k, /key|button|press/.test(w) ? 'hplastic' : 'laminate', 0.2, p, 0.07 + 0.04 * Math.random(), 0.7); }
on('office', machine);
// the lift: a click when it is called, a low run while it moves, and on arriving a chime that is a little flat
on('lift', e => { if (!A.ready || !e) return; const p = [P.x, P.y + 1.4, P.z], t = now() + 0.03; if (e.e === 'call') tick(t, 'ilift', 'hplastic', 0.2, p, 0.08, 0.7); else if (e.e === 'move') fmNote('iliftm', t, 54, 2.2, 0.035, p, MOTOR); else if (e.e === 'arrive') { fmNote('iliftc', t, 880 * 0.972, 1.1, 0.04, p, BELL); fmNote('iliftd', t + 0.32, 659.3 * 0.972, 1.3, 0.035, p, BELL); } else if (e.e === 'open') { tick(t, 'ilifto', 'sheetal', 2, p, 0.07, 0.3); tick(t + 0.5, 'ilifto', 'sheetal', 2.2, p, 0.05, 0.3); } });
// a telephone in a house: two bells a hair apart, beating, in short bursts
on('phone', e => { if (!A.ready || !e || e.type !== 'ring' || !e.pos) return; const p = [e.pos.x, e.pos.y, e.pos.z], t = now() + 0.03; for (let i = 0; i < 8; i++) { fmNote('iring' + (i & 1), t + i * 0.052, 1318, 0.05, 0.03, p, BELL); fmNote('irinb' + (i & 1), t + i * 0.052 + 0.004, 1344, 0.05, 0.026, p, BELL); } });

// ---------- two cats behind a house, once. After the walker has been among the houses most of a minute, on a street and not indoors, from behind the nearest house but one: never seen
const CATS = { done: 0, t: 0, n: 0, at: null };
function cats(dt) { if (CATS.done || !A.ready || G.afloat || G.panel) return; const mine = lotAt(P.x, P.z, 0), near = LOTS.map(l => [Math.hypot(l.at[0] - P.x, l.at[1] - P.z), l]).filter(q => q[0] < 60 && q[1] !== mine).sort((a, b) => a[0] - b[0]); if (near.length < 2 || mine) return; CATS.t += dt; if (CATS.t < 45 || Math.random() > dt / 12) return;
  const l = near[Math.min(1, near.length - 1)][1], dx = l.at[0] - P.x, dz = l.at[1] - P.z, d = Math.hypot(dx, dz) || 1, x = l.at[0] + dx / d * 9, z = l.at[1] + dz / d * 9, y = P.y - 1.2, t0 = now() + 0.2; CATS.done = 1; CATS.n++; CATS.at = [x, z];
  for (const [t, op, o] of catScore(x, y, z)) { if (op === 'strike') at(t0 + t, Object.assign({ type: 'strike' }, o)); else deepAt(t0 + t, op, o); } A.hark('cats'); }
// ---------- the quiet: over the island's streets the air's own bed is turned down four times and more, and nothing of the mainland's calls. The forest has its own life and is let be a little louder
part({ name: 'isle-voices', at: [ISLE.x, ISLE.z], r: 330, frame(dt) { const here = P.z > 600 && region(P.x, P.z) === 'isle' || P.z > 640, deep = forest.depth ? forest.depth(P.x, P.z) : 0; G.onIsle = here; G.isleQuiet = here ? 0.22 + 0.3 * deep : 1; hum(dt); if (here && deep < 0.05) cats(dt); }, sleep() { G.onIsle = false; G.isleQuiet = 1; if (HUM.id) { deepOff(HUM.id); HUM.id = null; } } });
export { retune, drop, call, HUM, WORDS, CATS };
