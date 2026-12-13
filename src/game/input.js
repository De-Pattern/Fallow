import { $, clamp } from '../core/util.js';
import { renderer } from '../world/gfx.js';
import { sd, blowDef, touch, strikeObj, takeObj, postEvent } from './hands.js';
import { openPanel, closePanel } from './panels.js';
import { G, P, keys, say, hasStick } from './state.js';
import { post } from '../core/audio.js';
import { recToggle, playToggle, placeToggle, monToggle, gainStep, lookToggle, recKey } from './recorder.js';
import { keep, binToggle, pickSpeaker, setSpeaker, spkToggle } from './space.js';
import { sit, deckKey, takeCassette } from './deck.js';
addEventListener('keydown', e => { if (e.code === 'Tab') e.preventDefault(); if (!G.started) return; if (e.repeat) return; keys[e.code] = 1;
  if (G.panel === 'rec') { recKey(e); return; } if (G.panel === 'deck') { deckKey(e); return; } if (e.code === 'Escape') { if (G.panel) closePanel(); return; } if (G.panel) { if (e.code === 'Tab') closePanel(); return; }
  switch (e.code) { case 'Tab': openPanel('bag'); break; case 'KeyT': lookToggle(); break; case 'KeyV': placeToggle(); break; case 'KeyM': monToggle(); break; case 'BracketLeft': gainStep(-2, e.shiftKey); break; case 'BracketRight': gainStep(2, e.shiftKey); break; case 'F3': e.preventDefault(); G.debug = !G.debug; $('dbg').style.display = G.debug ? 'block' : 'none'; break; case 'KeyH': $('help').style.display = $('help').style.display === 'none' ? 'block' : 'none'; break;
    case 'Digit1': G.tool = 0; break; case 'Digit2': if (hasStick()) G.tool = 1; else say('You have nothing to hit with. A branch would do.'); break; case 'Digit3': if (G.hasBow) G.tool = 2; else say('No bow yet: a stick and a length of sinew or wire.'); break;
    case 'KeyZ': postEvent('clap', { pan: 0, dist: 0.4 }); G.clapT = performance.now(); break; case 'KeyX': postEvent('snap', { pan: 0.2, dist: 0.3 }); G.clapT = performance.now(); break;
    case 'KeyK': keep(); break; case 'KeyC': setSpeaker(); break; case 'F2': e.preventDefault(); binToggle(); break;
    case 'KeyR': recToggle(); break; case 'KeyP': playToggle(); break;
    case 'KeyF': if (G.target && G.target.cassette) takeCassette(G.target); else if (G.target && G.target.speaker) pickSpeaker(); else if (G.target) takeObj(G.target); break; case 'KeyB': G.blowing = true; break;
    case 'KeyG': if (G.target && !G.target.inst && !G.target.water) { const o = G.target; o.auto = !o.auto; const d = sd(o); post({ type: 'sus', key: o.id, d, kind: 4, amt: o.auto ? 1 : 0 }); post({ type: 'sus', key: o.id + '~', d: Object.assign({}, o.verbs.includes('w') ? blowDef(o) : d), kind: 5, amt: o.auto ? 1 : 0 }); touch(o.id, o); touch(o.id + '~', o); say(o.auto ? 'Left to the weather: rain will play it, and wind.' : 'Quiet again.'); } break;
    case 'KeyE': if (G.target) { if (G.target.speaker) spkToggle(); else if (G.target.deck) sit(); else if (G.target.bench) openPanel('circuit'); else if (G.target.studio) openPanel('studio'); else if (G.target.sleep) { G.tod = (G.tod + 0.25) % 1; say('You sleep. When you wake the light has moved.'); } else if (G.target.inst && G.target.inst.d.exc === 'drone') openPanel('circuit'); else strikeObj(G.target); } break; } });
addEventListener('keyup', e => { keys[e.code] = 0; if (e.code === 'KeyB') G.blowing = false; });
const cv = renderer.domElement; cv.addEventListener('click', () => { if (G.started && !G.panel && !G.locked && cv.requestPointerLock) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} } });
document.addEventListener('pointerlockchange', () => { G.locked = document.pointerLockElement === cv; });
addEventListener('mousemove', e => { if (G.panel) return; if (G.locked || G.drag) { const mx = e.movementX || 0, my = e.movementY || 0; P.yaw -= mx * 0.0022; P.pitch = clamp(P.pitch - my * 0.0022, -1.45, 1.45); G.mouseSp += Math.hypot(mx, my); } });
cv.addEventListener('mousedown', e => { if (!G.started || G.panel) return; if (!G.locked) G.drag = true; if (e.button === 0 && G.target) strikeObj(G.target); else if (e.button === 0) { postEvent('step', { pan: 0, dist: 1 }, { ground: P.ground, vel: 0.5 }); } if (e.button === 2) G.rmb = true; });
addEventListener('mouseup', e => { G.drag = false; if (e.button === 2) G.rmb = false; }); cv.addEventListener('contextmenu', e => e.preventDefault());
$('pclose').addEventListener('click', closePanel);

export { cv };
