// M38. Hold and press. While the right button is held with the bow in hand on something that can be bowed, or with the bare hand on something soft, wet or loose
// (foley.js), the view stays where it is and the mouse is the hand: sideways is the stroke, up and down how hard it is pressed (down is harder), and the wheel
// moves the place along the thing. A hand that has not been told anything moves by itself, slowly, so a phone or a gamepad can hold a button and be heard.
import { clamp } from '../core/util.js';
import { post, A } from '../core/audio.js';
import { G, P, keys } from './state.js';
import { sd, where, touch } from './hands.js';
import { HOOKS } from './input.js';
import { objs, onAdd } from '../world/things.js';

const B = { on: 0, o: null, kind: null, v: 0, p: 0.42, x: 0.3, sx: 0, sy: 0, far: 0, t: 0, auto: 1, notes: new Map(), n: 0, strokes: 0, dir: 1 };
// what a bow will speak on, beyond the things already made for it: anything hard that rings, hung or stood where a hand can reach its edge
const SINGS = new Set(['metal', 'pipe', 'tine', 'glass', 'bell', 'brass', 'copper', 'iron', 'chitin', 'ice', 'corrugated', 'wire', 'cable', 'fence', 'spring', 'sinew', 'gut', 'chain', 'plastic']);
const able = o => { if (!o || !o.d || !o.verbs || o.water || o.knob || o.jack || o.deck || o.being || o.trunk || o.fol || o.tree || o.verbs.includes('b') || o.verbs.includes('q')) return; if (SINGS.has(o.d.mat) && o.verbs.includes('r')) o.verbs += 'b'; };
for (const o of objs) able(o); onAdd.push(able);
const canBow = o => !!o && ((o.verbs && o.verbs.includes('b')) || !!(o.inst && o.inst.rig)), bowing = () => G.tool === 2 && G.hasBow;
// a thing that is slid along (o.slide): held with the right button or with E, the hand goes along it as the mouse goes sideways; how fast is the bow, up and down how hard
// on a phone or tablet a slid thing has a bar drawn for it: a finger drawn along the bar is the hand along the thing (where on the bar is where on the thing, how fast
// the finger goes is the bow, higher on the bar is pressed harder). Touching the bar holds on by itself; the other hand is free
const SL = { on: 0, x: 0.3, p: 0.5, el: null, knob: null, shown: 0 };
function bar() { const o = G.pin || (SL.on && SL.o) || G.target, want = !!(G.started && !G.panel && !G.photo && o && o.slide && document.body.classList.contains('touch')); SL.cand = want ? o : null; if (want && !SL.el) { const el = SL.el = document.createElement('div'), kn = SL.knob = document.createElement('div'); el.id = 'tslide'; el.style.cssText = 'position:fixed;left:14%;right:14%;top:56%;height:58px;border:1px solid rgba(233,184,114,.55);background:rgba(10,12,12,.35);border-radius:4px;z-index:6;touch-action:none;pointer-events:auto;display:none'; kn.style.cssText = 'position:absolute;top:4px;bottom:4px;width:10px;margin-left:-5px;left:30%;background:rgba(233,184,114,.8);border-radius:2px;pointer-events:none'; el.append(kn); (document.getElementById('hud') || document.body).append(el);
    const at = e => { const r = el.getBoundingClientRect(); SL.x = clamp((e.clientX - r.left) / r.width, 0, 1); SL.p = clamp(0.95 - 0.8 * (e.clientY - r.top) / r.height, 0.1, 1); kn.style.left = (SL.x * 100).toFixed(1) + '%'; }; el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { el.setPointerCapture(e.pointerId); } catch (x) { /* a made-up pointer */ } at(e); B.x = SL.x; SL.o = SL.cand; SL.on = SL.o ? 1 : 0; }); el.addEventListener('pointermove', e => { if (SL.on) { e.preventDefault(); at(e); } }); const off = e => { e.preventDefault(); SL.on = 0; }; el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); }
  if (SL.el && want !== !!SL.shown) { SL.shown = want ? 1 : 0; SL.el.style.display = want ? 'block' : 'none'; if (!want) SL.on = 0; } }
G.SLIDEBAR = SL;
const kindOf = o => !o ? null : o.slide ? 'slide' : o.fol && !(bowing() && canBow(o)) ? 'fol' : bowing() && canBow(o) ? 'bow' : null;
HOOKS.move.push(e => { if (!B.on) return false; B.sx += e.movementX || 0; B.sy += e.movementY || 0; B.far += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); return true; });
addEventListener('wheel', e => { if (!B.on || G.panel) return; B.x = clamp(B.x - Math.sign(e.deltaY) * 0.06, 0, 1); e.stopImmediatePropagation(); }, { capture: true, passive: true });
function begin(o, k) { B.on = 1; B.o = o; B.kind = k; B.v = 0; B.p = k === 'bow' ? 0.42 : 0.3; B.x = k === 'bow' ? (o.inst ? 0.3 : clamp(where(o), 0, 1)) : 0.3; B.sx = B.sy = B.far = B.t = 0; B.auto = 1; B.n++; G.pin = o; }
function end() { if (B.kind === 'slide' && B.o && B.o.slideEnd) B.o.slideEnd(B); B.on = 0; B.o = null; G.pin = null; B.v = 0; }
function updateHold(dt) { bar(); const o = G.pin || (SL.on && SL.o) || G.target, k = G.started && (G.rmb || ((keys.KeyE || SL.on) && o && o.slide)) && !G.panel ? kindOf(o) : null, d = o && o.pos ? Math.hypot(o.pos.x - P.x, o.pos.z - P.z) : 0; if (!k || (B.on && d > (o.far || 3.2) + (o.r || 0.5) + 0.8)) { if (B.on) end(); return; } if (!B.on) begin(o, k); B.kind = k;
  if (k === 'slide') { B.t += dt; if (B.auto && B.far > 6) B.auto = 0; const raw = B.sx / Math.max(dt, 1e-3) / 900; if (B.auto && !SL.on && B.t > 0.35) { const w = 0.5 + 0.5 * Math.sin((B.t - 0.35) * 0.9 - 1.57); B.v += (0.45 * Math.abs(Math.cos((B.t - 0.35) * 0.9 - 1.57)) + 0.1 - B.v) * Math.min(1, dt * 6); B.x = 0.08 + 0.84 * w; } else if (SL.on) { const tv = clamp(Math.abs(SL.x - B.x) / Math.max(dt, 1e-3) * 0.55, 0, 1.5); B.x = clamp(SL.x, 0, 1); B.p = SL.p; B.v += (tv - B.v) * (1 - Math.exp(-dt * (tv > B.v ? 16 : 2.2))); } else { B.x = clamp(B.x + B.sx * 0.0016, 0, 1); B.v += (clamp(Math.abs(raw), 0, 1.5) - B.v) * (1 - Math.exp(-dt * (Math.abs(raw) > B.v ? 16 : 2.2))); } B.p = clamp(B.p + B.sy * 0.0032, 0.04, 1); B.sx = B.sy = 0; G.playedAt = performance.now(); if (o.slide) o.slide(B, dt); return; }
  B.t += dt; if (B.auto && B.far > 6) B.auto = 0; const raw = B.sx / Math.max(dt, 1e-3) / 900; B.v += (clamp(raw, -1.5, 1.5) - B.v) * (1 - Math.exp(-dt * 15)); B.p = clamp(B.p + B.sy * 0.0032, 0.04, 1); B.sx = B.sy = 0;
  if (B.auto && B.t > 0.35) { if (k === 'bow') B.v = 0.48 * Math.sin((B.t - 0.35) * 2.4); else { B.v = 0.35 * Math.abs(Math.sin(B.t * 2.1)); B.p = 0.34 + 0.22 * Math.sin(B.t * 2.1 - 1); } } else if (k === 'fol' && B.t < 0.5 && !B.auto) B.p = Math.max(B.p, 0.3);
  const s = B.v > 0.05 ? 1 : B.v < -0.05 ? -1 : 0; if (s && s !== B.dir) { B.dir = s; B.strokes++; } }
const grip = () => clamp(0.2 + (G.rosin ? 0.4 : 0) + 0.25 * ((G.bowGrip || 0.8) - 0.8) * 5, 0, 1);
// what the engine is told of the stroke. A saw is bent by the pressing hand, which is its pitch
function bowD(o, d) { delete d.hx;   /* the wheel says where along it the bow is */ d.bv = clamp(B.v * (G.rosin ? 1.1 : 1), -1.2, 1.2); d.bp = B.p; d.bx = B.x; d.gr = grip(); if (o.saw) { d.modes = sawModes(B.p); d.retune = 1; d.bp = 0.45; d.bx = 0.1; } return d; }
const sawModes = bend => { const f = 210 * Math.pow(2, 1.75 * clamp(bend, 0, 1)); return { f: [f, f * 2.76, f * 5.4], t: [2.2, 0.5, 0.2], g: [1, 0.12, 0.04] }; };
// the keys, with the bow in hand: each note is a stroke for as long as the key is down, the bow turning at every note
function bowNote(o, semi, vel) { if (!bowing() || !canBow(o)) return false; const key = o.id + '#b' + semi, base = o.inst && o.inst.d ? Object.assign({}, o.inst.d, { p: [o.pos.x, o.pos.y, o.pos.z] }) : sd(o), d = Object.assign({}, base, { tune: (base.tune || 1) * Math.pow(2, semi / 12), gr: grip(), bp: 0.35 + 0.3 * vel, bx: 0.25 }); B.dir = -B.dir; d.bv = B.dir * (0.25 + 0.45 * vel); if (o.saw) d.modes = { f: [262 * Math.pow(2, semi / 12)], t: [2.2], g: [1] }; d.retune = 1; A.hark(o.name); post({ type: 'sus', key, d, kind: 17, amt: 1 }); touch(o.id, o); B.notes.set(semi, key); return true; }
function bowOff(semi) { for (const [s, key] of [...B.notes]) if (semi === undefined || s === semi) { post({ type: 'sus', key, d: { mat: 'wood' }, kind: 17, amt: 0 }); B.notes.delete(s); } }
G.bowNote = bowNote; G.bowOff = bowOff; G.BOW = B; G.bowD = bowD;
const n2 = v => v.toFixed(2).padStart(5), holdLine = () => !B.on ? '' : B.kind === 'slide' ? 'along ' + n2(B.x) + '   hand ' + n2(B.v) + '   pressure ' + n2(B.p) : B.kind === 'bow' ? 'stroke ' + n2(B.v) + '   ' + (B.o.saw ? 'bend ' : 'pressure ') + n2(B.p) + '   place ' + n2(B.x) : 'hand ' + n2(Math.abs(B.v)) + '   pressure ' + n2(B.p);
export { B as BOW, canBow, bowing, updateHold, bowD, sawModes, bowNote, bowOff, holdLine };
