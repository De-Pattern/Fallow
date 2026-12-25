// The consort made to sound: the composer's arrangement played on the engine's own clock, notes played in from the keyboard while it records, single notes heard as they are set,
// and (for whoever seats the five) the whole arrangement played once through from where each of them sits. This file joins three finished things: the arrangement (arrcore.js), the
// instruments (consortcore.js on the deep engine) and the composer's screen (composer.js). It makes no sounds of its own.
import { A, post } from '../core/audio.js';
import { now, at } from './stones.js';
import { Consort, RANGE } from './consortcore.js';
import * as R from './arrcore.js';
import * as comp from './composer.js';
import { G, P, say } from './state.js';

const CS = Consort(m => m.op === 'at' ? at(m.t, Object.assign({ type: 'deep' }, m.m)) : post(Object.assign({ type: 'deep' }, m)));
// LOOK: how far ahead of the clock notes are handed over, in seconds. A note is handed over once and never late: what a stalled page has let go by is left out, not bunched up
const LOOK = 0.16, T = { on: false, t0: 0, sent: 0, arr: null, loop: false, sec: null, bpm: 96, who: '', sentN: 0, skipped: 0, done: null, log: [] };
// the five in an arc in front of whoever is listening at a screen: skins in the middle, the lyre and the bow either side, the reed and the harp at the ends
const ARC = [0, -0.5, 0.5, -1, 1];
function arc() { const x = P.x, z = P.z, y = P.y + 1.3, yaw = P.yaw; ARC.forEach((a, i) => { const d = 3.2, ang = yaw - a * 0.6; CS.place(i, [x - Math.sin(ang) * d, y, z - Math.cos(ang) * d]); }); CS.rooms([x - Math.sin(yaw) * 3.4, y + 0.4, z - Math.cos(yaw) * 3.4]); }
function levels(a0) { const a = a0 || T.arr; if (!a) return; CS.gain(null, a.master / 0.8); CS.right(Math.cos(P.yaw), -Math.sin(P.yaw), P.x, P.z); a.tracks.forEach((t, i) => { CS.gain(i, t.vol / 0.8); CS.tone(i, t.pan); CS.voice(i, t.alt); }); }
// begin at a beat. loop: go round for ever; who: 'composer' or 'fire'; done: called when an arrangement that does not loop has been played through
function start(arr, beat, loop, who, done) { if (!A.ready) return false; if (T.on) CS.all(); T.arr = arr; T.bpm = arr.bpm; T.loop = !!loop; T.sec = null; T.t0 = now() + 0.14 - beat * 60 / arr.bpm; T.sent = beat; T.on = true; T.who = who || 'composer'; T.done = done || null; T.end = null; T.sentN = 0; T.log.length = 0; CS.tempo(arr.bpm); levels(); return true; }
function halt() { if (!T.on) return; T.on = false; CS.all(); }
const beatNow = () => (now() - T.t0) * T.bpm / 60;
// called every frame: hand over what starts in the next stretch. T.end, if set, is a beat to finish at (a bar line, when the five are stopped): nothing after it is handed over
function pump() { if (!T.on) return; const a = T.arr; if (a.bpm !== T.bpm) { const b = beatNow(); T.bpm = a.bpm; T.t0 = now() - b * 60 / T.bpm; CS.tempo(T.bpm); } levels(); const b = beatNow(), len = T.end !== null && T.end !== undefined ? Math.min(R.beats(a), T.end) : R.beats(a), spb = 60 / T.bpm, head = T.loop ? b + LOOK / spb : Math.min(len, b + LOOK / spb);
  if (b > T.sent) { T.skipped += 1; T.sent = b; }   // the page stood still for longer than the look ahead: what went by is gone
  if (head > T.sent) { for (const n of T.loop && T.sec ? R.windowIn(a, T.sent, head, T.sec[0], T.sec[1]) : R.window(a, T.sent, head, T.loop)) { const when = T.t0 + n.t * spb; CS.note(n.track, n.p, n.v, n.d * spb, when); T.sentN++; if (T.log.length < 400) T.log.push([n.track, n.p, +when.toFixed(4)]); G.consortNote && G.consortNote(n.track, n.p, n.v, when, n.d * spb); } T.sent = head; }
  if (!T.loop && b >= len + 0.05) { T.on = false; const f = T.done; T.done = null; if (f) f(); } }

// ---------- the composer
// the part that goes round, when it is begun before that part's end: from after it the music goes on to the end of the whole
const secAt = p => { const s = comp.section(); return s && p < s[1] - 1e-6 ? s.slice() : null; }, place = () => { const b = beatNow(), len = R.beats(T.arr); return !T.loop ? Math.min(len, Math.max(0, b)) : T.sec ? R.turn(Math.max(0, b), T.sec[0], T.sec[1]) : ((b % len) + len) % len; }, ours = () => T.on && T.who === 'composer';
// told something new while it plays (LOOP pressed, the part marked or moved): it goes on from where it is, and what has been handed over already is not given twice
function anew(p, loop) { const ahead = T.sent - beatNow(); T.loop = loop; T.sec = loop ? secAt(p) : null; T.t0 = now() - p * 60 / T.bpm; T.sent = p + Math.max(0, ahead); }
comp.on('play', e => { arc(); if (start(e.arr, e.beat, e.loop, 'composer', () => comp.stop())) T.sec = e.loop ? secAt(e.beat) : null; });
comp.on('loop', e => { if (ours()) anew(place(), !!e.on); });
comp.on('section', e => { if (!ours()) return; let p = e.to === undefined ? place() : e.to; const s = comp.section(); if (T.loop && s && (p < s[0] || p >= s[1])) p = s[0]; anew(clampTo(p), T.loop); });
comp.on('seek', e => { if (!ours()) return; start(T.arr, e.beat, T.loop, 'composer', T.done); T.sec = T.loop ? secAt(e.beat) : null; });
const clampTo = p => Math.max(0, Math.min(R.beats(T.arr) - 1e-3, p));
comp.on('stop', () => { if (T.who === 'composer') halt(); });
comp.on('audition', e => { if (!A.ready) return; if (!T.on) arc(); const i = e.track, p = e.p !== undefined ? e.p : e.row; if (i === undefined || p === undefined) return; if (!T.on) levels(comp.arrangement()); CS.note(i, p, e.v || 0.8, 0.45, now() + 0.02); });
comp.on('note', e => { if (!A.ready) return; if (!T.on) { arc(); levels(comp.arrangement()); } if (e.on) CS.note(e.track, e.p, e.v); else CS.off(e.track, e.p); });
// the keyboard, while the composer is leaned in to: a key is a note on the armed track (the six lowest keys of each octave are the six skins), heard at once and written if it is recording
const armed = () => comp.arrangement().tracks.findIndex(t => t.arm), pitchOf = (i, semi) => i === 0 ? ((semi % 6) + 6) % 6 : Math.max(RANGE[i][0], Math.min(RANGE[i][1], Math.round((RANGE[i][0] + RANGE[i][1]) / 2 / 12) * 12 + semi));
G.keyTrack = () => { const i = armed(); return i < 0 ? 'nothing: arm a track, A' : ['the skins', 'the lyre', 'the low bow', 'the reed', 'the harp'][i]; };
G.keyNote = (semi, vel) => { const i = armed(); if (i < 0) { say('Arm a track first: the A on its strip.'); return false; } const p = pitchOf(i, semi); if (!comp.noteOn(p, vel)) { /* not recording: noteOn has still told the listeners, so it is heard */ } return true; };
G.keyOff = semi => { const i = armed(); if (i < 0) return; comp.noteOff(pitchOf(i, semi)); };
function updatePerform() { pump(); if (ours() && comp.S.playing) comp.S.beat = place(); }
export { CS as CONSORT, T as PLAYING, start as playArrangement, halt as stopArrangement, updatePerform, arc as consortArc };
