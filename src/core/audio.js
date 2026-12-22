// The engine runs in an AudioWorklet if the page allows one, otherwise on the page through a ScriptProcessor.
// Messages posted before the engine exists are kept and sent when it does: nothing the hands do is dropped.
import engineUrl from '../engine.js?url';
import deepUrl from '../deep.js?url';
import coldUrl from '../cold.js?url';

const A = { hark: () => {},
  ac: null, node: null, eng: null, ready: false, mode: 'none',
  viz: { pk: 0, rec: -1, recLen: 0, files: [], left: 720, mic: [0, 0, 0, 0, 0], play: [0, 0, -1], deck: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], spk: [0, 0, 0, 0, 0, 0], aux: ['', 0], bin: 1, step: 0, nv: 0, gust: 0, hits: 0, seq: 0 },
};
const queue = [], waveCb = {}, asks = new Map(); let askId = 1;
const send = (m, transfer) => { if (A.node) A.node.port.postMessage(m, transfer || []); else if (A.eng) onReply(A.eng.msg(m)); };
const post = (m, transfer) => { if (A.ready) send(m, transfer); else queue.push([m, transfer]); };
function onReply(d) { if (!d) return; if (d.type === 'viz') { A.viz = d.v; A.vizAt = performance.now(); } else if (d.type === 'wave') { if (waveCb[d.slot]) waveCb[d.slot](d.w); } else if (d.type === 'reply') { const f = asks.get(d.rid); if (f) { asks.delete(d.rid); f(d.data); } } }
// ask the engine for something and wait for the answer (tape contents, a kept space, a measurement)
const ask = (m, transfer) => new Promise(res => { const rid = askId++; asks.set(rid, res); post(Object.assign({}, m, { rid }), transfer); });
const loadScript = url => new Promise((res, rej) => { const s = document.createElement('script'); s.src = url; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
const deepScript = async () => { if (!globalThis.FallowDeep) try { await loadScript(deepUrl); } catch (e) { console.warn('the deep engine did not load', e); } if (!globalThis.FallowCold) try { await loadScript(coldUrl); } catch (e) { console.warn('the cold engine did not load', e); } };
async function startAudio() {
  if (A.ac) return; A.ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  // everything goes out through one gain, so that it can be shut off at a touch and tapped for a file
  A.out = A.ac.createGain(); A.out.gain.value = A.muted ? 0 : 1; A.out.connect(A.ac.destination);
  // the deep engine is there before the engine is made, or the engine goes on without it
  try { try { await A.ac.audioWorklet.addModule(deepUrl); } catch (e) { console.warn('the deep engine did not load', e); } try { await A.ac.audioWorklet.addModule(coldUrl); } catch (e) { console.warn('the cold engine did not load', e); } await A.ac.audioWorklet.addModule(engineUrl); A.node = new AudioWorkletNode(A.ac, 'fallow', { numberOfInputs: 0, outputChannelCount: [2] }); A.node.port.onmessage = e => onReply(e.data); A.node.connect(A.out); A.mode = 'worklet'; }
  catch (err) { await deepScript(); await loadScript(engineUrl); A.eng = new globalThis.FallowEngine(A.ac.sampleRate); const sp = A.ac.createScriptProcessor(1024, 0, 2); let c = 0; sp.onaudioprocess = e => { const o = e.outputBuffer; A.eng.process(o.getChannelData(0), o.getChannelData(1), o.length); if (++c % 2 === 0) { A.viz = A.eng.viz(); A.vizAt = performance.now(); } }; sp.connect(A.out); A.sp = sp; A.mode = 'page'; }
  A.ready = true; for (const [m, t] of queue.splice(0)) send(m, t);
  if (A.ac.state !== 'running') A.ac.resume();
}
const getWave = (slot, cb, n) => { waveCb[slot] = cb; post({ type: 'wave', slot, n }); };

const setMute = on => { A.muted = !!on; if (A.out) A.out.gain.setTargetAtTime(A.muted ? 0 : 1, A.ac.currentTime, 0.015); };
// the engine itself on the page, for working something out in its own time rather than the world's (the sampler's song written to a file)
const engineClass = async () => { await deepScript(); if (!globalThis.FallowEngine) await loadScript(engineUrl); return globalThis.FallowEngine; };
export { engineClass, A, post, ask, startAudio, getWave, setMute };
import './deep.js';   // the page's side of the deep engine; it speaks through what is above
