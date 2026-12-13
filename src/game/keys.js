// M15: playing by keys. The backquote key (or "play by keys" in the menu) turns the keyboard into an instrument for the thing you are looking
// at. Melodic: the row A S D F G H J K L ; ' is the white notes from C, the row above it the black, Z and X move it an octave; the thing is
// retuned to each note, and the C in the middle of the keyboard is the thing at its own pitch. Percussive: the keys are places and hardnesses
// on the thing, so fingers rolled along a row, as on a table top, give a roll with every blow a little different. A MIDI keyboard plays the
// same way. Sounds are made where the thing is, so they are recorded like anything else.
import { $, clamp } from '../core/util.js';
import { A, post } from '../core/audio.js';
import { G, say, rel } from './state.js';
import { sd, touch } from './hands.js';
import { R as REC, recToggle, recording, delShort } from './recorder.js';

const WHITE = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'], BLACK = { KeyW: 1, KeyE: 3, KeyT: 6, KeyY: 8, KeyU: 10, KeyO: 13, KeyP: 15 }, WSEMI = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17];
const ROWS = [['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'], ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'], ['KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash']];
const SCALES = [['chromatic', null], ['major', [0, 2, 4, 5, 7, 9, 11]], ['minor', [0, 2, 3, 5, 7, 8, 10]], ['dorian', [0, 2, 3, 5, 7, 9, 10]], ['phrygian', [0, 1, 3, 5, 7, 8, 10]], ['lydian', [0, 2, 4, 6, 7, 9, 11]], ['mixolydian', [0, 2, 4, 5, 7, 9, 10]], ['pentatonic', [0, 2, 4, 7, 9]], ['minor pentatonic', [0, 3, 5, 7, 10]], ['whole tone', [0, 2, 4, 6, 8, 10]], ['hirajoshi', [0, 2, 3, 7, 8]]];
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const K = { on: false, mode: 'mel', oct: 0, root: 0, scale: 0, obj: null, down: new Set(), played: 0, last: null, lastT: 0, voice: 0, midi: null, midiIn: 0, midiNotes: 0, bar: null };
// the note a key means, in semitones from the middle C of the keyboard
function semiOf(code) { const sc = SCALES[K.scale][1], wi = WHITE.indexOf(code); if (wi >= 0) { if (!sc) return WSEMI[wi] + K.root + 12 * K.oct; return sc[wi % sc.length] + 12 * Math.floor(wi / sc.length) + K.root + 12 * K.oct; } if (code in BLACK) { if (!sc) return BLACK[code] + K.root + 12 * K.oct; const i = Object.keys(BLACK).indexOf(code); return sc[i % sc.length] + 12 * Math.floor(i / sc.length) + 1 + K.root + 12 * K.oct; } return null; }
const noteName = s => NAMES[((s % 12) + 12) % 12] + (4 + Math.floor(s / 12));
// the thing being played: what you look at, and when you look away, what you last looked at
function thing() { const t = G.target; if (t && (t.d || t.inst) && !t.water && !t.web) K.obj = t; return K.obj; }
function sound(o, extra, vel, hard, key) { const base = o.inst && o.inst.d ? Object.assign({}, o.inst.d, rel(o.pos)) : sd(o), d = Object.assign({}, base, extra); d.tune = (base.tune || 1) * (extra.tune || 1); A.hark && A.hark(o.name); post({ type: 'strike', key, d, vel, hard }); touch(o.id, o); K.played++; }
// a pitch on the thing
function note(semi, vel) { const o = thing(); if (!o) { if (G.singFn) { G.singFn(semi, vel); K.sang = (K.sang || 0) + 1; K.last = ['sung', semi, vel]; return true; } say('Look at something first: it is what the keys will play.'); return false; } const pl = o.verbs && o.verbs.includes('p'); sound(o, { tune: Math.pow(2, semi / 12) }, clamp(vel, 0.1, 1), pl ? 0.8 : 0.5 + 0.3 * vel, o.id + '#' + (((semi % 24) + 24) % 24)); K.last = ['note', semi, vel]; return true; }
// a blow on the thing: which key says where and how hard, and how fast they come says how light
function tap(code, vel) { const o = thing(); if (!o) { say('Look at something first: it is what the keys will play.'); return false; } let row = ROWS.findIndex(r => r.includes(code)); if (row < 0) return false; const col = ROWS[row].indexOf(code), n = ROWS[row].length, x = col / (n - 1), t = performance.now(), gap = t - K.lastT; K.lastT = t;
  const roll = gap < 140 ? 0.62 + 0.25 * (gap / 140) : 1, hard = clamp([0.92, 0.62, 0.34][row] + (x - 0.5) * 0.3, 0.2, 0.98), ring = [0.55, 1, 1.25][row], tune = 1 + (x - 0.5) * 0.09 + (row === 0 ? 0.03 : 0); K.voice = (K.voice + 1) % 6;
  sound(o, { tune, ring: (o.d && o.d.ring !== undefined ? o.d.ring : 1) * ring }, clamp((vel || 0.8) * roll, 0.1, 1), hard, o.id + '%' + K.voice); K.last = ['tap', row, col, +(vel * roll).toFixed(2), +hard.toFixed(2)]; return true; }
function setOn(on) { if (on === K.on) return; K.on = on; G.keysMode = on ? K.mode : null; K.down.clear(); if (on) { thing(); if (!K.midi && navigator.requestMIDIAccess) { K.midi = 1; navigator.requestMIDIAccess().then(m => { K.midi = m; const hook = () => { K.midiIn = 0; for (const i of m.inputs.values()) { i.onmidimessage = onMidi; K.midiIn++; } draw(); }; hook(); m.onstatechange = hook; }, () => { K.midi = null; }); } say('The keys are the instrument now. ` gives them back.', 4); } draw(); }
// a MIDI keyboard: note number is pitch (60 is the thing's own), how hard the key went down is how hard the blow
function onMidi(e) { const [st, n, v] = e.data, cmd = st & 0xf0; if (cmd !== 0x90 || !v || !G.started) return; K.midiNotes++; if (K.mode === 'perc') { const all = ROWS.flat(); tap(all[((n - 36) % all.length + all.length) % all.length], v / 127); } else note(n - 60, v / 127); draw(); }
K.midiMsg = onMidi;
function onDown(e) { if (!K.on || !G.started || G.panel) return false; const c = e.code; if (c === 'Backquote' || c === 'Escape') { setOn(false); return true; } if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(c)) return false; if (e.repeat) return true;
  if (c === 'Enter' || c === 'NumpadEnter') { recToggle(); setTimeout(draw, 300); return true; } if (c === 'Tab') { K.mode = K.mode === 'mel' ? 'perc' : 'mel'; G.keysMode = K.mode; draw(); return true; } if (c === 'ArrowLeft' || c === 'ArrowRight') { K.root = (K.root + (c === 'ArrowRight' ? 1 : 11)) % 12; draw(); return true; } if (c === 'ArrowUp' || c === 'ArrowDown') { K.scale = (K.scale + (c === 'ArrowUp' ? 1 : SCALES.length - 1)) % SCALES.length; draw(); return true; }
  if (K.mode === 'mel') { if (c === 'KeyZ') { K.oct = Math.max(-3, K.oct - 1); draw(); return true; } if (c === 'KeyX') { K.oct = Math.min(3, K.oct + 1); draw(); return true; } const s = semiOf(c); if (s !== null) { K.down.add(c); note(s, e.shiftKey ? 1 : 0.72); draw(); } return true; }
  if (ROWS.some(r => r.includes(c))) { K.down.add(c); tap(c, e.shiftKey ? 1 : 0.8); draw(); } return true; }
function onUp(e) { if (!K.on) return false; if (K.down.delete(e.code)) { draw(); if (!K.obj && G.singFn && !K.down.size) G.singFn(null); } return true; }
// taken before anything else hears the keys, so that walking and the rest are out of the way while you play
addEventListener('keydown', e => { if (e.code === 'Backquote' && !K.on && G.started && !G.panel) { e.preventDefault(); e.stopImmediatePropagation(); setOn(true); return; } if (onDown(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
addEventListener('keyup', e => { if (onUp(e)) e.stopImmediatePropagation(); }, true);
// what is shown: the mode, where the keyboard sits, what it is playing, and the keys themselves
function draw() { if (!K.bar) { K.bar = document.createElement('div'); K.bar.id = 'keysbar'; document.body.append(K.bar); } const b = K.bar; if (!K.on) { b.style.display = 'none'; return; } b.style.display = 'block'; const o = K.obj, sc = SCALES[K.scale];
  const rec = recording(), rs = rec ? Math.floor((A.viz && A.viz.recLen) || 0) : 0; let h = '<div class="kb1">' + (rec ? '<span class="krec">\u25CF REC ' + String(Math.floor(rs / 60)).padStart(2, '0') + ':' + String(rs % 60).padStart(2, '0') + '</span>  ' : '') + 'KEYS  <b>' + (K.mode === 'mel' ? 'melodic   ' : 'percussive') + '</b>  on <b>' + (o ? o.name : 'your own voice').padEnd(22).slice(0, 22) + '</b>' + (K.mode === 'mel' ? '  octave ' + String(K.oct >= 0 ? '+' + K.oct : K.oct).padStart(2) + '  root ' + NAMES[K.root].padEnd(2) + '  ' + sc[0].padEnd(16) : '  three rows: hard, middling, soft; along a row is along the thing') + (K.midiIn ? '  MIDI ' + K.midiIn : '') + '</div><div class="kb2">';
  if (K.mode === 'mel') { h += '<span class="krow">'; for (const c of ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP']) { const s = semiOf(c); h += '<i class="' + (s === null ? 'no' : 'bk') + (K.down.has(c) ? ' on' : '') + '">' + (s === null ? '' : noteName(s)) + '</i>'; } h += '</span><span class="krow">'; for (const c of WHITE) { const s = semiOf(c); h += '<i class="wh' + (K.down.has(c) ? ' on' : '') + '">' + noteName(s) + '</i>'; } h += '</span>'; }
  else for (const r of ROWS) { h += '<span class="krow">'; for (const c of r) h += '<i class="wh' + (K.down.has(c) ? ' on' : '') + '">' + c.replace('Key', '').replace('Semicolon', ';').replace('Comma', ',').replace('Period', '.').replace('Slash', '/') + '</i>'; h += '</span>'; }
  b.innerHTML = h + '</div><div class="kb3">Tab melodic / percussive' + (K.mode === 'mel' ? ' · Z X octave · ← → root · ↑ ↓ scale' : ' · roll your fingers along a row') + ' · Shift harder · <b>Enter</b> ' + (rec ? 'stops the recording' : 'records') + ' · ` or Esc out</div>'; }
setInterval(() => { if (K.on && recording()) draw(); if (REC.tidy && !recording() && G.started) { const t = performance.now(); if (t - (K.tidyT || 0) > 4000) { K.tidyT = t; K.tidied = (K.tidied || 0) + delShort(10); } } }, 500);
const keysPlain = () => ({ mode: K.mode, oct: K.oct, root: K.root, scale: K.scale }), restoreKeys = s => { if (s) Object.assign(K, { mode: s.mode || 'mel', oct: s.oct || 0, root: s.root || 0, scale: s.scale || 0 }); };
void $;
export { K as KEYS, SCALES, semiOf, noteName, note, tap, setOn as keysOn, keysPlain, restoreKeys };
