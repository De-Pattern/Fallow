// The second list (M8 on), in a new game: help that scrolls, the faster walk, the menu and kept games. Nothing here is heard.
import { open, enter, until } from './lib.mjs';
const shots = process.argv.find(a => a.startsWith('--shots='))?.slice(8);
const fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const s = await open({}), pg = s.page; await enter(pg);
const E = (f, a) => pg.evaluate(f, a), wait = ms => pg.waitForTimeout(ms), key = k => pg.keyboard.press(k);
const shot = async n => { if (shots) await pg.screenshot({ path: `${shots}-${n}.jpg`, type: 'jpeg', quality: 72 }); };
await E(() => { fallow.G.first = 9; for (const k of ['rain', 'wind']) fallow.wx[k] = fallow.wt[k] = 0; fallow.G.wxT = 9999; });
// ---------- M8: the list of keys scrolls
{ await key('KeyH'); await wait(150); const h = () => E(() => { const h = document.getElementById('help'); return [h.scrollTop, h.clientHeight, h.scrollHeight, h.getBoundingClientRect().bottom, innerHeight]; });
  let r = await h(); ok(r[2] > r[1] + 40 && r[3] <= r[4], 'the list of keys is longer than the screen (' + r[2] + ' in ' + r[1] + ' px) and its box ends inside it (' + r[3].toFixed(0) + ' of ' + r[4] + ')');
  await pg.mouse.move(640, 360); await pg.mouse.wheel(0, 300); await wait(120); r = await h(); ok(r[0] >= 250, 'the wheel moves it: ' + r[0].toFixed(0) + ' px'); await shot('m8-help');
  await key('End'); await wait(80); r = await h(); ok(r[0] + r[1] >= r[2] - 2, 'End reaches its last line'); await key('PageUp'); await wait(80); const r2 = await h(); ok(r2[0] < r[0] - 100, 'Page Up goes back: ' + r2[0].toFixed(0));
  await key('Escape'); ok(await E("document.getElementById('help').style.display === 'none' && !fallow.G.panel"), 'Esc puts the list away and does not open the menu'); }
// ---------- the walk, the run and the long stride
{ const camp = await E('fallow.SITES.camp'); const run = async (shift) => { await E(([x, z]) => { const P = fallow.P; P.x = x; P.z = z; P.y = -50; P.yaw = 0; P.pitch = 0; }, [camp[0] + 14, camp[1] + 30]); await wait(250);
    if (shift === 1) await pg.keyboard.down('ShiftLeft'); if (shift === 2) { await pg.keyboard.down('ShiftLeft'); await pg.keyboard.up('ShiftLeft'); await wait(60); await pg.keyboard.down('ShiftLeft'); }
    await pg.keyboard.down('KeyW'); await wait(400); const a = await E('[fallow.P.x, fallow.P.z, performance.now()]'); await wait(1200); const b = await E('[fallow.P.x, fallow.P.z, performance.now()]'); await pg.keyboard.up('KeyW'); if (shift) await pg.keyboard.up('ShiftLeft'); return Math.hypot(b[0] - a[0], b[1] - a[1]) / ((b[2] - a[2]) / 1000); };
  const w = await run(0), r = await run(1), l = await run(2), S = await E('fallow.SPEED'); ok(w > 3.3 * 0.8 && r > w * 1.6 && l > r * 1.4, 'walking ' + w.toFixed(1) + ' m/s, running ' + r.toFixed(1) + ', the long stride ' + l.toFixed(1) + ' (set: ' + S.walk + ', ' + S.run + ', ' + S.lope + ')');
  ok(await E('!fallow.G.lope'), 'letting Shift go ends the stride'); }
// ---------- the menu and kept games
{ await key('Escape'); ok(await until(pg, "fallow.G.panel === 'menu' && document.querySelectorAll('#menu .slot').length === 4", 3000), 'Esc opens the menu, with the game in play and three places'); await wait(400); await shot('m8-menu');
  const camp = await E('fallow.SITES.camp'); await E(([x, z]) => { const P = fallow.P; P.x = x + 6; P.z = z + 6; fallow.give('stone'); }, camp); const b0 = await E('fallow.bag.length');
  const slotBtn = async (i, t) => { const el = (await pg.$$('#menu .slot'))[i]; const b = await el.$(`button:has-text("${t}")`); if (b) await b.click(); return !!b; };
  await slotBtn(1, 'keep here'); ok(await until(pg, "document.querySelectorAll('#menu .slot')[1].innerText.includes('day')", 15000), 'keeping in place 1 fills its line: "' + (await E("document.querySelectorAll('#menu .slot')[1].innerText")).replace(/\s+/g, ' ').slice(0, 96) + '"');
  let L = await E('fallow.saves.slots()'); ok(L[0] && L[1] && !L[2] && !L[3], 'the game in play and place 1 are kept, places 2 and 3 are empty');
  // the file: packed and read back
  const rt = await E(async () => { const b = await fallow.saves.exportGame(); const es = fallow.saves.unpack(await b.arrayBuffer()); const st = es.find(e => e[0] === 'state')[1]; const f = es.find(e => /^file/.test(e[0])); return [b.size, es.length, st.bag.length, st.where, f ? f[1].b[0].constructor.name : 'no take']; });
  ok(rt[1] >= 1 && rt[2] === b0, 'the game as a file: ' + rt[0] + ' bytes, ' + rt[1] + ' entries, read back with ' + rt[2] + ' things in the bag, at "' + rt[3] + '" (' + rt[4] + ')');
  // move on, then go back
  await key('Escape'); await E(() => { fallow.P.x += 40; fallow.give('stone'); fallow.give('stone'); }); await E('fallow.saves.save()'); await key('Escape'); await until(pg, "fallow.G.panel === 'menu'", 2000); await until(pg, "document.querySelectorAll('#menu .slot')[1].innerText.includes('day')", 5000);
  await slotBtn(1, 'go back to this'); await wait(200); ok(await E("document.querySelectorAll('#menu .slot')[1].innerText.includes('leave the game in play?')"), 'going back asks once before it leaves the game in play');
  await Promise.all([pg.waitForNavigation({ timeout: 30000 }).catch(() => null), slotBtn(1, 'leave the game in play?')]); await pg.waitForFunction('window.fallow', null, { timeout: 30000 }); await enter(pg);
  const P = await E('[fallow.P.x, fallow.P.z, fallow.bag.length]'); ok(Math.hypot(P[0] - camp[0] - 6, P[1] - camp[1] - 6) < 1.5 && P[2] === b0, 'after going back: where it was kept (' + (P[0] - camp[0]).toFixed(1) + ', ' + (P[1] - camp[1]).toFixed(1) + ') with ' + P[2] + ' things, not ' + (b0 + 2));
  await E('fallow.saves.wipe()'); L = await E('fallow.saves.slots()'); ok(!L[0] && L[1], 'beginning again clears the game in play and leaves place 1'); }
console.log('page errors:', JSON.stringify(s.errs.slice(0, 6))); ok(!s.errs.length, 'no page errors');
await s.close(); console.log(fails.length ? fails.length + ' FAILED' : 'ALL PASSED'); process.exit(fails.length ? 1 : 0);
