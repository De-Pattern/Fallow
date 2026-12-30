// Cables that carry a movement. A cable from something that moves to something with a heart moves one of its hands, ten times a second; from one heart to another, the first one's breath is what is carried.
// Which hand is where the clip went on: high up (the pipe: what goes through it), out at the side (the wheel: how fast), or the belly (what holds it back). Nothing says so. No sound of its own.
//   what moves: the wind in the vane, the rill, a web's shivers, Oliver's breath, a running heart, and anything at all that can be seen to swing, turn or be carried
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { G } from './state.js';
import { WIRE as W, vane } from './wire.js';
import { HT, jolt, pulse } from './hearts.js';
import { F as FIELD } from './field.js';
import { U } from '../world/uniforms.js';
import { camera } from '../world/gfx.js';
const V3 = THREE.Vector3, HAND = { pump: { side: 'speed', high: 'water', belly: 'jam' }, lung: { side: 'pace', high: 'throat', belly: 'press' }, knuckles: { side: 'often', high: 'run', belly: 'weight' }, graft: { side: 'shed', high: 'ring', belly: 'grain' }, ...Object.fromEntries(['jar', 'box', 'stone', 'root', 'berg', 'motor'].map(k => [k, { side: 'turn', high: 'open', belly: 'lean' }])) }, MV = { m: new Map(), n: 0 };
const _p = new V3(), _q = new THREE.Quaternion(), _s = new V3(), _a = new V3(), eye = new V3(), look = new V3();
// where on the thing the walker is looking as he clips
G.clipAt = o => { if (!o || !o.pos) return 'side'; camera.getWorldPosition(eye); look.set(0, 0, -1).applyQuaternion(camera.getWorldQuaternion(_q)); const t = Math.max(0, _a.copy(o.pos).sub(eye).dot(look)); _p.copy(eye).addScaledVector(look, t).sub(o.pos); const r = Math.max(0.12, (o.r || 0.4) * 0.5), side = Math.abs(_p.x * look.z - _p.z * look.x) / (Math.hypot(look.x, look.z) || 1); return _p.y > r * 0.45 ? 'high' : side > r * 0.45 ? 'side' : 'belly'; };
// anything that swings: how far it is from where it has mostly been, against the furthest it has lately gone. Null when it is still
function swing(o, M, dt) { const g = o.mesh || o.g; if (!g || !g.isObject3D) return null; g.updateWorldMatrix(true, false); g.matrixWorld.decompose(_p, _q, _s); if (!M.p) { M.p = _p.clone(); M.q = _q.clone(); M.rp = _p.clone(); M.rq = _q.clone(); M.top = 0; M.live = 0; return null; } const d = _p.distanceTo(M.p) + 2 * Math.acos(Math.min(1, Math.abs(_q.dot(M.q)))) * 0.5; M.p.copy(_p); M.q.copy(_q); if (d > 0.0008) M.live = 1.2; else M.live -= dt; if (M.live <= 0) { M.top *= 0.8; M.rp.copy(_p); M.rq.copy(_q); return null; }
  const k = Math.min(1, dt * 0.25); M.rp.lerp(_p, k); M.rq.slerp(_q, k); _a.copy(_p).sub(M.rp); const ang = 2 * Math.acos(Math.min(1, Math.abs(_q.dot(M.rq)))), sg = Math.sign((_a.x + _a.z) || (_q.x * M.rq.w - _q.w * M.rq.x) + (_q.z * M.rq.w - _q.w * M.rq.z) + (_q.y * M.rq.w - _q.w * M.rq.y) || 1), v = (_a.length() + 0.5 * ang) * sg; M.top = Math.max(M.top * (1 - 0.1 * dt), Math.abs(v), 0.02); return clamp(0.5 + 0.5 * v / M.top, 0, 1); }
// 0..1, or null for nothing moving there. M: what is remembered of it. kick: a stumble
function moving(o, M, dt) { if (o === vane.o) return W.wind; if (o.src === 'rill') { const n = FIELD.RILL ? FIELD.RILL.fired || 0 : 0; if (M.n !== undefined && n !== M.n) M.v = 1; M.n = n; M.v = Math.max(0, (M.v || 0) - dt * 0.9); return clamp(0.25 + 0.45 * clamp(U.wet.value, 0, 1) + 0.4 * M.v, 0, 1); }
  if (o.web) { const S = o.web.silk; let h = 0; if (S) for (let i = 0; i < o.web.n; i++) h = Math.max(h, S.K[i]); if (h > (M.h || 0) + 0.15) M.kick = 0.4 + 0.4 * h; M.h = h; return h > 0.03 ? clamp(0.3 + 0.6 * h, 0, 1) : null; }
  if (o.dog) { const O = o.dog, f = O.clip === 'pant' && !O.rest ? 2.4 : 0.25; M.ph = (M.ph || 0) + dt * f; const s = Math.sin(M.ph * 6.283); return 0.5 + 0.5 * (s > 0 ? Math.pow(s, 0.7) : s); }
  if (o.heart && o.heart.up) return clamp(pulse(o), 0, 1); return swing(o, M, dt); }
// what a heart's hands become. Asked by hearts.js as it sends them, and by the engine for its own wheel
const now = new Map(); function updateMoves(dt) { now.clear(); MV.n = 0; if (!W.cables.length) return; for (const c of W.cables) for (const [from, to, at] of [[c.a, c.b, c.pb], [c.b, c.a, c.pa]]) { const e = to.heart; if (!e || !e.up || !HAND[e.c.h]) continue; const id = c.n + from.id; let M = MV.m.get(id); if (!M) MV.m.set(id, M = {}); const v = moving(from, M, dt); if (M.kick) { jolt(to, M.kick); M.kick = 0; } if (v === null) continue; M.s = M.s === undefined ? v : M.s + (v - M.s) * Math.min(1, dt * 14); const h = HAND[e.c.h][at || 'side']; let L = now.get(to); if (!L) now.set(to, L = {}); L[h] = L[h] === undefined ? M.s : Math.max(L[h], M.s); MV.n++; } if (MV.m.size > 60) for (const k of MV.m.keys()) if (!W.cables.some(c => k === c.n + c.a.id || k === c.n + c.b.id)) MV.m.delete(k); }
G.moved = (o, h) => { const L = now.get(o); if (!L) return h; const r = Object.assign({}, h); for (const k in L) if (r[k] !== undefined) r[k] = k === 'jam' ? Math.max(r[k], 0.85 * L[k]) : clamp(0.18 * r[k] + 0.86 * L[k], 0, 1); return r; };
export { MV as MOVES, updateMoves, HT, HAND };
