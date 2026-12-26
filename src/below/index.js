// The Burrow: what the door at the end of the house in the woods opens on, once he has been in the church. Made when it is wanted and not before, a little in each frame, and let go afterwards.
// This is its seam with the rest of the game: where it is, when it is made, its light, his feet in it.
import * as THREE from 'three';
import { scene, camera, sun, hemi, renderer } from '../world/gfx.js';
import { zones } from '../world/things.js';
import { lamp } from '../game/weather.js';
import { G, P } from '../game/state.js';
import { Q } from '../core/quality.js';
import { WX, WY, WZ } from '../game/woods.js';
import * as plan from './plan.js';
import { makeRock } from './rock.js';
import { GRIP, rootMat, dropSkins } from './skin.js';
import * as growth from './growth.js';
import * as play from './play.js';
import { FAR } from '../world/far.js';

// the sill of the door, in the world: the far wall of the papered room under the house
const AT = { x: WX, y: WY - 45, z: WZ - 26 - 5.7 }, B = { st: 0, k: 0, g: null, rock: null, roots: null, strs: [], heart: null, ms: 0, tris: 0, worst: 0 };
const FEW = Q.name === 'low' || Q.phone, CELL = Q.phone ? 0.27 : Q.name === 'low' ? 0.24 : Q.name === 'high' ? 0.145 : 0.18;
const toIn = (x, z) => [x - AT.x, z - AT.z], floorAt = (x, z) => AT.y + plan.floorY(x - AT.x, z - AT.z);
// a rest: hands the frame back when this one has had its share
function rester(ms) { let t0 = performance.now(); const f = () => new Promise(r => setTimeout(() => { B.worst = Math.max(B.worst, 0); t0 = performance.now(); r(); }, 0)); f.due = () => performance.now() - t0 > ms; return f; }
let making = null; function make(fast) { if (making) return making; B.st = 1; const t = performance.now(), rest = rester(fast ? 60 : 5); making = (async () => { const g = B.g = new THREE.Group(); g.position.set(AT.x, AT.y, AT.z); g.name = 'burrow'; g.visible = false; g.updateMatrixWorld(true); scene.add(g);
  B.rock = await makeRock(g, CELL, rest); const D = { few: FEW, fine: Q.name === 'high' }, F = B.roots = new growth.Field(g, rootMat()), id = await growth.longRoots(F, D, rest); await growth.threads(F, D, rest, id); B.strs = await growth.strings(F, rest); const h = B.heart = await growth.heart(F, D, rest); B.strs.push(...h.strs); await rest(); F.done(); play.start(g, AT, B.strs); B.tris = B.rock.tris + F.tris; g.updateMatrixWorld(true); B.st = 2; B.ms = performance.now() - t; return B; })(); making.catch(e => { console.error('burrow', e); B.err = String(e && e.stack || e); }); return making; }
function letGo() { if (B.st !== 2) return; play.stop(); scene.remove(B.g); B.g.traverse(o => { if (o.isMesh && /^burrow/.test(o.name)) o.geometry.dispose(); }); dropSkins(); B.g = B.rock = B.roots = B.heart = null; B.strs = []; B.st = 0; making = null; }

const zone = { name: 'the tunnels', x0: AT.x - 26, z0: AT.z - 62, x1: AT.x + 44, z1: AT.z + 0.4, need: 'burrow', size: 0.42, damp: 0.6, wet: 0.35, h: 2.4, ground: 'mud', indoor: 1, y: AT.y }; zones.push(zone);
function come(x, z) { G.inWoods = false; G.below = true; G.burrow = true; const h = plan.hold(x, z); P.x = AT.x + h[0]; P.z = AT.z + Math.min(h[1], -0.3); P.y = floorAt(P.x, P.z); P.vy = 0; }
// only what is near is drawn: past what the lamp reaches there is nothing to see
const SEEN = 17, _s = new THREE.Vector3(); function sift() { const x = camera.position.x - AT.x, z = camera.position.z - AT.z; for (const l of [B.rock.list, B.roots.list]) for (const m of l) { const s = m.geometry.boundingSphere; _s.copy(s.center); m.visible = Math.hypot(_s.x - x, _s.z - z) - s.radius < SEEN; } }
function update(dt, t) { B.k = G.burrow ? 1 : 0; if (!G.burrow) { if (B.g) B.g.visible = false; return; } if (B.st !== 2) { make(true); return; } B.g.visible = true; GRIP.t.value = t; let [x, z] = toIn(P.x, P.z); const h = plan.hold(x, z); x = h[0]; z = h[1]; P.x = AT.x + x; P.z = AT.z + z; const st = plan.stone(x, z); zone.y = floorAt(P.x, P.z); zone.ground = st > 0.5 ? 'stone' : 'mud'; const dh = plan.inHeart(x, z); zone.size = dh < plan.HEART.r ? 0.62 : 0.3 + 0.2 * st; zone.h = dh < plan.HEART.r ? 4.6 : 2.3; sift(); play.frame(dt); if (G.dark) { G.dark.fog = 2.6; G.dark.tint.setRGB(0.06, 0.055, 0.05); B.dk = 1; } }
// the light: his lamp whatever the hour, and nothing from over the ground
const before = scene.onBeforeRender; let was = 0; scene.onBeforeRender = function (...a) { if (before) before.apply(this, a); if (B.k > 0) { sun.intensity = 0; hemi.intensity = 0; scene.environmentIntensity = 0.05; lamp.intensity = 30 * GRIP.lamp.value * (1 - 0.94 * (G.recLook || 0)) * (1 - 0.45 * (G.recRaise || 0)) * (1 - 0.985 * (G.watchK || 0)); was = 1; } else if (was) { was = 0; scene.environmentIntensity = 1; if (G.dark && B.dk) { G.dark.fog = 1; G.dark.tint.setRGB(1, 1, 1); B.dk = 0; } } };
// what is not hidden down here: his own things, and what lies this deep
FAR.own = o => { const y = o.matrixWorld.elements[13]; return y < AT.y + 7 && y > AT.y - 16; };
export { play, B as BURROW, AT, zone, make, letGo, come, update, floorAt, toIn, plan, renderer };
