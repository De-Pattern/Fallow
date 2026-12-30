import { catchKey } from './recorder.js';
import { $, clamp } from '../core/util.js';
import { renderer, camera } from '../world/gfx.js';
import { SET, remap, actionOf, waitKey } from './settings.js';
import { photoKey, photoWheel } from './photo.js';
import { drawPanel } from './panels.js';
import { sd, blowDef, touch, strikeObj, takeObj, postEvent } from './hands.js';
import { openPanel, closePanel } from './panels.js';
import { G, P, keys, say, hasStick } from './state.js';
import { post } from '../core/audio.js';
import { recToggle, playToggle, placeToggle, monToggle, gainStep, lookToggle, recKey } from './recorder.js';
import { keep, binToggle, pickSpeaker, setSpeaker, spkToggle } from './space.js';
import { sit, deckKey, takeCassette } from './deck.js';
import { fieldKey, fieldDown, fieldUp } from './field.js';
import { sitTable, tableKey, rigKey } from './table.js';
import { actKey, useObj, tankOut } from './acts.js';
import { deviceKey } from './bench.js';
// keys and mouse buttons offered first to whatever was made after this file: each returns true if it took it
const HOOKS = { key: [], mouse: [], move: [] };
function down(e) { if (e.code === 'Tab') e.preventDefault(); if (!G.started) return; if (e.repeat) return; if (!G.panel && photoKey(e, camera)) return; keys[e.code] = 1; if (catchKey(e)) return;
  if (G.panel === 'rec') { recKey(e); return; } if (G.panel === 'deck') { deckKey(e); return; } if (G.panel === 'table') { tableKey(e); return; } if (G.panel === 'tree' && HOOKS.tree && HOOKS.tree(e)) return; if (G.panel === 'watch' && HOOKS.watch && HOOKS.watch(e)) return; if (e.code === 'Escape') { if (G.panel) closePanel(); else if ($('help').style.display !== 'none') $('help').style.display = 'none'; else if (!G.photo) openPanel('menu'); return; } if (G.panel === 'radio' && HOOKS.radio && HOOKS.radio(e)) return; if (G.panel) { if (e.code === 'Tab') closePanel(); return; }
  if ($('help').style.display !== 'none' && helpKey(e.code)) return; if (e.code === 'ShiftLeft') { const t = performance.now(); G.lope = t - (G.shiftT || 0) < 380; G.shiftT = t; }
  for (const h of HOOKS.key) if (h(e)) return; if (rigKey(e)) return; if (fieldKey(e)) return; if (deviceKey(e)) return; if (actKey(e)) return;
  switch (e.code) { case 'Tab': openPanel('bag'); break; case 'F1': e.preventDefault(); openPanel('settings'); break; case 'KeyT': lookToggle(); break; case 'KeyV': placeToggle(); break; case 'KeyM': monToggle(); break; case 'BracketLeft': gainStep(-2, e.shiftKey); break; case 'BracketRight': gainStep(2, e.shiftKey); break; case 'F3': e.preventDefault(); G.debug = !G.debug; $('dbg').style.display = G.debug ? 'block' : 'none'; break; case 'KeyH': $('help').style.display = $('help').style.display === 'none' ? 'block' : 'none'; $('helpnote').textContent = Object.keys(SET.map).length ? 'Some keys have been changed. This list shows them as they were: F1 shows yours.\n' : ''; break;
    case 'Digit1': if (G.shapeFn) G.shapeFn(); else G.tool = 0; break; case 'Digit2': if (hasStick() || G.mallet) G.tool = 1; else say('You have nothing to hit with. A branch would do.'); break; case 'Digit3': if (G.hasBow) G.tool = 2; else say('No bow yet: a stick and a length of sinew or wire.'); break;
    case 'KeyZ': postEvent('clap', { pan: 0, dist: 0.4 }); G.clapT = performance.now(); break; case 'KeyX': postEvent('snap', { pan: 0.2, dist: 0.3 }); G.clapT = performance.now(); break;
    case 'KeyK': keep(); break; case 'KeyC': setSpeaker(); break; case 'F2': e.preventDefault(); binToggle(); break;
    case 'KeyR': recToggle(); break; case 'KeyP': playToggle(); break;
    case 'KeyF': if (G.target && G.target.cassette) takeCassette(G.target); else if (G.target && G.target.speaker) pickSpeaker(); else if (G.target) takeObj(G.target); break; case 'KeyB': G.blowing = true; break;
    case 'KeyG': if (G.target && !G.target.inst && !G.target.water && !G.target.noWeather) { const o = G.target; o.auto = !o.auto; const d = sd(o); post({ type: 'sus', key: o.id, d, kind: 4, amt: o.auto ? 1 : 0 }); post({ type: 'sus', key: o.id + '~', d: Object.assign({}, o.verbs.includes('w') ? blowDef(o) : d), kind: 5, amt: o.auto ? 1 : 0 }); touch(o.id, o); touch(o.id + '~', o); say(o.auto ? 'Left to the weather: rain will play it, and wind.' : 'Quiet again.'); } break;
    case 'KeyE': if (tankOut()) useObj(tankOut()); else if (G.target) { if (G.target.use) useObj(G.target); else if (G.target.speaker) spkToggle(); else if (G.target.deck) sit(); else if (G.target.table) sitTable(); else if (G.target.bench) openPanel('bench'); else if (G.target.studio) openPanel('studio'); else if (G.target.sleep) { if (G.sleepFn) G.sleepFn(); else { G.tod = (G.tod + 0.25) % 1; say('You sleep. When you wake the light has moved.'); } } else if (G.target.inst && G.target.inst.d.exc === 'drone') openPanel('circuit'); else strikeObj(G.target); } break; } }
// the list of keys is longer than most screens: it scrolls
function helpKey(code) { const h = $('help'), page = h.clientHeight * 0.85, d = { PageDown: page, PageUp: -page, ArrowDown: 60, ArrowUp: -60, Home: -1e6, End: 1e6 }[code]; if (d === undefined) return false; h.scrollTop += d; return true; }
function up(code) { keys[code] = 0; if (code === 'ShiftLeft') G.lope = false; if (code === 'KeyB') G.blowing = false; }
addEventListener('keydown', e => { if (e.code === 'F1') e.preventDefault(); if (G.panel === 'settings' && waitKey(e, drawPanel)) return; down(G.panel ? e : remap(e)); });
addEventListener('keyup', e => { const a = actionOf(e.code); keys[e.code] = 0; if (!G.panel || a === 'KeyB') up(a); else keys[a] = 0; });
// The pointer is held only by a person playing in a window that has the focus. A driven run (a test), or ?nograb in the address, never holds it;
// and it is let go the moment the window loses focus or is hidden.
G.nograb = /[?&]nograb\b/.test(location.search) || !!navigator.webdriver; if (G.nograb) G.locked = true;   // without the pointer held, the mouse still looks, as it would if it were: a held button must not become "drag to look"
const letGo = () => { if (document.pointerLockElement) { G.unlockOk = performance.now(); try { document.exitPointerLock(); } catch (e) { /* nothing held */ } } };
// and with it everything that was held: the release of a key or a button goes to whatever took the focus, and without this he walks on, or the scrape goes on, until that key is pressed again
const dropHeld = () => { for (const k in keys) if (keys[k]) { keys[k] = 0; up(k); } G.lope = false; G.blowing = false; G.drag = false; if (G.rmb) { G.rmb = false; } if (G.started && !G.panel) { try { fieldUp(); } catch (e) { /* nothing drawn */ } } };
addEventListener('blur', () => { letGo(); dropHeld(); }); addEventListener('pagehide', letGo); document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); dropHeld(); } });
const cv = renderer.domElement; cv.addEventListener('click', () => { if (G.started && !G.panel && !G.locked && !G.nograb && document.hasFocus() && cv.requestPointerLock) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} } });
document.addEventListener('pointerlockchange', () => { G.locked = G.nograb || document.pointerLockElement === cv; });
addEventListener('mousemove', e => { if (G.panel) return; for (const h of HOOKS.move) if (h(e)) return; if (G.locked || G.drag) { const mx = e.movementX || 0, my = e.movementY || 0, t = G.photo || P; if (mx) G.mdx = mx; const k = 0.0022 * SET.sens * (G.photo ? G.photo.fov / 60 : 1); t.yaw -= mx * k; t.pitch = clamp(t.pitch - my * k * (SET.invY ? -1 : 1), -1.45, 1.45); if (!G.photo) G.mouseSp += Math.hypot(mx, my); } });
addEventListener('wheel', e => { if (!G.started || G.panel) return; if (!G.photo && $('help').style.display !== 'none' && !(keys.KeyQ || G.blowing)) { $('help').scrollTop += e.deltaY; return; } photoWheel(e); });
// Esc lets the pointer go before the page hears the key: when it goes and nothing else took it, that was Esc
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement || !G.started || G.panel || G.photo) return; const t = performance.now(); if (t - (G.unlockOk || 0) < 400) return; setTimeout(() => { if (!document.pointerLockElement && !G.panel && !G.photo && G.started && document.hasFocus()) openPanel('menu'); }, 60); });
cv.addEventListener('mousedown', e => { if (!G.started || G.panel) return; if (!G.locked) G.drag = true; if (G.photo) { if (e.button === 0 && G.locked) G.photo.snap = 1; return; } for (const h of HOOKS.mouse) { let took = false; try { took = h(e.button); } catch (x) { console.error('a hand failed', x); } if (took) return; } /* one that fails must not take the blow with it */ if (fieldDown(e)) return; if (e.button === 0 && G.target) strikeObj(G.target); else if (e.button === 0) { postEvent('step', { pan: 0, dist: 1 }, { ground: P.ground, vel: 0.5 }); } if (e.button === 2) G.rmb = true; });
addEventListener('mouseup', e => { G.drag = false; if (e.button === 0 && G.started) fieldUp(); if (e.button === 2) G.rmb = false; }); cv.addEventListener('contextmenu', e => e.preventDefault());
$('pclose').addEventListener('click', closePanel);

// the same doors for a gamepad: actions by their own names, and the two mouse buttons
const io = { down: (code, shift) => down({ code, shiftKey: !!shift, repeat: false, preventDefault() {} }), up, mouse: (b, on) => { if (on) cv.dispatchEvent(new MouseEvent('mousedown', { button: b, bubbles: true })); else dispatchEvent(new MouseEvent('mouseup', { button: b, bubbles: true })); } };

export { cv, io, HOOKS };
