// M9: a phone or a tablet. The left thumb walks (a stick appears where it lands), the right thumb looks, a tap strikes what is under the finger,
// a finger held still scrapes or bows what the dot is on. What can be done to the thing you look at comes up as buttons; a round button in the
// corner has everything else. Every button presses the same action a key would, so nothing is played differently.
import { Q } from '../core/quality.js';
import * as THREE from 'three';
import { $, clamp } from '../core/util.js';
import { camera } from '../world/gfx.js';
import { G, P, keys } from './state.js';
import { SET } from './settings.js';
import { cv, io } from './input.js';
import { openPanel } from './panels.js';
import { R as REC } from './recorder.js';

const T = { on: false, stick: null, look: null, shown: '', pop: false, btns: [], taps: 0, holds: 0 }, RAD = 58;
const el = (tag, id, txt) => { const e = document.createElement(tag); if (id) e.id = id; if (txt !== undefined) e.textContent = txt; return e; };
// what a name in square brackets in a prompt does: [kind, code, shift]
function keyOf(k) { let m; if (/^(LMB|left button)$/.test(k)) return ['click']; if (/^(hold )?RMB$/.test(k)) return ['holdm']; if ((m = /^hold ([A-Z])$/.exec(k))) return ['hold', 'Key' + m[1]]; if ((m = /^([A-Z])$/.exec(k))) return ['tap', 'Key' + m[1]]; if ((m = /^Shift\+([A-Z])$/.exec(k))) return ['tap', 'Key' + m[1], 1];
  if ((m = /^([0-9])$/.exec(k))) return ['tap', 'Digit' + m[1]]; const o = { Del: 'Delete', Enter: 'Enter', Space: 'Space', Esc: 'Escape', Tab: 'Tab', Left: 'ArrowLeft', Right: 'ArrowRight' }[k]; return o ? ['tap', o] : null; }
// a button that presses an action: once for a tap, for as long as the finger is on it for a hold
function press(b, act) { const [kind, code, shift] = act; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* a made-up pointer */ }
    if (kind === 'tap') { io.down(code, shift); io.up(code); } else if (kind === 'click') { io.mouse(0, true); io.mouse(0, false); } else if (kind === 'hold') io.down(code); else if (kind === 'holdm') io.mouse(2, true); else if (kind === 'fn') code(); });
  const off = e => { e.preventDefault(); if (!b.classList.contains('on')) return; b.classList.remove('on'); if (kind === 'hold') io.up(code); else if (kind === 'holdm') io.mouse(2, false); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('contextmenu', e => e.preventDefault()); return b; }
const POP = [['bag', ['tap', 'Tab']], ['record', ['tap', 'KeyR']], ['play it', ['tap', 'KeyP']], ['recorder', ['tap', 'KeyT']], ['set it down', ['tap', 'KeyV']], ['phones', ['tap', 'KeyM']], ['keep the room', ['tap', 'KeyK']], ['clap', ['tap', 'KeyZ']], ['snap', ['tap', 'KeyX']],
  ['hands', ['tap', 'Digit1']], ['stick', ['tap', 'Digit2']], ['bow', ['tap', 'Digit3']], ['pegs, tape', ['tap', 'Digit4']], ['watch', ['tap', 'Digit5']], ['jump', ['fn', () => { keys.Space = 1; setTimeout(() => { keys.Space = 0; }, 160); }]], ['crouch', ['fn', () => { keys.KeyC = keys.KeyC ? 0 : 1; }]], ['long stride', ['fn', () => { T.lope = !T.lope; }]],
  ['loudspeaker', ['tap', 'KeyC']], ['loop', ['tap', 'KeyL']], ['my device', ['tap', 'KeyI']], ['list of keys', ['tap', 'KeyH']], ['settings', ['fn', () => openPanel('settings')]], ['game menu', ['fn', () => openPanel('menu')]]];
function build() { const hud = $('hud'), ring = el('div', 'tstick'), knob = el('div', 'tknob'); ring.append(knob); const acts = el('div', 'tacts'), menu = el('button', 'tmenu', '≡'), pop = el('div', 'tpop'), back = el('button', 'tback', '× back'), rec = press(el('button', 'trec', 'R'), ['tap', 'KeyR']); rec.setAttribute('aria-label', 'record, stop'); document.body.append(ring, acts, pop, menu, rec, back); void hud;
  for (const [name, act] of POP) { const b = press(el('button', '', name), act); b.addEventListener('pointerup', () => { if (act[0] !== 'hold') setPop(false); }); pop.append(b); }
  menu.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); setPop(!T.pop); }); press(back, ['tap', 'Escape']);
  // a finger on the picture
  const opt = { passive: false };
  cv.addEventListener('touchstart', e => { if (!G.started) return; e.preventDefault(); if (T.pop) { setPop(false); return; } if (G.panel) { relay(e, 'mousedown'); return; } for (const t of e.changedTouches) { if (!T.stick && t.clientX < innerWidth * 0.42) { T.stick = { id: t.identifier, x: t.clientX, y: t.clientY, t0: performance.now() }; if (T.stick.t0 - (T.lastStick || 0) < 320) T.lope2 = true; T.lastStick = T.stick.t0; ring.style.cssText = 'display:block;left:' + (t.clientX - RAD) + 'px;top:' + (t.clientY - RAD) + 'px'; knob.style.transform = ''; }
      else if (!T.look) { const L = T.look = { id: t.identifier, x: t.clientX, y: t.clientY, t0: performance.now(), moved: 0, hold: false }; L.timer = setTimeout(() => { if (T.look === L && L.moved < 12 && !G.panel) { L.hold = true; T.holds++; io.mouse(2, true); } }, 380); } } }, opt);
  cv.addEventListener('touchmove', e => { if (!G.started) return; e.preventDefault(); if (G.panel) { relay(e, 'mousemove'); return; } for (const t of e.changedTouches) { if (T.stick && t.identifier === T.stick.id) { let dx = (t.clientX - T.stick.x) / RAD, dy = (t.clientY - T.stick.y) / RAD; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } G.padX = dx; G.padZ = -dy; keys.ShiftLeft = m > 0.92 ? 1 : 0; G.lope = !!(keys.ShiftLeft && (T.lope || T.lope2)); knob.style.transform = 'translate(' + dx * RAD * 0.7 + 'px,' + dy * RAD * 0.7 + 'px)'; }
      else if (T.look && t.identifier === T.look.id) { const L = T.look, mx = t.clientX - L.x, my = t.clientY - L.y, k = 0.0052 * SET.sens, tg = G.photo || P; L.x = t.clientX; L.y = t.clientY; L.moved += Math.hypot(mx, my); tg.yaw -= mx * k; tg.pitch = clamp(tg.pitch - my * k * (SET.invY ? -1 : 1), -1.45, 1.45); if (!G.photo) G.mouseSp += Math.hypot(mx, my); } } }, opt);
  const end = e => { if (!G.started) return; e.preventDefault(); if (G.panel && !T.stick && !T.look) { relay(e, 'mouseup'); return; } for (const t of e.changedTouches) { if (T.stick && t.identifier === T.stick.id) { T.stick = null; T.lope2 = false; G.padX = G.padZ = 0; keys.ShiftLeft = 0; G.lope = false; ring.style.display = 'none'; }
      else if (T.look && t.identifier === T.look.id) { const L = T.look; T.look = null; clearTimeout(L.timer); if (L.hold) io.mouse(2, false); else if (performance.now() - L.t0 < 320 && L.moved < 12 && !G.panel) { T.taps++; G.tapDir = new THREE.Vector3(t.clientX / innerWidth * 2 - 1, -(t.clientY / innerHeight) * 2 + 1, 0.5).unproject(camera).sub(camera.getWorldPosition(new THREE.Vector3())).normalize(); } } } };
  cv.addEventListener('touchend', end, opt); cv.addEventListener('touchcancel', end, opt);
  // the list of keys is dragged with a finger
  { const h = $('help'); let y = null; h.addEventListener('touchstart', e => { y = e.touches[0].clientY; }, { passive: true }); h.addEventListener('touchmove', e => { if (y === null) return; e.preventDefault(); const ny = e.touches[0].clientY; h.scrollTop += y - ny; y = ny; }, opt); h.addEventListener('touchend', () => { y = null; }, { passive: true }); }
  // the bench is a drawing of its own inside a panel: fingers are its mouse too
  document.addEventListener('touchstart', e => { if (e.target && (e.target.id === 'bench' || e.target.id === 'boards')) { e.preventDefault(); relay(e, 'mousedown'); } }, opt); document.addEventListener('touchmove', e => { if (e.target && (e.target.id === 'bench' || e.target.id === 'boards')) { e.preventDefault(); relay(e, 'mousemove'); } }, opt); document.addEventListener('touchend', e => { if (e.target && (e.target.id === 'bench' || e.target.id === 'boards')) { e.preventDefault(); relay(e, 'mouseup'); } }, opt);
}
// in the close views (the recorder, the four-track, the table, the bench) a finger is the mouse: one finger the left button, a second the right
function relay(e, type) { const t = e.changedTouches[0]; if (!t) return; const b = e.touches.length > 1 ? 2 : 0, ev = new MouseEvent(type, { clientX: t.clientX, clientY: t.clientY, button: type === 'mousemove' ? 0 : b, buttons: type === 'mouseup' ? 0 : b ? 2 : 1, bubbles: true, cancelable: true }); (e.target || cv).dispatchEvent(ev); }
function setPop(on) { T.pop = on; $('tpop').style.display = on ? 'grid' : 'none'; $('tmenu').classList.toggle('on', on); }
// the options for what you look at, as buttons: read from the same line the keys are written in
function showActs(text) { const box = $('tacts'); box.innerHTML = ''; T.btns = []; if (!text) return; for (const line of text.split('\n')) { const row = el('div', '', undefined); row.className = 'trow'; let m, any = false; const re = /\[([^\]]+)\]\s*([^[\n]*)/g;
    while ((m = re.exec(line))) { const act = keyOf(m[1]), label = m[2].replace(/\s+·\s*$/, '').trim() || m[1]; if (!act) { const s = el('span', '', label); s.className = 'tnote'; row.append(s); continue; } const b = press(el('button', '', (act[0] === 'hold' || act[0] === 'holdm' ? 'hold: ' : '') + label), act); row.append(b); T.btns.push(label); any = true; }
    if (!any && !row.childNodes.length) { const s = el('span', '', line.trim()); s.className = 'tname'; if (line.trim()) row.append(s); } if (row.childNodes.length) box.append(row); } }
function updateTouch() { if (!T.on) return; const pr = $('prompt').textContent, offer = REC.offer && !G.panel ? '\n[J] keep that sound' : '', text = G.started && !G.panel && !G.photo ? pr + offer : G.panel === 'radio' ? '[Left] tune down   [Right] tune up   [Enter] record' : ''; if (text !== T.shown) { T.shown = text; showActs(text); }
  $('tacts').classList.toggle('low', !!G.panel); document.body.classList.toggle('paneled', ['box', 'radio', 'tree'].includes(G.panel)); $('tback').style.display = 'none'; $('tmenu').style.display = G.started && !G.panel ? 'block' : 'none'; { const r = $('trec'), on = $('rec').className === 'on'; r.style.display = G.started && !G.panel && !G.photo ? 'block' : 'none'; if (on !== T.recOn) { T.recOn = on; r.classList.toggle('rec', on); } } if (G.panel && T.pop) setPop(false);
  if (G.panel && (T.stick || T.look)) { if (T.look && T.look.hold) io.mouse(2, false); T.stick = T.look = null; G.padX = G.padZ = 0; keys.ShiftLeft = 0; $('tstick').style.display = 'none'; } }
function enableTouch() { if (T.on) return; T.on = true; G.touch = true; document.body.classList.add('touch'); build(); }
// the teaching lines name keys: on glass they name what the fingers do
const touchWords = s => s.replace(/\[W\]\[A\]\[S\]\[D\]/, 'left thumb walks, right thumb looks:').replace(/\[left button\]/, 'tap').replace(/\[[A-Z]\]\s+record\s+\[[A-Z]\]\s+stop/, 'the round button has record').replace(/\[H\]\s+everything else/, 'the round button: everything else').replace(/\[[A-Z]\]\s*/g, '');
let coarse = false; try { coarse = /[?&]touch=1/.test(location.search) || Q.phone; } catch (e) { /* old browser */ }
if (coarse) enableTouch(); else addEventListener('touchstart', enableTouch, { once: true, passive: true });

export { T as TOUCH, updateTouch, enableTouch, touchWords, keyOf };
