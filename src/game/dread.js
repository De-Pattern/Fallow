// The dread: eleven rare events (dreadvoices.js, made ahead of time by core/dreadwork.js), and when they are heard (dreadcore.js: about five an hour, never close together, sometimes nothing at all on purpose).
// The land's five (timber under load, a call across the valley, insects falling into step, steps behind, the ground letting its breath go) have a place, and the recorder hears them there.
// The score's six are in the head: beside the ears, never on a recording, and never over something that has its own music. They come after a thing has been understood, or before there is anything to see.
import { A, post } from '../core/audio.js';
import { dreadMake, onPage } from '../core/dreadwork.js';
import { coldOn, coldSet, coldHit, coldOff, coldAsk } from '../core/cold.js';
import { SITES, groundH } from '../world/land.js';
import { flora } from '../world/flora.js';
import { G, P, eye } from './state.js';
import { wx } from './weather.js';
import { Dread } from './dreadcore.js';
import { CAVE, HX, HZ } from './under.js';
import { WOODS } from './woods.js';
import { REMAINS } from './remains.js';
import { TALL } from './tall.js';
import { PGHOST } from '../island/porchghost.js';
import { LUSTRES, LUSTRE } from '../island/lustres.js';
import { VEINS } from '../island/veins.js';
import { FO } from '../island/forest2.js';
import { NTAPES as TP } from '../north/tapes.js';
import { NP, inLane } from '../north/place.js';
import { FTH } from '../north/life.js';
import { MOUTHS } from '../north/mouth.js';
import { NB } from '../numb/index.js';
import { TREES, NUMB } from '../numb/plan.js';

const NAME = { groan: 'timber under load', call: 'a call across the valley', chorus: 'insects in step', behind: 'steps in the leaves', exhale: 'the ground letting its breath go' };
// the three heaviest, and what is played in their place on a machine that has shown it cannot keep up with them
const FOR = { stab: 'horn', mass: 'horn', rods: 'swell' };
const seed = () => (Math.random() * 2 ** 31) | 0;
const DR = { D: new Dread({ seed: seed() }), once: {}, was: {}, still: 0, on: null, ask: [], pre: null, log: [], n: 0, hush: 0, near: { t: 0, trees: false, wood: null, hole: null }, light: 0, settle: 3, t: 0 };
const dist = (x, z) => Math.hypot(P.x - x, P.z - z), yawDir = () => [-Math.sin(P.yaw), -Math.cos(P.yaw)];

// ---------- where one stands, looked at twice a second
const TIMBER = /the house|the church|the warehouse|boat shed|porch|front step/;
function look() { const N = DR.near; N.wood = N.hole = null; N.trees = false; const down = G.below || G.burrow;
  if (NB.in) { N.trees = TREES.some(t => Math.hypot(t.x + NUMB.x - P.x, t.z + NUMB.z - P.z) < 5); return; }
  if (NP.in || G.north) return;
  if (down) { const a = Math.random() * 6.28, d = G.burrow ? 11 : 0; N.hole = d ? [P.x + Math.cos(a) * d, eye.y - 1, P.z + Math.sin(a) * d] : [HX + 28, eye.y - 1, HZ - 13]; return; }
  if (G.indoor || G.inWoods) { if (G.inWoods || TIMBER.test(P.zoneName || '')) { const a = Math.random() * 6.28; N.wood = [P.x + Math.cos(a) * 5, eye.y + 1.2, P.z + Math.sin(a) * 5]; } return; }
  if (G.onIsle) { N.trees = (FO.trees || []).filter(t => dist(t.x, t.z) < 9).length > 1; return; }
  for (const k of ['manor', 'ware', 'church']) if (dist(SITES[k][0], SITES[k][1]) < SITES[k][2] + 8) N.wood = [SITES[k][0], groundH(SITES[k][0], SITES[k][1]) + 3, SITES[k][1]];
  if (dist(HX, HZ) < 16) N.hole = [HX, groundH(HX, HZ) - 0.5, HZ]; let n = 0; for (const t of flora.trunks || []) if (t.kind === 't' && Math.abs(t.x - P.x) < 9 && Math.abs(t.z - P.z) < 9) n++; N.trees = n > 1; }

// ---------- sounding
// something else has the ears: its own music, a dream, a screen leaned into
const music = () => !!(G.rapt || G.dreaming || G.under || G.panel || G.keysMode || G.photo), playing = () => music() || G.blowing || !!DR.consort || performance.now() - (G.playedAt || -1e9) < 20000;
{ const was = G.consortNote; G.consortNote = (...a) => { DR.consort = 30; return was ? was(...a) : undefined; }; }
// two emitters, left and right. In the head: a step to either side and a little behind, going with it. In the land: where the thing is, no farther than thirty metres (how far off it sounds is the voice's own affair)
function pair(ev) { const [fx, fz] = yawDir(), rx = -fz, rz = fx, N = DR.near; if (ev.at === 'head') return [[eye.x - rx * 1.6 - fx * 1.4, eye.y + 0.1, eye.z - rz * 1.6 - fz * 1.4], [eye.x + rx * 1.6 - fx * 1.4, eye.y + 0.1, eye.z + rz * 1.6 - fz * 1.4]];
  const a = ev.at, d = Math.min(a.dist, 30), s = a.side || 0; let p; if (a.wood && N.wood) { const dx = N.wood[0] - P.x, dz = N.wood[2] - P.z, l = Math.hypot(dx, dz) || 1, q = Math.min(l, d); p = [P.x + dx / l * q, N.wood[1], P.z + dz / l * q]; } else if (a.hole && N.hole) p = N.hole.slice();
  else if (a.behind) p = [P.x - fx * d + rx * d * s, 0, P.z - fz * d + rz * d * s]; else { const w = s * 2.4; p = [P.x + (fx * Math.cos(w) + rx * Math.sin(w)) * d, 0, P.z + (fz * Math.cos(w) + rz * Math.sin(w)) * d]; } if (!a.wood && !a.hole) p[1] = groundH(p[0], p[2]) + (a.behind ? 0.1 : a.dist > 40 ? 3 : 0.8);
  const dx = p[0] - eye.x, dz = p[2] - eye.z, l = Math.hypot(dx, dz) || 1, w = a.dist === 14 ? 5 : 0.7; return [[p[0] + dz / l * w, p[1], p[2] - dx / l * w], [p[0] - dz / l * w, p[1], p[2] + dx / l * w]]; }
// one being made: its pieces wait here until there is somebody to give them to
function making(ev, key) { const M = { ev, key, buf: [], sec: 0, full: 0, speed: 0, age: 0, to: null }; M.stop = dreadMake(ev.voice, ev.note, ev.force, ev.how, A.ac.sampleRate, (L, R, done, speed) => { if (L) M.sec += L.length / A.ac.sampleRate; M.full = done ? 1 : 0; M.speed = speed; if (M.to) M.to(L, R, done); else M.buf.push([L, R, done]); }); return M; }
const give = (L, R, done) => { if (L) post({ type: 'cold', op: 'hit', id: 'dread', p: { L, R, done } }, [L.buffer, R.buffer]); else post({ type: 'cold', op: 'hit', id: 'dread', p: { done } }); };
// M: one made beforehand. late: how long it may take to be ready before it is let go
function sound(ev, why, late = 45, M = null) { if (DR.on) return null; if (!M && (DR.light || onPage()) && FOR[ev.voice]) ev = DR.D.make(FOR[ev.voice], 1); M = M || making(ev); ev = M.ev; const O = DR.on = { voice: ev.voice, head: ev.at === 'head', ev, m: M, t: 0, made: 0, late, why, p: null, go: 0 };
  coldOn('dread', 'dread', { pos: [P.x, P.y, P.z], g: 1, own: 1 }); coldOn('dreadright', 'dread:r', { pos: [P.x, P.y, P.z], g: 1, own: 1 }); M.to = (L, R, done) => { if (DR.on === O && !O.let) give(L, R, done); }; for (const q of M.buf.splice(0)) M.to(...q); return ev; }
// begun as soon as there is enough of it that it cannot run out: all of it, or a second and a half made faster than it is heard
function begin(O) { const ev = O.ev, p = O.p = pair(ev), d = Math.hypot(p[0][0] - eye.x, p[0][1] - eye.y, p[0][2] - eye.z), o = { rf: O.head ? 2.4 : Math.max(2.4, d * 0.8), pw: 1, own: O.head ? 1 : 0 }; O.go = 1; O.t = 0; coldSet('dread', Object.assign({ pos: p[0] }, o)); coldSet('dread:r', Object.assign({ pos: p[1] }, o)); coldHit('dread', { go: 1 });
  DR.n++; DR.log.push({ voice: ev.voice, why: O.why, t: Math.round(DR.D.t), wait: +O.made.toFixed(1), speed: +O.m.speed.toFixed(1), at: p[0].map(v => +v.toFixed(1)), note: ev.note, how: ev.how, force: ev.force }); if (DR.log.length > 60) DR.log.shift(); if (!O.head && A.hark) A.hark(NAME[ev.voice]); }
function over() { const O = DR.on; if (!O) return; O.m.stop(); coldOff('dread', 0.2); coldOff('dread:r', 0.2); DR.on = null; }
// away with it, in half a second: something with its own music has begun
function quiet(O) { O.let = 0.001; O.m.stop(); coldHit('dread', { hush: 1 }); }

// ---------- what the story asks for: what sort of moment it is, which voice, its hands. once: only one time in a game, and then asked again for a while if it could not be answered at once. wait: seconds after the thing itself
const MO = {
  cave: { cue: 'threshold', v: 'swell', how: { cut: 1, size: 0.5, dark: 0.3 } },   // the daylight has gone out of sight behind
  woods: { cue: 'wrong', v: 'rods', how: { size: 0.5 } },   // half way down the passage that is longer than the house
  bones: { cue: 'found', v: 'mass', how: { in: 0 }, once: 1, wait: 1.2 },   // the first piece pulled away from the one against the trunk
  tall: { cue: 'seen', v: 'horn', how: { bent: 0.85 }, wait: 4 },   // some seconds after it has gone: it has a voice of its own
  porch: { cue: 'seen', v: 'stab', how: { size: 0.4 }, force: 0.4, wait: 0.6 },   // the one on the swing has thinned out before whoever came up the steps
  lustres: { cue: 'wrong', v: 'mass', how: { in: 1 }, wait: 2 },   // all four have turned to the same empty place
  veins: { cue: 'loss', v: 'horn', how: { size: 0.8 }, once: 1, wait: 5 },   // the last has snapped, and it has been quiet for a while
  lane: { cue: 'threshold', v: 'swell', how: { cut: 0, size: 0.8 }, once: 1 },   // the first time into the sea at the north shore
  fathom: { cue: 'seen', v: 'swell', how: { size: 0.95, dark: 0.9, cut: 0 } },   // its shadow under him for the first time that day
  plug: { cue: 'found', v: 'rods', how: { size: 0.6 }, once: 1, wait: 1.5 },   // the set is dead, and has shown the way in
  numb: { cue: 'threshold', v: 'blow', how: { size: 0.8, suck: 2, metal: 0.1 }, once: 1 } };   // the first time into the Numb, where the passage is darkest
const REST = { found: 1200, seen: 2400, threshold: 1500, loss: 900, wrong: 1800 }, dress = (ev, q) => { Object.assign(ev.how, q.how); if (q.force) ev.force = q.force; return ev; };
const may = k => { const q = MO[k], D = DR.D; return q.once ? !DR.once[k] : D.t - (D.cues[q.cue] === undefined ? -1e9 : D.cues[q.cue]) >= REST[q.cue] && D.t - D.any > 640; };
function cue(k) { if (MO[k].once && DR.once[k]) return; DR.ask = DR.ask.filter(q => q.k !== k); DR.ask.push({ k, wait: MO[k].wait || 0, left: MO[k].once ? 25 : 0.5 }); }
function asked(dt) { for (const q of DR.ask.slice()) { if ((q.wait -= dt) > 0) continue; q.left -= dt; const o = MO[q.k], drop = () => { DR.ask = DR.ask.filter(z => z !== q); }; if (music() || DR.on) { if (q.left < 0) drop(); continue; }
    if (DR.D.cue(o.cue, { v: [o.v], sure: !!o.once })) { const ev = dress(DR.D.wait.pop()[1], o), M = DR.pre && DR.pre.key === q.k ? DR.pre : null; if (M) DR.pre = null; if (o.once) DR.once[q.k] = 1; sound(ev, q.k, 14, M); drop(); } else if (!o.once || q.left < 0) drop(); } }
// the three heavy ones take a while to make: begun when their moment can be seen coming, and thrown away if it does not come
function ahead(dt) { const M = DR.pre; if (M && ((M.age += dt) > 240 || (!M.full && M.age > 90))) { M.stop(); DR.pre = null; } if (DR.pre || DR.on || DR.light || onPage() || music()) return; const near = (x, z, d) => dist(x, z) < d;
  const k = REMAINS.g && !REMAINS.off.length && near(REMAINS.x, REMAINS.z, 14) ? 'bones' : G.inWoods && !G.burrow && WOODS.lz > -13 ? 'woods' : PGHOST.g && PGHOST.k > 0.3 && near(PGHOST.g.matrixWorld.elements[12], PGHOST.g.matrixWorld.elements[14], 30) ? 'porch' : LUSTRE.all && LUSTRE.all.ph === 'turn' && LUSTRES.some(b => near(b.x, b.z, 45)) ? 'lustres' : NP.in && !MOUTHS.open && TP.film ? 'plug' : null;
  if (k && DR.preAt !== k + Math.floor(DR.t / 300) && may(k)) { DR.preAt = k + Math.floor(DR.t / 300); DR.pre = making(dress(DR.D.make(MO[k].v, 1), MO[k]), k); } }
// a thing that has just become so. The first look after a kept game is opened only takes note
const turned = (k, v) => { const w = DR.was[k]; DR.was[k] = v; return DR.settle <= 0 && w !== undefined && !w && !!v; };
function moments() { const see = (k, v) => { if (turned(k, v)) cue(k); };
  see('cave', G.below && !G.burrow && Math.hypot(CAVE.lx, CAVE.lz) > 9); see('woods', G.inWoods && !G.burrow && WOODS.lz < -13); see('bones', REMAINS.off.length > 0); see('tall', TALL.st === 0 && !!TALL.cur && !/pressure/.test(TALL.cur.kind));
  if (PGHOST.g) { const e = PGHOST.g.matrixWorld.elements, d = dist(e[12], e[14]); if (PGHOST.k > 0.5) DR.sat = 1; else if (d > 8) DR.sat = 0; see('porch', !!DR.sat && PGHOST.k < 0.06); if (PGHOST.k < 0.06) DR.sat = 0; }
  if (turned('lustres', !!LUSTRE.all && LUSTRE.all.ph === 'hold') && LUSTRES.some(b => dist(b.x, b.z) < 34)) cue('lustres');
  if (!VEINS.V) delete DR.was.veins; else see('veins', VEINS.V.torn >= 1 && VEINS.V.left === 0);
  see('lane', inLane(P) && NP.murk > 0.45); if (turned('fathom', !!FTH.on && NP.in && FTH.d < 15) && DR.fathomDay !== G.day) { DR.fathomDay = G.day; cue('fathom'); }
  see('plug', !!MOUTHS.open && !G.rapt); see('numb', !!MOUTHS.open && !NB.in && NP.in && MOUTHS.st === 0 && MOUTHS.z > -3.5); }

// ---------- the tall one's own voice (tall.js): one of the land's, made while it comes in, sounding from its head, or from its feet, and left there when it has gone. Nothing else follows closely on it
const TV = { M: null, t: 0, let: 0 };
TALL.voice = { can: () => !DR.on && !DR.ask.length && !TV.M, make: q => making({ voice: q.voice, note: q.note, force: q.force, how: q.how, stay: q.stay, g: q.g }), ready: M => !!M && (M.full ? M.sec > 0 : M.sec > (M.speed > 1.25 ? 1.5 : 6)),
  say(M, p) { TALL.made = null; TV.M = M; TV.t = TV.let = 0; const low = M.ev.voice === 'behind', at = [p[0], low ? p[1] - 2 : p[1], p[2]], d = Math.hypot(at[0] - eye.x, at[2] - eye.z); coldOn('dreadone', 'talld', { pos: at, rf: Math.max(3, d * 0.6), pw: 1, g: M.ev.g || 1 }); M.to = (L, R, done) => post({ type: 'cold', op: 'hit', id: 'talld', p: { L, R, done } }, L ? [L.buffer, R.buffer] : undefined); for (const q of M.buf.splice(0)) M.to(...q); coldHit('talld', { go: 1 }); DR.D.any = DR.D.t; return M.ev.stay; } };
function tallEnds(dt) { const M = TV.M; if (!M) return; TV.t += dt; if (music() && !TV.let) { TV.let = TV.t; M.stop(); coldHit('talld', { hush: 1 }); } if ((M.full && TV.t > M.sec + 0.6) || (TV.let && TV.t > TV.let + 0.8) || TV.t > 60) { M.stop(); coldOff('talld', 0.2); TV.M = null; } }

function step(dt, w) { if (!G.started || !A.ready) return; DR.t += dt; DR.settle -= dt; if (DR.consort) DR.consort = Math.max(0, DR.consort - dt); DR.still = P.speed > 0.15 ? 0 : DR.still + dt; const N = DR.near; if ((N.t -= dt) < 0) { N.t = 0.5; if (!DR.on) look(); }
  const inside = !!(G.indoor || G.inWoods || G.below || G.burrow || G.hill), pale = NP.in || (G.north && !NB.in), busy = playing() || DR.ask.length > 0;
  const r = DR.D.step(dt, { dark: pale ? 0 : NB.in ? 0.5 : w.night, fog: pale ? 0 : wx.fog, wind: wx.wind, rain: w.rain, out: !inside && !pale && !NB.in, trees: N.trees && !inside, wood: !!N.wood, hole: !!N.hole, still: DR.still, moving: P.speed > 0.15, playing: busy });
  // insects do not sing in snow
  for (const ev of r.events) if (!(ev.voice === 'chorus' && w.snow > 0.05)) sound(ev, 'by itself'); DR.hush = r.hush; G.hush = r.hush;
  tallEnds(dt); moments(); ahead(dt); asked(dt);
  const O = DR.on; if (!O) return; if (O.let) { if ((O.let += dt) > 0.8) over(); return; } if (music()) { quiet(O); return; }
  if (!O.go) { O.made += dt; const M = O.m, need = M.speed > 1.25 ? 1.5 : 1.5 + 40 * (1 - M.speed / 1.25); if (M.full && !M.sec) over(); else if (M.full || M.sec >= need) begin(O); else if (O.made > O.late) { if (FOR[O.voice] && O.late > 30) DR.light = 1; over(); } return; }
  O.t += dt; if (O.m.full && O.t > O.m.sec + 0.6) { over(); return; }
  if (O.head) { const p = pair({ at: 'head' }); if (Math.hypot(p[0][0] - O.p[0][0], p[0][2] - O.p[0][2]) + Math.abs(p[0][1] - O.p[0][1]) > 0.02) { O.p = p; coldSet('dread', { pos: p[0] }); coldSet('dread:r', { pos: p[1] }); } } }
{ const was = G.airHook; G.airHook = (dt, w) => { if (was) was(dt, w); step(dt, w); }; }
const dreadPlain = () => ({ d: DR.D.save(), once: DR.once, day: DR.fathomDay }), restoreDread = s => { DR.D = new Dread({ seed: seed(), from: s && s.d }); DR.once = Object.assign({}, s && s.once); DR.fathomDay = s && s.day; DR.was = {}; DR.ask = []; if (DR.pre) DR.pre.stop(); DR.pre = null; if (DR.on) over(); DR.settle = 3; };
const HERE = { coldAsk, REMAINS, TALL, MOUTHS, CAVE, WOODS, LUSTRE, VEINS, PGHOST, FTH };   // for the tests
export { HERE, DR as DREAD, cue as dreadCue, making as dreadMaking, sound as dreadSound, dreadPlain, restoreDread };
