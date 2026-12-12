import { $, clamp } from '../core/util.js';
import { renderer } from '../world/gfx.js';
import { sd, blowDef, touch, strikeObj, takeObj, postEvent } from './hands.js';
import { openPanel, closePanel } from './panels.js';
import { G, P, keys, say, hasStick } from './state.js';
import { A, post } from '../core/audio.js';
addEventListener('keydown', e => { if (e.code === 'Tab') e.preventDefault(); if (!G.started) return; if (e.repeat) return; keys[e.code] = 1;
  if (e.code === 'Escape') { if (G.panel) closePanel(); return; } if (G.panel) { if (e.code === 'Tab' || e.code === 'KeyT' && G.panel === 'tapes') closePanel(); return; }
  switch (e.code) { case 'Tab': openPanel('bag'); break; case 'KeyT': openPanel('tapes'); break; case 'F3': e.preventDefault(); G.debug = !G.debug; $('dbg').style.display = G.debug ? 'block' : 'none'; break; case 'KeyH': $('help').style.display = $('help').style.display === 'none' ? 'block' : 'none'; break;
    case 'Digit1': G.tool = 0; break; case 'Digit2': if (hasStick()) G.tool = 1; else say('You have nothing to hit with. A branch would do.'); break; case 'Digit3': if (G.hasBow) G.tool = 2; else say('No bow yet: a stick and a length of sinew or wire.'); break;
    case 'KeyZ': postEvent('clap', { pan: 0, dist: 0.4 }); break; case 'KeyX': postEvent('snap', { pan: 0.2, dist: 0.3 }); break;
    case 'KeyR': if (A.viz.rec >= 0) { post({ type: 'rec', on: 0 }); say('Stopped. Tape ' + (A.viz.rec + 1) + '.'); } else { let s = A.viz.tapes.findIndex(t => !t); if (s < 0) s = (G.lastTape + 1) % 8; G.lastTape = s; post({ type: 'rec', on: 1, slot: s }); say('Recording to tape ' + (s + 1) + '.'); } break;
    case 'KeyP': if (G.lastTape >= 0) post({ type: 'tapePlay', i: 0, slot: G.lastTape, rate: 1, loop: 0 }); break;
    case 'KeyF': if (G.target) takeObj(G.target); break; case 'KeyB': G.blowing = true; break;
    case 'KeyG': if (G.target && !G.target.inst && !G.target.water) { const o = G.target; o.auto = !o.auto; const d = sd(o); post({ type: 'sus', key: o.id, d, kind: 4, amt: o.auto ? 1 : 0 }); post({ type: 'sus', key: o.id + '~', d: Object.assign({}, o.verbs.includes('w') ? blowDef(o) : d), kind: 5, amt: o.auto ? 1 : 0 }); touch(o.id, o); touch(o.id + '~', o); say(o.auto ? 'Left to the weather: rain will play it, and wind.' : 'Quiet again.'); } break;
    case 'KeyE': if (G.target) { if (G.target.bench) openPanel('circuit'); else if (G.target.studio) openPanel('studio'); else if (G.target.sleep) { G.tod = (G.tod + 0.25) % 1; say('You sleep. When you wake the light has moved.'); } else if (G.target.inst && G.target.inst.d.exc === 'drone') openPanel('circuit'); else strikeObj(G.target); } break; } });
addEventListener('keyup', e => { keys[e.code] = 0; if (e.code === 'KeyB') G.blowing = false; });
const cv = renderer.domElement; cv.addEventListener('click', () => { if (G.started && !G.panel && !G.locked && cv.requestPointerLock) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} } });
document.addEventListener('pointerlockchange', () => { G.locked = document.pointerLockElement === cv; });
addEventListener('mousemove', e => { if (G.panel) return; if (G.locked || G.drag) { const mx = e.movementX || 0, my = e.movementY || 0; P.yaw -= mx * 0.0022; P.pitch = clamp(P.pitch - my * 0.0022, -1.45, 1.45); G.mouseSp += Math.hypot(mx, my); } });
cv.addEventListener('mousedown', e => { if (!G.started || G.panel) return; if (!G.locked) G.drag = true; if (e.button === 0 && G.target) strikeObj(G.target); else if (e.button === 0) { postEvent('step', { pan: 0, dist: 1 }, { ground: P.ground, vel: 0.5 }); } if (e.button === 2) G.rmb = true; });
addEventListener('mouseup', e => { G.drag = false; if (e.button === 2) G.rmb = false; }); cv.addEventListener('contextmenu', e => e.preventDefault());
$('pclose').addEventListener('click', closePanel);

export { cv };
