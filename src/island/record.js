// The record on the turntable in the basement of the house with the red door. With the lid up, the right button lays the hand on it: the view stays, and the mouse drags the record round under its needle,
// forward and back, as fast as it is moved. What is on it is made in the engine (src/cold.js, 'vinyl'): a bar of something with a horn in it, and the noise of its groove.
//   record(o, lid, platter)   o: the thing looked at, lid: its mover (up over half), platter: the node that turns
//   recordFrame(dt, t)
import { A } from '../core/audio.js';
import { G } from '../game/state.js';
import { HOOKS } from '../game/input.js';
import { coldOn, coldSet, coldOff } from '../core/cold.js';

const S = { o: null, on: 0, px: 0, v: 0, a: 0, last: 0, n: 0, ways: 0, sg: 0, top: 0 }, PX = 330;   // dots of the mouse a second that turn it as fast as a motor would
function record(o, lid, platter) { o.record = { lid, platter }; o.grab = () => o.record.lid.to > 0.5 && G.tool === 0 || S.on; o.rubName = () => o.record.lid.to > 0.5 ? 'scratch the record' : null; }
HOOKS.move.unshift(e => { if (!S.on) return false; const mx = e.movementX || 0, my = e.movementY || 0; S.px += Math.abs(mx) >= Math.abs(my) ? mx : -my; S.last = performance.now(); G.mouseSp += Math.hypot(mx, my); return true; });
function recordFrame(dt, t) { const o = G.started && G.rmb && !G.panel && G.target && G.target.record && G.target.grab() ? G.target : null;
  if (o && !S.on) { S.on = 1; S.o = o; S.v = 0; S.px = 0; S.n++; G.pin = o; if (A.ready) { coldOn('vinyl', 'record', { pos: o.pos.toArray(), g: 0.5, rf: 4, p: { v: 0, touch: 1 } }); if (A.hark) A.hark('a record, scratched'); } }
  if (!S.on) return; if (!o && !(G.rmb && G.target === S.o && !G.panel && S.o.record.lid.to > 0.5)) { S.on = 0; if (G.pin === S.o) G.pin = null; S.v = 0; if (A.ready) coldOff('record'); return; }
  let w = S.px / Math.max(dt, 0.004) / PX; S.px = 0; if (performance.now() - S.last > 250 && G.mouseSp > 60) w = G.mouseSp / 420 * (Math.sin(t * 9) > 0 ? 1 : -1); // a stick has no way of its own to say which way
  w = Math.max(-9, Math.min(9, w)); S.v += (w - S.v) * Math.min(1, dt * 26); S.top = Math.max(S.top, Math.abs(S.v)); const g = Math.sign(Math.abs(S.v) > 0.2 ? S.v : 0); if (g && g !== S.sg) { S.sg = g; S.ways++; }
  S.a -= S.v * dt * 3.49; if (S.o.record.platter) S.o.record.platter.rotation.y = S.a; if (A.ready) coldSet('record', { p: { v: S.v } }); }
export { record, recordFrame, S as RECORD };
