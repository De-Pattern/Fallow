// The feel of things under the hand. Whatever is pressed, turned, slid, taken hold of or shut says so here, and the engine makes it (tac1 in engine.js): an edge, a weight and a body a few
// thousandths of a second apart, by what the thing is made of. Machines tell it through their hands (onhands.js) or, where there are none (a phone), themselves.
import { post, A } from '../core/audio.js';
import { G, P } from './state.js';

const TA = { n: 0, last: null, on: true }, S = new Map(); let lastAt = 0, down = null;
const now = () => performance.now();
// where it is heard: at the hand, a forearm before the walker and below his eye; x: to the side, metres
const at = (x, y) => { const s = Math.sin(P.yaw), c = Math.cos(P.yaw), f = 0.5, e = P.y + 1.65 - 0.5 * (P.crouch || 0); return [P.x - s * f + c * (x || 0), e - 0.28 + (y || 0), P.z - c * f - s * (x || 0)]; };
function tac(g, k, o) { if (!A.ready || !TA.on) return; o = o || {}; const t = now(); if (g === 'detent' || g === 'slide') { if (t - lastAt < 22) return; } lastAt = t; TA.n++; TA.last = g + ' ' + k; post(Object.assign({ type: 'tac', g, k, p: o.at || at(o.x, o.y), vel: 0.7 }, o.vel !== undefined ? { vel: o.vel } : {}, o.o !== undefined ? { o: String(o.o) } : {}, o.run !== undefined ? { run: o.run } : {}, o.n ? { n: o.n } : {}, o.dir ? { dir: o.dir } : {}, o.blip !== undefined ? { blip: o.blip } : {}, o.hard !== undefined ? { hard: o.hard } : {}, o.end !== undefined ? { end: o.end } : {})); }
// one touch, as the hands are told of it. k: the stuff; kind: press, pad, turn, fader, pinch, type, flat, pen; x, y: where on the machine; m: as in onhands; s: how many of the machine's units a metre is
function felt(k, kind, x, y, m, s) { m = m || {}; s = s || 1; const slide = kind === 'fader', turn = kind === 'turn', id = k + kind + (turn ? Math.round(x / s * 60) + ',' + Math.round(y / s * 60) : slide ? 'f' : Math.round(x / s * 90) + ',' + Math.round(y / s * 90)), t = now(), o = { x: Math.max(-0.3, Math.min(0.3, x / s)), y: Math.max(-0.12, Math.min(0.12, y / s * 0.5)), o: id }; let q = S.get(k); const fresh = !q || q.id !== id || t - q.t > (m.lock ? 700 : 260) || q.up, held = q && !q.up && m.press && !m.hit && q.kk === kind && t - q.t < 260 && /^(pinch|flat|scoop|tip)$/.test(kind);   // carried along: taken hold of once, not again at every centimetre
  if (!q) { q = {}; S.set(k, q); }
  if (kind === 'pen' || kind === 'rest') return;
  if (turn) { const a = m.a || 0, N = 11; if (fresh) { Object.assign(q, { id, a, d: Math.round(a * N), sx: x, sy: y }); tac('grip', k, Object.assign(o, { vel: 0.5 })); } else { const d = Math.round(a * N), n = Math.abs(d - q.d); if (n) { if ((a >= 0.999 || a <= -0.999) && Math.abs(q.a) < 0.999) tac('stop', k, Object.assign(o, { vel: 0.55 })); else tac('detent', k, Object.assign(o, { run: (a + 1) / 2, n: Math.min(4, n), dir: d > q.d ? 1 : -1, vel: 0.62 }, d % 4 === 0 ? { blip: Math.round((a + 1) * 6) - 6 } : {})); q.d = d; } q.a = a; } }
  else if (slide) { if (fresh) { Object.assign(q, { id, sx: x, sy: y, d: 0 }); tac('grip', k, Object.assign(o, { vel: 0.45 })); } else { const v = Math.hypot(x - q.sx, y - q.sy) / s; if (v > 0.0007) { q.d += v; tac('slide', k, Object.assign(o, { vel: Math.min(1, 0.25 + v * 60) })); q.sx = x; q.sy = y; } } }
  else if (kind === 'type') { if (fresh || m.hit) tac('type', k, Object.assign(o, { vel: 0.6 })); q.id = id; }
  else if ((fresh && !held) || m.hit) { Object.assign(q, { id }); tac(/^(pinch|flat|scoop|tip)$/.test(kind) ? 'grip' : 'down', k, Object.assign(o, { vel: kind === 'pad' ? 0.75 : 0.62 })); if (kind === 'press' || kind === 'pad') down = { k, o, t }; if (m.hit && down) { const d = down; down = null; setTimeout(() => tac('up', d.k, Object.assign({}, d.o, { vel: 0.5 })), 70 + 40 * Math.random()); } }
  q.t = t; q.up = 0; q.kk = kind; }
// the hand lets go
function eased() { for (const q of S.values()) q.up = 1; if (!down) return; const d = down, w = Math.max(0, 45 - (now() - d.t)); down = null; setTimeout(() => tac('up', d.k, Object.assign({}, d.o, { vel: 0.55 })), w); }

// the pages of buttons (the menu, the bench's drawer, a tree's list): the same, softer. Out in the world a phone's buttons stay silent: what they do is heard
const side = e => (e.clientX / innerWidth - 0.5) * 0.4; let held = false;
addEventListener('pointerdown', e => { const b = e.target && e.target.closest && e.target.closest('button, .btn, summary, input[type=checkbox]'); if (!b || !G.panel && G.started) return; held = true; tac('down', 'bake', { x: side(e), vel: 0.42, o: (b.textContent || b.id || '').slice(0, 12) }); }, true);
addEventListener('pointerup', e => { if (held) { held = false; setTimeout(() => tac('up', 'bake', { x: side(e), vel: 0.36, o: 'b' }), 30); } eased(); }, true); addEventListener('pointercancel', () => { held = false; eased(); }, true);
addEventListener('input', e => { const i = e.target; if (!i || i.type !== 'range' || !G.panel) return; const u = (i.value - i.min) / ((i.max || 100) - i.min || 1); tac(u <= 0 || u >= 1 ? 'stop' : 'detent', 'bake', { run: u, vel: 0.45, o: i.id || i.title || 'r' }); }, true);

// what a thing in the world is to the touch: one of the engine's eight stuffs
const STUFF = { metal: 'steel', steel: 'steel', drum: 'steel', pipe: 'steel', iron: 'steel', brass: 'steel', copper: 'steel', lead: 'steel', bell: 'steel', tine: 'steel', chain: 'steel', sheetal: 'steel', corrugated: 'steel', wire: 'steel', spring: 'steel', cable: 'rubber', rubber: 'rubber', glass: 'glass', plateglass: 'glass', neon: 'glass', ice: 'glass', crystal: 'glass', stone: 'stone', slate: 'stone', brick: 'stone', concrete: 'stone', tile: 'stone', clay: 'stone', bone: 'stone', shell: 'stone', skin: 'skin', flesh: 'skin', sinew: 'skin', bladder: 'skin', earth: 'skin', hplastic: 'plastic', plastic: 'plastic', acrylic: 'plastic', vinyl: 'plastic', cardboard: 'skin' }, stuff = o => STUFF[o && (o.mat || (o.d && o.d.mat))] || 'wood', here = o => o && o.pos ? [o.pos.x, o.pos.y, o.pos.z] : undefined;
// a blow's own contact, under what the thing sings; and taking up, putting down, working a switch
const contact = (o, v) => { if (!o || o.water || !here(o)) return; tac('contact', stuff(o), { at: here(o), vel: 0.16 + 0.3 * Math.min(1, v), hard: 0.4 + 0.5 * Math.min(1, v), o: o.id }); }, used = o => { if (!o || o.water) return; tac(/switch|breaker|lever|power|valve|generator|lamp|heater|door|gate|hatch|lid|drawer|cabinet/.test(o.name || '') ? 'latch' : 'grip', stuff(o), { at: here(o), vel: 0.5, o: o.id }); };

G.tac = tac; G.tacUp = o => tac('grip', stuff(o), { vel: 0.6 }); G.tacDown = (o, thrown) => tac(thrown ? 'slide' : 'up', stuff(o), { vel: 0.4 }); G.tacUsed = used; G.feel = TA;
export { tac, felt, eased, contact, TA as TACTILE };
