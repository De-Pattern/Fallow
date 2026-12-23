// The docks and the mall's steps: places with a floor of their own and no air of their own. In 0.27 a step onto any of them left the game silent until the page was loaded again
// (the engine was sent no size, damping or wetness for its hall, and what is not a number went round it for ever). node tools/play-dock.mjs   Nothing here is heard: levels are read.
import { open, enter } from './lib.mjs';
const s = await open({}), pg = s.page; let fail = 0; const ok = (c, m) => { if (!c) fail++; console.log(c ? 'ok   ' : 'FAIL ', m); };
await pg.waitForTimeout(800); await enter(pg); await pg.waitForTimeout(2500);
const lv = () => pg.evaluate(() => ({ pk: fallow.A.viz.pk, ill: fallow.A.viz.ill, zone: document.getElementById('sky').textContent }));
const zs = await pg.evaluate(() => (fallow.zones || []).filter(q => q.size === undefined || q.damp === undefined || q.wet === undefined).map(q => [q.name, (q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2]));
const places = zs.length ? zs : [['the dock', 0, 290]]; console.log('places with no air of their own:', places.map(p => p[0]).join(', '));
for (const [name, x, z] of places.slice(0, 6)) { await pg.evaluate(([x, z]) => { fallow.P.x = x; fallow.P.z = z; }, [x, z]); let pk = 0; for (let i = 0; i < 8; i++) { await pg.waitForTimeout(500); pk = Math.max(pk, (await lv()).pk); } const v = await lv(); ok(pk > 1e-4 && v.ill[1] === 0, 'standing on ' + name + ' (' + v.zone.trim() + '): the weather is still heard (level ' + pk.toFixed(4) + '), the engine has had nothing to put right (' + v.ill[1] + ')'); }
await pg.evaluate(() => { fallow.P.x = 3; fallow.P.z = 9; }); await pg.waitForTimeout(2500); const v = await lv(); ok(v.pk > 1e-3, 'and back at the fire it is heard (level ' + v.pk.toFixed(4) + ')'); ok(s.errs.length === 0, 'no errors on the page: ' + JSON.stringify(s.errs.slice(0, 3)));
await s.close(); console.log(fail ? fail + ' FAILED' : 'all passed'); process.exit(fail ? 1 : 0);
