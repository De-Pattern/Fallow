// The consort's arrangement as arithmetic (src/game/arrcore.js), in node: node tools/test-arr.mjs
import * as R from '../src/game/arrcore.js';
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); }, js = x => JSON.stringify(x, (k, v) => v instanceof Uint8Array ? Array.from(v) : v), same = (a, b) => js(a) === js(b), near = (a, b) => Math.abs(a - b) < 1e-9;
const W = (a, t0, t1, l) => R.window(a, t0, t1, l).map(q => [q.track, q.p, +q.t.toFixed(4)]), e = (on, p, t, v) => ({ on, p, t, v });
const full = () => { const a = R.make({ bpm: 120, bars: 8 }); for (let k = 0; k < 40; k++) R.add(a, 1 + k % 4, { t: (k * 0.77) % 31, d: 0.3 + (k % 5) / 3, p: 48 + (k * 5) % 5, v: (k % 10) / 10 }); for (let k = 0; k < 60; k++) R.step(a, k % 6, (k * 7) % 128); for (let k = 0; k < 9; k++) R.step(a, 2, k * 4); return a; };
// ---------- length
ok(R.maxBars(40) === 30, 'at 40 bpm thirty bars fit in three minutes');
ok(R.maxBars(120) === 90, 'at 120, ninety');
ok(R.maxBars(200) === 96, 'at 200 a hundred and fifty would, and ninety-six is the most there can be');
{ const a = R.make({ bpm: 120, bars: 90 });
  ok(R.fits(a) && R.clock(R.seconds(a)) === '3:00', 'ninety bars at 120 are 3:00 to the second, and fit');
  ok(R.setBars(a, 91) === R.PAST && a.bars === 90, 'one more is refused: "' + R.PAST + '"');
  ok(R.setBpm(a, 119) === R.PAST && a.bpm === 120, 'and so is a slower tempo');
  ok(R.setBpm(a, 200) === '' && R.setBars(a, 200) === R.PAST && a.bars === 90, 'at 200 bpm, 200 bars are refused');
  ok(R.setBars(a, 100) === R.MOST && a.bars === 90, 'a hundred bars, which would fit, are refused for being more than ninety-six');
  R.setBpm(a, 999); const b = R.make({ bars: 4 }); R.setBpm(b, 3); ok(a.bpm === 200 && b.bpm === 40, 'tempo stops at 200 and at 40');
  let over = 0; for (let v = 40; v <= 200; v++) { const c = R.make({ bpm: v, bars: R.maxBars(v) }); if (!R.fits(c) || (c.bars < 96 && R.fits(c, v, c.bars + 1))) over++; } ok(!over, 'at every tempo the most bars fit and one more does not'); }
{ const a = R.make({ bars: 4 }); R.add(a, 1, { t: 13, d: 2, p: 60, v: 0.5 }); R.add(a, 1, { t: 6, d: 4, p: 62, v: 0.5 }); R.step(a, 0, 60);
  ok(/^2 notes stand after bar 2/.test(R.setBars(a, 2)) && a.bars === 4, 'bars with notes in them are not cut without asking');
  ok(R.setBars(a, 2, true) === '' && a.tracks[1].notes.length === 1 && a.tracks[1].notes[0].d === 2 && a.tracks[0].rows[0].steps.length === 32, 'asked, they are, and what ran over the end ends at it');
  R.undo(a); ok(a.bars === 4 && a.tracks[1].notes.length === 2 && a.tracks[0].rows[0].steps[60] === 1, 'and undo brings them back'); }
// ---------- what is heard
{ const a = R.make({ bars: 2 }); R.add(a, 1, { t: 0, d: 1, p: 60, v: 0.5 }); R.add(a, 2, { t: 7.5, d: 0.5, p: 40, v: 0.6 }); R.step(a, 0, 0); R.step(a, 3, 5); R.step(a, 3, 5);
  ok(same(W(a, 0, 8), [[0, 0, 0], [1, 60, 0], [0, 3, 1.25], [2, 40, 7.5]]), 'a window gives every note that starts in it, in order, the steps as notes');
  const d = R.window(a, 0, 8).filter(q => !q.track); ok(d[0].v === 0.7 && d[1].v === 1 && d[0].d === 0.25 && d[1].p === 3, 'a step is a quarter of a beat at 0.7, an accent at 1, its pitch the row');
  ok(same(W(a, 0, 1.25), [[0, 0, 0], [1, 60, 0]]) && same(W(a, 1.25, 1.26), [[0, 3, 1.25]]), 'the start of a window is in it and its end is not');
  ok(same(W(a, 7, 9, true), [[2, 40, 7.5], [0, 0, 8], [1, 60, 8]]), 'across the seam of the loop, times go on rising');
  ok(same(W(a, 7, 9), [[2, 40, 7.5]]), 'without loop it ends at the end');
  ok(same(W(a, 7, 1, true), W(a, 7, 9, true)), 'a window asked from 7 to 1 is the same stretch');
  ok(R.window(a, 800, 808, true).length === 4 && R.window(a, 0, 80, true).length === 40, 'the hundredth time round is like the first; ten rounds asked at once are ten rounds');
  let c = 0, t = 0; const seen = []; while (t < 80) { const u = Math.min(80, t + 0.0371); for (const q of R.window(a, t, u, true)) seen.push(q); t = u; c++; } ok(seen.length === 40 && seen.every((q, k) => !k || q.t >= seen[k - 1].t), c + ' small windows end to end give every note once and in order'); }
{ const a = R.make({ bars: 1 }); for (let s = 0; s < 16; s++) R.step(a, 0, s); R.add(a, 1, { t: 0.75, d: 0.25, p: 60, v: 1 }); R.add(a, 1, { t: 0.8, d: 0.25, p: 62, v: 1 }); R.setSwing(a, 1 / 3); const q = R.window(a, 0, 4), s = q.filter(x => !x.track).map(x => x.t);
  ok(s.length === 16 && s.every((x, k) => near(x, k * 0.25 + (k % 2 ? 0.33 * 0.25 : 0))), 'swing makes the off sixteenths late and leaves the others');
  ok(near(q.find(x => x.p === 60).t, 0.75 + 0.0825) && near(q.find(x => x.p === 62).t, 0.8), 'a note on an off sixteenth swings with them; a loose one stays where it was played');
  let k = 0; for (let t = 0; t < 800; t++) k += R.window(a, t * 0.05, (t + 1) * 0.05, true).length; ok(k === 180, 'swung, 800 small windows still give each once (' + k + ' of 180)');
  R.setSwing(a, 9); ok(a.swing === 0.5 && R.window(a, 3.8, 4.2, true).some(x => near(x.t, 3.875)), 'swing stops at a half, and the last sixteenth, so swung, is still before the seam'); }
{ const a = R.make({ bars: 1 }); for (let i = 1; i < 5; i++) R.add(a, i, { t: 1, d: 1, p: 50, v: 1 }); R.step(a, 0, 4); R.step(a, 1, 4); const who = () => R.window(a, 0, 4).map(q => q.track + ':' + q.p).join(' ');
  R.setTrack(a, 2, 'mute', true); ok(who() === '0:0 0:1 1:50 3:50 4:50', 'a muted track is not heard');
  R.setTrack(a, 1, 'solo', true); R.setTrack(a, 2, 'solo', true); ok(who() === '1:50', 'of two alone, the muted one stays silent');
  R.setTrack(a, 2, 'mute', false); ok(who() === '1:50 2:50' && R.audible(a, 2) && !R.audible(a, 0), 'unmuted, both are heard and nothing else');
  R.setTrack(a, 1, 'solo', false); R.setTrack(a, 2, 'solo', false); R.setRowMute(a, 0, true); ok(who() === '0:1 1:50 2:50 3:50 4:50', 'a muted row is silent and the other rows are not');
  R.setTrack(a, 1, 'arm', true); R.setTrack(a, 3, 'arm', true); ok(a.tracks.map(T => +T.arm).join('') === '00010', 'one track is armed at a time'); }
// ---------- changes
{ const a = R.make({ bars: 4 });
  ok(R.RANGE.slice(1).every(([lo, hi], k) => !R.add(a, k + 1, { t: 0, d: 1, p: lo - 1, v: 1 }) && !R.add(a, k + 1, { t: 0, d: 1, p: hi + 1, v: 1 }) && R.add(a, k + 1, { t: 0, d: 1, p: lo, v: 1 }) && R.add(a, k + 1, { t: 0, d: 1, p: hi, v: 1 })), 'each instrument takes its lowest and highest note and none beyond');
  ok(!R.add(a, 1, { t: 16, d: 1, p: 60, v: 1 }) && !R.add(a, 1, { t: -1, d: 1, p: 60, v: 1 }) && !R.add(a, 0, { t: 0, d: 1, p: 1, v: 1 }), 'nothing is set before the start, after the end, or as a loose note on the skins');
  const q = R.add(a, 1, { t: 14, d: 9, p: 60, v: 7 }); ok(q.d === 2 && q.v === 1, 'a note is no longer than what is left, no louder than 1');
  R.move(a, 1, q, 5, 0); const t1 = q.t; R.move(a, 1, q, -99, 99); ok(t1 === 14 && q.t === 0 && q.p === 84, 'it is not moved past the end, before the start or above its reach');
  const p = R.add(a, 1, { t: 2, d: 1, p: 80, v: 0.5 }); R.move(a, 1, [q, p], 1, -10); ok(q.t === 1 && p.t === 3 && q.p === 74 && p.p === 70, 'several move together');
  R.move(a, 1, [q, p], -5, 50); ok(q.t === 0 && p.t === 2 && p.p === 80 && q.p === 84, 'and stop together');
  R.stretch(a, 1, q, 0); const d0 = q.d; R.stretch(a, 1, q, 99); ok(d0 === 1 / 32 && q.d === 16, 'a note is never nothing, nor longer than the piece');
  ok(!R.transpose(a, 1, 5, [p]) && p.p === 80 && R.transpose(a, 1, 4, [p]) && p.p === 84, 'a phrase is moved in pitch whole or not at all'); }
{ const a = R.make({ bars: 2 }), q = [0.1, 0.9, 1.6].map(t => R.add(a, 3, { t, d: 0.2, p: 60, v: 1 }));
  R.quantise(a, 3, 0.5, 0.5); ok(near(q[0].t, 0.05) && near(q[1].t, 0.95) && near(q[2].t, 1.55), 'pulled half way to the grid');
  R.quantise(a, 3, 0.5, 1, [q[1]]); ok(q[1].t === 1 && q[0].t > 0.04, 'or all the way, and only the ones chosen');
  R.quantise(a, 3, 1 / 3, 1); ok(a.tracks[3].notes.length === 3 && a.tracks[3].notes.every(x => near(x.t * 3, Math.round(x.t * 3))), 'thirds of a beat hold too');
  R.clearTrack(a, 3); R.add(a, 3, { t: 1, d: 1, p: 60, v: 0.4 }); R.add(a, 3, { t: 1.5, d: 4, p: 62, v: 0.4 }); R.add(a, 3, { t: 5, d: 1, p: 70, v: 1 }); R.copyBar(a, 3, 0, 1); ok(same(a.tracks[3].notes.map(x => [x.t, x.p, x.d]), [[1, 60, 1], [1.5, 62, 4], [5, 60, 1], [5.5, 62, 2.5]]), 'a bar of notes copied to the next replaces what was there and ends at the end'); }
{ const a = R.make({ bars: 2 }), r = () => a.tracks[0].rows; ok(R.step(a, 2, 4) === 1 && R.step(a, 2, 4) === 2 && R.step(a, 2, 4) === 0, 'a step goes on, accent, off');
  ok(R.step(a, 6, 0) === -1 && R.step(a, 0, 32) === -1, 'there is no seventh row and no step past the end');
  R.step(a, 0, 0); R.step(a, 5, 15); R.step(a, 5, 15); R.step(a, 1, 20); R.copyBar(a, 0, 0, 1); ok(r().every(q => q.steps.subarray(0, 16).join() === q.steps.subarray(16).join()) && r()[5].steps[31] === 2, 'a bar of steps copied to the next is the same, accents and all'); ok(!R.copyBar(a, 0, 1, 2), 'there is no bar after the last');
  R.clearRow(a, 5, 0); ok(r()[5].steps[15] === 0 && r()[5].steps[31] === 2, 'a row cleared for one bar'); R.clearRow(a, 5); ok(!r()[5].steps.some(Boolean) && r()[0].steps[0] === 1, 'and for all of them, the others left'); }
// ---------- played in
{ const a = R.make({ bars: 2 }), N = () => a.tracks[3].notes; R.record(a, 3, [e(true, 60, 1, 0.8), e(false, 60, 2)]); ok(same(N(), [{ t: 1, d: 1, p: 60, v: 0.8 }]), 'a note on and a note off are a note');
  R.record(a, 3, [e(true, 64, 6.5, 0.5)]); ok(N()[1].d === 1.5, 'one still held at the end ends there');
  R.record(a, 3, [e(true, 65, 7, 0.5), e(false, 65, 0.5)]); ok(N()[2].d === 1, 'and one held as the loop came round');
  R.record(a, 3, [e(true, 60, 1.5, 0.6), e(false, 60, 1.75)]); const q = N().filter(x => x.p === 60); ok(q.length === 2 && q[0].d === 0.5 && q[1].t === 1.5, 'the same pitch played over a note cuts it short');
  R.record(a, 3, [e(true, 67, 3, 1), e(true, 67, 3.5, 1), e(false, 67, 4)]); ok(same(N().filter(x => x.p === 67).map(x => [x.t, x.d]), [[3, 0.5], [3.5, 0.5]]), 'struck again without being let go, it is two notes');
  ok(R.record(a, 3, [e(true, 20, 1, 1), e(false, 20, 2)]) === 0, 'what the instrument cannot reach is not written'); }
{ const a = R.make({ bars: 2 }), r = () => a.tracks[0].rows; R.record(a, 0, [e(true, 2, 1.1, 0.6), e(false, 2, 1.2), e(true, 3, 1.4, 0.95), e(true, 0, 7.95, 0.6)]);
  ok(r()[2].steps[4] === 1 && r()[3].steps[6] === 2 && r()[0].steps[31] === 1, 'on the skins each blow goes to the nearest sixteenth, a hard one as an accent, one at the very end to the last');
  R.record(a, 0, [e(true, 0, 7.95, 0.6)], true); ok(r()[0].steps[0] === 1, 'or, going round, to the first'); const c = R.canUndo(a); R.undo(a); R.undo(a); ok(R.canUndo(a) === c - 2 && !r().some(q => q.steps.some(Boolean)), 'all that was played in goes back in one'); }
// ---------- back and forward, over every kind of change
{ const a = full(); R.setTrack(a, 0, 'arm', true); const n1 = () => a.tracks[1].notes[1]; const ops = { add: () => R.add(a, 1, { t: 3.3, d: 1, p: 70, v: 1 }), remove: () => R.remove(a, 1, n1()), move: () => R.move(a, 1, n1(), 1, 2), stretch: () => R.stretch(a, 1, n1(), 2.2), setVel: () => R.setVel(a, 1, n1(), 0.33), quantise: () => R.quantise(a, 1, 1, 1), transpose: () => R.transpose(a, 1, 3), copyBar: () => R.copyBar(a, 2, 0, 1), 'copyBar of steps': () => R.copyBar(a, 0, 0, 3), step: () => R.step(a, 1, 9), setStep: () => R.setStep(a, 4, 11, 2), clearRow: () => R.clearRow(a, 2), clearTrack: () => R.clearTrack(a, 3), 'clearTrack of steps': () => R.clearTrack(a, 0), record: () => R.record(a, 4, [e(true, 90, 2, 1)]), 'record of steps': () => R.record(a, 0, [e(true, 4, 2.01, 1)]), setBpm: () => R.setBpm(a, 133) === '', setBars: () => R.setBars(a, 5, true) === '', setMaster: () => R.setMaster(a, 0.31), setSwing: () => R.setSwing(a, 0.2), arm: () => R.setTrack(a, 3, 'arm', true), mute: () => R.setTrack(a, 3, 'mute', true), solo: () => R.setTrack(a, 3, 'solo', true), vol: () => R.setTrack(a, 3, 'vol', 0.11), 'a row muted': () => R.setRowMute(a, 3, true) };
  const wrong = []; for (const k in ops) { const b = js(a), did = ops[k](), c = js(a); if (!did || b === c) { wrong.push(k + ' did nothing'); continue; } R.undo(a); if (js(a) !== b) wrong.push(k + ' undone'); R.redo(a); if (js(a) !== c) wrong.push(k + ' done again'); }
  ok(!wrong.length, Object.keys(ops).length + ' kinds of change each undone and done again to the last digit' + (wrong.length ? ': ' + wrong.join(', ') : ''));
  const b0 = js(a); let k = 0; while (R.undo(a)) k++; ok(k === 64, 'sixty-four steps back and no more (' + k + ')'); while (R.redo(a)); ok(js(a) === b0, 'and all of them forward again');
  R.undo(a); R.setMaster(a, 0.77); ok(!R.canRedo(a), 'a new change after going back forgets what was ahead'); const u = R.canUndo(a); R.setMaster(a, 0.77); R.clearRow(a, 9); R.setBars(a, 200); R.tidy(a, 2); R.tidy(a, 2); ok(R.canUndo(a) <= u + 1 && !R.tidy(a, 2), 'a change that changes nothing is not one to undo'); }
{ const a = R.make({ bars: 2 }), q = R.add(a, 1, { t: 0, d: 1, p: 60, v: 1 }), u = R.canUndo(a); R.hold(a); for (let k = 0; k < 9; k++) R.move(a, 1, q, 0.25, 1); R.letGo(a); ok(R.canUndo(a) === u + 1 && q.t === 2.25, 'a note dragged through nine places is one step back');
  R.undo(a); ok(a.tracks[1].notes[0].t === 0 && a.tracks[1].notes[0].p === 60, 'to where it began'); R.hold(a); R.letGo(a); ok(R.canUndo(a) === u, 'and a press that moved nothing is none'); }
// ---------- kept
{ const a = full(); R.setSwing(a, 0.33); R.setMaster(a, 0.57); R.setTrack(a, 2, 'arm', true); R.setTrack(a, 3, 'mute', true); R.setTrack(a, 4, 'solo', true); R.setTrack(a, 1, 'vol', 0.29); R.setRowMute(a, 4, true); R.quantise(a, 2, 1 / 3, 1); R.record(a, 4, [e(true, 61, 1.23456789, 0.123), e(false, 61, 2.7182818)]);
  const s = R.pack(a), b = R.unpack(s); ok(same(a, b), 'packed and unpacked it is the same to the last digit (' + s.length + ' characters)'); ok(R.pack(b) === s && same(R.window(a, 0, 64, true), R.window(b, 0, 64, true)), 'packs to the same line again, and sounds the same');
  const m = R.make(); ok(same(R.unpack(R.pack(m)), m) && R.pack(m).length < 80, 'an empty one is ' + R.pack(m).length + ' characters'); ok([null, undefined, 7, '', 'x', 'c1|', s.slice(3), 'c1|a,b,c,d,e|||||'].every(x => R.unpack(x) === null), 'a line that is not one is not read');
  const h = R.unpack('c1|40,96,4,0,80|0,80,.|0,80,0.99999.1o.2s,0.1.4.1|0,80,|0,80,|0,80,'); ok(h && h.bars === 30 && h.tracks[1].notes.length === 1 && h.tracks[1].notes[0].d === 120, 'numbers out of bounds are brought in: ' + (h && h.bars) + ' bars at 40'); }
{ const a = R.make({ bpm: 200, bars: 96 }); for (let k = 0; k < 4000; k++) a.tracks[0].rows[k % 6].steps[(k * 5) % 1536] = 1; for (let i = 1; i < 5; i++) for (let k = 0; k < 380; k++) a.tracks[i].notes.push({ t: k, d: 1, p: 50, v: 1 }); const t = performance.now(); for (let k = 0; k < 5000; k++) R.window(a, k * 0.05, k * 0.05 + 0.4, true); const ms = (performance.now() - t) / 5000; ok(ms < 0.25, 'three minutes full of notes is asked for a stretch in ' + ms.toFixed(4) + ' ms'); }
// ---------- a marked part: gone round, made twice, emptied, cut out
{ const a = full(), W2 = (t0, t1) => R.windowIn(a, t0, t1, 4, 10).map(q => [q.track, q.p, +q.t.toFixed(4)]), once = R.window(a, 4, 10).map(q => [q.track, q.p, q.t]);
  ok(same(W2(4, 10), once.map(q => [q[0], q[1], +q[2].toFixed(4)])), 'the first time round a marked part is what stands in it'); ok(same(W2(16, 22), once.map(q => [q[0], q[1], +(q[2] + 12).toFixed(4)])), 'and the third time, two lengths later');
  let l = []; for (let t = 1; t < 40; t += 0.137) l = l.concat(W2(t, Math.min(40, t + 0.137))); const L2 = W2(1, 40); ok(l.length === L2.length && l.slice().sort().join() === L2.slice().sort().join(), 'asked for in small stretches it is the same, nothing twice and nothing missed (' + l.length + ')'); ok(W2(1, 4).length === R.window(a, 1, 4).length, 'begun before it, the music leads into it');
  ok(R.windowIn(a, 4, 30, 4, 10).every(q => { const u = R.turn(q.t, 4, 10); return u >= 4 && u < 10 && u + q.d <= 10 + 1 / 32 + 1e-6; }), 'nothing sounds on past its end'); ok(R.turn(3, 4, 10) === 3 && R.turn(10, 4, 10) === 4 && R.turn(17, 4, 10) === 5, 'and where it is on the screen goes round too'); }
{ const notes = (a, i) => a.tracks[i].notes.map(q => [q.t, q.p, q.d]).sort((x, y) => x[0] - y[0] || x[1] - y[1]), mk = () => { const a = R.make({ bars: 4 }); for (let b = 0; b < 4; b++) { R.add(a, 1, { t: b * 4, d: 1, p: 60 + b, v: 0.8 }); R.add(a, 2, { t: b * 4 + 1, d: 1, p: 30 + b, v: 0.8 }); R.step(a, b, b * 16 + 2); } return a; };
  let a = mk(), was = js(a), r = R.dupSpan(a, 4, 8); ok(r.how === 'moved' && a.bars === 5 && same(notes(a, 1).map(q => q[1]), [60, 61, 61, 62, 63]) && same(notes(a, 2).map(q => q[0]), [1, 5, 9, 13, 17]), 'made twice in all the tracks, what followed is moved along and nothing is lost'); ok(a.tracks[0].rows[1].steps[18] && a.tracks[0].rows[1].steps[34] && !a.tracks[0].rows[2].steps[34] && a.tracks[0].rows[2].steps[50] && a.tracks[0].rows[3].steps[66], 'the steps too'); R.undo(a); ok(js(a) === was, 'and it is one step back');
  r = R.dupSpan(a, 4, 8, 1); ok(r.how === 'replaced' && a.bars === 4 && same(notes(a, 1).map(q => q[1]), [60, 61, 61, 63]) && same(notes(a, 2).map(q => q[1]), [30, 31, 32, 33]), 'in one track the copy goes over what was there, and the others are left alone'); R.undo(a);
  r = R.dupSpan(a, 8, 16); ok(r.how === 'copied' && a.bars === 6, 'at the end there is room made for it'); R.undo(a); { const b = R.make({ bpm: 40, bars: 30 }); R.add(b, 1, { t: 112, d: 1, p: 60, v: 1 }); const w = js(b); ok(R.dupSpan(b, 112, 120).no === R.PAST && js(b) === w, 'past three minutes it is refused and nothing is changed'); }
  ok(R.clearSpan(a, 4, 8) && same(notes(a, 1).map(q => q[1]), [60, 62, 63]) && !a.tracks[0].rows[1].steps.some(Boolean) && a.bars === 4 && !R.clearSpan(a, 4, 8), 'emptied, the gap stays, and emptied again it is nothing'); R.undo(a); R.clearSpan(a, 4, 8, 2); ok(notes(a, 1).length === 4 && notes(a, 2).length === 3 && a.tracks[0].rows[1].steps[18], 'one track of it emptied'); R.undo(a);
  R.cutSpan(a, 4, 8); ok(a.bars === 3 && same(notes(a, 1), [[0, 60, 1], [4, 62, 1], [8, 63, 1]]) && a.tracks[0].rows[2].steps[18] && a.tracks[0].rows[2].steps.length === 48, 'cut out, what followed comes up and it is a bar shorter'); R.undo(a); ok(js(a) === was, 'and back'); ok(!R.cutSpan(a, 0, 16) && js(a) === was, 'all of it cannot be cut out');
  a = R.make({ bars: 4 }); R.add(a, 1, { t: 2, d: 12, p: 60, v: 1 }); R.cutSpan(a, 4, 8); ok(same(notes(a, 1), [[2, 60, 8]]), 'a note held right through it is shorter by it'); R.undo(a); R.clearSpan(a, 4, 8); ok(same(notes(a, 1), [[2, 60, 2]]), 'and one held into an emptied part ends where it begins'); }
{ const a = R.make({ bars: 8 }); R.record(a, 3, [e(true, 60, 7.5, 0.8), e(false, 60, 4.5)], true, [4, 8]); ok(same(a.tracks[3].notes.map(q => [q.t, q.d]), [[7.5, 0.5]]), 'played in while a part goes round, a held note ends where the part does'); R.record(a, 0, [e(true, 0, 7.95, 0.6)], true, [4, 8]); ok(a.tracks[0].rows[0].steps[16] === 1, 'and a blow just before its end is the first of it'); }
console.log(bad ? bad + ' of ' + n + ' FAILED' : 'ALL PASSED (' + n + ')'); process.exit(bad ? 1 : 0);
