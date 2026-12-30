// Things that learn. A handful in the whole country, nowhere told: the bones against the trunk, one oil drum of the four, the piano in the town, a trolley, a fridge. Blows on one of them are a rhythm to it.
// It waits about as long as the longest gap, then plays it back nearly right; heard again it is nearer; each night one thing in it changes (the arithmetic: seqcore.js, learner). Nothing of it is a recording:
// it strikes itself, at the exact sample, and is seen to. Unasked it plays only when somebody is near, seldom, and never while something is being recorded or played.
import { clamp } from '../core/util.js';
import { A, post } from '../core/audio.js';
import { objs, onAdd } from '../world/things.js';
import { G, P } from './state.js';
import { sd } from './hands.js';
import { recording } from './recorder.js';
import { learner, learn, recall, nights } from './seqcore.js';

const WHO = [['bones', /^bones against a trunk$/, 0], ['drum', /^oil drum$/, 2], ['piano', /^the piano$/, 0], ['trolley', /^(a|shopping) trolley$/, 1], ['fridge', /^the fridge$/, 1]];
const LR = { L: {}, o: {}, asked: 0, unasked: 0 }, seen = {}; const blockOf = i => 41017 + i * 7919;
function meet(o) { WHO.forEach(([k, re, nth], i) => { if (!re.test(o.name || '') || !o.pos) return; if (LR.o[k] && objs.includes(LR.o[k])) return; const n = seen[k] = (seen[k] === undefined ? -1 : seen[k]) + 1; if (n !== nth && !(LR.at && LR.at[k] && Math.hypot(LR.at[k][0] - o.pos.x, LR.at[k][1] - o.pos.z) < 0.5)) return; LR.o[k] = o; LR.at = LR.at || {}; LR.at[k] = [o.pos.x, o.pos.z]; if (!LR.L[k]) LR.L[k] = learner(blockOf(i)); }); }
for (const o of objs) meet(o); if (onAdd && onAdd.push) onAdd.push(meet);
const cur = { k: null, b: [], last: 0, end: 0 }, now = () => A.ac ? A.ac.currentTime : performance.now() / 1000, keyOf = o => { for (const k in LR.o) if (LR.o[k] === o) return k; return null; };
G.learnFn = (o, v, hard, d) => { const t = now(), k = keyOf(o); cur.any = t; if (!k) return; if (cur.k !== k) { cur.k = k; cur.b = []; } if (t < cur.end) stopPlay(); cur.b.push([t, v, d && d.edge !== undefined ? d.edge : d && d.u !== undefined ? d.u : 0.5, hard]); if (cur.b.length > 12) cur.b.shift(); cur.last = t; };
// played by itself, blow by blow; a blow of the walker's in the middle stops it, as somebody interrupted would
let line = null; const stopPlay = () => { line = null; cur.end = 0; };
function play(k, ask) { const o = LR.o[k], L = LR.L[k], q = recall(L, ask); if (!o || !q.length) return; const t0 = now() + 0.12; line = { k, o, q: q.map(b => [t0 + b[0], b[1], b[2]]), i: 0 }; cur.end = t0 + q[q.length - 1][0] + 0.6; }
function updateLearn(dt) { if (!A.ac || !G.started) return; const t = now(); if (line) { while (line && line.i < line.q.length && line.q[line.i][0] < t + 0.12) { const [bt, v, u] = line.q[line.i++], o = line.o, d = sd(o); if (d.edge !== undefined) d.edge = u; post({ type: 'at', t: Math.max(bt, t + 0.005), m: { type: 'strike', key: o.id, d, vel: clamp(v * 0.8, 0.08, 1), hard: 0.35 + 0.3 * v } }); setTimeout(() => { if (G.kickFn && objs.includes(o)) G.kickFn(o, 0.25 * v); }, Math.max(0, (bt - t) * 1000)); LR.blows = (LR.blows || 0) + 1; } if (line && line.i >= line.q.length && t > cur.end) line = null; return; }
  if (cur.k && cur.b.length) { let g = 0; for (let i = 1; i < cur.b.length; i++) g = Math.max(g, cur.b[i][0] - cur.b[i - 1][0]); if (t - cur.last > clamp(g * 1.15 + 0.25, 0.8, 2.6)) { const k = cur.k, b = cur.b; cur.k = null; cur.b = []; if (learn(LR.L[k], b, G.day || 1)) { LR.asked++; play(k, true); } } return; }
  if ((LR.tick = (LR.tick || 0) + dt) < 0.5) return; LR.tick = 0; for (const k in LR.o) { const o = LR.o[k], L = LR.L[k]; if (!L.b.length || !objs.includes(o)) continue; const d = Math.hypot(P.x - o.pos.x, P.z - o.pos.z); if (d > 22) { L.near = 0; continue; }
    // the nights since, worked out when somebody comes; one that lives within hearing has its say in it
    if ((G.day || 1) > L.day) { let other = null; for (const j in LR.o) if (j !== k && LR.L[j].b.length && Math.hypot(LR.o[j].pos.x - o.pos.x, LR.o[j].pos.z - o.pos.z) < 60) other = LR.L[j]; nights(L, G.day || 1, other); }
    if (!L.near) { L.near = t + 9 + 20 * Math.random(); continue; } if (t > L.near && d < 14 && d > 1.6 && !recording() && t - (cur.any || -99) > 25 && !G.panel) { L.near = t + 75 + 140 * Math.random(); LR.unasked++; play(k, false); return; } } }
const learnPlain = () => ({ at: LR.at, L: Object.fromEntries(Object.entries(LR.L).filter(([, L]) => L.b.length).map(([k, L]) => [k, { s: L.s, b: L.b.map(q => q.map(v => +v.toFixed(3))), e: +L.e.toFixed(3), day: L.day, n: L.n }])) });
function restoreLearn(s) { if (!s || !s.L) return; if (s.at) { LR.at = Object.assign({}, s.at, LR.at); } for (const k in s.L) if (WHO.some(w => w[0] === k) && Array.isArray(s.L[k].b)) LR.L[k] = Object.assign(learner(1), s.L[k]); }
export { LR as LEARN, updateLearn, learnPlain, restoreLearn };
