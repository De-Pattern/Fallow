// Pictures of the lustres for docs/island/shots/f3-beings.jpg, and beside them the gleaner and the dark buck at the same distances. node tools/shots55.mjs <folder> [--q=low|high] [--close]
// --close: only the close view (for the same view on low). Opens the game through lib.mjs like every other tool.
import { open, enter, until } from './lib.mjs';
const dir = process.argv[2], q = process.argv.find(a => a.startsWith('--q='))?.slice(4) || 'high', close = process.argv.includes('--close');
const s = await open({ width: 1280, height: 720, query: '?q=' + q }), pg = s.page; await enter(pg); const E = (f, a) => pg.evaluate(f, a), wait = ms => pg.waitForTimeout(ms), shot = n => pg.screenshot({ path: `${dir}/${n}.jpg`, type: 'jpeg', quality: 90 });
const weather = (tod, fog) => E(([tod, fog]) => { fallow.G.first = 9; fallow.G.tod = tod; fallow.G.wxT = 1e9; Object.assign(fallow.wt, { rain: 0, fog, wind: 0.25, cold: 0 }); Object.assign(fallow.wx, { rain: 0, fog, wind: 0.25, cold: 0 }); }, [tod, fog]);
// the eye d metres from (x, z) at angle a, looking at height my
const eye = (x, z, my, d, a, eh) => E(([x, z, my, d, a, eh]) => { const P = fallow.P, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; P.x = px; P.z = pz; P.y = fallow.groundH(px, pz); P.vy = 0; P.yaw = Math.atan2(-(x - px), -(z - pz)); P.pitch = Math.atan2(my - (P.y + (eh || 1.68)), d); }, [x, z, my, d, a, eh]);
const clear = (b, d, a) => E(([b, d, a]) => { const x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d; return !fallow.colliders.some(c => { if (c.r === undefined || c.x === undefined) return false; const dx = b.x - x, dz = b.z - z, t = Math.max(0, Math.min(1, ((c.x - x) * dx + (c.z - z) * dz) / (dx * dx + dz * dz))); return t < 0.85 && Math.hypot(c.x - x - dx * t, c.z - z - dz * t) < c.r + 0.5; }); }, [b, d, a]);
const open6 = async (b, d, a0) => { for (let k = 0; k < 16; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.35; if (await clear(b, d, a)) return a; } return a0; };
const being = i => E(i => { const b = fallow.lustres.LUSTRES[i], f = fallow.forest2, l = f.LAMPS.slice().sort((p, q) => Math.hypot(p[0] - b.x, p[1] - b.z) - Math.hypot(q[0] - b.x, q[1] - b.z))[0]; return { x: b.x, z: b.z, my: b.obj.pos.y, h: b.h, kind: b.kind, lamp: Math.atan2(l[0] - b.x, l[1] - b.z) }; }, i);
try {
  await weather(0.9, 0.6); await E(() => { const P = fallow.P; P.x = 0; P.z = 962; P.y = -50; }); await until(pg, 'fallow.forest2.FO.ready', 300000); await until(pg, 'fallow.lustres.LUSTRE.ready', 120000); await E(() => { fallow.lustres.LUSTRE.nextAct = 1e9; fallow.lustres.LUSTRE.nextAll = 1e9; }); await wait(800);
  const A = await being(0);
  if (close) { for (const [k, a] of [0, 0.7, 1.4].entries()) { await eye(A.x, A.z, A.my, 1.5, A.lamp + 1.3 + a, 1.6); await wait(1800); await shot(q + '-close-' + (k * 40) + 'deg'); } }
  else {
    // the four at 6 m, the lamp to one side
    for (let i = 0; i < 4; i++) { const b = await being(i); await eye(b.x, b.z, b.my, 6, await open6(b, 6, b.lamp + 1.1), 1.65); await wait(2200); await shot(q + '-6m-' + b.kind); }
    // one at 1.5 m from three sides 40 degrees apart
    for (const [k, a] of [0, 0.7, 1.4].entries()) { await eye(A.x, A.z, A.my, 1.5, A.lamp + 1.3 + a, 1.6); await wait(1800); await shot(q + '-close-' + (k * 40) + 'deg'); }
    // a hand laid on it: pressed for two seconds at the place looked at, held there; then two minutes on
    await eye(A.x, A.z, A.my, 1.3, A.lamp + 1.0, 1.55); await E(() => { fallow.P.yaw += 0.42; fallow.P.pitch -= 0.12; }); await wait(800); await E(async () => { const L = fallow.lustres, b = L.LUSTRES[0]; if (!L.aim(b)) return; for (let k = 0; k < 70; k++) { b.pressT = -1; L.LUSTRE.t += 0.03; L.pointer(0, b.u + 0.03 * Math.sin(k / 9), b.v, true, 0.9); } b.still = 3.5; for (let k = 0; k < 60; k++) { L.LUSTRE.t += 0.03; L.pointer(0, b.u, b.v, true, 0.9); } }); await wait(900); await shot(q + '-hand');
    await E(() => { const L = fallow.lustres; L.pointer(0, 0, 0, false); }); await wait(300); await E(() => { const L = fallow.lustres, b = L.LUSTRES[0]; L.flow(b, 120); b.sw.fill(0); b.dirty = true; }); await wait(900); await shot(q + '-hand-two-minutes-on');
    // all four turned to the same empty point: the two that stand 10 m apart, seen together, and the arch, all facing it
    const pt = await E(() => { const B = fallow.lustres.LUSTRES, cx = B.reduce((a, b) => a + b.x, 0) / 4, cz = B.reduce((a, b) => a + b.z, 0) / 4, p = [cx + 4, cz + 24]; for (const b of B) { b.act = null; b.yaw = Math.atan2(-(p[0] - b.x), -(p[1] - b.z)); } return p; });
    const C = await being(1), D = await being(3), mx = (C.x + D.x) / 2, mz = (C.z + D.z) / 2; await eye(mx, mz, C.my, 9, await open6({ x: mx, z: mz }, 9, Math.atan2(pt[0] - mx, pt[1] - mz) + 1.7), 1.7); await wait(2200); await shot(q + '-turned-together-coat-and-ribs'); await eye(A.x, A.z, A.my, 4.5, await open6(A, 4.5, Math.atan2(pt[0] - A.x, pt[1] - A.z) + 1.6), 1.65); await wait(1800); await shot(q + '-turned-together-arch');
    // daylight shade, face-on, away from its lamp
    await weather(0.5, 0.4); await eye(A.x, A.z, A.my, 2.4, A.lamp + Math.PI, 1.4); await wait(2500); await shot(q + '-daylight-shade');
    // the bar: the gleaner and the dark buck, at 6 m and 1.5 m, in their own light
    await E(() => { const P = fallow.P; P.x = 40; P.z = -80; P.y = -50; }); await until(pg, '!!fallow.scene.getObjectByName("gleaner_pumpkin")', 120000); await E(() => { const S = fallow.gleaner.GLEANER; S.far = 0; S.near = 0; });
    for (const d of [6, 1.5]) { await E(d => { const S = fallow.gleaner.GLEANER, P = fallow.P; P.x = S.x + Math.sin(0.5) * d; P.z = S.z + Math.cos(0.5) * d; P.y = fallow.groundH(P.x, P.z); P.yaw = Math.atan2(P.x - S.x, P.z - S.z); P.pitch = Math.atan2(S.y + 0.6 - (P.y + 1.68), d); }, d); await wait(2200); await shot(q + '-bar-gleaner-' + d + 'm'); }
    await until(pg, 'fallow.moor.MOOR.buck === 4', 120000); for (const d of [6, 1.5]) { await E(d => { const M = fallow.moor.MOOR, k = M.deer[0], P = fallow.P; k.state = 0; k.t = 1e9; k.tx = k.x; k.tz = k.z; P.x = k.x + 0.7 * d; P.z = k.z + 0.7 * d; P.y = fallow.groundH(P.x, P.z); P.yaw = Math.atan2(P.x - k.x, P.z - k.z); P.pitch = Math.atan2(fallow.groundH(k.x, k.z) + 1 - (P.y + 1.68), d); }, d); await wait(1500); await shot(q + '-bar-dark-buck-' + d + 'm'); } }
  console.log('errors', s.errs.slice(0, 5));
} catch (e) { console.log('broke: ' + e.message); } finally { await s.close(); }
