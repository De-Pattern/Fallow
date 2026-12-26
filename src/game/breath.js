// Blowing. What a breath does depends on what it meets: across the mouth of a bottle or down a bone it is a note, and blown hard it jumps to the next one up;
// into a barrel or a drum it is a dark roar; on a sheet it flaps; along a wire it whistles thinly and climbs; in a shell or a horn the lips buzz; a kettle's spout
// whistles; a reed squeals. The thing's own stuff colours it (glass is clean, wood and rubber breathy, metal rings along). No two breaths are alike: each has its
// own strength, its own first puff and its own small drift in pitch, it is never quite steady, and it runs out. The wheel, while blowing, is softer and harder;
// Shift is as hard as you can; a breath taken straight after another starts with the tongue.
import { clamp, rr } from '../core/util.js';
import { post, A } from '../core/audio.js';
import { G, keys, rel } from './state.js';
import { sd, touch } from './hands.js';
import { objs, onAdd } from '../world/things.js';

const BR = { o: null, key: null, s: 0.6, t: 0, lung: 7, gain: 1, det: 1, tng: 0, endT: 0, walk: 0, cur: 0, n: 0, last: null, cls: null };
// how much of the breath itself is heard through each stuff, and how much of the thing's own body
const STUFF = { glass: [0.55, 0.22], clay: [0.9, 0.4], bone: [1, 0.35], antler: [1, 0.35], metal: [0.7, 0.5], iron: [0.7, 0.5], pipe: [0.65, 0.55], copper: [0.7, 0.5], brass: [0.6, 0.5], wood: [1.25, 0.45], hollow: [1.3, 0.5], deadwood: [1.3, 0.45], plank: [1.2, 0.45], rubber: [1.2, 0.2], concrete: [1.35, 0.5], plastic: [1.05, 0.3], reed: [1.15, 0.3], shell: [0.8, 0.4], horn: [0.9, 0.4], drum: [1, 0.55] };
const HORN = /^(horn|antler|shell)$/, WIRE = /^(wire|cable|fence|sinew|gut|spring|tendon|hair)$/, THIN = /^(plastic|corrugated|cardboard|leaves|cloth|skin|bladder)$/;
const BEAST = /\b(deer|fawn|hare|rabbit|buck|doe|calf|cow|cattle|bull|dog|heron|crow|owl|bird|wader|frog|glider)\b/, BIRD = /\b(bird|wader|heron|crow|owl)\b/, VES = /bottle|jug|jar|\bpot\b|gourd|\bcan\b|skull|demijohn|cloche|bucket|bulb|glass$/, BIG = /barrel|culvert|drum|dustbin|washing machine|hollow|tank|tyre|wheel rim|boat|bell|bath/, SHEET = /sheet|plate|sign|leaf|leaves|cloth|paper|card|polystyrene|pane|slate$/, TUBE = /pipe|bone|hose|quill|post|standard|straw|tube/;
// what kind of breath a thing takes: [kind, word for the prompt]
function kindOf(o) {
  const m = (o.d && o.d.mat) || o.mat || '', n = o.name || '', role = o.take && o.take.role;
  if (HORN.test(m) || /shell|horn|conch/.test(n)) return ['lips', 'buzz your lips in it'];
  if (BEAST.test(n) && !/skull|bone|hide|skin|carcass|dead/.test(n)) return ['sheet', BIRD.test(n) ? 'brush its feathers' : 'brush its coat'];
  if (/kettle/.test(n)) return ['spout', 'blow down the spout'];
  if (n === 'reed' || /^(a )?reed$|quill/.test(n)) return ['reed', 'blow through it'];
  if (BIG.test(n)) return ['roar', 'blow into it'];
  if (o.vessel || role === 'vessel' || VES.test(n)) return ['jet', 'blow across its mouth'];
  if (role === 'tube' || TUBE.test(n)) return ['pipe', 'blow down it'];
  if (WIRE.test(m)) return ['wire', 'blow along it'];
  if (role === 'plate' || role === 'membrane' || THIN.test(m) || SHEET.test(n)) return ['sheet', 'blow on it'];
  return ['jet', 'blow'];
}
// things that were never offered to the breath and take it well
const more = o => { if (!o || !o.d || !o.verbs || o.verbs.includes('w') || o.water || o.knob || o.jack || o.deck || o.being || o.fol || o.tree || o.inst || o.web || o.pipe || o.alive) return; const k = kindOf(o)[0], n = o.name || ''; if (k === 'lips' || k === 'wire' || (k === 'sheet' && (THIN.test(o.d.mat) || /sheet|plate|sign/.test(n))) || (k === 'roar' && BIG.test(n)) || (k === 'jet' && VES.test(n))) { o.verbs += 'w'; o.solid = 1; } };
for (const o of objs) more(o); onAdd.push(o => setTimeout(() => more(o), 0));
// what the engine is told, for this thing and this much breath
function defOf(o, k, s) {
  const mat = (o.d && o.d.mat) || o.mat || 'wood', st = STUFF[mat] || [1, 0.35], size = o.size || (o.d && o.d.size) || 1, at = rel(o.pos), fill = o.fill || 0;
  if (k === 'sheet') return [20, Object.assign(sd(o), { bk: 2, bs: s, bn: st[0], retune: 1 })];
  if (k === 'wire') return [20, Object.assign(sd(o), { bk: 3, bs: s, bn: st[0] * 0.6, retune: 1 })];
  const d = Object.assign({ body: mat, bsize: size, bmix: st[1], bn: st[0], bs: s, retune: 1, m: o.d && o.d.m, sid: o.d && o.d.sid, fill }, at);
  if (k === 'roar') return [20, Object.assign(d, { mat: 'airc', size: size * 1.7, bk: 1, bmix: Math.min(0.65, st[1] + 0.15), tune: 1 + fill * 0.8 })];
  if (k === 'spout') return [20, Object.assign(d, { mat: 'airc', size: size * 0.9, bk: 4, tune: BR.det })];
  if (k === 'lips') return [19, Object.assign(d, { mat: 'air', size: size * 1.4, lip: Math.min(4, Math.floor(s * 5)) }), 0.8];
  if (k === 'reed') return [18, Object.assign(d, { mat: 'airc', size: size * 0.8, lip: s > 0.9 ? 1 : 0 }), clamp(s, 0.2, 1)];
  // a jet goes a little sharp as it is blown harder, as a flute does
  const sharp = BR.det * (1 + 0.022 * (s - 0.6));
  if (k === 'pipe') return [20, Object.assign(d, { mat: 'air', size: size * 1.1, bk: 0, tune: sharp })];
  return [20, Object.assign(d, { mat: 'airc', size: size * 0.9, bk: 0, tune: sharp * (1 + fill * 1.6) })];
}
// a key held while something is being blown says what note it is (keys.js asks G.sustain before it strikes anything)
{ const chain = G.sustain, chainOff = G.sustainOff; G.sustain = (semi, vel) => { if (G.noKeyPitch || !BR.o) return chain ? chain(semi, vel) : false; if (semi !== undefined) BR.keyR = Math.pow(2, semi / 12); return true; }; G.sustainOff = semi => { if (chainOff) chainOff(semi); BR.keyR = semi === null || semi === undefined ? 1 : Math.pow(2, semi / 12); }; }
function stop() { if (!BR.o) return; post({ type: 'sus', key: BR.key, d: { mat: 'air' }, kind: BR.kind || 20, amt: 0 }); BR.o = null; BR.endT = performance.now(); BR.cur = 0; }
// every frame: o is what is being blown at, or null
function blow(o, dt) {
  if (o !== BR.o) { stop(); if (!o) return; BR.o = o; BR.key = o.id + 'w'; BR.t = 0; BR.gain = rr(0.84, 1.16); BR.det = Math.pow(2, rr(-9, 9) / 1200); BR.tng = performance.now() - BR.endT < 380 ? 1 : 0; BR.cls = kindOf(o)[0]; BR.walk = 0; BR.lung = rr(6, 9); BR.n++; A.hark(o.name); }
  if (!o) return; BR.t += dt; if (G.keysMode && BR.t > BR.lung / (0.45 + (keys.ShiftLeft ? 1 : BR.s)) + 0.9) { BR.t = 0; BR.tng = 0; BR.lung = rr(6, 9); BR.gain = rr(0.9, 1.1); BR.again = (BR.again || 0) + 1; }   /* while the keys are an instrument the player breathes in and goes on, as long as the key is held */ BR.walk += (rr(-1, 1) - BR.walk) * Math.min(1, dt * 1.6); const want = keys.ShiftLeft ? 1 : BR.s, len = BR.lung / (0.45 + want), out = BR.t < len ? 1 : Math.max(0, 1 - (BR.t - len) / 1.6);
  const s = clamp(want * BR.gain * (1 + 0.14 * BR.walk) * out, 0, 1); BR.cur = s; const [kind, d, amt] = defOf(o, BR.cls, s); BR.kind = kind; d.tng = BR.tng; BR.last = [BR.cls, kind, +s.toFixed(3), d.bk];
  if (s < 0.02) { post({ type: 'sus', key: BR.key, d: { mat: 'air' }, kind, amt: 0 }); return; } post({ type: 'sus', key: BR.key, d: BR.keyR && BR.keyR !== 1 ? Object.assign({}, d, { tune: (d.tune || 1) * BR.keyR }) : d, kind, amt: amt === undefined ? 1 : amt }); touch(BR.key, o);
}
// the wheel, while blowing at a thing in the world
addEventListener('wheel', e => { if (!BR.o || G.panel) return; BR.s = clamp(BR.s - Math.sign(e.deltaY) * 0.08, 0.12, 1); e.stopImmediatePropagation(); }, { capture: true, passive: true });
const word = o => '[hold B] ' + (o.blowWord || kindOf(o)[1]), line = () => BR.o ? 'breath ' + BR.cur.toFixed(2).padStart(5) + '   wheel: softer, harder   Shift: hard' + (BR.cur < 0.03 && BR.t > 2 ? '   out of breath' : '') : '';
export { BR as BREATH, kindOf, defOf, blow, word as breathWord, line as breathLine };
