
import { skyInfo } from '../world/sky.js';
import { postEvent } from './hands.js';
import { G, bag, carried, say } from './state.js';
import { post } from '../core/audio.js';
const need = n => bag.filter(p => p.name === n);
const voiceHz = (R, Cv) => { let f = 1 / (2 * Math.PI * R * Cv); while (f > 1400) f /= 4; while (f < 28) f *= 4; return f; };
function solderVoice(rp, cp) { const tr = need('transistor'); if (tr.length < 2) return say('A voice needs two transistors.'); if (!G.dbox) G.dbox = { voices: [], fm: 0.2, cross: 0.1, drive: 0.3, dmix: 0, dt: 0.31, dfb: 0.5, dmod: 0.2, built: 0, light: 0 }; if (G.dbox.voices.length >= 8) return say('The board is full.');
  for (const p of [tr[0], tr[1], rp, cp]) bag.splice(bag.indexOf(p), 1); G.dbox.voices.push({ f: voiceHz(rp.val, cp.val), pot: rp.name === 'potentiometer', hold: 1, R: rp.val, C: cp.val }); postEvent('solder'); say('Joint made. ' + Math.round(voiceHz(rp.val, cp.val)) + ' Hz.'); sendBox(); }
function sendBox() { if (!G.dbox) return; const lightBend = G.dbox.light ? 1 + 0.5 * (1 - skyInfo.night) : 1; post({ type: 'lyra', on: G.dbox.built ? 1 : 0, f: G.dbox.voices.map(v => v.f * (v.bend || 1) * lightBend), hold: G.dbox.voices.map(v => v.hold), fm: G.dbox.fm, cross: G.dbox.cross, drive: G.dbox.drive, dmix: G.dbox.dmix, dt: G.dbox.dt, dfb: G.dbox.dfb, dmod: G.dbox.dmod }); }
function finishBox() { if (!G.dbox || G.dbox.voices.length < 2) return say('It needs at least two voices to argue with each other.'); for (const n of ['9V cell', 'speaker cone']) { const p = need(n)[0]; if (!p) return say('It needs a ' + n + '.'); bag.splice(bag.indexOf(p), 1); } const ph = need('photocell')[0]; if (ph) { G.dbox.light = 1; bag.splice(bag.indexOf(ph), 1); } const dc = need('delay chip')[0]; if (dc) { G.dbox.dmix = 0.5; G.dbox.hasDelay = 1; bag.splice(bag.indexOf(dc), 1); } const di = need('diode')[0]; if (di) { G.dbox.drive = 0.8; bag.splice(bag.indexOf(di), 1); }
  G.dbox.built = 1; const I = { id: 'box', name: 'drone box', d: { exc: 'drone', mat: 'metal', size: 1 }, v: { role: 'box', size: 1, mat: 'wood' }, b: null }; G.dbox.inst = I; carried.push(I); sendBox(); say('The box hums. Carry it somewhere and set it down.'); }

export { need, voiceHz, solderVoice, sendBox, finishBox };
