// M7: what the player can set. Keys are remapped by exchanging two physical keys, so every action always has exactly one key
// and no two actions ever share one. Out in the world every key goes through `remap`; at the recorder's own keys, the four-track
// and the table the keys are the machine's and stay where they are.
import { NATIVE } from '../core/native.js';
import { Q, setQuality, LOOKS } from '../core/quality.js'; import { DOG, setDog } from '../core/whichdog.js';
import { save } from './save.js';
import { G } from './state.js';
// what loads the page again first keeps the game, as the words beside the buttons say (it used to be left to the page's going away, which does not wait for it: up to 20 s were lost). A save already under way is waited for, and nothing is waited for longer than 6 s
let going = 0; function kept(then) { if (going) return; if (!G.started) { then(); return; } going = 1; const t0 = performance.now(), end = () => { going = 0; then(); }, turn = () => { let out = 0; const late = setTimeout(() => { if (!out) { out = 1; end(); } }, Math.max(0, 6000 - performance.now() + t0)); save().then(ok => { if (out) return; out = 1; clearTimeout(late); if (ok || performance.now() - t0 > 5000) end(); else setTimeout(turn, 250); }); }; turn(); }
const ACTIONS = [['KeyW', 'walk forward'], ['KeyS', 'walk back'], ['KeyA', 'step left'], ['KeyD', 'step right'], ['Space', 'jump'], ['KeyC', 'crouch · lay down (loudspeaker, stone, peg)'],
  ['KeyF', 'take · tear · fill'], ['KeyE', 'use'], ['KeyG', 'leave to the weather'], ['KeyB', 'blow (hold)'], ['KeyZ', 'clap'], ['KeyX', 'snap fingers'], ['KeyQ', 'raise the recorder (hold) · roll, shake'], ['KeyU', 'crumple, crush'],
  ['KeyR', 'record / stop'], ['KeyP', 'play the take'], ['KeyJ', 'keep the offered sound'], ['KeyT', 'look at the recorder'], ['KeyV', 'set the recorder down'], ['KeyM', 'phones on / off'], ['KeyK', 'keep the room or the thing'],
  ['KeyI', 'use a soldered device'], ['KeyN', 'press a take into a stone · retie'], ['KeyY', 'next stone'], ['KeyL', 'loop what you do'], ['KeyO', 'remember a passage'],
  ['Digit1', 'hands'], ['Digit2', 'stick'], ['Digit3', 'bow'], ['Digit4', 'pegs and tape'], ['Digit5', 'the watch'], ['Digit6', 'contact microphone'], ['Digit7', 'hydrophone'], ['Digit9', 'EMF microphone'], ['Digit8', 'tip or side of what is held'], ['Tab', 'bag'], ['KeyH', 'the list of controls'], ['F4', 'photo mode']];
const FIXED = new Set(['Escape', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'F1', 'F5', 'F9', 'F10', 'F11', 'F12']);
const SET = { sens: 1, invY: 0, plain: 0, oldTouch: 0, noSpot: 0, map: {}, wait: null };   // map: the action's own key -> the key that does it now (only where they differ)
try { const s = JSON.parse(localStorage.getItem('fallow.set') || 'null'); if (s) { SET.sens = +s.sens || 1; SET.invY = s.invY ? 1 : 0; SET.plain = s.plain ? 1 : 0; SET.oldTouch = s.oldTouch ? 1 : 0; SET.noSpot = s.noSpot ? 1 : 0; SET.map = s.map || {}; } } catch (e) { /* no storage */ }
let inv = {}; const rebuild = () => { inv = {}; for (const a in SET.map) inv[SET.map[a]] = a; }; rebuild();
const keep = () => { try { localStorage.setItem('fallow.set', JSON.stringify({ sens: SET.sens, invY: SET.invY, plain: SET.plain, oldTouch: SET.oldTouch, noSpot: SET.noSpot, map: SET.map })); } catch (e) { /* ignore */ } };
const keyFor = a => SET.map[a] || a, actionOf = k => inv[k] || k;
// bind: the key `k` now does action `a`; whatever `k` did before goes to the key `a` had
function bind(a, k) { if (FIXED.has(k)) return false; const old = keyFor(a), b = actionOf(k); if (old === k) return true; const put = (act, key) => { if (act === key) delete SET.map[act]; else SET.map[act] = key; }; put(a, k); put(b, old); rebuild(); keep(); return true; }
function resetKeys() { SET.map = {}; rebuild(); keep(); }
const proxy = (e, code) => ({ code, key: e.key, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey, repeat: e.repeat, target: e.target, preventDefault: () => e.preventDefault() });
const remap = e => { const c = actionOf(e.code); return c === e.code ? e : proxy(e, c); };
const NAMES = { Space: 'Space', Tab: 'Tab', BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", Backquote: '`', Backslash: '\\', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: 'Enter', Backspace: 'Bksp', Delete: 'Del' };
const keyName = a => { const k = keyFor(a); return NAMES[k] || k.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num '); };
const PADHELP = [['left stick', 'walk (press: run)'], ['right stick', 'look (press: raise the recorder)'], ['RT', 'strike, pluck, throw'], ['LT', 'scrape or bow (hold)'], ['LB', 'blow (hold)'], ['RB', 'record / stop'], ['A', 'jump'], ['B', 'crouch · lay down'], ['X', 'take'], ['Y', 'use'], ['up', 'next tool'], ['down', 'keep the offered sound'], ['left', 'clap'], ['right', 'play the take'], ['Back', 'bag'], ['Start', 'settings']];
// the panel
function drawSettings(host, el, slider, redraw, rec) { const S = el('div', 'wide');
  S.append(el('h3', '', 'Picture')); const q = el('div', 'btns'); for (const n of ['low', 'medium', 'high']) q.append(el('button', !Q.look && Q.name === n ? 'on' : '', n, () => kept(() => setQuality(n)))); for (const n in LOOKS) q.append(el('button', Q.look === n ? 'on' : '', LOOKS[n], () => kept(() => setQuality(n)))); q.append(el('span', 'dim', 'changing it loads the page again; the game is kept first')); S.append(q);
  // the island is seen faintly as if on an old tape (src/island/grade.js); for anyone it bothers, plain
  const ip = el('div', 'btns'); ip.append(el('span', '', 'island picture'), el('button', SET.plain ? '' : 'on', 'as intended', () => { SET.plain = 0; keep(); redraw(); }), el('button', SET.plain ? 'on' : '', 'plain', () => { SET.plain = 1; keep(); redraw(); })); S.append(ip);
  { const pk = el('div', 'btns'); pk.append(el('span', '', 'place in the corner of pictures'), el('button', SET.noSpot ? '' : 'on', 'on', () => { SET.noSpot = 0; keep(); redraw(); }), el('button', SET.noSpot ? 'on' : '', 'off', () => { SET.noSpot = 1; keep(); redraw(); })); S.append(pk); }
  { const dg = el('div', 'btns'); dg.append(el('span', '', 'Oliver'), el('button', DOG === 'new' ? 'on' : '', 'new', () => kept(() => setDog('new'))), el('button', DOG === 'old' ? 'on' : '', 'as he was', () => kept(() => setDog('old'))), el('span', 'dim', 'loads the page again; the game is kept first')); S.append(dg); }
  if (NATIVE.sendLog) { const lg = el('div', 'btns'); lg.append(el('span', '', 'if the phone closes the game'), el('button', '', 'send the log', () => NATIVE.sendLog())); S.append(lg); }
  S.append(el('h3', '', 'Things you touch')); const tp = el('div', 'btns'); for (const [v, t] of [[0, 'new sound'], [1, 'as they were']]) tp.append(el('button', SET.oldTouch === v ? 'on' : '', t, () => { SET.oldTouch = v; keep(); if (G.applyTouch) G.applyTouch(); redraw(); })); tp.append(el('span', 'dim', 'heard at once: change it and strike the same thing again')); S.append(tp);
  S.append(el('h3', '', 'Looking')); const l = el('div', 'btns'); l.append(slider('mouse and stick', SET.sens, 0.3, 3, v => { SET.sens = v; keep(); }, v => (+v).toFixed(2) + '×'), el('button', SET.invY ? 'on' : '', 'up is down', () => { SET.invY = SET.invY ? 0 : 1; keep(); redraw(); })); S.append(l);
  S.append(el('h3', '', 'The recorder, when it has heard something')); const c = el('div', 'btns'); for (const [k, t] of [['ask', 'offer it'], ['keep', 'always keep it'], ['off', 'never offer']]) c.append(el('button', rec.catch === k ? 'on' : '', t, () => { rec.catch = k; rec.offer = null; redraw(); })); S.append(c);
  S.append(el('h3', '', 'Keys')); S.append(el('p', 'dim', SET.wait ? 'Press the key for: ' + ACTIONS.find(a => a[0] === SET.wait)[1] + '   (Esc leaves it as it is)' : 'Click one, then press the key you want. The key it takes gives up its place in exchange. Shift, Esc and the keys on the recorder, the four-track and the table stay as they are.'));
  const g = el('div'); g.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:3px 18px'; for (const [a, name] of ACTIONS) { const r = el('div', 'row' + (SET.wait === a ? ' on' : '') + (SET.map[a] ? ' on2' : ''), '', () => { SET.wait = SET.wait === a ? null : a; redraw(); }), k = el('span', 'num', keyName(a)); k.style.cssText = 'display:inline-block;width:52px;text-align:left'; r.append(el('span', '', name), k); r.dataset.act = a; g.append(r); } S.append(g);
  const b = el('div', 'btns'); b.append(el('button', '', 'the keys as they were', () => { resetKeys(); SET.wait = null; redraw(); })); S.append(b);
  S.append(el('h3', '', 'Gamepad')); const pads = (navigator.getGamepads ? [...navigator.getGamepads()] : []).filter(Boolean); S.append(el('p', 'dim', pads.length ? 'Found: ' + pads[0].id.slice(0, 60) : 'None found. Plug one in and press a button on it. The first click to walk in must still be the mouse.'));
  const pg = el('div'); pg.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:2px 18px;opacity:.8'; for (const [k, t] of PADHELP) { const r = el('div'), kk = el('span', 'num', k); kk.style.cssText = 'display:inline-block;width:92px'; r.append(kk, el('span', '', t)); pg.append(r); } S.append(pg);
  host.append(S); }
// a key pressed while the panel waits for one
function waitKey(e, redraw) { if (!SET.wait) return false; e.preventDefault(); if (e.code !== 'Escape' && !bind(SET.wait, e.code)) return true; SET.wait = null; redraw(); return true; }
void G;

export { SET, ACTIONS, PADHELP, remap, bind, resetKeys, keyFor, actionOf, keyName, drawSettings, waitKey };
