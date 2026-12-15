// The fourth list: trunks as things, glass, the hand's shapes and what holding on does, the edge, shards underfoot. Nothing here is heard: the sounds are measured in the engine's own tests.
import { open, enter, until } from './lib.mjs';
const shots = process.argv.find(a => a.startsWith('--shots='))?.slice(8);
const fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const s = await open({}), pg = s.page; await enter(pg); const E = (f, a) => pg.evaluate(f, a), wait = ms => pg.waitForTimeout(ms), key = async k => { await pg.keyboard.press(k); await wait(70); };
const shot = async n => { if (shots) await pg.screenshot({ path: `${shots}-${n}.jpg`, type: 'jpeg', quality: 88 }); };
const prompt = async () => (await E("document.getElementById('prompt').textContent")).replace(/\s+/g, ' ').slice(0, 110);
await E(() => { fallow.G.first = 9; for (const k of ['rain', 'wind', 'snow']) fallow.wx[k] = fallow.wt[k] = 0; fallow.wx.fog = fallow.wt.fog = 0.12; fallow.G.wxT = 9999; fallow.G.tod = 0.5; fallow.post({ type: 'uncanny', p: 0 }); fallow.fourth.F4.unFix = 1; });
const face = (x, y, z, back) => E(([x, y, z, back]) => { const P = fallow.P, e = fallow.eye; const dx0 = x - P.x, dz0 = z - P.z, d0 = Math.hypot(dx0, dz0) || 1; if (back) { P.x = x - dx0 / d0 * back; P.z = z - dz0 / d0 * back; } const dx = x - P.x, dz = z - P.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(y - (e.y || P.y + 1.6), Math.hypot(dx, dz)); P.vy = 0; }, [x, y, z, back]);
try {
  { // trunks
    const n = await E('fallow.fourth.F4.trunks'); ok(n > 300, n + ' trunks, stumps and fallen logs are known');
    const T = await E(() => { const P = fallow.P; let best = null, bd = 1e9; for (const t of fallow.flora.trunks) { if (t.kind !== 't') continue; const d = Math.hypot(t.x - P.x, t.z - P.z); if (d < bd && d > 12) { bd = d; best = t; } } P.x = best.x + best.r + 1.1; P.z = best.z; P.y = fallow.groundH(P.x, P.z); P.vy = 0; const O = fallow.dog.OLIVER; O.x = P.x + 2; O.z = P.z + 2; return [best.x, best.z, best.r, best.k]; });
    await wait(500); await face(T[0], (await E('fallow.eye.y')) - 0.1, T[1]); await wait(400); const got = await until(pg, 'fallow.target && fallow.target.trunk', 3000), nm = await E('fallow.target && [fallow.target.name, fallow.target.d.mat, +fallow.target.d.size.toFixed(2), fallow.target.d.sid > 0]');
    ok(got && nm && nm[3], 'a tree walked up to is a thing: ' + JSON.stringify(nm) + ', "' + await prompt() + '"'); await shot('trunk');
    const h0 = await E('fallow.viz.hits'); await pg.mouse.click(640, 360); await wait(250); await pg.mouse.click(640, 360); await wait(300); const h1 = await E('fallow.viz.hits'); ok(h1 >= h0 + 2, 'struck twice, it sounds twice (' + (h1 - h0) + ' blows in the engine)');
    // the shapes of the hand
    const names = []; for (let i = 0; i < 5; i++) { await key('Digit1'); names.push(await E('[fallow.G.shape, fallow.fourth.heldKind()]')); } ok(JSON.stringify(names) === '[[1,1],[2,16],[3,14],[4,13],[0,1]]', '1 turns the hand over: fingertip, knuckle, palm, fingernail, and back; held they scrape, lean, rub, scratch ' + JSON.stringify(names));
    for (const [sh, kind, word] of [[2, 16, 'lean'], [3, 14, 'rub'], [4, 13, 'scratch'], [1, 1, 'scrape']]) { await E(sh => { fallow.G.shape = sh; fallow.G.tool = 0; }, sh); await wait(300); const pr = await prompt(); await pg.mouse.down({ button: 'right' }); await E(() => { fallow.G.mouseSp = 500; }); await wait(450); const ex = await E('fallow.viz.exk'); await pg.mouse.up({ button: 'right' }); await wait(350);
      ok(pr.includes(word) && ex.some(q => q[0].startsWith('tr') && q[1] === kind), 'shape ' + sh + ': the prompt says "' + word + '" and the engine is doing ' + kind + ' on the trunk ' + JSON.stringify(ex)); }
    await E(() => { fallow.G.shape = 0; });
    const left = await E(() => { const P = fallow.P; P.x += 40; return 1; }); await wait(700); ok(left && await E('fallow.fourth.F4.near') < 6, 'walked away from, it is let go (' + await E('fallow.fourth.F4.near') + ' near now)');
  }
  { // glass
    const tb = await E('fallow.fourth.F4.table'), g = await E(() => fallow.objs.filter(o => o.d && o.d.mat === 'glass' && (o.frag || o.name === 'jar' || o.name === 'glass cloche')).map(o => [o.name, +o.pos.x.toFixed(2), +o.pos.y.toFixed(2), +o.pos.z.toFixed(2)]));
    ok(g.length >= 7, 'a table of glass in the house: ' + g.map(q => q[0]).join(', ')); await E(([x, y, z]) => { const P = fallow.P; P.x = x + 1.3; P.z = z + 0.2; P.y = y - 0.72 - 0.18 + 0.18; P.vy = 0; const O = fallow.dog.OLIVER; O.x = P.x + 1; O.z = P.z + 2; }, tb); await wait(500);
    const st = g.find(q => q[0] === 'a stemmed glass'); await face(st[1], st[2], st[3]); await wait(400); ok(await until(pg, 'fallow.target && fallow.target.name === "a stemmed glass"', 3000), 'a stemmed glass: "' + await prompt() + '"'); await shot('glass-table');
    await pg.keyboard.down('ShiftLeft'); await pg.mouse.down({ button: 'right' }); await wait(500); const ex = await E('fallow.viz.exk'); await pg.mouse.up({ button: 'right' }); await pg.keyboard.up('ShiftLeft'); ok(ex.some(q => q[1] === 8), 'Shift and the hand held on its rim: it sings (' + JSON.stringify(ex) + ')'); await wait(300);
    const br = await E(() => { const o = fallow.objs.find(o => o.name === 'a dead bulb'), r = Math.random; Math.random = () => 0.01; const b = fallow.fourth.struck(o, 0.9, 0.9); Math.random = r; return [b, fallow.objs.includes(o), fallow.fourth.F4.breaks]; }); await wait(900); ok(br[0] && !br[1] && br[2] === 1, 'a bulb struck hard with something hard, when its time comes, breaks and is gone'); await shot('glass-broken');
    const pn = await E('fallow.fourth.F4.pane'); await E(([x, y, z]) => { const P = fallow.P; P.x = x; P.z = z + 1.4; P.y = fallow.groundH(P.x, P.z) + 0.1; P.vy = 0; }, pn); await wait(500); await face(pn[0], pn[1], pn[2]); await wait(400); ok(await until(pg, 'fallow.target && fallow.target.name === "a cracked pane"', 3000) && await E('fallow.target.d.buzz > 0'), 'a cracked pane in the greenhouse, which buzzes'); await shot('pane');
    const c0 = await E('fallow.fourth.F4.crunch'); await E(q => { fallow.P.x = q[0]; fallow.P.z = q[1]; fallow.P.yaw = 0; fallow.P.pitch = 0; }, await E('fallow.fourth.F4.strip')); await pg.keyboard.down('KeyW'); await wait(2600); await pg.keyboard.up('KeyW'); const c1 = await E('fallow.fourth.F4.crunch'); ok(c1 > c0, 'walking along the side of it, the shards crunch underfoot (' + (c1 - c0) + ' times)');
  }
  { // the edge
    await E(() => { fallow.post({ type: 'uncanny', p: 1, seed: 41 }); }); const u0 = (await E('fallow.viz.unc'))[0]; for (let i = 0; i < 8; i++) { await E(i => fallow.post({ type: 'strike', key: 'ux', d: { mat: i % 2 ? 'plank' : 'metal', size: 1, p: [fallow.P.x, fallow.P.y + 1, fallow.P.z - 2] }, vel: 0.6, hard: 0.7 }), i); await wait(160); } await wait(200);
    const u = await E('fallow.viz.unc'), kinds = u[2].map(q => q[0]); let rep = 0; for (let i = 1; i < kinds.length; i++) if (kinds[i] === kinds[i - 1]) rep++; ok(u[0] - u0 >= 8 && rep === 0 && new Set(kinds).size >= 3, 'with the chance turned all the way up and a seed given, eight blows are eight small wrongnesses, no kind twice running: ' + (u[0] - u0) + ' counted, the last six ' + kinds.join(' '));
    await E(() => { fallow.post({ type: 'uncanny', p: 0 }); fallow.fourth.F4.unFix = 0; fallow.fourth.F4.unp = -1; }); await wait(2600); const p = await E('fallow.fourth.F4.unp'); ok(p > 0.02 && p < 0.2, 'left to itself the chance is about one blow in ' + Math.round(1 / p) + ' here and now');
  }
  ok(!s.errs.length, 'no page errors' + (s.errs.length ? ': ' + s.errs.slice(0, 3).join(' | ') : ''));
} catch (e) { ok(false, 'the run broke: ' + (e && e.stack || e).toString().slice(0, 500)); } finally { await s.close(); }
console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\n' + 'ALL PASSED'); process.exit(fails.length ? 1 : 0);
