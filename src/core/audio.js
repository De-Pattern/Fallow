// The engine runs in an AudioWorklet if the page allows one, otherwise on the page through a ScriptProcessor.
// Messages posted before the engine exists are kept and sent when it does: nothing the hands do is dropped.
import engineUrl from '../engine.js?url';
import deepUrl from '../deep.js?url';
import coldUrl from '../cold.js?url';
import knotUrl from '../knot.js?url';
import hoodUrl from '../hoodworks.js?url';
import heartsUrl from '../hearts.js?url'; import numbUrl from '../numbvoices.js?url'; import heartKindUrl from '../heartkind.js?url'; import veinsUrl from '../veinvoices.js?url';
import matterUrl from '../matter.js?url'; import fungiUrl from '../fungi.js?url';
import probeUrl from '../probe.js?url'; import emfUrl from '../emf.js?url'; import emfMicUrl from '../emfmic.js?url';
import { Q } from './quality.js';
import { specWork, specNow } from './specwork.js';

const A = { hark: () => {},
  ac: null, node: null, eng: null, ready: false, mode: 'none',
  viz: { pk: 0, rec: -1, recLen: 0, files: [], left: 720, mic: [0, 0, 0, 0, 0], play: [0, 0, -1], deck: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], spk: [0, 0, 0, 0, 0, 0], aux: ['', 0], bin: 1, step: 0, nv: 0, gust: 0, hits: 0, seq: 0 },
};
const queue = [], waveCb = {}, asks = new Map(); let askId = 1;
const send = (m, transfer) => { if (m && m.type === 'spec' && !m.own) return specWork(m, ask, (q, t) => { if (q.type === 'spec') q.own = 1; send(q, t); }, engineUrl); if (A.node) A.node.port.postMessage(m, transfer || []); else if (A.eng) onReply(A.eng.msg(m)); };
const post = (m, transfer) => { if (A.ready) send(m, transfer); else queue.push([m, transfer]); };
// what the engine says went wrong in it (a message it could not read, a block it had to put right) is written to the console once each time it changes
const illSeen = { n: -1 }, illCheck = v => { const i = v && v.ill; if (i && i[0] + i[1] !== illSeen.n) { if (illSeen.n >= 0 || i[0] + i[1] > 0) console.warn('engine: ' + i[0] + ' dropped, put right ' + i[1] + ' times (' + i[2] + ' numbers): ' + i[3]); illSeen.n = i[0] + i[1]; A.ill = i; } };
// a readout is only sent when the last one has been read: a page held up for some seconds does not come back to hundreds of them
const seen = v => { const s = specNow(); if (s) v.spec = s; A.viz = v; A.vizAt = performance.now(); illCheck(v); };
function onReply(d) { if (!d) return; if (d.type === 'viz') { seen(d.v); if (A.node) A.node.port.postMessage({ type: 'seen' }); } else if (d.type === 'ill') { console.error('engine block failed: ' + d.text); } else if (d.type === 'wave') { if (waveCb[d.slot]) waveCb[d.slot](d.w); } else if (d.type === 'reply') { const f = asks.get(d.rid); if (f) { asks.delete(d.rid); f(d.data); } } }
// ask the engine for something and wait for the answer (tape contents, a kept space, a measurement)
const ask = (m, transfer) => new Promise(res => { const rid = askId++; asks.set(rid, res); post(Object.assign({}, m, { rid }), transfer); });
const loadScript = url => new Promise((res, rej) => { const s = document.createElement('script'); s.src = url; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
const deepScript = async () => { if (!globalThis.FallowDeep) try { await loadScript(deepUrl); } catch (e) { console.warn('the deep engine did not load', e); } if (!globalThis.FallowCold) try { await loadScript(coldUrl); } catch (e) { console.warn('the cold engine did not load', e); } if (!globalThis.FallowKnot) try { await loadScript(knotUrl); } catch (e) { console.warn('the knot did not load', e); } if (!globalThis.FallowHood) try { await loadScript(hoodUrl); } catch (e) { console.warn('the machine under the hood did not load', e); } if (!globalThis.FallowHearts) try { await loadScript(heartsUrl); await loadScript(numbUrl); await loadScript(heartKindUrl); } catch (e) { console.warn('the hearts did not load', e); } if (!globalThis.FallowVeinsKind) try { await loadScript(veinsUrl); } catch (e) { console.warn('the veins did not load', e); } if (!globalThis.FallowMatter) try { await loadScript(matterUrl); } catch (e) { console.warn('the engine of touch did not load', e); } if (!globalThis.FallowFungi) try { await loadScript(fungiUrl); } catch (e) { console.warn('the fungi did not load', e); } if (!globalThis.FallowProbe) try { await loadScript(probeUrl); } catch (e) { console.warn('the two microphones did not load', e); } if (!globalThis.FallowEmf) try { await loadScript(emfUrl); await loadScript(emfMicUrl); } catch (e) { console.warn('the coils did not load', e); } };
async function startAudio() {
  if (A.ac) return; const AC = window.AudioContext || window.webkitAudioContext; A.ac = new AC({ latencyHint: 'interactive' });
  // A card set to 88.2, 96 or 192 kHz is given the engine at 48: the sounds are balanced for that (at 96 a blow was 4 to 8 dB louder against the rain and a step 5 quieter), and twice the rate is twice the work
  if (A.ac.sampleRate > 50000) try { const b = new AC({ latencyHint: 'interactive', sampleRate: 48000 }); A.ac.close(); A.ac = b; } catch (e) { /* it stays at its own */ }
  // Asked for while the touch that started it still counts, not after the three files have come. On an iPhone in a browser the game is media, so the silent switch does not mute it.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* none */ } wake();
  A.ac.onstatechange = () => { if (!A.away && !document.hidden) wake(); };
  // everything goes out through one gain, so that it can be shut off at a touch and tapped for a file
  A.out = A.ac.createGain(); A.out.gain.value = A.muted ? 0 : 1; A.out.connect(A.ac.destination);
  // the deep engine is there before the engine is made, or the engine goes on without it
  try { try { await A.ac.audioWorklet.addModule(deepUrl); } catch (e) { console.warn('the deep engine did not load', e); } try { await A.ac.audioWorklet.addModule(coldUrl); } catch (e) { console.warn('the cold engine did not load', e); } try { await A.ac.audioWorklet.addModule(knotUrl); } catch (e) { console.warn('the knot did not load', e); } try { await A.ac.audioWorklet.addModule(hoodUrl); } catch (e) { console.warn('the machine under the hood did not load', e); } try { await A.ac.audioWorklet.addModule(heartsUrl); await A.ac.audioWorklet.addModule(numbUrl); await A.ac.audioWorklet.addModule(heartKindUrl); } catch (e) { console.warn('the hearts did not load', e); } try { await A.ac.audioWorklet.addModule(veinsUrl); } catch (e) { console.warn('the veins did not load', e); } try { await A.ac.audioWorklet.addModule(matterUrl); } catch (e) { console.warn('the engine of touch did not load', e); } try { await A.ac.audioWorklet.addModule(fungiUrl); } catch (e) { console.warn('the fungi did not load', e); } try { await A.ac.audioWorklet.addModule(probeUrl); } catch (e) { console.warn('the two microphones did not load', e); } try { await A.ac.audioWorklet.addModule(emfUrl); await A.ac.audioWorklet.addModule(emfMicUrl); } catch (e) { console.warn('the coils did not load', e); } await A.ac.audioWorklet.addModule(engineUrl); A.node = new AudioWorkletNode(A.ac, 'fallow', { numberOfInputs: 0, outputChannelCount: [2] }); A.node.port.onmessage = e => onReply(e.data); A.node.onprocessorerror = e => console.error('the engine stopped', e); A.node.connect(A.out); A.mode = 'worklet'; }
  catch (err) { await deepScript(); await loadScript(engineUrl); A.eng = new globalThis.FallowEngine(A.ac.sampleRate); const sp = A.ac.createScriptProcessor(1024, 0, 2); let c = 0; let ms = 0, fr = 0; sp.onaudioprocess = e => { const o = e.outputBuffer, t0 = performance.now(); A.eng.process(o.getChannelData(0), o.getChannelData(1), o.length); ms += performance.now() - t0; fr += o.length; if (fr >= A.ac.sampleRate) { A.eng.setLoad(ms / (fr / A.ac.sampleRate * 1000)); ms = 0; fr = 0; } if (++c % 2 === 0) seen(A.eng.viz()); }; sp.connect(A.out); A.sp = sp; A.mode = 'page'; }
  // the fine ears and the richer things (engine.js, 'hq'); less of it at once at low quality and on a phone
  A.ready = true; send({ type: 'hq', on: 1, lite: Q.name === 'low' || Q.phone ? 1 : 0 }); for (const [m, t] of queue.splice(0)) send(m, t);
  wake();
}
// A phone that was locked, a call, another app: the sound is stopped for us and nobody starts it again. Any touch or key does, and coming back into view does.
// A.away is the apps' own word that they have put the sound to sleep on purpose (core/native.js).
function wake() { const c = A.ac; if (!c || A.away || c.state === 'running' || c.state === 'closed') return; try { const r = c.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* none */ } }
if (typeof window !== 'undefined') { for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, wake, { capture: true, passive: true }); document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); }); window.addEventListener('pageshow', wake); }
const getWave = (slot, cb, n) => { waveCb[slot] = cb; post({ type: 'wave', slot, n }); };

const setMute = on => { A.muted = !!on; if (A.out) A.out.gain.setTargetAtTime(A.muted ? 0 : 1, A.ac.currentTime, 0.015); };
// the engine itself on the page, for working something out in its own time rather than the world's (the sampler's song written to a file)
const engineClass = async () => { await deepScript(); if (!globalThis.FallowEngine) await loadScript(engineUrl); return globalThis.FallowEngine; };
export { engineClass, A, post, ask, startAudio, getWave, setMute };
import './deep.js';   // the page's side of the deep engine; it speaks through what is above
