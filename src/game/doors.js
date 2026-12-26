// Doors that move on their hinges. A blow pushes one away from whoever gave it, harder for a harder blow; F pushes it slowly, or draws it to when it can go no further. As it goes the hinge, which is
// rust on rust, takes hold and lets go by turns, and that is heard from where the hinge is (the bow on a small piece of iron) with the wood answering under it (a load that gathers and slips);
// it knocks when it meets its frame. The thing that is struck goes with the leaf, so a door standing open is struck where it stands.
import * as THREE from 'three';
import { clamp } from '../core/util.js';
import { post, A } from '../core/audio.js';
import { G, P } from './state.js';
import { sd, touch } from './hands.js';
import { HOOKS } from './input.js';

const DOORS = [], V3 = THREE.Vector3, _h = new V3(), _c = new V3(), _n = new V3();
// pivot: the group turned about y at the hinge; dir: which way the leaf lies from it along x (+1, -1); lo, hi: how far it goes (radians); hand: how high up the leaf the hand meets it
function hinge({ pivot, obj, w, dir, lo, hi, a, hand, when }) { const D = { pivot, o: obj, w, dir, lo, hi, a, v: 0, hand, push: 0, on: 0, when: when || (() => true), seed: DOORS.length * 5.3, bangs: 0, moved: 0, was: 1e9 }; obj.door = D; obj.hit = v => shove(D, 0.7 + 2.6 * v * v); DOORS.push(D); place(D); return D; }
function place(D) { if (D.a === D.was) return; D.was = D.a; D.pivot.rotation.y = D.a; D.pivot.updateWorldMatrix(true, false); D.o.pos.copy(_c.set(D.dir * D.w * 0.5, D.hand, 0).applyMatrix4(D.pivot.matrixWorld)); }
// turning by +a carries the leaf's end toward -dir along the leaf's own z: which side of it the walker stands on
const side = D => { D.pivot.updateWorldMatrix(true, false); _h.set(0, D.hand, 0).applyMatrix4(D.pivot.matrixWorld); _n.set(0, 0, 1).transformDirection(D.pivot.matrixWorld); return (P.x - _h.x) * _n.x + (P.z - _h.z) * _n.z > 0 ? 1 : -1; };
const away = D => side(D) * D.dir;   // the turn that takes it from the walker
function shove(D, s) { D.v = clamp(D.v + away(D) * s, -3.4, 3.4); }
function draw(D) { let w = away(D); const room = w > 0 ? D.hi - D.a : D.a - D.lo; if (room < 0.12) w = -w; D.push = 1.7; D.way = w; G.playedAt = performance.now(); }
HOOKS.key.unshift(e => { const o = G.target; if (G.panel || G.keysMode || G.photo || e.code !== 'KeyF' || !o || !o.door) return false; draw(o.door); return true; });
function voice(D, amt) { const o = D.o; if (!A.ready) return; if (amt <= 0) { if (D.on) { D.on = 0; post({ type: 'sus', key: o.id + '~h', d: { mat: 'iron' }, kind: 17, amt: 0 }); post({ type: 'sus', key: o.id + '~w', d: { mat: 'wood' }, kind: 16, amt: 0 }); } return; }
  D.on = 1; const p = [_h.x, _h.y + 0.5, _h.z]; post({ type: 'sus', key: o.id + '~h', d: { mat: 'iron', size: 0.42, ring: 0.35, sid: 4411 + D.seed * 7, p, bv: clamp(D.v * 0.34, -0.6, 0.6), bp: 0.72, bx: 0.16, gr: 0.75 }, kind: 17, amt: 0.55 * amt }); post({ type: 'sus', key: o.id + '~w', d: Object.assign(sd(o), { sp: Math.abs(D.v) * 0.3 }), kind: 16, amt: 0.8 * amt }); touch(o.id, o); }
function updateDoors(dt) { for (const D of DOORS) { if (!D.when()) { voice(D, 0); D.v = 0; D.was = 1e9; continue; } place(D); if (D.push > 0) { D.push -= dt; const want = D.way * 0.62; D.v += (want - D.v) * Math.min(1, dt * 5); }
    if (D.v) { // the hinge holds more in some places than in others, always the same ones
      const grip = 0.16 + 0.9 * Math.pow(Math.max(0, Math.sin(D.a * 23 + D.seed) * Math.sin(D.a * 9.1 + 1)), 2); D.v *= Math.exp(-dt * 0.75); const f = grip * dt; D.v = Math.abs(D.v) < f ? 0 : D.v - Math.sign(D.v) * f; D.a += D.v * dt; D.moved += Math.abs(D.v) * dt;
      const e = D.a > D.hi ? D.hi : D.a < D.lo ? D.lo : null; if (e !== null) { D.a = e; const s = Math.abs(D.v); D.push = 0; if (s > 0.12) { D.bangs++; post({ type: 'strike', key: D.o.id, d: sd(D.o), vel: clamp(0.14 + s * 0.3, 0, 0.95), hard: 0.5 }); touch(D.o.id, D.o); } D.v = s > 0.5 ? -D.v * 0.22 : 0; } place(D); }
    voice(D, Math.abs(D.v) > 0.025 ? clamp(0.3 + Math.abs(D.v) * 0.7, 0, 1) : 0); } }
const doorsPlain = () => DOORS.map(D => +D.a.toFixed(3)), restoreDoors = s => { if (Array.isArray(s)) DOORS.forEach((D, i) => { if (typeof s[i] === 'number') { D.a = clamp(s[i], D.lo, D.hi); D.v = 0; place(D); } }); };
export { DOORS, hinge, updateDoors, doorsPlain, restoreDoors };
