// Keeping the game: the bag, the instruments, the takes and the cassettes (as audio), the four-track's settings, the camp, the weather and the hour go to IndexedDB.
// Audio is only written when it has changed (the engine counts a generation per take and for the cassette in the machine).
import { A, post, ask } from '../core/audio.js';
import { objs, gone, removeObj } from '../world/things.js';
import { G, P, bag, carried, insts } from './state.js';
import { tablePlain, restoreTable } from './table.js';
import { faunaPlain, restoreFauna } from './fauna.js';
import { benchPlain, restoreBench } from './bench.js';
import { CAMP } from './camp.js';
import { wx, wt } from './weather.js';
import { seq, standInst, ghostFor, refreshEngineInsts, sendSeq, sendGhosts } from './build.js';
import { ghosts } from './beings.js';
import { sendBox } from './circuit.js';
import { tapeState } from './panels.js';
import { sd, blowDef, touch } from './hands.js';
import { recPlain, restoreRec } from './recorder.js';
import { spacePlain, restoreSpace } from './space.js';
import { deckPlain, restoreDeck, deckTapes } from './deck.js';
import { fieldPlain, restoreField, fieldTapes } from './field.js';

const DB = 'fallow', STORE = 'kv', VERSION = 5;
let dbp = null; const savedGen = {};
const open = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(STORE, mode), out = fn(t.objectStore(STORE)); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); }); };
const put = (k, v) => tx('readwrite', s => s.put(v, k)), get = k => tx('readonly', s => s.get(k)), del = k => tx('readwrite', s => s.delete(k)), clearAll = () => tx('readwrite', s => s.clear());

// what the world was before anyone touched it, so only differences are stored
const base = new Map(); for (const o of objs) base.set(o.id, { o, take: !!o.take, tears: o.tears, fill: o.fill, auto: !!o.auto });
const plainInst = I => ({ id: I.id, name: I.name, d: I.d, v: I.v, b: I.b, act: I.act, carried: carried.includes(I), slot: I.slot ? CAMP.slots.indexOf(I.slot) : -1, at: I.at || null });

function snapshot() {
  const world = {}; for (const [id, b] of base) { if (gone.has(id)) continue; const o = b.o, d = {}; if (b.take && !o.take) d.noTake = 1; if (o.tears !== b.tears) { d.tears = o.tears; d.tn = o.tn; } if (!!o.auto !== b.auto) d.auto = o.auto ? 1 : -1; if (o.fill !== b.fill) d.fill = o.fill; if (Object.keys(d).length) world[id] = d; }
  const all = insts.filter(I => !I.rig).concat(carried.filter(I => !insts.includes(I)));
  return { v: VERSION, when: Date.now(), P: { x: P.x, z: P.z, yaw: P.yaw, pitch: P.pitch }, g: { first: G.first, tool: G.tool, hasBow: G.hasBow, tod: G.tod, day: G.day, wxT: G.wxT, mimic: G.mimic }, rec: recPlain(), space: spacePlain(), deck: deckPlain(), field: fieldPlain(), table: tablePlain(), fauna: faunaPlain(), bench: benchPlain(), wx: Object.assign({}, wx), wt: Object.assign({}, wt),
    bag: bag.map(p => Object.assign({}, p)), gone: [...gone], world, insts: all.map(plainInst), dbox: G.dbox ? Object.assign({}, G.dbox, { inst: null }) : null, seq: JSON.parse(JSON.stringify(seq)),
    ghosts: ghosts.map(g => ({ inst: g.inst.id, dens: g.dens, irr: g.irr, wander: g.wander })), tapeState: JSON.parse(JSON.stringify(tapeState)) };
}

let busy = false;
async function save() {
  if (busy || !G.started) return false; busy = true;
  try {
    const st = snapshot();
    const old = await get('state');
    if (A.ready && A.viz.files) { const files = [], gen = {}; for (const f of A.viz.files) { gen[f[0]] = f[3]; if (savedGen['f' + f[0]] !== f[3] && A.viz.rec !== f[0]) files.push(f[0]); }
      const d = await ask({ type: 'dump', files }); st.sr = d.sr; st.fileIds = A.viz.files.map(f => f[0]).filter(id => id !== A.viz.rec);
      for (const id of files) if (d.files[id]) { await put('file' + id, d.files[id]); savedGen['f' + id] = gen[id]; } const tapes = await deckTapes(); for (const id in tapes) await put('cass' + id, tapes[id]); const lt = await fieldTapes(); for (const id in lt) await put('oloop' + id, lt[id]);
      // a take deleted on the recorder is deleted from the store too
      if (old && old.fileIds) for (const id of old.fileIds) if (!st.fileIds.includes(id)) { await del('file' + id); delete savedGen['f' + id]; } }
    else if (old) { st.sr = old.sr; st.fileIds = old.fileIds; }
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
    if (d.auto === -1) { o.auto = false; post({ type: 'sus', key: o.id, d: sd(o), kind: 4, amt: 0 }); post({ type: 'sus', key: o.id + '~', d: sd(o), kind: 5, amt: 0 }); }
    else if (d.auto) { o.auto = true; const dd = sd(o); post({ type: 'sus', key: o.id, d: dd, kind: 4, amt: 1 }); post({ type: 'sus', key: o.id + '~', d: Object.assign({}, o.verbs.includes('w') ? blowDef(o) : dd), kind: 5, amt: 1 }); touch(o.id, o); touch(o.id + '~', o); } }
  G.dbox = s.dbox; const byId = {};
  for (const r of s.insts) { const I = { id: r.id, name: r.name, d: r.d, v: r.v, b: r.b, act: r.act }; byId[I.id] = I; if (I.id === 'box' && G.dbox) G.dbox.inst = I;
    if (r.carried || !r.at) carried.push(I); else standInst(I, r.at[0], r.at[1], r.at[2], r.slot >= 0 ? CAMP.slots[r.slot] : null); }
  restoreTable(s.table); restoreFauna(s.fauna); restoreBench(s.bench); for (const I of insts) if (I.rig) byId[I.id] = I;
  Object.assign(seq, s.seq); for (const k in s.tapeState) tapeState[k] = s.tapeState[k];
  for (const g of s.ghosts) { const I = byId[g.inst]; if (I && I.slot) ghostFor(I, I.slot.x + Math.cos(I.slot.a) * 0.9, I.slot.z + Math.sin(I.slot.a) * 0.9, { dens: g.dens, irr: g.irr, wander: g.wander, arrived: 1 }); }
  const data = { sr: s.sr, files: {} }, tr = [], tapes = {}; if (s.deck) for (const c of s.deck.cassettes) { const t = await get('cass' + c.id); if (t && t.b) tapes[c.id] = t; } restoreDeck(s.deck, tapes); { const lt = {}; if (s.field) for (let i = 1; i <= s.field.loops.length; i++) { const t = await get('oloop' + i); if (t && t.b) lt[i] = t; } restoreField(s.field, lt); }
  for (const id of s.fileIds || []) { const f = await get('file' + id); if (f && f.b && f.b[0] && f.b[0].length) { data.files[id] = f; for (const x of f.b) tr.push(x.buffer); } }
  post({ type: 'restore', data }, tr); post({ type: 'mimic', slot: G.mimic }); refreshEngineInsts(); sendSeq(); sendGhosts(); sendBox();
  return true;
}
async function wipe() { await clearAll(); }
// every twenty seconds, and when the page is put away
function autosave() { setInterval(() => { if (G.started && !document.hidden) save(); }, 20000); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); }

export { save, load, peek, wipe, autosave, snapshot };
