// Captions drawn by the page over a close view. On a phone the lettering printed on the sampler and on a tree's face is a few pixels high, so every control gets
// its name beside it in the page's own type: sharp at any size, and turned with the view when the phone stands on its end. While a knob is under the finger its
// name and value stand at the top of the glass, fixed in width so the figures never push each other about.
import * as THREE from 'three';
import { Q } from '../core/quality.js';
import { renderer } from '../world/gfx.js';

const V = new THREE.Vector3(), sets = {}, C = { n: 0, read: '', readT: 0, el: null };
const small = () => Q.phone || (typeof document !== 'undefined' && document.body.classList.contains('touch') && Math.min(innerWidth, innerHeight) < 620);
// list: [text, x, y, z, dx, dy, side] in the view's own space; the caption sits at (x + dx, y + dy)
function caps(id, show, cam, list, px) {
  let S = sets[id]; if (!S) { if (!show) return 0; const box = document.createElement('div'); box.id = id; box.style.cssText = 'position:fixed;inset:0;z-index:6;pointer-events:none'; document.body.append(box); S = sets[id] = { box, els: [] }; }
  S.box.style.display = show ? 'block' : 'none'; if (!show) return 0;
  const b = renderer.domElement.getBoundingClientRect(), at = (x, y, z) => { V.set(x, y, z).project(cam); return [b.left + (V.x * 0.5 + 0.5) * b.width, b.top + (0.5 - V.y * 0.5) * b.height]; };
  list.forEach((it, i) => { let e = S.els[i]; if (!e) { e = S.els[i] = document.createElement('span'); e.style.cssText = 'position:absolute;left:0;top:0;white-space:pre;font:600 ' + (px || 9) + 'px ui-monospace,Consolas,monospace;letter-spacing:.04em;color:#efe9d6;background:rgba(8,9,9,.66);padding:1px 3px;border-radius:2px'; S.box.append(e); }
    if (e._t !== it[0]) { e._t = it[0]; e.textContent = it[0]; } const p = at(it[1] + (it[4] || 0), it[2] + (it[5] || 0), it[3]), c = at(it[1], it[2], it[3]), d = at(it[1], it[2] - 0.1, it[3]), a = Math.atan2(d[1] - c[1], d[0] - c[0]) * 180 / Math.PI - 90; if (it[6]) { const l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1, half = (it[0].length * ((px || 9) * 0.64) + 6) / 2 * it[6]; p[0] += (d[1] - c[1]) / l * half; p[1] += -(d[0] - c[0]) / l * half; }   // it[6]: the caption starts (1) or ends (-1) at its point instead of being centred on it
    e.style.display = 'block'; e.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px) translate(-50%,-50%) rotate(' + a.toFixed(1) + 'deg)'; });
  for (let i = list.length; i < S.els.length; i++) S.els[i].style.display = 'none'; C.n = list.length; return list.length; }
// the name and value of the knob being turned
function readout(text) { if (typeof document === 'undefined') return; if (!C.el) { const e = C.el = document.createElement('div'); e.id = 'knobread'; e.style.cssText = 'position:fixed;left:50%;top:9%;transform:translateX(-50%);z-index:7;pointer-events:none;white-space:pre;font:600 15px ui-monospace,Consolas,monospace;letter-spacing:.08em;color:#f3eeda;background:rgba(8,9,9,.78);border:1px solid #5a2a24;padding:6px 12px;display:none'; document.body.append(e); }
  C.read = text; C.el.textContent = text; C.el.style.display = 'block'; clearTimeout(C.readT); C.readT = setTimeout(() => { C.el.style.display = 'none'; C.read = ''; }, 1400); }
export { caps, readout, small, C as CAPS };
