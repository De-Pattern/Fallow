// What is heard in the Numb. Every sound of it is a voice made for it (src/numbvoices.js, played by the third engine's 'heart'), and none of them goes on: the wind comes and goes with the gusts the seam makes
// (index.js: NB.wind), branches give way under their snow when the wind leans on them or for no reason, a step is one step. For the other files here:
//   say(name, h, at, v, p, o)   one sound: name is its own (the same name again is the same thing sounding again), h which voice, at [x, y, z] in the world, v how hard 0..1, p its hands 0..1, o { rf, g, rate, half }
//   hold(name, h, at, p, o)     one that is worked by its hands (wind, the loom); set(name, p, g) moves them; let(name) lets it go
import { post, A } from '../core/audio.js';
import { G, P } from '../game/state.js';
import { NB, TREES, NUMB, numbH, wayD } from './index.js';
import { clamp, lerp } from '../core/util.js';
const ON = new Map(), id = n => 'numb:' + n;
function say(name, h, at, v, p = {}, o = {}) { if (!A.ready || !(v > 0)) return; const was = ON.get(name); ON.set(name, { h, t: performance.now(), one: 1 });
  post({ type: 'cold', op: 'on', id: id(name), kind: 'heart', sharp: 1, pos: at, rf: o.rf || 6, pw: o.pw || 1.5, g: o.g === undefined ? 1 : o.g, p: Object.assign(was && was.h === h ? {} : { h, one: 1, half: o.half === undefined ? 1 : o.half }, { at, reach: o.far || 400, rate: o.rate || 1 }, p) }); post({ type: 'cold', op: 'hit', id: id(name), p: { v: clamp(v, 0.02, 1) } }); }
function hold(name, h, at, p = {}, o = {}) { if (!A.ready) return; ON.set(name, { h, t: performance.now() }); post({ type: 'cold', op: 'on', id: id(name), kind: 'heart', pos: at, rf: o.rf || 6, pw: o.pw || 1.5, g: o.g === undefined ? 1 : o.g, p: Object.assign({ h, half: o.half === undefined ? 1 : o.half, at, reach: o.far || 60 }, o.hear ? { hear: 'cold:' + id(o.hear) } : {}, p) }); }
const set = (name, p, g, at) => { if (ON.has(name)) post({ type: 'cold', op: 'set', id: id(name), ...(g === undefined ? {} : { g }), ...(at ? { pos: at } : {}), p: at ? Object.assign({ at }, p) : p }); };
function let_(name) { if (ON.delete(name)) { post({ type: 'cold', op: 'off', id: id(name), t: 0.6 }); setTimeout(() => { if (!ON.has(name)) post({ type: 'cold', op: 'kill', id: id(name) }); }, 900); } }

// the wind is heard from two places that wander round him, one to each side of where it comes from, some way up; the branches from the trees there are
const AIR = { wind: 0, crack: 9, n: 0, steps: 0, last: 0 }, RND = (a, b) => a + (b - a) * Math.random();
const about = (r0, r1, up) => { const a = Math.random() * 7, r = RND(r0, r1); return [P.x + Math.cos(a) * r, P.y + up, P.z + Math.sin(a) * r]; };
function branch(near) { const L = TREES.filter(t => { const d = Math.hypot(t.x + NUMB.x - P.x, t.z + NUMB.z - P.z); return d > (near ? 7 : 16) && d < (near ? 20 : 55); }); if (!L.length) return; const t = L[Math.random() * L.length | 0], d = Math.hypot(t.x + NUMB.x - P.x, t.z + NUMB.z - P.z), x = t.x + NUMB.x, z = t.z + NUMB.z; AIR.n = (AIR.n + 1) % 3; AIR.at = [x, z];
  say('branch' + AIR.n, 'crack', [x, numbH(x, z) + RND(3, 9), z], RND(0.45, 1), { size: t.big ? RND(0.35, 1) : RND(0, 0.5), snow: RND(0.1, 1), wet: RND(0, 0.7), far: clamp((d - 8) / 45, 0, 0.9) }, { rf: 11, g: 0.9, rate: RND(0.75, 1.2) }); }
// a voice that has been struck and has rung out is put away: kept, it costs as much as one that sounds
const LIFE = { tread: 2.5, crack: 7, listen: 6, beater: 7, rub: 8, snarl: 12, bird: 16, siren: 32, howl: 15 }; let tidy = 0;
function frame(dt) { if (!A.ready) return; if ((tidy -= dt) < 0) { tidy = 0.5; const now = performance.now(); for (const [n, e] of [...ON]) if (e.one && now - e.t > 1000 * (LIFE[e.h] || 20)) let_(n); } const w = NB.wind, k = clamp((w - 0.06) / 0.85, 0, 1);
  if (k > 0.01 && !ON.has('windA')) { AIR.a = RND(0, 6.3); for (const [n, s] of [['windA', 1], ['windB', -1]]) hold(n, 'gust', [P.x, P.y + 5, P.z], { d: Math.random(), open: Math.random() }, { rf: 14, pw: 1, g: 0.85 }); AIR.still = 0; }
  if (ON.has('windA')) { AIR.t = (AIR.t || 0) - dt; if (AIR.t < 0) { AIR.t = 0.08; AIR.a += 0.004; for (const [n, s] of [['windA', 1], ['windB', -1]]) { const a = AIR.a + s * 1.15; set(n, { wind: s > 0 ? k : k * 0.86 }, undefined, [P.x + Math.cos(a) * 9, P.y + 6, P.z + Math.sin(a) * 9]); } } AIR.still = k > 0.01 ? 0 : AIR.still + dt; if (AIR.still > 4) { let_('windA'); let_('windB'); } }
  AIR.crack -= dt * (1 + 5 * k); if (AIR.crack < 0) { branch(Math.random() < 0.35); AIR.crack = Math.random() < 0.18 ? RND(1.5, 4) : RND(20, 70); } }
// one step, one sound; running they are lighter, not more of the same (main.js asks here first)
function step(side, sp, crouch) { const run = sp > 5, x = P.x + Math.cos(P.yaw) * 0.13 * side, z = P.z - Math.sin(P.yaw) * 0.13 * side, moss = clamp((wayD(P.x - NUMB.x, P.z - NUMB.z) - 1.2) / 3, 0, 1) * 0.7; AIR.steps++; AIR.last = performance.now(); say('step' + (AIR.steps % 2), 'tread', [x, P.y - 0.05, z], (run ? 0.26 : crouch ? 0.2 : 0.46) * RND(0.82, 1.12), { weight: RND(0.25, 0.6), crust: RND(0.15, 0.75) * (1 - 0.6 * moss), moss, wet: RND(0.05, 0.5) }, { rf: 2.2, g: run ? 0.25 : 0.55, rate: (run ? 1.22 : 1) * RND(0.92, 1.09), half: 0 }); return true; }
// the voices are run warm in silence while the wood is being made, those heard first before the others (heartkind.js)
const WARM = ['gust', 'tread', 'crack', 'howl', 'bird', 'snarl', 'siren', 'loom', 'cloth', 'beater', 'listen', 'rub']; let warmed = 0;
function warm() { if (warmed || !A.ready) return; warmed = 1; post({ type: 'cold', op: 'on', id: id('warm'), kind: 'heartwarm', pos: [P.x, P.y, P.z], g: 0, p: { list: WARM } }); setTimeout(() => post({ type: 'cold', op: 'off', id: id('warm'), t: 0.1 }), 1000 * 15 * WARM.length); }
NB.step = step; NB.warm = warm; NB.hooks.push({ make: warm, frame, leave() { for (const n of [...ON.keys()]) let_(n); } });
void G; void lerp; void about;
export { say, hold, set, let_, AIR, branch };
