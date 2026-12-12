// Drives the real page through a whole session on the built game: gather, build, set down, sequence, summon, record, loop, solder,
// then saves, reloads and checks that everything came back. Nothing here is heard: it checks that voices start and levels move.
import { open, enter, until } from './lib.mjs';
const soft = process.argv.includes('--soft'), shots = process.argv.find(a => a.startsWith('--shots='))?.slice(8);
const fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const s = await open({ soft }), pg = s.page; console.log('gpu:', s.gpu); await enter(pg);
const E = (f, a) => pg.evaluate(f, a), V = () => E('fallow.viz'), wait = ms => pg.waitForTimeout(ms), key = k => pg.keyboard.press(k);
const LMB = () => E(() => document.querySelector('canvas').dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })));
const shot = async n => { if (shots) await pg.screenshot({ path: `${shots}-${n}.jpg`, type: 'jpeg', quality: 72 }); };
// stand in front of a thing, look at it, and wait until the hand has found it
async function at(name) {
  await E(n => { const o = fallow.objs.find(o => o.name === n), P = fallow.P; P.x = o.pos.x; P.z = o.pos.z + 1.6; P.y = -50; P.yaw = 0; P.pitch = 0; }, name); await wait(250);
  await E(n => { const o = fallow.objs.find(o => o.name === n), P = fallow.P; P.pitch = Math.atan2(o.pos.y - (P.y + 1.68), 1.6); }, name);
  await until(pg, `fallow.target && fallow.target.name === ${JSON.stringify(name)}`, 2500); return E('fallow.target && fallow.target.name');
}
// a strike is counted by the engine itself, so this does not depend on when the level readout was last refreshed
async function strikes(fn) { const h0 = (await V()).hits; await fn(); const hit = await until(pg, `fallow.viz.hits > ${h0}`, 3000), rang = await until(pg, 'fallow.viz.nv >= 1 && fallow.viz.pk > 0.01', 3000); return hit && rang; }

let t = await at('oil drum'); ok(t === 'oil drum', 'the hand finds the oil drum: ' + t); await until(pg, "document.querySelector('#prompt').textContent.includes('strike')"); const pr = await pg.innerText('#prompt'); ok(pr.includes('strike') && pr.includes('scrape'), 'prompt: ' + pr.replace(/\n/g, ' | ').slice(0, 110));
ok(await strikes(LMB), 'the first click-strike rings (engine counted the hit and a voice sounded)');
await key('KeyG'); ok(await until(pg, "fallow.objs.find(o=>o.name==='oil drum').auto===true"), 'G leaves it to the weather');
await key('KeyR'); await wait(300); await key('KeyZ'); await key('KeyX'); await LMB();
for (const n of ['spring steel rod', 'hanging pipe', 'spool of wire', 'pallet']) { t = await at(n); await key('KeyF'); await wait(120); ok(t === n, 'take ' + n); }
t = await at('hanging pipe'); await pg.keyboard.down('KeyB'); const blown = await until(pg, 'fallow.viz.nv >= 1', 2500); await wait(500); await pg.keyboard.up('KeyB'); ok(t === 'hanging pipe' && blown, 'blowing a pipe sounds');
await wait(900); await key('KeyR'); ok(await until(pg, 'fallow.viz.rec < 0 && fallow.viz.tapes[0] > 1.5'), 'tape 1 holds ' + (await V()).tapes[0] + ' s');
for (const n of ['rib', 'skull', 'long bone', 'what holds it together', 'what holds it together', 'what holds it together']) { t = await at(n); await key('KeyF'); await wait(120); ok(t === n, 'carcass: ' + n); }
t = await at('bottle'); await key('KeyF'); const t2 = await at('clay jug'); await key('KeyF'); ok(t === 'bottle' && t2 === 'clay jug', 'house: bottle and jug');
t = await at('piano string'); ok(t === 'piano string' && await strikes(LMB), 'piano string plucked');
await E(() => { const P = fallow.P, s = fallow.SITES.pond; P.x = s[0]; P.z = s[1] + 6; P.y = -50; P.pitch = -0.9; }); await until(pg, "fallow.target && fallow.target.name === 'the water'"); t = await E('fallow.target&&fallow.target.name'); await key('KeyF'); await wait(100); ok(t === 'the water' && await E('fallow.bag.some(p=>p.fill>0)'), 'a vessel fills at the pond');
t = await at('the growth'); await key('KeyF'); await wait(150); ok(t === 'the growth' && await E("fallow.bag.some(p=>p.mat==='chitin')"), 'chitin torn from the growth');
t = await at('rain stone'); const r0 = await E('fallow.wt.rain'); await LMB(); await wait(150); const r1 = await E('fallow.wt.rain'); ok(t === 'rain stone' && r0 !== r1, `the rain stone moves the rain ${r0.toFixed(2)} -> ${r1.toFixed(2)}`);
console.log('bag:', await E("fallow.bag.map(p=>p.name).join(', ')"));
// bag panel: build through the real panel, then by the same functions for the rest
await E(() => { const P = fallow.P; P.x = 2; P.z = 6; P.y = -50; P.yaw = 0.3; P.pitch = -0.1; }); await wait(400); await key('Tab'); await wait(250);
await pg.click('.row:has-text("steel tine")'); await pg.click('.row:has-text("skull")'); await pg.click('button:text-is("strike")'); await pg.click('button.go'); await wait(150); await shot('bag');
ok(await E('fallow.carried.length') === 1, 'built in the panel: ' + await E('fallow.carried[0]&&fallow.carried[0].name'));
await pg.click('button:has-text("String a bow")'); await pg.click('button:has-text("set down here")'); await wait(150);
await E(() => { const B = fallow.bag, f = n => B.find(p => p.name === n), mk = (v, b, a) => { const I = fallow.assemble(f(v), b ? f(b) : null, a); fallow.setDown(I); }; mk('sinew', null, 'pluck'); mk('hollow bone', null, 'blow'); mk('rib', null, 'strike'); mk('clay jug', null, 'blow'); mk('chitin plate', null, 'bow'); mk('hide', 'bottle', 'strike'); });
await key('Escape'); await wait(300); ok(await E('fallow.insts.filter(i=>i.slot).length') === 7, 'seven instruments stand in the circle: ' + await E("fallow.insts.map(i=>i.name).join(' / ')"));
await E(() => { const o = fallow.objs.find(o => o.studio), P = fallow.P; P.x = o.pos.x; P.z = o.pos.z + 1.5; P.yaw = 0; P.pitch = -0.55; }); await until(pg, 'fallow.target && fallow.target.studio'); await key('KeyE'); await wait(250);
const cells = await pg.$$('.steps i'); ok(cells.length === 7 * 16, 'sequencer has 7 lanes of 16');
for (const k of [0, 4, 8, 12, 16 + 2, 16 + 10, 32 + 6, 48 + 3, 48 + 11, 64 + 0, 80 + 7, 96 + 4, 96 + 12]) await cells[k].click();
await cells[0].click(); await pg.click('button:text-is("run")'); ok(await until(pg, 'fallow.viz.step > 8 && fallow.viz.pk > 0.01', 6000), `sequencer runs (step ${(await V()).step})`);
await pg.click('button:has-text("burn")'); await wait(200); ok(await E('fallow.ghosts.length') === 1, 'an offering burns and a ghost sets out');
await pg.click('.trk[data-i="0"] button.rec'); await wait(1600); await pg.click('.trk[data-i="0"] button.rec'); await until(pg, 'fallow.viz.loops[0][0] === 2'); let v = await V(); ok(v.loops[0][0] === 2 && v.loops[0][2] > 1.2 && v.loops[0][2] < 2.6, `track 1 loops ${v.loops[0][2]} s`);
await wait(200); await pg.click('.trk[data-i="0"] button:text-is("reverse")'); await pg.selectOption('.trk[data-i="1"] select >> nth=0', '0'); ok(await until(pg, 'fallow.viz.loops[0][4] === 1 && fallow.viz.loops[1][0] === 2'), 'track 1 reversed; tape 1 loaded onto track 2'); await shot('studio');
await key('Escape'); ok(await until(pg, 'fallow.ghosts[0].arrived === 1', 30000), 'the ghost has reached its instrument');
await E(() => { const P = fallow.P; P.x = 4; P.z = 9; P.yaw = 0.4; P.pitch = -0.12; }); await wait(600); await shot('circle');
await key('KeyT'); await wait(250); await pg.click('.tape >> nth=0 >> button:text-is("grains")'); await wait(500); await shot('tapes'); await key('Escape');
// the bench
await E(() => { const c = (n, v) => fallow.give({ name: n, mat: 'comp', size: 0, role: 'comp', val: v }); for (let i = 0; i < 6; i++) c('transistor', 0); c('capacitor', 1e-7); c('capacitor', 4.7e-8); c('capacitor', 2.2e-8); c('resistor', 47e3); c('potentiometer', 1e5); c('resistor', 22e4); c('9V cell', 0); c('speaker cone', 0); c('delay chip', 0); c('photocell', 0); });
t = await at('soldering bench'); await key('KeyE'); await wait(250);
for (let i = 0; i < 3; i++) { await pg.click('#pbody .btns >> nth=0 >> button >> nth=0'); await pg.click('#pbody .btns >> nth=1 >> button >> nth=0'); await pg.click('button.go >> nth=0'); await wait(120); }
await pg.click('button:has-text("Close the box")'); await wait(250); ok(t === 'soldering bench' && await E('fallow.box.built') === 1, 'three voices soldered and the box closed: ' + await E('JSON.stringify(fallow.box.voices.map(v=>Math.round(v.f)))') + ' Hz'); await shot('bench');
await key('Escape'); ok(await until(pg, 'fallow.viz.pk > 0.02', 4000), `the drone box sounds (level ${(await V()).pk.toFixed(3)})`);
// keeping: save, reload the page, walk on, and compare
const before = await E(() => ({ bag: fallow.bag.map(p => p.name).sort().join(','), insts: fallow.insts.map(i => i.name).sort().join(','), slots: fallow.insts.filter(i => i.slot).length, carried: fallow.carried.length, tapes: fallow.viz.tapes.slice(), loops: fallow.viz.loops.map(l => [l[0], l[2], l[4]]), tod: fallow.tod, rain: fallow.wt.rain, ghosts: fallow.ghosts.length, box: fallow.box.voices.length, gone: fallow.snapshot().gone.length, auto: fallow.objs.filter(o => o.auto).length, seqOn: fallow.seq.on }));
ok(await E('fallow.save()') === true, 'saved to IndexedDB');
await pg.reload(); await pg.waitForFunction('window.fallow'); ok(await until(pg, "document.querySelector('#enter').textContent === 'walk on'", 5000), 'the title offers to walk on'); await enter(pg); await wait(800);
const after = await E(() => ({ bag: fallow.bag.map(p => p.name).sort().join(','), insts: fallow.insts.map(i => i.name).sort().join(','), slots: fallow.insts.filter(i => i.slot).length, carried: fallow.carried.length, tapes: fallow.viz.tapes.slice(), loops: fallow.viz.loops.map(l => [l[0], l[2], l[4]]), tod: fallow.tod, rain: fallow.wt.rain, ghosts: fallow.ghosts.length, box: fallow.box.voices.length, gone: fallow.snapshot().gone.length, auto: fallow.objs.filter(o => o.auto).length, seqOn: fallow.seq.on }));
for (const k of ['bag', 'insts', 'slots', 'carried', 'ghosts', 'box', 'gone', 'auto', 'seqOn', 'rain']) ok(before[k] === after[k], `kept ${k}: ${String(after[k]).slice(0, 70)}`);
ok(JSON.stringify(before.tapes) === JSON.stringify(after.tapes), 'kept tapes as audio: ' + JSON.stringify(after.tapes)); ok(JSON.stringify(before.loops) === JSON.stringify(after.loops), 'kept loops (state, length, direction): ' + JSON.stringify(after.loops)); ok(Math.abs(before.tod - after.tod) < 0.01, 'kept the hour');
ok(await until(pg, 'fallow.viz.pk > 0.02', 5000), 'after loading, the camp sounds again');
console.log('page errors:', s.errs.slice(0, 8)); ok(!s.errs.length, 'no page errors'); await s.close(); console.log(fails.length ? fails.length + ' FAILED' : 'ALL PASSED'); process.exit(fails.length ? 1 : 0);
