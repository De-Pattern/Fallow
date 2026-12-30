// The cold gets into the ears. Nothing on the screen says so: everything heard grows duller and a little quieter (engine.js, numb), breath comes thicker and quicker, he shakes more, and his hand goes a little blue.
// Z (a small button on a phone) rubs the hands together, once: the sound comes back, the hand gets its colour, and the cold begins again. Farther in it goes faster. Out of the wood it all comes back by itself, in a few seconds, to just what it was.
import * as THREE from 'three';
import { post } from '../core/audio.js';
import { G, P, say as tell } from '../game/state.js';
import { HOOKS } from '../game/input.js';
import { camera } from '../world/gfx.js';
import { U } from '../world/uniforms.js';
import { makeHand } from '../game/handrig.js';
import { NP } from '../north/place.js';
import { NB } from './index.js';
import { NUMB, MOUTH, LOOM } from './plan.js';
import { set, hold, let_ } from './air.js';
import { clamp, sstep } from '../core/util.js';
// k: 0 warm, 1 as numb as it gets. FULL: how many seconds that takes, half way in. deep: 0 where one comes in, 1 at the loom. rub: how long the hands have been at it, in seconds, or -1
const FULL = 400, COLD = { k: 0, sent: -1, rub: -1, told: 0, n: 0 }, LEN = 2.5, W = 15.5, V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
const deep = () => clamp((NUMB.z + MOUTH[1] - P.z) / (MOUTH[1] - LOOM[1]), 0, 1), may = () => (NB.in || COLD.k > 0.02) && !G.rapt && !G.under; G.cold = () => may() && COLD.k > 0.15 && COLD.rub < 0;
function rub() { if (COLD.rub >= 0 || !may() || G.handsBusy) return false; COLD.rub = 0; COLD.from = COLD.k; COLD.n++; COLD.told = 1; return true; }
// the two hands, palm on palm before the chest, going past each other. What the left one held goes down out of the way first
let H = null; function hands(dt, t) { if (!H) { const r = makeHand(1), l = r && makeHand(-1); if (!l) return; H = [r, l]; for (const h of H) { camera.add(h.g); h.g.visible = false; } }
  const u = COLD.rub, up = sstep(0.12, 0.42, u) * (1 - sstep(LEN - 0.42, LEN - 0.05, u)), on = u >= 0 && up > 0.01, nar = G.narrow === undefined ? 1 : G.narrow, go = Math.sin(u * W) * sstep(0.4, 0.6, u) * (1 - sstep(LEN - 0.6, LEN - 0.45, u)), turn = 0.10 * Math.sin(u * 3.1);
  for (let i = 0; i < 2; i++) { const h = H[i], s = i ? -1 : 1; h.g.visible = on; if (!on) continue; const apart = (1 - up) * 0.16 + 0.016 + 0.0015 * Math.sin(u * W * 2);
    _q.setFromAxisAngle(Y, 0.30 + turn).multiply(_r.setFromAxisAngle(X, 0.80 + 0.05 * s * go)).multiply(_r.setFromAxisAngle(Z, -s * (1.46 + 0.10 * go))); _b.set(0, 0, -1).applyQuaternion(_q);
    _a.set(s * apart + 0.055 * nar, -0.255 - 0.34 * (1 - up), -0.335).addScaledVector(_b, s * go * 0.034); h.set('flat', 'rest', 0.28 + 0.06 * s * go); h.aim(_a, _q, _e.set(s * 0.30, -0.62, 0.02)); h.update(dt, t + i); } }
const _e = new V3();
function frame(dt, t) { if (!G.started) return; if (COLD.rub < 0) { if (NB.in) COLD.k = Math.min(1, COLD.k + dt / FULL * (0.45 + 1.3 * deep())); else if (COLD.k > 0) COLD.k = COLD.k < 0.004 ? 0 : COLD.k * Math.exp(-dt / 1.6); }
  if (COLD.rub >= 0) { const was = COLD.rub; COLD.rub += dt; const u = COLD.rub, v = Math.abs(Math.cos(u * W)) * sstep(0.4, 0.55, u) * (1 - sstep(LEN - 0.6, LEN - 0.45, u)), at = camera.localToWorld(_a.set(0.05, -0.16, -0.36)).toArray(); G.handsBusy = true; G.stow = sstep(0, 0.22, u) * (1 - sstep(LEN - 0.25, LEN, u)); if (was === 0) hold('rub', 'rub', at, { speed: 0, warm: 0 }, { rf: 1.2, g: 0.9, half: 0 }); else set('rub', { speed: v, warm: clamp(u / LEN, 0, 1) }, undefined, at); hands(dt, t || 0);
    COLD.k = COLD.from * (1 - sstep(0.6, LEN - 0.4, u)); if (u > LEN) { COLD.rub = -1; COLD.k = 0; G.stow = 0; G.handsBusy = false; let_('rub'); hands(dt, t || 0); } }
  const k = COLD.k; U.chill.value = sstep(0.12, 0.9, k); if (Math.abs(k - COLD.sent) > 0.004 || (k === 0 && COLD.sent !== 0)) { COLD.sent = k; post({ type: 'numb', k, quick: COLD.rub >= 0 || !NB.in ? 1 : 0 }); }
  if (NP.breath) NP.breath.numb = k; if (NB.in && !COLD.told && k > 0.42) { COLD.told = 1; tell(G.touch ? 'Your hands are cold. Rub them.' : 'Your hands are cold. [Z] rubs them.', 5); } }
HOOKS.key.unshift(e => { if (e.code !== 'KeyZ' || !may() || G.panel || G.photo || G.keysMode || e.ctrlKey || e.metaKey) return false; if (!e.repeat) rub(); return true; });
{ const was = G.airHook; G.airHook = (dt, w) => { if (was) was(dt, w); frame(dt, performance.now() / 1000); }; }
G.rubHands = rub;
export { COLD, rub, hands, deep, LEN };
