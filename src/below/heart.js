// The cords of the knot, and the one great root that goes up out of it, which is the way out.
import * as THREE from 'three';
import { addObj } from '../world/things.js';
import { G } from '../game/state.js';
import { HEART, SHAFT, floorY } from './plan.js';
import { PLAY } from './play.js';
import { STALK, settle } from './stalk.js';
import { climb } from './way.js';

const V3 = THREE.Vector3, H = { cords: [], up: null };
async function start(parent, at) { const fy = floorY(HEART.x, HEART.z);
  const T = [SHAFT.x - 0.15, fy + 1.75, SHAFT.z + 0.25], up = addObj({ own: 'bur-up', name: 'the great root, going up', mat: 'livewood', size: 2.6, pos: new V3(T[0] + at.x, T[1] + at.y, T[2] + at.z), r: 0.55, far: 3, verbs: 'sr', pri: 0.55, lookDown: 0, field: () => ['[E] climb it', '[LMB] strike', '[RMB] scrape'], use: () => climb() }); PLAY.list.push(up); H.up = up; }
// ---------- the cords of the heart. Enough different ones close together, and what is down here takes up the note
PLAY.onCord = s => { const now = performance.now(); H.cords = H.cords.filter(c => now - c[1] < 45000 && c[0] !== s.id); H.cords.push([s.id, now]); if (!STALK.settled && H.cords.length >= 5) settle(); };
function frame() { if (H.up) H.up.pri = G.target === H.up ? 0.6 : 0.5; }
function stop() { H.up = null; H.cords = []; }
export { H as KEEP, start, frame, stop };
