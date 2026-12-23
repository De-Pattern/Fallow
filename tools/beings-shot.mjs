// Portraits of the living things, one after another, from the same angles each time, so that before and after can be laid side by side.
//   node tools/beings-shot.mjs <out folder> [--only=dog,hare] [--q=medium] [--w=640 --h=480]   (FALLOW_DIST: another build to look at)
import fs from 'node:fs'; import path from 'node:path'; import { open, enter, until } from './lib.mjs';
const flags = Object.fromEntries(process.argv.filter(a => a.startsWith('--')).map(a => a.slice(2).split('='))), out = process.argv.slice(2).find(a => !a.startsWith('--')) || 'shots/beings', only = flags.only ? flags.only.split(',') : null; fs.mkdirSync(out, { recursive: true });
// each: [name, expression giving {x,y,z} of the middle of it now, distance, [angles round it in radians (0: its front)], height of the eye over the middle, expression for its facing, what to do first, seconds to wait]
const F = 'fallow.fauna', S = [
  ['dog', '(o=>({x:o.x,y:o.y+.2,z:o.z}))(fallow.dog.OLIVER)', 0.85, [0.35, 1.57, 2.6], 0.14, 'fallow.dog.OLIVER.yaw', 'near(6,14)', 2.5],
  ['dogface', '(o=>({x:o.x-Math.sin(o.yaw)*.17,y:o.y+(o.tallK||1)*.29,z:o.z-Math.cos(o.yaw)*.17}))(fallow.dog.OLIVER)', 0.36, [0.3, 1.2], 0.03, 'fallow.dog.OLIVER.yaw', 'near(6,14)', 1.5],
  ['hare', `(h=>({x:h.x,y:h.g.position.y+.16,z:h.z}))(${F}.hares[3])`, 0.9, [0.6, 1.57], 0.15, `${F}.hares[3].yaw-1.571`, `(h=>{near(h.x+5,h.z)})(${F}.hares[3])`, 2],
  ['buck', '(d=>({x:d.x,y:d.g.position.y+.85,z:d.z}))(DEER)', 2.6, [0.6, 1.57], 0.25, 'DEER.yaw-1.571', '(d=>{near(d.x+9,d.z)})(DEER)', 2],
  ['heron', `(h=>({x:h.x,y:h.g.position.y+.8,z:h.z}))(${F}.heron)`, 2.0, [0.5, 1.57], 0.1, `${F}.heron.yaw-1.571`, `(h=>{near(h.x+9,h.z+4)})(${F}.heron)`, 4],
  ['crow', `(c=>({x:c.p.x,y:c.p.y+.16,z:c.p.z}))(${F}.crows.list[0])`, 0.62, [0.6, 1.57], 0.08, `${F}.crows.list[0].yaw-1.571`, `(c=>{near(c.p.x+7,c.p.z+3)})(${F}.crows.list[0])`, 2],
  ['ferals', `(d=>({x:d.x,y:d.g.position.y+.5,z:d.z}))(${F}.pack.dogs[1])`, 1.7, [0.5, 1.57], 0.2, `${F}.pack.dogs[1].yaw-1.571`, 'near(70,60)', 5],
  ['cattle', `(c=>({x:c.x,y:c.g.position.y+.9,z:c.z}))(${F}.cattle)`, 3.6, [0.4, 1.57], 0.4, `${F}.cattle.yaw-1.571`, `(c=>{near(c.x+8,c.z)})(${F}.cattle)`, 2],
  ['owl', '(o=>({x:o.pos.x,y:o.pos.y+.24,z:o.pos.z}))(fallow.OWL)', 0.95, [0.1, 1.3], 0.05, 'fallow.OWL.g.rotation.y-1.571', '(o=>{near(o.pos.x+9,o.pos.z)})(fallow.OWL)', 2],
  ['spider', '(w=>w)(SPIDER)', 0.3, [0.6], 0.16, '0', 'near(0,9)', 1],
  ['tallmade', '(T=>({x:T.x,y:T.y+1.3,z:T.z}))(fallow.tall.TALL)', 3.6, [0.3, 1.4], 0.1, 'Math.atan2(fallow.P.x-fallow.tall.TALL.x,fallow.P.z-fallow.tall.TALL.z)+3.14159', 'tall(1)', 3.4],
  ['talldrawn', '(T=>({x:T.x,y:T.y+1.3,z:T.z}))(fallow.tall.TALL)', 3.6, [0.3, 1.4], 0.1, 'Math.atan2(fallow.P.x-fallow.tall.TALL.x,fallow.P.z-fallow.tall.TALL.z)+3.14159', 'tall(0)', 3.4],
  ['gleaner', '(g=>({x:g.x,y:g.y+.5,z:g.z}))(fallow.gleaner.GLEANER)', 2.1, [0.4, -1.2], 0.25, 'fallow.gleaner.GLEANER.yaw+3.14159', 'near(46,-86)', 1.2],
  ['lyrist', '(l=>({x:l.g.position.x,y:l.g.position.y+1.15,z:l.g.position.z}))(fallow.lyrist.LYRIST)', 2.5, [0.1, 1.0], 0.1, 'fallow.lyrist.LYRIST.yaw+3.14159', 'fallow.G.tod=0.9;near(3,9);fallow.lyrist.rise({name:"bone",mat:"bone",size:.5});fallow.lyrist.LYRIST.up=1', 3],
  ['lyristhands', '(l=>({x:l.g.position.x,y:l.g.position.y+1.2,z:l.g.position.z}))(fallow.lyrist.LYRIST)', 1.15, [0.2], 0.1, 'fallow.lyrist.LYRIST.yaw+3.14159', '', 1],
  ['jelly', '(j=>({x:j.g.position.x,y:j.g.position.y-.05,z:j.g.position.z}))(fallow.mere.JEL?fallow.mere.JEL[0]:JELO)', 0.75, [0], 0.45, '0', 'fallow.G.tod=0.5;near(fallow.MERE.x+4,fallow.MERE.z)', 3],
  ['lantern', '(j=>({x:j.pos.x,y:j.pos.y,z:j.pos.z}))(LFO)', 0.7, [0.9], 0.42, '0', '', 1],
];
const HELP = () => { window.near = (x, z) => { const P = fallow.P; P.x = x; P.z = z; P.vy = 0; P.y = fallow.groundH(x, z); }; window.DEER = fallow.moor.MOOR.deer[1]; window.JELO = null; const j = fallow.objs.find(o => o.id === 'jel0'); if (j) window.JELO = { g: { position: j.pos } }; window.LFO = fallow.objs.find(o => o.id === 'lfish0');
  const sp = fallow.creature.spiders && fallow.creature.spiders[0]; window.SPIDER = sp ? sp.position : { x: 0, y: 1, z: 0 };
  window.tall = b => { const T = fallow.tall.TALL, P = fallow.P; near(40, 30); P.yaw = 2.2; T.st = 0; T.t = 0; T.n = b; T.swapFirst = 0; fallow.G.tod = 0.42; };
  window.aim = (at, fc, d, a, up) => { window.AIM = { at: new Function('return ' + at), fc: new Function('return ' + fc), d, a, up }; fallow.G.eyeFn = cam => { const q = AIM.at(), f = AIM.fc() + AIM.a; if (!q) return; cam.position.set(q.x - Math.sin(f) * AIM.d, q.y + AIM.up, q.z - Math.cos(f) * AIM.d); cam.lookAt(q.x, q.y, q.z); }; }; };
const T0 = Date.now(), s = await open({ width: +(flags.w || 640), height: +(flags.h || 480), query: '?q=' + (flags.q || 'medium') }), pg = s.page; await pg.waitForTimeout(600); await enter(pg); await pg.evaluate(HELP); if (!only || only.some(n => /hare|buck|lyrist/.test(n))) await until(pg, 'fallow.moor.MOOR.buck && fallow.moor.MOOR.rabbit && fallow.lyrist.LYRIST.g', 40000); console.log('in', ((Date.now() - T0) / 1000).toFixed(0) + ' s');
await pg.evaluate(() => { const G = fallow.G; G.first = 9; G.wxT = 9999; for (const k of ['rain', 'wind', 'snow', 'cold']) fallow.wx[k] = fallow.wt[k] = 0; fallow.wx.fog = fallow.wt.fog = 0.1; G.tod = 0.42; document.body.classList.add('stare'); window.DEER = fallow.moor.MOOR.deer[1]; for (const id of ['prompt', 'msg', 'sky', 'tool', 'rec', 'dot']) { const e = document.getElementById(id); if (e) e.style.opacity = 0; } });
for (const [n, at, d, as, up, fc, pre, wt] of S) { if (only && !only.includes(n)) continue; try { await pg.evaluate(p => { fallow.G.eyeFn = null; (0, eval)(p || '0'); }, pre); await pg.waitForTimeout(wt * 1000); for (let i = 0; i < as.length; i++) { await pg.evaluate(a => { window.aim(...a); fallow.G.under = true; }, [at, fc, d, as[i], up]); await pg.waitForTimeout(450); await pg.screenshot({ path: path.join(out, n + '-' + i + '.jpg'), type: 'jpeg', quality: 88 }); } await pg.evaluate(() => { fallow.G.under = false; }); console.log('ok', n, (await pg.evaluate('fallow.perf.ms')).toFixed(1), 'ms'); } catch (e) { console.log('FAIL', n, String(e).slice(0, 240)); } }
console.log('errors', s.errs.slice(0, 8)); await s.close();
