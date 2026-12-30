// M6: what else hands can do to things (roll, drag, shake, squeak, crumple, crush), what E does at the new places,
// and what those places do by themselves: drips, tones the wind draws from edges and wires, the hum when the power is back,
// rails that carry a blow, a train that is heard on them and never comes, a tunnel that gives your sound back slow,
// branches coming down in a storm, a thaw that drips in tune.
import { SET } from './settings.js';
import * as THREE from 'three';
import { rr, clamp } from '../core/util.js';
import { groundH, SITES } from '../world/land.js';
import { scene, MAT3, mesh, cyl } from '../world/gfx.js';
import { objs, colliders, eaves, addObj, removeObj, part } from '../world/things.js';
import { U } from '../world/uniforms.js';
import { DRIPS, AMB, PLACE, RAILS } from '../world/places.js';
import { post, A } from '../core/audio.js';
import { G, P, keys, eye, fwd, say, rel, touched } from './state.js';
import { sd, touch, postEvent } from './hands.js';
import { wx, wt } from './weather.js';
import { floorAt, zoneAt } from './recorder.js';
import { now, at, LEAD } from './stones.js';

const near = (p, d) => Math.hypot(p[0] - eye.x, p[2] - eye.z) < d, here = o => objs.indexOf(o) >= 0, V = new THREE.Vector3();
const stopSus = (key, kind) => post({ type: 'sus', key, d: { mat: 'wood' }, kind, amt: 0 });
const burst = (o, n, sec, mat, size, vel) => { const t0 = now() + LEAD; for (let i = 0; i < n; i++) at(t0 + sec * (i / n) * rr(0.8, 1.2), { type: 'strike', key: o.id + 'k' + (i % 4), d: { mat, size: size * rr(0.75, 1.3), p: [o.pos.x + rr(-0.3, 0.3), o.pos.y + rr(-0.2, 0.2), o.pos.z + rr(-0.3, 0.3)] }, vel: (vel || 0.6) * rr(0.3, 1) * (1 - 0.5 * i / n), hard: rr(0.5, 0.9) }); touch(o.id + 'k0', o); };

// ---------- rolling: a push sends it off; it slows on the flat, gathers on a slope, knocks on what it meets
const rolling = [];
function roll(o) { if (!o.mesh || rolling.some(r => r.o === o)) return; const l = Math.hypot(fwd.x, fwd.z) || 1, v = 3.4 / Math.sqrt(Math.max(0.3, o.size)); rolling.push({ o, vx: fwd.x / l * v, vz: fwd.z / l * v, off: o.pos.y - floorAt(o.pos.x, o.pos.z), rad: Math.max(0.08, Math.min(0.5, o.size * 0.25)) }); A.hark(o.name); postEvent('step', rel(o.pos), { ground: P.ground, vel: 0.5 }); }
function runRolls(dt) { for (let i = rolling.length - 1; i >= 0; i--) { const r = rolling[i], o = r.o, p = o.pos; let sp = Math.hypot(r.vx, r.vz); const gx = (floorAt(p.x + 0.4, p.z) - floorAt(p.x - 0.4, p.z)) / 0.8, gz = (floorAt(p.x, p.z + 0.4) - floorAt(p.x, p.z - 0.4)) / 0.8;
    r.vx -= clamp(gx, -1, 1) * 5 * dt; r.vz -= clamp(gz, -1, 1) * 5 * dt; const fr = Math.exp(-dt * 0.55), dr = 0.5 * dt / Math.max(sp, 0.05); r.vx *= fr * Math.max(0, 1 - dr); r.vz *= fr * Math.max(0, 1 - dr); sp = Math.hypot(r.vx, r.vz);
    let nx = p.x + r.vx * dt, nz = p.z + r.vz * dt, hit = false; if (!G.inWoods && !G.below) for (const c of colliders) { if (c.r ? Math.hypot(nx - c.x, nz - c.z) < c.r + r.rad : nx > c.x0 - r.rad && nx < c.x1 + r.rad && nz > c.z0 - r.rad && nz < c.z1 + r.rad) { hit = true; break; } }
    if (hit) { post({ type: 'strike', key: o.id, d: sd(o), vel: clamp(sp / 4, 0.1, 1), hard: 0.6 }); touch(o.id, o); r.vx *= -0.35; r.vz *= -0.35; nx = p.x; nz = p.z; sp *= 0.35; }
    const dy = floorAt(nx, nz) + r.off - p.y; o.mesh.position.x += nx - p.x; o.mesh.position.z += nz - p.z; o.mesh.position.y += dy; p.set(nx, p.y + dy, nz); if (sp > 0.02) o.mesh.rotateOnWorldAxis(V.set(r.vz / sp, 0, -r.vx / sp), sp * dt / r.rad);
    if (sp < 0.12) { stopSus(o.id + 'o', 6); rolling.splice(i, 1); continue; } post({ type: 'sus', key: o.id + 'o', d: sd(o), kind: 6, amt: clamp(sp / 4.5, 0.05, 1) }); touch(o.id + 'o', o); } }

// ---------- Q and U: shake or roll; crumple or crush
function actKey(e) { const o = G.target; if (!o || o.inst || (e.code !== 'KeyQ' && e.code !== 'KeyU')) return false; const v = o.verbs;
  if (e.code === 'KeyQ') { if (v.includes('k')) { A.hark(o.name); const s = o.shake || { mat: o.mat, size: o.size * 0.3, n: 8 }; burst(o, s.n, 0.7, s.mat, s.size, 0.7); post({ type: 'strike', key: o.id, d: sd(o), vel: 0.3, hard: 0.3 }); touch(o.id, o); } else if (v.includes('o')) roll(o); else say('It will not roll or shake.'); return true; }
  if (!v.includes('c')) { say('Nothing in it to crumple.'); return true; } A.hark(o.name); const r = rel(o.pos); if (o.crush && !o.crushed) { o.crushed = 1; postEvent('crush', r, { mat: o.mat }); if (o.mesh) { o.mesh.scale.y *= 0.35; o.mesh.position.y -= 0.06 * o.size; } o.d.size *= 0.75; o.name = 'crushed ' + o.name; if (o.take) { o.take = Object.assign({}, o.take, { name: 'crushed ' + o.take.name, size: o.take.size * 0.75 }); if (o.take.role === 'vessel') o.take.role = 'plate'; } } else postEvent('crumple', r, { mat: o.mat }); touch('ev', o); return true; }
// what holding the right button does on things that squeak or drag; null means the ordinary scrape or bow
// inside the tank the whole wall is there to be struck: the plate you look at is wherever the look meets the steel. Each quarter has its own pitch, and it rises a little up the wall
function tankLook(eye, look) { if (!G.aloft) { const o = PLACE.tankUp, d = Math.hypot(o.pos.x - eye.x, o.pos.z - eye.z); if (d < 4) o.pos.y = clamp(eye.y + look.y / Math.max(0.2, Math.hypot(look.x, look.z)) * d, o.foot + 0.4, o.foot + 7.6); return; } const [cx, cz, R, ty, Hh] = PLACE.tank, r = R - 0.05, ex = eye.x - cx, ez = eye.z - cz, a = look.x * look.x + look.z * look.z; if (a < 1e-4) return; const b = ex * look.x + ez * look.z, c = ex * ex + ez * ez - r * r, q = b * b - a * c; if (q < 0) return; const t = (-b + Math.sqrt(q)) / a, y = eye.y + look.y * t; if (t < 0 || y < ty + 0.15 || y > ty + Hh) return;
  const x = ex + look.x * t, z = ez + look.z * t, i = ((Math.round((Math.atan2(z, x) - 0.4) / 1.5708) % 4) + 4) % 4, o = PLACE.tankWalls[i]; o.pos.set(cx + x, y, cz + z); o.far = 6; o.d.tune = o.home * (1 + 0.09 * ((y - ty) / Hh - 0.4)); }
// the tower's ladder: beside it, outside or in, E climbs whichever way you look, unless what you look at has a use of its own for E
const tankOut = () => { const t = G.target; if (t && (t.use || t.speaker || t.deck || t.table || t.bench || t.studio || t.sleep || t.inst || t.field)) return null; if (G.aloft) return PLACE.tankOut; const o = PLACE.tankUp; return Math.hypot(o.pos.x - P.x, o.pos.z - P.z) < 3.2 && Math.abs(P.y - o.foot) < 2.5 ? o : null; };
let lpx = 0, lpz = 0, dpx = 0, dpz = 0;
function susKind(o) { const v = o.verbs; if (v.includes('d') && P.speed > 0.4) { if (o.loose && o.mesh) { o.mesh.position.x += dpx; o.mesh.position.z += dpz; o.pos.x += dpx; o.pos.z += dpz; } return { kind: 7, amt: clamp(P.speed / 3.3, 0.2, 1) * 0.9 }; } if (v.includes('q') && (!v.includes('r') || keys.ShiftLeft)) return { kind: 8, amt: clamp(0.25 + G.mouseSp * 0.012, 0.2, 1) }; return null; }
function actPrompt(o) { const v = o.verbs, a = []; if (o.use) a.push('[E] ' + o.useName); if (v.includes('k')) a.push('[Q] shake'); else if (v.includes('o')) a.push('[Q] roll'); if (v.includes('c')) a.push(o.crush && !o.crushed ? '[U] crush' : '[U] crumple'); if (v.includes('q')) a.push(v.includes('r') ? '[Shift + hold RMB] squeak' : '[hold RMB] squeak'); if (v.includes('d')) a.push('[hold RMB and walk] drag'); return a; }

// ---------- E at the new places
const organ = { p: 0 }, creak = (o, amt, sec) => { post({ type: 'sus', key: o.id + 'q', d: sd(o), kind: 8, amt }); setTimeout(() => stopSus(o.id + 'q', 8), sec * 1000); touch(o.id + 'q', o); }; G.creak = creak;
function useObj(o) { if (o && typeof o.use === 'function' && G.tacUsed) G.tacUsed(o); if (typeof o.use === 'function') return o.use(o); A.hark(o.name); const r = rel(o.pos);
  if (o.use === 'towerUp') { const [cx, cz] = PLACE.tank; G.aloft = true; P.x = cx; P.z = cz + 1.2; P.y = -50; P.yaw = 0; burst(o, 7, 1.6, 'pipe', 1.2, 0.5); say('Up the ladder and in through the hatch. Your own breath comes back off the steel.  The ladder is behind you: [E] climbs out.', 7); }
  else if (o.use === 'towerDown') { const [cx, cz, R] = PLACE.tank; G.aloft = false; P.x = cx; P.z = cz + R + 1.2; P.y = -50; burst(o, 7, 1.6, 'pipe', 1.2, 0.5); say('Down again.'); }
  else if (o.use === 'bellows') { organ.p = Math.min(1, organ.p + 0.4); organ.o = o; creak(o, 0.35, 0.5); postEvent('pour', r, { f: 140 }); if (organ.p < 0.45) say('The bellows take a breath. Pump again.'); else say('Wind in the chest. Three pipes whose keys have stuck begin to speak.'); }
  else if (o.use === 'lever') { G.points = !G.points; creak(o, 0.8, 0.45); setTimeout(() => { post({ type: 'strike', key: o.id, d: sd(o), vel: 1, hard: 0.9 }); for (const q of RAILS) q.d.tune = (q.d.tune || 1) * (G.points ? 1.12 : 1 / 1.12); }, 480); say(G.points ? 'The points go over. The rails sit differently.' : 'The points go back.'); }
  else if (o.use === 'relay') { postEvent('relay', r); if (G.power > 0) { setTimeout(() => postEvent('relay', r), 350); post({ type: 'sus', key: o.id + 'z', d: sd(o), kind: 10, amt: 0.6 }); setTimeout(() => stopSus(o.id + 'z', 10), 3500); touch(o.id + 'z', o); const m = SITES.mast; setTimeout(() => post({ type: 'ringback', p: [m[0], m[3] + 18, m[1]], sec: 4, rate: 1, lp: 2600, g: 0.9 }), 900); say('Valves warm. What the recorder last heard goes up the mast and comes back down the wires.', 5); } else say('The switches click. Nothing behind them: no power.'); }
  else if (o.use === 'motor' && o.heart && !SET.oldTouch) { creak(o, 0.22, 0.9); touch(o.id + 'o', o); }
  else if (o.use === 'motor') { post({ type: 'sus', key: o.id + 'o', d: Object.assign(sd(o), { mat: 'drum', size: 1.1 }), kind: 6, amt: 0.7 }); setTimeout(() => stopSus(o.id + 'o', 6), 1600); creak(o, 0.3, 0.9); touch(o.id + 'o', o); }
  else if (o.use === 'switch') { postEvent('relay', r); if (G.power > 0) { G.power = 0; postEvent('spark', { p: PLACE.sw }); G.flash = 0.35; say('The arc jumps the gap and the yard goes dark.'); } else if (G.powerLeft > 0) { G.power = G.powerLeft; postEvent('spark', { p: PLACE.sw }); say('It takes. The transformer shudders and begins to hum.'); } else say('Nothing. The line is dead.'); } }

// ---------- what the places do by themselves
// a blow on a rail goes down the line in the steel, far faster than through the air, and every length of it answers a little
G.railHit = (o, vel) => { const t0 = now() + LEAD; for (const r of RAILS) { if (r === o) continue; const d = Math.abs(r.pos.x - o.pos.x); at(t0 + d / 5000, { type: 'strike', key: r.id, d: sd(r), vel: vel * Math.exp(-d / 70), hard: 0.8 }); } };
const POWER = 300; let ptod = -1, nights = 0;
function powerOn(sec) { G.power = G.powerLeft = sec || POWER; if (near(PLACE.sub, 90)) { postEvent('relay', { p: PLACE.sw }); say('Somewhere a relay drops in. The substation has begun to hum.', 5); } }
let slowT = 0, lastHeard = 0, answered = 0, trickT = 0, sparkT = 5, thawT = 0, hadSnow = 0, stormT = 20, fallen = 0; const edgeOn = new Map(), humOn = new Map(), train = { t: -1, next: rr(150, 320), ck: 0, far: 0 }, PENT = [1, 1.125, 1.25, 1.5, 1.6875];
function pickNear(test, n, far) { const a = []; for (const o of objs) if (test(o)) { const d = Math.hypot(o.pos.x - eye.x, o.pos.y - eye.y, o.pos.z - eye.z); if (d < far) a.push([d, o]); } a.sort((x, y) => x[0] - y[0]); return a.slice(0, n).map(x => x[1]); }
function keepSet(on, list, suffix, kind, mk) { const want = new Set(list); for (const [o] of on) if (!want.has(o)) { stopSus(o.id + suffix, kind); on.delete(o); } for (const o of list) { const [d, amt] = mk(o); if (amt > 0.01) { post({ type: 'sus', key: o.id + suffix, d, kind, amt }); on.set(o, 1); touch(o.id + suffix, o); } else if (on.has(o)) { stopSus(o.id + suffix, kind); on.delete(o); } } }
function startTrain() { const r = SITES.rail; train.t = 0; train.ck = 0; train.far = eye.x > r[0] ? -1 : 1; if (near([r[0], 0, r[1]], 70)) say('The rails have begun to sing.', 4); }
function runTrain(dt) { const T = train; if (T.t < 0) { T.next -= dt; if (T.next < 0) { T.next = rr(260, 520); if (near([SITES.rail[0], 0, SITES.rail[1]], 230)) startTrain(); } return; } T.t += dt; const dur = 44, k = T.t / dur, lvl = Math.pow(Math.sin(Math.PI * Math.min(1, k)), 1.5), rs = T.far > 0 ? RAILS : RAILS.slice().reverse();
  if (k >= 1) { for (const r of RAILS) stopSus(r.id + 't', 2); T.t = -1; return; } T.ck -= dt; if (T.ck < 0) { T.ck = 0.86 - 0.42 * lvl; const o = rs[Math.min(4, Math.floor(k * 6))], t0 = now() + LEAD, d = Object.assign(sd(o), { size: 1.4, ring: 0.5 }); for (let i = 0; i < 2; i++) at(t0 + i * 0.13, { type: 'strike', key: o.id + 'j' + i, d, vel: 0.25 + 0.75 * lvl, hard: 0.75 }); touch(o.id + 'j0', o); }
  for (let i = 0; i < 3; i++) { const o = rs[i + 1]; post({ type: 'sus', key: o.id + 't', d: sd(o), kind: 2, amt: lvl * (0.55 - i * 0.12) }); touch(o.id + 't', o); } }
function fall() { const a = rr(0, 6.283), d = rr(8, 22), x = eye.x + Math.cos(a) * d, z = eye.z + Math.sin(a) * d, y = groundH(x, z), p = [x, y + 0.3, z], g = PLACE.green, t0 = now() + LEAD; if (zoneAt(x, z)) return;
  if (near([g[0], 0, g[1] - 10], 45) && Math.random() < 0.5) { const pane = objs.find(o => o.name === 'pane of glass' && Math.hypot(o.pos.x - g[0], o.pos.z - g[1]) < 25); if (pane) { const q = [pane.pos.x, pane.pos.y, pane.pos.z]; post({ type: 'strike', key: pane.id, d: sd(pane), vel: 1, hard: 1 }); for (let i = 0; i < 9; i++) at(t0 + 0.05 + i * rr(0.03, 0.09), { type: 'strike', key: 'shard' + (i % 4), d: { mat: 'glass', size: rr(0.12, 0.4), ring: 0.5, p: [q[0] + rr(-0.5, 0.5), q[1] - 1, q[2] + rr(-0.5, 0.5)] }, vel: rr(0.2, 0.7), hard: 0.95 }); touch(pane.id, pane); removeObj(pane); say('Glass goes, over at the greenhouse.'); return; } }
  at(t0, { type: 'event', ev: 'tear', p }); at(t0 + 0.5, { type: 'strike', key: 'fall', d: { mat: 'wood', size: rr(1.6, 3), body: 'earth', bsize: 3, p }, vel: 1, hard: 0.5 }); at(t0 + 0.55, { type: 'event', ev: 'crumple', mat: 'leaves', p });
  if (fallen < 12) { fallen++; const l = rr(1, 1.8), m = mesh(cyl(0.03, 0.05, l, 6), MAT3.bark, x, y + 0.06, z); m.rotation.set(1.571, 0, rr(0, 3)); addObj({ name: 'fallen branch', mat: 'wood', size: l, mesh: m, verbs: 'srd', loose: 1, lookDown: 1, dyn: 1, vanish: 1, take: part('branch', 'wood', l, 'bar', { stick: 1 }) }); } if (d < 15) say('Something comes down in the wind.'); }

let fireT = 0, fireOn = false; const firePos = new THREE.Vector3(SITES.camp[0], SITES.camp[3] + 0.3, SITES.camp[1]);
function updateActs(dt, t) { dpx = P.x - lpx; dpz = P.z - lpz; lpx = P.x; lpz = P.z; if (Math.hypot(dpx, dpz) > 2) dpx = dpz = 0; runRolls(dt);
  // rain on the fire
  fireT -= dt; if (fireT < 0) { fireT = 0.25; const c = SITES.camp, sz = Math.hypot(P.x - c[0], P.z - c[1]) < 45 && !G.aloft ? clamp(wx.rain * 0.6, 0, 0.5) : 0; if (sz > 0.02 || fireOn) { post({ type: 'sus', key: 'firesz', d: Object.assign({ mat: 'wood', size: 0.5, ring: 0.3 }, rel(firePos)), kind: 10, amt: sz > 0.02 ? sz : 0 }); fireOn = sz > 0.02; } }
  if (G.aloft) { const [cx, cz] = PLACE.tank, d = Math.hypot(P.x - cx, P.z - cz); if (d > 2.15) { P.x = cx + (P.x - cx) / d * 2.15; P.z = cz + (P.z - cz) / d * 2.15; } }
  // the organ: wind leaks away; while there is some, the stuck pipes speak, sagging as it goes
  if (organ.p > 0) { organ.p = Math.max(0, organ.p - dt * 0.075); const ps = organ.o.pipes; for (const i of [1, 4, 6]) { const p = ps[i]; if (!p || !G.pipeWind) continue; G.pipeWind(p, organ.p > 0.04 ? organ.p : 0); } }
  // the power: a few minutes of it, some nights, a little after dark
  if (ptod >= 0 && ptod < 0.84 && G.tod >= 0.84 && (nights++ === 0 || Math.random() < 0.7)) powerOn(); ptod = G.tod;
  if (G.power > 0) { G.power -= dt; G.powerLeft = G.power; if (G.power <= 0) { G.power = 0; G.powerLeft = 0; if (near(PLACE.sub, 60)) { postEvent('relay', { p: PLACE.sw }); say('The hum stops. The power is gone again.'); } } }
  const L = PLACE.subLamp, on = G.power > 0 ? 1 : 0; const q = L.na; if (q.kind === 'dead') q.kind = 'good'; q.first = false; const k = q.step(dt, t, on); L.L.intensity = 60 * k * (0.9 + 0.1 * Math.sin(t * 100)); L.L.color.copy(q.col); L.bowl.set(0, q); if (L.caged) { L.bulb.visible = k > 0.01; L.bulb.material.color.copy(q.col).multiplyScalar(5 * k); } L.src.k = k; L.src.col.copy(q.col);
  if (on) { sparkT -= dt; if (sparkT < 0) { sparkT = rr(3, 14); if (near(PLACE.tf, 70)) { postEvent('spark', { p: PLACE.tf }); if (near(PLACE.tf, 25)) G.flash = Math.max(G.flash, 0.12); } } }
  const V0 = PLACE.veil; V0.m.material.opacity = 0.12 + 0.07 * Math.sin(t * 0.7) + 0.05 * Math.sin(t * 2.3); V0.gl.intensity = 1.8 + 0.8 * Math.sin(t * 0.9);
  // the tunnel answers: what you made in there comes back from the far end, an octave down, some of it backwards
  for (const [, v] of touched) if (v.t > lastHeard) lastHeard = v.t; if (G.clapT > lastHeard) lastHeard = G.clapT; const zn = zoneAt(P.x, P.z);
  if (zn && zn.shim && lastHeard > answered && performance.now() - lastHeard > 1400 && performance.now() - lastHeard < 6000) { answered = performance.now() + 5500; post({ type: 'ringback', p: V0.p, sec: 2.6, rate: 0.5, rev: Math.random() < 0.4, g: 0.9 }); }
  runTrain(dt);
  // drips, each at its own pitch and pace; in a thaw they all quicken and fall into one scale, and the eaves join them
  const snow = U.snow.value; if (snow > 0.3) hadSnow = 1; if (hadSnow && wt.cold < 0.5 && snow < 0.28 && thawT <= 0) { hadSnow = 0; thawT = 170; say('The thaw. Everything has begun to drip.', 5); } if (thawT > 0) thawT -= dt; const th = thawT > 0 ? Math.min(1, thawT / 60) : 0; G.thaw = th;
  for (const d of DRIPS) { d.t = (d.t === undefined ? d.every * Math.random() : d.t) - dt * (1 + th * 3); if (d.t < 0) { d.t = d.every * rr(0.8, 1.2); if (near(d.p, 38) && !!d.aloft === !!G.aloft) postEvent('drip', { p: d.p }, { f: th ? 440 * PENT[(d.f | 0) % 5] * (d.f > 700 ? 2 : 1) : d.f, mat: d.pool ? 'water' : 'stone' }); } }
  if (th > 0 && eaves.length) { thawT -= 0; trickT -= dt * th; if (trickT < 0) { trickT = rr(0.12, 0.5); const e = eaves[(Math.random() * eaves.length) | 0], k = Math.random(), p = [e.x0 + (e.x1 - e.x0) * k, e.y - e.floor, e.z0 + (e.z1 - e.z0) * k]; if (near(p, 40)) postEvent('drip', { p }, { f: 440 * PENT[(Math.random() * 5) | 0] * (Math.random() < 0.4 ? 2 : 1), mat: 'stone' }); } }
  for (const a of AMB) if (near(a.p, 30) && Math.random() < dt * 13) post({ type: 'bubble', f: a.f * rr(0.6, 2), a: rr(0.015, 0.05), p: a.p });
  // storms bring things down
  if (wx.wind > 0.78 && wx.rain > 0.55) { stormT -= dt; if (stormT < 0) { stormT = rr(14, 34); fall(); } }
  slowT -= dt; if (slowT > 0) return; slowT = 0.2;
  // edges and wires in the wind; iron and copper under power
  const w = clamp((wx.wind - 0.14) * 1.35, 0, 1) * (G.indoor ? 0.25 : 1); keepSet(edgeOn, w > 0.02 ? pickNear(o => o.edge, 4, 46) : [], 'e', 9, o => [{ mat: o.mat, size: o.size, edge: o.edge, ring: (o.d.ring || 1) * 0.8, p: [o.pos.x, o.pos.y + (o.guy ? 3 : 0), o.pos.z] }, w * (o.guy ? 1 : 0.7)]);
  keepSet(humOn, on ? pickNear(o => o.hum, 4, 50) : [], 'h', 11, o => [sd(o), o.hum]); }

export { tankLook, tankOut, humOn, edgeOn, powerOn, POWER, actKey, susKind, actPrompt, useObj, updateActs, roll, startTrain, organ, train, rolling };
