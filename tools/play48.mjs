// The five, who stay (src/island/five.js, fiveplay.js), from start to finish as the owner asked on 23 December 2026: found at their ring, the two halves found and given, the
// computer at their fire, an arrangement written, heard played by them and recorded; nothing leads them away; the boat taken home with Oliver and without them; the walk from the
// dock to the camp; and a kept game from before, which had them following or in the boat or on the mainland, putting them back at their fire.
// Measured; nothing is heard.   node tools/play48.mjs [--shots=prefix]
import { open, enter } from './lib.mjs';
const shots = process.argv.find(a => a.startsWith('--shots='))?.slice(8), fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const s = await open({ width: 1000, height: 562, query: '?q=low' }), pg = s.page; await enter(pg); const E = (f, a) => pg.evaluate(f, a), wait = ms => pg.waitForTimeout(ms), shot = async n => { if (shots) await pg.screenshot({ path: `${shots}-${n}.jpg`, type: 'jpeg', quality: 88 }); };
// stand the walker at x, z and look at a point
const look = (x, z, tx, ty, tz) => E(([x, z, tx, ty, tz]) => { const P = fallow.P; P.x = x; P.z = z; P.yaw = Math.atan2(-(tx - x), -(tz - z)); P.pitch = Math.atan2(ty - (P.y + 1.68), Math.hypot(tx - x, tz - z)); }, [x, z, tx, ty, tz]);
const lookAgain = (tx, ty, tz) => E(([tx, ty, tz]) => { const P = fallow.P; P.pitch = Math.atan2(ty - (P.y + 1.68), Math.hypot(tx - P.x, tz - P.z)); P.yaw = Math.atan2(-(tx - P.x), -(tz - P.z)); }, [tx, ty, tz]);
const lookAt = async (x, z, o) => { await look(x, z, o[0], o[1], o[2]); await wait(400); await lookAgain(o[0], o[1], o[2]); await wait(300); };
// the walker taken along points at a walking pace, in the page, a step each 50 ms
const walk = (pts, v) => E(async ([pts, v]) => { const P = fallow.P; for (const [x, z] of pts) { for (;;) { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); if (d < 0.2) break; const st = Math.min(d, v * 0.05); P.x += dx / d * st; P.z += dz / d * st; P.yaw = Math.atan2(-dx, -dz); await new Promise(r => setTimeout(r, 50)); } } }, [pts, v || 2.2]);
const st = () => E('fallow.five.FIVE.st'), modes = () => E('fallow.five.FIVE.pl.map(p => p.mode)'), field = () => E('fallow.G.target && fallow.G.target.field ? fallow.G.target.field().join("  |  ") : ""');
const objOf = i => E(i => { const o = fallow.five.FIVE.pl[i].obj; return o ? [o.pos.x, o.pos.y, o.pos.z] : null; }, i);
// stand 2 m out from player i (away from the fire it sits at) and look at it
const standBy = async i => { const o = await objOf(i), c = await E(i => { const F = fallow.five.FIVE, f = fallow.five.fireOf(F.pl[i].fire || 'isle'); return [f.x, f.z]; }, i), dx = o[0] - c[0], dz = o[2] - c[1], d = Math.hypot(dx, dz); await lookAt(o[0] + dx / d * 2, o[2] + dz / d * 2, o); };
const keepNow = async () => E('JSON.stringify(fallow.snapshot().more.island.f.five)'); const KEPT = {};
const pos = () => E('fallow.five.FIVE.pl.map(p => [p.mode, +p.x.toFixed(3), +p.z.toFixed(3)])');
await E(() => { fallow.G.first = 9; fallow.G.tod = 0.5; }); await wait(400);
try {
  // ---------- at the ring
  const R0 = await E(() => { const r = fallow.forest2.ring(); return [r.x, r.z]; }); await look(R0[0] + 0.3, R0[1] - 6.5, R0[0], 0.6 + await E(`fallow.groundH(${R0[0]}, ${R0[1]})`), R0[1]); await E(() => { fallow.P.y = fallow.groundH(fallow.P.x, fallow.P.z); });
  let built = false; for (let k = 0; k < 60 && !built; k++) { await wait(1000); built = await E('fallow.five.FIVE.pl.every(p => p.rig)'); } ok(built, 'the five are made, each with its clips and bones, when the walker comes near (' + (await E('fallow.five.FIVE.pl.map(p => !!p.rig).join(" ")')) + ')');
  KEPT.waiting = await keepNow(); ok((await st()) === 'waiting', 'they are found waiting: ' + await st()); await shot('ring');
  const sit = await E(() => { const F = fallow.five.FIVE, r = fallow.forest2.ring(); return F.pl.map((p, i) => Math.hypot(p.x - r.seats[i].x, p.z - r.seats[i].z)); }); ok(sit.every(d => d < 0.05), 'each sits on its worn place round the ring');
  ok(await E('fallow.five.FIVE.pl.slice(0, 4).every(p => p.inst && p.im.made) && !fallow.five.FIVE.pl[4].inst'), 'four hold their instruments; the fifth has empty hands');
  await standBy(4); await wait(300); let f = await field(); ok(/stand before them/.test(f), 'looked at, they offer: ' + f);
  await pg.keyboard.press('KeyE'); await wait(1500); ok((await st()) === 'asked' && await E('fallow.five.FIVE.pl[4].clip') === 'ask', 'E: the one with empty hands plays ask; the state is asked'); await shot('ask'); await wait(3000);
  f = await field(); ok(/^find the two halves of its instrument   0 of 2$/.test(f), 'the option line says the one thing asked, plainly: "' + f + '"'); KEPT.asked = await keepNow();
  // ---------- the halves
  await wait(500); const W = await E('fallow.five.FIVE.where'); ok(W && W.length === 8 && [0, 1].every(k => W.filter(w => w[3] === k).length === 4), 'four of each half lie about the island (' + (W ? W.length : 0) + ')');
  const from = await E(() => fallow.five.allSpots().map(s => s.from)); console.log('     places to find things in: ' + [...new Set(from)].map(k => k + ' ' + from.filter(q => q === k).length).join(', '));
  for (const k of [0, 1]) { const c = W.filter(w => w[3] === k).sort((a, b) => Math.hypot(a[0] - R0[0], a[2] - R0[1]) - Math.hypot(b[0] - R0[0], b[2] - R0[1]))[0]; let tf = ''; for (let q = 0; q < 4 && !/take:/.test(tf); q++) { const a = Math.atan2(R0[0] - c[0], R0[1] - c[2]) + q * Math.PI / 2; await look(c[0] + Math.sin(a) * 1.7, c[2] + Math.cos(a) * 1.7, c[0], c[1] + 0.05, c[2]); await wait(1200); await lookAgain(c[0], c[1] + 0.05, c[2]); await wait(500); tf = await field(); } ok(new RegExp('\\[E\\] take: ' + (k ? 'a keyboard of small wooden keys' : 'the body of a table harp')).test(tf), 'looked at, half ' + 'ab'[k] + ' names itself: ' + tf + ' (at ' + c.slice(0, 3).map(v => v.toFixed(1)).join(' ') + ')'); if (k === 0) await shot('half');
    await pg.keyboard.press('KeyE'); await wait(600); ok(await E(k => fallow.five.FIVE.got[k] === 1, k), 'E takes it');
    await standBy(k ? 4 : 1); f = await field(); ok(k ? /give them/.test(f) && /2 of 2$/.test(f) : /^find the two halves of its instrument   1 of 2$/.test(f), 'back at the ring the line reads: "' + f + '"'); }
  await standBy(4); await pg.keyboard.press('KeyE'); await wait(800); ok(await E('fallow.five.FIVE.pl[4].clip') === 'assemble', 'E gives them: it plays assemble'); await wait(4500);
  ok(/whole|seated/.test(await st()) && await E('!!fallow.five.FIVE.pl[4].inst'), 'the whole table harp is in its lap; state ' + await st());
  // ---------- a band at their own fire, and there they stay
  for (let k = 0; k < 20 && (await st()) !== 'seated'; k++) await wait(500); ok((await st()) === 'seated' && await E('fallow.five.FIVE.fire') === 'isle', 'with its instrument whole they are a band at their own fire: ' + await st());
  await standBy(1); await wait(400); f = await field(); ok(!/come|follow/.test(f), 'nothing offers to lead them away: "' + f + '"'); await pg.keyboard.press('KeyE'); await wait(1200); await pg.keyboard.press('KeyQ'); await wait(1500);
  ok((await modes()).every(m => m === 'sit') && (await st()) === 'seated', 'E and Q on them move nobody: ' + (await modes()).join(' '));
  // ---------- the computer at their fire; an arrangement written on it
  let cp = null; for (let k = 0; k < 30; k++) { cp = await E('(() => { const w = fallow.composer.world; return [w.visible, w.position.x, w.position.z]; })()'); if (cp[0]) break; await wait(300); }
  ok(cp[0] && Math.hypot(cp[1] - R0[0], cp[2] - R0[1]) < 4, 'the field computer stands by their fire (' + Math.hypot(cp[1] - R0[0], cp[2] - R0[1]).toFixed(1) + ' m from its middle)');
  await E(() => { const c = fallow.composer, a = c.arrangement(), A = c.arr; A.setBars(a, 2); for (const k of [0, 8, 16, 24]) A.setStep(a, 0, k, 2); for (const k of [4, 12, 20, 28]) A.setStep(a, 2, k, 1); const R = A.RANGE; for (let i = 1; i < 5; i++) for (let n = 0; n < 4; n++) A.add(a, i, { t: n * 2 + (i - 1) * 0.25, d: 1.5, p: Math.round((R[i][0] + R[i][1]) / 2) + [0, 3, 7, 5][n] - (i === 2 ? 5 : 0), v: 0.8 }); });
  const notes = await E(() => { const a = fallow.composer.arrangement(); return a.tracks.map(T => T.rows ? T.rows.reduce((s, r) => s + r.steps.filter(v => v).length, 0) : T.notes.length); }); ok(notes.every(n => n >= 4), 'an arrangement is written: notes on every track (' + notes.join(' ') + ')');
  // lean in and out of it, as a player would: leaning out at their fire sets them playing
  const cw = await E('(() => { const w = fallow.composer.world.position; return [w.x, w.y + 0.3, w.z]; })()'); await lookAt(cw[0] + (cw[0] - R0[0]) * 0.5, cw[2] + (cw[2] - R0[1]) * 0.5, cw); for (let k = 0; k < 10 && !(await E('fallow.target && fallow.target.id === "composer"')); k++) { await lookAgain(cw[0], cw[1], cw[2]); await wait(200); }
  await pg.keyboard.press('KeyE'); await wait(900); ok(await E('fallow.G.panel === "composer"'), 'E leans in to its screen'); await shot('composer'); { const z = (await E('fallow.composer.zones()')).find(q => q.id === 'save'); await pg.mouse.click(z.x + z.w / 2, z.y + z.h / 2); await wait(500); ok(await E('!!fallow.composer.saved()'), 'SAVE on its screen keeps it'); } await pg.keyboard.press('Escape'); await wait(600); ok(await E('fallow.G.panel !== "composer"'), 'Esc leans out'); await wait(2500); ok(!(await E('fallow.perform.PLAYING.on')), 'leaning out, nobody plays until asked');
  // the recorder, running while they play
  await pg.keyboard.press('KeyR'); await wait(300); const rec0 = await E('fallow.A.viz.rec'); await standBy(1); await wait(300); { const f2 = await field(); ok(/perform the arrangement/.test(f2), 'one of them, looked at, offers: ' + f2); } await pg.keyboard.press('KeyE');
  let playing = false, who = ''; for (let k = 0; k < 60 && !playing; k++) { await wait(250); const r = await E('[fallow.perform.PLAYING.on, fallow.perform.PLAYING.who]'); playing = !!r[0] && r[1] === 'fire'; who = r[1]; } ok(playing, 'asked, the five play it at their fire (' + who + ')');
  await wait(2500); const dv = await E(() => fallow.deep.ask()); ok(dv && dv.voices && dv.voices.length >= 2, 'their instruments sound: ' + (dv && dv.voices ? dv.voices.length : 0) + ' voices of the second engine at once'); await E(() => { const P = fallow.P, F = fallow.five.FIVE; P.yaw = Math.atan2(-(F.pl[2].x - P.x), -(F.pl[2].z - P.z)); P.pitch = -0.1; }); await wait(400); await shot('playing');
  const hands = await E(() => fallow.fiveplay.HANDLOG.length); ok(hands > 0, 'their hands go to their notes (' + hands + ' so far)');
  await wait(3500); await pg.keyboard.press('KeyR'); await wait(900); const files = await E('fallow.A.viz.files'); const tk = files[files.length - 1];
  ok(rec0 >= 0 && tk && tk[1] > 4, 'the recorder was running: a take of ' + (tk ? tk[1].toFixed(1) : '?') + ' s is kept');
  const pk = await E(async id => { const d = await fallow.ask({ type: 'peaks', id, n: 64 }); return d && d.mx ? Math.max(...d.mx) / (Math.max(...d.mx) > 2 ? 32768 : 1) : -1; }, tk ? tk[0] : 0).catch(() => -1); ok(pk > 0.02, 'and the band is in it: its loudest moment is ' + (pk > 0 ? (20 * Math.log10(pk)).toFixed(1) + ' dB' : 'not read'));
  for (let k = 0; k < 80 && await E('!!fallow.perform.PLAYING.on'); k++) await wait(500); await wait(4000); ok((await modes()).every(m => m === 'sit'), 'played through, they sit as they sat');
  KEPT.seated = await keepNow();
  // ---------- home in the boat: the walker and Oliver, and nobody else
  await E(() => { const P = fallow.P; P.x = 0.2; P.z = 712; P.y = fallow.groundH(0.2, 712); }); await wait(2500);
  const bt = await E('[fallow.boat.BOAT.x, fallow.boat.BOAT.z, fallow.boat.BOAT.at]'); ok(Math.hypot(bt[0], bt[1] - 698) < 5, 'the boat lies at the island\'s dock');
  await walk([[0.2, 706], [0.6, 698.6]]); await lookAt(0.6, 698.6, [bt[0], -8.2, bt[1]]); for (let k = 0; k < 10 && !(await E('fallow.G.target === fallow.G.boatObj')); k++) { await lookAgain(bt[0], -8.3, bt[1]); await wait(200); } await pg.keyboard.press('KeyE'); await wait(1500);
  ok(await E('fallow.boat.BOAT.aboard'), 'E steps into the boat'); await wait(4000); const m1 = await modes(); ok(m1.every(m => m === 'sit'), 'none of the five gets up to come: ' + m1.join(' '));
  ok(await E('!!(fallow.dog && fallow.dog.O && fallow.dog.O.ride) || !!(fallow.objs.find(o => o.id === "oliver") || {}).dog.ride'), 'Oliver is in the bow');
  await E(() => { const B = fallow.boat.BOAT; B.x = 2; B.z = 480; B.yaw = Math.PI; B.v = 2.6; }); await wait(2500); ok(await E('fallow.five.FIVE.pl.every(p => p.z > 900)'), 'under way, the five are still on the island');
  await E(() => { const B = fallow.boat.BOAT, m = fallow.boat.DOCK.main.moor; B.x = m[0]; B.z = m[1]; B.yaw = m[2]; B.v = 0; B.w = 0; }); await wait(1500); await E(() => { fallow.G.target = null; fallow.P.pitch = 0.6; }); await wait(400); await pg.keyboard.press('KeyE'); await wait(1500);
  ok(!(await E('fallow.boat.BOAT.aboard')), 'E steps out at the mainland\'s dock'); await shot('home');
  // ---------- the walk from the dock to the camp, which used to bring the page down
  const camp = await E('fallow.land.SITES.camp'); let crashed = false; pg.on('crash', () => { crashed = true; }); const t0 = Date.now();
  await walk([[0.3, 286], [0.3, 255], [1, 180], [2, 100], [2.5, 40], [2.6, 12], [2.6, 7.5]]); await wait(3000);
  const at = await E('[fallow.P.x, fallow.P.z]').catch(() => null); ok(!crashed && at && Math.hypot(at[0] - camp[0], at[1] - camp[1]) < 12, 'walked from the dock to the camp in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s: the page is alive and the walker is ' + (at ? Math.hypot(at[0] - camp[0], at[1] - camp[1]).toFixed(1) : '?') + ' m from the fire');
  ok((await st()) === 'seated' && await E('fallow.five.FIVE.pl.every(p => p.z > 900 && p.mode === "sit")'), 'the five are where they were, on the island');
  const cc = await E('(() => { const w = fallow.composer.world; return [w.visible, w.position.x, w.position.z]; })()'); ok(cc[0] && Math.hypot(cc[1] - camp[0], cc[2] - camp[1]) < 4, 'and the computer stands by the camp fire while the walker is on the mainland (' + Math.hypot(cc[1] - camp[0], cc[2] - camp[1]).toFixed(1) + ' m from it)');
  await E(() => { const P = fallow.P; P.yaw = Math.atan2(-(fallow.land.SITES.camp[0] - P.x), -(fallow.land.SITES.camp[1] - P.z)); P.pitch = -0.2; }); await wait(600); await shot('camp');
  // ---------- kept games from before the change: wherever they had been left, they are back at their fire with all they had
  for (const [name, old] of [['following in a line on the mainland', { v: 1, st: 'following', got: [1, 1], where: null, taken: [0, 4], fire: 'isle', shy: 1.4, crossed: 1, left: true, leftFrom: 'isle', pl: [0, 1, 2, 3, 4].map(i => ['line', 2 + i, 150 + i * 1.6, 0, null]) }], ['seated in the boat', { v: 1, st: 'crossing', got: [1, 1], where: null, taken: [0, 4], fire: 'isle', shy: null, crossed: 0, left: true, leftFrom: 'isle', pl: [0, 1, 2, 3, 4].map(() => ['boat', 2, 480, 0, null]) }], ['seated at the camp fire', { v: 1, st: 'seated', got: [1, 1], where: null, taken: [0, 4], fire: 'camp', shy: null, crossed: 1, left: false, leftFrom: 'camp', pl: [0, 1, 2, 3, 4].map(i => ['sit', camp[0] + Math.sin(i) * 2.9, camp[1] + Math.cos(i) * 2.9, 0, 'camp']) }], ['asked, with one half', { v: 1, st: 'asked', got: [1, 0], where: null, taken: [0], fire: 'isle', shy: null, crossed: 0, left: true, leftFrom: null, pl: [] }]]) {
    await E(o => fallow.five.restoreFive(o), old); await wait(700); const r = await E(() => { const F = fallow.five.FIVE, f = fallow.five.fireOf('isle'); return [F.st, F.fire, F.pl.map(p => p.mode).join(' '), Math.max(...F.pl.map(p => Math.hypot(p.x - f.x, p.z - f.z))), F.got.join('')]; });
    const want = name.startsWith('asked') ? 'asked' : 'seated'; ok(r[0] === want && r[1] === 'isle' && /^(sit ){4}sit$/.test(r[2]) && r[3] < 6 && r[4] === old.got.join(''), 'a game kept with them ' + name + ': now ' + r[0] + ' at the island\'s fire, ' + r[3].toFixed(1) + ' m from its middle at most, halves ' + r[4]); }
  await E(o => fallow.five.restoreFive(JSON.parse(o)), KEPT.seated); await wait(500); ok((await st()) === 'seated', 'and a game kept now comes back as it was');
} catch (e) { ok(false, 'the run broke: ' + String(e && e.message || e).split('\n')[0]); }
ok(s.errs.filter(e => !/WARN/.test(e)).length === 0, 'no errors on the page: ' + JSON.stringify(s.errs.slice(0, 3)));
console.log(fails.length ? fails.length + ' FAILED' : 'ALL PASSED'); await s.close(); process.exit(fails.length ? 1 : 0);
