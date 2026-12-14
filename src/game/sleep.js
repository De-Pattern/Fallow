// Sleeping. At the bedroll (E) the phones and the recorder are put down on it, Oliver settles on it beside them, and the picture goes soft and dark. While you
// are under, what you have made can be carried out of the game as files: the recorder's takes as a zip of WAVs, the four-track's tape (a mix, and its four
// tracks apart), and whatever the sampler last caught. Then you wake: later the same day, or at first light.
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { scene } from '../world/gfx.js';
import { U } from '../world/uniforms.js';
import { MODELS, CLIPS } from '../world/assets.js';
import { objs } from '../world/things.js';
import { groundH } from '../world/land.js';
import { A, ask } from '../core/audio.js';
import { wavBytes, zipBytes, download, safe } from '../core/wav.js';
import { G, P, say } from './state.js';
import { R, placeAt, pickUp } from './recorder.js';
import { OLIVER } from './dog.js';
import { BOX, saveCap } from './box.js';

const bed = objs.find(o => o.sleep), S = { on: false, t: 0, k: 0, put: false, busy: '', done: [], naps: 0 }, V3 = THREE.Vector3;
// the bedroll lies under the tarp, in the tarp's own frame: along its length, a little back from its open side. What is put down goes on it, in that frame
const B = bed ? bed.pos : new V3(), by = bed ? B.y - 0.3 : 0, grp = new THREE.Group(); grp.position.set(B.x, by, B.z); grp.rotation.y = 0.6; grp.visible = false; scene.add(grp); grp.updateMatrixWorld(true); const at = (x, y, z) => grp.localToWorld(new V3(x, y, z)), LIE = at(0.15, 0, -2.25), BEDC = at(0, 0.2, -0.6); void groundH;
U.clear.value[1].set(BEDC.x, BEDC.z, 2.3);   // lain-on ground under the tarp: no blade comes up through the bedroll or what is on it
let mixer = null; { const d = MODELS.made_oliver_sleep; if (d) { d.traverse(c => { if (c.isMesh) { c.castShadow = true; c.frustumCulled = false; } }); // his body under the coat stands proud of it in one place, behind the head, as a bare dome: what of the body rises above the coat is pressed down under it
    d.updateMatrixWorld(true); d.traverse(c => { if (!c.isMesh || c.name !== 'body') return; c.geometry.computeBoundingBox(); const lb = c.geometry.boundingBox, wb = new THREE.Box3().setFromObject(c), ky = (wb.max.y - wb.min.y) / Math.max(1e-9, lb.max.y - lb.min.y), pos = c.geometry.attributes.position, TOP = 0.122; let n = 0; for (let i = 0; i < pos.count; i++) { const yw = wb.min.y + (pos.getY(i) - lb.min.y) * ky; if (yw > TOP) { pos.setY(i, lb.min.y + (TOP + (yw - TOP) * 0.04 - wb.min.y) / ky); n++; } } pos.needsUpdate = true; S.pressed = n; });
    d.position.set(0.5, 0.14, -0.6); d.rotation.y = -1.1; grp.add(d); mixer = new THREE.AnimationMixer(d); for (const c of CLIPS.made_oliver_sleep || []) mixer.clipAction(c).play(); S.dog = d; }
  const h = MODELS.made_headphones; if (h) { h.traverse(c => { if (c.isMesh) c.castShadow = true; }); h.position.set(-0.62, 0.2, -0.56); h.rotation.set(-Math.PI / 2, 0, 0.5); grp.add(h); S.phones = h; } }
// ---------- the haze and what is offered under it
const haze = document.createElement('div'); haze.id = 'haze'; const menu = document.createElement('div'); menu.id = 'sleepmenu'; document.body.append(haze, menu);
{ const st = document.createElement('style'); st.textContent = '#haze{position:fixed;inset:0;z-index:7;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 55%,rgba(8,10,12,.55),rgba(3,4,5,.94) 78%);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}#sleepmenu{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:8;display:none;width:min(560px,88vw);max-height:86vh;overflow:auto;color:#d9dcd6;font:14px/1.55 ui-monospace,Consolas,monospace;letter-spacing:.04em;text-align:left}#sleepmenu h3{font-weight:400;letter-spacing:.2em;margin:0 0 10px;opacity:.75}#sleepmenu p{margin:6px 0 14px;opacity:.7}#sleepmenu button{display:block;width:100%;margin:7px 0;padding:11px 14px;text-align:left;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.22);color:inherit;font:inherit;cursor:pointer;white-space:pre-wrap}#sleepmenu button:hover{background:rgba(255,255,255,.14)}#sleepmenu button[disabled]{opacity:.4;cursor:default}#sleepmenu .wake{border-color:rgba(232,176,138,.6)}'; document.head.appendChild(st); }
const el = (tag, cls, text, fn, off) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; if (fn) e.addEventListener('click', ev => { ev.stopPropagation(); if (!off) fn(); }); if (off) e.disabled = true; return e; };
const takes = () => R.files.filter(f => f.len > 0.05), mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
async function saveTakes() { const fs = takes(); if (!fs.length || !A.ready) return; S.busy = 'gathering the takes'; draw(); try { const d = await ask({ type: 'dump', files: fs.map(f => f.id) }), out = []; fs.forEach((f, i) => { const q = d && d.files && d.files[f.id]; if (q) out.push({ name: String(i + 1).padStart(3, '0') + ' ' + safe(f.name) + '.wav', data: wavBytes(q.b, d.sr) }); }); if (out.length) { download(zipBytes(out), 'fallow-takes-day' + (G.day || 1) + '.zip', 'application/zip'); S.done.push('takes ' + out.length); } } finally { S.busy = ''; draw(); } }
async function saveTape() { if (!A.ready) return; S.busy = 'winding the tape'; draw(); try { const d = await ask({ type: 'tapeDump' }); if (!d || !d.tr) { say('There is no cassette in the four-track.', 4); return; } const n = d.tr[0].length, L = new Float32Array(n), Rr = new Float32Array(n), w = [[0.8, 0.2], [0.2, 0.8], [0.6, 0.4], [0.4, 0.6]]; let pk = 1e-6; for (let i = 0; i < n; i++) { let l = 0, r = 0; for (let t = 0; t < 4; t++) { const v = d.tr[t] ? d.tr[t][i] : 0; l += v * w[t][0]; r += v * w[t][1]; } L[i] = l; Rr[i] = r; pk = Math.max(pk, Math.abs(l), Math.abs(r)); } if (pk > 0.98) { const k = 0.98 / pk; for (let i = 0; i < n; i++) { L[i] *= k; Rr[i] *= k; } }
    const out = [{ name: 'tape mix.wav', data: wavBytes([L, Rr], d.sr) }]; d.tr.forEach((t, i) => out.push({ name: 'track ' + (i + 1) + '.wav', data: wavBytes([t], d.sr) })); download(zipBytes(out), 'fallow-tape-day' + (G.day || 1) + '.zip', 'application/zip'); S.done.push('tape'); } finally { S.busy = ''; draw(); } }
function draw() { menu.textContent = ''; if (!S.on || S.t < 3.2) { menu.style.display = 'none'; return; } menu.style.display = 'block'; const n = takes().length, cap = BOX.cap;
  menu.append(el('h3', '', 'ASLEEP'), el('p', '', 'The phones and the recorder are on the bedroll. Oliver is asleep against your side.' + (S.busy ? '   (' + S.busy + ' …)' : '')));
  menu.append(el('button', 'wake', 'wake later the same day', () => wake(0)), el('button', 'wake', 'wake at first light', () => wake(1)));
  menu.append(el('p', '', 'To take away with you, as files (WAV; this cannot make MP3):'));
  menu.append(el('button', '', 'the recorder’s takes, in one zip' + ('  (' + n + ')').padStart(8), saveTakes, !n || !!S.busy), el('button', '', 'the four-track’s tape: a mix, and its four tracks, in one zip', saveTape, !!S.busy), el('button', '', 'what the sampler last caught' + (cap ? '  (' + mmss(cap.b.length / cap.sr) + ')' : '  (nothing yet: CAPTURE at the sampler)'), () => { if (saveCap()) S.done.push('sampler'); }, !cap)); }
function start() { if (S.on || !bed) return; S.on = true; S.t = 0; S.naps++; G.panel = 'sleep'; document.exitPointerLock && document.exitPointerLock(); grp.visible = true; S.put = R.held; if (S.put) { const p = at(-0.22, 0.17, -0.62); placeAt({ x: p.x, y: p.y, z: p.z, pitch: -1.5, yaw: 0.9, how: 'laid' }); } OLIVER.asleep = true; say('You put the phones and the recorder down, and lie back. Oliver turns round twice and settles.', 6); draw(); }
function wake(dawn) { if (!S.on) return; S.on = false; menu.style.display = 'none'; const t0 = G.tod; if (dawn) { if (t0 > 0.27) G.day = (G.day || 1) + 1; G.tod = 0.27; } else { if (t0 + 0.25 >= 1) G.day = (G.day || 1) + 1; G.tod = (t0 + 0.25) % 1; } if (G.panel === 'sleep') G.panel = null; if (S.put) { pickUp(); S.put = false; } OLIVER.asleep = false; OLIVER.x = P.x + 0.7; OLIVER.z = P.z + 0.5; say(dawn ? 'First light. Oliver is already up.' : 'You wake. The light has moved.', 5); }
G.sleepFn = start;
function updateSleep(dt) { if (S.on && G.panel !== 'sleep' && !S.hold) wake(0); S.k = clamp(S.k + (S.on ? dt / 3.2 : -dt / 1.6), 0, 1); haze.style.opacity = String(S.k * S.k * (3 - 2 * S.k)); if (S.k <= 0 && !S.on) grp.visible = false; if (!S.on) return; const was = S.t; S.t += dt; if (was < 3.2 && S.t >= 3.2) draw(); if (mixer) mixer.update(dt);
  // the head goes over toward the bed as the eyes close
  // you come round to the open side of the tarp and your head goes over toward the bed as your eyes close
  const k = Math.min(1, dt * 2.2); P.x += (LIE.x - P.x) * k; P.z += (LIE.z - P.z) * k; const want = Math.atan2(-(BEDC.x - P.x), -(BEDC.z - P.z)); P.yaw += Math.atan2(Math.sin(want - P.yaw), Math.cos(want - P.yaw)) * Math.min(1, dt * 2); P.pitch += (-0.72 - P.pitch) * Math.min(1, dt * 2); }
export { S as SLEEP, start as sleepStart, wake as sleepWake, saveTakes, saveTape, updateSleep };
