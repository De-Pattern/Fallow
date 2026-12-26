// What the picture weighs place by place on a phone (emulated: the page takes itself for one), by the page's own reckoning (src/core/weigh.js) and by the graphics calls themselves (glcount.mjs).
// node tools/weigh.mjs low|medium|high [desk]     FALLOW_DIST picks the build
import { open, enter, until } from './lib.mjs'; import { COUNT, TOLD } from './glcount.mjs';
const q = process.argv[2] || 'low', desk = process.argv[3] === 'desk', t0 = Date.now();
const s = await open(desk ? { init: COUNT, query: '?q=' + q } : { init: COUNT, touch: true, width: 844, height: 390, query: '?q=' + q }), pg = s.page, E = (f, a) => pg.evaluate(f, a), wait = ms => pg.waitForTimeout(ms);
const say = async w => { const m = await E(() => { const w = fallow.weigh ? fallow.weigh() : { tex: 0, geo: 0, rt: 0, big: [] }; return { ...w, heap: Math.round((performance.memory || {}).usedJSHeapSize / 1048576), st: fallow.native && fallow.native.state ? fallow.native.state() : '' }; }); console.log(w.padEnd(24), String(Math.round((Date.now() - t0) / 1000)).padStart(4) + 's', 'pictures', String(m.tex).padStart(7), ' shapes', String(m.geo).padStart(6), ' buffers', String(m.rt).padStart(6), ' script', String(m.heap).padStart(5), '  sum', String(Math.round(m.tex + m.geo + m.rt + m.heap)).padStart(5)); console.log('      ' + await E(TOLD)); return m; };
console.log(q, desk ? 'desk' : 'phone', 'took ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s to the title');
await say('at the title'); await enter(pg); await wait(4000); await say('in, at camp'); await until(pg, 'fallow.late.list.length === 0', 60000); await wait(1500); const camp = await say('at camp, all come');
const go = async (c, ms) => { await E(c => { const w = fallow.watch; w.watchOpen(); w.watchPaste(c); }, c); await pg.keyboard.press('Enter'); await until(pg, '!fallow.watch.WATCH.jump', 15000); await wait(ms || 6000); };
const ch = await E('[Math.round(fallow.land.SITES.church[0]), Math.round(fallow.land.SITES.church[1])]'); await go('M ' + ch[0] + ' ' + (ch[1] + 14)); await say('before the church'); await go('M ' + ch[0] + ' ' + ch[1]); const c = await say('in the church');
await go('M 0 -190'); await say('north shore'); await go('P 0 -1450', 9000); const p = await say('in the Pale'); await go('P 0 -1420', 4000); await say('in the Pale, further');
await go('Q 20 1000', 9000); await say('in the Quiet'); await go('M 20 30'); await say('camp again');
for (const [n, m] of [['church', c], ['Pale', p]]) console.log('\nheaviest, ' + n + '\n' + m.big.slice(0, 34).map(b => b[0] + ' ' + b[1]).join(' | '));
console.log(s.errs.slice(0, 5).join('\n')); await s.close(); process.exit(0);
