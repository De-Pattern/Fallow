// A block driven by a hand's blow (the four black ones, src/island/lustres.js slap): the first engine must make that blow, since the engine of touch does not hand its own on.
// In 0.44 touch took it over and the block was silent. Measured, not heard.   node tools/test-slap.mjs
import fs from 'node:fs'; import '../src/engine.js'; import '../src/deep.js'; import '../src/matter.js';
const { FallowEngine: Engine, FallowMatter: M } = globalThis, SR = 48000; let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const run = own => { const e = new Engine(SR); Object.assign(e.env, { rain: 0, wind: 0, wet: 0 }); if (e.es) Object.assign(e.es, e.env); e.msg({ type: 'pose', ear: [0, 1.6, 0, 0], mic: [0, 1.4, 0, 0, 0] });
  const n = SR / 128, L = new Float32Array(128), R = new Float32Array(128), d = { mat: 'skin', size: 1.8, sid: 77, p: [0, 1.4, -1.2], m: M.recipe('a black one', 'skin', 1.8, 77, {}) }; if (own) d.matter = 0; let lv = 0, alive = 0, tot = 0;
  for (let b = 0; b < n; b++) { if (b === 20) { e.msg({ type: 'strike', key: 'lus', d, vel: 0.5, hard: 0.22 }); e.msg({ type: 'deep', op: 'on', kind: 'table', id: 'lusk', hz: 55, vel: 0.7, pos: [0, 1.4, -1.2], from: 'lus', rf: 4, pw: 1.3, dur: 0.07, g: 0.85, p: { ringing: 1.1, striker: 0.4 } }); }
    e.process(L, R, 128); for (const x of L) tot = Math.max(tot, Math.abs(x)); const s = e.deep.sl.find(s => s.on && s.id === 'lusk'); if (s) { alive++; lv = Math.max(lv, s.lv); } }
  return { lv, ms: alive * 128 / SR * 1000, tot }; };
const old = run(false), now = run(true); console.log('taken over by touch: block at ' + old.lv.toFixed(5) + ' for ' + old.ms.toFixed(0) + ' ms, all of it peaks ' + old.tot.toFixed(4)); console.log('its own blow:        block at ' + now.lv.toFixed(5) + ' for ' + now.ms.toFixed(0) + ' ms, all of it peaks ' + now.tot.toFixed(4));
ok(now.lv > 0.001 && now.ms > 100, 'the block sounds when the first engine makes the blow'); ok(old.lv < now.lv * 0.05, 'and is silent when touch takes the blow over, which is why the slap says matter: 0');
ok(/matter: 0 \}\);[^\n]*A\.hark\(b\.name\); post\(\{ type: 'strike'/.test(fs.readFileSync(new URL('../src/island/lustres.js', import.meta.url), 'utf8')), 'the slap in the game says so'); console.log(fail ? fail + ' FAILED' : 'ALL PASSED'); process.exit(fail ? 1 : 0);
