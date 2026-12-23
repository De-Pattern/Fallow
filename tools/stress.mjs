// The three engines under load and under nonsense, measured. node tools/stress.mjs [part]
//   parts: rates, blocks, fuzz, guard, long, cost. Nothing here is heard.
// rates: every material and exciter at 22.05, 44.1, 48 and 96 kHz stays finite and under full scale.
// blocks: the same render in blocks of 128, 100, 256, 1024 and 4096 frames (a ScriptProcessor's are large).
// fuzz: every message the engine knows, sent with fields that are missing, negative, huge, text or not numbers:
//       which ones throw, and which ones leave a number in the engine that is not a number.
// guard: what the engine does about it afterwards.
// long: twenty minutes of a busy session: memory held, the worst block.
// cost: the share of real time taken by a crowd, with the worst single block against the time a block has.
import fs from 'node:fs'; import '../src/engine.js'; import '../src/deep.js'; import '../src/cold.js';
const { FallowEngine: Engine, FALLOW_MATS: MATS } = globalThis, only = process.argv[2], want = p => !only || only === p;
let fail = 0; const ok = (c, m) => { if (!c) fail++; if (!c || process.env.V) console.log(c ? 'ok   ' : 'FAIL ', m); };
const src = fs.readFileSync(new URL('../src/engine.js', import.meta.url), 'utf8');
const run = (e, sec, N = 128, at) => { const sr = e.sr, n = Math.floor(sec * sr / N), L = new Float32Array(N), R = new Float32Array(N); let pk = 0, bad = 0, worst = 0, sum = 0; for (let b = 0; b < n; b++) { if (at) at(b, e); const t0 = performance.now(); e.process(L, R, N); const dt = performance.now() - t0; if (dt > worst) worst = dt; sum += dt; for (let i = 0; i < N; i++) { const a = Math.abs(L[i]), c = Math.abs(R[i]); if (!(a <= 4) || !(c <= 4)) bad++; else { if (a > pk) pk = a; if (c > pk) pk = c; } } } return { pk, bad, worst, share: sum / (sec * 1000), budget: N / sr * 1000 }; };
const quiet = e => { Object.assign(e.env, { rain: 0, wind: 0, wet: 0.15 }); Object.assign(e.es, e.env); e.msg({ type: 'pose', ear: [0, 1.6, 0, 0], mic: [0, 1.4, 0, 0, 0] }); return e; };
const mats = Object.keys(MATS);

if (want('rates')) for (const sr of [22050, 44100, 48000, 96000]) { let bad = 0, hot = 0, worstPk = 0, who = '';
  for (const mat of mats) for (const size of [0.05, 1, 6]) { const e = quiet(new Engine(sr, 3)); const r = run(e, 0.5, 128, b => { if (b === 2) { e.strike('a', { mat, size, p: [0, 1.4, -1] }, 1, 1); for (const k of [1, 2, 3, 17, 18, 19, 20]) e.sustain('s' + k, { mat, size, p: [1, 1.4, -1] }, k, 1); } }); bad += r.bad; if (r.pk > 0.999) hot++; if (r.pk > worstPk) { worstPk = r.pk; who = mat + ' size ' + size; } }
  console.log('rate', sr, 'materials', mats.length, 'bad samples', bad, 'at the ceiling', hot, 'highest peak', worstPk.toFixed(3), who); ok(bad === 0, 'at ' + sr + ' Hz every material, struck and held eight ways at three sizes, stays a number'); }

if (want('blocks')) for (const N of [128, 100, 256, 1024, 4096]) { const e = quiet(new Engine(48000, 5)); Object.assign(e.env, { rain: 0.7, wind: 0.6, fire: 1, water: 1 }); const r = run(e, 4, N, b => { if (b % 3 === 1) e.strike('k' + b % 9, { mat: mats[b % mats.length], size: 0.7, p: [0, 1.4, -2] }, 0.8, 0.8); if (b % 2 === 0) e.msg({ type: 'event', ev: 'step', ground: 'gravel', wet: 0.5 }); if (b === 1) { e.msg({ type: 'fol', id: 'g', kind: 'gravel', press: 0.8, speed: 0.8, p: [0, 0, -1] }); e.strike('fx', { mat: 'sinew', size: 1, p: [0, 1, -1], fx: 0.6 }, 0.8, 0.8); e.msg({ type: 'patch', op: 'add', id: 't1', kind: 'osc', p: {}, pos: [0, 1, -2] }); e.msg({ type: 'patch', op: 'tap', id: 't1', key: 'k1', d: { mat: 'metal', size: 1, p: [0, 1, -2] }, out: 1 }); } if (b === 2) e.msg({ type: 'at', dt: 0.01234, m: { type: 'strike', key: 'z', d: { mat: 'glass', size: 0.5, p: [0, 1, -1] }, vel: 1, hard: 1 } }); });
  console.log('block', String(N).padStart(4), 'bad', r.bad, 'peak', r.pk.toFixed(3), 'share', (r.share * 100).toFixed(1) + '%', 'worst block', r.worst.toFixed(2), 'ms of', r.budget.toFixed(2)); ok(r.bad === 0 && r.pk < 1, 'blocks of ' + N + ' frames are sound'); }

// ---------- nonsense
const types = [...new Set([...src.matchAll(/case '([a-zA-Z0-9]+)'/g)].map(x => x[1]))];
const fields = [...new Set([...src.matchAll(/\bm\.([a-zA-Z_$][a-zA-Z0-9_$]*)/g)].map(x => x[1]))].filter(k => !['type', 'rid'].includes(k));
const dfields = [...new Set([...src.matchAll(/\bd\.([a-zA-Z_$][a-zA-Z0-9_$]*)/g)].map(x => x[1]))];
let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296, pick = a => a[Math.floor(rnd() * a.length)];
const junk = () => pick([undefined, null, NaN, Infinity, -Infinity, -1, 0, 1, 1e9, -1e9, 1e-30, 0.5, 'x', '', [], [NaN, NaN, NaN], [0, 1.4, -1], {}, true, 3, 440, 20000, 1e5]);
const sane = () => pick([0, 1, 0.5, 2, 3, 440, 110, 0.1, [0, 1.4, -1], 'a', 1, 1, 0.8]);
const mk = (type, wild) => { const m = { type }; const n = 2 + Math.floor(rnd() * 10); for (let i = 0; i < n; i++) m[pick(fields)] = wild ? junk() : sane(); if (rnd() < 0.7) { const d = {}; for (let i = 0; i < 6; i++) d[pick(dfields)] = wild ? junk() : sane(); d.mat = rnd() < 0.8 ? pick(mats) : junk(); if (rnd() < 0.6) d.p = wild ? junk() : [rnd() * 4 - 2, 1.4, -rnd() * 4]; m.d = d; } if (rnd() < 0.5) m.key = pick(['a', 'b', 'c', 7]); if (rnd() < 0.5) m.id = pick(['a', 1, 2, 'i1']); return m; };
const finite = e => { const L = new Float32Array(128), R = new Float32Array(128); let bad = 0; for (let b = 0; b < 40; b++) { e.process(L, R, 128); for (let i = 0; i < 128; i++) if (!Number.isFinite(L[i]) || !Number.isFinite(R[i])) bad++; } return bad; };
if (want('fuzz')) { const thrown = {}, nan = {}, thrownIn = {}, healed = {}, stuck = {}; let sent = 0; const skip = new Set(['dump', 'restore']);
  for (const wild of [0, 1]) for (const type of types) { if (skip.has(type)) continue; for (let rep = 0; rep < (wild ? 60 : 25); rep++) { const e = quiet(new Engine(48000, 9)); e.strike('a', { mat: 'glass', size: 0.6, p: [0, 1.4, -1] }, 0.8, 0.8); e.sustain('b', { mat: 'metal', size: 1, p: [1, 1.4, -1] }, 2, 0.8); const m = mk(type, wild); sent++;
        try { e.msg(m); } catch (err) { const k = type + (wild ? '' : ' (sane)'); (thrown[k] = thrown[k] || new Set()).add(String(err.message).slice(0, 70)); continue; }
        let bad = 0; try { bad = finite(e); } catch (err) { const k = type + (wild ? '' : ' (sane)'); (thrownIn[k] = thrownIn[k] || new Set()).add(String(err.message).slice(0, 70)); continue; }
        const k = type + (wild ? '' : ' (sane)'), js = () => JSON.stringify(m, (_, v) => typeof v === 'number' && !Number.isFinite(v) ? String(v) : v).slice(0, 200);
        if (bad) { if (!nan[k]) nan[k] = js(); }
        if (e.ill.heal) { healed[k] = (healed[k] || 0) + 1; const n0 = e.ill.n; for (let i = 0; i < 6; i++) finite(e); const late = e.ill.n; finite(e); finite(e); if (e.ill.n > late) { if (!stuck[k]) stuck[k] = js(); } void n0; } } }
  const show = (o, f) => Object.keys(o).sort().map(k => '  ' + k + ': ' + f(o[k])).join('\n');
  console.log('fuzz:', sent, 'messages of', types.length, 'kinds');
  console.log(' the message itself throws out of msg():', Object.keys(thrown).length, '\n' + show(thrown, s => [...s].slice(0, 2).join(' | ')));
  console.log(' the NEXT BLOCK throws (in a worklet this silences the game for good):', Object.keys(thrownIn).length, '\n' + show(thrownIn, s => [...s].slice(0, 2).join(' | ')));
  console.log(' the output stops being a number:', Object.keys(nan).length, '\n' + show(nan, s => s));
  console.log(' the engine had to put itself right (kinds, times):', Object.keys(healed).length, Object.entries(healed).map(([k, v]) => k + ' ' + v).join(', '));
  console.log(' and the cause stayed, so it is silent while it lasts:', Object.keys(stuck).length, '\n' + show(stuck, s => s));
  ok(Object.keys(thrownIn).length === 0, 'no message makes the next block throw'); ok(Object.keys(nan).length === 0, 'no message leaves the output not a number'); }

if (want('guard')) { // poison the engine the way a bad number would, and see whether it comes back
  const e = quiet(new Engine(48000, 4)); e.strike('a', { mat: 'glass', size: 0.6, p: [0, 1.4, -1] }, 0.8, 0.8); run(e, 0.2); e.rvl[0][e.rvi[0]] = NaN; e.v[0].y1[0] = NaN; const a = run(e, 0.5); e.strike('c', { mat: 'bell', size: 0.6, p: [0, 1.4, -1] }, 0.8, 0.8); const b = run(e, 0.5);
  console.log('guard: after a poisoned hall and voice, bad samples in the next half second', a.bad, 'and in the one after', b.bad, 'peak', b.pk.toFixed(4)); ok(b.bad === 0 && b.pk > 1e-3, 'an engine that has gone wrong comes back and sounds again');
  const e2 = quiet(new Engine(48000, 4)); e2.msg({ type: 'at', dt: 0.01, m: { type: 'strike', key: 'a', d: null, vel: 1, hard: 1 } }); let threw = 0; try { run(e2, 0.1); } catch { threw = 1; } ok(!threw, 'a bad message asked for at an exact time does not stop the block'); }

if (want('long')) { const e = new Engine(48000, 77); e.msg({ type: 'pose', ear: [0, 1.6, 0, 0], mic: [0, 1.4, 0, 0, 0] }); if (global.gc) global.gc(); const h0 = process.memoryUsage(), sec = +process.env.LONG || 1200; let id = 0, worst = 0, bad = 0, sum = 0; const N = 128, L = new Float32Array(N), R = new Float32Array(N), nb = Math.floor(sec * 48000 / N), marks = [];
  for (let b = 0; b < nb; b++) { const t = b * N / 48000;
    if (b % 40 === 0) e.strike('k' + (b / 40) % 300, { mat: mats[(b / 40) % mats.length], size: 0.3 + rnd() * 2, p: [rnd() * 8 - 4, 1.4, -rnd() * 8] }, rnd(), rnd());
    if (b % 400 === 7) e.sustain('s' + b % 5, { mat: pick(mats), size: 1, p: [1, 1.4, -1] }, pick([1, 2, 3, 17, 18, 19, 20]), rnd());
    if (b % 400 === 207) for (let k = 0; k < 5; k++) e.sustain('s' + k, { mat: 'wood', size: 1 }, 1, 0);
    if (b % 3000 === 11) e.msg({ type: 'env', env: { rain: rnd(), wind: rnd(), wet: rnd() * 0.5, fire: rnd() > 0.5 ? 1 : 0, water: rnd() } });
    if (b % 9000 === 100) e.msg({ type: 'rec', on: 1, id: ++id }); if (b % 9000 === 4100) e.msg({ type: 'rec', on: 0 });
    if (b % 9000 === 4200 && id > 3) e.msg({ type: 'fileDel', id: id - 3 });
    if (b % 2000 === 50) e.msg({ type: 'event', ev: pick(['clap', 'snap', 'twig', 'tear', 'pour', 'thunder', 'step']), pan: 0, dist: 1, ground: 'gravel' });
    if (b % 5000 === 60) e.msg({ type: 'at', dt: 0.2, m: { type: 'bird', kind: b % 3, seed: b, pan: 0, dist: 5 } });
    const t0 = performance.now(); e.process(L, R, N); const dt = performance.now() - t0; sum += dt; if (dt > worst) worst = dt; for (let i = 0; i < N; i += 8) if (!Number.isFinite(L[i])) bad++;
    if (b % 12 === 0) e.viz();
    if (b % Math.floor(nb / 5) === 0 && b) { if (global.gc) global.gc(); const m = process.memoryUsage(); marks.push((t / 60).toFixed(0) + ' min: heap ' + ((m.heapUsed - h0.heapUsed) / 1048576).toFixed(1) + ' MB, buffers ' + ((m.arrayBuffers - h0.arrayBuffers) / 1048576).toFixed(1) + ' MB'); } }
  console.log('long:', sec / 60, 'minutes; share of real time', (sum / sec / 10).toFixed(1) + '%; worst block', worst.toFixed(2), 'ms of 2.67; bad', bad, '\n  ' + marks.join('\n  ')); ok(bad === 0, 'a long session stays a number'); }

if (want('cost')) { const crowd = (label, sr, f) => { const e = quiet(new Engine(sr, 12)); f(e); run(e, 0.5); const r = run(e, 4); console.log('cost', label.padEnd(34), 'at', sr, (r.share * 100).toFixed(1).padStart(5) + '% of real time, worst block', r.worst.toFixed(2), 'ms of', r.budget.toFixed(2), 'peak', r.pk.toFixed(2), 'bad', r.bad); return r; };
  for (const sr of [44100, 48000]) { crowd('idle weather', sr, () => 0); crowd('storm', sr, e => Object.assign(e.env, { rain: 1, wind: 1, fire: 1, water: 1, hum: 1 }));
    crowd('40 ringing things', sr, e => { for (let i = 0; i < 40; i++) e.strike('k' + i, { mat: ['metal', 'pipe', 'glass', 'wire'][i % 4], size: 0.5 + i * 0.05, p: [0, 1.4, -1] }, 1, 1); });
    crowd('12 bowed, 12 blown in a storm', sr, e => { Object.assign(e.env, { rain: 1, wind: 1 }); for (let i = 0; i < 12; i++) { e.sustain('b' + i, { mat: 'sinew', size: 0.5 + i * 0.1, body: 'wood', p: [0, 1.4, -1] }, 17, 1, 1); e.sustain('w' + i, { mat: 'air', size: 0.5 + i * 0.1, p: [0, 1.4, -1] }, 20, 1, 1); } }); } }
console.log(fail ? fail + ' FAILED' : 'stress: all passed'); process.exit(fail ? 1 : 0);
