// The tall one seen when heard, the two in the glass, the oak and its leaves, the made drummers, and the made models on their things. Nothing here is heard.
import { open, enter, until } from './lib.mjs';
const shots = process.argv.find(a => a.startsWith('--shots='))?.slice(8);
const fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const s = await open({}), pg = s.page; await enter(pg); const E = (f, a) => pg.evaluate(f, a), wait = ms => pg.waitForTimeout(ms), key = async k => { await pg.keyboard.press(k); await wait(70); };
const shot = async n => { if (shots) await pg.screenshot({ path: `${shots}-${n}.jpg`, type: 'jpeg', quality: 90 }); };
await E(() => { fallow.G.first = 9; for (const k of ['rain', 'wind', 'snow']) fallow.wx[k] = fallow.wt[k] = 0; fallow.wx.fog = fallow.wt.fog = 0.2; fallow.G.wxT = 9999; fallow.G.tod = 0.5; });
try {
  { // the tall one: six soundings in open country
    await E(() => { const P = fallow.P; P.x = 30; P.z = -70; P.y = fallow.groundH(P.x, P.z); P.vy = 0; P.yaw = 0.6; P.pitch = 0; fallow.voiceM.VOICE.hist = [0, 4, 7]; const O = fallow.dog.OLIVER; O.x = P.x - 2; O.z = P.z + 2; }); await wait(600);
    const log = []; for (let i = 0; i < 6; i++) { await E(() => { fallow.tall.TALL.t = 0; }); const up = await until(pg, 'fallow.tall.TALL.st === 2', 14000); if (!up) { log.push(null); continue; } await wait(120); await shot('tall-' + i); const cur = await E('fallow.tall.TALL.cur');
      if (i === 3) { await wait(Math.round(cur.dur * 1000) + 500); await E(() => { const T = fallow.tall.TALL, P = fallow.P; P.yaw = Math.atan2(-(T.x - P.x), -(T.z - P.z)); P.pitch = 0.03; }); await wait(250); await shot('tall-looked-at'); }
      await until(pg, 'fallow.tall.TALL.st === 0', 16000); log.push(await E('fallow.tall.TALL.log[fallow.tall.TALL.log.length - 1]')); if (i === 3) await E(() => { fallow.P.yaw = 0.6; fallow.P.pitch = 0; }); await wait(200); }
    for (const q of log) console.log('     ' + JSON.stringify(q)); const got = log.filter(Boolean); let rep = 0; for (let i = 1; i < got.length; i++) if (got[i].kind === got[i - 1].kind) rep++;
    ok(got.length === 6 && got.every(q => q.on && q.clear), 'six times it sounded, and each time it was on screen with nothing between its head and the eye');
    ok(rep === 0 && new Set(got.map(q => q.kind)).size >= 3, 'no kind of sound twice running: ' + got.map(q => q.kind).join(', '));
    ok(got.every(q => q.ang >= 20 && q.ang <= 60 && q.dist >= 19 && q.dist <= 61 && q.high < 0.105), 'each time well off the middle, far, and small: ' + got.map(q => q.ang.toFixed(0) + '° ' + q.dist.toFixed(0) + ' m ' + (q.high * 100).toFixed(0) + '%').join(', '));
    ok(new Set(got.map(q => q.body)).size === 2, 'the two bodies take turns: ' + got.map(q => q.body).join(', '));
    const st = got.filter((q, i) => i !== 3).map(q => q.stay), lk = got[3]; ok(st.every(v => v >= 3.9 && v <= 4.3) && lk && lk.looked && lk.stay < 3.5, 'left alone it stays four seconds after the sound ends (' + st.join(', ') + ' s); looked at, it goes a beat after (' + (lk && lk.stay) + ' s)');
  }
  { // the glass
    await E(() => { const m = fallow.fauna.mirror, P = fallow.P; P.x = m.mx + 2.6; P.z = m.mz + 0.3; P.y = m.floor - 0.18 + 0.02; P.vy = 0; P.yaw = Math.PI / 2; P.pitch = 0; }); await wait(900); await shot('glass-1'); const v1 = await E('[fallow.fauna.mirror.visits, fallow.fauna.mirror.figs.map(f => f.visible), fallow.fauna.mirror.breaths.slice()]');
    await E(() => { fallow.P.yaw = -Math.PI / 2; }); await wait(500); const room = await E('fallow.fauna.mirror.figs.map(f => f.visible)'); await shot('glass-turned');
    for (let i = 0; i < 5; i++) { await E(() => { fallow.fauna.mirror.seen = 0; fallow.P.yaw = Math.PI / 2; }); await wait(300); } const v2 = await E('[fallow.fauna.mirror.visits, fallow.fauna.mirror.breaths.slice(), fallow.fauna.mirror.lay.slice()]'); await shot('glass-2');
    ok(v1[0] >= 1 && v1[1].every(Boolean), 'looking into the tall glass, the two are in it'); ok(new Set(v2[1].map(b => b.join('/'))).size === v2[1].length && v2[1].length >= 5, 'their breath is a different one each visit: ' + v2[1].map(b => b[0] + ' s ' + b[1] + '→' + b[2] + ' Hz').join('; ')); void room;
  }
  { // the oak
    const t = await E(() => { const T = fallow.third.LTREES[0], P = fallow.P; P.x = T.x + 4.5; P.z = T.z + 2; P.y = fallow.groundH(P.x, P.z); P.vy = 0; P.yaw = Math.atan2(-(T.x - P.x), -(T.z - P.z)); P.pitch = 0.42; return [!!T.oak, T.oak && T.oak.sites, T.oak && T.oak.held.length, T.o.name]; }); await wait(700); await shot('oak');
    ok(t[0] && t[1] === 540 && t[2] > 150, 'the tree that is shaken is the made oak, ' + t[2] + ' leaves set on its ' + t[1] + ' twigs: "' + t[3] + '"');
    await E(() => { const T = fallow.third.LTREES[0], P = fallow.P; P.x = T.x + 1.4; P.z = T.z; P.yaw = Math.PI / 2; P.pitch = -0.3; }); const tg = await until(pg, 'fallow.target && fallow.target.shake', 3000); if (!tg) console.log('     looking at: ' + await E('fallow.target && fallow.target.name') + ' wading ' + await E('fallow.G.wading') + ' panel ' + await E('fallow.G.panel')); const l0 = await E('fallow.third.THIRD.landed'); await key('KeyQ'); await wait(450);
    const inf = await E(() => { const O = fallow.third.LTREES[0].oak; return [O.t, O.tree && Array.from(O.tree.morphTargetInfluences).map(v => +v.toFixed(3))]; }); await E(() => { const T = fallow.third.LTREES[0], P = fallow.P; P.x = T.x + 4.5; P.z = T.z + 2; P.yaw = Math.atan2(-(T.x - P.x), -(T.z - P.z)); P.pitch = 0.42; }); await wait(350); await shot('oak-shaken'); await wait(1500); await E(() => { fallow.P.pitch = -0.25; }); await wait(600); await shot('oak-falling');
    ok(inf[0] < 2.7 && inf[1] && inf[1].some(v => Math.abs(v) > 0.01), 'Q shakes it: the tree itself moves (sway and shiver now ' + JSON.stringify(inf[1]) + ')'); await wait(7000); const l1 = await E('[fallow.third.THIRD.landed, fallow.third.THIRD.lain || 0]'); await shot('oak-lain'); ok(l1[0] > l0 + 5 && l1[1] > 5, 'its leaves come down, each sounds where it lands, and they lie there (' + (l1[0] - l0) + ' landed, ' + l1[1] + ' lying)');
  }
  { // the drummers
    await E(() => { const D = fallow.mere.DRUM, P = fallow.P, cx = (D[1].x + D[2].x) / 2, cz = (D[1].z + D[2].z) / 2, M = fallow.MERE, dx = M.x - cx, dz = M.z - cz, d = Math.hypot(dx, dz); P.x = cx + dx / d * 6.5; P.z = cz + dz / d * 6.5; P.y = fallow.groundH(P.x, P.z); P.vy = 0; P.yaw = Math.atan2(-(cx - P.x), -(cz - P.z)); P.pitch = -0.12; fallow.mere.DRUMS.startle = 0; const O = fallow.dog.OLIVER; O.x = P.x + 3; O.z = P.z + 3; }); await wait(2500); const a = await E('[fallow.mere.DRUM.every(d => !!d.fig.ok), fallow.mere.DRUMS.on, fallow.mere.DRUMS.strokes || 0, fallow.mere.DRUMS.heard]'); await shot('drummers'); await wait(4000); const b = await E('[fallow.mere.DRUMS.strokes || 0, fallow.mere.DRUMS.heard]'); await shot('drummers-2');
    ok(a[0], 'the four in the water are the made drummers'); ok(b[0] - a[2] >= 6 && Math.abs((b[0] - a[2]) - (b[1] - a[3])) <= 4, 'each blow that is heard has a stroke of an arm that lands with it: ' + (b[0] - a[2]) + ' strokes for ' + (b[1] - a[3]) + ' blows in four seconds');
    const pr = (await E("document.getElementById('prompt').textContent")).replace(/\s+/g, ' '); console.log('     at the water: "' + pr.slice(0, 160) + '"');
  }
  { const d = await E('[fallow.dress.DRESS.done, Object.keys(fallow.dress.DRESS.by).length, fallow.dress.LATE.got]'); ok(await until(pg, 'fallow.dress.LATE.list.length === 0', 60000) && d[0] > 250, d[0] + ' things wear ' + d[1] + ' of the made models'); }
  ok(!s.errs.length, 'no page errors' + (s.errs.length ? ': ' + s.errs.slice(0, 3).join(' | ') : ''));
} catch (e) { ok(false, 'the run broke: ' + (e && e.stack || e).toString().slice(0, 500)); } finally { await s.close(); }
console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\n' + 'ALL PASSED'); process.exit(fails.length ? 1 : 0);
