// Two more fields for the coils, for the office: a page being scanned, and a machine's own quiet beeps. Written with the same kit as the twelve in src/emf.js.
// node tools/fields/office.mjs <folder of that kit> <out.js>     then tools/split-voices.mjs, then the result goes at the end of src/emf.js
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [kit, out] = process.argv.slice(2), I = f => import(pathToFileURL(path.resolve(kit, f)).href), { voice } = await I('kit.mjs'), { codeOf } = await I('make.mjs');
// how much of each part there is (measured, then weighed against one another: what it does leads, what merely runs is under it)
const MUCH = { scan: { read: .5, page: .32, steps: .24, teeth: .22, lamp: .05, stops: .9, latch: 1.6, send: .3, dust: .3 }, beeps: { beep: .42, under: .26, blip: .4, carry: .16, hum: .035, again: .3 } };
const weigh = (n, v) => { for (const k of ['det', 'low']) { const was = v[k]; v[k] = (name, src, l, r) => was(name, v.F('a*' + MUCH[n][name], src), l, r); } return v; };
export const scan = voice('scan', 'A head going down a page under glass, a line at a time: rows of print and the white between them, the turn at the end, the quick way home.', v => { const { N, F, H, R, O, busy, fault } = weigh('scan', v);
  // one page: down it, back, and a rest. Now and then it stays where it is
  const trip = O([.27, H(-.5, .6), [busy, .9]]) + '.phase', page = N('random', { hz: 20, take: F('a<.03?1:0', trip) }) + '.taken', on = F('a<.62&&b>-.45?1:0', trip, page), home = F('a>.64&&a<.8&&b>-.45?1:0', trip, page), at = F('floor((a<.62?a/.62:a<.8?(.8-a)/.18:0)*160)/160', trip), rows = F('16+floor(a*22)', H(0, 1));
  // what the line reads: black and white across the page, another set in each row of print, all but nothing between the rows
  const line = O([196, H(-.6, .9)]) + '.phase', ink = F('(wrap(sn(floor(a*22)*.137+floor(b*c)*.311+d)*437.5)<.40?1:-.32)*(wrap(b*c)<.60?1:.05)', line, at, rows, F('a*.5+b*.31', H(0, 1), page)), read = F('a*b', ink, on);
  v.det('read', N('pole', { in: read, hz: [900, H(-.4, 1)] }) + '.high', .9, -.7); v.low('page', N('pole', { in: read, hz: 480 }) + '.low', .7, 1);
  // the carriage: a motor given its steps, slow down the page and quick back
  const st = O([88, H(-.4, .6), [home, 1.32]]) + '.phase', go = F('t+(max(a,b*.8)-t)*70/SR', on, home); v.low('steps', F('((wrap(a)<.12?1:-.13)+(wrap(a*2+.25)<.07?.5:0))*b', st, go), 1, .55);
  v.det('teeth', F('(wrap(a*5)<.2?1:-.2)*b*(.35+.65*c)', st, go, home), .5, .9);
  // the lamp's supply: two tones that do not agree, chopped by the line
  const ph = O([7600, H(-.35, .4)]) + '.phase'; v.det('lamp', F('(sn(a)+.7*sn(a*1.017))*(.3+.7*(b<.5?1:0))*(.12+.88*c)', ph, line, F('t+(max(a,b)-t)*9/SR', on, home)), 1, .6);
  // the ends of the rail, and what was read being sent off in lumps while it goes home
  const bump = F('(a>.62&&a<.632)||(a>.8&&a<.812)?(b>-.45?1:0):0', trip, page); v.low('stops', N('struck', { strike: bump, hz: [120, H(-.5, .7)], ring: .3, level: 0 }) + '.out', .8, .8); v.det('latch', N('tick', { strike: bump, hz: [1500, H(-.5, .8)], fall: .012, hard: .9, grit: .5, unlike: .5, count: 3 }) + '.l', .7, 1);
  const lump = F('(wrap(a*b)<.55?1:0)*c', trip, F('60+floor(a*50)', H(0, 1)), home), mem = N('rungler', { clock: O([2900, H(-.6, .6)]) + '.out', data: O([730, H(-.5, .5)]) + '.out', loop: .5 }); v.det('send', F('(a*.7+b*.4)*c', mem + '.out', mem + '.bit', lump), 1, -.6);
  // dust on the glass: the same places on every line, for a while
  v.det('dust', F('(wrap(a*c+.13)<.03?1:0)*b*(d>.4?1:0)', line, on, F('2+floor(a*3)', H(0, 1)), R([1.7, [fault, 1]], .8) + '.jump'), .6, .8);
});
export const beeps = voice('beeps', 'What a machine says to itself all day: short quiet tones in a row of sixteen, against a row of seven, with rests, rewritten now and then.', v => { const { N, F, H, R, O, busy, fault } = weigh('beeps', v);
  const pace = H(-.32, .34), bar = O([.41, pace, [busy, .35]]) + '.phase', seven = O([.41 * 16 / 7, pace, [busy, .35]]) + '.phase', said = F('floor(a*5+5)*.173+b', R([.09, [busy, .8]], .8) + '.jump', H(0, 1)), talk = v.when([.33, [busy, 1]], F('.55+.4*a', busy));
  // which of the sixteen are filled; one in six of them is cut in three
  const gate = F('(wrap(sn(floor(a*16)*.3719+b)*437.5)<c?1:0)*(wrap(sn(floor(a*16)*.291+b*1.7)*733.1)<.17?(wrap(a*48)<.5?1:0):(wrap(a*16)<d?1:0))', bar, said, F('.26+.24*a', busy), H(.16, .42)), e1 = F('t+(a*b-t)*min(1,1500/SR)', gate, talk);
  const note = F('floor(wrap(sn(floor(a*16)*.217+b)*911.3)*8)', bar, said), step = F('a<4.5?0:a<5.5?.585:a<6.5?1:-.415', note);
  const tone = O([1180, H(-.45, .75), step]) + '.phase', edge = O([125, H(0, 1)]) + '.phase';
  v.det('beep', F('b*(sn(a)+.28*(wrap(a)<.5?1:-1)+.16*sn(a*3.01))*(c<.7?1:d)', tone, e1, edge, H(.2, .9)), .85, .7); v.low('under', F('b*sn(a*.25)', tone, e1), .6, .8);
  // the seven, lower and softer, one pitch of its own, a blip and not a tone
  const g2 = F('(wrap(sn(floor(a*7)*.4127+b*2.3)*511.7)<.34?1:0)*(wrap(a*7)<.12?1:0)*c', seven, said, talk), e2 = F('t+(a-t)*(a>t?1200:260)/SR', g2); v.det('blip', F('b*(sn(a)+.4*sn(a*2.76))', O([640, H(-.4, .9)]) + '.phase', e2), .5, .9);
  // what carries them: the machine's own clock, thin and chopped, a little louder while it speaks
  v.det('carry', F('(sn(a)+sn(a*1.0137))*(b<.3?1:.1)*(.25+.75*c)', O([10400, H(-.4, .3)]) + '.phase', edge, e1), .7, 1); v.low('hum', F('(sn(a)+.6*sn(a*3)+.35*sn(a*5))*(.5+.5*b)', O(60) + '.phase', talk), 1, -.8);
  // a word that did not arrive, asked for again
  v.det('again', F('(wrap(a*9)<.5?1:-1)*(wrap(b*64)<.4?1:0)*c', edge, bar, v.when(.5, F('.02+.3*a*a', fault))), .5, .4);
});
let o = '(function (root) { const H = root.FallowFields = root.FallowFields || {};\n'; for (const q of [scan, beeps]) { const p = q.patch(), c = codeOf(p); fs.writeFileSync(path.join(path.dirname(out), q.name + '.marrow.json'), JSON.stringify(p)); o += `H[${JSON.stringify(q.name)}] = { knobs: ${JSON.stringify(c.knobs)}, held: 0, make(SR, SEED) {\n${c.code}\n} };\n`; console.log(q.name, p.nodes.length, 'parts', (c.code.length / 1024).toFixed(0) + ' KB'); } fs.writeFileSync(out, o + "})(typeof globalThis !== 'undefined' ? globalThis : self);\n");
