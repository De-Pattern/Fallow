// M11: water you walk into. The mere: knee-deep, and in it things that belong a mile down. Jellyfish that light when sound reaches them, pale
// fish with lanterns and too many teeth. Water drummed with the hands (a slap, a cupped hand driven under, a scoop), and a small people of the
// water who drum on it together in parts that lock: twelve pulses, a bell line, a low part that turns the beat round, a part eight long against them.
import * as THREE from 'three';
import { rr, clamp } from '../core/util.js';
import { MERE, SITES, POND_Y, groundH } from '../world/land.js';
import { scene, mesh, sph } from '../world/gfx.js';
import { objs, addObj } from '../world/things.js';
import { A } from '../core/audio.js';
import { G, P, eye, fwd, say, rel } from './state.js';
import { postEvent } from './hands.js';
import { now, at } from './stones.js';
import { light } from './weather.js';
import { HOOKS } from './input.js';
import { loft, eye as mkEye, humanModel, figures } from './creature.js';

const V3 = THREE.Vector3, M = { told: 0, met: 0, taught: 0, hits: [], drums: 0, wadeT: 0, rip: 0, pulses: 0 };
// ---------- rings on the water
const RIP = (() => { const geo = new THREE.RingGeometry(0.92, 1, 40).rotateX(-Math.PI / 2), list = []; for (let i = 0; i < 28; i++) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xc9d6d8, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.renderOrder = 2; scene.add(m); list.push({ m, t: 1, sp: 1, a: 0 }); } return list; })();
function ripple(x, y, z, size, a) { const r = RIP[M.rip = (M.rip + 1) % RIP.length]; r.m.position.set(x, y + 0.012, z); r.t = 0; r.sp = size || 1; r.a = a || 0.5; r.m.visible = true; M.ripples = (M.ripples || 0) + 1; }
G.ripple = ripple;
// ---------- the water itself as a thing to play: a slap, a scoop, a cupped hand
const waters = [{ x: MERE.x, z: MERE.z, r: MERE.r, y: MERE.y }, { x: SITES.pond[0], z: SITES.pond[1], r: SITES.pond[2], y: POND_Y }];
const mereObj = addObj({ name: 'the mere', mat: 'earth', size: 1, pos: new V3(MERE.x, MERE.y, MERE.z), r: MERE.r * 0.78, water: 1, verbs: 's', far: MERE.r * 0.9, lookDown: 1, world: 1 }); mereObj.id = 'mere';
const drumLines = () => G.wading > 0.08 ? ['[LMB] slap', '[RMB] scoop', '[Q] a cupped hand, driven under', '[F] fill / empty a vessel'] : ['[LMB] splash', '[F] fill / empty a vessel', 'wade in: it can be drummed'];
for (const o of objs) if (o.water && (o === mereObj || o.name === 'the water')) o.field = drumLines;
// the pitch of the cupped hand goes with how steeply you look down: a deep reach is a low note
function drum(kind, vel) { if (!(G.wading > 0.08) || G.waterY === null || G.waterY === undefined) return false; const x = P.x + fwd.x * 0.55, z = P.z + fwd.z * 0.55, y = G.waterY, v = clamp(vel || 0.55 + Math.min(0.4, (G.mouseSp || 0) / 900), 0.2, 1), f = 150 - 70 * clamp(-P.pitch / 1.2, 0, 1);
  postEvent('wdrum', rel(new V3(x, y, z)), { kind, vel: v, f }); ripple(x, y, z, kind === 1 ? 1.5 : 1, 0.7); M.drums++; M.last = [kind, f]; M.hits.push({ t: now(), kind }); if (M.hits.length > 48) M.hits.shift(); G.clapT = performance.now(); return true; }
HOOKS.mouse.push(b => { const o = G.target; if (b === 0 && o && o.id && /^(jel|lfish)/.test(o.id)) { o.hitT = performance.now() / 1000; const j = JEL.find(q => q.o === o); if (j) j.flash = 1; } return false; });
HOOKS.mouse.push(b => (G.target && G.target.water && G.wading > 0.08 && !G.photo) ? drum(b === 0 ? 0 : 2) : false);
HOOKS.key.push(e => (e.code === 'KeyQ' && G.target && G.target.water && G.wading > 0.08) ? drum(1) : false);
// ---------- jellyfish
const jelMat = () => new THREE.MeshStandardMaterial({ color: 0xb9d2dc, transparent: true, opacity: 0.42, roughness: 0.15, metalness: 0, emissive: 0x4f9fb8, emissiveIntensity: 0.15, side: THREE.DoubleSide, depthWrite: false });
const JEL = []; for (let i = 0; i < 9; i++) { const g = new THREE.Group(), r = rr(0.07, 0.15), mat = jelMat(), bell = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8, 0, 6.2832, 0, Math.PI * 0.55), mat); g.add(bell); const inner = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 10, 6, 0, 6.2832, 0, Math.PI * 0.5), new THREE.MeshBasicMaterial({ color: 0xe9c6d8, transparent: true, opacity: 0.35, depthWrite: false })); inner.position.y = r * 0.1; g.add(inner);
  const ten = []; for (let k = 0; k < 9; k++) { const a = k / 9 * 6.2832, L = r * rr(1.6, 3.6), t = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0006, L, 3), new THREE.MeshBasicMaterial({ color: 0xcfe2ea, transparent: true, opacity: 0.5, depthWrite: false })); t.position.set(Math.cos(a) * r * 0.72, -L / 2, Math.sin(a) * r * 0.72); g.add(t); ten.push(t); }
  const a = rr(0, 6.28), d = Math.sqrt(Math.random()) * MERE.r * 0.6, x = MERE.x + Math.cos(a) * d, z = MERE.z + Math.sin(a) * d; g.position.set(x, MERE.y - 0.08, z); g.renderOrder = 3; scene.add(g);
  const o = addObj({ name: 'jellyfish', mat: 'bladder', size: 0.3 + r, pos: g.position, r: 0.3, verbs: 's', dyn: 1, far: 2.6, lookDown: 1, d: { ring: 0.4 } }); o.id = 'jel' + i;
  JEL.push({ g, bell, mat, ten, r, x, z, ph: rr(0, 6), rate: rr(0.5, 0.9), hx: rr(-1, 1), hz: rr(-1, 1), glow: 0, o, sink: 0, f: rr(520, 1300), last: 0 }); }
// ---------- the fish with lanterns
const pale = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.05 }), lampMat = () => new THREE.MeshStandardMaterial({ color: 0xdff3ea, emissive: 0x9fe8c8, emissiveIntensity: 1.6, roughness: 0.3 }), tooth = new THREE.MeshStandardMaterial({ color: 0xe8e4d6, roughness: 0.3 });
const FISH = []; for (let i = 0; i < 5; i++) { const g = new THREE.Group(), s = rr(0.8, 1.25);
  g.add(new THREE.Mesh(loft([[-0.16, 0, 0, 0.002, 0.03], [-0.13, 0, 0, 0.012, 0.006], [-0.07, 0.004, 0, 0.03, 0.018], [0, 0.006, 0, 0.055, 0.04], [0.05, 0.004, 0, 0.06, 0.046], [0.085, -0.002, 0, 0.05, 0.04], [0.1, -0.006, 0, 0.02, 0.03]], 0x9d978a, 0xcbc6ba, 10), pale));
  const jaw = new THREE.Mesh(loft([[0.03, -0.03, 0, 0.01, 0.03], [0.07, -0.04, 0, 0.014, 0.036], [0.11, -0.03, 0, 0.008, 0.026], [0.118, -0.024, 0, 0.002, 0.006]], 0xb7b1a4, 0xcbc6ba, 8), pale); g.add(jaw);
  for (let k = 0; k < 11; k++) { const a = (k / 10 - 0.5) * 1.9, up = k % 2, t = new THREE.Mesh(new THREE.ConeGeometry(0.0028, 0.016 + (k % 3) * 0.006, 4), tooth); t.position.set(0.1 * Math.cos(a) + 0.008, up ? -0.012 : -0.02, 0.032 * Math.sin(a)); if (up) t.rotation.z = Math.PI; g.add(t); }
  for (const sd of [-1, 1]) mkEye(g, 0.07, 0.022, 0.036 * sd, 0.0075, 0xc8ccc6, 'never', 0.28);
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.002, 0.09, 4), pale); stalk.position.set(0.085, 0.07, 0); stalk.rotation.z = -0.75; g.add(stalk); const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), lampMat()); lamp.position.set(0.118, 0.1, 0); g.add(lamp);
  const fin = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.05), new THREE.MeshStandardMaterial({ color: 0xa9a396, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); fin.position.set(-0.16, 0, 0); g.add(fin); g.scale.setScalar(s);
  const a = rr(0, 6.28), d = Math.sqrt(Math.random()) * MERE.r * 0.55, x = MERE.x + Math.cos(a) * d, z = MERE.z + Math.sin(a) * d; g.position.set(x, MERE.y - 0.22, z); scene.add(g);
  const o = addObj({ name: 'lantern fish', mat: 'horn', size: 0.3, pos: g.position, r: 0.28, verbs: 's', dyn: 1, far: 2.4, lookDown: 1 }); o.id = 'lfish' + i; FISH.push({ g, lamp, jaw, fin, x, z, yaw: rr(0, 6), tx: x, tz: z, t: rr(0, 5), o, call: rr(4, 20), dart: 0 }); }
// ---------- the drummers
const skinMat = new THREE.MeshStandardMaterial({ color: 0x3b4743, roughness: 0.32, metalness: 0.05 }), PULSE = 0.165, CYCLE = 12;
const PARTS = [{ kind: 0, f: 0, vel: 0.5, pat: [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1], name: 'the bell line' }, { kind: 1, f: 92, vel: 0.9, pat: [1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0], name: 'the low part' }, { kind: 2, f: 120, vel: 0.6, pat: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1], name: 'the scoop' }, { kind: 0, f: 0, vel: 0.36, pat: [1, 0, 0, 1, 0, 1, 0, 0], name: 'eight against the twelve' }];
const DA = 2.2, DR0 = MERE.r * 0.46, DRUM = PARTS.map((p, i) => { const a = DA + (i - 1.5) * 0.24, x = MERE.x + Math.cos(a) * DR0, z = MERE.z + Math.sin(a) * DR0, g = new THREE.Group(), inner = new THREE.Group(); g.add(inner); const J = humanModel(inner, skinMat, { tall: 0.6 + (i % 2) * 0.05, lean: 0.16, arm: 0.5, head: [0.08 * (i - 1.5), 0] }); figures.push(J);
  // what is not a person about them: the head is too big for the body, the eyes are a fish's, and there is a frill at the throat
  J.head.scale.setScalar(1.28); for (const s of [-1, 1]) { mkEye(J.head, 0.07, 0.12, 0.062 * s, 0.03, 0x0b0908, 'film', 0.5); const fr = new THREE.Mesh(sph(0.05, 8, 5).scale(0.3, 1, 1.5), skinMat); fr.position.set(-0.01, 0.02, 0.07 * s); fr.rotation.x = 0.5 * s; J.head.add(fr); }
  g.position.set(x, groundH(x, z) - 0.02, z); g.rotation.y = Math.atan2(-(MERE.z - z), MERE.x - x); scene.add(g); J.arms.forEach(a2 => { a2.rotation.x *= 1; a2.userData.z0 = 0.5; });
  return { g, J, x, z, y0: g.position.y, part: Object.assign({}, p, { pat: p.pat.slice() }), hit: -9, side: 0, down: 0, pos: new V3(x, MERE.y, z) }; });
const D = { on: false, next: 0, n: 0, startle: 0, sunk: 0, heard: 0 };
function schedule(t) { const tn = now(); if (!D.on) { D.next = 0; return; } if (!D.next || D.next < tn - 0.5) { D.next = tn + 0.25; } while (D.next < tn + 0.22) { const n = D.n; DRUM.forEach((dm, i) => { const p = dm.part; if (!p.pat[n % p.pat.length]) return; const acc = n % (i === 3 ? 8 : 12) === 0 ? 1.15 : 1, r = rel(dm.pos), hum = (Math.random() - 0.5) * 0.008;
      at(D.next + hum, Object.assign({ type: 'event', ev: 'wdrum', kind: p.kind, vel: p.vel * acc * rr(0.88, 1.06), f: p.f || 110, pan: r.pan, dist: r.dist, p: r.p })); dm.hits = dm.hits || []; dm.hits.push(D.next + hum); }); D.next += PULSE; D.n++; M.pulses++; } void t; }
// what you play to them (near, and facing them): your blows are laid on their grid, and one of them takes it up as its part
function listen() { const tn = now(), mine = M.hits.filter(h => tn - h.t < PULSE * CYCLE * 2); if (mine.length < 4 || !D.on || D.startle > 0) return; { const dx = DRUM[1].x - P.x, dz = DRUM[1].z - P.z, d = Math.hypot(dx, dz); if (d > 15 || (dx * fwd.x + dz * fwd.z) / (d || 1) < 0.35) return; } if (tn - mine[mine.length - 1].t < 0.9 || M.taughtAt === mine[mine.length - 1].t) return; const pat = new Array(CYCLE).fill(0), t0 = D.next - D.n * PULSE; for (const h of mine) { const k = Math.round((h.t - t0) / PULSE); pat[((k % CYCLE) + CYCLE) % CYCLE] = 1; }
  const n = pat.reduce((a, b) => a + b, 0); if (n < 3 || n > 9) return; M.taughtAt = mine[mine.length - 1].t; const dm = DRUM[3]; dm.part.pat = pat; dm.part.kind = mine[mine.length - 1].kind; dm.part.name = 'what you played'; dm.part.vel = 0.6; M.taught++; say('One of them has taken up what you played.', 5); }
function updateMere(dt, t) { const dC = Math.hypot(P.x - MERE.x, P.z - MERE.z), near = dC < 120, night = light.night || 0; if (near !== M.see) { M.see = near; for (const j of JEL) j.g.visible = near; for (const f of FISH) f.g.visible = near; for (const d of DRUM) d.g.visible = near; }
  for (const r of RIP) { if (!r.m.visible) continue; r.t += dt / 1.6; if (r.t >= 1) { r.m.visible = false; continue; } const s = (0.08 + r.t * 0.9) * r.sp; r.m.scale.set(s, 1, s); r.m.material.opacity = r.a * (1 - r.t) * (1 - r.t); }
  // wading: rings from the legs, and the sound of it
  if (G.wading > 0.05 && G.waterY !== null && P.speed > 0.3) { M.wadeT -= dt * (0.6 + P.speed * 0.3); if (M.wadeT < 0) { M.wadeT = 0.5; ripple(P.x, G.waterY, P.z, 0.9, 0.45); postEvent('wdrum', { pan: 0, dist: 0.6 }, { kind: 3, vel: clamp(0.3 + P.speed * 0.08, 0.3, 0.9) }); M.wades = (M.wades || 0) + 1; } }
  if (!near) return; const pk = A.viz ? A.viz.pk || 0 : 0;
  if (!M.told && dC < MERE.r * 1.15) { M.told = 1; say('Standing water, clear to the bottom. Things are alight in it.', 5); }
  for (const j of JEL) { j.ph += dt * j.rate * 2.4; const c = Math.sin(j.ph), beat = Math.max(0, c); j.bell.scale.set(1 - 0.16 * beat, 1 + 0.3 * beat, 1 - 0.16 * beat); for (const tn of j.ten) tn.rotation.x = 0.15 * Math.sin(j.ph - 1 + tn.position.x * 40); j.hx += rr(-1, 1) * dt * 0.3; j.hz += rr(-1, 1) * dt * 0.3; const hl = Math.hypot(j.hx, j.hz) || 1; j.hx /= hl; j.hz /= hl;
    j.x += j.hx * dt * (0.02 + 0.07 * beat); j.z += j.hz * dt * (0.02 + 0.07 * beat); const dd = Math.hypot(j.x - MERE.x, j.z - MERE.z); if (dd > MERE.r * 0.66) { j.hx = (MERE.x - j.x) / dd; j.hz = (MERE.z - j.z) / dd; }
    const dp = Math.hypot(j.x - P.x, j.z - P.z), want = clamp(pk * 5, 0, 1) * clamp(1.4 - dp / 22, 0, 1); j.glow += (Math.max(want, j.flash || 0) - j.glow) * Math.min(1, dt * (want > j.glow ? 9 : 0.7)); j.flash = Math.max(0, (j.flash || 0) - dt * 0.6); j.mat.emissiveIntensity = 0.12 + 0.1 * night + 2.6 * j.glow; j.mat.opacity = 0.4 + 0.3 * j.glow;
    j.sink += ((j.o.hitT && t - j.o.hitT < 3 ? 0.3 : 0) - j.sink) * Math.min(1, dt * 2); j.g.position.set(j.x, MERE.y - 0.07 - j.r * 0.4 - j.sink + 0.02 * c, j.z);
    if (c > 0.98 && t - j.last > 1.5 && dp < 14) { j.last = t; postEvent('drip', rel(j.g.position), { f: j.f * (1 + 0.5 * j.glow), vel: 0.035 + 0.05 * j.glow }); if (dp < 6) ripple(j.x, MERE.y, j.z, 0.35, 0.25); } }
  for (const f of FISH) { f.t -= dt; const dp = Math.hypot(f.x - P.x, f.z - P.z); if (f.t < 0) { f.t = rr(3, 9); const last = M.hits[M.hits.length - 1], drawn = last && now() - last.t < 6 && dC < MERE.r; f.drawn = drawn; if (drawn) { f.tx = P.x + fwd.x * 0.9 + rr(-0.8, 0.8); f.tz = P.z + fwd.z * 0.9 + rr(-0.8, 0.8); } else { const a = rr(0, 6.28), d = Math.sqrt(Math.random()) * MERE.r * 0.6; f.tx = MERE.x + Math.cos(a) * d; f.tz = MERE.z + Math.sin(a) * d; } }
    if (f.o.hitT && t - f.o.hitT < 0.4 && f.dart <= 0) { f.dart = 1.2; f.tx = f.x + (f.x - P.x) * 3; f.tz = f.z + (f.z - P.z) * 3; f.t = 4; } f.dart = Math.max(0, f.dart - dt);
    const dx = f.tx - f.x, dz = f.tz - f.z, dl = Math.hypot(dx, dz); if (dl > 0.05) { const want = Math.atan2(-dz, dx); let e = want - f.yaw; e -= Math.round(e / 6.2832) * 6.2832; f.yaw += clamp(e, -dt * 2.5, dt * 2.5); const sp = (f.dart > 0 ? 1.6 : f.drawn ? 0.5 : 0.16) * clamp(dl, 0.2, 1); f.x += Math.cos(f.yaw) * sp * dt; f.z -= Math.sin(f.yaw) * sp * dt; }
    const dd = Math.hypot(f.x - MERE.x, f.z - MERE.z); if (dd > MERE.r * 0.68) { f.x = MERE.x + (f.x - MERE.x) / dd * MERE.r * 0.68; f.z = MERE.z + (f.z - MERE.z) / dd * MERE.r * 0.68; }
    f.g.position.set(f.x, Math.max(groundH(f.x, f.z) + 0.07, MERE.y - 0.2 + 0.03 * Math.sin(t * 0.7 + f.x)), f.z); f.g.rotation.y = f.yaw; f.fin.rotation.y = 0.5 * Math.sin(t * (f.dart > 0 ? 22 : 5) + f.x); f.jaw.rotation.z = -0.1 - 0.12 * Math.max(0, Math.sin(t * 0.6 + f.z)); f.lamp.material.emissiveIntensity = 1.1 + 1.2 * Math.sin(t * 1.7 + f.x * 3) * Math.sin(t * 0.31 + f.z) + 2 * clamp(pk * 4, 0, 1);
    f.call -= dt; if (f.call < 0 && dp < 18) { f.call = rr(9, 26); const r = rel(f.g.position); A.ac && postEvent('wdrum', r, { kind: 1, vel: 0.18, f: rr(52, 70) }); ripple(f.x, MERE.y, f.z, 0.3, 0.2); } }
  // the drummers: they play while nothing comes at them
  const dD = Math.hypot(P.x - DRUM[1].x, P.z - DRUM[1].z); if (dD < 4 || (dD < 10 && P.speed > 5)) { if (D.startle <= 0 && D.on) say('They stop, all at once, and go down to the eyes.', 5); D.startle = 16; } else if (D.startle > 0 && (dD > 6 || P.speed < 0.2)) D.startle -= dt;
  const play = dC < 95 && D.startle <= 0 && G.started; if (play && !D.on) { D.on = true; D.next = 0; D.n = 0; } else if (!play && D.on) D.on = false; if (D.on && !M.met && dC < 62) { M.met = 1; say('Drumming, on water. More than one pair of hands.', 5); }
  schedule(t); listen(); D.sunk += ((D.startle > 0 ? 1 : 0) - D.sunk) * Math.min(1, dt * 2.2); const tn = now();
  for (const dm of DRUM) { while (dm.hits && dm.hits.length && dm.hits[0] <= tn) { dm.hits.shift(); dm.hit = t; dm.side ^= 1; ripple(dm.x + Math.cos(dm.g.rotation.y) * 0.3, MERE.y, dm.z - Math.sin(dm.g.rotation.y) * 0.3, dm.part.kind === 1 ? 1.2 : 0.7, 0.5); D.heard++; }
    const k = clamp(1 - (t - dm.hit) / 0.16, 0, 1); dm.J.arms.forEach((a, i) => { const mine = i === dm.side ? k : 0; a.rotation.z = 0.5 + 0.75 * mine; }); dm.J.a0 = dm.J.arms.map(a => a.rotation.z); dm.g.position.y = dm.y0 - 0.42 * D.sunk; dm.g.rotation.x = 0; }
  void eye; }
const merePlain = () => ({ told: M.told, met: M.met, taught: M.taught, pat: DRUM[3].part.pat, kind: DRUM[3].part.kind }), restoreMere = s => { if (!s) return; M.told = s.told; M.met = s.met; M.taught = s.taught || 0; if (s.pat) { DRUM[3].part.pat = s.pat; DRUM[3].part.kind = s.kind || 0; } };

export { M as MEREST, D as DRUMS, DRUM, JEL, FISH, PARTS, PULSE, waters, drum, ripple, updateMere, merePlain, restoreMere };
