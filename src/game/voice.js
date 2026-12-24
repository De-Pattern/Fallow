// M13: the walker's own voice. Hold the full stop and he sings: the note goes with how high he is looking. What he has eaten changes his
// throat: berries make it small and bright, ash roughens and lowers it, resin narrows it, a moth leaves it all breath and flutter, a bulb
// of the growth makes it something that is not a voice, and water washes it all out. The comma eats what he is looking at.
import * as THREE from 'three';
import { rr, clamp } from '../core/util.js';
import { SITES, groundH } from '../world/land.js';
import { scene, MAT3, mesh, cyl, sph } from '../world/gfx.js';
import { addObj } from '../world/things.js';
import { A, post } from '../core/audio.js';
import { G, P, eye, fwd, say } from './state.js';
import { HOOKS } from './input.js';

const BASE = { vowel: 1, air: 0.15, edge: 0.3, growl: 0, shift: 1, wide: 1, rate: 0, depth: 0 };
const FOOD = { berries: [{ vowel: 2, shift: 1.16, air: 0.08, edge: 0.2 }, 'Sour. Your voice sits higher in the head, and smaller.'], ash: [{ growl: 0.8, shift: 0.84, edge: 0.55, vowel: 1.2 }, 'Ash on the tongue. Whatever you sing now comes out rough, and from lower down.'], resin: [{ vowel: 3, wide: 0.45, edge: 0.85, air: 0.05 }, 'Resin. It closes the throat to a reed.'],
  moth: [{ air: 0.75, rate: 6.5, depth: 0.12, vowel: 4.6 }, 'It was dry, and it is still moving. Your voice is mostly breath.'], bulb: [{ vowel: 4, wide: 0.35, rate: 0.23, depth: 0.5, edge: 0.6, shift: 1.05 }, 'It tastes of a struck bell. That is not your voice.'], water: [null, 'Water. Your own voice again.'] };
const V = { p: Object.assign({}, BASE), eaten: [], on: false, sing: 0, semi: null, sent: 0, sung: 0, f: 130, told: 0 };
// things to eat that were not there before: berries on low bushes, resin run down a trunk
const R = (() => { let s = 808; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })(), berryMat = new THREE.MeshStandardMaterial({ color: 0x3a1420, roughness: 0.35 }), resinMat = new THREE.MeshStandardMaterial({ color: 0xb98a2c, roughness: 0.15, transparent: true, opacity: 0.85 });
[[9, -17], [-21, 12], [34, 20], [-12, -38], [52, -11]].forEach(([dx, dz], i) => { const x = SITES.camp[0] + dx, z = SITES.camp[1] + dz, y = groundH(x, z), g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); for (let k = 0; k < 9; k++) { const a = R() * 6.283, L = 0.5 + R() * 0.5, st = mesh(cyl(0.004, 0.01, L, 4), MAT3.wood, Math.cos(a) * 0.12, L * 0.42, Math.sin(a) * 0.12, g); st.rotation.z = Math.cos(a) * 0.5; st.rotation.x = -Math.sin(a) * 0.5; for (let b = 0; b < 4; b++) mesh(sph(0.012, 6, 5), berryMat, Math.cos(a) * (0.12 + L * 0.25) + (R() - 0.5) * 0.08, L * (0.55 + R() * 0.3), Math.sin(a) * (0.12 + L * 0.25) + (R() - 0.5) * 0.08, g, false); }
  addObj({ name: 'a bush with dark berries', mat: 'leaves', size: 0.6, pos: new THREE.Vector3(x, y + 0.5, z), r: 0.5, verbs: 'sr', far: 3, eat: 'berries', field: () => ['[,] eat some   [LMB] shake it'] }).id = 'berry' + i; });
[[14, 9], [-30, -9], [41, -30], [-7, 44]].forEach(([dx, dz], i) => { const x = SITES.camp[0] + dx, z = SITES.camp[1] + dz, y = groundH(x, z), tr = mesh(cyl(0.16, 0.22, 4.4, 8), MAT3.bark || MAT3.wood, x, y + 2.1, z); tr.rotation.z = 0.03; for (let k = 0; k < 5; k++) mesh(sph(0.02 + R() * 0.02, 7, 5).scale(1, 1.8 + R() * 2, 0.6), resinMat, x + 0.19, y + 1.0 + k * 0.13, z + (R() - 0.5) * 0.1, scene, false);
  addObj({ name: 'resin run down a trunk', mat: 'resin', size: 0.4, pos: new THREE.Vector3(x + 0.2, y + 1.25, z), r: 0.3, verbs: 'sr', far: 2.6, eat: 'resin', field: () => ['[,] chew a piece   [LMB] tap it'] }).id = 'resin' + i; });
const send = () => { if (!A.ready) return; if (!V.sent) { V.sent = 1; post({ type: 'patch', op: 'add', id: 'self', kind: 'voice', p: Object.assign({ f: V.f, amp: 0, track: 0.25 }, V.p), pos: [eye.x, eye.y - 0.08, eye.z], ear: 0.85 }); } else for (const k in V.p) post({ type: 'patch', op: 'set', id: 'self', k, v: V.p[k] }); };
function eat(what) { const f = FOOD[what]; if (!f) return false; if (!f[0]) { V.p = Object.assign({}, BASE); V.eaten = []; } else { Object.assign(V.p, f[0]); V.eaten = V.eaten.filter(e => e !== what).concat(what).slice(-3); } if (what === 'bulb') G.trip = 75; send(); say(f[1], 5); return true; }
// what the thing you are looking at is, as food
function foodOf(o) { if (!o) return null; if (o.eat) return o.eat; if (o.water) return 'water'; if (o.studio) return 'ash'; const n = (o.name || '').toLowerCase(); if (/moth/.test(n)) return 'moth'; if (/growth|bulb|tendril/.test(n)) return 'bulb'; if (/resin/.test(n)) return 'resin'; if (/berr/.test(n)) return 'berries'; return null; }
// a note: semitones from his own middle; null stops. Used by the key that sings and by the keyboard when nothing is being played
function sing(semi, vel) { if (!A.ready) return; if (!V.sent) send(); if (semi === null) { V.on = false; post({ type: 'patch', op: 'set', id: 'self', k: 'amp', v: 0 }); return; } V.on = true; V.semi = semi; (V.hist = V.hist || []).push(semi); if (V.hist.length > 8) V.hist.shift(); V.f = 130 * Math.pow(2, semi / 12); V.sung++; post({ type: 'patch', op: 'set', id: 'self', k: 'f', v: V.f }); post({ type: 'patch', op: 'set', id: 'self', k: 'amp', v: clamp(vel === undefined ? 0.8 : vel, 0.05, 1) }); post({ type: 'patch', op: 'ear', id: 'self', v: 0.85, pos: [eye.x + fwd.x * 0.15, eye.y - 0.08, eye.z + fwd.z * 0.15] }); G.clapT = performance.now(); }
HOOKS.key.push(e => { if (e.code === 'Comma') { const w = foodOf(G.target); if (w) eat(w); else say('Nothing here to put in your mouth.'); return true; } if (e.code === 'Period') { V.hold = true; return true; } return false; });
addEventListener('keyup', e => { if (e.code === 'Period') { V.hold = false; } });
let pt = 0; function updateVoice(dt) { if (!G.started || !A.ready) return; if (V.hold && !G.panel) { const semi = Math.round((P.pitch + 0.35) * 14); if (!V.on || semi !== V.semi) sing(semi, 0.8); if (!V.told) { V.told = 1; say('You sing. Look up and the note goes up.', 4); } } else if (V.on && !V.keyed) sing(null); pt -= dt; if (V.on && pt < 0) { pt = 0.15; post({ type: 'patch', op: 'ear', id: 'self', v: 0.85, pos: [eye.x + fwd.x * 0.15, eye.y - 0.08, eye.z + fwd.z * 0.15] }); } void rr; }
const voicePlain = () => ({ p: V.p, eaten: V.eaten, told: V.told }), restoreVoice = s => { if (!s) return; V.p = Object.assign({}, BASE, s.p || {}); V.eaten = s.eaten || []; V.told = s.told || 0; V.sent = 0; };

export { V as VOICE, FOOD, eat, foodOf, sing, updateVoice, voicePlain, restoreVoice };
