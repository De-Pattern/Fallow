// The five who follow (src/island/five.js), driven through every state by the game's own keys and state: asked at their ring, the two halves found and given, led in a line to the dock,
// some of them left on it and fetched, rowed over, led to the camp fire, seated; a kept game made in each state brought back; and the hands put on two places of an instrument.
// Measured; nothing is heard (they make no sound in this chunk).   node tools/play48.mjs [--shots=prefix]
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
  for (const k of [0, 1]) { const c = W.filter(w => w[3] === k).sort((a, b) => Math.hypot(a[0] - R0[0], a[2] - R0[1]) - Math.hypot(b[0] - R0[0], b[2] - R0[1]))[0]; const a = Math.atan2(R0[0] - c[0], R0[1] - c[2]); await look(c[0] + Math.sin(a) * 1.7, c[2] + Math.cos(a) * 1.7, c[0], c[1] + 0.05, c[2]); await wait(1200); await lookAgain(c[0], c[1] + 0.05, c[2]); await wait(500);
    const tf = await field(); ok(new RegExp('\\[E\\] take: ' + (k ? 'a keyboard of small wooden keys' : 'the body of a table harp')).test(tf), 'looked at, half ' + 'ab'[k] + ' names itself: ' + tf + ' (at ' + c.slice(0, 3).map(v => v.toFixed(1)).join(' ') + ')'); if (k === 0) await shot('half');
    await pg.keyboard.press('KeyE'); await wait(600); ok(await E(k => fallow.five.FIVE.got[k] === 1, k), 'E takes it');
    await standBy(k ? 4 : 1); f = await field(); ok(k ? /give them/.test(f) && /2 of 2$/.test(f) : /^find the two halves of its instrument   1 of 2$/.test(f), 'back at the ring the line reads: "' + f + '"'); }
  await standBy(4); await pg.keyboard.press('KeyE'); await wait(800); ok(await E('fallow.five.FIVE.pl[4].clip') === 'assemble', 'E gives them: it plays assemble'); await wait(4500);
  ok((await st()) === 'whole' && await E('!!fallow.five.FIVE.pl[4].inst'), 'the whole table harp is in its lap; state ' + await st()); KEPT.whole = await keepNow();
  f = await field(); ok(/ask them to come/.test(f), 'now: ' + f); await pg.keyboard.press('KeyE'); await wait(400); ok(await E('fallow.five.FIVE.pl.some(p => p.mode === "rise")'), 'E: they stand up'); for (let k = 0; k < 30 && (await modes()).some(m => m !== 'line'); k++) await wait(500); ok(JSON.stringify(await modes()) === JSON.stringify(Array(5).fill('line')), 'and fall in behind: ' + (await modes()).join(' ')); KEPT.following = await keepNow();
  // ---------- the line, out of the forest and down the shore road
  const WAY = (await E('fallow.forest2.WAY')).slice().reverse(); await walk(WAY.slice(1, 5)); await wait(2500);
  let P1 = await pos(); const gaps = P1.slice(1).map((q, i) => Math.hypot(q[1] - P1[i][1], q[2] - P1[i][2])); ok(gaps.every(g => g > 1.3 && g < 2.4), 'in a line, skins first, 1.6 m apart: ' + gaps.map(g => g.toFixed(2)).join(' '));
  await walk(WAY.slice(5)); await walk([[0, 845], [0, 790]]); await wait(3000); await E(() => { fallow.G.tod = 0.83; }); await wait(1500);
  await E(() => { const P = fallow.P, F = fallow.five.FIVE; P.yaw = Math.atan2(-(F.pl[2].x - P.x), -(F.pl[2].z - P.z)); P.pitch = -0.05; }); await wait(600); await shot('street');
  // the walker far ahead: they stop; back near: they come on
  await E(() => { fallow.P.z = 690 + 0; fallow.P.x = 0; }); await E(() => { fallow.P.z = 690; }); await wait(1500); const A0 = await pos(); await wait(5000); const A1 = await pos(); const moved = A0.map((q, i) => Math.hypot(q[1] - A1[i][1], q[2] - A1[i][2]));
  ok(await E('fallow.five.FIVE.halt') && moved.every(m => m < 0.01), 'with the walker 100 m ahead none of them moves for 5 s (' + moved.map(m => m.toFixed(3)).join(' ') + ')');
  await E(() => { const F = fallow.five.FIVE, p = F.pl[0]; fallow.P.x = p.x; fallow.P.z = p.z - 18; }); await wait(3000); const B1 = await pos(), m2 = A1.map((q, i) => Math.hypot(q[1] - B1[i][1], q[2] - B1[i][2])); ok(m2.every(m => m > 0.3), 'back within 20 m, all move (' + m2.map(m => m.toFixed(2)).join(' ') + ')');
  await walk([[0, 760], [0, 720], [0, 708], [0.2, 701.5]]); await wait(6000); await E(() => { fallow.G.tod = 0.5; });
  // ---------- the boat: in at the dock; three get in, she is rowed off, two are left; back, they get in
  const bt = await E('[fallow.boat.BOAT.x, fallow.boat.BOAT.z, fallow.boat.BOAT.at]'); ok(Math.hypot(bt[0], bt[1] - 698) < 5, 'the boat lies at the island\'s dock (' + bt.map(v => typeof v === 'number' ? v.toFixed(1) : v).join(' ') + ')');
  await lookAt(0.6, 698.6, [bt[0], -8.2, bt[1]]); for (let k = 0; k < 10 && !(await E('fallow.G.target === fallow.G.boatObj')); k++) { await lookAgain(bt[0], -8.3, bt[1]); await wait(200); } await pg.keyboard.press('KeyE'); await wait(800); ok(await E('fallow.boat.BOAT.aboard'), 'E steps into the boat');
  let three = false; for (let k = 0; k < 80 && !three; k++) { await wait(150); three = (await modes()).filter(m => m === 'boat').length >= 3; } ok(three, 'they walk to the dock\'s end and take their places one after another: ' + (await modes()).join(' '));
  await pg.keyboard.down('KeyW'); await wait(3500); await pg.keyboard.up('KeyW'); await wait(2500); const ml = await modes(); ok(ml.filter(m => m === 'boat').length === 3 && ml.filter(m => m === 'line').length === 2 && (await st()) === 'following', 'rowed off with three seated: two are left on the dock, and the state is ' + await st() + ' (' + ml.join(' ') + ')');
  const onDock = await E(() => fallow.five.FIVE.pl.filter(p => p.mode === 'line').every(p => { const r = fallow.boat.DOCK.isle.r; return p.x > r[0] - 0.1 && p.x < r[2] + 0.1 && p.z > r[1] - 0.1 && p.z < r[3] + 0.1; })); ok(onDock, 'the two stand on the dock');
  await E(() => { const B = fallow.boat.BOAT, m = fallow.boat.DOCK.isle.moor; B.x = m[0]; B.z = m[1]; B.yaw = m[2]; B.v = 0; B.w = 0; }); let all = false; for (let k = 0; k < 80 && !all; k++) { await wait(150); all = (await modes()).every(m => m === 'boat'); } ok(all && (await st()) === 'aboard', 'brought back, they get in too: ' + await st()); KEPT.aboard = await keepNow();
  await pg.keyboard.down('KeyW'); await wait(2500); ok((await st()) === 'crossing', 'under way: ' + await st()); KEPT.crossing = await keepNow(); await pg.keyboard.up('KeyW');
  await E(() => { const B = fallow.boat.BOAT; B.x = 2; B.z = 420; B.yaw = Math.PI; B.v = 2.6; }); await wait(1500); await E(() => { const P = fallow.P, B = fallow.boat.BOAT; P.yaw = B.yaw + 0.5; P.pitch = -0.25; }); await E(() => { fallow.G.target = null; }); await wait(300);
  await E(() => { const P = fallow.P, B = fallow.boat.BOAT; P.yaw = Math.atan2(-(B.x - P.x), -(B.z - P.z)) + 2.4; P.pitch = -0.35; }); await wait(600); await shot('boat');
  const dogIn = await E(() => { const O = fallow.dog; return O ? !!(O.ride || (O.OLIVER && O.OLIVER.ride)) : null; }); ok(dogIn, 'Oliver rides with them');
  // to the mainland's dock and out
  await E(() => { const B = fallow.boat.BOAT, m = fallow.boat.DOCK.main.moor; B.x = m[0]; B.z = m[1]; B.yaw = m[2]; B.v = 0; B.w = 0; }); await wait(1200); await E(() => { fallow.G.target = null; fallow.P.pitch = 0.6; }); await wait(400); await pg.keyboard.press('KeyE'); await wait(800);
  ok(!(await E('fallow.boat.BOAT.aboard')), 'E steps out at the mainland\'s dock'); await wait(400); const outs = await modes(); ok(outs.some(m => m === 'out') && outs.some(m => m === 'boat'), 'they step out one at a time: ' + outs.join(' ')); await wait(6000); ok((await st()) === 'ashore', 'ashore and following: ' + await st()); KEPT.ashore = await keepNow();
  // ---------- to camp
  const camp = await E('fallow.land.SITES.camp'); await walk([[0.3, 286], [0.3, 255], [1, 180], [2, 100], [2.5, 40], [2.6, 12], [2.6, 7.5]]); let seated = false; for (let k = 0; k < 120 && !seated; k++) { await wait(500); seated = (await st()) === 'seated'; } ok(seated, 'at the camp fire they go to their places and sit: ' + await st() + ' (' + (await modes()).join(' ') + ')');
  const C = await E(([cx, cz]) => { const F = fallow.five.FIVE, pl = F.pl.map(p => [p.x, p.z]), d = pl.map(q => Math.hypot(q[0] - cx, q[1] - cz)); let near = 9; for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) near = Math.min(near, Math.hypot(pl[i][0] - pl[j][0], pl[i][1] - pl[j][1]));
    // the table's path (fire to table) and the walker's way in (fire to where the walker first stands): no one, and no instrument, within 0.9 m of either
    const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }, tb = [cx - 3.9, cz - 3.3], wk = [cx + 3, cz + 7]; let clear = 9;
    for (const p of F.pl) { const v = new fallow.THREE.Vector3(); (p.inst || p.g).getWorldPosition(v); for (const q of [[p.x, p.z], [v.x, v.z]]) clear = Math.min(clear, seg(q[0], q[1], [cx, cz], tb), seg(q[0], q[1], [cx + 0.6, cz + 1.2], wk)); } return { d, near, clear, fire: F.fire }; }, camp);
  ok(C.fire === 'camp' && C.d.every(v => v < 5), 'all five within 5 m of the camp fire: ' + C.d.map(v => v.toFixed(2)).join(' ')); ok(C.near > 1.2, 'none inside another: nearest two are ' + C.near.toFixed(2) + ' m apart'); ok(C.clear > 0.9, 'the table\'s path and the walker\'s way in stay clear: nearest ' + C.clear.toFixed(2) + ' m');
  KEPT.seated = await keepNow(); await E(([cx, cz]) => { const P = fallow.P; P.x = cx + 4.2; P.z = cz + 5.5; P.yaw = Math.atan2(-(cx - P.x), -(cz - P.z)); P.pitch = -0.22; }, camp); await E(() => { fallow.G.tod = 0.86; }); await wait(1800); await shot('camp');
  // ---------- the hands on two places
  const rc = await E(() => { const five = fallow.five, h = five.hands(2); const r = five.reach(2, h[0], h[1]); return { r, h: h.map(v => v && v.toArray().map(x => +x.toFixed(3))) }; }); await wait(600);
  const after = await E(() => { const five = fallow.five, p = five.FIVE.pl[2], h = five.hands(2), V = fallow.THREE.Vector3; return [0, 1].map(s => p.B[s ? 'Hand_R' : 'Hand_L'].getWorldPosition(new V()).distanceTo(five.instToWorld(p, h[s]))); }); await E(() => fallow.five.reach(2, null, null));
  ok(rc.r.every(d => d < 0.03) && after.every(d => d < 0.03), 'reach(2, a, b) puts player 2\'s hands on two places of its instrument: ' + rc.r.map(d => (d * 100).toFixed(1)).join(' ') + ' cm at once, ' + after.map(d => (d * 100).toFixed(1)).join(' ') + ' cm a moment later (' + JSON.stringify(rc.h) + ')');
  // the dog keeps the walker between himself and them for a day
  ok(await E('!!(fallow.dog && (fallow.dog.shy || (fallow.dog.OLIVER && fallow.dog.OLIVER.shy)))'), 'Oliver is uneasy about them for a day after they come over');
  // ---------- kept games: each state brought back with everyone in place (the seated one through a reload of the page)
  await E(async () => { await fallow.saves.save(); }); await pg.reload(); await pg.waitForFunction('window.fallow', null, { timeout: 40000 }); await enter(pg); await wait(4000);
  const back = await E(([cx, cz]) => { const F = fallow.five.FIVE; return { st: F.st, fire: F.fire, d: F.pl.map(p => Math.hypot(p.x - cx, p.z - cz)), modes: F.pl.map(p => p.mode) }; }, camp); ok(back.st === 'seated' && back.fire === 'camp' && back.d.every(v => v < 5) && back.modes.every(m => m === 'sit'), 'a kept game made seated loads seated, at the camp fire, after a reload: ' + back.modes.join(' '));
  for (const k of ['waiting', 'asked', 'whole', 'following', 'ashore', 'seated', 'aboard', 'crossing']) { const f5 = JSON.parse(KEPT[k]); if (k === 'aboard' || k === 'crossing') await E(k => { const B = fallow.boat.BOAT; if (!B.aboard) fallow.boat.stepIn(); if (k === 'crossing') { B.x = 2; B.z = 480; } }, k); await E(s => fallow.five.restoreFive(JSON.parse(s)), KEPT[k]); await wait(900);
    const got = await E(() => { const F = fallow.five.FIVE, S = fallow.boat.seats(); return { st: F.st, pl: F.pl.map(p => [p.mode, p.x, p.z]), S: S.map(q => [q.x, q.z]) }; }); const off = got.pl.map((q, i) => { const w = f5.pl[i]; if (q[0] === 'boat') return Math.hypot(q[1] - got.S[i][0], q[2] - got.S[i][1]); return Math.hypot(q[1] - w[1], q[2] - w[2]); });
    ok(got.st === k && off.every(v => v < 0.3), 'a kept game made ' + k + ' loads ' + got.st + ', everyone in place (' + off.map(v => v.toFixed(2)).join(' ') + '; ' + got.pl.map(q => q[0]).join(' ') + ')'); }
  console.log('errors', s.errs.slice(0, 8)); ok(s.errs.filter(e => !/^WARN/.test(e)).length === 0, 'no errors on the page');
} catch (e) { console.log('FAIL the run broke: ' + e.message); fails.push('broke'); } finally { await s.close(); }
console.log(fails.length ? fails.length + ' FAILED' : 'ALL PASSED'); process.exit(fails.length ? 1 : 0);
