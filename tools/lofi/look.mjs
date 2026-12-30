/* global LOOKS */
import fs from 'node:fs'; import { open, enter, until } from '../lib.mjs';
const d = process.argv[2], s = await open({ width: 1560, height: 720, query: '?q=low' }), pg = s.page, E = (f, a) => pg.evaluate(f, a), wait = t => pg.waitForTimeout(t); await enter(pg); await until(pg, 'fallow.G.started', 60000); await E(() => { fallow.G.first = 9; fallow.dog.OLIVER.asleep = 1; });
await pg.addStyleTag({ content: 'body>*:not(canvas):not(:has(canvas)){opacity:0!important}' }); await pg.addScriptTag({ content: fs.readFileSync(d + '/looks.js', 'utf8') });
if (process.env.FALLOW_SHADERS) console.log('shaders watched');
const P = [['nightfire', 3, 7, 0.3, -0.12, 0.93], ['camp', 4, 10, 0.4, -0.06, 0.42], ['church', -40, -150, 0, 0.06, 0.4], ['pylons', 30, -190, -2.6, 0.03, 0.55], ['forest', 164, -26, 0.75, 0.02, 0.45], ['pond', -30, 62, 1.55, -0.05, 0.5]];
for (const [n, x, z, yaw, pitch, tod] of P) { await E(([x, z, yaw, pitch, tod]) => { const P = fallow.P; P.x = x; P.z = z; P.y = -50; P.vy = 0; P.yaw = yaw; P.pitch = pitch; fallow.tod = tod; const o = { rain: 0.25, wind: 0.2, fog: 0.35, cold: 0, cloud: 0.75 }; Object.assign(fallow.wx, o); Object.assign(fallow.wt, o); fallow.G.wxT = 1e9; }, [x, z, yaw, pitch, tod]); await wait(4000);
  for (const l of [null, 'console', 'ink', 'dusk', 'four', 'planes', 'lines', 'tube']) { await E(l => { LOOKS.on(l); }, l); await wait(350); await pg.screenshot({ path: `${d}/${n}-${l || 'now'}.png` }); } console.log(n, await E('fallow.perf.ms.toFixed(1)')); }
console.log(s.errs.slice(0, 4)); await s.close(); process.exit(0);
