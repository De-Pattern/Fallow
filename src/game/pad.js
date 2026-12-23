// M7: a gamepad (the standard layout). Sticks walk and look; buttons press the same actions the keys do, so nothing is played differently.
import { clamp } from '../core/util.js';
import { G, P, keys } from './state.js';
import { SET } from './settings.js';
const PAD = { on: false, was: [], id: '' }, dz = v => Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84;
// button index -> [kind, what]: tap presses an action once, hold keeps a key down, 'lmb' and 'rmb' are the two mouse buttons
const BTN = { 0: ['hold', 'Space'], 1: ['tap', 'KeyC'], 2: ['tap', 'KeyF'], 3: ['tap', 'KeyE'], 4: ['hold', 'KeyB'], 5: ['tap', 'KeyR'], 6: ['rmb'], 7: ['lmb'], 8: ['tap', 'Tab'], 9: ['tap', 'F1'], 10: ['hold', 'ShiftLeft'], 11: ['hold', 'KeyQ'], 12: ['tool'], 13: ['tap', 'KeyJ'], 14: ['tap', 'KeyZ'], 15: ['tap', 'KeyP'] };
function updatePad(dt, io) { const pads = navigator.getGamepads ? navigator.getGamepads() : [], p = [...pads].find(q => q && q.connected && q.buttons.length >= 10 && q.mapping === 'standard') || [...pads].find(q => q && q.connected && q.buttons.length >= 10 && !/wheel|throttle|hotas|pedal|vjoy/i.test(q.id)); if (!p) { if (PAD.on) { PAD.on = false; G.padX = G.padZ = 0; /* pulled out with something held: let it all go */ for (const i in BTN) if (PAD.was[i]) { PAD.was[i] = false; const [kind, code] = BTN[i]; if (kind === 'hold') { if (code === 'ShiftLeft') { keys.ShiftLeft = 0; G.lope = false; } else io.up(code); } else if (kind === 'rmb') io.mouse(2, false); else if (kind === 'lmb') io.mouse(0, false); } } return; } PAD.on = true; PAD.id = p.id;
  const ax = p.axes, lx = dz(ax[0] || 0), ly = dz(ax[1] || 0), rx = dz(ax[2] || 0), ry = dz(ax[3] || 0); G.padX = lx; G.padZ = -ly;
  if (G.started && !G.panel) { const s = 2.6 * SET.sens * dt, t = G.photo || P; t.yaw -= rx * Math.abs(rx) * s; t.pitch = clamp(t.pitch - ry * Math.abs(ry) * s * (SET.invY ? -1 : 1), -1.45, 1.45); if (rx || ry) G.mouseSp += Math.hypot(rx, ry) * 600 * dt; }
  for (const i in BTN) { const b = p.buttons[i], on = !!b && (b.pressed || b.value > 0.5), was = !!PAD.was[i]; if (on === was) continue; PAD.was[i] = on; const [kind, code] = BTN[i]; if (!G.started) continue;
    /* a page of buttons is up: the cross goes from one to the next, the first button presses, the second closes */ if (G.panel && on && G.panelStep && !document.body.classList.contains('benching') && document.getElementById('panel').style.display === 'block') { const d = { 12: [0, -1], 13: [0, 1], 14: [-1, 0], 15: [1, 0] }[i]; if (d) { G.panelStep(...d); continue; } if (i === '0') { G.panelPress(); continue; } if (i === '1') { document.getElementById('pclose').click(); continue; } }
    if (kind === 'tap') { if (on) { io.down(code); io.up(code); } } else if (kind === 'hold') { if (code === 'ShiftLeft') { keys.ShiftLeft = on ? 1 : 0; const t = performance.now(); if (on) { G.lope = t - (PAD.shT || 0) < 380; PAD.shT = t; } else G.lope = false; } else if (on) io.down(code); else io.up(code); }
    else if (kind === 'lmb') io.mouse(0, on); else if (kind === 'rmb') io.mouse(2, on); else if (kind === 'tool' && on) io.down('Digit' + (1 + (G.tool + 1) % 4)); } }

export { PAD, BTN, updatePad };
