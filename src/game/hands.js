import { rr } from '../core/util.js';
import { scene } from '../world/gfx.js';
import { removeObj } from '../world/things.js';
import { refreshEngineInsts } from './build.js';
import { wt } from './weather.js';
import { G, bag, carried, touched, say, rel, hasStick } from './state.js';
import { post, A } from '../core/audio.js';
function sd(o, extra) { const d = Object.assign({}, o.d, rel(o.pos), extra || {}); if (o.fill) d.tune = (d.tune || 1) / (1 + o.fill * 0.55); return d; }
function blowDef(o) { const tube = o.vessel || (o.take && o.take.role === 'vessel') ? 0 : 1; return Object.assign({ mat: tube ? 'air' : 'airc', size: tube ? o.size * 1.1 : o.size * 0.9, tune: tube ? 1 : 1 + (o.fill || 0) * 1.6, body: o.mat, bsize: o.size, bmix: 0.35 }, rel(o.pos)); }
const touch = (key, o) => touched.set(key, { o, t: performance.now() });

function strikeObj(o, vel) { if (o.inst) return playInst(o.inst, vel); A.hark(o.name); const hard = G.tool === 1 && G.mallet ? G.mallet.hard : G.tool === 1 && hasStick() ? 0.88 : o.verbs.includes('p') && G.tool === 0 ? 0.8 : 0.42; post({ type: 'strike', key: o.id, d: sd(o), vel: vel || rr(0.55, 0.9), hard }); touch(o.id, o);
  if (o.rail && G.railHit) G.railHit(o, vel || 0.7); if (o.wx) turnWeather(o.wx); if (o.water) { for (let i = 0; i < 6; i++) post({ type: 'bubble', f: rr(200, 900), a: rr(0.05, 0.16), p: [o.pos.x + rr(-1, 1), o.pos.y, o.pos.z + rr(-1, 1)] }); }
  if (o.alive) { const r = rel(o.pos); post({ type: 'creature', dur: rr(1.4, 2.6), f0: o.mat === 'chitin' ? rr(150, 240) : 120, f1: o.mat === 'chitin' ? rr(90, 300) : 60, sub: 0.7, br: 0.25, va: [rr(300, 700), rr(900, 1600), 2600], vb: [rr(250, 500), rr(1800, 2400), 3100], vib: 0.04, jit: 0.05, pan: r.pan, dist: r.dist, p: r.p, gain: 0.5 }); } }
function playInst(I, vel) { A.hark(I.name); if (I.rig) return G.rigPlay(I, vel); const r = rel(I.o.pos); I.d.pan = r.pan; I.d.dist = r.dist; I.d.p = r.p; post({ type: 'inst', id: I.id, d: I.d }); if (I.d.exc === 'drone') { post({ type: 'lyra', touch: (Math.random() * G.dbox.voices.length) | 0 }); return; } post({ type: 'play', id: I.id, vel: vel || rr(0.6, 0.95), pm: 1 }); }
function turnWeather(k) { if (k === 'rain') { wt.rain = wt.rain > 0.8 ? 0 : wt.rain + 0.5; wt.cloud = 0.45 + wt.rain * 0.5; say(wt.rain === 0 ? 'The rain thins out.' : wt.rain > 0.8 ? 'The sky opens.' : 'Rain.'); } else if (k === 'wind') { wt.wind = wt.wind > 0.8 ? 0.05 : wt.wind + 0.45; say(wt.wind < 0.1 ? 'The air goes still.' : 'Wind comes over the hill.'); } else { wt.cold = wt.cold ? 0 : 1; if (wt.cold && wt.rain < 0.3) wt.rain = 0.5; say(wt.cold ? 'It turns cold. The rain is snow now.' : 'The cold lifts.'); } G.wxT = rr(240, 420); }
function give(p) { const n = p.many || 1; for (let i = 0; i < n; i++) bag.push(Object.assign({}, p, { many: 0, uid: Math.random().toString(36).slice(2, 8) })); }
function takeObj(o) { if (o.water) { const v = bag.find(p => p.role === 'vessel'); if (!v) return say('Nothing to fill.'); v.fill = v.fill >= 0.9 ? 0 : (v.fill || 0) + 1 / 3; postEvent('pour', { f: 300 + 900 * v.fill, pan: 0, dist: 0.5 }); return say(v.fill ? v.name + ': ' + ['', 'a third full', 'two thirds full', 'full'][Math.round(v.fill * 3)] : v.name + ' emptied'); }
  if (o.tear) { if (!o.tears) return say('Nothing left on it.'); const r = rel(o.pos); postEvent('tear', r); if (o.alive) post({ type: 'creature', dur: 2.4, f0: 310, f1: 110, sub: 0.8, br: 0.4, va: [800, 1500, 2900], vb: [350, 900, 2300], jit: 0.08, vib: 0.06, pan: r.pan, dist: r.dist, p: r.p, gain: 0.8 }); o.tn = o.tn || 0; const p = o.tear[o.tn++ % o.tear.length]; o.tears--; give(p); return say('You pull ' + p.name + ' free.' + (p.many ? ' (' + p.many + ')' : '')); }
  if (o.inst && o.inst.rig) return; if (o.inst) { const I = o.inst; if (I.slot) { I.slot.inst = null; I.slot = null; } scene.remove(I.g); removeObj(o); carried.push(I); refreshEngineInsts(); return say('Picked up the ' + I.name + '.'); }
  if (!o.take) return say('It will not come away.'); give(o.take); say('Taken: ' + o.take.name + (o.take.many ? ' ×' + o.take.many : '')); postEvent('twig', rel(o.pos));
  if (o.name === 'pallet' || o.name === 'spool of wire' || o.name === 'wardrobe' || o.name === 'hanging sheet steel' || o.name === 'dish') { o.take = null; return; } removeObj(o); if (o.vanish && o.mesh) o.mesh.visible = false; }
const postEvent = (t, r, x) => post(Object.assign({}, x || {}, r || {}, { type: 'event', ev: t }));

export { sd, blowDef, touch, strikeObj, playInst, turnWeather, give, takeObj, postEvent };
