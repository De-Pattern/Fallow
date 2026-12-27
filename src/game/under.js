// M12: a hole in the ground, and the cave under it. The cave is one floor and one roof that comes down to meet it: where the roof is high
// enough to stand you can walk. A shaft of daylight where you came in, a passage, a gallery of standing stones that ring, a chamber with a
// pool that the roof drips into. A long way down, so nothing of it is heard from above.
import * as THREE from 'three';
import { rr, clamp } from '../core/util.js';
import { groundH } from '../world/land.js';
import { scene, MAT3, mesh, cyl, sph, still } from '../world/gfx.js';
import { zones, addObj, part } from '../world/things.js';
import { DRIPS } from '../world/places.js';
import { G, P, say } from './state.js';
import { postEvent } from './hands.js';
import { HOOKS } from './input.js';
import { light } from './weather.js';

const HX = 30, HZ = -140, HY = groundH(HX, HZ), DEEP = 62, FY = HY - DEEP, V3 = THREE.Vector3;
// the plan of it, from above, in metres from the foot of the shaft: [x, z, half-width, height of the roof]
const PATH = [[0, 0, 1.5, 3.2], [5, -2.5, 1.2, 2.3], [11, -2, 1.6, 2.6], [16, -6, 1.3, 2.1], [21, -10, 2.2, 3.4], [28, -13, 8, 7.5]], SIDE = [[11, -2, 1.5, 2.5], [11.5, 4, 1.2, 2.2], [14, 9, 1.4, 2.4], [17, 13, 3.6, 4.2]], POOL = [30, -14.5, 3.6];
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }, vn = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return (hash(xi, zi) * (1 - u) + hash(xi + 1, zi) * u) * (1 - v) + (hash(xi, zi + 1) * (1 - u) + hash(xi + 1, zi + 1) * u) * v; };
// the height of the roof over the floor at a point of the plan (0 where there is no cave)
function roof(x, z) { let best = 0; for (const L of [PATH, SIDE]) for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], bx = b[0] - a[0], bz = b[1] - a[1], t = clamp(((x - a[0]) * bx + (z - a[1]) * bz) / (bx * bx + bz * bz), 0, 1), d = Math.hypot(x - a[0] - bx * t, z - a[1] - bz * t), w = a[2] + (b[2] - a[2]) * t, h = a[3] + (b[3] - a[3]) * t, k = d / (w * 1.25); if (k < 1) best = Math.max(best, h * Math.sqrt(1 - k * k)); }
  for (const e of [PATH[PATH.length - 1], SIDE[SIDE.length - 1]]) { const k = Math.hypot(x - e[0], z - e[1]) / e[2]; if (k < 1) best = Math.max(best, e[3] * Math.pow(1 - k * k, 0.42)); }
  if (best <= 0) return 0; const sh = Math.hypot(x, z); return best * (0.82 + 0.36 * vn(x * 0.9 + 3, z * 0.9)) + 0.5 * (vn(x * 2.7, z * 2.7 + 9) - 0.5) + (sh < 1.25 ? 11 * (1 - Math.pow(sh / 1.25, 4)) : 0); }
const floorAt = (x, z) => 0.14 * (vn(x * 1.3 + 20, z * 1.3) - 0.5) - 0.45 * clamp(1 - Math.hypot(x - POOL[0], z - POOL[1]) / POOL[2], 0, 1);
// ---------- the stone itself: two sheets over one grid
const X0 = -4, X1 = 38, Z0 = -24, Z1 = 19, STEP = 0.4, NX = Math.round((X1 - X0) / STEP), NZ = Math.round((Z1 - Z0) / STEP), cave = new THREE.Group(); cave.position.set(HX, FY, HZ); scene.add(cave);
{ const fp = [], cp = [], col = [], idx = [], c = new THREE.Color(); for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = X0 + i * STEP, z = Z0 + j * STEP, r = roof(x, z), f = floorAt(x, z); fp.push(x, f, z); cp.push(x, r > 0 ? f + r : f - 0.3, z); const damp = 0.55 + 0.45 * vn(x * 0.6, z * 0.6 + 40); c.setRGB(0.36 * damp, 0.35 * damp, 0.33 * damp); col.push(c.r, c.g, c.b); }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, d = a + NX + 1, e = d + 1; idx.push(a, d, b, b, d, e); }
  const mk = (pos, flip) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(flip ? idx.slice().reverse() : idx); g.computeVertexNormals(); return g; };
  const rock = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, envMapIntensity: 0.25, side: THREE.DoubleSide }); const fl = new THREE.Mesh(mk(fp, false), rock), cl = new THREE.Mesh(mk(cp, true), rock); fl.receiveShadow = true; fl.frustumCulled = cl.frustumCulled = false; cave.add(fl, cl); }
// the sky at the top of the shaft, and the rope
const skyDisc = mesh((() => { const g = new THREE.CircleGeometry(1.15, 56), q = g.attributes.position; for (let i = 1; i < q.count; i++) { const a = Math.atan2(q.getY(i), q.getX(i)), k = 0.9 + 0.09 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7 + 2) + 0.035 * Math.sin(a * 13); q.setXY(i, q.getX(i) * k, q.getY(i) * k); } return g.rotateX(Math.PI / 2); })(), new THREE.MeshBasicMaterial({ color: 0xcfd6d8, fog: false }), 0, 10.6, 0, cave, false), rope = mesh(cyl(0.02, 0.02, 10.4, 5), MAT3.wood, 0.5, 5.3, 0.2, cave, false);
// what hangs from the roof and stands on the floor
const R = (() => { let s = 4711; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })(), spots = []; for (let i = 0; i < 400 && spots.length < 46; i++) { const x = X0 + R() * (X1 - X0), z = Z0 + R() * (Z1 - Z0), r = roof(x, z); if (r > 2.2 && Math.hypot(x, z) > 2.5) spots.push([x, z, r]); }
spots.forEach(([x, z, r], i) => { const L = 0.25 + R() * Math.min(1.4, r * 0.3), t = mesh(new THREE.ConeGeometry(0.05 + R() * 0.07, L, 6), MAT3.stone, x, floorAt(x, z) + r - L / 2 + 0.06, z, cave, false); t.rotation.x = Math.PI; if (i % 3 === 0 && Math.hypot(x - POOL[0], z - POOL[1]) > POOL[2]) mesh(new THREE.ConeGeometry(0.07 + R() * 0.08, L * 0.8, 6), MAT3.stone, x, floorAt(x, z) + L * 0.4 - 0.05, z, cave, false); });
// the pool
const pool = mesh(new THREE.CircleGeometry(POOL[2] * 0.93, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x050809, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.88, envMapIntensity: 0.3 }), POOL[0], -0.2, POOL[1], cave, false);
addObj({ name: 'the pool', mat: 'earth', size: 1, pos: new V3(HX + POOL[0], FY - 0.2, HZ + POOL[1]), r: POOL[2] * 0.8, water: 1, verbs: 's', far: 5, lookDown: 1, world: 1 }).id = 'cavepool';
// the standing stones of the side gallery: seven, each a different length, and they ring
const STONES = []; { const e = SIDE[SIDE.length - 1]; for (let i = 0; i < 7; i++) { const a = -0.6 + i * 0.52, x = e[0] + Math.cos(a) * 2.3, z = e[1] + Math.sin(a) * 2.3, h = 1.5 - i * 0.14, m = mesh(new THREE.ConeGeometry(0.13 - i * 0.008, h, 7), MAT3.stone, x, floorAt(x, z) + h / 2 - 0.04, z, cave);
    const o = addObj({ name: 'standing stone', mat: 'stone', size: 1.55 - i * 0.15, mesh: m, r: 0.35, verbs: 'srb', d: { ring: 0.92 }, world: 1 }); o.id = 'cst' + i; STONES.push(o); } }
// hands on the wall: red, and the fingers are too long
{ const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.clearRect(0, 0, 256, 128); for (let k = 0; k < 7; k++) { const cx = 24 + k * 34 + R() * 8, cy = 70 + R() * 26; x.fillStyle = 'rgba(' + (120 + R() * 40 | 0) + ',34,22,' + (0.5 + R() * 0.3) + ')'; x.beginPath(); x.ellipse(cx, cy, 9, 11, 0, 0, 6.3); x.fill(); for (let f = -2; f <= 2; f++) { x.save(); x.translate(cx + f * 4, cy - 8); x.rotate(f * 0.17); x.fillRect(-1.6, -(26 + R() * 16 - Math.abs(f) * 4), 3.2, 30); x.restore(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, depthWrite: false }), 21.5, 1.5, -7.15, cave, false); m.rotation.y = 2.6; m.rotation.x = -0.25; }
// ---------- the way in, above
const mouth = new THREE.Group(); mouth.position.set(HX, HY, HZ); scene.add(mouth); mesh(new THREE.CircleGeometry(1.32, 40).rotateX(-Math.PI / 2), shaftMat(), 0, 0.03, 0, mouth, false);
// looking in: the flat piece over the hole is a window. Each point of it follows the eye's own line down until it meets the shaft's wall: earth, then beds of rock, the light gone within a few metres
function shaftMat() { const m = new THREE.MeshLambertMaterial({ color: 0xffffff }); m.onBeforeCompile = sh => { sh.uniforms.hC = { value: new V3(HX, HY + 0.03, HZ) };
  sh.fragmentShader = `uniform vec3 hC;
float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);} float hn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float hf(vec2 p){return hn(p)*.55+hn(p*2.1+7.)*.28+hn(p*4.4+3.)*.17;}
` + sh.fragmentShader.replace('#include <color_fragment>', `{ vec3 q=vFogW-hC, d=normalize(vFogW-cameraPosition); float ed=1.02+.2*hf(normalize(q.xz)*1.7+5.); if(length(q.xz)>ed) discard; float rad=ed*.97, A=dot(d.xz,d.xz)+1e-5, B=dot(q.xz,d.xz), C=dot(q.xz,q.xz)-rad*rad, t=(-B+sqrt(max(B*B-A*C,0.)))/A; vec3 h=q+d*t; float dp=max(0.,-h.y); vec2 dir=normalize(h.xz);
 float n=hf(dir*3.1+vec2(h.y*2.3,h.y*1.1)), bed=hf(vec2(h.y*5.+n*1.4,dir.x*.8)), wet=smoothstep(.55,.8,hf(vec2(atan(dir.y,dir.x)*5.,h.y*.5)));
 vec3 col=mix(vec3(.105,.082,.06),vec3(.15,.15,.142),smoothstep(.35,.9,dp+n*.5))*(.45+n*.65)*(.62+.6*bed); col*=mix(1.,.55,wet); float roots=step(.86,hn(vec2(atan(dir.y,dir.x)*24.+h.y*1.5,h.y*1.2)))*smoothstep(1.1,.2,dp); col=mix(col,vec3(.13,.1,.07),roots); diffuseColor.rgb=col*exp(-dp*.62)*(.65+.35*smoothstep(0.,.25,dp)); }`); }; return m; }
for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + R() * 0.3, r = 1.25 + R() * 0.35, s = 0.22 + R() * 0.3; mesh(sph(s, 7, 5).scale(1, 0.6, 1.2), MAT3.stone, Math.cos(a) * r, groundH(HX + Math.cos(a) * r, HZ + Math.sin(a) * r) - HY + s * 0.2, Math.sin(a) * r, mouth).rotation.y = R() * 6; }
{ const post = mesh(cyl(0.05, 0.07, 1.1, 6), MAT3.wood, 1.5, 0.45, 0.3, mouth); post.rotation.z = 0.12; const rp = mesh(cyl(0.02, 0.02, 1.7, 5), MAT3.wood, 0.75, 0.5, 0.15, mouth, false); rp.rotation.z = 1.2; }
const holeObj = addObj({ name: 'a hole in the ground', mat: 'stone', size: 2, pos: new V3(HX, HY + 0.1, HZ), r: 1.5, verbs: 's', far: 4, lookDown: 1, world: 1, field: () => ['[E] go down the rope', '[LMB] drop a pebble in'] }); holeObj.id = 'cavehole';
const ropeObj = addObj({ name: 'the rope', mat: 'wood', size: 1, pos: new V3(HX + 0.5, FY + 1.5, HZ + 0.2), r: 0.6, verbs: 's', far: 3, world: 1, field: () => ['[E] climb out'] }); ropeObj.id = 'caverope';
zones.push({ x0: HX + X0, z0: HZ + Z0, x1: HX + X1, z1: HZ + Z1, indoor: 1, need: 'below', y: FY + 0.02, ground: 'stone', size: 0.985, damp: 0.07, wet: 0.9, h: 7, name: 'the cave' });
for (const [x, z, f, ev] of [[POOL[0] - 1, POOL[1] + 0.5, 523, 2.9], [POOL[0] + 1.4, POOL[1] - 0.6, 784, 4.7], [POOL[0] + 0.2, POOL[1] + 1.6, 392, 7.3], [8, -2.2, 660, 6.1], [15, 10, 880, 5.3]]) DRIPS.push({ p: [HX + x, FY + 0.05, HZ + z], f, every: ev, pool: Math.hypot(x - POOL[0], z - POOL[1]) < POOL[2] ? 1 : 0, below: 1 });
still(cave); still(mouth);
const C = { told: 0, deep: 0, answered: 0, clapSeen: 0, ans: -1, lx: 0, lz: 0, drops: 0 };
function down() { G.below = true; P.x = HX + 1.1; P.z = HZ - 0.4; P.y = -1e4; P.vy = 0; P.yaw = -2.0; C.lx = 1.1; C.lz = -0.4; postEvent('step', { pan: 0, dist: 1 }, { ground: 'stone', vel: 0.9 }); say(C.told ? 'Down.' : 'Hand over hand, a long way. It is cold, and every sound you make stays.', 5); C.told = 1; }
function up() { G.below = false; P.x = HX + 2.2; P.z = HZ + 0.6; P.y = -50; say('Up into the grey again.'); }
HOOKS.key.push(e => { if (e.code !== 'KeyE' || !G.target) return false; if (G.target === holeObj) { down(); return true; } if (G.target === ropeObj) { up(); return true; } return false; });
HOOKS.mouse.push(b => { if (b !== 0 || G.target !== holeObj) return false; C.drops++; const d = { p: [HX, FY, HZ] }; for (const [t, f] of [[1.9, 1500], [2.25, 1100], [3.6, 700]]) setTimeout(() => postEvent('drip', { pan: 0, dist: 9 + t * 4 }, { f, vel: 0.2, mat: 'stone' }), t * 1000); void d; say('It falls a long time before it lands.'); return true; });
// below, you can go only where the roof lets you stand
function updateUnder(dt, t) { if (G.burrow) { cave.visible = mouth.visible = false; return; } if (!G.below) { const dh = Math.hypot(P.x - HX, P.z - HZ); cave.visible = dh < 6; mouth.visible = dh < 150; return; } cave.visible = true; let x = P.x - HX, z = P.z - HZ; const ok = (a, b) => roof(a, b) > 1.55; if (!ok(x, z)) { if (ok(x, C.lz)) z = C.lz; else if (ok(C.lx, z)) x = C.lx; else { x = C.lx; z = C.lz; } P.x = HX + x; P.z = HZ + z; } C.lx = x; C.lz = z; G.lid = Math.max(1, roof(x, z));
  const day = 1 - (light.night || 0); skyDisc.material.color.setRGB(0.82 * day + 0.02, 0.86 * day + 0.025, 0.88 * day + 0.04);
  // the air: black a few metres off, a little less so under the shaft
  const sh = clamp(1 - Math.hypot(x, z) / 7, 0, 1) * day; G.dark = G.dark || { fog: 1, tint: new THREE.Color(1, 1, 1) }; G.dark.fog = 3.8 - 2 * sh; G.dark.tint.setRGB(0.05 + 0.5 * sh, 0.055 + 0.52 * sh, 0.06 + 0.54 * sh); G.dark.cave = 1;
  const dc = Math.hypot(x - PATH[5][0], z - PATH[5][1]); if (dc < 7 && !C.deep) { C.deep = 1; say('The roof goes up out of sight. Water, somewhere ahead, dripping in thirds and fifths.', 6); }
  // clap in the chamber and, after the echo has gone, something claps back
  if (G.clapT && G.clapT !== C.clapSeen) { C.clapSeen = G.clapT; if (dc < 9) C.ans = 2.4; } if (C.ans > 0) { C.ans -= dt; if (C.ans <= 0) { C.answered++; postEvent('clap', { p: [HX + PATH[5][0] + 6, FY + 1.2, HZ + PATH[5][1] - 5], pan: 0.3, dist: 9 }, { vel: 0.5 }); if (C.answered === 1) say('That was not the echo.', 5); } }
  void pool; void rope; void t; void rr; void part; }
function leaveAir() { if (G.dark && G.dark.cave && !G.below) { G.dark.cave = 0; G.dark.fog = 1; G.dark.tint.setRGB(1, 1, 1); } }
const underPlain = () => ({ below: !!G.below, told: C.told, deep: C.deep, answered: C.answered }), restoreUnder = s => { if (!s) return; C.told = s.told; C.deep = s.deep; C.answered = s.answered || 0; G.below = !!s.below; if (G.below) { C.lx = 1.1; C.lz = -0.4; P.x = HX + 1.1; P.z = HZ - 0.4; } };

export { C as CAVE, HX, HZ, FY, roof, STONES, down, up, updateUnder, leaveAir, underPlain, restoreUnder };
