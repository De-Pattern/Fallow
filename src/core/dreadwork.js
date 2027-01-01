// The dread's voices (dreadvoices.js) are worked out in a thread of their own and handed to the engine a piece at a time. They are heavy, and their code is slow for the first half second it runs: made in the engine, all the sound of the
// game stopped for a moment as one of them fell. They are asked for some seconds ahead, so there is time. If a thread cannot be had, the page does it between frames.
//   make(voice, note, force, how, sr, piece)   piece(L, R, done, speed): a quarter of a second at a time; speed: how many seconds of sound a second makes.   Returns what stops it.
import voicesUrl from '../dreadvoices.js?url'; import { maker } from './dreadmaker.js';
const CODE = u => 'importScripts(' + JSON.stringify(u) + ');var maker=' + maker.toString() + ';self.onmessage=function(e){var d=e.data,f=maker(self.FallowDread,d.k,d.note,d.force,d.how,d.sr),t=performance.now();for(;;){var q=f();self.postMessage({L:q.L,R:q.R,done:q.done,speed:q.sec/Math.max(0.001,(performance.now()-t)/1000)},[q.L.buffer,q.R.buffer]);if(q.done)break;}};';
let script = null, bad = false; const page = () => script || (script = new Promise((res, rej) => { if (globalThis.FallowDread) return res(); const s = document.createElement('script'); s.src = voicesUrl; s.onload = res; s.onerror = rej; document.head.appendChild(s); }));
function make(k, note, force, how, sr, piece) { let W = null, stop = false, url = null, got = false; const end = () => { stop = true; if (W) W.terminate(); W = null; if (url) URL.revokeObjectURL(url); url = null; };
  const own = () => { bad = true; if (W) W.terminate(); W = null; page().then(() => { if (stop) return; const f = maker(globalThis.FallowDread, k, note, force, how, sr, 1), t = performance.now(); const go = () => { if (stop) return; const q = f(); piece(q.L, q.R, q.done, q.sec / Math.max(0.001, (performance.now() - t) / 1000)); if (!q.done) setTimeout(go, 6); }; go(); }).catch(e => { console.warn('the dread did not load', e); piece(null, null, true, 0); }); };
  if (bad || typeof Worker === 'undefined') { own(); return end; }
  try { url = URL.createObjectURL(new Blob([CODE(new URL(voicesUrl, location.href).href)], { type: 'text/javascript' })); W = new Worker(url); W.onerror = e => { if (e.preventDefault) e.preventDefault(); if (!got) own(); else if (!stop) { piece(null, null, true, 0); end(); } }; W.onmessage = e => { got = true; const q = e.data; if (!stop) piece(q.L, q.R, q.done, q.speed); if (q.done) end(); }; W.postMessage({ k, note, force, how, sr }); } catch (e) { own(); }
  return end; }
// no thread to be had: only the lighter ones are asked for then
const onPage = () => bad;
export { make as dreadMake, onPage };
