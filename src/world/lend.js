// What a phone's page need not hold. Every shape was held twice there: once in the page, which only needs it to be sent, and once on the graphics card, which draws it; and what nobody had looked at yet lay in the page
// waiting. The page is what a phone closes when it grows too large, and the card's memory is counted apart. So a shape that has lain unchanged for some seconds is kept on the card alone. Whoever asks for its numbers all
// the same (three.js at first sight, a ray that comes near it, something made out of it, a part being put away) finds them where they were: they are read back from the card at that moment.
//   lendFrame(dt, started)   a few a frame      LEND   for tests and the log: n kept on the card alone, mb, back how many were asked for again, bad how many could not be
import * as THREE from 'three';
import { scene, renderer } from './gfx.js';
import { MODELS } from './assets.js';
import { Q } from '../core/quality.js';
const L = { on: false, n: 0, mb: 0, back: 0, backMb: 0, bad: 0, ms: 0, worst: 0, off: false }, LEAST = 8192, AGE = 5000, STATIC = 35044;
let gl = null, t = 0, last = 0; const seen = new WeakMap(), queue = [], later = [], held = new WeakMap(), may = new WeakSet();   // held: numbers -> their buffer on the card, as three.js sent them; may: known to lie still
const block = a => a && (a.isInterleavedBufferAttribute ? a.data : a), sizeOf = a => (a.lent ? a.lent.bytes : a.array ? a.array.byteLength : 0), plain = (a, v) => Object.defineProperty(a, 'array', { value: v, writable: true, configurable: true, enumerable: true });
function back(a) { const q = a.lent; if (!q) return a.array; const t0 = performance.now(), out = new q.K(q.n); try { gl.bindBuffer(gl.COPY_READ_BUFFER, q.buf); gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, out); gl.bindBuffer(gl.COPY_READ_BUFFER, null); if (q.own) gl.deleteBuffer(q.buf); } catch (e) { L.bad++; }
  a.lent = null; a.kept = 1; plain(a, out); const ms = performance.now() - t0; L.ms += ms; if (ms > L.worst) L.worst = ms; L.back++; L.backMb += q.bytes / 1048576; L.mb -= q.bytes / 1048576; L.n--; return out; }
function lend(a) { const A = a.array; if (!A || a.lent) return; let buf = held.get(a), own = 0; if (!buf) { buf = gl.createBuffer(); own = 1; if (!buf) return; gl.bindBuffer(gl.COPY_WRITE_BUFFER, buf); gl.bufferData(gl.COPY_WRITE_BUFFER, A, gl.STATIC_DRAW); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); }
  a.lent = { buf, own, K: A.constructor, n: A.length, bytes: A.byteLength }; L.n++; L.mb += A.byteLength / 1048576; Object.defineProperty(a, 'array', { configurable: true, enumerable: true, get() { return back(a); }, set(v) { if (a.lent) { L.n--; L.mb -= a.lent.bytes / 1048576; a.lent = null; } plain(a, v); } }); }
function init() { if (!Q.phone || L.on) return; try { gl = renderer.getContext(); } catch (e) { return; } if (!gl || !gl.getBufferSubData) return; L.on = true;
  // three.js says when a shape has just been sent, with its buffer still the one in hand; which hand, the last sending tells
  const send = gl.bufferData; gl.bufferData = function (target) { last = target; return send.apply(gl, arguments); };
  const note = a => { if (a.isInstancedBufferAttribute || a.isInstancedInterleavedBuffer) return; held.set(a, gl.getParameter(last === gl.ELEMENT_ARRAY_BUFFER ? gl.ELEMENT_ARRAY_BUFFER_BINDING : gl.ARRAY_BUFFER_BINDING)); if (may.has(a)) { a.kept = 0; later.push([a, performance.now(), a.version || 0]); } };
  for (const K of [THREE.BufferAttribute, THREE.InterleavedBuffer]) { const was = K.prototype.onUploadCallback; K.prototype.onUploadCallback = function () { if (was) was.call(this); note(this); }; }
  // a shape about to leave the card takes its numbers with it: it may be shown again
  const go = THREE.BufferGeometry.prototype.dispose; THREE.BufferGeometry.prototype.dispose = function () { for (const k in this.attributes) { const a = block(this.attributes[k]); if (a) { if (a.lent) back(a); held.delete(a); } } if (this.index) { if (this.index.lent) back(this.index); held.delete(this.index); } go.call(this); }; }
const still = u => u === undefined || u === STATIC, parts = g => { const o = []; for (const k in g.attributes) o.push(block(g.attributes[k])); if (g.index) o.push(g.index); return o; };
function look(o) { const g = o.geometry; if (!g || !g.attributes || !g.attributes.position || !o.isMesh) return; const s = seen.get(g), now = performance.now(); if (!s) { seen.set(g, { at: now, v: parts(g).map(a => a.version || 0), done: 0 }); return; } if (s.done || now - s.at < AGE) return;
  const P = parts(g); if (P.length !== s.v.length || P.some((a, i) => (a.version || 0) !== s.v[i])) { s.at = now; s.v = P.map(a => a.version || 0); if (++s.again > 3) s.done = 1; s.again = s.again || 1; return; } s.done = 1; if (o.isSkinnedMesh || Object.keys(g.morphAttributes || {}).length) return;
  if (!g.boundingSphere) g.computeBoundingSphere(); for (const a of P) if (!a.lent && !a.kept && !a.isInstancedInterleavedBuffer && !a.isInstancedBufferAttribute && still(a.usage) && sizeOf(a) >= LEAST) { may.add(a); queue.push([a, a.version || 0]); } }
function lendFrame(dt, started) { if (!L.on || !started || L.off) return; t -= dt; if (t <= 0) { t = 4; scene.traverse(look); for (const k in MODELS) if (MODELS[k] && MODELS[k].traverse) MODELS[k].traverse(look); const now = performance.now(); while (later.length && now - later[0][1] > AGE) { const [a, , v] = later.shift(); if (!a.kept && !a.lent && (a.version || 0) === v) queue.push([a, v]); } }
  let left = 1500000; for (let i = 0; i < 16 && queue.length && left > 0; i++) { const [a, v] = queue.pop(); if ((a.version || 0) === v && !a.lent && !a.kept) { left -= a.array.byteLength; lend(a); } } }
init();
export { L as LEND, lendFrame, sizeOf };
