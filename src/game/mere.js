// M11: water you walk into. The mere: knee-deep, and in it things that belong a mile down. Jellyfish that light when sound reaches them, pale
// fish with lanterns and too many teeth. Water drummed with the hands (a slap, a cupped hand driven under, a scoop), and a small people of the
// water who drum on it together in parts that lock: twelve pulses, a bell line, a low part that turns the beat round, a part eight long against them.
import { bowlOf, bowlTrim } from '../world/finds.js';
import * as THREE from 'three';
import { rr, clamp } from '../core/util.js';
import { MERE, SITES, POND_Y, groundH } from '../world/land.js';
import { scene, camera } from '../world/gfx.js';
import { objs, addObj } from '../world/things.js';
import { A, post } from '../core/audio.js';
import { drop, splash, updateRipples, RIPPLES } from '../world/ripples.js';
import { G, P, eye, fwd, say, rel } from './state.js';
import { postEvent } from './hands.js';
import { now, at, LEAD } from './stones.js';
import { pbr, MODELS } from '../world/assets.js';
import { light } from './weather.js';
import { HOOKS } from './input.js';
import { hide } from './hides.js';
import { seen, own, layer, spring } from './alive.js';
import { jelly } from './jelly.js';
import { Drummer } from './drummers.js';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { loft, eye as mkEye } from './creature.js';

const _wd = new THREE.Vector3(), V3 = THREE.Vector3, M = { told: 0, met: 0, taught: 0, hits: [], drums: 0, wadeT: 0, rip: 0, pulses: 0 };
// ---------- rings on the water
// (what the water does with them is in world/ripples.js)
function ripple(x, y, z, size, a, wait) { drop(x, y, z, size || 1, a || 0.5, wait); M.ripples = (M.ripples || 0) + 1; }
G.ripple = ripple; G.splash = splash;
// ---------- the water itself as a thing to play: a slap, a scoop, a cupped hand
const waters = [{ x: MERE.x, z: MERE.z, r: MERE.r, y: MERE.y }, { x: SITES.pond[0], z: SITES.pond[1], r: SITES.pond[2], y: POND_Y }];
const mereObj = addObj({ name: 'the mere', mat: 'earth', size: 1, pos: new V3(MERE.x, MERE.y, MERE.z), r: MERE.r * 0.78, water: 1, verbs: 's', far: MERE.r * 0.9, lookDown: 1, world: 1 }); mereObj.id = 'mere';
const drumLines = () => G.wading > 0.08 ? ['[LMB] the flat of the hand   [RMB] the hand cupped   both: two hands, driven under', '[Q] draw the hand through   hold a button: the hand stays under, and stirs as you look about', 'look down for a deep low stroke, out ahead for a shallow high one   [F] fill / empty a vessel'] : ['[LMB] splash', '[F] fill / empty a vessel', 'wade in: it can be drummed'];
for (const o of objs) if (o.water && (o === mereObj || o.name === 'the water')) o.field = drumLines;
// the pitch of the cupped hand goes with how steeply you look down: a deep reach is a low note
// The hands. The left button is the flat of the hand and the right is the hand cupped; both together are two cupped hands driven under. How hard is how fast the
// look was moving as the hand came down; how deep is how steeply you look down, and deep is low. A button held keeps the hand under: moved about it stirs, and
// when it comes out it drips for as long as it was in. Q draws the hand through.
const HANDS = { L: null, R: null, stir: 0, last: null };
const reach = () => clamp(0.15 + 0.85 * clamp((-P.pitch - 0.25) / 0.9, 0, 1), 0, 1), pocket = () => 168 - 62 * clamp(G.wading || 0, 0, 1), force = () => clamp(0.45 + Math.min(0.55, (G.mouseSp || 0) / 700), 0.2, 1);
const handAt = side => new V3(P.x + fwd.x * (0.5 + 0.25 * (1 - reach())) - fwd.z * 0.17 * side, G.waterY, P.z + fwd.z * (0.5 + 0.25 * (1 - reach())) + fwd.x * 0.17 * side);
function stroke(o) { if (!(G.wading > 0.08) || G.waterY === null || G.waterY === undefined) return false; const pos = o.pos || handAt(o.side || 0), v = clamp(o.vel === undefined ? force() : o.vel, 0.1, 1), depth = o.depth === undefined ? reach() : o.depth, f = o.f || pocket(), cup = o.cup || 0, tn = now();
  A.ready && A.hark && A.hark(o.two ? 'two hands on the water' : o.pull ? 'a hand drawn through water' : cup > 0.5 ? 'a cupped hand on the water' : 'a slap on the water'); A.ready && postMsg({ type: 'water', p: [pos.x, pos.y, pos.z], vel: v, cup, depth, two: o.two ? 1 : 0, pull: o.pull || 0, f });
  ripple(pos.x, pos.y, pos.z, cup > 0.5 ? 0.95 + 0.6 * depth : 0.8, 0.3 + 0.6 * v); splash(pos.x, pos.y, pos.z, o.pull ? v * 0.25 : v * (cup > 0.5 ? 1 : 0.8) * (o.two ? 1.3 : 1), cup > 0.5); if (cup > 0.5 && !o.pull) ripple(pos.x, pos.y, pos.z, 0.6 + 0.3 * depth, 0.25 + 0.4 * v, 0.17 + 0.12 * depth); carry(pos.x, pos.z, v * (0.5 + 0.5 * cup + (o.two ? 0.4 : 0)), null, 0, tn); M.drums++; const kind = o.pull ? 2 : cup > 0.5 ? 1 : 0; M.last = [kind, f, depth, o.two ? 1 : 0]; M.hits.push({ t: tn, kind, cup, two: o.two ? 1 : 0, depth, vel: v }); if (M.hits.length > 64) M.hits.shift(); G.clapT = performance.now(); if (G.armDo) G.armDo(cup > 0.5 ? 'plunge' : 'slap'); return true; }
// the three old names for it, kept for what calls them
function drum(kind, vel) { return stroke(kind === 1 ? { cup: 1, vel } : kind === 2 ? { cup: 0.3, pull: 1, vel } : { cup: 0, vel }); }
const overWater = () => !!(G.target && G.target.water && G.wading > 0.08 && !G.photo);
HOOKS.mouse.push(b => { if (!overWater() || (b !== 0 && b !== 2)) return false; const tn = performance.now(), side = b === 0 ? 'L' : 'R', other = b === 0 ? 'R' : 'L', oh = HANDS[other];
  if (oh && tn - oh.t < 75 && !oh.two) { oh.two = 1; HANDS[side] = { t: tn, two: 1, depth: reach() }; stroke({ cup: 1, two: 1, vel: Math.min(1, force() + 0.1), side: 0 }); M.twos = (M.twos || 0) + 1; return true; }
  HANDS[side] = { t: tn, depth: reach() }; stroke({ cup: b === 2 ? 1 : 0, side: b === 0 ? -1 : 1 }); return true; });
addEventListener('mouseup', e => { const side = e.button === 0 ? 'L' : e.button === 2 ? 'R' : null, h = side && HANDS[side]; if (!h) return; HANDS[side] = null; const held = (performance.now() - h.t) / 1000; if (held > 0.22 && G.wading > 0.08 && G.waterY !== null) { const p = handAt(side === 'L' ? -1 : 1); A.ready && postMsg({ type: 'water', lift: 1, depth: clamp(held / 1.5, 0.1, 1), vel: 0.7, p: [p.x, p.y, p.z] }); ripple(p.x, p.y, p.z, 0.6, 0.4); M.lifts = (M.lifts || 0) + 1; } });
// water that is struck from the edge of it
HOOKS.mouse.push(b => { const o = G.target; if (b !== 0 || !o || !o.water || overWater() || G.photo || G.panel) return false; camera.getWorldDirection(_wd); const k = _wd.y < -0.05 ? Math.min(3.5, (o.pos.y - eye.y) / _wd.y) : -1; if (k > 0) { const x = eye.x + _wd.x * k, z = eye.z + _wd.z * k; ripple(x, o.pos.y, z, 0.8, 0.7); splash(x, o.pos.y, z, 0.6, false); } return false; });
HOOKS.key.push(e => (e.code === 'KeyQ' && overWater()) ? stroke({ cup: 0.3, pull: 1 }) : false);
// ---------- things afloat. A stroke goes out across the water at a walking pace and each thing afloat answers when it gets there: near ones soon, far ones late.
// So where they float is a rhythm, and pushing them about (walk into them, or E) rewrites it. Upturned, each holds a pocket of air and has a note of its own to strike.
const WS = 3.1, FLOATS = [], SHAPE = ['basin', 'clay', 'gourd', 'pail', 'dish'];
[['an upturned basin', 0.3, 0.14, 'rusty_metal_02', 'metal', 1.5, 0.9], ['an upturned clay bowl', 0.2, 0.12, 'mossy_rock', 'clay', 1.0, 1], ['half a gourd', 0.16, 0.11, 'bark_willow', 'wood', 0.72, 1.1], ['an upturned pail', 0.15, 0.2, 'green_metal_rust', 'iron', 0.9, 0.7], ['an upturned dish', 0.24, 0.06, 'rusty_metal_02', 'metal', 1.2, 1.3]].forEach(([name, r, h, tex, body, size, tune], i) => {
  const a = 5.3 + i * 0.52, d = MERE.r * (0.3 + 0.09 * i), x = MERE.x + Math.cos(a) * d, z = MERE.z + Math.sin(a) * d, m = new THREE.Mesh(bowlOf(SHAPE[i], r, h), pbr(tex, { rough: 0.8, metal: body === 'metal' || body === 'iron' ? 0.5 : 0, side: THREE.DoubleSide })); m.castShadow = true; bowlTrim(SHAPE[i], m, r, h); m.position.set(x, MERE.y - 0.01, z); scene.add(m);
  const o = addObj({ name, mat: 'water', size, mesh: m, r: r + 0.08, verbs: 's', far: 3.2, world: 1, d: { mat: 'water', size, tune, body, bsize: size * 0.6, bmix: 0.5, ring: 0.8 } }); o.id = 'float' + i; o.pos = m.position;
  const F = { o, m, r, x, z, vx: 0, vz: 0, bob: 0, ph: i * 1.7, seen: 0, heard: 0 }; o.float = F; o.field = () => { const dd = Math.hypot(F.x - P.x, F.z - P.z); return ['[LMB] strike it: it has a note   [E] push it away over the water', (dd.toFixed(2) + ' m').padStart(8) + '  it answers your hand ' + (dd / WS).toFixed(2).padStart(5) + ' s after']; }; FLOATS.push(F); });
const postMsg = m => post(m);
// a stroke at (x, z): each thing afloat is told when the ring will reach it, to the sample
function carry(x, z, amp, src, gen, tn) { if (!A.ready || amp < 0.08) return; for (const F of FLOATS) { if (F === src) continue; const d = Math.hypot(F.x - x, F.z - z); if (d > 14 || d < 0.25) continue; const v = amp * Math.exp(-d / 6.5) * 0.55, t = d / WS; if (v < 0.03) continue;
    at(tn + LEAD + t, { type: 'strike', key: F.o.id, d: Object.assign({}, F.o.d, { p: [F.x, MERE.y + 0.05, F.z], at: 0.55 }), vel: v, hard: 0.25 }); M.echo.push({ t: tn + LEAD + t, F, v, gen }); M.sent = (M.sent || 0) + 1; } }
M.echo = [];
HOOKS.mouse.push(b => { const o = G.target; if (b === 0 && o && o.float) { const F = o.float; F.bob = 1; ripple(F.x, MERE.y, F.z, 1, 0.6); carry(F.x, F.z, 0.8, F, 1, now()); M.struck = (M.struck || 0) + 1; } return false; });
HOOKS.key.push(e => { const o = G.target; if (e.code !== 'KeyE' || !o || !o.float) return false; const F = o.float; F.vx += fwd.x * 1.6; F.vz += fwd.z * 1.6; ripple(F.x, MERE.y, F.z, 0.7, 0.4); M.pushed = (M.pushed || 0) + 1; return true; });
function updateFloats(dt, t) { const tn = now(); for (const F of FLOATS) { const dx = F.x - P.x, dz = F.z - P.z, d = Math.hypot(dx, dz); if (d < F.r + 0.38 && d > 0.01 && G.wading > 0.05) { const push = (F.r + 0.38 - d) * 6; F.vx += dx / d * push * dt * 8; F.vz += dz / d * push * dt * 8; }
    F.x += F.vx * dt; F.z += F.vz * dt; const k = Math.exp(-dt * 0.9); F.vx *= k; F.vz *= k; const cx = F.x - MERE.x, cz = F.z - MERE.z, cr = Math.hypot(cx, cz), lim = MERE.r * 0.62; if (cr > lim) { F.x = MERE.x + cx / cr * lim; F.z = MERE.z + cz / cr * lim; F.vx *= -0.3; F.vz *= -0.3; }
    for (const G2 of FLOATS) { if (G2 === F) continue; const ex = F.x - G2.x, ez = F.z - G2.z, e = Math.hypot(ex, ez), mn = F.r + G2.r; if (e < mn && e > 0.001) { F.x += ex / e * (mn - e) * 0.5; F.z += ez / e * (mn - e) * 0.5; } }
    F.bob *= Math.exp(-dt * 3.2); F.m.position.set(F.x, MERE.y - 0.012 + Math.sin(t * 1.3 + F.ph) * 0.006 - F.bob * 0.03 * Math.cos((1 - F.bob) * 14), F.z); F.m.rotation.set(Math.sin(t * 0.9 + F.ph) * 0.03 + F.bob * 0.08, 0, Math.cos(t * 0.7 + F.ph) * 0.03); }
  M.echo.sort((a, b) => a.t - b.t); while (M.echo.length && M.echo[0].t <= tn) { const e = M.echo.shift(); e.F.bob = Math.max(e.F.bob, Math.min(1, e.v * 2.5)); e.F.heard++; M.echoes = (M.echoes || 0) + 1; ripple(e.F.x, MERE.y, e.F.z, 0.5 + e.v, 0.35); if (e.gen < 1) carry(e.F.x, e.F.z, e.v * 0.9, e.F, e.gen + 1, e.t - LEAD); }
  // a hand held under: how fast the look moves is how fast it stirs
  const under = (HANDS.L && performance.now() - HANDS.L.t > 180) || (HANDS.R && performance.now() - HANDS.R.t > 180), lv = under && G.wading > 0.08 ? clamp((G.mouseSp || 0) / 500, 0, 1) : 0; if (lv > 0.02 || HANDS.stir > 0.02) { const p = handAt(0); A.ready && postMsg({ type: 'wstir', lv, p: [p.x, p.y, p.z], f: 0.7 + 0.8 * (1 - reach()) }); if (lv > 0.3 && Math.random() < dt * 5) ripple(p.x + rr(-0.2, 0.2), p.y, p.z + rr(-0.2, 0.2), 0.4, 0.3); M.stirred = (M.stirred || 0) + lv * dt; } HANDS.stir = lv; }
// ---------- jellyfish
// (made in jelly.js: a clear bell that closes and opens by its own rim, with what is inside it seen through it, and everything that hangs from it trailing late)
const JEL = []; for (let i = 0; i < 4; i++) { const r = rr(0.075, 0.12), J = jelly(r, i), g = J.g, mat = seen(J.mat, MERE.y), bell = J.bell, ten = [];
  const a = rr(0, 6.28), d = Math.sqrt(Math.random()) * MERE.r * 0.3, x = MERE.x + Math.cos(a) * d, z = MERE.z + Math.sin(a) * d; g.position.set(x, MERE.y - 0.34, z); g.renderOrder = 3; scene.add(g);
  const o = addObj({ name: 'jellyfish', mat: 'bladder', size: 0.3 + r, pos: g.position, r: 0.3, verbs: 's', dyn: 1, far: 2.6, lookDown: 1, d: { ring: 0.4 } }); o.id = 'jel' + i;
  JEL.push({ J, g, bell, mat, ten, r, x, z, ph: rr(0, 6), rate: rr(0.5, 0.9), hx: rr(-1, 1), hz: rr(-1, 1), glow: 0, o, sink: 0, f: rr(520, 1300), last: 0 }); }
// ---------- the fish with lanterns
const pale = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.05 }), lampMat = () => new THREE.MeshStandardMaterial({ color: 0xdff3ea, emissive: 0x9fe8c8, emissiveIntensity: 1.6, roughness: 0.3 }), tooth = new THREE.MeshStandardMaterial({ color: 0xe8e4d6, roughness: 0.3 });
// the made fish: pale, more mouth than fish, moved here a joint at a time. It keeps the names the drawn one had for what is lit and what opens
function madeFish(i) { if (!MODELS.made_lanternfish) return null; const m = skClone(MODELS.made_lanternfish), g = new THREE.Group(), s = [1, 1.2, 0.86, 1.1, 0.94][i], w = new THREE.Group(), lamp = { material: null }, q = new THREE.Quaternion(); w.rotation.y = -Math.PI / 2; w.add(m); g.add(w); g.scale.setScalar(s); hide(m, 'lanternfish'); m.traverse(c => { if (!c.isMesh) return; c.frustumCulled = false; c.castShadow = false; if (c.material.name === 'lamp') { c.material = lampMat(); lamp.material = c.material; } else if (c.material.name === 'web') { c.material = own(c.material); c.material.transparent = true; c.material.opacity = 0.42; c.material.depthWrite = false; } seen(c.material, MERE.y); c.renderOrder = 3; });
  const ly = layer(m, ['body', 'mid', 'tail', 'fan', 'jaw', 'lure', 'lure2', 'fin_L', 'fin_R']), ln = spring(30, 0.25), l2 = spring(22, 0.2); let ph = i * 2, py = 0; return { g, s, lamp, jaw: new THREE.Object3D(), fin: new THREE.Object3D(), swim(dt, t, v, yaw) { ly.begin(); ly.after(); g.updateWorldMatrix(true, true); m.getWorldQuaternion(q); ph += dt * (2.2 + 9 * v); const a = 0.1 + 0.22 * Math.min(1, v * 1.4), dy = clamp(Math.atan2(Math.sin(yaw - py), Math.cos(yaw - py)) / Math.max(dt, 1e-3), -3, 3); py = yaw; const k = dy * 0.1; ly.turn('body', -a * 0.25 * Math.sin(ph + 0.9), 0, 0.05 * Math.sin(t * 0.6 + i), q); ly.turn('mid', a * 0.8 * Math.sin(ph) - k, 0, 0, q); ly.turn('tail', a * 1.3 * Math.sin(ph - 0.9) - k, 0, 0, q); ly.turn('fan', a * 1.8 * Math.sin(ph - 1.8) - k, 0, 0, q);
    const gape = 0.1 + 0.22 * Math.max(0, Math.sin(t * 0.6 + i * 2)) + 0.12 * Math.max(0, Math.sin(t * 2.1 + i)); ly.turn('jaw', 0, -gape, 0, q); ly.turn('lure', ln.to(-dy * 0.12 + 0.12 * Math.sin(t * 0.9 + i), dt), 0.18 * Math.sin(t * 0.7 + i) - 0.5 * v, 0, q); ly.turn('lure2', l2.to(-dy * 0.2 + 0.25 * Math.sin(t * 1.3 + i), dt), 0.3 * Math.sin(t * 1.1 + i), 0, q); ly.turn('fin_L', -0.3 + 0.35 * Math.sin(t * 2.4 + i), 0, 0.5 * Math.sin(t * 2.4 + i + 1), q); ly.turn('fin_R', 0.3 - 0.35 * Math.sin(t * 2.4 + i), 0, -0.5 * Math.sin(t * 2.4 + i + 1), q); } }; }
const FISH = []; for (let i = 0; i < 5; i++) { const M0 = madeFish(i); if (M0) { const a = rr(0, 6.28), d = Math.sqrt(Math.random()) * MERE.r * 0.55, x = MERE.x + Math.cos(a) * d, z = MERE.z + Math.sin(a) * d, g = M0.g; g.position.set(x, MERE.y - 0.22, z); scene.add(g); const o = addObj({ name: 'lantern fish', mat: 'horn', size: 0.3, pos: g.position, r: 0.28, verbs: 's', dyn: 1, far: 2.4, lookDown: 1 }); o.id = 'lfish' + i; FISH.push({ made: M0, g, lamp: M0.lamp, jaw: M0.jaw, fin: M0.fin, x, z, yaw: rr(0, 6), tx: x, tz: z, t: rr(0, 5), o, call: rr(4, 20), dart: 0 }); continue; } const g = new THREE.Group(), s = rr(0.8, 1.25);
  g.add(new THREE.Mesh(loft([[-0.16, 0, 0, 0.002, 0.03], [-0.13, 0, 0, 0.012, 0.006], [-0.07, 0.004, 0, 0.03, 0.018], [0, 0.006, 0, 0.055, 0.04], [0.05, 0.004, 0, 0.06, 0.046], [0.085, -0.002, 0, 0.05, 0.04], [0.1, -0.006, 0, 0.02, 0.03]], 0x9d978a, 0xcbc6ba, 10), pale));
  const jaw = new THREE.Mesh(loft([[0.03, -0.03, 0, 0.01, 0.03], [0.07, -0.04, 0, 0.014, 0.036], [0.11, -0.03, 0, 0.008, 0.026], [0.118, -0.024, 0, 0.002, 0.006]], 0xb7b1a4, 0xcbc6ba, 8), pale); g.add(jaw);
  for (let k = 0; k < 11; k++) { const a = (k / 10 - 0.5) * 1.9, up = k % 2, t = new THREE.Mesh(new THREE.ConeGeometry(0.0028, 0.016 + (k % 3) * 0.006, 4), tooth); t.position.set(0.1 * Math.cos(a) + 0.008, up ? -0.012 : -0.02, 0.032 * Math.sin(a)); if (up) t.rotation.z = Math.PI; g.add(t); }
  for (const sd of [-1, 1]) mkEye(g, 0.07, 0.022, 0.036 * sd, 0.0075, 0xc8ccc6, 'never', 0.28);
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.002, 0.09, 4), pale); stalk.position.set(0.085, 0.07, 0); stalk.rotation.z = -0.75; g.add(stalk); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), lampMat()); lamp.position.set(0.118, 0.1, 0); g.add(lamp);
  const fin = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.05), new THREE.MeshStandardMaterial({ color: 0xa9a396, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); fin.position.set(-0.16, 0, 0); g.add(fin); g.scale.setScalar(s);
  const a = rr(0, 6.28), d = Math.sqrt(Math.random()) * MERE.r * 0.55, x = MERE.x + Math.cos(a) * d, z = MERE.z + Math.sin(a) * d; g.position.set(x, MERE.y - 0.22, z); scene.add(g);
  const o = addObj({ name: 'lantern fish', mat: 'horn', size: 0.3, pos: g.position, r: 0.28, verbs: 's', dyn: 1, far: 2.4, lookDown: 1 }); o.id = 'lfish' + i; FISH.push({ g, lamp, jaw, fin, x, z, yaw: rr(0, 6), tx: x, tz: z, t: rr(0, 5), o, call: rr(4, 20), dart: 0 }); }
// ---------- the drummers
const PULSE = 0.165, CYCLE = 12;
// the strokes they use, and for each part three ways to play it: as it is, busier, thinner
const S_BELL = { cup: 0, depth: 0.1, f: 190 }, S_LOW = { cup: 1, depth: 0.85, two: 1, f: 118 }, S_PULL = { cup: 0.3, pull: 1, depth: 0.4, f: 150 }, S_MID = { cup: 1, depth: 0.3, f: 178 }, S_TICK = { cup: 0, depth: 0.05, f: 205 };
const PARTS = [{ kind: 0, st: S_BELL, f: 0, vel: 0.5, pat: [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1], alt: [[1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0], [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1]], name: 'the bell line' }, { kind: 1, st: S_LOW, f: 92, vel: 0.9, pat: [1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0], alt: [[1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1], [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0]], name: 'the low part' },
  { kind: 2, st: S_PULL, st2: S_MID, f: 120, vel: 0.6, pat: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1], alt: [[1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 1], [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]], name: 'the scoop' }, { kind: 0, st: S_TICK, f: 0, vel: 0.36, pat: [1, 0, 0, 1, 0, 1, 0, 0], alt: [[1, 0, 1, 1, 0, 1, 1, 0], [1, 0, 0, 0, 0, 1, 0, 0]], name: 'eight against the twelve' }];
const CALL = [1, 1, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0], ANSWER = [0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0];
// The made drummers, where they are there: waist-deep, each with a two-second clip of four strokes (right, left, right, left, half a second apart). The clip is not left to run:
// each stroke is played so that its palm meets the water at the moment that drummer's next blow falls in the pattern, so they play what is heard, at whatever tempo it has gone to.
// Their bodies are in drummers.js; they are fetched when somebody comes near, and until then nobody is there.
const _cp = new THREE.Vector3(), DA = 2.2, DR0 = MERE.r * 0.46, DRUM = PARTS.map((p, i) => { const a = DA + (i - 1.5) * 0.27, r = DR0 * [1, 1.12, 1.2, 1.02][i], x = MERE.x + Math.cos(a) * r, z = MERE.z + Math.sin(a) * r, g = new THREE.Group(); g.position.set(x, MERE.y, z); g.rotation.y = Math.atan2(MERE.x - x, MERE.z - z) + [0.16, 0, -0.05, -0.2][i]; scene.add(g);
  return { g, fig: new Drummer(i, g), x, z, y0: MERE.y, part: Object.assign({}, p, { pat: p.pat.slice() }), hits: [], hit: -9, pos: new V3(x, MERE.y, z) }; });
const D = { on: false, next: 0, n: 0, startle: 0, sunk: 0, heard: 0, pulse: PULSE, want: PULSE, led: -99, space: 0, vary: [0, 0, 0, 0], form: 'round', calls: 0 };
// Eight rounds make a turn: six played through (each of them choosing, round by round, the plain way, the busy way or the thin way), then the bell calls alone
// and they all answer together. While you are playing they leave room for you; if what you play is steady they come to your speed and onto your beat.
function schedule(t) { const tn = now(); if (!D.on) { D.next = 0; return; } if (!D.next || D.next < tn - 0.5) { D.next = tn + 0.25; } while (D.next < tn + 0.36) { const n = D.n, step = n % CYCLE, round = Math.floor(n / CYCLE), turn = round % 8;
    if (step === 0) { const mine = M.hits.filter(h => tn - h.t < D.pulse * CYCLE * 2).length; D.space = clamp(mine / 9, 0, 1); D.form = turn === 6 ? 'call' : turn === 7 ? 'answer' : 'round'; if (D.form === 'call') D.calls++; for (let i = 0; i < 4; i++) D.vary[i] = D.space > 0.5 ? 2 : turn === 3 || turn === 5 ? (Math.random() < 0.6 ? 1 : 0) : Math.random() < 0.18 ? 1 : 0; if (tn - D.led > 8) D.want = PULSE; }
    D.pulse += (D.want - D.pulse) * 0.1;
    DRUM.forEach((dm, i) => { const p = dm.part, own = p.name === 'what you played', k = n % p.pat.length; let hit = p.pat[k], st = p.st;
      if (D.form === 'call') hit = i === 0 ? CALL[step] : i === 1 && step === 0 ? 1 : 0; else if (D.form === 'answer') { hit = ANSWER[step] || (i === 1 && step === 0 ? 1 : 0); } else if (!own && D.vary[i] && p.alt) hit = p.alt[D.vary[i] - 1][k];
      if (!hit) return; if (D.form === 'round' && D.space > 0.3 && i >= 2 && !own && k !== 0 && Math.random() < 0.6 * D.space) return; if (hit === 2 && p.st2) st = p.st2; if (own && p.stk && p.stk[k]) st = p.stk[k];
      const acc = k === 0 ? 1.15 : D.form === 'answer' ? 1.1 : 1, r = rel(dm.pos), hum = (Math.random() - 0.5) * 0.008;
      at(D.next + hum, { type: 'water', p: r.p, vel: clamp(p.vel * acc * rr(0.88, 1.06), 0.1, 1), cup: st.cup, depth: st.depth, two: st.two || 0, pull: st.pull || 0, f: st.f * (1 + (i - 1.5) * 0.02) }); dm.hits.push(D.next + hum); dm.fig.hit(D.next + hum, clamp(p.vel * acc, 0.1, 1), st); dm.big = st.cup > 0.5; });
    D.next += D.pulse; D.n++; M.pulses++; } void t; }
// your strokes, if they are steady, set the speed: each gap is taken as one, two, three or four of their pulses, and if those agree the pulse moves to it and the beat leans onto your hand
function entrain() { const tn = now(), hs = M.hits.filter(h => tn - h.t < 5); if (hs.length < 4 || !D.on || D.startle > 0) return; const c = []; for (let i = 1; i < hs.length; i++) { const d = hs[i].t - hs[i - 1].t, m = clamp(Math.round(d / D.pulse), 1, 4), q = d / m; if (q > 0.11 && q < 0.26) c.push(q); } if (c.length < 3) return; c.sort((a, b) => a - b); const med = c[c.length >> 1]; { const lo = c[Math.floor(c.length * 0.2)], hi = c[Math.ceil(c.length * 0.8) - 1]; if ((hi - lo) / med > 0.3) return; }
  D.want = clamp(med, 0.125, 0.235); D.led = tn; if (D.next) { const e0 = (hs[hs.length - 1].t - D.next) / D.pulse, err = (e0 - Math.round(e0)) * D.pulse; D.next += err * 0.35; } M.entrained = (M.entrained || 0) + 1; }
// what you play to them (near, and facing them): your blows are laid on their grid, and one of them takes it up as its part
function listen() { const tn = now(), mine = M.hits.filter(h => tn - h.t < D.pulse * CYCLE * 2); if (mine.length < 4 || !D.on || D.startle > 0) return; { const dx = DRUM[1].x - P.x, dz = DRUM[1].z - P.z, d = Math.hypot(dx, dz); if (d > 15 || (dx * fwd.x + dz * fwd.z) / (d || 1) < 0.35) return; } if (tn - mine[mine.length - 1].t < 0.9 || M.taughtAt === mine[mine.length - 1].t) return; const pat = new Array(CYCLE).fill(0), stk = new Array(CYCLE).fill(null), t0 = D.next - D.n * D.pulse; for (const h of mine) { const k = (((Math.round((h.t - t0) / D.pulse)) % CYCLE) + CYCLE) % CYCLE; pat[k] = 1; stk[k] = h.kind === 2 ? S_PULL : { cup: h.cup || 0, depth: h.depth === undefined ? 0.3 : h.depth, two: h.two || 0, f: h.cup > 0.5 ? 150 : 195 }; }
  const n = pat.reduce((a, b) => a + b, 0); if (n < 3 || n > 9) return; M.taughtAt = mine[mine.length - 1].t; const dm = DRUM[3]; dm.part.pat = pat; dm.part.stk = stk; dm.part.kind = mine[mine.length - 1].kind; dm.part.name = 'what you played'; dm.part.vel = 0.6; M.taught++; say('One of them has taken up what you played: the same hands, in the same places.', 5); }
function updateMere(dt, t) { const dC = Math.hypot(P.x - MERE.x, P.z - MERE.z), near = dC < 120, night = light.night || 0; if (near !== M.see) { M.see = near; for (const j of JEL) j.g.visible = near; for (const f of FISH) f.g.visible = near; for (const d of DRUM) d.g.visible = near; for (const F of FLOATS) F.m.visible = near; }
  updateRipples(dt);
  // wading: rings from the legs, and the sound of it
  if (G.wading > 0.05 && G.waterY !== null && P.speed > 0.3) { M.wadeT -= dt * (0.6 + P.speed * 0.3); if (M.wadeT < 0) { M.wadeT = 0.5; ripple(P.x, G.waterY, P.z, 0.9, 0.45); postEvent('wdrum', { pan: 0, dist: 0.6 }, { kind: 3, vel: clamp(0.3 + P.speed * 0.08, 0.3, 0.9) }); M.wades = (M.wades || 0) + 1; } }
  if (!near) return; const pk = A.viz ? A.viz.pk || 0 : 0;
  if (!M.told && dC < MERE.r * 1.15) { M.told = 1; say('Standing water, clear to the bottom. Things are alight in it.', 5); }
  for (const j of JEL) { j.ph += dt * j.rate * 2.4; const c = Math.sin(j.ph), beat = Math.max(0, c); j.bell.scale.set(1 - 0.16 * beat, 1 + 0.3 * beat, 1 - 0.16 * beat); for (const tn of j.ten) tn.rotation.x = 0.15 * Math.sin(j.ph - 1 + tn.position.x * 40); j.hx += rr(-1, 1) * dt * 0.3; j.hz += rr(-1, 1) * dt * 0.3; const hl = Math.hypot(j.hx, j.hz) || 1; j.hx /= hl; j.hz /= hl;
    j.x += j.hx * dt * (0.02 + 0.07 * beat); j.z += j.hz * dt * (0.02 + 0.07 * beat); const dd = Math.hypot(j.x - MERE.x, j.z - MERE.z); if (dd > MERE.r * 0.32) { j.hx = (MERE.x - j.x) / dd; j.hz = (MERE.z - j.z) / dd; }
    const dp = Math.hypot(j.x - P.x, j.z - P.z), want = clamp(pk * 5, 0, 1) * clamp(1.4 - dp / 22, 0, 1); j.glow += (Math.max(want, j.flash || 0) - j.glow) * Math.min(1, dt * (want > j.glow ? 9 : 0.7)); j.flash = Math.max(0, (j.flash || 0) - dt * 0.6); j.mat.emissiveIntensity = 0.03 + 0.14 * night + 2.6 * j.glow; j.J.step(j.ph, t, j.glow, j.hx, j.hz);
    j.sink += ((j.o.hitT && t - j.o.hitT < 3 ? 0.3 : 0) - j.sink) * Math.min(1, dt * 2); j.g.position.set(j.x, MERE.y - 0.21 - j.r * 0.86 - j.sink * 0.4 + 0.015 * c + 0.035 * Math.sin(t * 0.21 + j.f), j.z);
    if (c > 0.98 && t - j.last > 1.5 && dp < 14) { j.last = t; postEvent('drip', rel(j.g.position), { f: j.f * (1 + 0.5 * j.glow), vel: 0.035 + 0.05 * j.glow }); } }
  for (const f of FISH) { f.t -= dt; const dp = Math.hypot(f.x - P.x, f.z - P.z); if (f.t < 0) { f.t = rr(3, 9); const last = M.hits[M.hits.length - 1], drawn = last && now() - last.t < 6 && dC < MERE.r; f.drawn = drawn; if (drawn) { f.tx = P.x + fwd.x * 0.9 + rr(-0.8, 0.8); f.tz = P.z + fwd.z * 0.9 + rr(-0.8, 0.8); } else { const a = rr(0, 6.28), d = Math.sqrt(Math.random()) * MERE.r * 0.6; f.tx = MERE.x + Math.cos(a) * d; f.tz = MERE.z + Math.sin(a) * d; } }
    if (f.o.hitT && t - f.o.hitT < 0.4 && f.dart <= 0) { f.dart = 1.2; f.tx = f.x + (f.x - P.x) * 3; f.tz = f.z + (f.z - P.z) * 3; f.t = 4; } f.dart = Math.max(0, f.dart - dt);
    const dx = f.tx - f.x, dz = f.tz - f.z, dl = Math.hypot(dx, dz); if (dl > 0.05) { const want = Math.atan2(-dz, dx); let e = want - f.yaw; e -= Math.round(e / 6.2832) * 6.2832; f.yaw += clamp(e, -dt * 2.5, dt * 2.5); const sp = (f.dart > 0 ? 1.6 : f.drawn ? 0.5 : 0.16) * clamp(dl, 0.2, 1); f.x += Math.cos(f.yaw) * sp * dt; f.z -= Math.sin(f.yaw) * sp * dt; }
    const dd = Math.hypot(f.x - MERE.x, f.z - MERE.z); if (dd > MERE.r * 0.68) { f.x = MERE.x + (f.x - MERE.x) / dd * MERE.r * 0.68; f.z = MERE.z + (f.z - MERE.z) / dd * MERE.r * 0.68; }
    f.g.position.set(f.x, Math.max(groundH(f.x, f.z) + 0.07, MERE.y - 0.2 + 0.03 * Math.sin(t * 0.7 + f.x)), f.z); f.g.rotation.y = f.yaw; f.fin.rotation.y = 0.5 * Math.sin(t * (f.dart > 0 ? 22 : 5) + f.x); if (f.made && dp < 26) f.made.swim(dt, t, f.dart > 0 ? 1.5 : f.drawn ? 0.5 : 0.16, f.yaw); f.jaw.rotation.z = -0.1 - 0.12 * Math.max(0, Math.sin(t * 0.6 + f.z)); f.lamp.material.emissiveIntensity = 1.1 + 1.2 * Math.sin(t * 1.7 + f.x * 3) * Math.sin(t * 0.31 + f.z) + 2 * clamp(pk * 4, 0, 1);
    f.call -= dt; if (f.call < 0 && dp < 18) { f.call = rr(9, 26); const r = rel(f.g.position); A.ac && postEvent('wdrum', r, { kind: 1, vel: 0.18, f: rr(52, 70) }); ripple(f.x, MERE.y, f.z, 0.3, 0.2); } }
  // the drummers: they play while nothing comes at them
  const dD = Math.hypot(P.x - DRUM[1].x, P.z - DRUM[1].z); if (dD < 4 || (dD < 10 && P.speed > 5)) { if (D.startle <= 0 && D.on) say('They stop, all at once, and go down to the eyes.', 5); D.startle = 16; } else if (D.startle > 0 && (dD > 6 || P.speed < 0.2)) D.startle -= dt;
  const play = dC < 95 && D.startle <= 0 && G.started; if (play && !D.on) { D.on = true; D.next = 0; D.n = 0; } else if (!play && D.on) D.on = false; if (D.on && !M.met && dC < 62) { M.met = 1; say('Drumming, on water. More than one pair of hands.', 5); }
  updateFloats(dt, t); if (M.hits.length && M.hits[M.hits.length - 1].t !== M.seenHit) { M.seenHit = M.hits[M.hits.length - 1].t; entrain(); } schedule(t); listen(); D.sunk += ((D.startle > 0 ? 1 : 0) - D.sunk) * Math.min(1, dt * 2.2); const tn = now();
  // one of them, now and then, has its face turned to whoever is there; all of them have, going down
  for (let i = 0; i < 4; i++) { const dm = DRUM[i], F = dm.fig, dx = P.x - dm.x, dz = P.z - dm.z, d = Math.hypot(dx, dz); if (!F.ok) { if (dC < 90 && !F.making) F.build(MERE.y); while (dm.hits.length && dm.hits[0] <= tn) dm.hits.shift(); continue; } while (dm.hits.length && dm.hits[0] <= tn) { dm.hits.shift(); dm.hit = t; dm.due = 1; }
    let lk = Math.atan2(dx, dz) - dm.g.rotation.y; lk = Math.atan2(Math.sin(lk), Math.cos(lk)); const at_ = D.startle > 0 || (d < 22 && Math.floor(t / 7) % 5 === i); F.frame(dt, tn, D.sunk, at_ ? lk || 0.001 : 0, d, dm.y0); dm.g.visible = near;
    if (dm.due) { dm.due = 0; D.heard++; F.where(_cp); ripple(_cp.x, MERE.y, _cp.z, dm.big ? 1.3 : 0.8, 0.5); splash(_cp.x, MERE.y, _cp.z, dm.big ? 0.9 : 0.5, 1); } D.strokes = DRUM.reduce((a, q) => a + q.fig.strokes, 0); }
  void eye; }
const merePlain = () => ({ told: M.told, met: M.met, taught: M.taught, pat: DRUM[3].part.pat, kind: DRUM[3].part.kind, stk: DRUM[3].part.stk || null, own: DRUM[3].part.name === 'what you played' ? 1 : 0, floats: FLOATS.map(F => [+F.x.toFixed(2), +F.z.toFixed(2)]) }), restoreMere = s => { if (!s) return; M.told = s.told; M.met = s.met; M.taught = s.taught || 0; if (s.pat) { DRUM[3].part.pat = s.pat; DRUM[3].part.kind = s.kind || 0; if (s.stk) DRUM[3].part.stk = s.stk; if (s.own || s.taught) DRUM[3].part.name = 'what you played'; } if (s.floats) s.floats.forEach((q, i) => { if (FLOATS[i]) { FLOATS[i].x = q[0]; FLOATS[i].z = q[1]; } }); };

export { splash, M as MEREST, D as DRUMS, DRUM, JEL, FISH, PARTS, PULSE, FLOATS, HANDS, WS, RIPPLES, now as clock, waters, drum, stroke, ripple, updateMere, merePlain, restoreMere };
