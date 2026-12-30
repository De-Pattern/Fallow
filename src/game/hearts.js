// Hearts: voices made in Marrow, living inside things. The sound is in src/hearts.js (written by tools/hearts/make.mjs, never by hand) and src/heartkind.js (how the third engine runs one);
// this is the page's side. A thing is given a heart and a function that says, ten times a second, where its hands stand (0 to 1). Only what has changed is sent. The walker never sees a knob: he sees the wheel slow.
//   giveHeart(o, { h: 'pump', far: 26, g: 1, on: () => running, hands: dt => ({ speed, water, jam }) })
// It speaks from the very middle of the thing, so a cable clipped to the thing carries it (matter.js, Lead), and the recorder, the walls and the two microphones hear it like anything else.
import { A, post } from '../core/audio.js';
import { G, P } from './state.js';
import { Q } from '../core/quality.js';

const HT = { list: [], t: 0, sent: 0, cap: 6 };
function giveHeart(o, c) { const e = { o, c, id: 'heart:' + o.id + (c.sfx || ''), up: 0, was: {}, now: {} }; HT.list.push(e); if (!c.sfx) o.heart = e; return e; }
function takeHeart(o, which) { const e = which || o.heart; if (!e) return null; if (e.up) post({ type: 'cold', op: 'off', id: e.id, t: 0.6 }); HT.list = HT.list.filter(q => q !== e); if (o.heart === e) o.heart = null; return e; }
const jolt = (o, v) => { const e = o.heart; if (e) e.jolt = Math.min(1, Math.max(e.jolt || 0, v)); };
// how strongly a thing's heart is going, 0 to about 1, out of its own sound. For whatever moves with it
const pulse = o => { const e = o && (o.up !== undefined && o.c ? o : o.heart), L = A.viz && A.viz.ht; if (!e || !e.up || !L) return 0; for (const [id, v] of L) if (id === e.id) return Math.min(1.2, v * 9); return 0; };
function tick(dt) {
  if (!A.ready) return; HT.t += dt; if (HT.t < 0.1) return; const d = HT.t; HT.t = 0;
  // the nearest few are kept; one further off than it carries is put away altogether (the engine lets it sleep before that)
  const near = HT.list.filter(e => { e.d = Math.hypot(P.x - e.o.pos.x, P.z - e.o.pos.z); return e.d < (e.c.far || 24) * 1.6 && (!e.c.on || e.c.on()); }).sort((a, b) => a.d - b.d).slice(0, Q.level === 'low' ? 3 : HT.cap);
  for (const e of HT.list) { const want = near.includes(e), o = e.o;
    if (!want) { if (e.up) { post({ type: 'cold', op: 'off', id: e.id, t: 0.6 }); e.up = 0; e.was = {}; } continue; }
    const h = e.now = e.c.hands ? (G.moved && !e.c.own && o.heart === e ? G.moved(o, e.c.hands(d)) : e.c.hands(d)) : {}, p = {}; e.jolt = Math.max(0, (e.jolt || 0) - d * 3); let any = 0; for (const k in h) { const v = Math.round(Math.max(0, Math.min(1, h[k])) * 200) / 200; if (v !== e.was[k]) { p[k] = v; e.was[k] = v; any = 1; } }
    if (!e.up) { const at = [o.pos.x, o.pos.y, o.pos.z]; e.up = 1; post({ type: 'cold', op: 'on', id: e.id, kind: 'heart', pos: at, rf: e.c.rf || 4, pw: e.c.pw || 1.6, g: e.c.g === undefined ? 1 : e.c.g, p: Object.assign({ h: e.c.h, at, far: e.c.far || 24, half: 1 }, e.c.rate ? { rate: e.c.rate } : {}, e.hear ? { hear: e.hear } : {}, p) }); e.at = at; HT.sent++; }
    else if (Math.hypot(o.pos.x - e.at[0], o.pos.y - e.at[1], o.pos.z - e.at[2]) > 0.25) { e.at = [o.pos.x, o.pos.y, o.pos.z]; post({ type: 'cold', op: 'set', id: e.id, pos: e.at, p: { at: e.at } }); /* the thing it is in has been moved */ }
    else if (any) { post({ type: 'cold', op: 'set', id: e.id, p }); HT.sent++; } }
}
// what the engine says of them: for the figures and the tests
export { HT, giveHeart, takeHeart, jolt, pulse, tick as updateHearts };
G.hearts = HT;
