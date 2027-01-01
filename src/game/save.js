// Keeping the game: the bag, the instruments, the takes and the cassettes (as audio), the four-track's settings, the camp, the weather and the hour go to IndexedDB.
// Audio is only written when it has changed (the engine counts a generation per take and for the cassette in the machine).
import { A, post, ask } from '../core/audio.js';
import { SITES, PBANK, baseH, groundH } from '../world/land.js';
import { objs, gone, removeObj } from '../world/things.js';
import { G, P, bag, carried, insts, say } from './state.js';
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
import { whereName } from './menu.js';

const DB = 'fallow', STORE = 'kv', VERSION = 5;
let dbp = null; const savedGen = {}, mine = new Set();   /* mine: the takes this window was given back or wrote itself. Only those does it ever take out of the store: the same game open in a second window used to delete the sound of every take made in the first since it was opened */
const open = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(STORE, mode), out = fn(t.objectStore(STORE)); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('the store gave up (full?)')); }); };   // a store that is full gives up without an error: unanswered, that left every later save waiting for ever
const put = (k, v) => tx('readwrite', s => s.put(v, k)), get = k => tx('readonly', s => s.get(k)), del = k => tx('readwrite', s => s.delete(k)), clearAll = () => tx('readwrite', s => s.clear());

// what the world was before anyone touched it, so only differences are stored
const base = new Map(); for (const o of objs) base.set(o.id, { o, take: !!o.take, tears: o.tears, fill: o.fill, auto: !!o.auto });
const plainInst = I => ({ id: I.id, name: I.name, d: I.d, v: I.v, b: I.b, act: I.act, carried: carried.includes(I), slot: I.slot ? CAMP.slots.indexOf(I.slot) : -1, at: I.at || null });

// what the second list adds to a kept game: name -> [what to keep, how to put it back]. Filled in by main, after everything else is made.
const MORE = {};
// things added by the second list carry names of their own, so that games kept before them still fit
function sync() { for (const o of objs) if (o.world && !base.has(o.id)) base.set(o.id, { o, take: !!o.take, tears: o.tears, fill: o.fill, auto: !!o.auto }); }
function snapshot() { sync();
  const world = {}; for (const [id, b] of base) { if (gone.has(id)) continue; const o = b.o, d = {}; if (b.take && !o.take) d.noTake = 1; if (o.tears !== b.tears) { d.tears = o.tears; d.tn = o.tn; } if (!!o.auto !== b.auto) d.auto = o.auto ? 1 : -1; if (o.fill !== b.fill) d.fill = o.fill; if (Object.keys(d).length) world[id] = d; }
  const all = insts.filter(I => !I.rig).concat(carried.filter(I => !insts.includes(I)));
  return { v: VERSION, bank: 1, when: Date.now(), where: whereName(P.x, P.z), P: { x: P.x, z: P.z, yaw: P.yaw, pitch: P.pitch }, g: { first: G.first, tool: G.tool, hasBow: G.hasBow, tod: G.tod, day: G.day, wxT: G.wxT, mimic: G.mimic }, rec: recPlain(), space: spacePlain(), deck: deckPlain(), field: fieldPlain(), table: tablePlain(), fauna: faunaPlain(), bench: benchPlain(), more: Object.fromEntries(Object.keys(MORE).map(k => [k, MORE[k][0]()])), wx: Object.assign({}, wx), wt: Object.assign({}, G.wtHome || wt),
    bag: bag.map(p => Object.assign({}, p)), gone: [...gone], world, insts: all.map(plainInst), dbox: G.dbox ? Object.assign({}, G.dbox, { inst: null }) : null, seq: JSON.parse(JSON.stringify(seq)),
    ghosts: ghosts.map(g => ({ inst: g.inst.id, dens: g.dens, irr: g.irr, wander: g.wander })), tapeState: JSON.parse(JSON.stringify(tapeState)) };
}

// Takes are only ever taken out of the store on the engine's word, and the engine has nothing to say until it has been given them back.
// loadBad: a kept game was there and could not be read, so nothing is written over it. hadTakes, restoredAt: the takes went to the engine, and when it said it had them.
let busy = false, loadBad = false, hadTakes = false, restoredAt = 0;
const engineKnows = () => !hadTakes || (restoredAt > 0 && A.vizAt > restoredAt);
async function save() {
  if (busy || !G.started || loadBad) return false; busy = true;
  try {
    const st = snapshot();
    const old = await get('state');
    if (A.ready && A.viz.files && engineKnows()) { const files = [], gen = {}; for (const f of A.viz.files) { gen[f[0]] = f[3]; if (savedGen['f' + f[0]] !== f[3] && A.viz.rec !== f[0]) files.push(f[0]); }
      const d = await ask({ type: 'dump', files }); st.sr = d.sr; st.fileIds = A.viz.files.map(f => f[0]).filter(id => id !== A.viz.rec);
      for (const id of st.fileIds) mine.add(id); for (const id of files) if (d.files[id]) { await put('file' + id, d.files[id]); savedGen['f' + id] = gen[id]; } const tapes = await deckTapes(); for (const id in tapes) await put('cass' + id, tapes[id]); const lt = await fieldTapes(); for (const id in lt) await put('oloop' + id, lt[id]);
      // a take deleted on the recorder is deleted from the store too
      if (old && old.v === VERSION && old.fileIds) for (const id of old.fileIds) if (!st.fileIds.includes(id) && mine.has(id)) { await del('file' + id); delete savedGen['f' + id]; mine.delete(id); } }
    else if (old) { st.sr = old.sr; st.fileIds = old.fileIds; }
    await put('state', st); save.last = Date.now(); save.failed = 0; if (!save.asked) { save.asked = 1; try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* none */ } } return true;
  } catch (e) { console.warn('save failed', e); save.failed = (save.failed || 0) + 1; if (save.failed === 2 || save.failed % 30 === 0) say('The game could not be kept (' + String(e && e.message || e).slice(0, 60) + '). Esc, then the file, takes it away whole.', 9); return false; } finally { busy = false; }
}
const peek = async () => { try { const s = await get('state'); return s && s.v === VERSION ? s : null; } catch (e) { return null; } };

// bring a saved game back. The world has just been built fresh; this takes out what was taken and puts back what was made.
async function load() { let there = null; try { there = await get('state'); } catch (e) { /* none */ } try { return await load0(); } catch (e) { if (there && there.v === VERSION) loadBad = true; throw e; } }
const loadFailed = () => loadBad;
// The pond was given a bank in 0.49. What a game kept before that has lying on the old ground there comes up with the ground: any place in it (x, y, z) near the pond that was within reach of the old surface
function raise(v, deep = 0) { if (!v || typeof v !== 'object' || ArrayBuffer.isView(v) || v instanceof ArrayBuffer || deep > 12) return; const lift = (x, y, z) => { if (Math.hypot(x - SITES.pond[0], z - SITES.pond[1]) > PBANK) return y; const h0 = baseH(x, z); return Math.abs(y - h0 - 0.5) < 1.3 ? y + groundH(x, z) - h0 : y; };
  if (Array.isArray(v) && v.length === 3 && v.every(n => typeof n === 'number')) { v[1] = lift(v[0], v[1], v[2]); return; } if (['x', 'y', 'z'].every(k => typeof v[k] === 'number')) v.y = lift(v.x, v.y, v.z); for (const k in v) raise(v[k], deep + 1); }
async function load0() {
  const s = await peek(); if (!s) return false; if (!s.bank) raise(s); sync();
  Object.assign(P, s.P); P.y = -50; Object.assign(G, s.g); restoreRec(s.rec); restoreSpace(s.space); Object.assign(wx, s.wx); Object.assign(wt, s.wt);
  bag.length = 0; for (const p of s.bag) bag.push(p);
  for (const id of s.gone) { const b = base.get(id); if (b) removeObj(b.o); }
  for (const id in s.world) { const b = base.get(id); if (!b) continue; const o = b.o, d = s.world[id]; if (d.noTake) o.take = null; if (d.tears !== undefined) { o.tears = d.tears; o.tn = d.tn; } if (d.fill !== undefined) o.fill = d.fill;
    if (d.auto === -1) { o.auto = false; post({ type: 'sus', key: o.id, d: sd(o), kind: 4, amt: 0 }); post({ type: 'sus', key: o.id + '~', d: sd(o), kind: 5, amt: 0 }); }
    else if (d.auto) { o.auto = true; const dd = sd(o); post({ type: 'sus', key: o.id, d: dd, kind: 4, amt: 1 }); post({ type: 'sus', key: o.id + '~', d: Object.assign({}, o.verbs.includes('w') ? blowDef(o) : dd), kind: 5, amt: 1 }); touch(o.id, o); touch(o.id + '~', o); } }
  G.dbox = s.dbox; const byId = {};
  for (const r of s.insts) { const I = { id: r.id, name: r.name, d: r.d, v: r.v, b: r.b, act: r.act }; byId[I.id] = I; if (I.id === 'box' && G.dbox) G.dbox.inst = I;
    if (r.carried || !r.at) carried.push(I); else standInst(I, r.at[0], r.at[1], r.at[2], r.slot >= 0 ? CAMP.slots[r.slot] : null, typeof r.at[3] === 'number' ? r.at[3] : undefined); }
  restoreTable(s.table); restoreFauna(s.fauna); restoreBench(s.bench); if (s.more) for (const k in MORE) if (s.more[k] !== undefined) MORE[k][1](s.more[k]); for (const I of insts) if (I.rig) byId[I.id] = I;
  Object.assign(seq, s.seq); for (const k in s.tapeState) tapeState[k] = s.tapeState[k];
  for (const g of s.ghosts) { const I = byId[g.inst]; if (I && I.slot) ghostFor(I, I.slot.x + Math.cos(I.slot.a) * 0.9, I.slot.z + Math.sin(I.slot.a) * 0.9, { dens: g.dens, irr: g.irr, wander: g.wander, arrived: 1 }); }
  const data = { sr: s.sr, files: {} }, tr = [], tapes = {}; if (s.deck) for (const c of s.deck.cassettes) { const t = await get('cass' + c.id); if (t && t.b) tapes[c.id] = t; } restoreDeck(s.deck, tapes); { const lt = {}; if (s.field) for (let i = 1; i <= s.field.loops.length; i++) { const t = await get('oloop' + i); if (t && t.b) lt[i] = t; } restoreField(s.field, lt); }
  for (const id of s.fileIds || []) { mine.add(id); const f = await get('file' + id); if (f && f.b && f.b[0] && f.b[0].length) { data.files[id] = f; for (const x of f.b) tr.push(x.buffer); } }
  hadTakes = Object.keys(data.files).length > 0; restoredAt = 0; ask({ type: 'restore', data }, tr).then(() => { restoredAt = performance.now(); }); post({ type: 'mimic', slot: G.mimic }); refreshEngineInsts(); sendSeq(); sendGhosts(); sendBox();
  return true;
}
// kept games: copies of everything under a prefix ("s1:", "s2:", "s3:"). Beginning again clears the game in play and leaves them.
const allKeys = () => tx('readonly', s => s.getAllKeys()), isSlot = k => /^s\d:/.test(String(k)), idle = async () => { for (let i = 0; i < 200 && busy; i++) await new Promise(r => setTimeout(r, 50)); };
async function wipe() { await idle(); for (const k of await allKeys()) if (!isSlot(k)) await del(k); for (const k in savedGen) delete savedGen[k]; mine.clear(); loadBad = false; hadTakes = false; }
async function saveSlot(n) { await idle(); if (G.started && !(await save())) return false; await idle(); busy = true; try { const pre = 's' + n + ':', ks = await allKeys(); if (!ks.includes('state')) return false; for (const k of ks) if (String(k).startsWith(pre)) await del(k); for (const k of ks) if (!isSlot(k)) await put(pre + k, await get(k)); return true; } catch (e) { console.warn('keep failed', e); return false; } finally { busy = false; } }
async function loadSlot(n) { await idle(); busy = true; try { const pre = 's' + n + ':', ks = await allKeys(); if (!ks.includes(pre + 'state')) { busy = false; return false; } for (const k of ks) if (!isSlot(k)) await del(k); for (const k of ks) if (String(k).startsWith(pre)) await put(String(k).slice(pre.length), await get(k)); loadSlot.done = true; return true; } catch (e) { console.warn('going back failed', e); for (const k in savedGen) delete savedGen[k]; busy = false; return false; } }
const slots = async () => { const out = []; for (const k of ['state', 's1:state', 's2:state', 's3:state']) { let s = null; try { s = await get(k); } catch (e) {} out.push(s && s.v === VERSION ? { g: s.g, P: s.P, when: s.when, where: s.where, rec: { files: (s.fileIds || []) } } : null); } return out; };
// a game as one file: a length, a JSON head, then every buffer end to end
function pack(entries) { const bufs = []; let off = 0; const enc = v => { if (ArrayBuffer.isView(v) || v instanceof ArrayBuffer) { const b = v instanceof ArrayBuffer ? new Uint8Array(v) : new Uint8Array(v.buffer, v.byteOffset, v.byteLength), e = { __ta: v.constructor.name, off, n: b.byteLength }; bufs.push(b); off += b.byteLength; return e; } if (Array.isArray(v)) return v.map(enc); if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = enc(v[k]); return o; } return v; };
  const head = new TextEncoder().encode(JSON.stringify({ fallow: 1, v: VERSION, entries: entries.map(([k, v]) => [k, enc(v)]) })); return new Blob([new Uint32Array([head.length]), head, ...bufs]); }
function unpack(ab) { if (!ab || ab.byteLength < 8) return null; const n = new Uint32Array(ab.slice(0, 4))[0]; if (!n || n > ab.byteLength - 4) return null; let h; try { h = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, n))); } catch (e) { return null; } if (!h || h.fallow !== 1 || h.v !== VERSION) return null; const base0 = 4 + n, T = { Float32Array, Float64Array, Int16Array, Int32Array, Uint8Array, Uint16Array, Uint32Array, Int8Array };
  const dec = v => { if (Array.isArray(v)) return v.map(dec); if (v && typeof v === 'object') { if (v.__ta) { if (!(v.off >= 0 && v.n >= 0 && base0 + v.off + v.n <= ab.byteLength)) throw new Error('the file is short'); const b = ab.slice(base0 + v.off, base0 + v.off + v.n); return v.__ta === 'ArrayBuffer' ? b : new (T[v.__ta] || Uint8Array)(b); } const o = {}; for (const k in v) o[k] = dec(v[k]); return o; } return v; }; try { return h.entries.map(([k, v]) => [k, dec(v)]); } catch (e) { return null; } }   /* a file cut short (a download that stopped) is not a game: read as one, it took the place of the game in play with its sound cut off or missing */
async function exportGame() { await idle(); if (G.started) await save(); await idle(); const ks = (await allKeys()).filter(k => !isSlot(k)); if (!ks.includes('state')) return null; const es = []; for (const k of ks) es.push([k, await get(k)]); return pack(es); }
async function importGame(file) { const es = unpack(await file.arrayBuffer()); if (!es || !es.some(e => e[0] === 'state')) return false; await idle(); busy = true; try { for (const k of await allKeys()) if (!isSlot(k)) await del(k); for (const [k, v] of es) await put(k, v); return true; } catch (e) { console.warn('the file could not be put in', e); for (const k in savedGen) delete savedGen[k]; busy = false; return false; } }   /* what was in the store is gone by then: the game in play writes all its sound again at its next keeping */
// every twenty seconds, and when the page is put away
function autosave() { setInterval(() => { if (G.started && !document.hidden) save(); }, 20000); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', () => { save(); }); }

export { loadFailed, MORE, save, load, peek, wipe, autosave, snapshot, slots, saveSlot, loadSlot, exportGame, importGame, pack, unpack };
