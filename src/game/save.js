// Keeping the game: the bag, the instruments, what is on tape (as audio), the loops, the camp, the weather and the hour go to IndexedDB.
// Audio is only written when it has changed (the engine counts a generation per tape and per loop).
import { A, post, ask } from '../core/audio.js';
import { objs, gone, removeObj } from '../world/things.js';
import { G, P, bag, carried, insts } from './state.js';
import { CAMP } from './camp.js';
import { wx, wt } from './weather.js';
import { seq, standInst, ghostFor, refreshEngineInsts, sendSeq, sendGhosts } from './build.js';
import { ghosts } from './beings.js';
import { sendBox } from './circuit.js';
import { tapeState, trk } from './panels.js';
import { sd, blowDef, touch } from './hands.js';
import { recPlain, restoreRec } from './recorder.js';
import { spacePlain, restoreSpace } from './space.js';

const DB = 'fallow', STORE = 'kv', VERSION = 3;
let dbp = null; const savedGen = {};
const open = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(STORE, mode), out = fn(t.objectStore(STORE)); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); }); };
const put = (k, v) => tx('readwrite', s => s.put(v, k)), get = k => tx('readonly', s => s.get(k)), del = k => tx('readwrite', s => s.delete(k)), clearAll = () => tx('readwrite', s => s.clear());

// what the world was before anyone touched it, so only differences are stored
const base = new Map(); for (const o of objs) base.set(o.id, { o, take: !!o.take, tears: o.tears, fill: o.fill });
const plainInst = I => ({ id: I.id, name: I.name, d: I.d, v: I.v, b: I.b, act: I.act, carried: carried.includes(I), slot: I.slot ? CAMP.slots.indexOf(I.slot) : -1, at: I.at || null });

function snapshot() {
  const world = {}; for (const [id, b] of base) { if (gone.has(id)) continue; const o = b.o, d = {}; if (b.take && !o.take) d.noTake = 1; if (o.tears !== b.tears) { d.tears = o.tears; d.tn = o.tn; } if (o.auto) d.auto = 1; if (o.fill !== b.fill) d.fill = o.fill; if (Object.keys(d).length) world[id] = d; }
  const all = insts.concat(carried.filter(I => !insts.includes(I)));
  return { v: VERSION, when: Date.now(), P: { x: P.x, z: P.z, yaw: P.yaw, pitch: P.pitch }, g: { tool: G.tool, hasBow: G.hasBow, tod: G.tod, day: G.day, wxT: G.wxT, mimic: G.mimic }, rec: recPlain(), space: spacePlain(), wx: Object.assign({}, wx), wt: Object.assign({}, wt),
    bag: bag.map(p => Object.assign({}, p)), gone: [...gone], world, insts: all.map(plainInst), dbox: G.dbox ? Object.assign({}, G.dbox, { inst: null }) : null, seq: JSON.parse(JSON.stringify(seq)),
    ghosts: ghosts.map(g => ({ inst: g.inst.id, dens: g.dens, irr: g.irr, wander: g.wander })), tapeState: JSON.parse(JSON.stringify(tapeState)), trk: JSON.parse(JSON.stringify(trk)) };
}

let busy = false;
async function save() {
  if (busy || !G.started) return false; busy = true;
  try {
    const st = snapshot();
    const old = await get('state');
    if (A.ready && A.viz.files) { const lg = A.viz.lgens || [], files = [], loops = [], gen = {}; for (const f of A.viz.files) { gen[f[0]] = f[3]; if (savedGen['f' + f[0]] !== f[3] && A.viz.rec !== f[0]) files.push(f[0]); } for (let i = 0; i < 4; i++) if (lg[i] !== savedGen['l' + i]) loops.push(i);
      const d = await ask({ type: 'dump', files, loops }); st.sr = d.sr; st.loopState = d.loopState; st.fileIds = A.viz.files.map(f => f[0]).filter(id => id !== A.viz.rec);
      for (const id of files) if (d.files[id]) { await put('file' + id, d.files[id]); savedGen['f' + id] = gen[id]; } for (const i of loops) { await put('loop' + i, d.loops[i]); savedGen['l' + i] = lg[i]; }
      // a take deleted on the recorder is deleted from the store too
      if (old && old.fileIds) for (const id of old.fileIds) if (!st.fileIds.includes(id)) { await del('file' + id); delete savedGen['f' + id]; } }
    else if (old) { st.sr = old.sr; st.loopState = old.loopState; st.fileIds = old.fileIds; }
    await put('state', st); save.last = Date.now(); return true;
  } catch (e) { console.warn('save failed', e); return false; } finally { busy = false; }
}
const peek = async () => { try { const s = await get('state'); return s && s.v === VERSION ? s : null; } catch (e) { return null; } };

// bring a saved game back. The world has just been built fresh; this takes out what was taken and puts back what was made.
async function load() {
  const s = await peek(); if (!s) return false;
  Object.assign(P, s.P); P.y = -50; Object.assign(G, s.g); restoreRec(s.rec); restoreSpace(s.space); Object.assign(wx, s.wx); Object.assign(wt, s.wt);
  bag.length = 0; for (const p of s.bag) bag.push(p);
  for (const id of s.gone) { const b = base.get(id); if (b) removeObj(b.o); }
  for (const id in s.world) { const b = base.get(id); if (!b) continue; const o = b.o, d = s.world[id]; if (d.noTake) o.take = null; if (d.tears !== undefined) { o.tears = d.tears; o.tn = d.tn; } if (d.fill !== undefined) o.fill = d.fill;
    if (d.auto) { o.auto = true; const dd = sd(o); post({ type: 'sus', key: o.id, d: dd, kind: 4, amt: 1 }); post({ type: 'sus', key: o.id + '~', d: Object.assign({}, o.verbs.includes('w') ? blowDef(o) : dd), kind: 5, amt: 1 }); touch(o.id, o); touch(o.id + '~', o); } }
  G.dbox = s.dbox; const byId = {};
  for (const r of s.insts) { const I = { id: r.id, name: r.name, d: r.d, v: r.v, b: r.b, act: r.act }; byId[I.id] = I; if (I.id === 'box' && G.dbox) G.dbox.inst = I;
    if (r.carried || !r.at) carried.push(I); else standInst(I, r.at[0], r.at[1], r.at[2], r.slot >= 0 ? CAMP.slots[r.slot] : null); }
  Object.assign(seq, s.seq); for (const k in s.tapeState) tapeState[k] = s.tapeState[k]; s.trk.forEach((t, i) => Object.assign(trk[i], t));
  for (const g of s.ghosts) { const I = byId[g.inst]; if (I && I.slot) ghostFor(I, I.slot.x + Math.cos(I.slot.a) * 0.9, I.slot.z + Math.sin(I.slot.a) * 0.9, { dens: g.dens, irr: g.irr, wander: g.wander, arrived: 1 }); }
  const data = { sr: s.sr, files: {}, loops: {}, loopState: s.loopState }, tr = [];
  for (const id of s.fileIds || []) { const f = await get('file' + id); if (f && f.b && f.b[0] && f.b[0].length) { data.files[id] = f; for (const x of f.b) tr.push(x.buffer); } } for (let i = 0; i < 4; i++) { const b = await get('loop' + i); if (b && b.length) { data.loops[i] = b; tr.push(b.buffer); } }
  post({ type: 'restore', data }, tr); post({ type: 'mimic', slot: G.mimic }); refreshEngineInsts(); sendSeq(); sendGhosts(); sendBox();
  return true;
}
async function wipe() { await clearAll(); }
// every twenty seconds, and when the page is put away
function autosave() { setInterval(() => { if (G.started && !document.hidden) save(); }, 20000); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); }

export { save, load, peek, wipe, autosave, snapshot };
