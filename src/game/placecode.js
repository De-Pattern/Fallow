// The place code: one short way of writing where somebody stands, for every part of the country. A letter for the area, x and z, then what is only written when it is so: +8.5 the height over the
// ground (upstairs, on a roof, in the tower), ~ under water, and last the way he faces in degrees from north. "M 46 -100 210", "Q -31 912 +6.4 90".
//   M the mainland   Q the Quiet   P the Pale   C the cave under the hole   H inside the house in the woods   K the cave in the Quiet
// C, H and K are measured from the way in, in tenths of a metre, since they are narrow. The watch, the names of pictures and films, the mark in a picture's corner and the log all write this and read it.
import { groundH, region, NORTH } from '../world/land.js';
import { G, P } from './state.js';

// how each closed place is got into and what its numbers are measured from; the parts of the game that own them put them here (main.js): { at: [x, z], in(x, z), out() }
const WAYS = {}, INNER = 'CHKR', HIGH = 0.6, r1 = v => Math.round(v * 10) / 10 || 0, r0 = v => Math.round(v) || 0;
const heading = yaw => ((Math.round(-yaw * 180 / Math.PI) % 360) + 360) % 360;
const area = () => G.burrow ? 'R' : G.below ? 'C' : G.inWoods ? 'H' : G.isleCave ? 'K' : P.z < -700 ? 'P' : P.z > 500 ? 'Q' : 'M';
function here() { const a = area(), w = WAYS[a], m = { a, x: w ? r1(P.x - w.at[0]) : r0(P.x), z: w ? r1(P.z - w.at[1]) : r0(P.z), h: heading(P.yaw) }; if (!w) { const y = P.y - groundH(P.x, P.z); if (y > HIGH && y < 60 && !G.afloat && !(G.wading > 0)) m.y = r1(y); } if (G.under || (G.sinkD || 0) > 0.4) m.u = 1; return m; }
const code = m => (m.a ? m.a + ' ' : '') + (INNER.includes(m.a || '-') ? r1(m.x) + ' ' + r1(m.z) : r0(m.x) + ' ' + r0(m.z)) + (m.y ? ' +' + r1(m.y) : '') + (m.u ? ' ~' : '') + (m.h === undefined ? '' : ' ' + m.h);
// a place can be gone to wherever there is ground to stand on
const dryAt = (x, z) => Math.abs(x) <= 1300 && z >= -1300 && z <= 2300 && region(x, z) !== 'sea', inPale = (x, z) => Math.hypot(x - NORTH.x, z - NORTH.z) < NORTH.r - 8;
// Read out of whatever it was pasted in. A letter by itself with numbers after it begins a code (so the name of a picture, with its date in front, can be pasted whole); a letter after the numbers will do
// too; with no letter it is x and z, as it always was. Nothing that cannot be stood on is given back.
function parse(s) { let t = String(s || '').replace(/[−–]/g, '-').replace(/\.(png|jpe?g|mp4|webm)\b.*$/i, ''), a; const q = /(?:^|[^A-Za-z])([MQPCHKR])(?=\s*-?\d)/i.exec(t); if (q && t.slice(q.index + q[0].length).match(/-?\d+(?:\.\d+)?/g).length > 1) { a = q[1].toUpperCase(); t = t.slice(q.index + q[0].length); } else { const e = /\d\s*([MQPCHKR])(?![A-Za-z])/i.exec(t); if (e) a = e[1].toUpperCase(); }
  let y; t = t.replace(/\+\s*(\d+(?:\.\d+)?)/, (m, v) => { y = +v; return ' '; }); const n = t.match(/-?\d+(?:\.\d+)?/g); if (!n || n.length < 2) return null; const x = +n[0], z = +n[1], m = { x, z, h: n.length > 2 ? ((+n[2] % 360) + 360) % 360 : undefined };
  if (a) m.a = a; if (y > HIGH && y < 60 && !INNER.includes(a || '-')) m.y = y; if (/~/.test(t)) m.u = 1;
  if (a && INNER.includes(a)) return WAYS[a] && Math.abs(x) < 80 && Math.abs(z) < 120 ? m : null; if (a === 'P') return inPale(x, z) ? m : null; if (!dryAt(x, z) || (a === 'Q' && z < 500) || (a === 'M' && z > 500)) return null; return m; }
// out of whichever closed place he is in, and into the one that is asked for. false: it is not one of those
function leaveInner() { const w = WAYS[area()]; if (w) w.out(); if (G.aloft && WAYS.tower) WAYS.tower.out(); }
function enterInner(m) { const w = m.a && WAYS[m.a]; if (!w) return false; w.in(w.at[0] + m.x, w.at[1] + m.z); return true; }
export { WAYS, here, code, parse, dryAt, heading, area, leaveInner, enterInner };
