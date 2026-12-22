// M7: the first minutes. No page of instructions: one short line at a time, each gone as soon as you have done the thing.
// The fire, one thing to strike, the recorder, one thing to take. After that H lists the rest.
import * as THREE from 'three';
import { $ } from '../core/util.js';
import { MAT3, mesh, scene } from '../world/gfx.js';
import { objs, addObj } from '../world/things.js';
import { G, P, bag, carried, touched } from './state.js';
import { CAMP } from './camp.js';
import { R } from './recorder.js';
import { keyName } from './settings.js';
import { touchWords } from './touch.js';
// one thing at the fire that rings: a kettle on a stone
const kettle = (() => { const g = new THREE.Group(), x = CAMP.x + 1.05, z = CAMP.z + 0.55, y = CAMP.y; g.position.set(x, y, z); mesh(new THREE.SphereGeometry(0.15, 14, 10).scale(1, 0.8, 1), MAT3.iron || MAT3.rust, 0, 0.22, 0, g); const sp = mesh(new THREE.CylinderGeometry(0.014, 0.03, 0.2, 6), MAT3.iron || MAT3.rust, 0.19, 0.25, 0, g); sp.rotation.z = -0.9; const h = mesh(new THREE.TorusGeometry(0.11, 0.008, 5, 14, Math.PI), MAT3.iron || MAT3.rust, 0, 0.32, 0, g); h.rotation.y = 1.571; mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.1, 8), MAT3.stone || MAT3.rust, 0, 0.05, 0, g); scene.add(g);
  return addObj({ name: 'kettle', mat: 'iron', size: 0.45, mesh: g, pos: new THREE.Vector3(x, y + 0.24, z), r: 0.32, verbs: 'srw', far: 3.2, d: { ring: 1.4 } }); })();
const F = { t: 0, files: 0, bag: 0, el: null, last: '' };
function startFirst(fresh, kept) { if (fresh || (G.first === undefined && !kept)) G.first = 0; else if (G.first === undefined) G.first = 9; F.t = 0; F.files = R.files.length; F.bag = held(); }
const held = () => bag.length + carried.length + (G.hand ? 1 : 0);
const K = a => '[' + keyName(a) + ']';
// the teaching line stands on top of the look-at prompt, however many lines that has, and comes back down when it is empty
function place() { const p = G.touch ? $('tacts') : $('prompt'); if (!p) return; const t = G.touch ? p.innerText : p.textContent; if (t === F.pt) return; F.pt = t; F.el.style.bottom = t ? Math.round(innerHeight - p.getBoundingClientRect().top + 12) + 'px' : ''; }
addEventListener('resize', () => { F.pt = null; });
function show(s) { if (!F.el) { F.el = document.createElement('div'); F.el.id = 'teach'; $('hud').append(F.el); } if (G.touch && s) s = touchWords(s); place(); if (s !== F.last) { F.last = s; F.el.textContent = s; F.el.style.opacity = s ? 1 : 0; } }
function step(n) { G.first = n; F.t = 0; F.files = R.files.length; F.bag = held(); }
function updateFirst(dt) { if (G.started && G.boatHint && !G.panel && !G.photo) { const h = G.boatHint(); if (h) { show(h); return; } } if (G.started && G.wayHint && !G.panel && !G.photo) { const h = G.wayHint(); if (h) { show(h); return; } } if (!G.started || G.first === undefined || G.first >= 9) { if (F.last) show(''); return; } if (G.panel && G.first !== 4) { show(''); return; } if (G.photo) { show(''); return; } F.t += dt; const d = Math.hypot(P.x - CAMP.x, P.z - CAMP.z);
  switch (G.first) {
    case 0: show(F.t > 2.5 ? K('KeyW') + K('KeyA') + K('KeyS') + K('KeyD') + '  the fire' : ''); if (d < 3.6) step(1); break;
    case 1: show(G.target === kettle ? '[left button]  the kettle' : 'the kettle, by the fire'); if (touched.has(kettle.id)) step(2); else if (F.t > 6 && [...touched.values()].some(e => e && e.o && e.o.pos && !e.o.being)) step(2); break;
    case 2: if (R.files.length > F.files) { step(3); break; } show(R.offer ? K('KeyJ') + '  keep that sound' : F.t > 12 || R.catch !== 'ask' ? K('KeyR') + '  record   ' + K('KeyR') + '  stop' : F.t > 1.2 ? 'the recorder heard it' : ''); if (F.t > 75) step(3); break;
    case 3: { const o = G.target; show(o && (o.take || o.tear) ? K('KeyF') + '  take it' : 'a branch, a stone'); if (held() > F.bag) step(4); break; }
    case 4: show(G.panel ? '' : d < 3.6 && G.target && G.target.studio ? K('KeyE') + '  at the fire' : 'back to the fire'); if (G.panel === 'studio' || G.panel === 'bag' || F.t > 90) { step(8); } break;
    case 8: show(G.panel ? '' : K('KeyH') + '  everything else'); if (F.t > 9) { step(9); show(''); } break; } }
void objs;

export { startFirst, updateFirst, kettle, F as FIRST };
