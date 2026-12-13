// M20: cables, and what runs along them. He carries a few patch cables. Clipped from one thing to another (the semicolon key), a cable makes
// the second answer when the first sounds, after the time the wire takes: twelve metres a second, so a long cable is a long wait, and a ring
// of cables is a round that dies away. Some things do not need striking: the wind in a vane, the fire, the rill, lightning, and a dead
// engine that turns over once a downed telephone line is clipped to it. Those drive whatever they are cabled to, and bend its pitch by how
// strong they are. A reel-to-reel plays a take as tape; cabled to a thing, the tape is heard through that thing (a barrel of water, a pipe,
// a skull); and the tape can be set alight.
import * as THREE from 'three';
import { rr, clamp } from '../core/util.js';
import { groundH } from '../world/land.js';
import { scene, MAT3, mesh, box, cyl, sph, still } from '../world/gfx.js';
import { U } from '../world/uniforms.js';
import { objs, addObj, part } from '../world/things.js';
import { A, post } from '../core/audio.js';
import { G, P, say, rel, touched } from './state.js';
import { sd, touch, postEvent } from './hands.js';
import { HOOKS } from './input.js';
import { CAMP } from './camp.js';
import { wx } from './weather.js';
import { F as FIELD } from './field.js';
import { R as REC, fileById } from './recorder.js';

const V3 = THREE.Vector3, SPEED = 12, W = { n: 3, from: null, cables: [], pend: [], seen: new Map(), fires: 0, told: 0, eng: { on: false, ph: 0, turns: 0 }, reel: { id: -1, on: false, burn: 0, burnt: false, through: null }, rill: 0, wind: 0, fireT: 1, flash: 0 };
const cableMat = new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.7 }), plugMat = new THREE.MeshStandardMaterial({ color: 0x8a8d8f, roughness: 0.35, metalness: 0.8 });
const nm = o => (o.name || '').replace(/^(a|an|the) /, '');
const thing = (id, o) => { const ob = addObj(Object.assign({ world: 1 }, o)); ob.id = id; return ob; };
// ---------- what was not there before
const cx = CAMP.x, cz = CAMP.z, gy = (x, z) => groundH(x, z);
// a wind vane on a pole: the wind is in it
const vane = (() => { const x = cx - 9, z = cz - 8, y = gy(x, z), g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); mesh(cyl(0.025, 0.035, 3.2, 6), MAT3.wood, 0, 1.6, 0, g); const top = new THREE.Group(); top.position.y = 3.25; g.add(top); mesh(box(0.7, 0.012, 0.012), MAT3.steel, 0, 0, 0, top); const fin = mesh(box(0.22, 0.16, 0.008), MAT3.steel, -0.32, 0, 0, top); void fin; mesh(sph(0.03, 8, 6), MAT3.steel, 0.36, 0, 0, top);
  const o = thing('wvane', { name: 'a wind vane', mat: 'metal', size: 0.8, pos: new V3(x, y + 1.5, z), r: 0.5, verbs: 's', far: 3.4, src: 'wind' }); still(g, [top]); return { o, top }; })();
// a telephone pole gone over, its line down, and a dead engine in the grass beside it
const pole = (() => { const x = cx + 17, z = cz - 9, y = gy(x, z), g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); const p = mesh(cyl(0.09, 0.12, 7, 8), MAT3.wood, 0.9, 2.9, 0, g); p.rotation.z = -0.42; mesh(box(1.4, 0.08, 0.08), MAT3.wood, 2.2, 5.6, 0, g).rotation.y = 1.57; for (const s of [-1, 1]) mesh(cyl(0.03, 0.04, 0.1, 6), plugMat, 2.2, 5.7, 0.5 * s, g);
  const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new V3(2.2 - t * 3.6, 5.6 * (1 - t) * (1 - t) + 0.04, 0.5 - t * 1.4 + 0.2 * Math.sin(t * 9))); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.008, 5), cableMat)); still(g);
  return thing('wline', { name: 'a downed telephone line, its end stripped', mat: 'cable', size: 1, pos: new V3(x - 1.4, y + 0.12, z - 0.9), r: 0.35, verbs: 'sp', far: 3, lookDown: 1, src: 'line' }); })();
const engine = (() => { const x = cx + 14.6, z = cz - 11.4, y = gy(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = 0.7; scene.add(g); mesh(box(0.62, 0.4, 0.42), MAT3.steel, 0, 0.28, 0, g); mesh(box(0.5, 0.14, 0.36), MAT3.dark, 0, 0.55, 0, g); for (let i = 0; i < 4; i++) mesh(cyl(0.035, 0.035, 0.1, 8), MAT3.steel, -0.2 + i * 0.13, 0.66, 0, g);
  const fly = new THREE.Group(); fly.position.set(0.36, 0.28, 0); g.add(fly); const wheel = mesh(cyl(0.17, 0.17, 0.05, 16), MAT3.dark, 0, 0, 0, fly); wheel.rotation.z = Math.PI / 2; mesh(box(0.03, 0.3, 0.03), MAT3.steel, 0.03, 0, 0, fly); const fan = mesh(cyl(0.12, 0.12, 0.02, 6), MAT3.steel, -0.36, 0.3, 0, g); fan.rotation.z = Math.PI / 2; still(g, [fly]);
  const o = thing('wengine', { name: 'a dead engine', mat: 'iron', size: 2.2, pos: new V3(x, y + 0.4, z), r: 0.6, verbs: 'sr', far: 3.2, src: 'engine' }); return { o, fly }; })();
// a reel-to-reel on a stump
const reel = (() => { const x = cx + 5.2, z = cz - 3.6, y = gy(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = -0.6; scene.add(g); mesh(cyl(0.26, 0.3, 0.5, 9), MAT3.wood, 0, 0.25, 0, g); const body = mesh(box(0.44, 0.12, 0.3), MAT3.dark, 0, 0.56, 0, g); void body; const sp = [-0.11, 0.11].map(dx => { const r = new THREE.Group(); r.position.set(dx, 0.635, -0.02); g.add(r); mesh(cyl(0.085, 0.085, 0.012, 18), MAT3.steel, 0, 0, 0, r); for (let k = 0; k < 3; k++) { const h = mesh(cyl(0.018, 0.018, 0.016, 8), MAT3.dark, Math.cos(k * 2.094) * 0.045, 0, Math.sin(k * 2.094) * 0.045, r); void h; } return r; });
  const tape = mesh(cyl(0.06, 0.06, 0.01, 16), new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.4 }), -0.11, 0.642, -0.02, g), flame = mesh(new THREE.ConeGeometry(0.05, 0.2, 7), new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85 }), -0.11, 0.76, -0.02, g, false); flame.visible = false; for (let k = 0; k < 4; k++) mesh(cyl(0.012, 0.012, 0.02, 8), plugMat, -0.15 + k * 0.1, 0.63, 0.12, g); still(g, sp.concat([flame, tape]));
  const o = thing('wreel', { name: 'a reel-to-reel', mat: 'metal', size: 1, pos: new V3(x, y + 0.62, z), r: 0.4, verbs: 's', far: 3, src: 'reel', field: () => ['[E] ' + (W.reel.on ? 'stop it' : W.reel.burnt ? 'thread a take onto it (the last one burned)' : 'play the take on it') + '   [U] put a flame to the tape', W.reel.through ? 'cabled: it is heard through the ' + nm(W.reel.through) : 'cable it to a thing and the tape is heard through that thing'] }); return { o, sp, tape, flame }; })();
// a barrel of rainwater
const barrel = (() => { const x = cx - 2.6, z = cz + 10.6, y = gy(x, z), g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); const pts = [[0.001, 0], [0.3, 0], [0.34, 0.2], [0.36, 0.45], [0.34, 0.7], [0.3, 0.9], [0.27, 0.9], [0.31, 0.7], [0.33, 0.45], [0.31, 0.2], [0.27, 0.05], [0.001, 0.05]].map(([r, h]) => new THREE.Vector2(r, h)); g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 20), new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.9, side: THREE.DoubleSide })));
  for (const h of [0.18, 0.72]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.012, 5, 22), MAT3.steel); b.rotation.x = Math.PI / 2; b.position.y = h; g.add(b); } const w = mesh(new THREE.CircleGeometry(0.29, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0a1012, roughness: 0.05, transparent: true, opacity: 0.9 }), 0, 0.8, 0, g, false); void w; still(g);
  const o = thing('wbarrel', { name: 'a barrel of rainwater', mat: 'wood', size: 2.4, pos: new V3(x, y + 0.6, z), r: 0.5, verbs: 'srw', far: 3, d: { body: 'water', bsize: 1.4, ring: 0.8 } }); o.fill = 0.85; return o; })();
// two coils of cable to find
for (const [i, x, z] of [[0, cx + 2.9, cz - 5.2], [1, cx + 15.3, cz - 10.2]]) { const y = gy(x, z), m = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 6, 16), cableMat); m.rotation.x = Math.PI / 2; m.position.set(x, y + 0.04, z); scene.add(m); thing('wcoil' + i, { name: 'a coil of cable', mat: 'cable', size: 0.5, mesh: m, r: 0.3, verbs: 's', far: 3, lookDown: 1, coil: 1, take: part('cable', 'cable', 0.5, 'comp'), field: () => ['[F] take it: two more cables'] }); }
const rillObj = FIELD.RILL && FIELD.RILL.pool ? thing('wrill', { name: 'where the rill falls', mat: 'earth', size: 1, pos: new V3(FIELD.RILL.pool[0], FIELD.RILL.pool[1] + 0.1, FIELD.RILL.pool[2]), r: 0.7, verbs: 's', far: 3, lookDown: 1, src: 'rill' }) : null;
const fireObj = objs.find(o => o.studio); if (fireObj) fireObj.src = 'fire';
// ---------- cables
const byId = id => objs.find(o => o.id === id);
function cableMesh(a, b) { const d = a.distanceTo(b), n = 14, pts = []; for (let i = 0; i <= n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, lie = gy(x, z) + 0.02, hang = a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * Math.min(2.5, 0.3 + d * 0.2); pts.push(new V3(x + 0.06 * Math.sin(t * 17), Math.max(lie, hang), z + 0.06 * Math.cos(t * 13))); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.009, 5), cableMat); m.castShadow = false; scene.add(m);
  for (const p of [a, b]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 8), plugMat); k.position.copy(p); m.add(k); k.position.sub(m.position); } return m; }
function join(a, b, quiet) { if (a === b || W.cables.some(c => (c.a === a && c.b === b))) return null; const len = a.pos.distanceTo(b.pos); if (len > 70) { if (!quiet) say('The cable will not reach.'); return null; } const c = { a, b, len, m: cableMesh(a.pos, b.pos) }; W.cables.push(c);
  if (a.src === 'line' && b === engine.o || b.src === 'line' && a === engine.o) { W.eng.on = true; if (!quiet) say('The line is live with something, though nothing has been sent down it for years. The engine turns over, slowly, and goes on turning.', 7); }
  else if (a === reel.o || b === reel.o) { W.reel.through = a === reel.o ? b : a; if (!quiet) say('Whatever the reel plays will go down the cable and be heard through the ' + nm(W.reel.through) + '.', 6); if (W.reel.on) playReel(); }
  else if (!quiet) say(a.src && a.src !== 'reel' ? 'Clipped. The ' + ({ wind: 'wind', fire: 'fire', rill: 'rill', engine: 'engine', line: 'line' }[a.src]) + ' has hold of the ' + nm(b) + ' now.' : 'Clipped: when the ' + nm(a) + ' sounds, the ' + nm(b) + ' will answer ' + (len / SPEED).toFixed(2) + ' s later.', 6); return c; }
function unjoin(c) { const i = W.cables.indexOf(c); if (i < 0) return; W.cables.splice(i, 1); scene.remove(c.m); c.m.geometry.dispose(); if ((c.a.src === 'line' && c.b === engine.o) || (c.b.src === 'line' && c.a === engine.o)) W.eng.on = false; if (c.a === reel.o || c.b === reel.o) { W.reel.through = null; if (W.reel.on) playReel(); } }
const mine = o => W.cables.filter(c => c.a === o || c.b === o);
HOOKS.key.push(e => { const o = G.target; if (e.code === 'Semicolon') { if (!o || !o.pos || o.knob || o.jack) { if (W.from) { W.from = null; say('You coil the cable up again.'); } else say('Look at a thing to clip a cable to it.'); return true; }
      if (W.from) { if (W.from === o) { W.from = null; return true; } const c = join(W.from, o); if (c) { W.n--; W.from = null; } return true; } const m = mine(o); if (e.shiftKey || (m.length && W.n <= 0)) { if (m.length) { unjoin(m[m.length - 1]); W.n++; say('Unclipped. ' + W.n + ' cable' + (W.n === 1 ? '' : 's') + ' in hand.'); } return true; }
      if (W.n <= 0) { say('No cables left. There are coils of it about.'); return true; } W.from = o; say('One end clipped to the ' + nm(o) + '. Now the other end.'); return true; }
  if (o === reel.o && e.code === 'KeyE') { if (W.reel.on) stopReel(); else { const f = fileById(REC.sel >= 0 && REC.files[REC.sel] ? REC.files[REC.sel].id : REC.last) || REC.files.filter(q => q.len).pop(); if (!f || !f.len) say('Nothing recorded to thread onto it.'); else { W.reel.id = f.id; W.reel.burnt = false; W.reel.burn = 0; playReel(); say('"' + f.name + '" goes round.'); } } return true; }
  if (o === reel.o && e.code === 'KeyU') { if (!W.reel.on) say('Nothing is going round to burn.'); else if (!W.reel.burn) { W.reel.burn = 0.001; say('The tape takes. What it plays is burning with it.', 5); } return true; }
  if (o && o.coil && e.code === 'KeyF') { W.n += 2; say('Two more cables. ' + W.n + ' in hand.'); return false; } return false; });
// what the reel plays, from the reel, or down the cable and through the thing at the other end
function playReel() { const r = W.reel, f = fileById(r.id); if (!f) return; r.on = true; const t = r.through, p = reel.o.pos, k = 1 - r.burn, m = { type: 'tapePlay', i: 2, id: f.id, rate: clamp(0.5 + 0.5 * k + (r.burn ? 0.04 * Math.sin(performance.now() * 0.011) : 0), 0.3, 1.05), loop: 1, g: 1.2 * k, p: [p.x, p.y, p.z] };
  if (t) { const dd = Object.assign({}, sd(t), { p: [t.pos.x, t.pos.y, t.pos.z] }); delete dd.pan; delete dd.dist; m.drv = 'w' + t.id; m.dd = dd; m.p = [t.pos.x, t.pos.y, t.pos.z]; } post(m); W.fires++; }
function stopReel() { W.reel.on = false; post({ type: 'tapePlay', i: 2, on: 0 }); }
// one thing made to sound by a cable
function fire(o, vel, bend, from) { if (!o || !objs.includes(o) && o !== reel.o) return; W.fires++; if (o.tree) { post({ type: 'patch', op: 'poke', id: o.tree.id, v: clamp(vel * 1.4, 0, 1.5), dur: 0.006 }); return; } if (o === reel.o) { if (W.reel.id >= 0 && !W.reel.burnt) playReel(); return; } if (o.water || !o.d) return;
  const d = sd(o); if (bend) d.tune = (d.tune || 1) * bend; A.hark && A.hark(o.name); post({ type: 'strike', key: o.id + '~w', d, vel: clamp(vel, 0.05, 1), hard: 0.55 }); touch(o.id, o); W.seen.set(o.id, touched.get(o.id).t); if (G.kickFn) G.kickFn(o, vel); for (const c of W.cables) if (c.a === o && c.b !== from) W.pend.push({ t: c.len / SPEED, o: c.b, v: vel * 0.74, from: o }); }
function drive(src, vel, bend) { const so = src === 'wind' ? vane.o : src === 'fire' ? fireObj : src === 'rill' ? rillObj : engine.o; for (const c of W.cables) { const other = c.a === so ? c.b : c.b === so ? c.a : null; if (other && other.src !== 'line') W.pend.push({ t: c.len / SPEED, o: other, v: vel, bend, from: so }); } }
let wt = 0, ft = 1, rb = 0; function updateWire(dt, t) { if (!G.started) return;
  // things that sounded by hand send it on
  for (const [id, e] of touched) { if (W.seen.get(id) === e.t) continue; W.seen.set(id, e.t); const o = e.o; if (!o || !o.pos) continue; for (const c of W.cables) if (c.a === o) W.pend.push({ t: c.len / SPEED, o: c.b, v: 0.7, from: o }); }
  for (const p of W.pend.slice()) { p.t -= dt; if (p.t <= 0) { W.pend.splice(W.pend.indexOf(p), 1); if (p.v > 0.07) fire(p.o, p.v, p.bend, p.from); } } if (W.pend.length > 200) W.pend.length = 200;
  // the wind: the harder it blows the oftener and the harder, and the higher
  const gust = clamp((A.viz && A.viz.gust !== undefined ? A.viz.gust : wx.wind) * (0.6 + 0.8 * wx.wind), 0, 1); W.wind = gust; vane.top.rotation.y = Math.atan2(-U.windDir.value.y, U.windDir.value.x) + 0.25 * Math.sin(t * 1.3) * (0.3 + gust); wt -= dt * (0.25 + 5 * gust * gust); if (wt < 0) { wt = rr(0.5, 1.5); if (gust > 0.08) drive('wind', 0.2 + 0.7 * gust, 0.8 + 0.6 * gust); }
  ft -= dt; if (ft < 0) { ft = rr(0.15, 1.6); drive('fire', rr(0.15, 0.5), rr(0.9, 1.5)); } if (FIELD.RILL && FIELD.RILL.fired !== W.rill) { W.rill = FIELD.RILL.fired; drive('rill', 0.6, 1); }
  if ((G.flash || 0) > 0.6 && W.flash <= 0.6) { drive('wind', 1, 2); if (W.eng.on) drive('engine', 1, 2); } W.flash = G.flash || 0;
  // the engine: a turn every few seconds, quicker in the wet; four coughs to a turn, the first the hard one
  const E = W.eng; if (E.on) { const per = 5.2 - 3.2 * clamp(U.wet.value, 0, 1), p0 = E.ph; E.ph += dt / per; engine.fly.rotation.x = E.ph * 6.283; const q0 = Math.floor(p0 * 4), q1 = Math.floor(E.ph * 4); if (q1 !== q0) { const beat = q1 % 4; if (beat === 0) E.turns++; A.ready && post({ type: 'strike', key: 'wengine~' + (beat & 1), d: Object.assign({ mat: 'iron', size: 2.2 - beat * 0.2, ring: 0.25 }, rel(engine.o.pos)), vel: beat === 0 ? 0.5 : 0.2, hard: 0.3 }); drive('engine', beat === 0 ? 0.85 : 0.35, 1 + 0.12 * beat); } }
  // the reel
  const r = W.reel; if (r.on) { for (const s of reel.sp) s.rotation.y -= dt * 3 * (1 - 0.6 * r.burn); if (r.burn > 0) { r.burn = Math.min(1, r.burn + dt / 14); reel.flame.visible = true; reel.flame.scale.set(1 + 0.3 * Math.sin(t * 23), 0.6 + r.burn + 0.25 * Math.sin(t * 31), 1 + 0.3 * Math.cos(t * 19)); reel.tape.scale.set(1 - 0.8 * r.burn, 1, 1 - 0.8 * r.burn); rb -= dt; if (rb < 0) { rb = 0.12; playReel(); if (Math.random() < 0.5) postEvent('twig', rel(reel.o.pos), { vel: 0.2 + 0.3 * r.burn }); } if (r.burn >= 1) { stopReel(); r.burnt = true; r.burn = 0; r.id = -1; reel.flame.visible = false; say('Nothing left of it but the smell.', 5); } } } else if (!r.burnt) reel.tape.scale.set(1, 1, 1);
  if (!W.told && Math.hypot(P.x - reel.o.pos.x, P.z - reel.o.pos.z) < 3) { W.told = 1; say('A tape machine with two reels. And you have ' + W.n + ' cables on you: the semicolon clips one to whatever you are looking at.', 7); } }
// one more line under the dot, for anything that can take a cable
G.wirePrompt = () => { const o = G.target; if (!o || !o.pos || o.knob || o.jack) return W.from ? 'a cable in hand from the ' + nm(W.from) + '   [;] coil it up' : ''; const m = mine(o); return W.from ? '[;] clip the other end here' : (W.n > 0 ? '[;] clip a cable (' + W.n + ' in hand)' : 'no cables in hand') + (m.length ? '   [Shift+;] unclip   ' + m.length + ' on it' : '') + (o.src && o.src !== 'reel' ? '   ' + ({ wind: 'the wind is in this', fire: 'the fire is in this', rill: 'the rill is in this', engine: W.eng.on ? 'it is turning' : 'dead: it wants a live line', line: 'something is still on this line' }[o.src] || '') : ''); };
const wirePlain = () => ({ n: W.n, told: W.told, cables: W.cables.map(c => [c.a.id, c.b.id]), reel: { burnt: W.reel.burnt } }), restoreWire = s => { if (!s) return; for (const c of W.cables.slice()) unjoin(c); W.n = s.n; W.told = s.told; for (const [a, b] of s.cables || []) { const A2 = byId(a), B = byId(b); if (A2 && B) join(A2, B, 1); } W.reel.burnt = !!(s.reel && s.reel.burnt); };

export { W as WIRE, vane, engine, reel, barrel, pole, join, unjoin, fire, drive, updateWire, wirePlain, restoreWire };
