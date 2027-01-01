// The handheld recorder: a thing in the left hand. Two crossed capsules, a screen, a record light, a gain wheel, keys.
// It hears from where it is: every frame the engine is told where the capsules are and where they point,
// whether it is in the hand, raised and aimed, or left somewhere while you walk away.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { makeHand } from './handrig.js';
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { scene, camera, renderer } from '../world/gfx.js';
import { groundH, SITES, POND_Y } from '../world/land.js';
import { zones, colliders } from '../world/things.js';
import { CAMP } from './camp.js';
import { G, P, keys, eye, fwd, say } from './state.js';
import { A, post, ask, getWave } from '../core/audio.js';
import { wavBytes, download, safe } from '../core/wav.js';

const R = { catch: 'ask', offer: null, kept: null, held: true, raise: 0, look: 0, at: null, gain: 50, mon: false, hp: 5, files: [], sel: -1, nextId: 1, last: -1, screen: 'home', row: 0, name: '', nc: 0, tin: 0, tout: 0, head: 0,
  ch: 2, wave: null, waveKey: '', lit: 1, recId: -1, recT0: 0, tap: 0, mic: [0, 1.4, 0, 0, 0], told: 0 };
G.rec = R; G.day = G.day || 1;
const MENU = ['PLAY', 'SET IN', 'SET OUT', 'TRIM', 'MARK', 'RENAME', 'DELETE', 'BACK'];
const menuOf = f => f && f.ch === 4 ? ['PLAY', 'AIM', 'WRITE PAIR', 'SET IN', 'SET OUT', 'TRIM', 'MARK', 'RENAME', 'DELETE', 'BACK'] : MENU, rad = d => (d || 0) * Math.PI / 180, sdeg = d => (d < 0 ? '-' : '+') + String(Math.abs(d)).padStart(3, '0');
const fileById = id => R.files.find(f => f.id === id), cur = () => R.files[R.sel] || null;
const fmtT = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + (s % 60).toFixed(1).padStart(4, '0'), fmtM = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const recording = () => R.recId >= 0, playing = () => A.viz.play && A.viz.play[0] === 1;
const wake = () => { R.lit = 1; }, tapCase = () => { R.tap = 0.09; };
// takes are named by the world's clock: day and hour
function stamp() { const hr = Math.floor(G.tod * 24), mn = Math.floor((G.tod * 24 % 1) * 60), base = 'D' + G.day + '-' + String(hr).padStart(2, '0') + String(mn).padStart(2, '0'); let n = base, k = 0; while (R.files.some(f => f.name === n)) n = base + String.fromCharCode(98 + k++); return n; }
function newFile(name, ch) { const f = { id: R.nextId++, name: name || stamp(), day: G.day, tod: G.tod, len: 0, ch: ch || 2, marks: [], gen: 0 }; R.files.push(f); return f; }

// ---------- the object
const RECM = await (async () => { try { return (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(import.meta.env.BASE_URL + 'scan/grown/recorder.glb')).scene; } catch (e) { console.warn('the modelled recorder did not come', e); return null; } })();
const g = new THREE.Group(), dev = new THREE.Group(); g.add(dev); scene.add(camera); camera.add(g);
const std = (color, roughness, metalness, x) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness, metalness: metalness || 0 }, x || {}));
const MT = { body: std(0x1c1e20, 0.5, 0.15), dark: std(0x0b0c0d, 0.3, 0.2), grille: std(0x8d8f8c, 0.38, 0.85), key: std(0x33373b, 0.6), glove: std(0x1f1d1b, 1), red: std(0x7e1712, 0.45, 0, { emissive: 0xff2a14, emissiveIntensity: 0 }), lamp: std(0x2a0806, 0.3, 0, { emissive: 0xff2010, emissiveIntensity: 0 }), stick: std(0x3a3027, 0.95) };
const add = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (parent || dev).add(m); return m; };
add(new THREE.BoxGeometry(0.07, 0.024, 0.16), MT.body, 0, 0, 0); add(new THREE.BoxGeometry(0.066, 0.0245, 0.012), MT.dark, 0, 0, -0.07); add(new THREE.BoxGeometry(0.05, 0.016, 0.007), MT.body, 0, 0.002, -0.0825);
// the two capsules, crossed. Each: a knurled collar it turns in, a bright ring, a barrel with three rows of slots over a dark gauze, a rimmed face.
const chrome = new THREE.MeshStandardMaterial({ color: 0xb4b9bc, metalness: 0.92, roughness: 0.26, envMapIntensity: 1.2 }), gauze = new THREE.MeshStandardMaterial({ color: 0x0d0f10, metalness: 0.5, roughness: 0.7 }), knurl = new THREE.MeshStandardMaterial({ color: 0x17191b, metalness: 0.55, roughness: 0.5 });
for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(s * 0.0165, 0.003 + s * 0.0016, -0.0885); c.rotation.y = s * 0.7; c.scale.setScalar(0.8); dev.add(c); const tube = (r0, r1, len, mat, z, seg) => { const m = add(new THREE.CylinderGeometry(r0, r1, len, seg || 28), mat, 0, 0, z, c); m.rotation.x = Math.PI / 2; return m; };
  tube(0.0116, 0.0116, 0.0085, knurl, -0.0035); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832, k = add(new THREE.BoxGeometry(0.0011, 0.0011, 0.0078), knurl, Math.cos(a) * 0.0118, Math.sin(a) * 0.0118, -0.0035, c); k.rotation.z = a; }
  tube(0.0109, 0.0113, 0.0016, chrome, -0.0086); tube(0.0096, 0.0096, 0.0215, gauze, -0.0201);
  // the barrel: four bright bands, and between them the slots, held by posts
  for (const [z, len] of [[-0.0108, 0.0028], [-0.0166, 0.0026], [-0.0224, 0.0026], [-0.0288, 0.0038]]) tube(0.0103, 0.0103, len, chrome, z);
  for (const z of [-0.0137, -0.0195, -0.0253]) for (let i = 0; i < 9; i++) { const a = (i + (z < -0.015 && z > -0.022 ? 0.5 : 0)) / 9 * 6.2832, p = add(new THREE.BoxGeometry(0.0016, 0.0008, 0.0034), chrome, Math.cos(a) * 0.01, Math.sin(a) * 0.01, z, c); p.rotation.z = a + Math.PI / 2; }
  tube(0.0098, 0.0103, 0.0012, chrome, -0.0313); const face = add(new THREE.SphereGeometry(0.0092, 18, 10), gauze, 0, 0, -0.0312, c); face.scale.z = 0.22; const rim = add(new THREE.TorusGeometry(0.0096, 0.0007, 6, 28), chrome, 0, 0, -0.0318, c); void rim; }
// screen
const cvs = document.createElement('canvas'); cvs.width = 320; cvs.height = 240; const cx = cvs.getContext('2d'), stex = new THREE.CanvasTexture(cvs); stex.colorSpace = THREE.SRGBColorSpace; stex.anisotropy = 8;
const smat = new THREE.MeshStandardMaterial({ map: stex, emissiveMap: stex, emissive: 0xffffff, emissiveIntensity: 0.1, roughness: 0.35, envMapIntensity: 0.5 });
add(new THREE.BoxGeometry(0.063, 0.002, 0.05), MT.dark, 0, 0.012, -0.034); const scr = add(new THREE.PlaneGeometry(0.056, 0.042), smat, 0, 0.0132, -0.034); scr.rotation.x = -Math.PI / 2;
const lamp = add(new THREE.SphereGeometry(0.003, 10, 8), MT.lamp, 0.027, 0.0125, -0.064);
// keys, each with its legend printed on top
const keyMeshes = [];
function legend(txt, bg, fg) { const c = document.createElement('canvas'); c.width = 96; c.height = 64; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 96, 64); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold ' + (txt.length > 2 ? 26 : 40) + 'px ui-monospace, Consolas, monospace'; x.fillText(txt, 48, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function key(name, txt, x, z, w, d, red) { const k = new THREE.Group(); k.position.set(x, 0.012, z); dev.add(k); add(new THREE.BoxGeometry(w, 0.004, d), red ? MT.red : MT.key, 0, 0.001, 0, k); const top = add(new THREE.PlaneGeometry(w * 0.92, d * 0.9), new THREE.MeshStandardMaterial({ map: legend(txt, red ? '#8a1a14' : '#3a3f44', red ? '#ffd9d0' : '#d5dbd8'), roughness: 0.6 }), 0, 0.0032, 0, k); top.rotation.x = -Math.PI / 2; k.userData.key = name; top.userData.key = name; k.children[0].userData.key = name; keyMeshes.push(k); return k; }
key('menu', 'MENU', -0.023, 0.003, 0.017, 0.009); key('mark', 'MARK', 0.023, 0.003, 0.017, 0.009); key('up', '▲', 0, 0.004, 0.013, 0.01); key('left', '◄', -0.0155, 0.0175, 0.013, 0.01); key('enter', 'OK', 0, 0.0175, 0.013, 0.01); key('right', '►', 0.0155, 0.0175, 0.013, 0.01); key('down', '▼', 0, 0.031, 0.013, 0.01);
key('back', 'BACK', -0.021, 0.04, 0.016, 0.007); key('del', 'DEL', 0.021, 0.04, 0.016, 0.007); key('save', 'SAVE', -0.0155, 0.031, 0.013, 0.007); key('stop', '■', -0.021, 0.052, 0.016, 0.012); key('play', '▶', 0, 0.052, 0.016, 0.012); const recKeyMesh = key('rec', '●', 0.021, 0.052, 0.016, 0.012, 1);
// the gain wheel on the right edge, the phones wheel on the left
const wheelG = add(new THREE.CylinderGeometry(0.0075, 0.0075, 0.005, 20), MT.grille, 0.0295, 0.001, -0.02); add(new THREE.BoxGeometry(0.002, 0.0055, 0.003), MT.dark, 0.0064, 0, 0, wheelG); wheelG.userData.key = 'gain';
const wheelP = add(new THREE.CylinderGeometry(0.0065, 0.0065, 0.005, 16), MT.key, -0.0305, 0.001, 0.03); add(new THREE.BoxGeometry(0.002, 0.0055, 0.0025), MT.grille, 0.0054, 0, 0, wheelP); wheelP.userData.key = 'phones';
// the hand under it: a dark glove, enough to say it is held
const hand = new THREE.Group(); g.add(hand); add(new THREE.BoxGeometry(0.086, 0.03, 0.1), MT.glove, 0.002, -0.026, 0.03, hand); for (let i = 0; i < 4; i++) { const f = add(new THREE.CapsuleGeometry(0.0085, 0.03, 3, 8), MT.glove, 0.04, -0.004, -0.008 + i * 0.021, hand); f.rotation.z = 0.35; }
{ const th = add(new THREE.CapsuleGeometry(0.0105, 0.034, 3, 8), MT.glove, -0.041, -0.006, 0.012, hand); th.rotation.set(1.2, 0, -0.3); const arm = add(new THREE.CylinderGeometry(0.036, 0.05, 0.42, 10), MT.glove, -0.02, -0.11, 0.26, hand); arm.rotation.x = 1.15; }
// The recorder as it was modelled (tools/blender/recorder.py), in place of the drawn one: the same keys under the same names, each now where the model has it. And the left hand that holds it.
// its two capsules swing out to either side when it begins to record and fold in again when it stops: seen from any way it is held
const CAPS = [], cap = { a: 0, v: 0 }; let ringM = null; if (RECM) { for (const c of [...dev.children]) if (c !== scr && c !== wheelG && c !== wheelP && !keyMeshes.includes(c)) c.visible = false; scr.scale.set(0.93, 0.9, 1); scr.position.set(0, 0.01286, -0.0358); wheelG.position.x = 0.0335; wheelP.position.x = -0.0335;
  const grain = (() => { const n = 128, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = 128 + (Math.random() - 0.5) * 60; d[i * 4 + 1] = 128 + (Math.random() - 0.5) * 60; d[i * 4 + 2] = 250; d[i * 4 + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })(); void grain;
  RECM.updateMatrixWorld(true); RECM.traverse(o => { if (o.isMesh && o.material) { o.material.envMapIntensity = /capsule|gun/.test(o.material.name) ? 1.35 : 1; if (o.material.name === 'recring') { o.material = MT.lamp; MT.lamp.color.set(0x5a0a08); ringM = o; } } });
  const parts = [...RECM.children]; for (const p of parts) { const m = /^key_(\w+)/.exec(p.name), cp = /^cap_([lr])/.exec(p.name); if (cp) { const s = cp[1] === 'l' ? -1 : 1, h = new THREE.Group(); h.position.set(s * 0.0246, 0.0008 + s * 0.0011, -0.08); p.position.sub(h.position); h.add(p); h.userData.s = s; dev.add(h); CAPS.push(h); continue; } if (!m) { dev.add(p); continue; } const k = keyMeshes.find(q => q.userData.key === m[1]); if (!k) { dev.add(p); continue; } for (const c of [...k.children]) k.remove(c); k.position.copy(p.position); k.userData.y0 = p.position.y; p.position.set(0, 0, 0); k.add(p); p.traverse(c => { c.userData.key = m[1]; }); } }
const lhP = new THREE.Vector3(), lhE = new THREE.Vector3(), lhQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-0.72, 0, -0.69), new THREE.Vector3(0, -1, 0), new THREE.Vector3(-0.69, 0, 0.72))); R.lhT = { p: [-0.0851, -0.0376, 0.091], f: [0.8469, -0.1502, -0.5101], b: [-0.0116, -0.9997, -0.0192] }; R.lhSet = () => { const T = R.lhT, f = new THREE.Vector3(...T.f).normalize(), b = new THREE.Vector3(...T.b); b.addScaledVector(f, -b.dot(f)).normalize(); lhQ.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(b, f.clone().negate()), b, f.clone().negate())); }; R.lhNow = () => { R.LH.aim(lhP.set(...R.lhT.p), lhQ, lhE); R.LH.update(0, 0); }; R.lhSet();
const inside = (o, p) => { for (; o; o = o.parent) if (o === p) return true; return false; };
const LH = makeHand(-1); if (LH) { for (const c of hand.children) c.visible = false; g.add(LH.g); LH.set('dev'); R.LH = LH; }
// its plastic is plain and satin, its lettering clean: none of the grime and scratches that everything else is given (fine.js), which are far too big for a thing this size (the owner, 28 December 2026)
g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; for (const m of [].concat(o.material)) if (m && !(LH && LH.g && inside(o, LH.g))) m.userData.fine = false; } });
// what holds it when it is left: a stick pushed into the ground, or a cord
const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 1, 6), MT.stick); stand.visible = false; scene.add(stand);

// ---------- the screen
const INK = '#0c1310', PAPER = '#8fa596', DIM = '#63786b';
function text(s, x, y, size, col) { cx.font = 'bold ' + (size || 22) + 'px ui-monospace, Consolas, monospace'; cx.fillStyle = col || INK; cx.fillText(s, x, y); }
const dbPos = v => clamp((20 * Math.log10(Math.max(v, 1e-5)) + 48) / 48, 0, 1);
function drawScreen() {
  // the same three hundred and twenty by two hundred and forty places, three real points to each: thin rules, a dark head line, bars in fine steps
  if (cvs.width === 320) { cvs.width = 960; cvs.height = 720; cx.scale(3, 3); stex.dispose(); } { const q = cx.createRadialGradient(160, 110, 20, 160, 120, 230); q.addColorStop(0, 'rgba(255,255,255,.1)'); q.addColorStop(1, 'rgba(0,0,0,.12)'); cx.fillStyle = PAPER; cx.fillRect(0, 0, 320, 240); cx.fillStyle = q; cx.fillRect(0, 0, 320, 240); } cx.textBaseline = 'alphabetic'; cx.textAlign = 'left'; const rule = y => { cx.fillStyle = 'rgba(15,23,20,.3)'; cx.fillRect(8, y, 304, 0.7); cx.fillStyle = INK; };
  const v = A.viz, f = cur(), rec = recording(), pl = playing(), blink = (performance.now() / 400 | 0) % 2;
  cx.strokeStyle = INK; cx.lineWidth = 2; cx.fillStyle = INK;
  if (R.screen === 'home') {
    const rf = rec ? fileById(R.recId) : f; cx.fillRect(0, 0, 320, 32); text((rf ? rf.name : 'NO TAKES').padEnd(12).slice(0, 12), 8, 23, 20, PAPER); text((rec ? v.recCh === 4 : R.ch === 4) ? '4 CHANNELS' : (G.micName || 'STEREO').padStart(10), 214, 22, 15, PAPER); rule(94); rule(188);
    text(rec ? (blink ? '●' : ' ') + 'REC' : pl ? '▶   ' : '■   ', 8, 66, 30); text(fmtT(rec ? v.recLen : pl ? v.play[1] : f ? f.len : 0), 104, 66, 34); if (!rec && f) text('/' + fmtT(f.len), 104, 88, 16, DIM); text('CATCH ' + R.catch.toUpperCase().padEnd(4), 214, 88, 15, DIM);
    const m = v.mic || [0, 0, 0, 0, 0]; for (let c = 0; c < 2; c++) { const y = 100 + c * 30; text(c ? 'R' : 'L', 8, y + 19, 22); cx.fillStyle = DIM; cx.fillRect(30, y + 20, 246, 2); cx.fillStyle = INK; const w = Math.round(dbPos(m[c]) * 41); for (let k = 0; k < 41; k++) { cx.fillStyle = k < w ? INK : 'rgba(15,23,20,.13)'; cx.fillRect(30 + k * 6, y, 2.1, 19); cx.fillRect(33 + k * 6, y, 2.1, 19); } cx.fillStyle = INK; cx.fillRect(30 + Math.round(dbPos(m[2 + c]) * 246) - 2, y, 4, 20); }
    cx.fillStyle = INK; if (m[4]) { cx.fillRect(280, 100, 36, 50); text('CLIP', 282, 131, 13, PAPER); } else { cx.strokeRect(281, 101, 34, 48); text('CLIP', 283, 131, 12, DIM); }
    for (const [d, l] of [[-48, '48'], [-24, '24'], [-12, '12'], [-6, '6'], [0, '0']]) { const x = 30 + (d + 48) / 48 * 246; cx.fillRect(x - 1, 160, 2, 6); text(l, x - (l.length > 1 ? 10 : 5), 182, 14, DIM); }
    { const o = R.offer, k = R.kept && performance.now() < R.kept.until ? R.kept : null; if (o || k) { cx.fillStyle = INK; cx.fillRect(0, 156, 320, 30); text(o ? 'J KEEP ' + o.name.slice(0, 13).padEnd(13) + (o.b - o.a).toFixed(1).padStart(5) + 's' : ('KEPT ' + k.name).slice(0, 26), 6, 178, 18, PAPER); } }
    text('LVL ' + String(R.gain).padStart(3, '0') + '  PHONES ' + (R.mon ? String(R.hp).padStart(2, '0') : '--'), 8, 208, 20); text('T ' + String(R.files.length ? R.sel + 1 : 0).padStart(2, '0') + '/' + String(R.files.length).padStart(2, '0') + '   LEFT ' + fmtM(v.left === undefined ? 720 : v.left), 8, 232, 20);
  } else if (R.screen === 'list') {
    text('TAKES ' + String(R.files.length).padStart(2, '0') + '  ' + fmtM(v.left === undefined ? 720 : v.left), 8, 24, 22); cx.fillRect(0, 32, 320, 2); const top = clamp(R.sel - 3, 0, Math.max(0, R.files.length - 7));
    for (let i = 0; i < 7; i++) { const t = R.files[top + i]; if (!t) break; const y = 58 + i * 27, on = top + i === R.sel; if (on) { cx.fillStyle = INK; cx.fillRect(0, y - 21, 320, 26); } text(t.name.padEnd(12).slice(0, 12) + ' ' + fmtM(t.len) + (t.marks.length ? ' m' + Math.min(9, t.marks.length) : '   ') + (t.ch === 4 ? ' 4' : ''), 8, y, 20, on ? PAPER : INK); }
    if (!R.files.length) text('PRESS ● TO RECORD', 8, 70, 20, DIM);
  } else if (R.screen === 'file' && f) {
    text(f.name.padEnd(12).slice(0, 12) + (f.ch === 4 ? ' 4CH' : ' ST'), 8, 24, 22); cx.strokeRect(8, 34, 304, 76); const X = s => 10 + clamp(s / Math.max(f.len, 0.01), 0, 1) * 300;
    if (R.wave) { let mx = 0.02; for (let k = 0; k < 150; k++) if (R.wave[k] > mx) mx = R.wave[k]; cx.fillStyle = INK; for (let k = 0; k < 150; k++) { const h = Math.min(35, Math.max(1, R.wave[k] / mx * 34)); cx.fillRect(10 + k * 2, 72 - h, 2, h * 2); } }
    if (R.tout > R.tin) { cx.fillStyle = 'rgba(15,23,20,0.28)'; cx.fillRect(10, 35, X(R.tin) - 10, 74); cx.fillRect(X(R.tout), 35, 310 - X(R.tout), 74); } cx.fillStyle = INK; for (const m of f.marks) { const x = X(m); cx.beginPath(); cx.moveTo(x - 5, 35); cx.lineTo(x + 5, 35); cx.lineTo(x, 44); cx.fill(); } cx.fillRect(X(pl && v.play[2] === f.id ? v.play[1] : R.head) - 1, 30, 3, 84);
    text(fmtT(pl && v.play[2] === f.id ? v.play[1] : R.head) + '  ' + (R.tout > R.tin ? fmtT(R.tin).slice(3) + '>' + fmtT(R.tout).slice(3) : '/' + fmtT(f.len)), 8, 136, 20);
    const M = menuOf(f), top = clamp(R.row - 1, 0, M.length - 3); for (let i = 0; i < 3; i++) { const y = 166 + i * 27, on = top + i === R.row; if (on) { cx.fillStyle = INK; cx.fillRect(0, y - 21, 320, 26); } text((M[top + i] === 'PLAY' && pl ? 'STOP' : M[top + i]), 20, y, 20, on ? PAPER : INK); }
  } else if (R.screen === 'aim' && f) { text('AIM ' + f.name.padEnd(12).slice(0, 12), 8, 24, 22); cx.fillRect(0, 32, 320, 2); const ox = 96, oy = 130, r = 70, t = rad(f.turn); cx.lineWidth = 2; cx.beginPath(); cx.arc(ox, oy, r, 0, 6.2832); cx.stroke(); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; cx.fillRect(ox + Math.sin(a) * r - 2, oy - Math.cos(a) * r - 2, 4, 4); }
    cx.lineWidth = 5; for (const w of [-0.785, 0.785]) { cx.beginPath(); cx.moveTo(ox, oy); cx.lineTo(ox + Math.sin(t + w) * r * 0.72, oy - Math.cos(t + w) * r * 0.72); cx.stroke(); } cx.beginPath(); cx.moveTo(ox + Math.sin(t) * r, oy - Math.cos(t) * r); cx.lineTo(ox + Math.sin(t + 0.16) * (r - 16), oy - Math.cos(t + 0.16) * (r - 16)); cx.lineTo(ox + Math.sin(t - 0.16) * (r - 16), oy - Math.cos(t - 0.16) * (r - 16)); cx.fill(); cx.lineWidth = 2;
    text('TURN', 190, 84, 20, DIM); text(sdeg(f.turn || 0), 190, 112, 30); text('TILT', 190, 148, 20, DIM); text(sdeg(f.tilt || 0), 190, 176, 30); text('◄► ▲▼   OK = DONE', 8, 232, 18, DIM);
  } else if (R.screen === 'name') { text('RENAME', 8, 24, 22); cx.fillRect(0, 32, 320, 2); text(R.name.padEnd(12), 20, 110, 34); cx.fillRect(20 + R.nc * 20.4, 118, 19, 4); text('TYPE, OR ▲▼◄►', 8, 190, 18, DIM); text('OK = KEEP  MENU = NO', 8, 220, 18, DIM); }
  else if (R.screen === 'del' && f) { text('DELETE', 8, 24, 22); cx.fillRect(0, 32, 320, 2); text(f.name, 20, 110, 34); text('OK OR DELETE = YES', 8, 190, 20); text('ANY OTHER KEY = KEEP', 8, 220, 18, DIM); }
  else R.screen = 'home';
  stex.needsUpdate = true;
}

// ---------- what the keys do
const near = () => R.held || (R.at && Math.hypot(R.at.x - eye.x, R.at.y - eye.y, R.at.z - eye.z) < 2.8);
const click = () => post({ type: 'strike', key: 'rkey', d: { mat: 'bone', size: 0.07, ring: 0.12, p: [R.mic[0], R.mic[1], R.mic[2]] }, vel: 0.05, hard: 0.95 }), press1 = k => { if (!G.tac) return; const p = [R.mic[0], R.mic[1], R.mic[2]]; G.tac(k === 'rec' ? 'latch' : 'down', 'plastic', { at: p, vel: k === 'rec' ? 0.4 : 0.6, o: 'rec' + k }); setTimeout(() => G.tac('up', 'plastic', { at: p, vel: 0.45, o: 'rec' + k }), 90); };
function select(i) { if (!R.files.length) { R.sel = -1; return; } R.sel = (i + R.files.length) % R.files.length; R.tin = R.tout = R.head = 0; R.wave = null; R.waveKey = ''; }
function stopPlay() { post({ type: 'tapePlay', i: 4, on: 0 }); }
// always listening: when a sound you made or met has rung out, the screen offers to keep it. J keeps it, trimmed to the sound; left alone, it goes.
const CATCH = ['ask', 'keep', 'off'];
A.hark = name => { if (R.catch === 'off' || recording() || !A.ready || !name) return; post({ type: 'hark', key: (G.micName ? G.micName.toLowerCase() + ', ' : '') + String(name) }); }; R.dev = dev;
function catchName(n) { const hr = Math.floor(G.tod * 24), mn = Math.floor((G.tod * 24 % 1) * 60), base = n + ' D' + G.day + '-' + String(hr).padStart(2, '0') + String(mn).padStart(2, '0'); let nm = base, k = 0; while (R.files.some(f => f.name === nm)) nm = base + String.fromCharCode(98 + k++); return nm; }
function keepOffer() { const o = R.offer; if (!o) return false; R.offer = null; if (A.viz.left !== undefined && A.viz.left < 1) { say('The card is full. Delete some takes.'); return true; } const f = newFile(catchName(o.name), 2); f.caught = 1; post({ type: 'keep', id: f.id, a: o.a, b: o.b }); R.last = f.id; if (R.sel < 0) R.sel = 0; R.kept = { name: f.name, until: performance.now() + 2500 }; wake(); say('Kept: ' + f.name + '.'); return true; }
function catchCycle() { R.catch = CATCH[(CATCH.indexOf(R.catch) + 1) % 3]; R.offer = null; wake(); say({ ask: 'The recorder offers each sound once it has rung out: J keeps it.', keep: 'The recorder keeps every sound you make or meet, each as its own file.', off: 'The recorder offers nothing. It still listens: R records.' }[R.catch]); }
function catchKey(e) { if (e.code !== 'KeyJ' || (G.panel === 'rec' && R.screen === 'name')) return false; if (e.shiftKey) catchCycle(); else if (!keepOffer()) say(R.catch === 'off' ? 'The recorder is not offering sounds (Shift+J changes that).' : 'Nothing is on offer just now.'); return true; }
function catchTick() { const h = A.viz.heard, now = performance.now(); if (h && h[0] !== R.hseq) { const first = R.hseq === undefined; R.hseq = h[0]; if (!first && h[0] > 0 && R.catch !== 'off' && !recording()) { R.offer = { name: h[1], a: h[2], b: h[3], until: now + 9000 }; if (R.catch === 'keep') keepOffer(); else wake(); } } if (R.offer && now > R.offer.until) R.offer = null; }
function recToggle() {
  if (!near()) return say('The recorder is where you left it.' + (recording() ? ' It is still recording.' : ''));
  if (recording()) { const f = fileById(R.recId); post({ type: 'rec', on: 0 }); R.recId = -1; if (f) { select(R.files.indexOf(f)); say('Stopped. ' + f.name + '.'); } return; }
  if (A.viz.left !== undefined && A.viz.left < 1) return say('The card is full. Delete some takes.');
  stopPlay(); const f = newFile(undefined, R.ch); R.recId = f.id; R.last = f.id; R.recT0 = performance.now(); post({ type: 'rec', on: 1, id: f.id, ch: R.ch }); R.screen = 'home'; wake(); say('Recording ' + f.name + '.');
}
function playToggle() { const f = cur(); if (!near()) return say('The recorder is where you left it.'); if (recording()) return; if (playing()) return stopPlay(); if (!f || !f.len) return say('Nothing recorded yet. R records.');
  // in the hand a take is heard in the phones, and they go on for it; set down, the recorder plays aloud from its own small speaker
  if (R.held && !R.mon) { R.mon = true; say('Phones on. (Set the recorder down and it plays aloud.)', 4); }
  const a = R.tout > R.tin ? R.tin : 0, b = R.tout > R.tin ? R.tout : 0, at = R.head > a && R.head < (b || f.len) - 0.05 ? R.head : undefined;
  post(Object.assign({ type: 'tapePlay', i: 4, id: f.id, own: R.mon ? 0 : 1, spk: R.mon ? 0 : 1, hd: R.mon ? 1 : 0, g: R.mon ? Math.max(R.hp, 1) / 6 : 1.3, lift: 1, a, b, at, turn: rad(f.turn), tilt: rad(f.tilt) }, !R.mon && R.driveFn ? R.driveFn() : {})); wake(); }
function mark() { const f = recording() ? fileById(R.recId) : cur(); if (!f) return; const t = recording() ? A.viz.recLen : playing() ? A.viz.play[1] : R.head; if (f.marks.length >= 9) return say('Nine marks is all it holds.'); f.marks.push(+t.toFixed(2)); f.marks.sort((a, b) => a - b); say('Marked ' + f.name + ' at ' + fmtT(t) + '.'); }
function monToggle() { R.mon = !R.mon; if (playing()) stopPlay(); wake(); say(R.mon ? 'Phones on: you hear what the recorder hears.' : 'Phones off.'); }
function gainStep(d, phones) { wake(); if (phones) { R.hp = clamp(R.hp + Math.sign(d), 0, 10); } else R.gain = clamp(R.gain + d, 0, 100); }
const dead = new Set();
// every take at once; every take under so many seconds
function delAll() { const n = R.files.length; for (const f of R.files.slice()) if (R.recId !== f.id) delFile(f); return n - R.files.length; }
function delShort(sec) { let n = 0; for (const f of R.files.slice()) if (f.len > 0 && f.len < (sec || 10) && R.recId !== f.id) { delFile(f); n++; } return n; }
function delFile(f) { dead.add(f.id); post({ type: 'fileDel', id: f.id }); if (G.cloudOff) G.cloudOff(f.id); R.files.splice(R.files.indexOf(f), 1); if (G.mimic === f.id) G.mimic = -1; if (R.last === f.id) R.last = R.files.length ? R.files[R.files.length - 1].id : -1; select(Math.min(R.sel, R.files.length - 1)); say('Deleted ' + f.name + '.'); }
const CH = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-';
function menuDo(item) { const f = cur(); if (!f) return;
  if (item === 'PLAY') playToggle(); else if (item === 'SET IN') { R.tin = R.head; if (R.tout <= R.tin) R.tout = f.len; } else if (item === 'SET OUT') { R.tout = R.head; if (R.tout <= R.tin) R.tin = 0; }
  else if (item === 'TRIM') { if (R.tout - R.tin < 0.05 || (R.tin === 0 && R.tout >= f.len)) return say('Set an in and an out first.'); stopPlay(); post({ type: 'fileTrim', id: f.id, a: R.tin, b: R.tout }); f.marks = f.marks.filter(m => m >= R.tin && m <= R.tout).map(m => +(m - R.tin).toFixed(2)); say('Trimmed ' + f.name + ' to ' + fmtT(R.tout - R.tin) + '.'); R.tin = R.tout = R.head = 0; }
  else if (item === 'AIM') { R.screen = 'aim'; f.turn = f.turn || 0; f.tilt = f.tilt || 0; } else if (item === 'WRITE PAIR') { if (A.viz.left !== undefined && A.viz.left < f.len) return say('The card is too full for that.'); const nf = newFile(f.name.slice(0, 10) + '-P', 2); post({ type: 'fileAim', id: f.id, to: nf.id, turn: rad(f.turn), tilt: rad(f.tilt) }); say('Written as a pair, aimed ' + sdeg(f.turn || 0) + ': ' + nf.name + '.'); }
  else if (item === 'MARK') mark(); else if (item === 'RENAME') { R.screen = 'name'; R.name = f.name.toUpperCase().slice(0, 12); R.nc = Math.min(11, R.name.length); } else if (item === 'DELETE') R.screen = 'del'; else if (item === 'BACK') R.screen = 'list'; }
// the three that go straight to it, whatever screen is up. BACK is one screen back; DELETE asks, and pressed again does it; SAVE keeps what is in hand: a recording under way, a sound on offer, a
// name being written, and otherwise the chosen take, written out as a file
function backKey() { R.screen = { del: R.delFrom || 'file', name: 'file', aim: 'file', file: 'list', list: 'home' }[R.screen] || 'home'; }
function delKey() { const f = cur(); if (recording()) return say('It is recording. Stop it first.'); if (!f) return say('There is nothing on the card to delete.'); if (R.screen !== 'del') { R.delFrom = R.screen === 'name' || R.screen === 'aim' ? 'file' : R.screen; R.screen = 'del'; } }
async function saveKey() { const f = cur(); if (recording()) return recToggle(); if (R.screen === 'name') return press2('enter'); if (R.screen === 'aim') { R.screen = 'file'; return; } if (R.offer) return keepOffer(); if (!f || !f.len) return say('Nothing recorded yet. R records.'); if (R.saving) return; R.saving = 1;
  try { const d = await ask({ type: 'dump', files: [f.id] }), q = d && d.files && d.files[f.id]; if (!q) return say('That take could not be read.'); const nm = safe(f.name) + '.wav'; download(wavBytes(q.b, d.sr), nm, 'audio/wav'); R.kept = { name: f.name, until: performance.now() + 2500 }; wake(); say('Saved: ' + nm + '. It stays on the card too.', 4); } finally { R.saving = 0; } }
function press(k) { wake(); tapCase(); click(); press1(k); const f = cur(), n = R.files.length; const km = keyMeshes.find(m => m.userData.key === k); if (km) km.userData.down = 0.09; press2(k, f, n); }
function press2(k, f = cur(), n = R.files.length) {
  if (k === 'back') return backKey(); if (k === 'save') return saveKey(); if (k === 'del' && R.screen !== 'del') return delKey();
  if (k === 'rec') return recToggle(); if (k === 'stop') return recording() ? recToggle() : stopPlay(); if (k === 'play') return playToggle(); if (k === 'mark') return mark();
  if (R.screen === 'del') { if ((k === 'enter' || k === 'del') && f) { delFile(f); R.screen = 'list'; } else R.screen = R.delFrom || 'file'; R.delFrom = null; return; }
  if (R.screen === 'name') { if (k === 'menu') R.screen = 'file'; else if (k === 'enter') { const nm = R.name.trim(); if (nm && f) f.name = nm; R.screen = 'file'; } else if (k === 'left') R.nc = Math.max(0, R.nc - 1); else if (k === 'right') R.nc = Math.min(11, R.nc + 1); else { const s = R.name.padEnd(12).split(''), i = CH.indexOf(s[R.nc]); s[R.nc] = CH[(Math.max(0, i) + (k === 'up' ? 1 : CH.length - 1)) % CH.length]; R.name = s.join('').trimEnd(); } return; }
  if (R.screen === 'aim' && f) { if (k === 'enter' || k === 'menu') { R.screen = 'file'; return; } if (k === 'left' || k === 'right') f.turn = ((f.turn || 0) + (k === 'left' ? -15 : 15) + 540) % 360 - 180; else f.tilt = clamp((f.tilt || 0) + (k === 'up' ? 15 : -15), -90, 90); post({ type: 'tapeAim', i: 4, turn: rad(f.turn), tilt: rad(f.tilt) }); return; }
  if (k === 'menu') { R.screen = R.screen === 'home' ? 'list' : R.screen === 'list' ? 'home' : 'list'; R.row = 0; return; }
  if (R.screen === 'home') { if (k === 'enter') { if (f) { R.screen = 'file'; R.row = 0; } } else if (k === 'left' || k === 'right') { if (!recording()) { R.ch = R.ch === 4 ? 2 : 4; say(R.ch === 4 ? 'Four channels: the take keeps every direction, to be aimed afterwards. It fills the card twice as fast.' : 'Two channels: the pair of capsules, as they point.'); } } else if (n) { const was = playing(); if (was) stopPlay(); select(R.sel + (k === 'up' ? -1 : 1)); if (was) playToggle(); } }
  else if (R.screen === 'list') { if (k === 'enter') { if (f) { R.screen = 'file'; R.row = 0; } } else if (n) select(R.sel + (k === 'up' ? -1 : k === 'down' ? 1 : k === 'left' ? -5 : 5)); }
  else if (R.screen === 'file' && f) { const M = menuOf(f); if (k === 'up') R.row = (R.row + M.length - 1) % M.length; else if (k === 'down') R.row = (R.row + 1) % M.length; else if (k === 'enter') menuDo(M[R.row]); else { const was = playing(); if (was) R.head = A.viz.play[1]; R.head = clamp(R.head + (k === 'left' ? -0.25 : 0.25), 0, Math.max(0, f.len - 0.05)); if (was) { stopPlay(); playToggle(); } } }
}
// looking at it closely: the pointer is free, the keys can be pressed with it
function lookToggle() { if (G.panel === 'rec') { G.panel = null; return; } if (G.panel) return; if (!R.held) { if (!near()) return say('The recorder is where you left it.'); pickUp(); } G.panel = 'rec'; wake(); document.exitPointerLock && document.exitPointerLock(); }
function recKey(e) { const c = e.code; if (c === 'Escape' && R.screen === 'name') { R.screen = 'file'; return; } if (c === 'Escape' || (c === 'KeyT' && R.screen !== 'name')) { G.panel = null; return; }
  if (R.screen === 'name') { if (c === 'Enter') return press('enter'); if (c === 'Backspace') { R.name = R.name.slice(0, -1); R.nc = Math.min(R.nc, R.name.length); wake(); return; } if (c.startsWith('Arrow')) return press(c.slice(5).toLowerCase()); const ch = e.key && e.key.length === 1 ? e.key.toUpperCase() : ''; if (ch && CH.includes(ch) && R.name.length < 12) { const s = R.name.padEnd(R.nc).split(''); s.splice(R.nc, s[R.nc] === undefined ? 0 : 1, ch); R.name = s.join('').slice(0, 12); R.nc = Math.min(11, R.nc + 1); wake(); } return; }
  const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'enter', KeyR: 'rec', KeyP: 'play', Space: 'play', KeyS: 'stop', KeyN: 'menu', KeyK: 'mark', Tab: 'menu', Backspace: 'back', Delete: 'del', KeyW: 'save' }; if (map[c]) return press(map[c]);
  if (c === 'KeyM') monToggle(); else if (c === 'BracketLeft' || c === 'Minus') gainStep(-2, e.shiftKey); else if (c === 'BracketRight' || c === 'Equal') gainStep(2, e.shiftKey); }
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
addEventListener('mousedown', e => { if (G.panel !== 'rec' || e.button !== 0) return; ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects([...keyMeshes, wheelG, wheelP], true)[0]; if (!hit) return; let o = hit.object; while (o && !o.userData.key) o = o.parent; if (!o) return; const k = o.userData.key; if (k === 'gain') gainStep(e.shiftKey ? -5 : 5); else if (k === 'phones') gainStep(e.shiftKey ? -1 : 1, true); else press(k); });
addEventListener('wheel', e => { if (!G.started || !(G.panel === 'rec' || (R.held && keys.KeyQ && !G.panel))) return; const now = performance.now(); if (now - whl.t > 400) whl.a = 0; whl.t = now; whl.a += e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; while (Math.abs(whl.a) >= 100) { const up = whl.a < 0; whl.a -= up ? -100 : 100; if (e.shiftKey) { if (now - whl.p < 120) continue; whl.p = now; } gainStep(up ? 2 : -2, e.shiftKey); } }, { passive: true });
const whl = { a: 0, t: 0, p: 0 };

// ---------- leaving it somewhere, taking it back
const zoneAt = (x, z) => zones.find(q => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && (q.need ? G[q.need] : !G.aloft));
const floorAt = (x, z) => { const zn = zoneAt(x, z); return zn && (zn.y !== undefined || zn.indoor) ? (zn.y !== undefined ? zn.y - 0.16 : SITES[zn.name === 'the warehouse' ? 'ware' : zn.name === 'the house' ? 'manor' : 'lab'][3]) + 0.16 : groundH(x, z); };
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler(0, 0, 0, 'YXZ');
function setStand() { const a = R.at; stand.visible = false; if (!a || R.held) return; const fl = floorAt(a.x, a.z); if (a.how === 'hung') { stand.visible = true; stand.scale.set(0.25, 0.9, 0.25); stand.position.set(a.x, a.y + 0.5, a.z); } else if (a.y - fl > 0.12) { stand.visible = true; stand.scale.set(1, a.y - fl, 1); stand.position.set(a.x, (a.y + fl) / 2 - 0.012, a.z); } }
function placeAt(a) { R.held = false; R.at = G.recAt = a; scene.add(g); hand.visible = false; g.position.set(a.x, a.y, a.z); g.rotation.set(a.pitch, a.yaw, 0, 'YXZ'); g.scale.setScalar(1); setStand(); }
function pickUp() { R.held = true; R.at = G.recAt = null; camera.add(g); hand.visible = true; stand.visible = false; }
function placeToggle() {
  if (G.panel) return; if (!R.held) { if (!near()) return say('The recorder is where you left it.'); pickUp(); return say('The recorder is back in your hand.' + (recording() ? ' Still recording.' : '')); }
  camera.getWorldDirection(v1); const t = G.target, fl = floorAt(P.x + fwd.x * 0.8, P.z + fwd.z * 0.8); let a;
  if (t && !t.water && t.pos.distanceTo(eye) < 3.4) { v2.copy(t.pos).sub(eye); const d = v2.length(); v2.multiplyScalar(1 / d); const k = Math.max(0.3, d - (t.r * 0.7 + 0.14)); a = { x: eye.x + v2.x * k, y: Math.max(floorAt(eye.x + v2.x * k, eye.z + v2.z * k) + 0.03, eye.y + v2.y * k), z: eye.z + v2.z * k, yaw: Math.atan2(-v2.x, -v2.z), pitch: Math.asin(clamp(v2.y, -1, 1)), how: 'aimed' }; if (t.beside) { /* it is played with both hands: not in front of them */ a.x += Math.cos(P.yaw) * t.beside; a.z -= Math.sin(P.yaw) * t.beside; a.y = eye.y - 0.42; a.yaw += 0.55; } say('The recorder is set by the ' + t.name + ', pointing at it.'); }
  else if (P.pitch > 0.45 && (zoneAt(P.x, P.z) || colliders.some(c => c.r && c.r < 0.9 && Math.hypot(c.x - P.x, c.z - P.z) < 2.6))) { a = { x: eye.x + v1.x * 0.6, y: eye.y + 0.32, z: eye.z + v1.z * 0.6, yaw: P.yaw, pitch: -1.25, how: 'hung' }; say('The recorder hangs by its cord, capsules down.'); }
  else { a = { x: P.x + fwd.x * 0.8, y: fl + 0.03, z: P.z + fwd.z * 0.8, yaw: P.yaw, pitch: 0.14, how: 'ground' }; say('The recorder is on the ground, pointing where you looked.'); }
  placeAt(a); }
const recPrompt = () => !R.held && near() ? 'recorder' + (recording() ? '  (recording)' : '') + '\n[V] pick up   [R] ' + (recording() ? 'stop' : 'record') + '   [T] look at it' : '';

// ---------- every frame
const LOW = [-0.2, -0.235, -0.44, 0.95, 0.3, 0.08], UP = [-0.12, -0.1, -0.36, 0.32, 0.04, 0], NEARP = [0.006, -0.008, -0.168, 1.44, 0, 0];
let scrT = 0, statT = 0, syncT = 0, lastYaw = 0, lastPitch = 0, readyT = 0;
function updateRecorder(dt, t) { catchTick(); g.visible = !(R.held && (G.under || G.panel === 'deck' || G.panel === 'table' || G.watchUp));
  if (G.tod < R.told - 0.5) G.day++; R.told = G.tod; R.stow = (R.stow || 0) + ((G.stow || 0) - (R.stow || 0)) * Math.min(1, dt * 12); if (R.held && R.stow > 0.97) g.visible = false;   // put away: out of sight altogether, for on a tall screen there is no below to be lowered to
  R.raise += ((R.held && keys.KeyQ && !G.panel ? 1 : 0) - R.raise) * Math.min(1, dt * 9); R.look += ((G.panel === 'rec' ? 1 : 0) - R.look) * Math.min(1, dt * 10); G.recLook = R.look; G.recRaise = R.raise; smat.emissiveIntensity = 0.1 + 0.55 * (G.night || 0) * Math.max(R.look, 0.35);   // at night the screen's own light is what you read it by
  const ang = Math.hypot(P.yaw - lastYaw, P.pitch - lastPitch) / Math.max(dt, 1e-3); lastYaw = P.yaw; lastPitch = P.pitch;
  if (R.held) { const a = R.raise, b = R.look, sw = P.speed ? Math.sin(t * 7.5) * 0.004 : 0, L = i => (LOW[i] + (UP[i] - LOW[i]) * a) * (1 - b) + NEARP[i] * b, nar = clamp(camera.aspect / 1.6, 0.3, 1); G.narrow = nar; g.position.set(L(0) * (nar + (1 - nar) * b), L(1) + sw + Math.sin(t * 0.9) * 0.0015 + (1 - nar) * 0.03 * (1 - b) - (0.34 + 0.4 * (1 - nar)) * R.stow, L(2) - (1 - nar) * 0.1 * (1 - b)); g.rotation.set(L(3), L(4), L(5)); }
  else if (R.at && R.at.how === 'hung') g.rotation.set(R.at.pitch + Math.sin(t * 1.3) * 0.03, R.at.yaw + Math.sin(t * 0.7) * 0.06, 0, 'YXZ');
  // the hand that holds it: the case lies in the palm, the fingers come round its right edge, the thumb lies up the left one and goes to a key when a key is pressed
  if (R.LH) { const H = R.LH; H.g.visible = R.held; if (R.held) { let kp = null; for (const k of keyMeshes) if ((k.userData.down || 0) > 0) kp = k; R.thumb = (R.thumb || 0) + ((kp ? 1 : 0) - (R.thumb || 0)) * Math.min(1, dt * 18); lhE.set(-0.16, -0.17, 0.3); H.nudge[12] = 0.5 * R.thumb; H.nudge[13] = 0.45 * R.thumb; H.nudge[14] = 0.35 * R.thumb; H.aim(lhP.set(...R.lhT.p), lhQ, lhE); H.update(dt, t); } }
  // where the capsules are and where they point
  g.updateWorldMatrix(true, true); v1.set(0, 0.004, -0.11).applyMatrix4(dev.matrixWorld); dev.getWorldQuaternion(q1); v2.set(0, 0, -1).applyQuaternion(q1);
  if (R.held && R.raise > 0.01) { camera.getWorldDirection(fwdCam); v2.multiplyScalar(1 - R.raise).addScaledVector(fwdCam, R.raise).normalize(); }
  R.mic = [v1.x, v1.y, v1.z, Math.atan2(-v2.x, -v2.z), Math.asin(clamp(v2.y, -1, 1))];
  R.tap = Math.max(0, R.tap - dt); const handle = R.held ? clamp(clamp((P.speed - 2.5) / 3.7, 0, 1) * (G.numb ? 0 : 0.45) + (P.speed ? 0.04 : 0) + Math.min(0.5, ang * 0.05) * (1 - 0.4 * R.raise) + (R.tap > 0 ? 0.6 : 0), 0, 1) : 0;
  if (A.ready) { readyT += dt; post({ type: 'pose', ear: [eye.x, eye.y, eye.z, P.yaw], mic: R.mic, handle, wind: 1, indoor: zoneAt(v1.x, v1.z) ? 1 : 0, gain: Math.pow(10, (R.gain - 75) * 0.48 / 20), mon: R.mon ? 1 : 0, hp: R.hp / 8 });
    statT -= dt; if (statT < 0) { statT = 2; post({ type: 'pose', deck: [CAMP.x + 2.2, CAMP.y + 0.75, CAMP.z - 5.6], src: { fire: [CAMP.x, CAMP.y + 0.3, CAMP.z], hum: [SITES.lab[0], SITES.lab[3] + 2, SITES.lab[1]], water: [SITES.pond[0], POND_Y, SITES.pond[1], SITES.pond[2]] } }); } }
  // the take ended on its own (ninety seconds, or the card filled)
  if (recording() && A.ready && A.viz.rec < 0 && performance.now() - R.recT0 > 700) { const f = fileById(R.recId); R.recId = -1; if (f) { select(R.files.indexOf(f)); say('The take ended: ' + f.name + '.'); } }
  // names here, sound there: keep the two lists in step
  syncT -= dt; if (syncT < 0 && A.ready && A.viz.files) { syncT = 0.25; for (const [id, len, ch, gen] of A.viz.files) { let f = fileById(id); if (!f && dead.has(id)) continue; if (!f) { f = { id, name: 'B' + String(id).padStart(3, '0'), day: G.day, tod: G.tod, len: 0, ch, marks: [], gen: 0 }; R.files.push(f); R.nextId = Math.max(R.nextId, id + 1); } f.len = len; f.ch = ch; f.gen = gen; }
    if (R.sel < 0 && R.files.length) select(R.files.length - 1); const f = cur(); if (f && R.screen === 'file' && f.len && R.waveKey !== f.id + ':' + f.gen) { R.waveKey = f.id + ':' + f.gen; getWave(f.id, w => { R.wave = w; }, 150); } }
  const f = cur(); if (f && playing() && A.viz.play[2] === f.id) R.head = A.viz.play[1];
  // the object itself
  R.lit = Math.max(0, R.lit - dt / 9); smat.emissiveIntensity = 0.05 + 0.16 * Math.min(1, R.lit * 3 + (recording() ? 0.5 : 0)); const clip = A.viz.mic && A.viz.mic[4];
  MT.lamp.emissiveIntensity = recording() ? (clip ? 12 : 7 + 2 * Math.sin(performance.now() / 380)) : 0; { const h = Math.min(dt, 0.03); cap.v += ((recording() ? 1 : 0) - cap.a) * 190 * h - cap.v * 19 * h; cap.a += cap.v * h; for (const c of CAPS) c.rotation.y = -c.userData.s * 1.52 * cap.a; } MT.red.emissiveIntensity = recording() ? 0.5 : 0; wheelG.rotation.y = -R.gain / 100 * 4.6; wheelP.rotation.y = R.hp / 10 * 4.2;
  for (const k of keyMeshes) { const d = k.userData.down || 0; k.userData.down = Math.max(0, d - dt); k.position.y = (k.userData.y0 || 0.012) - (d > 0 ? 0.0014 : 0); }
  scrT -= dt; if (scrT < 0 && (R.held || near())) { scrT = R.look > 0.5 ? 0.06 : 0.1; drawScreen(); }
}
const fwdCam = new THREE.Vector3();
// where a key is on the page (for the driven play-through, which clicks the real keys)
function keyXY(name) { const k = keyMeshes.find(m => m.userData.key === name) || (name === 'gain' ? wheelG : wheelP); k.getWorldPosition(v1).project(camera); return [(v1.x + 1) / 2 * innerWidth, (1 - v1.y) / 2 * innerHeight]; }
// the line at the top left of the view: fixed width, so nothing jumps
const recLine = () => { const v = A.viz; if (recording()) { const f = fileById(R.recId); return '● REC ' + fmtT(v.recLen || 0) + '  ' + (f ? f.name : '').padEnd(12) + (R.held ? '' : '  left behind'); } return '○ ' + String(R.files.length).padStart(2) + ' takes  ' + fmtM(v.left === undefined ? 720 : v.left) + ' left' + (R.mon ? '  phones' : '        ') + (R.held ? '' : '  left behind'); };
const micLevel = () => recording() || R.mon || R.raise > 0.3 || G.panel === 'rec' ? Math.max(A.viz.mic ? A.viz.mic[0] : 0, A.viz.mic ? A.viz.mic[1] : 0) : -1;
// for keeping
const plain = () => ({ catch: R.catch, tidy: !!R.tidy, ch: R.ch, held: R.held || !!G.recLaid, at: R.at, gain: R.gain, mon: R.mon, hp: R.hp, files: R.files.map(f => Object.assign({}, f, { marks: f.marks.slice() })), sel: R.sel, nextId: R.nextId, last: R.last });
function restoreRec(s) { if (!s) return; Object.assign(R, { catch: CATCH.includes(s.catch) ? s.catch : 'ask', tidy: !!s.tidy, offer: null, ch: s.ch === 4 ? 4 : 2, gain: s.gain, mon: false, hp: s.hp, files: s.files || [], sel: s.sel, nextId: s.nextId, last: s.last, recId: -1, screen: 'home' }); if (!s.held && s.at) placeAt(s.at); else pickUp(); }

export { catchKey, keepOffer, catchCycle };
// The recorder by itself, for use outside the game: a picture of it from above on nothing (for an icon), and the thing itself as a model file.
function recIcon(size) { const sc = new THREE.Scene(), c = dev.clone(true), rd = renderer, rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 }); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(1); sc.add(c); sc.environment = scene.environment; sc.add(new THREE.HemisphereLight(0xffffff, 0x555555, 1.6)); const d = new THREE.DirectionalLight(0xffffff, 2.4); d.position.set(-0.4, 1, 0.5); sc.add(d);
  const cam = new THREE.OrthographicCamera(-0.1, 0.1, 0.1, -0.1, 0.01, 4); cam.position.set(0.035, 0.6, 0.14); cam.up.set(0, 0, -1); cam.lookAt(0, 0, -0.012); const col = new THREE.Color(), a0 = rd.getClearAlpha(); rd.getClearColor(col); const tg = rd.getRenderTarget(); rd.setRenderTarget(rt); rd.setClearColor(0x000000, 0); rd.clear(); rd.render(sc, cam); const px = new Uint8Array(size * size * 4); rd.readRenderTargetPixels(rt, 0, 0, size, size, px); rd.setRenderTarget(tg); rd.setClearColor(col, a0); rt.dispose();
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g2 = cv.getContext('2d'), im = g2.createImageData(size, size); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = ((size - 1 - y) * size + x) * 4, o = (y * size + x) * 4, al = px[i + 3] / 255 || 1; for (let k = 0; k < 3; k++) im.data[o + k] = Math.round(255 * Math.pow(Math.min(1, px[i + k] / 255 / al) , 1 / 2.2)); im.data[o + 3] = px[i + 3]; } g2.putImageData(im, 0, 0); return cv.toDataURL('image/png'); }
async function recGlb() { const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js'), c = dev.clone(true); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(1); const buf = await new Promise((res, rej) => new GLTFExporter().parse(c, res, rej, { binary: true })); let bin = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(bin); }
export { recIcon, recGlb, placeAt, pickUp, delAll, delShort, recording, floorAt, zoneAt, R, updateRecorder, recToggle, playToggle, placeToggle, monToggle, gainStep, lookToggle, recKey, recPrompt, recLine, micLevel, newFile, fileById, press, keyXY, plain as recPlain, restoreRec };
