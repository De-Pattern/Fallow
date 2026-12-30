// The Burrow: what the door at the end of the house in the woods opens on, once he has been in the church. Made when it is wanted and not before, a little in each frame, and let go afterwards.
// This is its seam with the rest of the game: where it is, when it is made, its light, his feet in it.
import * as THREE from 'three';
import { scene, camera, sun, hemi, renderer } from '../world/gfx.js';
import { zones } from '../world/things.js';
import { lamp } from '../game/weather.js';
import { G, P, say } from '../game/state.js';
import { Q } from '../core/quality.js';
import { WX, WY, WZ } from '../game/woods.js';
import * as plan from './plan.js';
import { makeRock } from './rock.js';
import { GRIP, rootMat, dropSkins } from './skin.js';
import * as growth from './growth.js';
import * as play from './play.js';
import * as stalk from './stalk.js';
import * as heart from './heart.js';
import * as way from './way.js';
import * as works from './works.js';
import * as tangle from './tangle.js';
import * as panel from './panel.js';
import * as trace from './trace.js';
import * as mains from './mains.js';
import * as ends from './ends.js';
import * as vermin from './vermin.js';
import { airTo, airBelow } from '../north/place.js';
import { pu } from '../game/postfx.js';
import { FAR } from '../world/far.js';
import { sky } from '../world/sky.js';

// the sill of the door, in the world: the far wall of the papered room under the house
const AT = { x: WX, y: WY - 45, z: WZ - 26 - 5.7 }, B = { st: 0, k: 0, g: null, rock: null, roots: null, strs: [], heart: null, ms: 0, tris: 0, worst: 0 };
const FEW = Q.name === 'low' || Q.phone, CELL = Q.phone ? 0.27 : Q.name === 'low' ? 0.24 : Q.name === 'high' ? 0.145 : 0.18;
const toIn = (x, z) => [x - AT.x, z - AT.z], floorAt = (x, z) => AT.y + plan.floorY(x - AT.x, z - AT.z);
// a rest: hands the frame back when this one has had its share
function rester(ms) { let t0 = performance.now(); const f = () => new Promise(r => setTimeout(() => { B.worst = Math.max(B.worst, 0); t0 = performance.now(); r(); }, 0)); f.due = () => performance.now() - t0 > ms; return f; }
let making = null; function make(fast) { if (making) return making; B.st = 1; const t = performance.now(), rest = rester(fast ? 60 : 8); making = (async () => { const g = B.g = new THREE.Group(); g.position.set(AT.x, AT.y, AT.z); g.name = 'burrow'; g.visible = false; g.updateMatrixWorld(true); scene.add(g);
  B.rock = await makeRock(g, CELL, rest); const D = { few: FEW, fine: Q.name === 'high' }, F = B.roots = new growth.Field(g, rootMat()), id = await growth.longRoots(F, D, rest); await growth.threads(F, D, rest, id); B.strs = await growth.strings(F, rest); const h = B.heart = await growth.heart(F, D, rest); B.strs.push(...h.strs); await rest(); F.done(); play.start(g, AT, B.strs); await rest(); await heart.start(g, AT, FEW, rest); await tangle.start(g, AT, FEW, Q.name === 'high', rest, h); await works.start(g, AT, FEW, rest, h); await panel.start(g, AT, FEW, rest, h); trace.start(g, FEW, h); await rest(); await mains.start(g, AT, FEW, Q.name === 'high', rest); await ends.start(g, AT, FEW, Q.name === 'high', rest); await vermin.start(g, AT, FEW, Q.name === 'high', rest); try { g.visible = true; await renderer.compileAsync(g, camera, scene); } catch (e) { console.warn('burrow, made ready', e); } g.visible = false; B.tris = B.rock.tris + F.tris + works.WORKS.tris + tangle.TANGLE.tris + mains.MAINS.tris + ends.ENDS.tris; g.updateMatrixWorld(true); B.st = 2; B.ms = performance.now() - t; return B; })(); making.catch(e => { console.error('burrow', e); B.err = String(e && e.stack || e); }); return making; }
function letGo() { if (B.st !== 2) return; heart.stop(); works.stop(); panel.stop(); trace.stop(); mains.stop(); ends.stop(); vermin.stop(); play.stop(); B.air = 0; scene.remove(B.g); B.g.traverse(o => { if (o.isMesh && /^burrow/.test(o.name)) o.geometry.dispose(); }); dropSkins(); B.g = B.rock = B.roots = B.heart = null; B.strs = []; B.st = 0; making = null; }

const zone = { name: 'the tunnels', x0: AT.x - 26, z0: AT.z - 62, x1: AT.x + 44, z1: AT.z + 0.4, need: 'burrow', size: 0.42, damp: 0.6, wet: 0.35, h: 2.4, ground: 'mud', indoor: 1, y: AT.y }; zones.push(zone);
function come(x, z) { G.inWoods = false; G.below = true; G.burrow = true; const h = plan.hold(x, z); P.x = AT.x + h[0]; P.z = AT.z + Math.min(h[1], -0.45); P.y = floorAt(P.x, P.z); P.vy = 0; }
function leave() { if (!sky.visible && G.burrow) sky.visible = true; works.frame(0, 0, 99); panel.frame(0, 0, 99); mains.quiet(); G.burrow = false; G.below = false; stalk.stop(); if (G.dark) { G.dark.fog = 1; G.dark.tint.setRGB(1, 1, 1); } }
// only what is near is drawn: past what the lamp reaches there is nothing to see
const SEEN = 17, _s = new THREE.Vector3(); function sift() { const x = camera.position.x - AT.x, z = camera.position.z - AT.z; for (const l of [B.rock.list, B.roots.list]) for (const m of l) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const s = m.geometry.boundingSphere; if (!s) continue; _s.copy(s.center); m.visible = Math.hypot(_s.x - x, _s.z - z) - s.radius < SEEN; } }
const V = { veil: 0, idle: 0 }, toHole = () => Math.hypot(P.x - way.CX, P.z - way.CZ);
// where the roof is low he bends: how far his eyes must come down so that there is a hand's breadth of air over and before them
function clear(x, z) { let low = 1.68; const f = [-Math.sin(P.yaw), -Math.cos(P.yaw)]; for (const [a, b] of [[0, 0], [f[0] * 0.3, f[1] * 0.3], [-f[1] * 0.16, f[0] * 0.16], [f[1] * 0.16, -f[0] * 0.16]]) { let v = 1.0; while (v < low && plan.field(x + a, v + 0.05, z + b) > 0.19) v += 0.05; low = Math.min(low, v); } return Math.min(0.6, 1.68 - low); }
function update(dt, t) { way.frame(dt); const zn = P.zoneName; way.tick(dt, zn); const d = way.door(), shown = !!(d && d.shown), z0 = P.z - AT.z, x0 = P.x - AT.x;
  // through the door, one way and the other: nothing is changed but which side he is on
  if (G.inWoods && shown && z0 < -0.12 && B.st === 2) { G.inWoods = false; G.below = G.burrow = true; } else if (G.burrow && !way.WAY.on && z0 > 0.12 && shown) { mains.quiet(); G.burrow = G.below = false; sky.visible = true; G.inWoods = true; stalk.stop(); if (G.dark) G.dark.woods = 1; }
  const seen = shown && G.inWoods && z0 < 14 && B.st === 2; B.k = G.burrow ? 1 : seen ? plan.ss(2.2, -0.1, z0) : 0;
  // it is made as he comes up to the house, and let go when he has been away from it for a while
  if (B.st === 0 && way.WAY.been && !G.burrow && (G.inWoods || Math.hypot(P.x - WX, P.z - WZ) < 95 || (way.WAY.out && !Q.phone && toHole() < 22)) && G.started) make(); if (B.st === 2 && !G.burrow && !G.inWoods && !way.WAY.on && Math.hypot(P.x - WX, P.z - WZ) > 125 && (Q.phone || !way.WAY.out || toHole() > 45)) { V.idle += dt; if (V.idle > 20) { V.idle = 0; letGo(); } } else V.idle = 0;
  if (!G.burrow) { B.air = 0; if (G.stoop) G.stoop = G.stoop < 0.01 ? 0 : G.stoop * Math.exp(-dt * 7); if (B.g) { B.g.visible = seen && d.a > 0.02; if (B.g.visible) { sift(); GRIP.t.value = t; } } return; }
  if (B.st !== 2) { make(true); pu.veil.value = 1; V.veil = 1; P.vy = 0; return; } if (V.veil > 0) { V.veil = Math.max(0, V.veil - dt * 0.7); pu.veil.value = V.veil; }
  B.g.visible = true; sky.visible = false; GRIP.t.value = t; let x = x0, z = z0; if (!way.WAY.on) { const open = shown && d.a > 0.8; const h = plan.hold(x, Math.min(z, 0.3)); x = h[0]; z = open && z > -0.5 && Math.abs(x) < 0.3 ? Math.min(z, 0.3) : Math.min(h[1], -0.45); P.x = AT.x + x; P.z = AT.z + z; }
  const st = plan.stone(x, z), dh = plan.inHeart(x, z); zone.y = floorAt(P.x, P.z); zone.ground = st > 0.5 ? 'stone' : 'mud'; zone.size = dh < plan.HEART.r ? 0.62 : 0.3 + 0.2 * st; zone.h = dh < plan.HEART.r ? 4.6 : 2.3; const nh = plan.ss(plan.HEART.r + 9, plan.HEART.r + 1, dh); sift(); play.frame(dt); stalk.frame(dt, t, x, z); heart.frame(dt, t, dh); works.frame(dt, t, dh); panel.frame(dt, t, dh); trace.frame(dt, t, dh, panel.PANEL, [x, z]); { const want = way.WAY.on ? 0 : clear(x, z); /* and how high he may jump */ { let v = 1.68; if (want < 0.01) while (v < 2.6 && plan.field(x, v + 0.05, z) > 0.19) v += 0.05; G.lid = v + 0.3; } G.stoop = (G.stoop || 0) + (want - (G.stoop || 0)) * (1 - Math.exp(-dt * (want > (G.stoop || 0) ? 9 : 4))); } mains.frame(dt, t, x, z); ends.frame(x, z); vermin.frame(dt, t, x, z); if (!B.air) { B.air = 1; airTo(scene, 0.16); } if (!way.WAY.on) airBelow(dt); if (!V.named && z < -2.2) { V.named = 1; say('The Fault.', 8); } G.dark = G.dark || { fog: 1, tint: new THREE.Color(1, 1, 1) }; G.dark.fog = 2.6 - 1.9 * nh; G.dark.tint.setRGB(0.06 + 0.035 * nh, 0.055 + 0.002 * nh, 0.05 - 0.018 * nh); }
// the light: his lamp whatever the hour, and nothing from over the ground
const before = scene.onBeforeRender; let was = 0; scene.onBeforeRender = function (...a) { if (before) before.apply(this, a); if (B.k > 0) { const k = B.k; sun.intensity *= 1 - k; hemi.intensity *= 1 - k; scene.environmentIntensity = 1 - 0.95 * k; lamp.intensity = lamp.intensity * (1 - k) + k * 30 * GRIP.lamp.value * (way.WAY.on === 1 ? 1 + 3 * plan.ss(2.6, 5, way.WAY.t) : way.WAY.on === 4 ? 1 + 3 * plan.ss(3.4, 1, way.WAY.t) : 1) /* the narrow way up drinks the light */ * (1 - 0.94 * (G.recLook || 0)) * (1 - 0.45 * (G.recRaise || 0)) * (1 - 0.985 * (G.watchK || 0)); was = 1; } else if (was) { was = 0; scene.environmentIntensity = 1; } };
// what is not hidden down here: his own things, and what lies this deep
FAR.own = o => { const y = o.matrixWorld.elements[13]; return y < AT.y + 7 && y > AT.y - 16; };
way.HOOK.ready = () => B.st === 2; way.HOOK.gone = () => leave(); way.HOOK.down = () => { come(plan.SHAFT.x - 1.6, plan.SHAFT.z + 0.4); P.yaw = Math.atan2(P.x - AT.x - plan.HEART.x, P.z - AT.z - plan.HEART.z); P.pitch = 0; };
const burrowPlain = () => ({ way: way.plain(), at: G.burrow ? [P.x - AT.x, P.z - AT.z] : null, settled: stalk.STALK.settled, told: stalk.STALK.told, named: V.named || 0, panel: panel.plain() }), restoreBurrow = s => { leave(); way.restore(s && s.way); stalk.STALK.settled = (s && s.settled) || 0; stalk.STALK.told = (s && s.told) || 0; V.named = (s && s.named) || 0; panel.restore(s && s.panel); if (s && s.at) come(s.at[0], s.at[1]); };
const drawPanel = () => panel.draw();
const lookAt = (eye, dir) => { play.look(eye, dir); if (G.burrow) mains.look(eye, dir); else if (mains.MAINS.o) mains.MAINS.o.pos.y = -9999; };
export { mains, ends, vermin, lookAt, panel, trace, drawPanel, GRIP, works, play, stalk, heart, way, leave, burrowPlain, restoreBurrow, B as BURROW, AT, zone, make, letGo, come, update, floorAt, toIn, plan, renderer };
