// How long the first start takes with nothing kept, and where the time goes: node tools/start.mjs [low|medium|high]
// FALLOW_ANGLE=d3d11 (as Chrome and the Windows program have it), vulkan or gl: the way to the graphics chip. FALLOW_DIST picks the build. A warm start: give FALLOW_CACHE a folder and run it twice.
import { open, enter, until } from './lib.mjs';
const q = process.argv[2] || 'medium', t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(1) + ' s';
const s = await open({ width: 1280, height: 720, query: '?q=' + q }), pg = s.page; console.log(q, process.env.FALLOW_ANGLE || 'd3d11', '|', s.gpu); console.log('the game is there', at());
await until(pg, "fallow.made && fallow.made.st === 2", 240000); console.log('programs and first pictures', at(), JSON.stringify(await pg.evaluate(() => { const m = fallow.made; return { programs: m.n, 'compile ms': m.mk, 'all ms': m.ms, parts: m.parts }; })));
await enter(pg); await until(pg, 'fallow.G.started', 60000); console.log('walking', at());
const ft = await pg.evaluate(async () => { const a = []; let p = performance.now(); await new Promise(r => { const f = () => { const n = performance.now(); a.push(n - p); p = n; if (a.length > 240) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); a.sort((x, y) => x - y); return [a[120], a[a.length - 1]]; }); console.log('middle frame ' + ft[0].toFixed(1) + ' ms, worst ' + ft[1].toFixed(0) + ' ms');
if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT }); console.log('errors', s.errs.slice(0, 4)); await s.close(); process.exit(0);
