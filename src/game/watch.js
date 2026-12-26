// The watch. A digital watch of the old resin kind on the left wrist, brought up to the eye with 5 (the recorder is put out of the way while it is). Its glass shows
// the day and the hour, where you stand in the country's own numbers (x runs east, z runs south, so north is -z: the same numbers the code uses), and a list of
// places you have marked, each with the day and hour it was marked. A place in the list can be gone to; so can two numbers typed or pasted in, which is how a
// place is passed from one player to another. Going is not walking: the view goes dark for a moment and you are there. Marks are kept with the game.
// What is written, saved, copied and typed is the place code (placecode.js): a letter for the area, x and z, and the height where there is one.
// Nothing here is a maker's watch: the case, strap, keys and glass are built from boxes, and the glass is drawn.
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { groundH } from '../world/land.js';
import { WAYS, here, code, parse, heading, leaveInner, enterInner } from './placecode.js';
import { camera } from '../world/gfx.js';
import { G, P, say } from './state.js';
import { HOOKS } from './input.js';
import { pu } from './postfx.js';

const MAX = 9, LIM = 255, W = { k: 0, sel: 0, top: 0, marks: [], entry: '', note: '', noteT: 0, jump: null, dirty: true, drawn: 0, goes: 0 };
const num = (m, k) => String(/[CHK]/.test(m.a || '') ? (+m[k]).toFixed(1) : Math.round(m[k])), fmt = v => String(v).padStart(5, ' '), hm = tod => { const h = Math.floor(tod * 24) % 24, m = Math.floor((tod * 24 % 1) * 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
const CARD = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], card = h => CARD[Math.round(h / 45) % 8];
const away = () => G.dreaming || G.under || G.rapt || G.photo || G.afloat;
// ---------- the thing itself, in the camera's space: forearm along x (elbow to the left), the glass toward the eye
const rig = new THREE.Group(); rig.visible = false; rig.scale.setScalar(1.8); camera.add(rig);
const M = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m || 0 }), resin = M(0x17181a, 0.5), plate = M(0x232629, 0.38), steel = M(0x8d9093, 0.35, 0.8), cloth = M(0x30332f, 0.95), glove = M(0x2a2b2c, 0.9);
const add = (geo, mat, x, y, z, rx, ry, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.rotation.set(rx || 0, ry || 0, rz || 0); m.frustumCulled = false; m.castShadow = false; rig.add(m); return m; };
const oct = (w, h, c, d) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + c, -b); s.lineTo(a - c, -b); s.lineTo(a, -b + c); s.lineTo(a, b - c); s.lineTo(a - c, b); s.lineTo(-a + c, b); s.lineTo(-a, b - c); s.lineTo(-a, -b + c); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.0009, bevelThickness: 0.0009, bevelSegments: 2 }); };
add(new THREE.CylinderGeometry(0.04, 0.0305, 0.3, 14).rotateZ(Math.PI / 2), cloth, -0.216, 0, 0);                    // the sleeve
add(new THREE.CylinderGeometry(0.0265, 0.03, 0.05, 14).rotateZ(Math.PI / 2), glove, -0.012, 0, 0);                   // the wrist
add(new THREE.SphereGeometry(0.043, 14, 10).scale(1.15, 0.92, 0.42), glove, 0.062, -0.004, -0.004);                  // the back of the hand
for (let i = 0; i < 4; i++) add(new THREE.CapsuleGeometry(0.0095, 0.04, 3, 8).rotateZ(Math.PI / 2), glove, 0.118, 0.026 - i * 0.019, -0.012 - Math.abs(i - 1.5) * 0.004, 0, 0.5, 0);
add(new THREE.CylinderGeometry(0.0312, 0.0312, 0.024, 20, 1, true).rotateZ(Math.PI / 2), resin, -0.036, 0, 0).material.side = THREE.DoubleSide;   // the strap, round the wrist
for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.022, 0.014, 0.006), resin, -0.036, s * 0.026, 0.021, -s * 0.5, 0, 0);                         // where it meets the case
add(oct(0.046, 0.042, 0.007, 0.0105), resin, -0.036, 0, 0.0235);                                                                                   // the case
add(oct(0.0405, 0.0365, 0.0055, 0.0012), plate, -0.036, 0, 0.0352);                                                                                // its face
add(new THREE.CylinderGeometry(0.017, 0.017, 0.0012, 20).rotateX(Math.PI / 2), steel, -0.036, 0, 0.0232);                                          // its back
for (const [sx, sy] of [[-1, 1], [-1, -1], [1, 1], [1, -1]]) add(new THREE.CylinderGeometry(0.0022, 0.0022, 0.004, 8).rotateZ(Math.PI / 2), steel, -0.036 + sx * 0.0245, sy * 0.0095, 0.029);   // four keys
// the print on the face, and the glass
const face = document.createElement('canvas'); face.width = 512; face.height = 464; { const g = face.getContext('2d'); g.fillStyle = '#22252a'; g.fillRect(0, 0, 512, 464); g.strokeStyle = '#4a7fb0'; g.lineWidth = 5; g.strokeRect(46, 60, 420, 322); g.strokeStyle = '#b8862e'; g.lineWidth = 3; g.strokeRect(36, 50, 440, 342);
  g.fillStyle = '#c9cdd0'; g.font = 'bold 24px ui-monospace, Consolas, monospace'; g.textAlign = 'left'; g.fillText('FIELD', 70, 38); g.textAlign = 'right'; g.fillText('SAVE · GO', 442, 38); g.textAlign = 'center'; g.fillStyle = '#8f969b'; g.font = 'bold 20px ui-monospace, Consolas, monospace'; g.fillText('WATER RESIST', 256, 434); }
const faceT = new THREE.CanvasTexture(face); faceT.colorSpace = THREE.SRGBColorSpace; faceT.anisotropy = 8; { const w = 0.0392, h = 0.0355, c = 0.0052, a = w / 2, b = h / 2, s = new THREE.Shape(); s.moveTo(-a + c, -b); s.lineTo(a - c, -b); s.lineTo(a, -b + c); s.lineTo(a, b - c); s.lineTo(a - c, b); s.lineTo(-a + c, b); s.lineTo(-a, b - c); s.lineTo(-a, -b + c); s.closePath(); const geo = new THREE.ShapeGeometry(s), p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); add(geo, new THREE.MeshStandardMaterial({ map: faceT, roughness: 0.4 }), -0.036, 0, 0.03755); }   // the print, cut to the face's own eight sides
const cv = document.createElement('canvas'); cv.width = 640; cv.height = 480; const lcdT = new THREE.CanvasTexture(cv); lcdT.colorSpace = THREE.SRGBColorSpace; lcdT.anisotropy = 8; const lcdM = new THREE.MeshBasicMaterial({ map: lcdT, toneMapped: false });
add(new THREE.PlaneGeometry(0.0318, 0.0238), lcdM, -0.036, -0.0002, 0.0377);
// by night the eye is opened wide and what is this near would glare: it is held down with the dark
const TONE = []; rig.traverse(c => { if (c.isMesh && c.material !== lcdM && !TONE.some(q => q[0] === c.material)) TONE.push([c.material, c.material.color.clone()]); });
const INK = '#161b17', F = px => 'bold ' + px + 'px ui-monospace, Consolas, "Courier New", monospace';
function draw() { const g = cv.getContext('2d'); g.fillStyle = '#93a08c'; g.fillRect(0, 0, 640, 480); g.fillStyle = INK; g.textBaseline = 'alphabetic';
  g.font = 'italic ' + F(92); g.textAlign = 'left'; g.fillText(hm(G.tod || 0), 18, 88); g.font = F(34); g.textAlign = 'right'; g.fillText('DAY ' + (G.day || 1), 622, 44); const h = heading(P.yaw); g.fillText(card(h).padStart(2, ' ') + ' ' + String(h).padStart(3, '0'), 622, 86);
  g.fillRect(14, 102, 612, 4); g.font = F(40); g.textAlign = 'left'; { const m = here(); g.fillText(m.a + ' X' + fmt(num(m, 'x')) + ' Z' + fmt(num(m, 'z')) + (m.y ? ' +' + m.y : ''), 18, 148); } g.fillRect(14, 162, 612, 2);
  // the list: five at a time
  if (W.sel < W.top) W.top = W.sel; if (W.sel > W.top + 4) W.top = W.sel - 4; W.top = clamp(W.top, 0, Math.max(0, W.marks.length - 5)); g.font = F(34);
  for (let r = 0; r < 5; r++) { const i = W.top + r, m = W.marks[i], y = 202 + r * 42; if (!m) { if (!W.marks.length && (r === 1 || r === 2)) { g.textAlign = 'center'; g.fillText(r === 1 ? 'NO PLACES SAVED YET' : 'PRESS M TO SAVE THIS ONE', 320, y); g.textAlign = 'left'; } continue; }
    const on = i === W.sel && !W.entry; if (on) { g.fillStyle = INK; g.fillRect(10, y - 33, 620, 41); g.fillStyle = '#93a08c'; } g.fillText((i + 1) + ' D' + String(m.d).padStart(2, ' ') + ' ' + hm(m.t) + ' ' + (m.a || ' ') + fmt(num(m, 'x')) + fmt(num(m, 'z')) + (m.y ? ' +' + m.y : ''), 18, y); g.fillStyle = INK; }
  g.fillRect(14, 380, 612, 2); g.font = F(30);
  if (W.entry) { g.fillStyle = INK; g.fillRect(10, 388, 620, 40); g.fillStyle = '#93a08c'; g.fillText('GO> ' + W.entry + (Math.floor(performance.now() / 400) % 2 ? '_' : ' '), 18, 418); g.fillStyle = INK; g.font = F(24); g.fillText('ENTER: GO THERE    ESC: CANCEL', 18, 462); }
  else if (W.noteT > 0) { g.fillText(W.note, 18, 418); }
  else { g.font = F(27); g.fillText(W.marks.length ? 'M: SAVE HERE     ENTER: GO THERE' : 'M: SAVE WHERE YOU STAND', 18, 420); g.fillText('OR TYPE X Z (AND AREA), ENTER', 18, 460); }
  lcdT.needsUpdate = true; W.drawn++; }
const note = s => { W.note = s; W.noteT = 2.6; W.dirty = true; };
// ---------- what it does
function mark() { if (away()) return note('NOT FROM HERE'); if (W.marks.length >= MAX) return note('FULL: FORGET ONE'); W.marks.push(Object.assign(here(), { d: G.day || 1, t: G.tod || 0 })); W.sel = W.marks.length - 1; note('SAVED ' + W.marks.length + ': ' + code(W.marks[W.sel])); return true; }
function forget() { if (!W.marks[W.sel]) return; W.marks.splice(W.sel, 1); W.sel = clamp(W.sel, 0, Math.max(0, W.marks.length - 1)); note('FORGOTTEN'); }
function go(m) { if (!m) return false; if (away()) { note('NOT FROM HERE'); return false; } W.jump = { m, h: m.h, t: 0, done: false }; W.entry = ''; close(); return true; }
function copy() { const m = W.marks[W.sel], s = code(m || here()); try { navigator.clipboard.writeText(s).then(() => note('COPIED ' + s), () => note(s)); } catch (e) { note(s); } return s; }
function paste(text) { const m = parse(text); if (!m) { note('NO PLACE IN THAT'); return false; } W.entry = code(m); W.dirty = true; return true; }
function open() { if (G.panel === 'watch') return close(); if (G.panel || !G.started || G.rapt || G.photo) return false; G.panel = 'watch'; W.entry = ''; W.noteT = 0; W.dirty = true; return true; }
function close() { if (G.panel === 'watch') G.panel = null; return true; }
HOOKS.key.push(e => { if (e.code !== 'Digit5' || G.panel) return false; open(); return true; });
HOOKS.watch = e => { const c = e.code; if (c === 'Escape') { if (W.entry) { W.entry = ''; W.dirty = true; return true; } return false; } W.dirty = true; if (e.ctrlKey || e.metaKey) return c !== 'KeyV';   // the paste itself comes as its own event
  if (c === 'Digit5' && !W.entry) { close(); return true; } if (e.key && e.key.length === 1 && (/[0-9\-., +~]/.test(e.key) || (/[mqpchk]/i.test(e.key) && (W.entry || /[qphk]/i.test(e.key)))) && W.entry.length < 24) { if (e.key === ' ' && !W.entry) return true; W.entry += e.key.toUpperCase(); e.preventDefault(); return true; }
  if (c === 'Backspace') { W.entry = W.entry.slice(0, -1); e.preventDefault(); return true; }
  if (c === 'Enter' || c === 'NumpadEnter') { if (W.entry) { const m = parse(W.entry); if (m) go(m); else note('NOWHERE TO STAND THERE'); } else if (W.marks[W.sel]) go(W.marks[W.sel]); return true; }
  if (W.entry) return true; if (c === 'ArrowUp') W.sel = Math.max(0, W.sel - 1); else if (c === 'ArrowDown') W.sel = Math.min(Math.max(0, W.marks.length - 1), W.sel + 1); else if (c === 'KeyM') mark(); else if (c === 'Delete' || c === 'KeyX') forget(); else if (c === 'KeyC') copy();
  else if (c === 'KeyV') { try { navigator.clipboard.readText().then(paste, () => note('PRESS CTRL+V')); } catch (err) { note('PRESS CTRL+V'); } } return true; };
addEventListener('paste', e => { if (G.panel !== 'watch') return; const t = e.clipboardData && e.clipboardData.getData('text'); if (t) { paste(t); e.preventDefault(); } });
addEventListener('wheel', e => { if (G.panel !== 'watch' || W.entry) return; W.sel = clamp(W.sel + (e.deltaY > 0 ? 1 : -1), 0, Math.max(0, W.marks.length - 1)); W.dirty = true; }, { passive: true });
// with no keyboard (a phone, a tablet) the same things are buttons under the watch
const bar = document.createElement('div'); bar.id = 'watchkeys'; bar.style.cssText = 'position:fixed;left:0;right:0;bottom:6%;z-index:7;display:none;text-align:center;font:13px/1 ui-monospace,Consolas,monospace;letter-spacing:.08em';
for (const [name, fn] of [['up', () => { W.sel = Math.max(0, W.sel - 1); }], ['down', () => { W.sel = Math.min(Math.max(0, W.marks.length - 1), W.sel + 1); }], ['go there', () => go(W.marks[W.sel])], ['save here', mark], ['forget', forget], ['copy', copy], ['type a place', () => { const ask = () => { const t = window.prompt('A place code, as M 46 -100'); if (t) { const m = parse(t); if (m) go(m); else note('NOWHERE TO STAND THERE'); } }; try { navigator.clipboard.readText().then(t => { const m = parse(t); if (m) go(m); else ask(); }, ask); } catch (e) { ask(); } }], ['close', close]]) { const b = document.createElement('button'); b.textContent = name; b.style.cssText = 'margin:3px;padding:10px 12px;background:rgba(10,12,12,.72);color:#cfd3d0;border:1px solid #5a2a24;font:inherit;letter-spacing:inherit'; const act = e => { e.preventDefault(); e.stopPropagation(); fn(); W.dirty = true; }; b.addEventListener('touchstart', act, { passive: false }); b.addEventListener('mousedown', act); bar.append(b); } document.body.append(bar);
const LOW = [-0.16, -0.5, -0.2, 0.2, -0.3, 0.7], UP = [0.062, 0.016, -0.156, 0.03, 0, 0.035];
let tick = 0;
function updateWatch(dt) { const on = G.panel === 'watch', keysOn = on && document.body.classList.contains('touch'); if (keysOn !== W.bar) { W.bar = keysOn; bar.style.display = keysOn ? 'block' : 'none'; } W.k += ((on ? 1 : 0) - W.k) * Math.min(1, dt * 9); if (W.noteT > 0) { W.noteT -= dt; if (W.noteT <= 0) W.dirty = true; }
  // going: dark, there, light again
  const J = W.jump; G.jumpTo = J && J.done && (J.up || J.shut) ? 1 : 0; if (J) { J.t += dt; if (J.up && J.t > 0.3) { /* an upper floor: it stays dark until the building is there to be stood in (it is made when somebody comes near), a minute at the most, on a very slow machine */ const y = groundH(P.x, P.z) + J.m.y; if (P.vy === 0 && Math.abs(P.y - y) < 0.7 && P.y - groundH(P.x, P.z) > 0.5 || (J.wait += dt) > 60) J.up = 0; else { P.y = y + 0.12; P.vy = 0; J.t = 0.31; } } if (J.shut && J.t > 0.3) { /* a cave that is made when somebody comes near: the same, until he is in it */ if (!J.shut() || (J.wait += dt) > 60) J.shut = null; else J.t = 0.31; } pu.veil.value = J.t < 0.3 ? J.t / 0.3 : Math.max(0, 1 - (J.t - 0.3) / 0.45); if (!J.done && J.t >= 0.3) { J.done = true; const m = J.m; leaveInner(); if (enterInner(m)) { J.shut = WAYS[m.a].shut; J.wait = 0; } else { P.x = m.x; P.z = m.z; P.y = groundH(m.x, m.z); P.vy = 0; if (m.y) { J.up = 1; J.wait = 0; } } if (J.h !== undefined) P.yaw = -J.h * Math.PI / 180; P.pitch = 0; W.goes++; say(code({ a: here().a, x: m.x, z: m.z, y: m.y }), 3); } if (J.t >= 0.75) { W.jump = null; pu.veil.value = 0; } }
  rig.visible = W.k > 0.012; G.watchUp = W.k > 0.25; G.watchK = W.k; if (!rig.visible) return; const k = W.k * W.k * (3 - 2 * W.k), L = i => LOW[i] + (UP[i] - LOW[i]) * k, nar = clamp(camera.aspect / 0.95, 0.5, 1);
  // on an upright screen it is made smaller where it is, not held further off: further off it leaves the plane that is in focus and goes as dark as the country behind it
  rig.scale.setScalar(1.8 * nar); rig.position.set(L(0) * nar, L(1) * nar, L(2)); rig.rotation.set(L(3), L(4), L(5)); G.watchZ = -(L(2) + 0.038 * 1.8 * nar); const night = G.night || 0; if (Math.abs(night - W.nk) > 0.01 || W.nk === undefined) { W.nk = night; for (const [m, c0] of TONE) m.color.copy(c0).multiplyScalar(1 - 0.3 * night); } lcdM.color.setScalar(0.62 + 0.3 * (1 - night)).multiply(_c.setRGB(1 - 0.18 * night, 1, 1 - 0.3 * night));
  tick -= dt; if (on && (W.dirty || tick <= 0)) { tick = 0.4; W.dirty = false; draw(); } }
const _c = new THREE.Color();
// what to do, said in the line of options under it while it is up
const prompt = () => G.panel !== 'watch' ? '' : W.entry ? 'the watch\n[Enter] go to ' + W.entry + '   [Backspace] take a figure back   [Esc] leave it' : 'the watch\n[M] save where you stand' + (W.marks.length ? '   [Up] [Down] choose a saved place   [Enter] go to it\n[Del] forget it   [C] copy its code' : '') + '\nto go by numbers: type x and z (as 61 -74; for elsewhere a letter too, 20 900 Q), then [Enter]   [Ctrl+V] paste them   [5] put it away';
const watchPlain = () => ({ marks: W.marks.map(m => Object.assign({}, m)), sel: W.sel }), restoreWatch = s => { W.marks = ((s && s.marks) || []).slice(0, MAX).map(m => Object.assign({}, m)); W.sel = clamp((s && s.sel) || 0, 0, Math.max(0, W.marks.length - 1)); W.entry = ''; W.jump = null; W.dirty = true; if (G.panel === 'watch') G.panel = null; };
export { prompt as watchPrompt, W as WATCH, updateWatch, watchPlain, restoreWatch, open as watchOpen, close as watchClose, mark as watchMark, go as watchGo, paste as watchPaste, parse as watchParse, code as watchCode, copy as watchCopy, heading as watchHeading, draw as watchDraw, cv as watchGlass };
