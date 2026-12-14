// The receiver. An old communications set on a crate at camp, still lit. What it picks up is made in the engine as it is heard: carriers with talk under them
// that cannot be made out, a hand on a key, counting tones, chatter, pips, a held chord, knocking; static between. E leans in to its front, which fills the
// view: the set itself, turned to you. The large knob tunes (slowly: it is geared), BAND has four positions and each is a different lot of stations, AUDIO GAIN
// is how loud, SELECTIVITY is how wide a slice of the band is let through (narrow picks one signal out of its neighbours; wide lets them in), BFO PITCH leans
// the set's own oscillator so that a signal off its mark whistles higher or lower, RF GAIN is how much of the static comes with it, POWER turns it off. The
// meter goes with what comes out. It sounds from where it stands, so it can be recorded like anything else.
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { groundH } from '../world/land.js';
import { scene, renderer } from '../world/gfx.js';
import { prop, MODELS } from '../world/assets.js';
import { addObj, colliders } from '../world/things.js';
import { A, post } from '../core/audio.js';
import { G, say } from './state.js';
import { HOOKS } from './input.js';
import { CAMP } from './camp.js';

const V3 = THREE.Vector3, X0 = CAMP.x + 7.6, Z0 = CAMP.z - 1.0, Y0 = groundH(X0, Z0), src = MODELS.made_ham_radio;
const RD = { ok: !!src, open: false, k: 0, on: false, f: 0.42, bw: 0.5, vol: 0.55, band: 1, bfo: 0.5, rf: 0.5, lv: 0, deg: 42, sent: 0, turns: 0, extra: {} };
const BANDS = [[1.8, 2.0], [3.5, 4.0], [7.0, 7.3], [14.0, 14.35]], mhz = () => BANDS[RD.band][0] + (BANDS[RD.band][1] - BANDS[RD.band][0]) * RD.f;
let FAT = 1; try { FAT = matchMedia('(pointer: coarse)').matches ? 1.6 : 1; } catch (e) { /* old browser */ }
// which knob does what: its node on the set, how it reads and is set (0..1), how far it turns, and how finely
const KN = [['tuning', () => RD.f, t => { RD.f = t; }, 37.7, 0.0011], ['audio_gain', () => RD.vol, t => { RD.vol = t; }, 4.8, 0.0042], ['selectivity', () => RD.bw, t => { RD.bw = t; }, 4.8, 0.0042], ['bfo_pitch', () => RD.bfo, t => { RD.bfo = t; }, 4.8, 0.0042], ['rf_gain', () => RD.rf, t => { RD.rf = t; }, 4.8, 0.0042],
  ['band', () => RD.band / 3, t => { RD.band = Math.round(clamp(t, 0, 1) * 3); }, 2.1, 0.006], ['mode', null, null, 2.1, 0.006], ['limiter', null, null, 2.1, 0.006], ['cw_limit', null, null, 4.8, 0.0042], ['phasing', null, null, 4.8, 0.0042]];
const send = () => { if (A.ready) post({ type: 'radio', on: RD.on ? 1 : 0, f: RD.f, bw: RD.bw, vol: RD.vol * RD.vol * 0.75, band: RD.band, bfo: (RD.bfo - 0.5) * 2, rf: RD.rf, p: [X0, Y0 + 0.66, Z0] }); };
// the two sets: the one in the world, and the same one again for the close view. Each has its knobs, its needle, its lamps
const sets = []; function fit(root) { const S = { root, kn: {}, base: {}, needle: root.getObjectByName('vu_needle'), lights: root.getObjectByName('dial_lights'), power: root.getObjectByName('power') }; for (const k of KN) { const n = root.getObjectByName(k[0]); if (n) { S.kn[k[0]] = n; S.base[k[0]] = n.rotation.z; } } sets.push(S); return S; }
const world = new THREE.Group(); world.position.set(X0, Y0, Z0); world.rotation.y = Math.atan2(CAMP.x - X0, CAMP.z - Z0); scene.add(world);
if (src) { const cr = prop('wooden_crate_02', null, { wx: 1 }); const h = cr.userData.size ? cr.userData.size.y : 0.5; cr.scale.setScalar(0.5 / Math.max(0.1, h)); world.add(cr); src.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); src.position.set(0, 0.5, 0); world.add(src); fit(src); }
const obj = src ? addObj({ name: 'the receiver', mat: 'metal', size: 1.2, pos: new V3(X0, Y0 + 0.64, Z0), r: 0.45, verbs: '', far: 3, world: 1, field: () => ['[E] lean in to its front', RD.on ? mhz().toFixed(3).padStart(7) + ' MHz' : 'switched off'] }) : null; if (obj) { obj.id = 'radio'; colliders.push({ x: X0, z: Z0, r: 0.5 }); }
// ---------- its front, close
const PN = { scene: null, cam: null, set: null, drag: null, lc: null, lt: null, W: 0.52, H: 0.32 };
function build() { const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.02, 30); PN.scene = sc; PN.cam = cam; sc.add(new THREE.HemisphereLight(0xdfe7ea, 0x3a3630, 1.1)); const key = new THREE.DirectionalLight(0xfff3e0, 2.2); key.position.set(-0.6, 0.9, 1.4); sc.add(key);
  const dim = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: 0x050607, transparent: true, opacity: 0.8, depthWrite: false, fog: false })); dim.position.z = -0.6; sc.add(dim); const m = src.clone(true); m.position.set(0, -0.135, -0.175); sc.add(m); PN.set = fit(m);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 64; PN.lc = c; PN.lt = new THREE.CanvasTexture(c); PN.lt.colorSpace = THREE.SRGBColorSpace; const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.03125), new THREE.MeshBasicMaterial({ map: PN.lt, transparent: true, depthWrite: false, fog: false })); lab.position.set(0, -0.165, 0.01); sc.add(lab); }
function label() { const g = PN.lc.getContext('2d'); g.clearRect(0, 0, 1024, 64); g.font = '600 30px Consolas, "Courier New", monospace'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = 'rgba(233,222,190,0.95)'; g.fillText(RD.on ? 'BAND ' + (RD.band + 1) + '  ' + mhz().toFixed(4).padStart(8) + ' MHz   WIDTH ' + (0.3 + 3.4 * RD.bw).toFixed(1) + ' kHz   GAIN ' + RD.vol.toFixed(2) : 'OFF   (the lever at the lower left)', 512, 32); PN.lt.needsUpdate = true; }
const scr = n => { const v = n.getWorldPosition(new V3()).project(PN.cam), b = renderer.domElement.getBoundingClientRect(); return [b.left + (v.x * 0.5 + 0.5) * b.width, b.top + (0.5 - v.y * 0.5) * b.height]; };
const pick = e => { let best = null, bd = 44 * FAT; const S = PN.set; for (const k of KN) { const n = S.kn[k[0]]; if (!n) continue; const p = scr(n), d = Math.hypot(p[0] - e.clientX, p[1] - e.clientY); if (d < bd * (k[0] === 'tuning' ? 1.5 : 1)) { bd = d; best = k; } } if (S.power) { const p = scr(S.power), d = Math.hypot(p[0] - e.clientX, p[1] - e.clientY); if (d < bd) return 'power'; } return best; };
function setPower(on) { RD.on = on; RD.sent = 0; send(); say(on ? 'It comes up with a hum, and then there is the air.' : 'Off.', 3); }
function down(e) { if (!RD.open || RD.k < 0.6) return; e.preventDefault(); const k = pick(e); if (k === 'power') { setPower(!RD.on); return; } if (!k) { const b = renderer.domElement.getBoundingClientRect(), nx = (e.clientX - b.left) / b.width, ny = (e.clientY - b.top) / b.height; if (nx < 0.04 || nx > 0.96 || ny < 0.04 || ny > 0.96) close(); return; }
  const up = PN.cam.rotation.z ? [1, 0] : [0, -1]; PN.drag = { k, x: e.clientX, y: e.clientY, t: k[1] ? k[1]() : RD.extra[k[0]] || 0.5, ux: up[0], uy: up[1] }; }
function turn(k, t) { t = clamp(t, 0, 1); if (k[2]) { const b0 = RD.band; k[2](t); if (RD.band !== b0) RD.sent = 0; } else RD.extra[k[0]] = t; RD.turns++; send(); }
function move(e) { if (!RD.open) return; const D = PN.drag; if (D) turn(D.k, D.t + ((e.clientX - D.x) * D.ux + (e.clientY - D.y) * D.uy) * D.k[4] * (e.shiftKey ? 0.25 : 1)); else renderer.domElement.style.cursor = pick(e) ? 'pointer' : ''; }
function wheel(e) { if (!RD.open) return; const k = pick(e); if (!k || k === 'power') return; e.preventDefault(); turn(k, (k[1] ? k[1]() : RD.extra[k[0]] || 0.5) + (e.deltaY < 0 ? 1 : -1) * (k[0] === 'tuning' ? 0.0025 : k[0] === 'band' ? 0.34 : 0.03) * (e.shiftKey ? 0.25 : 1)); }
if (typeof addEventListener !== 'undefined' && src) { const el = renderer.domElement; el.addEventListener('mousedown', down); addEventListener('mousemove', move); addEventListener('mouseup', () => { PN.drag = null; }); el.addEventListener('wheel', wheel, { passive: false }); }
function open() { if (!src) return; if (!PN.scene) build(); RD.open = true; RD.k = Math.max(RD.k, 0.001); G.panel = 'radio'; document.exitPointerLock && document.exitPointerLock(); if (!RD.on) setPower(true); if (!RD.told) { RD.told = 1; setTimeout(() => say('Drag a knob up or down. The large one tunes; Shift, or the wheel, goes finely. The lever at the lower left is the power. Esc steps back.', 9), 3200); } }
function close() { RD.open = false; PN.drag = null; if (G.panel === 'radio') G.panel = null; renderer.domElement.style.cursor = ''; }
function drawRadio() { if (RD.k <= 0 || !PN.scene) return; const el = renderer.domElement, as = el.clientWidth / Math.max(1, el.clientHeight), k = RD.k * RD.k * (3 - 2 * RD.k), tn = Math.tan(15 * Math.PI / 180), tall = as < 0.9, need = tall ? Math.max((PN.W + 0.04) / tn / 2, (PN.H + 0.06) / as / tn / 2) : Math.max((PN.H + 0.08) / tn / 2, (PN.W + 0.06) / as / tn / 2); PN.cam.aspect = as; PN.cam.position.set(0, 0, need + (1 - k) * 4); PN.cam.rotation.set(0, 0, tall ? -Math.PI / 2 : 0); PN.cam.updateProjectionMatrix(); PN.cam.updateMatrixWorld(true); PN.scene.environment = scene.environment; label();
  const ac = renderer.autoClear, tg = renderer.getRenderTarget(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(PN.scene, PN.cam); renderer.autoClear = ac; renderer.setRenderTarget(tg); }
if (src) { HOOKS.mouse.push(b => (b === 0 && G.target === obj) ? true : false); HOOKS.key.push(e => { if (e.code === 'KeyE' && G.target === obj) { open(); return true; } return false; }); }
function updateRadio(dt) { if (!src) return; if (RD.open && G.panel !== 'radio') close(); RD.k = clamp(RD.k + (RD.open ? dt : -dt) * 3.2, 0, 1); if (!A.ready || !G.started) return; if (!RD.sent) { RD.sent = 1; send(); }
  // the needle: from rest at +42 degrees to -44 at full, quick up and slow back, as a meter is
  RD.lv = RD.on ? (A.viz && A.viz.radio) || 0 : 0; const target = RD.on ? Math.max(-44, 42 - Math.min(RD.lv / 0.16, 1.36) * 63) : 42, tau = target < RD.deg ? 0.085 : 0.24; RD.deg += (target - RD.deg) * (1 - Math.exp(-dt / tau));
  for (const S of sets) { if (S.needle) S.needle.rotation.z = RD.deg * Math.PI / 180; if (S.lights) S.lights.visible = RD.on; if (S.power) S.power.rotation.z = RD.on ? 0 : 51 * Math.PI / 180; for (const k of KN) { const n = S.kn[k[0]]; if (n) n.rotation.z = S.base[k[0]] - ((k[1] ? k[1]() : RD.extra[k[0]] === undefined ? 0.5 : RD.extra[k[0]]) - 0.5) * k[3]; } } }
const radioPlain = () => ({ on: RD.on, f: +RD.f.toFixed(5), bw: RD.bw, vol: RD.vol, band: RD.band, bfo: RD.bfo, rf: RD.rf, told: RD.told || 0 }), restoreRadio = s => { if (!s) return; for (const k of ['on', 'f', 'bw', 'vol', 'band', 'bfo', 'rf', 'told']) if (s[k] !== undefined) RD[k] = s[k]; RD.sent = 0; };
export { RD as RADIO, PN as RADIOPANEL, KN as RADIOKNOBS, obj as radioObj, open as openRadio, close as closeRadio, setPower, drawRadio, updateRadio, radioPlain, restoreRadio, mhz };
