// What can be seen and done on the dead engine once it turns (its voice is hearts.js, its wheel wire.js): a brass cock on the cylinder whose handle goes round with E, steam out of it and
// out of the chimney by how strongly it is heard to be working, and a thing jammed in the wheel. Hold the button on the turning engine with a stick, a pipe or a bone in the hand until it
// stands, let go, and what was in the hand stays in the spokes. Wood gives way after a while, bone after a longer one, a pipe never does; F takes it out again.
import * as THREE from 'three';
import { clamp, rr } from '../core/util.js';
import { post, A } from '../core/audio.js';
import { worn } from '../world/worn.js';
import { sheets } from '../island/hood/air.js';
import { objs } from '../world/things.js';
import { floorAt } from './recorder.js';
import { G, P, bag, rel, say } from './state.js';
import { HOOKS } from './input.js';
import { HIT } from './hands.js';
import { engine, EH, WIRE } from './wire.js';
import { BEAT, kindOf, lie, beaterModel } from './beaters.js';
import { jolt, pulse } from './hearts.js';
import { SET } from './settings.js';

const V3 = THREE.Vector3, g = engine.g, LAST = { stick: 26, bone: 70, pipe: Infinity }, WK = { wedge: null, snaps: 0, puffs: 0, knock: 0, lever: null };
const BRASS = worn(new THREE.MeshStandardMaterial({ color: 0x8a7145, metalness: 0.92, roughness: 0.38 }), { grime: 0.9, wear: 0.9, dust: 0.3, stain: 0.5, nrm: 0.8 }), IRON = worn(new THREE.MeshStandardMaterial({ color: 0x3a332d, metalness: 0.7, roughness: 0.62 }), { grime: 0.9, wear: 0.7, dust: 0.3, stain: 0.7, nrm: 0.9 });
// the paint of the whole engine is as old as the rest of the country
g.traverse(m => { if (m.isMesh && m.visible && m.material && /^steel_/.test(m.material.name || '')) m.material = worn(m.material.clone(), { grime: 1, wear: 0.9, dust: 0.45, stain: 0.9, nrm: 0.9 }); });

// ---------- the cock: a boss on the cylinder, a hexagon, a body with a tapered plug through it, a spout that turns down, a lever with a ball at its end
const DIR = new V3(0.643, 0, -0.766), AT = new V3(0.15, 0.585, 0).addScaledVector(DIR, 0.128), cock = new THREE.Group(); cock.position.copy(AT); cock.quaternion.setFromUnitVectors(new V3(0, 0, 1), DIR); g.add(cock);
const put = (ge, m, x, y, z, to) => { const q = new THREE.Mesh(ge, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; (to || cock).add(q); return q; }, turned = (pts, n) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n || 40);
{ const along = ge => ge.rotateX(Math.PI / 2);
  put(along(turned([[0, -0.012], [0.0165, -0.012], [0.0175, -0.004], [0.0172, 0.002], [0.0135, 0.004], [0.0118, 0.006], [0.0118, 0.012], [0, 0.012]])), IRON, 0, 0, 0);
  put(along(new THREE.CylinderGeometry(0.0145, 0.0145, 0.009, 6)), BRASS, 0, 0, 0.0145);
  put(along(turned([[0, 0.018], [0.0085, 0.018], [0.0095, 0.021], [0.0088, 0.024], [0.0088, 0.030], [0.0128, 0.034], [0.0142, 0.041], [0.0128, 0.048], [0.0085, 0.052], [0.0085, 0.057], [0.0098, 0.059], [0.0098, 0.062], [0.0078, 0.064], [0, 0.064]])), BRASS, 0, 0, 0);
  const bend = new THREE.CatmullRomCurve3([new V3(0, 0, 0.058), new V3(0, 0, 0.074), new V3(0, -0.005, 0.087), new V3(0, -0.018, 0.094), new V3(0, -0.034, 0.096)]); put(new THREE.TubeGeometry(bend, 36, 0.0056, 20), BRASS, 0, 0, 0); put(turned([[0.0036, -0.004], [0.0066, -0.004], [0.0071, -0.001], [0.0066, 0.002], [0.0056, 0.003]]), BRASS, 0, -0.034, 0.096); put(new THREE.CircleGeometry(0.0042, 20).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x060504, roughness: 1 }), 0, -0.0375, 0.096);
  put(turned([[0, -0.021], [0.0052, -0.021], [0.0060, -0.018], [0.0060, -0.0145], [0.0082, -0.0135]]), IRON, 0, 0, 0.041);
  const lv = WK.lever = new THREE.Group(); lv.position.set(0, 0.012, 0.041); cock.add(lv); put(turned([[0.0092, 0], [0.0098, 0.003], [0.0086, 0.0075], [0.0062, 0.0092], [0.0062, 0.0125], [0.0040, 0.0140], [0, 0.0145]]), BRASS, 0, 0, 0, lv);
  const arm = new THREE.CatmullRomCurve3([new V3(0, 0.0085, 0), new V3(0.012, 0.010, 0), new V3(0.026, 0.0155, 0), new V3(0.043, 0.017, 0)]); put(new THREE.TubeGeometry(arm, 30, 0.0031, 14), BRASS, 0, 0, 0, lv); put(new THREE.SphereGeometry(0.0062, 26, 18), BRASS, 0.046, 0.0172, 0, lv); }

// ---------- steam
const air = sheets(1); air.o.name = 'engine air'; g.add(air.o); const SPOUT = new V3(0, -0.042, 0.096).applyQuaternion(cock.quaternion).add(AT), CHIM = [-0.415, 0.748, 0], back = q => { const v = new V3(...q).applyAxisAngle(new V3(0, 1, 0), -g.rotation.y); return [v.x, v.y, v.z]; };
let sp = 0, ch = 0, pv = 0, drip = 0; function steam(dt) { const on = WIRE.eng.on && !SET.oldTouch, near = Math.hypot(P.x - g.position.x, P.z - g.position.z) < 26; if (!near) { air.o.visible = false; return; } const v = pulse(engine.o), hit = Math.max(0, v - pv); pv += (v - pv) * Math.min(1, dt * 5); const day = 0.2 + 0.8 * (1 - clamp(G.night || 0, 0, 1)); air.m.uniforms.lit.value.setRGB(0.46 * day, 0.49 * day, 0.52 * day); const w = 0.25 + 0.5 * clamp(G.wind || 0, 0, 1);
  if (on && EH.valve > 0.06 && (sp -= dt) < 0) { sp = 0.07; WK.puffs++; const k = EH.valve * (0.55 + 0.6 * Math.min(1, v)); air.add({ kind: 1, at: SPOUT.toArray(), v: [0, 0, 0], ax: [0.16 * DIR.x, -1, 0.16 * DIR.z], long: 0.20 + 0.16 * k, size: 0.10 + 0.06 * k, grow: 0.05, life: 0.22, k: 0.5 * k }); if (Math.random() < 0.45) air.add({ kind: 0, at: [SPOUT.x + DIR.x * 0.03, SPOUT.y - 0.2, SPOUT.z + DIR.z * 0.03], v: back([0.10 * w + 0.1 * DIR.x, 0.10 + 0.08 * Math.random(), 0.08 * w + 0.1 * DIR.z]), size: 0.10, grow: 0.34, life: 1.7, k: 0.26 * k }); }
  // the chimney coughs when the sound does: the harder the stroke that is heard, the thicker
  ch -= dt; if (on && hit > 0.10 && ch < 0) { ch = 0.12; WK.puffs++; const k = clamp(0.2 + hit, 0, 0.8); air.add({ kind: 0, at: CHIM.slice(), v: back([-0.10 + 0.1 * w, 0.22 + 0.2 * k, 0.08 * w]).map((q, i) => i === 0 ? q - 0.12 * k : q), size: 0.07, grow: 0.30, life: 1.5 + 0.7 * k, k: 0.30 * k }); }
  // held or jammed, it leaks where the head meets the cylinder
  drip -= dt; if (on && (EH.j || 0) > 0.6 && drip < 0) { drip = rr(0.1, 0.5); const a = rr(-0.9, 0.9); air.add({ kind: 1, at: [0.15 + 0.13 * Math.cos(a), 0.68, 0.13 * Math.sin(a)], v: [0, 0, 0], ax: [Math.cos(a), 0.25, Math.sin(a)], long: 0.16, size: 0.05, grow: 0.03, life: rr(0.12, 0.3), k: 0.35 }); }
  air.frame(dt); }

// ---------- what is left in the wheel. One end against the engine's side, the shaft out between two spokes
const TIP = new V3(-0.015, 0.265, 0.158), OUT = new V3(0.16, 0.30, 0.47).normalize();
const knockD = (w, k) => Object.assign({ mat: w.kind === 'pipe' ? 'pipe' : w.kind === 'bone' ? 'bone' : 'wood', size: clamp((w.p.size || 0.8) * 0.6, 0.3, 0.8), ring: w.kind === 'pipe' ? 0.8 : 0.3, body: 'iron', bsize: 1.6, bmix: 0.45, sid: 77 + k }, rel(engine.o.pos));
function wedge(p, t0) { const kind = kindOf(p), m = beaterModel(p), L = m.userData.L; m.quaternion.setFromUnitVectors(new V3(0, 0, 1), OUT); m.position.copy(TIP).addScaledVector(OUT, L - 0.13); g.add(m); WK.wedge = { p, kind, m, t: t0 || 0, home: m.position.clone(), q: m.quaternion.clone(), next: 0.3 }; }
function unwedge() { const w = WK.wedge; if (!w) return null; g.remove(w.m); w.m.traverse(c => { if (c.geometry) c.geometry.dispose(); }); WK.wedge = null; EH.wedge = 0; return w; }
function snap() { const w = unwedge(); if (!w) return; WK.snaps++; if (A.ready) { post({ type: 'strike', key: 'wsnap', d: knockD(w, 1), vel: 1, hard: 1 }); for (let i = 0; i < 5; i++) setTimeout(() => post({ type: 'strike', key: 'wsnap' + i, d: Object.assign(knockD(w, i + 2), { size: 0.12 + 0.1 * Math.random(), body: undefined }), vel: rr(0.15, 0.5), hard: 1 }), 12 + i * i * 14); } EH.jam = 0.35; jolt(engine.o, 0.5);
  // two short ends of it on the ground by the wheel, each of which can be picked up
  const a = g.rotation.y, half = Object.assign({}, w.p, { name: w.kind === 'bone' ? 'splintered bone' : 'snapped stick', size: Math.max(0.3, (w.p.size || 0.8) * 0.5), uid: undefined }); for (const s of [-1, 1]) { const lx = -0.12 + 0.28 * s, lz = 0.62 + 0.12 * s, x = g.position.x + lx * Math.cos(a) + lz * Math.sin(a), z = g.position.z - lx * Math.sin(a) + lz * Math.cos(a); lie(Object.assign({}, half), x, floorAt(x, z), z, a + s * 0.9, 'w' + WK.snaps + (s > 0 ? 'a' : 'b') + Date.now().toString(36)); }
  say(w.kind === 'bone' ? 'The bone goes. The wheel takes up again.' : 'The stick goes, all at once. The wheel takes up again.'); }
let ripe = false; function updateWorks(dt) {
  if (WK.lever) WK.lever.rotation.y = 0.12 - 1.5 * EH.valve + (WIRE.eng.on ? 0.012 * Math.sin(performance.now() * 0.05) * pulse(engine.o) : 0);
  const held = HIT.muted === engine.o, live = WIRE.eng.on && !SET.oldTouch, p = G.tool === 1 && BEAT.p && kindOf(BEAT.p) && bag.includes(BEAT.p) ? BEAT.p : null; if (held && live && p && !WK.wedge) { if (EH.jam > 0.72 && !ripe) { ripe = true; say('It stands, and strains. Let go, and the ' + p.name.replace(/^(an?|the) /, '') + ' stays in the wheel.', 4); } }
  else if (!held && ripe) { ripe = false; if (live && p && !WK.wedge) { bag.splice(bag.indexOf(p), 1); wedge(p); G.tool = 0; EH.wedge = 1; } }
  const w = WK.wedge; if (w) { EH.wedge = live ? 1 : 0; if (live) { w.t += dt; const u = clamp(w.t / LAST[w.kind], 0, 1), work = 0.5 + 0.5 * u; w.next -= dt;
      // the wheel tries, and knocks on it: unevenly, and more often the nearer it is to giving way
      if (w.next < 0) { w.next = rr(0.5, 1.9) * (1.15 - 0.75 * u) * (Math.random() < 0.3 ? 0.22 : 1); w.kick = rr(0.5, 1) * work; WK.knock++; const r = Math.hypot(P.x - g.position.x, P.z - g.position.z); if (A.ready && r < 30) { post({ type: 'strike', key: 'wwedge' + WK.knock % 3, d: knockD(w, WK.knock % 3), vel: 0.22 + 0.4 * w.kick, hard: 0.7 }); if (w.kind !== 'pipe' && Math.random() < 0.25 + 0.6 * u) G.creak && G.creak(engine.o, 0.25 + 0.4 * u, rr(0.25, 0.6)); } }
      w.kick = (w.kick || 0) * Math.exp(-dt * 9); EH.rock = 0.035 * w.kick; w.m.position.copy(w.home).addScaledVector(OUT, 0.004 * w.kick); w.m.quaternion.copy(w.q); w.m.rotateX(0.05 * w.kick + 0.05 * u); w.m.rotateY(0.03 * w.kick * Math.sin(w.t * 40)); if (w.t > LAST[w.kind]) snap(); } } else EH.rock = 0;
  steam(dt); }
HOOKS.key.unshift(e => { if (e.code !== 'KeyF' || e.repeat || G.panel || G.target !== engine.o || !WK.wedge) return false; const w = unwedge(); bag.push(w.p); if (WIRE.eng.on) jolt(engine.o, 0.6); if (A.ready) post({ type: 'strike', key: 'wwedge0', d: knockD(w, 0), vel: 0.4, hard: 0.6 }); if (!(G.taken && G.taken(w.p))) say('Out of the wheel: ' + w.p.name + '.'); return true; });
G.worksPrompt = () => WK.wedge ? '   [F] take the ' + WK.wedge.p.name.replace(/^(an?|the) /, '') + ' out' : G.tool === 1 && kindOf(BEAT.p) ? '   hold [LMB]: jam the wheel with it' : '   hold [LMB]: brake it';
const worksPlain = () => ({ open: EH.open, wedge: WK.wedge ? { p: WK.wedge.p, t: +WK.wedge.t.toFixed(1) } : null }), restoreWorks = s => { unwedge(); EH.open = s && s.open ? 1 : 0; if (s && s.wedge && s.wedge.p && kindOf(s.wedge.p)) wedge(s.wedge.p, +s.wedge.t || 0); };
void objs;
export { WK as WORKS, updateWorks, worksPlain, restoreWorks };
