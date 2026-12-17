// A compass, and no map: a short strip at the top of the screen with the way you face in the middle of it, sliding as you turn. North is where the country's -z is,
// as its words have always had it (the old trees are east of the fire, the frozen tarn west).
import { $ } from '../core/util.js';
import { G, P } from './state.js';
const NAMES = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], STEP = 52, TURN = STEP * 8, CP = { el: null, in: null, x: null, on: 0 };
{ const el = document.createElement('div'), inn = document.createElement('div'); el.id = 'compass'; el.setAttribute('aria-hidden', 'true'); let h = ''; for (let i = -8; i < 16; i++) { const n = NAMES[((i % 8) + 8) % 8]; h += '<span class="' + (n === 'N' ? 'n' : n.length > 1 ? 'q' : '') + '" style="left:' + i * STEP + 'px">' + n + '</span><i style="left:' + (i + 0.5) * STEP + 'px"></i>'; } inn.innerHTML = h; el.append(inn); $('hud').append(el); CP.el = el; CP.in = inn; el.style.display = 'none'; }
// degrees clockwise from north
const bearing = () => ((-P.yaw * 180 / Math.PI) % 360 + 360) % 360, facing = () => NAMES[Math.round(bearing() / 45) % 8];
function updateCompass() { const on = G.started && !G.photo ? 1 : 0; if (on !== CP.on) { CP.on = on; CP.el.style.display = on ? '' : 'none'; } if (!on) return; const x = Math.round(-bearing() / 360 * TURN * 2) / 2; if (x === CP.x) return; CP.x = x; CP.in.style.transform = 'translateX(' + x + 'px)'; }
export { CP as COMPASS, bearing, facing, updateCompass };
